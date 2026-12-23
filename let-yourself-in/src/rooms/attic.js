// THE ATTIC. There is a moon in the window. You can have it.
import * as THREE from 'three';
import { Room } from '../room.js';
import { Pack, capture } from '../assets.js';
import { effect, surface, NOISE } from '../mats.js';
import { Gfx, U } from '../gfx.js';
import { Figure, figurePack } from '../figure.js';
import { atticPack, MOONFACE, MOONR } from './sky.js';
import { G } from '../g.js';
import { clamp, ease, smooth, lerp, wrap } from '../player.js';
const V = (...a) => new THREE.Vector3(...a), PI = Math.PI;

// shadows from a light you carry: six square views round it, side by side in one picture
export const lampShadow = `
uniform highp sampler2DShadow uShC; uniform vec3 uShP; uniform float uShK; uniform vec2 uShN;
float lampSh(vec3 p, vec3 n){ if(uShK<.01) return 1.; vec3 d=p+n*.018-uShP; vec3 a=abs(d); float m=max(a.x,max(a.y,a.z)); float f; vec2 q; if(m==a.x){ f=d.x>0.?0.:1.; q=vec2(d.x>0.?-d.z:d.z,d.y); } else if(m==a.y){ f=d.y>0.?2.:3.; q=vec2(d.x,d.y>0.?-d.z:d.z); } else { f=d.z>0.?4.:5.; q=vec2(d.z>0.?d.x:-d.x,d.y); }
  q=q/m*.5+.5; float z=uShN.y*(m-uShN.x)/(m*(uShN.y-uShN.x)); vec2 tile=vec2(mod(f,3.),floor(f/3.)); float s=0., rr=.0035+.0060*clamp(m*.22,0.,1.); float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.28; for(int i=0;i<14;i++){ float an=float(i)*2.39996+j, r=sqrt((float(i)+.5)/14.)*rr; vec2 u=clamp(q+vec2(cos(an),sin(an))*r,.002,.998); s+=texture(uShC,vec3((tile+u)/vec2(3.,2.),z-.0006-.0012*r/rr*.5)); } return mix(1.,s/14.,uShK); }`;
