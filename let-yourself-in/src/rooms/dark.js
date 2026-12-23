// THE DARK. Bits of a room, at every distance. There is one place to stand.
import * as THREE from 'three';
import { Room } from '../room.js';
import { Pack, capture } from '../assets.js';
import { effect, surface, NOISE } from '../mats.js';
import { lampShadow, Lamp } from './attic.js';
import { MOONR } from './sky.js';
import { G } from '../g.js';
import { clamp, ease, smooth, lerp, wrap } from '../player.js';
const V = (...a) => new THREE.Vector3(...a), PI = Math.PI;
// the tune, an octave up, and what the left hand does under it. It stops where it always stops
const BEAT = 60 / 66, T = [[[1, 0], [.5, -5], [.5, -5], [1, -3], [2, -5]], [[1, -3], [.5, -8], [.5, -8], [1, -7], [2, -8]], [[1, -7], [.5, -12], [.5, -12], [1, -10], [2, -12]], [[1, -10], [.5, -8], [.5, -7], [1, -5], [1, -3], [3, -1]]], CH = [[45, 52, 57], [42, 49, 57], [38, 45, 54], [40, 47, 56]];
export function score() { const n = []; let t = 0; T.forEach((ph, i) => { const t0 = t; for (const [b, k] of ph) { n.push([t, 69 + k, Math.min(b, 2) * BEAT * .92, .40]); t += b * BEAT; } CH[i].forEach((m, j) => { n.push([t0 + j * BEAT * .5, m, BEAT * 1.8, .20]); if (i < 3 || j < 2) n.push([t0 + (2.5 + j * .5) * BEAT, m + (j === 0 ? 0 : 0), BEAT * 1.6, .17]); }); t += BEAT * .25; }); return n.sort((a, b) => a[0] - b[0]); }

