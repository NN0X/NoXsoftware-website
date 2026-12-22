# NoXsoftware.pl

My personal self-hosted website: a dwm desktop in the browser, with zsh, htop, nvim and a (partly)
working Firefox, showing my projects. Every page also exists as plain HTML for search engines,
visitors without JavaScript and anyone who prefers a normal website.

C/C++ still rules. The website is TypeScript because browsers insist.

## Stack

- [Astro](https://astro.build) 7, TypeScript, static output only
- Served by Apache2 on a Raspberry Pi (Ubuntu Server) behind Cloudflare
- No runtime dependencies besides the self-hosted Ubuntu Mono font

## Working on it

```sh
npm ci
npm run dev       # local dev server
npm run verify    # lint, type check, tests, build (what CI runs)
npm run data      # refresh src/data/repos.json from GitHub (deploys do this themselves)
npm run wasm      # rebuild the Brutus and Cicero demos (needs Emscripten on PATH)
npm run f1:fixture  # synthetic F1 ratings into public/data/ (needs Python 3.12+)
```

Pushing to `master` deploys: `.github/workflows/deploy.yml` publishes the build and the Pi picks it
up within five minutes ([`server/README.md`](server/README.md) has the Pi side). The easter-egg
media in `public/media/` comes from the old site via `scripts/encode-media.sh` (needs ffmpeg).

The in-browser demos are the real C++ from Brutus-Encryption and CiceroTokenizer, compiled with
Emscripten at the commits pinned in `scripts/build-wasm.sh`. The output in `public/wasm/` is
committed, so the site builds without Emscripten; `tests/wasm.test.ts` checks it against the
native CLIs.

The F1 ratings are not part of the build. The Pi re-runs
[F1Ratings](https://github.com/NN0X/F1Ratings) on a systemd timer after race weekends and publishes
`/data/f1.json`, which the f1 window, `f1ratings` and `/projects/f1ratings/` read at runtime; see
[`server/README.md`](server/README.md). Without the file they say the ratings are not generated yet.

[The Hexagon Island](https://island.noxsoftware.pl) is a separate program on the same Pi, at
`island.noxsoftware.pl`; the `hexisland` window on tag `game` shows it in a frame, which the game
server allows for this site only (so not for `localhost`). See [`server/README.md`](server/README.md).

The repo data needs no maintenance. Every deploy, and a scheduled one each day, runs `npm run data`,
so new public repos, commits and activity show up on their own; the committed
`src/data/repos.json` is only the fallback when GitHub cannot be reached. The script lists public
repos through the GitHub API, then reads each one with a history-only
`git clone --filter=blob:none`. It also picks up the few files the shell shows (`extras` in
`src/data/projects.json`): the real dwm config, the scripts from Arch-Utility-Scripts that do
something, the Advent of Code 2025 README, and trees from ChristmasTree's `tree.py`, which it runs
with Python. A featured repo that is private keeps its last known data;
`"private": true` in `src/data/projects.json` hides links to its code and commits. Offline, or where the
API is not reachable, it reuses the previous list or takes one explicitly:
`npm run data -- --repos A,B,C`.

Featured projects and their write-ups (`src/data/projects.json`, `src/content/projects/`) stay
hand-written; any other public repo gets a generated page.

## Where things live

| Path | What |
|---|---|
| `src/content/projects/{en,pl}/*.md` | Hand-written project write-ups, one per language |
| `src/data/projects.json` | Featured projects: order, dashboard key, licence, code excerpt location |
| `src/data/repos.json` | Generated: activity, commits, file trees and excerpts for every public repo |
| `src/pages/` | Routes; `/pl/…` mirrors `/…` |
| `src/components/` | The plain pages |
| `src/scripts/desktop/` | The desktop: window manager, bar, dmenu and the zsh, htop, nvim, f1, game and Firefox windows |
| `src/lib/` | Code shared by both: highlighting, the activity chart, strings in both languages |
| `wasm/` | Bindings that expose Brutus and Cicero to JavaScript |
| `public/wasm/` | Generated: the compiled demos and Cicero's 2^16 dictionary |
| `server/` | Runs on the Pi: the deploy pull script, the F1 ratings refresh, the game server's updates, and their systemd units |
| `public/media/` | Generated: the re-encoded easter-egg videos and error-page memes |
| `public/.htaccess` | Apache config: redirects from the old URLs, error page, cache headers |
| `docs/overhaul/` | Design decisions and the original clickable mockup |

## Code style

Same as my C/C++ repos: Allman braces, 8-space indents, camelCase functions and variables,
PascalCase types, UPPER_CASE constants. ESLint enforces it (`npm run lint`).

## License

NoXsoftware.pl is under [Apache 2.0](LICENSE.md) license and [Common Clause](NOTICE.md).

### Commercial use

No idea why somebody would use website specifically created by me for me. Still feel free to copy, but remember that Common Clause applies.
