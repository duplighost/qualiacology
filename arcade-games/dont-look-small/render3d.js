/*
 * DON'T LOOK SMALL — original procedural 3D art adapter.
 * Scene coordinates: simulation (x,y) = Three (X,Z), local +X is forward.
 * This file reads simulation state; it never advances or modifies game rules.
 */
import * as THREE from './vendor/three.module.js';

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
const palette = {
  water: 0x103642, deep: 0x092833, sand: 0x8da9a6, bone: 0xd5cbb1,
  flesh: 0xe9c8aa, wine: 0x682f48, red: 0xbf4e43, eye: 0x091c25,
  mineral: 0x698e92, coral: 0xa65447, gold: 0xedbd87,
};

function randomSource(seed) {
  let a = seed >>> 0;
  return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function geometryFrom(positions, colors, indices) {
  const g = new THREE.BufferGeometry();
  // BufferAttribute retains typed arrays. Float32BufferAttribute would clone an
  // existing Float32Array and silently detach animated mantle writes from it.
  g.setAttribute('position', new THREE.BufferAttribute(positions instanceof Float32Array ? positions : new Float32Array(positions), 3));
  if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  if (indices) g.setIndex(indices);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

function colorLerp(a, b, t, out = new THREE.Color()) {
  out.copy(a).lerp(b, clamp(t, 0, 1));
  return out;
}

function pushColor(array, color) { array.push(color.r, color.g, color.b); }

function appendGeometry(target, geometry, matrix, tint) {
  const source = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = source.getAttribute('position'), c = source.getAttribute('color');
  const v = new THREE.Vector3(), color = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(matrix);
    target.p.push(v.x, v.y, v.z);
    if (c) color.setRGB(c.getX(i), c.getY(i), c.getZ(i)); else color.set(0xffffff);
    if (tint) color.multiply(tint);
    pushColor(target.c, color);
  }
  if (source !== geometry) source.dispose();
}

function taperedTube(points, radii, color, sides = 7) {
  const p = [], c = [], idx = [], col = new THREE.Color(color);
  const tangent = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3(), reference = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < points.length; i++) {
    tangent.copy(points[Math.min(i + 1, points.length - 1)]).sub(points[Math.max(0, i - 1)]).normalize();
    if (Math.abs(tangent.y) > .94) reference.set(0, 0, 1); else reference.set(0, 1, 0);
    n.crossVectors(tangent, reference).normalize(); b.crossVectors(tangent, n).normalize();
    for (let j = 0; j <= sides; j++) {
      const a = j / sides * TAU, r = radii[i], x = points[i];
      p.push(x.x + r * (Math.cos(a) * n.x + Math.sin(a) * b.x), x.y + r * (Math.cos(a) * n.y + Math.sin(a) * b.y), x.z + r * (Math.cos(a) * n.z + Math.sin(a) * b.z));
      const k = .77 + .23 * i / (points.length - 1) + .05 * Math.sin(a);
      c.push(col.r * k, col.g * k, col.b * k);
      if (i < points.length - 1 && j < sides) { const q = i * (sides + 1) + j; idx.push(q, q + 1, q + sides + 1, q + 1, q + sides + 2, q + sides + 1); }
    }
  }
  return geometryFrom(p, c, idx);
}

function spindleGeometry(kind = 'player', segments = 36, rings = 28) {
  const p = [], c = [], idx = [];
  const warm = new THREE.Color(kind === 'player' ? 0xf0ceb0 : kind === 'rusher' ? 0xa3b2a3 : 0xc9c5a5);
  const dark = new THREE.Color(kind === 'player' ? 0x834b60 : kind === 'rusher' ? 0x294e5d : 0x456c76);
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, x = mix(-1.05, .95, t);
    const shape = Math.pow(Math.max(0, Math.sin(Math.PI * t)), kind === 'rusher' ? .68 : .5);
    const r = shape * (kind === 'player' ? .48 : kind === 'rusher' ? .66 : .84) * (1 + .13 * Math.sin(t * Math.PI));
    for (let j = 0; j <= segments; j++) {
      const a = j / segments * TAU;
      const ribs = 1 + (kind === 'player' ? .025 : .035) * Math.cos(a * (kind === 'rusher' ? 7 : 9) + t * 3);
      p.push(x * (kind === 'rusher' ? 1.17 : 1), Math.sin(a) * r * (kind === 'player' ? .91 : .83) * ribs + .08 * Math.sin(t * Math.PI), Math.cos(a) * r * ribs);
      const top = Math.sin(a), mottling = Math.sin(t * 39 + Math.sin(a * 6) * 2) * Math.cos(a * 17) * .035;
      const k = clamp(.4 + top * .38 + .16 * Math.cos(t * 8) + mottling, 0, 1);
      const col = colorLerp(warm, dark, k);
      if (kind !== 'player') col.multiplyScalar(.86 + .14 * Math.pow(Math.abs(Math.sin(t * 12 * Math.PI + a)), 8));
      pushColor(c, col);
      if (i < rings && j < segments) { const q = i * (segments + 1) + j; idx.push(q, q + segments + 1, q + 1, q + 1, q + segments + 1, q + segments + 2); }
    }
  }
  return geometryFrom(p, c, idx);
}

function finGeometry(length = 1, width = 1, curve = .2, segments = 22) {
  const p = [], c = [], idx = [], pale = new THREE.Color(0xd5b7a0), wine = new THREE.Color(0x793e54);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments, span = Math.pow(Math.sin(t * Math.PI), .65) * width;
    for (let j = 0; j < 3; j++) {
      const side = j - 1;
      p.push(-t * length, Math.sin(t * Math.PI) * curve + Math.abs(side) * .025, side * span);
      pushColor(c, colorLerp(pale, wine, Math.abs(side) * .7 + t * .2));
      if (i < segments && j < 2) { const q = i * 3 + j; idx.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); }
    }
  }
  return geometryFrom(p, c, idx);
}

function fluteGeometry() {
  const p = [], c = [], idx = [], sides = 18, levels = 10;
  const pale = new THREE.Color(0xc3c1a2), dark = new THREE.Color(0x456971);
  for (let i = 0; i <= levels; i++) {
    const t = i / levels, radius = (.6 + .4 * t) * (1 + .08 * Math.sin(t * 9));
    for (let j = 0; j <= sides; j++) {
      const a = j / sides * TAU, ridge = 1 + .13 * Math.cos(a * 6), rad = radius * ridge;
      p.push(Math.cos(a) * rad, t * 3 + .12 * t * t * Math.sin(a * 3), Math.sin(a) * rad);
      pushColor(c, colorLerp(dark, pale, t * .66 + Math.max(0, Math.cos(a * 6)) * .14));
      if (i < levels && j < sides) { const q = i * (sides + 1) + j; idx.push(q, q + sides + 1, q + 1, q + 1, q + sides + 1, q + sides + 2); }
    }
  }
  const start = p.length / 3;
  for (let i = 0; i < 2; i++) for (let j = 0; j <= sides; j++) {
    const a = j / sides * TAU, rad = (i === 0 ? .99 : .76) * (1 + .13 * Math.cos(a * 6));
    p.push(Math.cos(a) * rad, 3 + .12 * Math.sin(a * 3) - i * .14, Math.sin(a) * rad);
    pushColor(c, i ? dark : pale);
    if (!i && j < sides) { const q = start + j; idx.push(q, q + sides + 1, q + 1, q + 1, q + sides + 1, q + sides + 2); }
  }
  return geometryFrom(p, c, idx);
}

