// People, turned and painted like toys. One set of parts, from eight months to ninety-one.
import * as THREE from 'three';
import { V, TAU, clamp, lerp, damp, smooth, deg, rng, canvas, tex, paint, cloth, metal, mesh, ball, cyl, lathe, latheSmooth, caps, torus, tube, shell, merge, at } from './kit.js';
import { drawFace, faceSpec } from './face.js';

const _v = V(), _v2 = V(), _v3 = V(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), UP = V(0, 1, 0);
const dirOf = (a, e) => V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
const keysAt = (K, a) => { a = Math.abs(a); for (let i = 1; i < K.length; i++) if (a <= K[i][0]) { const t = (a - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return lerp(K[i - 1][1], K[i][1], t * t * (3 - 2 * t)); } return K[K.length - 1][1]; };

export function headPoint(d, H) {
  const low = Math.max(0, -d.y), j = 1 - H.jaw * low * low * 1.25;
  let x = d.x * H.wide * j, y = d.y * H.tall, z = d.z * H.deep * (1 - H.jaw * 0.35 * low);
  const c = Math.exp(-((Math.abs(d.x) - 0.6) ** 2) / 0.07 - ((d.y + 0.34) ** 2) / 0.07) * (d.z > 0 ? 1 : 0.2) * H.cheek;
  return V(x + d.x * c, y + d.y * c * 0.4, z + d.z * c);
}

const HEADS = {
  baby: { wide: 1.05, tall: 0.95, deep: 0.96, jaw: 0.08, cheek: 0.11 },
  kid: { wide: 1.01, tall: 0.98, deep: 0.95, jaw: 0.16, cheek: 0.07 },
  teen: { wide: 0.97, tall: 1.03, deep: 0.94, jaw: 0.24, cheek: 0.03 },
  adult: { wide: 0.95, tall: 1.06, deep: 0.94, jaw: 0.27, cheek: 0.02 },
  man: { wide: 0.97, tall: 1.08, deep: 0.95, jaw: 0.16, cheek: 0.02 },
  old: { wide: 0.94, tall: 1.04, deep: 0.93, jaw: 0.2, cheek: 0.03 },
};

function hairShell(H, keys, o = {}) {
  const th = o.thick ?? 0.12, lip = o.lip ?? 11, n = o.n ?? 34, gv = o.groove ?? 0.012;
  return shell(o.fine ?? 176, 110, (a, e) => {
    const A = a * 180 / Math.PI, E = e * 180 / Math.PI, part = o.part || 0;
    const ln = keysAt(keys, A) + (o.wave ? Math.sin(a * o.waveN + 0.6) * o.wave : 0) + (o.skew ? Math.sin(a) * o.skew : 0);
    const q = clamp((E - ln) / lip), d = dirOf(a, e), p = headPoint(d, H);
    if (q <= 0) return p.multiplyScalar(0.9);
    const k = Math.sqrt(1 - (1 - q) * (1 - q)), g = gv * Math.sin(a * n + e * (o.twist || 0)) * Math.cos(e) * smooth(0, 0.6, q);
    let v = (o.vol ? o.vol(a, e) : 0);
    if (part) v -= 0.05 * Math.exp(-((d.x - part) ** 2) / 0.0016) * smooth(0.2, 0.7, d.y) * (d.z > -0.3 ? 1 : 0);
    return p.addScaledVector(d, (th + v) * k + g);
  }, (a, e) => [(a / Math.PI) * 2, (e / Math.PI) * 2]);
}
const puffs = (H, n, r, keys, seed, jitter = 0.05, squash = 1) => {
  const R = rng(seed), L = [], g = ball(1, 14, 10);
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, rr = Math.sqrt(1 - y * y), d = V(Math.sin(a) * rr, y, Math.cos(a) * rr), E = Math.asin(y) * 180 / Math.PI, A = Math.atan2(d.x, d.z) * 180 / Math.PI;
    if (E < keysAt(keys, A) + 6) continue;
    const s = r * (0.82 + R() * 0.4), p = headPoint(d, H).addScaledVector(d, 0.05 + (R() - 0.5) * jitter);
    L.push([g, at(p.x, p.y, p.z, s, s * squash, s, R() * 3, R() * 3, R() * 3)]);
  }
  return merge(L);
};
function bow(mat, s = 1) {
  const g = new THREE.Group();
  for (const k of [-1, 1]) { g.add(mesh(ball(0.15, 18, 12), mat, k * 0.15, 0.02, 0, { s: [1.05, 0.74, 0.42], r: [0, 0, k * 0.34] })); g.add(mesh(caps(0.035, 0.15, 8), mat, k * 0.07, -0.13, 0.01, { s: [1, 1, 0.4], r: [0, 0, k * 0.4] })); }
  g.add(mesh(ball(0.06, 12, 10), mat, 0, 0.01, 0.03)); g.scale.setScalar(s); return g;
}
function braid(mat, tie, pts, r0, r1, n = 8) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), L = [], g = ball(1, 16, 12);
  for (let i = 0; i < n; i++) { const t = i / (n - 1), p = c.getPoint(t), r = lerp(r0, r1, t); for (const k of [-1, 1]) L.push([g, at(p.x + k * r * 0.42, p.y + k * r * 0.2, p.z, r * 0.72, r * 1.0, r * 0.7, 0, 0, k * 0.7)]); }
  const G = new THREE.Group(); G.add(mesh(merge(L), mat)); const e = c.getPoint(1), b = bow(tie, 0.72); b.position.set(e.x, e.y - r1 * 0.4, e.z + r1 * 0.6); G.add(b); G.add(mesh(ball(r1 * 1.1, 12, 10), mat, e.x, e.y - r1 * 1.7, e.z, { s: [0.8, 1.5, 0.7] })); return G;
}

