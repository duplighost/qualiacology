// THE BATHROOM, and THE SEA in it.
import * as THREE from 'three';
import { Room } from '../room.js';
import { Pack, capture } from '../assets.js';
import { effect, surface, NOISE, RoomLight } from '../mats.js';
import { Figure } from '../figure.js';
import { trayOf } from '../gfx.js';
import { G } from '../g.js';
import { clamp, ease, smooth, lerp, wrap } from '../player.js';
const V = (...a) => new THREE.Vector3(...a);

export const CAUSTIC = `
float caus(vec2 q, float t){ t+=23.; vec2 p=mod(q,6.28318530718)-250., i=p; float c=1., k=.005; for(int n=0;n<5;n++){ float u=t*(1.-(3.5/float(n+1))); i=p+vec2(cos(u-i.x)+sin(u+i.y),sin(u-i.y)+cos(u+i.x)); c+=1./length(vec2(p.x/(sin(i.x+u)/k),p.y/(cos(i.y+u)/k))); } c/=5.; c=1.17-pow(c,1.4); return min(pow(abs(c),8.),1.6); }`;

export class Bath extends Room {
  constructor() { super('bath'); this.look = { exposure: 1.0, min: .5, max: 1.7, bloom: .08, sat: 1.05 }; this.in = false; }
  async load() {
    const p = this.pack = await Pack.load('bath', this.light); const P = p.head.portals, E = this.E = p.head.extra; const [wx, wy, wz, rx, rz] = p.head.marks.water; this.w = { x: wx, y: wy, z: wz, rx, rz }; const L = this.light.u; L.uLw0.value.setScalar(1.35); L.uLw1.value.setScalar(1.5);
    // light off the water, wandering over the walls
    const cc = `irr = LMX(uLm0,uLmd0)*uLw0; { float up=smoothstep(.4,2.6,vW.y); vec2 q=vW.xz*1.9+vN.xz*vW.y*1.6+vec2(vW.y*.7,vW.y*.4); float k=caus(q,uTime*.45+20.); irr += LMX(uLm1,uLmd1)*uLw1*(.45+1.9*k*(.35+.65*up)); }`;
    this.scene.add(p.mesh('static', { more: { key: 's', code: { FHEAD: CAUSTIC, FIRR: `{ vec3 T,B; tbn(Ng,vW,vUv1,T,B); vec2 q=vec2(dot(N,T),dot(N,B)); vec2 qq=q; #QQ# }`.replace('#QQ#', cc.replace('vec2 q=vW.xz*1.9', 'vec2 q2=vW.xz*1.9').replace('caus(q,', 'caus(q2,')) } } }));
    this.gate('forest', P.forest);
    const up = [0, 0, -1]; const g = this.gate('sea', { pos: [wx, wy, wz + rz], n: [0, 1, 0], up, w: rx * 2, h: rz * 2 }); g.look = false; { const pts = [], N = 64, k = 2.7; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.abs(c) ** k + Math.abs(s) ** k, -1 / k); pts.push([c * q * .5, .5 + s * q * .5]); } g.tray = trayOf(pts, .10); this.oval = pts; } this.mirror(); this.surfaceOf(); this.tap();
    this.box(-E.X, E.Z, E.X, 0, [['s', -.48, .48]]); this.solids.push(...p.head.col); const [TX, TZ, TR, CZ] = E.tub;
    this.tub = { t: 'b', x: 0, z: CZ, hx: TX - .03, hz: TZ - .02, a: 0, y1: .5 }; this.solids.push(this.tub); const ix = rx - .02, iz = rz - .015; this.rim = [this.seg(-ix - .5, CZ - iz, ix + .5, CZ - iz, { off: true }), this.seg(-ix - .5, CZ + iz, ix + .5, CZ + iz, { off: true }), this.seg(-ix, CZ - 1, -ix, CZ + 1, { off: true }), this.seg(ix, CZ - 1, ix, CZ + 1, { off: true })];
    this.scene.updateMatrixWorld(true); this.fx.updateMatrixWorld(true);
  }
  async after() { await capture(this, [0, 1.5, -1.6], [-this.E.X, 0, this.E.Z], [this.E.X, this.E.H, 0]); }
  link() { const w0 = this.w; this.things.push({ at: V(w0.x, w0.y, w0.z), r: .55, reach: 2.0, on: () => !this.in && this.hop == null && G.rooms.sea?.ready, use: () => this.climb() }); const f = G.rooms.forest; if (f) { this.door = new G.Door(f.doors.bath, this.doors.forest, (L) => f.pack.mesh('leaf', { more: { light: L, key: 'leaf', ...(L === f.light ? {} : {}) } }), { max: 1.75 }); f.exit = this.door; f.things.push({ at: V(f.E.door[0], 1.1, f.E.door[1]), r: .7, reach: 2.2, on: () => this.door.want === 0 && this.ready, use: () => { this.door.open(); G.snd?.play('open2', { room: f, at: V(f.E.door[0], 1.1, f.E.door[1]), gain: .8 }); } }); } }
  floor(p) {
    const w = this.w, [TX, TZ, TR, CZ] = this.E.tub; const x = p.x - w.x, z = p.z - w.z; if (Math.abs(x) < w.rx - .01 && Math.abs(z) < w.rz + .02 && (this.in || p.y > .3) && G.rooms.sea?.ready) return -50;
    if (Math.abs(p.x) < TX && Math.abs(p.z - CZ) < TZ) return TR; if (Math.abs(p.x) < .27 && p.z < -1.63 && p.z > -2.12) return .25; return 0;
  }
  surface() { return 'tile'; }
  climb() { const p = G.player; if (this.hop != null) return; this.hop = 0; this.h0 = p.p.clone(); p.free = false; p.v.set(0, 0, 0); G.snd?.step('tile', { gain: .4 }); }
  hopping(dt) { const p = G.player, w = this.w; this.hop += dt / .82; const t = Math.min(1, this.hop), k = t * t * (3 - 2 * t); p.p.x = lerp(this.h0.x, clamp(this.h0.x, w.x - .35, w.x + .35), k); p.p.z = lerp(this.h0.z, w.z + .02, k); p.p.y = lerp(this.h0.y, .66, smooth(0, .75, t)) + .22 * Math.sin(Math.PI * t); p.speed = 0; if (t >= 1) { this.hop = null; p.free = true; p.ground = false; p.v.set(0, -.6, 0); } }
  tick(dt, v) {
    const pl = G.player, w = this.w; if (v.here && this.hop != null) this.hopping(dt); const here = v.here; const on = here && Math.abs(pl.p.x - w.x) < w.rx + .02 && Math.abs(pl.p.z - w.z) < w.rz + .06 && pl.p.y < .60; if (on && !this.in) { this.in = true; G.snd?.play('splash', { room: this, at: V(w.x, w.y, w.z), gain: .55 }); this.rip = 1; }
    if (this.in && (!here || Math.abs(pl.p.x - w.x) > w.rx + .10 || Math.abs(pl.p.z - w.z) > w.rz + .14)) { this.in = false; } this.tub.off = this.in; for (const r of this.rim) r.off = !this.in; this.g = this.in ? 5 : 12.5; this.drag = this.in ? 3.6 : 0; this.pace = this.in ? .35 : 1;
    // the first time you look down into it something goes past
    const e = v.eye, sea = G.rooms.sea; if (sea && here && !sea.shown) { const d = Math.hypot(e.x - w.x, e.z - w.z); if (d < 1.75 && pl.dir.y < -.30) { sea.shown = true; sea.pass(); } }
    this.rip = ease(this.rip || 0, 0, .8, dt); this.ru.uRip.value = this.rip; this.door?.tick(dt);
    this.drop(dt);
  }
  tap() { const [x, y, z] = this.pack.head.marks.spout; const m = this.dropM = new THREE.Mesh(new THREE.SphereGeometry(.0075, 12, 10), surface(this.light, { tint: [.6, .8, .85], rough: .03, spec: 1 })); this.scene.add(m); this.spout = V(x, y, z); this.dt0 = 0; }
  drop(dt) { const T = 1.32; this.dt0 = (this.dt0 + dt) % T; const t = this.dt0, y0 = this.spout.y, hang = .85; const y = t < hang ? y0 - .004 * (t / hang) : y0 - .004 - 4.9 * (t - hang) ** 2; this.dropM.position.set(this.spout.x, Math.max(this.w.y - .05, y), this.spout.z); const s = t < hang ? .25 + .75 * (t / hang) : 1; this.dropM.scale.set(s, s * (t < hang ? 1.25 : 1.05), s); if (y < this.w.y && !this.hit) { this.hit = true; this.ru.uDrop.value = G.time; } if (t < .1) this.hit = false; }
  surfaceOf() {
    const w = this.w; this.ru = { uRip: { value: 0 }, uDrop: { value: -9 }, uC: { value: V(w.x, w.y, w.z) }, uT0: { value: 0 } }; const shp = new THREE.ShapeGeometry(new THREE.Shape(this.oval.map(([a, b]) => new THREE.Vector2(a * w.rx * 2, (b - .5) * w.rz * 2)))); const m = new THREE.Mesh(shp, effect(this.light, { transparent: true, depthWrite: false, uniforms: this.ru,
      fs: `uniform float uRip, uDrop; uniform vec3 uC; void main(){ CLIP vec2 p=vW.xz; vec2 g=vec2(0.); for(int i=0;i<4;i++){ float a=float(i)*2.1+.4, f=9.+float(i)*7.; vec2 d=vec2(cos(a),sin(a)); g+=d*cos(dot(p,d)*f+uTime*(1.4+.5*float(i)))*(.010+.10*uRip); }
        vec2 q=p-uC.xz-vec2(0.,-.285+uC.z*0.); q=p-vec2(0.,uC.z-.285); float r=length(q), t=uTime-uDrop; float rg=sin((r-t*.55)*70.)*exp(-abs(r-t*.55)*16.)*exp(-t*1.6)*step(0.,t); g+=normalize(q+1e-4)*rg*.22;
        vec3 N=normalize(vec3(-g.x,1.,-g.y)), V=normalize(uCam-vW); float f=.02+.98*pow(1.-max(dot(N,V),0.),5.); vec3 R=reflect(-V,N); vec3 P=vW; vec3 a=(uEnvHi-P)/R,b=(uEnvLo-P)/R; vec3 mm=max(a,b); float tt=min(min(mm.x,mm.y),mm.z); vec3 e=textureLod(uEnv,P+R*tt-uEnvP,.4).rgb*uEnvK; o=vec4(e*f+vec3(.01,.05,.06)*.4, clamp(f+.10+length(g)*.8,0.,1.)); }` })); m.rotation.x = -Math.PI / 2; m.position.set(w.x, w.y + .002, w.z); this.fx.add(m);
  }
  mirror() {                                        // steamed up, and somebody has drawn on it
    const c = document.createElement('canvas'); c.width = 512; c.height = 640; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 640); x.strokeStyle = '#fff'; x.lineWidth = 17; x.lineCap = x.lineJoin = 'round'; x.filter = 'blur(2px)'; const P = (a) => { x.beginPath(); a.forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v))); x.stroke(); };
    P([[130, 300], [252, 176], [380, 296]]); P([[158, 282], [153, 452], [356, 446], [352, 276]]); P([[322, 232], [324, 180], [348, 178], [350, 262]]); P([[190, 320], [226, 318], [228, 360], [189, 362], [190, 318]]); P([[284, 318], [322, 316], [322, 358], [285, 360], [284, 316]]); P([[236, 448], [235, 384], [274, 382], [276, 446]]);
    x.lineWidth = 5; for (const [u, v, l] of [[190, 364, 90], [320, 360, 130], [255, 452, 100], [130, 304, 60]]) P([[u, v], [u + 2, v + l * .6], [u + 1, v + l]]); const t = new THREE.CanvasTexture(c); t.flipY = true;
    const old = this.scene.getObjectByName('steam'); const u = { uDraw: { value: t } }; old.material = this.pack.material('steam', 'static', { key: 'steam', uniforms: u, code: { FHEAD: 'uniform sampler2D uDraw;' + NOISE, FSURF: '{ float d=texture(uDraw,vUv).r; float n=fbm(vec3(vUv*vec2(6.,8.),1.)); float drip=smoothstep(.70,.78,vnoise(vec3(vUv.x*42.,vUv.y*1.6+3.,2.)))*.5; float k=clamp(d+drip*step(vUv.y,.45),0.,1.); alb=mix(vec3(.50,.56,.57)*(.85+.25*n),vec3(.03,.04,.04),k); rough=mix(.55,.08,k); }' } });
  }
  beds(s, v) { s.bed('a_room', 1.1); s.bed('a_drip', 1.2); const near = smooth(3, .7, Math.hypot(v.eye.x - this.w.x, v.eye.z - this.w.z)); s.bed('a_sea', this.in ? .9 : .10 + .42 * near, { lp: this.in ? 1200 : 200 + 420 * near }); s.bed('padD', .05 + .14 * near, { wet: 1 }); }
  hum() { return { room: this, at: V(this.w.x, this.w.y - .5, this.w.z), gain: .45, lp: 420, wet: 2 }; }
  leaveBy() { }
}

