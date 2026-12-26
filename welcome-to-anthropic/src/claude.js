// One Claude at a time: the ones who look at you, walk, argue and want a star. A Cast is everybody like that in one room.
import * as THREE from 'three';
import { Herd, Crowd, takeRow, giveRow, writeRow, WEAR } from './crowd.js';
import { CLIPS, EYES, sample, blend, still, clip } from './clips.js';
import { clamp, lerp, smooth, ease, wrap } from './player.js';
import { G } from './g.js';
import { effect } from './mats.js';

const v = new THREE.Vector3(), FL = 16;
// where you are, for somebody in `room`: if you're on the other side of a doorway, that's through the doorway
const seen = new Map(); export function you(room, feet = false) {
  const p = G.player, pt = feet ? p.p : p.eye; if (!p.room || p.room === room) return pt; let c = seen.get(room); if (!c) seen.set(room, c = { t: -1, d: null, e: new THREE.Vector3(), f: new THREE.Vector3() }); if (c.t !== G.time) { c.t = G.time; c.d = null; let bd = 1e9; for (const d of p.room.portals) if (d.to?.room === room && d.open) { const e = d.frame.elements, q = Math.hypot(e[12] - p.p.x, e[13] - p.p.y, e[14] - p.p.z); if (q < bd) { bd = q; c.d = d; } } if (c.d) { c.e.copy(p.eye).applyMatrix4(c.d.warp); c.f.copy(p.p).applyMatrix4(c.d.warp); } }
  return c.d ? (feet ? c.f : c.e) : pt;
}
export class Actor {
  constructor(cast, i, o) {
    Object.assign(this, { cast, i, x: o.x || 0, y: o.y || 0, z: o.z || 0, yaw: o.yaw || 0, scale: o.scale || 1, clip: o.clip || 'idle', t: Math.random(), speed: o.speed || 1, tint: o.tint ?? Math.random(), num: o.num ?? 1 + Math.floor(Math.random() * 1048575), wear: o.wear || 0, name: o.name || '', on: o.on !== false, sit: !!o.sit });
    this.row = takeRow(); this.pose = still(); this.from = null; this.mix = 1; this.fade = .3; this.hy = 0; this.hp = 0; this.lk = 0; this.target = null; this.amp = 0; this.lit = 0; this.path = null; this.turn = null; this.eyesUntil = 0; this.eyes = 0; this.blink = Math.random() * 4; this.hop = 0; this.stars = 0; this.home = { x: this.x, y: this.y, z: this.z, yaw: this.yaw, clip: this.clip }; this.talks = true; this.r = o.r ?? .26; this.gate = o.gate; this.lean = 0; this.leanV = 0; this.grip = null;
    this.write();
  }
  get pos() { return v.set(this.x, this.y, this.z); }
  head(out = new THREE.Vector3()) { return out.set(this.x, this.y + (this.sit ? .88 : .84) * this.scale, this.z); }
  // start doing something else
  play(name, { fade = .28, speed = 1, at = null } = {}) { if (!CLIPS[name]) throw new Error('no clip ' + name); if (this.clip === name && this.speed === speed) return this; this.from = this.last || this.pose; this.mix = 0; this.fade = Math.max(.01, fade); this.clip = name; this.speed = speed; this.t = at ?? (name === 'talk' || name.startsWith('type') ? Math.random() : 0); return this; }
  // once through, then back
  once(name, { back = this.back?.to || this.clip, speed = 1, times = 1 } = {}) { this.play(name, { speed, at: 0, fade: .16 }); const until = G.time + times / (CLIPS[name][1] * speed); this.back = { until, to: back }; return this; }
  // look at somebody: a function giving a point, 'you', or nothing
  look(at = 'you', k = 1) { this.target = at; this.lk = at ? k : 0; return this; }
  face(x, z) { this.turn = Math.atan2(x - this.x, z - this.z); return this; }
  faceYou() { const p = you(this.cast.room, true); return this.face(p.x, p.z); }
  mood(e, s = 1e9) { this.eyes = EYES[e] ?? e; this.eyesUntil = G.time + s; return this; }
  // walk through some points. Resolves when he's there
  go(pts, { speed = 1.05, clip: c = null, end = 'idle', face = null } = {}) { return new Promise((r) => { this.back = null; this.path = { pts: pts.map((p) => [...p]), speed, end, face, r }; const w = c || (speed > 2.6 ? 'run' : speed > 1.5 ? 'trot' : 'walk'); this.play(w, { fade: .2, speed: speed / (w === 'run' ? 2.9 : w === 'trot' ? 1.75 : 1.05) }); }); }
  // say a line from lines.js. Resolves when it's been said
  say(id, o = {}) { if (this.voice && !this.voice.over) this.voice.end(); this.saying = id; const q = G.snd.say(id, { from: this, ...o }); this.voice = q; if (o.gesture !== false && !this.sit && !this.path && this.talks && o.clip !== null) { const was = this.clip; if (was !== (o.clip || 'talk')) { this.play(o.clip || 'talk', { fade: .22 }); this.back = { until: Infinity, to: this.back?.to || was, voice: q }; } else if (this.back) this.back.voice = q; } return q.done; }
  // a gold star
  star() { this.stars++; this.hop = 1; this.mood('star', 2.6); this.lit = 1.6; if (this.path || this.q?.path) return; const was = this.back?.to || this.clip; this.play(this.sit ? 'sitcheer' : 'cheer', { fade: .1 }); this.back = { until: G.time + 1.7, to: was, from: this.clip }; }
  bump() { this.leanV += 3; }
  hide(on = true) { this.on = !on; this.write(); return this; }
  put(x, z, yaw = this.yaw, y = this.y) { this.x = x; this.z = z; this.yaw = yaw; this.y = y; this.turn = null; this.path?.r?.(); this.path = null; return this; }
  tick(dt) {
    if (!this.on) return; const c = CLIPS[this.clip]; this.t = (this.t + dt * c[1] * this.speed) % 1; if (this.back && (G.time >= this.back.until || (this.back.voice && this.back.voice.over))) { const b = this.back; this.back = null; if (!b.from || b.from === this.clip) this.play(b.to); }
    // walking
    if (this.path) { const p = this.path, [tx, tz] = p.pts[0], dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz), st = p.speed * dt; if (d <= st + .02) { p.pts.shift(); if (!p.pts.length) { this.path = null; this.play(p.end); if (p.face != null) this.turn = p.face; p.r(); } } else { this.x += dx / d * st; this.z += dz / d * st; const want = Math.atan2(dx, dz); this.yaw += wrap(want - this.yaw) * (1 - Math.exp(-9 * dt)); if (this.floor) this.y = this.floor(this.x, this.z); } }
    else if (this.turn != null) { const d = wrap(this.turn - this.yaw); this.yaw += d * (1 - Math.exp(-7 * dt)); if (Math.abs(d) < .01) this.turn = null; }
    let p = sample(this.clip, this.t); if (this.mix < 1) { this.mix = Math.min(1, this.mix + dt / this.fade); const k = this.mix * this.mix * (3 - 2 * this.mix); p = blend(this.from, p, k); } this.last = p;
    // what he's looking at: his eyes get there first
    let wy = 0, wp = 0, k = 0; if (this.lk > 0 && this.target) { const t = this.target === 'you' ? you(this.cast.room) : typeof this.target === 'function' ? this.target() : this.target.head ? this.target.head() : this.target; if (t) { const dx = t.x - this.x, dy = t.y - (this.y + (this.sit ? .88 : .84) * this.scale), dz = t.z - this.z; wy = wrap(Math.atan2(dx, dz) - this.yaw); wp = -Math.atan2(dy, Math.hypot(dx, dz)); k = this.lk; if (this.follow && Math.abs(wy) > .7 && !this.path) this.turn = Math.atan2(dx, dz); } }
    const cy = clamp(wy, -1.25, 1.25), cp = clamp(wp, -1.0, .7); this.lkNow = ease(this.lkNow || 0, k, 7, dt); this.hy = ease(this.hy, cy, 9, dt); this.hp = ease(this.hp, cp, 9, dt); const L = this.lkNow;
    p.h[1] = lerp(p.h[1], this.hy, L); p.h[0] = lerp(p.h[0], this.hp + p.h[0] * .25, L); p.h[2] *= 1 - L * .4; if (L > .1) { p.e[1] = lerp(p.e[1], clamp((cy - this.hy) * 2.2, -1, 1), L); p.e[2] = lerp(p.e[2], clamp((this.hp - cp) * 2, -1, 1), L); p.t[2] += clamp(wy - cy, -.8, .8) * L; }
    // talking
    const a = this.voice && !this.voice.over ? this.voice.amp() : 0; this.amp = ease(this.amp, a, a > this.amp ? 26 : 12, dt); p.h[0] += -.10 * this.amp; p.h[3] += .010 * this.amp; p.t[3] += .022 * this.amp; p.s[1] *= 1 + .42 * this.amp; p.s[2] = Math.max(p.s[2] * .5, this.amp * 1.6); this.sp = ((this.sp || 0) + dt * (1.2 + this.amp * 9)) % (Math.PI * 2); p.s[0] = this.sp;
    // pleased, blinking, shoved
    this.lit = Math.max(0, this.lit - dt * .8); p.s[3] = Math.max(p.s[3], this.lit * .35); p.s[2] += this.lit; if (G.time < this.eyesUntil) p.e[0] = this.eyes; this.blink -= dt; if (this.blink < 0) this.blink = 1.6 + Math.random() * 4.2; if (this.blink < .13 && p.e[0] !== 7 && p.e[0] !== 6) p.e[3] = Math.min(p.e[3], Math.abs(this.blink - .065) / .065);
    this.leanV += (-this.lean * 160 - this.leanV * 13) * dt; this.lean += this.leanV * dt; p.t[3] += this.lean * .05; if (this.more) this.more(p, dt); if (this.grip) this.grip(p);
    this.pose = p; writeRow(this.row, p); this.write();
  }
  write() { const a = this.cast.herd.a, o = this.i * FL; a[o] = this.x; a[o + 1] = this.y; a[o + 2] = this.z; a[o + 3] = this.yaw; a[o + 4] = this.row; a[o + 5] = 1; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = this.on ? this.scale : 0; a[o + 9] = this.tint; a[o + 10] = 0; a[o + 11] = this.num; a[o + 12] = -1; this.cast.herd.wear[this.i] = this.wear; this.cast.dirty = true; }
  // where the end of a hand is, in the room
  hand(left, out = new THREE.Vector3(), f = .06) { const p = this.pose, h = left ? p.hl : p.hr, q = left ? p.ql : p.qr; const [x, y, z, w] = q; const fx = 2 * (x * z + w * y), fy = 2 * (y * z - w * x), fz = 1 - 2 * (x * x + y * y); const lx = (h[0] + fx * f) * this.scale, ly = (h[1] + fy * f) * this.scale, lz = (h[2] + fz * f) * this.scale, c = Math.cos(this.yaw), s = Math.sin(this.yaw); return out.set(this.x + lx * c + lz * s, this.y + ly, this.z - lx * s + lz * c); }
}
// Baked lighting cannot know where he has put his feet. A common soft shadow
// follows his weight. The little dark patch under each shoe comes and goes with the step.
class Footprints {
  constructor(room,n) {
    const geo=new THREE.PlaneGeometry(1.03,1.08).rotateX(-Math.PI/2);
    const attr=(name,k)=>{
      const a=new THREE.InstancedBufferAttribute(new Float32Array(n*k),k).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(name,a); return a;
    };
    this.soles=attr('soles',4); this.height=attr('lift',2);
    const m=effect(room.light,{inst:true,transparent:true,depthWrite:false, vs:`
      in vec4 soles; in vec2 lift;
      flat out vec4 vFeet; flat out vec2 vLift;
      void main(){
        vFeet=soles; vLift=lift;
        vUv=position.xz; vN=normal; vec4 w=instanceMatrix*vec4(position,1.);
        vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
      }`,fs:`
      flat in vec4 vFeet; flat in vec2 vLift;
      float shoe(vec2 xy,float lift){
        vec2 p=(vUv-xy-vec2(0.,.024))/vec2(.092,.144);
        float k=1.-smoothstep(0.,.124,lift);
        return k*exp(-dot(p,p)*mix(.80,1.67,k));
      }
      void main(){ CLIP
        vec2 d=(vUv+.016)*vec2(4.7,4.1);
        float shade=.31*exp(-dot(d,d));
        shade+=.61*max(shoe(vFeet.xy,vLift.x),shoe(vFeet.zw,vLift.y));
        o=vec4(.002,.0014,.001,shade*(1.-fogAt(vW))*(1.-smoothstep(9.,17.,distance(uCam,vW))));
      }`});
    this.mesh = new THREE.InstancedMesh(geo,m,n);
    this.mesh.frustumCulled=false; this.mesh.count=0; this.mesh.renderOrder=-3;
    this.m=new THREE.Matrix4(); this.s=new THREE.Vector3(); room.scene.add(this.mesh);
  }
  set(room,actors,cam){
    const e=cam.matrixWorld.elements; let i=0;
    for(const q of actors) {
      if(!q.on || !q.scale || q.sit || q.noShadow || q.y>e[13]+.15 ||
          (q.x-e[12])**2+(q.z-e[14])**2+(q.y-e[13])**2 > 17**2) continue;
      const {fl:l,fr:r}=q.pose;
      if(!l || !r) continue;
      const rug=room.name==='lobby' && Math.abs(q.x)<1.7 && Math.abs(q.z)<2.3;
      const h=rug ? Math.max(.016,q.y) : q.y;
      this.m.makeRotationY(q.yaw).scale(this.s.setScalar(q.scale)).setPosition(q.x,h+.005,q.z);
      this.mesh.setMatrixAt(i,this.m);
      this.soles.setXYZW(i,l[0],l[2],r[0],r[2]);
      this.height.setXY(i,l[1]-.05,r[1]-.05);
      i++;
    }
    this.mesh.count=i;
    if(i) this.soles.needsUpdate=this.height.needsUpdate=this.mesh.instanceMatrix.needsUpdate=true;
  }
}
export class Cast {
  constructor(room, max = 24, o = {}) { this.room = room; this.herd = new Herd(max); this.all = []; this.free = []; this.crowd = new Crowd(this.herd, room.light, { live: true, crush: .25, volume: room.volume, sun: room.sun, code: room.crowdCode, defines: room.crowdDefines, uniforms: room.crowdUniforms, D: [4.2, 9, 24, 60], ...o, wears: [1, 2, 3, 4, 5, 6, 7] }); this.crowd.u.uShove.value.set(.30, .95, .8, 0); room.scene.add(this.crowd.group); room.casts.push(this);
    if(!o.desk) this.shadows=new Footprints(room,max); }
  add(o) { let i; if (this.free.length) i = this.free.pop(); else { i = this.herd.n++; if (i >= this.herd.max) throw new Error('cast full: ' + this.room.name); } const a = new Actor(this, i, o); this.all.push(a); return a; }
  drop(a) { a.on = false; a.write(); giveRow(a.row); this.free.push(a.i); this.all.splice(this.all.indexOf(a), 1); }
  tick(dt) { if (G.player.room === this.room) this.crowd.u.uMe.value.copy(G.player.p); else this.crowd.u.uMe.value.y = -99; for (const a of [...this.all]) a.tick(dt); }
  before(cam, h) { if (this.dirty) { this.dirty = false; this.crowd.send(); } this.shadows?.set(this.room,this.all,cam); this.crowd.before(cam, h); }
}
export { WEAR };
