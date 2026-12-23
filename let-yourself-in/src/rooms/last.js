// THE LAST ROOM. It lives inside the house in the yard, and what is outside its windows is whoever is playing.
import * as THREE from 'three';
import { Room } from '../room.js';
import { Pack, capture } from '../assets.js';
import { effect, surface, NOISE } from '../mats.js';
import { Figure } from '../figure.js';
import { G, Beats, KNOCK, BITS } from '../g.js';
import { clamp, ease, smooth, lerp, wrap } from '../player.js';
const V = (...a) => new THREE.Vector3(...a), PI = Math.PI;

// ---------------------------------------------------------------- the desk: ordinary size, which from in here is twelve times too big
export class Desk extends Room {
  constructor() { super('desk'); this.sky.setRGB(1.0, 1.02, 1.05); this.far = 40; }
  async load() {
    const p = this.pack = await Pack.load('last', this.light), E = this.E = p.head.extra, L = this.light.u; L.uLw0.value.setScalar(1.15); this.scene.add(p.mesh('static')); for (const n of ['eyeL', 'eyeR', 'pane', 'mouth']) { const g = this.gate(n, p.head.portals[n]); g.look = true; g.open = false; }
    // the screen
    this.su = { t: { value: null }, uK: { value: 1 }, uE: { value: 1 } }; const s = p.mesh('screen'); this.screen = s.children[0]; this.screen.material = effect(this.light, { uniforms: this.su, fs: 'uniform sampler2D t; uniform float uK, uE; void main(){ CLIP vec3 c=texture(t,vUv).rgb*uE; c=1.-exp(-c*1.25); c=pow(c,vec3(1.12)); vec3 V=normalize(uCam-vW); o=vec4(c*1.75*uK*(.75+.25*V.z)+vec3(.006,.007,.009),1.); }' }); this.scene.add(s);
    // hands, keys, mouse
    const tilt = E.ktilt; this.hands = new THREE.Group(); this.scene.add(this.hands); const KEYL = 'vec3(-.745,.52,.42)';
    const lit = (wrap) => `irr=textureLod(uEnv,N,5.).rgb*uEnvK*.62; { float d=dot(N,${KEYL}); irr+=vec3(1.,.985,.95)*.62*max(0.,(d+${wrap})/(1.+${wrap})); }`;
    const mk = (side, at) => { const u = { uPv: { value: E['hand' + side].map((q) => V(...q)) }, uAn: { value: Array.from({ length: 5 }, () => V()) } }; const m = p.mesh('hand' + side, { more: { key: 'h' + side, uniforms: u, code: {
      VHEAD: 'in vec3 fg; uniform vec3 uPv[5]; uniform vec3 uAn[5]; out vec3 vFg; out vec3 vL;', VLOCAL: '{ vFg=fg; vL=p; if(fg.x>-.5){ int i=int(fg.x+.5); vec3 c=uPv[i]; float a=uAn[i].x*fg.y, b=uAn[i].y*fg.y; float s=sin(a), k=cos(a); vec3 q=p-c; q=vec3(q.x,q.y*k-q.z*s,q.y*s+q.z*k); n=vec3(n.x,n.y*k-n.z*s,n.y*s+n.z*k); s=sin(b); k=cos(b); q=vec3(q.x*k+q.z*s,q.y,-q.x*s+q.z*k); n=vec3(n.x*k+n.z*s,n.y,-n.x*s+n.z*k); p=c+q; p.z+=uAn[i].z*fg.y*fg.y; } }',
      FHEAD: NOISE + 'in vec3 vFg; in vec3 vL;', FSURF: (side === 'L' ? '' : '') + `if(uSpec<.55&&uRough>.5&&uRough<.53){ float n=fbm(vL*170.), m=fbm(vL*46.+3.); alb=mix(vec3(.70,.455,.355),vec3(.80,.585,.485),m); float jt=vFg.z; alb=mix(alb,vec3(.80,.40,.31),clamp(jt*.30*step(.2,vFg.y)+.20*smoothstep(.55,.75,m),0.,.5)); alb*=.95+.10*n; rough=.50+.16*(n-.5); vec3 q=vL*vec3(1400.,900.,1400.); float g0=vnoise(q); vec3 g=vec3(vnoise(q+vec3(.6,0.,0.))-g0,vnoise(q+vec3(0.,.6,0.))-g0,vnoise(q+vec3(0.,0.,.6))-g0); float near=1.-smoothstep(.15,.7,length(uCam-vW)); N=normalize(N-g*.17*near); }`,
      FIRR: `${lit('.42')} if(uRough>.5&&uRough<.53){ float d=dot(N,${KEYL}); irr+=vec3(.42,.085,.035)*exp(-pow((d+.10)*3.4,2.))*.42; irr*=mix(vec3(1.),vec3(1.06,.98,.95),.6); }` } } }); m.position.set(...at); m.children.forEach((q) => { q.frustumCulled = false; }); this.hands.add(m); return { g: m, a: u.uAn.value, d: [0, 0, 0, 0, 0], at }; };
    this.L = mk('L', E.HL); this.Rh = mk('R', E.HR); this.keys = {}; for (const k in E.keys) { const g = p.mesh('k_' + k, { more: { key: 'k', code: { FIRR: lit('.1') } } }); g.position.set(...E.keys[k]); g.rotation.x = tilt; this.scene.add(g); this.keys[k] = { g, d: 0, y: E.keys[k][1] }; }
    this.mouse = p.mesh('mouse', { more: { key: 'k', code: { FIRR: lit('.1') } } }); this.mouse.position.set(...E.mousep); this.scene.add(this.mouse); this.m = { x: 0, y: 0 }; this.face(p); this.note(p); this.letters();
    // soft shadow under each hand, there being no baked one
    const sh = (w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), effect(this.light, { transparent: true, depthWrite: false, fs: 'void main(){ CLIP vec2 q=vUv*2.-1.; float r=dot(q,q); o=vec4(vec3(.05,.05,.06),.62*smoothstep(1.,.05,r)); }' })); m.rotation.x = -PI / 2; this.fx.add(m); return m; }; this.shL = sh(.16, .24); this.shR = sh(.15, .24); this.scene.updateMatrixWorld(true); this.fx.updateMatrixWorld(true);
  }
  async after() { this.hands.visible = false; await capture(this, [0, .30, .30], [-1.75, 0, -.4], [1.75, 1.5, 1.3]); this.hands.visible = true; this.light.u.uEnvK.value = 1.1; }
  face(p) { const c = this.fc = document.createElement('canvas'); c.width = 512; c.height = 140; const t = this.ft = new THREE.CanvasTexture(c); t.flipY = true; const m = p.mesh('face').children[0]; m.material = effect(this.light, { uniforms: { t: { value: t } }, fs: 'uniform sampler2D t; void main(){ CLIP vec3 c=texture(t,vUv).rgb; o=vec4(c*c*vec3(2.6,2.7,2.5)+.012,1.); }' }); this.scene.add(m); this.clock(true); }
  // it says what time it is where you are
  clock(force) { const d = new Date(), h = d.getHours(), m = d.getMinutes(), k = h * 60 + m + (d.getSeconds() % 2 ? .5 : 0); if (k === this.ck && !force) return; this.ck = k; const x = this.fc.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 140); const seg = (n, px) => { const S = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'][n], w = 58, H = 50, t = 11, y = 14; const bar = (a, b, ww, hh, on) => { x.fillStyle = on ? '#fff' : '#101010'; x.beginPath(); if (ww > hh) { x.moveTo(a, b); x.lineTo(a + t / 2, b - t / 2); x.lineTo(a + ww - t / 2, b - t / 2); x.lineTo(a + ww, b); x.lineTo(a + ww - t / 2, b + t / 2); x.lineTo(a + t / 2, b + t / 2); } else { x.moveTo(a, b); x.lineTo(a + t / 2, b + t / 2); x.lineTo(a + t / 2, b + hh - t / 2); x.lineTo(a, b + hh); x.lineTo(a - t / 2, b + hh - t / 2); x.lineTo(a - t / 2, b + t / 2); } x.fill(); }; const g = 3; bar(px + g, y, w - 2 * g, t, S[0] > 0); bar(px, y + g, t, H - 2 * g, S[1] > 0); bar(px + w, y + g, t, H - 2 * g, S[2] > 0); bar(px + g, y + H, w - 2 * g, t, S[3] > 0); bar(px, y + H + g, t, H - 2 * g, S[4] > 0); bar(px + w, y + H + g, t, H - 2 * g, S[5] > 0); bar(px + g, y + 2 * H, w - 2 * g, t, S[6] > 0); }; if (h >= 10) seg(Math.floor(h / 10), 44); seg(h % 10, 134); if (k % 1 === 0) { x.fillStyle = '#fff'; x.fillRect(238, 40, 13, 13); x.fillRect(238, 86, 13, 13); } seg(Math.floor(m / 10), 290); seg(m % 10, 380); this.ft.needsUpdate = true; }
  letters() { const c = document.createElement('canvas'); c.width = 768; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 768, 256); x.fillStyle = '#fff'; x.font = '500 40px system-ui, "Segoe UI", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; [..."`1234567890-=qwertyuiop[]\\asdfghjkl;'zxcvbnm,./"].forEach((q, i) => x.fillText(q.toUpperCase(), (i % 12) * 64 + 26, Math.floor(i / 12) * 64 + 30)); const t = new THREE.CanvasTexture(c); t.flipY = true; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; const m = effect(this.light, { uniforms: { t: { value: t } }, fs: 'uniform sampler2D t; void main(){ CLIP float a=texture(t,vUv).r; if(a<.25) discard; o=vec4(vec3(.62,.63,.65)*a,1.); }' }); m.polygonOffset = true; m.polygonOffsetFactor = -1; this.scene.traverse((o) => { if (o.isMesh && o.name === 'legend') o.material = m; }); }
  note(p) { const m = p.mesh('note').children[0]; const t = G.rooms.yard?.note?.material.uniforms.t; if (t) m.material = effect(this.light, { uniforms: { t }, side: THREE.DoubleSide, fs: 'uniform sampler2D t; void main(){ CLIP vec3 c=texture(t,vec2(vUv.x,1.-vUv.y)).rgb; o=vec4(c*textureLod(uEnv,vec3(0.,1.,0.),5.).rgb*uEnvK*.95,1.); }' }); this.scene.add(m); }

  tick(dt) {
    this.clock(); const c = G.ctl, k = c.k, T = G.time, on = !G.watching, H = this.hands; H.visible = on; this.shL.visible = this.shR.visible = on; const P = { a: k.has('KeyA') || k.has('ArrowLeft'), d: k.has('KeyD') || k.has('ArrowRight'), w: k.has('KeyW') || k.has('ArrowUp'), s: k.has('KeyS') || k.has('ArrowDown'), lsh: k.has('ShiftLeft') || k.has('ShiftRight'), sp: k.has('Space'), e: k.has('KeyE') }; if (!on) for (const q in P) P[q] = false;
    for (const q in P) { const K = this.keys[q]; if (!K) continue; if (P[q] && !K.on && G.player.room === G.rooms.yard) G.snd?.play('click', { room: G.rooms.yard, at: V(1.3, 1.3, 2.6), gain: .55, rate: .42 + Math.random() * .05, ref: 2, wet: 1.4 }); K.on = P[q]; K.d = ease(K.d, P[q] ? 1 : 0, 38, dt); K.g.position.y = K.y - K.d * .0027; }
    // little finger, ring, middle, index, thumb
    const L = this.L, w = [P.lsh, P.a, P.w || P.s, P.d || P.e, P.sp]; for (let i = 0; i < 5; i++) { L.d[i] = ease(L.d[i], w[i] ? 1 : 0, 30, dt); const id = Math.sin(T * (.8 + i * .13) + i * 2) * .010; L.a[i].x = -L.d[i] * (i === 4 ? .06 : .042) + id * .6; L.a[i].y = id * .5; } const back = this.bk = ease(this.bk || 0, P.s ? 1 : 0, 20, dt); L.a[2].x += back * .02; L.a[2].z = back * .0185; L.g.position.set(L.at[0] + Math.sin(T * .5) * .0006, L.at[1] + Math.sin(T * 1.35) * .0009, L.at[2] + Math.cos(T * .43) * .0007); L.g.rotation.z = Math.sin(T * .7) * .008;
    // the mouse goes where yours goes, and when it runs out of mat it is picked up and put back
    const m = this.m; if (on) { m.x += c.hx * .00016; m.y += c.hy * .00016; } c.hx = c.hy = 0; const r = Math.hypot(m.x, m.y); if (r > .075) m.lift = 1; if (m.lift) { m.x = ease(m.x, 0, 11, dt); m.y = ease(m.y, 0, 11, dt); if (Math.hypot(m.x, m.y) < .008) m.lift = 0; } else { m.x = ease(m.x, 0, .25, dt); m.y = ease(m.y, 0, .25, dt); } m.h = ease(m.h || 0, m.lift ? 1 : 0, 14, dt); m.sx = ease(m.sx || 0, m.x, 30, dt); m.sy = ease(m.sy || 0, m.y, 30, dt);
    const E = this.E, R = this.Rh; this.mouse.position.set(E.mousep[0] + m.sx, E.mousep[1] + m.h * .006, E.mousep[2] + m.sy); this.mouse.rotation.y = -m.sx * 1.4; R.g.position.set(R.at[0] + m.sx, R.at[1] + m.h * .007 + Math.sin(T * 1.35 + 1) * .0005, R.at[2] + m.sy); R.g.rotation.y = -m.sx * 1.4; const cl = on && c.btn ? 1 : 0; if (cl && !this.cl && G.player.room === G.rooms.yard) G.snd?.play('click', { room: G.rooms.yard, at: V(-1.3, 1.3, 2.6), gain: .5, rate: .62, ref: 2, wet: 1.4 }); this.cl = cl; R.d[3] = ease(R.d[3], cl, 34, dt); for (let i = 0; i < 5; i++) { R.a[i].x = -R.d[i] * .038 + Math.sin(T * (.7 + i * .17) + i) * .005; R.a[i].y = Math.sin(T * (.5 + i * .11) + i * 2) * .003; }
    this.shL.position.set(L.g.position.x, .0165, L.g.position.z + .03); this.shR.position.set(R.g.position.x, .0035, R.g.position.z + .03); this.scene.updateMatrixWorld(true); this.fx.updateMatrixWorld(true);
  }
}