// ---------------------------------------------------------------- the sea
const DEEP = 34;
export class Sea extends Room {
  constructor() { super('sea'); this.look = { exposure: 1.75, min: .6, max: 1.5, auto: .22, bloom: .14, sat: 1.12, wet: 1, vig: .48, grain: .035 }; this.sky.setRGB(.006, .040, .055); this.far = 90; this.shown = false; this.wt = -1; this.v = V(); }
  async load() {
    this.up = [0, 0, -1]; const L = this.light.u; this.uT = { uTop: { value: 1 } };
    this.gate('bath', { pos: [0, 0, .312], n: [0, -1, 0], up: [0, 0, -1], w: 1.6, h: .624 }); const f = this.gate('ball', { pos: [0, -DEEP, 5], n: [0, 1, 0], up: [0, 0, -1], w: 11, h: 24 }); f.pos0 = f;
    this.water(); this.beam(); this.snow(); this.chain(); this.whale(); this.shoal(); this.scene.updateMatrixWorld(true); this.fx.updateMatrixWorld(true);
  }
  link() { this.who = new Figure(this, { add: false, glow: 5 }); this.whoAt = V(1.6, -DEEP + 7, -1.5); this.scene.add(this.who.g); }
  // colour of the water by how deep you are looking
  static WATER = `vec3 waterAt(vec3 c, vec3 d){ float h=clamp((c.y+d.y*14.+${DEEP}.)/${DEEP}.,0.,1.); vec3 a=mix(vec3(.0012,.0080,.0165),vec3(.0045,.046,.068),h*h); float up=pow(max(d.y,0.),2.5); return a+vec3(.012,.10,.12)*up*smoothstep(-26.,-1.,c.y)*.34; }
    vec3 sink(vec3 c, vec3 W, vec3 C){ float d=length(W-C); vec3 v=(W-C)/max(d,1e-3); vec3 t=exp(-d*vec3(.17,.070,.058)); return c*t+waterAt(C,v)*(1.-t); }`;
  water() {
    const m = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 20), effect(this.light, { side: THREE.BackSide, depthWrite: false, vs: 'void main(){ vec3 p=uCam+position; vW=p; vN=position; vUv=uv; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fs: `${Sea.WATER} void main(){ vec3 d=normalize(vN); o=vec4(waterAt(uCam,d),1.); }` })); m.frustumCulled = false; m.renderOrder = -10; this.scene.add(m);
    // the underside of the surface: dark, with one bright bath-shaped hole in it
    const s = new THREE.Mesh(new THREE.PlaneGeometry(90, 90, 1, 1), effect(this.light, { side: THREE.DoubleSide, fs: `${Sea.WATER} ${CAUSTIC} void main(){ CLIP vec2 p=vW.xz; if(pow(abs(p.x)/.8,2.7)+pow(abs(p.y)/.312,2.7)<1.) discard; float r=length(p*vec2(.6,1.)); float k=caus(p*.8+3.,uTime*.4)*exp(-r*.30); vec3 c=vec3(.03,.24,.28)*k*.75+vec3(.22,.48,.50)*exp(-r*2.4)*.55; o=vec4(sink(c+vec3(.004,.03,.04),vW,uCam),1.); }` })); s.rotation.x = Math.PI / 2; this.scene.add(s);
    // and at the bottom, light from a room
    const b = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), effect(this.light, { side: THREE.DoubleSide, fs: `${Sea.WATER} void main(){ CLIP vec2 p=vW.xz-vec2(0.,-7.); vec2 q=abs(p)-vec2(5.5,12.); if(max(q.x,q.y)<0.) discard; float d=length(max(q,0.)); o=vec4(sink(vec3(.55,.40,.20)*exp(-d*.9)*.6+vec3(.002,.01,.015),vW,uCam),1.); }` })); b.rotation.x = -Math.PI / 2; b.position.y = -DEEP; this.scene.add(b);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(11, 24, 1, 1), effect(this.light, { transparent: true, depthWrite: false, side: THREE.DoubleSide, fs: `${Sea.WATER} ${CAUSTIC} void main(){ CLIP vec2 p=vW.xz; float d=length(uCam-vW); float t=exp(-d*.072); float k=caus(p*1.1,uTime*.5); vec3 v=normalize(vW-uCam); float a=1.-t*(.86-.25*k); o=vec4(waterAt(uCam,v)*.9+vec3(.25,.45,.42)*k*t*.25, clamp(a,0.,1.)); }` })); f.rotation.x = -Math.PI / 2; f.position.set(0, -DEEP + .01, -7); this.fx.add(f);
  }
  beam() {
    const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, -.5, 0); const m = new THREE.Mesh(g, effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
      vs: `void main(){ float k=-position.y; vec3 p=vec3(position.x*(1.6+k*4.4),position.y*30.,position.z*(.62+k*3.6)); vW=p; vN=vec3(0.); vUv=uv; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fs: `${CAUSTIC} float wid(float k,vec2 p,out float e){ vec2 h=vec2(.8+k*2.2,.31+k*1.8); vec2 q=abs(p)/h; e=pow(pow(q.x,2.7)+pow(q.y,2.7),.37); return h.x*h.y; } void main(){ CLIP vec3 ro=uCam, rd=normalize(vW-uCam); float L=length(vW-uCam); vec3 s=vec3(0.); float j=hash2(gl_FragCoord.xy+fract(uTime)*17.); const int N=26; float a0=0.; for(int i=0;i<N;i++){ float t=L*(float(i)+j)/float(N); vec3 p=ro+rd*t; if(p.y>0.||p.y<-30.) continue; float k=-p.y/30., e; float A=wid(k,p.xz,e); if(e>1.) continue; vec2 u=p.xz/vec2(.8+k*2.2,.31+k*1.8); float st=.35+1.5*pow(vnoise(vec3(u*vec2(5.,3.)+uTime*vec2(.10,.06),uTime*.16)),2.); float edge=smoothstep(1.,.55,e); s+=vec3(.36,.84,.86)*st*edge*(.115/(A+.35))*exp(p.y*.040)*exp(-t*.075); } o=vec4(s*L/float(N)*.62,1.); }` })); m.frustumCulled = false; this.fx.add(m);
  }
  snow() {
    const n = 900, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.instanceCount = n; const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4));
    const m = new THREE.Mesh(g, effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vs: `in vec4 seed; out float vA; void main(){ vec3 B=vec3(12.); vec3 p=seed.xyz*B+vec3(uTime*.05,-uTime*.10*(.3+seed.w),0.); p=mod(p-uCam+B*.5,B)+uCam-B*.5; p+=.10*vec3(sin(uTime*.5+seed.w*30.),0.,cos(uTime*.4+seed.y*30.)); vW=p; vN=vec3(0.); vUv=uv; vec4 v=viewMatrix*vec4(p,1.); float d=-v.z; v.xy+=position.xy*(.006+.018*pow(seed.w,4.)); vA=smoothstep(.15,.9,d)*(1.-smoothstep(3.5,6.,d))*step(p.y,-.05)*step(-${DEEP}.,p.y); gl_Position=projectionMatrix*v; }`,
      fs: 'in float vA; void main(){ CLIP float r=length(vUv-.5)*2.; o=vec4(vec3(.35,.62,.62)*smoothstep(1.,.2,r)*vA*.42,1.); }' })); m.frustumCulled = false; this.fx.add(m);
  }
  chain() {                                         // the plug's chain, which goes further than most
    const P = (t) => V(.56 * (1 - t) * (1 - t) + .55 * Math.sin(t * 5) * t * (1 - t), -DEEP * t, -7 * t * t * (3 - 2 * t)); const pts = []; let last = P(0), acc = 0; const step = .034; for (let i = 1; i <= 6000; i++) { const p = P(i / 6000), d = p.distanceTo(last); acc += d; if (acc >= step) { pts.push(p.clone()); acc = 0; } last = p; } this.chainP = P;
    const g = new THREE.SphereGeometry(.0125, 9, 7), M = new THREE.Matrix4(); const m = new THREE.InstancedMesh(g, effect(this.light, { inst: true, vs: 'void main(){ vec3 c=vec3(instanceMatrix[3]); c.xz+=.05*vec2(sin(c.y*.7+uTime*.5),cos(c.y*.6+uTime*.4))*smoothstep(0.,-3.,c.y)*smoothstep(-34.,-30.,c.y); vec3 p=c+position; vW=p; vN=normal; vUv=uv; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fs: `${Sea.WATER} void main(){ CLIP vec3 N=normalize(vN),V=normalize(uCam-vW); float up=N.y*.5+.5; vec3 R=reflect(-V,N); vec3 c=vec3(.62,.66,.62)*(waterAt(vW,R)*2.2+vec3(.45,.75,.72)*pow(max(R.y,0.),6.)*exp(vW.y*.09)*1.6+vec3(.9,.62,.30)*pow(max(-R.y,0.),4.)*exp(-(vW.y+${DEEP}.)*.16)); o=vec4(sink(c,vW,uCam),1.); }` }), pts.length); pts.forEach((p, i) => m.setMatrixAt(i, M.makeTranslation(p.x, p.y, p.z))); m.frustumCulled = false; this.scene.add(m);
  }
  whale() {
    // a body lofted along z, nose at +
    const N = 60, S = 26, L = 21, pos = [], uv = [], idx = [], col = []; const prof = (t) => { const w = t < .30 ? Math.sin(Math.PI / 2 * Math.pow(t / .30, .58)) : Math.pow(Math.cos(Math.PI / 2 * Math.pow((t - .30) / .70, 1.35)), .92); return [1.72 * w * (1 - .30 * smooth(.62, 1, t)), 1.62 * w + .10 * smooth(.7, 1, t) * 0]; };
    for (let i = 0; i <= N; i++) { const t = i / N, [w, h] = prof(t); const z = (.5 - t) * L, cy = -.12 * Math.sin(t * Math.PI) + .22 * smooth(.6, 1, t) - .20 * smooth(.12, 0, t); for (let j = 0; j <= S; j++) { const a = j / S * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); let rw = w, rh = h; const belly = Math.max(0, -c); const jaw = smooth(.02, .16, t) * smooth(.52, .30, t); rh *= 1 + .16 * belly * jaw; const pleat = belly > .15 ? Math.sin(a * 46) * .018 * jaw * smooth(.15, .5, belly) : 0; const flat = 1 - .16 * smooth(.14, .02, t) * Math.max(0, c); pos.push(s * (rw + pleat), cy + c * (rh * flat + pleat), z); uv.push(j / S, t); col.push(belly * jaw, 0, 0); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const fin = (root, tip, chord, thick, sweep) => { const b = pos.length / 3, n = 10, m = 8; for (let i = 0; i <= n; i++) { const u = i / n, c = chord * (1 - u * u * .82) * (u > .92 ? 1 - (u - .92) * 9 : 1), p = root.clone().lerp(tip, u); p.z -= sweep * u * u; for (let j = 0; j <= m; j++) { const a = j / m * Math.PI * 2; pos.push(p.x, p.y + Math.sin(a) * thick * (1 - u * .8), p.z + Math.cos(a) * c * .5); uv.push(.5, .5); col.push(0, 1, u); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = b + i * (m + 1) + j, c = a + m + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); } };
    fin(V(1.35, -.75, 4.7), V(4.1, -1.7, 3.0), 1.15, .13, 1.6); fin(V(-1.35, -.75, 4.7), V(-4.1, -1.7, 3.0), 1.15, .13, 1.6); fin(V(0, .26, -9.7), V(3.0, .34, -10.6), 1.7, .12, 1.3); fin(V(0, .26, -9.7), V(-3.0, .34, -10.6), 1.7, .12, 1.3); fin(V(0, .85, -5.2), V(0, 1.55, -6.0), .95, .001, .5);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('kind', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    this.wu = { uB: { value: 0 }, uUp: { value: 1 } }; const bend = 'float amp(float z){ float k=clamp((4.-z)/14.,0.,1.); return k*k; } vec3 swim(vec3 p){ float a=amp(p.z); float ph=uB+p.z*.22; p.y+=sin(ph)*1.35*a; p.z+=0.; if(kind.y>.5&&abs(position.x)>1.&&position.z>1.) p.y+=sin(uB*.7+1.)*.35*kind.z*kind.z*3.; return p; }';
    const m = this.whaleM = new THREE.Mesh(g, effect(this.light, { side: THREE.DoubleSide, uniforms: this.wu, vs: `in vec3 kind; uniform float uB; out vec3 vK, vL; ${bend} void main(){ vec3 p=swim(position), q=swim(position+vec3(0.,0.,.1)); vec3 n=normal; float sl=(q.y-p.y)/.1; n=normalize(vec3(n.x,n.y+(-n.z*sl)*1.,n.z)); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=mat3(modelMatrix)*n; vUv=uv; vK=kind; vL=position; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fs: `in vec3 vK, vL; uniform float uUp; ${Sea.WATER} ${CAUSTIC} void main(){ CLIP vec3 N=normalize(vN), V=normalize(uCam-vW); float n=fbm(vL*vec3(1.6,1.6,.9)), n2=vnoise(vL*7.), n3=smoothstep(.62,.80,vnoise(vL*vec3(2.6,2.6,1.7)+4.)); vec3 alb=mix(vec3(.075,.105,.125),vec3(.19,.235,.25),smoothstep(.35,.75,n)); alb=mix(alb,vec3(.42,.47,.46),n3*.45); alb=mix(alb,vec3(.40,.42,.40),smoothstep(.2,.9,vK.x)*.55); alb*=.85+.3*n2; float pl=abs(fract(vUv.x*46.)-.5); alb*=1.-.35*smoothstep(.20,.05,pl)*smoothstep(.15,.5,vK.x);
        // barnacles on the chin, and a scar
        float bn=smoothstep(.72,.80,vnoise(vL*13.))*smoothstep(7.,9.5,vL.z); alb=mix(alb,vec3(.55,.55,.48),bn*.7); float sc=smoothstep(.05,.0,abs(vL.x*.6+vL.z*.25-.4+.15*sin(vL.z*3.)))*step(.6,vL.y)*step(-1.,vL.z)*step(vL.z,4.); alb=mix(alb,vec3(.5),sc*.6);
        // the eye, low down behind the mouth
        vec3 e=abs(vec3(abs(vL.x),vL.y,vL.z)-vec3(1.55,-.42,6.1)); float er=length((vec3(abs(vL.x),vL.y,vL.z)-vec3(1.50,-.42,6.15))*vec3(.4,1.25,1.)); float lid=smoothstep(.30,.22,er); alb=mix(alb,alb*.45,lid*(1.-smoothstep(.15,.12,er))); float ball=smoothstep(.135,.12,er); 
        float up=N.y*.5+.5; float k=caus(vW.xz*.55,uTime*.35)*max(0.,N.y); vec3 l=waterAt(vW,N)*1.7+vec3(.18,.55,.58)*(up*up*.55+k*1.3)*exp(vW.y*.045); float shaft=exp(-dot(vW.xz,vW.xz)/(6.+vW.y*vW.y*.012))*max(0.,N.y); l+=vec3(.5,.9,.86)*shaft*.9; l+=vec3(.42,1.0,1.0)*pow(up,2.5)*uUp; l+=vec3(.75,.50,.24)*max(0.,-N.y)*exp(-(vW.y+${DEEP}.)*.14)*.7; vec3 c=alb*l; c=mix(c, vec3(.012,.012,.010)+vec3(.5,.8,.8)*pow(max(dot(reflect(-V,N),normalize(vec3(.1,1.,.2))),0.),22.)*1.4, ball); float rim=pow(1.-abs(dot(N,V)),3.); c+=waterAt(vW,reflect(-V,N))*rim*.6; o=vec4(sink(c,vW,uCam),1.); }` })); m.frustumCulled = false; m.rotation.order = 'YXZ'; this.scene.add(m); m.position.set(0, -60, 0);
  }
  shoal() {
    const n = 260, g = new THREE.InstancedBufferGeometry(); const P = [0, 0, .5, .5, .13, 0, .5, -.13, 0, 0, 0, -.42, .0, .16, .05, 0, -.16, .05, 0, .16, -.62, 0, -.16, -.62]; const pos = [], q = (a, b, c) => { for (const i of [a, b, c]) pos.push(P[i * 3] * .28, P[i * 3 + 1], P[i * 3 + 2]); }; const pts = [[0, 0, .5], [.08, 0, .1], [0, .15, .08], [-.08, 0, .1], [0, -.15, .08], [0, 0, -.36], [0, .16, -.58], [0, -.16, -.58]]; pos.length = 0; for (const [a, b, c] of [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 1, 4], [5, 6, 7], [5, 7, 6]]) for (const i of [a, b, c]) pos.push(...pts[i]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.instanceCount = n; const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4));
    const m = new THREE.Mesh(g, effect(this.light, { side: THREE.DoubleSide, vs: `in vec4 seed; vec3 at(float t){ float r=2.6+1.5*seed.x+.5*sin(t*.7+seed.y*6.); float a=t*.42*(1.+.12*seed.z)+seed.w*1.7+seed.y*.8; float y=-12.5+3.4*(seed.z-.5)+1.2*sin(t*.23+seed.x*3.)+.4*sin(a*2.); return vec3(cos(a)*r,y,sin(a)*r-2.4); } void main(){ float t=uTime+seed.y*.6; vec3 c=at(t), f=normalize(at(t+.05)-c); vec3 r=normalize(cross(vec3(0.,1.,0.),f)), u=cross(f,r); vec3 v=position; v.x+=sin(uTime*13.+seed.w*30.-v.z*7.)*.10*smoothstep(.2,-.6,v.z); v*=.15+.06*seed.x; vec3 p=c+r*v.x+u*v.y+f*v.z; vW=p; vN=r*normal.x+u*normal.y+f*normal.z; vUv=uv; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fs: `${Sea.WATER} void main(){ CLIP vec3 N=normalize(vN),V=normalize(uCam-vW); if(dot(N,V)<0.) N=-N; vec3 R=reflect(-V,N); float g=pow(max(R.y,0.),5.); vec3 c=vec3(.42,.52,.52)*(waterAt(vW,N)*2.+vec3(.4,.75,.7)*(g*1.8+.18)); o=vec4(sink(c,vW,uCam),1.); }` })); m.frustumCulled = false; this.scene.add(m);
  }

  // it comes out of the dark on one side, goes under you, and is a while going
  pass() { this.wt = 3.6; this.near = false; const s = G.snd; s?.play('whale1', { room: this, at: () => this.whaleM.position, gain: .8, ref: 12 }); }
  enter(pl) { this.wt2 = 0; G.snd?.play('under', { gain: .42 }); this.v.set(0, -.9, 0); this.by = null; this.near = 0; }
  tick(dt, v) {
    const pl = G.player, here = v.here; if (this.wt >= 0) this.wt += dt;
    // two passes: across under the bath, then close by, across whatever you are looking at
    const t = this.wt, W = this.whaleM; let a = null, d = null;
    if (here && !this.by && this.wt2 > 3.2) { const f = V(pl.dir.x, 0, pl.dir.z); if (f.lengthSq() < .01) f.set(0, 0, -1); f.normalize(); const r = V(-f.z, 0, f.x), c = V(0, pl.p.y + 1.2 - 7.8, -2.4); this.by = { a: c.clone().addScaledVector(f, 4.5).addScaledVector(r, 34).setY(c.y + 5), b: c.clone().addScaledVector(f, 6.4).addScaledVector(r, -34).setY(c.y - 6), t: 0, T: 16.5 }; }
    if (this.by) { const q = this.by; q.t += dt; const u = q.t / q.T; if (u < 1.3) { const at = (u) => { const p = q.a.clone().lerp(q.b, u); if (here) p.y = lerp(p.y, pl.eye.y + .35, Math.exp(-(((u - .46) / .17) ** 2)) * .85); return p; }; a = at(u); d = at(u + .015).sub(a).normalize(); this.wu.uB.value = -q.t * 1.2; if (here && u > .10 && !this.near) { this.near = 1; G.snd?.play('whale2', { room: this, at: () => W.position, gain: .75, ref: 8 }); } if (here && u > .62 && this.near === 1) { this.near = 2; G.snd?.play('whale3', { room: this, at: () => W.position, gain: .65, ref: 9 }); } } }
    else if (t >= 0 && t < 17) { const u = t / 17; const at = (u) => V(lerp(27, -29, u), -11.4 + .9 * Math.sin(u * Math.PI), lerp(-8.4, -11.4, u)); a = at(u); d = at(u + .01).sub(a).normalize(); this.wu.uB.value = -t * 1.25; }
    this.wu.uUp.value = this.by ? .10 : 4.2; if (a) { W.position.copy(a); W.rotation.set(-Math.asin(clamp(d.y, -1, 1)) * .8, Math.atan2(d.x, d.z), -.22 * Math.sin(G.time * .3)); } else W.position.set(0, -90, 0);
    if (this.who) { this.who.pose(this.whoAt, .7 + .3 * Math.sin(G.time * .2), -.2, { float: 1, dt }); this.who.g.visible = false; }
    if (this.swim0 && !here) this.swim0 = false;
  }
  mover(p, dt, k) {                                  // no floor. You go down whether you like it or not
    const f = V(0, 0, -1).applyQuaternion(p.q), r = V(1, 0, 0).applyQuaternion(p.q); const w = V().addScaledVector(f, -k.mz).addScaledVector(r, k.mx); if (w.lengthSq() > 1) w.normalize(); w.multiplyScalar(k.run ? 3.1 : 2.1); if (k.jump) w.y += 1; const t = (this.wt2 = (this.wt2 || 0) + dt); const sink = lerp(.75, 1.75, smooth(0, 9, t)); w.y -= sink; if (p.p.y > -2.6 && w.y > -.2) w.y = -.2;
    this.v.lerp(w, 1 - Math.exp(-dt * 1.9)); p.p.addScaledVector(this.v, dt); p.v.copy(this.v); const d = Math.hypot(p.p.x, p.p.z + 1.5), R = lerp(7.5, 4.4, smooth(-20, -31, p.p.y)); if (p.p.y > -1.7) { p.p.x = clamp(p.p.x, -.52, .52); p.p.z = clamp(p.p.z, -.10, .10); } else if (d > R) { p.p.x *= R / d; p.p.z = (p.p.z + 1.5) * R / d - 1.5; }
    p.speed = 0; p.bob = ease(p.bob, 0, 4, dt); p.ground = false; p.roll = ease(p.roll, -k.mx * .05 + .025 * Math.sin(t * .8), 2, dt); if (this.v.y > 0 && p.p.y > -1.8) this.v.y = 0;
  }
  leave(p) { p.roll = 0; }
  muffle() { return 2600; }
  beds(s, v) { const h = clamp(-v.eye.y / DEEP, 0, 1); s.bed('a_sea', .55); s.bed('padD', .15, { wet: 1 }); s.bed('padFsm', .22 * h, { wet: 1 }); }
  hum() { return { room: this, at: V(0, -DEEP - 1, -4), gain: .6, lp: 700, ref: 7, wet: 2 }; }
}