// ---------- hands: palm faces +z, fingers point +y
export const POSE = { open: [0.12, 0.12, 0.14, 0.16, 0.1], rest: [0.45, 0.5, 0.55, 0.6, 0.3], flat: [0.02, 0.02, 0.02, 0.02, 0], grip: [1.35, 1.4, 1.4, 1.35, 0.9], point: [0.02, 1.55, 1.6, 1.6, 1.1], cup: [0.7, 0.72, 0.74, 0.78, 0.5], pinch: [0.95, 1.1, 1.2, 1.3, 0.75], spread: [-0.12, -0.1, -0.1, -0.08, -0.35] };
class Hand {
  constructor(mat, s, side) {
    this.g = new THREE.Group(); this.s = s; this.f = []; this.c = POSE.rest.slice(); this.t = POSE.rest;
    const w = 0.07 * s;
    this.g.add(mesh(ball(1, 20, 16), mat, 0, 0.085 * s, 0, { s: [0.088 * s, 0.112 * s, 0.043 * s] }));
    this.g.add(mesh(ball(0.052 * s, 14, 10), mat, 0, 0, 0));
    const fl = [0.115, 0.13, 0.122, 0.095];
    for (let i = 0; i < 5; i++) {
      const th = i === 4, a = new THREE.Group(), b = new THREE.Group(), l = (th ? 0.085 : fl[i]) * s, r = (th ? 0.028 : 0.0255) * s;
      if (th) { a.position.set(side * 0.072 * s, 0.05 * s, 0.012 * s); a.rotation.z = -side * 0.85; }
      else { const u = (i - 1.5) / 1.5; a.position.set(-side * u * w * -1 * -1, (0.17 - Math.abs(u) * 0.014) * s, 0); a.rotation.z = side * u * 0.1; }
      if (!th) a.position.x = side * (1.5 - i) * 0.047 * s, a.rotation.z = -side * (1.5 - i) * 0.07;
      a.add(mesh(caps(r, l * 0.5, 10), mat, 0, l * 0.28, 0)); b.position.y = l * 0.56; b.add(mesh(caps(r * 0.94, l * 0.42, 10), mat, 0, l * 0.24, 0)); a.add(b); this.g.add(a);
      this.f.push([a, b, a.rotation.z]);
    }
  }
  update(dt) {
    for (let i = 0; i < 5; i++) { this.c[i] = damp(this.c[i], this.t[i], 14, dt); const c = this.c[i], [a, b, z] = this.f[i]; if (i === 4) { a.rotation.x = c * 0.5; b.rotation.x = c * 0.8; a.rotation.z = z * (1 - c * 0.25); } else { a.rotation.x = c; b.rotation.x = Math.max(0, c) * 1.05; } }
  }
}

