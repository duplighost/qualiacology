// The box. Outside: her father's paintwork. Inside: a tin sky, a music box, a latch.
// The jack looks towards -z. The lid is hinged behind him. The crank is on his left.
import * as THREE from 'three';
import { V, TAU, clamp, lerp, damp, smooth, deg, rng, canvas, tex, paint, cloth, metal, mesh, box, ball, cyl, latheSmooth, caps, torus, tube, letters, woodCanvas, merge, at, shade } from './kit.js';
import { TUNE, POP_AT, TUNE_LEN } from './tune.js';

export const IW = 0.7, IH = 1.36, WT = 0.06; // inner half width, inner height, wall
const HOLE = { x: 0, y: 1.0, r: 0.07 };
const CY = { x: -0.07, y: 0.42, z: -0.44, r: 0.15, len: 0.96 };
const PLUCK = deg(100);

// Lights in the room stop at the walls of the box unless the lid is open.
export const gate = { uOpen: { value: 0 } };
function inside(m) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uOpen = gate.uOpen;
    let a = THREE.ShaderChunk.lights_fragment_begin, b = THREE.ShaderChunk.lights_fragment_maps;
    a = a.replace('getSpotLightInfo( spotLight, geometryPosition, directLight );', 'getSpotLightInfo( spotLight, geometryPosition, directLight ); directLight.color *= uOpen;')
      .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= uOpen;')
      .replace(/irradiance \+= getHemisphereLightIrradiance\( hemisphereLights\[ i \], geometryNormal \);/, 'irradiance += uOpen * getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );');
    b = b.replace(/iblIrradiance \+= getIBLIrradiance\( geometryNormal \);/, 'iblIrradiance += ( 0.03 + 0.97 * uOpen ) * getIBLIrradiance( geometryNormal );')
      .replace('radiance += iblRadiance;', 'radiance += ( 0.17 + 0.83 * uOpen ) * iblRadiance;')
      .replace('clearcoatRadiance += getIBLRadiance(', 'clearcoatRadiance += ( 0.035 + 0.965 * uOpen ) * getIBLRadiance(');
    s.fragmentShader = 'uniform float uOpen;\n' + s.fragmentShader.replace('#include <lights_fragment_begin>', a).replace('#include <lights_fragment_maps>', b);
  };
  return m;
}

function star(x, X, Y, r, rot = 0, k = 0.44) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * k : r; x[i ? 'lineTo' : 'moveTo'](X + Math.cos(a) * q, Y + Math.sin(a) * q); } x.closePath(); }

// dark blue paper with gold foil stars
function skyPaper(size, seed, scale = 1) {
  const S = size, c = canvas(S, S), m = canvas(S, S), x = c.getContext('2d'), y = m.getContext('2d'), R = rng(seed);
  x.fillStyle = '#1b2a57'; x.fillRect(0, 0, S, S); y.fillStyle = 'rgb(0,235,0)'; y.fillRect(0, 0, S, S);
  for (let i = 0; i < 1500; i++) { x.fillStyle = R() < 0.5 ? 'rgba(8,12,40,.10)' : 'rgba(80,110,190,.07)'; const r = 4 + R() * 40; x.beginPath(); x.arc(R() * S, R() * S, r, 0, TAU); x.fill(); }
  const put = (X, Y, r, a) => { x.fillStyle = '#e2b04a'; star(x, X, Y, r, a); x.fill(); y.fillStyle = 'rgb(0,80,255)'; star(y, X, Y, r, a); y.fill(); };
  const n = Math.round(74 * scale), pts = [];
  for (let i = 0; i < 4000 && pts.length < n; i++) { const X = R() * S, Y = R() * S, r = (R() < 0.2 ? 17 : R() < 0.5 ? 10 : 6) * (S / 1024) * 1.5; if (pts.every((p) => Math.hypot(p[0] - X, p[1] - Y) > (p[2] + r) * 1.9)) { pts.push([X, Y, r]); put(X, Y, r, R() * TAU); } }
  for (let i = 0; i < 130; i++) { const X = R() * S, Y = R() * S, r = (0.9 + R() * 1.4) * (S / 1024) * 1.5; x.fillStyle = '#d9a945'; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); y.fillStyle = 'rgb(0,90,255)'; y.beginPath(); y.arc(X, Y, r, 0, TAU); y.fill(); }
  return [c, m];
}
function paperMat(seed, rx = 1, ry = 1) { const [c, m] = skyPaper(1024, seed), t = tex(c, { repeat: [rx, ry] }), mm = tex(m, { data: true, repeat: [rx, ry] }); return inside(new THREE.MeshStandardMaterial({ map: t, metalnessMap: mm, roughnessMap: mm, metalness: 1, roughness: 1, side: THREE.DoubleSide })); }

const wallShape = (w, h, hole) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.lineTo(-w, h); s.closePath(); if (hole) { const p = new THREE.Path(); p.absarc(hole.x, hole.y, hole.r, 0, TAU, true); s.holes.push(p); } return s; };
function planarUV(g, w, h) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + w) / (2 * w), p.getY(i) / h); return g; }

