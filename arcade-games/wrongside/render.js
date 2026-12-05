import * as THREE from './vendor/three.module.js';
import { surfaceFrame, surfacePose, sampleSurface } from './simulation.js';
import { LEVELS } from './levels.js';
import { SHUTTLE, SHUTTLE_FACE, SHUTTLE_NOSE, presentationFrame, containCamera, guideSegments, bodyResponse } from './presentation.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
const angleDiff = (a, b) => ((b - a + Math.PI * 3) % TAU) - Math.PI;
const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;

const DEFAULT_PALETTE = {
  sky: '#e9dfcf', ground: '#dac8b8', outer: '#f2e8d9',
  inner: '#c94b35', accent: '#263d88',
};

function color(value, fallback) {
  try { return new THREE.Color(value ?? fallback); }
  catch { return new THREE.Color(fallback); }
}

function disposeTree(root) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  root.traverse(object => {
    if (object.geometry) geometries.add(object.geometry);
    const entries = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of entries) if (material) { materials.add(material); if (material.map) textures.add(material.map); }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  for (const texture of textures) texture.dispose();
  root.clear();
}

function box(w, h, d, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function segment(a, b, width, depth, material, z = 0) {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const mesh = box(Math.max(0.01, length), width, depth, material);
  mesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, z);
  mesh.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
  return mesh;
}

function capCylinder(radius, depth, material, segments = 32) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, depth, segments), material);
  mesh.rotation.x = Math.PI / 2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function bevelShape(points, depth, bevel = 0.05) {
  const shape = new THREE.Shape();
  points.forEach((point, i) => i ? shape.lineTo(point[0], point[1]) : shape.moveTo(point[0], point[1]));
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 3, steps: 1, curveSegments: 12,
  });
}

function localFrames(state, surface, samples) {
  const pose = surfacePose(state, surface);
  const a = finite(pose.angle);
  const c = Math.cos(a), s = Math.sin(a);
  const px = finite(pose.pivotX), py = finite(pose.pivotY);
  const dx = finite(pose.dx), dy = finite(pose.dy);
  const frames = [];
  for (let i = 0; i <= samples; i++) {
    const f = surfaceFrame(state, surface, i / samples);
    const x = f.x - px - dx, y = f.y - py - dy;
    frames.push({
      x: c * x + s * y, y: -s * x + c * y,
      nx: c * f.nx + s * f.ny, ny: -s * f.nx + c * f.ny,
      tx: c * f.tx + s * f.ty, ty: -s * f.tx + c * f.ty,
    });
  }
  return frames;
}

