# qualiacology.com

This folder is the website. Whatever reaches `main` is live about a minute later: Netlify
does it, and there is no other way to deploy. To undo something, redeploy an earlier deploy
in the Netlify UI.

## Rules

1. **Nothing goes live until Alex has asked for it. He doesn't have to say "ship it".** Any
   words that plainly mean he wants it on the site count, such as telling you to publish it
   or put it up, and so does asking up front, like "then ship it when you're done" in a
   first prompt. Once he has asked, don't wait for the exact words and don't ask him again:
   merge as soon as CI is green, run nothing else first, and open the live page. If he
   hasn't asked, it doesn't go live: work on a branch and stop at the open pull request.
   Alex, 30 Dec 2026: "often i basically tell AI to do it using different language. And then
   they wait for the exact words or ask me another question." And: "i don't want it to be
   the default, because sometimes ai has done it when i haven't asked." The rule is here
   because "when i wanted it on my website, AI would start running a million checks again
   that would take forever."
2. **Words and pictures.** Leave Alex's own alone, and other creators' words too. The rest
   should make people want to play the game or hear the album. There's no formula for that.
   Alex, 28 Nov 2026: "Most of my website was written by AI. So if something sounds too meta,
   it probably isn't something I want."
   On the public pages for NIGHT MARE, MANY HAPPY RETURNS, HOME BEFORE DARK and
   YOU BREAK IT, YOU BOUGHT IT, leave the story for players to discover. Answer Alex's
   questions about the games directly, including twists and endings.
3. **The build makes some pages.** `index.html`, `games/`, `music/`, `psychopharmacology/`
   and `sitemap.xml` come from `build/`: never edit them directly. Everything else is edited
   by hand: game folders, `music/<slug>/`, `_redirects`, `_headers`, `404.html`. The build
   also writes the header and footer on album pages, download pages and `404.html`, between
   `<!-- site:… -->` markers: edit outside those, then run the
   build.

## Updating a game

Each game is made in its own folder in `C:\Projects`, with its own GitHub repo. Commit and
push there first. Then, here:

```sh
git status && git pull        # changes you didn't make: another session is working here, so stop
git checkout -b <game>-<what>
# bring in the new version, one of the two ways below
node build/scripts/static-server.mjs --root=. --port=4173
# open http://localhost:4173/<game>/ and see it start. That's the whole check:
# no preflight, no QA sweep, no new tests.
git add <what you changed> && git commit -m "<GAME>: <what changed>"
git push -u origin <branch> && gh pr create --fill
# once he has asked for it to go live: gh pr merge --squash --delete-branch
# then open https://qualiacology.com/<game>/?cb=1 and see it start
```

**A game you play on its page.** Build it if it has a build step, then run its
`build-site-copy.mjs` (in its `tools` folder, or beside the game):

```sh
node tools/build-site-copy.mjs C:/Projects/qualiacology
```

It writes the page here, so never edit that page by hand. Some of these scripts ignore the
path and always write to `C:\Projects\qualiacology`.

**A game you download.** Its page here is written by hand. Its zip is on this repo's GitHub
releases.

1. In the game's folder, package it (usually `package.ps1`, `package.sh`, `pack.sh` or
   `build.ps1 Package` in `Tools`), then zip it with `Tools/site_zip.py`. If the game has no
   script for that, zip it yourself, as one folder named after the game.
2. Unpack the zip into an empty folder and run that copy.
3. From here, `gh release create <game>-v<version> <zip>`, with the zip named as it was last
   time. A file has to be under 2 GB, so a bigger game is several zips that unpack into one
   folder.
4. Put the new version in the game's download lines in `_redirects`, and the new size on its
   page.

A picture, trailer or sound that `_headers` marks `immutable` needs a new file name when you
replace it, or anyone who has been here before keeps the old one.

## Where the games are

A game's folder in `C:\Projects` has the same name as its folder here, give or take capitals
and dashes (`sugar-pull` is `SugarPull`), and its own AGENTS.md has the details. If there's no
such folder, the copy here is the only one: edit it here. Never copy from
`C:\Archive\Projects`. These are the exceptions:

