// THE SITTING ROOM. The far wall is a picture of a wood, printed on paper. Give it a minute.
import * as THREE from 'three';
import { Room } from '../room.js';
import { Pack, capture } from '../assets.js';
import { effect, NOISE } from '../mats.js';
import { Mural, PRINT } from '../mural.js';
import { Figure } from '../figure.js';
import { G } from '../g.js';
import { clamp, ease, smooth, lerp } from '../player.js';
const V = (...a) => new THREE.Vector3(...a);

export class Sitting extends Room {
  constructor() { super('sitting'); this.look = { exposure: 1.12, min: .6, max: 2.1, bloom: .07 }; this.real = 0; this.seen = 0; }
  async load() {
    const p = this.pack = await Pack.load('sitting', this.light); const P = p.head.portals, E = this.E = p.head.extra; this.gate('hall', P.hall); this.gate('wall', P.wall); this.doors.wall.open = false; this.scene.add(p.mesh('static')); this.solids.push(...p.head.col);
    this.box(-E.X, E.Z, E.X, 0, [['s', -.48, .48]]); this.wallSeg = this.solids[this.solids.findIndex((s) => s.t === 's' && s.z0 === E.Z)]; this.u = { uView: { value: null }, uReal: { value: 0 }, uSize: { value: new THREE.Vector2(E.X * 2, E.H) } };
    this.light.u.uLw1.value.setScalar(0); const W = this.wall = p.mesh('mural', { more: { key: 'mu', uniforms: this.u, code: { FHEAD: 'uniform sampler2D uView; uniform float uReal; uniform vec2 uSize;\n' + NOISE + PRINT,
      FOUT: `{ vec2 q=vUv, m=vUv*uSize; vec3 f=textureLod(uView,q,0.).rgb; vec3 pr=inkOn(f,m,vec3(.80,.755,.62),1.35)*irr*1.02;
        float n=fbm(vec3(m*1.7,3.))*.55+fbm(vec3(m*6.,8.))*.25; float d=length((q-vec2(.5,.42))*vec2(1.25,.9)); float e=uReal*1.75-d*.55-n; float k=smoothstep(.0,.16,e); float rim=smoothstep(.0,.05,e)*(1.-smoothstep(.05,.18,e));
        vec3 wash=mix(pr*vec3(.80,.90,.78), f*.8, .4); c=mix(pr, wash, rim*.8); c=mix(c, f, k); }` } } }); this.scene.add(W);
    this.leaves(); this.fire(); this.telly(); this.scene.updateMatrixWorld(true);
  }
  async after() { await capture(this, [0, 1.45, -2.6], [-this.E.X, 0, this.E.Z], [this.E.X, this.E.H, 0]); }
  link() { const f = G.rooms.forest; if (f) { this.mural = new Mural(this.doors.wall, [0, 1.52, this.E.Z + 3.1]); this.u.uView.value = this.mural.rt.texture; } this.me = new Figure(this); this.me.visible = false; }
  surface(p) { return p.x > -1.25 && p.x < 1.15 && p.z > -4 && p.z < -1.2 ? 'carpet' : 'wood'; }
  leave(p, d) { if (d === this.doors.wall) this.mural?.let_go(); }
  reset() { this.real = 0; this.seen = 0; this.doors.wall.open = false; this.wall.visible = true; this.wallSeg.off = false; }

