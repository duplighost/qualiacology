// You. A head on a spring, two silly arms, a red nose at the bottom of everything you see.
import * as THREE from 'three';
import { V, TAU, clamp, lerp, damp, smooth, deg, canvas, tex, paint, cloth, metal, mesh, ball, cyl, latheSmooth, caps, torus, tube, shell, merge, at } from './kit.js';
import { Doll, POSE } from './doll.js';
import { IW } from './box.js';

export const REST = 0.98, LOW = 0.47;
const N = 7, SEG = 0.108, RINGS = 26, RAD = 10;
const _a = V(), _b = V(), _c = V(), _d = V(), UP = V(0, 1, 0);

function stripes(a, b) { return tex(canvas(16, 256, (x) => { x.fillStyle = a; x.fillRect(0, 0, 16, 256); x.fillStyle = b; for (let i = 0; i < 6; i++) x.fillRect(0, i * 42.7, 16, 21); })); }

function glove(mat, bell, side) {
  const g = new THREE.Group(); // fingers along +y
  g.add(mesh(torus(0.062, 0.026, 26, 12), mat, 0, 0.0, 0, { r: [Math.PI / 2, 0, 0] }));
  g.add(mesh(ball(1, 22, 16), mat, 0, 0.09, 0, { s: [0.082, 0.092, 0.058] }));
  const f = []; for (let i = 0; i < 3; i++) { const q = new THREE.Group(); q.position.set((i - 1) * 0.05, 0.145, 0); q.rotation.z = -(i - 1) * 0.24; q.add(mesh(caps(0.031, 0.075, 12), mat, 0, 0.045, 0)); g.add(q); f.push(q); }
  const t = new THREE.Group(); t.position.set(side * 0.062, 0.07, 0.012); t.rotation.z = -side * 1.0; t.add(mesh(caps(0.029, 0.055, 12), mat, 0, 0.04, 0)); g.add(t); f.push(t);
  for (const k of [-1, 0, 1]) g.add(mesh(caps(0.0045, 0.05, 6), bell.dark, k * 0.026, 0.1, -0.056, { r: [0.12, 0, 0] }));
  g.add(mesh(ball(0.022, 14, 10), bell.gold, 0, -0.012, 0.082)); g.userData.f = f; return g;
}

