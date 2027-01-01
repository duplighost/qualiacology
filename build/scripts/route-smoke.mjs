import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { routeForGame } from "./arcade-catalog.mjs";
import { createStaticServer } from "./static-server.mjs";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const rootArgument = process.argv.find((argument) => argument.startsWith("--root="))?.slice(7);
const portArgument = Number(process.argv.find((argument) => argument.startsWith("--port="))?.slice(7) || 4175);
const reportArgument = process.argv.find((argument) => argument.startsWith("--report="))?.slice(9);
const outputRoot = rootArgument ? resolve(projectRoot, rootArgument) : join(projectRoot, "work", "qualiacology-unified-hub");
const data = JSON.parse(readFileSync(join(projectRoot, "src", "content", "site-data.json"), "utf8"));
const baseUrl = `http://127.0.0.1:${portArgument}`;
const routes = [
  "/",
  "/psychopharmacology/",
  "/games/",
  "/music/",
  ...data.games.map(routeForGame),
  ...data.albums.map((album) => `/music/${album.slug}/`),
  "/fetch/ending/",
  "/spooky/",
  "/instead-of-the-goodbye/",
  "/doopliss/",
  "/404.html",
];
// Routes that must stay gone. Case guards, the retired book, and games pulled
// from the shelf — asserted 404 so a stray file or redirect cannot quietly
// bring one back.
const retiredRoutes = [
  // Only the Arcade index is retired. Its bookmarks lead to Games on Netlify.
  "/arcade/",
  "/arcade/index.html",
  // IN EVERY DIRECTION and NO SHORE, folded into WHERE TREES MEET SEAS and taken off 2026-12-04 (live, _redirects
  // sends their addresses there; here, with the folders gone, they must stay gone)
  "/in-every-direction/",
  "/no-shore/",
  // BRITTLE CROWN, taken off 2026-12-11 (Alex: "take down the game brittle crown as well")
  "/brittle-crown/",
  "/brittle-crown/index.html",
  "/brittle-crown/download",
  "/brittlecrown",
  "/waitup/",
  "/waitup/index.html",
  "/waitup.html",
  "/wait",
  "/bell",
  "/porch",
  "/thurible/",
  "/thurible/index.html",
  "/thurible/game.js",
  "/thurible.html",
  "/thur",
  "/censer",
  "/incense",
  // HELLSPINDLE and VESPERWAKE, retired 2026-09-05 (Alex: "remove ... completely and retire them")
  "/hellspindle/",
  "/hellspindle.html",
  "/spindle",
  "/abbot",
  "/vesperwake/",
  "/vesperwake.html",
  "/hollow-bell",
  "/vesper",
  "/blackthorn-manor/",
  "/dusk",
  "/evensong.html",
  "/sing",
  "/cantor",
  "/neon-breach",
  "/neon-breach.html",
  "/Psychopharmacology/",
  "/assets/Favicon.svg",
  "/book",
  "/book.html",
  "/this-helped-someone/",
  "/this-helped-someone/index.html",
  ...[
    "afterglow",
    "afterparty-at-the-end-of-the-world",
    "cinderbloom",
    "duet",
    "duskfall",
    "echo-saint",
    "evensong",
    "everybody-leaves-in-4-4",
    "false-sun",
    "finale",
    "flare",
    "goodfire",
    "goodnight-little-gods",
    "potlight",
    "relay-eclipse",
    "starling",
    "stay",
    "sundog",
    "the-dead-keep-playing",
    "the-lag",
    "uninvited",
    "unsay-it",
    "vanta-9",
    "vesperbane",
    "ninefold-burn",
  ].map((slug) => `/${slug}/`),
  // NINEFOLD BURN's legacy .html, retired with the game. Its three vanity
  // short links (/ninefold, /burn, /nine-worlds) went to SPACEBOARDING, which
  // replaced it, and came off with SPACEBOARDING on 2026-10-27 (below).
  "/ninefold-burn.html",
  // STARLING and STAY came off the shelf 2026-08-30 with nothing replacing
  // them, so their legacy .html and every vanity short link they owned were
  // deleted rather than repointed, and are asserted gone here.
  "/starling.html",
  "/murmuration",
  "/flock",
  "/stay.html",
  "/hold",
  "/orbit",
  "/last-call",
  // The standalone BOON MOOTS and RAIN ANIMAL games were retired together.
  // Keep their old pages and vanity links dead; same-named material inside
  // other games is unrelated and intentionally remains.
  "/boon-moots/",
  "/boon-moots.html",
  "/pocket-moon",
  "/spiggot",
  "/rain-animal/",
  "/rain-animal.html",
  // LOWBELL came off the site 2026-10-21 (Alex: "can you take lowbell off the website?").
  // Its source stays in Projects\lowbell. It never had short links.
  "/lowbell/",
  "/lowbell/index.html",
  // STORMGLASS came off the site 2026-10-22 (Alex: "can we take down the game "STORMGLASS" from the website?").
  // Its source stays in Projects\stormglass. Its short link /storm went with it.
  "/stormglass/",
  "/stormglass/index.html",
  "/stormglass.html",
  "/storm",
  // Sixteen games came off the site 2026-10-27 (Alex: "could we take these games
  // down from my website"). Their own routes, legacy .html and every short link
  // they owned went with them; /horror pointed at MARROW and went too.
  ...[
    "lil-big-bang",
    "i-seent-it",
    "free-play",
    "hand-me-down",
    "lead",
    "secondhand-saint",
    "falling-open",
    "pocket-sun",
    "galaxy-sandbox",
    "party-animal",
    "marrow",
    "still",
    "pasta-mortale",
    "wick",
    "spaceboarding",
    "the-last-room",
  ].flatMap((slug) => [`/${slug}/`, `/${slug}/index.html`, `/${slug}.html`]),
  "/lbb",
  "/bang",
  "/seent",
  "/custody",
  "/horror",
  "/the-house",
  "/galaxy",
  "/sandbox",
  // "/pasta" now opens Alex's six-game PASTA collection (2026-10-28); PASTA MORTALE stays retired above.
  // "/spaghetti" was PASTA MORTALE's short link too; since 2026-10-28 it is the SPAGHETTI game's own route.
  "/party",
  "/pinata",
  "/pocketsun",
  "/rope",
  "/ninefold",
  "/burn",
  "/nine-worlds",
  "/board",
  "/drop-in",
  "/last-room",
  "/saint",
  "/vespera",
  "/dial",
  "/freeplay",
  "/pinball",
  "/handmedown",
  "/slotcars",
  // THE EATEN PATH came off the site 2026-10-30 (Alex: 'we should take "the eaten path" off my website').
  // Its source stays in Projects\eaten-path. Its legacy .html and both short links went with it.
  "/eaten-path/",
  "/eaten-path/index.html",
  "/eaten-path.html",
  "/eaten",
  "/path",
  // Games and their old shortcuts removed on 31 December 2026. (behind-you came back as look-behind-you the next day: its old address goes there.)
  ...[
    "glide",
    "tideglass",
    "rally",
    "vigil",
    "rocket-shoes",
    "skyshard",
    "no-moon",
    "thrown",
    "the-way-i-came",
    "everhouse",
    "longcase",
    "touch-and-go",
    "fold-here",
    "deadlift",
    "act-surprised",
  ].flatMap((slug) => [`/${slug}/`, `/${slug}/index.html`, `/${slug}.html`]),
  "/no-moon/codex/",
  "/no-moon/codex/index.html",
  "/no-moon-sw.js",
  "/no-moon/no-moon-sw.js",
  "/clear.html",
  "/deadlift/sw.js",
  "/rift-wake/",
  "/rift-wake",
  "/rift-wake.html",
  "/game",
  "/play",
  "/fold",
  "/fly",
  "/rocketshoes",
  "/rockets",
  "/moon-boots",
  "/behindyou",
  "/chased",
  "/tennis",
  "/duel",
  "/codex",
  "/watch",
  "/hands",
  "/tide",
  "/everhouse/download",
  "/salmon",
  "/upriver",
  "/spider",
  "/surprised",
  "/elevator",
  "/lift",
];
const results = [];
const failures = [];
const server = await createStaticServer({ root: outputRoot, port: portArgument });

