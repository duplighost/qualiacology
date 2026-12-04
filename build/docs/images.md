# Images — the art pipeline and its traps

Read this before touching ANY image: card art, catalog tiers, covers, hero
art, OG images.

## Specs

- Game card master: `assets/games/<slug>-card-clean.webp` (or .jpg) at
  1280×720. Responsive tiers:
  `assets/catalog/games/<slug>-{480,800,1200}.{avif,webp}`.
- Album cover master: `assets/albums/<slug>.jpg` at 900×900. Tiers:
  `assets/catalog/albums/<slug>-{360,600,900}.{avif,webp}`.
- Every game master is exactly 1280×720 and every album master 900×900, so
  the large tiers are real re-exports, never upscales. Target file sizes in
  line with existing cards (roughly 6–30 KB at 480w). SVG cards skip the
  catalog set.
- **A wide banner**, for a game on the homepage (the three `featured` games must
  have one; any other game may) and at the top of a download game's own page.
  Master `assets/banners/<slug>-banner-v<date>.jpg` at 2160×720 (3:1), named in
  `site-data.json` as `banner`, with `bannerAlt` (the card's `alt` describes a
  different picture), `bannerFocus` (0–100: where across the picture it is held
  when its frame is narrower than 3:1) and `bannerTallFocus` (0–100: where the
  phone's 4:3 cut is taken). Tiers: `assets/banners/<slug>-wide-{800,1200,1600,2160}`
  and `<slug>-tall-{640,960}`, each `.avif` and `.webp`. The build stops with
  the command to run if one is missing. Alex's three, of 28 Nov 2026, came as
  2172×724 pictures.
- **A banner from a 16:9 picture.** The homepage's words stand on the left of the first
  banner, so a 16:9 picture cut to 3:1 puts whoever is on its left under the game's name.
  `py -3 build/qa/banner-from-picture.py <picture> <slug> <yyyymmdd>` keeps the picture whole
  on the right and carries the room on into the dark on the left; it writes the banner, the
  card and the link-preview cut (the top of that file says what to set afterwards). Such a
  game has `"pageShot": "card"` in `site-data.json`: its own page shows the 16:9 card beside
  the words (the `game-split` layout), not a banner that is two fifths dark. DEEP HOUSE's,
  of 4 Dec 2026, is the first.

## The two commands

```sh
py -3 build/qa/catalog-art.py build --only=<slug>[,<slug>]   # tiers for just these (cards, covers, banners)
py -3 build/qa/catalog-art.py build     # regenerate all tiers from site-data masters
py -3 build/qa/catalog-art.py audit     # perceptual check; REQUIRED after ANY art change
```

- **Derive every tier from the image `site-data.json` points at, never from a
  filename glob.** Not every master follows `<slug>-card-clean.*` — `fetch`
  uses `fetch-card-keyart-<hash>.webp` — so a glob silently builds that
  slug's tiers from a *different picture*. That shipped once: only the 1200w
  tier was wrong, so FETCH showed another game's art on large screens and
  nowhere else. The audit compares each tier against its master and is the
  ONLY gate that looks at pixels — build, validator, route smoke, and
  `npm run qa` all pass happily while a card shows another game's art.
- **Renaming a master orphans the OG tags on that game's own page.**
  `site-data.json` drives the hubs, but each game folder's `index.html` is a
  hand-edited static page carrying its own absolute `og:image` /
  `twitter:image` pointing at a file in `assets/`. A rename updates
  site-data and leaves those behind, and nothing catches it: build,
  validator, route smoke and the art audit all pass while every link
  preview 404s. That is exactly how FETCH lost its thumbnail — commit
  `2651319` renamed its master and `fetch/index.html` plus
  `fetch/ending/index.html` kept pointing at the old hash for weeks. After
  ANY rename, grep the old filename across `**/index.html`, and sweep the
  whole site with:

  ```sh
  # every og/twitter image URL on the site, with its live status code
  grep -rho 'content="https://qualiacology.com/[^"]*"' --include=index.html . |
    grep -iE '\.(webp|jpg|jpeg|png|gif)"' | tr -d '"' | sed 's/content=//' |
    sort -u |
    while read -r u; do
      printf '%s  %s\n' "$(curl -sI -o /dev/null -w '%{http_code}' "$u")" "$u"
    done | sort
  ```

- **OG images are jpg/png at 1200x630 in `assets/og/`, never webp.** iMessage,
  Facebook, LinkedIn and Slack do not render a WebP `og:image` — the link
  arrives with no thumbnail at all. A game page may point OG at its 16:9
  card master only if that master is a jpg; otherwise give it a
  `assets/og/<slug>-og-v<N>.jpg` cut and set `og:image:width|height` to
  match. Cropping 1280x720 to 1200x630 drops 48 rows — check what is at the
  top and bottom before centring the crop (FETCH's moon sits in the top 40px,
  so its cut comes entirely off the bottom).

- **`catalog-art.py build` with no `--only` re-encodes every tier on the site.**
  Use `--only=<slug>` for the pictures you changed. If you did run the whole
  thing, `git checkout --` the catalog paths you did not mean to change, THEN
  rebuild the hubs — the `?v=` hashes are content hashes of files on disk, so a
  rebuild BEFORE the revert bakes in hashes for files that no longer exist.

## The cache trap

**Replacing an image at the same filename does NOT reach returning visitors.**
`_headers` serves `/assets/**` with `max-age=31536000, immutable`, so a
browser that cached a card keeps showing the OLD picture — a mix of old and
new art that looks like a broken deploy. This has actually happened. The hub
build stamps catalog image URLs with a content hash (`versioned()` in
`build-site.mjs`, emitting `…webp?v=<hash>`), so changed art gets a new URL
automatically — just rebuild after swapping any image. That covers cards,
covers and banners, on the hub pages and on the pages the build dresses.
Assets the build does NOT emit (OG images, per-game assets) still need a manual
version suffix in the filename when replaced. Dropping only the `immutable` token
would not fix this; the year-long `max-age` alone prevents revalidation.