// A rounded solid cross-section extruded along the authoritative collision curve.
// The visible front stays at one shared z plane; different depths extend backward.
function shellGeometry(frames, thickness, depth, quality) {
  const half = thickness * 0.5;
  const front = 0.15, back = front - depth;
  const bevel = Math.min(half * 0.45, 0.085);
  const rounds = quality === 'low' ? 2 : 4;
  const contour = [];
  const corners = [
    [half - bevel, front - bevel, 0],
    [-half + bevel, front - bevel, Math.PI / 2],
    [-half + bevel, back + bevel, Math.PI],
    [half - bevel, back + bevel, Math.PI * 1.5],
  ];
  for (const [n, z, start] of corners) {
    for (let j = 0; j <= rounds; j++) {
      const a = start + (j / rounds) * Math.PI / 2;
      contour.push({ n: n + Math.cos(a) * bevel, z: z + Math.sin(a) * bevel });
    }
  }
  const positions = [], uvs = [], buckets = [[], [], []];
  const m = contour.length;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    for (let j = 0; j < m; j++) {
      const p = contour[j];
      positions.push(f.x + f.nx * p.n, f.y + f.ny * p.n, p.z);
      uvs.push(i / (frames.length - 1), j / m);
    }
  }
  const det = frames[0].tx * frames[0].ny - frames[0].ty * frames[0].nx;
  const reverse = det > 0;
  for (let i = 0; i < frames.length - 1; i++) {
    for (let j = 0; j < m; j++) {
      const j2 = (j + 1) % m;
      const p = contour[j], q = contour[j2];
      const meanN = (p.n + q.n) * 0.5;
      const meanZ = (p.z + q.z) * 0.5;
      const edge = meanZ > front - bevel * 0.8 || meanZ < back + bevel * 0.8;
      const bucket = buckets[edge ? 2 : meanN > 0 ? 0 : 1];
      const a = i * m + j, b = (i + 1) * m + j;
      const c = (i + 1) * m + j2, d = i * m + j2;
      if (reverse) bucket.push(a, c, b, a, d, c);
      else bucket.push(a, b, c, a, c, d);
    }
  }
  // End caps have separate vertices so their cut-edge normals remain crisp.
  for (let end = 0; end < 2; end++) {
    const f = frames[end ? frames.length - 1 : 0];
    const base = positions.length / 3;
    positions.push(f.x, f.y, (front + back) / 2);
    uvs.push(0.5, 0.5);
    for (const p of contour) {
      positions.push(f.x + f.nx * p.n, f.y + f.ny * p.n, p.z);
      uvs.push((p.n + half) / thickness, (p.z - back) / depth);
    }
    for (let j = 0; j < m; j++) {
      const a = base, b = base + j + 1, c = base + (j + 1) % m + 1;
      if (Boolean(end) !== reverse) buckets[2].push(a, c, b);
      else buckets[2].push(a, b, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const indices = [];
  for (let k = 0; k < buckets.length; k++) {
    geometry.addGroup(indices.length, buckets[k].length, k);
    indices.push(...buckets[k]);
  }
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function profileLine(frames, offset, z, material) {
  const points = frames.map(f => new THREE.Vector3(f.x + f.nx * offset, f.y + f.ny * offset, z));
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material);
}

export class GameRenderer {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.quality = options.quality || 'high';
    this.reducedMotion = Boolean(options.reducedMotion);
    this.guides = options.guides !== false;
    this.touch = Boolean(options.touch);
    this.width = Math.max(1, canvas.clientWidth || globalThis.innerWidth || 1280);
    this.height = Math.max(1, canvas.clientHeight || globalThis.innerHeight || 720);
    this.renderer = new THREE.WebGLRenderer({
      canvas, antialias: true, alpha: false, depth: true, stencil: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.13;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(DEFAULT_PALETTE.sky);
    this.camera = new THREE.OrthographicCamera(-16, 16, 10, -10, 0.1, 160);
    this.camera.up.set(0, 1, 0);
    this.world = new THREE.Group();
    this.scene.add(this.world);
    this.effects = new THREE.Group();
    this.scene.add(this.effects);
    this.surfaceMeshes = [];
    this.hingeMeshes = [];
    this.particles = [];
    this.level = null;
    this.lastState = null;
    this.viewState = null;
    this.presentation = null;
    this.lastSurfaceId = null;
    this.cameraX = 0;
    this.cameraY = 0;
    this.cameraHeight = 20;
    this.cameraReady = false;
    this.shake = 0;
    this.visualTime = 0;
    this.playerHeading = 0;
    this.playerReady = false;
    this.playerFacing = 1;
    this.travelSign = 1;
    this.cameraLead = 1.4;
    this.materials = [];
    this._temporary = new THREE.Object3D();
    this._look = new THREE.Vector3();
    this._makeLighting();
    this._makeEnvironment();
    this._makeEffects();
    this.setQuality(this.quality);
    this.resize(this.width, this.height);
  }

  _makeLighting() {
    this.hemi = new THREE.HemisphereLight('#fff7e7', '#77768c', 1.5);
    this.scene.add(this.hemi);
    this.key = new THREE.DirectionalLight('#fff0d7', 3.35);
    this.key.castShadow = true;
    this.key.shadow.bias = -0.00014;
    this.key.shadow.normalBias = 0.025;
    this.key.shadow.radius = 3;
    this.key.shadow.camera.near = 0.1;
    this.key.shadow.camera.far = 150;
    this.scene.add(this.key, this.key.target);
    this.fill = new THREE.DirectionalLight('#b4c5ff', 0.65);
    this.fill.position.set(18, 9, -10);
    this.scene.add(this.fill);
  }

  _makeEnvironment() {
    const studio = new THREE.Scene();
    studio.background = new THREE.Color('#b7aaa0');
    const panel = (w, h, d, value, x, y, z) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: value }));
      mesh.position.set(x, y, z);
      studio.add(mesh);
    };
    panel(10, 0.1, 9, '#ffffff', 0, 5, 0);
    panel(1.2, 8, 9, '#fff4df', -5, 0, 0);
    panel(0.6, 6, 5, '#7c88b1', 5, 0, -1);
    panel(7, 2.2, 0.2, '#ffffff', 0, 2.5, 5);
    panel(8, 3, 0.1, '#383744', 0, -2.5, 5);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.environmentTarget = pmrem.fromScene(studio, 0.02, 0.1, 30);
    this.scene.environment = this.environmentTarget.texture;
    pmrem.dispose();
    disposeTree(studio);
  }

  _material(parameters) {
    const material = new THREE.MeshPhysicalMaterial({
      roughness: 0.38, metalness: 0, clearcoat: 0.55,
      clearcoatRoughness: 0.28, envMapIntensity: 0.7, ...parameters,
    });
    material.userData.fullClearcoat = material.clearcoat;
    if (this.effectiveQuality === 'low') material.clearcoat = 0;
    this.materials.push(material);
    return material;
  }

  _makeEffects() {
    const particleGeometry = new THREE.TetrahedronGeometry(1, 0);
    const particleMaterial = new THREE.MeshStandardMaterial({ color: '#e8c7a9', roughness: 0.9, metalness: 0 });
    this.particleMesh = new THREE.InstancedMesh(particleGeometry, particleMaterial, 56);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.count = 0;
    this.particleMesh.frustumCulled = false;
    this.effects.add(this.particleMesh);
    this.streakPositions = new Float32Array(48 * 3);
    const streakGeometry = new THREE.BufferGeometry();
    streakGeometry.setAttribute('position', new THREE.BufferAttribute(this.streakPositions, 3));
    streakGeometry.setDrawRange(0, 0);
    this.streakMaterial = new THREE.LineBasicMaterial({ color: '#fff5df', transparent: true, opacity: 0.5, depthWrite: false });
    this.streaks = new THREE.LineSegments(streakGeometry, this.streakMaterial);
    this.streaks.frustumCulled = false;
    this.effects.add(this.streaks);
    // Screen-sized solid brackets use quads because WebGL line width is not
    // portable. These nine persistent quads are the complete guidance budget.
    const guideGeometry = new THREE.PlaneGeometry(1, 1);
    this.guideBackMaterial = new THREE.MeshBasicMaterial({ color: '#203c4c', transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false });
    this.guideFaceMaterial = new THREE.MeshBasicMaterial({ color: '#fff0cf', transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false });
    this.guideMeshes = Array.from({ length: 8 }, (_, i) => {
      const mesh = new THREE.Mesh(guideGeometry, i < 4 ? this.guideBackMaterial : this.guideFaceMaterial);
      mesh.visible = false; mesh.renderOrder = i < 4 ? 3 : 4;
      this.effects.add(mesh);
      return mesh;
    });
    this.catchMaterial = new THREE.MeshBasicMaterial({ color: '#fff0cf', transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false });
    this.catchLine = new THREE.Mesh(guideGeometry, this.catchMaterial);
    this.catchLine.visible = false; this.catchLine.renderOrder = 4;
    this.effects.add(this.catchLine);
  }

  setLevel(level, state) {
    disposeTree(this.world);
    this.materials = [];
    this.surfaceMeshes = [];
    this.hingeMeshes = [];
    this.particles.length = 0;
    this.particleMesh.count = 0;
    this.streaks.geometry.setDrawRange(0, 0);
    for (const mesh of this.guideMeshes) mesh.visible = false;
    this.catchLine.visible = false;
    this.level = level;
    this.chapterOrdinal = String(Math.max(0, LEVELS.findIndex(item => item.id === level.id)) + 1).padStart(2, '0');
    this.lastState = state;
    this.viewState = Object.create(state);
    this.viewState.player = {};
    this.viewState.hinges = {};
    this.palette = { ...DEFAULT_PALETTE, ...(level.palette || {}) };
    this.scene.background = color(this.palette.sky, DEFAULT_PALETTE.sky);
    this.scene.fog = new THREE.Fog(this.palette.sky, 72, 145);
    this.cameraReady = false;
    this.playerReady = false;
    this.presentation = null;
    this.lastSurfaceId = null;
    this.travelSign = 1;
    this.cameraLead = 1.4;
    this.shake = 0;
    this._makeMaterials();
    this._makeArchitecture(level);
    for (const surface of level.surfaces || []) this._makeSurface(surface, state);
    for (const hinge of level.hinges || []) this._makeHinge(hinge, state);
    for (const prop of level.props || []) this._makeProp(prop);
    this._makeExit(level.goal);
    this._makePlayer();
    this._fitLights(level.bounds);
    this._updateSurfaces(state);
    this.update(state, 0, { menu: true });
  }

  _makeMaterials() {
    const p = this.palette;
    this.outerMaterial = this._material({ color: p.outer, roughness: 0.57, clearcoat: 0.26, envMapIntensity: 0.5 });
    this.innerMaterial = this._material({ color: p.inner, roughness: 0.26, clearcoat: 0.86, clearcoatRoughness: 0.20, envMapIntensity: 0.85 });
    this.cutMaterial = this._material({ color: '#d5b69a', roughness: 0.82, clearcoat: 0.04, envMapIntensity: 0.3 });
    this.metalMaterial = this._material({ color: '#25303c', roughness: 0.4, metalness: 0.52, clearcoat: 0.15 });
    this.accentMaterial = this._material({ color: p.accent, roughness: 0.35, clearcoat: 0.5 });
    this.brassMaterial = this._material({ color: '#cc9753', roughness: 0.49, metalness: 0.45, clearcoat: 0.05 });
    this.plasterMaterial = this._material({ color: color(p.sky, DEFAULT_PALETTE.sky).lerp(new THREE.Color('#94a8b4'), 0.17), roughness: 0.96, clearcoat: 0, envMapIntensity: 0.15 });
    this.supportMaterial = this._material({ color: '#c9ad9c', roughness: 0.8, clearcoat: 0.08 });
    this.blushMaterial = this._material({ color: '#e3b7a5', roughness: 0.91, clearcoat: 0 });
    this.rimMaterial = new THREE.LineBasicMaterial({ color: '#fff0d6', transparent: true, opacity: 0.62 });
    this.innerRimMaterial = new THREE.LineBasicMaterial({ color: '#643830', transparent: true, opacity: 0.56 });
    this.floorMaterial = this._material({ color: p.ground, roughness: 0.87, clearcoat: 0.08 });
  }

  _fitLights(bounds = {}) {
    const minX = finite(bounds.minX, -10), maxX = finite(bounds.maxX, 35);
    const minY = finite(bounds.minY, -8), maxY = finite(bounds.maxY, 20);
    const x = (minX + maxX) / 2, y = (minY + maxY) / 2;
    this.key.position.set(x - 17, y + 28, 28);
    this.key.target.position.set(x, y - 3, -3);
    const extent = Math.max(maxX - minX, maxY - minY) * 0.63 + 10;
    Object.assign(this.key.shadow.camera, { left: -extent, right: extent, top: extent * 0.8, bottom: -extent * 0.8 });
    this.key.shadow.camera.updateProjectionMatrix();
    this.fill.position.set(x + 20, y + 8, -12);
    this.fill.target.position.set(x, y, 0);
    this.scene.add(this.fill.target);
  }

  _makeArchitecture(level) {
    const b = level.bounds || { minX: -10, maxX: 40, minY: -8, maxY: 20 };
    const width = Math.max(30, b.maxX - b.minX), height = Math.max(24, b.maxY - b.minY);
    const cx = (b.minX + b.maxX) / 2;
    this.floorY = b.minY - 1.4;
    const wall = box(width + 80, height + 55, 2.2, this.plasterMaterial);
    wall.position.set(cx, (b.minY + b.maxY) / 2 + 9, -15.3);
    wall.castShadow = false;
    this.world.add(wall);
    const floor = box(width + 90, 1.2, 52, this.floorMaterial);
    floor.position.set(cx, this.floorY - 0.6, -7);
    floor.castShadow = false;
    this.world.add(floor);

    // Quiet offset masonry gives a concrete scale and keeps the sculptures grounded.
    const left = box(7.2, height + 21, 2.8, this.blushMaterial);
    left.position.set(b.minX - 7, this.floorY + (height + 21) / 2, -12.8);
    this.world.add(left);
    const upper = box(width * 0.59, 1.4, 2.5, this.supportMaterial);
    upper.position.set(b.minX + width * 0.66, b.maxY + 5.4, -12.4);
    this.world.add(upper);
    const lower = box(width * 0.38, 0.35, 4.5, this.plasterMaterial);
    lower.position.set(b.minX + width * 0.21, this.floorY + 2.8, -11.2);
    this.world.add(lower);

    const seamMaterial = new THREE.MeshBasicMaterial({ color: '#b3a193', transparent: true, opacity: 0.27 });
    for (let x = Math.floor((b.minX - 25) / 8) * 8; x < b.maxX + 35; x += 8) {
      const seam = box(0.018, 0.006, 39, seamMaterial);
      seam.position.set(x, this.floorY + 0.006, -8);
      seam.castShadow = false;
      this.world.add(seam);
    }
    // An inset clerestory is a solid pale panel, not a glowing portal.
    const recess = box(width * 0.42, 4.4, 0.18, this.supportMaterial);
    recess.position.set(b.minX + width * 0.56, b.maxY + 9.1, -13.99);
    recess.castShadow = false;
    this.world.add(recess);
    const glazing = box(width * 0.42 - 0.55, 3.9, 0.1, this._material({ color: '#f6edde', roughness: 1, clearcoat: 0 }));
    glazing.position.copy(recess.position).add(new THREE.Vector3(0, 0, 0.12));
    glazing.castShadow = false;
    this.world.add(glazing);

    const bays = level.surfaces.filter(s => s.type === 'arc' && s.material !== 'metal');
    const insetMaterial = this._material({ color: color(this.palette.sky, DEFAULT_PALETTE.sky).lerp(new THREE.Color('#526f7e'), 0.22), roughness: 1, clearcoat: 0 });
    const stampCanvas = document.createElement('canvas');
    stampCanvas.width = 768; stampCanvas.height = 512;
    const stampContext = stampCanvas.getContext('2d');
    stampContext.fillStyle = '#ffffff'; stampContext.textBaseline = 'top';
    stampContext.globalAlpha = 0.16; stampContext.font = '800 290px Arial, sans-serif';
    stampContext.fillText(this.chapterOrdinal, 10, 0);
    stampContext.globalAlpha = 0.25; stampContext.font = '700 34px Arial, sans-serif';
    stampContext.fillText('CERAMIC TEST HALL', 18, 335);
    stampContext.globalAlpha = 0.32; stampContext.font = '700 48px Arial, sans-serif';
    stampContext.fillText(level.name.toUpperCase(), 18, 405);
    const stampTexture = new THREE.CanvasTexture(stampCanvas);
    stampTexture.colorSpace = THREE.SRGBColorSpace;
    const stampMaterial = new THREE.MeshBasicMaterial({ map: stampTexture, color: this.palette.accent, transparent: true, depthWrite: false, toneMapped: false });
    for (let i = 0; i < bays.length; i += 2) {
      const surface = bays[i], w = clamp(surface.r * 1.5, 10, 17), h = clamp(surface.r * 1.75, 12, 20);
      const x = surface.cx - surface.r * 0.2, y = surface.cy - surface.r * 0.15;
      const inset = box(w - 0.15, h - 0.15, 0.12, insetMaterial);
      inset.position.set(x, y, -14.08); inset.castShadow = false; this.world.add(inset);
      for (const side of [-1, 1]) {
        const upright = box(0.46, h, 1.15, this.plasterMaterial);
        upright.position.set(x + side * (w / 2 - 0.23), y, -13.5); this.world.add(upright);
        const rail = box(w, 0.46, 1.15, this.plasterMaterial);
        rail.position.set(x, y + side * (h / 2 - 0.23), -13.5); this.world.add(rail);
        const mullion = box(0.14, h - 0.7, 0.35, this.supportMaterial);
        mullion.position.set(x + side * w / 6, y, -13.65); this.world.add(mullion);
      }
      const mark = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), stampMaterial);
      mark.position.set(surface.cx - surface.r * 0.62 + 3, surface.cy - surface.r * 0.25 - 2, -13.86);
      this.world.add(mark);
    }
  }

  _makeSurface(surface, state) {
    const thickness = Math.max(0.08, finite(surface.thickness, 0.3));
    const depth = Math.max(0.6, finite(surface.depth, 4));
    const length = surface.type === 'arc'
      ? Math.abs(finite(surface.r, 5) * (finite(surface.a1, Math.PI) - finite(surface.a0)))
      : Math.hypot(finite(surface.x2) - finite(surface.x1), finite(surface.y2) - finite(surface.y1));
    const samples = clamp(Math.ceil(length / (this.effectiveQuality === 'low' ? 0.3 : 0.17)), 12, 240);
    const frames = localFrames(state, surface, samples);
    const group = new THREE.Group();
    const isMetal = surface.material === 'metal';
    const mesh = new THREE.Mesh(shellGeometry(frames, thickness, depth, this.effectiveQuality), isMetal
      ? [this.metalMaterial, this.accentMaterial, this.brassMaterial]
      : [this.outerMaterial, this.innerMaterial, this.cutMaterial]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    group.add(profileLine(frames, thickness * 0.5 - 0.018, 0.161, this.rimMaterial));
    group.add(profileLine(frames, -thickness * 0.5 + 0.018, 0.162, this.innerRimMaterial));
    if (surface.hazard && surface.type === 'line') {
      const count = Math.max(2, Math.floor(length / 1.6));
      for (let i = 0; i < count; i++) {
        const f = frames[Math.round((i + 0.5) / count * (frames.length - 1))];
        const stripe = box(0.32, thickness * 0.56, 0.016, this.metalMaterial);
        stripe.position.set(f.x, f.y, 0.17);
        stripe.rotation.z = Math.atan2(f.ty, f.tx) - 0.34;
        stripe.castShadow = false;
        group.add(stripe);
      }
    }

    // Rear-end saddles are deliberately behind the authoritative front profile.
    for (const index of [0, frames.length - 1]) {
      const f = frames[index];
      const saddle = box(thickness * 1.1, 0.105, depth + 0.08, isMetal ? this.metalMaterial : this.cutMaterial);
      saddle.position.set(f.x, f.y, -depth / 2 + 0.08);
      saddle.rotation.z = Math.atan2(f.ty, f.tx) - Math.PI / 2;
      group.add(saddle);
    }
    this.world.add(group);
    this.surfaceMeshes.push({ surface, group, frames, depth });

    if (!surface.hingeId && !surface.motion && length > 3.8) {
      // One restrained rear buttress per static shell; the central opening stays clear.
      const f = surfaceFrame(state, surface, surface.type === 'arc' ? 0.13 : 0.38);
      const top = f.y - 0.1;
      const h = top - this.floorY;
      if (h > 0.3) {
        const support = box(Math.min(1.65, 1.1 + length * 0.015), h, 1.0, this.supportMaterial);
        support.position.set(f.x, this.floorY + h * 0.5, -depth - 0.45);
        this.world.add(support);
        const foot = box(2.2, 0.28, 2.0, this.blushMaterial);
        foot.position.set(f.x, this.floorY + 0.14, -depth - 0.45);
        this.world.add(foot);
        const saddle = box(1.85, 0.55, 1.6, this.accentMaterial);
        saddle.position.set(f.x, f.y - 0.31, -depth - 0.15);
        this.world.add(saddle);
        const brace = segment({ x: f.x - 0.2, y: f.y - 3.6 }, { x: f.x + 1, y: f.y - 0.4 }, 0.21, 0.34, this.metalMaterial, -depth - 0.4);
        this.world.add(brace);
        const groove = box(0.11, h * 0.64, 0.04, this.cutMaterial);
        groove.position.set(f.x - 0.28, this.floorY + h * 0.5, -depth + 0.07);
        this.world.add(groove);
      }
    }
    if (surface.motion) {
      const midpoint = surfaceFrame(state, surface, 0.5);
      const pose = surfacePose(state, surface);
      const amplitude = Math.abs(finite(surface.motion.amplitude, 1));
      const horizontal = surface.motion.axis === 'x';
      const rail = box(horizontal ? amplitude * 2 + 3 : 0.16, horizontal ? 0.16 : amplitude * 2 + 3, 0.22, this.metalMaterial);
      rail.position.set(midpoint.x - pose.dx, midpoint.y - pose.dy, -depth - 0.4);
      this.world.add(rail);
    }
  }

  _makeHinge(hinge, state) {
    const x = finite(hinge.x), y = finite(hinge.y);
    const h = Math.max(0.8, y - this.floorY);
    const support = box(1.25, h, 2.5, this.accentMaterial);
    support.position.set(x, this.floorY + h / 2, -5.5);
    this.world.add(support);
    const foot = box(3.7, 0.48, 4.2, this.supportMaterial);
    foot.position.set(x + 0.25, this.floorY + 0.24, -5.25);
    this.world.add(foot);
    const fixedHub = capCylinder(0.6, 5.0, this.metalMaterial, 40);
    fixedHub.position.set(x, y, -2.5);
    this.world.add(fixedHub);
    const turning = new THREE.Group();
    turning.position.set(x, y, 0);
    const face = capCylinder(0.42, 0.13, this.brassMaterial, 40);
    face.position.z = -0.015;
    turning.add(face);
    const center = capCylinder(0.17, 0.15, this.metalMaterial, 24);
    center.position.z = 0.05;
    turning.add(center);
    const slot = box(0.24, 0.035, 0.012, this.cutMaterial);
    slot.position.z = 0.132;
    turning.add(slot);
    const indicator = box(0.085, 0.80, 0.045, this.metalMaterial);
    indicator.position.set(0, 0.66, -0.05);
    turning.add(indicator);
    const indicatorTip = box(0.045, 0.22, 0.05, this.brassMaterial);
    indicatorTip.position.set(0, 0.95, -0.015);
    turning.add(indicatorTip);
    this.world.add(turning);

    const min = finite(hinge.min, -0.5), max = finite(hinge.max, 0.5), baseAngle = Math.PI / 2;
    const platePoints = [];
    for (let i = 0; i <= 28; i++) {
      const angle = baseAngle + lerp(min - 0.10, max + 0.10, i / 28);
      platePoints.push(new THREE.Vector2(Math.cos(angle) * 1.50, Math.sin(angle) * 1.50));
    }
    for (let i = 28; i >= 0; i--) {
      const angle = baseAngle + lerp(min - 0.10, max + 0.10, i / 28);
      platePoints.push(new THREE.Vector2(Math.cos(angle) * 1.10, Math.sin(angle) * 1.10));
    }
    const stopPlate = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(platePoints), {
      depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2,
    }), this.brassMaterial);
    stopPlate.position.set(x, y, -0.20); stopPlate.castShadow = true; this.world.add(stopPlate);
    const tickPoints = [];
    for (let i = 0; i <= 8; i++) {
      const angle = baseAngle + lerp(min, max, i / 8), start = i === 0 || i === 4 || i === 8 ? 1.13 : 1.25;
      tickPoints.push(new THREE.Vector3(x + Math.cos(angle) * start, y + Math.sin(angle) * start, -0.11));
      tickPoints.push(new THREE.Vector3(x + Math.cos(angle) * 1.45, y + Math.sin(angle) * 1.45, -0.11));
    }
    this.world.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(tickPoints), new THREE.LineBasicMaterial({ color: '#455060' })));
    if (Number.isFinite(hinge.latchAngle)) {
      const angle = baseAngle + hinge.latchAngle;
      const stopMark = segment({ x: x + Math.cos(angle) * 1.08, y: y + Math.sin(angle) * 1.08 },
        { x: x + Math.cos(angle) * 1.51, y: y + Math.sin(angle) * 1.51 }, 0.055, 0.025, this.innerMaterial, -0.085);
      this.world.add(stopMark);
    }

    const owned = this.surfaceMeshes.find(entry => entry.surface.hingeId === hinge.id);
    let arm = null, spring = null, anchor = null;
    if (owned) {
      const frames = owned.frames;
      const f = frames[Math.floor(frames.length * 0.42)];
      anchor = { x: f.x, y: f.y };
      arm = segment({ x: 0, y: 0 }, anchor, 0.27, 0.28, this.metalMaterial, -owned.depth - 0.15);
      turning.add(arm);
      spring = new THREE.Group();
      const shaft = box(0.09, 1, 0.16, this.metalMaterial);
      spring.add(shaft);
      spring.userData.shaft = shaft;
      const plates = [];
      for (let i = 0; i < 7; i++) {
        const plate = box(0.48, 0.09, 0.38, this.brassMaterial);
        spring.add(plate);
        plates.push(plate);
      }
      this.world.add(spring);
      spring.userData.plates = plates;
    }
    this.hingeMeshes.push({ hinge, turning, spring, anchor, depth: owned?.depth || 4 });
  }

  _makeProp(prop) {
    const w = Math.max(0.1, finite(prop.w, 1));
    const h = Math.max(0.1, finite(prop.h, 3));
    const d = Math.max(0.1, finite(prop.depth, 2));
    const mat = prop.color ? this._material({ color: prop.color, roughness: 0.8, clearcoat: 0.05 }) : this.blushMaterial;
    const group = new THREE.Group();
    group.position.set(finite(prop.x), finite(prop.y), -6.5 - d / 2);
    group.rotation.z = finite(prop.rotation);
    if (prop.type === 'arch') {
      const a = box(Math.min(0.7, w * 0.12), h, d, mat);
      const b = a.clone();
      a.position.x = -w / 2;
      b.position.x = w / 2;
      const top = box(w + Math.min(0.7, w * 0.12), 0.6, d, mat);
      top.position.y = h / 2;
      group.add(a, b, top);
    } else {
      group.add(box(w, h, d, mat));
    }
    this.world.add(group);
  }

  _makeExit(goal) {
    if (!goal) return;
    const x = finite(goal.x), y = finite(goal.y);
    const w = Math.max(1.4, finite(goal.w, 3)), h = Math.max(1.5, finite(goal.h, 3));
    const group = new THREE.Group();
    group.position.set(x, y - h / 2, -1.1);
    const sideA = box(0.24, h + 0.55, 1.8, this.accentMaterial);
    sideA.position.set(-w / 2 - 0.13, h * 0.5 + 0.15, -0.6);
    const sideB = box(0.24, h + 0.15, 1.8, this.accentMaterial);
    sideB.position.set(w / 2 + 0.13, h * 0.5 - 0.05, -0.6);
    const lintel = box(w + 0.52, 0.25, 1.8, this.accentMaterial);
    lintel.position.set(0, h + 0.3, -0.6);
    const sill = box(w + 0.8, 0.14, 2.4, this.brassMaterial);
    sill.position.set(0.1, -0.1, -0.2);
    group.add(sideA, sideB, lintel, sill);
    // A tiny chevron is painted on the frame; the opening itself stays empty.
    const arrowShape = new THREE.Shape();
    arrowShape.moveTo(-0.16, 0.12); arrowShape.lineTo(0.04, 0.12);
    arrowShape.lineTo(0.04, 0.24); arrowShape.lineTo(0.29, 0);
    arrowShape.lineTo(0.04, -0.24); arrowShape.lineTo(0.04, -0.12);
    arrowShape.lineTo(-0.16, -0.12); arrowShape.closePath();
    const arrow = new THREE.Mesh(new THREE.ShapeGeometry(arrowShape), this.outerMaterial);
    arrow.position.set(w / 2 + 0.13, h + 0.85, 0.33);
    group.add(arrow);
    this.world.add(group);
    this.exitGroup = group;
  }

  _makePlayer() {
    this.playerGroup = new THREE.Group();
    this.playerBody = new THREE.Group();
    this.playerGroup.add(this.playerBody);
    this.playerFaceMaterial = this._material({ color: '#dc542f', roughness: 0.3, clearcoat: 0.95, envMapIntensity: 0.9 });
    this.playerBackMaterial = this._material({ color: '#1c3448', roughness: 0.38, clearcoat: 0.7 });
    this.playerNoseMaterial = this._material({ color: '#ffe4a4', roughness: 0.31, clearcoat: 0.7 });
    this.playerSoleMaterial = this._material({ color: '#d2e2df', roughness: 0.5, clearcoat: 0.2 });
    const outline = new THREE.Mesh(bevelShape(SHUTTLE, 0.06, 0.030), this.outerMaterial);
    outline.position.z = 0.445;
    outline.scale.set(1.065, 1.04, 1);
    outline.castShadow = true;
    this.playerBody.add(outline);
    const shell = new THREE.Mesh(bevelShape(SHUTTLE, 0.19, 0.028), this.playerBackMaterial);
    shell.position.z = 0.47;
    shell.castShadow = true;
    shell.receiveShadow = true;
    this.playerBody.add(shell);
    const face = new THREE.Mesh(bevelShape(SHUTTLE_FACE, 0.018, 0.018), this.playerFaceMaterial);
    face.position.z = 0.718;
    face.castShadow = true;
    this.playerBody.add(face);
    const nose = new THREE.Mesh(bevelShape(SHUTTLE_NOSE, 0.018, 0.010), this.playerNoseMaterial);
    nose.position.z = 0.724;
    this.playerBody.add(nose);
    const sole = box(0.85, 0.09, 0.19, this.playerBackMaterial);
    sole.position.set(-0.035, 0.045, 0.60);
    this.playerBody.add(sole);
    this.soleStripe = box(0.72, 0.025, 0.020, this.playerSoleMaterial);
    this.soleStripe.position.set(-0.06, 0.026, 0.715);
    this.playerBody.add(this.soleStripe);
    const highlight = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.36, 0.53, 0.729), new THREE.Vector3(0.03, 0.52, 0.729), new THREE.Vector3(0.23, 0.30, 0.729),
    ]), new THREE.LineBasicMaterial({ color: '#fff7df', transparent: true, opacity: 0.8 }));
    this.playerBody.add(highlight);
    const contactMaterial = new THREE.MeshBasicMaterial({ color: '#1c2230', transparent: true, opacity: 0.23, depthWrite: false });
    this.contactShadow = new THREE.Mesh(new THREE.CircleGeometry(1, 24), contactMaterial);
    this.contactShadow.scale.set(0.39, 0.06, 1);
    this.contactShadow.position.z = 0.20;
    this.world.add(this.contactShadow, this.playerGroup);
  }

  _updateSurfaces(state) {
    for (const entry of this.surfaceMeshes) {
      const pose = surfacePose(state, entry.surface);
      entry.group.position.set(finite(pose.pivotX) + finite(pose.dx), finite(pose.pivotY) + finite(pose.dy), 0);
      entry.group.rotation.z = finite(pose.angle);
    }
    for (const entry of this.hingeMeshes) {
      const { hinge, turning, spring, anchor } = entry;
      const h = state.hinges?.[hinge.id];
      const angle = finite(h?.angle, finite(hinge.rest));
      turning.rotation.z = angle;
      if (spring && anchor) {
        const c = Math.cos(angle), s = Math.sin(angle);
        const ax = hinge.x + anchor.x * c - anchor.y * s;
        const ay = hinge.y + anchor.x * s + anchor.y * c;
        const bx = hinge.x - 0.7, by = hinge.y - 1.8;
        const dx = ax - bx, dy = ay - by;
        spring.position.set((ax + bx) / 2, (ay + by) / 2, -entry.depth - 0.3);
        spring.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
        const distance = Math.hypot(dx, dy);
        spring.userData.shaft.scale.y = Math.max(0.01, distance);
        spring.userData.plates.forEach((plate, i) => { plate.position.y = (i / 6 - 0.5) * Math.min(6, distance * 0.78); });
      }
    }
  }

  _updatePlayer(state, dt) {
    const p = state.player;
    if (!p || !this.playerGroup) return;
    const speed = Math.hypot(finite(p.vx), finite(p.vy));
    const bodyScale = Math.max(0.6, finite(p.radius, 0.24) / 0.24);
    const pixelsPerUnit = this.height / Math.max(1, this.cameraHeight);
    const wide = Math.max(bodyScale, 34 / (pixelsPerUnit * 1.16));
    const tall = Math.max(bodyScale, 19 / (pixelsPerUnit * 0.56));
    let heading = finite(p.angle), footX = p.x, footY = p.y;
    const surface = p.surfaceId != null ? this.level.surfaces.find(s => s.id === p.surfaceId) : null;
    if (p.grounded && surface) {
      const f = surfaceFrame(state, surface, clamp(finite(p.u), 0, 1));
      const nx = f.nx * p.side, ny = f.ny * p.side;
      heading = Math.atan2(ny, nx) - Math.PI / 2;
      const facing = p.vx * Math.cos(heading) + p.vy * Math.sin(heading);
      if (Math.abs(facing) > 0.35) this.playerFacing = Math.sign(facing);
      else if (!this.playerReady) this.playerFacing = Math.sign(finite(surface.driveSign, 1) * (f.tx * Math.cos(heading) + f.ty * Math.sin(heading))) || 1;
      footX = p.x - nx * p.radius;
      footY = p.y - ny * p.radius;
      this.contactShadow.position.set(footX, footY, 0.205);
      this.contactShadow.rotation.z = Math.atan2(f.ty, f.tx);
      this.contactShadow.visible = true;
      this.contactShadow.scale.set(0.32 * wide, 0.055 * bodyScale, 1);
    } else {
      this.contactShadow.visible = false;
      if (speed > 1) heading = Math.atan2(p.vy, p.vx) + (this.playerFacing < 0 ? Math.PI : 0);
    }
    if (!this.playerReady || p.grounded) {
      this.playerHeading = heading;
      this.playerReady = true;
    } else {
      this.playerHeading += angleDiff(this.playerHeading, heading) * (1 - Math.exp(-28 * Math.max(dt, 0.001)));
    }
    if (!p.grounded || !surface) {
      footX = p.x + Math.sin(this.playerHeading) * p.radius;
      footY = p.y - Math.cos(this.playerHeading) * p.radius;
    }
    this.playerGroup.position.set(finite(footX), finite(footY), 0);
    this.playerGroup.rotation.z = this.playerHeading;
    // The sole remains the origin: minimum artwork dimensions grow away from the
    // physical material face and never modify the simulation radius or position.
    this.playerGroup.scale.set(wide, tall, 1);
    const flip = clamp(finite(p.flipFlash), 0, 1);
    const response = bodyResponse(p, this.reducedMotion);
    this.playerBody.scale.set(this.playerFacing * response.stretch, response.height * response.roll, 1);
    this.playerFaceMaterial.color.set(p.side < 0 ? '#ffe9bb' : '#db512d');
    this.playerNoseMaterial.color.set(p.side < 0 ? '#d66037' : '#ffe4a4');
    this.playerSoleMaterial.color.set(p.grip ? '#e5ac62' : '#d2e2df');
    this.soleStripe.scale.y = p.grip ? 1.88 : 1;
    this.playerFaceMaterial.roughness = flip > 0.02 ? 0.20 : 0.3;
  }

  _updateGuidance(state) {
    const landing = this.guides && this.presentation?.landing;
    const pixel = this.cameraHeight / this.height;
    const lines = landing ? guideSegments(landing, Math.max(0.48, 15 * pixel)) : [];
    for (let i = 0; i < this.guideMeshes.length; i++) {
      const mesh = this.guideMeshes[i], line = lines[i % 4];
      mesh.visible = Boolean(line);
      if (!line) continue;
      const [a, b] = line;
      mesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, i < 4 ? 0.37 : 0.38);
      mesh.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
      mesh.scale.set(Math.hypot(b.x - a.x, b.y - a.y) + (i < 4 ? 2 * pixel : 0), (i < 4 ? 4 : 1.8) * pixel, 1);
    }
    if (landing) this.guideBackMaterial.opacity = this.guideFaceMaterial.opacity = 0.35 + landing.confidence * 0.38;
    const p = state.player;
    const surface = p.grounded && p.surfaceId && this.level.surfaces.find(s => s.id === p.surfaceId);
    this.catchLine.visible = Boolean(surface && p.catchFlash > 0 && !this.reducedMotion);
    if (!this.catchLine.visible) return;
    const f = surfaceFrame(state, surface, p.u), nx = f.nx * p.side, ny = f.ny * p.side;
    const phase = 1 - clamp(p.catchFlash / 0.25, 0, 1), span = 0.2 + phase * 0.9;
    this.catchLine.position.set(p.x - nx * p.radius, p.y - ny * p.radius, 0.39);
    this.catchLine.rotation.z = Math.atan2(f.ty, f.tx);
    this.catchLine.scale.set(span * 2, 2.5 * pixel, 1);
    this.catchMaterial.opacity = (1 - phase) * 0.7;
  }

  _updateCamera(state, dt, options) {
    const p = state.player;
    const aspect = this.width / Math.max(1, this.height);
    if (options.touch != null) this.touch = Boolean(options.touch);
    this.presentation = presentationFrame(state, { width: this.width, height: this.height,
      menu: options.menu, touch: this.touch, reducedMotion: this.reducedMotion, guides: this.guides,
      lastSurfaceId: this.lastSurfaceId, travelSign: this.travelSign });
    this.lastSurfaceId = this.presentation.lastSurfaceId;
    this.travelSign = this.presentation.travelSign;
    const { x, y, height } = this.presentation.camera;
    const zoomRate = height > this.cameraHeight ? 6.0 : 2.8;
    this.cameraHeight = this.cameraReady ? damp(this.cameraHeight, height, zoomRate, dt) : height;
    const viewWidth = this.cameraHeight * aspect;
    if (!this.cameraReady) {
      this.cameraX = x;
      this.cameraY = y;
      this.cameraReady = true;
    } else {
      const rate = options.menu ? 3 : 8.8;
      this.cameraX = damp(this.cameraX, x, rate, dt);
      this.cameraY = damp(this.cameraY, y, rate, dt);
    }
    if (!options.menu) {
      const contained = containCamera({ x: this.cameraX, y: this.cameraY, height: this.cameraHeight }, p,
        { width: this.width, height: this.height, touch: this.touch, horizontal: 0.34 });
      this.cameraX = contained.x; this.cameraY = contained.y;
    }
    this.shake = damp(this.shake, 0, 17, dt);
    const shake = this.reducedMotion || options.paused || options.menu ? 0 : this.shake;
    const sx = Math.sin(this.visualTime * 73) * shake;
    const sy = Math.sin(this.visualTime * 93 + 1) * shake * 0.55;
    this.camera.left = -viewWidth / 2;
    this.camera.right = viewWidth / 2;
    this.camera.top = this.cameraHeight / 2;
    this.camera.bottom = -this.cameraHeight / 2;
    this.camera.position.set(this.cameraX + 2.1 + sx, this.cameraY + 3.1 + sy, 43);
    this._look.set(this.cameraX + sx, this.cameraY + sy, 0);
    this.camera.lookAt(this._look);
    this.camera.updateProjectionMatrix();
  }

  _updateEffects(state, dt, paused) {
    const p = state.player;
    const step = paused ? 0 : dt;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const q = this.particles[i];
      q.life -= step;
      if (q.life <= 0) { this.particles.splice(i, 1); continue; }
      q.x += q.vx * step;
      q.y += q.vy * step;
      q.z += q.vz * step;
      q.vy -= 6 * step;
    }
    const count = Math.min(this.particles.length, 56);
    this.particleMesh.count = count;
    for (let i = 0; i < count; i++) {
      const q = this.particles[i];
      const scale = q.size * Math.min(1, q.life / 0.1);
      this._temporary.position.set(q.x, q.y, q.z);
      this._temporary.scale.set(scale, scale * 0.58, scale * 0.75);
      this._temporary.rotation.set(q.seed + this.visualTime * 3, q.seed * 2, q.seed);
      this._temporary.updateMatrix();
      this.particleMesh.setMatrixAt(i, this._temporary.matrix);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;

    const speed = Math.hypot(finite(p.vx), finite(p.vy));
    const countStreaks = !this.reducedMotion && !paused && speed > 12 ? Math.min(8, Math.floor((speed - 9) / 2)) : 0;
    const vx = finite(p.vx) / (speed || 1), vy = finite(p.vy) / (speed || 1);
    for (let i = 0; i < countStreaks; i++) {
      const phase = (this.visualTime * 2.7 + i * 0.193) % 1;
      const side = ((i % 2) * 2 - 1) * (0.48 + (i % 3) * 0.18);
      const distance = 0.45 + phase * 1.7;
      const length = 0.20 + Math.min(0.65, speed * 0.018);
      const x = p.x - vx * distance - vy * side;
      const y = p.y - vy * distance + vx * side;
      const index = i * 6;
      this.streakPositions[index] = x;
      this.streakPositions[index + 1] = y;
      this.streakPositions[index + 2] = 0.92;
      this.streakPositions[index + 3] = x - vx * length;
      this.streakPositions[index + 4] = y - vy * length;
      this.streakPositions[index + 5] = 0.92;
    }
    this.streaks.geometry.attributes.position.needsUpdate = true;
    this.streaks.geometry.setDrawRange(0, countStreaks * 2);
    this.streakMaterial.opacity = clamp((speed - 10) / 45, 0, 0.5);
  }

  onEvents(events = []) {
    for (const event of events) {
      if (event.type === 'recover') { this.cameraReady = false; this.playerReady = false; this.lastSurfaceId = event.surfaceId || null; this.particles.length = 0; continue; }
      const impact = Math.abs(finite(event.value, 5));
      if (event.type === 'catch' || event.type === 'impact' || event.type === 'latch') {
        this.shake = this.reducedMotion ? 0 : Math.min(0.12, 0.025 + impact * 0.0025);
      }
      const count = this.reducedMotion ? 0 : event.type === 'catch' ? 5 : event.type === 'impact' ? 7 : event.type === 'flip' ? 3 : event.type === 'launch' ? 2 : 0;
      for (let i = 0; i < count && this.particles.length < 56; i++) {
        const seed = i * 2.399 + this.visualTime * 3.71;
        const strength = 0.8 + i * 0.16;
        this.particles.push({
          x: finite(event.x), y: finite(event.y), z: 0.40,
          vx: Math.cos(seed) * strength, vy: 0.8 + Math.sin(seed) * strength,
          vz: 0.3 + (i % 3) * 0.10, life: 0.18 + (i % 4) * 0.035,
          size: 0.025 + (i % 3) * 0.009, seed,
        });
      }
    }
  }

  update(state, dt = 0, options = {}) {
    if (!state || !this.level || this.disposed) return;
    dt = clamp(finite(dt), 0, 0.06);
    if (!options.paused) this.visualTime += dt;
    this.lastState = state;
    const alpha = options.paused ? 1 : clamp(finite(options.alpha, 1), 0, 1);
    const view = this.viewState;
    Object.assign(view.player, state.player);
    view.player.x = lerp(finite(state.player.previousX, state.player.x), state.player.x, alpha);
    view.player.y = lerp(finite(state.player.previousY, state.player.y), state.player.y, alpha);
    view.time = Math.max(0, state.time - (1 - alpha) / 120);
    for (const [id, hinge] of Object.entries(state.hinges || {})) {
      const target = view.hinges[id] || (view.hinges[id] = {});
      Object.assign(target, hinge);
      target.angle = lerp(finite(hinge.previousAngle, hinge.angle), hinge.angle, alpha);
    }
    this._updateSurfaces(view);
    this._updateCamera(view, dt, options);
    this._updatePlayer(view, dt);
    this._updateGuidance(view);
    this._updateEffects(view, dt, options.paused);
    this.renderer.render(this.scene, this.camera);
  }

  resize(width, height) {
    this.width = Math.max(1, Math.floor(width || 1));
    this.height = Math.max(1, Math.floor(height || 1));
    const deviceRatio = Math.max(1, finite(globalThis.devicePixelRatio, 1));
    const cap = this.effectiveQuality === 'low' ? 1 : 1.65;
    this.pixelRatio = Math.min(cap, deviceRatio);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(this.width, this.height, false);
  }

  setQuality(quality = 'high') {
    this.quality = ['high', 'low', 'auto'].includes(quality) ? quality : 'high';
    const memory = globalThis.navigator?.deviceMemory;
    const cores = globalThis.navigator?.hardwareConcurrency;
    const effective = this.quality === 'low' || (this.quality === 'auto' && ((memory && memory < 4) || (cores && cores < 4))) ? 'low' : 'high';
    if (this.effectiveQuality === effective && this.pixelRatio != null) return;
    this.effectiveQuality = effective;
    const shadows = this.effectiveQuality !== 'low';
    this.renderer.shadowMap.enabled = shadows;
    this.key.castShadow = shadows;
    const resolution = shadows ? 2048 : 512;
    if (this.key.shadow.mapSize.x !== resolution) {
      this.key.shadow.map?.dispose();
      this.key.shadow.map = null;
      this.key.shadow.mapSize.set(resolution, resolution);
    }
    for (const material of this.materials || []) {
      material.clearcoat = shadows ? (material.userData.fullClearcoat ?? 0.5) : 0;
      material.needsUpdate = true;
    }
    this.resize(this.width, this.height);
  }

  setReducedMotion(value) {
    this.reducedMotion = Boolean(value);
    if (this.reducedMotion) {
      this.shake = 0;
      this.particles.length = 0;
      this.particleMesh.count = 0;
      this.streaks.geometry.setDrawRange(0, 0);
      this.catchLine.visible = false;
    }
  }

  setGuides(value) {
    this.guides = Boolean(value);
    if (!this.guides) for (const mesh of this.guideMeshes) mesh.visible = false;
  }

  getMetrics() {
    const info = this.renderer.info;
    return {
      backend: 'webgl',
      calls: info.render.calls, triangles: info.render.triangles,
      lines: info.render.lines, geometries: info.memory.geometries,
      textures: info.memory.textures, programs: info.programs?.length || 0,
      pixelRatio: this.pixelRatio, quality: this.quality,
      effectiveQuality: this.effectiveQuality,
      guides: this.guides, receiver: this.presentation?.receiverId || null, landingGuide: this.presentation?.landing?.surfaceId || null,
      width: this.width, height: this.height,
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    disposeTree(this.world);
    disposeTree(this.effects);
    this.environmentTarget?.dispose();
    this.key.shadow.map?.dispose();
    this.renderer.dispose();
    this.scene.clear();
  }
}
