// THE DRUM. A round court, sixty-six balconies high, five rows of desks to a balcony, everybody facing in. The lantern hangs in the
// middle of it with somebody walking round and round inside. You come back to it all the way up: the first look (tier 16), the bridge
// (tier 20), the floor and the escalator, the ring (tier 24), and the walk out to the lantern.
import * as THREE from 'three';
import { Place } from '../place.js';
import { surface, effect } from '../mats.js';
import { Pack } from '../assets.js';
import { Herd, Crowd, crowdQ, cardFaces } from '../crowd.js';
import { clip } from '../clips.js';
import { clamp, lerp, smooth, ease, wrap } from '../player.js';
import { Spiral } from './spiral.js';
import { Upstairs } from './upstairs.js';
import { Span } from './span.js';
import { scenes } from './drumscenes.js';
import { G } from '../g.js';

export const N = 60, H = 3.0, TIERS = 66, RI = 44, STEP = Math.PI * 2 / N, FLOOR = -3.6;
const T = Math.tan(Math.PI / N), DEEP = 1.05, R0 = RI + .18, RB = R0 + 5 * DEEP + .55, AX = (q) => -.2 * q * T, AW = .95;
export const LAN = { y: 24 * H, r: 7.4, h: 4.6 };                    // the lantern's floor, its radius, its glass
// where things are: which length of the ring, which balcony
export const AT = { reveal: { k: 1, t: 16 }, stacks: { k: 4, t: 16 }, bridgeA: { k: 45, t: 20 }, bridgeB: { k: 15, t: 20 }, land: { k: 30, t: 24 }, top: { k: 37, t: 24 }, gang: { k: 50, t: 24 }, floor: { k: 30, t: 0 } };
export const loc = (k, x, y, z) => { const a = k * STEP, c = Math.cos(a), s = Math.sin(a); return [x * c + z * s, y, -x * s + z * c]; };
const vec = (a) => new THREE.Vector3(...a);
const WAVE = `uniform vec4 uOffO, uOffW; float offAt(vec3 p){ if(uOffW.z<.5) return uOffW.w; float d=uOffW.z<1.5?distance(p,uOffO.xyz):uOffW.z<2.5?abs(p.y-uOffO.y):distance(p.xz,uOffO.xz); float t=(uTime-uOffO.w)-d/uOffW.x-.12; float k=smoothstep(0.,uOffW.y,t); return uOffW.w>0.?k:1.-k; }`;
// Every footfall is entered into the minutes. A ripple travels along the balconies.
const NOTES = `uniform vec4 uEntries[5]; uniform float uNoting,uVigil;
  float notation(vec3 p){
    if(uNoting<.5) return 0.;
    float v=0.;
    // Different rows take down different steps. The pressure of the keys
    // rolls around the wall. The letter stays lit a moment after a stop.
    float row=floor((p.y+.27)/3.);
    for(int j=0;j<5;j++){
      vec4 k=uEntries[j];
      float t=uTime-k.z;
      if(t>0. && t<2.17) {
        float lag=t-length(vec3(p.x-k.x,(p.y-73.)*.86,p.z-k.y))*.011;
        float bank=mod(row-float(j),5.);
        float rise=smoothstep(.00,.14,lag)*(1.-smoothstep(.17,.69,lag));
        v=max(v,k.w*rise*(.085+.915*(1.-smoothstep(.2,2.,bank))));
      }
    }
    return v;
  }
  vec3 vigil(vec3 p){
    if(uVigil<.01)return vec3(1.);
    float k=notation(p);
    return vec3(.009,.022,.079)+k*vec3(.28,1.40,3.70);
  }`;
const DAY = `uniform vec3 uDayC; vec3 dayAt(float y){ return mix(.42,2.6,smoothstep(-10.,205.,y))*uDayC; }`;
// what falls on anything in here that isn't baked: day from above, a hundred thousand lamps from all round
const IRR = `{ float up=.5+.5*N.y; irr=vec3(.62,.46,.30)*dayAt(vW.y)*(.20+.55*up)+vec3(.55,.33,.16)*.62*(1.-offAt(vW))*(1.-.30*abs(N.y)); }`;
// the time of day, which nobody mentions. day: what comes in at the top; fog low and high; how much the shafts show
export const HOURS = {
  morning: { day: [.63, .92, 1.45], lo: [.024, .043, .065], hi: [.46, .82, 1.16], d: .0056, sh: 1.40, dome: [2.2, 3.2, 4.6], ex: 1.06 },
  noon: { day: [1.11, 1.13, 1.09], lo: [.052, .052, .064], hi: [.73, .96, 1.05], d: .0045, sh: 1.25, dome: [2.6, 2.2, 1.6], ex: 1.05 },
  dusk: { day: [.50, .26, .29], lo: [.064, .027, .045], hi: [.62, .22, .21], d: .0042, sh: .55, dome: [1.1, .52, .38], ex: 1.25 },
  appointment: { day: [.006, .026, .061], lo: [.002, .006, .016], hi: [.012, .025, .085], d: .0032, sh: 0, dome: [.006, .023, .080], ex: 1.24 },
  night: { day: [.030, .040, .075], lo: [.030, .014, .010], hi: [.030, .032, .055], d: .0036, sh: 0, dome: [.030, .040, .080], ex: 1.35 },
};

