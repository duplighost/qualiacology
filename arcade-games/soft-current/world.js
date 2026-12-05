// Soft Current — original procedural ceramic playground. No external assets.
const W = 390;
const SEGMENT = 480;
const TAU = Math.PI * 2;
const NAMES = ['Porcelain shallows', 'The stepping stones', 'Soft passage', 'Breathing room', 'Slow water', 'The turning garden'];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function randomFor(seed) {
  let a = seed | 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function segmentName(y) {
  const n = Math.max(0, Math.floor((-y + 70) / SEGMENT));
  return NAMES[n % NAMES.length];
}

function circle(id, x, y, r, material = 'porcelain', more = {}) {
  return { id, type: 'circle', x, y, r, material, ...more };
}
function capsule(id, ax, ay, bx, by, r, material = 'porcelain', more = {}) {
  return { id, type: 'capsule', ax, ay, bx, by, r, material, ...more };
}

function contour(ctx, o, inset = 0, dx = 0, dy = 0) {
  const r = Math.max(1, o.r - inset);
  ctx.beginPath();
  if (o.type === 'circle') {
    ctx.arc(o.x + dx, o.y + dy, r, 0, TAU);
  } else {
    const x1 = o.ax + dx, y1 = o.ay + dy;
    const x2 = o.bx + dx, y2 = o.by + dy;
    const a = Math.atan2(y2 - y1, x2 - x1);
    ctx.arc(x2, y2, r, a - Math.PI / 2, a + Math.PI / 2);
    ctx.arc(x1, y1, r, a + Math.PI / 2, a + Math.PI * 1.5);
    ctx.closePath();
  }
}

function obstacleCenter(o) {
  return o.type === 'circle' ? { x: o.x, y: o.y } : { x: (o.ax + o.bx) / 2, y: (o.ay + o.by) / 2 };
}

function drawObstacle(ctx, o, highContrast) {
  const c = obstacleCenter(o);
  const brass = o.material === 'brass';
  const dark = o.material === 'slate';
  // The flat base and the overhanging, light-catching lip give the objects mass.
  contour(ctx, o, -2, 2.5, 6);
  ctx.fillStyle = 'rgba(0, 7, 12, .36)'; ctx.fill();
  contour(ctx, o, -1, 1.5, 3);
  ctx.fillStyle = dark ? '#071b21' : brass ? '#57442c' : '#637d7c'; ctx.fill();
  const body = ctx.createLinearGradient(c.x - o.r * .7, c.y - o.r, c.x + o.r * .65, c.y + o.r);
  if (dark) {
    body.addColorStop(0, '#44666a'); body.addColorStop(.45, '#2a4b52'); body.addColorStop(1, '#19363d');
  } else if (brass) {
    body.addColorStop(0, '#e6cf99'); body.addColorStop(.40, '#c4a569'); body.addColorStop(1, '#80643c');
  } else {
    body.addColorStop(0, '#f1f0df'); body.addColorStop(.36, '#d9e2d7'); body.addColorStop(.76, '#c0d0c8'); body.addColorStop(1, '#91aaa5');
  }
  contour(ctx, o); ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = highContrast ? '#ffffff' : (dark ? '#617d7e' : '#dbe8df');
  ctx.lineWidth = highContrast ? 2 : .7; ctx.stroke();
  contour(ctx, o, 3.4, -.2, -.5);
  ctx.strokeStyle = dark ? 'rgba(151,194,185,.18)' : 'rgba(255,255,240,.50)';
  ctx.lineWidth = 1.2; ctx.stroke();
  // A fine lower rim feels ceramic instead of a featureless white game token.
  if (o.type === 'circle') {
    ctx.beginPath(); ctx.arc(o.x, o.y + .5, Math.max(1, o.r - 1.2), .12, Math.PI * .87);
    ctx.strokeStyle = dark ? 'rgba(5,26,34,.45)' : 'rgba(72,109,107,.29)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(o.x - o.r * .17, o.y - o.r * .21, o.r * .66, Math.PI * 1.10, Math.PI * 1.66);
    ctx.strokeStyle = dark ? 'rgba(204,235,222,.12)' : 'rgba(255,255,246,.52)'; ctx.lineWidth = 2; ctx.stroke();
  }
  if (o.detail === 'pivot') {
    ctx.beginPath(); ctx.arc(c.x, c.y, 6, 0, TAU);
    ctx.fillStyle = '#be9d61'; ctx.fill();
    ctx.beginPath(); ctx.arc(c.x, c.y, 3.5, 0, TAU);
    ctx.strokeStyle = '#f1db9b'; ctx.lineWidth = 1; ctx.stroke();
  } else if (o.detail === 'slot') {
    ctx.save(); ctx.translate(c.x, c.y);
    if (o.type === 'capsule') ctx.rotate(Math.atan2(o.by - o.ay, o.bx - o.ax));
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(5, 0);
    ctx.strokeStyle = dark ? '#9fae93' : 'rgba(71,106,103,.34)'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
  }
}

export class World {
  constructor(seed = 46191) {
    this.seed = (Number(seed) || 46191) | 0;
    this.cache = new Map();
    this.roomBounds = { top: -355, bottom: 310 };
  }

  segment(n) {
    if (this.cache.has(n)) return this.cache.get(n);
    const rng = randomFor(this.seed ^ Math.imul(n + 1, 0x45d9f3b));
    const spec = { n, type: n % 6, flip: rng() > .5, phase: rng() * TAU, offset: (rng() - .5) * 22, grain: [] };
    // The first six gardens teach each material interaction. Later visits remix
    // their composition, without tightening the route or speeding anything up.
    spec.cycle = Math.floor(n / 6);
    spec.variant = n < 6 ? 0 : spec.cycle === 1 ? 1 : Math.floor(rng() * 2);
    spec.spread = n < 6 ? 0 : (rng() - .5) * 22;
    for (let i = 0; i < 64; i++) spec.grain.push({ x: 28 + rng() * 334, y: rng() * SEGMENT, a: .025 + rng() * .052, r: .35 + rng() * .40 });
    this.cache.set(n, spec);
    if (this.cache.size > 32) this.cache.delete(this.cache.keys().next().value);
    return spec;
  }

  makeSegment(n, time = 0) {
    const s = this.segment(n), base = -n * SEGMENT - 160;
    if (s.variant) return this.makeVariation(s, time);
    const p = `s${n}-`, out = [];
    const reflect = x => s.flip ? W - x : x;
    const circ = (id, x, y, r, mat = 'porcelain', more = {}) => out.push(circle(p + id, reflect(x), y, r, mat, { segment: n, ...more }));
    const cap = (id, ax, ay, bx, by, r, mat = 'porcelain', more = {}) => out.push(capsule(p + id, reflect(ax), ay, reflect(bx), by, r, mat, { segment: n, ...more }));
    switch (s.type) {
      case 0: // The first stretch is generous, inviting the player to try each side.
        cap('shore', 47, base, 111, base - 14, 25, 'porcelain');
        circ('island', 280, base - 180, 38, 'porcelain', { detail: 'slot' });
        break;
      case 1:
        circ('stone-a', 122, base + 38, 34);
        circ('stone-b', 266, base - 130, 38);
        circ('stone-c', 128, base - 298, 31, 'porcelain', { detail: 'slot' });
        break;
      case 2: {
        // Full-width ceramic banks: an 88-unit passage, then a shifted opening.
        const gap = 88, r = 23;
        for (let row = 0; row < 2; row++) {
          const center = (row ? 158 : 232) + s.offset * .5;
          const y = base + 10 - row * 240;
          cap(`left-${row}`, 44, y, center - gap / 2 - r, y, r);
          cap(`right-${row}`, center + gap / 2 + r, y, 346, y, r);
        }
        break;
      }
      case 3: {
        const t = time * .38 + s.phase;
        const move = Math.sin(t) * 13;
        const speed = Math.cos(t) * 13 * .38;
        for (let row = 0; row < 2; row++) {
          const y = base + 5 - row * 240;
          const d = row ? -move : move;
          circ(`left-${row}`, 113 + d, y, 31, 'porcelain', { vx: (s.flip ? -1 : 1) * (row ? -speed : speed), vy: 0, detail: 'slot' });
          circ(`right-${row}`, 277 - d, y, 31, 'porcelain', { vx: (s.flip ? 1 : -1) * (row ? -speed : speed), vy: 0, detail: 'slot' });
        }
        break;
      }
      case 4:
        cap('shoal-a', 74, base + 20, 100, base - 42, 29);
        cap('shoal-b', 303, base - 198, 285, base - 270, 31);
        break;
      case 5: {
        const a = Math.sin(time * .30 + s.phase) * .60;
        const cx = 195, cy = base - 55, len = 61;
        cap('turner', cx - Math.cos(a) * len, cy - Math.sin(a) * len, cx + Math.cos(a) * len, cy + Math.sin(a) * len, 18, 'porcelain', { detail: 'pivot', vx: 0, vy: 0 });
        circ('guide-a', 72, base - 248, 26, 'porcelain');
        circ('guide-b', 314, base + 100, 25, 'porcelain');
        break;
      }
    }
    return out;
  }

  makeVariation(s, time) {
    const base = -s.n * SEGMENT - 160, p = `s${s.n}-`, out = [];
    const x = value => s.flip ? W - value : value;
    const circ = (id, cx, cy, r, more = {}) => out.push(circle(p + id, x(cx), cy, r, 'porcelain', { segment: s.n, ...more }));
    const cap = (id, ax, ay, bx, by, r, more = {}) => out.push(capsule(p + id, x(ax), ay, x(bx), by, r, 'porcelain', { segment: s.n, ...more }));
    const d = s.spread;
    switch (s.type) {
      case 0: // A spacious pause between cycles, with two small side coves.
        cap('cove-a', 60, base + 50, 105 + d, base - 18, 23);
        cap('cove-b', 303, base - 180, 279 - d, base - 254, 25);
        break;
      case 1: // Paired stepping stones offer a central lane and optional detours.
        circ('pair-a', 88 + d, base + 20, 28);
        circ('pair-b', 302 - d, base + 20, 28);
        circ('middle', 195 + s.offset, base - 173, 35, { detail: 'slot' });
        circ('last', 108 - d, base - 333, 25);
        break;
      case 2: // One long divider gives two broad routes instead of two slots.
        cap('divider', 195 + d, base + 48, 195 + d, base - 192, 28, { detail: 'slot' });
        circ('exit', 90 - d, base - 301, 24);
        break;
      case 3: {
        const t = time * .38 + s.phase, move = Math.sin(t) * 11;
        const speed = Math.cos(t) * 11 * .38, mirror = s.flip ? -1 : 1;
        cap('breath-a', 111 + move, base + 35, 111 + move, base - 45, 27, { vx: speed * mirror, vy: 0, detail: 'slot' });
        cap('breath-b', 279 - move, base + 35, 279 - move, base - 45, 27, { vx: -speed * mirror, vy: 0, detail: 'slot' });
        circ('rest', 195 + d, base - 257, 33);
        break;
      }
      case 4: // A central island divides the current into two forgiving channels.
        circ('splitter', 195 + d, base - 114, 39);
        cap('bank-a', 57, base + 74, 85, base + 43, 24);
        cap('bank-b', 321, base - 280, 295, base - 315, 23);
        break;
      case 5: // Two smaller arms invite a different weaving motion.
        for (let i = 0; i < 2; i++) {
          const a = Math.sin(time * .30 + s.phase + i * 1.7) * .65;
          const cx = i ? 277 - d : 113 + d, cy = base + 37 - i * 267, len = 34;
          cap(`little-turner-${i}`, cx - Math.cos(a) * len, cy - Math.sin(a) * len, cx + Math.cos(a) * len, cy + Math.sin(a) * len, 17, { detail: 'pivot', vx: 0, vy: 0 });
        }
        break;
    }
    return out;
  }

  getObstacles(centerY, height, time = 0, mode = 'wander') {
    if (mode === 'playroom' || mode === 'play') {
      return [
        circle('room-a', 98, -155, 34, 'porcelain'),
        circle('room-b', 288, -110, 39, 'porcelain', { detail: 'slot' }),
        capsule('room-c', 78, 124, 121, 124, 26, 'porcelain'),
        capsule('room-d', 273, 132, 314, 88, 25, 'porcelain'),
        capsule('room-e', 171, -278, 225, -278, 22, 'porcelain', { detail: 'slot' }),
        capsule('room-top', 32, this.roomBounds.top, 358, this.roomBounds.top, 12, 'slate'),
        capsule('room-bottom', 32, this.roomBounds.bottom, 358, this.roomBounds.bottom, 12, 'slate')
      ];
    }
    const minY = centerY - height / 2 - 130, maxY = centerY + height / 2 + 130;
    const first = Math.max(0, Math.floor((-maxY - 470) / SEGMENT));
    const last = Math.max(0, Math.ceil((-minY + 160) / SEGMENT));
    const out = [];
    for (let n = first; n <= last; n++) {
      for (const o of this.makeSegment(n, time)) {
        const c = obstacleCenter(o);
        if (c.y + 100 >= minY && c.y - 100 <= maxY) out.push(o);
      }
    }
    if (maxY > 340) out.push(capsule('start-bottom', 32, 365, 358, 365, 12, 'slate'));
    return out;
  }

  getForces(x, y, time = 0, mode = 'wander') {
    if (mode === 'playroom' || mode === 'play') return { x: 0, y: 0 };
    const n = Math.max(0, Math.floor((-y + 70) / SEGMENT));
    if (n % 6 !== 4) return { x: 0, y: 0 };
    const edge = clamp(Math.min((-y + 70) % SEGMENT, SEGMENT - ((-y + 70) % SEGMENT)) / 75, 0, 1);
    return { x: Math.sin(-y * .009 + time * .25) * 7 * edge, y: -9 * edge };
  }

  segmentName(y) { return segmentName(y); }

  draw(ctx, { width = W, height, cameraY = 0, time = 0, mode = 'wander', highContrast = false, reducedMotion = false }) {
    ctx.save();
    const floor = ctx.createLinearGradient(0, 0, width, 0);
    floor.addColorStop(0, '#081a20'); floor.addColorStop(.18, '#102b32'); floor.addColorStop(.5, '#143139'); floor.addColorStop(.82, '#102b32'); floor.addColorStop(1, '#081a20');
    ctx.fillStyle = floor; ctx.fillRect(0, 0, width, height);
    ctx.translate(0, height * .5 - cameraY);
    const top = cameraY - height * .5, bottom = cameraY + height * .5;
    const playroom = mode === 'playroom' || mode === 'play';
    const first = Math.max(0, Math.floor((-bottom - 250) / SEGMENT));
    const last = Math.max(0, Math.ceil((-top + 250) / SEGMENT));
    for (let n = first; n <= last; n++) {
      const s = this.segment(n), base = -n * SEGMENT + 200;
      for (const g of s.grain) {
        ctx.beginPath(); ctx.arc(g.x, base - g.y, g.r, 0, TAU);
        ctx.fillStyle = `rgba(193,223,211,${g.a})`; ctx.fill();
      }
      if (!playroom) {
        // Fine join lines and inset lane grooves establish scale without a grid.
        ctx.beginPath(); ctx.moveTo(34, base - 348); ctx.lineTo(356, base - 348);
        ctx.strokeStyle = 'rgba(157,193,186,.040)'; ctx.lineWidth = 1; ctx.stroke();
        if (s.type === 4) this.drawCurrent(ctx, -n * SEGMENT - 160, reducedMotion ? 0 : time);
        else this.drawEtching(ctx, n, base - 126, s.flip);
      }
    }
    if (playroom) {
      // A broad etched central dish, with plenty of clear space for stretching.
      ctx.beginPath(); ctx.ellipse(195, -4, 132, 225, 0, 0, TAU);
      ctx.strokeStyle = 'rgba(178,208,197,.055)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(195, -4, 124, 217, 0, 0, TAU); ctx.stroke();
    } else if (bottom > -150 && top < 230) {
      ctx.beginPath(); ctx.arc(195, 0, 67, 0, TAU);
      ctx.strokeStyle = 'rgba(175,213,203,.075)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.setLineDash([1, 8]); ctx.beginPath(); ctx.arc(195, 0, 77, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(187, -100); ctx.quadraticCurveTo(195, -108, 203, -100);
      ctx.strokeStyle = 'rgba(195,224,211,.22)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    this.drawRails(ctx, top, bottom, highContrast);
    const obstacles = this.getObstacles(cameraY, height, reducedMotion ? 0 : time, mode);
    // Moving geometry still uses actual time even with reduced effects: collision stays honest.
    const geometry = reducedMotion ? this.getObstacles(cameraY, height, time, mode) : obstacles;
    for (const o of geometry) drawObstacle(ctx, o, highContrast);
    ctx.restore();
  }

  drawEtching(ctx, n, y, flip) {
    if (n === 0) return;
    const x = flip ? 346 : 44;
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(177,206,190,.12)'; ctx.lineWidth = 1;
    for (let i = 0; i < Math.min(6, n % 6 + 1); i++) {
      ctx.beginPath(); ctx.moveTo(0, i * 5); ctx.lineTo(8, i * 5); ctx.stroke();
    }
    ctx.restore();
  }

  drawCurrent(ctx, base, time) {
    ctx.save();
    ctx.strokeStyle = 'rgba(135,190,187,.10)'; ctx.lineWidth = 1;
    for (let lane = 0; lane < 5; lane++) {
      ctx.beginPath();
      for (let j = 0; j <= 20; j++) {
        const y = base + 155 - j * 23;
        const x = 139 + lane * 27 + Math.sin(j * .24 + lane * .26) * 17;
        if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      for (let k = 0; k < 3; k++) {
        const v = ((time * 16 + k * 151 + lane * 39) % 435) / 23;
        const y = base + 145 - v * 23;
        const x = 139 + lane * 27 + Math.sin(v * .24 + lane * .26) * 17;
        ctx.beginPath(); ctx.ellipse(x, y, .8, 3.8, .06, 0, TAU);
        ctx.fillStyle = 'rgba(162,208,199,.18)'; ctx.fill();
      }
    }
    ctx.restore();
  }

  drawRails(ctx, top, bottom, highContrast) {
    // Side walls have a continuous lit lip matching the physics bounds at 20/370.
    ctx.fillStyle = '#07171c'; ctx.fillRect(0, top, 19, bottom - top); ctx.fillRect(371, top, 19, bottom - top);
    ctx.fillStyle = '#24444a'; ctx.fillRect(17, top, 3, bottom - top); ctx.fillRect(370, top, 3, bottom - top);
    ctx.fillStyle = highContrast ? '#91b2b1' : '#3c5d60'; ctx.fillRect(19, top, 1, bottom - top); ctx.fillRect(370, top, 1, bottom - top);
    const begin = Math.floor(top / 96) * 96;
    ctx.strokeStyle = 'rgba(182,166,117,.36)'; ctx.lineWidth = 1;
    for (let y = begin; y < bottom + 96; y += 96) {
      ctx.beginPath(); ctx.moveTo(9, y); ctx.lineTo(14, y); ctx.moveTo(376, y); ctx.lineTo(381, y); ctx.stroke();
    }
  }

  describe(y) {
    const segment = Math.max(0, Math.floor((-y + 70) / SEGMENT));
    return { segment, name: NAMES[segment % NAMES.length], seed: this.seed, distance: Math.max(0, -y) };
  }
}
