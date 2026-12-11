# qualiacology.com

The repo root is the served site. Netlify deploys every push to `main` within about a
minute. There is no other deploy path and no branch protection. Rollback is redeploying
an earlier deploy in the Netlify UI.

## Three rules

1. **`main` is production.** Branch, PR, merge, open the live URL. Alex's "ship it" is
   merge approval: once he has said it, merge as soon as CI is green and run nothing else
   first. Without it, stop at the open PR.
2. **All copy is Alex's voice.** Reuse his lines; never invent taglines. Games other
   people made keep their own words. On 28 Nov 2026, of the site's own copy: "Most of
   my website was written by AI. So if something sounds too meta, it probably isn't
   something I want."
3. **The hub pages are generated.** `index.html`, `games/`, `arcade/`, `music/`,
   `psychopharmacology/` and `sitemap.xml` come from `build/`; never edit them directly.
   Everything else at root (game folders, `music/<slug>/`, `_redirects`, `_headers`,
   `404.html`) is static and hand-edited. The build also dresses the album pages, the
   pages of games you download and `404.html`: it writes the site's header, footer and
   stylesheet between their `<!-- site:… -->` markers. Edit outside the markers, then
   run the build.

## Shipping a game change (the common case)

```sh
git status && git pull        # changes you did not make = another session mid-flight: stop
git checkout -b <game>-<what>
# Put the new files in <game>/ (see the table below). The site's own index.html carries
# the site shell (title, meta; no link home on game pages): keep it, or re-shell the new one.
node build/scripts/static-server.mjs --root=. --port=4173
#   open http://localhost:4173/<game>/ and see it boot. That is the whole check.
git add <game>/ && git commit -m "<GAME>: <what changed>"
git push -u origin <branch> && gh pr create --fill
# CI runs. On "ship it": gh pr merge --squash --delete-branch, then open
# https://qualiacology.com/<game>/?cb=<anything> and confirm it boots.
```

No preflight, no QA sweep, no new tests. `build/qa/` holds boot checks for a few games;
run one only if you changed how that game boots.

## Changing the hub

Catalog entries, hub copy, templates, `site.css`, `site.js`, images, adding or removing
a game or album, which three games are on the homepage (`featured` in `site-data.json`:
the first is the big one, and each needs a wide banner, see `images.md`):

```sh
node build/scripts/preflight.mjs   # build + validate + route smoke; add --art if you touched an image
```

then branch, PR, "ship it", merge, and check the changed routes live. Guides, read only
the one your task needs: `build/docs/quick-changes.md` (copy and catalog edits),
`add-game.md`, `remove-game.md`, `add-album.md`, `images.md` (any image),
`design-system.md` (site.css, site.js, templates), `gotchas.md`.

## Where each game's files come from

A game with its own source lives in `D:\Projects\<site folder>`, named exactly like its
folder here, and has a private GitHub repository `duplighost/<site folder>` (FETCH's is
public). Commit and push there after working on a game, then make the site copy as below.
Old copies and retired folders are in `D:\Archive`; never copy from there.