  fire() {
    const [x, y, z] = this.pack.head.marks.fire; const m = this.flame = new THREE.Mesh(new THREE.PlaneGeometry(.62, .46), effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      fs: 'void main(){ CLIP vec2 q=vUv; float n=fbm(vec3(q.x*4.5,q.y*3.-uTime*1.7,uTime*.5)); float x=abs(q.x-.5)*2.; float h=.72-.55*x*x+.35*(n-.5); float a=smoothstep(h,h-.42,q.y+.10*(n-.3))*smoothstep(1.,.65,x)*smoothstep(0.,.06,q.y); float k=smoothstep(.35,1.,a); o=vec4(mix(vec3(1.,.22,.03),vec3(1.,.72,.26),k)*a*(1.6+.5*sin(uTime*9.)*n),1.); }' })); m.position.set(x + .04, y + .17, z); m.rotation.y = Math.PI / 2; this.fx.add(m);
  }
  leaves() {                                        // a few come in before you go out
    const n = 46, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(.055, .035, 2, 1); q.rotateX(-Math.PI / 2); g.index = q.index; for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.instanceCount = n; const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4));
    this.leafK = { value: 0 }; const m = new THREE.Mesh(g, effect(this.light, { side: THREE.DoubleSide, uniforms: { uK: this.leafK, uZ: { value: this.E.Z } },
      vs: `in vec4 seed; uniform float uK, uZ; out vec3 vC; void main(){ float t=clamp((uK-seed.x*7.)/(3.2+seed.y*2.),0.,1.); vec3 p0=vec3((seed.z-.5)*5.2,1.1+seed.w*1.5,uZ), p1=vec3(p0.x+(seed.y-.5)*2.4,.012+.004*seed.x,uZ+.5+3.6*fract(seed.w*7.3)); float f=1.-t; vec3 p=mix(p0,p1,1.-pow(f,1.6)); p.y=mix(p0.y,p1.y,t*t*(2.-t))+.10*sin(t*17.+seed.x*20.)*f; p.x+=.24*sin(t*11.+seed.y*9.)*f;
        float r=seed.z*6.28+t*9.*f, w=(1.-t)*(2.2+seed.x*4.)*sin(t*13.+seed.w*9.); vec3 v=position; v.y+=.010*cos(v.x*60.)*1.; mat3 A=mat3(cos(r),0.,-sin(r),0.,1.,0.,sin(r),0.,cos(r)), B=mat3(1.,0.,0.,0.,cos(w),sin(w),0.,-sin(w),cos(w)); v=A*(B*v); vN=A*(B*vec3(0.,1.,0.)); vW=p+v; vUv=uv; vC=mix(vec3(.42,.30,.07),vec3(.20,.30,.06),seed.y); if(t<=0.) vW.y=-99.; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fs: `in vec3 vC; void main(){ CLIP vec2 q=vUv*2.-1.; if(abs(q.y)>(1.-q.x*q.x)*.95) discard; vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; o=vec4(vC*(1.-.3*step(abs(q.y),.06))*textureLod(uEnv,n,5.).rgb*uEnvK*1.6,1.); }` })); m.frustumCulled = false; this.scene.add(m);
  }
  // it is on, and it is showing the room, from behind you
  telly() {
    const M = this.pack.head.marks.tvs; if (!M) return; const [x0, , y0, y1, z, a] = M, w = .325, h = .262; this.tvR = new THREE.WebGLRenderTarget(320, 256, { type: THREE.HalfFloatType, depthBuffer: true, stencilBuffer: true }); this.tvU = { t: { value: this.tvR.texture }, uOn: { value: 1 } }; const g = new THREE.PlaneGeometry(w, h, 10, 8), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i) / w * 2, v = q.getY(i) / h * 2; q.setZ(i, .010 * (1 - .5 * u * u - .5 * v * v)); }
    const m = this.tv = new THREE.Mesh(g, effect(this.light, { uniforms: this.tvU, fs: `uniform sampler2D t; uniform float uOn; void main(){ CLIP vec2 q=vUv*2.-1.; vec2 k=abs(q); float edge=pow(pow(k.x,7.)+pow(k.y,7.),1./7.); if(edge>1.) discard; vec2 u=vUv+vec2(.004*sin(vUv.y*9.+uTime*2.)+.012*step(.985,hash1(floor(vUv.y*40.)+floor(uTime*11.))),0.); vec3 c=texture(t,u).rgb; float l=1.-exp(-dot(c,vec3(.3,.6,.1))*2.6); l=pow(l,.9); float n=hash2(gl_FragCoord.xy+fract(uTime)*91.); l=l*(.86+.14*sin(vUv.y*420.))+ (n-.5)*.16; l*=1.+.10*smoothstep(.06,.0,abs(fract(vUv.y+uTime*.11)-.5)); l*=smoothstep(1.,.90,edge); vec3 V=normalize(uCam-vW), N=normalize(vN); o=vec4(vec3(.80,.94,1.)*max(l,0.)*1.05*uOn+vec3(.010,.012,.014)+textureLod(uEnv,reflect(-V,N),1.).rgb*uEnvK*(.03+.5*pow(1.-max(dot(N,V),0.),5.)),1.); }` })); const r = a * Math.PI / 180, lx = x0 + .024 + w / 2, ly = (y0 + y1) / 2 + .006, lz = z + .001; m.position.set(2.36 + lx * Math.cos(r) + lz * Math.sin(r), ly, -4.5 - lx * Math.sin(r) + lz * Math.cos(r)); m.rotation.y = r; this.scene.add(m); this.tc = new THREE.PerspectiveCamera(58, 320 / 256, .05, 60); this.tc.matrixAutoUpdate = this.tc.matrixWorldAutoUpdate = false;
  }
  watch(gfx) {
    const p = G.player, T = this.tv; if (!T || !this.me || p.room !== this) return; const v = this.tq ||= V(); v.copy(T.position).sub(p.eye); if (v.normalize().dot(p.dir) < .35 || (this.tn = (this.tn || 0) + 1) % 2) return; const c = this.tc, E = this.E, back = V(-p.dir.x, 0, -p.dir.z).normalize(); const at = this.ta ||= p.eye.clone(); const to = V(clamp(p.eye.x + back.x * 1.75, -E.X + .15, E.X - .15), 2.22, clamp(p.eye.z + back.z * 1.75, E.Z + .15, -.15)); at.lerp(to, .06); c.position.copy(at); c.lookAt(p.eye.x + p.dir.x * .5, p.eye.y - .32, p.eye.z + p.dir.z * .5); c.updateMatrix(); c.matrixWorld.copy(c.matrix); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.updateProjectionMatrix();
    this.me.visible = true; this.me.pose(p.p, p.yaw, p.pitch, { phase: p.phase, speed: p.speed, crouch: p.crouch, dt: G.dt * 2 }); this.tvU.t.value = null; gfx.world(this, c, this.tvR); this.tvU.t.value = this.tvR.texture; this.me.visible = false;
  }
  get seenWall() { const p = G.player; return p.room === this && p.dir.z < -.35; }
  tick(dt, v) {
    const pl = G.player, here = v.here;
    if (here && this.mural) {
      if (this.seenWall) this.seen += dt; const near = smooth(3.6, 1.4, pl.p.z - this.E.Z); if (this.seen > 1.6) this.real = Math.min(G.rooms.forest?.ready ? 1 : .5, this.real + dt * (.050 + .24 * near * smooth(1.6, 3.5, this.seen)));
      if (this.real > .22 && !this.said) { this.said = true; G.snd?.play('paper', { room: this, at: V(0, 1.3, this.E.Z), gain: .35 }); } if (this.real > .55 && !this.blew) { this.blew = true; G.snd?.play('gust', { room: this, at: V(0, 1.6, this.E.Z), gain: .5, ref: 3 }); }
      if (this.real > .55) this.leafK.value += dt;
    }
    const r = this.real; this.u.uReal.value = r; const k = smooth(.42, 1, r); this.light.u.uLw1.value.setScalar(k * k * .95); const T = G.time; this.light.u.uLw0.value.setScalar(1.35 * (1 + .025 * Math.sin(T * 9.1) * Math.sin(T * 5.3)) * lerp(1, .55, k));
    if (r >= 1 && !this.wallSeg.off) { this.doors.wall.open = true; this.wall.visible = false; this.wallSeg.off = true; }
    this.light.u.uEnvK.value = 1 + k * .9;
  }
  shadows(gfx) {
    this.watch(gfx);
    if (!this.mural || this.doors.wall.open || G.player.room !== this) return; const d = smooth(.10, .62, this.real); const was = this.me.visible; this.mural.draw(gfx, G.player.eye, d);
  }
  beds(s, v) { const r = this.real; s.bed('a_room', .9); s.bed('a_clock', .8 * (1 - .5 * r), { pan: -.35 }); s.bed('a_fire', .55 * (1 - .3 * r), { pan: -.3 }); if (r > .12) s.bed('a_forest', smooth(.12, 1, r) * 1.0, { lp: 260 * 2 ** (6 * smooth(.12, .95, r)) }); s.bed('padA', .10 + .10 * r, { wet: .5 }); }
  hum() { return this.real > .5 ? { room: G.rooms.forest || this, at: V(-2.0, 1.6, -9), gain: .55 * smooth(.5, 1, this.real), ref: 3 } : { room: this, at: V(0, 1.4, this.E.Z - 1.2), gain: .22, lp: 520 }; }
}
