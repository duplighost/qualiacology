// Original procedural geometry utilities for Borrowed Hills.
export function makeArtTools(THREE) {
  const UP = new THREE.Vector3(0, 1, 0);
  const mat = new THREE.Matrix4();
  const vec = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const color = new THREE.Color();

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a += 0x6D2B79F5;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function paint(g, tint, variation = 0) {
    color.set(tint);
    const p = g.attributes.position;
    const a = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const k = 1 + variation * (Math.sin(p.getX(i) * 3.71 + p.getY(i) * 5.23 + p.getZ(i) * 2.17) * 0.5);
      a[i * 3] = color.r * k; a[i * 3 + 1] = color.g * k; a[i * 3 + 2] = color.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  }

  function add(bucket, geometry, tint, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, variation = 0) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (g !== geometry) geometry.dispose();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (tint !== null) paint(g, tint, variation);
    quat.setFromEuler(new THREE.Euler(rx, ry, rz));
    mat.compose(vec.set(x, y, z), quat, one);
    g.applyMatrix4(mat);
    bucket.push(g);
    return g;
  }

  function box(bucket, x, y, z, w, h, d, tint, ry = 0) {
    return add(bucket, new THREE.BoxGeometry(w, h, d), tint, x, y, z, 0, ry, 0);
  }

  function beam(bucket, a, b, radius, tint, sides = 7, radius2 = radius) {
    const av = new THREE.Vector3(...a), bv = new THREE.Vector3(...b);
    const delta = bv.clone().sub(av), length = delta.length();
    const g = new THREE.CylinderGeometry(radius2, radius, length, sides, 1);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, delta.normalize());
    g.applyQuaternion(q); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return add(bucket, g, tint);
  }

  function merge(geometries, withSkin = false) {
    const count = geometries.reduce((sum, g) => sum + g.attributes.position.count, 0);
    const p = new Float32Array(count * 3), n = new Float32Array(count * 3), c = new Float32Array(count * 3);
    const skinIndex = withSkin ? new Uint16Array(count * 4) : null;
    const skinWeight = withSkin ? new Float32Array(count * 4) : null;
    let at = 0;
    for (const g of geometries) {
      const size = g.attributes.position.count;
      p.set(g.attributes.position.array, at * 3);
      n.set(g.attributes.normal.array, at * 3);
      if (g.attributes.color) c.set(g.attributes.color.array, at * 3); else c.fill(1, at * 3, (at + size) * 3);
      if (withSkin) {
        skinIndex.set(g.attributes.skinIndex.array, at * 4);
        skinWeight.set(g.attributes.skinWeight.array, at * 4);
      }
      at += size;
      g.dispose();
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute('position', new THREE.BufferAttribute(p, 3));
    result.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    result.setAttribute('color', new THREE.BufferAttribute(c, 3));
    if (withSkin) {
      result.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4));
      result.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
    }
    result.computeBoundingSphere();
    return result;
  }

  // Closed elliptical loft, including deliberately authored cloth/body profiles.
  function loft(rings, sides = 12) {
    const positions = [], indices = [];
    for (let r = 0; r < rings.length; r++) {
      const [y, rx, rz, cx = 0, cz = 0] = rings[r];
      for (let j = 0; j < sides; j++) {
        const a = j / sides * Math.PI * 2;
        positions.push(cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz);
        if (r > 0) {
          const i = r * sides + j, p = (r - 1) * sides + j, next = (j + 1) % sides;
          indices.push(p, i, (r - 1) * sides + next, i, r * sides + next, (r - 1) * sides + next);
        }
      }
    }
    const bottom = positions.length / 3;
    positions.push(rings[0][3] || 0, rings[0][0], rings[0][4] || 0);
    const top = positions.length / 3;
    const last = rings[rings.length - 1];
    positions.push(last[3] || 0, last[0], last[4] || 0);
    for (let j = 0; j < sides; j++) {
      const next = (j + 1) % sides;
      indices.push(bottom, j, next);
      indices.push(top, (rings.length - 1) * sides + next, (rings.length - 1) * sides + j);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(indices); g.computeVertexNormals();
    return g;
  }

  return { rng, paint, add, box, beam, merge, loft };
}
