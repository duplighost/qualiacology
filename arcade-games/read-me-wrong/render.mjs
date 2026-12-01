import * as THREE from './vendor/three.module.js';
import { createSoftwareView, computePortraitFraming } from './software-view.mjs';

// Original procedural presentation. The renderer reads snapshots; it never owns
// combat timing, collision, learning, or input. Forward is local +Z throughout.
const C = {
  ink: 0x10191d, graphite: 0x233036, slate: 0x4c5a5c, ivory: 0xf0e7d3,
  chalk: 0xfff6e3, red: 0xdf4933, darkRed: 0x7e3029, steel: 0x73868a,
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const approach = (a, b, speed, dt) => a + (b - a) * (1 - Math.exp(-speed * dt));
const TAU = Math.PI * 2;

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

function canvasTexture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function courtTexture() {
  return canvasTexture(2048, 1664, (c, w, h) => {
    const random = seeded(60831);
    c.fillStyle = '#26343a'; c.fillRect(0, 0, w, h);
    const gradient = c.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#35454a'); gradient.addColorStop(.5, '#26353b');
    gradient.addColorStop(1, '#1d2b31'); c.fillStyle = gradient; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 44000; i++) {
      const n = Math.floor(random() * 255);
      c.fillStyle = `rgba(${n},${n},${n},${.015 + random() * .025})`;
      c.fillRect(random() * w, random() * h, 1 + random() * 3, 1);
    }
    // The floor has material grain and wear, not a screen-space noise filter.
    c.lineWidth = 1;
    for (let i = 0; i < 780; i++) {
      const x = random() * w, y = random() * h, length = random() * 36;
      c.strokeStyle = `rgba(228,223,203,${random() * .055})`;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + length, y - length * .35); c.stroke();
    }
    c.strokeStyle = 'rgba(244,233,209,.82)'; c.lineWidth = 7;
    c.strokeRect(32, 32, w - 64, h - 64);
    c.lineWidth = 2; c.strokeStyle = 'rgba(244,233,209,.23)';
    c.strokeRect(52, 52, w - 104, h - 104);
    // Short edge calibrations support spatial judgement without a busy grid.
    for (let i = 1; i < 16; i++) {
      const x = 32 + (w - 64) * i / 16;
      c.beginPath(); c.moveTo(x, 32); c.lineTo(x, i % 4 ? 45 : 60);
      c.moveTo(x, h - 32); c.lineTo(x, h - (i % 4 ? 45 : 60)); c.stroke();
    }
    for (let i = 1; i < 12; i++) {
      const y = 32 + (h - 64) * i / 12;
      c.beginPath(); c.moveTo(32, y); c.lineTo(i % 3 ? 45 : 60, y);
      c.moveTo(w - 32, y); c.lineTo(w - (i % 3 ? 45 : 60), y); c.stroke();
    }
    // A quiet centre seam is a real landmark for the arena's fixed axes.
    c.setLineDash([8, 24]); c.lineWidth = 2; c.strokeStyle = 'rgba(240,230,207,.1)';
    c.beginPath(); c.moveTo(w / 2, 80); c.lineTo(w / 2, h - 80); c.stroke();
    c.setLineDash([]);
    c.strokeStyle = 'rgba(240,230,207,.16)'; c.lineWidth = 3;
    for (const s of [-1, 1]) {
      const x = w / 2 + s * 235;
      c.beginPath(); c.moveTo(x - 28, h / 2 - 42); c.lineTo(x - 28, h / 2 + 42);
      c.moveTo(x + 28, h / 2 - 42); c.lineTo(x + 28, h / 2 + 42); c.stroke();
    }
    c.fillStyle = 'rgba(244,233,209,.45)'; c.font = '600 18px monospace';
    c.textAlign = 'left'; c.fillText('RMW / PERFORMANCE COURT', 78, h - 82);
    c.textAlign = 'right'; c.fillText('16.2 × 13.2', w - 78, h - 82);
    c.fillStyle = '#d4503c'; c.fillRect(29, 29, 220, 9);
    c.fillRect(w - 249, h - 38, 220, 9);
  });
}

function posterTexture(round = 0) {
  return canvasTexture(1536, 896, (c, w, h) => {
    c.fillStyle = '#d8d0bc'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#192329'; c.textAlign = 'left';
    c.font = '900 238px Arial, sans-serif';
    c.fillText('READ ME', 78, 295); c.fillText('WRONG.', 78, 525);
    c.fillStyle = '#bb4433'; c.fillRect(84, 588, 1367, 16);
    c.fillStyle = '#283438'; c.font = '600 37px monospace';
    c.fillText('GIVE THEM A PATTERN.', 84, 694);
    c.fillText('CHANGE YOUR MIND.', 84, 750);
    c.textAlign = 'right'; c.font = '700 118px Arial, sans-serif';
    c.fillText(`0${round + 1}`, 1448, 759);
    c.font = '500 22px monospace'; c.fillText('THE REHEARSAL HALL', 1448, 824);
    const random = seeded(791);
    for (let i = 0; i < 3500; i++) {
      c.fillStyle = `rgba(23,30,30,${random() * .035})`;
      c.fillRect(random() * w, random() * h, random() * 5, random() * 2);
    }
  });
}