export class Lamp {
  constructor(size = 768) { const dt = new THREE.DepthTexture(size * 3, size * 2, THREE.UnsignedIntType); dt.compareFunction = THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter; this.s = size; this.rt = new THREE.WebGLRenderTarget(size * 3, size * 2, { depthTexture: dt, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); Gfx.it.r.initRenderTarget(this.rt); Gfx.it.r.initTexture(dt); this.cam = new THREE.PerspectiveCamera(90, 1, .07, 40); this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false; this.cam.updateProjectionMatrix(); this.p = V(); this.u = { uShC: { value: dt }, uShP: { value: this.p }, uShK: { value: 0 }, uShN: { value: new THREE.Vector2(.07, 40) } }; }
  // only depth is wanted, so everything is drawn with one plain material. Pieces that have wandered (see dark.js) are drawn where they are
  plain(un) { return (this.ov ||= new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, colorWrite: false, uniforms: { uLock: un.uLock || { value: 1 }, uP0: un.uP0 || { value: V() } }, vertexShader: 'precision highp float; uniform mat4 projectionMatrix, viewMatrix, modelMatrix; uniform float uLock; uniform vec3 uP0; in vec3 position; in float s; void main(){ vec3 q=position; if(s>.01) q=uP0+(q-uP0)*mix(s,1.,uLock); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(q,1.); }', fragmentShader: 'precision highp float; out vec4 o; void main(){ o=vec4(0.); }' })); }
  // everything it needs, before anybody has it in their hand: the first time costs a quarter of a second
  async prep(gfx, room, un = {}) { const g = room.moonHere(), s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(.01, .01), this.plain(un))); await gfx.r.compileAsync(s, this.cam); this.draw(gfx, room.scene, V(0, 1.2, -1.5), un); this.u.uShK.value = 0; g.visible = g.halo.visible = false; }
  draw(gfx, scene, p, un = {}) {
    scene.overrideMaterial = this.plain(un);
    this.p.copy(p); const r = gfx.r, c = this.cam, s = this.s; const was = U.uClip.value.clone(), wc = U.uCam.value.clone(); U.uClip.value.set(0, 0, 0, 1); r.setRenderTarget(this.rt); r.state.setScissorTest(false); r.clear(true, true, false);
    const F = [[1, 0, 0, 0, 1, 0], [-1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, 1], [0, -1, 0, 0, 0, -1], [0, 0, 1, 0, 1, 0], [0, 0, -1, 0, 1, 0]]; F.forEach(([x, y, z, a, b, d], i) => { const Z = V(-x, -y, -z), Y = V(a, b, d), X = V().crossVectors(Y, Z); c.matrixWorld.makeBasis(X, Y, Z).setPosition(p); c.matrixWorldInverse.copy(c.matrixWorld).invert(); this.rt.viewport.set((i % 3) * s, Math.floor(i / 3) * s, s, s); this.rt.scissor.copy(this.rt.viewport); r.setRenderTarget(this.rt); r.render(scene, c); }); scene.overrideMaterial = null; r.setRenderTarget(null); U.uClip.value.copy(was); U.uCam.value.copy(wc); this.u.uShK.value = 1;
  }
}
// the moon, about the size of an orange. It goes with you from room to room
export class Moon {
  constructor() { this.p = V(); this.v = V(); this.held = false; this.r = .055; this.k = 0; this.hk = { value: 0 }; this.glow = {}; this.u = { uR: { value: V(1, 0, 0) }, uU: { value: V(0, 1, 0) }, uK: { value: 1 } }; }
  mesh(room) {
    if (this.glow[room.name]) return this.glow[room.name]; const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), effect(room.light, { uniforms: this.u, fs: `uniform vec3 uR, uU; uniform float uK; ${MOONFACE} void main(){ CLIP vec3 n=normalize(vN); o=vec4(moonFace(vec2(dot(n,uR),dot(n,uU)))*2.15*uK,1.); }` })); const h = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), effect(room.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: this.hk }, vs: 'uniform float uK; void main(){ vUv=position.xy*2.; vec4 c=modelMatrix*vec4(0.,0.,0.,1.); vW=c.xyz; vN=vec3(0.); vec4 v=viewMatrix*c; v.xy+=position.xy*1.1; gl_Position=projectionMatrix*v; }', fs: 'uniform float uK; void main(){ CLIP float r=length(vUv); o=vec4(vec3(.62,.76,1.)*(exp(-r*r*20.)*.10+exp(-r*5.)*.065*(1.-smoothstep(.6,1.,r)))*uK,1.); }' })); h.frustumCulled = false; b.frustumCulled = false; g.add(b); g.visible = false; g.ball = b; g.halo = h; room.scene.add(g); room.fx.add(h); h.visible = false; this.glow[room.name] = g; return g;
  }
  show(room, on) { const g = this.mesh(room); g.visible = on; g.halo.visible = on; if (!on) return; g.position.copy(this.p); g.scale.setScalar(this.r); g.halo.position.copy(this.p); g.updateMatrixWorld(true); g.halo.updateMatrixWorld(true); }
  // where the hand is
  hold(dt, pl) { const f = pl.dir, R = V(1, 0, 0).applyQuaternion(pl.q), Q = V(0, 1, 0).applyQuaternion(pl.q); const t = V().copy(pl.eye).addScaledVector(f, .60).addScaledVector(R, .30).addScaledVector(Q, -.215); this.age = (this.age || 0) + dt; const k = lerp(2.2, 15, smooth(.2, 2.4, this.age)); this.p.lerp(t, 1 - Math.exp(-k * dt)); this.u.uR.value.copy(R); this.u.uU.value.copy(Q); this.k = ease(this.k, 1, 1.6, dt); this.hk.value = this.k; }
}

