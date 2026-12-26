// The lens. Draws rooms through the doorways of other rooms (stencil portals, as deep as they go), then the picture:
// bloom, exposure, depth of field, grade and grain.
import * as THREE from 'three';

export const U = {                         // shared by every material in the game
  uTime: { value: 0 }, uDt: { value: 0 },
  uClip: { value: new THREE.Vector4(0, 0, 0, 1) },
  uCam: { value: new THREE.Vector3() },
  uDepth: { value: 0 },                    // how many doorways deep this view is
};

const m4 = new THREE.Matrix4(), m4b = new THREE.Matrix4();
const v3 = new THREE.Vector3(), v4 = new THREE.Vector4();
const HALF_TURN = new THREE.Matrix4().makeRotationY(Math.PI);

export class Portal {
  // frame: matrix whose +Z points into the room it is in, origin at the middle of the bottom edge
  constructor(room, pos, normal, up = [0, 1, 0], w = 0.96, h = 2.1, k = 1) {
    this.room = room; this.w = w; this.h = h; this.k = k;   // k: how many of this room's metres make one ordinary metre
    this.frame = new THREE.Matrix4(); this.inv = new THREE.Matrix4();
    this.to = null;                        // the portal it opens on
    this.open = true;                      // false: nothing is drawn or walked through
    this.warp = new THREE.Matrix4();       // from this room's space to the other's
    this.place(pos, normal, up);
  }
  place(pos, normal, up = [0, 1, 0]) {
    const z = new THREE.Vector3(...normal).normalize(), y = new THREE.Vector3(...up).normalize();
    const x = new THREE.Vector3().crossVectors(y, z).normalize(); y.crossVectors(z, x);
    this.frame.makeBasis(x, y, z).setPosition(...pos);
    this.sync();
  }
  sync() {
    this.inv.copy(this.frame).invert();
    if (this.to) { this.link(); this.to.link(); }
  }
  link() { const s = this.scale = this.to.k / this.k; this.warp.copy(this.to.frame).multiply(m4b.makeScale(s, s, s)).multiply(HALF_TURN).multiply(this.inv); }
  normal(out) { const e = this.frame.elements; return out.set(e[8], e[9], e[10]); }
  origin(out) { const e = this.frame.elements; return out.set(e[12], e[13], e[14]); }
}
// a doorway that is not a rectangle: pts are its outline in the unit square (x -.5...5, y 0..1), counter-clockwise from the front
export function trayOf(pts, depth = .14) {
  const q = [], n = pts.length, c = [0, .5]; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; q.push(c[0], c[1], -depth, a[0], a[1], -depth, b[0], b[1], -depth, a[0], a[1], 0, a[0], a[1], -depth, b[0], b[1], -depth, a[0], a[1], 0, b[0], b[1], -depth, b[0], b[1], 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q), 3)); return g;
}
export function join(a, b) { a.to = b; b.to = a; a.link(); b.link(); }

const VS_FULL = `in vec3 position; out vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy, 0., 1.); }`;
const FS_HEAD = `precision highp float; precision highp int; precision highp sampler2D; precision highp samplerCube; in vec2 vUv; out vec4 o;\n`;
export const full = (fs, uniforms, extra = {}) => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3, vertexShader: 'precision highp float;\n' + VS_FULL, fragmentShader: FS_HEAD + fs, uniforms, depthTest: false, depthWrite: false, ...extra,
});

export class Gfx {
  constructor(canvas) {
    Gfx.it = this;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    r.autoClear = false; r.debug.checkShaderErrors = /[?&]dev/.test(location.search); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false;
    r.setPixelRatio(1);
    this.gl = r.getContext();
    this.maxAniso = r.capabilities.getMaxAnisotropy();
    this.scale = 1; this.samples = 4; this.maxDepth = 5;
    this.w = this.h = 0;
    this.cams = Array.from({ length: 9 }, () => { const c = new THREE.PerspectiveCamera(); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; return c; });
    this.fs = new THREE.Scene(); this.fs.matrixWorldAutoUpdate = false;
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.fsq = new THREE.Mesh(tri, null); this.fsq.frustumCulled = false; this.fs.add(this.fsq);
    this.fcam = new THREE.Camera(); this.fcam.matrixWorldAutoUpdate = false;
    this.portalKit();
    this.postKit();
    this.look = { exposure: 1, auto: 1, min: .35, max: 3, bloom: .06, sat: 1.04, con: 1.04, lift: [0, 0, 0], gain: [1, 1, 1], vig: .32, grain: .02, ao: 0, aoR: .5, ca: .0004, dof: 0, focus: 5, black: 0, wet: 0, white: 0 };
    this.draws = 0;
  }

