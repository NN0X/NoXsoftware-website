#!/usr/bin/env bash
# Installs the newest build of The Hexagon Island. Runs on the Raspberry Pi from a systemd timer
# (see server/README.md).
#
# `make publish` in the game's repository uploads a build as the assets of the "hexisland" release
# of this one. This script compares that release's VERSION with what is live and, when it changed,
# downloads the archive, checks it, unpacks it into releases/<version>/, points the `current`
# symlink at it and touches .deployed, which makes systemd restart the game. If the new version
# does not come up healthy, the previous one is put back.
#
#   pull.sh             install if there is a newer build
#   pull.sh --rollback  go back to the previous build still on disk, and stay there
#   pull.sh --force     install the published build even if it is live, and end a rollback
set -euo pipefail

REPO="${HEXISLAND_REPO:-NN0X/NoXsoftware-website}"
ROOT="${HEXISLAND_ROOT:-/var/www/hexisland}"
KEEP="${HEXISLAND_KEEP:-3}"
BASE="${HEXISLAND_BASE:-https://github.com/$REPO/releases/download/hexisland}"
HEALTH="${HEXISLAND_HEALTH:-http://127.0.0.1:8090/healthz}"
WAIT="${HEXISLAND_WAIT:-90}"
PIN="$ROOT/.pinned"

die()
{
        echo "pull.sh: $*" >&2
        exit 1
}

switch_to()
{
        ln -sfn "releases/$1" "$ROOT/.current.new"
        mv -Tf "$ROOT/.current.new" "$ROOT/current"
        touch "$ROOT/.deployed"
        echo "live: $1"
}

previous()
{
        ls -1t "$ROOT/releases" | { grep -vxF "$1" || true; } | head -n 1
}

# what the running game says about itself: "ok <version>", or nothing if it is down
health()
{
        curl -fsS --max-time 5 "$HEALTH" 2>/dev/null || true
}

mkdir -p "$ROOT/releases"
live="$(basename "$(readlink "$ROOT/current" 2>/dev/null || echo none)")"

if [ "${1:-}" = "--rollback" ]
then
        old="$(previous "$live")"
        [ -n "$old" ] || die "no earlier build on disk to roll back to"
        switch_to "$old"
        # otherwise the next timer run would put the newest build straight back
        echo "$old" > "$PIN"
        echo "pinned; new builds are ignored until pull.sh --force"
        exit 0
fi
if [ "${1:-}" = "--force" ]
then
        rm -f "$PIN"
fi

if ! remote="$(curl -fsSL --retry 3 "$BASE/VERSION" 2>&1)"
then
        die "no build is published at $BASE yet ($remote). Run 'make publish' in the game's repository."
fi
remote="$(printf '%s' "$remote" | tr -d '[:space:]')"
[[ "$remote" =~ ^[0-9A-Za-z][0-9A-Za-z._-]{0,63}$ ]] || die "unexpected VERSION: '$remote'"
if [ "$remote" = "$live" ] && [ "${1:-}" != "--force" ]
then
        exit 0
fi
# pinned by hand, or by a build that did not start: only a different build ends the latter
if [ -f "$PIN" ] && { ! grep -q '^failed ' "$PIN" || [ "$(cat "$PIN")" = "failed $remote" ]; }
then
        exit 0
fi

incoming="$(mktemp -d "$ROOT/.incoming.XXXXXX")"
trap 'rm -rf "$incoming"' EXIT
curl -fsSL --retry 3 -o "$incoming/hexisland.tar.gz" "$BASE/hexisland.tar.gz"
curl -fsSL --retry 3 -o "$incoming/hexisland.tar.gz.sha256" "$BASE/hexisland.tar.gz.sha256"
(cd "$incoming" && sha256sum --quiet -c hexisland.tar.gz.sha256) || die "checksum mismatch"
mkdir "$incoming/release"
tar -xzf "$incoming/hexisland.tar.gz" -C "$incoming/release" --strip-components=1 --no-same-owner
[ -f "$incoming/release/web/index.html" ] || die "archive is missing the website"
# the assets are replaced one by one; if this archive is not the one VERSION names, try again later
got="$("$incoming/release/hexisland-server" -version)" || die "the server does not run on this machine"
[ "$got" = "$remote" ] || die "archive is $got, not $remote yet, retrying next time"

was_up="$(health)"
chmod 755 "$incoming/release"
rm -rf "${ROOT:?}/releases/$remote"
mv "$incoming/release" "$ROOT/releases/$remote"
touch "$ROOT/releases/$remote"
rm -f "$PIN"
switch_to "$remote"

# On the first install the service is not running yet, so there is nothing to wait for.
if [ -n "$was_up" ]
then
        for ((i = 0; i < WAIT; i++))
        do
                [ "$(health)" = "ok $remote" ] && break
                sleep 1
        done
        if [ "$(health)" != "ok $remote" ]
        then
                echo "failed $remote" > "$PIN"
                old="$(previous "$remote")"
                [ -n "$old" ] || die "$remote did not come up and there is no earlier build"
                switch_to "$old"
                # never a candidate for --rollback
                rm -rf "${ROOT:?}/releases/$remote"
                die "$remote did not come up healthy; went back to $old. The next different build is tried again."
        fi
        echo "healthy: $remote"
fi

# keep the newest few for --rollback
ls -1t "$ROOT/releases" | { grep -vxF "$remote" || true; } | tail -n +"$KEEP" | while read -r old
do
        rm -rf "${ROOT:?}/releases/$old"
done
