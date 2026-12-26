// Loads what blender/ and tools/pack.py made.
import * as THREE from 'three';
import { KTX2Loader } from '../vendor/addons/loaders/KTX2Loader.js';
import { full } from './gfx.js';
import { surface } from './mats.js';

// a connection can go away for a moment. Whatever is fetched, three's loaders included, is asked for again, for about a minute, before it gives up
const ask = window.fetch.bind(window); window.fetch = async (q, o) => { for (let n = 0; ; n++) try { const r = await ask(q, o); if (r.status > 499) throw new Error(r.status); return new Response(await r.arrayBuffer(), r); } catch (e) { if (n > 7) throw e; await new Promise((k) => setTimeout(k, 400 * 1.8 ** n)); } };
const BASE = new URL('../assets/', import.meta.url).href;
export const url = (p) => BASE + p + (window.__v ? '?v=' + window.__v : '');      // the site keeps these for a year, so a new build asks by a new name

export const calm = { on: false };                                    // true while somebody is playing
const breath = () => (calm.on && !document.hidden ? new Promise((r) => { requestAnimationFrame(r); setTimeout(r, 60); }) : null);          // (in another tab there are no frames to wait for, and on a slow machine they are a long time coming)
let ktx, gfx, anis = 8;
const texCache = new Map();
export const progress = { want: 0, got: 0 };

export function initAssets(g) {
  gfx = g; anis = Math.min(8, g.maxAniso);
  ktx = new KTX2Loader().setTranscoderPath(new URL('../vendor/addons/libs/basis/', import.meta.url).href).detectSupport(g.r);
  ktx.setWorkerLimit(Math.max(2, Math.min(4, (navigator.hardwareConcurrency || 4) - 2)));
}