// ---------- what he painted on it
export function frontPanel() {
  return canvas(1024, 1024, (x, S) => {
    x.drawImage(woodCanvas('#8e2a22', '#5b1714', 8), 0, 0);
    x.globalAlpha = 0.86; x.fillStyle = '#a5322a'; x.fillRect(0, 0, S, S); x.globalAlpha = 1;
    const R = rng(3); for (let i = 0; i < 260; i++) { x.strokeStyle = R() < 0.5 ? 'rgba(255,170,130,.05)' : 'rgba(70,8,8,.07)'; x.lineWidth = 6 + R() * 16; const Y = R() * S; x.beginPath(); x.moveTo(R() * S, Y); x.lineTo(R() * S, Y + (R() - 0.5) * 20); x.stroke(); }
    // border
    x.strokeStyle = '#e9c26a'; x.lineWidth = 14; x.strokeRect(46, 46, S - 92, S - 92); x.lineWidth = 4; x.strokeRect(70, 70, S - 140, S - 140);
    x.fillStyle = '#e9c26a'; for (const [X, Y] of [[46, 46], [S - 46, 46], [46, S - 46], [S - 46, S - 46]]) { x.beginPath(); x.arc(X, Y, 24, 0, TAU); x.fill(); }
    // the star with the peephole in it
    const sx = S / 2, sy = S * (1 - HOLE.y / IH); x.fillStyle = '#5a1512'; star(x, sx + 8, sy + 10, 158, 0, 0.46); x.fill(); x.fillStyle = '#f0c45e'; star(x, sx, sy, 158, 0, 0.46); x.fill();
    x.fillStyle = '#fbe6a8'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a) * 150, sy + Math.sin(a) * 150); x.lineTo(sx + Math.cos(a + TAU / 10) * 70, sy + Math.sin(a + TAU / 10) * 70); x.closePath(); x.globalAlpha = 0.6; x.fill(); } x.globalAlpha = 1;
    for (const [X, Y, r] of [[170, 160, 22], [250, 262, 13], [856, 170, 18], [770, 268, 14], [150, 330, 10], [880, 332, 11]]) { x.fillStyle = '#f0c45e'; star(x, X, Y, r, 0.2); x.fill(); }
    const word = (t, y, h, gap) => { const w = letters(x, t, 0, 0, h, { measure: true, gap, jit: 0 }), X = (S - w) / 2; const o = { gap, jit: 0.05, seed: 11 }; x.strokeStyle = '#45100e'; letters(x, t, X + 9, y + 11, h, { ...o, w: 0.27 }); x.strokeStyle = '#fbf0d2'; letters(x, t, X, y, h, { ...o, w: 0.2 }); x.strokeStyle = 'rgba(214,150,70,.55)'; letters(x, t, X + 3, y + 5, h, { ...o, w: 0.05 }); };
    word('SURPRISE', 474, 150, 0.235); word('ME', 706, 196, 0.26);
  });
}
function sidePanel(seed) {
  return canvas(512, 512, (x, S) => {
    x.fillStyle = '#a5322a'; x.fillRect(0, 0, S, S); const n = 4, w = S / n;
    x.fillStyle = '#21406b'; for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) if ((i + j) & 1) { x.beginPath(); x.moveTo(i * w + w / 2, j * w - w * 0.0); x.lineTo(i * w + w * 1.0, j * w + w / 2); x.lineTo(i * w + w / 2, j * w + w); x.lineTo(i * w, j * w + w / 2); x.closePath(); x.fill(); }
    x.fillStyle = '#f0c45e'; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { x.beginPath(); x.arc(i * w, j * w + w / 2, 7, 0, TAU); x.fill(); }
    const R = rng(seed); for (let i = 0; i < 200; i++) { x.strokeStyle = R() < 0.5 ? 'rgba(255,220,170,.05)' : 'rgba(20,6,10,.08)'; x.lineWidth = 3 + R() * 9; const Y = R() * S, X = R() * S; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 60 + R() * 160, Y + (R() - 0.5) * 12); x.stroke(); }
    x.strokeStyle = '#e9c26a'; x.lineWidth = 9; x.strokeRect(20, 20, S - 40, S - 40);
  });
}

