import * as THREE from './vendor/three.module.js';

// All geometry here is presentation. The terrain and LEVEL remain the sole
// authority for contact, route progression, and obstacle dimensions.
export function createWorld(canvas, terrain, LEVEL) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, alpha: false, powerPreference: 'high-performance'
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  // r187 removed the old soft-PCF mode; ordinary PCF is its supported path.
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x91a5b8);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x91a5b8, 0.0038);
  scene.environmentIntensity = 0.30;
  const camera = new THREE.PerspectiveCamera(48, 1, 0.15, 360);
  const resources = new Set();
  const textures = new Set();
  const materials = new Set();
  const keep = object => { resources.add(object); return object; };
  const material = object => { materials.add(object); return object; };
  const texture = object => { textures.add(object); return object; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const v3 = new THREE.Vector3();
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const mat4 = new THREE.Matrix4();
  const localMatrix = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const axisX = new THREE.Vector3(1, 0, 0);
  const identity = new THREE.Quaternion();
  const tint = new THREE.Color();
  let rng = 918371;
  function random() {
    rng ^= rng << 13; rng ^= rng >>> 17; rng ^= rng << 5;
    return (rng >>> 0) / 4294967296;
  }

  let viewportW = 1, viewportH = 1, suppliedDpr = 1, quality = 'high';
  let visualTime = 0, lastTerrainVersion = -1, lastWetness = -1;
  let currentWetness = 1, lastState = null, initializedCamera = false;
  let pressurePose = 0, landingCompression = 0, cameraReaction = 0;
  let previousGrounded = true, particleAccumulator = 0, disposed = false;

  const unitBox = keep(new THREE.BoxGeometry(1, 1, 1));
  const unitCylinder = keep(new THREE.CylinderGeometry(1, 1, 1, 10, 1));
  const unitSphere = keep(new THREE.SphereGeometry(1, 12, 8));
  const unitPlane = keep(new THREE.PlaneGeometry(1, 1));
  const roundedBox = makeRoundedBox(0.16);

  function makeRoundedBox(radius) {
    const geometry = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      va.fromBufferAttribute(position, i);
      vb.set(
        clamp(va.x, -0.5 + radius, 0.5 - radius),
        clamp(va.y, -0.5 + radius, 0.5 - radius),
        clamp(va.z, -0.5 + radius, 0.5 - radius)
      );
      vc.copy(va).sub(vb).normalize().multiplyScalar(radius).add(vb);
      position.setXYZ(i, vc.x, vc.y, vc.z);
    }
    geometry.computeVertexNormals();
    return keep(geometry);
  }

  function canvasTexture(width, height, draw, colorSpace = THREE.SRGBColorSpace) {
    const node = document.createElement('canvas');
    node.width = width; node.height = height;
    draw(node.getContext('2d'), width, height);
    const result = new THREE.CanvasTexture(node);
    result.colorSpace = colorSpace;
    result.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return texture(result);
  }

  const concreteGrain = canvasTexture(512, 512, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const r = random();
      const n = 170 + Math.floor(r * 68) - (r < 0.025 ? 65 : 0);
      img.data[i] = n; img.data[i + 1] = n; img.data[i + 2] = n;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    ctx.strokeStyle = 'rgba(245,245,245,.13)'; ctx.lineWidth = 1;
    for (let i = 0; i < 90; i++) {
      const x = random() * w, y = random() * h;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x + 12 + random() * 80, y + random() * 4); ctx.stroke();
    }
  }, THREE.NoColorSpace);
  concreteGrain.wrapS = concreteGrain.wrapT = THREE.RepeatWrapping;
  concreteGrain.repeat.set(13, 11);

  const stoneRoughness = canvasTexture(128, 128, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = 180 + Math.floor(random() * 65);
      img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, THREE.NoColorSpace);
  stoneRoughness.wrapS = stoneRoughness.wrapT = THREE.RepeatWrapping;
  stoneRoughness.repeat.set(8, 8);

  // A deliberately composed studio-like sky reflection produces readable damp
  // concrete without downloading an HDR image or faking a luminous floor.
  const skyFaces = [];
  for (let f = 0; f < 6; f++) {
    const face = document.createElement('canvas');
    face.width = face.height = 128;
    const ctx = face.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    if (f === 2) {
      grad.addColorStop(0, '#9eafbc'); grad.addColorStop(1, '#d2d8d3');
    } else if (f === 3) {
      grad.addColorStop(0, '#78786d'); grad.addColorStop(1, '#a59782');
    } else {
      grad.addColorStop(0, '#96aebd'); grad.addColorStop(0.52, '#d8d6c4');
      grad.addColorStop(0.69, '#ead3b0'); grad.addColorStop(1, '#8a8c81');
    }
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
    if (f === 0 || f === 4) {
      const glow = ctx.createRadialGradient(30, 64, 1, 30, 64, 55);
      glow.addColorStop(0, 'rgba(255,244,216,.85)');
      glow.addColorStop(1, 'rgba(255,244,216,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, 128, 128);
    }
    skyFaces.push(face);
  }
  const skyCube = texture(new THREE.CubeTexture(skyFaces));
  skyCube.colorSpace = THREE.SRGBColorSpace; skyCube.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environmentTarget = pmrem.fromCubemap(skyCube);
  scene.environment = environmentTarget.texture;
  pmrem.dispose();

  const hemisphere = new THREE.HemisphereLight(0x91b1d0, 0x17263c, 0.64);
  scene.add(hemisphere);
  const sunlight = new THREE.DirectionalLight(0xffcd93, 3.15);
  sunlight.position.set(-31, 34, -24);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(2048, 2048);
  sunlight.shadow.camera.left = -58; sunlight.shadow.camera.right = 58;
  sunlight.shadow.camera.top = 54; sunlight.shadow.camera.bottom = -54;
  sunlight.shadow.camera.near = 1; sunlight.shadow.camera.far = 150;
  sunlight.shadow.bias = -0.00012; sunlight.shadow.normalBias = 0.025;
  sunlight.shadow.radius = 1.4;
  sunlight.target.position.set(0, 0, -2);
  scene.add(sunlight, sunlight.target);

  const architectureMat = material(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.88, roughnessMap: stoneRoughness, metalness: 0
  }));
  const darkMat = material(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.7, metalness: 0.08
  }));
  const glassMat = material(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.22, metalness: 0.37, envMapIntensity: 0.6
  }));
  const steelMat = material(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.48, metalness: 0.55
  }));
  const paintMat = material(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.55, metalness: 0.06
  }));

  function staticBatch(geometry, mat, entries, cast = false, receive = true) {
    if (!entries.length) return null;
    const mesh = new THREE.InstancedMesh(geometry, mat, entries.length);
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      va.set(e.x, e.y, e.z);
      scale.set(e.sx, e.sy, e.sz);
      quat.identity();
      if (e.q) quat.copy(e.q);
      else if (e.ry) quat.setFromAxisAngle(up, e.ry);
      mat4.compose(va, quat, scale);
      mesh.setMatrixAt(i, mat4);
      mesh.setColorAt(i, tint.set(e.color ?? 0xffffff));
    }
    mesh.castShadow = cast; mesh.receiveShadow = receive;
    mesh.computeBoundingSphere();
    scene.add(mesh);
    return mesh;
  }

  const masonry = [], deepDetails = [], glass = [], rails = [], painted = [];
  const box = (list, x, y, z, sx, sy, sz, color, ry = 0) =>
    list.push({x, y, z, sx, sy, sz, color, ry});
  function rod(list, x1, y1, z1, x2, y2, z2, radius, color) {
    va.set(x1, y1, z1); vb.set(x2, y2, z2);
    vc.copy(vb).sub(va);
    const length = vc.length();
    if (length < 0.001) return;
    quat.setFromUnitVectors(up, vc.multiplyScalar(1 / length));
    list.push({
      x: (x1 + x2) / 2, y: (y1 + y2) / 2, z: (z1 + z2) / 2,
      sx: radius, sy: length, sz: radius, color, q: quat.clone()
    });
  }

  // The yard sits inside a connected urban block. No decorative solid is
  // placed within the simulated slab's collision bounds.
  const W = terrain.width, D = terrain.depth;
  box(masonry, 0, -3.25, 0, W + 7, 1.5, D + 7, 0x817a6b);
  box(masonry, 0, -0.58, -D / 2 - 1.3, W + 3.8, 1.2, 2.6, 0xb2ac9a);
  box(masonry, -W / 2 - 1.3, -0.58, 0, 2.6, 1.2, D, 0xb6af9d);
  box(masonry, W / 2 + 1.3, -0.58, 0, 2.6, 1.2, D, 0xb2a995);
  box(masonry, 0, -0.58, D / 2 + 1.3, W + 3.8, 1.2, 2.6, 0xb2a995);
  box(masonry, 0, -1.9, 0, 240, 1, 230, 0x99998b);
  box(deepDetails, 0, -1.35, 47, 140, 0.05, 9, 0x555d5b);
  box(masonry, 0, -1.26, 54, 140, 0.14, 3, 0xb8ae98);
  for (let i = -6; i <= 6; i++) {
    box(painted, i * 7.8, -1.30, 47, 3.4, 0.025, 0.12, 0xc8bb91);
  }

  function building(x, z, width, depth, height, color, face) {
    const trim = face === 'right' ? 0xbd9064 : face === 'left' ? 0x9aaba7 : 0xb79a72;
    const sill = face === 'right' ? 0xa98460 : face === 'left' ? 0x7c9297 : 0xa18a6e;
    box(masonry, x, height / 2 - 0.5, z, width, height, depth, color);
    box(masonry, x, height + 0.05, z, width + 0.5, 0.55, depth + 0.5, trim);
    box(masonry, x, height + 0.62, z, width + 0.14, 0.6, depth + 0.14, color);
    box(deepDetails, x, height + 0.96, z, width - 0.45, 0.12, depth - 0.45, 0x344955);
    const nFloors = Math.max(2, Math.floor((height - 2) / 3.2));
    const length = face === 'front' ? width : depth;
    const n = Math.max(2, Math.floor((length - 2.4) / 3.0));
    const spacing = (length - 2.4) / n;
    for (let j = 0; j < nFloors; j++) {
      const y = 2 + j * 3.2;
      if (face === 'front') {
        box(masonry, x, y - 0.93, z + depth / 2 + 0.15, width + 0.28, 0.18, 0.45, sill);
      } else {
        const s = face === 'right' ? 1 : -1;
        box(masonry, x + s * (width / 2 + 0.15), y - 0.93, z, 0.45, 0.18, depth + 0.28, sill);
      }
      for (let i = 0; i < n; i++) {
        const p = -length / 2 + 1.2 + spacing * (i + 0.5);
        const lit = random() > 0.93;
        const windowColor = lit ? 0xb08249 : (random() > 0.5 ? 0x294c61 : 0x1c344b);
        if (face === 'front') {
          box(deepDetails, x + p, y, z + depth / 2 + 0.025, 1.78, 2.16, 0.12, 0x243c49);
          box(glass, x + p, y + 0.04, z + depth / 2 + 0.098, 1.46, 1.85, 0.025, windowColor);
          box(masonry, x + p, y - 1.08, z + depth / 2 + 0.3, 1.95, 0.12, 0.57, trim);
          box(deepDetails, x + p, y + 0.04, z + depth / 2 + 0.12, 0.055, 1.85, 0.035, 0x526d76);
        } else {
          const s = face === 'right' ? 1 : -1;
          box(deepDetails, x + s * (width / 2 + 0.025), y, z + p, 0.12, 2.16, 1.78, 0x243c49);
          box(glass, x + s * (width / 2 + 0.098), y + 0.04, z + p, 0.025, 1.85, 1.46, windowColor);
          box(masonry, x + s * (width / 2 + 0.3), y - 1.08, z + p, 0.57, 0.12, 1.95, trim);
          box(deepDetails, x + s * (width / 2 + 0.12), y + 0.04, z + p, 0.035, 1.85, 0.055, 0x526d76);
        }
      }
    }
    // Tall facade piers give the block its rhythm rather than random boxes.
    for (let i = 0; i <= n; i += 3) {
      const p = -length / 2 + 1.2 + spacing * i;
      if (face === 'front') box(masonry, x + p, height / 2, z + depth / 2 + 0.2, 0.36, height, 0.6, trim);
      else {
        const s = face === 'right' ? 1 : -1;
        box(masonry, x + s * (width / 2 + 0.2), height / 2, z + p, 0.6, height, 0.36, trim);
      }
    }
    // Set-back rooftop machine rooms are deliberately low-contrast silhouettes.
    box(masonry, x - width * 0.18, height + 2.1, z - depth * 0.08, width * 0.36, 2.4, depth * 0.48, 0x617986);
  }

  building(-20, -57, 42, 13, 21, 0x97604d, 'front');
  building(28, -63, 29, 16, 31, 0xa18b68, 'front');
  building(-58, -8, 13, 62, 19, 0xb16e49, 'right');
  building(60, -11, 16, 54, 25, 0x627c88, 'left');
  building(-40, -87, 23, 17, 33, 0x778590, 'front');
  building(4, -97, 25, 20, 44, 0x7e8f99, 'front');
  building(57, -90, 25, 15, 37, 0x87969c, 'front');

  // Yard retaining walls, form ties, and caps.
  const walls = [
    [-47.1, 1.4, -3, 1.35, 4.4, 75],
    [47.1, 1.4, -3, 1.35, 4.4, 75],
    [-24, 1.4, -40.1, 47, 4.4, 1.3],
    [29, 1.4, -40.1, 36, 4.4, 1.3]
  ];
  for (const w of walls) {
    box(masonry, ...w, 0x8f7f69);
    box(masonry, w[0], w[1] + w[4] / 2 + 0.1, w[2], w[3] + 0.16, 0.22, w[5] + 0.16, 0xbda580);
  }
  for (let z = -34; z <= 30; z += 4.6) {
    for (const x of [-46.405, 46.405]) {
      box(deepDetails, x, 0.65, z, 0.018, 0.09, 0.09, 0x696d62);
      box(deepDetails, x, 2.55, z, 0.018, 0.09, 0.09, 0x696d62);
    }
  }
  for (let x = -43; x <= 43; x += 4.6) {
    if (x > -1 && x < 12) continue;
    box(deepDetails, x, 0.65, -39.43, 0.09, 0.09, 0.02, 0x696d62);
    box(deepDetails, x, 2.55, -39.43, 0.09, 0.09, 0.02, 0x696d62);
  }
  // A framed entrance gives the space an obvious human scale.
  box(masonry, 0, 1.5, -40.1, 1.4, 4.6, 2.2, 0xccc0a7);
  box(masonry, 12, 1.5, -40.1, 1.4, 4.6, 2.2, 0xccc0a7);
  box(masonry, 6, 4.1, -40.1, 13.4, 0.85, 2.2, 0xccc0a7);
  box(deepDetails, 6, -0.5, -44, 11, 0.16, 8, 0x707669);
  // Low south bollards leave the fixed camera's view unobstructed.
  for (const x of [-40, -32, -24, 24, 32, 40]) {
    box(masonry, x, 0.4, 39.5, 0.48, 2.8, 0.48, 0xb7af98);
    box(deepDetails, x, 1.72, 39.5, 0.51, 0.13, 0.51, 0x48595a);
  }
  for (let z = -31; z < 28; z += 2.5) {
    box(painted, 45.35, 0.25, z, 0.85, 0.3, 2.2, ((Math.floor(z / 2.5) % 2) ? 0xd7b76f : 0x515e5b));
    box(painted, -45.35, 0.25, z, 0.85, 0.3, 2.2, ((Math.floor(z / 2.5) % 2) ? 0xd7b76f : 0x515e5b));
  }

  // A real scaffold pattern and one crane provide fine silhouette detail.
  for (let x = -43; x <= -19; x += 4) {
    rod(rails, x, -0.1, -44, x, 13, -44, 0.065, 0x8c9187);
    rod(rails, x, -0.1, -47, x, 13, -47, 0.065, 0x8c9187);
    for (let y = 1; y < 13; y += 3) {
      rod(rails, x, y, -44, x, y, -47, 0.055, 0x9b9c8e);
      if (x < -19) {
        rod(rails, x, y, -44, x + 4, y + 3, -44, 0.036, 0x93988b);
        box(masonry, x + 2, y - 0.05, -45.5, 4.05, 0.10, 3.05, 0x999486);
      }
    }
  }
  const cx = -47, cz = -74, craneHeight = 40;
  for (const dx of [-0.9, 0.9]) for (const dz of [-0.9, 0.9]) {
    rod(rails, cx + dx, 0, cz + dz, cx + dx, craneHeight, cz + dz, 0.13, 0xac7652);
  }
  for (let y = 0; y < craneHeight; y += 3) {
    rod(rails, cx - 0.9, y, cz + 0.9, cx + 0.9, y + 3, cz + 0.9, 0.075, 0xaf7954);
    rod(rails, cx + 0.9, y, cz - 0.9, cx - 0.9, y + 3, cz - 0.9, 0.075, 0xaf7954);
    rod(rails, cx - 0.9, y, cz - 0.9, cx - 0.9, y + 3, cz + 0.9, 0.075, 0xaf7954);
  }
  for (const z of [cz - 0.65, cz + 0.65]) {
    rod(rails, cx - 12, 39.8, z, cx + 32, 39.8, z, 0.12, 0xad7954);
    rod(rails, cx - 12, 41.2, z, cx + 32, 41.2, z, 0.1, 0xb8865e);
    for (let x = cx - 12; x < cx + 31; x += 2.8) {
      rod(rails, x, 39.8, z, x + 2.8, 41.2, z, 0.06, 0xad7954);
    }
  }
  rod(rails, cx + 20, 40, cz, cx + 20, 16, cz, 0.025, 0x4c5a58);
  box(painted, cx - 9, 39.5, cz, 3, 3, 2.1, 0x9a9c8c);
  box(painted, cx + 2, 38.8, cz + 0.3, 2.8, 2.3, 2.2, 0xc6a475);

  // Formwork stock stays on the perimeter. It is purposeful, not obstacle scatter.
  for (let i = 0; i < 6; i++) {
    box(painted, 45.2, 0.4 + i * 0.17, -21, 1.2, 0.12, 5.8, 0x92765b);
    box(masonry, -45.2, 0.3 + i * 0.18, 22, 1.2, 0.13, 4.1, 0xb4aa91);
  }

  staticBatch(unitBox, architectureMat, masonry, true);
  staticBatch(unitBox, darkMat, deepDetails, false);
  staticBatch(unitBox, glassMat, glass, false);
  staticBatch(unitCylinder, steelMat, rails, false);
  staticBatch(unitBox, paintMat, painted, true);

  // Sculptable slab: one vertex per authoritative terrain sample.
  const groundGeometry = keep(new THREE.PlaneGeometry(W, D, terrain.cols - 1, terrain.rows - 1));
  groundGeometry.rotateX(-Math.PI / 2);
  const groundPosition = groundGeometry.attributes.position;
  groundPosition.setUsage(THREE.DynamicDrawUsage);
  const groundColors = new Float32Array(terrain.cols * terrain.rows * 3);
  groundGeometry.setAttribute('color', new THREE.BufferAttribute(groundColors, 3).setUsage(THREE.DynamicDrawUsage));
  const vertexNoise = new Float32Array(terrain.cols * terrain.rows);
  for (let i = 0; i < vertexNoise.length; i++) vertexNoise[i] = random() * 0.012 - 0.006;
  const groundMaterial = material(new THREE.MeshPhysicalMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.28, metalness: 0.025,
    roughnessMap: concreteGrain, bumpMap: concreteGrain, bumpScale: 0.014,
    clearcoat: 0.34, clearcoatRoughness: 0.29, envMapIntensity: 0.82
  }));
  groundMaterial.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vYardPosition;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvYardPosition = position;'
    );
    shader.fragmentShader = 'varying vec3 vYardPosition;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      [
        '#include <color_fragment>',
        'vec2 jointCell = abs(mod(vYardPosition.xz + vec2(44.0,36.0),vec2(22.0,18.0))-vec2(11.0,9.0));',
        'float jointD = min(11.0-jointCell.x,9.0-jointCell.y);',
        'float jointLine = 1.0-smoothstep(0.018,0.065,jointD);',
        'diffuseColor.rgb *= 1.0-jointLine*0.38;'
      ].join('\n')
    );
  };
  const ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.receiveShadow = true; ground.castShadow = true; ground.frustumCulled = false;
  scene.add(ground);

  // The visible section edge follows the same boundary heights as the surface.
  const edgeVertices = [], edgeIndices = [];
  const edgeSamples = [];
  function edgeSegment(a, b) {
    const n = edgeVertices.length / 3;
    const ax = (a % terrain.cols) / (terrain.cols - 1) * W - W / 2;
    const az = Math.floor(a / terrain.cols) / (terrain.rows - 1) * D - D / 2;
    const bx = (b % terrain.cols) / (terrain.cols - 1) * W - W / 2;
    const bz = Math.floor(b / terrain.cols) / (terrain.rows - 1) * D - D / 2;
    edgeVertices.push(ax, 0, az, bx, 0, bz, ax, -2.5, az, bx, -2.5, bz);
    edgeSamples.push([n, a], [n + 1, b]);
    edgeIndices.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  }
  for (let x = 0; x < terrain.cols - 1; x++) {
    edgeSegment(x + 1, x);
    edgeSegment((terrain.rows - 1) * terrain.cols + x, (terrain.rows - 1) * terrain.cols + x + 1);
  }
  for (let z = 0; z < terrain.rows - 1; z++) {
    edgeSegment(z * terrain.cols, (z + 1) * terrain.cols);
    edgeSegment((z + 1) * terrain.cols - 1 + terrain.cols, (z + 1) * terrain.cols - 1);
  }
  const edgeGeometry = keep(new THREE.BufferGeometry());
  edgeGeometry.setAttribute('position', new THREE.Float32BufferAttribute(edgeVertices, 3).setUsage(THREE.DynamicDrawUsage));
  edgeGeometry.setIndex(edgeIndices); edgeGeometry.computeVertexNormals();
  const edgeMat = material(new THREE.MeshStandardMaterial({color: 0x969786, roughness: 0.93, side: THREE.DoubleSide}));
  const edgeMesh = new THREE.Mesh(edgeGeometry, edgeMat);
  edgeMesh.receiveShadow = true; scene.add(edgeMesh);

  const dryColor = new THREE.Color(0x9eafad);
  const wetColor = new THREE.Color(0x53788d);
  const cutColor = new THREE.Color(0x243f53);
  const ridgeColor = new THREE.Color(0x99b0b3);
  function updateTerrain(wetness) {
    if (lastTerrainVersion === terrain.version && Math.abs(lastWetness - wetness) < 0.006) return;
    const height = terrain.heights, scars = terrain.scar, cols = terrain.cols;
    const baseR = lerp(dryColor.r, wetColor.r, wetness);
    const baseG = lerp(dryColor.g, wetColor.g, wetness);
    const baseB = lerp(dryColor.b, wetColor.b, wetness);
    for (let i = 0; i < height.length; i++) {
      const y = height[i];
      groundPosition.setY(i, y);
      const ix = i % cols, iz = Math.floor(i / cols);
      let curvature = 0;
      if (ix > 0 && ix < cols - 1 && iz > 0 && iz < terrain.rows - 1) {
        curvature = y - (height[i - 1] + height[i + 1] + height[i - cols] + height[i + cols]) * 0.25;
      }
      const scar = scars[i] || 0;
      const bankLight = clamp(curvature * 1.9, -0.14, 0.17) * scar;
      const grain = vertexNoise[i];
      const delta = terrain.base ? y - terrain.base[i] : curvature * 2;
      const ridge = clamp(delta / 1.0, 0, 1) * scar * 0.57;
      const trench = clamp(-delta / 0.28, 0, 1) * scar * (0.54 + wetness * 0.18);
      const factor = 1 - scar * (0.09 * wetness + 0.04) + bankLight;
      const r = lerp(lerp(baseR * factor, ridgeColor.r, ridge), cutColor.r, trench);
      const g = lerp(lerp(baseG * factor, ridgeColor.g, ridge), cutColor.g, trench);
      const b = lerp(lerp(baseB * factor, ridgeColor.b, ridge), cutColor.b, trench);
      groundColors[i * 3] = Math.max(0.025, r + grain);
      groundColors[i * 3 + 1] = Math.max(0.025, g + grain);
      groundColors[i * 3 + 2] = Math.max(0.025, b + grain);
    }
    groundPosition.needsUpdate = true;
    groundGeometry.attributes.color.needsUpdate = true;
    groundGeometry.computeVertexNormals();
    groundGeometry.attributes.normal.needsUpdate = true;
    for (const [i, source] of edgeSamples) {
      edgeGeometry.attributes.position.setY(i, height[source]);
    }
    edgeGeometry.attributes.position.needsUpdate = true;
    groundMaterial.roughness = lerp(0.86, 0.28, wetness);
    groundMaterial.clearcoat = quality === 'low' ? 0 : wetness * 0.34;
    groundMaterial.clearcoatRoughness = lerp(0.65, 0.29, wetness);
    lastTerrainVersion = terrain.version; lastWetness = wetness;
  }

  // Simulated islands use the authoritative level dimensions exactly.
  const obstacleBodies = [], obstacleCaps = [];
  for (const o of LEVEL.obstacles || []) {
    const bottom = o.baseY ?? 0;
    const top = o.height;
    box(obstacleBodies, o.x, (bottom + top) / 2, o.z, o.hx * 2, top - bottom, o.hz * 2, o.color || 0x969b8b);
    // Thin chamfer-like cap remains inside the collision extents.
    box(obstacleCaps, o.x, top - 0.04, o.z, o.hx * 2 - 0.06, 0.08, o.hz * 2 - 0.06, 0xbfc0aa);
  }
  staticBatch(unitBox, architectureMat, obstacleBodies, true);
  staticBatch(unitBox, paintMat, obstacleCaps, true);

  const gatePosts = [];
  const gates = [];
  const frameDefinitions = [];
  const seenFrames = new Set();
  for (const g of LEVEL.challenges || []) {
    const key = g.frameId || g.id;
    if (seenFrames.has(key)) continue;
    seenFrames.add(key);
    frameDefinitions.push(g);
  }
  const gateMat = material(new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.48, metalness: 0.38}));
  for (let i = 0; i < frameDefinitions.length; i++) {
    const g = frameDefinitions[i];
    const tx = g.nz, tz = -g.nx;
    const half = g.width / 2 + 0.25;
    const leftX = g.x - tx * half, leftZ = g.z - tz * half;
    const rightX = g.x + tx * half, rightZ = g.z + tz * half;
    const floorL = terrain.sample(leftX, leftZ), floorR = terrain.sample(rightX, rightZ);
    const top = Math.max(g.clearance + 1.25, floorL + 2.4, floorR + 2.4);
    rod(gatePosts, leftX, floorL, leftZ, leftX, top, leftZ, 0.18, 0x294354);
    rod(gatePosts, rightX, floorR, rightZ, rightX, top, rightZ, 0.18, 0x294354);
    for (const [x, z, floor] of [[leftX, leftZ, floorL], [rightX, rightZ, floorR]]) {
      box(painted, x, floor + 0.10, z, 0.8, 0.2, 0.8, 0x59675f);
      rod(gatePosts, x - g.nx * 0.35, floor + 0.05, z - g.nz * 0.35,
        x, floor + 0.9, z, 0.05, 0x7b8173);
    }
    const signTexture = canvasTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#e5d8b4'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#303f3d'; ctx.fillRect(0, 0, w, 16);
      ctx.fillStyle = '#303f3d'; ctx.font = '900 132px Arial, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1).padStart(2, '0'), 128, 116);
      ctx.font = '700 21px Arial, sans-serif'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('WET SET', 128, 216);
      ctx.fillRect(22, 234, 212, 5);
    });
    const signMat = material(new THREE.MeshStandardMaterial({
      map: signTexture, color: 0xffffff, roughness: 0.72, metalness: 0, side: THREE.DoubleSide
    }));
    const sign = new THREE.Mesh(unitPlane, signMat);
    sign.position.set(leftX, top + 0.06, leftZ + 0.23);
    sign.scale.set(1.45, 1.45, 1);
    // Sign plates always face the common courtyard approach, so text never
    // becomes a mirrored backside during the return route.
    scene.add(sign);
    const flagGeo = keep(new THREE.PlaneGeometry(1.2, 0.43, 6, 1));
    const flagMat = material(new THREE.MeshStandardMaterial({
      color: 0xda9d48, roughness: 0.82, side: THREE.DoubleSide
    }));
    const flag = new THREE.Mesh(flagGeo, flagMat);
    flag.position.set(rightX + 0.6, top - 0.25, rightZ + 0.02);
    scene.add(flag);
    gates.push({g, signMat, flag, flagGeo, flagMat, top, frameId: g.frameId || g.id});
  }
  staticBatch(unitCylinder, gateMat, gatePosts, true);
  const barMesh = new THREE.InstancedMesh(unitCylinder, gateMat, 1);
  barMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  barMesh.castShadow = true; barMesh.receiveShadow = true;
  barMesh.frustumCulled = false; barMesh.count = 0;
  scene.add(barMesh);
  // Feet were added after the perimeter batch.
  const gateFeet = painted.slice(painted.length - gates.length * 2);
  staticBatch(unitBox, paintMat, gateFeet, true);

  // A stencil uses ordinary construction paint; it follows the surface.
  const stencilVertices = [], stencilColors = [], stencilPhases = [];
  const stencilMarks = [];
  const stencilColor = new THREE.Color(0xe7dac0);
  const pressureColor = new THREE.Color(0xf08b3e);
  const rideColor = new THREE.Color(0xd1e1df);
  const bankVisibility = {value: 0};
  let tutorialBankReady = false;
  function stencilTriangle(ax, az, bx, bz, cx, cz, color, phase) {
    for (const [x, z] of [[ax, az], [bx, bz], [cx, cz]]) {
      stencilVertices.push(x, terrain.sample(x, z) + 0.034, z);
      stencilMarks.push({x, z});
      stencilColors.push(color.r, color.g, color.b);
      stencilPhases.push(phase);
    }
  }
  if (LEVEL.stencil?.length) {
    for (let i = 0; i < LEVEL.stencil.length - 1; i++) {
      const aa = LEVEL.stencil[i], bb = LEVEL.stencil[i + 1];
      const a = Array.isArray(aa) ? {x: aa[0], z: aa[1]} : aa;
      const b = Array.isArray(bb) ? {x: bb[0], z: bb[1]} : bb;
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      const dx = (b.x - a.x) / length, dz = (b.z - a.z) / length;
      const phase = i >= 9 ? 3 : i >= 5 ? 2 : i >= 2 ? 1 : 0;
      const halfWidth = phase === 1 ? 0.23 : phase === 3 ? 0.10 : 0.065;
      const px = -dz * halfWidth, pz = dx * halfWidth;
      const color = phase === 1 ? pressureColor : phase === 3 ? rideColor : stencilColor;
      const interval = phase === 1 ? 0.90 : 1.15;
      const dash = phase === 1 ? 0.85 : 0.62;
      for (let d = 0; d < length; d += interval) {
        const d2 = Math.min(length, d + dash);
        const x1 = a.x + dx * d, z1 = a.z + dz * d;
        const x2 = a.x + dx * d2, z2 = a.z + dz * d2;
        stencilTriangle(x1 + px, z1 + pz, x1 - px, z1 - pz, x2 + px, z2 + pz, color, phase);
        stencilTriangle(x2 + px, z2 + pz, x1 - px, z1 - pz, x2 - px, z2 - pz, color, phase);
      }
      if ([0, 2, 4, 6, 8, 10].includes(i)) {
        const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
        stencilTriangle(x + dx * 0.68, z + dz * 0.68,
          x - dx * 0.36 - dz * 0.42, z - dz * 0.36 + dx * 0.42,
          x - dx * 0.36 + dz * 0.42, z - dz * 0.36 - dx * 0.42, color, phase);
      }
    }
  }
  const stencilGeometry = keep(new THREE.BufferGeometry());
  let stencilMat = null;
  if (stencilVertices.length) {
    stencilGeometry.setAttribute('position', new THREE.Float32BufferAttribute(stencilVertices, 3).setUsage(THREE.DynamicDrawUsage));
    stencilGeometry.setAttribute('color', new THREE.Float32BufferAttribute(stencilColors, 3));
    stencilGeometry.setAttribute('instructionPhase', new THREE.Float32BufferAttribute(stencilPhases, 1));
    stencilMat = material(new THREE.MeshBasicMaterial({
      vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.90,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2
    }));
    stencilMat.onBeforeCompile = shader => {
      shader.uniforms.uBankReady = bankVisibility;
      shader.vertexShader = 'attribute float instructionPhase;\nvarying float vInstructionPhase;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nvInstructionPhase = instructionPhase;'
      );
      shader.fragmentShader = 'uniform float uBankReady;\nvarying float vInstructionPhase;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nif (vInstructionPhase > 2.5 && uBankReady < 0.5) discard;'
      );
    };
    const stencilMesh = new THREE.Mesh(stencilGeometry, stencilMat);
    scene.add(stencilMesh);
  }
  const groundLabels = [];
  function groundLabel(text, x, z, width, height, phase, ink) {
    const map = canvasTexture(768, 128, ctx => {
      ctx.clearRect(0, 0, 768, 128);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 76px Arial, sans-serif';
      ctx.fillText(text, 384, 68, 748);
    });
    const geo = keep(new THREE.PlaneGeometry(width, height, Math.ceil(width / 0.45), 3));
    geo.rotateX(-Math.PI / 2);
    const mat = material(new THREE.MeshBasicMaterial({
      map, transparent: true, opacity: 0.90, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -3, side: THREE.DoubleSide
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 0, z);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, terrain.sample(x + pos.getX(i), z + pos.getZ(i)) + 0.045);
    }
    mesh.visible = phase !== 3;
    scene.add(mesh);
    groundLabels.push({mesh, geo, mat, phase, x, z});
  }
  if (LEVEL.stencil?.length) {
    groundLabel('1  CUT  →', -22.7, 15.1, 6.8, 1.35, 1, '#f49c5b');
    groundLabel('2  COME BACK', -12.8, 24.6, 7.3, 1.25, 2, '#e7dac0');
    groundLabel('3  RIDE UP  ↑', -24.0, 19.1, 6.6, 1.25, 3, '#d4e3e1');
  }

  // All six articulated riders share four instanced primitive draws.
  const actorMat = material(new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.67, metalness: 0.04}));
  const actorGlossMat = material(new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.36, metalness: 0.14}));
  const batches = {
    box: {mesh: new THREE.InstancedMesh(roundedBox, actorMat, 180), count: 0},
    sphere: {mesh: new THREE.InstancedMesh(unitSphere, actorMat, 70), count: 0},
    gloss: {mesh: new THREE.InstancedMesh(roundedBox, actorGlossMat, 80), count: 0}
  };
  for (const b of Object.values(batches)) {
    b.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    b.mesh.castShadow = true; b.mesh.receiveShadow = true; b.mesh.frustumCulled = false;
    b.mesh.count = 0; scene.add(b.mesh);
  }
  const actorRoot = new THREE.Matrix4();
  const localQ = new THREE.Quaternion();
  const yawQ = new THREE.Quaternion();
  const slopeQ = new THREE.Quaternion();
  const normal = new THREE.Vector3();
  const palettes = [
    {jacket: 0xee692f, cloth: 0x173148, board: 0x194be0, skin: 0xa97652, helmet: 0xeab855},
    {jacket: 0x5d8b7c, cloth: 0x354d52, board: 0xc4a656, skin: 0xb08461, helmet: 0x304e5a},
    {jacket: 0xb9a452, cloth: 0x4b585b, board: 0x934c45, skin: 0x79533e, helmet: 0xd1c7a3},
    {jacket: 0x9d5850, cloth: 0x304b57, board: 0x4f8a83, skin: 0xc39d78, helmet: 0xb8ac86},
    {jacket: 0xa5aca0, cloth: 0x3b4a53, board: 0xbc803c, skin: 0x815b43, helmet: 0x9a5141},
    {jacket: 0x5a7784, cloth: 0x3d4b4c, board: 0xb5ab6f, skin: 0xb18d67, helmet: 0xe2cf9a}
  ];
  function part(batch, x, y, z, sx, sy, sz, color, rotation = null) {
    const b = batches[batch], index = b.count++;
    va.set(x, y, z); scale.set(sx, sy, sz);
    localMatrix.compose(va, rotation || identity, scale);
    mat4.multiplyMatrices(actorRoot, localMatrix);
    b.mesh.setMatrixAt(index, mat4); b.mesh.setColorAt(index, tint.set(color));
  }
  function limb(x1, y1, z1, x2, y2, z2, radius, color) {
    va.set(x1, y1, z1); vb.set(x2, y2, z2);
    vc.copy(vb).sub(va);
    const l = vc.length();
    localQ.setFromUnitVectors(up, vc.multiplyScalar(1 / Math.max(0.0001, l)));
    part('box', (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2,
      radius * 2, l + radius * 0.4, radius * 2, color, localQ);
  }
  function poseActor(actor, index, dt, playerActor = false) {
    const p = palettes[index % palettes.length];
    const heading = actor.heading || 0;
    const grounded = actor.grounded ?? true;
    const slope = terrain.gradient(actor.x, actor.z);
    normal.set(grounded ? -clamp(slope.x, -0.6, 0.6) : 0, 1, grounded ? -clamp(slope.z, -0.6, 0.6) : 0).normalize();
    slopeQ.setFromUnitVectors(up, normal);
    yawQ.setFromAxisAngle(up, -heading);
    // Three's local forward is -z; positive simulation heading turns toward +x.
    slopeQ.multiply(yawQ);
    va.set(actor.x, actor.y + 0.01, actor.z);
    scale.setScalar(1.08);
    actorRoot.compose(va, slopeQ, scale);
    const press = playerActor ? pressurePose : 0.12;
    const land = playerActor ? landingCompression : 0;
    const crouch = press * 0.2 + land * 0.12;
    const lean = clamp(actor.lean || 0, -1, 1);
    const shift = lean * 0.16;
    const sway = Math.sin(visualTime * 2 + index) * 0.015;
    const hipY = 0.92 - crouch;
    const chestY = 1.23 - crouch;
    const headY = 1.62 - crouch;
    const forwardLean = press * 0.13;

    part('gloss', 0, 0.16, 0, 0.78, 0.17, 1.57, p.board);
    part('box', 0, 0.245, 0, 0.62, 0.035, 1.28, 0x263c47);
    localQ.setFromAxisAngle(axisX, -0.21);
    part('gloss', 0, 0.22, -0.69, 0.79, 0.1, 0.26, p.board, localQ);
    part('gloss', 0, 0.11 - press * 0.045, -0.05, 0.86, 0.055, 0.48, 0x9dada6);
    part('gloss', -0.3, 0.26, -0.56, 0.055, 0.19, 0.07, 0xc4cdc0);
    part('gloss', 0.3, 0.26, -0.56, 0.055, 0.19, 0.07, 0xc4cdc0);
    part('gloss', -0.25, 0.055, 0.015, 0.13, 0.085, 1.46, 0x506d70);
    part('gloss', 0.25, 0.055, 0.015, 0.13, 0.085, 1.46, 0x506d70);
    part('box', -0.19, 0.34, 0.18, 0.24, 0.17, 0.39, 0x2c393b);
    part('box', 0.19, 0.34, -0.18, 0.24, 0.17, 0.39, 0x2c393b);
    const kneeL = {x: -0.19 + shift * 0.3, y: 0.59 - crouch * 0.3, z: 0.01 - press * 0.16};
    const kneeR = {x: 0.19 + shift * 0.3, y: 0.60 - crouch * 0.3, z: -0.25 - press * 0.12};
    limb(-0.19, 0.4, 0.18, kneeL.x, kneeL.y, kneeL.z, 0.095, p.cloth);
    limb(0.19, 0.4, -0.18, kneeR.x, kneeR.y, kneeR.z, 0.095, p.cloth);
    limb(kneeL.x, kneeL.y, kneeL.z, -0.13 + shift, hipY, 0.08, 0.12, p.cloth);
    limb(kneeR.x, kneeR.y, kneeR.z, 0.13 + shift, hipY, 0, 0.12, p.cloth);
    part('box', shift, hipY, 0.04, 0.41, 0.24, 0.31, p.cloth);
    part('box', shift, chestY + sway, -forwardLean, 0.50, 0.47, 0.32, p.jacket);
    part('box', shift, chestY + sway, -forwardLean - 0.159, 0.028, 0.39, 0.013, 0x8a5133);
    part('box', shift, chestY - 0.07, -forwardLean - 0.17, 0.39, 0.045, 0.019, 0xd8c48e);
    part('box', shift, chestY - 0.07, -forwardLean + 0.168, 0.43, 0.050, 0.019, 0xe2c58c);
    part('box', shift - 0.15, chestY + 0.045, -forwardLean + 0.169, 0.035, 0.25, 0.019, 0xe2c58c);
    part('box', shift + 0.15, chestY + 0.045, -forwardLean + 0.169, 0.035, 0.25, 0.019, 0xe2c58c);
    part('sphere', shift, headY - 0.18, -forwardLean, 0.085, 0.13, 0.085, p.skin);
    part('sphere', shift, headY, -forwardLean - 0.015, 0.17, 0.21, 0.17, p.skin);
    part('sphere', shift, headY + 0.115, -forwardLean - 0.015, 0.19, 0.125, 0.195, p.helmet);
    part('gloss', shift, headY + 0.035, -forwardLean - 0.055, 0.39, 0.035, 0.36, p.helmet);
    part('gloss', shift, headY - 0.025, -forwardLean - 0.164, 0.265, 0.065, 0.035, 0x263f4b);
    const handY = 0.99 - crouch * 0.55;
    for (const side of [-1, 1]) {
      const shoulderX = shift + side * 0.235;
      const elbowX = shift + side * (0.33 + press * 0.03);
      limb(shoulderX, chestY + 0.15, -forwardLean, elbowX, chestY - 0.13, -0.12 - forwardLean, 0.085, p.jacket);
      limb(elbowX, chestY - 0.13, -0.12 - forwardLean, side * 0.26 + shift * 0.5, handY, -0.38, 0.075, p.jacket);
      part('sphere', side * 0.26 + shift * 0.5, handY, -0.38, 0.08, 0.09, 0.08, 0xb5b6a0);
    }
    // The low grip is integral to the finishing sled, rather than a detached prop.
    limb(-0.26, 0.29, -0.52, -0.26, handY, -0.4, 0.023, 0x5d777b);
    limb(0.26, 0.29, -0.52, 0.26, handY, -0.4, 0.023, 0x5d777b);
  }

  const contactTexture = canvasTexture(128, 128, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.48);
    grad.addColorStop(0, 'rgba(0,0,0,.65)'); grad.addColorStop(0.5, 'rgba(0,0,0,.28)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  });
  const contactMat = material(new THREE.MeshBasicMaterial({
    map: contactTexture, color: 0x1b3046, transparent: true, opacity: 0.65,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2
  }));
  const contactMesh = new THREE.InstancedMesh(unitPlane, contactMat, 6);
  contactMesh.frustumCulled = false; scene.add(contactMesh);
  const flatQ = new THREE.Quaternion().setFromAxisAngle(axisX, -Math.PI / 2);

  const particleMat = material(new THREE.MeshStandardMaterial({color: 0xc3c8b5, roughness: 0.83}));
  const particleMesh = new THREE.InstancedMesh(unitBox, particleMat, 220);
  particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  particleMesh.frustumCulled = false; particleMesh.count = 0; scene.add(particleMesh);
  const particles = Array.from({length: 220}, () => ({
    active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0.5, size: 0.04
  }));
  let particleCursor = 0;
  function emitParticle(player, landing = false) {
    const p = particles[particleCursor++ % particles.length];
    const side = player.lean < 0 ? -1 : 1;
    const rightX = Math.cos(player.heading), rightZ = Math.sin(player.heading);
    const spread = landing ? (random() - 0.5) * 2 : side * (0.75 + random() * 0.6);
    p.active = true; p.age = 0; p.life = 0.3 + random() * 0.45;
    p.x = player.x + rightX * spread * 0.4;
    p.z = player.z + rightZ * spread * 0.4;
    p.y = player.y + 0.08;
    p.vx = rightX * spread * (1.3 + player.speed * 0.07) - player.vx * 0.12;
    p.vz = rightZ * spread * (1.3 + player.speed * 0.07) - player.vz * 0.12;
    p.vy = 0.4 + random() * 1.5 + (landing ? 0.7 : 0);
    p.size = 0.025 + random() * 0.045;
  }
  function updateParticles(dt, player) {
    if (player.pressing && player.grounded && player.speed > 0.9) {
      particleAccumulator += dt * (17 + player.speed * 2.6) * (0.5 + currentWetness * 0.5);
      const n = Math.min(12, Math.floor(particleAccumulator));
      particleAccumulator -= n;
      for (let i = 0; i < n; i++) emitParticle(player);
    } else particleAccumulator = 0;
    let count = 0;
    for (const p of particles) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age > p.life) { p.active = false; continue; }
      p.vy -= dt * 9;
      p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt;
      const floor = terrain.sample(p.x, p.z) + 0.015;
      if (p.y < floor) { p.y = floor; p.vx *= 0.75; p.vz *= 0.75; p.vy = 0; }
      const k = p.size * Math.min(1, (1 - p.age / p.life) * 3);
      va.set(p.x, p.y, p.z); scale.set(k, k * 0.46, k);
      mat4.compose(va, identity, scale); particleMesh.setMatrixAt(count++, mat4);
    }
    particleMesh.count = count;
    particleMesh.instanceMatrix.needsUpdate = true;
  }

  const cameraFocus = new THREE.Vector3();
  const cameraDesired = new THREE.Vector3();
  const cameraLook = new THREE.Vector3();
  let cameraAimHeight = 4.2;
  let oldStage = -1;
  function update(state, dt = 1 / 60) {
    if (disposed || !state?.player) return;
    dt = clamp(dt, 0, 0.08);
    visualTime += dt; lastState = state;
    const p = state.player;
    currentWetness = clamp(state.wetness ?? 1, 0, 1);
    const surfaceChanged = lastTerrainVersion !== terrain.version;
    updateTerrain(currentWetness);
    if (typeof state.openingBankReady === 'boolean') {
      tutorialBankReady = state.openingBankReady;
    } else if (terrain.deltaAt) {
      let tallest = 0;
      for (const x of [-27, -24, -21, -18, -15]) {
        for (const z of [11.5, 12, 13, 14, 14.5]) tallest = Math.max(tallest, terrain.deltaAt(x, z));
      }
      tutorialBankReady = tallest > 0.18;
    }
    bankVisibility.value = tutorialBankReady ? 1 : 0;
    if (surfaceChanged && stencilMat) {
      const pos = stencilGeometry.attributes.position;
      for (let i = 0; i < stencilMarks.length; i++) {
        const mark = stencilMarks[i];
        pos.setY(i, terrain.sample(mark.x, mark.z) + 0.034);
      }
      pos.needsUpdate = true;
    }
    for (const label of groundLabels) {
      label.mesh.visible = label.phase !== 3 || tutorialBankReady;
      label.mat.opacity = state.stage === 0 ? (label.phase === 1 && tutorialBankReady ? 0.48 : 0.90) : 0.15;
      if (surfaceChanged) {
        const pos = label.geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          pos.setY(i, terrain.sample(label.x + pos.getX(i), label.z + pos.getZ(i)) + 0.045);
        }
        pos.needsUpdate = true;
      }
    }
    pressurePose += ((p.pressing ? 1 : 0) - pressurePose) * (1 - Math.exp(-dt * 15));
    if (!previousGrounded && p.grounded) {
      landingCompression = Math.max(landingCompression, clamp(p.landingImpact || 0.2, 0.1, 1));
      cameraReaction = Math.max(cameraReaction, landingCompression * 0.23);
      for (let i = 0; i < 9; i++) emitParticle(p, true);
    }
    previousGrounded = p.grounded;
    landingCompression *= Math.exp(-dt * 10);
    cameraReaction *= Math.exp(-dt * 12);
    for (const b of Object.values(batches)) b.count = 0;
    const actors = [p, ...(state.crowd || []).slice(0, 5)];
    for (let i = 0; i < actors.length; i++) {
      poseActor(actors[i], i, dt, i === 0);
      const a = actors[i], floor = terrain.sample(a.x, a.z);
      const altitude = Math.max(0, a.y - floor);
      va.set(a.x, floor + 0.035, a.z);
      scale.set(1.5 + altitude * 0.13, 2.2 + altitude * 0.13, 1);
      mat4.compose(va, flatQ, scale); contactMesh.setMatrixAt(i, mat4);
    }
    contactMesh.count = actors.length; contactMesh.instanceMatrix.needsUpdate = true;
    for (const b of Object.values(batches)) {
      b.mesh.count = b.count;
      b.mesh.instanceMatrix.needsUpdate = true;
      if (b.mesh.instanceColor) b.mesh.instanceColor.needsUpdate = true;
    }
    updateParticles(dt, p);
    const activeChallenge = LEVEL.challenges?.[state.stage];
    for (let i = 0; i < gates.length; i++) {
      const gate = gates[i], flagP = gate.flagGeo.attributes.position;
      for (let v = 0; v < flagP.count; v++) {
        const x = flagP.getX(v);
        flagP.setZ(v, Math.sin(x * 5.2 + visualTime * 2.6 + i) * 0.055 * (x + 0.65));
      }
      flagP.needsUpdate = true;
      if (state.stage !== oldStage) {
        const active = activeChallenge && (activeChallenge.frameId || activeChallenge.id) === gate.frameId;
        const done = gate.g.index < state.stage;
        gate.signMat.color.set(active ? 0xffffff : done ? 0x7f9d8a : 0xbfc2b1);
        gate.flagMat.color.set(active ? 0xf18b3b : done ? 0x5b897c : 0x8a9b9c);
      }
    }
    if (state.stage !== oldStage) {
      if (activeChallenge && activeChallenge.kind !== 'finish') {
        const g = activeChallenge;
        va.set(g.x, g.clearance, g.z);
        vb.set(g.nz, 0, -g.nx).normalize();
        quat.setFromUnitVectors(up, vb);
        scale.set(0.12, g.width + 0.5, 0.12);
        mat4.compose(va, quat, scale);
        barMesh.setMatrixAt(0, mat4);
        barMesh.setColorAt(0, tint.set(0xe48b3a));
        barMesh.count = 1;
        barMesh.instanceMatrix.needsUpdate = true;
        barMesh.instanceColor.needsUpdate = true;
      } else barMesh.count = 0;
      if (stencilMat) stencilMat.opacity = state.stage === 0 ? 0.90 : state.stage < 6 ? 0.24 : 0.10;
    }
    oldStage = state.stage;

    const reduced = !!state.settings?.reducedMotion;
    const speed = p.speed || Math.hypot(p.vx, p.vz);
    const lookX = clamp(p.vx * 0.24, -3.3, 3.3);
    const lookZ = clamp(p.vz * 0.24, -3.4, 3.4);
    cameraDesired.set(p.x + lookX, p.y, p.z + lookZ);
    if (!initializedCamera) { cameraFocus.copy(cameraDesired); initializedCamera = true; }
    const follow = 1 - Math.exp(-dt * (reduced ? 12 : 8.5));
    cameraFocus.lerp(cameraDesired, follow);
    const expand = reduced ? 0 : Math.min(1.4, speed * 0.075);
    const reaction = reduced ? 0 : cameraReaction;
    camera.position.set(cameraFocus.x, cameraFocus.y + 15 + expand - reaction, cameraFocus.z + 19.5 + expand);
    // A ground-level look target mathematically cropped the entire northern
    // facade at the starting position. Keep the rider in the lower third and
    // show the site's architecture; look down slightly on the return journey
    // so movement toward the camera retains a useful visible runout.
    const aimHeight = reduced ? 4.1 : state.mode === 'title' ? 4.9 : p.vz > 4 ? 3.2 : 4.1;
    cameraAimHeight = lerp(cameraAimHeight, aimHeight, 1 - Math.exp(-dt * 2.5));
    cameraLook.set(cameraFocus.x, cameraFocus.y + cameraAimHeight, cameraFocus.z - 1.8);
    camera.lookAt(cameraLook);
    const desiredFov = 48 + (reduced ? 0 : Math.min(3.2, speed * 0.15));
    if (Math.abs(camera.fov - desiredFov) > 0.015) {
      camera.fov = lerp(camera.fov, desiredFov, 1 - Math.exp(-dt * 3));
      camera.updateProjectionMatrix();
    }
    // The sky fill warms very slightly as the same concrete cures.
    sunlight.color.setRGB(1, lerp(0.63, 0.72, currentWetness), lerp(0.38, 0.48, currentWetness));
  }

  function resize(width, height, pixelRatio = 1) {
    viewportW = Math.max(1, width); viewportH = Math.max(1, height);
    suppliedDpr = Math.max(0.5, pixelRatio);
    const cap = quality === 'low' ? 1 : quality === 'balanced' ? 1.4 : 1.75;
    renderer.setPixelRatio(Math.min(suppliedDpr, cap));
    renderer.setSize(viewportW, viewportH, false);
    camera.aspect = viewportW / viewportH;
    camera.updateProjectionMatrix();
  }
  function setQuality(value = 'high') {
    quality = value === 'low' ? 'low' : value === 'medium' || value === 'balanced' ? 'balanced' : 'high';
    const shadowSize = quality === 'low' ? 1024 : 2048;
    if (sunlight.shadow.mapSize.x !== shadowSize) {
      sunlight.shadow.mapSize.set(shadowSize, shadowSize);
      if (sunlight.shadow.map) { sunlight.shadow.map.dispose(); sunlight.shadow.map = null; }
    }
    groundMaterial.clearcoat = quality === 'low' ? 0 : currentWetness * 0.34;
    resize(viewportW, viewportH, suppliedDpr);
  }
  function render() { if (!disposed) renderer.render(scene, camera); }
  const projectionVector = new THREE.Vector3();
  function projectPlayer(player) {
    camera.updateMatrixWorld();
    // Anchor just above the helmet; callers receive normalized screen units.
    projectionVector.set(player.x, player.y + 2.2, player.z).project(camera);
    return {x: (projectionVector.x + 1) * 0.5, y: (1 - projectionVector.y) * 0.5};
  }
  function diagnostics() {
    return {
      drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
      camera: {x: camera.position.x, y: camera.position.y, z: camera.position.z},
      viewport: {width: viewportW, height: viewportH, pixelRatio: renderer.getPixelRatio()},
      terrainVersion: lastTerrainVersion, visibleRiders: 1 + (lastState?.crowd?.length || 0),
      quality, tutorialBankReady
    };
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    // Instanced attributes have their own WebGL buffers, separate from shared
    // geometry; r187 releases those through each object's dispose event.
    scene.traverse(object => object.dispose?.());
    sunlight.shadow.dispose();
    for (const object of resources) object.dispose?.();
    for (const object of materials) object.dispose?.();
    for (const object of textures) object.dispose?.();
    scene.environment = null;
    environmentTarget.dispose();
    renderer.dispose();
    scene.clear();
  }
  updateTerrain(1);
  camera.position.set(LEVEL.start?.x || 0, 15, (LEVEL.start?.z || 0) + 19.5);
  camera.lookAt(LEVEL.start?.x || 0, 0, LEVEL.start?.z || 0);
  return {update, resize, render, dispose, diagnostics, setQuality, projectPlayer};
}
