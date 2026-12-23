// THE DINING ROOM. Down is wherever the floor is. There are six of you, and you all go round together.
import * as THREE from 'three';
import { Room } from '../room.js';
import { Pack, capture } from '../assets.js';
import { effect, surface, NOISE } from '../mats.js';
import { Figure } from '../figure.js';
import { G } from '../g.js';
import { clamp, ease, smooth, lerp, wrap } from '../player.js';
const V = (...a) => new THREE.Vector3(...a); const X = V(1, 0, 0), Y = V(0, 1, 0);
const qa = new THREE.Quaternion();

export class Dining extends Room {
  constructor() { super('dining'); this.look = { exposure: 1.0, min: .5, max: 1.8, bloom: .10, sat: 1.05 }; }
  async load() {
    const p = this.pack = await Pack.load('dining', this.light), E = this.E = p.head.extra, L = this.light.u; this.R = E.R; L.uLw0.value.setScalar(1.25); L.uAmb.value = 3.0; const R = E.R;
    const turn = (i) => new THREE.Matrix4().makeTranslation(0, R, 0).multiply(new THREE.Matrix4().makeRotationX(E.A * i)).multiply(new THREE.Matrix4().makeTranslation(0, -R, 0)); const all = Array.from({ length: 12 }, (_, i) => turn(i)); this.turn = turn;
    // reflections were taken at the bottom of the ring: turn the question round to there
    const env = `{ float th=atan(-P.z, ${R.toFixed(2)}-P.y); float c=cos(-th), s=sin(-th); P=vec3(P.x, ${R.toFixed(2)}+(P.y-${R.toFixed(2)})*c-P.z*s, (P.y-${R.toFixed(2)})*s+P.z*c); R=vec3(R.x,R.y*c-R.z*s,R.y*s+R.z*c); }`; this.env = env;
    const fl = 'irr *= 1.+.035*sin(uTime*7.+vW.z*3.)*sin(uTime*4.3+vW.y*2.)+.02*sin(uTime*17.+vW.x*5.);'; const add = (k, ms) => { const g = p.mesh(k, { inst: ms, more: { key: 'i', code: { FENV: env, FIRR: fl } } }); g.children.forEach((m) => { m.frustumCulled = false; }); this.scene.add(g); };
    add('mod', all); add('wr', all); add('wl', all.filter((_, i) => i !== 0 && i !== 6)); add('wd', [all[0], all[6]]);
    const hub = this.hub = p.mesh('hub', { more: { key: 'hub', code: { FENV: env, FIRR: 'irr = vec3(1.,.70,.42)*(.30+.25*clamp(dot(N,normalize(vec3(0.,vW.y-7.2,vW.z)+1e-4)),0.,1.));' } } }); this.scene.add(hub);
    this.tableware(p, all); this.flames(E); this.gate('ball', p.head.portals.ball); this.gate('kitchen', p.head.portals.kitchen);
    this.space = { pos: (q, o) => { const t = -q.z / R, k = R - q.y; return o.set(q.x, R - k * Math.cos(t), -k * Math.sin(t)); }, turn: (q, o) => o.setFromAxisAngle(X, -q.z / R), from: (w, _, o) => { const t = Math.atan2(-w.z, R - w.y), k = Math.hypot(w.z, R - w.y); return o.set(w.x, R - k, -t * R); } };
    const inf = 1e4; const W = E.W; this.wl = [];
    // in here the floor is unrolled: z runs for ever, and every 45 metres is the same place
    this.seg(W, -inf, W, inf); this.tableSeg = { t: 'b', x: 0, z: 0, hx: E.TW + .30, hz: inf, a: 0 }; this.solids.push(this.tableSeg); this.C = 2 * Math.PI * R; this.scene.updateMatrixWorld(true); this.fx.updateMatrixWorld(true);
  }
  async after() { await capture(this, [2.0, 1.5, 0], [-2.7, 0, -3.4], [2.7, 11, 3.4]); }
  bound(p, R) {                                     // the near wall, with a doorway at the bottom and another at the top
    const C = this.C, W = this.E.W; const near = (z0) => { let d = (p.z - z0) % C; if (d > C / 2) d -= C; if (d < -C / 2) d += C; return d; }; const a = near(0), b = near(-C / 2); const gap = Math.abs(a) < .48 - R + .06 && this.doors.ball.open ? 1 : Math.abs(b) < .48 - R + .06 && this.doors.kitchen.open ? 1 : 0;
    if (!gap && p.x < -W + R) { if (p.x > -W - .02 || true) p.x = -W + R; } if (p.x < -W + R && gap) { const d = Math.abs(a) < 1 ? a : b; p.z -= d - clamp(d, -(.48 - R), .48 - R); }
    if (p.z > C) p.z -= C; if (p.z < -C) p.z += C;
  }
  surface(p) { return Math.abs(Math.abs(p.x) - 1.93) < .45 ? 'carpet' : 'wood'; }
  tableware(p, all) {
    const gl = p.matrices('glasses'), M = []; for (const a of all) for (const g of gl) M.push(a.clone().multiply(g)); const gg = p.geos_('glass')[0].g, wg = p.geos_('wine')[0].g;
    const m = new THREE.InstancedMesh(gg, effect(this.light, { inst: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, vs: 'void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(instanceMatrix)*normal; vUv=uv; gl_Position=projectionMatrix*viewMatrix*w; }',
      fs: `void main(){ CLIP vec3 N=normalize(vN),V=normalize(uCam-vW); if(dot(N,V)<0.) N=-N; float f=.05+.95*pow(1.-max(dot(N,V),0.),4.); vec3 P=vW, R=reflect(-V,N); ${this.env} vec3 e=textureLod(uEnv,R,1.).rgb*uEnvK; o=vec4(e*f*1.4+vec3(.02,.016,.01), clamp(f*.75+.05,0.,1.)); }` }), M.length); M.forEach((x, i) => m.setMatrixAt(i, x)); m.frustumCulled = false; this.fx.add(m);
    const w = new THREE.InstancedMesh(wg, effect(this.light, { inst: true, vs: 'void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(instanceMatrix)*normal; vUv=uv; gl_Position=projectionMatrix*viewMatrix*w; }', fs: `void main(){ CLIP vec3 N=normalize(vN),V=normalize(uCam-vW); if(dot(N,V)<0.) N=-N; float f=.04+.96*pow(1.-max(dot(N,V),0.),5.); vec3 P=vW, R=reflect(-V,N); ${this.env} o=vec4(vec3(.10,.006,.012)+textureLod(uEnv,R,.8).rgb*uEnvK*f,1.); }` }), M.length); M.forEach((x, i) => w.setMatrixAt(i, x)); w.frustumCulled = false; this.scene.add(w);
  }
  flames(E) {
    const at = [], R = E.R; for (let i = 0; i < 12; i++) for (const [x, h, t] of E.flames) { const a = t + E.A * i, k = R - h; at.push(x, R - k * Math.cos(a), -k * Math.sin(a), Math.random()); } const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.instanceCount = at.length / 4; g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
    // a flame points at the middle of the room, wherever it is standing
    const m = new THREE.Mesh(g, effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vs: `in vec4 at; out float vS; void main(){ vec3 up=normalize(vec3(0.,${R.toFixed(2)}-at.y,-at.z)); vec3 c=at.xyz+up*.012; vec3 v=normalize(uCam-c), s=normalize(cross(up,v)); float f=sin(uTime*(7.+at.w*4.)+at.w*50.)*.5+sin(uTime*13.+at.w*90.)*.3; vec3 p=c+s*(position.x*.085+f*.003*(position.y+.5))+up*(position.y*.13+.022+f*.0015); vW=p; vN=v; vUv=uv; vS=at.w; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fs: 'in float vS; void main(){ CLIP vec2 q=(vUv-vec2(.5,.36))*vec2(1.,1.); float y=q.y*2.6; float w=.115*sqrt(max(0.,1.-y*y))*(1.-.50*smoothstep(-.2,1.,y)); float a=smoothstep(w,w*.35,abs(q.x))*step(-1.,y)*step(y,1.); float core=smoothstep(.9,-.2,y); float r=length((vUv-vec2(.5,.38))*vec2(1.,1.5)); o=vec4(vec3(1.,.62,.24)*a*mix(1.,3.6,core)+vec3(1.,.55,.20)*exp(-r*7.5)*.42*(1.-smoothstep(.36,.5,r)),1.); }' })); m.frustumCulled = false; this.fx.add(m);
  }
  link() {
    this.all = [1, 2, 3, 4, 5].map((k) => { const f = new Figure(this, { glow: 1.7 }); f.visible = false; f.k = k; if (k === 1 || k === 5) f.onStep = () => G.snd?.step('carpet', { room: this, at: f.g.position.clone(), gain: .32, ref: 3 }); return f; }); this.other = this.all[0];
    const k = G.rooms.kitchen; if (k) { this.door = new G.Door(this.doors.kitchen, k.doors.dining, (L) => k.pack.mesh('leaf', { more: { light: L, key: 'leaf' } }), { max: 1.75 }); const w = this.doors.kitchen.origin(V()); this.things.push({ at: V(w.x + .1, w.y - 1.1, w.z), r: .75, reach: 2.3, on: () => this.door.want === 0 && k.ready, use: () => { this.door.open(); G.snd?.play('open', { room: this, at: V(w.x, w.y - 1.1, w.z), gain: .8 }); } }); }
  }
  tick(dt, v) {
    this.hub.position.set(0, this.R, 0); this.hub.rotation.x = G.time * .035; this.hub.children.forEach((c) => { c.position.set(0, -this.R, 0); }); this.door?.tick(dt); const pl = G.player;
    // six of you, evenly spaced, all doing the same thing
    for (const f of this.all || []) { if (!v.here) { f.visible = false; continue; } const at = V(Math.max(pl.p.x, -this.E.W + .28), pl.p.y, pl.p.z - this.C * f.k / 6), w = this.space.pos(at, V()), q = this.space.turn(at, qa); f.visible = true; f.pose(w, pl.yaw, pl.pitch, { phase: pl.phase, speed: pl.speed, crouch: pl.crouch, frame: q, dt }); }
  }
  beds(s) { s.bed('a_party', 1.1); s.bed('a_room', .6); s.bed('padD', .09, { wet: .8 }); }
  hum() { const w = this.doors.kitchen.origin(V()); return { room: this, at: V(w.x + .3, w.y - 1.4, w.z), gain: .6, ref: 4, lp: 1800 }; }
}