export class Box {
  constructor() {
    const g = (this.g = new THREE.Group());
    // walls: painted boards, papered inside
    const front = tex(frontPanel()), pMat = paint('#fff', { map: front, bumpScale: 1.3 }), side = paint('#fff', { map: tex(sidePanel(4)), bumpScale: 1.3 });
    this.outMats = [pMat, side];
    const W = IW + WT, wall = (hole) => { const e = new THREE.ExtrudeGeometry(wallShape(W, IH, hole), { depth: WT, bevelEnabled: false, curveSegments: 28 }); return planarUV(e, W, IH); };
    const wood = inside(new THREE.MeshStandardMaterial({ map: tex(woodCanvas('#b98a58', '#6d4522', 12, 0, 512, 512)), roughness: 0.8 })); this.wood = wood;
    const f = mesh(wall(HOLE), pMat, 0, 0, -IW, { r: [0, Math.PI, 0] }); g.add(f);
    g.add(mesh(wall(), side, 0, 0, IW), mesh(wall(), side, -IW, 0, 0, { r: [0, -Math.PI / 2, 0] }), mesh(wall(), side, IW, 0, 0, { r: [0, Math.PI / 2, 0] }));
    const pf = paperMat(21), ps = paperMat(22), pl = paperMat(23);
    const inn = (mat, x, z, ry, hole) => { const q = new THREE.ShapeGeometry(wallShape(IW, IH, hole), 28); planarUV(q, IW, IH); const m = mesh(q, mat, x, 0, z, { r: [0, ry, 0], cast: false }); g.add(m); return m; };
    inn(pf, 0, -IW + 0.003, 0, HOLE); inn(pl, 0, IW - 0.003, Math.PI); inn(ps, -IW + 0.003, 0, Math.PI / 2); inn(ps, IW - 0.003, 0, -Math.PI / 2);
    g.add(mesh(box(W * 2 + 0.04, 0.07, W * 2 + 0.04), paint('#21406b'), 0, 0.0, 0)); const fl = mesh(new THREE.PlaneGeometry(IW * 2, IW * 2), wood, 0, 0.038, 0, { r: [-Math.PI / 2, 0, 0], cast: false }); g.add(fl);
    // top rim, bare wood where the lid has rubbed it
    for (const [w, d, x, z] of [[W * 2, WT, 0, -W + WT / 2], [W * 2, WT, 0, W - WT / 2], [WT, W * 2, -W + WT / 2, 0], [WT, W * 2, W - WT / 2, 0]]) { const r = mesh(new THREE.PlaneGeometry(w, d), wood, x, IH + 0.001, z, { r: [-Math.PI / 2, 0, 0], cast: false }); g.add(r); }

    this.buildLid(W); this.buildWorks(); this.buildLight();
    this.lidA = 0; this.lidV = 0; this.latched = true; this.lidMax = deg(4); this.stop = deg(112); this.broken = false;
    this.bend = 0; this.items = {}; this.buildItems();
    this.phase = 0; this.angle = 0; this.ring = new Float32Array(this.teeth.length);
  }