export class Dark extends Room {
  constructor() { super('dark', 1); this.look = { exposure: 1.0, min: .7, max: 2.3, bloom: .11, sat: 1.05, vig: .36 }; this.far = 1400; this.sky.setRGB(0, 0, 0); this.clear(); }
  clear() { this.st = 'void'; this.lock = 0; this.hung = false; this.ht = 0; this.pt = -1; this.nn = 0; this.lw = 0; }
  reset() { this.clear(); if (this.uLock) this.uLock.value = 0; for (const s of this.inn || []) s.off = true; for (const s of this.outn || []) s.off = false; if (this.nd) { this.nd.want = 0; this.nd.set(0); } if (this.lamp) this.lamp.u.uShK.value = 0; if (this.door) { this.door.want = 0; this.door.set(0); } }
  async load() {
    const p = this.pack = await Pack.load('music', this.light), E = this.E = p.head.extra, L = this.light.u; this.lamp = new Lamp(); this.uLock = { value: 0 }; this.P0 = V(...E.P0); const u = this.un = { ...this.lamp.u, uLock: this.uLock, uP0: { value: this.P0 } }; this.MD = V(...E.moon);
    const code = { VHEAD: 'in float s; uniform float uLock; uniform vec3 uP0;', VLOCAL: 'p = uP0 + (p-uP0)*mix(s,1.,uLock);', FHEAD: lampShadow + 'uniform float uLock;', FSURF: 'if(!gl_FrontFacing){ alb=vec3(.045,.040,.036); rough=.9; metal=0.; emit*=0.; }', FLIGHT: 'sh=lampSh(vW,Ng);', FIRR: 'irr*=gl_FrontFacing?1.:.25; irr+=vec3(.010,.013,.020);' };
    const m = this.body = p.mesh('room', { more: { key: 'r', two: true, uniforms: u, code } }); m.children.forEach((q) => { q.frustumCulled = false; if (q.name === 'sheet') q.material = p.material('sheet', 'room', { key: 'sh', two: true, uniforms: u, code: { ...code, FHEAD: code.FHEAD + NOISE, FSURF: `{ vec2 q=vUv; float rows=7.; float r=floor(q.y*rows), v=fract(q.y*rows); float inx=step(.07,q.x)*step(q.x,.93)*step(q.y,.90); float aa=fwidth(q.y*rows); float ln=0.; for(int i=0;i<5;i++) ln=max(ln,smoothstep(aa*.9,.0,abs(v-(.30+.10*float(i))))); float ink=ln*.62*inx; float n=floor(q.x*13.); float h=hash1(n*7.+r*31.+3.); vec2 c=vec2((n+.5)/13.,.28+.45*h); vec2 d=vec2((q.x-c.x)*13.*.52,(v-c.y)); d.y+=d.x*.25; float hd=smoothstep(.10,.07,length(d*vec2(1.,1.5))); float st=smoothstep(.022,.012,abs((q.x-c.x)*13.*.52-.075))*step(c.y,v)*step(v,c.y+.36); float on=step(.22,hash1(n*3.+r*17.))*inx*step(1.,n)*step(n,11.); ink=max(ink,max(hd,st)*on); if(r==6.) ink*=0.; alb*=mix(1.,.10,ink)*(.93+.10*fbm(vec3(q*6.,1.))); }` + code.FSURF } }); if (q.name === 'canvas') { const C = this.canvasU = { p0: { value: null }, p1: { value: null }, p2: { value: null } }; q.material = p.material('canvas', 'room', { key: 'cv', two: true, uniforms: { ...u, ...C }, code: { ...code, FHEAD: code.FHEAD + 'uniform sampler2D p0, p1, p2;', FSURF: '{ vec2 q=vec2(fract(vUv.x*3.),vUv.y); alb=vUv.x<.33333?texture(p0,q).rgb:vUv.x<.66667?texture(p1,q).rgb:texture(p2,q).rgb; rough=.5; }' + code.FSURF } }); } }); this.scene.add(m);
    this.keys(p, E, u); this.gate('moon', p.head.portals.moon); this.gate('nursery', p.head.portals.nursery); this.doors.moon.look = true; const I = E.IN, dx = 3.0 - I[0], dz = 4.6 - I[2], l = Math.hypot(dx, dz); this.gate('attic', { pos: [I[0], 0, I[2]], n: [dx / l, 0, dz / l], up: [0, 1, 0], w: .96, h: 2.1 });
    this.frame_(p); this.prints(); this.floor_(); this.motes(); this.glow();
    // the walls are only walls once the pieces are home
    const n0 = this.solids.length; this.solids.push(...p.head.col); const { X, ZB, ZF } = E; this.seg(-X, ZF, X, ZF); this.seg(X, ZF, X, ZB); this.seg(X, ZB, -X, ZB); this.seg(-X, ZB, -X, -1.15 + .48); this.seg(-X, -1.15 - .48, -X, ZF); this.inn = this.solids.slice(n0); this.inn.forEach((s) => { s.off = true; }); this.outn = [];
    this.scene.updateMatrixWorld(true); this.fx.updateMatrixWorld(true); this.score = score(); this.hold = { a: new Float32Array(88) };
  }
  async after() { const E = this.E; this.uLock.value = 1; await capture(this, [-.4, 1.5, -.8], [-E.X, 0, E.ZF], [E.X, E.H, E.ZB]); this.uLock.value = 0; await this.lamp.prep(G.gfx, this, this.un); }
  moonHere() { return G.moon.mesh(this); }
  keys(p, E, u) {
    const code = { VHEAD: 'uniform float uLock; uniform vec3 uP0; in float down;', VLOCAL: '{ float a=down*.055; float s_=sin(a), c_=cos(a); vec3 q=p-vec3(0.,0.,-.22); q=vec3(q.x,q.y*c_-q.z*s_,q.y*s_+q.z*c_); p=q+vec3(0.,0.,-.22); }', VWORLD: `w.xyz = uP0+(w.xyz-uP0)*mix(${E.ps.toFixed(3)},1.,uLock);`, FHEAD: lampShadow, FLIGHT: 'sh=lampSh(vW,Ng);', FIRR: 'irr=vec3(.30,.20,.11)*(.55+.45*N.y)*uLw0.x+vec3(.05,.07,.10)*uLw1.x*.6;' };
    this.kb = {}; for (const [k, inst] of [['wkey', 'wkeys'], ['bkey', 'bkeys']]) { const g = p.mesh(k, { inst: p.matrices(inst), more: { key: 'k', uniforms: u, code } }); const a = new THREE.InstancedBufferAttribute(new Float32Array(p.head.inst[inst].n), 1); a.setUsage(THREE.DynamicDrawUsage); g.children.forEach((m) => { m.geometry = m.geometry.clone(); m.geometry.setAttribute('down', a); m.frustumCulled = false; }); this.kb[k[0]] = a; this.scene.add(g); }
  }
  frame_(p) {                                       // the doorway you came by, standing on its own
    const M = p.material('trim', null, { key: 'fr', two: true, uniforms: this.lamp.u, code: { FHEAD: lampShadow, FLIGHT: 'sh=lampSh(vW,Ng);', FIRR: 'irr=vec3(.012,.015,.022);' } }), f = this.doors.attic.frame; for (const [x, y, w, h] of [[-.55, 1.09, .13, 2.18], [.55, 1.09, .13, 2.18], [0, 2.165, 1.23, .13]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .15), M); m.matrixAutoUpdate = false; m.matrix.copy(f).multiply(new THREE.Matrix4().makeTranslation(x, y, -.02)); this.scene.add(m); }
  }
  prints() {                                        // wet feet, going to one place and stopping
    const P = [[this.E.IN[0], this.E.IN[2]], [3.0, 4.6], [.9, 2.0], [0, .02]], at = []; const c = new THREE.CatmullRomCurve3(P.map(([x, z]) => V(x, 0, z)), false, 'catmullrom', .4), L = c.getLength(), n = Math.floor((L - .5) / .36); for (let i = 1; i <= n; i++) { const t = c.getPointAt(Math.min(1, (.45 + i * .36) / L)), d = c.getTangentAt(Math.min(.999, (.45 + i * .36) / L)), s = i % 2 ? 1 : -1; if (Math.hypot(t.x, t.z) < .30) break; at.push([t.x - d.z * .09 * s, t.z + d.x * .09 * s, Math.atan2(d.x, d.z)]); } at.push([-.10, .02, PI + .10], [.10, .02, PI - .10]);
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(.17, .36); q.rotateX(-PI / 2); g.index = q.index; for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.instanceCount = at.length; g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(at.flatMap(([x, z, a], i) => [x, z, a, i / at.length])), 4)); this.pu = { uB: { value: V(0, -9, 0) }, uK: { value: 1 } };
    const m = new THREE.Mesh(g, effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.pu, vs: 'in vec4 at; void main(){ float s=sin(at.z), c=cos(at.z); vec3 p=vec3(position.x*c+position.z*s, .004, -position.x*s+position.z*c)+vec3(at.x,0.,at.y); vW=p; vN=vec3(0.,1.,0.); vUv=(uv-.5)*vec2(.17,.36); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fs: 'uniform vec3 uB; uniform float uK; void main(){ CLIP vec2 q=vec2(vUv.x,-vUv.y); float a=length((q-vec2(0.,.055))*vec2(1.,.56))-.046, b=length((q+vec2(0.,.105))*vec2(1.,.86))-.036; float d=min(a,b); float f=smoothstep(.006,-.004,d)*(.55+.45*smoothstep(-.03,0.,d)); vec3 l=uB-vW; float e=1./(dot(l,l)+.5); o=vec4(vec3(.52,.68,1.)*f*(.035+.30*e)*uK,1.); }' })); m.frustumCulled = false; this.fx.add(m); this.printM = m;
  }
  floor_() { const m = this.gloss = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.pu, fs: 'uniform vec3 uB; uniform float uK; void main(){ CLIP vec3 N=normalize(vec3((vnoise(vW*vec3(2.1,1.,2.1)+uTime*.15)-.5)*.05,1.,(vnoise(vW*vec3(2.1,1.,2.1)+9.-uTime*.13)-.5)*.05)); vec3 l=uB-vW; float d2=dot(l,l); l=normalize(l); vec3 V=normalize(uCam-vW); vec3 H=normalize(l+V); float s=pow(max(dot(N,H),0.),220.)*1.3; float dif=max(l.y,0.)/(d2+.3)*.020; o=vec4(vec3(.62,.78,1.)*(s/(d2*.25+.6)*.5+dif)*uK,1.); }' })); m.rotation.x = -PI / 2; m.position.y = .001; this.fx.add(m); }
  motes() {
    const n = 300, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.instanceCount = n; const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4));
    const m = new THREE.Mesh(g, effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.pu, vs: 'in vec4 seed; uniform vec3 uB; out float vA; void main(){ vec3 B=vec3(6.,4.,6.); vec3 p=seed.xyz*B+vec3(uTime*.03*(seed.w-.5),-uTime*.02,uTime*.02*(seed.x-.5)); p=mod(p-uCam+B*.5,B)+uCam-B*.5; vW=p; vN=vec3(0.); vUv=uv; vec4 v=viewMatrix*vec4(p,1.); float d=-v.z; v.xy+=position.xy*(.004+.006*seed.w); vec3 l=p-uB; vA=.05/(dot(l,l)+.06)*smoothstep(.1,.5,d)*(1.-smoothstep(2.4,3.,d)); gl_Position=projectionMatrix*v; }', fs: 'in float vA; uniform float uK; void main(){ CLIP float r=length(vUv-.5)*2.; o=vec4(vec3(.72,.84,1.)*smoothstep(1.,.1,r)*vA*uK,1.); }' })); m.frustumCulled = false; this.fx.add(m);
  }
  glow() { const P = V(...this.pack.head.marks.lamp), s = .74; this.gu = { uP: { value: P }, uLock: this.uLock, uP0: { value: this.P0 }, uK: { value: 1 } }; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.gu, vs: `uniform vec3 uP, uP0; uniform float uLock; void main(){ float s=mix(${s},1.,uLock); vec3 c=uP0+(uP-uP0)*s; vUv=position.xy*2.; vW=c; vN=vec3(0.); vec4 v=viewMatrix*vec4(c,1.); v.xy+=position.xy*2.8*s; v.z+=.2; gl_Position=projectionMatrix*v; }`, fs: 'uniform float uK; void main(){ CLIP float r=length(vUv); o=vec4(vec3(1.,.58,.25)*(exp(-r*r*12.)*.13+exp(-r*4.5)*.10*(1.-smoothstep(.6,1.,r)))*uK,1.); }' })); m.frustumCulled = false; this.fx.add(m); }

  link() {
    const Y = G.rooms.yard; if (Y) { this.nd = new G.Door(this.doors.nursery, Y.doors.nursery, (L) => this.pack.mesh('leaf', { more: { light: L, key: 'leaf', ...(L === this.light ? { uniforms: this.lamp.u, code: { FHEAD: lampShadow, FLIGHT: 'sh=lampSh(vW,Ng);', FIRR: 'irr=(vec3(.34,.24,.14)*uLw0.x+vec3(.05,.07,.11)*uLw1.x)*uLk;'.replace('*uLk', '') } } : { code: { FIRR: 'irr=vec3(.07,.09,.13)+vec3(.5,.36,.2)*max(0.,dot(N,vec3(0.,0.,1.)))*.5;' } }) } }), { max: 1.8 }); this.nd.ga.visible = false; }
    this.things.push({ at: V(this.E.win[0], 1.7, this.E.win[2]), r: 1.0, reach: 3.0, on: () => this.st === 'room' && G.moon?.held, use: () => this.hang() });
  }
  enter(p, d) { if (d === this.doors.attic) { this.t = 0; setTimeout(() => { const D = G.rooms.attic?.door; if (D && G.player.room === this) { D.want = 0; G.snd?.play('shut', { room: this, at: V(this.E.IN[0], 1.1, this.E.IN[2]), gain: .5, when: .5 }); } }, 1700); } }
  leave(p, d) { G.moon?.show(this, false); }
  bound(p) { if (this.st === 'void') { const r = Math.hypot(p.x, p.z), R = 11; if (r > R) { p.x *= R / r; p.z *= R / r; } } }
  surface() { return this.st === 'room' ? 'parquet' : 'tile'; }
  air() { return this.st === 'void' ? 'dark' : 'music'; }

  hang() { const M = G.moon, p = G.player; if (!M?.held || this.hung) return; this.hung = true; this.ha = 0; this.h0 = M.p.clone(); G.snd?.play('gust', { gain: .3, rate: .8 }); }
  tick(dt, v) {
    const p = G.player, here = v.here, M = G.moon, L = this.light.u; this.nd?.tick(dt); this.t = (this.t || 0) + dt; const P = L.uLP.value[0];
    if (here) {
      const d = Math.hypot(p.eye.x, p.eye.z), dy = Math.abs(p.eye.y - this.P0.y);
      if (this.st === 'void') { this.sing(dt, d); if (d < .34 && dy < .35) { this.st = 'lock'; this.lt = 0; G.snd && [45, 52, 57, 61, 64, 69].forEach((m, i) => G.snd.note(m, { vel: .30, when: .02 + i * .045, wet: 1.4 })); } }
      else if (this.st === 'lock') { this.lt += dt; const t = this.lt; p.p.x = ease(p.p.x, 0, 7, dt); p.p.z = ease(p.p.z, 0, 7, dt); p.v.x *= .6; p.v.z *= .6; const k = clamp((t - .35) / 1.5, 0, 1); this.uLock.value = k * k * (3 - 2 * k); if (k >= 1) { this.st = 'room'; this.uLock.value = 1; for (const s of this.inn) s.off = false; this.doors.attic.open = false; this.pt = -1.4; if (this.nd) this.nd.ga.visible = true; p.dipV -= .25; } }
      else { if (this.nd) this.nd.ga.visible = this.nd.ang < .002; this.play(dt); }
      if (M?.held && !this.hung) M.hold(dt, p);
      if (this.hung && M?.held) { this.ha += dt; const t = clamp(this.ha / 1.5, 0, 1), k = t * t * (3 - 2 * t); const W = this.E.win, a = this.h0, mid = V(W[0], 2.0, W[2] + .1), far = p.eye.clone().addScaledVector(this.MD, 9); const q = V().copy(a).multiplyScalar((1 - k) * (1 - k)).addScaledVector(mid, 2 * k * (1 - k)).addScaledVector(far, k * k); M.p.copy(q); const dd = q.distanceTo(p.eye); M.r = lerp(.055, dd * Math.tan(MOONR), k); M.hk.value = 1 - k; if (t >= 1) { M.held = false; M.r = .055; if (G.rooms.sky) G.rooms.sky.moonK.value = 1; this.ht = 0; this.out = true; if (G.rooms.yard) G.rooms.yard.arrive(); } }
      M?.show(this, M.held); if (M?.held) this.pu.uB.value.copy(M.p);
    }
    if (this.out && this.hung && !M.held) { this.ht += dt; if (this.ht > 2.4 && this.nd && this.nd.want === 0 && !this.let) { this.let = true; this.nd.want = 1.7; G.snd?.play('open2', { room: this, at: V(-this.E.X, 1.1, -1.15), gain: .9 }); } }
    const held = M?.held && (here || p.room.name === 'attic'); if (held) { const q = here ? M.p : _a.copy(M.p).applyMatrix4(this.doors.attic.to ? this.doors.attic.to.warp : _i); P.set(q.x, q.y, q.z, M.r); L.uLC.value[0].set(.66, .82, 1.08).multiplyScalar(5.2 * M.k * (this.hung ? 1 - clamp(this.ha / 1.4, 0, 1) : 1)); } else P.w = 0;
    const lk = this.uLock.value; this.lw = ease(this.lw, this.hung && !M?.held ? 1 : 0, 1.1, dt); L.uLw0.value.setScalar(lerp(.34, .95, lk)); L.uLw1.value.setScalar(this.lw * 1.25); L.uEnvK.value = lerp(.25, 1, lk); this.pu.uK.value = 1 - lk; this.printM.visible = this.gloss.visible = lk < .99; this.gu.uK.value = lerp(.5, 1, lk);
    if (this.let === true && !this.hung) this.let = false;
  }
  // out of tune with itself, less and less as you get near
  sing(dt, d) {
    const s = G.snd; if (!s?.on) return; const p = G.player, near = 1 - smooth(.3, 6.5, d); this.nn -= dt * (.55 + p.speed * .55 + near * .7); if (this.nn > 0) return; this.nn = .62; const N = [45, 52, 57, 61, 64, 69, 73, 76]; this.ni = ((this.ni ?? 0) + 1 + Math.floor(Math.random() * 2)) % N.length; const a = Math.random() * 6.28, r = 2 + Math.random() * 3; const off = (1 - near) * (1 - near) * 190 * (Math.random() < .5 ? -1 : 1) * (.5 + .5 * Math.random()); s.note(N[this.ni], { vel: .15 + .20 * near, detune: off, room: this, at: V(Math.cos(a) * r, 1 + Math.random() * 1.5, Math.sin(a) * r - 1), wet: 1.8 });
  }
  play(dt) {
    if (this.pt == null) return; const was = this.pt; this.pt += dt; const at = V(this.E.piano[0], 1, this.E.piano[1] - .5); const H = this.hold.a; for (let i = 0; i < 88; i++) H[i] = Math.max(0, H[i] - dt);
    for (const [t, m, len, vel] of this.score) if (t > was && t <= this.pt) { G.snd?.note(m, { vel, room: this, at, wet: 1.1 }); H[m - 21] = len; }
    const D = this.dn ||= new Float32Array(88); let any = false; for (let i = 0; i < 88; i++) { const w = H[i] > 0 ? 1 : 0; if (D[i] !== w) { D[i] = Math.abs(D[i] - w) < .02 ? w : ease(D[i], w, w ? 42 : 18, dt); any = true; const [k, j] = this.E.keys[i]; this.kb[k].array[j] = D[i]; } } if (any) { this.kb.w.needsUpdate = true; this.kb.b.needsUpdate = true; }
  }
  shadows(gfx) { const M = G.moon; if (G.player.room !== this || !M?.held) { this.lamp.u.uShK.value = 0; return; } const g = M.mesh(this); g.visible = false; const w = this.lamp; w.draw(gfx, this.scene, M.p, this.un); g.visible = true; }
  beds(s) { const r = this.st === 'room'; s.bed(r ? 'a_room' : 'a_inside', r ? .8 : .55); s.bed('padA', r ? .10 : .16, { wet: 1 }); }
  hum() { return this.st === 'room' && this.pt > 24 ? { room: this, at: V(-this.E.X - .8, 1.4, -1.15), gain: .35, lp: 600, ref: 2.4 } : null; }
}
const _a = V(), _i = new THREE.Matrix4();