export class Jack {
  constructor(cam) {
    this.cam = cam; this.g = new THREE.Group();
    this.y = REST; this.vy = 0; this.x = 0; this.vx = 0; this.z = 0; this.vz = 0; this.c = 0; this.mode = 'in'; this.R = 2.35; this.t = 0;
    this.mx = 0; this.my = 0; this.lx = 0; this.ly = 0; this.aim = V(0, 1, -3); this.aimS = V(0, 1, -3); this.aimK = 0; this.shake = 0; this.kick = 0; this.fov = 64; this.fovK = 0; this.pull = V(); this.pullK = 0; this.tada = 0; this.roll = 0; this.vroll = 0; this.pitchK = 0; this.vpitch = 0; this.aimW = 0; this.wantAim = 0; this.inPitch = 0;
    this.white = paint('#fbf6ec', { rough: 0.7, coat: 0.1, bumpScale: 1.2 }); this.redS = stripes('#c4281f', '#f6ead2'); this.sleeve = cloth('#ffffff', { map: this.redS });
    const gold = metal('#e0ad4c', 0.24), dark = paint('#3a2b22');
    // collar
    this.neck = new THREE.Group(); this.g.add(this.neck);
    const ruff = shell(180, 26, (a, e) => { const t = (e / Math.PI + 0.5), r = 0.09 + t * 0.17; return V(Math.sin(a) * r, 0.01 + Math.sin(a * 19) * 0.026 * t - t * 0.07, Math.cos(a) * r); });
    this.neck.add(mesh(ruff, Object.assign(cloth('#fbf4e2'), { side: THREE.DoubleSide }), 0, -0.36, 0));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; this.neck.add(mesh(ball(0.021, 14, 10), gold, Math.sin(a) * 0.262, -0.435, Math.cos(a) * 0.262)); }
    this.neck.add(mesh(latheSmooth([[0.12, -0.37], [0.17, -0.46], [0.235, -0.62], [0.21, -0.7], [0.1, -0.72]], 40, 24), cloth('#fff', { map: this.redS }), 0, 0, 0));
    // your own nose
    this.noseM = paint('#d3261c', { rough: 0.24, coat: 1, bumpScale: 0.2 }); this.nose = mesh(ball(0.03, 26, 18), this.noseM, 0, -0.1, -0.15, { cast: false }); cam.add(this.nose);
    // coil
    this.coilM = metal('#aeb3ba', 0.28); const cg = (this.coil = new THREE.BufferGeometry()); this.cT = 9; this.cS = 24; this.cR = 6; const nR = this.cT * this.cS + 1; cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nR * this.cR * 3), 3)); cg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nR * this.cR * 3), 3)); const I = []; for (let i = 0; i < nR - 1; i++) for (let j = 0; j < this.cR; j++) { const a = i * this.cR + j, b = i * this.cR + ((j + 1) % this.cR); I.push(a, b, a + this.cR, b, b + this.cR, a + this.cR); } cg.setIndex(I); const cm = mesh(cg, this.coilM); cm.frustumCulled = false; this.g.add(cm);
    // arms
    this.arms = [-1, 1].map((s) => {
      const p = [], q = []; for (let i = 0; i < N; i++) { const v = V(s * 0.22, 0.6 - i * SEG, 0); p.push(v); q.push(v.clone()); }
      const g = new THREE.BufferGeometry(), nv = RINGS * RAD; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); const uv = new Float32Array(nv * 2), id = []; for (let i = 0; i < RINGS; i++) for (let j = 0; j < RAD; j++) { uv[(i * RAD + j) * 2] = j / RAD; uv[(i * RAD + j) * 2 + 1] = i / (RINGS - 1); if (i < RINGS - 1) { const a = i * RAD + j, b = i * RAD + ((j + 1) % RAD); id.push(a, a + RAD, b, b, a + RAD, b + RAD); } } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(id);
      const m = mesh(g, this.sleeve); m.frustumCulled = false; const gl = glove(this.white, { gold, dark }, -s); this.g.add(m, gl); return { s, p, q, g, gl, lastV: V(), jing: 0 };
    });
    this.eye = V(0, REST, 0.12);
  }
  wear(k) { // paint and cloth get old too
    this.white.color.set('#fbf6ec').lerp(new THREE.Color('#b9a88c'), k); this.sleeve.color.set('#ffffff').lerp(new THREE.Color('#b49a80'), k); this.noseM.color.set('#d3261c').lerp(new THREE.Color('#a8453a'), k); this.noseM.clearcoat = 1 - k * 0.8; this.noseM.roughness = 0.24 + k * 0.4;
  }
  launch(A, T = 0.17, side = (Math.random() - 0.5) * 2) { this.mode = 'launch'; this.lt = 0; this.lT = T; this.y0 = this.y; this.A = A; this.c = 0; this.vx = side * 1.3; this.vz = -0.8 * Math.min(1, A); this.vroll = -side * 1.4; this.tada = A > 0.4 ? 0.42 : 0; this.kick = Math.min(1, A); }
  resetArms() { for (const a of this.arms) for (let i = 0; i < N; i++) { a.p[i].set(a.s * 0.24, this.y - 0.32 - i * SEG * 0.6, -0.04 * i); a.q[i].copy(a.p[i]); } }

  // physics; hold = squeezing the spring
  step(dt, hold, ev) {
    this.t += dt; const m = this.mode;
    if (hold && m !== 'launch') this.c += (1 - this.c) * (1 - Math.exp(-dt * 8)); else this.c = m === 'launch' ? 0 : damp(this.c, 0, 26, dt);
    if (m === 'in') {
      const n = 4, h = dt / n;
      for (let i = 0; i < n; i++) {
        if (hold) { const ty = lerp(REST, LOW, this.c); this.vy = 0; this.y = damp(this.y, ty, 34, h); }
        else { this.vy += 1500 * (REST + 0.012 - this.y) * h; this.y += this.vy * h; if (this.y > REST) { const v = this.vy; this.y = REST; this.vy = -v * 0.16; if (v > 2.2) ev.bonk(clamp(v / 18)); else this.vy = 0; } }
      }
      this.x = damp(this.x, 0, 9, dt); this.z = damp(this.z, 0, 9, dt); this.vx = this.vz = 0;
    } else if (m === 'launch') {
      this.lt += dt; const t = clamp(this.lt / this.lT), e = 1 - Math.pow(1 - t, 2.6); this.y = lerp(this.y0, this.R + this.A, e); this.x += this.vx * dt; this.z += this.vz * dt;
      if (t >= 1) { this.mode = 'out'; this.vy = 0; }
    } else if (m === 'out') {
      const w2 = 205, d = 3.1, tx = this.mx * 0.4, tz = -Math.max(0, -this.my) * 0.1 + this.my * 0.1;
      if (hold) { this.y = damp(this.y, this.R - 0.8 * this.c, 16, dt); this.vy = 0; }
      else { this.vy += (w2 * (this.R - this.y) - d * this.vy) * dt; this.y += this.vy * dt; }
      this.vx += (92 * (tx - this.x) - 2.5 * this.vx) * dt; this.x += this.vx * dt; this.vz += (92 * (tz - this.z) - 2.7 * this.vz) * dt; this.z += this.vz * dt;
      if (this.pullK > 0) { this.x = damp(this.x, this.pull.x, 14 * this.pullK, dt); this.y = damp(this.y, this.pull.y, 14 * this.pullK, dt); this.z = damp(this.z, this.pull.z, 14 * this.pullK, dt); this.vx = this.vy = this.vz = 0; }
    } else { this.x = damp(this.x, 0, 7, dt); this.z = damp(this.z, 0, 7, dt); this.vx = this.vz = 0; }
    this.vroll += (-120 * this.roll - 5 * this.vroll) * dt; this.roll += this.vroll * dt; this.vpitch += (-160 * this.pitchK - 9 * this.vpitch) * dt; this.pitchK += this.vpitch * dt;
    this.shake = Math.max(0, this.shake - dt * 2.6); this.kick = damp(this.kick, 0, 5.2, dt); this.tada = Math.max(0, this.tada - dt);
  }

  view(dt, rate = 9) {
    const out = smooth(1.05, 1.7, this.y), c = this.cam;
    this.lx = damp(this.lx, this.mx, 11, dt); this.ly = damp(this.ly, this.my, 11, dt);
    this.eye.set(this.x, this.y, this.z + lerp(0.14, 0, out)); c.position.copy(this.eye);
    // aim: her face when out, the works when in
    this.aimS.x = damp(this.aimS.x, this.aim.x, rate, dt); this.aimS.y = damp(this.aimS.y, this.aim.y, rate, dt); this.aimS.z = damp(this.aimS.z, this.aim.z, rate, dt);
    _a.copy(this.aimS).sub(this.eye); const oy = Math.atan2(-_a.x, -_a.z), op = Math.atan2(_a.y, Math.hypot(_a.x, _a.z));
    this.aimW = damp(this.aimW, this.wantAim, this.wantAim ? 13 : 6, dt); const w = this.aimW; const inP = lerp(-0.17, 0.17, this.c) + this.inPitch, yaw = lerp(0, oy, w) - this.lx * lerp(0.62, 0.85, out), pitch = lerp(inP, op, w) + this.ly * lerp(0.62, 0.55, out);
    const s = this.shake * this.shake, t = this.t * 31; const n = (k) => Math.sin(t * (1 + k * 0.37) + k * 2.1) * 0.6 + Math.sin(t * (1.7 + k * 0.21) + k) * 0.4;
    c.rotation.set(clamp(pitch, -1.45, 1.45) + this.pitchK + n(1) * s * 0.05 - this.vy * 0.0035 * out, yaw + n(2) * s * 0.04, this.roll - this.x * 0.16 * out - this.vx * 0.022 * out + n(3) * s * 0.06, 'YXZ');
    const base = (lerp(66, this.outFov || 52, out) - this.c * lerp(7, 5, out) + this.kick * 26 + this.fovK) * clamp(1.25 / c.aspect, 1, 1.3); if (Math.abs(base - c.fov) > 0.01) { c.fov = base; c.updateProjectionMatrix(); }
    c.updateMatrixWorld(true);
    this.body(dt, out);
  }

  body(dt, out) {
    const e = this.eye; this.neck.position.copy(e); this.neck.position.z += 0.05; this.neck.rotation.set(this.z * 0.5, 0, -this.x * 0.5);
    this.neck.visible = e.y > 0.75;
    // coil
    const top = e.y - 0.62, h = Math.max(0.06, top), P = this.coil.attributes.position, Q = this.coil.attributes.normal, nR = this.cT * this.cS + 1; let k = 0; const bx = e.x * 0.8, bz = (e.z) * 0.8;
    for (let i = 0; i < nR; i++) {
      const t = i / (nR - 1), th = t * this.cT * TAU, r = 0.19 + 0.04 * (1 - t), cx = bx * t * t, cz = bz * t * t, cy = 0.05 + h * t, ct = Math.cos(th), st = Math.sin(th), px = cx + r * ct, pz = cz + r * st;
      const slope = h / (this.cT * TAU * r), tl = Math.hypot(1, slope), bnx = -(-st) * slope / tl, bnz = -ct * slope / tl, bny = 1 / tl; // binormal, near enough
      for (let j = 0; j < this.cR; j++) { const a = (j / this.cR) * TAU, ca = Math.cos(a), sa = Math.sin(a), nx = ct * ca + bnx * sa, ny = bny * sa, nz = st * ca + bnz * sa; P.setXYZ(k, px + nx * 0.013, cy + ny * 0.013, pz + nz * 0.013); Q.setXYZ(k, nx, ny, nz); k++; }
    }
    P.needsUpdate = Q.needsUpdate = true;
    // arms: chains with a glove on the end
    const n = Math.max(1, Math.min(4, Math.ceil(dt / 0.0085))), hh = dt / n, cam = this.cam; let jing = 0;
    for (const A of this.arms) {
      _b.set(A.s * 0.2, -0.36, 0.0); const sx = e.x + _b.x, sy = e.y + _b.y, sz = e.z + 0.02;
      if (dt > 0) for (let it = 0; it < n; it++) {
        for (let i = 1; i < N; i++) {
          const p = A.p[i], q = A.q[i], vx = (p.x - q.x) * 0.982, vy = (p.y - q.y) * 0.982, vz = (p.z - q.z) * 0.982; q.copy(p);
          p.x += vx + A.s * 2.2 * hh * hh * (i / N); p.y += vy - 17 * hh * hh * (i === N - 1 ? 1.5 : 1); p.z += vz;
          if (this.tada > 0) { const w = Math.pow(i / (N - 1), 1.2) * 250 * hh * hh; _c.set(A.s * 0.66, 0.02, -0.85).applyQuaternion(cam.quaternion).add(e); p.x += (_c.x - p.x) * w; p.y += (_c.y - p.y) * w; p.z += (_c.z - p.z) * w; }
        }
        A.p[0].set(sx, sy, sz);
        for (let r = 0; r < 7; r++) for (let i = 0; i < N - 1; i++) { const p = A.p[i], q = A.p[i + 1]; _c.copy(q).sub(p); const d = _c.length() || 1e-5, f = (d - SEG) / d; if (i === 0) q.addScaledVector(_c, -f); else { p.addScaledVector(_c, f * 0.5); q.addScaledVector(_c, -f * 0.5); } }
        for (let i = 1; i < N; i++) { const p = A.p[i]; if (p.y < 1.33) { const L = IW - 0.07; if (Math.abs(p.x) < L + 0.25 && Math.abs(p.z) < L + 0.25 && e.y < 1.5) { p.x = clamp(p.x, -L, L); p.z = clamp(p.z, -L + 0.05, L); } if (p.y < 0.12) p.y = 0.12; } _c.copy(p).sub(e); const d = _c.length(); if (d < 0.27) p.addScaledVector(_c, (0.27 - d) / d); if (i > 2 && e.y < 1.2 && p.y > e.y - 0.3 && this.tada <= 0) p.y = lerp(p.y, e.y - 0.3, 0.2); }
      }
      // skin
      const G = A.g.attributes.position, H = A.g.attributes.normal; let u = 0; const tan = _d; let nx = 1, ny = 0, nz = 0;
      for (let i = 0; i < RINGS; i++) {
        const f = (i / (RINGS - 1)) * (N - 1), i1 = Math.min(N - 2, Math.floor(f)), t = f - i1, p0 = A.p[Math.max(0, i1 - 1)], p1 = A.p[i1], p2 = A.p[i1 + 1], p3 = A.p[Math.min(N - 1, i1 + 2)];
        const cr = (a, b, c2, d) => 0.5 * (2 * b + (c2 - a) * t + (2 * a - 5 * b + 4 * c2 - d) * t * t + (3 * b - a - 3 * c2 + d) * t * t * t), dr = (a, b, c2, d) => 0.5 * (c2 - a + 2 * (2 * a - 5 * b + 4 * c2 - d) * t + 3 * (3 * b - a - 3 * c2 + d) * t * t);
        _a.set(cr(p0.x, p1.x, p2.x, p3.x), cr(p0.y, p1.y, p2.y, p3.y), cr(p0.z, p1.z, p2.z, p3.z)); tan.set(dr(p0.x, p1.x, p2.x, p3.x), dr(p0.y, p1.y, p2.y, p3.y), dr(p0.z, p1.z, p2.z, p3.z)).normalize();
        let dt2 = nx * tan.x + ny * tan.y + nz * tan.z; nx -= tan.x * dt2; ny -= tan.y * dt2; nz -= tan.z * dt2; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const bx2 = tan.y * nz - tan.z * ny, by2 = tan.z * nx - tan.x * nz, bz2 = tan.x * ny - tan.y * nx, r = 0.052 + 0.012 * Math.sin((i / RINGS) * Math.PI);
        for (let j = 0; j < RAD; j++) { const a = (j / RAD) * TAU, ca = Math.cos(a), sa = Math.sin(a), X = nx * ca + bx2 * sa, Y = ny * ca + by2 * sa, Z = nz * ca + bz2 * sa; G.setXYZ(u, _a.x + X * r, _a.y + Y * r, _a.z + Z * r); H.setXYZ(u, X, Y, Z); u++; }
      }
      G.needsUpdate = H.needsUpdate = true;
      const pe = A.p[N - 1]; _a.copy(pe).sub(A.p[N - 2]).normalize(); A.gl.position.copy(pe); A.gl.quaternion.setFromUnitVectors(UP, _a);
      const sp = _b.copy(pe).sub(A.q[N - 1]).divideScalar(Math.max(1e-4, hh)); A.gl.userData.f.forEach((q, i) => { q.rotation.x = damp(q.rotation.x, clamp(this.tada > 0 ? -0.25 : 0.5 - sp.length() * 0.06, -0.3, 0.6), 12, dt); });
      const dv = _c.copy(sp).sub(A.lastV).length(); A.lastV.copy(sp); jing = Math.max(jing, dv);
    }
    this.jing = jing;
  }
}

