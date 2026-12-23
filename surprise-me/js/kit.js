// Small tools: maths, seeded randomness, canvas textures, painted-wood materials, turned shapes.
import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export const deg = (d) => (d * Math.PI) / 180;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const ease = {
  out: (t) => 1 - Math.pow(1 - t, 3), out5: (t) => 1 - Math.pow(1 - t, 5), in: (t) => t * t * t, in2: (t) => t * t,
  io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2),
  lin: (t) => t,
};
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- canvas ----------
export function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  if (draw) draw(c.getContext('2d'), w, h);
  return c;
}
export function tex(c, o = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
  return t;
}
export const rgba = (hex, a) => { const c = new THREE.Color(hex); return `rgba(${Math.round(Math.pow(c.r, 1 / 2.2) * 255)},${Math.round(Math.pow(c.g, 1 / 2.2) * 255)},${Math.round(Math.pow(c.b, 1 / 2.2) * 255)},${a})`; };
export function shade(hex, k) { // k<0 darker, k>0 lighter
  const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('');
}

export function woodCanvas(base, dark, seed = 1, planks = 0, w = 1024, h = 1024) {
  return canvas(w, h, (x) => {
    const R = rng(seed);
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    const rows = planks || 1, ph = h / rows;
    for (let p = 0; p < rows; p++) {
      x.save(); x.beginPath(); x.rect(0, p * ph, w, ph); x.clip();
      x.fillStyle = dark; x.globalAlpha = R() * 0.16; x.fillRect(0, p * ph, w, ph);
      const k = 2 + R() * 3, ph0 = R() * 9, amp = 6 + R() * 16, kn = R() * w, ky = p * ph + ph * (0.25 + R() * 0.5);
      for (let i = 0; i < (120 / rows) * 3; i++) {
        const y0 = p * ph + R() * ph;
        x.globalAlpha = 0.04 + R() * 0.13; x.strokeStyle = R() < 0.8 ? dark : '#fff3d8'; x.lineWidth = 0.6 + R() * 2.4;
        x.beginPath();
        for (let X = -10; X <= w + 10; X += 26) {
          const d = Math.exp(-(((X - kn) / 70) ** 2)) * 26 * Math.sign(y0 - ky) * Math.exp(-Math.abs(y0 - ky) / 60);
          const Y = y0 + Math.sin((X / w) * TAU * k * 0.5 + ph0) * amp * 0.5 + Math.sin((X / w) * TAU * k + ph0 + y0 * 0.01) * amp * 0.25 + d;
          X < 0 ? x.moveTo(X, Y) : x.lineTo(X, Y);
        }
        x.stroke();
      }
      x.restore();
      if (planks) { x.globalAlpha = 0.7; x.fillStyle = shade(dark, -0.55); x.fillRect(0, p * ph, w, 3); x.globalAlpha = 0.25; x.fillStyle = '#fff'; x.fillRect(0, p * ph + 3, w, 2); }
    }
    x.globalAlpha = 1;
  });
}

// brush marks, used as bump on everything painted
let _bump, _speck;
export function brushBump() {
  if (_bump) return _bump;
  const c = canvas(512, 512, (x, w, h) => {
    const R = rng(77); x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const X = R() * w, Y = R() * h, L = 40 + R() * 120, g = (R() * 90 + 82) | 0;
      x.strokeStyle = `rgba(${g},${g},${g},.22)`; x.lineWidth = 1 + R() * 5;
      for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { x.beginPath(); x.moveTo(X + ox, Y + oy); x.quadraticCurveTo(X + ox + 6 * (R() - 0.5), Y + oy + L * 0.5, X + ox + 10 * (R() - 0.5), Y + oy + L); x.stroke(); }
    }
  });
  _bump = tex(c, { data: true, repeat: [2, 2] });
  return _bump;
}
export function speck() {
  if (_speck) return _speck;
  const c = canvas(256, 256, (x, w, h) => { const im = x.createImageData(w, h), R = rng(5); for (let i = 0; i < im.data.length; i += 4) { const g = 110 + R() * 40; im.data[i] = im.data[i + 1] = im.data[i + 2] = g; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); });
  _speck = tex(c, { data: true, repeat: [6, 6] });
  return _speck;
}