// everything has come: let the unpackers go
export function packUp() { ktx?.dispose(); ktx = null; }
const outname = (rel) => rel.replace(/^(tex|models)\//, '').replace(/\.\w+$/, '').replace('/textures/', '_').replaceAll('/', '_') + '.ktx2';
export function tex(rel, srgb) {
  const k = outname(rel);
  if (!texCache.has(k)) {
    progress.want++;
    texCache.set(k, ktx.loadAsync(url('tex/' + k)).then((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anis; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; progress.got++; return t;
    }).catch((e) => { console.error('texture', k, e); progress.got++; return null; }));
  }
  return texCache.get(k);
}

// a card without much memory of its own gets the baked light at half size
export const lean = { on: false };
// Baked light is the big thing in here: up to sixteen megabytes a sheet once it is on the card, and seven hundred and fifty in all.
// Only the rooms near you keep theirs there. The rest wait in the browser's own cache and come back before you get to them.
let grey = null, line = Promise.resolve();                            // while somebody is playing they go to the card in a line, a strip a frame
async function bitmap(b) {
  const o = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; const im = await createImageBitmap(b, o); if (!lean.on || im.width <= 1024) return im;
  const q = await createImageBitmap(im, { ...o, imageOrientation: 'none', resizeWidth: im.width >> 1, resizeHeight: im.height >> 1, resizeQuality: 'high' }); im.close(); return q;
}
export class Sheet {
  constructor(path) { this.path = path; this.t = new THREE.Texture(); this.gl = null; this.want = false; this.job = null; this.hold(null); }
  // three.js leaves a texture alone while its version is 0, so what it draws with is whatever is put here
  hold(tex) { const g = gfx.gl, p = gfx.r.properties.get(this.t); if (!grey) { grey = g.createTexture(); gfx.r.state.activeTexture(g.TEXTURE0); gfx.r.state.bindTexture(g.TEXTURE_2D, grey); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([90, 90, 90, 255])); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); gfx.r.state.unbindTexture(); } p.__webglTexture = tex || grey; p.__webglInit = true; }
  wake() { this.want = true; if (this.gl) return null; return (this.job ||= this.up().finally(() => { this.job = null; if (!this.want) this.sleep(); })); }
  sleep() { this.want = false; if (!this.gl) return; const g = this.gl; this.gl = null; this.hold(null); gfx.r.state.unbindTexture(); gfx.gl.deleteTexture(g); }
  async up() {
    const r = await fetch(url(this.path)); if (!r.ok) throw new Error(this.path + ' ' + r.status); const b = await r.blob(); let next = null; if (calm.on) { const before = line; line = new Promise((k) => { next = k; }); await before; }
    try { if (this.want) await this.send(await bitmap(b)); } finally { next?.(); }
  }
  async send(im) {
    const g = gfx.gl, s = gfx.r.state, w = im.width, h = im.height, step = Math.min(h, Math.round(1048576 / w)); const t = g.createTexture(); s.activeTexture(g.TEXTURE0); s.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, w, h); for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) g.texParameteri(g.TEXTURE_2D, g['TEXTURE_' + k], g[v]); s.unbindTexture();
    for (let y = 0; y < h; y += step) { const part = step >= h ? im : await createImageBitmap(im, 0, y, w, Math.min(step, h - y), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); await breath(); s.activeTexture(g.TEXTURE0); s.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.pixelStorei(g.UNPACK_ALIGNMENT, 4); g.texSubImage2D(g.TEXTURE_2D, 0, 0, y, g.RGBA, g.UNSIGNED_BYTE, part); s.unbindTexture(); part.close(); }
    im.close(); this.gl = t; this.hold(t);
  }
}
export async function picture(path, { flip = false, srgb = false, mip = false, wrap = false } = {}) {
  progress.want++;
  const b = await (await fetch(url(path))).blob(); const o = { imageOrientation: flip ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
  const im = await createImageBitmap(b, o);
  const t = new THREE.Texture(im); t.flipY = false; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (mip) t.anisotropy = anis; t.needsUpdate = true; progress.got++;
  return t;
}

async function bin(name) {
  progress.want++;
  const r = await fetch(url(`rooms/${name}.bin`)); if (!r.ok) throw new Error(name + ' ' + r.status);
  let buf = await r.arrayBuffer();
  const h = new Uint8Array(buf, 0, 2);
  if (h[0] === 0x1f && h[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  progress.got++;
  return buf;
}

// The outside of a closed door is needed before the room behind it.
// Read its drawing once. Both sides will use the same geometry.
const shells=new Map();
export class Pack {
  static shell(name) {
    if(!shells.has(name))shells.set(name,bin(name).then(buf=>{
      const p=new Pack(), n=new DataView(buf).getUint32(0,true);
      p.head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)));
      p.name=name;p.buf=buf;p.o=4+n;p.mats={};p.geos={};
      return p;
    }).catch(e=>{shells.delete(name); throw e;}));
    return shells.get(name);
  }
  static async load(name, light, tweak = {}) {
    const p=await Pack.shell(name), head=p.head;
    shells.delete(name); p.light=light;p.tweak=tweak;
    const T = {}; const jobs = [];
    for (const [k, m] of Object.entries(head.mats)) { T[k] = {}; for (const [q, rel] of Object.entries(m.tex)) jobs.push(tex(rel, q === 'diff').then((t) => { T[k][q] = t; })); }
    p.lm = {}; p.lmd = {}; p.sheets = [];
    for (const [g, names] of Object.entries(head.lm)) {
      p.lm[g] = []; p.lmd[g] = [];
      names.forEach((nm, i) => { for (const [to, end] of [[p.lm, ''], [p.lmd, '_d']]) { const s = new Sheet(`rooms/${nm}${end}.webp`); p.sheets.push(s); to[g][i] = s.t; progress.want++; jobs.push(Promise.resolve(s.wake()).then(() => { progress.got++; })); } });
    }
    await Promise.all(jobs); p.T = T;
    return p;
  }

  get awake() { return this.sheets.every((s) => s.gl); }
  async wake() { await Promise.all(this.sheets.map((s) => s.wake())); }
  sleep() { for (const s of this.sheets) s.sleep(); }

  material(name, group, more = {}) {
    const light = more.light || this.light;
    const key = [name, group, more.key || '', more.inst ? 'i' : '', light.id].join('|');
    if (this.mats[key]) return this.mats[key];
    const m = this.head.mats[name] || { tint: [1, 1, 1], tex: {} }, t = this.T[name] || {};
    const s = m.size; const k = s == null ? new THREE.Vector2(1, 1) : Array.isArray(s) ? new THREE.Vector2(1 / s[0], 1 / s[1]) : new THREE.Vector2(1 / s, 1 / s);
    const e = m.emit ? m.emit.slice(0, 3).map((v) => v * (m.emit[3] ?? 1)) : undefined;
    const tw = this.tweak[name] || {};
    return (this.mats[key] = surface(light, {
      name, map: t.diff, nor: t.nor, arm: t.arm, tint: m.tint, rough: m.rough, metal: m.metal, normal: m.normal, spec: m.spec, emit: e, uvk: k, alpha: m.alpha, two: m.two || !!m.alpha,
      lm: group && this.lm[group], lmd: group && this.lmd[group], ...tw, ...more,
    }));
  }

  geos_(key) {
    if (this.geos[key]) return this.geos[key];
    const { buf, o } = this;
    return (this.geos[key] = this.head.meshes[key].map((d) => {
      const g = new THREE.BufferGeometry(); const n = d.nv;
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, o + d.pos, n * 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, o + d.nor, n * 4), 4, true));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf, o + d.uv, n * 2), 2));
      if (d.uv1 != null) g.setAttribute('uv1', new THREE.BufferAttribute(new Uint16Array(buf, o + d.uv1, n * 2), 2, true));
      for (const [q, [off, k]] of Object.entries(d.x || {})) g.setAttribute(q, new THREE.BufferAttribute(new Float32Array(buf, o + off, n * k), k));
      g.setIndex(new THREE.BufferAttribute(d.i32 ? new Uint32Array(buf, o + d.idx, d.ni) : new Uint16Array(buf, o + d.idx, d.ni), 1));
      g.boundingBox = new THREE.Box3(new THREE.Vector3(...d.lo), new THREE.Vector3(...d.hi)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
      return { g, mat: d.mat };
    }));
  }

  // a Group of the pieces of one mesh. opts: skip (material names to leave out), more (material options), inst (array of Matrix4)
  mesh(key, { skip = [], more = {}, inst = null, only = null } = {}) {
    const G = new THREE.Group(); G.name = key; const lm = this.lm[key] ? key : null;
    for (const { g, mat } of this.geos_(key)) {
      if (skip.includes(mat) || (only && !only.includes(mat))) continue;
      const mt = this.material(mat, lm, inst ? { ...more, inst: true } : more);
      let m;
      if (inst) { m = new THREE.InstancedMesh(g, mt, inst.length); inst.forEach((x, i) => m.setMatrixAt(i, x)); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); } else m = new THREE.Mesh(g, mt);
      m.name = mat; G.add(m);
    }
    return G;
  }
  matrices(key) {
    const d = this.head.inst[key]; const a = new Float32Array(this.buf, this.o + d.off, d.n * 16); return Array.from({ length: d.n }, (_, i) => new THREE.Matrix4().fromArray(a, i * 16));
  }
}

