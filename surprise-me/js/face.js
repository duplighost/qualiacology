// A painted face. Everything a doll can feel is drawn here, on the front 120 degrees of its head.
import { canvas, rng, clamp, lerp, TAU } from './kit.js';

const S = 1024, D = S / 120; // pixels per degree

// crazed varnish: cracks that spread over old paint
let _crack;
function crackle() {
  if (_crack) return _crack;
  _crack = canvas(S, S, (x) => {
    const R = rng(91), pts = [];
    for (let i = 0; i < 420; i++) pts.push([R() * S, R() * S]);
    x.strokeStyle = 'rgba(70,40,24,.9)'; x.lineCap = 'round';
    for (const p of pts) {
      const near = pts.map((q) => [(q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2, q]).sort((a, b) => a[0] - b[0]).slice(1, 4);
      for (const [, q] of near) {
        if (R() < 0.35) continue;
        x.lineWidth = 0.7 + R() * 1.5; x.beginPath(); x.moveTo(p[0], p[1]);
        const n = 5; for (let i = 1; i <= n; i++) x.lineTo(lerp(p[0], q[0], i / n) + (R() - 0.5) * 9, lerp(p[1], q[1], i / n) + (R() - 0.5) * 9);
        x.stroke();
      }
    }
  });
  return _crack;
}

export function faceSpec(o = {}) {
  return Object.assign({
    skin: '#f0c3a0', line: '#2b1912', lip: '#b9473f', iris: '#2f6a58', brow: '#8a3d1c', blush: '#e2604f',
    eyeX: 158, eyeY: 512, rx: 58, ry: 68, ir: 37, browW: 15, browLen: 1, mouthY: 712, mw: 82, lash: 1,
    freckles: 0, gap: 0, teeth: 1, wrinkle: 0, crack: 0, blushAmt: 0.3, lipW: 11, stubble: 0, seed: 1,
  }, o);
}

// s: eye, happy, squint, lookX, lookY, shock, brow, tilt, frown, smile, open, wide, round, quiver, tear, blush, time
export function drawFace(x, F, s) {
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  x.fillStyle = F.skin; x.fillRect(0, 0, S, S);
  x.lineCap = 'round'; x.lineJoin = 'round';
  const cx = S / 2, W = F.wrinkle;

  // the light a painter puts in: warm cheeks, cool sockets
  const soft = (X, Y, rx, ry, col, a) => {
    x.save(); x.translate(X, Y); x.scale(rx, ry);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col.replace('A)', a + ')')); g.addColorStop(0.45, col.replace('A)', a * 0.62 + ')')); g.addColorStop(1, col.replace('A)', '0)'));
    x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore();
  };
  const hex = (h) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},A)`;
  soft(cx, 330, 330, 190, 'rgba(255,240,214,A)', 0.22);
  for (const k of [-1, 1]) {
    soft(cx + k * F.eyeX, F.eyeY - 14, F.rx * 1.9, F.ry * 1.7, 'rgba(150,84,60,A)', 0.13 + W * 0.12);
    soft(cx + k * (F.eyeX + 96), F.eyeY + 132 - s.smile * 12, 128, 104, hex(F.blush), F.blushAmt + s.blush * 0.34);
  }
  soft(cx, F.eyeY + 92, 74, 62, hex(F.blush), 0.16 + s.blush * 0.2);
  if (F.stubble) soft(cx, F.mouthY + 26, 300, 170, 'rgba(70,60,58,A)', F.stubble);

  if (F.freckles) {
    const R = rng(12); x.fillStyle = 'rgba(158,84,44,.5)';
    for (let i = 0; i < 34; i++) { const k = R() < 0.5 ? -1 : 1, X = cx + k * (40 + R() * 215), Y = F.eyeY + 78 + R() * 72 - Math.abs(X - cx) * 0.06; x.beginPath(); x.ellipse(X, Y, 3.4 + R() * 3.4, 3 + R() * 2.6, 0, 0, TAU); x.fill(); }
  }

  // lines a life leaves
  if (W > 0.02) {
    x.strokeStyle = 'rgba(122,66,42,1)';
    const ln = (a, w, ...p) => { x.globalAlpha = clamp(a); x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); x.quadraticCurveTo(p[2], p[3], p[4], p[5]); x.stroke(); };
    const up = clamp(s.brow, 0, 1.4);
    for (let i = 0; i < 3; i++) { const y = F.eyeY - 232 + i * 40, b = 150 - i * 6; ln(W * (0.16 + 0.6 * up), 5, cx - b, y + 8, cx, y - 14 - i * 2, cx + b, y + 8); }
    for (const k of [-1, 1]) {
      const X = cx + k * (F.eyeX + F.rx * 1.12), Y = F.eyeY + 8;
      for (let i = -1; i < 2; i++) ln(W * (0.28 + 0.6 * s.happy + 0.2 * s.squint), 4.4, X + k * 6, Y + i * 9, X + k * 34, Y + i * 20 + 2, X + k * 62, Y + i * 38 + 8);
      ln(W * 0.62, 5, cx + k * (F.eyeX - F.rx * 0.85), F.eyeY + F.ry * 0.95, cx + k * F.eyeX, F.eyeY + F.ry * 1.42, cx + k * (F.eyeX + F.rx * 0.95), F.eyeY + F.ry * 0.86);
      ln(W * (0.42 + 0.4 * clamp(s.smile)), 6, cx + k * 66, F.eyeY + 112, cx + k * (F.mw + 62), F.eyeY + 136, cx + k * (F.mw + 58 + s.wide * 18), F.mouthY + 6);
      ln(W * 0.4, 4.5, cx + k * (F.mw + 14), F.mouthY + 26, cx + k * (F.mw + 24), F.mouthY + 58, cx + k * (F.mw + 8), F.mouthY + 88);
    }
    x.globalAlpha = 1;
  }

  // ---- eyes
  for (const k of [-1, 1]) {
    const X = cx + k * F.eyeX, Y = F.eyeY, o = clamp(s.eye, 0, 1.45) * (1 - clamp(s.happy)), rx = F.rx * (1 + s.shock * 0.05), ry = F.ry;
    x.strokeStyle = F.line;
    if (o < 0.16) {
      const h = clamp(s.happy), y0 = Y + lerp(10, 16, h), c = lerp(ry * 0.72, -ry * 1.12, h);
      x.lineWidth = 14; x.beginPath(); x.moveTo(X - rx * 0.98, y0); x.quadraticCurveTo(X, y0 + c, X + rx * 0.98, y0); x.stroke();
      if (F.lash > 0.5) { x.lineWidth = 8; for (let i = 0; i < 3; i++) { const a = 0.62 + i * 0.17, px = X + k * rx * a, py = y0 + c * 2 * (1 - (0.5 + a / 2)) * (0.5 + a / 2) * 1.0; x.beginPath(); x.moveTo(px, py); x.lineTo(px + k * (12 + i * 5), py + (h > 0.5 ? 6 + i * 4 : 14 - i * 3)); x.stroke(); } }
      continue;
    }
    const up = ry * o, lo = ry * (0.95 - 0.55 * s.squint) * Math.min(1, 0.35 + o * 0.7), slant = -k * k * 0;
    const shape = () => { x.beginPath(); x.moveTo(X - rx, Y + slant); x.bezierCurveTo(X - rx * 0.94, Y - up * 1.3, X + rx * 0.94, Y - up * 1.3, X + rx, Y + slant); x.bezierCurveTo(X + rx * 0.94, Y + lo * 1.3, X - rx * 0.94, Y + lo * 1.3, X - rx, Y + slant); x.closePath(); };
    x.save(); shape(); x.fillStyle = '#fdf8ec'; x.fill(); x.clip();
    const g0 = x.createLinearGradient(0, Y - up, 0, Y + lo); g0.addColorStop(0, 'rgba(96,60,60,.42)'); g0.addColorStop(0.36, 'rgba(120,80,70,.06)'); g0.addColorStop(1, 'rgba(120,80,70,0)'); x.fillStyle = g0; x.fillRect(X - 100, Y - 140, 200, 280);
    const ir = F.ir * (1 - 0.2 * s.shock), ix = X + clamp(s.lookX, -1, 1) * rx * 0.46, iy = Y + 3 - clamp(s.lookY, -1, 1) * ry * 0.4;
    x.fillStyle = F.line; x.beginPath(); x.arc(ix, iy, ir * 1.1, 0, TAU); x.fill();
    const g1 = x.createRadialGradient(ix, iy + ir * 0.4, ir * 0.1, ix, iy, ir); g1.addColorStop(0, lighten(F.iris, 0.42)); g1.addColorStop(1, F.iris); x.fillStyle = g1; x.beginPath(); x.arc(ix, iy, ir * 0.95, 0, TAU); x.fill();
    x.fillStyle = '#120a08'; x.beginPath(); x.arc(ix, iy, ir * (0.54 - 0.16 * s.shock), 0, TAU); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(ix - ir * 0.34, iy - ir * 0.4, ir * 0.27, 0, TAU); x.fill(); x.globalAlpha = 0.75; x.beginPath(); x.arc(ix + ir * 0.34, iy + ir * 0.34, ir * 0.13, 0, TAU); x.fill(); x.globalAlpha = 1;
    if (s.tear > 0.02) { x.fillStyle = `rgba(214,240,255,${0.75 * clamp(s.tear)})`; x.beginPath(); x.ellipse(X, Y + lo * 0.98, rx * 0.86, 5 + 13 * clamp(s.tear), 0, 0, TAU); x.fill(); x.fillStyle = `rgba(255,255,255,${0.9 * clamp(s.tear)})`; x.beginPath(); x.ellipse(X + 12, Y + lo * 0.86, 12, 4, 0, 0, TAU); x.fill(); }
    x.restore();
    // lids
    x.lineWidth = 6; x.globalAlpha = 0.45; x.beginPath(); x.moveTo(X - rx * 0.8, Y + lo * 0.6); x.bezierCurveTo(X - rx * 0.5, Y + lo * 1.12, X + rx * 0.5, Y + lo * 1.12, X + rx * 0.8, Y + lo * 0.6); x.stroke(); x.globalAlpha = 1;
    x.lineWidth = 13; x.beginPath(); x.moveTo(X - rx * 1.02, Y + 2); x.bezierCurveTo(X - rx * 0.94, Y - up * 1.32, X + rx * 0.94, Y - up * 1.32, X + rx * 1.02, Y + 2); x.stroke();
    if (F.lash > 0) {
      x.lineWidth = 7.5;
      for (let i = 0; i < 3; i++) { const a = 0.08 + i * 0.13, t = k > 0 ? 1 - a : a, px = bez(t, X - rx * 1.02, X - rx * 0.94, X + rx * 0.94, X + rx * 1.02), py = bez(t, Y, Y - up * 1.32, Y - up * 1.32, Y); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + k * 12 * F.lash, py - 4, px + k * (20 - i * 4) * F.lash, py - (6 + i * 8) * F.lash); x.stroke(); }
    }
    if (s.tear > 0.55) {
      const a = clamp((s.tear - 0.55) / 0.45), y1 = Y + lo + 20 + a * 190, X2 = X + k * 26;
      const g = x.createLinearGradient(0, Y + lo, 0, y1); g.addColorStop(0, 'rgba(225,243,255,.15)'); g.addColorStop(1, 'rgba(225,243,255,.8)');
      x.strokeStyle = g; x.lineWidth = 11; x.beginPath(); x.moveTo(X + k * 10, Y + lo); x.quadraticCurveTo(X2, Y + lo + 60, X2, y1); x.stroke();
      x.fillStyle = 'rgba(240,250,255,.95)'; x.beginPath(); x.ellipse(X2, y1, 9, 13, 0, 0, TAU); x.fill();
    }
  }

  // ---- brows: tapered strokes
  x.fillStyle = F.brow;
  for (const k of [-1, 1]) {
    const X = cx + k * F.eyeX, y = F.eyeY - F.ry * 1.32 - 26 - s.brow * 50, xi = X - k * F.rx * 0.86 * F.browLen, xo = X + k * F.rx * 1.12 * F.browLen;
    const yi = y - s.tilt * 40 + s.frown * 34 + 8, yo = y + 14 + s.tilt * 16 - s.frown * 4, ym = y - 22 - s.brow * 6;
    const n = 14; x.beginPath();
    for (let i = 0; i <= n; i++) { const t = i / n, px = q2(t, xi, X, xo), py = q2(t, yi, ym, yo) - F.browW * 0.5 * Math.pow(Math.sin(Math.PI * (0.14 + t * 0.84)), 0.6); i ? x.lineTo(px, py) : x.moveTo(px, py); }
    for (let i = n; i >= 0; i--) { const t = i / n, px = q2(t, xi, X, xo), py = q2(t, yi, ym, yo) + F.browW * 0.5 * Math.pow(Math.sin(Math.PI * (0.14 + t * 0.84)), 0.6); x.lineTo(px, py); }
    x.closePath(); x.fill();
  }

  // ---- mouth
  const mw = F.mw * (1 + 0.42 * s.wide - 0.46 * s.round), my = F.mouthY, sm = s.smile, op = clamp(s.open, 0, 1.2);
  const cy = my - sm * 34, qv = (u) => Math.sin(u * 9 + s.time * 31) * s.quiver * 9 + Math.sin(u * 5 - s.time * 23) * s.quiver * 5;
  if (op < 0.045) {
    x.strokeStyle = F.lip; x.lineWidth = F.lipW; x.beginPath();
    for (let i = 0; i <= 26; i++) { const t = i / 26, px = lerp(cx - mw, cx + mw, t), py = q2(t, cy, my + sm * 34, cy) + qv(t * 2 - 1); i ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.stroke();
    x.strokeStyle = F.line; x.globalAlpha = 0.5; x.lineWidth = 5;
    for (const k of [-1, 1]) { x.beginPath(); x.moveTo(cx + k * (mw + 1), cy - 5 - sm * 6); x.quadraticCurveTo(cx + k * (mw + 9), cy + 1, cx + k * (mw + 3), cy + 8); x.stroke(); }
    x.globalAlpha = 1;
  } else {
    const top = lerp(my + sm * 22 - op * 10, my - op * 118, s.round), bot = lerp(my + op * 214 + sm * 10, my + op * 126, s.round), cyy = lerp(cy, my, s.round * 0.8), bow = s.round * 0.34;
    const shape = () => {
      x.beginPath(); x.moveTo(cx - mw, cyy);
      x.bezierCurveTo(cx - mw * (0.62 + bow), top, cx + mw * (0.62 + bow), top, cx + mw, cyy);
      x.bezierCurveTo(cx + mw * (0.9 + bow * 0.3), bot + qv(1), cx - mw * (0.9 + bow * 0.3), bot + qv(-1), cx - mw, cyy); x.closePath();
    };
    x.save(); shape(); x.fillStyle = '#43101a'; x.fill(); x.clip();
    x.fillStyle = '#d5606a'; x.beginPath(); x.ellipse(cx, lerp(my, bot, 0.72) + 6, mw * 0.62, 20 + op * 42, 0, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,190,190,.25)'; x.beginPath(); x.ellipse(cx - 6, lerp(my, bot, 0.6) + 2, mw * 0.3, 8 + op * 10, 0, 0, TAU); x.fill();
    if (F.teeth) {
      const ty = lerp(cyy, top, 0.72), th = 24 * clamp(op * 2.2) * (1 - s.round * 0.55);
      if (F.teeth === 2) { x.fillStyle = '#fffaf0'; const by = lerp(cyy, bot, 0.75) - 16 - op * 8; for (const k of [-1, 1]) { rr(x, cx + k * 14 - 12, by - 14, 24, 40, 8); x.fill(); } }
      else {
        x.fillStyle = '#fffaf0'; x.beginPath(); x.moveTo(cx - mw, cyy - 40); x.lineTo(cx + mw, cyy - 40); x.lineTo(cx + mw, cyy + 4); x.bezierCurveTo(cx + mw * 0.62, ty + th, cx - mw * 0.62, ty + th, cx - mw, cyy + 4); x.closePath(); x.fill();
        x.strokeStyle = 'rgba(120,90,80,.28)'; x.lineWidth = 2.5; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(cx + (i + 0.5) * mw * 0.26, cyy - 40); x.lineTo(cx + (i + 0.5) * mw * 0.26, cyy + 60); x.stroke(); }
        if (F.gap) { x.fillStyle = '#43101a'; x.fillRect(cx + mw * 0.12, cyy - 44, mw * 0.27, 110); }
      }
    }
    x.restore();
    shape(); x.strokeStyle = F.lip; x.lineWidth = F.lipW * 0.95; x.stroke();
  }
  // chin crease under a big smile
  x.strokeStyle = F.line; x.globalAlpha = 0.12 + 0.12 * op; x.lineWidth = 6; x.beginPath(); const ch = my + 84 + op * 92; x.moveTo(cx - 34, ch); x.quadraticCurveTo(cx, ch + 12, cx + 34, ch); x.stroke(); x.globalAlpha = 1;

  if (F.crack > 0) { x.globalCompositeOperation = 'multiply'; x.globalAlpha = F.crack; x.drawImage(crackle(), 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  if (s.mark) { x.fillStyle = s.mark; x.globalAlpha = 0.8; for (const k of [-1, 1]) { x.beginPath(); x.ellipse(cx + 236, F.eyeY + 140 + k * 13, 34, 15, k * 0.12, 0, TAU); x.fill(); } x.globalAlpha = 1; }
}

const bez = (t, a, b, c, d) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
const q2 = (t, a, b, c) => { const u = 1 - t; return u * u * a + 2 * u * t * (2 * b - (a + c) / 2) * 0.5 + 2 * u * t * b * 0.5 + t * t * c; };
function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function lighten(h, k) { const f = (i) => Math.round(parseInt(h.slice(i, i + 2), 16) + (255 - parseInt(h.slice(i, i + 2), 16)) * k); return `rgb(${f(1)},${f(3)},${f(5)})`; }
export const FACE_DEG = 120, FACE_PX = D;