| game | folder in `C:\Projects` | what's different |
|---|---|---|
| al-dente | | no script: copy `src/`, keep the `index.html` here |
| all-eight | `3D-PLATFORMER-DIRECTED-BY-GPT` | |
| both-ends | `GAME-DIRECTED-BY-ASTRA-6.3` | `node tools/build-site-copy.mjs <site>` includes the film and record player |
| bring-an-umbrella | `Still` | comes from `Release\Website`, never `Release\Windows`. Zip it from here: `build/scripts/pack-bring-an-umbrella.py` |
| deep-house | | zip it from here: `build/scripts/pack-deep-house.py`. `FourthSitter` is the old game |
| drop-it | `GOTY-3D-PLATFORMER-DIRECTED-BY-GPT` | |
| fetch | | no script: copy `src/`, keep the `index.html` here. Its repo is public |
| formal-wear-for-a-fistfight | `sexy-bayonetta-like-directed-by-gpt` | |
| grand-ruin | | `npm run build:site`, then copy `dist/site` to `arcade-games/grand-ruin/` |
| half-past-cat | `The Ultimate Game` | |
| home-before-dark | `RACING-GAME-DEVELOPED-BY-OPUS-5-6` | |
| house-fighter | `LoadBearing` | |
| kickmoon | | no script: copy `game/`, keep the `index.html` here |
| last-one-down | `The Ultimate Skateboarding Game` | raise `ProjectVersion` in `Config\DefaultGame.ini` first |
| let-yourself-in | `the-house` | |
| look-behind-you | | its `build-site-copy.mjs` also writes `netlify/functions/look-behind-you-scores.mjs`, which keeps its shared top 10 |
| loose-end | `LOOSE-END-PC` | no script: copy over the files that are here |
| many-happy-returns | `FPS-DIRECTED-BY-OPUS-5-6` | |
| nightlash | `NIGHTLASH-PC-Source` | no script: copy `dist/index.html`, keep the `<head>` here. The notes and zip beside it come from `NIGHTLASH-PC` |
| no-dogs-in-hell | `The Ultimate FPS Game` | |
| priced-to-move | `PRICED TO MOVE` | `py -3 Tools/site_zip.py Release/<version>` makes both ZIPs and verifies the combined game folder. |
| no-net | `BEST-DIRECTED-BY-GPT` | `Studio\pack.ps1` builds `Release`. Zip its contents inside one `NO NET` folder. |
| on-the-other-hand | `Fable-5-2-BEST-GAME-EVER-MADE` | `bash Tools/pack.sh`, then `py -3 Tools/site_zip.py <folder>` makes the zip (one `ON THE OTHER HAND` folder) |
| pasta | | one card on the games page for this, `spaghetti`, `spaghetti-sunshine` and `al-dente`. Each keeps its own address and saves |
| protect-yourself-at-all-times | `the-ultimate-surprise` | |
| quiet-hours | `OPUS-5-6-BEST-GAME-EVER-MADE` | `bash Tools/pack.sh Shipping`, then `py -3 Tools/site_zip.py <version> <folder>` makes both ZIPs and checks them. |
| spooky | none | repeats five games' lines from `site-data.json`: change both |
| take-as-directed | `DIRECTED-BY-CLAUDE` | also on the psychopharmacology page: `psych.game` in `site-data.json` |
| the-red-ones | `Sugarwake` | |
| the-second-skater | `DIRECTED-BY-GPT` | `piano/` is its `Release\For June - The Piano.html` with the site's title and link preview |
| thoroughbred-liars | | the copy here is the newer one: never copy over it. Its source is on its ChatGPT Site |
| threshold | | kept off the games page on purpose |
| wave-back | `DIRECTED-BY-OPUS-5-6` | |
| you-break-it-you-bought-it | `beautiful` | |
| youll-grow-into-them | `clay-paper-mario-like-directed-by-gpt` | |

## Changing the site itself

That's the catalog, the words, styles and pictures, and adding or removing a game or album.
Read the one guide in `build/docs/` that fits: `quick-changes.md` (words and the catalog),
`add-game.md`, `remove-game.md`, `add-album.md`, `images.md`, `design-system.md` (`site.css`,
`site.js`, templates), or `gotchas.md` when something fails in a weird way. The three games on
the homepage are the `featured` ones in `build/src/content/site-data.json`, the big one first.
Then run this, and ship it the same way as a game:

```sh
node build/scripts/preflight.mjs   # add --art if you touched a picture
```

## Good to know

- This repo is `duplighost/qualiacology`, and it's public. `gh` is logged in as duplighost.
- Netlify: team "Alexander Guitar", project `classy-strudel-55444b`.
- CI rebuilds the built pages and opens every route. It fails if one is out of date. It never
  deploys.
- Python is `py -3`. PowerShell 5.1 has no `&&`; Git Bash does.
