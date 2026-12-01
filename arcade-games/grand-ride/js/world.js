import * as THREE from '../vendor/three.module.js';
import { heightAt, nearestRoute, routeSamples, gates } from './terrain.js';

// Architecture is merged by material: a whole colonnade costs a handful of draws.
// Coordinates share the same sampled surface as the rider; the ribbons never
// pretend to be a different, flatter road than the one under the wheels.
const TAU = Math.PI * 2;
const Y = new THREE.Vector3(0, 1, 0);
const temp = new THREE.Object3D();
const normalMatrix = new THREE.Matrix3();
const point = new THREE.Vector3();
const normal = new THREE.Vector3();
const palette = {
  cream: 0xf0d8ae, ivory: 0xffedcd, stone: 0xe4c295,
  red: 0x9f294c, darkRed: 0x571c3f, pink: 0xe17580,
  cobalt: 0x214c68, teal: 0x337a7c, mint: 0x91d6bc,
  gold: 0xdb9e43, brass: 0xaa713c, charcoal: 0x243541,
  green: 0x527a57, lightGreen: 0x90a66a,
};

class Batch {
  constructor(parent) { this.parent = parent; this.records = new Map(); }
  add(geometry, material, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1]) {
    temp.position.set(...position); temp.rotation.set(...rotation); temp.scale.set(...scale);
    temp.updateMatrix();
    this.addMatrix(geometry, material, temp.matrix);
  }
  addMatrix(geometry, material, matrix) {
    let record = this.records.get(material);
    if (!record) { record = { p: [], n: [] }; this.records.set(material, record); }
    const pos = geometry.attributes.position, nor = geometry.attributes.normal;
    const index = geometry.index;
    const count = index ? index.count : pos.count;
    normalMatrix.getNormalMatrix(matrix);
    for (let i = 0; i < count; i++) {
      const j = index ? index.getX(i) : i;
      point.fromBufferAttribute(pos, j).applyMatrix4(matrix);
      normal.fromBufferAttribute(nor, j).applyMatrix3(normalMatrix).normalize();
      record.p.push(point.x, point.y, point.z);
      record.n.push(normal.x, normal.y, normal.z);
    }
  }
  finish() {
    const result = [];
    for (const [material, record] of this.records) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(record.p, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(record.n, 3));
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true; mesh.receiveShadow = true;
      this.parent.add(mesh); result.push(mesh);
    }
    this.records.clear();
    return result;
  }
}

function beam(batch, geometry, material, a, b, width, depth = width) {
  const av = new THREE.Vector3(...a), bv = new THREE.Vector3(...b);
  const direction = bv.clone().sub(av);
  temp.position.copy(av).add(bv).multiplyScalar(.5);
  temp.quaternion.setFromUnitVectors(Y, direction.clone().normalize());
  temp.scale.set(width, direction.length(), depth); temp.updateMatrix();
  batch.addMatrix(geometry, material, temp.matrix);
}

function tubeFromPoints(points, radius = .15, segments = 4) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), Math.max(8, points.length * 3), radius, segments, false);
}

