// LET YOURSELF IN. Starts everything, keeps the rooms joined up, and draws one frame after another.
import * as THREE from 'three';
import { Gfx, U, join } from './gfx.js';
import { initAssets, progress, calm as easy, lean, packUp } from './assets.js';
import { Player, Controls, ease } from './player.js';
import { loadFigure, Figure } from './figure.js';
import { Door } from './room.js';
import { Yard } from './rooms/yard.js';
import { Hall } from './rooms/hall.js';
import { Sitting } from './rooms/sitting.js';
import { Forest } from './rooms/forest.js';
import { Bath, Sea } from './rooms/bath.js';
import { Ball } from './rooms/ball.js';
import { Dining } from './rooms/dining.js';
import { Kitchen } from './rooms/kitchen.js';
import { Court } from './rooms/court.js';
import { Library } from './rooms/library.js';
import { Sky } from './rooms/sky.js';
import { Attic } from './rooms/attic.js';
import { Dark } from './rooms/dark.js';
import { Desk } from './rooms/last.js';
import { hallPictures, portraits, keepPicture } from './pictures.js';
import { Sound } from './sound.js';
import { Tour } from './tour.js';
import { UI } from './ui.js';
import { G as S } from './g.js';

const Q = new URLSearchParams(location.search), DEV = Q.has('dev');
const canvas = document.getElementById('view');
const KINDS = { yard: Yard, hall: Hall, sitting: Sitting, forest: Forest, bath: Bath, sea: Sea, ball: Ball, dining: Dining, kitchen: Kitchen, court: Court, library: Library, sky: Sky, attic: Attic, dark: Dark, desk: Desk };
const ORDER = Object.keys(KINDS), WANT = Q.get('rooms') ? Q.get('rooms').split(',') : ORDER;
// what has to be there before a room can be let into the house
const NEED = { yard: ['hall'], hall: ['sitting'], sitting: ['forest'], forest: ['sitting', 'bath'], bath: ['forest', 'sea'], sea: ['ball'], ball: ['dining'], dining: ['kitchen'], kitchen: ['court'], court: ['library'], library: ['court', 'sky'], sky: ['attic'], attic: ['sky', 'dark'], dark: ['yard', 'sky'], desk: ['yard'] };
const JOINS = ['yard.front-hall.front', 'hall.end-sitting.hall', 'sitting.wall-forest.wall', 'forest.bath-bath.forest', 'bath.sea-sea.bath', 'sea.ball-ball.sea', 'ball.dining-dining.ball', 'dining.kitchen-kitchen.dining', 'kitchen.court-court.kitchen', 'court.library-library.court', 'library.sky-sky.lib', 'sky.attic-attic.sky', 'attic.dark-dark.attic', 'dark.nursery-yard.nursery'];
const LOOKS = ['attic.moon-sky.moon', 'dark.moon-sky.moon'];

let gfx, player, ctl, tour, ui; const rooms = {}, G = window.__g = { S, rooms, U, THREE, Figure, Door, join };
try { gfx = new Gfx(canvas); } catch (e) { document.body.classList.add('no'); throw e; }
// the graphics card can go away under us (a driver starting again, a laptop waking up). When it is back, so is the front gate
canvas.addEventListener('webglcontextrestored', () => { let was = 0; try { was = Number(sessionStorage.getItem('gone')); sessionStorage.setItem('gone', Date.now()); } catch { /* no memory allowed: once is enough */ } if (Date.now() - was > 30000) location.reload(); });
initAssets(gfx); { const i = gfx.gl.getExtension('WEBGL_debug_renderer_info'), n = i ? String(gfx.gl.getParameter(i.UNMASKED_RENDERER_WEBGL)) : ''; if (/Intel|Iris|UHD|Mali|Adreno|SwiftShader|Basic Render|Vega \d+ Graphics|Radeon\(TM\) Graphics/i.test(n) && !/Arc/i.test(n)) { lean.on = true; gfx.scale = .7; gfx.samples = 2; } }
player = new Player(); ctl = new Controls(canvas); Object.assign(S, { gfx, player, ctl, rooms, Door }); Object.assign(G, { gfx, player, ctl });
const nextFrame = () => new Promise((r) => requestAnimationFrame(r));