function makeSuitGeometry() {
  // A tailored faceted torso: narrow waist, broad clavicle, forward sternum.
  const rows = [
    [-.32, .27, .18], [-.18, .31, .205], [.03, .405, .23],
    [.24, .43, .22], [.34, .31, .185],
  ];
  const points = [], normals = [], uv = [], indices = [];
  const sides = 12;
  for (let y = 0; y < rows.length; y++) {
    const [height, width, depth] = rows[y];
    for (let i = 0; i <= sides; i++) {
      const a = TAU * i / sides;
      points.push(Math.sin(a) * width, height, Math.cos(a) * depth + .015);
      uv.push(i / sides, y / (rows.length - 1));
      if (y < rows.length - 1 && i < sides) {
        const k = y * (sides + 1) + i;
        indices.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export async function createView(canvas, initialSettings = {}) {
  let settings = { quality: 'high', reducedMotion: false, ...initialSettings };
  if (initialSettings.renderer === 'software') return createSoftwareView(canvas, initialSettings);
  let renderer;
  try {
    const context = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!context) return createSoftwareView(canvas, { ...initialSettings, fallbackReason: 'WebGL2 is unavailable on this device' });
    renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (error) {
    return createSoftwareView(canvas, { ...initialSettings, fallbackReason: error?.message || 'WebGL2 is unavailable' });
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.ink);
  scene.fog = new THREE.Fog(C.ink, 39, 100);
  const camera = new THREE.PerspectiveCamera(43, 1, .2, 150);
  let width = 1, height = 1, disposed = false, currentRound = -1;
  let renderSeconds = 0, shake = 0;
  const cameraPosition = new THREE.Vector3(0, 23, 28);
  const cameraTarget = new THREE.Vector3(0, .4, -1);
  const portraitFrame = { zoom: 1, x: 0, y: 0, active: false };
  const cropMatrix = new THREE.Matrix4(), projectedPoint = new THREE.Vector3();
  const dummy = new THREE.Object3D(), scratchColor = new THREE.Color();
  const geometries = new Set(), materials = new Set(), textures = new Set();
  const geo = geometry => { geometries.add(geometry); return geometry; };
  const mat = material => { materials.add(material); return material; };
  const tex = texture => { textures.add(texture); return texture; };
  const box = geo(new THREE.BoxGeometry(1, 1, 1));
  const sphere = geo(new THREE.SphereGeometry(1, 12, 8));
  const cylinder = geo(new THREE.CylinderGeometry(1, 1, 1, 10, 1));
  const tapered = geo(new THREE.CylinderGeometry(.88, 1, 1, 10, 1));
  const suit = geo(makeSuitGeometry());
  const plane = geo(new THREE.PlaneGeometry(1, 1));
  const stoneMat = mat(new THREE.MeshStandardMaterial({ color: 0xb7ad9a, roughness: .78, metalness: .02 }));
  const stoneDarkMat = mat(new THREE.MeshStandardMaterial({ color: 0x6c716d, roughness: .78 }));
  const inkMat = mat(new THREE.MeshStandardMaterial({ color: C.ink, roughness: .67, metalness: .18 }));
  const metalMat = mat(new THREE.MeshStandardMaterial({ color: C.steel, roughness: .36, metalness: .68 }));
  const seatMat = mat(new THREE.MeshStandardMaterial({ color: 0x773d32, roughness: .92 }));
  const trimMat = mat(new THREE.MeshStandardMaterial({ color: 0xc7bca4, roughness: .46, metalness: .27 }));
  const emissiveMat = mat(new THREE.MeshBasicMaterial({ color: 0xf3d3a6, toneMapped: false }));
  const coldLightMat = mat(new THREE.MeshBasicMaterial({ color: 0x8ea9af, toneMapped: false }));
  const redMat = mat(new THREE.MeshStandardMaterial({ color: C.red, roughness: .55, metalness: .08 }));

  function mesh(geometry, material, x, y, z, sx = 1, sy = 1, sz = 1, parent = scene) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz);
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  function instances(geometry, material, transforms, cast = false) {
    const m = new THREE.InstancedMesh(geometry, material, transforms.length);
    transforms.forEach((t, i) => {
      dummy.position.set(t[0], t[1], t[2]); dummy.rotation.set(t[6] || 0, t[7] || 0, t[8] || 0);
      dummy.scale.set(t[3], t[4], t[5]); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
    });
    m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m;
  }

  // Environment light is built locally from architectural light panels. This
  // gives the floor and sporting materials broad, coherent specular response.
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x515a5e);
  const envGeometry = new THREE.PlaneGeometry(28, 18);
  const envMaterials = [];
  for (const [position, color, intensity] of [
    [[0, 14, 0], 0xffead0, 4.5], [[-16, 4, 5], 0xc5d5dd, 2.2], [[12, 6, -8], 0xffb283, 1.4],
  ]) {
    const em = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    em.color.multiplyScalar(intensity); envMaterials.push(em);
    const panel = new THREE.Mesh(envGeometry, em); panel.position.set(...position);
    panel.lookAt(0, 0, 0); envScene.add(panel);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(envScene, .08, .1, 70);
  scene.environment = envTarget.texture; scene.environmentIntensity = .42;
  pmrem.dispose(); envGeometry.dispose(); envMaterials.forEach(m => m.dispose());

  const hemi = new THREE.HemisphereLight(0xcbd7dc, 0x202b31, 1.55); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffe3bd, 3.6);
  key.position.set(-7, 15, 9); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -13; key.shadow.camera.right = 13;
  key.shadow.camera.top = 12; key.shadow.camera.bottom = -12;
  key.shadow.camera.near = 1; key.shadow.camera.far = 48;
  key.shadow.normalBias = .025; key.shadow.bias = -.00006;
  key.target.position.set(0, 0, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x8ab9c6, 2.15); rim.position.set(8, 8, -12); scene.add(rim);
  const warm = new THREE.PointLight(0xff7646, 42, 29, 2); warm.position.set(-11, 5, -7); scene.add(warm);

  // Hall: one deliberately framed room, not a collection of decorative props.
  mesh(box, inkMat, 0, -.77, 0, 90, .4, 80).castShadow = false;
  const plinthGeometry = geo(new THREE.ExtrudeGeometry(roundedRectShape(18.9, 15.9, .48), { depth: .5, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: .08, bevelThickness: .08, curveSegments: 4 }));
  const plinth = mesh(plinthGeometry, inkMat, 0, -.56, 0); plinth.rotation.x = -Math.PI / 2;
  const courtMap = tex(courtTexture()); courtMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const courtMaterial = mat(new THREE.MeshStandardMaterial({ map: courtMap, color: 0xf4eee1, roughness: .61, metalness: .21 }));
  const floor = mesh(plane, courtMaterial, 0, .035, 0, 16.2, 13.2); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  const edgeTransforms = [
    [0, -.025, -7.42, 17.7, .12, .43], [0, -.025, 7.42, 17.7, .12, .43],
    [-8.86, -.025, 0, .43, .12, 14.4], [8.86, -.025, 0, .43, .12, 14.4],
  ];
  instances(box, trimMat, edgeTransforms);
  // Recessed luminous edge guides provide a crisp elevated silhouette.
  instances(box, emissiveMat, [[0, -.29, 7.96, 17.8, .025, .025], [-9.48, -.29, 0, .025, .025, 14.9], [9.48, -.29, 0, .025, .025, 14.9]]);
  const stairs = [], seats = [], backs = [], supports = [];
  for (let row = 0; row < 5; row++) {
    const z = -9.1 - row * 1.2, y = row * .48;
    stairs.push([0, y - .38, z, 26.5, .72, 1.22]);
    for (let col = -11; col <= 11; col++) {
      if (Math.abs(col) < 2) continue;
      const x = col * 1.06;
      seats.push([x, y + .19, z + .12, .73, .13, .61]);
      backs.push([x, y + .52, z - .15, .73, .66, .11, -.1]);
      supports.push([x, y -.01, z + .02, .08, .35, .36]);
    }
  }
  for (const sign of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      const x = sign * (10.9 + row * 1.2), y = row * .48;
      stairs.push([x, y - .39, -.1, 1.22, .72, 14.4]);
      for (let col = -5; col <= 5; col++) {
        const z = col * 1.14 - .4;
        seats.push([x - sign * .1, y + .19, z, .61, .13, .73]);
        backs.push([x + sign * .19, y + .52, z, .11, .66, .73, 0, 0, sign * .1]);
        supports.push([x, y -.01, z, .36, .35, .08]);
      }
    }
  }
  instances(box, stoneDarkMat, stairs); instances(box, seatMat, seats); instances(box, seatMat, backs);
  const seatSupports = instances(box, metalMat, supports);
  const pillarTransforms = [], pillarCuts = [], wallPanels = [], ribs = [];
  for (let i = -4; i <= 4; i++) {
    const x = i * 4.2;
    pillarTransforms.push([x, 5.3, -17.25, 1.05, 11.8, 1.25]);
    pillarCuts.push([x + .25, 5.2, -16.6, .13, 10.9, .08]);
    if (i < 4) wallPanels.push([x + 2.1, 6.1, -18.1, 3.15, 13.1, .65]);
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = -12.5 + i * 4.5;
      pillarTransforms.push([sign * 16.9, 5.3, z, 1.35, 11.8, .85]);
      wallPanels.push([sign * 17.75, 5.4, z, .6, 12, 3.9]);
      pillarCuts.push([sign * 16.18, 5.4, z, .08, 10.2, .17]);
    }
  }
  instances(box, stoneMat, pillarTransforms, false); instances(box, inkMat, pillarCuts);
  instances(box, stoneDarkMat, wallPanels);
  for (let i = 0; i < 4; i++) {
    const z = -17 + i * 1.25;
    ribs.push([0, 11.9 + i * .09, z, 34.9, .2, .26]);
  }
  instances(box, metalMat, ribs);
  mesh(box, inkMat, 0, 6.65, -16.6, 13.9, 8.5, .38);
  const posterMaterial = mat(new THREE.MeshStandardMaterial({ map: tex(posterTexture(0)), color: 0xffffff, roughness: .86, metalness: 0 }));
  const poster = mesh(plane, posterMaterial, 0, 6.85, -16.36, 12.85, 7.5); poster.castShadow = false;
  const strips = [];
  for (const s of [-1, 1]) {
    strips.push([s * 14.75, 5.8, -17.7, .22, 9.2, .1]);
    strips.push([s * 16.5, 6.2, -7.6, .11, 8.2, .22]);
    strips.push([s * 16.5, 6.2, 1.35, .11, 8.2, .22]);
  }
  instances(box, emissiveMat, strips);
  // Restrained architectural flags carry the bout number without new objects.
  const bannerMaterial = mat(new THREE.MeshStandardMaterial({ color: C.darkRed, roughness: .97 }));
  for (const s of [-1, 1]) {
    mesh(box, bannerMaterial, s * 10.7, 7.1, -16.5, 1.65, 6.5, .055).castShadow = false;
    mesh(box, trimMat, s * 10.7, 9.8, -16.43, 1.15, .09, .03).castShadow = false;
    mesh(box, trimMat, s * 10.7, 4.5, -16.43, 1.15, .09, .03).castShadow = false;
  }

  // Character materials are separate per athlete, so contact flashes never
  // change architecture or the other athlete's appearance.
  function makeAthlete(isRival) {
    const root = new THREE.Group(); scene.add(root);
    const hips = new THREE.Group(); hips.position.y = 1.18; root.add(hips);
    const spine = new THREE.Group(); spine.position.y = .18; hips.add(spine);
    const primary = mat(new THREE.MeshStandardMaterial({ color: isRival ? C.red : C.ivory, roughness: .52, metalness: .1 }));
    const pale = mat(new THREE.MeshStandardMaterial({ color: C.ivory, roughness: .54, metalness: .08 }));
    const joint = mat(new THREE.MeshStandardMaterial({ color: 0x17262b, roughness: .64, metalness: .13 }));
    const accent = mat(new THREE.MeshStandardMaterial({ color: isRival ? 0x422923 : C.red, roughness: .58, metalness: .08 }));
    const skin = mat(new THREE.MeshStandardMaterial({ color: isRival ? 0x99745d : 0xc09e7c, roughness: .87 }));
    const faceDark = mat(new THREE.MeshStandardMaterial({ color: 0x232a28, roughness: .9 }));
    mesh(sphere, joint, 0, 0, 0, .33, .23, .245, hips);
    mesh(box, primary, 0, .015, .1, .56, .24, .25, hips);
    mesh(suit, primary, 0, .33, 0, 1, 1, 1, spine);
    // Sporting seams and protective front plate make the body read as designed.
    mesh(box, joint, 0, .3, .244, .025, .52, .018, spine);
    mesh(box, isRival ? pale : accent, -.22, .47, .231, .12, .19, .025, spine);
    mesh(box, joint, 0, -.005, .188, .42, .055, .025, spine);
    mesh(cylinder, skin, 0, .75, 0, .1, .16, .1, spine);
    const head = new THREE.Group(); head.position.set(0, .965, .005); spine.add(head);
    mesh(sphere, skin, 0, 0, .005, .19, .255, .19, head);
    mesh(sphere, faceDark, 0, .12, -.016, .195, .145, .188, head);
    mesh(box, skin, 0, -.09, .131, .22, .13, .1, head);
    mesh(box, faceDark, 0, .025, .183, .24, .033, .027, head);
    mesh(box, skin, 0, -.023, .2, .045, .092, .065, head);
    // A headband provides identity at the actual gameplay camera scale.
    mesh(box, isRival ? pale : accent, 0, .12, .164, .31, .048, .027, head);
    const arms = [], legs = [];
    for (const side of [-1, 1]) {
      const upper = new THREE.Group(); upper.position.set(side * .435, .57, .006); spine.add(upper);
      mesh(sphere, side === -1 && isRival ? pale : primary, side * .02, -.03, 0, .17, .19, .18, upper);
      mesh(tapered, primary, 0, -.245, 0, .13, .4, .135, upper);
      const elbow = new THREE.Group(); elbow.position.y = -.44; upper.add(elbow);
      mesh(sphere, joint, 0, 0, 0, .115, .115, .12, elbow);
      mesh(tapered, side === -1 && isRival ? pale : primary, 0, -.18, 0, .13, .33, .145, elbow);
      mesh(cylinder, joint, 0, -.355, 0, .13, .07, .13, elbow);
      mesh(sphere, isRival ? primary : accent, 0, -.445, .035, .145, .155, .175, elbow);
      const thumb = mesh(sphere, joint, -side * .1, -.425, .096, .07, .09, .09, elbow);
      arms.push({ upper, elbow, side });
      const thigh = new THREE.Group(); thigh.position.set(side * .195, -.12, -.015); hips.add(thigh);
      mesh(tapered, primary, 0, -.245, 0, .17, .45, .19, thigh);
      const knee = new THREE.Group(); knee.position.y = -.49; thigh.add(knee);
      mesh(sphere, joint, 0, 0, 0, .14, .14, .15, knee);
      mesh(box, isRival ? pale : accent, 0, .015, .12, .19, .16, .07, knee);
      mesh(tapered, primary, 0, -.22, -.014, .12, .4, .14, knee);
      const foot = new THREE.Group(); foot.position.set(0, -.455, .04); knee.add(foot);
      mesh(box, joint, 0, -.03, .065, .25, .1, .44, foot);
      mesh(sphere, isRival ? accent : primary, 0, .045, .1, .137, .115, .235, foot);
      mesh(box, isRival ? pale : accent, 0, .075, .25, .19, .055, .055, foot);
      legs.push({ thigh, knee, foot, side });
    }
    const shadowTexture = tex(canvasTexture(128, 128, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * .49);
      g.addColorStop(0, 'rgba(0,0,0,.48)'); g.addColorStop(.45, 'rgba(0,0,0,.24)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }));
    const shadowMaterial = mat(new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, opacity: .7 }));
    const shadow = mesh(plane, shadowMaterial, 0, .046, 0, 1.9, 1.6); shadow.rotation.x = -Math.PI / 2; shadow.castShadow = shadow.receiveShadow = false;
    return { root, hips, spine, head, arms, legs, primary, shadow, phase: isRival ? 1.9 : 0, isRival, scale: isRival ? 1.035 : 1 };
  }
  const playerModel = makeAthlete(false), rivalModel = makeAthlete(true);

  function pose(model, actor, sim, dt) {
    if (!actor) return;
    const speed = Math.hypot(actor.vx || 0, actor.vz || 0);
    const walking = clamp(speed / 5.5, 0, 1);
    model.phase += dt * (speed * 2.9 + .2);
    const phase = model.phase;
    const breath = Math.sin(sim.time * 2.5 + (model.isRival ? .8 : 0));
    const r = model.root, hips = model.hips, spine = model.spine;
    r.position.set(actor.x || 0, 0, actor.z || 0); r.rotation.y = actor.angle || 0; r.scale.setScalar(model.scale);
    hips.position.set(0, 1.18 + Math.abs(Math.sin(phase)) * .055 * walking + breath * .009 * (1 - walking), 0);
    hips.rotation.set(0, Math.sin(phase) * .075 * walking, 0);
    spine.rotation.set(.05 + walking * .1, Math.sin(phase) * -.11 * walking, 0);
    model.head.rotation.set(-.04, -spine.rotation.y * .6, 0);
    for (const limb of model.legs) {
      const s = limb.side, step = Math.sin(phase + (s > 0 ? Math.PI : 0));
      limb.thigh.position.x = s * .195;
      limb.thigh.rotation.set(step * .62 * walking + (s < 0 ? .14 : -.17) * (1 - walking), 0, s * -.06);
      limb.knee.rotation.set(Math.max(0, -step) * .85 * walking + .11, 0, 0);
      limb.foot.rotation.set(-limb.knee.rotation.x * .28, s * -.09, 0);
    }
    for (const arm of model.arms) {
      const s = arm.side;
      arm.upper.rotation.set(-.65 + Math.sin(phase + (s < 0 ? Math.PI : 0)) * .3 * walking, 0, s * -.12);
      arm.elbow.rotation.set(-1.25 + walking * .25, s * -.12, 0);
    }
    // The root position stays exactly at the simulation position. Only anatomy
    // is animated; a pretty pose can never move a combat hitbox.
    if (model.isRival) {
      const p = 1 - clamp((actor.timer || 0) / Math.max(.001, actor.duration || 1), 0, 1);
      const confidence = clamp(actor.confidence || 0, 0, 1);
      if (actor.state === 'prepare' || actor.state === 'commit') {
        const weight = actor.state === 'commit' ? 1 : smooth(p);
        hips.position.y -= .12 * weight;
        hips.rotation.y = -.18 * weight;
        spine.rotation.y = -.4 * weight; spine.rotation.x = .16;
        model.legs[0].thigh.rotation.x = .32; model.legs[1].thigh.rotation.x = -.35;
        model.legs[0].knee.rotation.x = .23; model.legs[1].knee.rotation.x = .35;
        model.legs[0].thigh.position.x = -.24; model.legs[1].thigh.position.x = .27;
        model.arms[1].upper.rotation.x = -.2 + .4 * weight;
        model.arms[1].elbow.rotation.x = -1.8;
        model.arms[0].upper.rotation.x = -.85; model.arms[0].elbow.rotation.x = -1.28;
        if (actor.learned && actor.state === 'commit') {
          // Facing already turns toward the frozen target, so projecting that
          // target back into the current facing axis would always yield zero.
          // A learned commitment instead has a distinct, directional plant.
          const side = actor.prediction === 'LEFT' ? -1 : actor.prediction === 'RIGHT' ? 1 : 0;
          spine.rotation.z = -side * .17 * confidence;
          model.head.rotation.y = side * .17;
          hips.position.x = side * .06;
          spine.rotation.x += actor.prediction === 'AWAY' ? .13 : actor.prediction === 'THROUGH' ? -.07 : .04;
          model.arms[0].upper.rotation.x -= .12;
          model.legs[side < 0 ? 0 : 1].knee.rotation.x += .15 * confidence;
        }
      } else if (actor.state === 'strike') {
        hips.position.y -= .17; hips.rotation.y = .18;
        spine.rotation.x = .33; spine.rotation.y = .6;
        model.arms[1].upper.rotation.set(-1.53, -.12, .1); model.arms[1].elbow.rotation.set(-.07, 0, 0);
        model.arms[0].upper.rotation.x = -.5; model.arms[0].elbow.rotation.x = -1.7;
        model.legs[0].thigh.rotation.x = -.68; model.legs[0].knee.rotation.x = .62;
        model.legs[1].thigh.rotation.x = .6; model.legs[1].knee.rotation.x = .22;
      } else if (actor.state === 'recover' || actor.state === 'stunned') {
        const broken = actor.broken || actor.state === 'stunned';
        const amount = broken ? 1 : .4;
        hips.position.y -= .22 * amount; spine.rotation.x = .38 * amount;
        spine.rotation.z = .26 * amount; spine.rotation.y = .28;
        model.head.rotation.z = -.15 * amount;
        model.arms[1].upper.rotation.set(-1.15, 0, -.4 * amount); model.arms[1].elbow.rotation.x = -.25;
        model.arms[0].upper.rotation.set(-.35, 0, .7 * amount); model.arms[0].elbow.rotation.x = -.8;
        model.legs[0].thigh.rotation.x = -.28; model.legs[0].knee.rotation.x = .45;
      } else if (actor.state === 'down') {
        hips.position.y = .64; spine.rotation.x = .58; spine.rotation.z = .23;
        model.head.rotation.x = .3;
        model.legs[0].thigh.rotation.x = -.95; model.legs[0].knee.rotation.x = 1.3;
        model.legs[1].thigh.rotation.x = .5; model.legs[1].knee.rotation.x = 1.4;
        model.arms[0].upper.rotation.x = -.3; model.arms[0].elbow.rotation.x = -.2;
        model.arms[1].upper.rotation.x = -.3; model.arms[1].elbow.rotation.x = -.4;
      }
    } else {
      if (actor.dashTimer > 0) {
        const p = 1 - actor.dashTimer / .2;
        hips.position.y -= .22; spine.rotation.x = .48;
        model.legs[0].thigh.rotation.x = .9 - p * .6; model.legs[1].thigh.rotation.x = -.7;
        model.legs[0].knee.rotation.x = .4; model.legs[1].knee.rotation.x = .9;
        model.arms[0].upper.rotation.x = .3; model.arms[1].upper.rotation.x = .6;
        model.arms[0].elbow.rotation.x = -.8; model.arms[1].elbow.rotation.x = -.65;
      }
      if (actor.attackTimer > 0) {
        const p = clamp(1 - actor.attackTimer / .28, 0, 1);
        const extension = p < .3 ? smooth(p / .3) : 1 - smooth((p - .3) / .7);
        spine.rotation.y = -.2 + extension * .85; spine.rotation.x += extension * .13;
        model.arms[1].upper.rotation.x = -.1 - extension * 1.5;
        model.arms[1].elbow.rotation.x = -1.7 + extension * 1.65;
        model.arms[1].upper.rotation.z = .12;
        hips.rotation.y = extension * .15;
      }
      if (actor.hp <= 0) {
        hips.position.y = .63; spine.rotation.x = .7; model.head.rotation.x = .3;
        model.legs[0].thigh.rotation.x = -.8; model.legs[0].knee.rotation.x = 1.3;
        model.legs[1].knee.rotation.x = 1.45;
      }
    }
    const hit = clamp((actor.hitTimer || 0) / .25, 0, 1);
    if (hit > 0) { spine.rotation.x -= Math.sin(hit * Math.PI) * .25; spine.rotation.z += Math.sin(hit * Math.PI) * -.13; }
    model.primary.emissive.setHex(model.isRival ? 0xf86b3d : 0xf4ead4);
    model.primary.emissiveIntensity = hit * .55;
    model.shadow.position.set(actor.x || 0, .046, actor.z || 0);
    model.shadow.scale.set(1.8 + walking * .2, 1.55 + walking * .2, 1);
  }

  // Threat presentation: a lane with a directionally coherent texture, a solid
  // boundary, and sole silhouettes. Shape carries the warning without colour.
  const lanePointCount = 26;
  const lanePositions = new Float32Array(lanePointCount * 9);
  const laneUV = new Float32Array(lanePointCount * 6);
  const laneGeometry = geo(new THREE.BufferGeometry());
  laneGeometry.setAttribute('position', new THREE.BufferAttribute(lanePositions, 3).setUsage(THREE.DynamicDrawUsage));
  laneGeometry.setAttribute('uv', new THREE.BufferAttribute(laneUV, 2).setUsage(THREE.DynamicDrawUsage));
  const stripeTexture = tex(canvasTexture(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.58)';
    for (let i = -2; i < 6; i++) { c.beginPath(); c.moveTo(i * 40, 0); c.lineTo(i * 40 + 15, 0); c.lineTo(i * 40 - 113, h); c.lineTo(i * 40 - 128, h); c.closePath(); c.fill(); }
  }));
  stripeTexture.wrapS = stripeTexture.wrapT = THREE.RepeatWrapping; stripeTexture.repeat.set(1, 3);
  const laneMaterial = mat(new THREE.MeshBasicMaterial({ map: stripeTexture, color: C.chalk, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false }));
  const lane = new THREE.Mesh(laneGeometry, laneMaterial); lane.frustumCulled = false; lane.renderOrder = 2; scene.add(lane);
  const borderGeometry = geo(new THREE.BufferGeometry());
  borderGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((lanePointCount + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const borderMaterial = mat(new THREE.LineBasicMaterial({ color: C.chalk, transparent: true, opacity: .55, depthWrite: false }));
  const laneBorder = new THREE.Line(borderGeometry, borderMaterial); laneBorder.frustumCulled = false; laneBorder.renderOrder = 3; scene.add(laneBorder);
  const footprint = new THREE.Shape();
  footprint.moveTo(-.12, -.24); footprint.lineTo(.12, -.24); footprint.lineTo(.15, .13);
  footprint.quadraticCurveTo(.14, .3, .025, .33); footprint.quadraticCurveTo(-.13, .3, -.16, .15); footprint.closePath();
  const footprintGeometry = geo(new THREE.ShapeGeometry(footprint, 4));
  const footprintMaterial = mat(new THREE.MeshBasicMaterial({ color: C.chalk, transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false }));
  const forecast = new THREE.Group(); scene.add(forecast);
  for (const s of [-1, 1]) {
    const foot = new THREE.Mesh(footprintGeometry, footprintMaterial); foot.rotation.x = -Math.PI / 2;
    foot.rotation.z = s * -.15; foot.position.set(s * .21, .06, s * .08); forecast.add(foot);
  }
  const brackets = [];
  for (const x of [-.64, .64]) for (const z of [-.7, .7]) {
    brackets.push([x - Math.sign(x) * .12, .065, z], [x, .065, z], [x, .065, z - Math.sign(z) * .13]);
  }
  const bracketPoints = [];
  for (let i = 0; i < brackets.length; i += 3) bracketPoints.push(...brackets[i], ...brackets[i + 1], ...brackets[i + 1], ...brackets[i + 2]);
  const bracketGeometry = geo(new THREE.BufferGeometry()); bracketGeometry.setAttribute('position', new THREE.Float32BufferAttribute(bracketPoints, 3));
  const bracketMaterial = mat(new THREE.LineBasicMaterial({ color: C.chalk, transparent: true, opacity: .9, depthWrite: false }));
  forecast.add(new THREE.LineSegments(bracketGeometry, bracketMaterial));

  function updateThreat(sim) {
    const rival = sim.rival;
    const p = 1 - clamp((rival.timer || 0) / Math.max(.001, rival.duration || 1), 0, 1);
    const threat = ['commit', 'strike'].includes(rival.state) || (rival.state === 'prepare' && p > .68);
    const show = threat && ['playing', 'paused'].includes(sim.mode);
    lane.visible = laneBorder.visible = forecast.visible = show;
    if (!show) return;
    const x1 = Number.isFinite(rival.originX) ? rival.originX : rival.x;
    const z1 = Number.isFinite(rival.originZ) ? rival.originZ : rival.z;
    const x2 = Number.isFinite(rival.targetX) ? rival.targetX : sim.player.x;
    const z2 = Number.isFinite(rival.targetZ) ? rival.targetZ : sim.player.z;
    let dx = x2 - x1, dz = z2 - z1;
    const distance = Math.max(.1, Math.hypot(dx, dz)); dx /= distance; dz /= distance;
    // The entire capsule matches the swept combat envelope, including the
    // player's body radius and both rounded endpoints (simulation: 1.03).
    const laneWidth = 1.03, nx = -dz, nz = dx, y = .067, outline = [];
    for (let i = 0; i <= 12; i++) {
      const a = -Math.PI / 2 + Math.PI * i / 12;
      outline.push([x2 + (dx * Math.cos(a) + nx * Math.sin(a)) * laneWidth, y, z2 + (dz * Math.cos(a) + nz * Math.sin(a)) * laneWidth]);
    }
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI / 2 + Math.PI * i / 12;
      outline.push([x1 + (dx * Math.cos(a) + nx * Math.sin(a)) * laneWidth, y, z1 + (dz * Math.cos(a) + nz * Math.sin(a)) * laneWidth]);
    }
    const centre = [(x1 + x2) / 2, y, (z1 + z2) / 2];
    const uvFor = p => [((p[0] - x1) * nx + (p[2] - z1) * nz + laneWidth) / (laneWidth * 2), ((p[0] - x1) * dx + (p[2] - z1) * dz + laneWidth) / (distance + laneWidth * 2)];
    for (let i = 0; i < lanePointCount; i++) {
      const a = outline[i], b = outline[(i + 1) % lanePointCount];
      lanePositions.set([...centre, ...a, ...b], i * 9);
      laneUV.set([.5, .5, ...uvFor(a), ...uvFor(b)], i * 6);
      borderGeometry.attributes.position.array.set(a, i * 3);
    }
    borderGeometry.attributes.position.array.set(outline[0], lanePointCount * 3);
    laneGeometry.attributes.position.needsUpdate = true; laneGeometry.attributes.uv.needsUpdate = true;
    borderGeometry.attributes.position.needsUpdate = true;
    const strength = rival.state === 'strike' ? .75 : rival.state === 'commit' ? .48 : .2;
    laneMaterial.opacity = strength; laneMaterial.color.setHex(rival.learned ? 0xf38966 : C.chalk);
    borderMaterial.opacity = strength + .18;
    forecast.position.set(x2, 0, z2); forecast.rotation.y = Math.atan2(dx, dz);
    forecast.visible = show && !!rival.learned;
    footprintMaterial.opacity = .65 + .2 * Math.sin(sim.time * 15);
    forecast.scale.setScalar(rival.state === 'strike' ? 1.12 : 1);
  }

  // Fixed-capacity physical flecks, shoe dust and contact cuts. No effects grow
  // an unbounded geometry list and no particles have gameplay significance.
  const CAP = 192;
  const particles = Array.from({ length: CAP }, () => ({ life: 0, duration: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, scale: 0, spin: 0, kind: 0, color: C.ivory }));
  const particleMaterial = mat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, depthWrite: false }));
  const particleMesh = new THREE.InstancedMesh(box, particleMaterial, CAP);
  particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); particleMesh.frustumCulled = false; particleMesh.renderOrder = 4; scene.add(particleMesh);
  const random = seeded(99281); let particleCursor = 0, activeParticles = 0, eventCount = 0;
  const invisibleMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < CAP; i++) { particleMesh.setMatrixAt(i, invisibleMatrix); particleMesh.setColorAt(i, new THREE.Color(C.ivory)); }
  function emit(x, z, count, color, power = 1, kind = 0) {
    if (settings.reducedMotion) count = Math.ceil(count * .35);
    for (let i = 0; i < count; i++) {
      const particle = particles[particleCursor]; particleCursor = (particleCursor + 1) % CAP;
      const a = random() * TAU, speed = (1 + random() * 3.4) * power;
      particle.duration = .2 + random() * (kind === 1 ? .22 : .42); particle.life = particle.duration;
      particle.x = x + (random() - .5) * .22; particle.y = kind === 1 ? .07 : .7 + random() * .75; particle.z = z + (random() - .5) * .22;
      particle.vx = Math.cos(a) * speed; particle.vz = Math.sin(a) * speed;
      particle.vy = kind === 1 ? .3 + random() : 1.5 + random() * 3;
      particle.scale = (kind === 1 ? .035 : .025) + random() * .035;
      particle.spin = random() * TAU; particle.kind = kind; particle.color = color;
    }
  }
  function handleEvents(events = []) {
    for (const e of events) {
      eventCount++;
      const x = Number.isFinite(e.x) ? e.x : 0, z = Number.isFinite(e.z) ? e.z : 0;
      if (e.type === 'dash') emit(x, z, 13, e.actor === 'rival' ? 0xe88a65 : C.ivory, .65, 1);
      else if (e.type === 'hit') { emit(x, z, 25, C.chalk, 1.1); shake = Math.max(shake, .12); }
      else if (e.type === 'hurt') { emit(x, z, 20, 0xec8361, .95); shake = Math.max(shake, .17); }
      else if (e.type === 'block') emit(x, z, 9, C.steel, .7);
      else if (e.type === 'readBroken') { emit(x, z, 40, 0xf9cd8b, 1.4); shake = Math.max(shake, .16); }
      else if (e.type === 'step') emit(x, z, 2, 0x91958d, .2, 1);
      else if (e.type === 'boutWin' || e.type === 'matchWin') emit(x, z, 40, C.ivory, 1.6);
    }
  }
  function updateParticles(dt) {
    activeParticles = 0;
    for (let i = 0; i < CAP; i++) {
      const p = particles[i];
      if (p.life <= 0) { particleMesh.setMatrixAt(i, invisibleMatrix); continue; }
      p.life -= dt;
      if (p.life <= 0) { particleMesh.setMatrixAt(i, invisibleMatrix); continue; }
      activeParticles++;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 11 * dt;
      if (p.y < .06) { p.y = .06; p.vy = Math.abs(p.vy) * .2; p.vx *= .9; p.vz *= .9; }
      const fade = clamp(p.life / p.duration, 0, 1), size = p.scale * Math.sqrt(fade);
      dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.spin + p.life * 3, p.spin, p.life * 4);
      dummy.scale.set(size * (p.kind === 1 ? 3 : 1), size * .4, size * (p.kind === 1 ? 1 : 3.5));
      dummy.updateMatrix(); particleMesh.setMatrixAt(i, dummy.matrix);
      scratchColor.setHex(p.color).multiplyScalar(.55 + fade * .45); particleMesh.setColorAt(i, scratchColor);
    }
    particleMesh.instanceMatrix.needsUpdate = true; particleMesh.instanceColor.needsUpdate = true;
    particleMesh.visible = activeParticles > 0;
  }

  // Air volume is a single point draw, kept subtle and outside the combat cues.
  const dustGeometry = geo(new THREE.BufferGeometry());
  const dustPositions = new Float32Array(160 * 3);
  for (let i = 0; i < dustPositions.length; i += 3) { dustPositions[i] = (random() - .5) * 29; dustPositions[i + 1] = .4 + random() * 10; dustPositions[i + 2] = -15 + random() * 21; }
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMaterial = mat(new THREE.PointsMaterial({ color: 0xd7c5a5, size: .018, transparent: true, opacity: .19, depthWrite: false, sizeAttenuation: true }));
  const dust = new THREE.Points(dustGeometry, dustMaterial); scene.add(dust);

  function resize(w, h) {
    width = Math.max(1, w); height = Math.max(1, h);
    const quality = settings.quality;
    const cap = quality === 'low' ? 1 : quality === 'balanced' ? 1.35 : 1.7;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
    renderer.setSize(width, height, false); camera.aspect = width / height;
    camera.clearViewOffset();
    if (camera.aspect < .85) camera.setViewOffset(width, height, 0, height * .035, width, height);
    camera.updateProjectionMatrix();
    portraitFrame.active = false;
  }
  function setSettings(next = {}) {
    settings = { ...settings, ...next };
    const low = settings.quality === 'low';
    renderer.shadowMap.enabled = !low;
    const size = settings.quality === 'high' ? 2048 : 1024;
    if (key.shadow.mapSize.x !== size) {
      key.shadow.mapSize.set(size, size);
      if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; }
      renderer.shadowMap.needsUpdate = true;
    }
    dust.visible = !low && !settings.reducedMotion;
    seatSupports.visible = !low;
    resize(width, height);
  }
  function render(sim, dt = 1 / 60) {
    if (disposed || !sim || !sim.player || !sim.rival) return;
    dt = clamp(Number.isFinite(dt) ? dt : 0, 0, .05); renderSeconds += dt;
    const paused = sim.mode === 'paused';
    const animationDT = paused ? 0 : dt;
    if (currentRound !== sim.round) {
      currentRound = sim.round || 0;
      const oldMap = posterMaterial.map;
      posterMaterial.map = tex(posterTexture(currentRound)); posterMaterial.needsUpdate = true;
      if (oldMap) { oldMap.dispose(); textures.delete(oldMap); }
    }
    const round = sim.round || 0;
    key.intensity = approach(key.intensity, round === 2 ? 3.15 : 3.6, 1.5, dt);
    hemi.intensity = approach(hemi.intensity, round === 2 ? 1.15 : 1.55, 1.5, dt);
    rim.intensity = approach(rim.intensity, round === 2 ? 2.8 : 2.15, 1.5, dt);
    warm.intensity = approach(warm.intensity, round === 2 ? 57 : 42, 1.5, dt);
    pose(playerModel, sim.player, sim, animationDT); pose(rivalModel, sim.rival, sim, animationDT);
    updateThreat(sim); updateParticles(animationDT);
    if (!paused && !settings.reducedMotion) dust.rotation.y = Math.sin(renderSeconds * .025) * .015;
    const aspect = width / height;
    const d = Math.max(sim.mode === 'title' ? 33.5 : 25.5, 9.3 / (Math.tan(camera.fov * Math.PI / 360) * Math.max(.25, aspect)) + 3.5);
    // Stable screen axes. Small camera composition changes never orbit the court.
    const centreX = ((sim.player.x || 0) + (sim.rival.x || 0)) * .5;
    const centreZ = ((sim.player.z || 0) + (sim.rival.z || 0)) * .5;
    const targetX = settings.reducedMotion || sim.mode === 'title' ? 0 : clamp(centreX * .055, -.2, .2);
    const targetZ = -1 + (settings.reducedMotion ? 0 : clamp(centreZ * .035, -.15, .15));
    cameraTarget.x = approach(cameraTarget.x, targetX, 3, dt); cameraTarget.z = approach(cameraTarget.z, targetZ, 3, dt);
    cameraTarget.y = aspect < .85 ? -.25 : .4;
    const portraitCombat = aspect < .85 && sim.mode !== 'title';
    cameraPosition.set(cameraTarget.x, d * (portraitCombat ? .8 : .636), targetZ + d * (portraitCombat ? .6 : .772));
    shake = Math.max(0, shake - animationDT * .85);
    const shakeAmount = settings.reducedMotion || paused ? 0 : Math.min(.16, Math.max(shake, sim.shake || 0)) * .32;
    camera.position.copy(cameraPosition);
    if (shakeAmount) { camera.position.x += Math.sin(renderSeconds * 73) * shakeAmount; camera.position.y += Math.cos(renderSeconds * 89) * shakeAmount * .55; }
    camera.lookAt(cameraTarget); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    const framing = computePortraitFraming(sim, p => {
      projectedPoint.set(p[0], p[1], p[2]).project(camera);
      return [(projectedPoint.x + 1) * width / 2, (1 - projectedPoint.y) * height / 2];
    }, width, height, dt, portraitFrame);
    if (portraitCombat) {
      cropMatrix.makeScale(framing.zoom, framing.zoom, 1);
      cropMatrix.elements[12] = framing.zoom - 1 + 2 * framing.x / width;
      cropMatrix.elements[13] = 1 - framing.zoom - 2 * framing.y / height;
      camera.projectionMatrix.premultiply(cropMatrix);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    renderer.render(scene, camera);
  }
  function stats() {
    return {
      renderer: 'WebGL2', drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
      activeParticles, particleCapacity: CAP, events: eventCount,
      pixelRatio: renderer.getPixelRatio(), width, height, quality: settings.quality,
      shadows: renderer.shadowMap.enabled, artistGeometry: 'original procedural',
      portraitZoom: portraitFrame.zoom, portraitFitBounds: portraitFrame.bounds || null,
    };
  }
  function dispose() {
    if (disposed) return; disposed = true;
    geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
    envTarget.dispose(); renderer.dispose(); scene.clear();
  }
  setSettings(initialSettings);
  resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  return { render, handleEvents, resize, setSettings, stats, dispose };
}