  // ---------------------------------------------------------------- targets
  resize(cssW, cssH, dpr) {
    const w = Math.max(16, Math.round(cssW * dpr * this.scale)), h = Math.max(16, Math.round(cssH * dpr * this.scale));
    const k = Math.min(Math.max(1, this.scale), Math.max(1, devicePixelRatio / dpr)), cw = Math.round(cssW * dpr * k), ch = Math.round(cssH * dpr * k);          // (a 4K screen: as many dots as were drawn, up to as many as it has)
    if (this.cw !== cw || this.ch !== ch) { this.r.setSize(cw, ch, false); this.cw = cw; this.ch = ch; }
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    const gl = this.gl, r = this.r;
    if (this.fbo) { gl.deleteFramebuffer(this.fbo); gl.deleteRenderbuffer(this.rbC); gl.deleteRenderbuffer(this.rbD); }
    const smp = Math.min(this.samples, gl.getParameter(gl.MAX_SAMPLES));
    this.fbo = gl.createFramebuffer(); this.rbC = gl.createRenderbuffer(); this.rbD = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.rbC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, smp, gl.RGBA16F, w, h);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.rbD); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, smp, gl.DEPTH24_STENCIL8, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.rbC);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, this.rbD);
    gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    r.resetState();
    this.main?.dispose(); this.res?.dispose(); this.half?.forEach((t) => t.dispose()); this.up?.forEach((t) => t.dispose());
    const opt = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    this.main = new THREE.WebGLRenderTarget(w, h, opt);
    r.setRenderTargetFramebuffer(this.main, this.fbo);
    const dt = new THREE.DepthTexture(w, h, THREE.UnsignedInt248Type); dt.format = THREE.DepthStencilFormat;
    this.res = new THREE.WebGLRenderTarget(w, h, { ...opt, depthBuffer: true, stencilBuffer: true, depthTexture: dt });
    r.initRenderTarget(this.res);
    this.dofA?.dispose(); this.dofB?.dispose();
    this.dofA = new THREE.WebGLRenderTarget(w >> 1, h >> 1, opt); this.dofB = new THREE.WebGLRenderTarget(w >> 1, h >> 1, opt);
    this.aoA?.dispose(); this.aoB?.dispose(); const ro = { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }; this.aoA = new THREE.WebGLRenderTarget(w >> 1, h >> 1, ro); this.aoB = new THREE.WebGLRenderTarget(w >> 1, h >> 1, ro); this.lit?.dispose(); this.lit = new THREE.WebGLRenderTarget(w, h, opt);
    this.half = []; this.up = [];
    let a = w, b = h;
    for (let i = 0; i < 7; i++) {
      a = Math.max(2, a >> 1); b = Math.max(2, b >> 1);
      this.half.push(new THREE.WebGLRenderTarget(a, b, opt)); this.up.push(new THREE.WebGLRenderTarget(a, b, opt));
      if (a < 12 || b < 12) break;
    }
  }

  // ---------------------------------------------------------------- doorways
  portalKit() {
    const vs = 'precision highp float; uniform mat4 projectionMatrix, viewMatrix, modelMatrix; in vec3 position; void main(){ gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }';
    const fs = 'precision highp float; out vec4 o; void main(){ o = vec4(0.); }';
    const mk = (o) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, side: THREE.DoubleSide, colorWrite: false, ...o });
    this.mMark = mk({ depthWrite: false, depthTest: true });
    this.mSeal = mk({ depthWrite: true, depthTest: true, depthFunc: THREE.AlwaysDepth });
    this.mWipe = full('uniform vec3 c; void main(){ o = vec4(c, 1.); }', { c: { value: new THREE.Color(0, 0, 0) } }, { depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth });
    this.mWipe.vertexShader = this.mWipe.vertexShader.replace('0., 1.)', '1., 1.)');
    // a shallow tray, open towards you: close up, the near plane cuts into the tray and not into the picture
    const D = 0.14, q = [];
    const f = (a, b, c, d) => q.push(...a, ...b, ...c, ...a, ...c, ...d);
    const n = .005, t = .003;                  // a few millimetres narrower than the doorway, or its sides lie exactly in the door frame's and they fight over the dots
    const A = [-.5 + n, t, 0], B = [.5 - n, t, 0], C = [.5 - n, 1 - t, 0], E = [-.5 + n, 1 - t, 0], a = [-.5 + n, t, -D], b = [.5 - n, t, -D], c = [.5 - n, 1 - t, -D], e = [-.5 + n, 1 - t, -D];
    f(a, b, c, e); f(A, a, e, E); f(b, B, C, c); f(A, B, b, a); f(e, c, C, E);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q), 3));
    this.tray = g; this.pm = new THREE.Mesh(g, this.mMark); this.pm.matrixAutoUpdate = false; this.pm.matrixWorldAutoUpdate = false; this.pm.frustumCulled = false;
    this.ps = new THREE.Scene(); this.ps.matrixWorldAutoUpdate = false; this.ps.add(this.pm);
  }

  wipe(color, cam) { this.mWipe.uniforms.c.value.copy(color); this.fsq.material = this.mWipe; this.r.render(this.fs, this.fcam); }

  // forget the depth, or the high stencil bit, inside whatever the stencil test currently allows
  wipeDepth() { this.mWipeD ||= Object.assign(this.mWipe.clone(), { colorWrite: false }); this.fsq.material = this.mWipeD; this.r.render(this.fs, this.fcam); }
  unmark() { this.mNone ||= full('void main(){ o = vec4(0.); }', {}, { colorWrite: false, depthWrite: false, depthTest: false }); this.fsq.material = this.mNone; this.r.render(this.fs, this.fcam); }

  // screen box of a doorway, null if it is out of sight. Returns [x0,y0,x1,y1] in pixels
  rectOf(p, cam, clip) {
    m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(p.frame);
    const pts = [];
    for (const [x, y] of [[-p.w / 2, 0], [p.w / 2, 0], [p.w / 2, p.h], [-p.w / 2, p.h]]) pts.push(new THREE.Vector4(x, y, 0, 1).applyMatrix4(m4));
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, any = false;
    const N = 1e-3;
    const add = (q) => { const x = q.x / q.w, y = q.y / q.w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); any = true; };
    for (let i = 0; i < 4; i++) {
      const a = pts[i], b = pts[(i + 1) % 4];
      if (a.w > N) add(a);
      if ((a.w > N) !== (b.w > N)) { const t = (N - a.w) / (b.w - a.w); add(v4.copy(a).lerp(b, t)); }
    }
    if (!any) return null;
    const W = this.vw, H = this.vh;
    const r = [Math.max(clip[0], Math.floor((x0 * .5 + .5) * W) - 1), Math.max(clip[1], Math.floor((y0 * .5 + .5) * H) - 1), Math.min(clip[2], Math.ceil((x1 * .5 + .5) * W) + 1), Math.min(clip[3], Math.ceil((y1 * .5 + .5) * H) + 1)];
    return r[2] <= r[0] || r[3] <= r[1] ? null : r;
  }

  scissor(r) { const s = this.r.state; s.setScissorTest(true); s.scissor(v4.set(r[0], r[1], r[2] - r[0], r[3] - r[1])); }

  view(room, cam, depth, rect, clip, from) {
    const gl = this.gl, r = this.r;
    const setup = () => {
      U.uClip.value.copy(clip); U.uCam.value.setFromMatrixPosition(cam.matrixWorld); U.uDepth.value = depth;
      gl.stencilFunc(gl.EQUAL, depth, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
      this.scissor(rect);
      room.before?.(cam, depth, from);
    };
    setup();
    r.render(room.scene, cam); this.draws++;
    if (depth < this.maxDepth) {
      const eye = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
      const list = room.portals.filter((p) => {
        if (!p.open || !p.to || (from && p === from) || (p.hide && p.hide(eye, depth))) return false;
        return p.normal(v3).dot(eye) - v3.dot(new THREE.Vector3().setFromMatrixPosition(p.frame)) > -0.02 && !(clip.w !== 1 && this.behind(p, clip));
      });
      for (const p of list) {
        const pr = this.rectOf(p, cam, rect); if (!pr) continue;
        if (depth > 0 && (pr[2] - pr[0]) * (pr[3] - pr[1]) < 30) continue;
        const t = p.to; this.pm.geometry = p.tray || this.tray;
        this.pm.matrixWorld.copy(p.frame).scale(v3.set(p.w, p.h, 1));
        this.scissor(pr);
        gl.stencilFunc(gl.EQUAL, depth, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
        this.pm.material = this.mMark; r.render(this.ps, cam);
        gl.stencilFunc(gl.EQUAL, depth + 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
        this.wipe(t.room.sky || BLACK, cam);
        const c = this.cams[depth + 1];
        c.matrixWorld.multiplyMatrices(p.warp, cam.matrixWorld); c.matrixWorldInverse.copy(c.matrixWorld).invert();
        c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
        const n = t.normal(new THREE.Vector3()), o = t.origin(v3);
        this.view(t.room, c, depth + 1, pr, new THREE.Vector4(n.x, n.y, n.z, -n.dot(o) + 0.0005), t);
        this.scissor(pr); this.pm.geometry = p.tray || this.tray;
        gl.stencilFunc(gl.EQUAL, depth + 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.DECR);
        this.pm.matrixWorld.copy(p.frame).scale(v3.set(p.w, p.h, 1));
        this.pm.material = this.mSeal; r.render(this.ps, cam);
      }
      if (list.length) setup();
    }
    if (room.fx && room.fx.children.length) { room.beforeFx?.(cam, depth); r.render(room.fx, cam); }
  }
  behind(p, clip) {        // wholly on the far side of the doorway we are looking through
    for (const [x, y] of [[-p.w / 2, 0], [p.w / 2, 0], [p.w / 2, p.h], [-p.w / 2, p.h]]) {
      v3.set(x, y, 0).applyMatrix4(p.frame); if (v3.x * clip.x + v3.y * clip.y + v3.z * clip.z + clip.w > .001) return false;
    }
    return true;
  }

  // draw one thing, hidden or not, on one dot of the big picture. The card does a lot the first time it meets something
  once(scene, o) {
    const r = this.r, was = [], c = (this.eye1 ||= (() => { const e = new THREE.PerspectiveCamera(); e.layers.set(31); e.matrixAutoUpdate = e.matrixWorldAutoUpdate = false; return e; })()); for (let q = o; q; q = q.parent) { was.push([q, q.visible]); q.visible = true; } const l = o.layers.mask, f = o.frustumCulled; o.layers.enable(31); o.frustumCulled = false;
    try { r.setRenderTarget(this.main); r.state.setScissorTest(true); r.state.scissor(v4.set(0, 0, 1, 1)); r.render(scene, c); } finally { o.layers.mask = l; o.frustumCulled = f; for (const [q, v] of was) q.visible = v; r.state.setScissorTest(false); r.setRenderTarget(null); }
  }

  // draw the world from a camera into the main buffer, or into `target` (a plain render target with stencil)
  world(room, cam, target = null) {
    const gl = this.gl, r = this.r, st = r.state.buffers.stencil;
    r.setRenderTarget(target || this.main);
    this.vw = target ? target.width : this.w; this.vh = target ? target.height : this.h;
    r.state.setScissorTest(false);
    st.setLocked(false); st.setTest(true); st.setMask(255); st.setClear(0); st.setLocked(true);
    gl.enable(gl.STENCIL_TEST); gl.stencilMask(255); gl.clearStencil(0);
    r.state.buffers.depth.setMask(true); r.state.buffers.color.setMask(true);
    const s = room.sky || BLACK; gl.clearColor(s.r, s.g, s.b, 1); gl.clearDepth(1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    this.view(room, cam, 0, [0, 0, this.vw, this.vh], new THREE.Vector4(0, 0, 0, 1), null);
    st.setLocked(false); st.setTest(false); gl.disable(gl.STENCIL_TEST);
    r.state.setScissorTest(false);
    r.state.buffers.color.setClear(0, 0, 0, 1);
  }

  // what's in your hands: over everything, whatever its size
  over(scene, cam) {
    const gl = this.gl, r = this.r; r.setRenderTarget(this.main); r.state.setScissorTest(false); U.uClip.value.set(0, 0, 0, 1); U.uCam.value.setFromMatrixPosition(cam.matrixWorld); gl.depthRange(0, .02); r.render(scene, cam); gl.depthRange(0, 1);
  }

  resolve() {
    const gl = this.gl, r = this.r;
    const dst = r.properties.get(this.res).__webglFramebuffer;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dst);
    gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    if (this.look.dof > 0 || this.look.ao > 0) gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    r.state.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  pass(mat, target) { this.r.setRenderTarget(target); this.fsq.material = mat; this.r.render(this.fs, this.fcam); }

  // ---------------------------------------------------------------- the picture
  postKit() {
    const T = () => ({ value: null });
    this.pDown = full(`uniform sampler2D t; uniform vec2 px; uniform float first;
      vec3 s(vec2 d){ vec3 c = texture(t, vUv + d*px).rgb; return min(c, vec3(60.)); }
      float w(vec3 c){ return first > .5 ? 1./(1.+max(c.r,max(c.g,c.b))) : 1.; }
      void main(){
        vec3 a=s(vec2(-2,2)),b=s(vec2(0,2)),c=s(vec2(2,2)),d=s(vec2(-2,0)),e=s(vec2(0)),f=s(vec2(2,0)),g=s(vec2(-2,-2)),h=s(vec2(0,-2)),i=s(vec2(2,-2));
        vec3 j=s(vec2(-1,1)),k=s(vec2(1,1)),l=s(vec2(-1,-1)),m=s(vec2(1,-1));
        vec3 A=(j+k+l+m)*.25,B=(a+b+d+e)*.25,C=(b+c+e+f)*.25,D=(d+e+g+h)*.25,E=(e+f+h+i)*.25;
        float wa=w(A)*.5,wb=w(B)*.125,wc=w(C)*.125,wd=w(D)*.125,we=w(E)*.125;
        o = vec4((A*wa+B*wb+C*wc+D*wd+E*we)/(wa+wb+wc+wd+we), 1.); }`, { t: T(), px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.pUp = full(`uniform sampler2D t, b; uniform vec2 px; uniform float k;
      void main(){ vec3 c = texture(t,vUv).rgb*4.;
        c += (texture(t,vUv+vec2(px.x,0)).rgb+texture(t,vUv-vec2(px.x,0)).rgb+texture(t,vUv+vec2(0,px.y)).rgb+texture(t,vUv-vec2(0,px.y)).rgb)*2.;
        c += texture(t,vUv+px).rgb+texture(t,vUv-px).rgb+texture(t,vUv+vec2(px.x,-px.y)).rgb+texture(t,vUv+vec2(-px.x,px.y)).rgb;
        o = vec4(mix(texture(b,vUv).rgb, c/16., k), 1.); }`, { t: T(), b: T(), px: { value: new THREE.Vector2() }, k: { value: .6 } });
    // average brightness, eased over time: how open the eye is
    this.pLum = full(`uniform sampler2D t, last; uniform float dt, lo, hi, snap;
      void main(){ float s=0., n=0.;
        for(int y=0;y<9;y++) for(int x=0;x<16;x++){ vec2 u=(vec2(x,y)+.5)/vec2(16,9); vec2 q=u*2.-1.; float w=exp(-dot(q,q)*1.1);
          vec3 c=texture(t,u).rgb; s+=log(max(dot(c,vec3(.25,.6,.15)),1e-4))*w; n+=w; }
        float want = clamp(.17/exp(s/n), lo, hi), was = texture(last, vec2(.5)).r; if(!(was>0.)||snap>.5) was = want;
        float k = want<was ? 3.2 : 1.35;
        o = vec4(exp(mix(log(was), log(want), 1.-exp(-dt*k))), 0., 0., 1.); }`, { t: T(), last: T(), dt: { value: 0 }, lo: { value: .3 }, hi: { value: 3 }, snap: { value: 1 } });
    const lo = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    this.ex = [new THREE.WebGLRenderTarget(1, 1, lo), new THREE.WebGLRenderTarget(1, 1, lo)]; this.exI = 0;
    this.pDof = full(`uniform sampler2D t, d; uniform vec2 px; uniform float amt, focus, near, far;
      float lin(float z){ return near*far/(far-z*(far-near)); }
      float coc(vec2 u){ float z=lin(texture(d,u).r); return clamp((z-focus)/z*amt, -1., 1.); }
      void main(){ float c0=coc(vUv); vec3 s=texture(t,vUv).rgb; float w=1.; float R=14.*px.y;
        for(int i=1;i<44;i++){ float a=float(i)*2.399963, r=sqrt(float(i)/44.); vec2 u=vUv+vec2(cos(a)*px.x/px.y,sin(a))*r*R; float c=coc(u);
          float k = smoothstep(r-.12, r+.06, abs(c)>abs(c0)&&c>0.? min(abs(c),abs(c0)+.0) : abs(c)); vec3 q=min(texture(t,u).rgb,vec3(30.)); s+=q*k; w+=k; }
        o = vec4(s/w, abs(c0)); }`, { t: T(), d: T(), px: { value: new THREE.Vector2() }, amt: { value: 0 }, focus: { value: 5 }, near: { value: .05 }, far: { value: 200 } });
    this.pAo = full(`uniform sampler2D d; uniform vec2 px, pr; uniform float near, far, R, time;
      float lin(vec2 u){ float z=textureLod(d,u,0.).r; return near*far/(far-z*(far-near)); }
      vec2 own=vec2(-9.);
      // always the middle of a square of the depth, never the corner where four meet (every card rounds that its own way), and never this dot's own square twice
      vec3 at(vec2 u){ vec2 S=vec2(textureSize(d,0)), q=floor(u*S-.25); if(q==own) return vec3(0.,0.,-1e6); if(own.x<0.) own=q; u=(q+.5)/S; float z=lin(u); return vec3((u*2.-1.)*pr*z, -z); }
      void main(){ vec3 p=at(vUv); if(-p.z>far*.9||-p.z<near*1.05){ o=vec4(1.); return; }
        vec3 a=at(vUv+vec2(px.x,0)), b=at(vUv-vec2(px.x,0)), c=at(vUv+vec2(0,px.y)), e=at(vUv-vec2(0,px.y)); vec3 dx=abs(a.z-p.z)<abs(p.z-b.z)?a-p:p-b, dy=abs(c.z-p.z)<abs(p.z-e.z)?c-p:p-e; vec3 N=normalize(cross(dx,dy)); vec3 V=normalize(-p);
        float r=R/(-p.z)/pr.y*.5; r=clamp(r, px.y*3., .16); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); float vis=0.;
        for(int i=0;i<3;i++){ float an=(float(i)+n)*1.0471976; vec2 q=vec2(cos(an),sin(an)); vec2 st=q*vec2(px.x/px.y,1.)*r; vec3 D=vec3(q,0.), T=D-dot(D,V)*V, A=normalize(cross(D,V)); vec3 pn=N-A*dot(N,A); float pl=length(pn)+1e-5; float g=sign(dot(T,pn))*acos(clamp(dot(pn,V)/pl,-1.,1.));
          float h0=-1.,h1=-1.; for(int j=0;j<5;j++){ float t=(float(j)+.35+fract(n*7.3+float(i)*.37)*.6)/5.; t*=t; vec3 s=at(vUv+st*t)-p; float l=length(s); h0=max(h0, mix(-1.,dot(s,V)/l, clamp(1.6-l/R,0.,1.))); s=at(vUv-st*t)-p; l=length(s); h1=max(h1, mix(-1.,dot(s,V)/l, clamp(1.6-l/R,0.,1.))); }
          float a0=-acos(h1), a1=acos(h0); a0=g+max(a0-g,-1.5708); a1=g+min(a1-g,1.5708); vis+=pl*.25*((-cos(2.*a0-g)+cos(g)+2.*a0*sin(g))+(-cos(2.*a1-g)+cos(g)+2.*a1*sin(g))); }
        vis=clamp(vis/3.,0.,1.); o=vec4(vis, fract(-p.z*.25), clamp(-p.z/far,0.,1.), 1.); }`, { d: T(), px: { value: new THREE.Vector2() }, pr: { value: new THREE.Vector2() }, near: { value: .05 }, far: { value: 200 }, R: { value: .5 }, time: U.uTime });
    this.pAoB = full(`uniform sampler2D t, d; uniform vec2 px; uniform float near, far; float lin(vec2 u){ float z=textureLod(d,u,0.).r; return near*far/(far-z*(far-near)); }
      // (1/depth runs straight across a flat wall however slanted it is, so a neighbour counts if he's where the wall would be)
      void main(){ float z=lin(vUv), iz=1./z, a=1./lin(vUv+vec2(px.x,0.))-iz, b=iz-1./lin(vUv-vec2(px.x,0.)), c=1./lin(vUv+vec2(0.,px.y))-iz, e=iz-1./lin(vUv-vec2(0.,px.y)); vec2 g=vec2(abs(a)<abs(b)?a:b, abs(c)<abs(e)?c:e); float s=0., w=0.;
        for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ vec2 q=vec2(x,y), u=vUv+q*px; float k=exp(-abs(lin(u)-1./max(iz+dot(g,q),1e-5))/(z*.012+.01))*exp(-dot(q,q)*.12); s+=texture(t,u).r*k; w+=k; } o=vec4(vec3(s/w),1.); }`, { t: T(), d: T(), px: { value: new THREE.Vector2() }, near: { value: .05 }, far: { value: 200 } });
    this.pLit = full(`uniform sampler2D t, a; uniform float k; void main(){ vec3 c=texture(t,vUv).rgb; float v=mix(1., texture(a,vUv).r, k); float l=dot(c,vec3(.3,.55,.15)); vec3 al=clamp(c/max(l,1e-3)*.5,0.,1.); vec3 m=max(vec3(v), ((al*2.04-.33)*v+(al*-4.8+.64))*v*v+(al*2.76+.69)*v*0.+v*0.); m=mix(vec3(v),pow(vec3(max(v,.02)),1.15-al*.5),.7); m=mix(m,vec3(1.),smoothstep(1.6,4.,l)); o=vec4(c*m,1.); }`, { t: T(), a: T(), k: { value: 1 } });
    this.pOut = full(`uniform sampler2D t, bl, ex, dof; uniform vec2 px; uniform float time, bloom, exposure, autoEx, sat, con, vig, grain, ca, black, dofAmt, wet, white, aspect; uniform vec3 lift, gain;
      vec3 agx(vec3 c){
        const mat3 A=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);
        const mat3 B=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
        c = A*c; c = clamp((log2(max(c,1e-10))+12.47393)/(4.026069+12.47393),0.,1.);
        vec3 x2=c*c,x4=x2*x2; c = 15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
        // a little more punch than the plain curve
        float l=dot(c,vec3(.2126,.7152,.0722)); c = pow(max(c,0.),vec3(1.12)); c = l + (c-l)*1.22;
        c = B*c; return pow(clamp(c,0.,1.),vec3(2.2)); }
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){
        vec2 u=vUv, q=u*2.-1.; float r2=dot(q*vec2(1.,.82),q*vec2(1.,.82));
        if(wet>0.){ u += wet*vec2(sin(u.y*13.+time*1.3)+.5*sin(u.y*29.-time*2.1), cos(u.x*11.-time*1.1)+.5*sin(u.x*23.+time*1.7))*.0022; }
        vec2 k=q*r2*ca*(1.+wet*2.);
        vec3 c; c.r=texture(t,u+k).r; c.g=texture(t,u).g; c.b=texture(t,u-k).b;
        if(dofAmt>0.){ vec4 d=texture(dof,u); c=mix(c,d.rgb,smoothstep(.04,.22,d.a)); }
        vec3 b=texture(bl,u).rgb; c = mix(c, b, bloom);
        float e = exposure*mix(1., texture(ex,vec2(.5)).r, autoEx);
        c *= e; c *= 1.-vig*smoothstep(.15,1.9,r2);
        c = c*gain; c = agx(max(c,0.));
        float l=dot(c,vec3(.2126,.7152,.0722)); c = max(mix(vec3(l),c,sat),0.);
        c = pow(c, vec3(1./2.2)); c = (c-.5)*con+.5+lift*(1.-c);
        float g=h(gl_FragCoord.xy+fract(time)*vec2(311.7,173.3))+h(gl_FragCoord.xy*1.7-fract(time*1.3)*vec2(97.1,211.9))-1.;
        c += g*grain*(.35+.65*(1.-smoothstep(0.,.9,l)));
        c = mix(c, vec3(1.), white); c *= 1.-black;
        o = vec4(clamp(c,0.,1.),1.); }`,
    { t: T(), bl: T(), ex: T(), dof: T(), px: { value: new THREE.Vector2() }, time: U.uTime, bloom: { value: 0 }, exposure: { value: 1 }, autoEx: { value: 1 }, sat: { value: 1 }, con: { value: 1 }, vig: { value: 0 }, grain: { value: 0 }, ca: { value: 0 }, black: { value: 0 }, dofAmt: { value: 0 }, wet: { value: 0 }, white: { value: 0 }, aspect: { value: 1 }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) } });
  }

  finish(dt, cam) {
    const L = this.look, r = this.r;
    this.resolve();
    let src = this.res.texture;
    if (L.ao > 0) {
      const a = this.pAo.uniforms, b = this.pAoB.uniforms, e = cam.projectionMatrix.elements; a.d.value = b.d.value = this.res.depthTexture; a.px.value.set(1 / this.aoA.width, 1 / this.aoA.height); b.px.value.copy(a.px.value); a.pr.value.set(1 / e[0], 1 / e[5]); a.near.value = b.near.value = cam.near; a.far.value = b.far.value = cam.far; a.R.value = L.aoR;
      this.pass(this.pAo, this.aoA); b.t.value = this.aoA.texture; this.pass(this.pAoB, this.aoB); const c = this.pLit.uniforms; c.t.value = src; c.a.value = this.aoB.texture; c.k.value = L.ao; this.pass(this.pLit, this.lit); src = this.lit.texture;
    }
    if (L.dof > 0) {
      const u = this.pDof.uniforms; u.t.value = src; u.d.value = this.res.depthTexture; u.px.value.set(1 / (this.w >> 1), 1 / (this.h >> 1)); u.amt.value = L.dof; u.focus.value = L.focus; u.near.value = cam.near; u.far.value = cam.far;
      this.pass(this.pDof, this.dofA);
    }
    for (let i = 0; i < this.half.length; i++) {
      const u = this.pDown.uniforms, a = i ? this.half[i - 1] : this.res; u.t.value = i ? a.texture : src; u.px.value.set(1 / a.width, 1 / a.height); u.first.value = i ? 0 : 1;
      this.pass(this.pDown, this.half[i]);
    }
    const lu = this.pLum.uniforms; lu.t.value = this.half[Math.min(3, this.half.length - 1)].texture; lu.last.value = this.ex[this.exI].texture; lu.dt.value = dt; lu.lo.value = L.min; lu.hi.value = L.max;
    this.pass(this.pLum, this.ex[1 - this.exI]); this.exI = 1 - this.exI; lu.snap.value = 0;
    let last = this.half[this.half.length - 1];
    for (let i = this.half.length - 2; i >= 0; i--) {
      const u = this.pUp.uniforms; u.t.value = last.texture; u.b.value = this.half[i].texture; u.px.value.set(1 / last.width, 1 / last.height); u.k.value = .62;
      this.pass(this.pUp, this.up[i]); last = this.up[i];
    }
    const o = this.pOut.uniforms; o.t.value = src; o.bl.value = last.texture; o.ex.value = this.ex[this.exI].texture; o.dof.value = this.dofA.texture; o.dofAmt.value = L.dof;
    o.bloom.value = L.bloom; o.exposure.value = L.exposure; o.autoEx.value = L.auto; o.sat.value = L.sat; o.con.value = L.con; o.vig.value = L.vig; o.grain.value = L.grain; o.ca.value = L.ca; o.black.value = L.black; o.wet.value = L.wet; o.white.value = L.white;
    o.lift.value.set(...L.lift); o.gain.value.set(...L.gain);
    this.pass(this.pOut, null);
  }
}
const BLACK = new THREE.Color(0, 0, 0);