export class Attic extends Room {
  constructor() { super('attic', 1); this.look = { exposure: 1.0, min: .7, max: 2.6, bloom: .11, sat: 1.03, vig: .38 }; this.far = 1400; this.sky.setRGB(.01, .014, .03); this.moon = G.moon = new Moon(); this.clear(); }
  clear() { this.taken = false; this.lampK = 1; this.dk = 0; this.st = null; this.nk = 0; }
  reset() { this.clear(); this.moon.held = false; this.moon.k = 0; this.moon.age = 0; for (const n in this.moon.glow) { this.moon.glow[n].visible = false; this.moon.glow[n].halo.visible = false; } if (G.rooms.sky) G.rooms.sky.moonK.value = 1; if (this.door) { this.door.want = 0; this.door.set(0); } this.lamp.u.uShK.value = 0; this.light.u.uLP.value[0].w = 0; }
  async load() {
    const p = this.pack = await atticPack(), E = this.E = p.head.extra, L = this.light.u; this.M = V(...E.moon); this.lamp = new Lamp(); const code = { FHEAD: lampShadow + 'uniform float uTaken;', FLIGHT: 'sh=lampSh(vW,Ng);', FIRR: 'irr += vec3(.020,.026,.040)*uTaken*(.6+.4*N.y);' }; this.uTaken = { value: 0 }; this.lit = { uniforms: { ...this.lamp.u, uTaken: this.uTaken }, code };
    this.scene.add(this.body = p.mesh('static', { more: { light: this.light, key: 'at', ...this.lit } })); this.gate('sky', p.head.portals.sky); this.gate('moon', p.head.portals.moon); this.gate('dark', p.head.portals.dark); this.doors.moon.look = true; const n = 40; this.doors.moon.tray = null;
    this.solids.push(...p.head.col); const X = E.X, l = E.L, kx = X - .02; this.seg(-kx, 0, kx, 0); this.seg(-kx, 0, -kx, -l); this.seg(kx, 0, kx, -l); this.seg(-kx, -l, -.48, -l); this.seg(.48, -l, kx, -l);
    this.pane(); this.lampBulb(); this.stand(p); this.dust(); this.scene.updateMatrixWorld(true); this.fx.updateMatrixWorld(true);
  }
  async after() { await capture(this, [.2, 1.5, -3.4], [-this.E.X, 0, -this.E.L], [this.E.X, 3.2, 0]); await this.lamp.prep(G.gfx, this); }
  moonHere() { return this.moon.mesh(this); }
  ceil(p) { return this.E.RG - Math.abs(p.x) * (this.E.RG - this.E.KN) / this.E.X; }
  bound(p) { const lim = (this.E.RG - 1.78) * this.E.X / (this.E.RG - this.E.KN); if (Math.abs(p.x) > lim + .12 && p.y < .3) p.x = Math.sign(p.x) * (lim + .12); }
  floor(p) { const [bx, by, bz] = this.E.bed; return Math.abs(p.x - bx) < .46 && Math.abs(p.z - bz) < .95 ? by - .06 : 0; }
  surface(p) { return this.floor(p) > .1 ? 'carpet' : 'wood'; }

