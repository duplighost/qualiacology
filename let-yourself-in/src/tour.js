// Somebody else has the controls. It walks the same floor with the same legs as you would and presses the same button.
import * as THREE from 'three';
import { G } from './g.js';
import { clamp, wrap, ease } from './player.js';
const V = (...a) => new THREE.Vector3(...a), PI = Math.PI, A = (v) => (Array.isArray(v) ? _t.set(...v) : v);
const _t = V(), _d = V(), _q = new THREE.Quaternion();

const to = (x, z, o = {}) => ({ k: 'to', x, z, v: 1, r: .22, max: 0, ...o });      // max 0: as long as it ought to take
const look = (at, s = 1.5, o = {}) => ({ k: 'look', at, s, ...o });
const until = (fn, o = {}) => ({ k: 'until', fn, max: 12, ...o });
const press = (at) => ({ k: 'press', at });

const WALKS = {
  *yard(R, p) {
    if (R.phase === 2) { yield* back(R, p); return; }
    yield until(() => G.time > 1, { at: [0, 2.1, 0], max: 2 }); yield look([0, 2.2, 0], 1.6); yield to(-1.6, 7.6, { look: [-.4, 1.9, 1] }); yield to(-4.4, 4.6, { look: [-1.3, 1.6, 2.4] }); yield to(-5.1, 1.2, { look: [-2.1, 1.7, .2] }); yield to(-4.9, -2.6, { look: [-1.5, 2.2, -1.6] }); yield to(-2.4, -5.4, { look: [-.2, 2.0, -2.4] }); yield to(2.8, -5.5, { look: [.4, 2.1, -2.4] }); yield to(5.3, -2.4, { look: [1.8, 2.0, -1] }); yield to(5.4, 1.4, { look: [2.1, 1.7, .3] });
    yield to(4.4, 3.7, { look: [1.4, 1.5, 1.6] }); yield to(2.0, 3.95, { look: [1.25, 1.35, 1.8], v: .7 }); yield look(() => R.sitter.g.position.clone().setY(1.30), 2.4); yield to(.35, 4.6, { look: [0, 1.6, 2.4] }); yield to(0, 3.62, { look: [0, 1.38, 2.4], r: .12, v: .7 });
    yield until(() => R.saw, { at: [0, 1.36, 2.4], max: 5 }); yield look([0, 1.36, 2.4], .5); yield look([.5, 15, 47], 1.5); yield until(() => R.visitT > 7.2 || !R.saw, { at: () => (R.giant.visible ? R.giantAt.clone().setY(18) : V(-2, 20, 46)), max: 9 }); yield look([0, 1.36, 2.4], 1.3); yield press([0, 1.32, 2.4]); yield until(() => R.front && R.front.ang > 1.05, { at: [0, 1.45, 1.6], max: 14 }); yield to(0, 1.4, { look: [0, 1.5, -6] });
  },
  *hall(R, p) {
    const far = () => V(0, 1.42, -Math.min(R.endZ, 40 - p.p.z)); if (R.st !== 'here') { yield to(0, -1.7, { look: far, v: .8 }); yield to(0, -3.1, { look: far, v: .35, until: () => R.st === 'chase' }); yield until(() => R.st !== 'wait' && R.st !== 'stretch', { at: far, max: 8 }); yield to(0, -200, { look: far, until: () => R.slammed || R.st === 'here', max: 16 }); yield look(far, .35); yield until(() => R.st === 'here', { at: () => V(0, 1.4, p.p.z + 9), max: 7 }); yield look(() => V(0, 1.4, p.p.z + 9), .5); }
    yield look(() => V(0, 1.2, -R.endZ), 1.5); yield to(0, () => -R.endZ + 1.15, { look: () => V(0, 1.2, -R.endZ), r: .35 }); if (R.door.want === 0) yield press(() => V(0, 1.15, -R.endZ)); yield until(() => R.door.ang > 1.1, { at: () => V(0, 1.4, -R.endZ - 3), max: 4 }); yield to(0, () => -R.endZ - 1.0, { look: () => V(0, 1.45, -R.endZ - 6) });
  },
  *sitting(R, p) {
    const w = [-.5, 1.45, -5.2]; yield to(0, -1.35, { look: w, v: .8 }); yield look(w, 1.3); yield to(.80, -3.55, { look: () => (R.tv ? R.tv.position : V(...w)), v: .8 }); yield look(() => (R.tv ? R.tv.position : V(...w)), 3.4); yield to(-.1, -2.9, { look: w, v: .5 }); yield until(() => R.real > .62, { at: [-.9, 1.55, -9], max: 26 }); yield to(-.1, -3.4, { look: [.6, 1.6, -9], v: .4 }); yield until(() => R.doors.wall.open, { at: [-.4, 1.8, -9], max: 26 }); yield to(-.2, -4.6, { look: [-.6, 2.2, -11], v: .6 }); yield to(-.2, -6.6, { look: [-1, 1.8, -13] });
  },
  *forest(R, p) {
    const P = R.E.path, D = R.pack.head.portals.bath, g = (x, z, y) => V(x, R.ground(x, z) + y, z); yield to(P[1][0], P[1][1], { look: () => g(P[2][0], P[2][1], 1.9) }); if (P.length > 3) yield to(P[2][0], P[2][1], { look: () => g(P[3][0], P[3][1], 2.6) }); yield look([0, 1.45, 0], 4.2);
    for (let i = 3; i < P.length - 1; i++) yield to(P[i][0], P[i][1], { r: .5, look: () => { const h = R.humAt, n = P[Math.min(P.length - 1, i + 1)]; return i % 2 && h ? V(h.x, h.y, h.z) : g(n[0], n[1], 1.7); } });
    const [x, , z] = D.pos, [nx, , nz] = D.n; yield to(x - nx * -1.25, z - nz * -1.25, { look: [x, 1.4, z] }); yield press([x, 1.1, z]); yield until(() => R.exit && R.exit.ang > 1.1, { at: [x, 1.4, z], max: 5 }); yield to(x - nx * 1.0, z - nz * 1.0, { look: [x - nx * 5, 1.4, z - nz * 5] });
  },
  *bath(R, p) {
    const w = R.w, tub = () => V(w.x, w.y - .4, w.z), S = R.scene.getObjectByName('steam'); const m = S ? S.geometry.boundingBox.getCenter(V()) : V(0, 1.4, -3); yield to(0, -1.05, { look: () => m, v: .8 }); yield look(() => m, 2.2); yield to(0, -1.5, { look: tub, v: .6, r: .1 }); yield until(() => !G.rooms.sea || G.rooms.sea.wt > 12.5, { at: tub, max: 11 }); yield to(0, -1.72, { look: tub, v: .6, r: .12, max: 5 }); yield press(tub); yield until(() => false, { at: tub, max: 20 });
  },
  *sea(R, p) { const W = R.whaleM.position; yield look(() => V(0, p.eye.y - 8, -3), 2.6); yield until(() => R.by && R.by.t > 13.2, { at: () => (R.by && R.by.t > .6 ? W : V(p.eye.x, p.eye.y - 3, p.eye.z - 6)), max: 21 }); yield until(() => false, { at: () => V(0, -34, -7), max: 40 }); },
  *ball(R, p) {
    const Z = R.E.ZM, zz = R.RZ - R.E.ZE; yield until(() => p.ground, { at: () => V(0, 2.5, -6), max: 8 }); yield look([0, 7, 1], 2.6); yield look([0, 2.4, Z], 1.2); yield to(1.6, 1.0, { look: [0, 2.6, -3], v: .9 }); yield to(.3, -6, { look: [0, 2.0, Z] }); yield to(.15, Z + 1.05, { look: () => V(p.p.x, 1.55, Z - 2), v: .8, r: .12 }); yield until(() => R.st === 'ahead' || R.st === 'gone', { at: () => V(p.p.x, 1.55, Z - 2), max: 16 }); yield until(() => R.pane.off, { at: () => (R.lead ? R.lead : V(0, 1.5, Z - 3)), max: 14 }); yield to(0, Z + .5, { look: [0, 1.7, Z - 10], v: .7 }); yield to(0, Z - 1.4, { look: [0, 1.8, Z - 12], v: .8 }); yield look(() => V(p.p.x - 2, 2.2, Z + 6), 2.2);
    yield to(0, zz + 1.7, { look: () => (R.lead ? R.lead : V(0, 1.5, zz)), max: 22 }); yield until(() => R.doorA > 1.2, { at: [0, 1.5, zz - 2], max: 12 }); yield to(0, zz - 2.3, { look: [0, 1.5, zz - 8] });
  },
  *dining(R, p) {
    const C = R.C, W = (x, y, z) => R.space.pos(V(x, y, z), V()); const way = () => { let z = -C / 2 + C * Math.round((p.p.z + C / 2) / C); if (z > p.p.z + 2) z -= C; return z; }; yield to(-1.93, p.p.z, { look: () => W(2.6, 1.6, p.p.z - 1.5), v: .8 }); yield look(() => W(0, .9, p.p.z - 5), 2.2); yield look(() => W(p.p.x, 1.35, p.p.z - C / 6), 2.6); yield look(() => W(p.p.x + .8, 1.2, p.p.z - C / 3), 2.0); yield to(-1.93, () => way() + C * .30, { until: () => p.p.z - way() < C * .30, look: () => W(-1.45, 1.35, p.p.z - C / 6), max: 14 }); yield look(() => W(p.p.x + .5, 1.2, p.p.z - C * .36), 2.0); yield to(-1.93, way, { look: () => W(-1.3, 1.3, p.p.z - C / 6), max: 26, r: .12 });
    yield look(() => W(-2.7, 1.15, way()), 1.2); if (R.door.want === 0) yield press(() => W(-2.7, 1.1, way())); yield until(() => R.door && R.door.ang > 1.1, { at: () => W(-3.6, 1.4, way()), max: 5 }); yield to(-3.9, () => p.p.z, { look: () => W(-8, 1.4, p.p.z) });
  },
  *kitchen(R, p) {
    const s = [-1.75, 1.15, -4.6], h = [.05, 1.35, -8.5]; yield to(-.25, -1.2, { look: [.3, 1.0, -4.5], v: .7 }); yield look([.8, .8, -3.4], 1.0); yield to(-.25, -2.6, { look: s, v: .42 }); yield to(-.05, -3.22, { look: s, v: .16 }); yield look(s, 2.4); yield to(-.2, -2.45, { look: s, v: .20 }); yield look(s, .8); yield to(.50, -3.45, { look: [-1.2, 1.3, -4.8], v: .22 }); yield look([-1.2, 1.4, -5.0], 1.8); yield to(.62, -4.7, { look: [-1.3, 1.7, -5.6], v: .24 }); yield to(.35, -5.6, { look: h, v: .26 }); yield look(h, 1.5); yield to(.10, -7.6, { look: h, v: .5 }); yield to(.05, -9.6, { look: [0, 1.8, -14] });
  },
  *court(R, p) {
    const c = R.E.CZ, at = (w, r) => [Math.sin(w * PI) * r, c + Math.cos(w * PI) * r]; const back_ = R.mine() === 1; if (!back_) { yield to(0, -1.5, { look: [.2, 3.4, c], v: .8 }); yield look([0, 5.2, c], 2.4); yield to(0, -3.6, { look: [0, 3.0, c], v: .7 }); const from = R.wind / PI; for (let w = .18; w < 1.96; w += .16) { const [x, z] = at(w, 3.35); yield to(x, z, { r: .45, v: .78, look: () => { const a = R.wind + PI * .92, q = V(Math.sin(a) * .55, 2.35, c + Math.cos(a) * .55); return q; } }); } yield to(...at(2, 3.6), { look: [0, 1.7, 0] }); }
    yield to(0, -1.15, { look: [0, 1.5, .1], v: .8, r: .15 }); if (R.door.want === 0) yield press([0, 1.25, .1]); yield until(() => R.door.ang > 1.0, { at: [0, 1.4, 1], max: 5 }); yield to(0, 1.0, { look: [0, 1.5, 6] });
  },
  *library(R, p) {
    if (!R.falling) { yield to(0, -4.55, { look: [0, 1.5, 2], v: .8 }); yield until(() => R.lt > 6.5, { at: [0, 1.0, 1], max: 9 }); yield look([1.5, 12, 1.5], 2.4); yield to(0, -3.75, { look: [0, -1.5, .6], v: .5, r: .12 }); yield look([0, -14, .5], 2.6); yield to(0, -1.4, { look: [0, -6, 1], v: .8, until: () => R.falling }); }
    yield until(() => R.fall > 2.6, { at: () => V(0, p.eye.y - 16, .8), max: 6 }); yield look(() => V(.4, p.eye.y + 14, 1.6), 2.2); yield until(() => false, { at: () => V(0, p.eye.y - 22, 1.2), max: 30 });
  },
  *sky(R, p) {
    const e = () => p.eye, M = R.M, f = (x, y, z) => () => V(e().x + x, e().y + y, e().z + z); yield look(f(-1, -22, 5), 1.4); yield look(f(2, 26, 15), 3.4); yield look(() => e().clone().addScaledVector(M, 60).add(V(9, -13, 0)), 5.4); yield look(f(16, -9, 30), 2.4); yield until(() => p.p.y < 260, { at: f(6, -26, -16), max: 12 }); yield until(() => p.p.y < 62, { at: f(-7, -26, 12), max: 14 }); yield until(() => false, { at: () => V(1.0, 2.6, .72), max: 24 });
  },
  *attic(R, p) {
    const m = () => p.eye.clone().addScaledVector(R.M, 5); if (!R.taken) { yield until(() => R.st === 'up' || R.st === null, { at: () => (R.ht > 1.0 ? V(0, 1.9, 0) : V(.2, 1.2, -6)), max: 8 }); yield to(.05, -2.5, { look: [0, 2.0, 0], v: .6 }); yield look(m, 2.6); yield { k: 'press', at: m }; } yield look(m, 1.6); yield look([.2, 1.3, -8], 1.6); yield to(-.36, -2.9, { look: [.2, 1.4, -8], v: .8 }); yield to(-.30, -4.4, { look: [.5, 1.5, -8], v: .8 }); yield to(.05, -6.3, { look: [.5, 1.75, -7.8], v: .7 }); yield look([-1.9, .7, -6.8], 1.6); yield to(.25, -8.1, { look: [-1.0, 1.3, -10.5], v: .7 }); yield to(.22, -9.6, { look: () => R.headM.position, v: .7 }); yield look(() => R.headM.position, 1.4); yield to(-.22, -10.7, { look: [0, 1.2, -12], v: .7 }); yield press([0, 1.1, -12]); yield until(() => R.door.ang > 1.1, { at: [0, 1.4, -14], max: 5 }); yield to(-.05, -13.0, { look: [0, 1.4, -18] });
  },
  *dark(R, p) {
    const W = R.E.win; if (R.st === 'void') { yield to(4.6, 5.6, { look: [.5, 1.2, 0], v: .7 }); yield look([-1, 1.5, -2], 1.8); yield to(3.0, 4.5, { look: [.4, .5, 0], v: .7 }); yield to(1.0, 2.1, { look: [0, .3, -.6], v: .6 }); yield to(0, .1, { look: [.3, 1.35, -3], v: .42, r: .10, until: () => R.st !== 'void' }); yield until(() => R.st === 'room', { at: [.2, 1.45, -4], max: 6 }); }
    yield look([2.6, 1.5, -3], 2.2); yield look([-2.4, 1.5, -3.6], 2.0); yield to(-.05, -.75, { look: [.62, .78, -1.42], v: .5 }); yield look([.75, .72, -1.44], 7.5); yield to(-1.45, -1.7, { look: [W[0], 1.9, W[2]], v: .7 }); yield to(W[0] + .1, -2.9, { look: [W[0], 1.85, W[2]], v: .6 }); yield until(() => R.pt > 21.5, { at: [W[0] + .1, 2.0, W[2] - 3], max: 30 }); yield press([W[0], 1.75, W[2]]); yield until(() => R.nd && R.nd.ang > .9, { at: () => p.eye.clone().addScaledVector(R.MD, 8), max: 10 }); yield to(-2.2, -1.15, { look: [-4, 1.4, -1.15], v: .8 }); yield to(-4.2, -1.15, { look: [-9, 1.3, -1.15], v: .8 });
  },
};
function* back(R, p) {                               // the second time in the yard
  const L = R.last; const him = (y) => { const g = R.ghost.g.position; return R.ghost.visible && g.distanceTo(p.p) > 2.2 * Math.max(1, p.size * .4) ? V(g.x, y, g.z) : V(0, 1.6, 2); }; if (!L.inside) { yield look([0, 2, 2], 2.4); yield to(0, 30, { look: () => him(1.2), v: .5, r: 2, max: 20 }); yield to(0, 13.2, { look: () => him(1), v: .55, r: .5, max: 26 }); yield to(0, 8, { look: () => him(1.4), v: .8 }); yield until(() => !R.ghost.visible, { at: () => him(1.4), max: 60 }); yield to(0, 3.55, { look: [0, 1.4, 2.4] }); if (R.want2 === 0 || R.open2 < .6) yield press([0, 1.32, 2.4]); yield until(() => R.open2 > 1.0, { at: [0, 1.4, 1], max: 5 }); yield to(0, 1.1, { look: [0, 1.3, -2] }); }
  yield to(-.9, .9, { look: [-1.3, 1.4, 5], v: .7 }); yield until(() => L.adapt > .75, { at: [-1.3, 1.25, 7], max: 12 }); yield look([-1.25, .4, 6.4], 3.0); yield look([-1.0, 1.9, 9], 2.4); yield to(0, .45, { look: [0, .9, -1], v: .7 }); yield press([0, .85, -1.0]); yield until(() => false, { at: [0, 1.42, 9], max: 90 });
}

