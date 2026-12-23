// THE LIBRARY. Every floor is this floor. Somebody has stepped off, and goes on stepping off.
import * as THREE from 'three';
import { Room } from '../room.js';
import { Pack, capture } from '../assets.js';
import { effect, surface, NOISE } from '../mats.js';
import { trayOf, full } from '../gfx.js';
import { Figure } from '../figure.js';
import { G } from '../g.js';
import { clamp, ease, smooth, lerp, wrap } from '../player.js';
const V = (...a) => new THREE.Vector3(...a), PI = Math.PI, TAU = PI * 2, X = V(1, 0, 0), Y = V(0, 1, 0);
const UP = 9;                                       // floors drawn above and below; past that it is only a glow

export class Library extends Room {
  constructor() { super('library'); this.look = { exposure: 1.0, min: .5, max: 2.1, bloom: .11, sat: 1.05 }; this.sky.setRGB(.100, .060, .027); this.far = 150; this.fall = 0; this.fv = 0; this.end = null; this.reset(); }
  reset() { this.falling = false; this.fall = 0; this.fv = 0; this.end = null; this.went = 0; this.ff = 0; this.lt = -1.2; if (this.uEnd) this.uEnd.value = -1e6; if (this.doors.sky) this.doors.sky.open = false; if (this.rows) this.floors(0); }
  async load() {
    const p = this.pack = await Pack.load('library', this.light), E = this.E = p.head.extra, L = this.light.u; this.F = E.F; L.uFog.value.set(.100, .060, .027, .026); L.uFogH.value.set(0, 0, 9, 1); L.uAmb.value = 1.5; L.uLw0.value.setScalar(2.3); this.uEnd = { value: -1e6 }; const F = E.F;
    const rot = (k) => new THREE.Matrix4().makeRotationY(k * PI / 4); const at = (k, n) => rot(k + (n % 2 ? 4 : 0)).setPosition(0, n * F, 0);
    // reflections belong to one floor: ask about this one
    const env = `{ float n=floor(P.y/${F.toFixed(2)}); P.y-=n*${F.toFixed(2)}; }`; const cut = 'if(vW.y<uEnd) discard;'; const more = (k) => ({ key: k, uniforms: { uEnd: this.uEnd }, code: { FHEAD: 'uniform float uEnd;', FENV: env, FSURF: cut } });
    this.rows = new THREE.Group(); this.scene.add(this.rows); const sec = [], seg = [], sha = [], shd = []; for (let n = -UP; n <= UP; n++) for (let k = 0; k < 8; k++) { (k ? sec : seg).push(at(k, n)); if (Math.abs(n) <= 3) (k ? sha : shd).push(at(k, n)); }
    for (const [k, m] of [['sec', sec], ['seg', seg], ['sha', sha], ['shd', shd]]) { const g = p.mesh(k, { inst: m, more: more(k) }); g.children.forEach((q) => { q.frustumCulled = false; }); this.rows.add(g); }
    this.far_(p, at, env); this.lights(at);
    this.gate('court', p.head.portals.court); const oct = E.RI / Math.cos(PI / 8); this.gate('sky', { pos: [0, -1000, 0], n: [0, 1, 0], up: [0, 0, 1], w: E.RI * 2, h: E.RI * 2 }); const D = this.doors.sky; D.open = false; D.tray = trayOf(Array.from({ length: 8 }, (_, i) => { const a = (i + .5) * PI / 4; return [Math.cos(a) * oct / (2 * E.RI), .5 + Math.sin(a) * oct / (2 * E.RI)]; }), .02);
    this.scene.updateMatrixWorld(true); this.fx.updateMatrixWorld(true);
  }
  async after() { await capture(this, [0, 1.7, -.4], [-5.6, 0, -5.6], [5.6, 3.8, 5.6]); this.light.u.uEnvK.value = 1; }
  // shelves too far off to count the books on: a picture of the shelf
  far_(p, at, env) {
    const E = this.E, w = E.RO * Math.tan(PI / 8), h = E.F - .3; const rt = new THREE.WebGLRenderTarget(1024, 1024, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType, depthBuffer: true }); const s = new THREE.Scene(); s.add(p.mesh('sha', { more: { key: 'pic' } })); s.updateMatrixWorld(true); const c = new THREE.OrthographicCamera(-w, w, h, 0, .1, 5); c.position.set(0, 0, 0); c.updateMatrixWorld(true); c.updateProjectionMatrix(); const r = G.gfx.r; r.setRenderTarget(rt); r.state.setScissorTest(false); r.setClearColor(0, 1); r.clear(true, true, true); r.render(s, c); r.setRenderTarget(null); rt.texture.anisotropy = 8;
    const g = new THREE.PlaneGeometry(2 * w, h); g.translate(0, h / 2, -E.RO + .30); const ms = []; for (let n = -UP; n <= UP; n++) if (Math.abs(n) > 3) for (let k = 0; k < 8; k++) ms.push(at(k, n));
    const m = new THREE.InstancedMesh(g, effect(this.light, { inst: true, uniforms: { t: { value: rt.texture }, uEnd: this.uEnd }, vs: 'void main(){ vUv=uv; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vN=vec3(0.); gl_Position=projectionMatrix*viewMatrix*w; }', fs: 'uniform sampler2D t; uniform float uEnd; void main(){ CLIP if(vW.y<uEnd) discard; o=vec4(mix(texture(t,vUv).rgb,uFog.rgb,fogAt(vW)),1.); }' }), ms.length); ms.forEach((x, i) => m.setMatrixAt(i, x)); m.frustumCulled = false; this.rows.add(m);
  }
  lights(at) {                                      // a soft ring round every globe
    const E = this.E, a = []; for (let n = -UP; n <= UP; n++) for (let k = 0; k < 8; k++) { const v = V(E.RI * Math.tan(PI / 8), 1.41, -E.RI - .05).applyMatrix4(at(k, n)); a.push(v.x, v.y, v.z); } const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.instanceCount = a.length / 3; g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(a), 3));
    const m = this.halo = new THREE.Mesh(g, effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uEnd: this.uEnd }, vs: 'in vec3 at; uniform float uEnd; void main(){ vec4 c=modelMatrix*vec4(at,1.); vW=c.xyz; vN=vec3(0.); vUv=uv*2.-1.; vec4 v=viewMatrix*c; v.xy+=position.xy*1.5; v.z+=.12; gl_Position=projectionMatrix*v; if(c.y<uEnd) gl_Position=vec4(2.,2.,2.,1.); }', fs: 'void main(){ CLIP float r=length(vUv); float f=1.-fogAt(vW)*.75; o=vec4(vec3(1.,.62,.28)*(exp(-r*r*22.)*.55+exp(-r*4.6)*.16*(1.-smoothstep(.6,1.,r)))*f,1.); }' })); m.frustumCulled = false; this.fx.add(m);
  }
  link() {
    // the same person on every floor, on the way down
    this.off = new THREE.InstancedBufferAttribute(new Float32Array(4 * 14), 4); this.who = new Figure(this, { glow: 1.3, crowd: this.off }); this.off2 = new THREE.InstancedBufferAttribute(new Float32Array(4 * 14), 4); this.mine = new Figure(this, { glow: 1.3, crowd: this.off2 }); this.who.visible = false; this.mine.visible = false; this.doors.sky.open = false;
    // the same door on every floor but this one
    const p = this.pack; this.leaves = new THREE.Group(); const lf = [], E = this.E; for (let n = -3; n <= 3; n++) if (n) lf.push(new THREE.Matrix4().makeRotationY(n % 2 ? PI : 0).setPosition(0, n * this.F, 0).multiply(new THREE.Matrix4().makeTranslation(-.474, .004, -E.RO + .026))); const C = G.rooms.court; if (C) { const g = C.pack.mesh('leaf', { inst: lf, more: { light: this.light, key: 'lf' } }); g.children.forEach((m) => { m.frustumCulled = false; }); this.leaves.add(g); } this.scene.add(this.leaves);
  }
  floors(n) { this.fn = n; this.rows.position.y = n * this.F; this.rows.rotation.y = n % 2 ? PI : 0; this.halo.position.y = n * this.F; this.halo.rotation.y = n % 2 ? PI : 0; this.halo.updateMatrixWorld(true); if (this.leaves) this.leaves.visible = n > -3; }
  inShaft(p) { let m = -9; for (let k = 0; k < 8; k++) { const a = k * PI / 4; m = Math.max(m, p.x * Math.sin(a) + p.z * Math.cos(a)); } return m; }
  floor(p) { return this.inShaft(p) < this.E.RI - .02 ? -1e9 : Math.round(p.y / this.F) * this.F; }
  bound(p, R) {
    const E = this.E, RI = E.RI, RO = E.RO - .34; if (this.falling) { const r = Math.hypot(p.x, p.z); if (r > 2.3) { p.x *= 2.3 / r; p.z *= 2.3 / r; } return; }
    for (let k = 0; k < 8; k++) { const a = k * PI / 4, nx = Math.sin(a), nz = Math.cos(a), d = p.x * nx + p.z * nz; const gate = k === 4; if (d > RO - R) { const t = p.x * nz - p.z * nx; if (gate && Math.abs(t) < .48 - R + .08 && this.doors.court.open) continue; p.x -= nx * (d - RO + R); p.z -= nz * (d - RO + R); } }
    // the rail, except where its gate has been left open
    const m = this.inShaft(p); if (m < RI + .05 + R) { let bk = 0, bd = -9; for (let k = 0; k < 8; k++) { const a = k * PI / 4, d = p.x * Math.sin(a) + p.z * Math.cos(a); if (d > bd) { bd = d; bk = k; } } const a = bk * PI / 4, nx = Math.sin(a), nz = Math.cos(a); if (bk === 4 && Math.abs(p.x) < .55 - R * .35) { if (m > RI - .3) p.x = clamp(p.x, -.55 + R, .55 - R); return; } const q = RI + .05 + R - bd; p.x += nx * q; p.z += nz * q; }
  }
  surface() { return 'parquet'; }

  mover(p, dt, k) {
    if (!this.falling) { p.walk(dt, k); if (!p.ground && this.inShaft(p.p) < this.E.RI - .05 && p.p.y < -.12) { this.falling = true; this.fv = Math.max(.5, -p.v.y); this.fall = 0; this.went = 1; G.snd?.play('gust', { gain: .35 }); if (!this.shep && G.snd?.on) this.shep = G.snd.endless(); } return; }
    // falling. It takes a while to believe it
    this.fall += dt; const T = this.fall; const to = lerp(5, 27, smooth(0, 6, T)); this.fv = ease(this.fv, to, 1.1, dt); p.p.y -= this.fv * dt; const cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), sp = 1.25; p.v.x = ease(p.v.x, (k.mx * cs + k.mz * sn) * sp - p.p.x * .12, 1.4, dt); p.v.z = ease(p.v.z, (-k.mx * sn + k.mz * cs) * sp - p.p.z * .12, 1.4, dt); p.v.y = -this.fv; p.p.x += p.v.x * dt; p.p.z += p.v.z * dt; this.bound(p.p, p.r); p.speed = 0; p.bob = ease(p.bob, 0, 4, dt); p.ground = false; p.kick = ease(p.kick, 9 * smooth(1, 6, T), 2, dt);
    if (T > 6.6 && this.end == null && G.rooms.sky?.ready && G.rooms.attic?.ready) { const n = Math.floor((p.p.y - 74) / this.F); this.end = n * this.F - .302; this.uEnd.value = this.end + .001; const D = this.doors.sky; D.place([0, this.end + .004, -this.E.RI], [0, 1, 0], [0, 0, 1]); D.open = !!D.to; if (D.to) { D.to.open = true; G.rooms.sky.above?.(D); } }
  }
  tick(dt, v) {
    const pl = G.player, e = v.eye; const n = Math.round((e.y - 1.6) / this.F); if (n !== this.fn && (v.here || this.falling)) this.floors(n); this.lt += dt;
    // whoever was ahead of you: over the edge as you come in, and past again, and again
    const F = this.F, W = this.who, H = 14, base = Math.floor((e.y + 3) / F); if (!v.here && !this.falling && G.rooms.court?.door?.ang < .02) this.lt = Math.min(this.lt, 0);
    const y0 = (n) => n * F; const sp = 1.75; let t = Math.max(0, this.lt), y, z, yaw = PI, float = 0; const wk = 2.1; const edge = -this.E.RI + .15; z = -5.0 + t * 1.5; if (z < edge) { y = 0; } else { const u = t - (edge + 5.0) / 1.5; z = Math.min(-.9, edge + u * 1.5 * .8); float = smooth(0, .8, u); this.fallY = (this.fallY ?? 0) - (this.falling ? lerp(sp, this.fv, smooth(0, 5, this.fall)) : Math.min(sp, u * 4)) * dt; y = this.fallY; }
    if (t === 0) this.fallY = 0; W.visible = this.lt > -1 && !this.capturing; const a = this.off.array; const yy = y - Math.floor(y / F) * F, par = Math.floor(y / F); for (let i = 0; i < H; i++) { const m = i - H / 2 + 1; a[i * 4 + 1] = (base + m) * F; a[i * 4 + 3] = ((base + m - par) % 2 + 2) % 2 ? 1 : 0; } this.off.needsUpdate = true; W.pose(V(.12, yy, z), yaw, float ? -.55 * float : 0, { speed: float ? 0 : 1.5, float, dt });
    // and you, once you have gone as well
    const M = this.mine; M.visible = this.falling && this.fall > .15; if (M.visible) { const b = this.off2.array; for (let i = 0; i < H; i++) { const m = i - H / 2 + (i >= H / 2 ? 1 : 0); b[i * 4 + 1] = m * F; b[i * 4 + 3] = Math.abs(m) % 2; } this.off2.needsUpdate = true; M.pose(V(pl.p.x, pl.p.y, pl.p.z), pl.yaw, pl.pitch, { float: smooth(.1, 1, this.fall), dt }); }
    if (this.shep) { this.sp = (this.sp ?? 0) - dt * (.05 + this.fv * .0075); this.shep.set(this.sp, this.falling && pl.room === this ? .10 * smooth(.2, 3, this.fall) : 0); if (pl.room !== this) { this.shep.end(); this.shep = null; } }
  }
  shadows(gfx) { }
  beds(s) { const f = this.falling ? smooth(0, 5, this.fall) : 0; s.bed('a_library', 1 - .5 * f); s.bed('a_fall', f * .75, { rate: .8 + .4 * f }); s.bed('padFsm', .13 + .1 * f, { wet: .9 }); }
  hum() { return this.falling ? null : { room: this, at: () => V(0, -2.6, 0), gain: .62, ref: 3.4, wet: 2 }; }
}
