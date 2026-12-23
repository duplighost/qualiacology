// What hangs on the walls: painted on the spot, from other rooms in the house.
import * as THREE from 'three';
import { full } from './gfx.js';
import { NOISE, RoomLight, effect } from './mats.js';
import { PAINT } from './mural.js';
import { Room } from './room.js';
import { Figure } from './figure.js';
import { G } from './g.js';
const V = (...a) => new THREE.Vector3(...a), rest = () => new Promise((r) => requestAnimationFrame(r));      // one picture a frame

let oil; const cam = new THREE.PerspectiveCamera(); cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false;
const brush = () => oil ||= full(`${NOISE} ${PAINT} uniform sampler2D t; uniform vec2 m; uniform float e; void main(){ vec3 s=oilOn(t,vUv,vUv*m,1.); s=1.-exp(-s*e); s=pow(max(s,0.),vec3(1.08)); float l=dot(s,vec3(.3,.6,.1)); s=mix(vec3(l),s,1.08)*vec3(1.05,.99,.88); vec2 q=vUv*2.-1.; s*=1.-.25*dot(q,q)*.5; o=vec4(s,1.); }`, { t: { value: null }, m: { value: new THREE.Vector2() }, e: { value: 1 } });
// a painting of a room from somewhere, w by h dots
export function painting(room, pos, at, fov, w, h, { light = 1.2, loose = 3.2, up = [0, 1, 0] } = {}) {
  const gfx = G.gfx, r = gfx.r; const o = { type: THREE.HalfFloatType, depthBuffer: true, stencilBuffer: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }; const a = new THREE.WebGLRenderTarget(w * 2, h * 2, o), b = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: false, stencilBuffer: false });
  cam.position.set(...pos); cam.up.set(...up); cam.lookAt(...at); cam.updateMatrix(); cam.matrixWorld.copy(cam.matrix); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.fov = fov; cam.aspect = w / h; cam.near = .02; cam.far = 200; cam.updateProjectionMatrix(); room.painting = true; gfx.world(room, cam, a); room.painting = false;
  brush(); oil.uniforms.t.value = a.texture; oil.uniforms.m.value.set(loose * w / h, loose); oil.uniforms.e.value = light; gfx.pass(oil, b); r.setRenderTarget(null); a.dispose(); b.texture.anisotropy = 8; return b.texture;
}

