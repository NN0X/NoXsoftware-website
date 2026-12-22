# Server side (Raspberry Pi)

Three systemd timers and the game server run on the Pi. Visitors reach it through Cloudflare; deploys never
connect to it, it fetches them itself.

```
GitHub: push to master ─▶ deploy.yml builds and publishes the "site" release
                                                   │ polled every 5 min
Pi:  noxsoftware-deploy.timer ─▶ deploy/pull.sh ◀──┘
        /var/www/noxsoftware/releases/<commit>/{site,server,VERSION}
        /var/www/noxsoftware/current ─▶ releases/<commit>     (atomic symlink swap)
        Apache DocumentRoot: /var/www/noxsoftware/current/site

     noxsoftware-f1.timer (Mon + Thu 06:00) ─▶ f1/refresh.sh
        git clone/pull F1Ratings ─▶ venv ─▶ export.py
        /var/www/noxsoftware-data/f1.json  (outside the releases, so a deploy never touches it)
        Apache: /data/f1.json ─▶ read by the f1 window, `f1ratings` and /projects/f1ratings/
```

The services run their scripts from `current/server/`, so the scripts update with each deploy.
The unit files themselves only change when you copy them again (step 4 below).

## Setup

Needs Apache 2.4 with `mod_rewrite` and `mod_headers`, git, curl, and Python 3.12 or newer
(F1Ratings uses PEP 701 f-strings).

```sh
# 1. a user that owns the site and the data, nothing else
sudo useradd --system --create-home --home-dir /var/lib/noxsoftware noxsoftware
sudo mkdir -p /var/www/noxsoftware /var/www/noxsoftware-data
sudo chown noxsoftware: /var/www/noxsoftware /var/www/noxsoftware-data

# 2. the first deploy, straight from the release (later ones come from the timer)
curl -fsSL https://raw.githubusercontent.com/NN0X/NoXsoftware-website/master/server/deploy/pull.sh -o /tmp/pull.sh
sudo -u noxsoftware bash /tmp/pull.sh

# 3. Apache: see below, then
sudo a2enmod rewrite headers && sudo systemctl reload apache2

# 4. the timers
sudo cp /var/www/noxsoftware/current/server/systemd/noxsoftware-* /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now noxsoftware-deploy.timer noxsoftware-f1.timer
sudo systemctl start noxsoftware-f1.service   # first ratings now; takes a while on a Pi
journalctl -u noxsoftware-f1 -f
```

If `python3` is older than 3.12, point the ratings job at a newer one with
`Environment=F1_PYTHON=/usr/bin/python3.12` (`sudo systemctl edit noxsoftware-f1`).

## Apache

Merge this into the existing virtual host (keep its TLS and Cloudflare lines); the old site's
`DocumentRoot` is replaced by the `current` symlink.

```apache
<VirtualHost *:80>
        ServerName noxsoftware.pl
        DocumentRoot /var/www/noxsoftware/current/site
        <Directory /var/www/noxsoftware>
                # current is a symlink, and the site's .htaccess does redirects, error pages and headers
                Options FollowSymLinks
                AllowOverride All
                Require all granted
        </Directory>

        Alias /data/ /var/www/noxsoftware-data/
        <Directory /var/www/noxsoftware-data>
                Options -Indexes
                Require all granted
                Header set Cache-Control "no-cache"
        </Directory>
</VirtualHost>
```

Cloudflare sits in front; nothing else is needed there. HTML is sent with `no-cache`, so a deploy
shows up on the next page load.

## Deploys

Every push to `master`, and a scheduled run each morning, runs `.github/workflows/deploy.yml`:
refresh the repo data from GitHub, lint, type check, tests, build, then replace the assets of the
`site` release (`site.tar.gz`, its SHA-256, and `VERSION`, uploaded last). `VERSION` is a hash of
the commit and the repo data, so a run that would produce the same site publishes nothing. Release
downloads are public, so the Pi needs no GitHub token.

`pull.sh` downloads a build only when `VERSION` changed, checks the checksum and that the archive is
the commit `VERSION` names, unpacks it next to the live one and swaps the `current` symlink in one
rename. Anything wrong leaves the live site alone and the next run tries again. The three newest
releases stay on disk.

