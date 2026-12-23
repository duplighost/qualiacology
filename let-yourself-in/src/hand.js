// Somebody's handwriting. Used on the note on the door, and for the only words in the game.
const G = {
  l: [.36, [[.17, 2], [.09, 1.25], [.07, .5], [.13, .08], [.33, .06]]],
  e: [.68, [[.05, .50], [.35, .55], [.60, .72], [.54, .98], [.28, 1.0], [.08, .7], [.08, .3], [.28, .02], [.66, .16]]],
  t: [.56, [[.30, 1.72], [.24, 1.0], [.21, .4], [.30, .06], [.52, .07]], [[-.02, 1.10], [.28, 1.15], [.60, 1.21]]],
  y: [.72, [[.05, 1.0], [.09, .52], [.27, .28], [.50, .42], [.65, 1.0]], [[.67, 1.03], [.62, .30], [.50, -.45], [.26, -.92], [.03, -.74], [.18, -.40], [.62, -.08]]],
  o: [.72, [[.42, 1.0], [.13, .86], [.04, .45], [.19, .06], [.49, .05], [.67, .44], [.57, .87], [.36, 1.01]]],
  u: [.86, [[.05, 1.0], [.04, .42], [.20, .04], [.45, .18], [.62, .60], [.65, 1.0]], [[.65, 1.02], [.62, .40], [.69, .05], [.84, .07]]],
  r: [.56, [[.08, 1.02], [.10, .5], [.08, .01]], [[.10, .52], [.24, .88], [.44, 1.0], [.58, .92]]],
  s: [.60, [[.56, .88], [.32, 1.03], [.11, .82], [.28, .56], [.52, .34], [.38, .04], [.04, .12]]],
  f: [.52, [[.62, 1.82], [.42, 2.0], [.26, 1.72], [.23, 1.0], [.21, .3], [.17, -.34]], [[.0, .98], [.24, 1.03], [.50, 1.07]]],
  i: [.30, [[.10, 1.0], [.08, .5], [.12, .06], [.25, .07]], [[.13, 1.42], [.15, 1.45]]],
  n: [.82, [[.05, 1.02], [.08, .5], [.06, .01]], [[.08, .52], [.24, .90], [.46, .96], [.57, .62], [.57, .22], [.66, .04], [.80, .09]]],
  ' ': [.52],
};
const rnd = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

// every stroke as points along a smooth curve, in units of letter height, starting at 0,0
export function strokes(text, seed = 3) {
  const out = []; let x = 0, k = seed;
  for (const c of text) {
    const [w, ...ss] = G[c] || G[' ']; const dy = (rnd(k++) - .5) * .10, sc = 1 + (rnd(k++) - .5) * .09, rot = (rnd(k++) - .5) * .05;
    for (const s of ss) {
      const p = s.map(([a, b], i) => { a = a * sc + (rnd(k + i * 7) - .5) * .035; b = b * sc + (rnd(k + i * 13) - .5) * .035; a += b * .10; return [x + a - b * rot, b + a * rot + dy]; }); k++;
      const q = []; const n = 12;
      for (let i = 0; i < p.length - 1; i++) {
        const [a, b, c2, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
        for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; q.push([0, 1].map((z) => .5 * (2 * b[z] + (c2[z] - a[z]) * t + (2 * a[z] - 5 * b[z] + 4 * c2[z] - d[z]) * t2 + (3 * b[z] - a[z] - 3 * c2[z] + d[z]) * t3))); }
      }
      q.push(p[p.length - 1]); out.push(q);
    }
    x += w * sc + .13;
  }
  return { list: out, width: x - .13 };
}

// draw it, all of it or the first part (0..1), left edge and baseline at x,y
export function write(ctx, S, x, y, size, { part = 1, width = .095, color = '#111' } = {}) {
  const total = S.list.reduce((a, s) => a + s.length, 0); let left = part * total;
  ctx.strokeStyle = ctx.fillStyle = color; ctx.lineCap = ctx.lineJoin = 'round';
  for (const s of S.list) {
    if (left <= 0) break; const n = Math.min(s.length, Math.ceil(left)); left -= s.length;
    for (let i = 1; i < n; i++) {
      const t = i / s.length, w = width * size * (.78 + .34 * Math.sin(Math.PI * Math.min(1, t * 1.15)) - .22 * t);
      ctx.lineWidth = Math.max(.5, w); ctx.beginPath(); ctx.moveTo(x + s[i - 1][0] * size, y - s[i - 1][1] * size); ctx.lineTo(x + s[i][0] * size, y - s[i][1] * size); ctx.stroke();
    }
  }
}
