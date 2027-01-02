import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkCatalog } from "./expected.mjs";
import { routeForGame } from "./arcade-catalog.mjs";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// Publish target defaults to the site repo root (one level above build/), so
// `npm run build` regenerates the hub pages in place. Override with --root=<path>.
const rootArgument = process.argv.find((a) => a.startsWith("--root="))?.slice(7);
const outputRoot = rootArgument ? resolve(projectRoot, rootArgument) : resolve(projectRoot, "..");
const sourceRoot = join(projectRoot, "src");
const data = JSON.parse(readFileSync(join(sourceRoot, "content", "site-data.json"), "utf8"));
const { site, artist, games, albums, psych } = data;

const escapeHtml = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const safeJson = (value) => JSON.stringify(value).replaceAll("<", "\\u003c");
const hash = (buffer) => createHash("sha256").update(buffer).digest("hex").slice(0, 12);

// Catalog art keeps stable filenames, but /assets/** is served
// `immutable, max-age=1y`. Without a versioned URL a returning visitor keeps
// the art they already cached, so replacing a card silently shows them a mix
// of old and new images. Stamp each URL with a hash of its own bytes: the URL
// changes only when the picture actually changes.
const assetVersions = new Map();
function versioned(urlPath) {
  if (assetVersions.has(urlPath)) return assetVersions.get(urlPath);
  const file = join(outputRoot, urlPath.replace(/^\//, ""));
  const stamped = existsSync(file) ? `${urlPath}?v=${hash(readFileSync(file)).slice(0, 8)}` : urlPath;
  assetVersions.set(urlPath, stamped);
  return stamped;
}
const routeForAlbum = (album) => `/music/${album.slug}/`;
const external = 'target="_blank" rel="noopener noreferrer"';

// The pages the build does not write but does dress: it puts the site's fonts and
// stylesheet, its header and its footer between the `<!-- site:… -->` markers in each
// of them, and leaves everything else in the file alone. A game's own page (one you
// download from, not one you play on) also gets its picture, at `<!-- site:shot -->`.
const dressedPages = [
  ...albums.map((album) => ({ file: join("music", album.slug, "index.html"), current: "music" })),
  ...["murderpop-greatest-hits", "bring-an-umbrella", "sill", "deep-house", "house-fighter", "flying-fish", "sugar-pull", "the-red-ones", "take-as-directed", "the-second-skater",
    "all-eight", "youll-grow-into-them", "formal-wear-for-a-fistfight", "on-the-other-hand", "quiet-hours",
    "no-dogs-in-hell", "half-past-cat", "sold-separately", "last-one-down", "wave-back", "many-happy-returns", "home-before-dark", "you-break-it-you-bought-it", "settle-down", "second-tracks", "no-net", "drop-it", "priced-to-move", "see-you-at-noon", "maximum-jerk"].map((slug) => ({
    file: join(slug, "index.html"),
    current: "games",
    game: slug,
  })),
  { file: "404.html", current: "" },
];

const bannerWide = [800, 1200, 1600, 2160];
const bannerTall = [640, 960];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function validateData() {
  assert(existsSync(outputRoot), `Missing output root: ${outputRoot}`);
  checkCatalog(assert);

  for (const [label, records] of [["game", games], ["album", albums]]) {
    const slugs = records.map((item) => item.slug);
    assert(new Set(slugs).size === slugs.length, `Duplicate ${label} slug found`);
    for (const item of records) {
      assert(item.slug && item.title && item.summary && item.image, `Incomplete ${label} record: ${item.slug || "unknown"}`);
      assert(existsSync(join(outputRoot, item.image.slice(1))), `Missing ${label} image: ${item.image}`);
    }
  }

  for (const game of games) {
    assert(existsSync(join(outputRoot, routeForGame(game).slice(1), "index.html")), `Missing game route: ${routeForGame(game)}`);
    if (game.featured) {
      // The homepage shows its games as wide banners, so a featured game needs one.
      assert(game.banner && game.bannerAlt, `Featured game needs "banner" and "bannerAlt": ${game.slug}`);
    }
    if (game.banner) {
      assert(existsSync(join(outputRoot, game.banner.slice(1))), `Missing banner: ${game.banner}`);
      for (const [shape, widths] of [["wide", bannerWide], ["tall", bannerTall]]) {
        for (const width of widths) {
          for (const ext of ["avif", "webp"]) {
            const tier = `assets/banners/${game.slug}-${shape}-${width}.${ext}`;
            assert(existsSync(join(outputRoot, tier)), `Missing banner size /${tier}: run "py -3 build/qa/catalog-art.py build --only=${game.slug}"`);
          }
        }
      }
    }
  }

  for (const album of albums) {
    assert(existsSync(join(outputRoot, "music", album.slug, "index.html")), `Missing album route: ${routeForAlbum(album)}`);
  }

  assert(!safeJson(data).toLowerCase().includes("blackthorn"), "Blackthorn must not appear in canonical data");
}

function buildAssets() {
  const hubRoot = join(outputRoot, "assets", "hub");
  mkdirSync(hubRoot, { recursive: true });

  for (const name of readdirSync(hubRoot)) {
    if (/^qualiacology\.[a-f0-9]{12}\.(css|js)$/.test(name)) {
      unlinkSync(join(hubRoot, name));
    }
  }

  // Where each banner is held when its frame is not 3:1. One line per banner, from
  // site-data, because the pages may not carry inline styles.
  const bannerFocus = games
    .filter((game) => game.banner)
    .map((game) => `[data-banner="${game.slug}"] img { object-position: ${Number(game.bannerFocus ?? 50)}% 50%; }`)
    .join("\n");

  const css = Buffer.concat([
    readFileSync(join(sourceRoot, "site.css")),
    Buffer.from(`\n/* Banner focus, written by the build from site-data.json. */\n${bannerFocus}\n`),
  ]);
  const js = readFileSync(join(sourceRoot, "site.js"));
  const cssName = `qualiacology.${hash(css)}.css`;
  const jsName = `qualiacology.${hash(js)}.js`;
  writeFileSync(join(hubRoot, cssName), css);
  writeFileSync(join(hubRoot, jsName), js);
  return { css: `/assets/hub/${cssName}`, js: `/assets/hub/${jsName}` };
}

let builtAssets;

// The menu, in the order it is read. Connect is the foot of whatever page you are on.
const navItems = [
  ["/games/", "Games", "games"],
  ["/music/", "Music", "music"],
  ["/psychopharmacology/", "Psychopharmacology", "psych"],
  ["#connect", "Connect", "connect"],
];

function header(current, { audio = false } = {}) {
  const currentAttr = (key) => (key === current ? ' aria-current="page"' : "");
  return `
  <a class="skip-link" href="#main-content">Skip to content</a>
  <header class="site-header">
    <div class="container header-row">
      <a class="brand" href="/"${currentAttr("home")}>
        <span class="brand-mark" aria-hidden="true">Q.</span>
        <span class="brand-word">Qualiacology</span>
      </a>
      <nav class="desktop-nav" aria-label="Primary navigation">
        ${navItems.map(([href, label, key]) => `<a class="nav-link" href="${href}"${currentAttr(key)}>${label}</a>`).join("\n        ")}
        <a class="button button-outline button-small external-link" href="${escapeHtml(site.discord)}" ${external}>Discord</a>
      </nav>
      ${audio ? `<button class="audio-toggle" type="button" data-audio-toggle data-audio-src="/assets/audio/jelly-strobe-instrumental-v280.mp3" aria-pressed="false">
        <span class="audio-bars" aria-hidden="true"><i></i><i></i><i></i></span><span data-audio-label>Sound off</span>
      </button>
      ` : ""}<button class="menu-button" type="button" data-menu-open aria-expanded="false" aria-controls="site-menu">Menu<span class="menu-icon" aria-hidden="true"></span></button>
    </div>
  </header>
  <dialog class="mobile-dialog" id="site-menu" data-menu-dialog aria-label="Menu">
    <div class="dialog-shell">
      <div class="dialog-head">
        <a class="brand" href="/">
          <span class="brand-mark" aria-hidden="true">Q.</span>
          <span class="brand-word">Qualiacology</span>
        </a>
        <button class="dialog-close" type="button" data-menu-close>Close</button>
      </div>
      <nav class="dialog-nav" aria-label="Mobile navigation">
        <a href="/"${currentAttr("home")}>Home</a>
        ${navItems.map(([href, label, key]) => `<a href="${href}"${currentAttr(key)}>${label}</a>`).join("\n        ")}
        <a class="external-link" href="${escapeHtml(site.discord)}" ${external}>Discord</a>
      </nav>
    </div>
  </dialog>`;
}

function footer() {
  const links = [
    [`mailto:${escapeHtml(site.email)}`, "Email", false],
    [escapeHtml(site.instagram), "Instagram", true],
    [escapeHtml(site.discord), "Discord", true],
    [escapeHtml(artist.suno), "Suno", true],
    [escapeHtml(artist.tiktok), "TikTok", true],
    [escapeHtml(artist.youtube), "YouTube", true],
  ];
  return `
  <footer class="site-footer" id="connect">
    <div class="container">
      <div class="footer-top">
        <div class="footer-intro">
          <h2>Connect</h2>
          <p>Email me, DM me on Instagram or come hang out on Discord.</p>
        </div>
        <nav class="footer-links" aria-label="Social and contact links">
          ${links.map(([href, label, out]) => `<a${out ? ' class="external-link"' : ""} href="${href}"${out ? ` ${external}` : ""}>${label}</a>`).join("\n          ")}
        </nav>
      </div>
      <div class="footer-base">
        <a class="brand" href="/">
          <span class="brand-mark" aria-hidden="true">Q.</span>
          <span class="brand-word">Qualiacology</span>
        </a>
        <p>${escapeHtml(site.owner)}</p>
      </div>
    </div>
  </footer>`;
}

function fontPreloads() {
  return `<link rel="preload" href="/assets/fonts/fraunces-italic-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/manrope-latin.woff2" as="font" type="font/woff2" crossorigin>`;
}

function head({ title, description, path, schema, image = "/assets/og/qualiacology-og-v20261128.jpg", preloadImage = "" }) {
  const url = `${site.origin}${path}`;
  return `
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#09090b">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${url}">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="manifest" href="/assets/site.webmanifest">
  ${fontPreloads()}${preloadImage}
  <link rel="stylesheet" href="${builtAssets.css}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Qualiacology">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${site.origin}${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Qualiacology. Studying what it feels like to be alive.">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${site.origin}${image}">
  <script type="application/ld+json">${safeJson(schema)}</script>
  <script src="${builtAssets.js}" defer></script>`;
}

function page({ current, title, description, path, schema, main, bodyClass = "", preloadImage = "" }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>${head({ title, description, path, schema, preloadImage })}
</head>
<body class="${bodyClass}" data-page="${current}" data-game-count="${games.length}" data-album-count="${albums.length}">
${header(current, { audio: true })}
${main}
${footer()}
</body>
</html>
`;
}

// `sizes` must describe the real width of the slot the picture sits in. Nothing checks
// which file the browser picked, so one that under-asks silently upscales the art.
// The column is 85rem, and the rem grows with the window (site.css, `html`): from
// 1500px wide the column is 46.75vw + 707px, and from 2125px it stops at 1700px.
const slotSizes = {
  full: "(min-width: 2125px) 1700px, (min-width: 1500px) calc(46.75vw + 707px), 94vw",
  half: "(min-width: 2125px) 835px, (min-width: 1500px) calc(23vw + 346px), (min-width: 768px) 46vw, 92vw",
  third: "(min-width: 2125px) 545px, (min-width: 1500px) calc(15.2vw + 228px), (min-width: 992px) 30vw, (min-width: 640px) 46vw, 92vw",
  beside: "(min-width: 2125px) 930px, (min-width: 1500px) calc(25.6vw + 386px), (min-width: 896px) 54vw, 94vw",
};
const cardSizes = {
  games: slotSizes.third,
  albums: "(min-width: 2125px) 403px, (min-width: 1500px) calc(11.3vw + 168px), (min-width: 992px) 22vw, 32vw",
  homeAlbums: "(min-width: 2125px) 545px, (min-width: 1500px) calc(15.2vw + 228px), (min-width: 768px) 30vw, 44vw",
};

function catalogPicture(item, type, { eager = false, sizes = cardSizes[type] } = {}) {
  const isGame = type === "games";
  const widths = isGame ? [480, 800, 1200] : [360, 600, 900];
  // Intrinsic size must match the real art (16:9 games, 1:1 albums) so the
  // browser reserves the right box and nothing shifts while images load.
  const dimensions = isGame ? [800, 450] : [600, 600];
  const loading = eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';

  if (item.image.endsWith(".svg")) {
    return `<img src="${escapeHtml(versioned(item.image))}" width="${dimensions[0]}" height="${dimensions[1]}" alt="${escapeHtml(item.alt)}" ${loading} decoding="async">`;
  }

  const root = `/assets/catalog/${type}/${item.slug}`;
  const src = (width, ext) => `${escapeHtml(versioned(`${root}-${width}.${ext}`))} ${width}w`;
  const set = (ext) => widths.map((width) => src(width, ext)).join(", ");
  return `<picture>
    <source type="image/avif" srcset="${set("avif")}" sizes="${sizes}">
    <source type="image/webp" srcset="${set("webp")}" sizes="${sizes}">
    <img src="${escapeHtml(versioned(item.image))}" width="${dimensions[0]}" height="${dimensions[1]}" alt="${escapeHtml(item.alt)}" ${loading} decoding="async">
  </picture>`;
}

// A game's wide banner. Below `tallBelow` a phone gets the 4:3 cut of it instead of a
// sliver of the whole width; the stylesheet switches the frame at the same width.
function bannerPicture(game, { sizes, tallBelow = "", eager = false }) {
  const root = `/assets/banners/${game.slug}`;
  const set = (shape, widths, ext) =>
    widths.map((width) => `${escapeHtml(versioned(`${root}-${shape}-${width}.${ext}`))} ${width}w`).join(", ");
  const loading = eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
  const tall = tallBelow
    ? `<source media="(max-width: ${tallBelow})" type="image/avif" srcset="${set("tall", bannerTall, "avif")}" sizes="92vw">
    <source media="(max-width: ${tallBelow})" type="image/webp" srcset="${set("tall", bannerTall, "webp")}" sizes="92vw">
    `
    : "";
  return `<picture>
    ${tall}<source type="image/avif" srcset="${set("wide", bannerWide, "avif")}" sizes="${sizes}">
    <source type="image/webp" srcset="${set("wide", bannerWide, "webp")}" sizes="${sizes}">
    <img src="${escapeHtml(versioned(game.banner))}" width="2160" height="720" alt="${escapeHtml(game.bannerAlt)}" ${loading} decoding="async">
  </picture>`;
}

// "MURDERPOP: GREATEST HITS" is set as a name and the line under it.
function splitTitle(title) {
  const at = title.indexOf(": ");
  return at === -1 ? [title, ""] : [title.slice(0, at), title.slice(at + 2)];
}

// The line under a featured name is spread to the name's own width, letter by letter.
function spreadLetters(text) {
  return [...text].map((letter) => (letter === " " ? '<i class="gap"></i>' : `<i>${escapeHtml(letter)}</i>`)).join("");
}

// Keep the device in the same spot on every card.
function gameFacts(game) {
  return [
    game.kind === "windows" ? "Windows" : game.touch ? "Browser · Touch or desktop" : "Desktop browser",
    game.duration,
    game.unreleased ? "Not out yet" : "",
  ].filter(Boolean);
}

function featureBlock(game) {
  const trailer = game.trailer;
  const [name, line] = splitTitle(game.title);
  const note = game.unreleased ? "Not out yet" : game.kind === "windows" ? "Windows download" : "";
  return `<article class="feature" data-catalog-game="${escapeHtml(game.slug)}">
          <div class="feature-media" data-banner="${escapeHtml(game.slug)}">
            ${bannerPicture(game, { sizes: slotSizes.full, tallBelow: "47.99rem", eager: true })}
          </div>
          <p class="eyebrow feature-eyebrow">Featured game</p>
          <h2 class="feature-title">
            <a href="${routeForGame(game)}"><span class="feature-name">${escapeHtml(name)}</span>${line ? `<span class="visually-hidden">: ${escapeHtml(line)}</span><span class="feature-line" aria-hidden="true">${spreadLetters(line)}</span>` : ""}</a>
          </h2>${game.featureLine ? `
          <p class="feature-summary">${escapeHtml(game.featureLine)}</p>` : ""}
          <p class="feature-actions">
            <span class="button button-gold button-arrow" aria-hidden="true">${game.kind === "windows" || game.unreleased ? "View game" : "Play game"}</span>${trailer ? `
            <a class="trailer-link" href="${escapeHtml(trailer.src)}" data-feature-trailer="${escapeHtml(game.title)}" data-poster="${escapeHtml(trailer.poster)}" data-captions="${escapeHtml(trailer.captions)}">Watch trailer <span class="trailer-runtime">${escapeHtml(trailer.duration)}</span></a>` : ""}${note ? `
            <span class="feature-note">${escapeHtml(note)}</span>` : ""}
          </p>
        </article>`;
}

function bannerCard(game) {
  return `<li data-catalog-game="${escapeHtml(game.slug)}">
            <article class="banner-card">
              <div class="banner-media" data-banner="${escapeHtml(game.slug)}">
                ${bannerPicture(game, { sizes: slotSizes.half })}
              </div>
              <h3 class="banner-title"><a href="${routeForGame(game)}">${escapeHtml(game.title)}</a><span class="arrow" aria-hidden="true"></span></h3>
              <p class="card-summary">${escapeHtml(game.summary)}</p>
            </article>
          </li>`;
}

function gameCard(game, index, { eager = false } = {}) {
  const facts = gameFacts(game);
  const secondary = game.secondary
    ? `<a class="cover-listen" href="${escapeHtml(game.secondary.href)}">${escapeHtml(game.secondary.label)}<span class="visually-hidden"> for ${escapeHtml(game.title)}</span></a>`
    : "";
  const platforms = game.kind === "windows" ? "windows" : game.touch ? "browser touch" : "browser";
  return `<li data-filter-kind="${escapeHtml(game.group)}" data-platforms="${platforms}" data-catalog-game="${escapeHtml(game.slug)}">
    <article class="work-card">
      <div class="card-media">
        ${catalogPicture(game, "games", { eager })}
      </div>
      <div class="card-body">
        <p class="card-kicker">${escapeHtml(game.descriptor)}</p>
        <h2 class="card-title">${escapeHtml(game.title)}</h2>
        <p class="card-summary">${escapeHtml(game.summary)}</p>
        <div class="card-foot">
          <a class="card-action" href="${routeForGame(game)}">${escapeHtml(game.actionLabel)}<span class="visually-hidden">: ${escapeHtml(game.title)}</span></a>${secondary}
          <p class="card-meta">${facts.map(escapeHtml).join(" · ")}</p>
        </div>
      </div>
    </article>
  </li>`;
}

// Read the track names from the album page so search follows the published list.
function trackNames(album) {
  const html = readFileSync(join(outputRoot, "music", album.slug, "index.html"), "utf8");
  const list = html.match(/<ol class="tracks">([\s\S]*?)<\/ol>/)?.[1] || "";
  return [...list.matchAll(/<li id="(track-\d+)">([\s\S]*?)<\/li>/g)].flatMap(([, id, row]) => {
    const title = row.match(/<strong>([\s\S]*?)<\/strong>/)?.[1];
    if (!title) return [];
    const name = title.replace(/<span class="visually-hidden">.*?<\/span>|<[^>]*>/g, "").replaceAll("&amp;", "&");
    return [[id, name]];
  });
}

function coverCard(album, { eager = false, sizes = cardSizes.albums, detail = false } = {}) {
  const facts = [album.tracks && `${album.tracks} tracks`, album.duration].filter(Boolean);
  const url = album.youtube || album.listen;
  const service = url.includes("youtube.com") ? "YouTube" : "Suno";
  return `<li data-catalog-album="${escapeHtml(album.slug)}"${detail ? ` data-tracks="${escapeHtml(JSON.stringify(trackNames(album)))}"` : ""}>
    <article class="cover-card">
      <div class="cover-media">
        ${catalogPicture(album, "albums", { eager, sizes })}
      </div>
      <h3 class="cover-title"><a href="${routeForAlbum(album)}">${escapeHtml(album.title)}</a></h3>${detail ? `
      <p class="card-summary">${escapeHtml(album.summary)}</p>
      <p class="track-match" hidden></p>
      <div class="card-foot">
        <a class="cover-listen external-link" href="${escapeHtml(url)}" ${external}>${service}<span class="visually-hidden"> · Listen to ${escapeHtml(album.title)}</span></a>
        <p class="card-meta">${facts.map(escapeHtml).join(" · ")}</p>
      </div>` : ""}
    </article>
  </li>`;
}

// The Discord, live: site.js writes how many people are online in the server right now,
// read from its public widget. Until then the line is empty and holds its place, so
// nothing moves when the number lands; if the number never comes it stays empty.
function discordPresence() {
  return `<p class="discord-presence" data-discord-presence="${escapeHtml(site.discordServer)}"></p>`;
}

// The invite code at the end of site.discord. Discord counts the server's members on it,
// and site.js writes that count over the round number the page is built with.
function discordInvite() {
  return new URL(site.discord).pathname.split("/").filter(Boolean).pop();
}

function homepage() {
  const featuredGames = games.filter((item) => item.featured);
  const featuredAlbums = albums.filter((item) => item.featured);
  const [feature, ...otherGames] = featuredGames;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: site.name,
        url: `${site.origin}/`,
        description: site.description,
      },
      {
        "@type": "Person",
        name: site.owner,
        url: `${site.origin}/`,
        jobTitle: "Psychopharmacology researcher, musician, and game creator",
        sameAs: [site.instagram, artist.youtube, artist.tiktok, artist.suno],
      },
    ],
  };

  const main = `<main id="main-content">
    <section class="hero">
      <div class="container">
        <div class="masthead">
          <h1>${escapeHtml(site.thesis).replace(/\balive\b/, "<em>alive</em>")}</h1>
          <p class="role-line">${escapeHtml(site.role).replace(/[A-Za-z]+-[A-Za-z]+/g, (word) => `<span class="nowrap">${word}</span>`)}</p>
        </div>
        ${featureBlock(feature)}
      </div>
    </section>

    <section class="section" id="games" aria-labelledby="games-title">
      <div class="container">
        <div class="section-head">
          <h2 id="games-title">Games</h2>
          <a class="more-link" href="/games/">All games</a>
        </div>
        <ul class="banner-list" data-featured-games="${featuredGames.length}">
          ${otherGames.map((item) => bannerCard(item)).join("\n          ")}
        </ul>
      </div>
    </section>

    <section class="section" id="music" aria-labelledby="music-title">
      <div class="container">
        <div class="section-head">
          <h2 id="music-title">Music</h2>
          <a class="more-link" href="/music/">All music</a>
        </div>
        <ul class="cover-list home-covers" data-featured-albums="${featuredAlbums.length}">
          ${featuredAlbums.map((item) => coverCard(item, { sizes: cardSizes.homeAlbums })).join("\n          ")}
        </ul>
      </div>
    </section>

    <section class="section" id="community" aria-labelledby="community-title">
      <div class="container">
        <div class="strip">
          <h2 class="strip-title" id="community-title">The Psychopharmacology Server</h2>
          <div class="strip-copy">
            <p>We study medication, help people, and chill with friends.</p>
            ${discordPresence()}
          </div>
          <a class="button button-outline button-arrow" href="/psychopharmacology/">About the server</a>
        </div>
      </div>
    </section>
  </main>`;

  return page({
    current: "home",
    title: "Qualiacology | Psychopharmacology, Games & Murder Pop",
    description: site.description,
    path: "/",
    schema,
    main,
    bodyClass: "home-page",
  });
}

function psychopharmacologyPage() {
  const description = "The Psychopharmacology Server. We study medication, help people, and chill with friends.";
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Psychopharmacology | Qualiacology",
    url: `${site.origin}/psychopharmacology/`,
    description,
    about: ["Psychopharmacology", "Peer support", "Psychiatric medicine"],
  };

  // Numbers are a CSS counter on .rules-list, never emitted here — see site.css.
  const rules = psych.rules.items
    .map(
      (rule) => `
          <li>
            <h3>${escapeHtml(rule.title)}</h3>
            <p>${escapeHtml(rule.note)}</p>
          </li>`,
    )
    .join("");

  // The game about what this page is about (`psych.game` in site-data.json), between the facts and the rules:
  // its card, its name and its lines. The whole block is one link to the game's own page.
  const game = psych.game ? games.find((item) => item.slug === psych.game.slug) : null;
  assert(!psych.game || game, `psych.game names a game that is not in the catalog: ${psych.game?.slug}`);
  const gameFeature = game
    ? `
    <section class="section" aria-labelledby="psych-game-title">
      <div class="container">
        <article class="aside-feature aside-feature-game">
          <div class="aside-feature-media">
            ${catalogPicture(game, "games", { sizes: slotSizes.beside })}
          </div>
          <div class="aside-feature-body">
            <p class="eyebrow">${escapeHtml(psych.game.eyebrow)}</p>
            <h2 id="psych-game-title"><a href="${routeForGame(game)}">${escapeHtml(game.title)}</a></h2>
            ${psych.game.lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("\n            ")}
            <span class="more-link" aria-hidden="true">${escapeHtml(psych.game.action)}</span>
          </div>
        </article>
      </div>
    </section>
`
    : "";

  const main = `<main id="main-content">
    <section class="page-head">
      <div class="container">
        <h1>The Psychopharmacology Server</h1>
        <p class="page-deck">We study medication, help people, and chill with friends.</p>
        <div class="button-row">
          <a class="button button-gold external-link" href="${escapeHtml(site.discord)}" ${external}>Join the Discord</a>
          <a class="button button-outline external-link" href="${escapeHtml(site.chatgptGroup)}" ${external}>ChatGPT group chat</a>
        </div>
        <dl class="fact-row">
          <div><dt data-discord-members="${escapeHtml(discordInvite())}">3,000<span class="fact-plus">+</span></dt><dd>members</dd></div>
          <div><dt>Saturdays · 4 PM ET</dt><dd>Live voice chats</dd></div>
          <div class="fact-live"><dt class="visually-hidden">In the server now</dt><dd>${discordPresence()}</dd></div>
        </dl>
      </div>
    </section>
${gameFeature}
    <section class="section" id="rules" aria-labelledby="rules-title">
      <div class="container">
        <div class="section-head">
          <h2 id="rules-title">${escapeHtml(psych.rules.title)}</h2>
        </div>
        <ol class="rules-list">${rules}
        </ol>
        <p class="rules-thanks">${escapeHtml(psych.rules.copy)}</p>
      </div>
    </section>

    <section class="section" aria-labelledby="notice-title">
      <div class="container">
        <aside class="server-notice">
          <p class="eyebrow" id="notice-title">${escapeHtml(psych.notice.eyebrow)}</p>
          <p class="notice-body">${escapeHtml(psych.notice.body)}</p>
          <p class="notice-lede">${escapeHtml(psych.notice.lede)}</p>
          <p class="notice-answer">${escapeHtml(psych.notice.answer)}</p>
        </aside>
      </div>
    </section>
  </main>`;

  return page({
    current: "psych",
    title: "Psychopharmacology | Qualiacology",
    description,
    path: "/psychopharmacology/",
    schema,
    main,
  });
}

function catalogSearch(label) {
  return `<label class="catalog-search">
            <span class="visually-hidden">${label}</span>
            <input type="search" data-search placeholder="${label}" autocomplete="off" maxlength="100" spellcheck="false">
          </label>`;
}

function emptyResults(label) {
  return `<div class="empty-results" hidden>
          <p>No ${label} found.</p>
          <button type="button" class="button button-outline" data-reset>Show all ${label}</button>
        </div>`;
}

function gamesPage() {
  const description = `${games.length} games by ${site.owner}. Play in your browser or download a game for Windows.`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Games | Qualiacology",
    url: `${site.origin}/games/`,
    description,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: games.length,
      itemListElement: games.map((game, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: game.title,
        url: `${site.origin}${routeForGame(game)}`,
      })),
    },
  };

  const main = `<main id="main-content">
    <section class="page-head">
      <div class="container catalog-heading">
        <h1>Games</h1>
        <div class="catalog-tools">
          ${catalogSearch("Find a game")}
          <select aria-label="Platform" data-platform>
            <option value="all">All platforms</option>
            <option value="browser">Browser</option>
            <option value="touch">Touch controls</option>
            <option value="windows">Windows</option>
          </select>
        </div>
      </div>
    </section>

    <section class="catalog" aria-label="All games">
      <div class="container">
        <div class="filter-shell">
          <fieldset>
            <legend class="visually-hidden">Filter the games</legend>
            <button class="filter-button" type="button" data-filter="all" aria-pressed="true">All ${games.length}</button>
            <button class="filter-button" type="button" data-filter="action" aria-pressed="false">Action</button>
            <button class="filter-button" type="button" data-filter="horror" aria-pressed="false">Horror</button>
            <button class="filter-button" type="button" data-filter="worlds" aria-pressed="false">Worlds &amp; toys</button>
          </fieldset>
          <p class="filter-status" data-filter-status aria-live="polite">Showing ${games.length} games.</p>
        </div>
        <ul class="catalog-grid" data-game-catalog="${games.length}">
          ${games.map((item, index) => gameCard(item, index, { eager: index < 3 })).join("\n")}
        </ul>
        ${emptyResults("games")}
      </div>
    </section>
  </main>`;

  return page({
    current: "games",
    title: "Games | Qualiacology",
    description,
    path: "/games/",
    schema,
    main,
  });
}

function musicPage() {
  const description = `${albums.length} albums by ${artist.name} and Doopliss. Listen to the songs and watch the videos for HANDFULL.`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Music | Qualiacology",
    url: `${site.origin}/music/`,
    description,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: albums.length,
      itemListElement: albums.map((album, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "MusicAlbum",
          name: album.title,
          url: `${site.origin}${routeForAlbum(album)}`,
          ...(album.tracks ? { numTracks: album.tracks } : {}),
        },
      })),
    },
  };

  const main = `<main id="main-content">
    <section class="page-head">
      <div class="container catalog-heading">
        <div>
          <h1>${escapeHtml(artist.name)}</h1>
          <p class="page-deck">I make murder pop. If you’re going to play one of my songs at your wedding, please listen to the whole thing first.</p>
        </div>
        <div class="button-row music-links">
          <a class="button button-gold external-link" href="${escapeHtml(artist.suno)}" ${external}><span><span class="follow-label">Follow on </span>Suno</span></a>
          <a class="button button-outline external-link" href="${escapeHtml(artist.tiktok)}" ${external}>TikTok</a>
          <a class="button button-outline external-link" href="${escapeHtml(artist.youtube)}" ${external}>YouTube</a>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="music-catalog-title">
      <div class="container">
        <div class="section-head music-heading">
          <h2 id="music-catalog-title">Albums</h2>
          ${catalogSearch("Find an album or song")}
          <span class="visually-hidden" data-filter-status role="status"></span>
        </div>
        <ul class="cover-list album-grid" data-album-catalog="${albums.length}">
          ${albums.map((item, index) => coverCard(item, { eager: index < 4, detail: true })).join("\n")}
        </ul>
        ${emptyResults("albums")}
      </div>
    </section>

    <section class="section" aria-labelledby="goodbye-title">
      <div class="container">
        <article class="aside-feature">
          <div class="aside-feature-media">
            <img src="${escapeHtml(versioned("/assets/og/instead-of-the-goodbye-1200x630.jpg"))}" width="1200" height="630" alt="" loading="lazy" decoding="async">
          </div>
          <div class="aside-feature-body">
            <p class="eyebrow">Oswegatchie Hills · August 1 · 5:54</p>
            <h2 id="goodbye-title"><a href="/instead-of-the-goodbye/">Instead of the Goodbye</a></h2>
            <p>I walked a mile talking into a phone with no signal. Here are the pictures, the messages I couldn’t send and the song that came out of it.</p>
            <span class="more-link" aria-hidden="true">Take the walk</span>
          </div>
        </article>
      </div>
    </section>
  </main>`;

  return page({
    current: "music",
    title: "Music | Qualiacology",
    description,
    path: "/music/",
    schema,
    main,
  });
}

function sitemap() {
  const routes = [
    ["/", "1.0"],
    ["/psychopharmacology/", "0.9"],
    ["/games/", "0.9"],
    ["/music/", "0.9"],
    ...games.map((game) => [routeForGame(game), "0.8"]),
    ...games.filter((game) => game.secondary).map((game) => [game.secondary.href, "0.7"]),
    ["/scratch/out-of-shot/", "0.7"],
    ...albums.map((album) => [routeForAlbum(album), "0.7"]),
    ["/spooky/", "0.8"],
    ["/instead-of-the-goodbye/", "0.7"],
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map(([route, priority]) => `  <url><loc>${site.origin}${route}</loc><priority>${priority}</priority></url>`).join("\n")}
</urlset>
`;
}

function write(relativePath, contents) {
  const target = join(outputRoot, relativePath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, contents, "utf8");
}

// Put the site's own parts into a page somebody wrote by hand: what goes in its <head>,
// the header, and the footer. Everything outside the markers is left exactly as it is.
function dress({ file, current, game: slug }) {
  const target = join(outputRoot, file);
  assert(existsSync(target), `Missing page to dress: ${file}`);
  let html = readFileSync(target, "utf8");
  const newline = html.includes("\r\n") ? "\r\n" : "\n";
  const parts = {
    head: `  ${fontPreloads()}
  <link rel="stylesheet" href="${builtAssets.css}">
  <script src="${builtAssets.js}" defer></script>`,
    header: header(current),
    footer: footer(),
  };
  if (slug) {
    const game = games.find((item) => item.slug === slug);
    assert(game, `No game called ${slug} in site-data.json for ${file}`);
    // The wide banner where the game has one, across the page; its card beside the words where it doesn't,
    // or where the banner was made from a 16:9 picture for the homepage only (pageShot: "card").
    parts.shot = game.banner && game.pageShot !== "card"
      ? bannerPicture(game, { sizes: slotSizes.full, tallBelow: "47.99rem", eager: true })
      : catalogPicture(game, "games", { eager: true, sizes: slotSizes.beside });
  }
  for (const [name, content] of Object.entries(parts)) {
    const open = `<!-- site:${name} -->`;
    const close = `<!-- /site:${name} -->`;
    const start = html.indexOf(open);
    const end = html.indexOf(close);
    assert(start !== -1 && end > start, `${file} needs the markers ${open} and ${close} (see build/docs/design-system.md)`);
    const body = content.replace(/^\n+/, "").replace(/\s+$/, "").replaceAll("\n", newline);
    html = `${html.slice(0, start + open.length)}${newline}${body}${newline}  ${html.slice(end)}`;
  }
  writeFileSync(target, html, "utf8");
}

validateData();
builtAssets = buildAssets();
write("index.html", homepage());
write(join("psychopharmacology", "index.html"), psychopharmacologyPage());
write(join("games", "index.html"), gamesPage());
write(join("music", "index.html"), musicPage());
write("sitemap.xml", sitemap());
for (const dressed of dressedPages) dress(dressed);

for (const file of ["index.html", join("psychopharmacology", "index.html"), join("games", "index.html"), join("music", "index.html"), "sitemap.xml"]) {
  const contents = readFileSync(join(outputRoot, file), "utf8");
  assert(!contents.toLowerCase().includes("blackthorn"), `Forbidden Blackthorn reference in ${file}`);
}

console.log(`Built Qualiacology hub: ${games.length} games, ${albums.length} releases, ${dressedPages.length} pages dressed`);
console.log(`CSS ${builtAssets.css}`);
console.log(`JS  ${builtAssets.js}`);