```sh
sudo -u noxsoftware /var/www/noxsoftware/current/server/deploy/pull.sh --rollback  # previous build, stays put
sudo -u noxsoftware /var/www/noxsoftware/current/server/deploy/pull.sh --force     # back to the newest build
journalctl -u noxsoftware-deploy                                                  # what the timer did
```

A deploy can also be started by hand from the repository's Actions tab ("Deploy", "Run workflow").

## F1 ratings

`f1/refresh.sh` clones or updates [F1Ratings](https://github.com/NN0X/F1Ratings), installs its
requirements into a private virtualenv (only when they change), runs it unmodified on the Kaggle
dataset ([jtrotman/formula-1-race-data](https://www.kaggle.com/datasets/jtrotman/formula-1-race-data))
through `f1/export.py`, and atomically replaces `/var/www/noxsoftware-data/f1.json`. If a run fails,
the previous file stays, so the site keeps the last good ratings.

The dataset is public and `kagglehub` downloads it without an account. Should Kaggle start
requiring one, put an API token in `/var/lib/noxsoftware/.kaggle/kaggle.json` (mode 600).

## The Hexagon Island (island.noxsoftware.pl)

```
game repository: `make publish` ─▶ uploads the "hexisland" release here
                                                   │ polled every 5 min
Pi:  noxsoftware-hexisland-update.timer ─▶ hexisland/pull.sh ◀──┘
        /var/www/hexisland/releases/<version>/{hexisland-server,web}
        /var/www/hexisland/current ─▶ releases/<version>
        touches .deployed ─▶ noxsoftware-hexisland-restart.path restarts the game
     noxsoftware-hexisland.service  127.0.0.1:8090, games in /var/lib/hexisland
        Apache: island.noxsoftware.pl ─▶ 127.0.0.1:8090
```

The game is one program that serves its own website, with no database. Its source repository is
private; the published archive holds only the program and its website, so the Pi needs no token. An
update restarts it: every game is saved move by move and the players' browsers reconnect by
themselves. If a new build does not come up within 90 seconds, `pull.sh` puts the previous one back
and waits for a different build.

### Setup

```sh
# 1. DNS: in Cloudflare, add a proxied CNAME "island" pointing to noxsoftware.pl

# 2. the first build (publish one from the game's repository first)
sudo mkdir -p /var/www/hexisland && sudo chown noxsoftware: /var/www/hexisland
sudo -u noxsoftware /var/www/noxsoftware/current/server/hexisland/pull.sh

# 3. the service, its updates and restarts
sudo cp /var/www/noxsoftware/current/server/systemd/noxsoftware-hexisland* /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now noxsoftware-hexisland.service noxsoftware-hexisland-restart.path noxsoftware-hexisland-update.timer
curl http://127.0.0.1:8090/healthz     # ok <version>

# 4. Apache: the virtual host below, then
sudo a2enmod proxy proxy_http && sudo systemctl reload apache2
```

```apache
<VirtualHost *:80>
        ServerName island.noxsoftware.pl
        # Game updates are streams: pass everything on at once. The server says something at least
        # every 20 seconds, so a silent connection is a dead one.
        ProxyPass / http://127.0.0.1:8090/ flushpackets=on timeout=60
</VirtualHost>
```

Add the same TLS and Cloudflare lines as in the main virtual host; the certificate must cover
`island.noxsoftware.pl`. Every open game holds one Apache connection, so `MaxRequestWorkers` (150 by
default) is also the limit on players and spectators at the same time.

```sh
sudo -u noxsoftware /var/www/noxsoftware/current/server/hexisland/pull.sh --rollback  # previous build, stays put
sudo -u noxsoftware /var/www/noxsoftware/current/server/hexisland/pull.sh --force     # back to the newest build
journalctl -u noxsoftware-hexisland -u noxsoftware-hexisland-update                  # what they did
sudo tar czf games.tar.gz -C /var/lib/private hexisland                              # back up the games
```

## Local development

```sh
npm run f1:fixture   # synthetic ratings, no Kaggle needed → public/data/f1.json
npm run f1           # the real thing, if Kaggle is reachable
```

Both need Python 3.12+ (`F1_PYTHON=python3.12 npm run f1:fixture` if it is not the default).
`public/data/` is git-ignored. Without the file the site says the ratings have not been
generated yet.
