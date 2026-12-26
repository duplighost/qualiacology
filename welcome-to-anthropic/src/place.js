// A room of the building: what blender/<name>.py made, its light, whoever is in it, and what happens there.
import * as THREE from 'three';
import { Room, Door } from './room.js';
import { Pack, capture } from './assets.js';
import { surface, effect } from './mats.js';
import { Volume, Crowd, Herd } from './crowd.js';
import { Cast } from './claude.js';
import { G, play } from './g.js';
import { ease } from './player.js';

export class Place extends Room {
  constructor(name, nl = 2) { super(name, nl); this.casts = []; this.crowds = []; this.signs = []; this.ticks = []; this.moving = []; this.echo = { time: .6, bright: 4200, wet: .15 }; this.floors = []; this.light.u.uEnvK.value = 1; this.weights = {}; }
  // name: which .bin; what is in 'static' is drawn as it is, everything in `loose` waits for you to place it with this.pack.mesh(key)
  async pack_(name = this.name, tweak = {}) {
    const p = this.pack = await Pack.load(name, this.light, tweak), h = p.head; this.layers = Object.values(h.lm)[0]?.map((n) => n.split('_').pop()) || []; for (const g of Object.keys(h.lm)) if (h.meshes[g]) { const o = p.mesh(g); o.name = g; this.scene.add(o); (this.baked ||= {})[g] = o; }
    for (const c of h.col || []) this.solids.push({ ...c }); for (const [k, d] of Object.entries(h.portals || {})) this.gate(k, d); this.marks = h.marks || {}; this.ex = h.extra || {}; if (h.air) this.air(); return p;
  }
  // the light in the air, for the crowd: every layer added up at its present strength
  air() {
    const a = this.pack.head.air, [X, Y, Z] = a.n, F = this.airF ||= Object.fromEntries(Object.entries(a.layers).map(([k, off]) => [k, new Float32Array(this.pack.buf, this.pack.o + off, X * Y * Z * 6)]));
    const f = (px, py, pz, x, y, z) => { const i = (z * Y * X + y * X + x) * 6, e = [0, 0, 0], d = [0, 0, 0]; let s = 1e-5; for (const k in F) { const w = this.weights[k] ?? 1, q = F[k]; if (!w) continue; const l = (q[i] * .3 + q[i + 1] * .55 + q[i + 2] * .15) * w; for (let c = 0; c < 3; c++) { e[c] += q[i + c] * w; d[c] += q[i + 3 + c] * l; } s += l; } return [e, d.map((v) => v / s)]; };
    if (!this.volume) this.volume = new Volume(a.lo, a.hi, a.n, f); else { const n = new Volume(a.lo, a.hi, a.n, f); this.volume.A.image.data.set(n.A.image.data); this.volume.B.image.data.set(n.B.image.data); this.volume.A.needsUpdate = this.volume.B.needsUpdate = true; }
  }
  // how strong a layer of the baked light is. The crowd hears about it too
  // this.glows = { opal: 'lamp', pane: 'day' }: what shines with which layer
  dim(layer, k) { const i = this.layers.indexOf(layer); if (i < 0) return; this.weights[layer] = k; this.light.u['uLw' + i].value.setScalar(k); this.airDirty = true; for (const [m, l] of Object.entries(this.glows || {})) if (l === layer) for (const o of Object.values(this.pack.mats)) if (o.name === m) { const u = o.uniforms.uEmit; (o.glow ||= u.value.clone()); u.value.copy(o.glow).multiplyScalar(k); } }
  // a crowd that the graphics card moves by itself: fill(herd) adds everybody
  crowd(max, fill, o = {}) { const h = new Herd(max); fill(h); const c = new Crowd(h, this.light, { volume: this.volume, ...o }); this.scene.add(c.group); this.crowds.push(c); return c; }
  cast(max = 24, o = {}) { return new Cast(this, max, o); }
  // something you can use: at (a point), what a click does, one word for it
  thing(at, r, word, use, o = {}) { const t = { at: at.isVector3 ? at : new THREE.Vector3(...at), r, word, use, reach: 2, on: () => true, ...o }; this.things.push(t); return t; }
  mesh(geo, mat, x = 0, y = 0, z = 0, yaw = 0) { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = yaw; o.updateMatrixWorld(true); this.scene.add(o); return o; }
  mat(o) { return surface(this.light, o); }
  fxmat(o) { return effect(this.light, o); }
  // a baked door leaf called `key` hung in doorway a (of this room), seen from both sides
  door(a, b, key, o) { const d = new Door(a, b, (l) => this.pack.mesh(key, { more: { light: l } }), o); (this.leaves ||= []).push(d); return d; }
  // a leaf that's shut, for a doorway with nothing behind it (yet). on(false) takes it away
  blank(name, key) { const p = this.doors[name], o = this.pack.mesh(key); o.matrixAutoUpdate = false; o.matrix.copy(p.frame).multiply(new THREE.Matrix4().makeTranslation(-p.w / 2 + .006, .004, -.05)); this.scene.add(o); o.updateMatrixWorld(true); const e = p.frame.elements, s = { t: 'b', x: e[12], z: e[14], hx: p.w / 2 + .02, hz: .06, a: Math.atan2(-e[2], e[0]), y0: e[13] - .5, y1: e[13] + 2.2 }; this.solids.push(s); return { on: (k) => { o.visible = k; s.off = !k; } }; }
  every(f) { this.ticks.push(f); return f; }
  play(f) { const a = play(f); (this.acts ||= []).push(a); return a; }
  quit() { for (const a of this.acts || []) a.stop(); this.acts = []; for (const c of this.casts) for (const a of c.all) if (a.path) a.path.r = () => {}; }
  floor(p) { let y = 0; for (const f of this.floors) { const h = f(p); if (h != null && h <= p.y + .5 && h > y) y = h; } return y; }
  async after() { if (this.pack && !this.noEnv) { const e = this.env || { pos: [0, 1.4, 0], lo: [-4, 0, -4], hi: [4, 3, 4] }; await capture(this, e.pos, e.lo, e.hi, e.size || 128); } }
  tick(dt, view) { if (this.airDirty) { this.airDirty = false; if (this.airF) this.air(); } for (const c of this.crowds) { if (G.player.room === this) c.u.uMe.value.copy(G.player.p); else c.u.uMe.value.y = -99; } for (const c of this.casts) c.tick(dt); for (const f of this.ticks) f(dt); this.run?.(dt, view); }
  before(cam, depth, from) { const h = G.gfx.h; for (const c of this.casts) c.before(cam, h); for (const c of this.crowds) c.before(cam, h); this.sees?.(cam, depth, from); }
  enter(p, d) { G.snd?.room(this.echo); this.came?.(p, d); }
}
export const dist = (a, x, z) => Math.hypot(a.x - x, a.z - z);