// along the hall, each a little closer in than the last, and the last one is the first again
export async function hallPictures() {
  { const x = G.gfx; x.fsq.material = brush(); await x.r.compileAsync(x.fs, x.fcam); }
  const Y = G.rooms.yard, H = G.rooms.hall; if (!Y?.loaded || !H?.loaded) return; const S = [[[-5.2, 1.9, 11.2], [.1, 2.0, 0], 32, 1.5], [[-2.7, 1.55, 5.4], [-1.05, 1.52, 2.3], 24, 1.6], [[-1.02, 1.62, 2.62], [.05, 1.12, -1.1], 36, 1.9], [[-.34, 1.42, .06], [.0, 1.20, -1.05], 23, 1.9], [[-.13, 1.35, -.62], [-.02, 1.29, -1.0], 24, 1.9]];
  for (let i = 0; i < S.length; i++) { const [p, a, f, l] = S[i]; H.pics[i].uniforms.uPic.value = painting(Y, p, a, f, 352, 454, { light: l, loose: 2.6 }); await rest(); }
}
// at dinner: everybody
export async function portraits() {
  const D = G.rooms.dining; if (!D?.loaded || D.sat) return; D.sat = true; const st = new Room('studio', 1), L = st.light.u; st.light.u.uEnv = D.light.u.uEnv; L.uEnvK.value = .55; L.uAmb.value = 1; L.uLP.value[0].set(-1.5, 2.6, 1.9, .2); L.uLC.value[0].set(1, .80, .56).multiplyScalar(9); const f = new Figure(st, { glow: 1.6 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), effect(st.light, { fs: 'void main(){ CLIP vec2 q=(vUv-.5)*9.; float r=length(q-vec2(.25,.2)); float n=fbm(vec3(q*1.3,2.)); o=vec4(mix(vec3(.17,.115,.060),vec3(.018,.013,.009),smoothstep(.2,2.1,r+n*.6)),1.); }' })); wall.position.set(0, 1.5, -1.4); st.scene.add(wall);
  await G.gfx.r.compileAsync(st.scene, cam); st.scene.updateMatrixWorld(true); painting(st, [0, 1.5, 2.3], [0, 1.5, 0], 23, 16, 16).dispose(); await rest();       // once for nothing: the first is always blank
  const T = [], P = [[.35, 0, .0], [Math.PI, 0, 0], [-.45, -.05, .1], [0, .02, 0], [.75, .06, 0], [-.2, 0, 0, 1], [.12, .28, 0], [-1.35, 0, 0]]; for (let i = 0; i < P.length; i++) { const [yaw, pitch, dx, none] = P[i]; f.first = true; f.byaw = yaw + Math.PI; f.head.visible = !none; f.pose(V(0, 0, 0), yaw + Math.PI, pitch, { dt: 0, lid: i === 6 ? 1 : 0 }); f.byaw = yaw + Math.PI; f.pose(V(0, 0, 0), yaw + Math.PI + (i % 3 - 1) * .22, pitch, { dt: 0, lid: i === 6 ? 1 : 0 }); st.scene.updateMatrixWorld(true); T.push(painting(st, [dx, 1.56, 2.55], [dx, 1.55, 0], 23.5, 300, 380, { light: 1.9, loose: 2.2 })); await rest(); }
  const by = T.map(() => []), R = D.R, W = D.E.W; for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { if (s < 0 && (i === 0 || i === 6)) continue; by[(i * 3 + (s > 0 ? 1 : 0)) % T.length].push(D.turn(i).multiply(new THREE.Matrix4().makeTranslation(s * (W - .008), 1.92, 0)).multiply(new THREE.Matrix4().makeRotationY(s < 0 ? Math.PI / 2 : -Math.PI / 2))); }
  const g = new THREE.PlaneGeometry(.69, .87); T.forEach((t, k) => { if (!by[k].length) return; const m = new THREE.InstancedMesh(g, effect(D.light, { inst: true, uniforms: { t: { value: t } }, vs: 'void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(instanceMatrix)*normal; vUv=uv; gl_Position=projectionMatrix*viewMatrix*w; }', fs: 'uniform sampler2D t; void main(){ CLIP vec3 V=normalize(uCam-vW); float g=pow(max(0.,dot(normalize(vN),V)),1.)*.04; o=vec4(texture(t,vUv).rgb*vec3(1.,.82,.60)*(.62+.03*sin(uTime*7.+vW.z*3.))+vec3(1.,.7,.4)*g*.12,1.); }' }), by[k].length); by[k].forEach((x, i) => m.setMatrixAt(i, x)); m.frustumCulled = false; D.scene.add(m); });
}
// over the piano: three places you have been
const kept = {};
export function keepPicture(name) {
  const R = G.rooms; if (name === 'court') kept.p0 = painting(R.court, [-3.4, 1.7, -1.2], [.6, 3.0, -8.6], 58, 300, 384, { light: 1.0, loose: 2.4 }); if (name === 'ball') kept.p1 = painting(R.ball, [-3.4, 1.7, 9.5], [.4, 2.3, -4], 52, 400, 304, { light: 1.3, loose: 2.4 }); if (name === 'hall') kept.p2 = painting(R.yard, [3.4, 1.7, 9.4], [.3, 2.1, 0], 30, 280, 378, { light: 1.6, loose: 2.4 });
  if (name === 'dark' && R.dark.canvasU) for (const k in kept) R.dark.canvasU[k].value = kept[k];
}