// ---------- materials ----------
export function paint(color, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: o.rough ?? 0.46, metalness: 0, clearcoat: o.coat ?? 0.45, clearcoatRoughness: o.coatRough ?? 0.28 });
  if (o.map) m.map = o.map;
  m.bumpMap = o.bump || brushBump(); m.bumpScale = o.bumpScale ?? 0.9;
  if (o.side) m.side = o.side;
  return m;
}
export function cloth(color, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.92, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), 0.4) });
  if (o.map) m.map = o.map;
  m.bumpMap = speck(); m.bumpScale = 0.7;
  if (o.side) m.side = o.side;
  return m;
}
export const metal = (color, rough = 0.3) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough });
export const glow = (color, k = 1) => { const m = new THREE.MeshBasicMaterial({ color }); m.color.multiplyScalar(k); return m; };

// ---------- shapes ----------
export function mesh(geo, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (o.r) m.rotation.set(...o.r);
  if (o.s) typeof o.s === 'number' ? m.scale.setScalar(o.s) : m.scale.set(...o.s);
  m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true;
  return m;
}
export const box = (w, h, d) => {
  // slightly rounded, so edges catch light
  const r = Math.min(w, h, d) * 0.12, s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.moveTo(-a, -b - r); s.lineTo(a, -b - r); s.quadraticCurveTo(a + r, -b - r, a + r, -b); s.lineTo(a + r, b); s.quadraticCurveTo(a + r, b + r, a, b + r); s.lineTo(-a, b + r); s.quadraticCurveTo(-a - r, b + r, -a - r, b); s.lineTo(-a - r, -b); s.quadraticCurveTo(-a - r, -b - r, -a, -b - r);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelSize: r * 0.999, bevelThickness: r, bevelSegments: 2, bevelOffset: -r * 0.999, curveSegments: 3 });
  g.translate(0, 0, -(d - 2 * r) / 2);
  // planar-ish uv, 1 unit = 1 repeat
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    if (ny >= nx && ny >= nz) uv.setXY(i, p.getX(i), p.getZ(i)); else if (nx >= nz) uv.setXY(i, p.getZ(i), p.getY(i)); else uv.setXY(i, p.getX(i), p.getY(i));
  }
  return g;
};
export const ball = (r, w = 32, h = 22) => new THREE.SphereGeometry(r, w, h);
export const cyl = (a, b, h, n = 28, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
export const lathe = (pts, n = 48) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(Math.max(0.0001, p[0]), p[1])), n);
export function latheSmooth(pts, n = 48, m = 40) {
  if (pts[0][1] > pts[pts.length - 1][1]) pts = pts.slice().reverse(); // bottom to top, or it turns inside out
  const c = new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(p[0], p[1])));
  return new THREE.LatheGeometry(c.getPoints(m).map((p) => new THREE.Vector2(Math.max(0.0001, p.x), p.y)), n);
}
export const caps = (r, l, n = 14) => new THREE.CapsuleGeometry(r, l, 8, n);
export function tube(pts, r, seg = 40, rad = 8, closed = false) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), closed), seg, r, rad, closed); }
export const torus = (r, t, a = 40, b = 12, arc = TAU) => new THREE.TorusGeometry(r, t, b, a, arc);