async function boot() {
  const snd = S.snd = G.snd = new Sound(); ui = G.ui = new UI(); if (!DEV) ui.first(); tour = S.tour = G.tour = new Tour(); await Promise.all([loadFigure(), snd.load(true)]); const rest = snd.load(false);
  const first = WANT.slice(0, DEV ? 2 : 1); for (const n of first) await fetchRoom(n);
  player.put(rooms[first[0]], 0, 0, first[0] === 'yard' ? 10.2 : -1, 0, 0); wire(); fit(); await meet();
  requestAnimationFrame(frame); await nextFrame(); await nextFrame(); if (DEV) ui.hide(); else ui.title(); if (DEV) await hallPictures();
  for (const n of WANT.slice(first.length)) { await fetchRoom(n); wire(); await meet(); if (n === 'hall') await hallPictures(); if (n === 'dining') await portraits(); if (!DEV) { keepPicture(n); await tend(); } } wire(true); await meet(); S.all = true; packUp(); await rest; ui.loaded();
}
// Which rooms have their light on the card: the one you are in, two back and three on, going round (the yard comes after the desk),
// and any other that can be seen from here through open doors.
// A pack can belong to two rooms (the attic's is also the sky's).
const RING = ORDER.length; let tending = null, again = false;
const close_ = (n, from) => { const f = (ORDER.indexOf(n) - ORDER.indexOf(from) + RING) % RING; return f <= 3 || f >= RING - 2; };
function tend() {
  if (DEV) return null; if (tending) { again = true; return tending; }
  tending = (async () => { do { again = false; const at = player.room.name, seen = new Set([...views()].map((w) => w.room.name)); const keep = new Set(), all = new Set(); for (const n of ORDER) { const p = rooms[n]?.loaded && rooms[n].pack; if (!p) continue; all.add(p); if (close_(n, at) || seen.has(n)) keep.add(p); } for (const p of all) if (!keep.has(p)) p.sleep(); easy.on = window.__frames > 2; const i = ORDER.indexOf(at); for (let k = 0; k < RING; k++) { const p = rooms[ORDER[(i + k) % RING]]?.pack; if (p && keep.has(p) && !p.awake) { await p.wake(); if (again) break; } } } while (again); })().catch((e) => { console.warn('light', e.message); setTimeout(tend, 2000); }).finally(() => { tending = null; }); return tending;
}
G.tend = tend;
// fetch it, build it, and give the graphics card its pictures one at a time so nothing stutters
async function fetchRoom(n) {
  easy.on = window.__frames > 2; const r = rooms[n] = new KINDS[n](); await r.load(); const T = new Set(); for (const s of [r.scene, r.fx]) s.traverse((o) => { for (const m of [].concat(o.material || [])) for (const u of Object.values(m.uniforms || {})) { const t = u && u.value; if (t && t.isTexture && !t.isCubeTexture && !t.isRenderTargetTexture && !t.isDepthTexture && t.image) T.add(t); } }); const calm = window.__frames > 2;
  for (const t of T) { try { gfx.r.initTexture(t); if (t.image instanceof ImageBitmap) t.image.close(); if (t.isCompressedTexture) for (const m of t.mipmaps) m.data = null; } catch { /* it will be sent when it is drawn */ } if (calm) await nextFrame(); } try { player.cam.updateMatrixWorld(); await gfx.r.compileAsync(r.scene, player.cam); await gfx.r.compileAsync(r.fx, player.cam); } catch (e) { console.warn('compile', n, e.message); } if (calm) await nextFrame(); easy.on = calm; await r.after?.(); r.loaded = true; if (DEV) console.log('room', n);
}
// Joining the rooms makes new things in them (whoever is falling past the library, the door to the nursery). Have the card build those
// too, and draw everything once where nobody can see it, so that the first time you do see it is like any other.
const met = new WeakSet();
async function meet() {
  for (const r of Object.values(rooms)) for (const s of r.loaded ? [r.scene, r.fx] : []) {
    const fresh = []; s.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine) && !met.has(o)) { met.add(o); fresh.push(o); } }); if (!fresh.length) continue;
    try { await gfx.r.compileAsync(s, player.cam); } catch (e) { console.warn('compile', r.name, e.message); }
    for (let i = 0; i < fresh.length; i++) { gfx.once(s, fresh[i]); if (i % 6 === 5 && window.__frames > 2) await nextFrame(); }
  }
}
const linked = new Set();
function wire(all) {
  const port = (s) => { const [r, d] = s.split('.'); return rooms[r]?.loaded ? rooms[r].doors[d] : null; };
  for (const j of JOINS) { const [a, b] = j.split('-').map(port); if (a && b && !a.to) join(a, b); }
  for (const j of LOOKS) { const [a, b] = j.split('-').map(port); if (a && b && !a.to) { a.to = b; a.look = true; a.link(); } }
  for (const n of ORDER) { const r = rooms[n]; if (!r?.loaded || linked.has(n)) continue; if (!all && !NEED[n].every((k) => rooms[k]?.loaded || !WANT.includes(k))) continue; linked.add(n); r.link?.(); r.ready = true; }
  if (rooms.desk?.loaded && rooms.yard?.ready) rooms.yard.last.link();
}

// a view of this room from the eye, and of the rooms its open doorways lead to
function* views() {
  const seen = new Set([player.room]); const first = { room: player.room, eye: player.eye.clone(), dir: player.dir.clone(), size: player.size, here: true }; yield first; const q = [first];
  while (q.length && seen.size < 6) { const v = q.shift(); for (const p of v.room.portals) { if (!p.open || !p.to || seen.has(p.to.room)) continue; seen.add(p.to.room); const w = { room: p.to.room, via: p.to, here: false, eye: v.eye.clone().applyMatrix4(p.warp), dir: v.dir.clone().transformDirection(p.warp), size: v.size * p.scale }; q.push(w); yield w; } }
}
// what is under the dot in the middle of the picture
const v = new THREE.Vector3();
function aim() {
  let best = null, bd = 1e9; const s = player.size;
  for (const t of player.room.things) { if (t.on && !t.on()) continue; v.copy(t.at).sub(player.eye); const d = v.dot(player.dir); if (d < 0 || d > (t.reach || 2) * s) continue; const off = Math.sqrt(Math.max(0, v.lengthSq() - d * d)); if (off < t.r && d < bd) { bd = d; best = t; } }
  return best;
}
function use() { const t = aim(); if (t) t.use(); else player.room.onUse?.(player); }
G.aim = aim; G.use = use; G.views = views;

