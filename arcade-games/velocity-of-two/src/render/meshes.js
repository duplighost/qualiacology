function mesh(positions, normals, indices) {
  return { positions, normals, indices };
}

export function createBox(width = 1, height = 1, depth = 1) {
  const x = width / 2;
  const y = height / 2;
  const z = depth / 2;
  const positions = [
    -x, -y, z, x, -y, z, x, y, z, -x, y, z,
    x, -y, -z, -x, -y, -z, -x, y, -z, x, y, -z,
    -x, y, z, x, y, z, x, y, -z, -x, y, -z,
    -x, -y, -z, x, -y, -z, x, -y, z, -x, -y, z,
    x, -y, z, x, -y, -z, x, y, -z, x, y, z,
    -x, -y, -z, -x, -y, z, -x, y, z, -x, y, -z,
  ];
  const normals = [
    0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1,
    0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1,
    0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0,
    0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0,
    1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0,
    -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0,
  ];
  const indices = [];
  for (let face = 0; face < 6; face += 1) {
    const offset = face * 4;
    indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3);
  }
  return mesh(positions, normals, indices);
}

export function createOctahedron(radius = 1) {
  const vertices = [
    [0, radius, 0], [radius, 0, 0], [0, 0, radius], [-radius, 0, 0], [0, 0, -radius], [0, -radius, 0],
  ];
  const faces = [
    [0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1],
    [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 1, 4],
  ];
  const positions = [];
  const normals = [];
  const indices = [];
  for (const face of faces) {
    const a = vertices[face[0]];
    const b = vertices[face[1]];
    const c = vertices[face[2]];
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = c[0] - a[0];
    const vy = c[1] - a[1];
    const vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const length = Math.hypot(nx, ny, nz) || 1;
    nx /= length;
    ny /= length;
    nz /= length;
    const base = positions.length / 3;
    for (const index of face) {
      positions.push(...vertices[index]);
      normals.push(nx, ny, nz);
    }
    indices.push(base, base + 1, base + 2);
  }
  return mesh(positions, normals, indices);
}

export function createTorus(majorRadius = 1, minorRadius = 0.25, majorSegments = 24, minorSegments = 10) {
  const majorCount = Math.max(3, majorSegments | 0);
  const minorCount = Math.max(3, minorSegments | 0);
  const positions = [];
  const normals = [];
  const indices = [];
  for (let major = 0; major <= majorCount; major += 1) {
    const u = (major / majorCount) * Math.PI * 2;
    const cosU = Math.cos(u);
    const sinU = Math.sin(u);
    for (let minor = 0; minor <= minorCount; minor += 1) {
      const v = (minor / minorCount) * Math.PI * 2;
      const cosV = Math.cos(v);
      const sinV = Math.sin(v);
      const ring = majorRadius + minorRadius * cosV;
      positions.push(ring * cosU, ring * sinU, minorRadius * sinV);
      normals.push(cosV * cosU, cosV * sinU, sinV);
    }
  }
  const stride = minorCount + 1;
  for (let major = 0; major < majorCount; major += 1) {
    for (let minor = 0; minor < minorCount; minor += 1) {
      const a = major * stride + minor;
      const b = (major + 1) * stride + minor;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return mesh(positions, normals, indices);
}

export function createCylinder(radius = 1, height = 1, segments = 18) {
  const count = Math.max(3, segments | 0);
  const half = height / 2;
  const positions = [];
  const normals = [];
  const indices = [];
  for (let index = 0; index <= count; index += 1) {
    const angle = (index / count) * Math.PI * 2;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    positions.push(x, -half, z, x, half, z);
    normals.push(Math.cos(angle), 0, Math.sin(angle), Math.cos(angle), 0, Math.sin(angle));
  }
  for (let index = 0; index < count; index += 1) {
    const base = index * 2;
    indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
  const sideVertexCount = positions.length / 3;
  for (const y of [-half, half]) {
    const normalY = y < 0 ? -1 : 1;
    const center = positions.length / 3;
    positions.push(0, y, 0);
    normals.push(0, normalY, 0);
    for (let index = 0; index <= count; index += 1) {
      const angle = (index / count) * Math.PI * 2;
      positions.push(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      normals.push(0, normalY, 0);
    }
    for (let index = 0; index < count; index += 1) {
      const a = center + 1 + index;
      const b = center + 1 + index + 1;
      if (normalY > 0) indices.push(center, b, a);
      else indices.push(center, a, b);
    }
  }
  void sideVertexCount;
  return mesh(positions, normals, indices);
}

export function meshBounds(value) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let index = 0; index < value.positions.length; index += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const component = value.positions[index + axis];
      min[axis] = Math.min(min[axis], component);
      max[axis] = Math.max(max[axis], component);
    }
  }
  return { min, max };
}

export function validateMesh(value) {
  const errors = [];
  if (!value || !Array.isArray(value.positions) || !Array.isArray(value.normals) || !Array.isArray(value.indices)) {
    return { valid: false, errors: ['mesh arrays are required'] };
  }
  if (value.positions.length % 3 !== 0) errors.push('positions must be xyz triples');
  if (value.normals.length !== value.positions.length) errors.push('normals must match positions');
  if (value.indices.length % 3 !== 0) errors.push('indices must form triangles');
  if (!value.positions.every(Number.isFinite)) errors.push('positions must be finite');
  if (!value.normals.every(Number.isFinite)) errors.push('normals must be finite');
  const vertexCount = value.positions.length / 3;
  if (!value.indices.every((index) => Number.isInteger(index) && index >= 0 && index < vertexCount)) errors.push('indices out of range');
  return { valid: errors.length === 0, errors };
}