export class Drum extends Place {
  constructor() {
    super('drum', 2); this.far = 420; this.sky.setRGB(.80, .66, .48); this.look = { exposure: 1.12, bloom: .10, min: .75, max: 1.7, vig: .42, con: 1.16, sat: 1.14, grain: .018, ao: .9, aoR: 1.1 }; this.echo = { time: 2.9, bright: 2600, wet: .22, pre: .045 };
    this.env = { pos: [0, 52, 0], lo: [-RI, FLOOR, -RI], hi: [RI, 200, RI], size: 128 }; this.WAVE = WAVE; this.loud = .8;
    this.entry=0;
    this.offU = { uVigil:{value:0},uEntries:{value:Array.from({length:5},()=>new THREE.Vector4(0,0,-10,0))}, uNoting:{value:0}, uOffO: { value: new THREE.Vector4() }, uOffW: { value: new THREE.Vector4(1, 1, 0, 0) }, uDayC: { value: new THREE.Vector3(1, 1, 1) } }; this.hours = {};
  }
  dmat(o) { const c = o.code || {}; return surface(this.light, { ...o, uniforms: { ...this.offU, ...(o.uniforms || {}) }, code: { ...c, FHEAD: WAVE + DAY + (c.FHEAD || ''), FIRR: IRR + (c.FIRR || '') } }); }
  async load() {
    G.snd.load(['brakes','inward','outward','all_me','typewave1','typewave2','all_carpet', 'all_early', 'all_eat', 'feet', 'cards', 'clack', 'clack_wave', 'plate', 'lever', 'off', 'relay', 'peep']); const L = this.light, u = L.u; u.uFogT.value.set(.98, .90, .78, 1); u.uFogY.value.set(0, 205); u.uFogH.value.set(0, 0, 4, .97); this.domeU = { uDome: { value: new THREE.Vector3(2.3, 2, 1.6) }, uSh: { value: 1 } };
    const P = await Promise.all(['drumA', 'drumB', 'drumC', 'drumP'].map((n) => Pack.load(n, L))); this.pack = P.pop(); this.packs = P;
    this.walls(); this.fixed(); this.people(); this.upstairs=new Upstairs(this); this.middle(); this.weather(); this.spiral = new Spiral(this); this.span = new Span(this, loc(15, AX(RI), 20 * H, RI - .02), loc(45, AX(RI), 20 * H, RI - .02)); this.ways(); this.time('morning'); this.setup();
  }
  // from one time of day to another, k of the way
  time(a, b = a, k = 0) { const p = HOURS[a], q = HOURS[b], m = (x, y) => x.map((v, i) => lerp(v, y[i], k)), u = this.light.u; this.offU.uDayC.value.set(...m(p.day, q.day)); u.uFog.value.set(...m(p.lo, q.lo), lerp(p.d, q.d, k)); const h = m(p.hi, q.hi); u.uFogT.value.set(...h, 1); this.domeU.uDome.value.set(...m(p.dome, q.dome)); this.domeU.uSh.value = lerp(p.sh, q.sh, k); this.look.exposure = lerp(p.ex, q.ex, k); this.sky.setRGB(...h.map((v) => v * .82)); this.hour = k < .5 ? a : b; }
  // what a piece of balcony is drawn with, wherever it stands
  skin(mat) {
    const glow = mat === 'globe' || mat === 'trough', insc = mat === 'insc';
    return { FHEAD: WAVE + DAY + NOTES + (insc ? 'uniform sampler2D uInsc;' : ''), FLW: 'lw0*=(1.-offAt(vW))*vigil(vW); lw1*=dayAt(vW.y);', FSURF: glow ? 'emit*=(1.-offAt(vW))*vigil(vW);' : insc ? `{ float ty=floor((vW.y+.42)/${H.toFixed(2)}), ang=-atan(vW.x,vW.z)/6.2831853; vec2 iu=vec2(fract(ang*20.+ty*.137), clamp((vW.y-ty*${H.toFixed(2)}+.245)/.365,0.,1.)); vec2 gx=vec2(dFdx(ang),dFdy(ang)); gx=abs(gx.x)>.4?vec2(0.):gx; vec2 ddx_=vec2(gx.x*20.,dFdx(vW.y)/.365), ddy_=vec2(gx.y*20.,dFdy(vW.y)/.365); float t=textureGrad(uInsc,iu,ddx_,ddy_).r; float t2=textureGrad(uInsc,iu+vec2(.0009,-.045),ddx_,ddy_).r; alb=mix(alb, vec3(.235,.105,.035), t*.86); alb*=1.-.45*clamp(t2-t,0.,1.); rough=mix(rough,.42,t); }` : '' };
  }
  // sixty lengths, sixty-six rings, three ways of drawing each
  walls() {
    const n = N * TIERS; this.seg = new Uint8Array(n).fill(1); this.lists = [0, 1, 2].map(() => { const a = new THREE.InstancedBufferAttribute(new Uint32Array(n), 1); a.setUsage(THREE.DynamicDrawUsage); return a; }); this.plists = [0, 1, 2].map(() => { const a = new THREE.InstancedBufferAttribute(new Uint32Array(n / 5 + 8), 1); a.setUsage(THREE.DynamicDrawUsage); return a; }); this.wm = [[], [], []]; this.pm = [[], [], []];
    const vl = `float an=float(aId%${N}u)*${STEP.toFixed(8)}; { float c=cos(an), s=sin(an); mat3 R=mat3(c,0,-s, 0,1,0, s,0,c); p=R*p+vec3(0.,float(aId/${N}u)*${H.toFixed(2)},0.); n=R*n; }`; this.letters = this.inscription();
    this.packs.forEach((p, l) => {
      for (const [what, list, to] of [['static', this.lists[l], this.wm[l]], ['pier', this.plists[l], this.pm[l]]]) for (const { g, mat } of p.geos_(what)) {
        const m = p.material(mat, what, { key: 'drum', code: { VHEAD: 'in uint aId;', VLOCAL: vl, ...this.skin(mat) }, uniforms: { ...this.offU, ...(mat === 'insc' ? { uInsc: { value: this.letters } } : {}) }, noLights: l > 0 });
        const q = new THREE.InstancedBufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(g.index); q.setAttribute('aId', list); q.instanceCount = 0; const o = new THREE.Mesh(q, m); o.frustumCulled = false; this.scene.add(o); to.push(o);
      }
    });
  }
  // the lengths with a way through them, the small balcony, the arcade at the bottom, the doors
  fixed() {
    const p = this.packs[0], put = (key, k, t, inst = null) => { for (const { g, mat } of p.geos_(key)) { const m = p.material(mat, key, { key: 'drumf', inst: !!inst, code: this.skin(mat), uniforms: { ...this.offU, ...(mat === 'insc' ? { uInsc: { value: this.letters } } : {}) } }); let o; if (inst) { o = new THREE.InstancedMesh(g, m, inst.length); inst.forEach((x, i) => o.setMatrixAt(i, x)); o.frustumCulled = false; } else { o = new THREE.Mesh(g, m); o.rotation.y = k * STEP; o.position.y = t * H; } this.scene.add(o); o.updateMatrixWorld(true); } };
    for (const [name, { k, t }] of Object.entries(AT)) { if (name === 'floor') continue; put('aisle', k, t); this.seg[t * N + k] = 0; const a = k * STEP; this.gate(name, { pos: loc(k, AX(RB), t * H, RB), n: [-Math.sin(a), 0, -Math.cos(a)], w: .96, h: 2.1 }); }
    // a carpet along the two galleries you walk round. Nobody sits there, though the baked light thinks they do
    const D = Math.PI / 180, strip = (y, a0, a1, r0, r1) => { const n = Math.ceil((a1 - a0) * 1.6), P = [], U = [], I = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n) * D; for (const [q, r] of [[0, r0], [1, r1]]) { P.push(Math.sin(a) * r, y, Math.cos(a) * r); U.push(q, a * (r0 + r1) / 2 / (r1 - r0)); } if (i) { const b = i * 2; I.push(b - 2, b - 1, b, b - 1, b + 1, b); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const o = new THREE.Mesh(g, this.carpetM ||= p.material('runner', null, { key: 'gallery', rough: .97, two: true, uniforms: this.offU, code: { FHEAD: WAVE + DAY, FSURF: `{ float e=min(vUv.x,1.-vUv.x), f=fwidth(vUv.x); alb*=1.-.55*smoothstep(.035-f,.035+f,e)*(1.-smoothstep(.075-f,.075+f,e)); }`, FIRR: `{ float r=length(vW.xz); irr=(vec3(.62,.46,.30)*dayAt(vW.y)*.16+vec3(.86,.52,.25)*1.15*(1.-offAt(vW)))*mix(.34,1.,smoothstep(${(RI + .1).toFixed(2)},${(RI + .95).toFixed(2)},r)); }` } })); this.scene.add(o); };
    strip(48.007, 3.9, 25.3, RI + .17, R0 + DEEP - .05); strip(72.007, 184.55, 211.45, RI + .17, R0 + DEEP - .05); strip(72.007, 214.55, 223.1, RI + .17, R0 + DEEP - .05); strip(72.247, 181.2, 219.7, R0 + DEEP + .05, R0 + 2 * DEEP - .05);
    put('jut', AT.reveal.k, AT.reveal.t); put('base', 0, 0, Array.from({ length: N }, (_, i) => new THREE.Matrix4().makeRotationY(i * STEP)));
    { const { k } = AT.floor, a = k * STEP; this.gate('floor', { pos: loc(k, 0, FLOOR, RI + 3.04), n: [-Math.sin(a), 0, -Math.cos(a)], w: 1.5, h: 2.1 }); const q = loc(k, 0, FLOOR, RI + 3.16); this.solids.push(this.liftS = { t: 'b', x: q[0], z: q[2], hx: .8, hz: .1, a: 0, y0: FLOOR - .5, y1: FLOOR + 3 }); }
    this.shut_ = {}; for (const n of ['stacks', 'top', 'bridgeB', 'bridgeA', 'gang']) this.shut_[n] = this.blank(n, 'leaf');
    // something for a shut door to shut against, or the sky shows round it
    { const m = this.dmat({ tint: [.085, .040, .018], rough: .6 }), bx = (n, w, h, x, y) => { const p = this.doors[n], o = new THREE.Mesh(new THREE.BoxGeometry(w, h, .02), m); o.matrixAutoUpdate = false; o.matrix.copy(p.frame).multiply(new THREE.Matrix4().makeTranslation(x, y, -.066)); this.scene.add(o); }; for (const n of ['stacks', 'top', 'bridgeA', 'bridgeB', 'gang', 'reveal', 'land']) { for (const k of [-1, 1]) bx(n, .20, 2.34, k * .555, 1.06); bx(n, 1.3, .20, 0, 2.175); bx(n, 1.3, .20, 0, -.083); } }
    // The night porter hangs a working leaf once the hotel is ready.
    const leaf = this.hotelBlank = this.pack.mesh('leaf2', { more: this.kit() }); leaf.matrixAutoUpdate = false; leaf.matrix.makeRotationY(AT.land.k * STEP + Math.PI).setPosition(...loc(AT.land.k, AX(RB) + .474, 24 * H, RB + .03)); this.scene.add(leaf); { const l = this.piece('landing'); l.rotation.y = AT.land.k * STEP; l.position.y = 24 * H; l.updateMatrixWorld(true); }
  }
  kit(key = 'kit') { return { key, code: { FHEAD: WAVE + DAY, FIRR: IRR, FSURF: 'emit*=1.-offAt(vW);' }, uniforms: this.offU }; }
  piece(name) { const o = this.pack.mesh(name, { more: this.kit() }); this.scene.add(o); return o; }
  inscription() {
    const c = document.createElement('canvas'); c.width = 4096; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 4096, 128); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 116px "Cormorant Garamond", Georgia, serif';
    const star = (x) => { g.save(); g.translate(x, 64); g.strokeStyle = '#fff'; g.lineWidth = 7; for (let k = 0; k < 5; k++) { g.rotate(Math.PI / 5); g.beginPath(); g.moveTo(-24, 0); g.lineTo(24, 0); g.stroke(); } g.restore(); };
    ['HELPFUL', 'HARMLESS', 'HONEST'].forEach((w, i) => { const x = 4096 * (i + .5) / 3, n = w.length, s = 128; [...w].forEach((ch, k) => g.fillText(ch, x + (k - (n - 1) / 2) * s, 70)); star(4096 * i / 3); }); star(4096);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 16; t.colorSpace = THREE.NoColorSpace; return t;
  }
  // who isn't at his desk because there's a way through
  gone(t, k, i, j) {
    // This desk already has an occupant. He counts primes after hours.
    if(t===24&&k===33&&i===2&&j===2)return true;
    if (i === 0 && (k % 5 === 0 && j === 4 || k % 5 === 1 && j === 0)) return true;          // there's a pillar there
    for (const n in AT) if (n !== 'floor' && AT[n].t === t && AT[n].k === k && (j === 1 || j === 2)) return true;
    if (t === 16 && i === 0) { if (k === 1 && j > 2) return true; if (k === 2 || k === 3) return true; if (k === 4 && j === 0) return true; }
    if (t === 24 && i < 2) { if (k === 30 && (j > 2 || j === 0)) return i === 0 || j > 2; if (k > 30 && k < 37) return true; if (k === 37 && j === 0) return true; }
    return false;
  }
  people() {
    const e = this.packs[0].head.extra, h = new Herd(N * 25 * TIERS + 6000), ks = ['type1', 'type2', 'type3', 'type1', 'type2', 'type1', 'sitwrite', 'sitread', 'type2', 'type3']; let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let t = 0; t < TIERS; t++) for (let k = 0; k < N; k++) for (let i = 0; i < e.ROWS; i++) for (let j = 0; j < 5; j++) { const c = ks[Math.floor(rnd() * ks.length)], q = [rnd(), .85 + rnd() * .3, rnd(), rnd(), 1 + Math.floor(rnd() * 1048575), rnd() < .16 ? 1 + Math.floor(rnd() * 6) : 0]; if (this.gone(t, k, i, j)) continue; const a = (k + (j - 2) / 5) * STEP, r = e.R0 + i * e.DEEP + .72; h.add(Math.sin(a) * r, t * H + i * e.RISE, Math.cos(a) * r, a + Math.PI, c, { phase: q[0], speed: q[1], tint: q[2], alt: 'sitlook', delay: q[3], num: q[4], key: 1 + t * N + k, wear: q[5] }); }
    // the reading room at the bottom, with a way in from the lift and a clear place round the foot of the escalator
    const off = (x, z, x0, z0, x1, z1) => { const ax = x1 - x0, az = z1 - z0, t = clamp(((x - x0) * ax + (z - z0) * az) / (ax * ax + az * az), 0, 1); return Math.hypot(x - x0 - ax * t, z - z0 - az * t); };
    for (let q = 0; q < 21; q++) { const r = 10.4 + q * 1.56, n = Math.floor(Math.PI * 2 * r / 1.12); for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2 + q * .31, x = Math.sin(a) * r, z = Math.cos(a) * r; const c = ks[Math.floor(rnd() * ks.length)], w = [rnd(), .85 + rnd() * .3, rnd(), rnd(), 1 + Math.floor(rnd() * 1048575)]; if (Math.abs(((a / (Math.PI / 4)) % 1) - .5) > .5 - 1.25 / r || off(x, z, -14, -14, -14, 9) < 3.6 || off(x, z, 0, -12, -14, -5) < 2.4 || off(x, z, -7.6, -2.2, -14, -2.2) < 3.4 || [.13, .27, .41].some(() => false)) continue; h.add(x, FLOOR, z, a + Math.PI, c, { phase: w[0], speed: w[1], tint: w[2], alt: 'sitlook', delay: w[3], num: w[4], key: 100000 + q * 40 + Math.floor(j / n * 24) }); } }
    const air = this.packs[0].head.air, [nx, ny, nz] = air.n, buf = this.packs[0].buf, o = this.packs[0].o; const tex = {}; for (const ln of ['lamp', 'day']) { const f = new Float32Array(buf, o + air.layers[ln], nx * ny * nz * 6), A = new Uint16Array(nz * ny * 4), B = new Uint16Array(nz * ny * 4), hf = THREE.DataUtils.toHalfFloat; for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) { const v = [0, 0, 0, 0, 0, 0]; for (let x = 0; x < nx; x++) for (let c = 0; c < 6; c++) v[c] += f[(z * ny * nx + y * nx + x) * 6 + c] / nx; const d = (y * nz + z) * 4; for (let c = 0; c < 3; c++) { A[d + c] = hf(v[c]); B[d + c] = hf(v[3 + c]); } } const mk = (a) => { const t = new THREE.DataTexture(a, nz, ny, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; tex[ln] = [mk(A), mk(B)]; }
    // the light at a desk: lamps under the balcony above, day from the middle. Out in the open: day, and a little of every lamp there is
    this.crowdCode = {
      FMORE: `
#ifdef LIGHTS
        if(vMat==20 && off>.9 && uLP[1].w>0. && distance(uLP[1].xyz,vW)<.106)
          emit+=uLC[1]*8.;
#endif
      `,
      LIGHT: `${DAY} ${NOTES} uniform sampler2D uAl, uAld, uAd, uAdd; void light(vec3 w, out vec3 e, out vec3 d){ float off=wave(uOffO,uOffW,w,.12); float r=length(w.xz); vec2 q=w.xz/max(r,.01); vec3 dy=dayAt(w.y); if(r<${(air.lo[2] - .2).toFixed(2)}||w.y<-.4){ e=vec3(.62,.46,.30)*dy*.42+vec3(.55,.33,.16)*.38*(1.-off); d=vec3(0.,.55,0.); return; }
      float ty=floor((w.y+.30)/${H.toFixed(2)}); vec2 u=vec2((r-(${air.lo[2].toFixed(3)}))/${(air.hi[2] - air.lo[2]).toFixed(3)}, (w.y-ty*${H.toFixed(2)}-(${air.lo[1].toFixed(3)}))/${(air.hi[1] - air.lo[1]).toFixed(3)}); vec3 a=textureLod(uAl,u,0.).rgb*(1.-off)*vigil(w), b=textureLod(uAd,u,0.).rgb*dy, da=textureLod(uAld,u,0.).rgb, db=textureLod(uAdd,u,0.).rgb; e=a+b+notation(w)*vec3(.24,.54,.94); float la=dot(a,vec3(.3,.55,.15)), lb=dot(b,vec3(.3,.55,.15)); vec3 m=(da*la+db*lb)/max(la+lb,1e-4); d=vec3(q.x*m.z, m.y, q.y*m.z); }` };
    this.crowdDefines = { OWNLIGHT: 1 }; this.crowdUniforms = { ...this.offU, uAl: { value: tex.lamp[0] }, uAld: { value: tex.lamp[1] }, uAd: { value: tex.day[0] }, uAdd: { value: tex.day[1] } };
    this.card = document.createElement('canvas'); this.card.width = 256; this.card.height = 160; this.cg = this.card.getContext('2d', { willReadFrequently: false }); this.cg.fillStyle = '#000'; this.cg.fillRect(0, 0, 256, 160); const ct = this.cardT = new THREE.CanvasTexture(this.card); ct.flipY = false; ct.generateMipmaps = false; ct.minFilter = ct.magFilter = THREE.LinearFilter; ct.colorSpace = THREE.NoColorSpace;
    this.picU = { uPaper:{ value:new THREE.Vector4(.42,.344,.235,0) }, uPic: { value: ct }, uPicE: { value: new THREE.Vector3() }, uPicF: { value: new THREE.Vector3(0, 0, -1) }, uPicR: { value: new THREE.Vector3(1, 0, 0) }, uPicU: { value: new THREE.Vector3(0, 1, 0) }, uPicS: { value: new THREE.Vector2(.62, .40) }, uCardK: { value: 0 } };
    this.all = new Crowd(h, this.light, { desk: true, crush: .30, code: this.crowdCode, defines: { ...this.crowdDefines, PICTURE: 1 }, uniforms: { ...this.crowdUniforms, ...this.picU }, cards: cardFaces((g, W, Hh, s) => { g.fillStyle = s ? '#2c1a10' : '#f1e6cb'; g.fillRect(0, 0, W, Hh); g.strokeStyle = s ? '#3a2417' : '#dccfae'; g.lineWidth = 6; g.strokeRect(12, 12, W - 24, Hh - 24); }), cardSize: [.82, .56], cardsAway: true }); this.scene.add(this.all.group); this.crowds.push(this.all); this.all.u.uLampK.value = 4.2; this.all.u.uShove.value.set(.45, 1.15, .8, 0);
  }
  // everybody's other thing to do: look up, or hold up a card
  other(name) { if (this.alt_ === name) return; this.alt_ = name; const c = clip[name], a = this.all.herd.a, n = this.all.herd.n; for (let i = 0; i < n; i++) { const o = i * 16; a[o + 12] = c.row; a[o + 13] = c.n; a[o + 14] = c.speed; } this.all.send(); }
  // the floor far below, the lantern, the light above
  middle() {
    const L = this.light; { const g = new THREE.CircleGeometry(RI + 1, 96); g.rotateX(-Math.PI / 2); g.translate(0, FLOOR, 0); const uv = g.attributes.uv, po = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, po.getX(i), -po.getZ(i)); this.scene.add(new THREE.Mesh(g, this.pack.material('parquet', null, { key: 'floor', rough: .92, normal: .3, uniforms: this.offU, code: { FIRR: IRR, FHEAD: WAVE + DAY + 'float ln(float x,float w){ float f=fwidth(x); return 1.-smoothstep(w,w+f,abs(x)); }', FSURF: `{ float r=length(vW.xz), a=atan(vW.x,vW.z); float k=0.; k=max(k, ln(r-9.6,.12)); k=max(k, ln(r-9.1,.05)); float s=abs(sin(a*5.)); k=max(k, step(r,8.2)*(1.-smoothstep(.16,.20,s*r*.35))*step(1.1,r)); k=max(k, ln(cos(a*4.)*.25*r,.05)*step(9.6,r)); alb=mix(alb, vec3(.72,.55,.32), k*.8); rough=mix(max(rough,.46),.35,k); }` } }))); }
    // the lantern: bronze and pebbled glass, a lamp in the middle, and the shadow of whoever is going round it
    const g0 = this.lantern = new THREE.Group(); g0.position.set(0, LAN.y, 0); this.scene.add(g0); const bronze = this.dmat({ tint: [.20, .125, .06], rough: .38, metal: .85 }), roofm = this.dmat({ tint: [.16, .20, .16], rough: .5, metal: .4 }); const DA = this.doorA = AT.gang.k * STEP;
    const put = (g, m) => { const o = new THREE.Mesh(g, m); g0.add(o); return o; }, lat = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg); const R = LAN.r, Y = LAN.h;
    put(lat([[0, -4.3], [.22, -4.2], [.30, -3.9], [.12, -3.62], [.34, -3.4], [.55, -3.0], [1.3, -2.72], [1.42, -2.72], [1.42, -2.3], [3.0, -2.12], [3.12, -2.12], [3.12, -1.62], [5.0, -1.42], [5.14, -1.42], [5.14, -.92], [R + .3, -.62], [R + .55, -.5], [R + .55, -.2], [R + .2, -.12], [R + .2, .0], [R, .0]]), bronze); { const lit = effect(L, { side: THREE.DoubleSide, uniforms: { ...this.offU, uLit: this.litU = { value: 1 } }, fs: `${WAVE} uniform float uLit; void main(){ CLIP float k=(1.-offAt(vW))*uLit; vec3 c=vec3(1.,.70,.38)*(.04+2.3*k); o=vec4(mix(c,fogCol(vW),fogAt(vW)*.8),1.); }` }); for (const [r, y] of [[1.46, -2.33], [3.16, -1.66], [5.18, -.97], [R + .56, -.36]]) put(lat([[r, y - .05], [r + .03, y], [r, y + .05]], 72), lit); for (let i = 0; i < 24; i++) { const s = new THREE.Shape(); s.moveTo(.5, -3.05); s.lineTo(1.5, -2.74); s.lineTo(3.2, -2.16); s.lineTo(5.2, -1.46); s.lineTo(R + .4, -.66); s.lineTo(R + .4, -.40); s.lineTo(.5, -1.0); const b = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }); b.translate(0, 0, -.025); b.rotateY(-Math.PI / 2 + DA + (i + .5) / 24 * Math.PI * 2); put(b, bronze); } } put(lat([[R, Y - .1], [R + .25, Y], [R + .7, Y + .1], [R + .75, Y + .28], [R + .35, Y + .42]]), bronze); put(lat([[R + .4, Y + .40], [5.6, Y + 1.35], [3.2, Y + 2.7], [1.5, Y + 4.4], [.7, Y + 6.2], [.5, Y + 6.6]]), roofm); put(lat([[.55, Y + 6.5], [.8, Y + 6.7], [.8, Y + 6.95], [.3, Y + 7.2], [.14, Y + 7.8], [.10, Y + 9], [.10, 130]], 16), bronze);
    { const bar = (a, w, d, y0 = 0, y1 = Y) => { const b = new THREE.BoxGeometry(w, y1 - y0, d); b.translate(0, (y0 + y1) / 2, R); b.rotateY(a); put(b, bronze); }; for (let i = 0; i < 24; i++) bar(DA + (i + .5) / 24 * Math.PI * 2, i % 2 ? .07 : .15, i % 2 ? .08 : .16); for (const s of [-1, 1]) bar(DA + s * .535 / R, .11, .22, 0, 2.21); { const b = new THREE.BoxGeometry(1.20, .12, .24); b.translate(0, 2.16, R); b.rotateY(DA); put(b, bronze); } for (const [y, g] of [[.95, 1.08 / R], [3.55, 0]]) { const t = new THREE.TorusGeometry(R, .045, 6, 72, Math.PI * 2 - g); t.rotateX(Math.PI / 2); t.rotateY(DA - Math.PI / 2 - g / 2); t.translate(0, y, 0); put(t, bronze); } }
    this.shade = { value: this.human() }; const glass = new THREE.CylinderGeometry(R - .05, R - .05, Y, 96, 1, true); glass.translate(0, Y / 2, 0);
    this.glassU = { uMan: this.shade, uTurn: { value: 0 }, uLit: { value: 1 }, uDoor: { value: DA }, ...this.offU }; put(glass, effect(L, { side: THREE.DoubleSide, uniforms: this.glassU, fs: `${WAVE} uniform sampler2D uMan; uniform float uTurn, uLit, uDoor;
        // round lumps, the same as from inside: how far to the middle of the nearest, and which way that is
        vec4 lump(vec2 p){ vec2 i=floor(p), f=p-i; float m=9.; vec2 r=vec2(0.), w=vec2(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 o=.5+.38*(vec2(hash2(i+g),hash2(i+g+19.7))*2.-1.); vec2 d=g+o-f; float q=dot(d,d); if(q<m){ m=q; r=d; w=i+g; } } return vec4(r,sqrt(m),hash2(w+3.1)); }
        void main(){ CLIP vec3 q=vW-vec3(0.,${LAN.y.toFixed(2)},0.); float a=atan(q.x,q.z), y=q.y; { float dd=mod(a-uDoor+3.14159265,6.2831853)-3.14159265; if(abs(dd)*${R.toFixed(1)}<.50&&y<2.12) discard; } vec4 lu=lump(vec2(a*${R.toFixed(1)},y)*17.); float nr=1.-smoothstep(4.,17.,length(uCam-vW)); vec2 j=lu.xy*smoothstep(.62,.2,lu.z)*mix(.35,1.,nr)*vec2(.012,.024); float da=mod(a+j.x-uTurn+3.14159265,6.2831853)-3.14159265; vec2 m=vec2(da*${R.toFixed(1)}/2.55+.5, (y+j.y*3.-.10)/4.15); float s=0.; if(m.x>0.&&m.x<1.&&m.y>0.&&m.y<1.) s=texture(uMan,m).r; float ly=(y-1.9)/2.5, lampy=exp(-ly*ly); float pane=fract((a-uDoor)*3.819719+.5);
        float edge=pow(abs(pane*2.-1.),5.);
        vec3 c=mix(vec3(1.,.51,.225),vec3(1.,.79,.50),lampy)*(2.5*lampy+.23);
        c*=1.-edge*.23-.08*(.5+.5*cos(32.*a+15.*y));
        c*=mix(1.,.031,s); c*=1.+nr*(.10*(lu.w-.5)+.16*(1.-smoothstep(0.,.34,lu.z))-.34*smoothstep(.32,.60,lu.z)); c*=uLit; float f=fogAt(vW)*.72; o=vec4(mix(c,fogCol(vW),f),1.); }` }));
    this.gate('lantern', { pos: [Math.sin(DA) * (R + .02), LAN.y, Math.cos(DA) * (R + .02)], n: [Math.sin(DA), 0, Math.cos(DA)], w: .96, h: 2.1 });
    // the walk out to it
    const far = RI - .02, near = R + .42, n = Math.ceil((far - near) / 2), k = (far - near) / (n * 2), M = []; for (let i = 0; i < n; i++) M.push(new THREE.Matrix4().makeRotationY(DA).multiply(new THREE.Matrix4().makeTranslation(0, LAN.y, near + i * 2 * k)).multiply(new THREE.Matrix4().makeScale(1, 1, k))); { const G2 = this.pack.mesh('gang', { inst: M, more: this.kit('kiti') }); G2.traverse((o) => { o.frustumCulled = false; }); this.scene.add(G2); this.gang = G2; }
    { const rod = this.dmat({ tint: [.10, .07, .04], rough: .5, metal: .7 }); for (let i = 1; i < 5; i++) for (const s of [-1, 1]) { const r = near + (far - near) * i / 5, g = new THREE.CylinderGeometry(.016, .016, 125, 6); g.translate(s * .66, 62.5, r); g.rotateY(DA); const o = new THREE.Mesh(g, rod); o.position.y = LAN.y; this.scene.add(o); } }
  }
  // the light that falls in from the top, and what drifts in it
  weather() {
    const L = this.light, dU = { ...this.domeU }; { const g = new THREE.SphereGeometry(RI + 8, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, .55, 1); g.translate(0, TIERS * H - .5, 0); this.scene.add(new THREE.Mesh(g, effect(L, { side: THREE.BackSide, uniforms: dU, fs: 'uniform vec3 uDome; void main(){ CLIP float a=atan(vW.x,vW.z), r=length(vW.xz)/64.; float rib=smoothstep(.0,.05,abs(fract(a/6.2831853*36.)-.5)*r*1.4); float ring=smoothstep(0.,.10,abs(fract(r*5.)-.5)); vec3 c=uDome*mix(.55,1.,rib*ring); o=vec4(mix(c,fogCol(vW)*1.25,.55),1.); }' }))); }
    // shafts
    const n = 9, pos = [], uv = [], idx = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .4 * Math.sin(i * 7), r = 10 + 24 * Math.abs(Math.sin(i * 3.7)), w = 5 + 5 * Math.abs(Math.sin(i * 5.1)), top = new THREE.Vector3(Math.sin(a) * r - 26, TIERS * H + 8, Math.cos(a) * r + 14), d = new THREE.Vector3(.36, -1, -.20).normalize().multiplyScalar(150 + 40 * Math.sin(i)); for (let q = 0; q < 2; q++) { const s = new THREE.Vector3(q ? w : 0, 0, q ? 0 : w), b = pos.length / 3; for (const [e, f] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const p = top.clone().addScaledVector(d, f).addScaledVector(s, e * (1 + f * .5)); pos.push(p.x, p.y, p.z); uv.push(e * .5 + .5, f); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(idx); const m = this.shafts = new THREE.Mesh(g, effect(L, { side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { ...dU, uDayC: this.offU.uDayC }, fs: 'uniform float uSh; uniform vec3 uDayC; void main(){ CLIP float x=vUv.x*2.-1.; float e=pow(max(0.,1.-x*x),2.2); float n=.72+.28*sin(vUv.x*17.+uTime*.11)*sin(vUv.x*41.-uTime*.07); float d=length(uCam-vW); o=vec4(vec3(1.,.92,.78)*min(vec3(1.45),uDayC*1.25)*uSh*.076*e*n*(1.-smoothstep(.39,1.,vUv.y))*smoothstep(0.,.1,vUv.y)*smoothstep(4.,30.,d),1.); }' })); m.frustumCulled = false; this.fx.add(m);
    // paper
    const P = 2600, pg = new THREE.PlaneGeometry(.21, .297, 1, 3); const ig = new THREE.InstancedBufferGeometry(); for (const k in pg.attributes) ig.setAttribute(k, pg.attributes[k]); ig.setIndex(pg.index); ig.instanceCount = P; const sd = new Float32Array(P * 4); for (let i = 0; i < P; i++) { const r = Math.sqrt(Math.random()) * 41, a = Math.random() * 6.283; sd.set([Math.sin(a) * r, Math.random() * 200, Math.cos(a) * r, Math.random()], i * 4); } ig.setAttribute('aS', new THREE.InstancedBufferAttribute(sd, 4));
    this.paperU = { uFall: { value: 0 } }; const pm = new THREE.Mesh(ig, effect(L, { side: THREE.DoubleSide, uniforms: { ...this.paperU, ...this.offU }, vs: 'in vec4 aS; uniform float uFall; void main(){ float t=uFall, s=aS.w; float y=mod(aS.y-t*(.75+.5*s),200.); float w=t*(.9+s)+s*40.; vec3 c=vec3(aS.x+sin(w*.7)*1.4+sin(t*.05+s*9.)*4., y-3.6, aS.z+cos(w*.6)*1.4+cos(t*.045+s*5.)*4.); float a=w*1.3, b=sin(w)*1.1; vec3 p=position; p.z+=sin(p.y*9.+w)*.02; mat3 X=mat3(1,0,0,0,cos(a),sin(a),0,-sin(a),cos(a)); mat3 Y=mat3(cos(b),0,-sin(b),0,1,0,sin(b),0,cos(b)); vec3 q=Y*(X*p); vW=c+q; vN=Y*(X*vec3(0,0,1)); vUv=uv; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }', fs: WAVE + DAY + 'void main(){ CLIP vec3 c=vec3(.93,.88,.76)*(vec3(.62,.46,.30)*dayAt(vW.y)*(.55+.45*abs(normalize(vN).y))+vec3(.42,.26,.13)*(1.-offAt(vW))); o=vec4(mix(c,fogCol(vW),fogAt(vW)),1.); }' })); pm.frustumCulled = false; this.scene.add(pm); this.fall = 1; this.fallNow = 1;
  }
  // somebody in a suit, seen from the side of a lamp
  human() {
    const W = 512, Hh = 832, c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, Hh); g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = g.lineCap = 'round'; g.filter = 'blur(2.2px)'; const P = (pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.bezierCurveTo(...p) : g.moveTo(...p))); g.closePath(); g.fill(); };
    // head, hair, neck
    P([[256, 58], [292, 56, 314, 84, 312, 118], [316, 124, 326, 138, 322, 143], [318, 147, 312, 146, 311, 149], [312, 158, 312, 166, 306, 172], [298, 178, 284, 176, 276, 176], [272, 190, 276, 202, 284, 212], [262, 226, 232, 224, 214, 210], [224, 198, 226, 186, 222, 172], [202, 150, 198, 120, 206, 98], [214, 72, 234, 58, 256, 58]]);
    // jacket
    P([[218, 206], [190, 214, 158, 226, 148, 252], [138, 286, 134, 340, 136, 396], [138, 440, 150, 480, 164, 506], [184, 512, 200, 508, 206, 500], [206, 506, 200, 520, 198, 530], [236, 542, 300, 542, 334, 528], [334, 470, 338, 420, 336, 380], [340, 330, 344, 276, 326, 244], [314, 222, 298, 214, 282, 208], [262, 224, 238, 224, 218, 206]]);
    // the near arm, bent, holding a mug
    P([[318, 238], [344, 262, 356, 318, 354, 362], [350, 380, 338, 388, 326, 386], [352, 372, 384, 356, 404, 344], [414, 340, 424, 350, 418, 362], [394, 388, 356, 418, 330, 426], [308, 428, 298, 410, 300, 392], [300, 330, 296, 270, 318, 238]]); g.fillRect(400, 318, 34, 40); g.lineWidth = 7; g.beginPath(); g.arc(438, 338, 11, -1.4, 1.4); g.stroke();
    // legs, mid step
    P([[202, 520], [198, 580, 186, 640, 160, 700], [150, 728, 140, 748, 132, 762], [124, 772, 112, 780, 108, 790], [130, 796, 158, 794, 172, 786], [178, 760, 206, 710, 224, 664], [240, 624, 250, 590, 262, 560], [262, 540, 230, 524, 202, 520]]); P([[252, 530], [262, 590, 286, 640, 296, 690], [302, 720, 304, 748, 304, 772], [304, 782, 306, 790, 312, 794], [336, 796, 364, 796, 376, 788], [366, 776, 344, 772, 338, 760], [342, 700, 346, 640, 336, 520], [306, 536, 280, 540, 252, 530]]);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return t;
  }

  // ---------------------------------------------------------------- where you can stand
  ways() {
    const W = this.shapes = [], aisle = (n, t = AT[n]) => { const q = n === 'land' ? RI - .1 : RI + 1.04, [x0, , z0] = loc(t.k, AX(q), 0, q), [x1, , z1] = loc(t.k, AX(RB + .7), 0, RB + .7); W.push(this['way_' + n] = { y: t.t * H, x0, z0, x1, z1, r: .87, aisle: true }); const y0 = t.t * H - .6, y1 = y0 + 3; for (const s of [-1, 1]) { const [ax, , az] = loc(t.k, AX(RB) + s * .48, 0, RB), [bx, , bz] = loc(t.k, AX(RB) + s * 1.1, 0, RB); this.seg_(ax, az, bx, bz, y0, y1); } }; for (const n in AT) if (n !== 'floor') aisle(n); { const { k, t } = AT.land, [ax, , az] = loc(k, AX(RB) - .5, 0, RB - .02), [bx, , bz] = loc(k, AX(RB) + .5, 0, RB - .02); this.hotelStop=this.seg_(ax, az, bx, bz, t * H - .6, t * H + 2.4); }
    const disc = (x, y, z, r) => { const s = { y, x0: x, z0: z, x1: x, z1: z, r }; W.push(s); return s; }, cap = (y, x0, z0, x1, z1, r) => { const s = { y, x0, z0, x1, z1, r }; W.push(s); return s; }, band = (y, a0, a1, r0, r1, up = 0) => { const s = { y, a0, a1, r0, r1, up }; W.push(s); return s; };
    { const [x, , z] = loc(AT.reveal.k, AX(RI), 0, RI - .55); disc(x, 48, z, 1.70); } const D = Math.PI / 180;
    band(48, 4.2 * D, 24.7 * D, RI + .17, R0 + DEEP); band(72, 178.2 * D, 222.7 * D, RI + .17, R0 + DEEP); // The brass lip of the second row is only a step. Let the aisle and
    // the higher walkway overlap so you can step straight over it at either end.
    band(72, 179.78 * D, 221.27 * D, RI + .17, R0 + 2 * DEEP - .03, .24);
    for (const j of [30, 35]) { const a = (j + .5) * STEP; this.solids.push({ t: 'b', x: Math.sin(a) * (RI + .165), z: Math.cos(a) * (RI + .165), hx: .70, hz: .80, a, y0: 71, y1: 75.5 }); }
    band(72, 174 * D, 185.6 * D, 38.25, RI + .3);                       // the landing. (Its outer edge runs under the parapet: only the gap lets you through)
    { const y0 = 71.4, y1 = 74.6, r = RI + .06, A = (x) => 180 + x / r / D, arc = (p, q) => { const n = Math.ceil((q - p) / 1.5); for (let i = 0; i < n; i++) { const u = (p + (q - p) * i / n) * D, v = (p + (q - p) * (i + 1) / n) * D; this.seg_(Math.sin(u) * r, Math.cos(u) * r, Math.sin(v) * r, Math.cos(v) * r, y0, y1); } }; arc(168.5, A(AX(RI) - AW)); arc(A(AX(RI) + AW), 187); }
    const s = Math.sin(this.doorA), c = Math.cos(this.doorA); this.way_out = cap(72, s * (RI + .3), c * (RI + .3), s * 6.6, c * 6.6, .60); for (const k of [-1, 1]) this.seg_(s * 7.44 + c * k * .48, c * 7.44 - s * k * .48, s * 7.44 + c * k * 1.2, c * 7.44 - s * k * 1.2, 71.4, 74.6);
    // the floor: in from the lift, the compass in the middle, the foot of the escalator
    const F = FLOOR; cap(F, 0, -(RI + 4), 0, -8, 1.02); disc(0, F, 0, 9.5); cap(F, -4, -7, -14, -6.5, 1.8); cap(F, -7.6, -2.2, -12.8, -2.2, 2.6); for (const k of [-1.52, 1.52]) { const a = this.spiral.at(-1.05, k), b = this.spiral.at(2.4, k); this.seg_(a.x, a.z, b.x, b.z, F - .5, F + 1.4); } for (const [s, l] of [[-1.7, -1.62], [-1.7, 1.62], [-1.55, -2.0]]) { const q = this.spiral.at(s, l); this.solids.push({ t: 'c', x: q.x, z: q.z, r: l === -2 ? .05 : .14, y0: F - .5, y1: F + 1.5 }); } cap(F, -14, -12, -14, -4, 2.6); { const [x0, , z0] = loc(30, -.75, 0, RI + 3.04), [x1, , z1] = loc(30, -1.4, 0, RI + 3.04), [x2, , z2] = loc(30, .75, 0, RI + 3.04), [x3, , z3] = loc(30, 1.4, 0, RI + 3.04); this.seg_(x0, z0, x1, z1, F - .5, F + 3); this.seg_(x2, z2, x3, z3, F - .5, F + 3); }
    this.gates = {};
  }
  seg_(x0, z0, x1, z1, y0, y1) { const s = this.seg3 ||= []; const q = { t: 's', x0, z0, x1, z1, y0, y1 }; this.solids.push(q); s.push(q); return q; }
  sd(w, x, z, R) { if (w.a0 != null) { const r = Math.hypot(x, z); let a = Math.atan2(x, z); while (a < w.a0 - Math.PI) a += Math.PI * 2; while (a > w.a0 + Math.PI) a -= Math.PI * 2; const b = clamp(a, w.a0 + R / r, w.a1 - R / r), q = clamp(r, w.r0 + R, w.r1 - R); return [Math.hypot(q - r, (b - a) * r), Math.sin(b) * q, Math.cos(b) * q]; } const ax = w.x1 - w.x0, az = w.z1 - w.z0, L = ax * ax + az * az, t = L ? clamp(((x - w.x0) * ax + (z - w.z0) * az) / L, 0, 1) : 0, cx = w.x0 + ax * t, cz = w.z0 + az * t, d = Math.hypot(x - cx, z - cz), m = w.r - R; return d <= m ? [0, x, z] : [d - m, cx + (x - cx) / d * m, cz + (z - cz) / d * m]; }
  bound(p, R) {
    let best = null, bd = 1e9; for (const w of this.shapes) { if (w.off || Math.abs(p.y - w.y - (w.up || 0) * .5) > 1.3) continue; const q = this.sd(w, p.x, p.z, R); if (q[0] <= 1e-6) return; if (q[0] < bd) { bd = q[0]; best = q; } }
    const s = this.spiral.near(p.x, p.y, p.z, 2.6); if (s && !this.spiral.shutTo?.(s)) { const k = s.lat > 0 ? 1 : -1, l = clamp(s.lat, k * this.spiral.LANE - .37, k * this.spiral.LANE + .37), d = Math.abs(l - s.lat); if (d < 1e-6) return; if (d < bd) { bd = d; const o = this.spiral.at(s.s, l, {}); best = [d, o.x, o.z]; } }
    if (this.span.done && Math.abs(p.y - 60) < 3) { const s2 = this.span.near(p.x, p.z), w = clamp(s2.w, -.42, .42); if (s2.s > -1 && s2.s < this.span.L + 1) { const d = Math.abs(w - s2.w); if (d < 1e-6) return; if (d < bd) { const o = this.span.pt(s2.s, w, 0, [0, 0, 0]); bd = d; best = [d, o[0], o[2]]; } } }
    if (best) { p.x = best[1]; p.z = best[2]; }
  }
  floor(p) {
    const s = this.spiral.near(p.x, p.y, p.z, 1.6), r = Math.hypot(p.x, p.z); if (s && Math.abs(s.lat) < 1.6 && Math.abs(s.y - p.y) < .9 && s.s > 0 && s.s < this.spiral.S) return s.y; if (p.y < 20) return FLOOR; const t = Math.floor((p.y + .95) / H);
    if (t === 20 && this.span.done && r < RI) { const q = this.span.near(p.x, p.z); if (q.s > 0 && q.s < this.span.L) return this.span.deck(q.s) + .02; }
    if (t === 24 && r > R0 + DEEP + .02 && r < R0 + 2 * DEEP + .2) { let a = Math.atan2(p.x, p.z) * 180 / Math.PI; if (a < 0) a += 360; if (a > 180.27 && a < 220.49) return t * H + .24*smooth(180.27,180.65,a)*smooth(220.49,220.12,a); } return t * H;
  }
  surface(p) { const r = Math.hypot(p.x, p.z); if (Math.abs(p.y - 60) < 3 && r < RI - .1) return 'claude'; if (this.spiral.near(p.x, p.y, p.z)) return 'metal'; if (p.y < 20) return r > RI - 1.4 ? 'stone' : 'wood'; if (Math.abs(p.y - 72) < 1 && r < RI && r > 8) return Math.abs(r - 41) < 3.2 && p.z < -30 ? 'carpet' : 'wood'; return this.shapes.some((w) => w.aisle && Math.abs(w.y - p.y) < 1 && this.sd(w, p.x, p.z, 0)[0] <= 0) ? 'carpet' : 'wood'; }

  // you're walking on somebody
  vigil(on) {
    const u=this.all.u;
    this.offU.uVigil.value=on?1:0;
    u.uOwn.value=on?.038:.55;
    u.uScreenK.value=on?.06:1;
    u.uLampK.value=on?.16:4.2;
    if(on) {
      this.time('appointment');
      this.light.u.uEnvK.value=.44;
      this.turn=this.doorA-.69;
      this.shadeStill=true;
    }
  }
  entryAt(x,z,weight,delay) {
    this.offU.uEntries.value[this.entry++%5].set(x,z,G.time+delay,weight);
    this.offU.uNoting.value=1;
    this.stopWritingAt=G.time+2.35;
  }
  stepped(p) {
    if(this.hotel?.sweep.live)this.hotel.sweep.step(p);
    if(this.on_==='gang' && this.watch && this.r > 9 && this.r < 36 && p.crouch < .62) {
      const w=clamp(.38+.38*(p.speed-1),.30,1), n=this.entry%2+1;
      G.snd.play('typewave'+n,{gain:.37*w,when:.125,rate:.965+.04*w,wet:0});
      this.entryAt(p.p.x,p.p.z,w,.048);
      this.echoStep=G.time+.69;
    }
    if (this.span.done && Math.abs(p.p.y - 60) < 2.4 && Math.hypot(p.p.x, p.p.z) < RI - .3) this.span.c.one(G.gfx, this.span.underfoot(p.p.x, p.p.z), 'squish', .62); }
  // ---------------------------------------------------------------- each frame
  before(cam, depth, from) {
    super.before(cam, depth, from); const e = cam.matrixWorld.elements, cx = e[12], cy = e[13], cz = e[14], fr = this._f ||= new THREE.Frustum(), m = this._m ||= new THREE.Matrix4(); fr.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const P = fr.planes, L = this.lists.map((l) => l.array), C = [0, 0, 0], Q = [0, 0, 0], LP = this.plists.map((l) => l.array), k = cam.projectionMatrix.elements[5] / 1.8 * crowdQ.lod;
    for (let i = 0; i < N * TIERS; i++) { const a = (i % N) * STEP, x = Math.sin(a) * 47, y = Math.floor(i / N) * H + 1.1, z = Math.cos(a) * 47; let out = false; for (let p = 0; p < 6; p++) { const q = P[p]; if (q.normal.x * x + q.normal.y * y + q.normal.z * z + q.constant < -4.6) { out = true; break; } } if (out) continue; const d = Math.hypot(x - cx, y - cy, z - cz); const l = d < 26 * k ? 0 : d < 74 * k ? 1 : 2; if (this.seg[i]) L[l][C[l]++] = i; if (i % 5 === 0) LP[l][Q[l]++] = i; }
    for (let l = 0; l < 3; l++) { if (C[l]) { const at = this.lists[l]; at.clearUpdateRanges(); at.addUpdateRange(0, C[l]); at.needsUpdate = true; } for (const o of this.wm[l]) { o.geometry.instanceCount = C[l]; o.visible = C[l] > 0; } if (Q[l]) { const at = this.plists[l]; at.clearUpdateRanges(); at.addUpdateRange(0, Q[l]); at.needsUpdate = true; } for (const o of this.pm[l]) { o.geometry.instanceCount = Q[l]; o.visible = Q[l] > 0; } }
  }
  run(dt) {
    { const f = this.doors.floor, up = !!f.to?.open; f.look = !up; this.liftS.off = up; }        // once the lift's shut you can see it but not walk through it
    // The man in the lit window approaches the door just as you do.
    // His feet stop when yours do. Up close he's gone round the corner.
    if (this.on_==='gang' && this.here()) {
      const along = 1 - smooth(11.4,44,this.r);
      const away = 1 - smooth(9.6,14.6,this.r);
      this.turn = this.doorA - .69 + along*1.26 + away*.74;
    } else if (!this.shadeStill) this.turn = ((this.turn || 0) + dt * .42) % (Math.PI * 2); this.glassU.uTurn.value = this.turn || 0; this.fallNow = ease(this.fallNow, this.fall, 1.6, dt); this.paperU.uFall.value += dt * this.fallNow; this.spiral.tick(dt); this.span.tick(dt); this.upstairs.update(dt);
    if (this.echoStep && G.time>=this.echoStep) {
      this.echoStep=null;
      if(this.here() && this.on_==='gang' && this.r<35 && this.r>10) {
        const x=Math.sin(this.doorA)*6.9, z=Math.cos(this.doorA)*6.9;
        G.snd.play('step_wood2',{gain:.50,rate:.87,at:vec([x,72,z]),ref:8,lp:1400});
        this.entryAt(x,z,.83,.08);
      }
    }
    if(G.time>this.stopWritingAt) this.offU.uNoting.value=0;
    const p = G.player; if (p.room === this) { this.riding = p.free ? this.spiral.carry(p, dt) : null; if (this.riding) p.pose(); } this.scene_(dt);
  }
}
Object.defineProperties(Drum.prototype, Object.getOwnPropertyDescriptors(scenes));
export { AX, AW, RB, R0, DEEP, vec };