function shellPlateGeometry() {
  const p = [], c = [], idx = [], ivory = new THREE.Color(0xdfd5b4), dark = new THREE.Color(0x677f7e);
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = Math.sin(t * Math.PI) * .54;
    for (let j = 0; j < 5; j++) {
      const u = j / 4 * 2 - 1;
      p.push(t * 1.8, .25 * Math.sin(t * Math.PI) * (1 - u * u) + .05 * Math.cos(t * 30) * (1 - Math.abs(u)), u * w);
      pushColor(c, colorLerp(dark, ivory, .42 + .4 * (1 - Math.abs(u)) + t * .12));
      if (i < n && j < 4) { const q = i * 5 + j; idx.push(q, q + 1, q + 5, q + 1, q + 6, q + 5); }
    }
  }
  return geometryFrom(p, c, idx);
}

function environmentTexture() {
  const width = 256, height = 128, data = new Uint8Array(width * height * 4);
  const zenith = new THREE.Color(0x739791), horizon = new THREE.Color(0x214852), deep = new THREE.Color(0x071f2e), sun = new THREE.Color(0xffdfad), col = new THREE.Color();
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const v = y / (height - 1), u = x / width, k = y * width * 4 + x * 4;
    col.copy(v < .5 ? zenith : horizon).lerp(v < .5 ? horizon : deep, v < .5 ? v * 2 : (v - .5) * 2);
    const spot = Math.exp(-((u - .72) ** 2 / .006 + (v - .22) ** 2 / .009));
    col.lerp(sun, spot * .94);
    data[k] = Math.round(clamp(col.r * 255, 0, 255)); data[k + 1] = Math.round(clamp(col.g * 255, 0, 255)); data[k + 2] = Math.round(clamp(col.b * 255, 0, 255)); data[k + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.LinearSRGBColorSpace; tex.needsUpdate = true;
  return tex;
}

function floorHeight(x, z) {
  const radius = Math.hypot(x, z);
  return -4.65 + .2 * Math.sin(x * .21) * Math.cos(z * .27) + .08 * Math.sin(x * .85 + z * .51) + smooth(28, 42, radius) * (2.2 + 1.1 * Math.sin(Math.atan2(z, x) * 5));
}

function makeFloor(material) {
  const p = [], c = [], idx = [], n = 112, size = 116;
  const pale = new THREE.Color(0x8ca5a0), dark = new THREE.Color(0x3d6972), col = new THREE.Color();
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const x = (i / n - .5) * size, z = (j / n - .5) * size;
    p.push(x, floorHeight(x, z), z);
    const patch = Math.sin(x * .16 + Math.sin(z * .19) * 1.5) * Math.cos(z * .15) * .5 + .5;
    col.copy(dark).lerp(pale, .3 + .55 * patch);
    pushColor(c, col);
    if (i < n && j < n) { const q = j * (n + 1) + i; idx.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); }
  }
  const mesh = new THREE.Mesh(geometryFrom(p, c, idx), material);
  mesh.receiveShadow = true;
  return mesh;
}

function makeRockGeometry(radius, height, seed = 1, segments = 48, levels = 26, variant = 0) {
  const p = [], c = [], idx = [];
  const pale = new THREE.Color(0xadc1b2), cool = new THREE.Color(0x3d6570), col = new THREE.Color();
  for (let i = 0; i <= levels; i++) {
    const t = i / levels, y = -4.9 + t * (height + 4.9);
    const shoulder = 1 + .14 * (1 - smooth(-2.5, .1, y)) - .18 * smooth(height * .55, height, y);
    for (let j = 0; j <= segments; j++) {
      const a = j / segments * TAU;
      // At swim height the radius is exactly the collision silhouette; relief is inward.
      const ridge = 1 - .067 * (1 + Math.sin(a * 11 + seed + .13 * Math.sin(y))) * (.16 + .84 * Math.min(1, Math.abs(y) / (height + 1)));
      const above = smooth(.1, height, y), skirt = .11 * (1 - smooth(-4.9, -1.1, y)) * (.5 + .5 * Math.sin(a * 7 + seed));
      let form = 1, shiftX = 0, shiftZ = 0, crown = .66 * Math.sin(a * 5 + seed) + .2 * Math.cos(a * 9 - seed);
      if (variant === 1) { form -= .25 * above * (.5 + .5 * Math.sin(a * 2 + .4)); shiftX = .11 * radius * above; shiftZ = -.08 * radius * above; crown = .91 * Math.cos(a * 2 + .3) + .18 * Math.sin(a * 7); }
      if (variant === 2) { form -= .26 * above * (.5 + .5 * Math.cos(a - .5)); shiftX = .18 * radius * above; shiftZ = -.12 * radius * above; crown = .63 * Math.cos(a + .5) + .21 * Math.sin(a * 3); }
      if (variant === 3) { form -= .11 * smooth(.35, .65, y) + .15 * smooth(1.4, 1.7, y); crown = .3 * Math.sin(a * 4 + 1) + .17 * Math.cos(a * 7); }
      const r = radius * (shoulder * form + skirt) * ridge;
      const top = y + smooth(height - 1.7, height, y) * crown;
      p.push(Math.cos(a) * r + shiftX, top, Math.sin(a) * r + shiftZ);
      col.copy(cool).lerp(pale, .23 + .46 * t + .13 * Math.sin(a * 11 + seed) + .08 * Math.sin(t * 37 + a * 3));
      pushColor(c, col);
      if (i < levels && j < segments) { const q = i * (segments + 1) + j; idx.push(q, q + segments + 1, q + 1, q + 1, q + segments + 1, q + segments + 2); }
    }
  }
  if (variant === 3) {
    const inner = p.length / 3;
    for (let j = 0; j <= segments; j++) {
      const a = j / segments * TAU; p.push(Math.cos(a) * radius * .28, height - 1.15, Math.sin(a) * radius * .28); pushColor(c, cool);
    }
    for (let j = 0; j < segments; j++) { const q = levels * (segments + 1) + j; idx.push(q, inner + j, q + 1, q + 1, inner + j, inner + j + 1); }
    const center = p.length / 3; p.push(0, height - 1.35, 0); pushColor(c, cool);
    for (let j = 0; j < segments; j++) idx.push(center, inner + j + 1, inner + j);
  } else {
    const center = p.length / 3; p.push(variant === 2 ? radius * .18 : 0, height - (variant === 1 ? 1.1 : .53), variant === 2 ? -radius * .12 : 0); pushColor(c, cool);
    for (let j = 0; j < segments; j++) idx.push(center, levels * (segments + 1) + j + 1, levels * (segments + 1) + j);
  }
  return geometryFrom(p, c, idx);
}

function makeParticleMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.NormalBlending,
    uniforms: { pixelRatio: { value: 1 } },
    vertexShader: `attribute vec4 tint; attribute float size; varying vec4 vTint; uniform float pixelRatio;
      void main(){vTint=tint;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*pixelRatio*650.0/max(8.0,-mv.z),1.0,28.0);}`,
    fragmentShader: `varying vec4 vTint;void main(){float r=length(gl_PointCoord-0.5)*2.0;float a=(1.0-smoothstep(.1,1.0,r))*vTint.a;if(a<.005)discard;gl_FragColor=vec4(vTint.rgb,a);#include <colorspace_fragment>}`.replace(';#include', ';\n#include'),
  });
}