  buildLid(W) {
    const L = (this.lid = new THREE.Group()); L.position.set(0, IH, W); this.g.add(L);
    const top = tex(sidePanel(9)); const m = paint('#fff', { map: top, bumpScale: 1.3 });
    const b = mesh(box(W * 2 + 0.05, 0.075, W * 2 + 0.05), paint('#a5322a'), 0, 0.045, -W); L.add(b);
    L.add(mesh(new THREE.PlaneGeometry(W * 2 - 0.05, W * 2 - 0.05), m, 0, 0.0835, -W, { r: [-Math.PI / 2, 0, 0], cast: false }));
    // under the paper, in pencil
    this.lidWood = woodCanvas('#c09464', '#7a5230', 14, 0, 1024, 1024);
    { const x = this.lidWood.getContext('2d'); const row = (t, y, h, X) => { for (const [o, a, w] of [[0, 0.8, 0.075], [2, 0.34, 0.1], [-2, 0.28, 0.06]]) { x.strokeStyle = `rgba(38,34,38,${a})`; letters(x, t, X + o, y + o * 0.7, h, { gap: 0.24, w, jit: 0.07, seed: 5 }); } }; row('MAKE', 176, 178, 196); row('HER', 430, 170, 330); row('LAUGH', 676, 184, 132); }
    const [pc, pm] = skyPaper(1024, 33); this.lidPaper = pc; this.lidFoil = pm; this.holes = canvas(1024, 1024, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 1024, 1024); }); this.tears = 0;
    this.lidC = canvas(1024, 1024); this.lidMC = canvas(1024, 1024); this.lidT = tex(this.lidC); this.lidMT = tex(this.lidMC, { data: true });
    this.lidMat = inside(new THREE.MeshStandardMaterial({ map: this.lidT, metalnessMap: this.lidMT, roughnessMap: this.lidMT, metalness: 1, roughness: 1 }));
    const u = mesh(new THREE.PlaneGeometry(IW * 2, IW * 2), this.lidMat, 0, 0.0045, -W, { r: [Math.PI / 2, 0, Math.PI], cast: false });
    // looking up, the writing is the right way round
    u.rotation.set(Math.PI / 2, 0, 0);
    L.add(u); this.under = u; this.paintLid();
    // keeper that the latch holds
    const brass = metal('#c99a45', 0.34); this.keeper = new THREE.Group(); this.keeper.position.set(0.36, 0, -W * 2 + 0.13); this.keeper.add(mesh(box(0.07, 0.016, 0.09), brass, 0, -0.004, 0), mesh(torus(0.024, 0.0075, 20, 8), brass, 0, -0.03, 0)); L.add(this.keeper);
  }
  paintLid() {
    const x = this.lidC.getContext('2d'), y = this.lidMC.getContext('2d'), S = 1024;
    x.globalCompositeOperation = 'source-over'; x.drawImage(this.lidWood, 0, 0); y.globalCompositeOperation = 'source-over'; y.fillStyle = 'rgb(0,215,0)'; y.fillRect(0, 0, S, S);
    const cut = (src) => canvas(S, S, (c) => { c.drawImage(src, 0, 0); c.globalCompositeOperation = 'destination-in'; c.drawImage(this.holes, 0, 0); });
    // torn edge first, then the paper just inside it
    const edge = canvas(S, S, (c) => { c.drawImage(this.holes, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#d8d2c4'; c.fillRect(0, 0, S, S); });
    x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 14; x.shadowOffsetY = 5; x.drawImage(edge, 0, 0); x.restore();
    const p = cut(this.lidPaper); x.drawImage(p, 0, 0); y.drawImage(cut(this.lidFoil), 0, 0);
    this.lidT.needsUpdate = true; this.lidMT.needsUpdate = true;
  }
  // every knock of the head wears the paper through a bit more
  tear(px, py, r) {
    const h = this.holes.getContext('2d'), R = rng(100 + this.tears * 7); h.globalCompositeOperation = 'destination-out'; h.fillStyle = '#000';
    h.beginPath(); const n = 34, el = 0.7 + R() * 0.4; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = r * (0.72 + R() * 0.42); h[i ? 'lineTo' : 'moveTo'](px + Math.cos(a) * q, py + Math.sin(a) * q * el); } h.closePath(); h.fill();
    for (let i = 0; i < 5; i++) { const a = R() * TAU; h.beginPath(); h.moveTo(px + Math.cos(a) * r * 0.6, py + Math.sin(a) * r * 0.5); h.lineTo(px + Math.cos(a - 0.12) * r * 0.7, py + Math.sin(a - 0.12) * r * 0.7); h.lineTo(px + Math.cos(a) * r * (1.2 + R() * 0.6), py + Math.sin(a) * r * (1 + R() * 0.5)); h.closePath(); h.fill(); }
    this.tears++; this.paintLid();
  }
  stripLid() { const h = this.holes.getContext('2d'); for (const [X, Y, r] of [[300, 260, 190], [560, 270, 190], [720, 300, 150], [440, 510, 180], [610, 520, 150], [270, 770, 190], [500, 780, 190], [740, 780, 200], [860, 700, 110], [880, 790, 150]]) { this.tear(X, Y, r); } }

  buildWorks() {
    const g = this.g, brass = inside(metal('#cf9f49', 0.3)), steel = inside(metal('#b9bcc4', 0.24)), dark = inside(metal('#5a4630', 0.5)); this.brass = brass;
    // drum with every note of the tune on it
    const D = (this.drum = new THREE.Group()); D.position.set(CY.x, CY.y, CY.z); g.add(D);
    { // ruled like the real thing
      const dc = canvas(1024, 1024, (x, w, h) => { x.fillStyle = '#d6a650'; x.fillRect(0, 0, w, h); const R = rng(2); for (let i = 0; i < 700; i++) { x.fillStyle = R() < 0.5 ? 'rgba(90,50,10,.05)' : 'rgba(255,236,170,.06)'; x.fillRect(R() * w, R() * h, 2 + R() * 90, 1 + R() * 3); } for (let i = 0; i < 48; i++) { x.fillStyle = i % 6 ? 'rgba(70,38,8,.3)' : 'rgba(60,30,6,.75)'; x.fillRect((i / 48) * w, 0, i % 6 ? 2.5 : 6, h); } for (let i = 0; i < 18; i++) { x.fillStyle = 'rgba(60,30,6,.28)'; x.fillRect(0, (i / 18) * h, w, 2); } });
      const dm = inside(new THREE.MeshStandardMaterial({ map: tex(dc), metalness: 0.82, roughness: 0.36 })); D.add(mesh(cyl(CY.r, CY.r, CY.len, 72), dm, 0, 0, 0, { r: [0, 0, Math.PI / 2] })); }
    for (const k of [-1, 1]) D.add(mesh(cyl(CY.r * 1.06, CY.r * 1.06, 0.02, 60), dark, k * (CY.len / 2 + 0.008), 0, 0, { r: [0, 0, Math.PI / 2] }));
    const pins = []; const pg = new THREE.CylinderGeometry(0.0062, 0.0105, 0.042, 10); pg.translate(0, 0.018, 0);
    const pitches = [...new Set(TUNE.map((n) => n[1]))].sort((a, b) => a - b); this.pitchX = {}; const n = pitches.length, x0 = -0.44, x1 = 0.24; pitches.forEach((p, i) => (this.pitchX[p] = lerp(x0, x1, i / (n - 1))));
    for (const [t, p] of TUNE) { const a = -(t / TUNE_LEN) * TAU; pins.push([pg, new THREE.Matrix4().makeTranslation(this.pitchX[p], 0, 0).multiply(new THREE.Matrix4().makeRotationX(-a)).multiply(new THREE.Matrix4().makeTranslation(0, CY.r, 0))]); }
    D.add(mesh(merge(pins), steel));
    // the red one
    const ra = -(POP_AT / TUNE_LEN) * TAU; const red = inside(paint('#d0201b', { coat: 1, rough: 0.25 })); red.emissive = new THREE.Color('#ff2a18'); red.emissiveIntensity = 0.06; this.redM = red;
    const rp = new THREE.Group(); rp.rotation.x = -ra; const rm = mesh(caps(0.022, 0.05, 12), red, 0.43, CY.r + 0.02, 0); rp.add(rm); rp.add(mesh(cyl(0.032, 0.036, 0.014, 20), brass, 0.43, CY.r + 0.004, 0)); D.add(rp);
    for (const [x, yy] of [[-0.62, 0], [0.5, 0]]) g.add(mesh(box(0.035, CY.y + 0.06, 0.12), dark, CY.x + x + 0.05, (CY.y + 0.06) / 2, CY.z));
    // gears to the crank
    const gear = (r, teeth, w) => { const L = [[cyl(r, r, w, 48), null]]; for (let i = 0; i < teeth; i++) { const a = (i / teeth) * TAU; L.push([new THREE.BoxGeometry(0.014, w, 0.02), new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(r + 0.004, 0, 0))]); } return merge(L.map(([q, m]) => [q, m || new THREE.Matrix4()])); };
    this.gearA = mesh(gear(0.15, 40, 0.022), brass, CY.x - CY.len / 2 - 0.03, CY.y, CY.z, { r: [0, 0, Math.PI / 2] }); this.gearB = mesh(gear(0.03, 9, 0.03), steel, CY.x - CY.len / 2 - 0.03, CY.y + 0.186, CY.z, { r: [0, 0, Math.PI / 2] });
    this.gA = new THREE.Group(); this.gB = new THREE.Group(); for (const [G, m] of [[this.gA, this.gearA], [this.gB, this.gearB]]) { G.position.copy(m.position); m.position.set(0, 0, 0); G.add(m); g.add(G); }
    // comb
    const comb = new THREE.Group(); comb.position.set(CY.x, CY.y + CY.r * Math.sin(PLUCK) + 0.012, CY.z + CY.r * Math.cos(PLUCK)); g.add(comb); this.teeth = [];
    comb.add(mesh(box(0.76, 0.03, 0.09), steel, (x0 + x1) / 2, 0.0, -0.15)); for (const k of [-0.3, 0.02, 0.18]) comb.add(mesh(cyl(0.014, 0.014, 0.012, 14), brass, k, 0.02, -0.16));
    comb.add(mesh(box(0.76, 0.42, 0.07), dark, (x0 + x1) / 2, -0.22, -0.155));
    pitches.forEach((p, i) => { const q = new THREE.Group(), l = 0.125 - i * 0.0012; q.position.set(this.pitchX[p], 0.006, -0.105); const t = mesh(new THREE.BoxGeometry(0.028, 0.0055, l), steel, 0, 0, l / 2); q.add(t); q.userData.p = p; comb.add(q); this.teeth.push(q); });
    this.toothOf = Object.fromEntries(pitches.map((p, i) => [p, i]));
    // lever and latch
    const lv = (this.lever = new THREE.Group()); lv.position.set(CY.x + 0.43, CY.y + CY.r + 0.045, CY.z - 0.035); g.add(lv);
    lv.add(mesh(ball(0.021, 14, 10), brass)); lv.add(mesh(tube([[0, 0, 0], [0, 0.18, -0.01], [0, 0.42, -0.07], [0, 0.655, -0.155]], 0.0085, 26, 8), brass));
    for (const y of [0.24, 0.5]) g.add(mesh(torus(0.017, 0.006, 16, 6), dark, CY.x + 0.43, lv.position.y + y, -IW + 0.06 + (0.6 - y) * 0.12, { r: [Math.PI / 2, 0, 0] }));
    const h = (this.hook = new THREE.Group()); h.position.set(0.36, IH - 0.085, -IW + 0.045); g.add(h);
    this.hookM = mesh(tube([[0, 0, 0], [0, 0.03, 0.005], [0, 0.058, 0.03], [0, 0.056, 0.058], [0, 0.036, 0.062]], 0.0095, 26, 8), brass); h.add(this.hookM); h.add(mesh(cyl(0.02, 0.02, 0.05, 16), brass, 0, 0, 0, { r: [0, 0, Math.PI / 2] }));
    this.plate = mesh(box(0.15, 0.12, 0.014), brass, 0.36, IH - 0.095, -IW + 0.014); g.add(this.plate); this.screws = []; for (const [x, y] of [[-0.055, 0.04], [0.055, 0.04], [-0.055, -0.04], [0.055, -0.04]]) { const s = mesh(cyl(0.011, 0.011, 0.012, 12), steel, 0.36 + x, IH - 0.095 + y, -IW + 0.026, { r: [Math.PI / 2, 0, 0] }); s.add(mesh(new THREE.BoxGeometry(0.018, 0.004, 0.003), dark, 0, 0.007, 0)); g.add(s); this.screws.push(s); }
    // the crank itself, outside
    const c = (this.crank = new THREE.Group()); c.position.set(-IW - WT, CY.y + 0.186, CY.z); g.add(c); const gold = metal('#c99a45', 0.32), red2 = paint('#d23a2a', { coat: 1, rough: 0.3 });
    c.add(mesh(cyl(0.04, 0.05, 0.03, 24), gold, -0.015, 0, 0, { r: [0, 0, Math.PI / 2] })); c.add(mesh(cyl(0.016, 0.016, 0.12, 14), gold, -0.06, 0, 0, { r: [0, 0, Math.PI / 2] })); c.add(mesh(box(0.024, 0.27, 0.05), gold, -0.115, 0.12, 0)); c.add(mesh(cyl(0.013, 0.013, 0.2, 12), gold, -0.2, 0.235, 0, { r: [0, 0, Math.PI / 2] })); this.knob = mesh(latheSmooth([[0.001, -0.075], [0.036, -0.07], [0.043, -0.02], [0.036, 0.03], [0.046, 0.065], [0.001, 0.085]], 24, 24), red2, -0.235, 0.235, 0, { r: [0, 0, Math.PI / 2] }); c.add(this.knob);
  }

  buildLight() {
    const g = this.g; this.seam = new THREE.Color('#ffd9a0'); this.seamK = 1; this.holeK = 1;
    // glow in the cracks round the lid
    const m = (this.seamM = new THREE.MeshBasicMaterial({ color: '#fff' })); this.seams = [];
    for (const [w, d, x, z] of [[IW * 2, 0.006, 0, -IW + 0.004], [0.005, IW * 2, -IW + 0.004, 0], [0.005, IW * 2, IW - 0.004, 0]]) { const s = mesh(new THREE.BoxGeometry(w, 0.005, d), m, x, IH - 0.0045, z, { cast: false, recv: false }); g.add(s); this.seams.push(s); }
    // shafts of dusty light
    const sm = (this.shaftM = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uC: { value: new THREE.Color() }, uT: { value: 0 }, uK: { value: 0.2 }, uSweep: { value: 0 } },
      vertexShader: 'attribute float aS; varying vec2 vU; varying float vS; void main(){ vU = uv; vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
      fragmentShader: 'varying vec2 vU; varying float vS; uniform vec3 uC; uniform float uT, uK, uSweep; float h( float n ){ return fract( sin( n ) * 43758.5453 ); } float n1( float x ){ float i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f ); return mix( h( i ), h( i + 1. ), f ); } void main(){ float a = pow( max( 1. - vU.y, 0. ), 1.5 ) * smoothstep( 0., .06, vU.y ) * smoothstep( 0., .35, vU.x ) * smoothstep( 1., .65, vU.x ); float d = .5 + .5 * n1( vU.y * 9. - uT * .22 + vS * 7. ) * n1( vU.x * 5. + vS * 3. + uT * .1 ); float w = .55 + .45 * sin( uT * ( .3 + .2 * vS ) + vS * 5. ); gl_FragColor = vec4( uC * a * d * uK * w, 1. ); }',
    }));
    const P = [], U = [], I = [], S = []; const R = rng(8); let k = 0;
    for (let i = 0; i < 9; i++) { const x = -0.62 + (i / 8) * 1.24 + (R() - 0.5) * 0.05, w = 0.05 + R() * 0.09, dx = (R() - 0.5) * 0.25, z1 = -0.18 + R() * 0.55, y1 = 0.05 + R() * 0.2; P.push(x - w / 2, IH, -IW + 0.006, x + w / 2, IH, -IW + 0.006, x + w * 1.3 + dx, y1, z1, x - w * 1.3 + dx, y1, z1); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); for (let j = 0; j < 4; j++) S.push(i * 1.3); k += 4; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); sg.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); sg.setIndex(I); this.shafts = mesh(sg, sm, 0, 0, 0, { cast: false, recv: false }); g.add(this.shafts);
    // beam through the peephole
    const bm = (this.beamM = sm.clone()); bm.vertexShader = 'attribute float aS; varying vec2 vU; varying float vF; void main(){ vU = uv; vec4 m = modelViewMatrix * vec4( position, 1. ); vF = abs( dot( normalize( normalMatrix * normal ), normalize( -m.xyz ) ) ); gl_Position = projectionMatrix * m; }'; bm.fragmentShader = 'varying vec2 vU; varying float vF; uniform vec3 uC; uniform float uT, uK; void main(){ float a = pow( max( 1. - vU.y, 0. ), 1.7 ) * smoothstep( .15, .95, vF ); gl_FragColor = vec4( uC * a * uK * ( .9 + .1 * sin( uT * .7 ) ), 1. ); }'; const bg = new THREE.CylinderGeometry(HOLE.r * 0.95, HOLE.r * 2.4, 1.3, 28, 1, true); bg.translate(0, -0.65, 0); { const uv = bg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, 1 - uv.getY(i)); } const sA = new Float32Array(bg.attributes.position.count).fill(2); bg.setAttribute('aS', new THREE.BufferAttribute(sA, 1)); this.beam = mesh(bg, bm, HOLE.x, HOLE.y, -IW + 0.01, { cast: false, recv: false }); this.beam.rotation.set(-Math.PI / 2 + 0.42, 0, 0); g.add(this.beam);
    // point lights live only in here
    this.leak = new THREE.PointLight('#ffd9a0', 0.5, 1.7, 1.6); this.leak.position.set(0, IH - 0.1, -IW + 0.12); this.pin = new THREE.PointLight('#ffd9a0', 0.12, 1.3, 1.6); this.pin.position.set(HOLE.x, HOLE.y, -IW + 0.22); this.fill = new THREE.PointLight('#7f93d0', 0.075, 1.6, 1.3); this.fill.position.set(-0.42, 1.0, 0.34); this.low = new THREE.PointLight('#ffb870', 0.05, 1.2, 1.4); this.low.position.set(0.46, 0.62, -0.02); g.add(this.low);
    g.add(this.leak, this.pin, this.fill);
    // motes
    const n = 160, mp = new Float32Array(n * 3), ms = new Float32Array(n); for (let i = 0; i < n; i++) { mp[i * 3] = (R() - 0.5) * 1.3; mp[i * 3 + 1] = R() * 1.3; mp[i * 3 + 2] = -0.66 + R() * 1.0; ms[i] = R(); }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mg.setAttribute('aS', new THREE.BufferAttribute(ms, 1));
    this.moteM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color() }, uK: { value: 1 }, uH: { value: 900 } }, vertexShader: 'attribute float aS; uniform float uT, uH; varying float vA; void main(){ vec3 p = position; p.y = mod( p.y - uT * ( .012 + aS * .02 ), 1.3 ); p.x += sin( uT * .31 + aS * 40. ) * .05; p.z += cos( uT * .23 + aS * 70. ) * .05; vec4 m = modelViewMatrix * vec4( p, 1. ); gl_Position = projectionMatrix * m; float lit = smoothstep( .75, .0, abs( ( 1.36 - p.y ) * .62 - ( p.z + .7 ) ) ); vA = lit * ( .25 + .75 * aS ) * smoothstep( .08, .3, -m.z ); gl_PointSize = uH * .0035 * ( .5 + aS ) / max( .12, -m.z ); }', fragmentShader: 'varying float vA; uniform vec3 uC; uniform float uK; void main(){ float d = length( gl_PointCoord - .5 ); gl_FragColor = vec4( uC * smoothstep( .5, .1, d ) * vA * uK, 1. ); }' });
    this.motes = new THREE.Points(mg, this.moteM); this.motes.frustumCulled = false; g.add(this.motes);
  }

  buildItems() {
    const g = this.g, I = this.items;
    // a marble that rolls whenever the box is knocked
    const gl = canvas(256, 128, (x) => { x.fillStyle = '#1c6e8c'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 6; i++) { x.strokeStyle = ['#f3e9c8', '#e0662f', '#0d3b57'][i % 3]; x.lineWidth = 13; x.beginPath(); for (let X = -10; X <= 266; X += 8) x.lineTo(X, 18 + i * 20 + Math.sin(X * 0.0491 + i) * 16); x.stroke(); } });
    I.marble = mesh(ball(0.052, 28, 20), inside(new THREE.MeshPhysicalMaterial({ map: tex(gl), roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 })), 0.3, 0.092, -0.1); this.mb = { x: 0.34, z: 0.1, vx: 0, vz: 0 };
    // a tooth
    I.tooth = mesh(latheSmooth([[0.001, 0.04], [0.02, 0.036], [0.026, 0.012], [0.02, -0.012], [0.012, -0.03], [0.001, -0.034]], 16, 16), inside(paint('#fdf8ec', { coat: 1, rough: 0.2 })), 0.5, 0.062, -0.12, { r: [1.3, 0, 0.5] });
    // a folded letter with a kiss on it
    const lt = canvas(512, 340, (x, w, h) => { x.fillStyle = '#efe4cb'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(120,96,66,.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 0); x.lineTo(w / 2, h * 0.56); x.lineTo(w, 0); x.stroke(); x.fillStyle = 'rgba(200,40,60,.85)'; for (const k of [-1, 1]) { x.beginPath(); x.ellipse(w / 2 + 6, h * 0.6 + k * 15, 46, 18, k * 0.1 - 0.12, 0, TAU); x.fill(); } x.strokeStyle = '#efe4cb'; x.lineWidth = 5; x.beginPath(); x.moveTo(w / 2 - 44, h * 0.62); x.quadraticCurveTo(w / 2, h * 0.58, w / 2 + 56, h * 0.58); x.stroke(); });
    I.letter = mesh(box(0.4, 0.012, 0.27), inside(new THREE.MeshStandardMaterial({ color: '#efe4cb', roughness: 0.9 })), -0.42, 0.06, 0.2, { r: [0, 0.5, 0] }); const lf = mesh(new THREE.PlaneGeometry(0.39, 0.26), inside(new THREE.MeshStandardMaterial({ map: tex(lt), roughness: 0.9 })), 0, 0.0075, 0, { r: [-Math.PI / 2, 0, 0], cast: false }); I.letter.add(lf);
    for (const k in I) { I[k].visible = false; g.add(I[k]); }
  }

  knobPos(out = V()) { return this.knob.getWorldPosition(out); }
  // turn everything to where the tune is
  setPhase(ph) {
    this.phase = ph; const a = (ph / TUNE_LEN) * TAU; this.drum.rotation.x = -(a + PLUCK - Math.PI / 2); // a pin at t sits at the comb when ph = t
    this.gA.rotation.x = this.drum.rotation.x; this.gB.rotation.x = a * 8; this.crank.rotation.x = a * 8;
  }
  pluck(p, v = 1) { const i = this.toothOf[p]; if (i !== undefined) this.ring[i] = v; }
  setBend(k) { // the latch gives up a little at a time
    this.bend = k; this.hookM.rotation.set(k * 0.5, 0, k * 0.5); this.plate.rotation.z = -k * 0.22; this.plate.position.y = IH - 0.095 - k * 0.018; this.lidMax = deg(lerp(4, 13, k));
    this.screws.forEach((s, i) => { s.visible = k < [1.1, 0.9, 0.35, 0.7][i]; });
  }
  tripLever(k) { this.lever.position.y = CY.y + CY.r + 0.045 + k * 0.03; this.hook.rotation.x = k * 0.7; }

  update(dt, time, open) {
    // the lid is a real, heavy thing
    if (!this.lidHeld) {
      const max = this.latched ? this.lidMax : this.stop, grav = Math.cos(this.lidA) * 26; if (this.latched) this.over = false; else if (this.lidA > deg(105)) this.over = true;
      this.lidV -= grav * dt; this.lidV *= 1 - dt * 0.7; this.lidA += this.lidV * dt;
      if (this.lidA < 0) { const hit = -this.lidV; this.lidA = 0; this.lidV = hit * 0.24; if (hit < 0.5) this.lidV = 0; else this.onLid && this.onLid('fall', hit); }
      if (this.lidA > max) { const hit = this.lidV; this.lidA = max; this.lidV = -hit * (this.latched ? 0.32 : 0.2); if (hit > 0.6) this.onLid && this.onLid(this.latched ? 'latch' : 'stop', hit); }
    }
    if (this.over && !this.lidHeld && this.lidA < deg(97)) { this.lidA = deg(97); this.lidV = Math.abs(this.lidV) * 0.3; } // once it's thrown back it stays back
    this.lid.rotation.x = this.lidA;
    // teeth ring
    for (let i = 0; i < this.ring.length; i++) { const v = this.ring[i]; if (v > 0.002) { this.ring[i] = v * Math.exp(-dt * 7); this.teeth[i].rotation.x = Math.sin(time * 190 + i) * v * 0.055; } else this.teeth[i].rotation.x = 0; }
    // light
    const q = clamp(open); gate.uOpen.value = q; const c = this.seam, dark = 1 - q;
    this.seamM.color.copy(c).multiplyScalar(3.4 * this.seamK * (this.lidA < 0.004 ? 1 : 0.0) + 0.0001); for (const s of this.seams) s.visible = this.lidA < 0.02;
    const gap = clamp(this.lidA / deg(5)); this.leak.color.copy(c); this.leak.intensity = (0.32 + gap * 1.5) * this.seamK * dark; this.pin.color.copy(c); this.pin.intensity = 0.11 * this.seamK * this.holeK * dark; this.fill.intensity = 0.2 * dark; this.low.color.copy(c); this.low.intensity = 0.2 * this.seamK * dark;
    for (const [m, k] of [[this.shaftM, 0.34 * this.seamK * (1 + gap * 3)], [this.beamM, 0.5 * this.seamK * this.holeK]]) { m.uniforms.uC.value.copy(c); m.uniforms.uT.value = time; m.uniforms.uK.value = k * dark; }
    this.shafts.visible = this.beam.visible = dark > 0.02; this.moteM.uniforms.uT.value = time; this.moteM.uniforms.uC.value.copy(c); this.moteM.uniforms.uK.value = 0.55 * this.seamK * (0.3 + 0.7 * dark);
    // marble
    if (this.items.marble.visible && !this.items.marble.userData.free) {
      const m = this.mb, r = 0.052; m.vx *= Math.exp(-dt * 0.75); m.vz *= Math.exp(-dt * 0.75); m.x += m.vx * dt; m.z += m.vz * dt; const lim = IW - r; let hit = 0;
      for (const [p, v] of [['x', 'vx'], ['z', 'vz']]) { const lo = p === 'z' ? -0.24 : -lim; if (m[p] > lim) { m[p] = lim; hit = Math.max(hit, Math.abs(m[v])); m[v] *= -0.55; } if (m[p] < lo) { m[p] = lo; hit = Math.max(hit, Math.abs(m[v])); m[v] *= -0.55; } }
      const d = Math.hypot(m.x, m.z), s = 0.235; if (d < s && d > 0.001) { const nx = m.x / d, nz = m.z / d, vn = m.vx * nx + m.vz * nz; m.x = nx * s; m.z = nz * s; if (vn < 0) { m.vx -= 1.5 * vn * nx; m.vz -= 1.5 * vn * nz; hit = Math.max(hit, -vn); } }
      if (hit > 0.12 && this.onMarble) this.onMarble(hit); const q2 = this.items.marble; q2.position.set(m.x, 0.092, m.z); const sp = Math.hypot(m.vx, m.vz); if (sp > 0.01) q2.rotateOnWorldAxis(V(m.vz / sp, 0, -m.vx / sp), (sp * dt) / r); this.rollSpeed = sp;
    } else this.rollSpeed = 0;
  }
  knock(k) { this.mb.vx += (Math.random() - 0.5) * 2.2 * k; this.mb.vz += (Math.random() - 0.5) * 2.2 * k; }
}
