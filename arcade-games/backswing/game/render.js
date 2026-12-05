import * as THREE from '../vendor/three.module.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { surfacePoint, sampleSurface } from './simulation.js';

// The renderer never supplies collision or launch energy. Every flexible vertex,
// the hydraulic restraints, and planted feet sample the simulation's surface.
const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const damp = (a, b, speed, dt) => lerp(a, b, 1 - Math.exp(-speed * dt));
const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

function randomSource(seed = 19383) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

function canvasTexture(size, draw, repeat = true) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  draw(context, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function makeMaterials(palette) {
  const random = randomSource(1241);
  const concreteMap = canvasTexture(512, (ctx, n) => {
    ctx.fillStyle = '#e5e2d8'; ctx.fillRect(0, 0, n, n);
    // Broad mineral clouds under fine aggregate: this reads as a material at
    // both platform and district scale without arbitrary cracks in safe footing.
    for (let i = 0; i < 35; i++) {
      const x = random() * n, y = random() * n, radius = 35 + random() * 120;
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, `rgba(83,88,79,${.025 + random() * .035})`);
      gradient.addColorStop(1, 'rgba(83,88,79,0)');
      ctx.fillStyle = gradient; ctx.fillRect(0, 0, n, n);
    }
    const pixels = ctx.getImageData(0, 0, n, n);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const value = (random() - .5) * 16;
      pixels.data[i] += value; pixels.data[i + 1] += value; pixels.data[i + 2] += value;
    }
    ctx.putImageData(pixels, 0, 0);
    for (let i = 0; i < 1700; i++) {
      ctx.fillStyle = `rgba(66,71,65,${.025 + random() * .07})`;
      const r = .3 + random() * 1.0;
      ctx.fillRect(random() * n, random() * n, r, r);
    }
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = 'rgba(88,97,87,.023)';
      ctx.fillRect(random() * n, 0, 1 + random() * 9, n);
    }
  });
  concreteMap.repeat.set(3, 3);
  const concreteBump = concreteMap.clone(); concreteBump.colorSpace = THREE.NoColorSpace;
  const steelMap = canvasTexture(256, (ctx, n) => {
    ctx.fillStyle = '#c4cfcd'; ctx.fillRect(0, 0, n, n);
    for (let i = 0; i < 4100; i++) {
      const g = 120 + random() * 115;
      ctx.fillStyle = `rgba(${g},${g},${g},.12)`;
      ctx.fillRect(random() * n, random() * n, .35 + random() * .7, 2 + random() * 11);
    }
    // The rolled plate has a fine traction pattern. It never implies an obstacle.
    ctx.strokeStyle = 'rgba(235,241,225,.18)'; ctx.lineWidth = 1;
    for (let y = 8; y < n; y += 16) {
      for (let x = 8; x < n; x += 16) {
        ctx.beginPath(); ctx.moveTo(x - 3, y + 3); ctx.lineTo(x + 3, y - 3); ctx.stroke();
      }
    }
  });
  const steelBump = steelMap.clone(); steelBump.colorSpace = THREE.NoColorSpace;
  const asphaltMap = canvasTexture(256, (ctx, n) => {
    const pixels = ctx.createImageData(n, n);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const v = 95 + random() * 30;
      pixels.data[i] = v; pixels.data[i + 1] = v + 2; pixels.data[i + 2] = v; pixels.data[i + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
  });
  asphaltMap.repeat.set(28, 28);
  const create = (color, roughness = .8, metalness = 0, map) => new THREE.MeshStandardMaterial({
    color, roughness, metalness, map: map ?? null,
    bumpMap: map === concreteMap ? concreteBump : map === steelMap ? steelBump : null,
    bumpScale: map === concreteMap ? .022 : .009
  });
  return {
    concrete: create('#ddd6c3', .91, 0, concreteMap),
    pale: create('#e7dfcb', .88, 0, concreteMap),
    darkConcrete: create('#87928d', .96, 0, concreteMap),
    terracotta: create('#ad6d53', .89, 0, concreteMap),
    steel: create(palette.steel || '#273a50', .42, .62, steelMap),
    darkSteel: create('#1d303b', .46, .58, steelMap),
    metal: create('#a9b5b4', .31, .78, steelMap),
    orange: create(palette.paint || '#d75f40', .53, .22, steelMap),
    ochre: create('#d5ac59', .66, .12),
    chalk: create(palette.chalk || '#f4e9cb', .82),
    basin: create('#64868e', .96, 0, concreteMap),
    asphalt: create('#737c79', 1, 0, asphaltMap),
    glass: create('#54717e', .19, .45),
    windowDark: create('#293c47', .33, .27),
    windowWarm: create('#b5a082', .49, .1),
    greenery: create('#617562', 1),
    soil: create('#706f5c', 1),
    // Preserve the priority at the shared gallery/root plane: deck 0, steel -1,
    // line paint -2, lettering -3. Physics and vertex positions remain exact.
    beam: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .43, metalness: .57, map: steelMap,
      bumpMap: steelBump, bumpScale: .009, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    markings: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .87, metalness: .05, vertexColors: true,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    textures: [concreteMap, concreteBump, steelMap, steelBump, asphaltMap]
  };
}

class StaticBatches {
  constructor(scene, materials, occluders) {
    this.scene = scene; this.materials = materials; this.occluders = occluders;
    this.items = new Map(); this.meshes = [];
    this.geometries = {
      box: new THREE.BoxGeometry(1, 1, 1),
      rounded: new RoundedBoxGeometry(1, 1, 1, 1, .08),
      cylinder: new THREE.CylinderGeometry(.5, .5, 1, 10),
      bolt: new THREE.CylinderGeometry(.5, .5, 1, 6),
      sphere: new THREE.SphereGeometry(.5, 9, 6),
      roof: new THREE.CylinderGeometry(.5, .5, 1, 24, 1, true, 0, Math.PI).rotateZ(Math.PI / 2),
    };
    this.matrix = new THREE.Matrix4(); this.quaternion = new THREE.Quaternion();
  }
  add(shape, material, position, scale, rotation = null, tint = 1, occlude = false) {
    const key = `${shape}:${material}`;
    if (!this.items.has(key)) this.items.set(key, { shape, material, instances: [] });
    if (rotation instanceof THREE.Quaternion) this.quaternion.copy(rotation);
    else this.quaternion.setFromEuler(new THREE.Euler(...(rotation || [0, 0, 0])));
    this.matrix.compose(new THREE.Vector3(...position), this.quaternion, new THREE.Vector3(...scale));
    this.items.get(key).instances.push({ matrix: this.matrix.clone(), tint });
    if (occlude) {
      const box = new THREE.Box3(new THREE.Vector3(-.5, -.5, -.5), new THREE.Vector3(.5, .5, .5));
      box.applyMatrix4(this.matrix); this.occluders.push(box);
    }
  }
  box(material, x, y, z, w, h, d, heading = 0, tint = 1, occlude = false) {
    this.add('box', material, [x, y, z], [w, h, d], [0, heading, 0], tint, occlude);
  }
  rounded(material, x, y, z, w, h, d, heading = 0, tint = 1) {
    this.add('rounded', material, [x, y, z], [w, h, d], [0, heading, 0], tint);
  }
  rod(material, from, to, width, depth = width, shape = 'box') {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const delta = b.clone().sub(a), q = new THREE.Quaternion().setFromUnitVectors(UP, delta.clone().normalize());
    this.add(shape, material, a.add(b).multiplyScalar(.5).toArray(), [width, delta.length(), depth], q);
  }
  finish() {
    for (const batch of this.items.values()) {
      const mesh = new THREE.InstancedMesh(this.geometries[batch.shape], this.materials[batch.material], batch.instances.length);
      batch.instances.forEach((instance, index) => {
        mesh.setMatrixAt(index, instance.matrix);
        mesh.setColorAt(index, new THREE.Color().setScalar(instance.tint));
      });
      mesh.castShadow = !['basin', 'asphalt', 'glass', 'windowDark', 'windowWarm', 'greenery', 'soil'].includes(batch.material);
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      this.scene.add(mesh); this.meshes.push(mesh);
    }
    this.items.clear();
  }
  dispose() { for (const geometry of Object.values(this.geometries)) geometry.dispose(); }
}

function at(surface, u, lateral = 0, dy = 0) {
  const sine = Math.sin(surface.heading), cosine = Math.cos(surface.heading);
  return [surface.x + sine * surface.length * u + cosine * lateral, surface.y + dy,
    surface.z + cosine * surface.length * u - sine * lateral];
}