// What everyone else sees.
export function jackDoll() {
  const st = stripes('#c4281f', '#f6ead2');
  return new Doll({
    R: 0.36, head: 'kid', body: 0.5, noseDrop: 60, nose: 0.17, noEars: true,
    face: { skin: '#fbf2e2', iris: '#27506e', brow: '#2a1a14', browW: 13, browLen: 0.8, eyeX: 160, eyeY: 512, rx: 62, ry: 78, ir: 42, lash: 0.9, lip: '#c4231c', lipW: 20, mw: 118, mouthY: 716, blush: '#e23a2a', blushAmt: 0.6 },
    dress: { color: '#ffffff', map: st }, sleeve: '#ffffff', sleeveMap: st, shoulders: 0.42, hand: 1.7, arm: 0.62, fore: 0.6,
    profile: [[0.2, 0.05], [0.3, -0.05], [0.42, -0.25], [0.52, -0.55], [0.46, -0.72], [0.2, -0.76]],
    extras: (D) => {
      D.nose.material = paint('#d3261c', { rough: 0.24, coat: 1, bumpScale: 0.2 });
      const red = cloth('#b8261e'), blue = cloth('#21406b'), gold = metal('#e0ad4c', 0.24), H = D.H;
      const hood = shell(140, 90, (a, e) => { const A = Math.abs((a * 180) / Math.PI), E = (e * 180) / Math.PI, ln = A < 58 ? 48 - Math.pow(A / 58, 3) * 40 : lerp(8, -62, smooth(58, 74, A)), d = V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), q = clamp((E - ln) / 9), p = d.clone().multiply(V(H.wide, H.tall, H.deep)); return q <= 0 ? p.multiplyScalar(0.9) : p.multiplyScalar(1 + 0.13 * Math.sqrt(1 - (1 - q) * (1 - q))); });
      D.hd.add(mesh(hood, red));
      const horn = (pts, m) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), g = new THREE.TubeGeometry(c, 40, 1, 18), p = g.attributes.position; for (let i = 0; i <= 40; i++) { const q = c.getPointAt(i / 40), r = lerp(0.44, 0.07, Math.pow(i / 40, 0.75)); for (let j = 0; j <= 18; j++) { const n = i * 19 + j; _a.fromBufferAttribute(p, n).sub(q).multiplyScalar(r).add(q); p.setXYZ(n, _a.x, _a.y, _a.z); } } g.computeVertexNormals(); D.hd.add(mesh(g, m)); const e = c.getPoint(1); D.hd.add(mesh(ball(0.12, 18, 14), gold, e.x, e.y, e.z)); };
      horn([[-0.35, 0.72, 0], [-0.85, 1.35, 0.02], [-1.45, 1.4, 0.05], [-1.75, 0.85, 0.08]], blue); horn([[0.35, 0.72, 0], [0.85, 1.35, 0.02], [1.45, 1.4, 0.05], [1.75, 0.85, 0.08]], red); horn([[0, 0.85, -0.2], [0.02, 1.6, -0.1], [0.05, 1.95, 0.35], [0.0, 1.55, 0.85]], blue);
      const ruff = shell(180, 20, (a, e) => { const t = e / Math.PI + 0.5, r = 0.1 + t * 0.3; return V(Math.sin(a) * r, Math.sin(a * 15) * 0.055 * t - t * 0.04, Math.cos(a) * r); }); D.body.add(mesh(ruff, Object.assign(cloth('#fbf4e2'), { side: THREE.DoubleSide }), 0, 0.02, 0));
      for (const a of D.A) a.hand.g.traverse((m) => { if (m.isMesh) m.material = paint('#fbf6ec', { rough: 0.7, coat: 0.1 }); });
    },
  });
}
