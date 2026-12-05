import * as THREE from './vendor/three.module.js';
import { createGardenMaterials } from './materials.js';
import { formationFor, worldFormation, FORMATION_LENGTH } from './formations.js';
import { obstacleAssemblies, createObstacleGeometry } from './obstacle-geometry.js';

// Original, bounded 3D scenery for Velvet Current. Collider heights are world Y.
const FLOOR_Y = .16;
const TILE = FORMATION_LENGTH;
// Rounded-box construction follows the locally bundled Three.js MIT geometry;
// local imports keep the no-DOM collision harness independent of import maps.
function roundedWoodBox(width, height, depth, radius = .04) {
  const source = new THREE.BoxGeometry(1, 1, 1, 5, 5, 5), geometry = source.toNonIndexed(); source.dispose();
  const p = geometry.attributes.position, n = geometry.attributes.normal, uv = geometry.attributes.uv;
  const point = new THREE.Vector3(), normal = new THREE.Vector3();
  const inner = new THREE.Vector3(width / 2 - radius, height / 2 - radius, depth / 2 - radius);
  for (let i = 0; i < p.count; i++) {
    const faceY = Math.abs(n.getY(i)), faceZ = Math.abs(n.getZ(i));
    point.fromBufferAttribute(p, i); normal.copy(point);
    normal.x -= Math.sign(normal.x) * .1; normal.y -= Math.sign(normal.y) * .1; normal.z -= Math.sign(normal.z) * .1; normal.normalize();
    const x = inner.x * Math.sign(point.x) + normal.x * radius;
    const y = inner.y * Math.sign(point.y) + normal.y * radius;
    const z = inner.z * Math.sign(point.z) + normal.z * radius;
    p.setXYZ(i, x, y, z); n.setXYZ(i, normal.x, normal.y, normal.z);
    if (faceZ > .5) uv.setXY(i, x * 1.8, y * 1.8);
    else uv.setXY(i, (faceY > .5 ? x : y) * 1.8, z * .13);
  }
  geometry.computeBoundingBox(); geometry.computeBoundingSphere(); return geometry;
}

function contactMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    vertexShader: `attribute vec4 aContact; varying vec2 vUv; varying vec4 vContact;
      void main(){vUv=uv;vContact=aContact;vec4 p=vec4(position,1.);
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*p;}`,
    fragmentShader: `varying vec2 vUv;varying vec4 vContact;
      void main(){vec2 p=(vUv-.5)*vContact.xy;float d=length(vec2(max(abs(p.x)-vContact.z,0.),p.y))-vContact.w;
      float a=(1.-smoothstep(-.018,.26,d))*.31;if(a<.004)discard;gl_FragColor=vec4(.022,.018,.014,a);}`
  });
}