// ---------- hair, by name
const HAIR = {
  tuft(D, m) { D.add(mesh(hairShell(D.H, [[0, 56], [60, 40], [110, 8], [180, -12]], { thick: 0.025, groove: 0.004 }), m)); D.add(mesh(tube([[0, 0.92, 0.18], [0.02, 1.12, 0.24], [0.1, 1.2, 0.3], [0.13, 1.1, 0.4], [0.05, 1.05, 0.42]], 0.036, 30, 8), m)); D.add(mesh(tube([[-0.05, 0.93, 0.12], [-0.1, 1.08, 0.16], [-0.18, 1.12, 0.24], [-0.18, 1.04, 0.32]], 0.03, 24, 8), m)); },
  bob(D, m) { D.add(mesh(hairShell(D.H, [[0, 25], [36, 23], [52, 8], [60, -34], [90, -46], [180, -46]], { thick: 0.13, wave: 1.6, waveN: 14, n: 40, vol: (a, e) => 0.13 * smooth(0.3, -0.6, e) }), m)); },
  parted(D, m) { D.add(mesh(hairShell(D.H, [[0, 44], [32, 34], [58, 10], [82, -14], [120, -32], [180, -40]], { thick: 0.09, part: 0.001, n: 30 }), m)); },
  waves(D, m) { D.add(mesh(hairShell(D.H, [[0, 42], [26, 34], [50, 8], [60, -40], [90, -58], [180, -58]], { thick: 0.14, skew: -8, n: 26, twist: 5, groove: 0.02, vol: (a, e) => 0.16 * smooth(0.4, -0.5, e) + 0.028 * Math.sin(e * 13 + 1) }), m)); },
  updo(D, m) {
    D.add(mesh(hairShell(D.H, [[0, 43], [30, 34], [58, 10], [84, -8], [120, -26], [180, -34]], { thick: 0.12, skew: -7, n: 30, twist: 4 }), m));
    D.add(mesh(ball(0.36, 24, 18), m, 0, 0.42, -0.98, { s: [1, 0.86, 0.72] }));
    for (const k of [-1, 1]) D.add(mesh(torus(0.13, 0.085, 26, 12), m, k * 0.86, 0.36, 0.3, { r: [0, k * 1.1, 0] }));
  },
  long(D, m) { D.add(mesh(hairShell(D.H, [[0, 50], [18, 42], [42, 14], [54, -36], [80, -64], [180, -70]], { thick: 0.12, part: 0.001, n: 40, vol: (a, e) => 0.08 * smooth(0.3, -0.7, e) }), m)); mane(D, m, 1.13, 1.5, 0.6, -0.62, -0.42); },
  bigperm(D, m) { const k = [[0, 34], [40, 22], [62, -22], [100, -50], [180, -60]]; D.add(mesh(hairShell(D.H, k, { thick: 0.12 }), m)); D.add(mesh(puffs(D.H, 190, 0.27, k, 5, 0.2), m)); },
  curls(D, m) { const k = [[0, 32], [40, 24], [64, -12], [100, -36], [180, -44]]; D.add(mesh(hairShell(D.H, k, { thick: 0.09 }), m)); D.add(mesh(puffs(D.H, 230, 0.175, k, 9, 0.1), m)); },
  set(D, m) { const k = [[0, 38], [40, 28], [66, 0], [100, -22], [180, -34]]; D.add(mesh(hairShell(D.H, k, { thick: 0.07 }), m)); D.add(mesh(puffs(D.H, 210, 0.17, k, 15, 0.05, 0.8), m)); },
  bun(D, m) { D.add(mesh(hairShell(D.H, [[0, 46], [34, 36], [60, 12], [86, -8], [120, -26], [180, -36]], { thick: 0.08, n: 44, part: 0.001 }), m)); D.add(mesh(ball(0.33, 24, 18), m, 0, 0.72, -0.78)); D.add(mesh(torus(0.2, 0.07, 26, 10), m, 0, 0.84, -0.86, { r: [0.9, 0, 0] })); },
  cloud(D, m) { const k = [[0, 46], [40, 34], [66, 6], [100, -16], [180, -30]]; D.add(mesh(hairShell(D.H, k, { thick: 0.045, groove: 0.004 }), m)); D.add(mesh(puffs(D.H, 170, 0.19, k, 31, 0.1, 0.85), m)); },
  man(D, m) { D.add(mesh(hairShell(D.H, [[0, 46], [34, 42], [56, 20], [70, -10], [80, -20], [98, -14], [130, -26], [180, -32]], { thick: 0.1, skew: -6, n: 34, twist: 3, part: -0.42, vol: (a, e) => 0.05 * smooth(0.5, 1.2, e) }), m)); },
  crop(D, m) { D.add(mesh(hairShell(D.H, [[0, 40], [34, 38], [60, 14], [80, -8], [120, -28], [180, -36]], { thick: 0.08, wave: 2.5, waveN: 17, n: 46 }), m)); },
  bald(D, m) { D.add(mesh(hairShell(D.H, [[0, 88], [50, 70], [66, 24], [80, -14], [130, -26], [180, -30]], { thick: 0.07, n: 34 }), m)); },
};
function mane(D, m, w, h, d, y, z) { D.add(mesh(shell(120, 70, (a, e) => { const q = dirOf(a, e), g = 1 + 0.014 * Math.sin(a * 36); return V(q.x * w * g, y + q.y * h, z + q.z * d * g); }, (a, e) => [a, e]), m)); }

const KEYS = { eye: 1, happy: 0, squint: 0, shock: 0, brow: 0, tilt: 0, frown: 0, smile: 0.2, open: 0, wide: 0, round: 0, quiver: 0, tear: 0, blush: 0 };
const RATE = { eye: 26, happy: 20, squint: 16, shock: 30, brow: 22, tilt: 14, frown: 14, smile: 15, open: 24, wide: 16, round: 22, quiver: 12, tear: 1.6, blush: 4 };

export const EXPR = {
  calm: { smile: 0.25 },
  warm: { smile: 0.75, squint: 0.35, brow: 0.1 },
  curious: { brow: 0.45, eye: 1.08, smile: 0.05, open: 0.05, round: 0.8 },
  wait: { brow: 0.6, eye: 1.12, smile: 0.55, squint: 0.1 },
  shock: { eye: 1.42, shock: 1, brow: 1.25, open: 0.95, round: 1, smile: 0 },
  shockbig: { eye: 1.45, shock: 1, brow: 1.45, open: 1.2, round: 0.85, smile: 0, wide: 0.1 },
  laugh: { happy: 1, brow: 0.5, open: 0.92, smile: 1, wide: 0.75, blush: 0.8 },
  giggle: { happy: 1, brow: 0.3, open: 0.42, smile: 1, wide: 0.5, blush: 0.6 },
  grin: { smile: 1, wide: 0.6, open: 0.24, brow: 0.2, squint: 0.4 },
  quiver: { eye: 1.12, brow: 0.35, tilt: 1.1, smile: -0.85, quiver: 1, tear: 0.5, wide: -0.15 },
  sad: { tilt: 0.8, smile: -0.35, eye: 0.82, brow: 0.05 },
  brave: { tilt: 0.75, smile: 0.5, eye: 0.88, tear: 0.6, squint: 0.2 },
  weep: { tilt: 1, smile: 0.62, eye: 0.72, tear: 1, squint: 0.4, quiver: 0.25, brow: 0.3 },
  hush: { eye: 1.2, brow: 0.5, smile: 0.2, round: 0.75, open: 0.05 },
  scared: { eye: 1.35, shock: 0.7, brow: 0.8, tilt: 0.7, smile: -0.5, wide: 0.5, open: 0.12 },
  asleep: { eye: 0, smile: 0.32, brow: -0.1 },
  bored: { eye: 0.55, brow: -0.15, smile: -0.12 },
  lost: { eye: 0.86, tilt: 0.45, brow: 0.12, smile: -0.05 },
  proud: { smile: 0.7, squint: 0.45, brow: 0.35 },
};