// surface over (azimuth, elevation); azimuth 0 faces +z and the seam is at the back
export function shell(U, Vn, fn, uvfn) {
  const P = [], T = [], I = [];
  for (let j = 0; j <= Vn; j++) for (let i = 0; i <= U; i++) {
    const a = -Math.PI + (TAU * i) / U, e = -Math.PI / 2 + (Math.PI * j) / Vn, p = fn(a, e);
    P.push(p.x, p.y, p.z); const t = uvfn ? uvfn(a, e) : [i / U, j / Vn]; T.push(t[0], t[1]);
  }
  const s = U + 1;
  for (let j = 0; j < Vn; j++) for (let i = 0; i < U; i++) { const a = j * s + i; I.push(a, a + 1, a + s + 1, a, a + s + 1, a + s); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I);
  g.computeVertexNormals();
  const n = g.attributes.normal, v = V();
  for (let j = 0; j <= Vn; j++) { const a = j * s, b = a + U; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
}
export function merge(list) { // [geometry, matrix?]
  const P = [], N = [], T = [], I = []; let o = 0; const v = V(), nm = new THREE.Matrix3();
  for (const [g0, m] of list) {
    const g = g0, p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv; if (m) nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i); if (m) v.applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
      T.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + o); else for (let i = 0; i < p.count; i++) I.push(i + o);
    o += p.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I);
  return g;
}
export const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));

// ---------- hand lettering: every letter is a few strokes, y down, height 1 ----------
const L = {
  A: [0.78, [[0, 1], [0.38, 0], [0.78, 1]], [[0.15, 0.65], [0.63, 0.65]]],
  E: [0.6, [[0.6, 0], [0, 0.01], [0, 1], [0.62, 0.99]], [[0, 0.48], [0.48, 0.47]]],
  G: [0.74, 'c', [[0.7, 0.2], [0.56, -0.04, 0.02, -0.06, 0, 0.5], [0, 1.06, 0.6, 1.1, 0.72, 0.8]], [[0.72, 0.84], [0.72, 0.56], [0.42, 0.56]]],
  H: [0.66, [[0, 0], [0, 1]], [[0.66, 0], [0.66, 1]], [[0, 0.5], [0.66, 0.48]]],
  I: [0.04, [[0.02, 0], [0.02, 1]]],
  K: [0.64, [[0, 0], [0, 1]], [[0.6, 0], [0, 0.6]], [[0.2, 0.42], [0.66, 1]]],
  L: [0.54, [[0, 0], [0, 1], [0.56, 0.99]]],
  M: [0.86, [[0, 1], [0.08, 0], [0.43, 0.72], [0.78, 0], [0.87, 1]]],
  P: [0.6, [[0, 1], [0, 0]], 'c', [[0, 0.02], [0.8, -0.08, 0.82, 0.62, 0, 0.55]]],
  R: [0.64, [[0, 1], [0, 0]], 'c', [[0, 0.02], [0.8, -0.08, 0.8, 0.56, 0, 0.52]], [[0.26, 0.53], [0.66, 1]]],
  S: [0.62, 'c', [[0.6, 0.15], [0.46, -0.08, 0.0, -0.02, 0.04, 0.27], [0.08, 0.52, 0.62, 0.44, 0.62, 0.73], [0.62, 1.07, 0.1, 1.06, 0, 0.83]]],
  U: [0.68, 'c', [[0, 0], [0, 0.35, 0, 0.55, 0.01, 0.66], [0.04, 1.12, 0.64, 1.12, 0.67, 0.66], [0.68, 0.5, 0.68, 0.3, 0.68, 0]]],
};
export function letters(x, text, X, Y, H, o = {}) { // draws from X; returns width
  const gap = (o.gap ?? 0.26) * H, jit = o.jit ?? 0, R = rng(o.seed ?? 3); let cx = X;
  for (const ch of text) {
    if (ch === ' ') { cx += 0.42 * H; continue; }
    const g = L[ch], dy = (R() - 0.5) * jit * H, rot = (R() - 0.5) * jit * 0.5;
    if (!o.measure) {
      x.save(); x.translate(cx, Y + dy); x.rotate(rot); x.scale(H, H); x.lineCap = x.lineJoin = 'round';
      let curve = false;
      for (const s of g.slice(1)) {
        if (s === 'c') { curve = true; continue; }
        x.beginPath(); x.moveTo(s[0][0], s[0][1]);
        for (const p of s.slice(1)) p.length === 6 ? x.bezierCurveTo(...p) : x.lineTo(p[0], p[1]);
        x.lineWidth = o.w ?? 0.17; x.stroke(); curve = false;
      }
      x.restore();
    }
    cx += g[0] * H + gap;
  }
  return cx - gap - X;
}
