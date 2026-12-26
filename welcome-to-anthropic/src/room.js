// What every room has: somewhere to stand, ways out, light, and a few things to touch.
import * as THREE from 'three';
import { RoomLight } from './mats.js';
import { Portal } from './gfx.js';
import { ease } from './player.js';

export class Room {
  constructor(name, nl = 0) {
    this.name = name; this.light = new RoomLight(nl);
    this.scene = new THREE.Scene(); this.fx = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = this.fx.matrixWorldAutoUpdate = false;
    this.portals = []; this.solids = []; this.things = []; this.sky = new THREE.Color(0, 0, 0); this.look = {}; this.ready = false; this.doors = {};
  }
  gate(name, d) { const p = new Portal(this, d.pos, d.n, d.up, d.w, d.h, d.k || 1); p.name = name; this.portals.push(p); return (this.doors[name] = p); }
  seg(x0, z0, x1, z1, o = {}) { const s = { t: 's', x0, z0, x1, z1, ...o }; this.solids.push(s); return s; }
  // walls of a rectangular room with gaps: [side, from, to] where side is 'n' (z0) 's' (z1) 'w' (x0) 'e' (x1)
  box(x0, z0, x1, z1, gaps = []) {
    const run = (side, a, b, f) => { let c = [[a, b]]; for (const [s, g0, g1] of gaps) if (s === side) c = c.flatMap(([p, q]) => (g0 >= q || g1 <= p ? [[p, q]] : [[p, g0], [g1, q]])); c.filter(([p, q]) => q - p > .01).forEach(([p, q]) => f(p, q)); };
    run('n', x0, x1, (p, q) => this.seg(p, z0, q, z0)); run('s', x0, x1, (p, q) => this.seg(p, z1, q, z1)); run('w', z0, z1, (p, q) => this.seg(x0, p, x0, q)); run('e', z0, z1, (p, q) => this.seg(x1, p, x1, q));
  }
  tick() {}
}

// A door leaf hung in portal `b`, swinging into b's room. From a's side it is only drawn shut; once it moves you see it through the doorway.
export class Door {
  // every door there is: a shut one has to be able to open even when you can't see the room that hung it
  static all = new Set();
  constructor(a, b, mk, { max = 1.72, side = 1 } = {}) {
    this.a = a; this.b = b; this.ang = 0; this.want = 0; this.max = max; this.k = 3.2; this.side = side; this.locked = false; this.on = {};
    this.ga = mk(a.room.light); this.gb = mk(b.room.light); this.ga.matrixAutoUpdate = this.gb.matrixAutoUpdate = false; a.room.scene.add(this.ga); b.room.scene.add(this.gb);
    this.solid = { t: 'b', x: 0, z: 0, hx: b.w / 2, hz: .05, a: 0, off: false }; this.solidA = { ...this.solid }; a.room.solids.push(this.solidA); b.room.solids.push(this.solid);
    this.set(0); Door.all.add(this);
  }
  set(t) {
    this.ang = t; const s = this.side; const m = new THREE.Matrix4().makeRotationY(-t * s); m.setPosition(-s * this.b.w / 2 + s * .006, .004, .004);
    if (s < 0) m.multiply(new THREE.Matrix4().makeRotationY(Math.PI)).multiply(new THREE.Matrix4().makeTranslation(0, 0, -.044));
    if (this.b.k !== 1) m.scale(new THREE.Vector3(this.b.k, this.b.k, this.b.k));   // a door in a room where a metre is bigger
    this.gb.matrix.multiplyMatrices(this.b.frame, m); this.gb.updateMatrixWorld(true);
    const shut = t < .002; this.a.open = this.b.open = !shut; this.ga.visible = shut;
    if (shut) { this.ga.matrix.multiplyMatrices(this.b.warp, this.gb.matrix); this.ga.updateMatrixWorld(true); }
    const pa = new THREE.Vector3().setFromMatrixPosition(this.a.frame), pb = new THREE.Vector3().setFromMatrixPosition(this.b.frame);
    const put = (k, p, f) => { k.x = p.x; k.z = p.z; const e = f.elements; k.a = Math.atan2(-e[2], e[0]); k.off = t > .55; k.y0 = p.y - .5; k.y1 = p.y + 2.2 * (k === this.solid ? this.b.k : this.a.k); };
    put(this.solidA, pa, this.a.frame); put(this.solid, pb, this.b.frame);
  }
  tick(dt) {
    if (this.gone) return; if (Math.abs(this.want - this.ang) < .001) { if (this.ang !== this.want) this.set(this.want); return; }
    const was = this.ang; let v = ease(this.ang, this.want, this.k, dt); const least = .25 * dt; if (Math.abs(v - this.ang) < least) v = this.ang + Math.sign(this.want - this.ang) * Math.min(least, Math.abs(this.want - this.ang));
    this.set(v); if (this.want === 0 && was > .02 && v <= .02) { this.set(0); this.on.shut?.(); }
  }
  // taken off its hinges for a while (the doorway goes somewhere else), and put back
  away(on = true) { this.gone = on; this.solid.off = this.solidA.off = on; this.ga.visible = false; this.gb.visible = !on; if (!on) this.set(this.ang = this.want = 0); }
  open(x = 1) { if (this.want === 0) this.on.open?.(); this.want = this.max * x; }
  close() { if (this.want > 0) this.on.close?.(); this.want = 0; }
  get shut() { return this.ang < .002 && this.want === 0; }
}