export function createRenderer(canvas, { quality = 'high', reducedMotion = false } = {}) {
  const low = quality === 'low', medium = quality === 'auto' || quality === 'medium' || quality === 'balanced';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, alpha: false, powerPreference: low ? 'low-power' : 'high-performance', preserveDrawingBuffer: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(palette.water, 1);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(palette.water);
  scene.fog = new THREE.FogExp2(palette.water, .0115);
  const env = environmentTexture(); scene.environment = env; scene.environmentIntensity = .75;
  const camera = new THREE.PerspectiveCamera(41, 1, .2, 210);
  const raycaster = new THREE.Raycaster(), swimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const screenVector = new THREE.Vector3(), rayHit = new THREE.Vector3(), rayNDC = new THREE.Vector2();
  const cameraCenter = new THREE.Vector3(0, 0, 0), cameraDesired = new THREE.Vector3(), cameraOffset = new THREE.Vector3(0, 49, 34);
  let width = 1, height = 1, pixelRatio = 1, lastTime = 0, disposed = false, lastEvent = 0, reefKey = '', frameCount = 0;
  let lastState = null, cameraReady = false, cameraZoom = 1;
  const sharedTime = { value: 0 };
  const geometries = new Set(), materials = new Set(), textures = new Set([env]);
  const ownG = g => (geometries.add(g), g), ownM = m => (materials.add(m), m);
  const material = (params) => ownM(new THREE.MeshPhysicalMaterial(params));

  const hemi = new THREE.HemisphereLight(0x9ac8cb, 0x182d3a, 1.45); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd6a0, 3.2);
  sun.position.set(-24, 48, -21); sun.target.position.set(0, -2, 0);
  sun.castShadow = !low; sun.shadow.mapSize.set(low ? 512 : medium ? 1024 : 2048, low ? 512 : medium ? 1024 : 2048);
  sun.shadow.camera.left = -39; sun.shadow.camera.right = 39; sun.shadow.camera.top = 39; sun.shadow.camera.bottom = -39;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 110; sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0x75baca, 1.8); rim.position.set(17, 11, 27); scene.add(rim);
  const reflectedSun = new THREE.DirectionalLight(0xffd5b3, .85); reflectedSun.position.set(18, 24, 38); scene.add(reflectedSun);

  const floorMat = material({ vertexColors: true, roughness: .93, metalness: .04, color: 0xffffff });
  floorMat.onBeforeCompile = shader => {
    shader.uniforms.dlsTime = sharedTime;
    shader.vertexShader = 'varying vec3 dlsWorld;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ndlsWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader = 'uniform float dlsTime; varying vec3 dlsWorld;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float grain=fract(sin(dot(floor(dlsWorld.xz*92.0),vec2(13.231,73.177)))*43758.5453);
      float ridge=sin(dlsWorld.x*.8+sin(dlsWorld.z*.56+dlsTime*.16)*2.1+dlsTime*.15);
      float crossR=sin(dlsWorld.z*.89+sin(dlsWorld.x*.62-dlsTime*.13)*1.7-dlsTime*.11);
      float lightNet=pow(max(0.0,1.0-abs(ridge*crossR)),26.0);
      diffuseColor.rgb*=.94+grain*.1;
      diffuseColor.rgb+=vec3(.11,.14,.115)*lightNet;`);
  };
  floorMat.customProgramCacheKey = () => 'dls-floor-caustics-v1';
  const floor = makeFloor(floorMat); floor.name = 'silt-floor'; ownG(floor.geometry); scene.add(floor);

  const rockMat = material({ vertexColors: true, roughness: .8, metalness: .045, color: 0xffffff });
  const coralMat = material({ vertexColors: true, roughness: .59, metalness: .03, clearcoat: .12, color: 0xffffff });
  const fanMat = material({ vertexColors: true, roughness: .68, side: THREE.DoubleSide, color: 0xffffff });
  const skinMat = material({ vertexColors: true, roughness: .39, metalness: .075, clearcoat: .32, clearcoatRoughness: .3, sheen: .45, sheenRoughness: .7, sheenColor: new THREE.Color(0xaa7569), color: 0xffffff });
  const finMat = material({ vertexColors: true, roughness: .53, metalness: .03, side: THREE.DoubleSide, clearcoat: .1, sheen: .3, color: 0xffffff });
  const mantleMat = material({ vertexColors: true, roughness: .47, metalness: .035, side: THREE.DoubleSide, clearcoat: .22, clearcoatRoughness: .36, sheen: .7, sheenRoughness: .65, sheenColor: new THREE.Color(0xba786b), color: 0xffffff });
  skinMat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 dlsSkin;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ndlsSkin=transformed;');
    shader.fragmentShader = 'varying vec3 dlsSkin;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float fineMark=sin(dlsSkin.x*61.0+sin(dlsSkin.z*37.0))*sin(dlsSkin.y*73.0+dlsSkin.z*43.0);
      float pigment=pow(max(0.0,fineMark),5.0);
      diffuseColor.rgb*=1.0-pigment*.18;`);
  };
  skinMat.customProgramCacheKey = () => 'dls-skin-chromatophores-v1';
  mantleMat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if(!gl_FrontFacing) diffuseColor.rgb*=vec3(.47,.52,.78);`);
  };
  mantleMat.customProgramCacheKey = () => 'dls-mantle-front-back-v1';
  const eyeMat = material({ color: palette.eye, roughness: .07, metalness: .3, clearcoat: 1, clearcoatRoughness: .04 });
  const irisMat = material({ color: palette.gold, roughness: .3, metalness: .15 });
  const eyeRimMat = material({ color: 0xbca58f, roughness: .51, metalness: .04 });
  const mouthMat = material({ color: 0x15313a, roughness: .7 });
  const veinMat = ownM(new THREE.LineBasicMaterial({ color: 0xf3c2a0, transparent: true, opacity: .36, depthWrite: false }));
  const eyeGeo = ownG(new THREE.SphereGeometry(1, low ? 12 : 20, low ? 8 : 14));
  const rimGeo = ownG(new THREE.TorusGeometry(1, .1, 6, 24));
  const playerCore = ownG(spindleGeometry('player'));
  const watcherCore = ownG(spindleGeometry('watcher'));
  const rusherCore = ownG(spindleGeometry('rusher'));
  const tailGeo = ownG(finGeometry(2.2, .4, .18));
  const wingGeo = ownG(finGeometry(1.75, .78, .35));
  const plateGeo = ownG(shellPlateGeometry());
  const fluteGeo = ownG(fluteGeometry());
  const scenery = new THREE.Group(), reefs = new THREE.Group(); scenery.name = 'non-colliding-ecology'; reefs.name = 'solid-reef-pillars'; scene.add(scenery, reefs);
  const dummy = new THREE.Object3D(), matrix = new THREE.Matrix4(), random = randomSource(0x2f68a5);

  // Specific mineral ecology. Decorative growth stays below the active swim plane
  // or beyond the basin's reachable edge; only contract reefs obstruct play.
  const flutes = new THREE.InstancedMesh(fluteGeo, rockMat, low ? 88 : 148);
  for (let i = 0; i < flutes.count; i++) {
    const a = random() * TAU, r = i < flutes.count * .76 ? 30 + random() * 17 : 8 + random() * 20;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const size = r > 29 ? .35 + random() * .7 : .13 + random() * .3;
    dummy.position.set(x, floorHeight(x, z) - .1, z); dummy.rotation.set((random() - .5) * .32, random() * TAU, (random() - .5) * .3);
    dummy.scale.set(size * (.65 + random() * .5), size * (.65 + random() * 1.2), size); dummy.updateMatrix(); flutes.setMatrixAt(i, dummy.matrix);
  }
  flutes.castShadow = !low; flutes.receiveShadow = true; scenery.add(flutes);

  const coralPieces = { p: [], c: [] };
  function coralBranch(root, dir, length, radius, depth, seed) {
    const points = [root.clone()];
    for (let k = 1; k <= 4; k++) {
      const t = k / 4;
      points.push(root.clone().addScaledVector(dir, length * t).add(new THREE.Vector3(Math.sin(t * 2.7 + seed) * length * .09 * t, .12 * length * Math.sin(t * Math.PI), Math.cos(t * 2 + seed) * length * .09 * t)));
    }
    const radii = points.map((_, k) => radius * (1 - .65 * k / 4));
    const geo = taperedTube(points, radii, depth > 1 ? 0x8e4943 : 0xbd715b, 6);
    appendGeometry(coralPieces, geo, matrix.identity()); geo.dispose();
    if (depth > 0) for (let b = 0; b < 2; b++) {
      const nd = dir.clone().add(new THREE.Vector3((b ? 1 : -1) * (.34 + random() * .4), .1, (random() - .5) * .8)).normalize();
      coralBranch(points[b ? 4 : 3], nd, length * (.56 + random() * .14), radius * .5, depth - 1, seed + b + 1);
    }
  }
  for (let i = 0; i < (low ? 30 : 48); i++) {
    const a = random() * TAU, r = i < 28 ? 29 + random() * 13 : 9 + random() * 17;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, length = r > 28 ? 1.1 + random() * 1.6 : .9 + random() * .45;
    coralBranch(new THREE.Vector3(x, floorHeight(x, z), z), new THREE.Vector3((random() - .5) * .4, 1, (random() - .5) * .4).normalize(), length, .07 + length * .035, low ? 2 : 3, random() * 20);
  }
  const coral = new THREE.Mesh(ownG(geometryFrom(coralPieces.p, coralPieces.c)), coralMat); coral.name = 'red-filter-colonies'; coral.castShadow = !low; scenery.add(coral);

  const fans = { p: [], c: [] }, fanRibs = [];
  for (let f = 0; f < (low ? 17 : 28); f++) {
    const a = random() * TAU, interior = f > 19, r = interior ? 12 + random() * 14 : 31 + random() * 12, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const yaw = random() * TAU, w = interior ? 1.1 + random() * .8 : 1.5 + random() * 2.4, h = interior ? 1.9 + random() * .7 : 2.4 + random() * 3.5, base = floorHeight(x, z);
    const rows = 12, cols = 28, p = [], c = [], idx = [], red = new THREE.Color(f % 3 ? 0x9a574f : 0x697b70), edge = new THREE.Color(0xd09a74);
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
      const t = i / rows, phi = (j / cols - .5) * Math.PI * .93;
      const xx = Math.sin(phi) * w * t, yy = Math.cos(phi) * h * t;
      const zz = Math.sin(phi * 13) * .1 * t + .25 * t * t;
      p.push(x + xx * Math.cos(yaw) + zz * Math.sin(yaw), base + yy, z - xx * Math.sin(yaw) + zz * Math.cos(yaw));
      pushColor(c, colorLerp(red, edge, .2 + Math.pow(Math.abs(Math.cos(phi * 13)), 9) * .3 + t * .2));
      if (i < rows && j < cols) { const q = i * (cols + 1) + j; idx.push(q, q + 1, q + cols + 1, q + 1, q + cols + 2, q + cols + 1); }
    }
    const g = geometryFrom(p, c, idx); appendGeometry(fans, g, matrix.identity()); g.dispose();
  }
  const fanMesh = new THREE.Mesh(ownG(geometryFrom(fans.p, fans.c)), fanMat); fanMesh.name = 'radial-fan-colonies'; scenery.add(fanMesh);

  const outerPieces = { p: [], c: [] };
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * TAU + (random() - .5) * .18, r = 38 + random() * 9;
    const rg = makeRockGeometry(2.2 + random() * 4, 2.1 + random() * 6, i * .71, 28, 18);
    matrix.makeTranslation(Math.cos(a) * r, -1.2 + random(), Math.sin(a) * r);
    appendGeometry(outerPieces, rg, matrix); rg.dispose();
  }
  const outskirts = new THREE.Mesh(ownG(geometryFrom(outerPieces.p, outerPieces.c)), rockMat); outskirts.receiveShadow = true; scenery.add(outskirts);

  // Marine snow and small local swimmers provide distance and drift without
  // looking like objectives. Their arrays have fixed bounds.
  const snowCount = low ? 230 : medium ? 450 : 720;
  const snowP = new Float32Array(snowCount * 3), snowC = new Float32Array(snowCount * 4), snowS = new Float32Array(snowCount), snowSeed = [];
  for (let i = 0; i < snowCount; i++) {
    snowSeed.push({ x: (random() - .5) * 95, y: -3 + random() * 16, z: (random() - .5) * 95, phase: random() * TAU });
    snowC.set([.5 + random() * .2, .69 + random() * .16, .65 + random() * .18, .13 + random() * .27], i * 4); snowS[i] = .035 + random() * .09;
  }
  const snowGeo = ownG(new THREE.BufferGeometry()); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowP, 3)); snowGeo.setAttribute('tint', new THREE.BufferAttribute(snowC, 4)); snowGeo.setAttribute('size', new THREE.BufferAttribute(snowS, 1));
  snowGeo.getAttribute('position').setUsage(THREE.DynamicDrawUsage);
  const particleMat = ownM(makeParticleMaterial()), snow = new THREE.Points(snowGeo, particleMat); snow.frustumCulled = false; scene.add(snow);

  const minnowGeo = ownG(spindleGeometry('rusher', 8, 8));
  const minnowMat = material({ color: 0x80a3a3, roughness: .45, metalness: .16, transparent: true, opacity: .64 });
  const minnows = new THREE.InstancedMesh(minnowGeo, minnowMat, low ? 42 : 86), minnowSeeds = [];
  for (let i = 0; i < minnows.count; i++) minnowSeeds.push({ group: i % 4, phase: random() * TAU, distance: random() * 3.3, scale: .1 + random() * .12, height: -2.4 + random() * .7 });
  scene.add(minnows);

  const rayMat = ownM(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { dlsTime: sharedTime },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `varying vec2 vUv;uniform float dlsTime;void main(){float edge=pow(max(0.0,sin(vUv.x*3.14159265)),3.0);float a=edge*(1.0-vUv.y)*.035*(.8+.2*sin(vUv.y*12.0+dlsTime*.2));gl_FragColor=vec4(.64,.75,.64,a);\n#include <colorspace_fragment>\n}`,
  }));
  if (!low) {
    const rayGeo = ownG(new THREE.PlaneGeometry(3, 42, 1, 1));
    for (let i = 0; i < 7; i++) { const beam = new THREE.Mesh(rayGeo, rayMat); beam.position.set(-29 + i * 8, 10, -21 + i * 4); beam.rotation.set(-.22, .7, -.3); beam.scale.x = 1 + random() * .8; scene.add(beam); }
  }

  // A geometry-bound radial mantle. Rim ruffling is inward, at most 2 percent;
  // the authoritative extent is always the simulation's radius.
  function makeMantle(seed = 0, companion = false) {
    const sectors = companion || low ? 48 : 84, rings = companion || low ? 12 : 20;
    const positions = new Float32Array((sectors + 1) * (rings + 1) * 3), colors = [], indices = [];
    const cream = new THREE.Color(0xe6c2a0), vermilion = new THREE.Color(0xc85143), wine = new THREE.Color(0x75364e), col = new THREE.Color();
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= sectors; j++) {
      const u = i / rings, a = j / sectors * TAU;
      const rib = Math.pow(.5 + .5 * Math.cos(a * 12 + Math.sin(u * 4) * .5), 18);
      col.copy(cream).lerp(vermilion, smooth(.1, .6, u));
      col.lerp(wine, smooth(.73, 1, u) * .7);
      const ringPattern = Math.exp(-((u - .59) ** 2) / .008) * (.5 + .5 * Math.cos(a * 4 + .3));
      col.lerp(wine, ringPattern * .58);
      col.lerp(cream, rib * .3 + smooth(.965, 1, u) * .55);
      col.multiplyScalar(.92 + .08 * Math.sin(u * 113 + a * 5) * Math.cos(a * 31));
      pushColor(colors, col);
      if (i < rings && j < sectors) { const q = i * (sectors + 1) + j; indices.push(q, q + 1, q + sectors + 1, q + 1, q + sectors + 2, q + sectors + 1); }
    }
    const geo = ownG(geometryFrom(positions, colors, indices)); geo.getAttribute('position').setUsage(THREE.DynamicDrawUsage);
    const mesh = new THREE.Mesh(geo, mantleMat); mesh.name = 'front-vermilion-radial-mantle'; mesh.castShadow = !low;
    const veins = [];
    for (let rib = 0; rib < 12; rib++) {
      const a = rib / 12 * TAU;
      for (let k = 0; k < 9; k++) veins.push([.1 + k / 10, a], [.1 + (k + 1) / 10, a + .025 * Math.sin(k)]);
      for (let k = 3; k < 9; k += 2) for (const sign of [-1, 1]) veins.push([k / 10, a], [(k + 1.2) / 10, a + sign * .12]);
    }
    const veinPositions = new Float32Array(veins.length * 3), veinGeo = ownG(new THREE.BufferGeometry()); veinGeo.setAttribute('position', new THREE.BufferAttribute(veinPositions, 3).setUsage(THREE.DynamicDrawUsage));
    const veinMesh = new THREE.LineSegments(veinGeo, veinMat); veinMesh.frustumCulled = false;
    const ribCount = companion ? 6 : 12, ribSegments = companion ? 10 : 16, ribSides = 5;
    const ribPositions = new Float32Array(ribCount * (ribSegments + 1) * ribSides * 3), ribColors = [], ribIndices = [];
    for (let rib = 0; rib < ribCount; rib++) for (let k = 0; k <= ribSegments; k++) for (let side = 0; side < ribSides; side++) {
      pushColor(ribColors, colorLerp(wine, cream, .2 + .63 * k / ribSegments));
      if (k < ribSegments) { const q = (rib * (ribSegments + 1) + k) * ribSides + side, next = (rib * (ribSegments + 1) + k) * ribSides + (side + 1) % ribSides; ribIndices.push(q, next, q + ribSides, next, next + ribSides, q + ribSides); }
    }
    const ribGeo = ownG(geometryFrom(ribPositions, ribColors, ribIndices)); ribGeo.getAttribute('position').setUsage(THREE.DynamicDrawUsage);
    const ribMesh = new THREE.Mesh(ribGeo, skinMat); ribMesh.name = 'muscular-mantle-rays'; ribMesh.frustumCulled = false;
    const v = new THREE.Vector3();
    function point(u, a, radius, open, time, out) {
      const scallop = 1 - .01 * (1 + Math.cos(a * 12));
      const radial = u * radius * (1 - u * u * (1 - scallop));
      const pressure = Math.sin(time * 3.1 + a * 4 - u * 5 + seed) * .023 * u * u * (.2 + .8 * open);
      const rib = Math.cos(a * 12 + (1 - open) * u * .2) * (.062 * (1 - open) + .02 * open) * u;
      // Dense axial pleats emerge on folding. The bounded relief and muscular
      // rays together remain inside the declared 0.16 axial thickness.
      const raw = .02 * (1 - u) + rib + pressure + .02 * (1 - open) * Math.sin(u * Math.PI);
      const x = .055 * Math.tanh(raw / .055);
      return out.set(x, Math.sin(a) * radial, Math.cos(a) * radial);
    }
    return { mesh, veins: veinMesh, ribs: ribMesh, dispose() { geometries.delete(geo); geometries.delete(veinGeo); geometries.delete(ribGeo); geo.dispose(); veinGeo.dispose(); ribGeo.dispose(); }, update(radius, open, time) {
      for (let i = 0; i <= rings; i++) for (let j = 0; j <= sectors; j++) {
        const q = (i * (sectors + 1) + j) * 3; point(i / rings, j / sectors * TAU, radius, open, time, v); positions[q] = v.x; positions[q + 1] = v.y; positions[q + 2] = v.z;
      }
      geo.getAttribute('position').needsUpdate = true; geo.computeVertexNormals();
      geo.boundingSphere = geo.boundingSphere || new THREE.Sphere(); geo.boundingSphere.center.set(0, 0, 0); geo.boundingSphere.radius = radius + .1;
      for (let i = 0; i < veins.length; i++) { point(veins[i][0], veins[i][1], radius, open, time, v); veinPositions[i * 3] = v.x + .012; veinPositions[i * 3 + 1] = v.y; veinPositions[i * 3 + 2] = v.z; }
      veinGeo.getAttribute('position').needsUpdate = true;
      for (let rib = 0; rib < ribCount; rib++) for (let k = 0; k <= ribSegments; k++) {
        const u = .13 + k / ribSegments * .845, a = rib / ribCount * TAU, thickness = (.019 + .003 * (1 - u)) * Math.sqrt(radius / 3.4);
        point(u, a, radius, open, time, v);
        for (let side = 0; side < ribSides; side++) {
          const f = side / ribSides * TAU, q = ((rib * (ribSegments + 1) + k) * ribSides + side) * 3;
          ribPositions[q] = v.x + thickness * Math.cos(f) + .004;
          ribPositions[q + 1] = v.y + Math.cos(a) * thickness * Math.sin(f);
          ribPositions[q + 2] = v.z - Math.sin(a) * thickness * Math.sin(f);
        }
      }
      ribGeo.getAttribute('position').needsUpdate = true; ribGeo.computeVertexNormals();
    } };
  }

  function addEyes(group, scale, kind = 'player') {
    const eyes = [];
    for (const side of [-1, 1]) {
      const eyegroup = new THREE.Group();
      const big = kind === 'player' ? .17 : kind === 'rusher' ? .12 : .2;
      eyegroup.position.set((kind === 'player' ? .48 : .65) * scale, .24 * scale, side * (kind === 'player' ? .47 : .59) * scale);
      eyegroup.rotation.y = side > 0 ? .62 : Math.PI - .62;
      const eye = new THREE.Mesh(eyeGeo, eyeMat); eye.scale.set(big * scale, big * 1.08 * scale, big * .8 * scale); eyegroup.add(eye);
      const rim = new THREE.Mesh(rimGeo, eyeRimMat); rim.scale.setScalar(big * 1.04 * scale); rim.position.z = big * .18 * scale; eyegroup.add(rim);
      const iris = new THREE.Mesh(eyeGeo, irisMat); iris.position.z = big * .69 * scale; iris.scale.set(big * .49 * scale, big * .77 * scale, big * .2 * scale); eyegroup.add(iris);
      const pupil = new THREE.Mesh(eyeGeo, eyeMat); pupil.position.z = big * .87 * scale; pupil.scale.set(big * .14 * scale, big * .64 * scale, big * .08 * scale); eyegroup.add(pupil);
      group.add(eyegroup); eyes.push({ group: eyegroup, iris, side });
    }
    return eyes;
  }

  function makePlayer(isCompanion = false, id = 0) {
    const group = new THREE.Group(), body = new THREE.Mesh(playerCore, skinMat); group.name = isCompanion ? 'small-animal' : 'player'; body.name = 'muscular-core'; body.castShadow = !low; group.add(body);
    const mantle = makeMantle(id * .713, isCompanion); group.add(mantle.mesh, mantle.veins, mantle.ribs);
    const tail = [];
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(tailGeo, finMat); fin.position.set(-.54, i < 2 ? .1 : -.18, i % 2 ? -.19 : .19); fin.rotation.x = i * Math.PI / 2; fin.rotation.y = i % 2 ? -.15 : .15; fin.scale.set(isCompanion ? .9 : 1.25, .85, .7); group.add(fin); tail.push(fin);
    }
    const eyes = addEyes(group, 1, 'player');
    scene.add(group);
    return { group, body, mantle, tail, eyes, companion: isCompanion, remove() { scene.remove(group); mantle.dispose(); }, update(p, time) {
      const size = isCompanion ? .38 : 1;
      group.position.set(finite(p.x), isCompanion ? -.25 : 0, finite(p.y)); group.rotation.y = -finite(p.angle);
      group.scale.setScalar(size);
      const open = clamp(finite(p.open, isCompanion ? .17 : 0), 0, 1), radius = finite(p.radius, mix(.78, 3.4, open));
      mantle.update(isCompanion ? 1.28 : radius, open, time);
      const speed = Math.hypot(finite(p.vx), finite(p.vy));
      body.scale.set(1 + Math.min(.07, speed * .004), 1.2, 1.2);
      const blink = !isCompanion && p.invulnerable > 0 && Math.sin(time * 29) > .25;
      body.visible = true; mantle.mesh.visible = true;
      group.position.y += blink ? .04 : 0;
      for (let i = 0; i < tail.length; i++) {
        tail[i].rotation.y = (i % 2 ? -.15 : .15) + Math.sin(time * (5 + speed * .15) + i * 1.7) * (.1 + speed * .008);
        tail[i].rotation.z = Math.sin(time * 4 + i * 1.3) * .08 + finite(p.stroke) * .07;
      }
      if (isCompanion && p.covered) group.position.y -= .1;
    } };
  }
  const player = makePlayer(), companionViews = new Map(), enemyViews = new Map();

  function makeEnemy(e) {
    const kind = e.type, boss = kind === 'boss', rusher = kind === 'rusher';
    const group = new THREE.Group(), articulation = new THREE.Group(); group.name = `predator-${kind}`; group.add(articulation);
    const radius = finite(e.radius, boss ? 2.45 : rusher ? 1.38 : 1.12);
    const body = new THREE.Mesh(rusher ? rusherCore : watcherCore, skinMat); body.scale.setScalar(radius); body.castShadow = !low; articulation.add(body);
    const eyes = addEyes(articulation, radius, rusher ? 'rusher' : 'watcher');
    const mouth = new THREE.Mesh(eyeGeo, mouthMat); mouth.scale.set(.12 * radius, .22 * radius, .37 * radius); mouth.position.set(.89 * radius, -.15 * radius, 0); articulation.add(mouth);
    const fins = [];
    for (const side of [-1, 1]) {
      for (let k = 0; k < (boss ? 3 : rusher ? 1 : 2); k++) {
        const fin = new THREE.Mesh(wingGeo, finMat); fin.scale.set(radius * (rusher ? 1.05 : .9), radius, radius * (rusher ? .6 : .9));
        fin.position.set((.1 - k * .46) * radius, -.04 * radius, side * .6 * radius); fin.rotation.x = side * .25; fin.rotation.y = side * .4; fin.castShadow = !low; articulation.add(fin); fins.push({ mesh: fin, side, k });
      }
    }
    const tail = new THREE.Mesh(tailGeo, finMat); tail.position.set(-.93 * radius, 0, 0); tail.scale.set(radius * .9, radius, radius * (rusher ? .8 : 1)); articulation.add(tail);
    const plateCount = boss ? 18 : rusher ? 10 : 8;
    const plates = new THREE.InstancedMesh(plateGeo, rockMat, plateCount);
    for (let i = 0; i < plateCount; i++) {
      const row = Math.floor(i / 2), side = i % 2 ? 1 : -1, t = row / (plateCount / 2 - 1);
      dummy.position.set(mix(.57, -.85, t) * radius, (.58 + .1 * Math.sin(t * Math.PI)) * radius, side * .22 * radius);
      dummy.rotation.set(side * .32, Math.PI + side * .13, -.18); dummy.scale.set(radius * (boss ? .5 : .3), radius * (boss ? .4 : .25), radius * (boss ? .48 : .32)); dummy.updateMatrix(); plates.setMatrixAt(i, dummy.matrix);
    }
    plates.castShadow = !low; articulation.add(plates);
    const preparation = boss ? new THREE.InstancedMesh(plateGeo, rockMat, 10) : null;
    if (preparation) { preparation.castShadow = !low; preparation.frustumCulled = false; scene.add(preparation); }
    scene.add(group);
    return { group, articulation, radius, preparation, update(enemy, time) {
      group.position.set(finite(enemy.x), -.06, finite(enemy.y)); group.rotation.y = -finite(enemy.angle);
      const state = enemy.state, tell = clamp(finite(enemy.tell), 0, 1), speed = Math.hypot(finite(enemy.vx), finite(enemy.vy)), suspicion = clamp(finite(enemy.suspicion), 0, 1);
      const gathering = state === 'gather' || state === 'focus', recoil = state === 'recoil', commit = state === 'commit';
      articulation.scale.set(gathering ? 1 - tell * .09 : commit ? 1.08 : recoil ? .93 : 1, 1, gathering ? 1 + tell * .06 : 1);
      articulation.rotation.z = recoil ? Math.sin(time * 13) * .025 : Math.sin(time * 1.6 + radius) * .015;
      for (const f of fins) {
        const stroke = Math.sin(time * (3.8 + speed * .08) - f.k * .8) * .12;
        f.mesh.rotation.x = f.side * (.25 + (gathering ? tell * .62 : recoil ? -.55 : commit ? -.18 : 0) + stroke + suspicion * .16);
        f.mesh.rotation.y = f.side * (.4 + (gathering ? tell * .28 : commit ? -.22 : 0));
      }
      tail.rotation.y = Math.sin(time * (4 + speed * .13)) * (.1 + speed * .007);
      for (const eye of eyes) eye.iris.scale.y = radius * (rusher ? .12 : .2) * .77 * (state === 'stunned' ? .23 : gathering ? 1.15 : 1) * (1 - suspicion * .62);
      if (state === 'leaving' || enemy.resolved) group.position.y -= Math.min(2.5, finite(enemy.stateTime) * .35);
      if (preparation) {
        const memories = (enemy.memoryAngles || []).slice(-2);
        preparation.count = memories.length * 5;
        for (let i = 0; i < memories.length; i++) {
          const angle = typeof memories[i] === 'number' ? memories[i] : finite(memories[i].angle);
          for (let j = 0; j < 5; j++) {
            const a = angle + (j - 2) * .19;
            dummy.position.set(enemy.x + Math.cos(a) * radius * .7, radius * .52 + .1, enemy.y + Math.sin(a) * radius * .7);
            dummy.rotation.set(0, -a, -.4); dummy.scale.set(radius * .42, radius * .5, radius * .27); dummy.updateMatrix(); preparation.setMatrixAt(i * 5 + j, dummy.matrix);
          }
        }
        preparation.instanceMatrix.needsUpdate = true;
      }
    }, remove() { scene.remove(group); if (preparation) { scene.remove(preparation); preparation.dispose(); } plates.dispose(); } };
  }

  const wakeCapacity = 16, wakeSegments = 20, wakeP = new Float32Array(wakeCapacity * wakeSegments * 6 * 3), wakeC = new Float32Array(wakeCapacity * wakeSegments * 6 * 3);
  const wakeGeo = ownG(new THREE.BufferGeometry()); wakeGeo.setAttribute('position', new THREE.BufferAttribute(wakeP, 3).setUsage(THREE.DynamicDrawUsage)); wakeGeo.setAttribute('color', new THREE.BufferAttribute(wakeC, 3).setUsage(THREE.DynamicDrawUsage));
  const wakeMat = ownM(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  const wakeMesh = new THREE.Mesh(wakeGeo, wakeMat); wakeMesh.frustumCulled = false; scene.add(wakeMesh);

  const effectCapacity = low ? 160 : 360, effectP = new Float32Array(effectCapacity * 3), effectC = new Float32Array(effectCapacity * 4), effectS = new Float32Array(effectCapacity), effects = [];
  const effectGeo = ownG(new THREE.BufferGeometry()); effectGeo.setAttribute('position', new THREE.BufferAttribute(effectP, 3).setUsage(THREE.DynamicDrawUsage)); effectGeo.setAttribute('tint', new THREE.BufferAttribute(effectC, 4).setUsage(THREE.DynamicDrawUsage)); effectGeo.setAttribute('size', new THREE.BufferAttribute(effectS, 1).setUsage(THREE.DynamicDrawUsage));
  const effectPoints = new THREE.Points(effectGeo, particleMat); effectPoints.frustumCulled = false; scene.add(effectPoints);

  function syncReefs(state) {
    const key = (state.reefs || []).map(r => `${r.x},${r.y},${r.radius}`).join(';');
    if (key === reefKey) return; reefKey = key;
    while (reefs.children.length) { const item = reefs.children[0]; item.traverse(o => { if (o.geometry && ![fluteGeo, plateGeo].includes(o.geometry)) { geometries.delete(o.geometry); o.geometry.dispose(); } }); reefs.remove(item); }
    for (let i = 0; i < (state.reefs || []).length; i++) {
      const reef = state.reefs[i], group = new THREE.Group(); group.position.set(reef.x, 0, reef.y);
      const rock = new THREE.Mesh(ownG(makeRockGeometry(reef.radius, Math.min(3.6, finite(reef.height, 5) * .6), i * 3.71, 48, 26, i + 1)), rockMat); rock.castShadow = !low; rock.receiveShadow = true; group.add(rock);
      const crownCount = i === 0 ? 5 : i === 1 ? 3 : 0;
      if (crownCount) {
        const crowns = new THREE.InstancedMesh(fluteGeo, rockMat, crownCount);
        for (let j = 0; j < crownCount; j++) {
          const a = (j / crownCount * .6 + i * .4) * TAU, r = reef.radius * (.33 + .17 * Math.sin(j * 5));
          dummy.position.set(Math.cos(a) * r + (i === 1 ? reef.radius * .16 : 0), Math.min(3.6, finite(reef.height, 5) * .6) - .55 + .18 * Math.sin(a * 5 + i * 3.71), Math.sin(a) * r);
          dummy.rotation.set(Math.cos(a) * .2, a, Math.sin(a) * .22); dummy.scale.set(.18 + (j % 3) * .08, .17 + (j % 4) * .08, .2); dummy.updateMatrix(); crowns.setMatrixAt(j, dummy.matrix);
        }
        crowns.castShadow = !low; group.add(crowns);
      }
      const skirt = new THREE.InstancedMesh(fluteGeo, rockMat, 13);
      for (let j = 0; j < 13; j++) {
        const a = j / 13 * TAU + i, r = reef.radius * (1.04 + .12 * Math.sin(j * 4.1));
        dummy.position.set(Math.cos(a) * r, -4.55 + .14 * Math.sin(j), Math.sin(a) * r);
        dummy.rotation.set(Math.cos(a) * .32, a, Math.sin(a) * .32); dummy.scale.set(.13 + .06 * (j % 3), .47 + .13 * (j % 4), .16); dummy.updateMatrix(); skirt.setMatrixAt(j, dummy.matrix);
      }
      skirt.castShadow = !low; group.add(skirt); reefs.add(group);
    }
  }

  function updateCamera(state, dt) {
    const p = state.player || { x: 0, y: 0, vx: 0, vy: 0 }, aspect = width / height;
    const portrait = aspect < .9, title = state.presentation === 'title';
    const tracking = portrait ? .7 : reducedMotion ? .08 : .2, limit = portrait ? 16 : 4;
    if (title) cameraDesired.set(p.x - (aspect > 1.1 ? 8.7 : 0), 0, p.y + (portrait ? 2 : 0));
    else cameraDesired.set(clamp(p.x * tracking + finite(p.vx) * (reducedMotion ? 0 : .075), -limit, limit), 0, clamp(p.y * tracking + finite(p.vy) * (reducedMotion ? 0 : .055), -limit, limit));
    const zoomTarget = title ? (portrait ? .73 : .59) : 1;
    if (!cameraReady) { cameraCenter.copy(cameraDesired); cameraZoom = zoomTarget; cameraReady = true; } else {
      const ease = 1 - Math.exp(-Math.max(0, dt) * (reducedMotion ? 7 : 4.5));
      cameraCenter.lerp(cameraDesired, ease); cameraZoom = mix(cameraZoom, zoomTarget, ease);
    }
    // Portrait deliberately keeps animals large; off-screen threat indicators are
    // supplied by the app through project(), not by rotating the camera.
    const distanceScale = aspect < .68 ? 1.12 : aspect < 1.05 ? 1.16 : 1;
    camera.position.copy(cameraCenter).addScaledVector(cameraOffset, distanceScale * cameraZoom);
    camera.lookAt(cameraCenter.x, -1.25, cameraCenter.z);
    camera.updateMatrixWorld();
  }

  function updateWakes(state, time) {
    let q = 0;
    for (const w of (state.wakes || []).slice(-wakeCapacity)) {
      const life = Math.max(.1, finite(w.life, 2.4)), fade = clamp(1 - finite(w.age) / life, 0, 1), a = finite(w.angle), nx = Math.cos(a), nz = Math.sin(a), tx = -nz, tz = nx;
      const len = finite(w.length, 6), breadth = finite(w.width, 1.5), strength = clamp(finite(w.strength, 1), 0, 3);
      const vertices = [];
      for (let i = 0; i <= wakeSegments; i++) {
        const u = i / wakeSegments, along = (u - .5) * len, curl = Math.sin(u * 8 - time * 2 + finite(w.id)) * breadth * .1;
        for (const side of [-1, 1]) {
          const cross = curl + side * breadth * (.27 + .55 * u), y = -.2 + .04 * Math.sin(u * 15 - time * 2);
          vertices.push([w.x + nx * along + tx * cross, y, w.y + nz * along + tz * cross, fade * Math.sin(u * Math.PI) * Math.min(1, strength * .65)]);
        }
      }
      for (let i = 0; i < wakeSegments; i++) for (const v of [vertices[i * 2], vertices[i * 2 + 1], vertices[i * 2 + 2], vertices[i * 2 + 1], vertices[i * 2 + 3], vertices[i * 2 + 2]]) {
        wakeP[q * 3] = v[0]; wakeP[q * 3 + 1] = v[1]; wakeP[q * 3 + 2] = v[2]; wakeC[q * 3] = v[3] * .38; wakeC[q * 3 + 1] = v[3] * .64; wakeC[q * 3 + 2] = v[3] * .6; q++;
      }
    }
    wakeGeo.setDrawRange(0, q); wakeGeo.getAttribute('position').needsUpdate = true; wakeGeo.getAttribute('color').needsUpdate = true;
  }

  function updateEffects(state, dt) {
    for (const event of state.events || []) {
      if (event.id <= lastEvent) continue;
      lastEvent = event.id;
      if (!['feint', 'impact', 'hurt', 'open', 'fold', 'cover'].includes(event.type)) continue;
      const count = event.type === 'feint' ? 35 : event.type === 'impact' || event.type === 'hurt' ? 26 : event.type === 'cover' ? 7 : 12;
      for (let i = 0; i < count && effects.length < effectCapacity; i++) {
        const a = random() * TAU, speed = (.7 + random() * 2.7) * (event.type === 'feint' ? 1.4 : 1), warm = event.type === 'hurt' || event.type === 'impact';
        effects.push({ x: finite(event.x), y: .2 + random() * .5, z: finite(event.y), vx: Math.cos(a) * speed, vy: (random() - .35) * 1.3, vz: Math.sin(a) * speed, age: 0, life: .65 + random() * .85, size: .045 + random() * .13, warm });
      }
    }
    for (let i = effects.length - 1; i >= 0; i--) {
      const e = effects[i]; e.age += dt; if (e.age >= e.life) { effects.splice(i, 1); continue; }
      e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.vx *= Math.exp(-dt * 1.8); e.vz *= Math.exp(-dt * 1.8);
    }
    effects.forEach((e, i) => { effectP.set([e.x, e.y, e.z], i * 3); effectC.set(e.warm ? [.78, .58, .4, .62 * (1 - e.age / e.life)] : [.58, .8, .76, .5 * (1 - e.age / e.life)], i * 4); effectS[i] = e.size; });
    effectGeo.setDrawRange(0, effects.length); effectGeo.getAttribute('position').needsUpdate = true; effectGeo.getAttribute('tint').needsUpdate = true; effectGeo.getAttribute('size').needsUpdate = true;
  }

  function updateEcology(time) {
    for (let i = 0; i < snowCount; i++) { const s = snowSeed[i]; snowP[i * 3] = s.x + Math.sin(time * .1 + s.phase) * .75 + Math.sin(time * .02 + s.phase * 2) * 1.2; snowP[i * 3 + 1] = s.y + Math.sin(time * .17 + s.phase) * .3; snowP[i * 3 + 2] = s.z + Math.cos(time * .07 + s.phase) * .8; }
    snowGeo.getAttribute('position').needsUpdate = true;
    for (let i = 0; i < minnows.count; i++) {
      const s = minnowSeeds[i], a = s.group / 4 * TAU + time * .018, r = 21 + Math.sin(time * .04 + s.group) * 3;
      dummy.position.set(Math.cos(a) * r + Math.sin(s.phase + time * .27) * s.distance, s.height + Math.sin(time * 1.1 + s.phase) * .08, Math.sin(a) * r + Math.cos(s.phase + time * .25) * s.distance);
      dummy.rotation.set(0, -a - Math.PI / 2 + Math.sin(time * .4 + s.phase) * .25, Math.sin(time * 5 + s.phase) * .08); dummy.scale.set(s.scale * 1.8, s.scale * .7, s.scale); dummy.updateMatrix(); minnows.setMatrixAt(i, dummy.matrix);
    }
    minnows.instanceMatrix.needsUpdate = true;
  }

  function render(state, dt = 1 / 60) {
    if (disposed || !state || !state.player) return;
    lastState = state; dt = clamp(finite(dt, 1 / 60), 0, .05);
    const time = finite(state.time, lastTime + dt);
    if (time < lastTime - .05) { lastEvent = 0; effects.length = 0; }
    lastTime = time; sharedTime.value = time;
    syncReefs(state); updateCamera(state, dt); updateEcology(time); updateWakes(state, time); updateEffects(state, dt);
    player.update(state.player, time);
    const enemyIds = new Set();
    for (const enemy of state.enemies || []) {
      enemyIds.add(enemy.id);
      let view = enemyViews.get(enemy.id); if (!view) { view = makeEnemy(enemy); enemyViews.set(enemy.id, view); }
      view.update(enemy, time);
    }
    for (const [id, view] of enemyViews) if (!enemyIds.has(id)) { view.remove(); enemyViews.delete(id); }
    const friendIds = new Set();
    for (const friend of state.companions || []) {
      friendIds.add(friend.id);
      let view = companionViews.get(friend.id); if (!view) { view = makePlayer(true, friend.id.length || friend.id || 1); companionViews.set(friend.id, view); }
      view.update(friend, time);
    }
    for (const [id, view] of companionViews) if (!friendIds.has(id)) { view.remove(); companionViews.delete(id); }
    const late = clamp(finite(state.stage) / 4, 0, 1);
    sun.intensity = 3.2 - late * .3;
    rim.intensity = 1.8 + late * .25;
    renderer.render(scene, camera); frameCount++;
  }

  function resize(w = canvas.clientWidth || 960, h = canvas.clientHeight || 640, dpr = globalThis.devicePixelRatio || 1) {
    width = Math.max(1, finite(w, 960)); height = Math.max(1, finite(h, 640)); pixelRatio = clamp(finite(dpr, 1), .75, low ? 1 : medium ? 1.4 : 1.75);
    renderer.setPixelRatio(pixelRatio); renderer.setSize(width, height, false); camera.aspect = width / height;
    camera.fov = width / height < .9 ? 44 : 41; camera.updateProjectionMatrix(); particleMat.uniforms.pixelRatio.value = pixelRatio;
    if (lastState) updateCamera(lastState, 0); else { camera.position.copy(cameraOffset); camera.lookAt(0, -1.25, 0); camera.updateMatrixWorld(); }
  }

  function project(x, y, heightAbovePlane = 0) {
    screenVector.set(x, heightAbovePlane, y).project(camera);
    return { x: (screenVector.x + 1) * .5 * width, y: (1 - screenVector.y) * .5 * height, visible: screenVector.z > -1 && screenVector.z < 1 && Math.abs(screenVector.x) <= 1 && Math.abs(screenVector.y) <= 1 };
  }

  function screenToWorld(screenX, screenY) {
    rayNDC.set(screenX / width * 2 - 1, 1 - screenY / height * 2); raycaster.setFromCamera(rayNDC, camera);
    const hit = raycaster.ray.intersectPlane(swimPlane, rayHit);
    return hit ? { x: hit.x, y: hit.z } : { x: cameraCenter.x, y: cameraCenter.z };
  }

  function getDiagnostics() {
    const mantleArrays = [player.mantle.mesh.geometry.getAttribute('position').array, player.mantle.ribs.geometry.getAttribute('position').array];
    let actualRadius = 0, minAxial = Infinity, maxAxial = -Infinity;
    for (const positions of mantleArrays) for (let i = 0; i < positions.length; i += 3) {
      actualRadius = Math.max(actualRadius, Math.hypot(positions[i + 1], positions[i + 2]));
      minAxial = Math.min(minAxial, positions[i]); maxAxial = Math.max(maxAxial, positions[i]);
    }
    return {
      renderer: 'Three.js / WebGL2', revision: THREE.REVISION, frames: frameCount, width, height, pixelRatio,
      quality, drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
      points: renderer.info.render.points, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
      actors: enemyViews.size + companionViews.size + 1, effects: effects.length,
      mantle: lastState ? { radius: lastState.player.radius, actualVertexRadius: actualRadius, actualAxialSpan: maxAxial - minAxial, open: lastState.player.open, normal: [Math.cos(lastState.player.angle), Math.sin(lastState.player.angle)], maxInwardRuffle: .02, axialThickness: .16 } : null,
      camera: { position: camera.position.toArray(), target: cameraCenter.toArray(), fov: camera.fov },
      contextLost: renderer.getContext().isContextLost(),
    };
  }

  function dispose() {
    if (disposed) return; disposed = true;
    for (const v of enemyViews.values()) v.remove();
    scene.traverse(object => { if (object.isInstancedMesh) object.dispose(); });
    for (const geometry of geometries) geometry.dispose();
    for (const mat of materials) mat.dispose();
    for (const texture of textures) texture.dispose();
    renderer.dispose();
  }

  resize();
  return { render, resize, project, screenToWorld, dispose, getDiagnostics, setReducedMotion(value) { reducedMotion = Boolean(value); } };
}
