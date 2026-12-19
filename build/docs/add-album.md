# Adding an album

Read this only when adding a music release. Same shape as adding a game,
with these differences:

1. **Cover art**: `/assets/albums/<slug>.jpg` at **900×900**, plus the
   responsive square set `/assets/catalog/albums/<slug>-{360,600}.{avif,webp}`.
   Source is usually the Suno playlist cover — it's the page's `og:image`
   (fetch the file directly; the declared `og:image:width` may lie, e.g. says
   256 when the file is 1600). `py -3` + Pillow generates all five (AVIF
   supported). Pipeline traps in `images.md` apply.

2. **Catalog entry** in `site-data.json` `albums`: slug, title, `featured`,
   image, alt, summary, tracks (or `null`), `listen` (Suno), optional `duration`
   and `youtube`. Alex’s upload description may include his own writing
   and timestamps. Suno and YouTube sometimes have different tracklists.

3. **Detail page** `music/<slug>/index.html` — copy `music/summer-people/`
   and swap content. Leave the `<!-- site:head -->`, `<!-- site:header -->`
   and `<!-- site:footer -->` markers where they are: the build fills them
   (and fails, naming the page, if one is missing). Song search reads the
   title in `<strong>` and jumps to the row’s `id="track-01"` in the
   `<ol class="tracks">` list. Use the corresponding number for each song.
   Note the validator
   walks EVERY .html under root, so this page needs a
   `<meta name="description">` ending in `.`/`!`/`?`.

4. **Bump `albums` in `build/src/content/expected.json`** — the one place
   catalog counts are declared; every checker reads it via
   `build/scripts/expected.mjs`. Forget it and the build fails immediately
   with a message naming the file.

5. Albums have **no per-album short-links** (only `/records → /music/`) —
   don't invent one.

6. **Featured order = albums array order.** The homepage shows the 3 featured
   albums in array order. To put a new release in the first featured slot,
   MOVE its entry to the top of the array (flagging `featured:true` alone
   puts it last). Keep exactly 3 featured — un-feature one to compensate; an
   un-featured album stays on `/music/`, it just leaves the homepage.

7. **No Suno link is normal** — several releases put the YouTube URL straight
   in `listen` and omit the `youtube` key entirely. Do not invent a Suno
   playlist to fill the slot; one link is the whole contract.

8. `build/scripts/route-smoke.mjs` derives album routes from `site-data.json`
   automatically — a new album needs no edit there, but its reachable-route
   total goes up by one, so re-read the number it prints rather than assuming.