function makeLabel(text, color = '#f8e6bc', bg = '#72273f', width = 1024, height = 192) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const c = canvas.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, width, height);
  c.strokeStyle = color; c.lineWidth = 5; c.strokeRect(14, 14, width - 28, height - 28);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color;
  c.font = `700 ${Math.floor(height * .5)}px Georgia, serif`;
  c.fillText(text, width / 2, height / 2 + 3, width - 65);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function terrainMesh(material) {
  const nx = 120, nz = 154, positions = [], colors = [], indices = [];
  const color = new THREE.Color();
  for (let iz = 0; iz <= nz; iz++) {
    const z = -115 + 230 * iz / nz;
    for (let ix = 0; ix <= nx; ix++) {
      const x = -90 + 180 * ix / nx;
      positions.push(x, heightAt(x, z), z);
      // Large paving slabs, with restrained tonal variation instead of noise.
      const tile = ((Math.floor((x + 90) / 7) + Math.floor((z + 115) / 7)) & 1);
      color.setHex(tile ? 0xd5bd99 : 0xdec7a3);
      const edge = Math.min(1, Math.max(0, (Math.max(Math.abs(x) / 90, Math.abs(z) / 115) - .78) * 4));
      color.lerp(new THREE.Color(0xa5ab7b), edge * .4);
      colors.push(color.r, color.g, color.b);
      if (ix < nx && iz < nz) {
        const a = iz * (nx + 1) + ix, b = a + nx + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(indices); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material); mesh.receiveShadow = true;
  return mesh;
}

/** A continuous landscaped horizon beyond the playable enclosure. */
function landscapeApron(material) {
  const positions = [], indices = [], count = 64, span = 700;
  const hills = [[-160,-45,68,110,18],[168,-105,90,75,24],[35,-205,130,66,21],[-145,185,95,75,15],[175,160,100,100,17]];
  for (let iz = 0; iz <= count; iz++) for (let ix = 0; ix <= count; ix++) {
    const x = -span / 2 + span * ix / count, z = -span / 2 + span * iz / count;
    const outside = Math.max(Math.abs(x) - 94, Math.abs(z) - 119);
    const t = Math.max(0, Math.min(1, outside / 40));
    const fade = t * t * (3 - 2 * t);
    let height = 0;
    for (const [hx,hz,rx,rz,h] of hills) height += h * Math.exp(-(((x-hx)/rx)**2 + ((z-hz)/rz)**2));
    positions.push(x, -.16 + height * fade, z);
    if (ix < count && iz < count) {
      const a = iz * (count + 1) + ix, b = a + count + 1;
      indices.push(a,b,a+1,a+1,b,b+1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material); mesh.receiveShadow = true;
  mesh.name = 'Landscaped park horizon'; return mesh;
}

function routeRibbon(samples, left, right, material, elevation = .035) {
  const positions = [], indices = [];
  const widthSegments = Math.max(1, Math.ceil(Math.abs(right - left) / 1.8));
  const count = samples.length;
  for (let i = 0; i <= count; i++) {
    const a = samples[(i - 1 + count) % count], b = samples[(i + 1) % count];
    const p = samples[i % count];
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1;
    const sx = -dz / len, sz = dx / len;
    for (let j = 0; j <= widthSegments; j++) {
      const d = left + (right - left) * j / widthSegments;
      const x = p.x + sx * d, z = p.z + sz * d;
      positions.push(x, heightAt(x, z) + elevation, z);
      if (i < count && j < widthSegments) {
        const k = i * (widthSegments + 1) + j;
        const l = k + widthSegments + 1;
        indices.push(k, k + 1, l, k + 1, l + 1, l);
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material); mesh.receiveShadow = true;
  return mesh;
}

function canopyWedge(radius, lowY, highY, angle, span) {
  const vertices = [], indices = [];
  const rings = [{ r: 0, y: highY }, { r: radius * .28, y: highY - 1.3 }, { r: radius * .79, y: lowY + .7 }, { r: radius, y: lowY }];
  for (const ring of rings) {
    for (let s = 0; s <= 4; s++) {
      const t = angle + span * s / 4;
      vertices.push(Math.sin(t) * ring.r, ring.y, Math.cos(t) * ring.r);
    }
  }
  for (let r = 0; r < rings.length - 1; r++) for (let s = 0; s < 4; s++) {
    const a = r * 5 + s, b = a + 5;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices); geo.computeVertexNormals(); return geo;
}

function makeArrow() {
  const shape = new THREE.Shape();
  shape.moveTo(-.52, -1.4); shape.lineTo(.52, -1.4); shape.lineTo(.52, .25);
  shape.lineTo(1.3, .25); shape.lineTo(0, 1.9); shape.lineTo(-1.3, .25); shape.lineTo(-.52, .25); shape.closePath();
  const geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2); return geo;
}

export function createWorld(scene) {
  const group = new THREE.Group(); group.name = 'Grand Ride amusement park'; scene.add(group);
  // Small circle proxies make off-course impacts forgiving. The guard preserves
  // the full 14m road plus shoulder; roofs and high ride structures get no proxy.
  const colliders = [];
  function solid(x, z, radius, kind) {
    if (nearestRoute(x, z).distance > radius + 7.8) colliders.push({ x, z, radius, kind });
  }
  function solidBox(x, z, width, depth, kind) {
    const radius = Math.min(width, depth) * .48;
    const span = Math.max(width, depth) - radius * 2;
    const count = Math.max(1, Math.ceil(span / Math.max(radius, .3)) + 1);
    for (let i = 0; i < count; i++) {
      const offset = count === 1 ? 0 : -span / 2 + span * i / (count - 1);
      solid(x + (width > depth ? offset : 0), z + (depth >= width ? offset : 0), radius, kind);
    }
  }
  const gradient = new THREE.DataTexture(new Uint8Array([95, 155, 218, 255]), 4, 1, THREE.RedFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter; gradient.needsUpdate = true;
  const mats = {};
  for (const [name, color] of Object.entries(palette)) mats[name] = new THREE.MeshToonMaterial({ color, gradientMap: gradient });
  mats.ivory.side = THREE.DoubleSide; mats.red.side = THREE.DoubleSide;
  const terrainMaterial = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: gradient });
  const roadMaterial = new THREE.MeshToonMaterial({ color: 0xece2c9, gradientMap: gradient, side: THREE.DoubleSide });
  const curbMaterial = new THREE.MeshToonMaterial({ color: 0xb34756, gradientMap: gradient, side: THREE.DoubleSide });
  const lineMaterial = new THREE.MeshToonMaterial({ color: 0xe4b763, gradientMap: gradient, side: THREE.DoubleSide });
  group.add(landscapeApron(new THREE.MeshToonMaterial({ color: 0x9eaa79, gradientMap: gradient })));
  group.add(terrainMesh(terrainMaterial));
  group.add(routeRibbon(routeSamples, -7, 7, roadMaterial));
  group.add(routeRibbon(routeSamples, -7.5, -6.9, curbMaterial, .06));
  group.add(routeRibbon(routeSamples, 6.9, 7.5, curbMaterial, .06));
  group.add(routeRibbon(routeSamples, -6.85, -6.65, lineMaterial, .07));
  group.add(routeRibbon(routeSamples, 6.65, 6.85, lineMaterial, .07));

  const staticBatch = new Batch(group);
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 10);
  const orb = new THREE.SphereGeometry(1, 10, 7);
  const cone = new THREE.ConeGeometry(1, 1, 12);
  const ring = new THREE.TorusGeometry(1, .055, 5, 32);
  const arrow = makeArrow();
  // The road itself communicates direction without a floating UI corridor.
  for (let i = 10; i < routeSamples.length; i += 31) {
    const p = routeSamples[i];
    staticBatch.add(arrow, mats.gold, [p.x, heightAt(p.x, p.z) + .10, p.z], [0, p.yaw, 0]);
  }

  // The vaulted promenade. Its roof is an open filigree, keeping the third
  // person camera usable while still reading as a magnificent interior.
  for (const z of [34, 46, 58, 70]) {
    for (const x of [-17.8, 17.8]) {
      const y = heightAt(x, z);
      if (nearestRoute(x, z).distance > 8.5) {
        solid(x, z, 1.2, 'column');
        staticBatch.add(cube, mats.stone, [x, y + .3, z], [0, 0, 0], [2.4, .6, 2.4]);
        staticBatch.add(cylinder, mats.ivory, [x, y + 4.4, z], [0, 0, 0], [.72, 7.9, .72]);
        staticBatch.add(cylinder, mats.gold, [x, y + 1, z], [0, 0, 0], [.85, .22, .85]);
        staticBatch.add(cylinder, mats.gold, [x, y + 7.8, z], [0, 0, 0], [.88, .28, .88]);
        staticBatch.add(cube, mats.cream, [x, y + 8.3, z], [0, 0, 0], [2.1, .6, 2.1]);
      }
    }
    const arch = [];
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI * i / 24;
      arch.push(new THREE.Vector3(17.8 * Math.cos(a), 8.6 + 11 * Math.sin(a), z));
    }
    staticBatch.add(tubeFromPoints(arch, .22, 6), mats.cobalt);
    const innerArch = arch.map(p => new THREE.Vector3(p.x * .95, p.y - .55, p.z));
    staticBatch.add(tubeFromPoints(innerArch, .10, 5), mats.gold);
    for (let i = 2; i < 24; i += 3) {
      const p = arch[i];
      staticBatch.add(orb, mats.gold, [p.x, p.y, z], [0, 0, 0], [.35, .35, .35]);
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 20.5;
    staticBatch.add(cube, mats.cream, [x, 5.1, 52], [0, 0, 0], [3.7, .6, 44]);
    staticBatch.add(cube, mats.red, [x, 5.7, 52], [0, 0, 0], [3.9, .16, 44.4]);
    for (const z of [36, 46, 56, 66]) {
      solidBox(side * 24, z, 2.8, 9.6, 'storefront');
      staticBatch.add(cube, mats.cream, [side * 24, 3.2, z], [0, 0, 0], [2.8, 6.4, 9.6]);
      staticBatch.add(cube, mats.darkRed, [side * 22.53, 2.9, z], [0, 0, 0], [.12, 4.2, 6.8]);
      staticBatch.add(cube, mats.gold, [side * 22.4, .7, z], [0, 0, 0], [.2, .13, 7.2]);
      for (const zz of [-2.3, 0, 2.3]) staticBatch.add(cube, mats.gold, [side * 22.38, 2.8, z + zz], [0, 0, 0], [.19, 4.0, .1]);
      staticBatch.add(cube, mats.red, [side * 21.7, 4.4, z], [0, 0, side * -.12], [2.6, .25, 7.8]);
      for (let zz = z - 4; zz <= z + 4; zz += 1.6) {
        staticBatch.add(cylinder, mats.gold, [side * 18.85, 6.0, zz], [0, 0, 0], [.07, 1.2, .07]);
      }
    }
    beam(staticBatch, cube, mats.gold, [side * 18.85, 6.6, 30], [side * 18.85, 6.6, 74], .13);
    beam(staticBatch, cube, mats.cobalt, [side * 17.8, 8.7, 30], [side * 17.8, 8.7, 74], .35);
  }
  for (const a of [.32, .65, 1, 1.32, 1.64, 1.96, 2.3, 2.64, 2.96]) {
    const x = Math.cos(a) * 17.8, y = 8.6 + Math.sin(a) * 11;
    beam(staticBatch, cube, mats.cobalt, [x, y, 34], [x, y, 70], .11);
  }
  const welcome = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 2.25), makeLabel('GRAND RIDE'));
  welcome.position.set(0, 12.4, 70.04); group.add(welcome);
  // Hang the title above the riding camera's forward view, not across its HUD.
  for (const x of [-4.4,4.4]) beam(staticBatch, cylinder, mats.gold, [x,13.5,70], [x,19.25,70], .075);
  // Entry pedestals and a large, legible finish strip.
  for (const x of [-11, 11]) {
    solid(x, 81, 1.1, 'pedestal');
    staticBatch.add(cylinder, mats.cream, [x, .65, 81], [0, 0, 0], [1.1, 1.3, 1.1]);
    staticBatch.add(cylinder, mats.red, [x, 2.4, 81], [0, 0, 0], [.4, 2.6, .4]);
    staticBatch.add(orb, mats.gold, [x, 3.9, 81], [0, 0, 0], [.7, .7, .7]);
  }

  // Carousel: striped sculpted canopy, turned columns and a slow ring of horses.
  const cx = 0, cz = -35;
  solid(cx, cz, 13.5, 'carousel');
  for (const [r, y, h, mat] of [[13.5, .17, .34, mats.red], [12.8, .47, .28, mats.gold], [12.3, .78, .34, mats.cream]]) {
    staticBatch.add(cylinder, mat, [cx, y, cz], [0, 0, 0], [r, h, r]);
  }
  staticBatch.add(cylinder, mats.cream, [cx, 5.2, cz], [0, 0, 0], [2.1, 8.5, 2.1]);
  staticBatch.add(cylinder, mats.red, [cx, 4.2, cz], [0, 0, 0], [2.17, 4.3, 2.17]);
  for (let i = 0; i < 20; i++) {
    staticBatch.add(canopyWedge(12.9, 8.5, 13.5, i * TAU / 20, TAU / 20), i % 2 ? mats.ivory : mats.red, [cx, 0, cz]);
    const a = TAU * i / 20;
    staticBatch.add(orb, mats.gold, [cx + Math.sin(a) * 12.6, 8.6, cz + Math.cos(a) * 12.6], [0, 0, 0], [.23, .23, .23]);
    staticBatch.add(cone, mats.red, [cx + Math.sin(a) * 12.7, 8, cz + Math.cos(a) * 12.7], [Math.PI, 0, 0], [.65, 1.1, .65]);
  }
  staticBatch.add(cone, mats.gold, [cx, 14.1, cz], [0, 0, 0], [.45, 1.4, .45]);
  const carousel = new THREE.Group(); carousel.position.set(cx, 0, cz); group.add(carousel);
  const carouselBatch = new Batch(carousel);
  for (let i = 0; i < 12; i++) {
    const a = TAU * i / 12, x = Math.sin(a) * 8.5, z = Math.cos(a) * 8.5;
    carouselBatch.add(cylinder, mats.gold, [x, 4.5, z], [0, 0, 0], [.10, 7.7, .10]);
    const horse = new THREE.Group(); horse.position.set(x, 2.7 + (i % 2) * .5, z); horse.rotation.y = a + Math.PI / 2; horse.updateMatrix();
    const horsePart = (geometry, material, pos, scale, rot = [0, 0, 0]) => {
      temp.position.set(...pos); temp.rotation.set(...rot); temp.scale.set(...scale); temp.updateMatrix();
      carouselBatch.addMatrix(geometry, material, horse.matrix.clone().multiply(temp.matrix));
    };
    const color = i % 3 === 0 ? mats.pink : i % 3 === 1 ? mats.ivory : mats.teal;
    horsePart(orb, color, [0, 0, 0], [.55, .65, 1.12]);
    horsePart(orb, color, [0, .8, -.70], [.35, .9, .38], [-.45, 0, 0]);
    horsePart(orb, color, [0, 1.45, -.98], [.35, .35, .55]);
    horsePart(orb, mats.darkRed, [0, 1.48, -.68], [.24, .28, .5]);
    horsePart(orb, mats.red, [0, .52, .1], [.58, .18, .55]);
    for (const sx of [-1, 1]) for (const zz of [-.6, .65]) {
      horsePart(cylinder, color, [sx * .38, -.7, zz], [.13, 1.15, .13], [zz < 0 ? -.45 : .35, 0, sx * .1]);
      horsePart(orb, mats.gold, [sx * .38, -1.2, zz + .15], [.18, .18, .27]);
    }
    horsePart(cone, mats.darkRed, [0, -.1, 1.15], [.24, 1.2, .24], [-.9, 0, 0]);
    for (const sx of [-1, 1]) horsePart(cone, color, [sx * .22, 1.9, -.85], [.13, .45, .13]);
  }
  carouselBatch.finish();

  // An operating Ferris wheel makes the view alive without a particle storm.
  const wx = 74, wz = -68, wy = 26.5, wr = 22;
  solid(wx, wz, 11.5, 'ferris-base');
  for (const side of [-1, 1]) {
    beam(staticBatch, cube, mats.cobalt, [wx - 10, 0, wz + side * 5], [wx, wy, wz + side * 1.3], .9);
    beam(staticBatch, cube, mats.cobalt, [wx + 10, 0, wz + side * 5], [wx, wy, wz + side * 1.3], .9);
    beam(staticBatch, cube, mats.gold, [wx - 6, 9, wz + side * 4], [wx + 6, 9, wz + side * 4], .3);
  }
  staticBatch.add(cylinder, mats.red, [wx, 1, wz], [0, 0, 0], [12, 2, 8]);
  const ferris = new THREE.Group(); ferris.position.set(wx, wy, wz); group.add(ferris);
  const wheelBatch = new Batch(ferris);
  const rim = new THREE.TorusGeometry(wr, .28, 6, 96);
  for (const z of [-1.4, 1.4]) {
    wheelBatch.add(rim, mats.cream, [0, 0, z]);
    for (let i = 0; i < 16; i++) {
      const a = i * TAU / 16;
      beam(wheelBatch, cube, i % 2 ? mats.gold : mats.cobalt, [0, 0, z], [Math.sin(a) * wr, Math.cos(a) * wr, z], .14);
    }
  }
  wheelBatch.add(cylinder, mats.gold, [0, 0, 0], [Math.PI / 2, 0, 0], [2.2, 4.6, 2.2]);
  wheelBatch.finish();
  const cabinCount = 16;
  const cabinBase = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.35, 1.13, 1.3, 6), mats.red, cabinCount);
  const cabinRoof = new THREE.InstancedMesh(new THREE.ConeGeometry(1.65, .9, 6), mats.cream, cabinCount);
  const cabinWindows = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.22, 1.22, 1.45, 6, 1, true), mats.teal, cabinCount);
  for (const mesh of [cabinBase, cabinRoof, cabinWindows]) { mesh.castShadow = true; group.add(mesh); }
  function updateCabins(time) {
    const angle = time * .045;
    ferris.rotation.z = angle;
    for (let i = 0; i < cabinCount; i++) {
      const a = i * TAU / cabinCount - angle;
      const x = wx + Math.sin(a) * wr, y = wy + Math.cos(a) * wr - 1.8;
      for (const [mesh, dy] of [[cabinBase, 0], [cabinWindows, 1.1], [cabinRoof, 2.2]]) {
        temp.position.set(x, y + dy, wz); temp.rotation.set(0, 0, 0); temp.scale.set(1, 1, 1); temp.updateMatrix();
        mesh.setMatrixAt(i, temp.matrix);
      }
    }
    for (const mesh of [cabinBase, cabinRoof, cabinWindows]) mesh.instanceMatrix.needsUpdate = true;
  }
  updateCabins(0);

  // A steel coaster describes the skyline, supported all the way to the ground.
  const coasterCurve = new THREE.CatmullRomCurve3([
    [-70, 12, 80], [-77, 19, 30], [-75, 29, -40], [-55, 13, -100],
    [0, 20, -108], [58, 32, -98], [82, 18, -30], [77, 14, 45], [65, 25, 95], [0, 15, 105],
  ].map(p => new THREE.Vector3(...p)), true, 'centripetal');
  const railPointsL = [], railPointsR = [];
  for (let i = 0; i <= 260; i++) {
    const t = i / 260, p = coasterCurve.getPoint(t), tangent = coasterCurve.getTangent(t);
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    railPointsL.push(p.clone().addScaledVector(side, .95)); railPointsR.push(p.clone().addScaledVector(side, -.95));
    if (i % 4 === 0) beam(staticBatch, cube, mats.gold, railPointsL[i].toArray(), railPointsR[i].toArray(), .15);
    if (i % 15 === 0) {
      const left = p.clone().addScaledVector(side, 2.1), right = p.clone().addScaledVector(side, -2.1);
      beam(staticBatch, cube, mats.cream, [left.x, heightAt(left.x, left.z), left.z], p.clone().addScaledVector(side, .9).toArray(), .65);
      beam(staticBatch, cube, mats.cream, [right.x, heightAt(right.x, right.z), right.z], p.clone().addScaledVector(side, -.9).toArray(), .65);
      if (p.y > 17) beam(staticBatch, cube, mats.gold, [left.x, p.y * .38, left.z], [right.x, p.y * .62, right.z], .24);
    }
  }
  staticBatch.add(tubeFromPoints(railPointsL, .23, 5), mats.red);
  staticBatch.add(tubeFromPoints(railPointsR, .23, 5), mats.red);
  const coasterCars = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 1.1, 2.3), mats.teal, 4);
  const coasterSeats = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, .55, 1.4), mats.gold, 4);
  // These four cars travel around the entire park; their first-frame instance
  // bounds are not the path bounds. Keep this tiny moving batch visible.
  coasterCars.frustumCulled = coasterSeats.frustumCulled = false;
  coasterCars.castShadow = true; coasterSeats.castShadow = true; group.add(coasterCars, coasterSeats);

  // Gardens and repeated furniture deliberately stay away from the riding line.
  let randomState = 417;
  const random = () => { randomState = (Math.imul(randomState, 1664525) + 1013904223) | 0; return (randomState >>> 0) / 4294967296; };
  const safeDecoration = (x, z) => nearestRoute(x, z).distance > 12 && Math.hypot(x - cx, z - cz) > 17 && Math.hypot(x - wx, z - wz) > 18 && !(Math.abs(x) < 29 && z > 26 && z < 80);
  for (let i = 0; i < 60; i++) {
    const x = random() * 154 - 77, z = random() * 196 - 98;
    if (!safeDecoration(x, z)) continue;
    const y = heightAt(x, z), size = .7 + random() * .65;
    solid(x, z, 1.9 * size, 'tree-planter');
    staticBatch.add(cylinder, mats.stone, [x, y + .18, z], [0, 0, 0], [2.0 * size, .36, 2.0 * size]);
    staticBatch.add(cylinder, mats.darkRed, [x, y + 2.3 * size, z], [0, 0, 0], [.2 * size, 4.6 * size, .2 * size]);
    staticBatch.add(orb, mats.green, [x, y + 5.1 * size, z], [0, i, 0], [2.3 * size, 2.8 * size, 2.1 * size]);
    staticBatch.add(orb, mats.lightGreen, [x + .8 * size, y + 6.9 * size, z + .3], [0, i, 0], [1.4 * size, 1.7 * size, 1.5 * size]);
    staticBatch.add(orb, mats.green, [x - 1.2 * size, y + 4.7 * size, z + .5], [0, i, 0], [1.6 * size, 1.8 * size, 1.5 * size]);
  }
  const lampBulbMaterial = new THREE.MeshBasicMaterial({ color: 0xffe0a2 });
  for (let i = 20; i < routeSamples.length; i += 47) {
    const p = routeSamples[i], side = i % 2 ? -1 : 1;
    const x = p.x + Math.cos(p.yaw) * 10 * side, z = p.z - Math.sin(p.yaw) * 10 * side;
    if (!safeDecoration(x, z) && Math.abs(x) < 27 && z > 30) continue;
    const y = heightAt(x, z);
    solid(x, z, .38, 'lamp');
    staticBatch.add(cylinder, mats.cobalt, [x, y + 2.5, z], [0, 0, 0], [.13, 5, .13]);
    staticBatch.add(cylinder, mats.gold, [x, y + .3, z], [0, 0, 0], [.36, .6, .36]);
    staticBatch.add(orb, lampBulbMaterial, [x, y + 5.1, z], [0, 0, 0], [.45, .57, .45]);
    staticBatch.add(cone, mats.cobalt, [x, y + 5.75, z], [0, 0, 0], [.65, .45, .65]);
    const bx = x + Math.cos(p.yaw) * 1.7 * side, bz = z - Math.sin(p.yaw) * 1.7 * side;
    solid(bx, bz, 1.48, 'bench');
    // All positions use the same bench-local frame as their geometry.
    const by = heightAt(bx, bz), bc = Math.cos(p.yaw), bs = Math.sin(p.yaw);
    const benchPart = (material, dx, dy, dz, scale) => staticBatch.add(cube, material,
      [bx + bc * dx + bs * dz, by + dy, bz - bs * dx + bc * dz], [0, p.yaw, 0], scale);
    benchPart(mats.red, 0, .85, 0, [2.8, .18, .7]);
    benchPart(mats.red, 0, 1.35, .4, [2.8, .7, .12]);
    for (const xx of [-.9, .9]) benchPart(mats.cobalt, xx, .4, 0, [.12, .8, .6]);
  }

  // Low distant theatre facades keep the horizon composed, not an empty plane.
  for (const b of [
    { x: -71, z: -5, w: 14, d: 23, h: 9, color: 'pink' },
    { x: -29, z: 78, w: 17, d: 22, h: 8, color: 'teal' },
    { x: 64, z: 70, w: 15, d: 21, h: 10, color: 'red' },
    { x: 3, z: -111, w: 27, d: 8, h: 9, color: 'teal' },
  ]) {
    solidBox(b.x, b.z, b.w, b.d, 'facade');
    const y = heightAt(b.x, b.z);
    staticBatch.add(cube, mats.cream, [b.x, y + b.h / 2, b.z], [0, 0, 0], [b.w, b.h, b.d]);
    staticBatch.add(cube, mats[b.color], [b.x, y + b.h * .6, b.z + b.d / 2 + .04], [0, 0, 0], [b.w - 1, b.h * .62, .2]);
    staticBatch.add(cube, mats.gold, [b.x, y + b.h + .25, b.z], [0, 0, 0], [b.w + .7, .5, b.d + .7]);
    for (let x = -b.w / 2 + 2; x < b.w / 2; x += 3.5) {
      staticBatch.add(cube, mats.darkRed, [b.x + x, y + b.h * .61, b.z + b.d / 2 + .17], [0, 0, 0], [1.8, 3, .15]);
      staticBatch.add(cube, mats.cream, [b.x + x, y + b.h * .61, b.z + b.d / 2 + .27], [0, 0, 0], [.13, 3, .12]);
    }
    for (const side of [-1, 1]) {
      staticBatch.add(cylinder, mats.cream, [b.x + side * (b.w / 2 - 1), y + b.h * .5, b.z + b.d / 2 + .6], [0, 0, 0], [.65, b.h, .65]);
      staticBatch.add(cone, mats[b.color], [b.x + side * (b.w / 2 - 1), y + b.h + 2.5, b.z + b.d / 2 + .5], [0, 0, 0], [1.6, 4.5, 1.6]);
    }
  }
  // A low masonry enclosure makes the world edge legible. The cobalt rail
  // shares its exact footprint with small circle contacts, leaving the road clear.
  const edgeX = 88, edgeZ = 113;
  for (const side of [-1,1]) {
    staticBatch.add(cube, mats.cream, [side*edgeX,.38,0], [0,0,0], [1.4,.76,edgeZ*2]);
    staticBatch.add(cube, mats.gold, [side*edgeX,.81,0], [0,0,0], [1.52,.10,edgeZ*2]);
    staticBatch.add(cube, mats.cobalt, [side*edgeX,1.50,0], [0,0,0], [.13,.13,edgeZ*2]);
    staticBatch.add(cube, mats.cream, [0,.38,side*edgeZ], [0,0,0], [edgeX*2,.76,1.4]);
    staticBatch.add(cube, mats.gold, [0,.81,side*edgeZ], [0,0,0], [edgeX*2,.10,1.52]);
    staticBatch.add(cube, mats.cobalt, [0,1.50,side*edgeZ], [0,0,0], [edgeX*2,.13,.13]);
    for (let z = -edgeZ; z <= edgeZ; z += 4) staticBatch.add(cylinder, mats.cobalt, [side*edgeX,1.17,z], [0,0,0], [.07,.70,.07]);
    for (let x = -edgeX; x <= edgeX; x += 4) staticBatch.add(cylinder, mats.cobalt, [x,1.17,side*edgeZ], [0,0,0], [.07,.70,.07]);
    const nz = Math.ceil(edgeZ*2/1.1), nx = Math.ceil(edgeX*2/1.1);
    for (let i=0;i<=nz;i++) solid(side*edgeX,-edgeZ+edgeZ*2*i/nz,.70,'boundary');
    for (let i=1;i<nx;i++) solid(-edgeX+edgeX*2*i/nx,side*edgeZ,.70,'boundary');
  }
  staticBatch.finish();

  // Actual gate posts sit outside the 14m route; active colour is not the only
  // cue: a numbered sign and a small overhead diamond identify the next gate.
  const gateMeshes = [];
  gates.forEach((gate, index) => {
    const g = new THREE.Group(); g.position.set(gate.x, heightAt(gate.x, gate.z), gate.z); g.rotation.y = gate.yaw;
    const material = new THREE.MeshToonMaterial({ color: 0x6d9392, emissive: 0x000000, gradientMap: gradient });
    const gateBatch = new Batch(g);
    for (const x of [-8, 8]) {
      gateBatch.add(cylinder, mats.cream, [x, .55, 0], [0, 0, 0], [.65, 1.1, .65]);
      gateBatch.add(cylinder, material, [x, 3.4, 0], [0, 0, 0], [.16, 5.8, .16]);
      gateBatch.add(orb, mats.gold, [x, 6.4, 0], [0, 0, 0], [.32, .32, .32]);
    }
    const archPoints = [];
    for (let j = 0; j <= 20; j++) {
      const a = Math.PI * j / 20;
      archPoints.push(new THREE.Vector3(8 * Math.cos(a), 5.8 + 2.2 * Math.sin(a), 0));
    }
    gateBatch.add(tubeFromPoints(archPoints, .13, 5), material);
    gateBatch.finish();
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), makeLabel(String(index + 1).padStart(2, '0'), '#ffeece', '#264b5a', 192, 192));
    sign.position.set(0, 7.9, .06); g.add(sign);
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(.5), new THREE.MeshBasicMaterial({ color: 0xffd16a }));
    diamond.position.set(0, 9.1, 0); g.add(diamond); diamond.visible = index === 0;
    g.userData.material = material; g.userData.diamond = diamond; g.userData.sign = sign; g.userData.state = 'future';
    group.add(g); gateMeshes.push(g);
  });
  function setGateState(index, state) {
    const gate = gateMeshes[index]; if (!gate) return;
    gate.userData.state = state;
    const active = state === 'active', complete = state === 'complete';
    gate.userData.material.color.setHex(active ? 0xffc44c : complete ? 0x6faaa0 : 0x6d9392);
    gate.userData.material.emissive.setHex(active ? 0x6d3508 : 0x000000);
    gate.userData.diamond.visible = active;
    gate.userData.sign.material.opacity = complete ? .65 : 1;
  }
  setGateState(0, 'active');

  return {
    group, gateMeshes, setGateState, colliders,
    update(time, dt) {
      carousel.rotation.y = time * .1;
      updateCabins(time);
      for (let i = 0; i < 4; i++) {
        const t = ((time * .011 - i * .006) % 1 + 1) % 1;
        const p = coasterCurve.getPointAt(t), tangent = coasterCurve.getTangentAt(t);
        temp.position.copy(p).add(new THREE.Vector3(0, .8, 0));
        temp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent); temp.scale.set(1, 1, 1); temp.updateMatrix();
        coasterCars.setMatrixAt(i, temp.matrix);
        temp.position.y += .65; temp.updateMatrix(); coasterSeats.setMatrixAt(i, temp.matrix);
      }
      coasterCars.instanceMatrix.needsUpdate = true; coasterSeats.instanceMatrix.needsUpdate = true;
      for (const gate of gateMeshes) if (gate.userData.diamond.visible) {
        gate.userData.diamond.position.y = 9.1 + Math.sin(time * 2.4) * .22;
        gate.userData.diamond.rotation.y = time * .8;
      }
    },
    dispose() {
      const geometries = new Set(), materials = new Set();
      group.traverse(o => { if (o.geometry) geometries.add(o.geometry); if (o.material) materials.add(o.material); });
      geometries.forEach(g => g.dispose()); materials.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); gradient.dispose();
      scene.remove(group);
    },
  };
}