try {
  for (const route of routes) {
    const response = await fetch(`${baseUrl}${route}`);
    const bytes = (await response.arrayBuffer()).byteLength;
    results.push({ route, status: response.status, type: response.headers.get("content-type"), bytes });
    if (response.status !== 200) failures.push(`${route} returned ${response.status}`);
  }

  for (const route of retiredRoutes) {
    const response = await fetch(`${baseUrl}${route}`);
    results.push({ route, status: response.status, expected: 404 });
    if (response.status !== 404) failures.push(`${route} should be a strict-case 404, got ${response.status}`);
  }

  const manifest = await fetch(`${baseUrl}/assets/site.webmanifest`);
  const manifestType = manifest.headers.get("content-type") || "";
  if (!manifestType.startsWith("application/manifest+json")) failures.push(`Manifest MIME is ${manifestType}`);
} finally {
  await new Promise((resolveClose) => server.close(resolveClose));
}

const reportPath = reportArgument
  ? resolve(projectRoot, reportArgument)
  : join(projectRoot, "qa", "results", "route-smoke.json");
mkdirSync(dirname(reportPath), { recursive: true });
writeFileSync(reportPath, `${JSON.stringify({ routes: results, failures }, null, 2)}\n`);

if (failures.length) {
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`Strict route smoke passed: ${routes.length} reachable routes, ${retiredRoutes.length} intentional case/retired 404s`);
}