export class Doll {
  constructor(o) {
    this.o = o; const R = (this.R = o.R ?? 0.62), H = (this.H = HEADS[o.head || 'adult']), b = (this.b = o.body ?? 1);
    this.g = new THREE.Group(); this.root = new THREE.Group(); this.g.add(this.root);
    const old = o.crack || 0;
    this.face = faceSpec(o.face); this.face.crack = old;
    this.cv = canvas(1024, 1024); this.cx = this.cv.getContext('2d'); this.map = tex(this.cv); this.map.generateMipmaps = true;
    const skinM = (this.skinM = paint('#ffffff', { map: this.map, rough: 0.5, coat: 0.38, bumpScale: 0.55 }));
    const flesh = (this.flesh = paint(this.face.skin, { rough: 0.5, coat: 0.38, bumpScale: 0.55 }));
    // head
    const P = (this.head = new THREE.Group()); this.root.add(P);
    const hd = (this.hd = new THREE.Group()); hd.scale.setScalar(R); hd.position.set(0, R * 0.93, R * 0.06); P.add(hd);
    const FD = 142, k = 180 / FD;
    this.hd.H = H;
    hd.add(mesh(shell(96, 72, (a, e) => headPoint(dirOf(a, e), H), (a, e) => [clamp(0.5 + (a * k) / Math.PI, -0.3, 1.3), clamp(0.5 + (e * k) / Math.PI, -0.3, 1.3)]), skinM));
    const nY = 0.5 - (this.face.eyeY + (o.noseDrop ?? 78)) / 1024, nd = dirOf(0, nY * deg(FD)), np = headPoint(nd, H), ns = o.nose ?? 0.125;
    this.nose = mesh(ball(ns, 22, 16), flesh, np.x, np.y, np.z + ns * 0.35, { s: o.noseS || [0.95, 0.9, 0.95] }); hd.add(this.nose);
    if (!o.noEars) for (const s of [-1, 1]) hd.add(mesh(ball(0.17, 18, 14), flesh, s * H.wide * 0.98, -0.03, -0.04, { s: [0.42, 1, 0.72], r: [0, s * 0.35, 0] }));
    if (o.hair) { const hm = (this.hairM = paint(o.hairColor, { rough: 0.52, coat: 0.3, bumpScale: 1.4 })); hd.H = H; HAIR[o.hair](hd, hm); }
    // neck and body
    this.body = new THREE.Group(); this.root.add(this.body);
    if (!o.noBody) {
      this.body.add(mesh(cyl(0.13 * b, 0.16 * b, 0.42 * b, 20), flesh, 0, -0.02, 0));
      const c = o.dress || { color: '#c2543c' }, dm = cloth(c.map ? '#ffffff' : c.color, { map: c.map });
      const sh = (this.shW = (o.shoulders ?? 0.5) * b);
      const prof = o.profile || [[0.13, 0.05], [0.2, 0.01], [0.38, -0.06], [0.5, -0.2], [0.5, -0.55], [0.44, -1.0], [0.5, -1.4], [0.66, -2.2]];
      const long = o.profile ? prof : [...prof, [0.68, -3.2], [0.66, -4.4], [0.6, -5.8]]; // a peg doll is one piece, all the way to the floor
      const tg = latheSmooth(long.map((p) => [p[0] * b * (sh / (0.5 * b)), p[1] * b]), 56, o.profile ? 46 : 90); tg.scale(1, 1, 0.72); { const q = tg.attributes.position, u = tg.attributes.uv; for (let i = 0; i < q.count; i++) u.setY(i, 1 + (q.getY(i) - 0.05 * b) / (2.25 * b)); }
      this.torso = mesh(tg, dm); this.body.add(this.torso); this.dressM = dm;
      if (c.collar) this.body.add(mesh(torus(0.21 * b, 0.055 * b, 36, 10), cloth(c.collar), 0, 0.0, 0.0, { r: [Math.PI / 2, 0, 0], s: [1, 0.92, 1] }));
      if (c.buttons) for (let i = 0; i < 4; i++) { const y = -0.22 - i * 0.24; this.body.add(mesh(ball(0.034 * b, 12, 8), paint(c.buttons, { coat: 1 }), 0, y * b, bodyZ(prof, y) * b * (sh / (0.5 * b)) * 0.72 + 0.01, { s: [1, 1, 0.5] })); }
    }
    // arms
    this.arms = new THREE.Group(); this.g.add(this.arms); this.A = [];
    this.L1 = (o.arm ?? 0.72) * b; this.L2 = (o.fore ?? 0.7) * b;
    if (!o.noArms) for (const s of [-1, 1]) {
      const sl = o.sleeve ? cloth(o.sleeveMap ? '#ffffff' : o.sleeve, { map: o.sleeveMap }) : cloth((o.dress || {}).color || '#c2543c'), r = 0.115 * b * (o.armR ?? 1);
      const up = new THREE.Group(), fo = new THREE.Group(), fm = o.bare ? flesh : sl;
      up.add(mesh(latheSmooth([[0.001, -r * 0.9], [r * 0.95, -r * 0.4], [r * 1.12, 0.1 * b], [r, this.L1 * 0.6], [r * 0.95, this.L1 - r * 0.2], [r * 0.6, this.L1 + r * 0.55], [0.001, this.L1 + r * 0.8]], 24, 30), sl));
      const rr = o.bare ? r * 0.72 : r;
      fo.add(mesh(latheSmooth([[0.001, -rr * 0.95], [rr * 0.95, -rr * 0.4], [rr, this.L2 * 0.3], [rr * 0.86, this.L2 * 0.72], [rr * (o.bare ? 0.7 : 0.9), this.L2 * 0.95], [0.001, this.L2 * 0.97]], 24, 30), fm));
      if (o.cuff) fo.add(mesh(torus(rr * 0.86, rr * 0.26, 26, 10), cloth(o.cuff), 0, this.L2 * 0.9, 0, { r: [Math.PI / 2, 0, 0] }));
      const hand = new Hand(flesh, (o.hand ?? 1.25) * b, -s); // facing us, her right hand is on our left
      this.arms.add(up, fo, hand.g);
      this.A.push({ s, up, fo, hand, p: V(s * 0.6, 0, 0), v: V(), q: new THREE.Quaternion(), tp: V(), tq: new THREE.Quaternion(), k: 20, pole: V(s * 0.6, -1, -0.25) });
    }
    if (o.extras) o.extras(this);
    // state
    this.e = Object.assign({}, KEYS); this.s = Object.assign({ lookX: 0, lookY: 0, time: 0, mark: null }, KEYS);
    this.pose = { yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, z: 0, lean: 0, turn: 0 }; this.ph = {}; for (const k2 in this.pose) this.ph[k2] = [0, 0];
    this.pos = V(0, 0, -3); this.gaze = null; this.follow = 1; this.blinkT = 1.5; this.blink = 0; this.laugh = 0; this.lt = 0; this.breathe = Math.random() * 9; this.visible(false); this.lastKey = '';
    this.kick = 0; this.sleepy = 0;
    this.redraw(true);
  }
  visible(v) { this.g.visible = v; return this; }
  show() { return this.visible(true); }
  expr(name, over) { this.e = Object.assign({}, KEYS, EXPR[name] || name, over || {}); return this; }
  // place by the middle of the head
  at(x, y, z, turn = 0) { this.pos.set(x, y - this.R * 0.93, z); this.pose.turn = turn; for (const k in this.pose) this.ph[k] = [this.pose[k], 0]; return this; }
  hand(side, p, r, curl, k = 14, pole) { // side: 0 = our left, 1 = our right
    const a = this.A[side]; if (!a) return this; a.tp.set(...p); a.tq.setFromEuler(new THREE.Euler(...(r || [0, 0, 0]), 'YXZ')); a.hand.t = POSE[curl] || curl || POSE.rest; a.k = k; if (pole) a.pole.set(...pole); return this;
  }
  snap() { for (const a of this.A) { a.p.copy(a.tp); a.v.set(0, 0, 0); a.q.copy(a.tq); a.hand.c = a.hand.t.slice(); } for (const k in this.pose) this.ph[k] = [this.pose[k], 0]; Object.assign(this.s, this.e); this.update(0.0001, _v3.set(0, 2.3, 0)); return this; }
  jolt(k = 1) { this.ph.pitch[1] -= 7 * k; this.ph.z[1] -= 3.4 * k; this.ph.y[1] += 1.6 * k; this.ph.roll[1] += (Math.random() - 0.5) * 3 * k; }
  headPos(out = V()) { return this.hd.getWorldPosition(out); }
  redraw(force) {
    const s = this.s; let key = ''; for (const k in s) if (k !== 'time') key += (typeof s[k] === 'number' ? Math.round(s[k] * 60) : s[k]) + ',';
    if (s.quiver > 0.02) key += Math.round(s.time * 60);
    if (!force && key === this.lastKey) return; this.lastKey = key; drawFace(this.cx, this.face, s); this.map.needsUpdate = true;
  }
  update(dt, cam) {
    if (!this.g.visible && dt > 0.001) return;
    const { s, e } = this; s.time += dt;
    for (const k in KEYS) s[k] = damp(s[k], e[k], RATE[k] * (this.slow ?? 1), dt);
    // blinking
    this.blinkT -= dt; if (this.blinkT < 0) { this.blink = 1; this.blinkT = 1.8 + Math.random() * 3.6; } this.blink = Math.max(0, this.blink - dt * 6.5);
    const eyeKeep = s.eye; if (e.shock < 0.5) s.eye *= 1 - Math.sin(Math.min(1, this.blink) * Math.PI) * 0.98;
    // laughing shakes everything
    this.laugh = Math.max(0, this.laugh - dt * 0.55); this.lt += dt; const L = Math.min(1, this.laugh), lp = Math.sin(this.lt * TAU * 5.1);
    // head and body on springs
    const P = this.pose; this.breathe += dt;
    let ay = 0, ap = 0;
    if (this.follow) { const tgt = this.gaze || cam; _v.copy(tgt).sub(this.headPos(_v2)); ay = Math.atan2(_v.x, _v.z) - this.ph.turn[0]; ay = Math.atan2(Math.sin(ay), Math.cos(ay)); ap = Math.atan2(_v.y, Math.hypot(_v.x, _v.z)); ay = clamp(ay, -1.1, 1.1) * this.follow; ap = clamp(ap, -0.9, 0.9) * this.follow; }
    for (const k in P) {
      const h = this.ph[k]; let t = P[k]; if (k === 'yaw') t += ay * 0.72; if (k === 'pitch') t += ap * 0.78;
      const w = (k === 'turn' || k === 'lean') ? 7 : 14; h[1] += ((t - h[0]) * w * w - h[1] * 2 * 0.52 * w) * dt; h[0] += h[1] * dt;
    }
    const h = this.ph;
    this.root.position.set(this.pos.x + h.x[0], this.pos.y + h.y[0] + Math.sin(this.breathe * 1.7) * 0.008 + L * lp * 0.026, this.pos.z + h.z[0]);
    this.root.rotation.set(h.lean[0] * 0.6 + L * 0.05, h.turn[0], 0);
    this.head.rotation.set(-h.pitch[0] + L * (0.05 * lp - 0.12), h.yaw[0], h.roll[0] + L * Math.sin(this.lt * TAU * 1.3) * 0.06, 'YXZ');
    this.root.updateMatrixWorld(true);
    // eyes go the rest of the way
    _v.copy(this.gaze || cam); this.hd.worldToLocal(_v); _v.normalize(); if (_v.z < 0.1) _v.z = 0.1;
    if (this.follow > 0.3) { s.lookX = damp(s.lookX, clamp(_v.x / _v.z * 1.5, -1, 1), 22, dt); s.lookY = damp(s.lookY, clamp((_v.y / _v.z) * 1.5, -1, 1), 22, dt); } else { s.lookX = damp(s.lookX, this.lx || 0, 8, dt); s.lookY = damp(s.lookY, this.ly || 0, 8, dt); }
    // arms
    for (const a of this.A) {
      _v.copy(a.tp).sub(a.p).multiplyScalar(a.k * a.k).addScaledVector(a.v, -2 * 0.72 * a.k); a.v.addScaledVector(_v, dt); a.p.addScaledVector(a.v, dt); a.q.slerp(a.tq, 1 - Math.exp(-dt * a.k * 0.9)); a.hand.update(dt);
      const S = _v.set(a.s * this.shW * 0.92, -0.2 * this.b, 0.02); this.body.localToWorld(S);
      const T = _v2.copy(a.p); if (L > 0.05) T.y += lp * 0.02 * L;
      const dvec = _v3.copy(T).sub(S); let d = dvec.length(); const mx = (this.L1 + this.L2) * 0.995, st = clamp(d / mx, 1, 1.75), l1 = this.L1 * st, l2 = this.L2 * st; if (d > mx * st) { T.copy(S).addScaledVector(dvec, (mx * st) / d); d = mx * st; } a.up.scale.y = a.fo.scale.y = st;
      const dir = T.clone().sub(S).normalize(), c = clamp((l1 ** 2 + d * d - l2 ** 2) / (2 * l1 * d), -1, 1), hgt = l1 * Math.sqrt(1 - c * c);
      const pole = a.pole.clone().addScaledVector(dir, -a.pole.dot(dir)).normalize(), E = S.clone().addScaledVector(dir, l1 * c).addScaledVector(pole, hgt);
      a.up.position.copy(S); a.up.quaternion.setFromUnitVectors(UP, _v3.copy(E).sub(S).normalize());
      a.fo.position.copy(E); a.fo.quaternion.setFromUnitVectors(UP, _v3.copy(T).sub(E).normalize());
      a.hand.g.position.copy(T); a.hand.g.quaternion.copy(a.q);
    }
    if (this.tick) this.tick(dt);
    this.redraw(); s.eye = eyeKeep;
  }
}
function bodyZ(p, y) { for (let i = 1; i < p.length; i++) if (y >= p[i][1]) { const t = (p[i - 1][1] - y) / (p[i - 1][1] - p[i][1]); return lerp(p[i - 1][0], p[i][0], t); } return p[p.length - 1][0]; }