// ---------------------------------------------------------------- what a room looks like from its middle, for reflections
const FACES = [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]];
let flat, pre, copyM, dummy;
export async function capture(room, pos, lo, hi, size = 256) {
  const r = gfx.r, gl = gfx.gl, L = 6;
  if (!flat) {
    flat = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, depthBuffer: true, stencilBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    copyM = full('uniform sampler2D t; void main(){ o = vec4(min(texture(t,vUv).rgb, vec3(24.)), 1.); }', { t: { value: null } });
    pre = full(`uniform samplerCube t; uniform vec3 fx, fy, fz; uniform float rough, size;
      float rad(uint b){ b=(b<<16u)|(b>>16u); b=((b&0x55555555u)<<1u)|((b&0xAAAAAAAAu)>>1u); b=((b&0x33333333u)<<2u)|((b&0xCCCCCCCCu)>>2u); b=((b&0x0F0F0F0Fu)<<4u)|((b&0xF0F0F0F0u)>>4u); b=((b&0x00FF00FFu)<<8u)|((b&0xFF00FF00u)>>8u); return float(b)*2.3283064365386963e-10; }
      void main(){ vec2 q=vUv*2.-1.; vec3 N=normalize(fz+fx*q.x+fy*q.y); if(rough<.02){ o=vec4(textureLod(t,N,0.).rgb,1.); return; }
        vec3 up=abs(N.y)<.99?vec3(0,1,0):vec3(1,0,0), T=normalize(cross(up,N)), B=cross(N,T); vec3 s=vec3(0.); float w=0.; const uint n=96u; float a=rough*rough;
        for(uint i=0u;i<n;i++){ vec2 x=vec2((float(i)+.5)/float(n),rad(i));
          vec3 l; float lod, wt;
          if(rough>.95){ float ph=6.2832*x.x, ct=sqrt(1.-x.y), st=sqrt(x.y); l=T*cos(ph)*st+B*sin(ph)*st+N*ct; float pdf=ct/3.1416; lod=.5*log2(1./(float(n)*pdf)*(6.*size*size/12.566)); wt=1.; }
          else { float ph=6.2832*x.x, ct=sqrt((1.-x.y)/(1.+(a*a-1.)*x.y)), st=sqrt(1.-ct*ct); vec3 H=T*cos(ph)*st+B*sin(ph)*st+N*ct; l=2.*dot(N,H)*H-N; float nl=dot(N,l); if(nl<=0.) continue; float d=(ct*ct*(a*a-1.)+1.); float D=a*a/(3.1416*d*d); lod=.5*log2(1./(float(n)*D*.25+1e-4)*(6.*size*size/12.566)); wt=nl; }
          s+=textureLod(t,l,max(0.,lod+.5)).rgb*wt; w+=wt; }
        o=vec4(s/w,1.); }`, { t: { value: null }, fx: { value: new THREE.Vector3() }, fy: { value: new THREE.Vector3() }, fz: { value: new THREE.Vector3() }, rough: { value: 0 }, size: { value: size } });
  }
  const cube = (levels) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, levels, gl.RGBA16F, size, size);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const k of ['TEXTURE_WRAP_S', 'TEXTURE_WRAP_T', 'TEXTURE_WRAP_R']) gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl[k], gl.CLAMP_TO_EDGE);
    const x = new THREE.CubeTexture(); const pr = r.properties.get(x); pr.__webglTexture = t; pr.__webglInit = true; x.raw = t; return x;
  };
  const src = cube(Math.floor(Math.log2(size)) + 1), dst = cube(L); r.resetState();
  const cam = new THREE.PerspectiveCamera(90, 1, .05, 400); cam.matrixAutoUpdate = false; cam.matrixWorldAutoUpdate = false; cam.updateProjectionMatrix();
  const into = (tex, face, level, s, mat) => {
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + face, tex.raw, level);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.state.bindFramebuffer(gl.FRAMEBUFFER, null);
    dummy = new THREE.WebGLRenderTarget(s, s, { depthBuffer: false }); r.setRenderTargetFramebuffer(dummy, fb); gfx.pass(mat, dummy); r.setRenderTarget(null); gl.deleteFramebuffer(fb); r.resetState();
  };
  const z = new THREE.Vector3(), y = new THREE.Vector3(), x = new THREE.Vector3();
  for (let i = 0; i < 6; i++) { const [f, u] = FACES[i]; await breath();
    z.set(...f).negate(); y.set(...u); x.crossVectors(y, z);
    cam.matrixWorld.makeBasis(x, y, z).setPosition(...pos); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    room.capturing = true; gfx.world(room, cam, flat); room.capturing = false;
    copyM.uniforms.t.value = flat.texture; into(src, i, 0, size, copyM);
  }
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, src.raw); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); r.resetState();
  for (let l = 0; l < L; l++) { await breath(); for (let i = 0; i < 6; i++) {
    const [f, u] = FACES[i]; const q = pre.uniforms; q.fz.value.set(...f); q.fy.value.set(...u); q.fx.value.crossVectors(q.fz.value, q.fy.value); q.rough.value = l / (L - 1); q.t.value = src; pre.uniformsNeedUpdate = true;
    into(dst, i, l, size >> l, pre);
  } }
  gl.deleteTexture(src.raw); r.resetState();
  const e = room.light.u; if (e.uEnv.value.raw) gl.deleteTexture(e.uEnv.value.raw);
  e.uEnv.value = dst; e.uEnvP.value.set(...pos); e.uEnvLo.value.set(...lo); e.uEnvHi.value.set(...hi);
}