| site folder | how the site copy is made (run inside `D:\Projects\<site folder>`) |
|---|---|
| olly-olly | `node tools/build-site-copy.mjs`; never hand-edit the site copy |
| arc, thrown | `node build-site-copy.mjs`; never hand-edit the site copy |
| curfew | `node build-site-copy.mjs`; never hand-edit |
| winterline | `node tools/build-site-copy.mjs`; never hand-edit |
| iron-psalm | package source is in `source/`; `py -3 tools/build_website.py` rebuilds `publish/`, then `node build-site-copy.mjs` copies the runtime with the site shell |
| kickmoon | copy the `game/` runtime; keep the site's index.html shell |
| hearse | `node tools/build-site-copy.mjs`; never hand-edit the site copy |
| belfry | `node tools/build-site-copy.mjs <this repo>`; never hand-edit the site copy |
| skip | `node build-site-copy.mjs --site=<this repo>`; never hand-edit the site copy |
| tideglass | `node build-site-copy.mjs`; never hand-edit the site copy |
| fetch | copy the changed `src/` files; keep the site's index.html shell |
| vigil | none: the site copy here is the source. The older standalone folder is in `D:\Archive\Projects\vigil`; never copy it over the site copy |
| spooky | none: Alex's Halloween page, hand-made, not generated. It repeats the five games' lines from `site-data.json`: change both |
| strung | `node build-site-copy.mjs <this repo>`; never hand-edit the site copy |
| collateral | `node tools/build-site-copy.mjs <this repo>`; never hand-edit the site copy |
| sidechain (was last-chorus; `_redirects` sends that there) | `node tools/build-site-copy.mjs <this repo>`; never hand-edit the site copy. Its Android signing key never goes in a repository |
| tinbound | `node tools/build-site-copy.mjs <this repo>`; it copies the runtime, card and link-preview image. The offline single-file build stays separate. |
| black-lacquer | `node tools/build-site-copy.mjs <this repo>`; it copies the finished runtime, gameplay card and link-preview image. Never hand-edit the site copy. |
| the-wake | `node tools/build-site-copy.mjs <this repo>`; never hand-edit the site copy |
| where-trees-meet-seas | `node tools/build-site-copy.mjs <this repo>` (it writes the card and the link-preview picture too); never hand-edit the site copy. IN EVERY DIRECTION and NO SHORE were folded into it and taken off the site on 4 Dec 2026; their addresses lead to it (`_redirects`) |
| the-way-i-came | `node tools/build-site-copy.mjs <this repo>`; never hand-edit the site copy |
| threshold | `node tools/build-site-copy.mjs <this repo>` (it copies the link-preview image too); never hand-edit the site copy. Alex's Halloween game for his psychopharmacology Discord; not on the hub pages |
| pasta | `node tools/build-site-copy.mjs <this repo>`. One PASTA catalog card and six-game menu; three GPT Pro runtimes live in `pasta/games/`. Keep the original three local games at their existing routes and preserve their saves. Read the collection AGENTS.md for source versions. Alex requested the combined collection on 28 Oct, superseding earlier separation notes. |
| spaghetti-sunshine | `node tools/build-site-copy.mjs <this repo>`; never hand-edit the site copy. Included in PASTA; keep its direct route, without adding a separate card. |
| spaghetti | `node tools/build-site-copy.mjs <this repo>`; never hand-edit the site copy. Its original two-game opening remains available. PASTA opens its seven-level select directly. |
| al-dente | copy `src/` (and `vendor/` only if three.js changes) into `al-dente/`; keep the site's index.html shell (it self-hosts the fonts and three.js). Included in PASTA and still reachable from the original /spaghetti/ opening. |
| rally, rocket-shoes | plain copies; compare dates both ways before copying |
| starstruck | `node tools/build-site-copy.mjs --site=<this repo>` writes `starstruck/`; never hand-edit the site copy |
| murderpop | `node tools/build-site-copy.mjs <this repo>` (it copies the card too); never hand-edit the site copy |
| sill | the page here (`sill/index.html`) is hand-written. The game is a Windows desktop app built in `D:\Projects\sill`; its download is `SILL-windows.zip` on this repo's GitHub release `sill-v1.0.0` |
| murderpop-greatest-hits | the page here (`murderpop-greatest-hits/index.html`) is hand-written. The game is an Unreal game built in `C:\Projects\MURDERPOP-GREATEST-HITS` by `tools\package.ps1`; its download is `MURDERPOP-GREATEST-HITS-windows.zip` on this repo's GitHub release `murderpop-greatest-hits-v1.0.0` (one file of a release must be under 2 GB). A new build is a new release and a new tag in `_redirects` |
| bring-an-umbrella | the page here (`bring-an-umbrella/index.html`) is hand-written. The game is an Unreal game built in `C:\Projects\Still`, which makes the copy for the site itself (`Release\Website\BRING AN UMBRELLA`, only from a package that has played the whole night both ways). It is over the 2 GB a release file may be, so its download is two zips that unpack into one folder: `py -3 build/scripts/pack-bring-an-umbrella.py` makes them in `C:\Scratch\bring-an-umbrella-site` (the top of that file says why the file you start it with, `BRING AN UMBRELLA.exe` since 2 Dec 2026, is in the second). They are on this repo's GitHub release `bring-an-umbrella-v1.0.3` (the build of 05:02 on 2 Dec 2026; `v1.0.2` was the build of 20:11 on 28 Nov, `v1.0.1` the build of 17:21 that day and `v1.0.0` the build of 04:11). A new build is a new release and a new tag in the two lines in `_redirects`; change the sizes on the page if they moved |
| everhouse | The Windows download page is `everhouse/index.html`. Upload the tested `Builds/Release/EVERHOUSE-Windows.zip` from the EVERHOUSE project to a versioned release on this site’s repository and update `/everhouse/download` in `_redirects`. The page and card show the game’s actual flooded ballroom. |
| deep-house (was the-fourth-sitter; `_redirects` sends that there) | the page here (`deep-house/index.html`) is hand-written. The game is an Unreal game in `C:\Projects\DeepHouse`; its `Tools\package.ps1` makes `Release\Windows`, and `py -3 build/scripts/pack-deep-house.py` makes the two zips from it in `C:\Scratch\deep-house-site`. Unpack all of them into an empty folder and play that before uploading. It is on this repo's GitHub release `deep-house-v1.0.3` (the build of 00:23 on 4 Dec 2026; `v1.0.2` was the build of 16:09 on 3 Dec, `v1.0.1` of 09:57 on 2 Dec, `v1.0.0` of 20:18 on 1 Dec). Its pictures here are all Alex's 16:9 picture of 4 Dec 2026 (kept in `C:\Projects\DeepHouse\Alex's notes`), made by `build/qa/banner-from-picture.py` (see `images.md`). A new build is a new release and a new tag in the download lines in `_redirects`; change the sizes on the page if they moved. The old game, THE FOURTH SITTER, is in `C:\Projects\FourthSitter`: never copy from there |
| warpboard | `node tools/build-site-copy.mjs <this repo>`; never hand-edit the site copy. Its card and link-preview picture are in `assets/` here. It still loads its fonts from Google (Orbitron, Rajdhani, JetBrains Mono): hosting them here needs Alex's yes to the download |
| aurelia | `node tools/build-site-copy.mjs <this repo>`; never hand-edit the site copy. Its card and link-preview picture are in `assets/` here. Antigravity made it, in its own folder: `C:\Projects\aurelia`'s AGENTS.md says how a new build of it comes in |
| longcase | `node tools/build-site-copy.mjs <this repo>`; never hand-edit the site copy. Its card and link-preview picture are in `assets/` here. `node tools/climbbot.js` there checks the climb still reaches the top |
| house-fighter (was load-bearing, LOAD BEARING until 3 Dec 2026; `_redirects` sends that there) | the page here (`house-fighter/index.html`) is hand-written. The game is an Unreal game in `C:\Projects\LoadBearing` (private repo duplighost/load-bearing: the folder and the repo keep the old name; the project is `HouseFighter.uproject`). Its `Tools\package.ps1 -Zip` makes `Release\Windows` and zips it as one folder, `HOUSE FIGHTER`, with `HOUSE FIGHTER.exe` in it, to `C:\Scratch\house-fighter-site\HOUSE-FIGHTER-windows.zip`. It is on this repo's GitHub release `house-fighter-v1.2.0` (the build of 4 Dec 2026: Codex's finishers, announcer and hits by material, then lit windows with curtains and a wetter storm; `house-fighter-v1.1.0` was the build of 3 Dec with five fights and the battle mode, `load-bearing-v1.0.0` the three-fight build that morning). Its pictures here are all Alex's 16:9 picture of 4 Dec 2026 (kept in `C:\Projects\LoadBearing\Alex's notes`), made by `build/qa/banner-from-picture.py` (see `images.md`). A new build is a new release and a new tag in `_redirects`; change the size on the page if it moved |
| flying-fish | the page here (`flying-fish/index.html`) is hand-written. The game is an Unreal game in `C:\Projects\FlyingFish` (private repo duplighost/flyingfish). Its `Tools\package.ps1` makes `Release\Windows`, and `py -3 Tools/site_zip.py` there zips it as one folder, `FLYING FISH`, with `FLYING FISH.exe` in it, to `C:\Scratch\flying-fish-site\FLYING-FISH-windows.zip`. Unpack it into an empty folder and run that before uploading. It is on this repo's GitHub release `flying-fish-v1.0.0` (the build of 20:22 on 5 Dec 2026; Alex asked for it on the games page that day). Its card and link-preview picture are a still from a test run. The name is its working title, Alex's to change. A new build is a new release and a new tag in `_redirects`; change the size on the page if it moved |
| sugar-pull | the page here (`sugar-pull/index.html`) is hand-written. The game is an Unreal game in `C:\Projects\SugarPull` (private repo duplighost/sugarpull; Codex's first version is in `C:\Archive\Projects\SugarPull-Codex-2026-12-06`). Its `Tools\package.ps1` makes `Release\Windows`, and `py -3 Tools/site_zip.py` there zips it as one folder, `SUGAR PULL`, with `SUGAR PULL.exe` in it, to `C:\Scratch\sugar-pull-site\SUGAR-PULL-windows.zip`. Unpack it into an empty folder and run that before uploading. It is on this repo's GitHub release `sugar-pull-v1.2.0` (the build of 23:50 on 6 Dec 2026: the worlds and the table thick with sweets that answer Pip, chocolate eggs to crack, hoards on candy-floss clouds; `v1.1.0` was the build of 22:12 that day, four levels, Codex's three worlds rebuilt with their queens before the table; `v1.0.2` was the build of 17:12 on 6 Dec, `v1.0.1` of 15:37 that day, `v1.0.0` of 04:16). Its card and link-preview picture are a still from a test run. A new build is a new release and a new tag in `_redirects`; change the size on the page if it moved |
| the-red-ones | the page here (`the-red-ones/index.html`) is hand-written. The game is an Unreal game in `C:\Projects\TheRedOnes` (private repo duplighost/theredones). Its `Tools\package.ps1` makes `Release\Windows`, and `py -3 Tools/site_zip.py` there zips it as one folder, `THE RED ONES`, with `THE RED ONES.exe` in it, to `C:\Scratch\the-red-ones-site\THE-RED-ONES-windows.zip`. Unpack it into an empty folder and run that before uploading. It is on this repo's GitHub release `the-red-ones-v1.1.1` (the build of 04:40 UTC on 7 Dec 2026: a bakery's treats on the sugar, half eaten in the bitten field; `v1.1.0` was the build of 03:42 UTC that day, a title, settings, tall candy that comes down; `v1.0.5` was the build of 02:13 UTC that day, candles that go over; `v1.0.4` was the build of 01:40 UTC that day, the one with the cake; `v1.0.3` was the build of 22:43 UTC on 6 Dec, `v1.0.2` of 20:59 UTC that day, `v1.0.1` of 20:42 UTC and `v1.0.0` of 09:44 UTC). Its card and link-preview picture are a still from a test run. A new build is a new release and a new tag in `_redirects`; change the size on the page if it moved |
| brittle-crown | the page here (`brittle-crown/index.html`) is hand-written. The game is an Unreal game in `C:\Projects\BrittleCrown` (private repo duplighost/brittle-crown). Its `Tools\package.ps1` makes `Release\Windows`, and `py -3 Tools/site_zip.py` there zips it as one folder, `BRITTLE CROWN`, with `BRITTLE CROWN.exe` in it, to `C:\Scratch\brittle-crown-site\BRITTLE-CROWN-windows.zip`. Unpack it into an empty folder and run that before uploading, with `-UserDir=` somewhere in C:\Scratch so the test can't touch the save of whoever plays it on this PC. It is on this repo's GitHub release `brittle-crown-v2.1.0` (the build of 7 Dec 2026, after Alex asked whether it was dense with candy, secrets and moments, and whether what looks breakable breaks: the land filled everywhere, jars and sugar hidden in the giants, chests, fairy rings and a cookie ring, ice-cream avalanches, and everything that looks like candy cuts; `brittle-crown-v2.0.0` was the build he asked for on 6 Dec 2026: better than Codex's version and finished. A wedding-cake palace, our props in Codex's photographs, gummy hounds, Mother Molasses, the Miller's millstones and the King's pinwheel to send back with the shield; earlier that night `brittle-crown-v1.2.0` made every cookie cut and `brittle-crown-v1.1.0` brought in Codex's library and fixed the crash a minute in; `brittle-crown-v1.0.0` was that morning's). Its card and link-preview picture are a still from a test run: the road up to the palace gate. A new build is a new release and a new tag in `_redirects`; change the size on the page if it moved |
| take-as-directed | the page here (`take-as-directed/index.html`) is hand-written. The game is an Unreal game in `C:\Projects\DIRECTED-BY-CLAUDE` (the folder keeps its first name; private repo duplighost/take-as-directed). Its `Tools/package.sh` makes `Release\Windows`, and `py -3 Tools/site_zip.py` there zips it as one folder, `TAKE AS DIRECTED`, with `TAKE AS DIRECTED.exe` in it, to `C:\Scratch\take-as-directed-site\TAKE-AS-DIRECTED-windows.zip`. Unpack it into an empty folder and play that from the sink to the morning before uploading (`Tools/played.sh` with `TAD_EXE=` and `-UserDir=` in C:\Scratch, so it starts with no save). It is on this repo's GitHub release `take-as-directed-v1.0.0` (the build of 03:13 on 11 Dec 2026). Its pictures here are cut from the capsule picture Alex brought on 11 Dec 2026 (GPT-6 Pro made it; kept in the game's `Website art` folder) by `py -3 Tools/site_art.py` there. It is also on the psychopharmacology page, between the facts and the rules, at his word that day: `psych.game` in `site-data.json` names it and holds its lines. A new build is a new release and a new tag in `_redirects`; change the size on the page if it moved |
| arcade-games/grand-ruin | Run `npm run build:site` in `C:\Projects\grand-ruin` and copy `dist/site` to this folder. Its main Games card uses `playPath` to preserve the original Arcade address. |
| everything else | none: the site copy here is the only source |

## Access and machine notes

- GitHub `duplighost/qualiacology`; `gh` on this machine is logged in as duplighost.
  Each game's source also has its own private repository, `duplighost/<site folder>`.
  Netlify team "Alexander Guitar", project `classy-strudel-55444b`.
- CI (`.github/workflows/validate-site.yml`) rebuilds the hubs, validates, smoke-tests
  every route and rejects stale generated or dressed pages. It never deploys.
- PowerShell 5.1 has no `&&`; Git Bash does. Python is `py -3`.
