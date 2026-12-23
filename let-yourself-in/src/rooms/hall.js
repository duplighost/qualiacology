// THE HALL. It is longer than the house. The end of it does not want to be reached, so stop trying.
import * as THREE from 'three';
import { Room } from '../room.js';
import { Pack, capture } from '../assets.js';
import { surface } from '../mats.js';
import { Figure } from '../figure.js';
import { G, Beats } from '../g.js';
import { clamp, ease, smooth, lerp, wrap } from '../player.js';
const V = (...a) => new THREE.Vector3(...a);
const N = 34;

export class Hall extends Room {
  constructor() { super('hall'); this.uEnd = { value: 5.2 }; this.look = { exposure: 1.0, min: .6, max: 2.2, bloom: .07 }; this.far = 160; this.reset0(); }
  reset0() { this.st = 'wait'; this.t = 0; this.v = 0; this.endZ = 5.2; this.met = false; this.back = 0; }
  async load() {
    const near = `irr *= 1. - .42*exp(-abs(vW.z + uEnd)*2.4);`; const p = this.pack = await Pack.load('hall', this.light);
    const inst = Array.from({ length: N }, (_, i) => new THREE.Matrix4().makeTranslation(0, 0, 12 - i * 3));
    this.run = p.mesh('mod', { inst, more: { key: 'm', uniforms: { uEnd: this.uEnd }, code: { FHEAD: 'uniform float uEnd;', FSURF: 'if(vW.z<-uEnd-.085) discard;', FIRR: near } } });   // nothing past the end wall, or it shows round the door this.run.children.forEach((m) => { m.frustumCulled = false; });
    this.front = p.mesh('front'); this.end = p.mesh('end'); this.scene.add(this.run, this.front, this.end);
    // pictures between the lamps. Each is a little closer in than the last
    this.pics = [0, 1, 2, 3, 4].map((k) => surface(this.light, { tint: [.8, .74, .6], rough: .5, uniforms: { uPic: { value: null } }, code: { FHEAD: 'uniform sampler2D uPic;', FSURF: 'alb = texture(uPic, vec2(vUv.x, vUv.y)).rgb*.95; rough=.42;', FIRR: 'irr = vec3(.50,.40,.29);' } }));
    const fr = [], pl = new THREE.PlaneGeometry(.55, .71), by = [[], [], [], [], []]; for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const m = new THREE.Matrix4().makeRotationY(s < 0 ? Math.PI / 2 : -Math.PI / 2); m.setPosition(s * (1 - .004), 1.66, -i * 3 - 2.25); fr.push(m); by[(i * 2 + (s > 0 ? 1 : 0)) % 5].push(m); }
    const f = p.mesh('frame', { inst: fr, more: { key: 'fr', uniforms: { uEnd: this.uEnd }, code: { FHEAD: 'uniform float uEnd;', FSURF: 'if(vW.z<-uEnd-.085) discard;' } } }); f.children.forEach((m) => { m.frustumCulled = false; }); this.scene.add(f); by.forEach((ms, k) => { const mt = this.pics[k].clone(); mt.uniforms = this.pics[k].uniforms; mt.defines = { ...mt.defines, INST: 1 }; const m = new THREE.InstancedMesh(pl, mt, ms.length); ms.forEach((x, i) => m.setMatrixAt(i, x)); m.frustumCulled = false; this.scene.add(m); }); this.picGroup = f;
    const P = p.head.portals; this.gate('front', P.front); this.gate('end', P.end);
    this.seg(-1, .3, -1, -120); this.seg(1, .3, 1, -120); this.seg(-1, 0, -.48, 0); this.seg(.48, 0, 1, 0); this.eL = this.seg(-1, 0, -.48, 0); this.eR = this.seg(.48, 0, 1, 0);
    this.place(5.2); this.scene.updateMatrixWorld(true);
  }
  async after() { this.place(60); await capture(this, [0, 1.5, -7.2], [-1, 0, -60], [1, 2.9, 0]); this.place(5.2); }
  link() {
    const s = G.rooms.sitting; if (s) { this.door = new G.Door(this.doors.end, s.doors.hall, (L) => this.pack.mesh('leaf', { more: { light: L, key: 'leaf' } }), { max: 1.7 }); this.things.push({ at: V(), r: .7, reach: 2.0, on: () => this.door.want === 0 && (this.st === 'here' || this.st === 'wait'), use: () => this.go() }); }
    this.who = new Figure(this, { glow: 1.4 }); this.who.visible = false;
  }
  go() { if (!G.rooms.sitting?.ready) return; this.door.open(); G.snd?.play('open2', { room: this, at: this.knob(), gain: .8 }); }
  knob() { return V(0, 1.1, -this.endZ); }
  place(z) {
    this.endZ = z; this.uEnd.value = z; this.end.position.set(0, 0, 27 - z); this.doors.end.place([0, 0, -z - .08], [0, 0, 1]); this.eL.z0 = this.eL.z1 = this.eR.z0 = this.eR.z1 = -z; if (this.door) this.door.set(this.door.ang);
    if (this.things[0]) this.things[0].at.set(0, 1.15, -z);
  }
  reset() { this.reset0(); this.who.visible = false; if (this.door) { this.door.want = 0; this.door.set(0); } this.place(5.2); }
  surface(p) { return Math.abs(p.x) < .47 ? 'carpet' : 'marble'; }
  air() { return this.endZ > 16 ? 'hallfar' : 'hall'; }

  // you are let in just in time to see somebody go out at the far end
  glimpse() { if (this.met) return; this.met = true; this.wt = 0; this.who.visible = true; this.who.first = true; if (this.door) { this.door.ang = .01; this.door.set(1.25); this.door.want = 1.25; } }
  tick(dt, view) {
    const pl = G.player, here = view.here, z = pl.p.z; const yard = G.rooms.yard;
    if (!here && yard?.front && yard.front.ang > .05 && this.st === 'wait') this.glimpse();
    if (this.who?.visible) { this.wt += dt; const d = 3.55 + Math.max(0, this.wt - .55) * 1.35; this.who.pose(V(.03, 0, -d), 0, 0, { speed: this.wt > .55 ? 1.35 : 0, dt }); if (d > 6.0) this.who.visible = false; if (d > 5.7 && this.door.want > 0) { this.door.want = 0; G.snd?.play('shut', { room: this, at: this.knob(), gain: .55, when: .35 }); } }
    this.door?.tick(dt);
    if (!here) return; if (!this.met && this.st === 'wait') { this.met = true; if (this.door) { this.door.want = 0; this.door.set(0); } } this.t += dt; const s = G.snd, look = wrap(pl.yaw);
    const shutFront = () => { if (yard?.front && yard.front.want > 0) { yard.front.close(); s?.play('shut', { room: this, at: V(0, 1.1, 0), gain: .8, when: .55 }); } };
    if (this.st === 'wait') { if (z < -1.25 && this.met && !this.who.visible && this.door.shut) { this.st = 'stretch'; this.t = 0; this.v = .4; this.str = s?.play('stretch', { gain: .8, wet: .6 }); shutFront(); } }
    else if (this.st === 'stretch') {
      const T = this.t; this.v = T < 4.4 ? Math.min(17, this.v + dt * (2.2 + this.v * .95)) : Math.max(0, this.v - dt * 9); this.place(Math.min(66, this.endZ + this.v * dt)); if (T < 4.4) pl.kickTo = 13 * smooth(0, 3.4, T); else pl.kickTo = 0;
      if (T > 4.4 && this.v <= .01) { this.st = 'chase'; this.t = 0; }
    } else if (this.st === 'chase') {
      const gap = this.endZ + z; if (gap < 34) this.place(Math.min(94, this.endZ + (34 - gap) * Math.min(1, dt * 4)));
      if (this.t > 4.2 && !this.moved && z < -3.5) { this.moved = true; const n = Math.floor(Math.min(8, (94 - this.endZ) / 3) / 5) * 5 || 5; const d = n * 3; if (this.endZ + d <= 98) { pl.p.z -= d; pl.eye.z -= d; pl.eyeWas.z -= d; this.place(this.endZ + d); if (s) s.jumped = true; } }
      if (this.t > 5.6 && !this.slammed) { this.slammed = true; s?.play('slam', { room: this, at: V(0, 1.2, 0), gain: 1.5, ref: 9 }); this.t2 = 0; }
      if (this.slammed) { this.t2 += dt; if (Math.abs(look) > 1.75) { this.back += dt; if (this.back > .12) this.bring(); } else if (this.t2 > 7.5) { this.st = 'rush'; this.t = 0; s?.play('rush', { gain: .9 }); } }
    } else if (this.st === 'rush') { const to = -z + 1.5, k = smooth(0, .75, this.t); this.place(lerp(this.endZ, to, k * k)); if (this.t > .8) { this.place(to); this.st = 'here'; pl.dipV -= .8; } }
    else if (this.st === 'here') { if (this.door.want === 0) { /* it waits */ } }
    pl.zoom = ease(pl.zoom || 0, pl.kickTo || 0, 3, dt);
  }
  bring() { const pl = G.player; this.st = 'here'; this.place(clamp(-pl.p.z + 1.25, 5.2, 98)); G.snd?.play('blink', { room: this, at: this.knob(), gain: .25 }); }
  leave() { G.player.kickTo = 0; G.player.zoom = 0; this.door?.close(); G.snd?.play('shut', { room: this, at: this.knob(), gain: .7, when: .45 }); }
  beds(s) { s.bed('a_room', 1); s.bed('padA', .10, { wet: .5 }); }
  hum() { return { room: this, at: V(0, 1.4, -Math.min(this.endZ + 1.5, -G.player.p.z + 13)), gain: .55, lp: 780, ref: 2.4 }; }
}