export class Tour {
  constructor() { this.on = false; this.out = { mx: 0, mz: 0, dyaw: 0, dpitch: 0 }; this.log = []; }
  start() { this.on = true; this.begin(); } stop() { this.on = false; G.watching = false; }
  crossed() { if (this.on) this.begin(); }
  begin(again) { if (!again) this.lost = 0; const p = G.player, f = WALKS[p.room.name]; this.g = f ? f(p.room, p) : null; this.s = null; this.wy = this.wp = 0; this.room = p.room.name; }
  next() { const n = this.g?.next(); this.s = n && !n.done ? n.value : null; this.t = 0; this.pt = 0; this.best = this.map = null; this.still = this.round = this.tries = this.need = 0; }
  // the way round when straight on does not work: the floor in small squares, and how far each one is from where we are going
  way(tx, tz) {
    const P = G.player, p = P.p, s = P.size, R = P.r * s + .05 * s, C = .22 * s, m = 6 * s, feet = p.y + .3 * s, top = p.y + 1.7 * s, x0 = Math.min(p.x, tx) - m, z0 = Math.min(p.z, tz) - m, W = Math.ceil((Math.abs(tx - p.x) + 2 * m) / C), H = Math.ceil((Math.abs(tz - p.z) + 2 * m) / C); if (W * H > 90000) return null;
    const K = P.room.solids.filter((k) => !k.off && feet <= (k.y1 ?? 1e9) && top >= (k.y0 ?? -1e9)), q = new THREE.Vector3(), D = new Int32Array(W * H).fill(1e9), cell = (x, z) => clamp(Math.floor((z - z0) / C), 0, H - 1) * W + clamp(Math.floor((x - x0) / C), 0, W - 1), from = cell(p.x, p.z);
    const shut = (i) => { const x = x0 + (i % W + .5) * C, z = z0 + (Math.floor(i / W) + .5) * C; if (Math.min(Math.hypot(x - p.x, z - p.z), Math.hypot(x - tx, z - tz)) < C * 1.6) return false;
      for (const k of K) { if (k.t === 'c') { if (Math.hypot(x - k.x, z - k.z) < k.r + R) return true; } else if (k.t === 'b') { const c = Math.cos(k.a || 0), n = Math.sin(k.a || 0), a = x - k.x, b = z - k.z, lx = a * c - b * n, lz = a * n + b * c; if (Math.hypot(Math.max(0, Math.abs(lx) - k.hx), Math.max(0, Math.abs(lz) - k.hz)) < R) return true; } else { const a = k.x1 - k.x0, b = k.z1 - k.z0, t = clamp(((x - k.x0) * a + (z - k.z0) * b) / (a * a + b * b || 1), 0, 1); if (Math.hypot(x - k.x0 - a * t, z - k.z0 - b * t) < R) return true; } }
      q.set(x, p.y, z); P.room.bound?.(q, R); return Math.hypot(q.x - x, q.z - z) > .04 * s; };
    const B = Array.from({ length: 8 }, () => []), g = cell(tx, tz); D[g] = 0; B[0].push(g); let left = 1, far = 1e9; for (let d = 0; left > 0 && d < far; d++) { const b = B[d % 8]; while (b.length) { const i = b.pop(); left--; if (D[i] !== d) continue; if (i === from) far = d + 8; const cx = i % W, cz = (i - cx) / W; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { if ((!a && !c) || cx + a < 0 || cx + a >= W || cz + c < 0 || cz + c >= H) continue; const n = i + c * W + a, v = d + (a && c ? 7 : 5); if (v >= D[n] || shut(n)) continue; D[n] = v; B[v % 8].push(n); left++; } } }
    if (D[from] > 1e8) return null; return { tx, tz, next: () => { let i = cell(p.x, p.z); for (let k = 0; k < 4; k++) { let b = i; const cx = i % W, cz = (i - cx) / W; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) if (cx + a >= 0 && cx + a < W && cz + c >= 0 && cz + c < H && D[i + c * W + a] < D[b]) b = i + c * W + a; if (b === i) break; i = b; } return D[i] < 8 ? null : [x0 + (i % W + .5) * C, z0 + (Math.floor(i / W) + .5) * C]; } };
  }
  // turns like a head does: quick to start, slow to finish
  turn(at, dt, k = 3.1) {
    const p = G.player, o = this.out; if (at) { _d.copy(A(at)).sub(p.eye).applyQuaternion(_q.copy(p.frame).invert()); const l = _d.length() || 1; this.ty = Math.atan2(-_d.x, -_d.z); this.tp = clamp(Math.asin(clamp(_d.y / l, -1, 1)), -1.35, 1.35); if (Math.hypot(_d.x, _d.z) < .25) this.ty = p.yaw; } if (this.ty == null) return;
    const ey = wrap(this.ty - p.yaw), ep = this.tp - p.pitch, cap = 1.75; this.wy += (ey * k * k - this.wy * 2 * k) * dt; this.wp += (ep * k * k - this.wp * 2 * k) * dt; this.wy = clamp(this.wy, -cap, cap); this.wp = clamp(this.wp, -cap * .7, cap * .7); o.dyaw = this.wy * dt; o.dpitch = this.wp * dt;
  }
  read(dt) {
    const o = this.out, p = G.player; o.mx = o.mz = o.dyaw = o.dpitch = 0; o.run = o.jump = o.crouch = o.use = false; if (dt <= 0) return o; if (this.room !== p.room.name) this.begin(); if (this.lost > 1 || (this.done && this.dt0 > 4)) { this.begin(true); this.lost = 0; } if (!this.s) this.next(); this.done = !this.s; this.dt0 = this.done ? (this.dt0 || 0) + dt : 0; const s = this.s; if (!s) return o; this.t += dt; const val = (v) => (typeof v === 'function' ? v() : v); if (s.k === 'to' && !this.need) this.need = s.max || Math.max(16, 6 + Math.hypot(val(s.x) - p.p.x, val(s.z) - p.p.z) / p.size / (.9 * s.v)); const late = this.t > (this.need || s.max || 30); if (late && s.k !== 'press') this.lost = (this.lost || 0) + 1; if (late && s.max < 1e3 && s.k !== 'press') this.log.push(`${p.room.name}: gave up on ${s.k} after ${Math.round(this.need || s.max)}s at ${p.p.x.toFixed(2)},${p.p.y.toFixed(2)},${p.p.z.toFixed(2)}`);
    if (s.k === 'to') {
      const x = val(s.x), z = val(s.z), dx = x - p.p.x, dz = z - p.p.z, d = Math.hypot(dx, dz) || 1e-6; if (d < s.r * Math.max(1, p.size * .6) || late || s.until?.()) { this.next(); return o; } 
      // up against something and not nearly there: find the way round. If there is none, shoulder past, one side and then the other
      if (this.best == null || d < this.best - .05) { this.best = d; this.still = 0; } else if (!this.round && (this.still += dt) > .55 && d > .7 * p.size) { this.still = 0; this.best = d; if (!this.tries++) this.map = this.way(x, z); else { this.map = null; this.side = -(this.side || 1); this.round = .35 + .45 * this.tries; } }
      let hx = dx / d, hz = dz / d; if (this.map) { const q = Math.hypot(this.map.tx - x, this.map.tz - z) < .5 * p.size && this.map.next(); if (q) { const a = q[0] - p.p.x, b = q[1] - p.p.z, l = Math.hypot(a, b) || 1; hx = a / l; hz = b / l; if (Math.abs(l - (this.wl || 0)) + Math.hypot(p.v.x, p.v.z) > .15 * p.size) { this.still = 0; this.best = d; } this.wl = l; } else this.map = null; }
      if (this.round > 0) { const a = 1.35 * this.side, c = Math.cos(a), n = Math.sin(a), q = hx; hx = q * c - hz * n; hz = q * n + hz * c; if ((this.round -= dt) <= 0) { this.round = this.still = 0; this.best = d; } }
      const sp = s.v * Math.min(1, .35 + d / (.6 * p.size)), cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), wx = hx * sp, wz = hz * sp; o.mx = wx * cs - wz * sn; o.mz = wx * sn + wz * cs; const h = Math.hypot(o.mx, o.mz); if (h > 1) { o.mx /= h; o.mz /= h; } if (s.jump && this.t > .12 && !this.j) { o.jump = true; this.j = true; } if (!s.jump) this.j = false; this.turn(s.look ? val(s.look) : _t.set(p.eye.x + dx / d * 4, p.eye.y - .2, p.eye.z + dz / d * 4), dt);
    } else if (s.k === 'look') { this.turn(val(s.at), dt); if (this.t > s.s) this.next(); }
    else if (s.k === 'until') { if (s.at) this.turn(val(s.at), dt); if (s.fn() || late) this.next(); }
    else if (s.k === 'press') { this.turn(val(s.at), dt, 4.2); if (window.__g.aim() && this.t > .35) { o.use = true; this.next(); } else if (this.t > 3) { this.log.push(p.room.name + ': nothing under the dot'); this.lost = (this.lost || 0) + 1; let b = null, bd = 9e9; for (const q of p.room.things) { if (q.on && !q.on()) continue; const d = q.at.distanceTo(p.eye); if (d < bd) { bd = d; b = q; } } if (b && bd < 4 * p.size) b.use(); this.next(); } }
    return o;
  }
}