// ---------------------------------------------------------------- the room
const N = 3;
export class Last {
  constructor(yard) { this.y = yard; this.level = 0; this.clear(); }
  clear() { this.inside = false; this.seated = false; this.st = 'out'; this.t = 0; this.adapt = 0; this.shake = [0, 0, 0, 0]; this.open = 0; this.wantOpen = 0; this.g = null; this.nextBlink = 5; this.white = 0; this.st2 = 0; }
  async load() {}
  reset() { this.clear(); this.doors(false); const y = this.y; if (y.look0) { Object.assign(y.look, y.look0); delete y.look.black; } this.k0 = null; this.answered = false; this.lv = 3; this.u = -1; this.said = false; if (this.tone) { this.tone.end(); this.tone = null; } y.inner.u.uLw0.value.setScalar(.8); y.inner.u.uLw1.value.setScalar(1); y.inner.u.uEnvK.value = .35; for (const g of this.hidden || []) g.visible = true; this.hidden = null; if (this.guest) this.guest.visible = false; y.lidWant = y.lid = 0; G.player.free = true; G.player.zoom = 0; }
  link() {                                          // once the desk is there
    const Y = this.y, D = G.rooms.desk, H = Y.H; if (!D || this.gates) return; const z = H.HZ - .015; const mk = (n, x, y0, w, h) => { const g = Y.gate(n, { pos: [x, y0, z], n: [0, 0, -1], up: [0, 1, 0], w, h }); g.look = true; g.open = false; g.to = D.doors[n]; g.link(); D.doors[n].to = g; D.doors[n].link(); return g; };
    this.gates = { eyeL: mk('eyeL', -H.WX, H.WY0, H.WW, H.WY1 - H.WY0), eyeR: mk('eyeR', H.WX, H.WY0, H.WW, H.WY1 - H.WY0), pane: mk('pane', 0, H.PANE[2], H.PANE[1] - H.PANE[0], H.PANE[3] - H.PANE[2]), mouth: mk('mouth', 0, H.Y0, .96, 2.1) };
    const o = { type: THREE.HalfFloatType, depthBuffer: true, stencilBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; this.rt = [null, new THREE.WebGLRenderTarget(1440, 810, o), new THREE.WebGLRenderTarget(960, 540, o), new THREE.WebGLRenderTarget(512, 288, o), new THREE.WebGLRenderTarget(512, 288, o)];
    this.guest = new Figure({ light: Y.inner, scene: Y.scene }, { glow: 1.5 }); this.guest.visible = false; Y.things.push({ at: V(0, .85, -1.0), r: .75, reach: 2.6, on: () => this.st === 'in' && this.adapt > .25, use: () => this.sit() });
  }
  doors(on) { if (!this.gates) return; const G_ = this.gates; G_.eyeL.open = G_.eyeR.open = on; G_.pane.open = on && this.open < .01; G_.mouth.open = on && this.open >= .01; }
  // someone has come in and the door has shut behind them
  settle() { this.inside = true; this.st = 'in'; this.t = 0; this.adapt = 0; const Y = this.y; Y.want2 = 0; Y.leafSeg.off = false; }
  black_() { const Y = this.y; if (this.hidden) return; this.hidden = []; const keep = new Set([Y.inside, Y.leaf2, ...Y.blinds, this.guest?.g, Y.me.g]); for (const c of Y.scene.children) if (c.visible && !keep.has(c) && !(c.isGroup && c === this.stat)) { if (c.name === 'static') continue; this.hidden.push(c); c.visible = false; } this.doors(true); const nd = G.rooms.dark?.nd; if (nd) { nd.want = 0; nd.set(0); nd.ga.visible = true; } }
  sit() { if (this.st !== 'in') return; this.st = 'sit'; this.t = 0; this.seated = true; const p = G.player; p.free = false; this.s0 = { x: p.p.x, y: p.p.y, z: p.p.z }; G.snd?.step('carpet', { gain: .5, rate: .7 }); G.snd?.hush(60); }

  before(cam, depth) { }
  knockAt(k) {                                      // 3 is furthest in, 0 is this room's own door
    const s = G.snd, Y = this.y, at = k ? V(0, 1.5, 8.5) : V(0, 1.6, Y.H.HZ), set = [{ gain: 1.25, rate: 1 }, { gain: .42, rate: 1.25, lp: 3200 }, { gain: .22, rate: 1.7, lp: 5200 }, { gain: .12, rate: 2.4, lp: 8000 }][k]; KNOCK.forEach((t) => setTimeout(() => { if (this.st === 'out') return; s?.knock({ room: Y, at, ref: k ? 5 : 2.4, ...set }); this.shake[k] = 1; }, t * 1000));
  }
  answer() { if (this.answered) return; this.answered = true; const s = G.snd, Y = this.y; BITS.forEach((t) => setTimeout(() => { s?.knock({ gain: .8, rate: .8, inside: true }); G.player.nod = .8; }, t * 1000)); this.at = this.t; }

  tick(dt, v) {
    const Y = this.y, p = G.player, H = Y.H; if (!v.here) return; const inY = Y.phase === 2; if (this.st === 'out') { if (inY && this.gates && p.size < 1.05 && Math.abs(p.p.x) < H.IX && p.p.z < H.IZ - .55 && p.p.z > -H.IZ) this.settle(); else return; }
    this.t += dt; const s = G.snd, look = Y.look0 ||= { ...Y.look }; for (let i = 0; i < 4; i++) this.shake[i] = ease(this.shake[i], 0, 13, dt);
    if (!this.hidden && Y.open2 < .02 && this.t > .5) this.black_();
    // eyes get used to it
    const sees = this.hidden ? 1 : 0; this.adapt = Math.min(1, this.adapt + dt * sees / (this.st === 'in' ? 8.5 : 5)); const a = this.adapt, k = smooth(.12, 1, a); const I = Y.inner.u; I.uLw0.value.setScalar(lerp(.8, 0, smooth(0, .9, this.t))); I.uLw1.value.setScalar(lerp(1, 1.7, smooth(0, 1.5, this.t))); I.uEnvK.value = .25;
    Object.assign(Y.look, { auto: 0, exposure: Math.exp(lerp(Math.log(15), Math.log(.66), k)), bloom: lerp(.42, .085, k), vig: .42, grain: .035 });
    // it blinks, from the inside
    this.nextBlink -= dt; if (this.st !== 'shut' && this.st !== 'dark' && this.hidden) { if (this.nextBlink < 0 && a > .3) { this.nextBlink = 4.5 + Math.random() * 5; Y.lidWant = 1; setTimeout(() => { if (this.st !== 'shut' && this.st !== 'dark') Y.lidWant = 0; }, 95); s?.play('blink', { gain: .30, rate: .7 }); } }
    const D = G.rooms.desk; if (this.hidden) D?.tick(dt);
    if (this.st === 'in' && this.hidden && this.t > 75) this.sit();
    if (this.st === 'sit') this.seatedTick(dt);
    if (this.st === 'shut' || this.st === 'dark') this.end(dt);
  }
  seatedTick(dt) {
    const p = G.player, Y = this.y, H = Y.H, t = this.t, s = G.snd; const c = smooth(0, 1.5, t); p.p.x = lerp(this.s0.x, 0, c); p.p.z = lerp(this.s0.z, -.86, c); p.p.y = lerp(this.s0.y, H.Y0 - .40, c); p.speed = 0; p.bob = ease(p.bob, 0, 5, dt); p.v.set(0, 0, 0);
    if (t < 1.6) { const w = wrap(PI - p.yaw); p.yaw = wrap(p.yaw + w * (1 - Math.exp(-3.4 * dt))); p.pitch = ease(p.pitch, .0, 3.4, dt); } else { const off = clamp(wrap(p.yaw - PI), -.95, .95); p.yaw = wrap(PI + off); p.pitch = clamp(p.pitch, -.6, .5); }
    const B = 2.6, step = 2.0; if (this.k0 == null) this.k0 = 3; if (this.k0 >= 0 && t > B + (3 - this.k0) * step + (this.k0 === 0 ? .5 : 0)) { this.knockAt(this.k0); this.k0--; } const kt = B + 3 * step + .5 + KNOCK[4];
    if (t > kt + .7 && !this.answered && (G.ctl.used || G.ctl.btn && !G.watching)) this.answer(); if (t > kt + 2.3 && !this.answered) this.answer();
    if (this.answered) {
      const q = t - this.at; if (q > 1.5 && this.wantOpen === 0) { this.wantOpen = 1.62; this.doorsWill = true; s?.play('open', { room: Y, at: V(0, 1.4, H.HZ), gain: 1, rate: .85 }); if (s?.on) this.tone = s.endless(); }
      this.open = ease(this.open, this.wantOpen, 1.25, dt); this.doors(true); if (this.tone) { this.tp = (this.tp || 0) + dt * .11; this.tone.set(this.tp, .085 * smooth(1.5, 7, q)); }
      // somebody lets themself in. They have a long way to come
      const T0 = 4.2, per = [6.4, 2.6, 2.1, 1.9]; let u = q - T0, lv = 3; while (lv > 0 && u > per[lv]) { u -= per[lv]; lv--; } this.lv = lv; this.u = u < 0 ? -1 : Math.min(1, u / per[lv]); if (this.u >= 0 && this.wl !== lv) { this.wl = lv; this.sn = 0; }
      if (this.u >= 0) { const n = Math.floor(this.u * (lv ? 6 : 6)); if (n !== this.sn && this.u < .98) { this.sn = n; s?.step('wood', { room: Y, at: lv ? V(0, 1, 7) : V(0, .2, lerp(2.3, .4, this.u)), gain: [.75, .30, .16, .08][lv], rate: [.9, 1.2, 1.5, 1.9][lv], ref: 2.5 }); } }
      G.player.kickTo2 = lv === 0 && this.u > .74 ? -36 * smooth(.74, 1, this.u) : 0; p.zoom = ease(p.zoom || 0, G.player.kickTo2, 2.2, dt); if (lv === 0 && this.u > .70) { const w = wrap(PI - p.yaw); p.yaw = wrap(p.yaw + w * (1 - Math.exp(-2.4 * dt))); p.pitch = ease(p.pitch, .0, 2.4, dt); } this.gl = lv === 0 && u > per[0] + 2.1 ? 1 : 0; if (lv === 0 && u > per[0] + 2.75) { this.st = 'shut'; this.t = 0; Y.lidWant = 1; this.shut0 = true; s?.play('blink', { gain: .5, rate: .55 }); }
    }
  }
  // which way the one at level k stands, and how far that level's door is open
  stage(k) {
    const Y = this.y, H = Y.H; const j = this.shake[k]; Y.leaf2.rotation.y = PI - this.open - j * .010 * Math.sin(G.time * 120 + k); Y.leaf2.position.z = H.HZ - .074 - j * .004 * Math.abs(Math.sin(G.time * 90)); Y.leaf2.updateMatrixWorld(true);
    const g = this.guest; if (!g) return; const on = this.st === 'sit' && this.u >= 0 && this.lv === k; g.visible = on; if (on) { const u = this.u, c = smooth(.72, 1, u), z = lerp(2.66, .86, smooth(0, .74, u) * .6 + clamp(u / .74, 0, 1) * .4) - .20 * c, sp = u < .72 ? 1.05 : 0, lean = .748 * c; g.u.uSit.value = 1.18; g.pose(V(.108 * smooth(.1, .74, u), H.Y0, z), 0, lerp(-.06, 0, c), { phase: (2.7 - z) / .74 * PI, speed: sp, dt: G.dt, lean, lid: this.gl || 0 }); this.near_ = c; } }
  shadows(gfx) {                                    // the picture on the screen is this picture, and the picture on the screen in that
    if (!this.hidden || !this.gates) return; const Y = this.y, D = G.rooms.desk, cam = G.player.cam, su = D.su; const was = Y.me.g.visible; Y.me.g.visible = false; const gl = this.glass0 ||= Y.fx.children.filter((m) => m.visible); for (const m of gl) m.visible = Y.glass.includes(m);
    su.uE.value = Y.look.exposure * .92; const c = this.c2 ||= cam.clone(); c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; c.matrixWorld.copy(cam.matrixWorld); c.matrixWorldInverse.copy(cam.matrixWorldInverse); c.fov = cam.fov; c.near = cam.near; c.far = cam.far; c.aspect = 16 / 9; c.updateProjectionMatrix();
    const R = this.rt, sw = R[4]; su.t.value = sw.texture; this.stage(3); gfx.world(Y, c, R[3]); R[4] = R[3]; R[3] = sw; su.t.value = R[4].texture; this.stage(2); gfx.world(Y, c, R[2]); su.t.value = R[2].texture; this.stage(1); gfx.world(Y, c, R[1]); su.t.value = R[1].texture; this.stage(0); Y.me.g.visible = was;
  }
  end(dt) {
    const t = this.t, Y = this.y, s = G.snd, l = Y.look; if (this.tone) { this.tone.set(this.tp, 0); this.tone.end(); this.tone = null; }
    l.black = smooth(.02, .10, t); if (this.st === 'shut' && t > .3) { this.st = 'dark'; this.t = 0; G.ending = { t: 0 }; s && (s.duck = 1); if (this.guest) this.guest.visible = false; this.k5 = false; }
    if (this.st === 'dark') { l.black = 1; const q = this.t; if (q > 3.1 && !this.k5) { this.k5 = true; const f = G.player.dir, at = () => _b.copy(G.player.eye).addScaledVector(G.player.dir, -1.15).add(_r.set(.38, .25, 0)); KNOCK.forEach((x) => setTimeout(() => s?.knock({ at, gain: .74, raw: true, wet: 0, ref: 1.2 }), x * 1000)); } G.ending.t = q; if (q > 3.1 + KNOCK[4] + 2.4 && !this.said) { this.said = true; G.write?.(); } if (q > 18.5) this.again(); }
  }
  again() { this.said = false; const p = G.player, Y = this.y; this.k0 = null; this.answered = false; this.at = 0; this.lv = 3; this.u = -1; Object.assign(Y.look, Y.look0 || {}); delete Y.look.black; G.fade = 1; Y.again(); G.loop++; G.ending = null; p.free = true; p.size = 1; p.crouch = 0; p.zoom = 0; p.put(Y, 0, 0, 10.2, 0, 0); G.restart?.(); }
  beds(s, v) { if (!this.inside) return; const d = this.st === 'dark' || this.st === 'shut'; if (d) return; s.bed('a_inside', .5); s.bed('a_clock', .09 * this.adapt, { rate: .6, lp: 1400 }); }
}
const _b = V(), _r = V();