// ---------- cloth patterns
export function pattern(kind, a, b, c = '#fff', n = 4) {
  const cv = canvas(256, 256, (x, w) => {
    x.fillStyle = a; x.fillRect(0, 0, w, w);
    if (kind === 'dots') { x.fillStyle = b; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i * 64 + (j % 2) * 32 + 16, j * 64 + 32, 11, 0, TAU); x.fill(); } }
    if (kind === 'plaid') { x.globalAlpha = 0.55; x.fillStyle = b; for (let i = 0; i < 2; i++) { x.fillRect(i * 128 + 20, 0, 40, w); x.fillRect(0, i * 128 + 20, w, 40); } x.globalAlpha = 0.8; x.fillStyle = c; for (let i = 0; i < 2; i++) { x.fillRect(i * 128 + 92, 0, 7, w); x.fillRect(0, i * 128 + 92, w, 7); } }
    if (kind === 'stripe') { x.fillStyle = b; for (let i = 0; i < 4; i++) x.fillRect(0, i * 64, w, 28); }
    if (kind === 'vstripe') { x.fillStyle = b; for (let i = 0; i < 8; i++) x.fillRect(i * 32, 0, 9, w); }
    if (kind === 'knit') { x.strokeStyle = b; x.lineWidth = 5; for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { x.beginPath(); x.moveTo(i * 16, j * 16); x.lineTo(i * 16 + 8, j * 16 + 10); x.lineTo(i * 16 + 16, j * 16); x.stroke(); } }
    if (kind === 'flower') { const R = rng(4); for (let i = 0; i < 9; i++) { const X = (i % 3) * 85 + 42 + (R() - 0.5) * 20, Y = Math.floor(i / 3) * 85 + 42 + (R() - 0.5) * 20; x.fillStyle = b; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(X + Math.cos(k * TAU / 5) * 13, Y + Math.sin(k * TAU / 5) * 13, 10, 0, TAU); x.fill(); } x.fillStyle = c; x.beginPath(); x.arc(X, Y, 7, 0, TAU); x.fill(); } }
    if (kind === 'waves') { x.lineWidth = 15; const C = [b, c, a]; for (let j = -1; j < 9; j++) { x.strokeStyle = C[(j + 9) % 3]; x.beginPath(); for (let i = -16; i <= 272; i += 8) x.lineTo(i, j * 32 + 16 + Math.sin((i / 256) * TAU * 2) * 14); x.stroke(); } }
  });
  return tex(cv, { repeat: [n, n * 0.62] });
}