function makeSign(scene, text, width, height, position, rotation, colors = {}) {
  // Match the physical plate's aspect ratio. A square text canvas stretched to a
  // long sign had made its letters almost invisible in the first real capture.
  const canvas = document.createElement('canvas');
  canvas.width = width >= 7 ? 1024 : 512;
  canvas.height = Math.max(128, Math.round(canvas.width * height / width));
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  if (!colors.paint) { ctx.fillStyle = colors.background || '#233947'; ctx.fillRect(0, 0, w, h); }
  ctx.fillStyle = colors.foreground || '#f1e6cb';
  const lines = String(text).split('\n'), longest = Math.max(...lines.map(line => line.length));
  let size = Math.min(h * .64 / lines.length, w * .84 / (longest * .61));
  ctx.font = `800 ${size}px Arial, sans-serif`;
  const measuredWidth=Math.max(...lines.map(line=>ctx.measureText(line).width));
  if(measuredWidth>w*.84)size*=w*.84/measuredWidth;
  ctx.font = `800 ${size}px Arial, sans-serif`; ctx.textAlign = colors.paint ? 'center' : 'left'; ctx.textBaseline = 'middle';
  const gap = size * 1.18;
  lines.forEach((line, i) => ctx.fillText(line, colors.paint ? w / 2 : w * .075, h * .46 + (i - (lines.length - 1) / 2) * gap));
  if (!colors.paint) {
    ctx.fillStyle = colors.accent || '#d75f40'; ctx.fillRect(w * .075, h * .85, w * .18, Math.max(3, h * .025));
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: .86, metalness: .03,
    transparent: !!colors.paint, alphaTest: colors.paint ? .03 : 0, depthWrite: !colors.paint,
    polygonOffset: true, polygonOffsetFactor: colors.paint ? -3 : -1, polygonOffsetUnits: colors.paint ? -3 : -1 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.position.set(...position); mesh.rotation.set(...rotation);
  mesh.receiveShadow = true; scene.add(mesh);
  return { mesh, texture, material };
}

function makeTravelScale(scene, surface, point, lower, upper) {
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=1024;
  const ctx=canvas.getContext('2d'),height=canvas.height;
  ctx.fillStyle='#263c49';ctx.fillRect(0,0,256,height);
  ctx.fillStyle='#eee5ce';ctx.font='700 25px Arial, sans-serif';ctx.fillText('TRAVEL / m',21,34);
  const yFor=drop=>(upper+drop)/(upper+lower)*height;
  const first=-Math.floor((upper-.4)*4)/4;
  for(let drop=first;drop<=lower-.12;drop+=.25){
    const y=yFor(drop),major=Math.abs(drop-Math.round(drop))<.001;
    ctx.fillStyle=major?'#f3ead5':'#b5c7c8';
    // Keep a readable part of each tick on both sides of the fixed rail's
    // projection. The loaded-span capture showed it hiding the old right column.
    ctx.fillRect(major?88:112,y-(major?3:2),major?152:128,major?6:4);
    if(major&&Math.abs(drop)>.001){ctx.font='700 43px Arial, sans-serif';ctx.textBaseline='middle';ctx.fillText(String(Math.round(drop)),22,y);}
  }
  ctx.fillStyle='#263c49';ctx.fillRect(8,yFor(0)-24,104,48);
  ctx.fillStyle='#f3ead5';ctx.font='700 30px Arial, sans-serif';ctx.textBaseline='middle';
  ctx.fillText('ZERO',14,yFor(0));ctx.fillRect(112,yFor(0)-3,128,6);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
  const material=new THREE.MeshStandardMaterial({map:texture,roughness:.8,metalness:.08});
  const geometry=new THREE.PlaneGeometry(.78,upper+lower);
  for(const side of [-1,1]){
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(point.x+Math.sin(surface.heading)*side*.081,
      surface.y+(upper-lower)/2,point.z+Math.cos(surface.heading)*side*.081);
    mesh.rotation.y=surface.heading+(side<0?Math.PI:0);mesh.receiveShadow=true;scene.add(mesh);
  }
  return {geometry,material,texture};
}

function buildWorld(scene, level, materials, occluders) {
  const batches = new StaticBatches(scene, materials, occluders), signs = [], calibration=[];
  const random = randomSource(7227);
  const paintLine = (from, to) => batches.box('ochre', (from[0] + to[0]) / 2, from[1], (from[2] + to[2]) / 2,
    .14, .018, Math.hypot(to[0] - from[0], to[2] - from[2]), Math.atan2(to[0] - from[0], to[2] - from[2]));
  const b = level.bounds || { minX: -40, maxX: 45, minZ: -24, maxZ: 360, minY: -14, maxY: 70 };
  const floorY = b.minY + 1.2, minX = b.minX, maxX = b.maxX;
  const minZ = b.minZ, maxZ = b.maxZ, length = maxZ - minZ, centerZ = (minZ + maxZ) / 2;
  const width = maxX - minX;
  // Continue the same ground beyond the fog range. A short base had exposed a
  // hard model-table edge behind the city in the actual homeward capture.
  const groundWidth = 1800, groundDepth = Math.max(1800, length + 1600), cityGround = floorY - .9;
  materials.asphalt.map.repeat.set(28 * groundWidth / 450, 28 * groundDepth / (length + 260));
  batches.box('asphalt', 0, floorY - 1.6, centerZ, groundWidth, 1.4, groundDepth);
  batches.box('basin', (minX + maxX) / 2, floorY - .38, centerZ, width, .76, length);
  // Drained catch basin: construction joints, drainage and faded lane paint.
  for (let z = minZ + 2; z < maxZ; z += 12) {
    batches.box('darkConcrete', (minX + maxX) / 2, floorY + .012, z, width - 2, .016, .045);
    for (const x of [minX + 14, maxX - 14]) {
      batches.box('pale', x, floorY + .02, z + 4, .10, .025, 5, 0, .8);
    }
  }
  for (const x of [minX + 2, maxX - 2]) {
    batches.box('darkSteel', x, floorY + .025, centerZ, 1.1, .05, length - 4);
    for (let z = minZ + 2; z < maxZ - 2; z += .65) batches.box('metal', x, floorY + .06, z, 1.08, .05, .08, 0, .72);
  }
  for (const x of [minX - .9, maxX + .9]) {
    batches.box('concrete', x, floorY + 4.5, centerZ, 1.8, 9, length + 3, 0, 1, true);
    batches.box('pale', x, floorY + 9.12, centerZ, 2.18, .25, length + 3);
    for (let z = minZ; z < maxZ; z += 8) {
      batches.box('darkConcrete', x + (x < 0 ? .92 : -.92), floorY + 4.5, z, .025, 9, .055);
      batches.box('steel', x, floorY + 9.8, z, .10, 1.4, .10);
    }
    batches.box('steel', x, floorY + 10.45, centerZ, .10, .10, length);
  }
  batches.box('concrete', (minX + maxX) / 2, floorY + 4.5, minZ - .8, width + 4, 9, 1.6, 0, 1, true);
  batches.box('concrete', (minX + maxX) / 2, floorY + 4.5, maxZ + .8, width + 4, 9, 1.6, 0, 1, true);

  // Every traversable rigid surface has its own actual structural support.
  for (const surface of level.surfaces) {
    if (surface.kind === 'deck') {
      const c = at(surface, .5, 0, -.35);
      batches.box(surface.returnGallery ? 'pale' : surface.service ? 'darkConcrete' : 'concrete', ...c, surface.width, .7, surface.length, surface.heading, 1, true);
      const edgeC = at(surface, .5, 0, -.66);
      batches.box('darkSteel', ...edgeC, surface.width + .08, .12, surface.length + .08, surface.heading);
      for (const side of [-1, 1]) {
        const lateral = side * (surface.width / 2 - .15);
        let startU = .08 / surface.length, endU = 1 - .08 / surface.length;
        if (surface.returnGallery) {
          // Only paint the exposed free-end edge. The rest crosses the same
          // plane as 07, where yellow paint had implied a false edge in the live
          // gallery capture. The walking surfaces themselves stay untouched.
          const overlaps = level.surfaces.filter(item => item.kind === 'spring' && Math.abs(item.y - surface.y) < .05);
          const isExposed = u => [-.16, 0, .16].every(offset => {
            const point = at(surface, u, lateral + offset);
            return overlaps.every(item => !sampleSurface(item, null, point[0], point[2]).inside);
          });
          for (let u = endU; u >= startU; u -= .025) {
            if (!isExposed(u)) { startU = Math.min(endU, u + .025); break; }
          }
        }
        if (endU - startU > .005) {
          const p = at(surface, (startU + endU) / 2, lateral, .012);
          batches.box(surface.returnGallery ? 'ochre' : surface.service ? 'chalk' : 'orange', ...p,
            surface.returnGallery ? .26 : .14, .025, surface.length * (endU - startU), surface.heading);
        }
      }
      // Slabs bear on fabricated channels, with webs and flanges visible from
      // the neighbouring spans. All added detail remains below the sampled top.
      for (const side of [-1, 1]) {
        const web = at(surface, .5, side * (surface.width / 2 - .52), -.96);
        batches.box('steel', ...web, .13, .52, surface.length, surface.heading);
        const flange = at(surface, .5, side * (surface.width / 2 - .52), -1.22);
        batches.box('metal', ...flange, .58, .09, surface.length + .05, surface.heading, .72);
      }
      for (let d = .6; d < surface.length; d += 3.0) {
        const cross = at(surface, d / surface.length, 0, -1.03);
        batches.box('steel', ...cross, surface.width - .48, .22, .17, surface.heading);
      }
      if (surface.returnGallery) {
        // A physical lip already exists here. Its warm, broad end treatment is
        // readable from the 08 return approach; ordinary service catches stay grey.
        const lip = at(surface, .975, 0, .018);
        batches.box('ochre', ...lip, surface.width - .28, .028, .28, surface.heading);
        const apron = at(surface, .975, 0, -.37);
        batches.box('ochre', ...apron, surface.width, .35, .05, surface.heading);
        for (const side of [-1, 1]) {
          const bracket = at(surface, .78, side * (surface.width / 2 - .1), -.64);
          batches.rounded('orange', ...bracket, .32, .48, 1.6, surface.heading);
        }
      }
      const branch = level.surfaces.find(item => item.branch && item.routeIndex === surface.routeIndex + 1);
      if (branch && !surface.service) {
        const deltaX = branch.x - surface.x, direction = Math.sign(deltaX);
        const z = surface.z + surface.length * .48, y = surface.y + .029;
        const start = surface.x + direction * Math.min(3.8, Math.abs(deltaX) * .3);
        const end = branch.x - direction * .9;
        paintLine([start, y, z], [end, y, z]);
        paintLine([end - direction * .75, y, z - .6], [end, y, z]);
        paintLine([end - direction * .75, y, z + .6], [end, y, z]);
        signs.push(makeSign(scene, `OUTSIDE ${String(branch.routeIndex).padStart(2, '0')}`,
          Math.min(7, Math.abs(deltaX) - .5), 1.0, [(start + end) / 2, y + .006, z - 1.2],
          [-Math.PI / 2, 0, Math.PI], { paint: true, foreground: '#584a32' }));
      }
      const ends = surface.length > 12 ? [.13, .87] : [.5];
      for (const u of ends) {
        for (const side of [-1, 1]) {
          const p = at(surface, u, side * (surface.width / 2 - .75));
          const top = surface.y - .73, h = top - floorY;
          batches.box('concrete', p[0], floorY + h / 2, p[2], .95, h, .95, surface.heading, .94);
          batches.box('darkConcrete', p[0], floorY + .32, p[2], 2.1, .64, 2.1, surface.heading);
          batches.rounded('steel', p[0], top - .2, p[2], 1.45, .4, 1.45, surface.heading);
          // End plates and paired exposed anchors make the load path legible.
          for (const lateral of [-.55, .55]) {
            const bolt = at(surface, u + .50 / surface.length, side * (surface.width / 2 - .75) + lateral, -1.09);
            batches.add('bolt', 'metal', bolt, [.13, .12, .13]);
          }
          if (!surface.service) {
            const cap = at(surface, u, side * (surface.width / 2 - .75), -1.12);
            batches.box('orange', ...cap, 1.6, .18, 1.65, surface.heading, .9);
            // Recessed pier faces catch light differently from the rectangular
            // deck above; these are constructed piers, not floating slab stacks.
            const face = at(surface, u + .53 / surface.length, side * (surface.width / 2 -.75));
            batches.box('darkConcrete', face[0], floorY + h / 2, face[2], .48, Math.max(.2,h-1.0), .045, surface.heading, .95);
          }
          if (h > 8) {
            const other = at(surface, u, -side * (surface.width / 2 - .75));
            batches.rod('steel', [p[0], floorY + 1.1, p[2]], [other[0], top - 1, other[2]], .18, .28);
          }
        }
      }
      if (surface.id === 'apron' || surface.summit) {
        // Side railings leave both route mouths clear.
        for (const side of [-1, 1]) {
          const xoff = side * (surface.width / 2 - .12);
          for (let u = .05; u <= .96; u += .15) {
            const p = at(surface, u, xoff, .55);
            batches.box('steel', ...p, .08, 1.1, .08, surface.heading);
          }
          const p = at(surface, .5, xoff, 1.1);
          batches.box('steel', ...p, .09, .09, surface.length, surface.heading);
          const p2 = at(surface, .5, xoff, .5);
          batches.box('metal', ...p2, .035, .035, surface.length, surface.heading);
        }
      }
      // Panel seams and discrete anti-slip strips.
      for (let d = 1.5; d < surface.length; d += 2.5) {
        const p = at(surface, d / surface.length, 0, .012);
        batches.box('darkConcrete', ...p, surface.width - .45, .015, .04, surface.heading, .9);
      }
      if (surface.label) {
        const p = at(surface, surface.returnGallery ? .88 : .48, 0, .027);
        const wording = surface.label === 'HOME' ? 'START / RETURN' : surface.returnGallery ? 'HOMEWARD GALLERY' : surface.label;
        signs.push(makeSign(scene, wording, Math.min(surface.returnGallery ? 5 : 8, surface.width - 1.2), surface.returnGallery ? 1.0 : surface.service ? 1.2 : 2.0,
          p, [-Math.PI / 2, 0, (surface.returnGallery ? 0 : Math.PI) - surface.heading], { paint: true, foreground: surface.service && !surface.returnGallery ? '#f1e6ce' : '#3d5260' }));
      }
    } else {
      const c = at(surface, .025, 0, -.65);
      batches.box('concrete', ...c, surface.width + 2.1, 1.1, 2.6, surface.heading);
      const root = at(surface, .008, 0, -.26);
      batches.box('steel', ...root, surface.width + .75, .30, 1.55, surface.heading);
      for (const side of [-1, 1]) {
        const base = at(surface, .01, side * (surface.width / 2 + .44));
        const h = surface.y - 1.2 - floorY;
        batches.box('steel', base[0], floorY + h / 2, base[2], .52, h, .62, surface.heading);
        batches.box('darkConcrete', base[0], floorY + .35, base[2], 2.3, .7, 2.3, surface.heading);
        const housing = at(surface, .025, side * (surface.width / 2 + .2), -.03);
        batches.rounded(surface.branch ? 'ochre' : 'orange', ...housing, .46, .65, 1.25, surface.heading);
        const foot = at(surface, .025, side * (surface.width / 2 + .2), -.39);
        batches.box('metal', ...foot, .66, .10, 1.48, surface.heading, .8);
        const bolt = at(surface, .025, side * (surface.width / 2 + .44), .37);
        batches.add('bolt', 'metal', bolt, [.19, .12, .19]);
        for (const zoff of [-.40, .40]) {
          const fastener = at(surface, .025 + zoff / surface.length, side * (surface.width / 2 -.28), .05);
          batches.add('bolt', 'metal', fastener, [.12, .09, .12]);
        }
        if (h > 5) {
          const far = at(surface, .01, -side * (surface.width / 2 + .44));
          batches.rod('steel', [base[0], floorY + .7, base[2]], [far[0], surface.y - 1.5, far[2]], .15, .22);
        }
      }
      // Fixed backstay belongs to the root; no support penetrates the free tip.
      const a = at(surface, -.04, 0, -2.5), d = at(surface, .11, 0, -.62);
      batches.rod('darkSteel', a, d, .4, .6);
      // Put identification beyond the restraint silhouette, not behind it.
      // The shared 07/08 junctions already have large surface numbers and 08's
      // travel scale; another upright there would stand in a valid walking area.
      if (!['span-07', 'span-08'].includes(surface.id)) {
        const signSide = surface.branch ? 1 : -1;
        const lateral = signSide * (surface.width / 2 + 1.6), signU = 2.1 / surface.length;
        const plate = at(surface, signU, lateral, .95);
        const mount = at(surface, signU, lateral, .24);
        const anchor = at(surface, .025, signSide * (surface.width / 2 + .44), -.26);
        batches.rod('darkSteel', anchor, mount, .07, .09);
        batches.rod('darkSteel', mount, plate, .06, .06);
        signs.push(makeSign(scene, `SPAN ${surface.label || surface.routeIndex}\nELASTIC TEST`, 2.0, 1.3, plate,
          [0, surface.heading + Math.PI, 0], { background: '#263947', foreground: '#eadfc5' }));
      }
    }
  }

  // Independent metrology, deliberately outside the flexible walking surface.
  // The fixed rail remains at the true unloaded height. Its tip scale therefore
  // exposes a real bend even when the camera follows the runner down with it.
  for(const id of ['span-01','span-04','span-08']){
    const surface=level.surfaces.find(item=>item.id===id);if(!surface)continue;
    const side=-1;
    const lateral=side*(surface.width/2+.7),v=lateral/(surface.width/2);
    // The revised 08 outside line lies on positive v. Its negative-side
    // reference begins beyond the wide approach deck. The measurement at .80
    // also clears catch-7 beneath the tip of this particular switchback.
    const u0=id==='span-08'?.66:.06;
    const sampleU=id==='span-08'?.80:1,endU=id==='span-08'?.81:1.03;
    const start=surfacePoint(surface,null,u0,v),tip=surfacePoint(surface,null,sampleU,v);
    const end=surfacePoint(surface,null,endU,v);
    batches.rod('chalk',[start.x,start.y,start.z],[end.x,end.y,end.z],.045,.055);
    const maximum=surface.maxDeflection||2.8;
    const measuredMaximum=tip.y-surfacePoint(surface,{q:maximum,qv:0,latched:false},sampleU,v).y;
    const lower=measuredMaximum+.35,upper=measuredMaximum*.58+.35;
    for(const [point,top] of [[start,surface.y+.14],[tip,surface.y+upper+.06]]){
      const h=top-floorY;
      batches.box('darkSteel',point.x,floorY+h/2,point.z,.12,h,.12,surface.heading);
      batches.box('concrete',point.x,floorY+.12,point.z,.74,.24,.74,surface.heading);
    }
    batches.box('steel',tip.x,surface.y+(upper-lower)/2,tip.z,.84,upper+lower+.12,.14,surface.heading);
    const scalePlate=makeTravelScale(scene,surface,tip,lower,upper);
    calibration.push({surfaceId:id,side,lateral,v,u0,sampleU,endU,tip,restY:tip.y,lower,upper,scalePlate});
  }

  // The civic testing hall occupies one edge; each bay has a visible crane frame.
  const springSurfaces = level.surfaces.filter(s => s.kind === 'spring');
  for (let bay = 0; bay < 3; bay++) {
    const s = springSurfaces[Math.min(bay * 4 + 1, springSurfaces.length - 1)];
    if (!s) continue;
    const z = s.z + 12, top = s.y + 16.5;
    for (const side of [-1, 1]) {
      const x = side < 0 ? minX + 8 : maxX - 8;
      const h = top - floorY;
      batches.box('orange', x, floorY + h / 2, z, .88, h, 1.3, 0, .9);
      batches.box('darkSteel', x, top + .5, z, 1.35, 1.6, 1.8);
      batches.box('concrete', x, floorY + .7, z, 4.5, 1.4, 5.5);
      batches.rod('steel', [x, top - 8, z], [x - side * 6, top -.6, z], .32, .45);
      // Maintenance ladder is entirely outside the play route.
      for (let y = floorY + .6; y < top - .7; y += .4) batches.box('metal', x + side * .75, y, z, .7, .06, .08);
      for (const dx of [-.35, .35]) batches.box('steel', x + side * .75 + dx, floorY + h / 2, z, .06, h, .08);
    }
    const span = width - 16;
    batches.box('orange', (minX + maxX) / 2, top, z, span, 1.8, 1.25);
    batches.box('chalk', (minX + maxX) / 2, top - .89, z + .63, span - .5, .08, .04);
    batches.box('steel', -8 + bay * 9, top - 1.1, z, 4.8, .5, 3.3);
    batches.box('metal', -8 + bay * 9, top - 2, z, 1.2, 1.4, 1.1);
    signs.push(makeSign(scene, `0${bay + 1}\n${['LOW YARD', 'OFFSET WORKS', 'HIGH SPAN'][bay]}`, 6.0, 4.2,
      [minX + 8.6, top - 4.3, z - .68], [0, Math.PI, 0], { background: '#d15c3e', foreground: '#f3e9d1' }));
  }

  // Roofs have three different structural families. The first frame showed
  // identical black rectangular lids all the way to the horizon; a testing
  // complex needs a recognizable silhouette as well as correct dimensions.
  for (let bay = 0; bay < 9; bay++) {
    const z = minZ + 18 + bay * (length - 28) / 9;
    const hallHeight = 12 + Math.floor(bay / 3) * 7;
    const hallX = minX - 14;
    const roofY = floorY + hallHeight + 4;
    batches.box(bay === 2 || bay === 6 ? 'terracotta' : 'pale', hallX, floorY + hallHeight / 2 + 4, z, 24, hallHeight, 31, 0, .96 + random() * .08, true);
    if (bay % 3 === 1) {
      batches.add('roof', 'metal', [hallX, roofY, z], [25.5, 7.5, 31.5]);
      for (let xx = hallX-12; xx <= hallX+12; xx += 3) {
        for (let a=0; a<Math.PI-.02; a+=Math.PI/12) {
          const a2=a+Math.PI/12;
          batches.rod('pale', [xx,roofY+Math.sin(a)*3.79,z+Math.cos(a)*15.85],
            [xx,roofY+Math.sin(a2)*3.79,z+Math.cos(a2)*15.85],.095,.095);
        }
      }
    } else if (bay % 3 === 0) {
      for (let tooth=0; tooth<3; tooth++) {
        const zz=z-10.4+tooth*10.4;
        batches.add('box','pale',[hallX,roofY+1.3,zz],[25.6,.23,10.7],[-.23,0,0]);
        batches.box('glass',hallX,roofY+1.25,zz+5.15,24.8,2.5,.12);
        batches.box('steel',hallX,roofY+2.55,zz+5.15,25.4,.11,.16);
        for(let xx=hallX-12;xx<hallX+12;xx+=3.1) batches.box('steel',xx,roofY+1.3,zz+5.24,.075,2.55,.08);
      }
    } else {
      batches.box('pale', hallX, roofY+.2, z, 26.5, .4, 32.5);
      batches.box('concrete', hallX-5, roofY+2.2,z+4,12,4,20);
      batches.box('pale',hallX-5,roofY+4.3,z+4,12.8,.25,20.8);
    }
    batches.box('darkConcrete', hallX + 12.05, floorY + 5.1, z, .1, 1.5, 30);
    for (let row = 0; row < 3; row++) {
      const y = floorY + hallHeight + 1 - row * 2.4;
      for (let col = -2; col <= 2; col++) {
        batches.box((col + row + bay) % 3 ? 'glass' : 'windowDark', hallX + 12.08, y, z + col * 5.2, .12, 1.7, 4.6);
        batches.box('chalk', hallX + 12.14, y -.9, z + col * 5.2, .19, .12, 4.8);
      }
    }
    for(let zz=z-14;zz<z+15;zz+=5.2){
      batches.box('pale',hallX+12.34,floorY+hallHeight/2+5,zz,.62,hallHeight-2,.18);
      if(bay%3===2)batches.box('terracotta',hallX+12.58,floorY+hallHeight/2+5,zz,.22,hallHeight-2,.52);
    }
    batches.box('steel', hallX + 12.12, floorY + 7.5, z, .16, 5.5, 5.5);
    for (let y = floorY + 5; y < floorY + 10.2; y += .34) batches.box('metal', hallX + 12.22, y, z, .05, .035, 5.3, 0, .65);
    batches.box('metal', hallX - 3, floorY + hallHeight + 5.25, z - 4, 5, 2, 3.2, 0, .85);
    batches.box('darkSteel', hallX - 3, floorY + hallHeight + 6.3, z - 4, 4.2, .12, 2.5);
    batches.add('cylinder', 'metal', [hallX + 4, floorY + hallHeight + 5.4, z + 7], [1.3, 2.4, 1.3]);
  }
  signs.push(makeSign(scene, 'MUNICIPAL\nMATERIALS LAB', 15, 6.5, [minX - 1.83, 6.1, minZ + 12], [0, Math.PI / 2, 0]));

  // The city has readable occupied facades on all exposed sides, stepped roof
  // lines, recessed ribbons and deep sills. Small variations share instanced
  // materials; they do not add a mesh or texture per window.
  for (let i = 0; i < 19; i++) {
    const side = i % 2 ? -1 : 1, x = side * (78 + random() * 55);
    const z = minZ - 48 + i * (length + 70) / 19;
    const w = 13 + random() * 14, depth = 16 + random() * 20, h = 11 + random() * 25;
    const y0 = cityGround, family = i % 4;
    const wall = family === 0 ? 'terracotta' : family === 2 ? 'darkConcrete' : 'concrete';
    batches.box(wall, x, y0 + h / 2, z, w, h, depth, 0, .89 + random() * .14);
    batches.box('darkSteel', x, y0 + h + .04, z, w + .22, .14, depth + .22);
    batches.box('pale', x, y0 + h + .22, z, w + .7, .25, depth + .7);
    const face = x - side * (w / 2 + .06);
    for (let y = y0 + 3; y < y0 + h - 1; y += 3.2) {
      // Deep sill bands and a darker continuous reveal articulate each storey.
      batches.box('darkSteel', face, y, z, .08, 1.95, depth - 2.8, 0, .76);
      batches.box('pale', face - side * .20, y - 1.06, z, .50, .18, depth - 2.7, 0, .88);
      for (let zz = -depth / 2 + 2.3; zz < depth / 2 - 1.8; zz += 3.4) {
        const window = random() > .65 ? 'windowWarm' : random() > .4 ? 'glass' : 'windowDark';
        batches.box(window, face - side * .065, y, z + zz, .08, 1.68, 1.95, 0, .84 + random() * .16);
        batches.box(wall, face - side * .14, y, z + zz + 1.22, .26, 2.95, .34);
      }
      for (const front of [-1, 1]) {
        const fz = z + front * (depth / 2 + .06);
        for (let xx = -w / 2 + 2; xx < w / 2 - 1.3; xx += 3.25) {
          const window = random() > .76 ? 'windowWarm' : random() > .4 ? 'glass' : 'windowDark';
          batches.box('darkSteel', x + xx, y, fz, 2.04, 1.94, .09, 0, .85);
          batches.box(window, x + xx, y, fz + front * .055, 1.76, 1.62, .08);
          batches.box('pale', x + xx, y - 1.04, fz + front * .16, 2.10, .17, .42, 0, .88);
        }
      }
    }
    // A few vertical stair strips and offset upper floors break the box skyline.
    if (family === 1 || family === 3) {
      const stairX = x + w * .29, stairZ = z - depth * .5 - .38;
      batches.box('pale', stairX, y0 + h * .5, stairZ, 2.4, h + .8, .8, 0, .9);
      for (let y = y0 + 2.6; y < y0 + h; y += 3.2) batches.box('windowDark', stairX, y, stairZ - .43, 1.0, 1.9, .08);
    }
    batches.rounded('steel', x + 2, y0 + h + .9, z - 2, 3.3, 1.2, 4.3);
    batches.box('darkSteel', x + 2, y0 + h + 1.54, z - 2, 2.6, .12, 3.5);
    if (i % 3 === 0) {
      const px = x + side * w * .16;
      batches.box('pale', px, y0 + h + 2.0, z, w * .57, 4, depth * .72);
      batches.box('glass', px, y0 + h + 2.1, z - depth * .36 - .03, w * .50, 2.4, .06);
      batches.box('steel', px, y0 + h + 4.1, z, w * .60, .22, depth * .75);
    }
  }
  // Several mature trees soften only the perimeter, never the playable silhouette.
  for (let i = 0; i < 24; i++) {
    const x = maxX + 10 + random() * 13, z = minZ - 16 + i * (length + 24) / 24;
    const h = 4.2 + random() * 2.0;
    batches.add('cylinder', 'soil', [x, cityGround + h / 2, z], [.34, h, .34]);
    for (let k = 0; k < 4; k++) batches.add('sphere', 'greenery', [x + (random() - .5) * 3.2, cityGround + h + random() * 2.2, z + (random() - .5) * 3.2], [3 + random() * 2, 4 + random() * 2, 3 + random() * 2], null, .82 + random() * .25);
  }
  batches.finish();
  return { batches, signs, floorY,calibration };
}

function dynamicStrips(strips, subdivisions, material) {
  const metadata = [], indices = [], colors = [], uv = [];
  for (const strip of strips) {
    const first = metadata.length;
    const color = new THREE.Color(strip.color || '#ffffff');
    const count = strip.segments || subdivisions;
    for (let step = 0; step <= count; step++) {
      const u = lerp(strip.u0 ?? 0, strip.u1 ?? 1, step / count);
      for (let edge = 0; edge < 2; edge++) {
        metadata.push({ u, v: edge ? strip.v1 : strip.v0, dy: edge ? (strip.dy1 ?? strip.dy ?? 0) : (strip.dy0 ?? strip.dy ?? 0) });
        colors.push(color.r, color.g, color.b); uv.push(edge, strip.normalizeUv ? step / count : u * 6);
      }
    }
    for (let step = 0; step < count; step++) {
      const a = first + step * 2, b = a + 1, c = a + 2, d = a + 3;
      if (strip.flip) indices.push(a, b, c, b, d, c);
      else indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(metadata.length * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return { mesh, geometry, metadata };
}

function updateStrip(strip, surface, motion) {
  const position = strip.geometry.attributes.position;
  for (let i = 0; i < strip.metadata.length; i++) {
    const m = strip.metadata[i], p = surfacePoint(surface, motion, m.u, m.v);
    position.setXYZ(i, p.x, p.y + m.dy, p.z);
  }
  position.needsUpdate = true;
  strip.geometry.computeVertexNormals();
  strip.geometry.computeBoundingSphere(); strip.geometry.computeBoundingBox();
}

function makeSprings(scene, level, materials, occluders,calibration=[]) {
  const springs = level.surfaces.filter(s => s.kind === 'spring'), records = [];
  const jawGeometry = new THREE.BoxGeometry(1, 1, 1), shaftGeometry = new THREE.CylinderGeometry(.5, .5, 1, 10);
  const jaws = new THREE.InstancedMesh(jawGeometry, materials.orange, springs.length * 2);
  const brakes = new THREE.InstancedMesh(jawGeometry, materials.orange, springs.length * 2);
  const sleeves = new THREE.InstancedMesh(shaftGeometry, materials.darkSteel, springs.length);
  const shafts = new THREE.InstancedMesh(shaftGeometry, materials.metal, springs.length);
  // A painted face identifies the moving part without another plaque or any
  // change to its tested footprint. Instance paint still records latch state.
  const followerCanvas=document.createElement('canvas');followerCanvas.width=512;followerCanvas.height=72;
  const followerContext=followerCanvas.getContext('2d');
  followerContext.fillStyle='#ffffff';followerContext.fillRect(0,0,512,72);
  followerContext.fillStyle='#20333e';followerContext.font='800 59px Arial, sans-serif';
  followerContext.textAlign='center';followerContext.textBaseline='middle';followerContext.fillText('TRAVEL',256,38);
  const followerTexture=new THREE.CanvasTexture(followerCanvas);followerTexture.colorSpace=THREE.SRGBColorSpace;followerTexture.anisotropy=8;
  const followerMaterial=new THREE.MeshStandardMaterial({map:followerTexture,color:'#ffffff',roughness:.83});
  const followers=new THREE.InstancedMesh(jawGeometry,followerMaterial,calibration.length);
  const followerArms=new THREE.InstancedMesh(shaftGeometry,materials.metal,calibration.length);
  const openPaint=new THREE.Color('#ffffff'),heldPaint=new THREE.Color('#d75f40');
  const calibrationById=new Map(calibration.map((item,index)=>[item.surfaceId,{...item,index}]));
  for (const mesh of [jaws, brakes, sleeves, shafts,followers,followerArms]) {
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.frustumCulled = false; scene.add(mesh);
  }
  const matrix = new THREE.Matrix4(), quaternion = new THREE.Quaternion(), scale = new THREE.Vector3();
  const setRod = (mesh, index, a, b, diameter) => {
    const delta = b.clone().sub(a), center = a.clone().add(b).multiplyScalar(.5);
    quaternion.setFromUnitVectors(UP, delta.clone().normalize());
    matrix.compose(center, quaternion, scale.set(diameter, delta.length(), diameter)); mesh.setMatrixAt(index, matrix);
  };
  springs.forEach((surface, index) => {
    const structure = dynamicStrips([
      { v0: -1, v1: -.34, dy: 0, color: '#6d8792' },
      { v0: -.34, v1: .34, dy: 0, color: '#52727f' },
      { v0: .34, v1: 1, dy: 0, color: '#6d8792' },
      { v0: 1, v1: -1, dy: -.23, color: '#243845' },
      { v0: -1, v1: -1, dy0: -.23, dy1: 0, color: '#c1c3b5' },
      { v0: 1, v1: 1, dy0: 0, dy1: -.23, color: '#c1c3b5' },
      { v0: -.9, v1: .9, dy: -.37, color: '#b75d44' },
      { v0: .9, v1: -.9, dy: -.46, color: '#243643' },
      { v0: -.77, v1: .77, dy: -.60, color: '#283b46' },
    ], 36, materials.beam);
    const paintStrips = [];
    for (const side of [-1, 1]) {
      paintStrips.push({ v0: side * .96, v1: side * .91, u0: .045, u1: .985, dy: .012, color: surface.branch ? '#d9b264' : '#df714e', flip: side > 0 });
      for (let tick = 1; tick <= 9; tick++) {
        paintStrips.push({ v0: side * .86, v1: side * (tick % 2 ? .75 : .66), u0: tick / 10, u1: tick / 10 + .006, dy: .016, color: '#e7dfc7', segments: 1, flip: side > 0 });
      }
    }
    paintStrips.push({ v0: -.90, v1: .90, u0: .965, u1: .978, dy: .016, color: '#e8ddc2', segments: 1 });
    paintStrips.push({ v0: -.33, v1: .33, u0: .055, u1: .065, dy: .016, color: '#e8ddc2', segments: 1 });
    for(const v of [-.34,.34])paintStrips.push({v0:v-.006,v1:v+.006,u0:.055,u1:.96,dy:.012,color:'#3d5765'});
    const paint = dynamicStrips(paintStrips, 30, materials.markings); paint.mesh.castShadow = false;
    const plate = makeSign(scene,surface.branch ? 'OUTSIDE' : String(surface.label || surface.routeIndex).split(' ')[0],
      surface.width*.58,1.7,[0,0,0],[0,0,0],{paint:true,foreground:'#eee6cf'});
    scene.remove(plate.mesh);plate.mesh.geometry.dispose();
    const lettering=dynamicStrips([{v0:.30,v1:-.30,u0:.12,u1:.12+1.7/surface.length,dy:.023,color:'#ffffff',flip:true,normalizeUv:true}],5,plate.material);
    lettering.mesh.castShadow=false;
    scene.add(structure.mesh, paint.mesh,lettering.mesh);
    updateStrip(structure, surface, null); updateStrip(paint, surface, null);
    updateStrip(lettering,surface,null);
    // A bent span's AABB contains empty air above its depressed tip. Treating
    // that box as a solid would cause a false camera zoom whenever it is loaded.
    // Camera occlusion samples this surface analytically in render() instead.
    const occluder = structure.geometry.boundingBox.clone();
    records.push({ surface, structure, paint, lettering,plate, q: NaN, latched: null, occluder,instrument:calibrationById.get(surface.id)||null });
  });
  function update(state) {
    records.forEach((record, index) => {
      const { surface } = record, motion = state.beams[surface.id] || { q: 0, qv: 0, latched: false };
      if (!Number.isFinite(record.q) || Math.abs(record.q - motion.q) > .00002) {
        updateStrip(record.structure, surface, motion); updateStrip(record.paint, surface, motion);updateStrip(record.lettering,surface,motion);
        record.occluder.copy(record.structure.geometry.boundingBox); record.q = motion.q;
      }
      for (let side = 0; side < 2; side++) {
        const p = at(surface, .04, (side ? 1 : -1) * (surface.width / 2 + (motion.latched ? .035 : .19)), motion.latched ? .12 : .38);
        quaternion.setFromAxisAngle(UP, surface.heading);
        matrix.compose(new THREE.Vector3(...p), quaternion, scale.set(.30, .30, 1.05)); jaws.setMatrixAt(index * 2 + side, matrix);
      }
      // A real telescopic tie transmits the held deflection to the root brake.
      // It always terminates at the sampled underside, not an invented curve.
      const anchor = new THREE.Vector3(...at(surface, .035, 0, -2.25));
      const sampled = surfacePoint(surface, motion, .78, 0);
      const tip = new THREE.Vector3(sampled.x, sampled.y -.67, sampled.z);
      const middle = anchor.clone().lerp(tip, .58);
      setRod(sleeves, index, anchor, middle, .23);
      setRod(shafts, index, anchor.clone().lerp(tip, .48), tip, .105);
      const brakeCenter = anchor.clone().lerp(tip, .16);
      for (let side = 0; side < 2; side++) {
        const offset = (side ? 1 : -1) * (motion.latched ? .155 : .32);
        const jawPosition = brakeCenter.clone().add(new THREE.Vector3(Math.cos(surface.heading) * offset, 0, -Math.sin(surface.heading) * offset));
        quaternion.setFromAxisAngle(UP, surface.heading);
        matrix.compose(jawPosition, quaternion, scale.set(.14, .46, .64));
        brakes.setMatrixAt(index * 2 + side, matrix);
      }
      if(record.instrument){
        const instrument=record.instrument;
        const measuredPoint=surfacePoint(surface,motion,instrument.sampleU,instrument.side);
        const armStart=surfacePoint(surface,motion,instrument.sampleU,instrument.side*(1+.15/surface.width));
        const followerPosition=new THREE.Vector3(instrument.tip.x,measuredPoint.y,instrument.tip.z);
        quaternion.setFromAxisAngle(UP,surface.heading);
        matrix.compose(followerPosition,quaternion,scale.set(.93,.13,.34));
        followers.setMatrixAt(instrument.index,matrix);
        followers.setColorAt(instrument.index,motion.latched?heldPaint:openPaint);
        setRod(followerArms,instrument.index,new THREE.Vector3(armStart.x,armStart.y,armStart.z),followerPosition,.065);
        instrument.sampledY=measuredPoint.y;instrument.dropMeters=instrument.restY-measuredPoint.y;instrument.latched=!!motion.latched;
      }
      record.latched = motion.latched;
    });
    jaws.instanceMatrix.needsUpdate = brakes.instanceMatrix.needsUpdate = sleeves.instanceMatrix.needsUpdate = shafts.instanceMatrix.needsUpdate = true;
    followers.instanceMatrix.needsUpdate=followerArms.instanceMatrix.needsUpdate=true;
    if(followers.instanceColor)followers.instanceColor.needsUpdate=true;
  }
  return { records, update,calibrationDiagnostics(){return records.filter(record=>record.instrument).map(record=>{
    const item=record.instrument;return {surfaceId:record.surface.id,restY:item.restY,sampledY:item.sampledY,dropMeters:item.dropMeters,latched:item.latched,side:item.side,railStartU:item.u0,sampleU:item.sampleU};
  });},dispose() {
    for (const record of records) { record.structure.geometry.dispose(); record.paint.geometry.dispose();record.lettering.geometry.dispose();record.plate.texture.dispose();record.plate.material.dispose(); }
    followerTexture.dispose();followerMaterial.dispose();
    jawGeometry.dispose(); shaftGeometry.dispose();
  } };
}

function makeRunner(scene, materials, level) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); scene.add(root);
  const weave = canvasTexture(128, (ctx, n) => {
    ctx.fillStyle = '#c9c9c9'; ctx.fillRect(0, 0, n, n);
    ctx.fillStyle = '#aaa';
    for (let i = 0; i < n; i += 4) { ctx.fillRect(i, 0, 1, n); ctx.fillRect(0, i, n, 1); }
  });
  weave.colorSpace = THREE.NoColorSpace; weave.repeat.set(3, 3);
  const dark = new THREE.MeshStandardMaterial({ color: '#253b46', roughness: .87, bumpMap: weave, bumpScale: .003 });
  const jacket = new THREE.MeshStandardMaterial({ color: '#dc603a', roughness: .84, bumpMap: weave, bumpScale: .003 });
  const white = new THREE.MeshStandardMaterial({ color: '#e8dfbd', roughness: .56 });
  const rubber = new THREE.MeshStandardMaterial({ color: '#17272e', roughness: .94 });
  const skin = new THREE.MeshStandardMaterial({ color: '#b78d6c', roughness: .9 });
  const leather = new THREE.MeshStandardMaterial({ color: '#79624b', roughness: .83 });
  const visor = new THREE.MeshStandardMaterial({ color: '#203943', roughness: .22, metalness: .27 });
  const geometries = [], ownedMaterials = [dark, jacket, white, rubber, skin, leather, visor];
  const torsoPivot = .89;
  const mesh = (geometry, material, position, scale, parent = body) => {
    geometries.push(geometry); const m = new THREE.Mesh(geometry, material);
    m.position.set(position[0], position[1] - (parent === body ? torsoPivot : 0), position[2]);
    if (scale) m.scale.set(...scale);
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  // A sewn jacket, collar, harness and broad safety helmet make a human working
  // silhouette. Rounded edges catch the key light without a high polygon rig.
  mesh(new RoundedBoxGeometry(.47, .49, .33, 2, .10), jacket, [0, 1.14, .0]);
  mesh(new RoundedBoxGeometry(.34, .09, .27, 1, .04), dark, [0, 1.395, .0]);
  mesh(new RoundedBoxGeometry(.45, .08, .33, 1, .025), dark, [0, .91, .0]);
  mesh(new RoundedBoxGeometry(.065, .072, .018, 1, .008), materials.metal, [0, .91, .177]);
  for (const side of [-1, 1]) {
    const strap = mesh(new THREE.BoxGeometry(.034, .36, .021), dark, [side * .12, 1.16, -.172]);
    strap.rotation.z = side * .16;
    mesh(new RoundedBoxGeometry(.12, .12, .026, 1, .01), jacket, [side * .115, 1.24, .174]);
    mesh(new THREE.BoxGeometry(.145, .021, .016), white, [side * .115, 1.285, .19]);
  }
  mesh(new THREE.BoxGeometry(.40, .052, .02), white, [0, 1.31, -.174]);
  mesh(new THREE.BoxGeometry(.42, .038, .02), white, [0, 1.03, -.172]);
  mesh(new THREE.BoxGeometry(.019, .29, .018), dark, [0, 1.17, .179]);
  mesh(new THREE.CylinderGeometry(.077, .09, .12, 10), skin, [0, 1.455, .016]);
  mesh(new THREE.SphereGeometry(.15, 14, 10), skin, [0, 1.57, .015], [.94, 1.06, .92]);
  const helmet = new THREE.Group(); body.add(helmet); helmet.position.set(0, 1.66 - torsoPivot, .013);
  mesh(new THREE.SphereGeometry(.193, 16, 12, 0, TAU, 0, Math.PI * .54), white, [0, 0, 0], [1, .85, 1.07], helmet);
  mesh(new THREE.CylinderGeometry(.22, .22, .022, 20), white, [0, -.012, .023], [1, 1, 1.08], helmet);
  const helmetRidge = mesh(new THREE.TorusGeometry(.194, .010, 4, 20, Math.PI), jacket, [0, 0, 0], [1, .85, 1.07], helmet);
  helmetRidge.rotation.y = Math.PI / 2;
  mesh(new RoundedBoxGeometry(.255, .067, .042, 1, .018), visor, [0, 1.603, .155]);
  const limbGeometry = new THREE.CylinderGeometry(1, .92, 1, 10), jointGeometry = new THREE.SphereGeometry(1, 10, 7);
  const sleeveGeometry = new THREE.CylinderGeometry(1, .92, 1, 10), padGeometry = new RoundedBoxGeometry(.16, .19, .065, 1, .024);
  geometries.push(limbGeometry, jointGeometry, sleeveGeometry, padGeometry);
  const limbs = new THREE.InstancedMesh(limbGeometry, dark, 8), joints = new THREE.InstancedMesh(jointGeometry, dark, 6);
  const sleeves = new THREE.InstancedMesh(sleeveGeometry, jacket, 4);
  const cuffs = new THREE.InstancedMesh(sleeveGeometry, white, 2);
  const kneePads = new THREE.InstancedMesh(padGeometry, rubber, 2);
  for (const m of [limbs, joints, sleeves, cuffs, kneePads]) {
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; root.add(m);
  }
  const boots = [-1, 1].map(() => {
    const shoe = new THREE.Group(); root.add(shoe);
    mesh(new RoundedBoxGeometry(.19, .14, .34, 2, .048), leather, [0, -.028, .048], null, shoe);
    mesh(new RoundedBoxGeometry(.20, .05, .36, 1, .018), rubber, [0, -.085, .049], null, shoe);
    mesh(new RoundedBoxGeometry(.145, .14, .15, 1, .035), leather, [0, .042, -.040], null, shoe);
    mesh(new THREE.BoxGeometry(.115, .025, .025), white, [0, .075, .045], null, shoe);
    return shoe;
  });
  const hands = [-1, 1].map(side => mesh(new RoundedBoxGeometry(.115, .145, .105, 2, .042), rubber, [side * .4, 1, 0], null, root));
  const matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), tempScale = new THREE.Vector3();
  const footNormal = new THREE.Vector3(), footTilt = new THREE.Quaternion(), toeTilt = new THREE.Quaternion();
  const xAxis = new THREE.Vector3(1, 0, 0);
  let gait = 0, facing = level.spawn.heading || 0, impact = 0, lean = 0;
  const surfaces = new Map(level.surfaces.map(s => [s.id, s]));
  function segment(index, from, to, radius, target = limbs) {
    const d = to.clone().sub(from); q.setFromUnitVectors(UP, d.clone().normalize());
    matrix.compose(from.clone().add(to).multiplyScalar(.5), q, tempScale.set(radius, d.length(), radius)); target.setMatrixAt(index, matrix);
  }
  function joint(index, p, radius) { matrix.compose(p, new THREE.Quaternion(), tempScale.setScalar(radius)); joints.setMatrixAt(index, matrix); }
  function kneeFor(hip, ankle) {
    const d = ankle.clone().sub(hip), length = Math.min(.869, Math.max(.1, d.length())), direction = d.normalize();
    const along = (.44 * .44 - .43 * .43 + length * length) / (2 * length);
    const forward = new THREE.Vector3(0, direction.z, -direction.y).normalize();
    return hip.clone().addScaledVector(direction, along).addScaledVector(forward, Math.sqrt(Math.max(.001, .44 * .44 - along * along)));
  }
  const upperPoint = (x, y, z) => new THREE.Vector3(x, y - torsoPivot, z).applyQuaternion(body.quaternion).add(body.position);
  function update(state, dt, events) {
    const p = state.player, speed = Math.hypot(p.vx || 0, p.vz || 0), load = clamp(p.load || 0, 0, 1);
    for (const event of events) {
      if (event.type === 'land') { impact = Math.max(impact, (event.intensity || .3) * .12); gait = 0; }
      if (event.type === 'recover') { gait = 0; impact = 0; facing = p.heading || 0; }
    }
    impact = damp(impact, 0, 12, dt);
    // This distance per footfall is shared with audio. One pi of gait is one
    // footfall; the prior fixed multiplier produced an implausible 15/s sprint.
    const stride = 1.25 + .105 * speed;
    if (p.grounded && speed > .55 && (state.phase === 'playing' || state.phase === 'finished')) gait = (gait + dt * speed * Math.PI / stride) % TAU;
    const turn = angleDelta(facing, p.heading || 0);
    facing += turn * (1 - Math.exp(-dt * 14));
    root.position.set(p.x, p.y, p.z); root.rotation.y = facing;
    const walk = p.grounded ? clamp(speed / 5, 0, 1) * (1 - load * .4) : 0;
    const bob = Math.cos(gait * 2) * .018 * walk;
    const crouch = load * .22 + impact;
    body.position.set(0, torsoPivot - crouch + bob, 0);
    lean = damp(lean, p.grounded ? speed * .008 + load * .10 : -.035, 12, dt);
    body.rotation.set(lean, Math.sin(gait) * .045 * walk, clamp(-turn * .11, -.07, .07) * walk);
    const surface = p.grounded ? surfaces.get(p.surfaceId) : null;
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, phase = gait + i * Math.PI, swing = Math.max(0, -Math.sin(phase));
      const hip = new THREE.Vector3(side * .145, .88 - crouch + bob, .01 + load * .04);
      const ankle = new THREE.Vector3(side * .165, .115 + swing * .18 * walk, Math.cos(phase) * .34 * walk + .035);
      if (!p.grounded) {
        const lift = clamp((p.vy || 0) / 12, -1, 1);
        ankle.y = i ? .26 + Math.max(0, lift) * .09 : .15;
        ankle.z = i ? .24 : -.23;
      }
      footNormal.copy(UP);
      if (surface) {
        const wx = p.x + Math.cos(facing) * ankle.x + Math.sin(facing) * ankle.z;
        const wz = p.z - Math.sin(facing) * ankle.x + Math.cos(facing) * ankle.z;
        const footSurface = sampleSurface(surface, state.beams[surface.id], wx, wz);
        if (footSurface.inside) {
          ankle.y += footSurface.height - p.y;
          const normal = footSurface.normal;
          footNormal.set(Math.cos(facing) * normal.x - Math.sin(facing) * normal.z,
            normal.y, Math.sin(facing) * normal.x + Math.cos(facing) * normal.z).normalize();
        }
      }
      const knee = kneeFor(hip, ankle);
      segment(i * 2, hip, knee, .107); segment(i * 2 + 1, knee, ankle, .086); joint(i, knee, .106);
      matrix.compose(knee.clone().add(new THREE.Vector3(0, 0, .083)), new THREE.Quaternion(), tempScale.set(1, 1, 1)); kneePads.setMatrixAt(i, matrix);
      boots[i].position.copy(ankle);
      footTilt.setFromUnitVectors(UP, footNormal);
      toeTilt.setFromAxisAngle(xAxis, p.grounded ? swing * .23 * walk : i ? -.18 : .18);
      boots[i].quaternion.copy(footTilt).multiply(toeTilt);
      const shoulder = upperPoint(side * .245, 1.34, .008);
      let elbow, hand;
      if (p.grounded) {
        const armSwing = -Math.cos(phase) * .17 * walk;
        elbow = upperPoint(side * (.31 + load * .05), 1.09, armSwing + load * .14);
        hand = upperPoint(side * (.30 + load * .06), .96 + load * .06 + walk * .06, armSwing + .17 + load * .13);
      } else {
        // A lead hand and a balancing elbow keep the jump directional. A rigid
        // symmetrical T pose had made the runner read as a suspended mannequin.
        elbow = upperPoint(side * .36, i ? 1.13 : 1.25, i ? -.08 : .14);
        hand = upperPoint(side * .40, i ? 1.11 : 1.35, i ? .25 : .34);
      }
      segment(4 + i * 2, shoulder, elbow, .079); segment(5 + i * 2, elbow, hand, .062);
      segment(i * 2, shoulder, elbow, .099, sleeves);
      segment(i * 2 + 1, elbow, elbow.clone().lerp(hand, .80), .078, sleeves);
      segment(i, elbow.clone().lerp(hand, .55), elbow.clone().lerp(hand, .65), .080, cuffs);
      joint(2 + i, elbow, .081); joint(4 + i, hip, .108);
      hands[i].position.copy(hand); hands[i].quaternion.setFromUnitVectors(UP, hand.clone().sub(elbow).normalize());
    }
    for (const m of [limbs, joints, sleeves, cuffs, kneePads]) m.instanceMatrix.needsUpdate = true;
    helmet.rotation.z = Math.sin(gait) * walk * .012;
  }
  return { root, update, dispose() { geometries.forEach(g => g.dispose()); ownedMaterials.forEach(m => m.dispose()); weave.dispose(); } };
}

function makeSky(scene) {
  // The sun sits at the end of the shift, giving orange coating a warm edge and
  // cool rolled steel a broad reflected sky. This is illumination, not a grade.
  const sunDirection = new THREE.Vector3(.38, .34, .86).normalize();
  const geometry = new THREE.SphereGeometry(800, 36, 20);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { sunDirection: { value: sunDirection }, topColor: { value: new THREE.Color('#6e98b0') },
      horizonColor: { value: new THREE.Color('#c4d0d0') } },
    vertexShader: 'varying vec3 vDirection; void main(){ vDirection=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `
      uniform vec3 sunDirection; uniform vec3 topColor; uniform vec3 horizonColor;
      varying vec3 vDirection;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(vDirection); float h=max(0.0,d.y);
        float s=max(0.0,dot(d,sunDirection));
        vec3 color=mix(horizonColor,topColor,pow(h,.37));
        color+=vec3(.25,.12,.035)*pow(s,10.0);
        // Two quiet cloud scales are fixed in the sky, no particles, scrolling
        // noise or post-process blur. Clear silhouettes still own the horizon.
        vec2 cp=d.xz/(h+.18)*vec2(2.4,5.0)+vec2(8.1,3.7);
        float cloud=noise(cp)*.68+noise(cp*2.08)*.32;
        cloud=smoothstep(.57,.78,cloud)*smoothstep(.015,.18,h)*(1.0-smoothstep(.55,.92,h));
        color=mix(color,vec3(.77,.77,.68)+vec3(.12,.075,.035)*pow(s,4.0),cloud*.21);
        color+=vec3(1.05,.69,.31)*smoothstep(.99950,.99984,s);
        gl_FragColor=vec4(color,1.0);
        #include <colorspace_fragment>
      }`,
    toneMapped: false
  });
  const sky = new THREE.Mesh(geometry, material); sky.frustumCulled = false; scene.add(sky);
  return { sky, sunDirection, dispose() { geometry.dispose(); material.dispose(); } };
}

export async function createRenderer(canvas, level, options = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  const gl=renderer.getContext(),hardware={};
  try{
    hardware.vendor=gl.getParameter(gl.VENDOR);hardware.renderer=gl.getParameter(gl.RENDERER);
    hardware.version=gl.getParameter(gl.VERSION);hardware.shadingLanguage=gl.getParameter(gl.SHADING_LANGUAGE_VERSION);
    const debugInfo=gl.getExtension('WEBGL_debug_renderer_info');
    if(debugInfo){hardware.unmaskedVendor=gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL);hardware.unmaskedRenderer=gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);}
  }catch{hardware.detailsUnavailable=true;}
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#c4d0d0');
  scene.fog = new THREE.FogExp2('#bfcbd0', .0031);
  const camera = new THREE.PerspectiveCamera(59, 1, .10, 1100);
  const materials = makeMaterials(level.palette || {}), occluders = [];
  const sky = makeSky(scene);
  const environmentScene=new THREE.Scene();environmentScene.add(sky.sky.clone());
  const pmrem=new THREE.PMREMGenerator(renderer);
  const environment=pmrem.fromScene(environmentScene,.04,.1,1100);pmrem.dispose();
  scene.environment=environment.texture;scene.environmentIntensity=.48;
  const hemi = new THREE.HemisphereLight('#a2c6de', '#6e7269', .68); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe0b9', 5.0);
  sun.position.copy(sky.sunDirection).multiplyScalar(100);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -39;
  sun.shadow.camera.right = sun.shadow.camera.top = 39;
  sun.shadow.camera.near = 8; sun.shadow.camera.far = 220;
  sun.shadow.bias = -.00022; sun.shadow.normalBias = .035;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight('#9bbddd', .45); fill.position.set(-20, 25, -60); scene.add(fill);
  const world = buildWorld(scene, level, materials, occluders);
  const springs = makeSprings(scene, level, materials, occluders,world.calibration);
  const runner = makeRunner(scene, materials, level);
  const shadowTexture = canvasTexture(128, (ctx, n) => {
    const gradient = ctx.createRadialGradient(n/2,n/2,3,n/2,n/2,n/2);
    gradient.addColorStop(0,'rgba(13,24,28,.55)'); gradient.addColorStop(.45,'rgba(13,24,28,.24)'); gradient.addColorStop(1,'rgba(13,24,28,0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,n,n);
  }, false);
  const shadowMaterial = new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), shadowMaterial); contactShadow.rotation.x = -Math.PI/2; scene.add(contactShadow);
  const surfaceById = new Map(level.surfaces.map(surface => [surface.id, surface]));
  const ray = new THREE.Ray(), intersection = new THREE.Vector3(), desiredCamera = new THREE.Vector3();
  const followTarget = new THREE.Vector3(), desiredTarget = new THREE.Vector3();
  const cameraDirection = new THREE.Vector3(), shadowCenter = new THREE.Vector3();
  const contactNormal = new THREE.Vector3(), planeNormal = new THREE.Vector3(0, 0, 1);
  const clock = { time: 0 };
  let yaw = level.spawn.heading || 0, pitch = .43, quality = 'balanced', reducedMotion = !!options.reducedMotion;
  let initialized = false, disposed = false, lastPhase = null, lastJourney = 'out', shake = 0, viewportWidth=1, viewportHeight=1;
  let manualLookAge = 100, cameraDistance = 10.6, lastPlayerPosition = new THREE.Vector3();
  let lastRenderMs=0,lastViewMs=0;
  const renderSelfTimes=[],viewSelfTimes=[];
  const timingSummary=samples=>{
    const sorted=samples.slice().sort((a,b)=>a-b);
    return {samples:sorted.length,median:sorted[Math.floor(sorted.length*.5)]||0,p95:sorted[Math.floor(sorted.length*.95)]||0,max:sorted.at(-1)||0};
  };
  const goalHeading = state => {
    const goal = surfaceById.get(state.targetSurfaceId);
    if (!goal) return state.journey === 'back' ? Math.PI : (level.spawn.heading || 0);
    const point = surfacePoint(goal, state.beams[goal.id], .45, 0);
    return Math.atan2(point.x - state.player.x, point.z - state.player.z);
  };
  const onContextLost = event => { event.preventDefault(); canvas.dispatchEvent(new CustomEvent('backswing-context-lost', { bubbles: true })); };
  const onContextRestored = () => canvas.dispatchEvent(new CustomEvent('backswing-context-restored', { bubbles: true }));
  canvas.addEventListener('webglcontextlost', onContextLost); canvas.addEventListener('webglcontextrestored', onContextRestored);

  function resize() {
    viewportWidth = Math.max(1, canvas.clientWidth || canvas.parentElement?.clientWidth || window.innerWidth);
    viewportHeight = Math.max(1, canvas.clientHeight || canvas.parentElement?.clientHeight || window.innerHeight);
    const ratioCap = quality === 'high' ? 1.75 : quality === 'balanced' ? 1.35 : 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ratioCap));
    renderer.setSize(viewportWidth, viewportHeight, false); camera.aspect = viewportWidth / viewportHeight; camera.updateProjectionMatrix();
  }
  function setQuality(value) {
    quality = ['high','balanced','low'].includes(value) ? value : 'balanced';
    renderer.shadowMap.enabled = quality !== 'low';
    const mapSize = quality === 'high' ? 2048 : 1024;
    if (sun.shadow.mapSize.x !== mapSize) {
      sun.shadow.mapSize.set(mapSize, mapSize); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    scene.fog.density = quality === 'low' ? .0035 : .0031;
    resize();
  }
  function render(state, dt, cameraInput = {}, events = []) {
    if (disposed || !state?.player) return;
    const viewStart=performance.now();
    dt = clamp(Number.isFinite(dt) ? dt : 1/60, .001, .05); clock.time += dt;
    const p = state.player, speed = Math.hypot(p.vx || 0,p.vz || 0), ready = state.phase === 'ready';
    springs.update(state); runner.update(state, dt, events);
    manualLookAge += dt;
    if (cameraInput.yaw || cameraInput.pitch) {
      yaw -= cameraInput.yaw || 0; pitch = clamp(pitch + (cameraInput.pitch || 0), .12, 1.07); manualLookAge = 0;
    }
    if (cameraInput.reset) { yaw = goalHeading(state); pitch = .43; }
    if (lastPhase === 'ready' && !ready) { yaw = level.spawn.heading || 0; pitch = .43; }
    if (state.journey !== lastJourney && state.journey === 'back' && manualLookAge > .7) yaw = goalHeading(state);
    if (ready) yaw = (level.spawn.heading || 0) + .30 + (reducedMotion ? 0 : Math.sin(clock.time * .13) * .012);
    lastPhase = state.phase; lastJourney = state.journey;
    const portrait = camera.aspect < .85;
    const airborne = !p.grounded;
    const lookAhead = ready ? 6.0 : 1.35 + Math.min(speed * .09, 1.1);
    desiredTarget.set(p.x + Math.sin(yaw) * lookAhead, p.y + (ready ? 1.65 : 1.03), p.z + Math.cos(yaw) * lookAhead);
    const teleported = lastPlayerPosition.distanceToSquared(new THREE.Vector3(p.x,p.y,p.z)) > 600 || events.some(e => e.type === 'recover');
    if (!initialized || teleported) followTarget.copy(desiredTarget);
    else followTarget.lerp(desiredTarget, 1 - Math.exp(-dt * (airborne ? 11 : 16)));
    const desiredDistance = ready ? 21 : (portrait ? 12.4 : 10.6) + (reducedMotion ? 0 : Math.min(speed *.055,1.0));
    cameraDistance = damp(cameraDistance, desiredDistance, ready ? 2 : 5, dt);
    const actualPitch = ready ? .24 : pitch + (airborne && !reducedMotion ? .045 : 0);
    cameraDirection.set(-Math.sin(yaw) * Math.cos(actualPitch), Math.sin(actualPitch), -Math.cos(yaw) * Math.cos(actualPitch));
    let allowedDistance = cameraDistance;
    ray.origin.copy(followTarget); ray.direction.copy(cameraDirection);
    for (const box of occluders) {
      if (box.containsPoint(followTarget)) continue;
      const hit = ray.intersectBox(box, intersection);
      if (hit) { const distance = hit.distanceTo(followTarget) - .28; if (distance > .55) allowedDistance = Math.min(allowedDistance, distance); }
    }
    for (const record of springs.records) {
      let previousHeight = null;
      for (let distance = .6; distance < allowedDistance; distance += .65) {
        intersection.copy(followTarget).addScaledVector(cameraDirection, distance);
        const sample = sampleSurface(record.surface, state.beams[record.surface.id], intersection.x, intersection.z);
        if (!sample.inside) { previousHeight = null; continue; }
        const height = intersection.y - sample.height;
        if ((height < .20 && height > -.75) || (previousHeight !== null && previousHeight >= .20 && height < .20)) {
          allowedDistance = Math.max(.6, distance -.45); break;
        }
        previousHeight = height;
      }
    }
    allowedDistance = Math.max(1.8, allowedDistance);
    desiredCamera.copy(followTarget).addScaledVector(cameraDirection, allowedDistance);
    desiredCamera.y = Math.max(world.floorY + .8, desiredCamera.y);
    for (const event of events) if (event.type === 'land' && !reducedMotion) shake = Math.max(shake, .045 * (event.intensity || .5));
    shake = damp(shake, 0, 18, dt); desiredCamera.y += shake;
    if (!initialized || teleported) camera.position.copy(desiredCamera);
    else camera.position.lerp(desiredCamera, 1 - Math.exp(-dt * (allowedDistance < cameraDistance - .2 ? 26 : 10)));
    camera.lookAt(followTarget);
    const targetFov = (portrait ? 67 : 59) + (reducedMotion || ready ? 0 : Math.min(speed * .13, 2.5));
    if (Math.abs(camera.fov - targetFov) > .015) { camera.fov = damp(camera.fov, targetFov, 4, dt); camera.updateProjectionMatrix(); }
    // Shadow texels follow the useful part of this 300m yard, not an empty far bay.
    shadowCenter.set(Math.round(p.x / 3) * 3, Math.round(p.y / 3) * 3, Math.round((p.z + Math.cos(yaw) * 12) / 3) * 3);
    sun.target.position.copy(shadowCenter); sun.position.copy(shadowCenter).addScaledVector(sky.sunDirection,100);
    let groundHeight = world.floorY; contactNormal.copy(UP);
    for (const surface of level.surfaces) {
      const sample = sampleSurface(surface,state.beams[surface.id],p.x,p.z);
      if (sample.inside && sample.height <= p.y + .15 && sample.height > groundHeight) {
        groundHeight = sample.height; contactNormal.set(sample.normal.x, sample.normal.y, sample.normal.z);
      }
    }
    const gap = Math.max(0,p.y-groundHeight);
    contactShadow.position.set(p.x,groundHeight+.025,p.z); contactShadow.scale.setScalar(1+Math.min(gap*.09,.9));
    contactShadow.quaternion.setFromUnitVectors(planeNormal, contactNormal);
    shadowMaterial.opacity = .60/(1+gap*.21);
    sky.sky.position.copy(camera.position);
    const renderStart=performance.now();renderer.render(scene,camera);lastRenderMs=performance.now()-renderStart;
    renderSelfTimes.push(lastRenderMs);if(renderSelfTimes.length>360)renderSelfTimes.shift();
    initialized=true;lastPlayerPosition.set(p.x,p.y,p.z);
    lastViewMs=performance.now()-viewStart;viewSelfTimes.push(lastViewMs);if(viewSelfTimes.length>360)viewSelfTimes.shift();
  }
  setQuality(options.quality || 'balanced');
  return {
    render,
    resize,
    setQuality,
    setReducedMotion(value) { reducedMotion = !!value; },
    getCameraYaw() { return yaw; },
    getDiagnostics() { return { drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
      width: viewportWidth,height: viewportHeight,pixelRatio: renderer.getPixelRatio(),quality,
      geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,
      camera:{x:camera.position.x,y:camera.position.y,z:camera.position.z,yaw,pitch}, springCount:springs.records.length,
      calibration:springs.calibrationDiagnostics(),
      lastRenderMs,lastViewMs,renderSelfMs:timingSummary(renderSelfTimes),viewSelfMs:timingSummary(viewSelfTimes),
      timingMeaning:'CPU wall time around renderer.render submission; not a completed GPU timer',hardware:{...hardware} }; },
    dispose() {
      if(disposed)return;disposed=true;
      canvas.removeEventListener('webglcontextlost',onContextLost);canvas.removeEventListener('webglcontextrestored',onContextRestored);
      springs.dispose();runner.dispose();world.batches.dispose();sky.dispose();
      for(const sign of world.signs){sign.mesh.geometry.dispose();sign.material.dispose();sign.texture.dispose();}
      for(const item of world.calibration){item.scalePlate.geometry.dispose();item.scalePlate.material.dispose();item.scalePlate.texture.dispose();}
      contactShadow.geometry.dispose();shadowMaterial.dispose();shadowTexture.dispose();
      for(const material of Object.values(materials))if(material?.isMaterial)material.dispose();
      materials.textures.forEach(texture=>texture.dispose());environment.dispose();renderer.dispose();
    }
  };
}
