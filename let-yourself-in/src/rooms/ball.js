// THE BALLROOM. The sea for a ceiling, and a mirror at the far end that takes a while.
// Light is slow in here (LIGHT metres a second), so your reflection is as old as the mirror is far. Walk up to it and it
// catches up with you. Then it goes on ahead.
import * as THREE from 'three';
import { Room, Door } from '../room.js';
import { Pack, capture } from '../assets.js';
import { effect, surface, NOISE } from '../mats.js';
import { Figure } from '../figure.js';
import { CAUSTIC, Sea } from './bath.js';
import { G } from '../g.js';
import { clamp, ease, smooth, lerp, wrap } from '../player.js';
const V = (...a) => new THREE.Vector3(...a);
const LIGHT = 4.4;

export class Ball extends Room {
  constructor() { super('ball'); this.look = { exposure: 1.0, min: .55, max: 1.7, bloom: .10, sat: 1.06, vig: .30 }; this.far = 130; this.sky.setRGB(.01, .05, .07); this.reset0(); }
  reset0() { this.hist = []; this.ht = 0; this.st = 'late'; this.sync = 0; this.doorA = 0; this.doorW = 0; this.ghostZ = 0; }
  async load() {
    const p = this.pack = await Pack.load('ball', this.light), E = this.E = p.head.extra, L = this.light.u; L.uLw0.value.set(1.45, 1.45, 1.45); L.uLw1.value.setScalar(3.4); L.uAmb.value = 2.3; const RZ = this.RZ = E.ZM * 2;
    // the mirrored half reads its reflections the right way round
    const mir = `if(P.z<${E.ZM.toFixed(1)}){ P.z=${RZ.toFixed(1)}-P.z; R.z=-R.z; } if(P.y<0.){ P.y=-P.y; R.y=-R.y; }`;
    const CC = `{ vec3 T,B; tbn(Ng,vW,vUv1,T,B); vec2 q=vec2(dot(N,T),dot(N,B)); vec3 W=vW; if(W.z<${E.ZM.toFixed(1)}) W.z=${RZ.toFixed(1)}-W.z; W.y=abs(W.y); vec2 cp=W.xz*.62+N.xz*W.y*.25+W.y*vec2(.21,.13); float k=caus(cp,uTime*.42); float dn=${''}clamp(abs(N.y)*.75+.35,0.,1.); irr = LMX(uLm0,uLmd0)*uLw0*(.62+1.55*k*dn) + LMX(uLm1,uLmd1)*uLw1; irr /= 1.+max(0.,dot(irr,vec3(.25,.45,.3))-.42)*1.7; }`;
    this.skin = { key: 's', code: { FHEAD: CAUSTIC, FIRR: CC, FENV: mir } };
    const half = () => { const g = p.mesh('static', { more: this.skin, skip: ['parquet'] }); return g; }; const A = half(), B = half(); B.scale.z = -1; B.position.z = RZ; this.scene.add(A, B);
    // and all of it again upside down under the floor, which is only mostly solid
    const ref = { ...this.skin, key: 'r', code: { ...this.skin.code, FOUT: 'c *= exp(vW.y*.22);' } }; const C = p.mesh('static', { more: ref, skip: ['parquet'] }), D = p.mesh('static', { more: ref, skip: ['parquet'] }); C.scale.y = -1; D.scale.set(1, -1, -1); D.position.z = RZ; this.scene.add(C, D);
    const fl = { ...this.skin, key: 'f', state: { transparent: true, depthWrite: true }, defines: { FADE: '1.' }, code: { ...this.skin.code, FOUT: `{ float f=.05+.80*pow(1.-nv,3.2); f*=1.-.55*smoothstep(.2,.65,rough); al = 1.-f; c -= spc*.85; }` } }; const F = p.mesh('static', { more: fl, only: ['parquet'] }), F2 = p.mesh('static', { more: fl, only: ['parquet'] }); F2.scale.z = -1; F2.position.z = RZ; this.fx.add(F, F2);
    const ch = () => { const g = p.mesh('chandelier', { more: { key: 'ch', emit: [0, 0, 0], code: { FENV: mir, FIRR: 'irr = vec3(.9,.62,.34)*.55 + textureLod(uEnv,N,5.).rgb*uEnvK*.6;', FOUT: '{ float lum=dot(alb,vec3(.33)); }' } } }); return g; }; for (const [sy, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const g = ch(); g.scale.set(1, sy, sz); g.position.z = sz < 0 ? RZ : 0; this.scene.add(g); }
    this.lights(E); this.chainTop(E); this.ceiling(E); this.glass(E); this.vest(E);
    const P = p.head.portals; this.gate('sea', { pos: [0, E.H, E.ZE], n: [0, -1, 0], up: [0, 0, -1], w: E.X * 2, h: E.ZE - E.ZM }); const zz = RZ - E.ZE; this.gate('dining', { pos: [0, 0, zz - 1.22], n: [0, 0, 1], w: .96, h: 2.1 });
    // walls: both halves, and the way through the glass
    this.seg(-E.X, E.ZE, E.X, E.ZE); this.seg(-E.X, zz, -.75, zz); this.seg(.75, zz, E.X, zz); this.seg(-E.X, zz, -E.X, E.ZE); this.seg(E.X, zz, E.X, E.ZE); this.seg(-E.X, E.ZM, -E.MW - .05, E.ZM); this.seg(E.MW + .05, E.ZM, E.X, E.ZM); this.pane = this.seg(-E.MW, E.ZM, E.MW, E.ZM); this.seg(-.75, zz, -.75, zz - 1.2); this.seg(.75, zz, .75, zz - 1.2); this.leafSeg = this.seg(-.75, zz - .1, .75, zz - .1); this.seg(-.75, zz - 1.2, -.48, zz - 1.2); this.seg(.48, zz - 1.2, .75, zz - 1.2);
    for (const c of p.head.col) { this.solids.push(c); this.solids.push({ ...c, z: RZ - c.z }); }
    this.scene.updateMatrixWorld(true); this.fx.updateMatrixWorld(true);
  }
  async after() { await capture(this, [0, 2.4, 1], [-this.E.X, 0, this.E.ZM], [this.E.X, this.E.H, this.E.ZE]); }
  lights(E) {                                       // small flames on the chandelier
    const n = 24, pos = []; const [, y0, y1] = this.pack.head.marks.chand; for (let i = 0; i < n; i++) { const o = i % 2, a = i / n * Math.PI * 2; pos.push([Math.cos(a) * (o ? 1.02 : .72), y0 + (o ? 1.02 : 1.42), Math.sin(a) * (o ? 1.02 : .72)]); }
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); const at = []; for (const [sy, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const p of pos) at.push(p[0], p[1] * sy, sz < 0 ? this.RZ - p[2] : p[2], sy); g.instanceCount = at.length / 4; g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
    const m = new THREE.Mesh(g, effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vs: 'in vec4 at; out float vK; void main(){ vec4 v=viewMatrix*vec4(at.xyz,1.); v.xy+=position.xy*.62; vW=at.xyz; vN=vec3(0.); vUv=uv; vK=at.w<0.?.22:1.; gl_Position=projectionMatrix*v; }', fs: 'in float vK; void main(){ CLIP float r=length(vUv-.5)*2.; float a=exp(-r*r*60.)*9.+exp(-r*8.)*.55*(1.-smoothstep(.7,1.,r)); o=vec4(vec3(1.,.70,.36)*a*vK*.8,1.); }' })); m.frustumCulled = false; this.fx.add(m); m.renderOrder = 4;
  }
  chainTop(E) {
    const [, , y1] = this.pack.head.marks.chand; const n = Math.ceil((E.H - y1) / .034) + 1, g = new THREE.SphereGeometry(.0125, 9, 7), M = new THREE.Matrix4(); const at = []; for (let i = 0; i < n; i++) for (const z of [0, this.RZ]) at.push([0, E.H - i * .034, z]); const m = new THREE.InstancedMesh(g, surface(this.light, { tint: [.8, .78, .7], rough: .2, metal: 1, inst: true }), at.length); at.forEach((p, i) => m.setMatrixAt(i, M.makeTranslation(...p))); m.frustumCulled = false; this.scene.add(m);
  }
  ceiling(E) {                                      // the bottom of the sea, seen from underneath. The mirrored half has to make do with a picture of it
    const mk = (z, real, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(E.X * 2, 24, 1, 1), effect(this.light, { transparent: real, depthWrite: !real, side: THREE.DoubleSide,
      fs: `${Sea.WATER} ${CAUSTIC} void main(){ CLIP vec2 p=vW.xz; if(p.y<-12.) p.y=-24.-p.y; vec2 g=vec2(vnoise(vec3(p*1.3,uTime*.5)),vnoise(vec3(p*1.3+9.,uTime*.5)))-.5; g+=.5*(vec2(vnoise(vec3(p*3.7,uTime*.8)),vnoise(vec3(p*3.7+5.,uTime*.8)))-.5); float k=caus(p*.62+g*.3,uTime*.42); vec3 V=normalize(uCam-vW); vec3 N=normalize(vec3(g.x*.9,-1.*sign(${y.toFixed(1)}),g.y*.9)); float nv=abs(dot(N,V)); float f=pow(1.-nv,2.2);
        vec3 sea=mix(vec3(.010,.10,.13),vec3(.05,.36,.40),smoothstep(-.35,.45,g.x+g.y))*(.5+.5*nv)+vec3(.30,.62,.62)*k*.55; float ray=exp(-dot(p-vec2(0.,7.),p-vec2(0.,7.))*.06); sea+=vec3(.25,.62,.62)*ray*(.35+.6*k); vec3 rf=textureLod(uEnv,reflect(-V,N),2.).rgb*uEnvK;
        ${real ? 'float a=clamp(.10+.62*f+k*.30,0.,.95); o=vec4(mix(vec3(.05,.22,.25)+vec3(.32,.62,.62)*k*1.1, rf*.8, f*.6), a);' : `o=vec4(mix(sea,rf*.7,f*.5)*${y < 0 ? 'exp(-7.*.22)' : '1.'},1.);`} }` })); m.rotation.x = Math.PI / 2; m.position.set(0, y, z); (real ? this.fx : this.scene).add(m); return m; };
    mk(0, true, E.H - .012); mk(this.RZ, false, E.H); mk(0, false, -E.H); mk(this.RZ, false, -E.H);
  }
  glass(E) {
    const m = this.glassM = new THREE.Mesh(new THREE.PlaneGeometry(E.MW * 2, E.MH), effect(this.light, { transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uRip: { value: 0 }, uAt: { value: V() } }, fs: `uniform float uRip; uniform vec3 uAt; void main(){ CLIP vec2 q=vUv*vec2(${(E.MW * 2).toFixed(2)},${E.MH.toFixed(2)}); vec2 e=min(q,vec2(${(E.MW * 2).toFixed(2)},${E.MH.toFixed(2)})-q); float ed=min(e.x,e.y); float spot=smoothstep(.66,.80,fbm(vec3(q*1.4,2.)))*.5+smoothstep(.25,.0,ed)*smoothstep(.45,.7,fbm(vec3(q*7.,5.)))*.8; float bev=smoothstep(.055,.050,ed)*.10+smoothstep(.006,.0,abs(ed-.052))*.35; float r=length(vW.xy-uAt.xy); float w=uRip*exp(-r*1.2)*(.5+.5*sin(r*16.-uTime*7.)); o=vec4(vec3(.20,.24,.23)*spot+vec3(.6,.8,.8)*(bev*.4+w*.5), clamp(spot*.42+bev+w*.5+.018,0.,1.)); }` })); m.position.set(0, .30 + E.MH / 2, E.ZM); this.fx.add(m); m.renderOrder = 3; this.gu = m.material.uniforms;
    // below the glass the wall is solid, up to a step of thirty centimetres: cover it with a stair
    const s = surface(this.light, { tint: [.80, .62, .34], rough: .32, metal: 1 }); for (const z of [E.ZM + .30, E.ZM - .30]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, .15, .62), s); b.position.set(0, .075, z); this.scene.add(b); }
  }
  vest(E) {                                         // a dark lobby behind the double doors, down to the size of an ordinary one
    const z0 = this.RZ - E.ZE, m = surface(this.light, { tint: [.16, .10, .07], rough: .5, two: true, code: { FENV: 'P.z=clamp(P.z,-11.,11.); P.x=clamp(P.x,-5.,5.);', FIRR: `irr *= .10+.55*smoothstep(${(z0 - 1.2).toFixed(2)},${z0.toFixed(2)},vW.z);` } }); const pl = (w, h, x, y, z, rx, ry) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.set(rx, ry, 0); this.scene.add(q); }; const d = 1.0, zc = z0 - .22 - d / 2, ze = z0 - .22 - d;
    pl(d, 2.55, -.75, 1.275, zc, 0, Math.PI / 2); pl(d, 2.55, .75, 1.275, zc, 0, -Math.PI / 2); pl(1.5, d, 0, 2.55, zc, Math.PI / 2, 0); pl(1.5, d + .5, 0, .002, zc + .2, -Math.PI / 2, 0); pl(.27, 2.55, -.615, 1.275, ze, 0, 0); pl(.27, 2.55, .615, 1.275, ze, 0, 0); pl(.96, .45, 0, 2.325, ze, 0, 0);
    const lf = (z, sz) => [1, -1].map((s) => { const g = new THREE.Group(); const l = this.pack.mesh('leaf', { more: { key: 'lf', code: { FENV: 'if(P.z<-12.){ P.z=-24.-P.z; R.z=-R.z; }' } } }); if (s < 0) l.scale.x = -1; g.add(l); g.position.set(-s * .748, .006, z); this.scene.add(g); return { g, s, sz }; }); this.leavesB = lf(this.RZ - E.ZE - .06, -1); this.leavesA = lf(E.ZE + .02, 1);
  }
  link() {
    this.mg = new THREE.Group(); this.mg.scale.z = -1; this.mg.position.z = this.RZ; this.scene.add(this.mg); const mk = (par) => { const f = new Figure(this, { add: false, glow: 1.5 }); par.add(f.g); f.visible = false; return f; }; this.it = mk(this.mg); this.fl = new THREE.Group(); this.fl.scale.set(1, -1, -1); this.fl.position.z = this.RZ; this.scene.add(this.fl); this.itF = mk(this.fl); this.me = null;
    this.it.onStep = (at) => { const g = this.it.g.position; G.snd?.step('parquet', { room: this, at: V(g.x, 0, this.RZ - g.z), gain: .42, ref: 3, rate: clamp(this.dop || 1, .5, 1.7) }); };
  }
  reset() { this.reset0(); this.it.visible = this.itF.visible = false; this.pane.off = false; this.leafSeg.off = false; }

  surface(p) { return 'parquet'; }
  floor(p) { const E = this.E, d = Math.abs(p.z - E.ZM); if (Math.abs(p.x) < 1.2 && d < .62) return .15; return 0; }
  enter(pl, by) { if (by === this.doors.sea) { this.reset0(); this.pane.off = false; this.leafSeg.off = false; this.falling = true; pl.v.set(0, -1.6, 0); pl.ground = false; pl.roll = 0; G.snd?.play('splash', { room: this, at: V(pl.p.x, this.E.H, pl.p.z), gain: .55, rate: .8 }); } }
  get g() { return this.falling ? 3.4 : 12.5; } set g(x) { /* fixed */ }
  get drag() { return this.falling ? 1.15 : 0; } set drag(x) { /* fixed */ }

  tick(dt, v) {
    const pl = G.player, here = v.here, E = this.E; if (here && pl.ground) this.falling = false; if (!here) { this.leaves(dt); return; }
    this.ht += dt; const H = this.hist; H.push([this.ht, pl.p.x, pl.p.y, pl.p.z, pl.yaw, pl.pitch, pl.speed, pl.phase, pl.crouch, pl.ground ? 0 : 1]); while (H.length > 2200) H.shift();
    const it = this.it, f = this.itF, e = pl.eye; const show = (a, o) => { it.pose(V(a[1], a[2], a[3]), a[4], a[5], o); f.pose(V(a[1], a[2], a[3]), a[4], a[5], { ...o, dt: 0 }); it.visible = f.visible = true; };
    if (this.st !== 'ahead' && this.st !== 'gone') {
      // light left you then, went to the glass and has only now come back
      let i = H.length - 1; const far = (a) => Math.hypot(a[1] - e.x, a[2] + 1.6 - e.y, this.RZ - a[3] - e.z) / LIGHT; while (i > 0 && this.ht - H[i][0] < far(H[i])) i--; const late = this.ht - H[i][0] < far(H[i]) - .05;
      if (late) { it.visible = f.visible = false; it.first = f.first = true; } else { const a = H[i], b = H[Math.min(H.length - 1, i + 1)]; const wasI = this.lastI ?? a[0]; this.dop = ease(this.dop || 1, clamp((a[0] - wasI) / Math.max(dt, .001), .2, 3), 6, dt); this.lastI = a[0]; show(a, { phase: a[7], speed: a[6], crouch: a[8], float: a[9] * .8, dt, stepped: true }); }
      const lag = this.ht - H[i][0], close = pl.p.z - E.ZM; if (!late && lag < .62 && close < 1.6) { this.sync += dt; } else this.sync = Math.max(0, this.sync - dt * .5); if (this.sync > 1.5 && this.st === 'late') { this.st = 'same'; this.sync2 = 0; G.snd?.play('blink', { room: this, at: V(pl.p.x, 1.5, E.ZM), gain: .3 }); it.blink = f.blink = 1; }
      if (this.st === 'same') { this.sync2 += dt; if (this.sync2 > 2.1) { this.st = 'ahead'; this.pose = H[i].slice(); this.at = 0; } }
    } else if (this.st === 'ahead') {
      // it has somewhere to be
      this.at += dt; const a = this.pose; const goal = Math.abs(a[1]) > .25 && a[3] < 8.5 ? V(lerp(a[1], 0, .7), 0, Math.max(a[3] + 2, 0)) : V(0, 0, 13.4); const want = Math.atan2(-(goal.x - a[1]), -(goal.z - a[3])); const tilt = this.at < 1.1; if (tilt) { a[5] = ease(a[5], .0, 5, dt); it.head.rotation.z = f.head.rotation.z = ease(it.head.rotation.z, .24, 5, dt); show(a, { speed: 0, dt }); }
      else { it.head.rotation.z = f.head.rotation.z = ease(it.head.rotation.z, 0, 5, dt); a[4] = a[4] + wrap(want - a[4]) * (1 - Math.exp(-dt * 3.2)); const go = Math.max(0, Math.cos(wrap(want - a[4]))) ** 2, sp = 1.75 * smooth(1.1, 2.2, this.at) * go; a[1] += -Math.sin(a[4]) * sp * dt; a[3] += -Math.cos(a[4]) * sp * dt; a[5] = ease(a[5], 0, 3, dt); show(a, { speed: sp, dt }); if (a[3] > -10.2) this.pane.off = true; if (a[3] > 8.2 && G.rooms.dining?.ready) this.doorW = 1.75; if (a[3] > 12.9) { this.st = 'gone'; it.visible = f.visible = false; } }
      this.lead = V(a[1], 1.6, this.RZ - a[3]);
    } else { it.visible = f.visible = false; if (G.rooms.dining?.ready) this.doorW = 1.75; this.lead = V(0, 1.5, this.RZ - E.ZE - 1.4); }
    this.gu.uRip.value = ease(this.gu.uRip.value, Math.abs(pl.p.z - E.ZM) < .5 && this.pane.off ? 1 : 0, 4, dt); this.gu.uAt.value.copy(e); this.leaves(dt);
  }
  leaves(dt) { const o = this.doorA; this.doorA = ease(o, this.doorW, 2.6, dt); if (o < .02 && this.doorA >= .02) G.snd?.play('open2', { room: this, at: V(0, 1.2, this.RZ - this.E.ZE), gain: .9, ref: 4, rate: .8 }); for (const l of this.leavesB) l.g.rotation.y = l.s * this.doorA; this.leafSeg.off = this.doorA > .7; const d = this.doors.dining; d.open = this.doorA > .02 && !!d.to; if (d.to) d.to.open = d.open; }
  beds(s, v) { s.bed('a_sea', .30, { lp: 900 }); s.bed('a_room', .8); s.bed('padFsm', .13, { wet: 1.4 }); s.bed('padA', .07, { wet: 1.4 }); }
  hum() { return this.st === 'ahead' || this.st === 'gone' ? { room: this, at: () => this.lead || V(0, 1.5, -35), gain: .7, ref: 4, wet: 2 } : { room: this, at: V(0, 1.5, this.E.ZM - 3), gain: .34, lp: 1100, ref: 4, wet: 2.4 }; }
}
