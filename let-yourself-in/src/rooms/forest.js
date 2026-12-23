// THE WOOD. The room you came out of is a painting now.
import * as THREE from 'three';
import { Room } from '../room.js';
import { Pack, capture } from '../assets.js';
import { effect, surface, NOISE } from '../mats.js';
import { Mural, PAINT } from '../mural.js';
import { Figure } from '../figure.js';
import { G } from '../g.js';
import { clamp, ease, smooth, lerp } from '../player.js';
const V = (...a) => new THREE.Vector3(...a);
const SUNC = 'vec3(1.0,.80,.50)';

export class Forest extends Room {
  constructor() { super('forest'); this.look = { exposure: .95, min: .4, max: 1.35, bloom: .10, sat: 1.06, vig: .30 }; this.sky.setRGB(.62, .74, .46); this.flat = 0; this.far = 90; }
  async load() {
    const p = this.pack = await Pack.load('forest', this.light); const P = p.head.portals, E = this.E = p.head.extra; this.gate('wall', P.wall); this.gate('bath', P.bath); const L = this.light.u; const S = this.sun = V(...E.sun);
    L.uFog.value.set(.40, .52, .30, .020); L.uFogH.value.set(0, .055, 4.0, .96); const sun = { uSunD: { value: S.clone().negate() } }; const fogHead = 'uniform vec3 uSunD;';
    // looking towards the sun the mist is gold; away from it, green
    const mist = `{ vec3 vd=normalize(vW-uCam); float g=pow(max(dot(vd,uSunD),0.),5.); float d=length(uCam-vW); float hf=exp(-max(0.,vW.y)*uFogH.y); float f=min(1.-exp(-max(0.,d-uFogH.z)*uFog.a*(.55+.45*hf)),uFogH.w); vec3 fc=mix(uFog.rgb,vec3(1.35,1.02,.52),g*.8)*(.62+.6*smoothstep(0.,14.,vW.y)); c=mix(c,fc,f); }`; this.mist = mist;
    const nofog = (o) => ({ ...o, uniforms: { ...sun, ...(o.uniforms || {}) }, code: { FHEAD: fogHead, ...(o.code || {}), FOUT: (o.code?.FOUT || '') + mist } });
    const st = p.mesh('static', { more: nofog({ key: 's', code: { FIRR: 'irr = irr*1.55 + vec3(.07,.09,.03)*smoothstep(1.5,10.,vW.y);' } }) }); this.scene.add(st); const gr = p.mesh('ground', { more: nofog({ key: 'g', code: { FIRR: 'irr *= 1.6;' } }) }); this.scene.add(gr); this.noFog = [st, gr];
    const leafy = { VHEAD: 'in vec3 leaf; out vec3 vLf;', VLOCAL: '{ vLf=leaf; float t=uTime*.7+position.x*.3; p += leaf.z*vec3(sin(t+position.z),.5*sin(t*1.7),cos(t*.8+position.x))*.07; }', FHEAD: fogHead + 'in vec3 vLf;', FSURF: '{ float q=(al-.42)/max(fwidth(al),.0001)+.5; if(q<=0.) discard; al=clamp(q,0.,1.); alb=uTint*mp.r*2.2*(.75+.5*vLf.x); }',
      FIRR: `{ float back=max(0.,dot(normalize(vW-uCam),uSunD)); irr=vec3(.34,.42,.30)*(.55+.45*N.y)+vec3(1.,.86,.42)*(1.1+2.2*back*back)*(.35+.65*vLf.x); }` };
    const cn = p.mesh('canopy', { more: nofog({ key: 'c', alpha: 0, two: true, defines: { A2C: 1 }, state: { alphaToCoverage: true }, spec: .1, code: leafy }) }); this.scene.add(cn);
    // ferns
    this.fernU = { uWalk: { value: V(0, -99, 0) } }; const M = p.matrices('ferns'); const f = p.mesh('fern', { inst: M, more: nofog({ key: 'f', two: true, uniforms: this.fernU, spec: .25, code: { VHEAD: 'uniform vec3 uWalk;', VLOCAL: '', VWORLD: '{ vec3 b=vec3(M[3]); float h=max(0.,position.y); vec2 d=w.xz-uWalk.xz; float r=length(d); w.xz += normalize(d+1e-4)*max(0.,.55-r)*.55*smoothstep(.0,.5,position.y+.1); w.y -= max(0.,.5-r)*.30*h; w.xz += vec2(sin(uTime*1.1+b.x),cos(uTime*.9+b.z))*.012*(h+.1)*2.; }',
      FIRR: '{ float back=max(0.,dot(normalize(vW-uCam),uSunD)); float dap=smoothstep(.42,.66,vnoise(vec3(vW.xz*.75+vW.y*.4,1.)))*.9; irr=vec3(.26,.34,.22)*(.6+.4*N.y)*(.5+.5*vUv.x+.3)+vec3(1.,.80,.42)*(.18+dap*(1.+1.6*back)); }', FHEAD: fogHead + NOISE } }) }); f.children.forEach((m) => { m.frustumCulled = false; }); this.scene.add(f);
    // the painting that was a room: front, and the back of its canvas
    this.pu = { uView: { value: null }, uFlat: { value: 0 }, uSize: { value: new THREE.Vector2(5.8, 2.75) } }; const mk = (z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.75)); m.position.set(0, 1.375, z); m.rotation.y = ry; this.scene.add(m); return m; };
    this.pic = mk(-.002, Math.PI); this.pic.material = effect(this.light, { uniforms: this.pu, fs: `uniform sampler2D uView; uniform float uFlat; uniform vec2 uSize; ${PAINT} void main(){ CLIP vec2 q=vUv; vec2 m=q*uSize; vec3 s=oilOn(uView,q,m,uFlat); vec3 V=normalize(uCam-vW); float g=pow(max(0.,dot(reflect(-V,vec3(0.,0.,-1.)),normalize(vec3(.3,.55,-.7)))),14.)*uFlat; s=mix(s, s*vec3(1.06,.98,.80), uFlat*.6)+vec3(.9,1.,.75)*g*.10*(.7+.6*vnoise(vec3(m*40.,1.))); o=vec4(s,1.); }` }); this.pic.visible = false;
    this.back = mk(.012, 0); this.back.material = effect(this.light, { fs: `void main(){ CLIP vec2 m=vUv*vec2(5.8,2.75); float w=(.5+.5*sin(m.x*1500.))*(.5+.5*sin(m.y*1500.)); vec3 c=vec3(.52,.44,.31)*(.86+.12*w+.12*fbm(vec3(m*3.,1.))); float bar=0.; vec2 e=min(m,vec2(5.8,2.75)-m); bar=max(step(min(e.x,e.y),.13), max(step(abs(m.x-2.9),.06), max(step(abs(m.x-1.45),.05),step(abs(m.x-4.35),.05)))); vec3 b=vec3(.42,.29,.17)*(.7+.5*fbm(vec3(m.x*2.,m.y*26.,2.))); c=mix(c,b,bar); float sh=smoothstep(.16,.13,min(e.x,e.y))-bar; c*=1.-.35*clamp(sh,0.,1.); o=vec4(c*vec3(.42,.50,.36),1.); }` });
    this.shafts(); this.motes();
    const [dx, dz] = E.door; this.solids.push(...p.head.col, { t: 'b', x: 0, z: .02, hx: 0, hz: 0, a: 0, off: true }); this.seg(-3.15, 0, -2.9, 0); this.seg(2.9, 0, 3.15, 0); this.canvasSeg = this.seg(-2.9, .0, 2.9, .0, { off: true });
    this.scene.updateMatrixWorld(true); this.fx.updateMatrixWorld(true);
  }
  async after() { const g = this.ground(-1.5, -10); await capture(this, [-1.5, g + 2.2, -10], [-22, -1, -40], [26, 16, 12]); }
  link() { this.mural = this.doors.wall.to ? new Mural(this.doors.wall, [0, 1.6, -3.4], 1280) : null; if (this.mural) { this.pu.uView.value = this.mural.rt.texture; this.mural.watch(this.pic); } this.leader = new Figure(this, { add: false, glow: 1.2 }); this.lt = 0; }

  ground(x, z) {                                    // the same sum as blender/forest.py
    const m = (d, a, b) => clamp((d - a) / (b - a), 0, 1), s = (t) => t * t * (3 - 2 * t); const [DX, DZ] = this.E.door; let k = Math.abs(x) < 5 ? s(m(-z, 1, 7)) : s(m(Math.max(-z, Math.abs(x) - 4), 1, 7)); k *= s(m(Math.hypot(x - DX, z - DZ), 1.5, 6));
    return k * (.42 * Math.sin(x * .23 + .6) * Math.cos(z * .19 + .4) + .20 * Math.sin(x * .47 + z * .33) + .07 * Math.sin(x * 1.3 - z * .9));
  }
  floor(p) { return this.ground(p.x, p.z); }
  leave(p, d) { if (d === this.doors.bath) this.mural?.let_go(); }
  bound(p) { p.x = clamp(p.x, -15, 19); p.z = clamp(p.z, -34, 6.5); if (this.doors.wall.open && Math.abs(p.x) < 2.9 && p.z > .3 && p.z < .6) p.z = Math.max(p.z, .3); }
  surface() { return 'leaves'; }

  shafts() {
    const n = 26, T = this.E.trunks, S = this.sun, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.instanceCount = n; const a = new Float32Array(n * 4); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { a[i * 4] = -13 + r() * 28; a[i * 4 + 1] = -31 + r() * 30; a[i * 4 + 2] = .5 + r() * 1.5; a[i * 4 + 3] = r(); } g.setAttribute('at', new THREE.InstancedBufferAttribute(a, 4));
    const m = new THREE.Mesh(g, effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uS: { value: S } },
      vs: 'in vec4 at; uniform vec3 uS; out float vI; void main(){ vec3 b=vec3(at.x,-.4,at.y), up=-uS; vec3 v=normalize(uCam-b); vec3 sd=normalize(cross(up,v)); vec3 p=b+up*(uv.y*17.)+sd*(uv.x-.5)*at.z*2.; vW=p; vN=sd; vUv=uv; vI=at.w; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fs: `in float vI; void main(){ CLIP float x=abs(vUv.x-.5)*2.; float a=pow(max(0.,1.-x),1.6)*smoothstep(0.,.10,vUv.y)*(1.-smoothstep(.55,1.,vUv.y)); a*=.55+.45*vnoise(vec3(vUv.x*7.+vI*20.,vUv.y*2.,uTime*.12+vI*9.)); vec3 vd=normalize(vW-uCam); float g=.25+1.3*pow(max(dot(vd,vec3(${S.clone().negate().toArray().map((x) => x.toFixed(3)).join(',')})),0.),2.); float d=length(vW-uCam); a*=smoothstep(.6,3.5,d)*exp(-d*.030); o=vec4(${SUNC}*a*g*.42,1.); }` })); m.frustumCulled = false; this.fx.add(m);
  }
  motes() {
    const n = 420, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.instanceCount = n; const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4));
    const m = new THREE.Mesh(g, effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vs: 'in vec4 seed; out float vA; void main(){ vec3 B=vec3(14.,6.,14.); vec3 p=seed.xyz*B+vec3(uTime*.10*(seed.w-.3),-uTime*.05*(.4+seed.w),uTime*.06); vec3 c=vec3(uCam.x,2.6,uCam.z); p=mod(p-c+B*.5,B)+c-B*.5; p+=.15*vec3(sin(uTime*.7+seed.w*30.),sin(uTime*.5+seed.x*20.),cos(uTime*.6+seed.y*30.)); vW=p; vN=vec3(0.); vUv=uv; vec4 v=viewMatrix*vec4(p,1.); float d=-v.z; v.xy+=position.xy*(.010+.012*seed.w*seed.w); vA=smoothstep(.2,1.2,d)*(1.-smoothstep(4.,7.,d))*(.5+.5*sin(uTime*(1.+seed.x)+seed.y*40.)); gl_Position=projectionMatrix*v; }',
      fs: 'in float vA; void main(){ CLIP float r=length(vUv-.5)*2.; o=vec4(vec3(1.,.88,.55)*smoothstep(1.,.1,r)*vA*.9,1.); }' })); m.frustumCulled = false; this.fx.add(m);
  }

  // it is only there where something is in front of it
  hidden(gfx, cam, depth) {
    const g = this.leader?.g; if (!g || !g.visible) return; const r = gfx.r, gl = gfx.gl, sc = (this.hs ||= (() => { const s = new THREE.Scene(); s.matrixWorldAutoUpdate = false; return s; })()); sc.add(g);
    const mk = (this.hm ||= new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float; uniform mat4 projectionMatrix, viewMatrix, modelMatrix; in vec3 position; void main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: 'precision highp float; out vec4 o; void main(){ o=vec4(0.); }', colorWrite: false, depthWrite: false, depthFunc: THREE.GreaterDepth, side: THREE.DoubleSide }));
    gl.stencilFunc(gl.EQUAL, depth, 127); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.stencilFunc(gl.EQUAL, depth | 128, 127); sc.overrideMaterial = mk; r.render(sc, cam); sc.overrideMaterial = null;
    gl.stencilFunc(gl.EQUAL, depth | 128, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gfx.wipeDepth(); r.render(sc, cam);
    gl.stencilFunc(gl.EQUAL, depth | 128, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.stencilFunc(gl.EQUAL, depth, 127); gfx.unmark(); gl.stencilFunc(gl.EQUAL, depth, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
  }
  beforeFx(cam, depth) { this.hidden(G.gfx, cam, depth); }

  tick(dt, v) {
    const pl = G.player, here = v.here, e = v.eye; this.fernU.uWalk.value.copy(here ? pl.p : V(0, -99, 0));
    if (this.mural && here) { const d = Math.hypot(e.x * .5, e.z); const want = smooth(2.2, 6.2, d) * (e.z < 0 ? 1 : 1); this.flat = Math.max(this.flat, want > this.flat ? Math.min(want, this.flat + dt * .8) : this.flat); }
    const fl = this.flat; this.pu.uFlat.value = fl; const on = fl > .01; this.pic.visible = on; this.doors.wall.open = !on && !!this.doors.wall.to && (G.rooms.sitting?.real ?? 1) >= 1; this.canvasSeg.off = !on; if (this.doors.wall.to) this.doors.wall.to.open = this.doors.wall.open;
    this.walkAhead(dt, e, here); this.exit?.tick(dt);
  }
  walkAhead(dt, e, here) {
    const L = this.leader; if (!L) return; const P = this.E.path; const len = this.plen ||= P.slice(1).map((b, i) => Math.hypot(b[0] - P[i][0], b[1] - P[i][1])); const tot = len.reduce((a, b) => a + b, 0); const at = (s) => { s = clamp(s, 0, tot); let i = 0; while (i < len.length - 1 && s > len[i]) s -= len[i++]; const t = s / len[i], a = P[i], b = P[i + 1]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; };
    // off to one side of the path and some way ahead, where the trunks are
    let mine = 0, bd = 1e9; if (here) for (let s = 0; s < tot; s += .5) { const q = at(s), d = Math.hypot(q[0] - e.x, q[1] - e.z); if (d < bd) { bd = d; mine = s; } } const goal = Math.min(tot - .3, (here ? mine + 8.5 : 7)); this.ls = this.ls == null ? 5 : this.ls; const v = clamp((goal - this.ls) * .9, 0, 2.1); this.ls += v * dt; const a = at(this.ls), b = at(this.ls + .4); const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; const side = 2.3 * smooth(tot, tot - 7, this.ls); const x = a[0] + dz / l * side, z = a[1] - dx / l * side;
    const yaw = v > .2 ? Math.atan2(-dx, -dz) : Math.atan2(-(e.x - x), -(e.z - z)); L.pose(V(x, this.ground(x, z), z), yaw, 0, { speed: v, dt }); L.g.visible = this.ls < tot - .6 && !this.capturing; this.humAt = V(x, 1.6, z);
  }
  shadows(gfx) { if (this.mural?.gone && this.mural.asked && G.player.room !== this) this.mural.draw(gfx, G.player.eye, 0); if (this.mural && this.pic.visible && G.player.room === this) { const p = G.player.eye; if (p.z < 0 && G.player.dir.z > -.6) this.mural.draw(gfx, p, 1 - smooth(0, 1, this.flat)); } }
  beds(s, v) { s.bed('a_forest', 1.15); s.bed('a_wind', .35); s.bed('padFsm', .16, { wet: .7 }); }
  hum() { return this.humAt ? { room: this, at: () => this.humAt, gain: .55, ref: 3 } : null; }
}