// ---------- extras that hang off people
export const X = {
  bow: (color, x, y, z, s = 1, r = 0) => (D) => { const b = bow(cloth(color), s); b.position.set(x, y, z); b.rotation.set(-0.1, Math.atan2(x, Math.max(0.2, z)) * 0.8, r); D.hd.add(b); D.ribbon = b; },
  braids: (tie) => (D) => { for (const k of [-1, 1]) D.hd.add(braid(D.hairM, cloth(tie), [[k * 0.93, -0.28, -0.16], [k * 1.12, -0.55, 0.05], [k * 1.06, -1.0, 0.3], [k * 0.98, -1.42, 0.4]], 0.2, 0.13, 8)); },
  band: (color, r = 1.245) => (D) => { const g = shell(120, 14, (a, e) => { const t = e / (Math.PI / 2), R = lerp(0.8, r + 0.03 * Math.cos(t * 1.5), smooth(-0.32, -0.05, Math.cos(a))); return V(Math.sin(a) * R * 0.99, Math.cos(a) * R * 1.03, t * 0.12); }); D.hd.add(mesh(g, Object.assign(cloth(color), { side: THREE.DoubleSide }), 0, 0.0, 0.1, { r: [-0.2, 0, 0] })); },
  mustache: (color) => (D) => { const m = paint(color, { rough: 0.55, bumpScale: 1.5 }), p = headPoint(dirOf(0, deg(-15)), D.H); for (const k of [-1, 1]) D.hd.add(mesh(latheSmooth([[0.001, 0], [0.075, 0.05], [0.085, 0.14], [0.05, 0.27], [0.001, 0.38]], 18, 20), m, k * 0.015, p.y, p.z + 0.02, { r: [0, k * 0.35, -k * 1.82], s: [1, 1, 0.75] })); D.stache = true; },
  glasses: (color, r = 0.255) => (D) => { const m = metal(color, 0.25), g = new THREE.Group(), z = 1.03, y = (0.5 - D.face.eyeY / 1024) * deg(142), w = 0.375; for (const k of [-1, 1]) { g.add(mesh(torus(r, 0.017, 40, 8), m, k * w, y, z - 0.085, { r: [0, k * 0.3, 0] })); g.add(mesh(tube([[k * (w + r * 0.94), y + 0.03, z - 0.19], [k * 0.92, y + 0.05, 0.55], [k * 1.0, y + 0.02, 0.0]], 0.015, 20, 6), m)); } g.add(mesh(tube([[-w + r * 0.98, y + 0.03, z - 0.03], [0, y + 0.075, z + 0.035], [w - r * 0.98, y + 0.03, z - 0.03]], 0.017, 16, 6), m)); D.hd.add(g); D.specs = g; },
  beret: (color) => (D) => { const m = cloth(color); D.hd.add(mesh(latheSmooth([[0.001, 0.3], [0.5, 0.26], [0.86, 0.12], [0.94, 0.0], [0.8, -0.09], [0.7, -0.1]], 48, 30), m, 0.16, 1.02, 0.0, { r: [-0.02, 0, -0.3], s: [1.02, 1.15, 1.02] })); D.hd.add(mesh(caps(0.03, 0.08, 8), m, 0.27, 1.39, 0.0, { r: [0, 0, -0.3] })); },
  scarf: (color) => (D) => { const m = cloth(color); D.body.add(mesh(torus(0.23 * D.b, 0.1 * D.b, 40, 14), m, 0, 0.02, 0.02, { r: [Math.PI / 2 + 0.12, 0, 0], s: [1, 0.95, 1] })); D.body.add(mesh(caps(0.085 * D.b, 0.42 * D.b, 12), m, 0.14 * D.b, -0.3 * D.b, 0.36 * D.b, { s: [1, 1, 0.45], r: [-0.12, 0, 0.16] })); },
  partyhat: (a, b) => (D) => { const c = canvas(256, 256, (x) => { x.fillStyle = a; x.fillRect(0, 0, 256, 256); x.fillStyle = b; for (let i = 0; i < 6; i++) { x.save(); x.translate(i * 43, 0); x.beginPath(); x.moveTo(0, 0); x.lineTo(20, 0); x.lineTo(60, 256); x.lineTo(40, 256); x.fill(); x.restore(); } }); const g = new THREE.Group(); g.add(mesh(new THREE.ConeGeometry(0.4, 0.95, 40, 1, true), paint('#fff', { map: tex(c), side: THREE.DoubleSide }), 0, 0.42, 0)); g.add(mesh(ball(0.1, 14, 10), cloth('#fff8e8'), 0, 0.93, 0)); g.position.set(0.12, 0.98, 0.02); g.rotation.set(0.06, 0, -0.16); D.hd.add(g); D.hat = g; },
  nightcap: (color) => (D) => { const m = cloth(color); D.hd.add(mesh(torus(0.86, 0.12, 48, 12), cloth('#f4ead6'), 0, 0.52, -0.05, { r: [Math.PI / 2 - 0.2, 0, 0] })); D.hd.add(mesh(tube([[0, 0.6, -0.08], [0.03, 1.05, -0.12], [0.3, 1.32, -0.2], [0.74, 1.1, -0.2], [0.98, 0.62, -0.1]], 1, 40, 18), m)); const t = D.hd.children[D.hd.children.length - 1].geometry, p = t.attributes.position, c = new THREE.CatmullRomCurve3([V(0, 0.6, -0.08), V(0.03, 1.05, -0.12), V(0.3, 1.32, -0.2), V(0.74, 1.1, -0.2), V(0.98, 0.62, -0.1)]); for (let i = 0; i <= 40; i++) { const q = c.getPointAt(i / 40), r = lerp(0.84, 0.05, Math.pow(i / 40, 0.62)); for (let j = 0; j <= 18; j++) { const n = i * 19 + j; _v.fromBufferAttribute(p, n).sub(q).multiplyScalar(r).add(q); p.setXYZ(n, _v.x, _v.y, _v.z); } } t.computeVertexNormals(); D.hd.add(mesh(ball(0.15, 18, 14), cloth('#f4ead6'), 0.99, 0.52, -0.08)); },
  pencil: () => (D) => { const g = new THREE.Group(); g.add(mesh(cyl(0.035, 0.035, 0.62, 6), paint('#d8a02c'))); g.add(mesh(new THREE.ConeGeometry(0.035, 0.1, 6), paint('#e9cfa2'), 0, 0.36, 0)); g.position.set(D.H.wide * 1.06, 0.12, 0.05); g.rotation.set(1.45, 0, 0.1); D.hd.add(g); D.pencil = g; },
  braces: (color) => (D) => { const m = cloth(color); for (const k of [-1, 1]) D.body.add(mesh(tube([[k * 0.2, -0.03, 0.2], [k * 0.26, -0.24, 0.4], [k * 0.25, -0.7, 0.385], [k * 0.2, -1.2, 0.36]].map((p) => p.map((q) => q * D.b)), 0.035 * D.b, 20, 6), m, 0, 0, 0, { s: [1, 1, 1] })); },
  bowtie: (color) => (D) => { const b = bow(cloth(color), 0.95 * D.b); b.position.set(0, -0.04 * D.b, 0.27 * D.b); for (const c of b.children.slice()) if (c.geometry.type === 'CapsuleGeometry') b.remove(c); D.body.add(b); },
  brooch: (color) => (D) => { D.body.add(mesh(ball(0.06 * D.b, 16, 12), paint(color, { coat: 1, rough: 0.15 }), 0.2 * D.b, -0.26 * D.b, 0.36 * D.b, { s: [1, 1, 0.5] })); },
  headphones: (color) => (D) => { const m = metal('#c9ccd2', 0.25); D.hd.add(mesh(torus(1.2, 0.028, 40, 8, Math.PI), m, 0, 0.06, -0.02)); for (const k of [-1, 1]) D.hd.add(mesh(ball(0.23, 20, 16), cloth(color), k * 1.17, 0.02, 0, { s: [0.45, 1, 1] })); },
};
export const all = (...f) => (D) => f.forEach((g) => g(D));