// ---------------------------------------------------------------- keep up: fewer dots before fewer frames
const pace = { t: 0, n: 0, wait: 2 };
function keepUp(real) {
  if (DEV || document.hidden || real > .25) return; pace.wait -= real; pace.t += real; pace.n++; if (pace.n < 45) return; const ms = pace.t / pace.n * 1000; pace.t = pace.n = 0; if (pace.wait > 0) return;
  if (ms > 19.5 && gfx.scale > .5) { gfx.scale = Math.max(.5, gfx.scale * (ms > 30 ? .78 : .88)); pace.wait = 1.5; pace.low = performance.now(); if (gfx.scale < .72) gfx.samples = 2; } else if (ms < 17.2 && gfx.scale < 1 && performance.now() - (pace.low || 0) > 25000) { gfx.scale = Math.min(1, gfx.scale * 1.08); pace.wait = 6; }
}
const fit = () => gfx.resize(innerWidth, innerHeight, Math.max(.5, Math.min(devicePixelRatio, 2, Math.sqrt(4.2e6 / (innerWidth * innerHeight)))));
let last = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const real = (t - last) / 1000; last = t; const stop = ui.paused; const dt = stop ? 0 : Math.min(.05, real || .016); U.uTime.value += dt; U.uDt.value = dt; if (!stop) keepUp(real);
  fit(); S.dt = dt; S.time += dt;
  if (stop) { S.snd.duck = .25; S.snd.mix(real, [...views()]); draw(0); return; } S.snd.duck = ui.up ? .6 : 1;
  if (!window.__hold) { let k = ctl.read(); if (tour.on) { S.watching = true; k = tour.read(dt); } else S.watching = false; if (ui.up) k = { mx: 0, mz: 0, dyaw: Math.sin(S.time * .23) * .00016, dpitch: Math.cos(S.time * .19) * .00005 }; player.update(dt, k); if (k.use) use(); } else player.pose();
  draw(dt); ui.tick(real, ui.up || tour.on ? null : aim());
}
function draw(dt) {
  player.lens(innerWidth / innerHeight); gfx.r.info.reset(); const V = [...views()];
  if (dt) for (const w of V) { if (!w.room.ready && !w.here) continue; w.room.tick(dt, w); w.room.scene.updateMatrixWorld(); w.room.fx.updateMatrixWorld(); }
  Object.assign(gfx.look, LOOK, player.room.look); const L = gfx.look; if (S.fade > 0) L.black = Math.max(L.black, S.fade); const W = [...views()]; for (const w of W) if (w.room.loaded) w.room.shadows?.(gfx); if (dt) S.snd?.mix(dt, W);
  gfx.world(player.room, player.cam); gfx.finish(dt || .016, player.cam); window.__frames = (window.__frames || 0) + 1; G.dt = dt;
}
const LOOK = { ...gfx.look };

// ---------------------------------------------------------------- the whole house, back to how it was
S.fade = 1; S.reset = async () => { S.fade = 1; const y = rooms.yard?.pack; if (y && !y.awake) await y.wake(); for (const n of ORDER) if (n !== 'yard' && rooms[n]?.ready) rooms[n].reset?.(); rooms.yard?.again(); player.free = true; player.size = 1; player.crouch = 0; player.kick = 0; player.roll = 0; player.put(rooms.yard, 0, 0, 10.2, 0, 0); if (S.snd) S.snd.jumped = true; tend(); };
S.restart = () => { for (const n of ORDER) if (n !== 'yard' && rooms[n]?.ready) rooms[n].reset?.(); if (tour.on) { tour.stop(); ui.title(); } };
S.write = () => ui.write(); player.onCross = () => { if (S.snd) S.snd.jumped = true; tour.crossed(); tend(); };
player.steps = (what, p, hit) => { const r = p.room, k = r.surface?.(p.p) || 'wood'; if (!S.snd) return; if (what === 'step') S.snd.step(k, { gain: (p.crouch > .5 ? .22 : p.speed > 2.9 ? .75 : .5) * (r.loud || 1), rate: r.stepRate?.(p) || 1 }); else if (what === 'land') { S.snd.step(k, { gain: Math.min(1, .5 + hit * .1), rate: .8 }); S.snd.step(k, { gain: .4, when: .03, rate: .9 }); } else S.snd.step(k, { gain: .3, rate: 1.15 }); };
boot().catch((e) => { console.error(e); window.__err = String(e.stack || e); document.body.classList.add('no'); });