  pane() { const E = this.E, m = new THREE.Mesh(new THREE.CircleGeometry(E.WR, 48), effect(this.light, { transparent: true, depthWrite: false, fs: 'void main(){ CLIP vec3 N=vec3(0.,0.,-1.), V=normalize(uCam-vW); float f=.03+.97*pow(1.-max(dot(N,V),0.),5.); vec3 e=textureLod(uEnv,reflect(-V,N),1.5).rgb*uEnvK; float dirt=smoothstep(.5,.85,fbm(vW*5.))*.05; o=vec4(e*f*.5+vec3(.05,.06,.08)*dirt,clamp(f*.4+dirt,0.,1.)); }' })); m.rotation.y = PI; m.position.set(E.win[0], E.win[1], .066); this.fx.add(m); }
  lampBulb() { const P = this.pack.head.marks.lamp; this.lampU = { value: 1 }; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uP: { value: V(...P) }, uK: this.lampU }, vs: 'uniform vec3 uP; void main(){ vUv=position.xy*2.; vW=uP; vN=vec3(0.); vec4 v=viewMatrix*vec4(uP,1.); v.xy+=position.xy*1.5; v.z+=.12; gl_Position=projectionMatrix*v; }', fs: 'uniform float uK; void main(){ CLIP float r=length(vUv); o=vec4(vec3(1.,.55,.22)*(exp(-r*r*14.)*.16+exp(-r*5.)*.10*(1.-smoothstep(.6,1.,r)))*uK,1.); }' })); m.frustumCulled = false; this.fx.add(m);
    this.body.children.forEach((c) => { if (c.name === 'lshade') { const m = c.material; this.shadeE = V(1.6, .96, .45); c.material = new THREE.RawShaderMaterial({ glslVersion: m.glslVersion, defines: m.defines, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, side: m.side, uniforms: { ...m.uniforms, ...this.lamp.u, uTaken: this.uTaken, uEmit: { value: this.shadeE } } }); } }); }
  stand(p) {                                        // a coat on its stand, and what goes on top of it put down on a box
    const F = figurePack(), [sx, , sz] = p.head.marks.stand, [bx, by, bz] = p.head.marks.headbox; const more = { light: this.light, two: true, ...this.lit, key: 'hang' }; const g = new THREE.Group(); const c = F.mesh('coat', { more }), s = F.mesh('scarf', { more }); g.add(c, s); g.position.set(sx, .16, sz); g.rotation.y = .5; this.scene.add(g);
    const h = this.headM = new THREE.Group(); h.add(F.mesh('head', { more: { light: this.light, ...this.lit, key: 'hd' } })); this.eyeU = { value: 0 }; const e = F.mesh('eyes', { more: { light: this.light, key: 'he', ...this.lit, uniforms: { ...this.lit.uniforms, uK: this.eyeU }, code: { ...this.lit.code, FHEAD: this.lit.code.FHEAD + 'uniform float uK;', FOUT: 'c += vec3(1.,.62,.28)*1.3*uK*(.6+.5*vUv.y);' } } }); h.add(e); h.position.set(bx, by + .113, bz); this.headYaw = 2.5; h.rotation.y = this.headYaw; this.scene.add(h);
  }
  dust() {
    const n = 260, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.instanceCount = n; const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4)); this.dustU = { uB: { value: V() }, uK: { value: 0 }, uMd: { value: this.M }, uMk: { value: 1 }, uW: { value: V(...this.E.win) } };
    const m = new THREE.Mesh(g, effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.dustU, vs: `in vec4 seed; uniform vec3 uB, uMd, uW; uniform float uK, uMk; out float vA; void main(){ vec3 B=vec3(5.,3.,5.); vec3 p=seed.xyz*B+vec3(uTime*.03*(seed.w-.5),-uTime*.018,uTime*.02*(seed.x-.5)); p=mod(p-uCam+B*.5,B)+uCam-B*.5; p+=.06*vec3(sin(uTime*.6+seed.w*30.),sin(uTime*.4+seed.x*20.),cos(uTime*.5+seed.y*30.)); vW=p; vN=vec3(0.); vUv=uv; vec4 v=viewMatrix*vec4(p,1.); float d=-v.z; v.xy+=position.xy*(.004+.005*seed.w); vec3 l=p-uB; vec3 h=p-uMd*(p.z/uMd.z); float beam=smoothstep(.62,.50,length(h.xy-uW.xy))*step(p.z,0.)*uMk; vA=(uK*.035/(dot(l,l)+.05)+beam*.10)*smoothstep(.1,.5,d)*(1.-smoothstep(2.,2.5,d)); gl_Position=projectionMatrix*v; }`, fs: 'in float vA; void main(){ CLIP float r=length(vUv-.5)*2.; o=vec4(vec3(.72,.84,1.)*smoothstep(1.,.1,r)*vA,1.); }' })); m.frustumCulled = false; this.fx.add(m);
    // moonlight you can see, from the window to the floor
    const w = this.E.win, R = this.E.WR, M = this.M, cy = new THREE.CylinderGeometry(R, R, 1, 40, 1, true); cy.rotateX(PI / 2); cy.translate(0, 0, -.5); this.beam = new THREE.Mesh(cy, effect(this.light, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: this.dustU, vs: `uniform vec3 uMd, uW; out float vT; void main(){ float t=-position.z*7.5; vec3 b=vec3(uW.xy+position.xy,0.); vW=b-uMd*t; vT=t; vN=vec3(position.xy,0.); vUv=uv; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`, fs: 'uniform float uMk; in float vT; void main(){ CLIP if(vW.y<0.) discard; vec3 V=normalize(uCam-vW); vec3 N=normalize(vN); float f=pow(abs(dot(N,V)),1.6); o=vec4(vec3(.50,.66,1.)*.030*f*uMk*exp(-vT*.22)*(.7+.6*fbm(vW*1.6+uTime*.03)),1.); }' })); this.beam.frustumCulled = false; this.fx.add(this.beam);
  }
  link() {
    this.me = new Figure(this); this.me.visible = false; const D = G.rooms.dark; if (D) { const mk = (L) => this.pack.mesh('leaf', { more: L === this.light ? { light: L, key: 'leaf', ...this.lit } : { light: L, key: 'leaf' } }); this.door = new G.Door(this.doors.dark, D.doors.attic, mk, { max: 1.75 }); this.things.push({ at: V(0, 1.1, -this.E.L), r: .7, reach: 2.2, on: () => this.door.want === 0 && this.taken && D.ready, use: () => { this.door.open(); G.snd?.play('open2', { room: this, at: V(.35, 1.0, -this.E.L), gain: .8 }); } }); }
    this.pick = { at: V(), r: .13, reach: 9, on: () => !this.taken && this.st !== 'land' && this.sees, use: () => this.take() }; this.things.push(this.pick);
  }
  enter(p, d) { if (d === this.doors.sky) { this.st = 'land'; this.lt = 0; this.v0 = Math.max(1.6, Math.abs(p.v.y)); p.free = false; p.v.set(0, 0, 0); this.fy = p.p.y; } }
  leave(p, d) { p.free = true; if (this.moon.held) { this.moon.p.applyMatrix4(d.warp); this.moon.show(this, false); } }
  land(dt, p) {                                     // on to the bed, down into it, up again and off
    const [bx, by, bz] = this.E.bed; this.lt += dt; if (p.p.y > by - .85 && !this.hit) { p.p.y -= this.v0 * dt; p.p.x = ease(p.p.x, bx, 5, dt); p.p.z = ease(p.p.z, bz + .1, 5, dt); if (p.p.y <= by - .5) { this.hit = true; this.ht = 0; p.dipV = -1.5; const s = G.snd; s?.step('carpet', { gain: .9, rate: .6 }); s?.play('gust', { gain: .16, rate: 1.4, dur: 1.2 }); } return; }
    this.ht += dt; const t = this.ht, up = smooth(1.5, 2.9, t); p.p.x = lerp(p.p.x, lerp(bx, .28, smooth(1.4, 2.8, t)), Math.min(1, dt * 6)); p.p.z = ease(p.p.z, bz + .1, 3, dt); const y = lerp(by - .62, 0, up); p.p.y = ease(p.p.y, y, 7, dt); p.kick = ease(p.kick, 0, 4, dt); if (t > 3.0) { this.st = 'up'; this.hit = false; p.free = true; p.p.y = 0; p.ground = true; }
  }
  take() {
    const p = G.player, M = this.moon; this.taken = true; M.held = true; M.age = 0; M.k = 0; M.r = .055; M.p.copy(p.eye).addScaledVector(this.M, .055 / Math.tan(MOONR)); M.u.uR.value.set(1, 0, 0).applyQuaternion(p.q); M.u.uU.value.set(0, 1, 0).applyQuaternion(p.q); if (G.rooms.sky) G.rooms.sky.moonK.value = 0; G.snd?.play('key', { gain: .4 }); G.snd?.play('gust', { gain: .3, rate: .7 }); this.tk = 0;
  }
  get sees() { const p = G.player, e = p.eye, m = this.M, t = -e.z / m.z, x = e.x + m.x * t - this.E.win[0], y = e.y + m.y * t - this.E.win[1]; return p.room === this && e.z < -.2 && Math.hypot(x, y) < this.E.WR - .03; }
  mover(p, dt, k) { if (this.st === 'land') return; p.walk(dt, k); }

  tick(dt, v) {
    const p = G.player, here = v.here, M = this.moon, L = this.light.u; if (here && this.st === 'land') this.land(dt, p); this.pick.at.copy(p.eye).addScaledVector(this.M, 5); this.pick.r = .42; this.door?.tick(dt);
    this.tk = this.taken ? (this.tk || 0) + dt : 0; const t = this.tk; const fl = this.taken ? (t < .5 ? 1 : t < 1.7 ? (Math.sin(t * 61) * Math.sin(t * 23) > -.1 ? .75 : .12) : Math.max(0, .5 - (t - 1.7) * 1.6)) : 1; this.lampK = fl; L.uLw1.value.setScalar(fl * 3.4); this.lampU.value = fl; if (this.shadeE) this.shadeE.set(1.6 * fl, .96 * fl, .45 * fl);
    const night = this.taken ? 0 : 1; L.uLw0.value.setScalar(night * 1.9 + .012); this.uTaken.value = this.taken ? 1 : 0; L.uEnvK.value = this.taken ? lerp(.55, .10, smooth(.5, 2.4, t)) : 1; this.dustU.uMk.value = night; this.beam.visible = night > 0;
    const on = M.held && here; if (on) M.hold(dt, p); if (here) M.show(this, on); const P = L.uLP.value[0]; if (on) { P.set(M.p.x, M.p.y, M.p.z, M.r); L.uLC.value[0].set(.66, .82, 1.08).multiplyScalar(5.2 * M.k + .3); this.dustU.uB.value.copy(M.p); this.dustU.uK.value = M.k; } else P.w = here ? 0 : P.w;
    // it only turns when you are not looking
    const h = this.headM, dx = p.eye.x - h.position.x, dz = p.eye.z - h.position.z, d = Math.hypot(dx, dz), look = -(p.dir.x * dx + p.dir.z * dz) / (d || 1); this.eyeU.value = ease(this.eyeU.value, this.taken && t > 2.5 ? 1 : 0, 2, dt); if (here && look < .55) { this.headYaw = Math.atan2(dx, dz); } h.rotation.y = this.headYaw;
  }
  shadows(gfx) {
    const p = G.player, M = this.moon; if (p.room !== this || !M.held) { this.lamp.u.uShK.value = 0; return; } const g = M.mesh(this); g.visible = false; this.lamp.draw(gfx, this.scene, M.p); g.visible = true;
  }
  beds(s, v) { s.bed('a_attic', 1); s.bed('a_wind', .3, { lp: 900 }); s.bed('padD', this.taken ? .10 : .20, { wet: .8 }); }
  hum() { return this.taken ? { room: this, at: V(0, 1.4, -this.E.L - .6), gain: .5, lp: 620, ref: 3 } : null; }
}