export class VelvetGarden {
  constructor(scene, seed = 46191) {
    this.scene = scene;
    this.seed = (Number(seed) || 46191) | 0;
    this.floorY = FLOOR_Y;
    this.bounds = {maxZ: 4.97}; // Particle centers stay inside the starting rim.
    this.tiles = new Map();
    this.specCache = new Map();
    this.geometryCache = new Map();
    this.root = new THREE.Group(); this.root.name = 'Velvet Current garden'; scene.add(this.root);
    this.geometries = {
      box: new THREE.BoxGeometry(1, 1, 1),
      floor: new THREE.PlaneGeometry(11.4, TILE).rotateX(-Math.PI * .5),
      base: roundedWoodBox(12.0, .62, TILE - .018, .045),
      rail: roundedWoodBox(.55, .50, TILE - .028, .035),
      diamond: new THREE.PlaneGeometry(.080, .115).rotateX(-Math.PI * .5),
      contact: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI * .5)
    };
    this._appearance = createGardenMaterials();
    this.materials = this._appearance.materials;
    this.materialsReady = this._appearance.ready;
    this.materials.contact = contactMaterial();
    this._dummy = new THREE.Object3D();
    this.update(0, 0);
  }

  getSection(z) {
    const index = Math.max(0, Math.floor((-z + 6) / TILE));
    return { index, name: formationFor(index, this.seed).definition.name };
  }

  _spec(index) {
    if (this.specCache.has(index)) return this.specCache.get(index);
    const result = worldFormation(index, this.seed);
    if (index === 0) result.pieces.push({ id: '0:starting-edge', type: 'bar', ax: -5.02, az: 5.52, bx: 5.02, bz: 5.52, r: .35, bottom: FLOOR_Y, height: .66, material: 'rail' });
    this.specCache.set(index, result);
    if (this.specCache.size > 32) this.specCache.delete(this.specCache.keys().next().value);
    return result;
  }

  getBallSpawns(index) {
    return this._spec(Math.max(0, Math.floor(index))).balls.map(ball => ({...ball}));
  }

  _evaluate(raw, time) {
    if (!raw.motion) return raw;
    const m = raw.motion, v = Math.sin(time * m.speed + m.phase), sx = (m.slideX || 0) * v;
    if (raw.type === 'post') return { ...raw, x: raw.x + sx };
    const cx = (raw.ax + raw.bx) * .5 + sx, cz = (raw.az + raw.bz) * .5;
    const a = Math.atan2(raw.bz - raw.az, raw.bx - raw.ax) + (m.turn || 0) * v;
    const half = Math.hypot(raw.bx - raw.ax, raw.bz - raw.az) * .5;
    return { ...raw, ax: cx - Math.cos(a) * half, az: cz - Math.sin(a) * half, bx: cx + Math.cos(a) * half, bz: cz + Math.sin(a) * half };
  }

  getColliders(centerZ, time = 0) {
    const n = this.getSection(centerZ).index, result = [];
    for (let i = Math.max(0, n - 1); i <= n + 1; i++) {
      for (const p of this._spec(i).pieces) {
        const o = this._evaluate(p, time);
        if (o.type === 'post') result.push({ id: o.id, type: 'post', x: o.x, z: o.z, r: o.r, bottom: o.bottom ?? FLOOR_Y, height: o.height });
        else result.push({ id: o.id, type: 'bar', ax: o.ax, az: o.az, bx: o.bx, bz: o.bz, r: o.r, bottom: o.bottom ?? FLOOR_Y, height: o.height });
      }
    }
    return result;
  }

  _instances(group, material, transforms, name, geometry = this.geometries.box) {
    const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
    mesh.name = name; mesh.receiveShadow = true; mesh.castShadow = geometry === this.geometries.rail;
    transforms.forEach((t, i) => {
      this._dummy.position.set(...t.p); this._dummy.rotation.set(...(t.r || [0, 0, 0])); this._dummy.scale.set(...t.s);
      this._dummy.updateMatrix(); mesh.setMatrixAt(i, this._dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true; group.add(mesh); return mesh;
  }

  _obstacleGeometry(assembly) {
    const key = assembly.key;
    let item = this.geometryCache.get(key);
    if (!item) { item = { geometry: createObstacleGeometry(assembly), refs: 0 }; this.geometryCache.set(key, item); }
    item.refs++;
    return { geometry: item.geometry, key };
  }

  _pose(mesh, assembly, time) {
    const raw = assembly.source;
    if (assembly.members.length > 1 || !raw.motion) {
      mesh.position.set(assembly.x, assembly.bottom, assembly.z);
      return;
    }
    const o = this._evaluate(raw, time);
    if (o.type === 'post') mesh.position.set(o.x, o.bottom ?? FLOOR_Y, o.z);
    else {
      mesh.position.set((o.ax + o.bx) * .5, o.bottom ?? FLOOR_Y, (o.az + o.bz) * .5);
      mesh.rotation.y = Math.atan2(raw.bz - raw.az, raw.bx - raw.ax) - Math.atan2(o.bz - o.az, o.bx - o.ax);
    }
  }

  _contactShadows(group, pieces, time) {
    const geometry = this.geometries.contact.clone();
    const shape = new Float32Array(pieces.length * 4);
    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i], length = p.type === 'post' ? 0 : Math.hypot(p.bx - p.ax, p.bz - p.az);
      shape.set([length + p.r * 2 + .58, p.r * 2 + .58, length * .5, p.r], i * 4);
    }
    geometry.setAttribute('aContact', new THREE.InstancedBufferAttribute(shape, 4));
    const mesh = new THREE.InstancedMesh(geometry, this.materials.contact, pieces.length);
    mesh.name = 'Sculpture contact shadows'; mesh.frustumCulled = false; mesh.renderOrder = 1;
    mesh.userData.gardenOwnedGeometry = true;
    group.add(mesh); this._poseContacts(mesh, pieces, time);
    return mesh;
  }

  _poseContacts(mesh, pieces, time) {
    for (let i = 0; i < pieces.length; i++) {
      const p = this._evaluate(pieces[i], time), post = p.type === 'post';
      const x = post ? p.x : (p.ax + p.bx) * .5, z = post ? p.z : (p.az + p.bz) * .5;
      const length = post ? 0 : Math.hypot(p.bx - p.ax, p.bz - p.az), angle = post ? 0 : -Math.atan2(p.bz - p.az, p.bx - p.ax);
      this._dummy.position.set(x, FLOOR_Y + .012, z);
      this._dummy.rotation.set(0, angle, 0); this._dummy.scale.set(length + p.r * 2 + .58, 1, p.r * 2 + .58);
      this._dummy.updateMatrix(); mesh.setMatrixAt(i, this._dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  _createTile(index, time) {
    const group = new THREE.Group(); group.name = `Garden ${index + 1}`;
    const centerZ = -index * TILE - 2;
    const base = new THREE.Mesh(this.geometries.base, this.materials.rail);
    base.position.set(0, -.25, centerZ); base.receiveShadow = true; base.name = 'Walnut table body'; group.add(base);
    const floor = new THREE.Mesh(this.geometries.floor, this.materials.velvet);
    floor.position.set(0, FLOOR_Y, centerZ);
    floor.receiveShadow = true; floor.name = 'Tightly woven slate felt'; group.add(floor);
    this._instances(group, this.materials.rail, [-1, 1].map(side => ({ p: [side * 5.675, .41, centerZ], s: [1, 1, 1] })), 'Rounded walnut rails', this.geometries.rail);
    this._instances(group, this.materials.inset, [-1, 1].map(side => ({ p: [side * 5.34, .167, centerZ], s: [.09, .012, TILE] })), 'Recessed cloth binding');
    const sights = [], joins = [];
    for (const side of [-1, 1]) {
      for (const offset of [-5, 0, 5]) sights.push({ p: [side * 5.675, .665, centerZ + offset], s: [1, 1, 1], r: [0, Math.PI * .25, 0] });
      for (const offset of [-7.982, 7.982]) joins.push({ p: [side * 5.675, .664, centerZ + offset], s: [.47, .004, .010] });
    }
    this._instances(group, this.materials.ivory, sights, 'Inlaid rail sights', this.geometries.diamond);
    this._instances(group, this.materials.seam, joins, 'Rail end joints');
    const bindings = [];
    const spec = this._spec(index), pieces = spec.pieces;
    const assemblies = obstacleAssemblies(pieces, spec.catalogIndex);
    for (const assembly of assemblies) {
      const { geometry, key } = this._obstacleGeometry(assembly);
      const mesh = new THREE.Mesh(geometry, this.materials[assembly.family] || this.materials.porcelain);
      mesh.name = assembly.members.map(p => p.id).join(' + ');
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.userData.gardenGeometryKey = key;
      mesh.userData.gardenSourceIds = assembly.members.map(p => p.id);
      mesh.userData.materialFamily = assembly.family;
      this._pose(mesh, assembly, time); group.add(mesh);
      bindings.push({ mesh, raw: assembly.source, assembly });
    }
    // Only feet touching the cloth receive a contact decal. Raised shelves and
    // stacked tiers cast real directional shadows onto the surfaces below them.
    const contactPieces = pieces.filter(piece => (piece.bottom ?? FLOOR_Y) < FLOOR_Y + .02);
    const contacts = this._contactShadows(group, contactPieces, time);
    this.root.add(group);
    this.tiles.set(index, { group, bindings, contacts, pieces, contactPieces, moving: pieces.some(p => p.motion) });
  }

  _removeTile(index) {
    const tile = this.tiles.get(index); if (!tile) return;
    tile.group.traverse(mesh => {
      // Instance matrices belong to this mesh, unlike the shared box geometry.
      if (mesh.isInstancedMesh) mesh.dispose();
      if (mesh.userData.gardenOwnedGeometry) mesh.geometry.dispose();
      const key = mesh.userData.gardenGeometryKey;
      if (!key) return;
      const item = this.geometryCache.get(key);
      if (item && --item.refs <= 0) { item.geometry.dispose(); this.geometryCache.delete(key); }
    });
    this.root.remove(tile.group); this.tiles.delete(index);
  }

  update(centerZ, time = 0) {
    const n = this.getSection(centerZ).index;
    const first = Math.max(0, n - 2), last = n + 3;
    for (const index of this.tiles.keys()) if (index < first || index > last) this._removeTile(index);
    // Keep nearby procedural descriptions only; revisiting regenerates the same
    // layout from its seed. The small margin also covers collision lookahead.
    for (const index of this.specCache.keys()) if (index < n - 3 || index > n + 4) this.specCache.delete(index);
    for (let index = first; index <= last; index++) if (!this.tiles.has(index)) this._createTile(index, time);
    for (const tile of this.tiles.values()) {
      for (const b of tile.bindings) if (b.raw.motion) this._pose(b.mesh, b.assembly, time);
      if (tile.moving) this._poseContacts(tile.contacts, tile.contactPieces, time);
    }
  }

  dispose() {
    for (const index of [...this.tiles.keys()]) this._removeTile(index);
    for (const geometry of Object.values(this.geometries)) geometry.dispose();
    for (const material of new Set(Object.values(this.materials))) material.dispose();
    this._appearance.disposeTextures();
    for (const item of this.geometryCache.values()) item.geometry.dispose();
    this.geometryCache.clear(); this.specCache.clear(); this.scene.remove(this.root);
  }
}