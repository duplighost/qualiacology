// Auld Lang Sine — the town. Paints the harbor once into a canvas (which the renderer lights and
// mirrors), and draws the living things on top each frame: stars and constellations, lanterns, boats,
// snow. Finished constellations change the town for good: that is where the story shows.
(function () {
  'use strict';
  const A = window.ALS, W = A.W, H = A.H, HOR = A.HOR, TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const S = (A.scene = {});

  function rng(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  S.CLOCK = { x: 1188, y: 470, r: 34 };
  S.LIGHT = { x: 150, y: 556 };
  S.base = mk(W, H); // painted once
  S.snow = mk(W, H); // snow on the roofs, shown once "Snow that sticks" comes true
  S.canvas = mk(W, H); // base + what changes (windows, clock, town changes); this is what the renderer gets
  S.windows = [];
  const houses = { back: [], front: [] };
  const spot = {};

  function glow(r, g, b, size) {
    const s = mk(size, size), c = s.getContext('2d'), gr = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(0.25, `rgba(${r},${g},${b},.42)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    c.fillStyle = gr; c.fillRect(0, 0, size, size);
    return s;
  }
  S.GLOW_WARM = glow(255, 168, 70, 128);
  S.GLOW_WHITE = glow(255, 246, 228, 128);
  S.GLOW_BLUE = glow(150, 200, 255, 128);
  S.LANTERN = (() => {
    const s = mk(48, 64), c = s.getContext('2d');
    c.translate(24, 32);
    const gr = c.createLinearGradient(0, -24, 0, 24);
    gr.addColorStop(0, '#ffe09a'); gr.addColorStop(0.55, '#ffa347'); gr.addColorStop(1, '#e2602a');
    c.fillStyle = gr;
    c.beginPath(); c.moveTo(-13, -20); c.quadraticCurveTo(0, -27, 13, -20); c.lineTo(16, 15); c.quadraticCurveTo(0, 23, -16, 15); c.closePath(); c.fill();
    c.fillStyle = 'rgba(120,40,10,.35)'; c.fillRect(-15, 13, 30, 3);
    c.fillStyle = 'rgba(255,250,220,.95)'; c.beginPath(); c.ellipse(0, 9, 4.5, 7, 0, 0, TAU); c.fill();
    return s;
  })();

  // ------------------------------------------------------------------ the painted town
  S.paintBase = function () {
    const c = S.base.getContext('2d'), sn = S.snow.getContext('2d'), R = rng(20270101);
    sn.strokeStyle = 'rgba(214,224,250,.7)'; sn.lineWidth = 3.4; sn.lineJoin = 'round'; sn.lineCap = 'round';
    let gr = c.createLinearGradient(0, 0, 0, HOR);
    gr.addColorStop(0, '#03040d'); gr.addColorStop(0.5, '#080d2a'); gr.addColorStop(0.82, '#171a44'); gr.addColorStop(1, '#33264a');
    c.fillStyle = gr; c.fillRect(0, 0, W, HOR);
    for (let i = 0; i < 340; i++) { const x = R() * W, y = Math.pow(R(), 1.6) * 640, a = 0.08 + R() * 0.34, s = R() < 0.08 ? 2 : 1.2; c.fillStyle = `rgba(${(230 + R() * 25) | 0},${(225 + R() * 30) | 0},255,${a})`; c.fillRect(x, y, s, s); }
    const mx = 1590, my = 160;
    gr = c.createRadialGradient(mx, my, 10, mx, my, 200);
    gr.addColorStop(0, 'rgba(255,244,214,.32)'); gr.addColorStop(0.25, 'rgba(255,236,200,.09)'); gr.addColorStop(1, 'rgba(255,236,200,0)');
    c.fillStyle = gr; c.fillRect(mx - 210, my - 210, 420, 420);
    c.fillStyle = '#f3ead0'; c.beginPath(); c.arc(mx, my, 38, 0, TAU); c.fill();
    c.fillStyle = 'rgba(190,180,150,.35)';
    for (const [dx, dy, r] of [[-12, -8, 9], [13, 10, 6], [6, -17, 4]]) { c.beginPath(); c.arc(mx + dx, my + dy, r, 0, TAU); c.fill(); }
    // hills
    c.fillStyle = '#0b0e26'; c.beginPath(); c.moveTo(0, HOR);
    for (let x = 0; x <= W; x += 16) c.lineTo(x, 672 - Math.sin(x * 0.0021 + 1) * 44 - Math.sin(x * 0.0063) * 18 - Math.sin(x * 0.013 + 2) * 7);
    c.lineTo(W, HOR); c.closePath(); c.fill();
    // lighthouse on the western hill
    const lx = S.LIGHT.x, ly = S.LIGHT.y;
    c.fillStyle = '#141733'; c.beginPath(); c.moveTo(lx - 11, ly + 6); c.lineTo(lx + 11, ly + 6); c.lineTo(lx + 17, ly + 112); c.lineTo(lx - 17, ly + 112); c.closePath(); c.fill();
    c.fillStyle = '#0d0f24'; c.fillRect(lx - 14, ly - 4, 28, 10); c.fillRect(lx - 9, ly - 22, 18, 18);
    c.beginPath(); c.moveTo(lx - 12, ly - 22); c.lineTo(lx, ly - 36); c.lineTo(lx + 12, ly - 22); c.closePath(); c.fill();

    function row(name, y0, col, winA, hMin, hMax, pLit) {
      let x = -20;
      while (x < W + 20) {
        const w = 46 + R() * 74, h = hMin + R() * (hMax - hMin), top = y0 - h, hs = { x, w, h, top, base: y0, wins: [] };
        c.fillStyle = col; c.fillRect(x, top, w, h + 6);
        sn.globalCompositeOperation = 'destination-out'; sn.fillRect(x, top, w, h + 6); // this house hides snow behind it
        const roof = R();
        if (roof < 0.62) {
          const peak = top - 14 - R() * 26;
          c.beginPath(); c.moveTo(x - 5, top + 1); c.lineTo(x + w / 2, peak); c.lineTo(x + w + 5, top + 1); c.closePath(); c.fill();
          sn.beginPath(); sn.moveTo(x - 5, top + 1); sn.lineTo(x + w / 2, peak); sn.lineTo(x + w + 5, top + 1); sn.closePath(); sn.fill();
          sn.globalCompositeOperation = 'source-over';
          sn.beginPath(); sn.moveTo(x - 5, top + 1); sn.lineTo(x + w / 2, peak); sn.lineTo(x + w + 5, top + 1); sn.stroke();
          hs.peak = peak;
        } else {
          if (roof < 0.8) { c.fillRect(x + w * 0.2, top - 10, w * 0.6, 10); sn.fillRect(x + w * 0.2, top - 10, w * 0.6, 10); }
          sn.globalCompositeOperation = 'source-over';
          sn.beginPath(); sn.moveTo(x, top); sn.lineTo(x + w, top); sn.stroke();
          if (roof < 0.8) { sn.beginPath(); sn.moveTo(x + w * 0.2, top - 10); sn.lineTo(x + w * 0.8, top - 10); sn.stroke(); }
          hs.peak = top;
        }
        if (R() < 0.5) { const cx = x + w * (0.15 + R() * 0.6), cy = top - 22 - R() * 14; c.fillRect(cx, cy, 8, 30); hs.chimney = [cx + 4, cy]; }
        const cols = Math.max(1, ((w - 16) / 20) | 0), rows = Math.max(1, ((h - 22) / 28) | 0), cw = (w - 20) / cols;
        for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
          if (R() < 0.18) continue;
          const wx = x + 10 + i * cw + (cw - 10) / 2, wy = top + 14 + j * 28;
          if (R() < pLit) { c.fillStyle = `rgba(255,${(180 + R() * 40) | 0},${(90 + R() * 40) | 0},${winA})`; c.fillRect(wx, wy, 10, 13); }
          else { c.fillStyle = 'rgba(120,140,200,.07)'; c.fillRect(wx, wy, 10, 13); const wn = { x: wx, y: wy, o: R() }; S.windows.push(wn); hs.wins.push(wn); }
          c.fillStyle = col;
        }
        houses[name].push(hs);
        x += w + (R() < 0.25 ? 6 + R() * 18 : 0);
      }
    }
    row('back', HOR - 30, '#090b1d', 0.5, 72, 152, 0.2);
    // clock tower
    const tx = S.CLOCK.x;
    c.fillStyle = '#070817'; c.fillRect(tx - 40, 426, 80, HOR - 426); c.fillRect(tx - 47, 416, 94, 14);
    c.beginPath(); c.moveTo(tx - 44, 416); c.lineTo(tx, 302); c.lineTo(tx + 44, 416); c.closePath(); c.fill(); c.fillRect(tx - 2, 278, 4, 30);
    sn.globalCompositeOperation = 'destination-out'; sn.fillRect(tx - 47, 416, 94, HOR - 416);
    sn.beginPath(); sn.moveTo(tx - 44, 416); sn.lineTo(tx, 302); sn.lineTo(tx + 44, 416); sn.closePath(); sn.fill();
    sn.globalCompositeOperation = 'source-over';
    sn.beginPath(); sn.moveTo(tx - 44, 416); sn.lineTo(tx, 302); sn.lineTo(tx + 44, 416); sn.stroke();
    c.fillStyle = 'rgba(255,190,110,.45)'; c.fillRect(tx - 21, 534, 8, 26); c.fillRect(tx + 13, 534, 8, 26);
    row('front', HOR - 24, '#05060f', 0.85, 46, 104, 0.26);
    S.windows.sort((a, b) => a.o - b.o);
    // quay, string lights, townsfolk
    c.fillStyle = '#0c0e1d'; c.fillRect(0, HOR - 26, W, 30);
    sn.globalCompositeOperation = 'destination-out'; sn.fillRect(0, HOR - 26, W, 30); sn.globalCompositeOperation = 'source-over';
    sn.fillStyle = 'rgba(232,238,255,.55)'; sn.fillRect(0, HOR - 27, W, 2.5);
    for (let x = -60; x < W; x += 170) {
      c.fillStyle = '#0c0e1d'; c.fillRect(x + 83, HOR - 62, 3, 38);
      for (let i = 1; i < 9; i++) {
        const u = i / 9, px = x + 85 + u * 170, py = HOR - 60 + Math.sin(u * Math.PI) * 13;
        c.fillStyle = ['#ffd27a', '#ff9d6b', '#fff0c2', '#ffc05a'][i % 4];
        c.globalAlpha = 0.8; c.fillRect(px - 1.5, py - 1.5, 3, 3);
        c.globalAlpha = 0.15; c.beginPath(); c.arc(px, py, 7, 0, TAU); c.fill(); c.globalAlpha = 1;
      }
    }
    c.fillStyle = '#1c1e36';
    for (let i = 0; i < 64; i++) { const x = R() * W, h = 12 + R() * 9; c.fillRect(x - 2.5, HOR - 26 - h, 5, h); c.beginPath(); c.arc(x, HOR - 26 - h - 3, 3.3, 0, TAU); c.fill(); }
    // harbor: base colour, the town's reflection, ripple lines, the launch barges
    gr = c.createLinearGradient(0, HOR, 0, H); gr.addColorStop(0, '#0c1232'); gr.addColorStop(1, '#03040b');
    c.fillStyle = gr; c.fillRect(0, HOR + 4, W, H - HOR);
    c.save(); c.globalAlpha = 0.42; c.translate(0, 2 * HOR + 4); c.scale(1, -1); c.drawImage(S.base, 0, HOR - 286, W, 286, 0, HOR - 286, W, 286); c.restore();
    for (let y = HOR + 6; y < H; y += 3) { c.fillStyle = `rgba(3,5,14,${0.12 + R() * 0.3 + ((y - HOR) / (H - HOR)) * 0.35})`; c.fillRect(0, y, W, 1.6); }
    for (const b of A.BARGES) {
      c.fillStyle = '#020308'; c.beginPath(); c.moveTo(b.x - 74, b.y - 8); c.lineTo(b.x + 74, b.y - 8); c.lineTo(b.x + 58, b.y + 11); c.lineTo(b.x - 58, b.y + 11); c.closePath(); c.fill();
      for (let i = -1; i <= 1; i++) c.fillRect(b.x + i * 22 - 5, b.y - 24, 10, 17);
    }
    // places the wishes will change
    const near = (list, x) => list.reduce((b, h) => (Math.abs(h.x + h.w / 2 - x) < Math.abs(b.x + b.w / 2 - x) ? h : b));
    spot.bakery = near(houses.front.filter((h) => h.chimney) , 430);
    spot.door = near(houses.front, 1500);
    spot.cards = near(houses.front, 1060);
    spot.cradle = near(houses.back.filter((h) => h.h > 100), 760);
  };

  // Redraw the canvas the renderer uses: base + lit windows + clock + whatever the finished constellations changed.
  // tod: seconds since midnight (for the clock hands). lit: how many dark windows have lit. done: Set of finished thread ids.
  S.compose = function (tod, lit, done) {
    const c = S.canvas.getContext('2d');
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.drawImage(S.base, 0, 0);
    if (done.has('kite')) c.drawImage(S.snow, 0, 0); // "Snow that sticks."
    c.fillStyle = '#ffd58a';
    for (let i = 0; i < Math.min(lit, S.windows.length); i++) { const w = S.windows[i]; c.globalAlpha = 0.95; c.fillRect(w.x, w.y, 10, 13); c.globalAlpha = 0.2; c.fillRect(w.x - 3, w.y - 3, 16, 19); }
    c.globalAlpha = 1;
    if (done.has('oven') && spot.bakery) { // the bakery is open: the oven made it through
      const h = spot.bakery;
      c.fillStyle = '#f2b45c'; c.fillRect(h.x + 7, h.base - 23, h.w - 14, 16);
      c.fillStyle = '#05060f'; for (let mx2 = h.x + 7 + (h.w - 14) / 4; mx2 < h.x + h.w - 8; mx2 += (h.w - 14) / 4) c.fillRect(mx2 - 1, h.base - 23, 2, 16);
      for (let ax = h.x + 3, i = 0; ax < h.x + h.w - 3; ax += 7, i++) { c.fillStyle = i % 2 ? '#d9c9a8' : '#8a2f22'; c.fillRect(ax, h.base - 30, Math.min(7, h.x + h.w - 3 - ax), 6); }
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; c.drawImage(S.GLOW_WARM, h.x - 30, h.base - 70, h.w + 60, 110); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }
    if (done.has('door') && spot.door) { // a door stands open, light across the quay
      const h = spot.door, dx = h.x + h.w / 2;
      c.fillStyle = '#ffe2a6'; c.fillRect(dx - 6, h.base - 24, 12, 24);
      const gr = c.createLinearGradient(0, h.base, 0, HOR + 4);
      gr.addColorStop(0, 'rgba(255,214,140,.55)'); gr.addColorStop(1, 'rgba(255,214,140,0)');
      c.fillStyle = gr; c.beginPath(); c.moveTo(dx - 6, h.base); c.lineTo(dx + 6, h.base); c.lineTo(dx + 34, HOR + 4); c.lineTo(dx - 34, HOR + 4); c.closePath(); c.fill();
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.4; c.drawImage(S.GLOW_WARM, dx - 50, h.base - 60, 100, 100); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }
    if (done.has('hand') && spot.cards) { // the card game is still going, under a green shade
      const h = spot.cards, wx = h.x + h.w / 2 - 12, wy = h.top + 14;
      c.fillStyle = '#c9f2a0'; c.fillRect(wx, wy, 24, 13);
      c.fillStyle = '#1d5a33'; c.fillRect(wx + 6, wy, 12, 4);
    }
    if (done.has('cradle') && spot.cradle) { // a nightlight in an upstairs window
      const h = spot.cradle, wx = h.x + h.w / 2 - 5, wy = h.top + 14;
      c.fillStyle = '#a9d2ff'; c.fillRect(wx, wy, 10, 13);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35; c.drawImage(S.GLOW_BLUE, wx - 25, wy - 24, 60, 60); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }
    if (done.has('dance')) { // two on the quay, at last
      const x = 1322, y = HOR - 26;
      c.fillStyle = '#34375c';
      for (const d of [-5, 5]) { c.fillRect(x + d - 2.5, y - 19, 5, 19); c.beginPath(); c.arc(x + d, y - 22, 3.4, 0, TAU); c.fill(); }
      c.fillRect(x - 3, y - 13, 6, 2);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3; c.drawImage(S.GLOW_WARM, x - 26, y - 44, 52, 52); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }
    if (done.has('band')) { // the band, still together, under its own lamp
      const x = 905, y = HOR - 26;
      c.fillStyle = '#34375c';
      for (const d of [-14, 0, 14]) { c.fillRect(x + d - 2.5, y - 19, 5, 19); c.beginPath(); c.arc(x + d, y - 22, 3.4, 0, TAU); c.fill(); }
      c.strokeStyle = '#6b5a3a'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(x - 17, y - 16); c.lineTo(x - 8, y - 21); c.moveTo(x + 11, y - 15); c.lineTo(x + 21, y - 19); c.stroke();
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.42; c.drawImage(S.GLOW_WARM, x - 44, y - 62, 88, 88); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }
    // the clock
    const k = S.CLOCK, bright = done.has('clock');
    tod = ((tod % 43200) + 43200) % 43200;
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = bright ? 0.85 : 0.5;
    c.drawImage(S.GLOW_WARM, k.x - (bright ? 110 : 80), k.y - (bright ? 110 : 80), bright ? 220 : 160, bright ? 220 : 160);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    c.fillStyle = '#f7e8bb'; c.beginPath(); c.arc(k.x, k.y, k.r, 0, TAU); c.fill(); c.strokeStyle = '#2a1c10'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#2a1c10';
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.fillRect(k.x + Math.sin(a) * (k.r - 5) - 1, k.y - Math.cos(a) * (k.r - 5) - 1, 2, 2); }
    const hand = (a, len, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(k.x, k.y); c.lineTo(k.x + Math.sin(a) * len, k.y - Math.cos(a) * len); c.stroke(); };
    c.strokeStyle = '#1c120a'; c.lineCap = 'round';
    hand((tod / 43200) * TAU, k.r * 0.52, 3.4); hand(((tod % 3600) / 3600) * TAU, k.r * 0.8, 2.4);
    c.strokeStyle = '#b5341c'; hand((Math.floor(tod % 60) / 60) * TAU, k.r * 0.84, 1.2);
  };

  // ------------------------------------------------------------------ drawn every frame, over the light
  const flakes = [];
  for (let i = 0; i < 190; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, z: 0.35 + Math.random() * 0.65, ph: Math.random() * TAU });
  const HS = {};
  const hsl = (h, l) => { const k = h + '_' + l; return HS[k] || (HS[k] = `hsl(${h},90%,${l}%)`); };

  function boat(g, x, y, kind, time) {
    const bob = Math.sin(time * 1.3 + x * 0.01) * 1.5;
    g.save(); g.translate(x, y + bob);
    g.fillStyle = '#04050c';
    if (kind === 'ferry') {
      g.beginPath(); g.moveTo(-52, -6); g.lineTo(52, -6); g.lineTo(42, 8); g.lineTo(-44, 8); g.closePath(); g.fill();
      g.fillRect(-30, -20, 50, 14); g.fillRect(6, -30, 4, 10);
      g.fillStyle = '#ffd58a'; for (let i = 0; i < 5; i++) g.fillRect(-26 + i * 9.5, -16, 5, 5);
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.drawImage(S.GLOW_WARM, -58, -52, 116, 80);
      g.globalAlpha = 0.16; g.drawImage(S.GLOW_WARM, -50, 4, 100, 60);
    } else { // the Gull, a small sailing boat with one lamp at the bow
      g.beginPath(); g.moveTo(-26, -4); g.lineTo(28, -4); g.lineTo(18, 7); g.lineTo(-20, 7); g.closePath(); g.fill();
      g.fillRect(-1, -44, 2.4, 40);
      g.fillStyle = '#1b1e38'; g.beginPath(); g.moveTo(2, -42); g.lineTo(2, -8); g.lineTo(22, -8); g.closePath(); g.fill();
      g.fillStyle = '#ffe2a6'; g.fillRect(22, -10, 4, 5);
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6; g.drawImage(S.GLOW_WARM, 0, -32, 48, 48);
      g.globalAlpha = 0.16; g.drawImage(S.GLOW_WARM, 4, 2, 40, 50);
    }
    g.restore();
  }

  // v: { time, t, wind, sky:Set, done:Set(ids), doneAt:{id:time}, game (or null), showGhosts, playing }
  S.drawLive = function (g, v) {
    const time = v.time, G = v.game;
    // --- the sky you have made
    g.lineCap = 'round';
    for (const th of A.THREADS) {
      const complete = v.done.has(th.id);
      g.strokeStyle = hsl(th.hue, 82); g.lineWidth = complete ? 1.5 : 1;
      g.globalAlpha = complete ? 0.5 : 0.22;
      g.beginPath();
      for (const [i, j] of th.shape.lines) if (v.sky.has(th.ids[i]) && v.sky.has(th.ids[j])) { const a = A.WISHES[th.ids[i]], b = A.WISHES[th.ids[j]]; g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); }
      g.stroke();
      if (complete && !v.playing) { g.globalAlpha = 0.55; g.fillStyle = hsl(th.hue, 84); g.font = 'italic 15px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(th.name, th.at[0] + th.size[0] / 2, th.at[1] + th.size[1] + 7); }
    }
    for (const w of A.WISHES) {
      const th = A.THREADS[w.thread];
      if (!v.sky.has(w.id)) { if (v.showGhosts) { g.globalAlpha = 0.16; g.strokeStyle = '#cfd8ff'; g.lineWidth = 1; g.beginPath(); g.arc(w.x, w.y, 2.6, 0, TAU); g.stroke(); } continue; }
      const born = v.born && v.born[w.id] !== undefined ? clamp(1 - (time - v.born[w.id]) / 1.6, 0, 1) : 0;
      const tw = 0.6 + 0.4 * Math.sin(time * 2.2 + w.id * 1.7), r = 2 + born * 6;
      g.globalAlpha = 0.6 + 0.4 * tw; g.fillStyle = hsl(th.hue, 90);
      g.fillRect(w.x - r / 2, w.y - r / 2, r, r);
      g.globalAlpha = (0.24 + born * 0.6) * tw; g.fillRect(w.x - r * 2.6, w.y - 0.5, r * 5.2, 1); g.fillRect(w.x - 0.5, w.y - r * 2.6, 1, r * 5.2);
    }
    g.globalAlpha = 1;

    // --- the lighthouse: a lamp always, a sweeping beam once "The Light" is whole
    const L = S.LIGHT, pulse = 0.5 + 0.5 * Math.sin(time * 0.9);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.25 + 0.6 * pulse * pulse; g.drawImage(S.GLOW_WARM, L.x - 46, L.y - 59, 92, 92);
    if (v.done.has('light')) {
      const a = time * 0.42, dir = Math.cos(a), len = 1500;
      if (Math.abs(dir) > 0.12) {
        const ex = L.x + dir * len, ey = L.y - 13 - Math.abs(dir) * 90, half = 12 + 30 * Math.abs(dir);
        const gr = g.createLinearGradient(L.x, L.y - 13, ex, ey);
        gr.addColorStop(0, 'rgba(255,240,200,.13)'); gr.addColorStop(0.6, 'rgba(255,240,200,.04)'); gr.addColorStop(1, 'rgba(255,240,200,0)');
        g.globalAlpha = Math.min(1, (Math.abs(dir) - 0.12) * 3); g.fillStyle = gr;
        g.beginPath(); g.moveTo(L.x, L.y - 13); g.lineTo(ex, ey - half); g.lineTo(ex, ey + half); g.closePath(); g.fill();
      }
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;

    // --- smoke from the bakery chimney once the oven wish has come true
    if (v.done.has('oven') && spot.bakery && spot.bakery.chimney) {
      const [cx, cy] = spot.bakery.chimney;
      for (let i = 0; i < 6; i++) { const u = (time * 0.16 + i / 6) % 1; g.globalAlpha = 0.16 * (1 - u); g.fillStyle = '#9aa3c8'; g.beginPath(); g.arc(cx + u * (18 + v.wind * 1.2) + Math.sin(u * 9 + i) * 4, cy - u * 70, 5 + u * 13, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }
    // --- a child and a dog on the quay
    if (v.done.has('dog')) {
      const x = 524, y = HOR - 26, wag = Math.sin(time * 11) * 2.6;
      g.fillStyle = '#34375c';
      g.fillRect(x - 2.2, y - 13, 4.4, 13); g.beginPath(); g.arc(x, y - 16, 3, 0, TAU); g.fill();
      g.fillRect(x + 8, y - 7, 11, 5); g.fillRect(x + 8, y - 3, 2, 3); g.fillRect(x + 17, y - 3, 2, 3); g.fillRect(x + 17, y - 11, 5, 5);
      g.strokeStyle = '#34375c'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x + 8, y - 6); g.lineTo(x + 4 + wag * 0.4, y - 12 - Math.abs(wag)); g.stroke();
    }
    // --- boats
    if (v.done.has('ferry')) { const u = (time * 0.018) % 1.2; if (u < 1) boat(g, -80 + u * (W + 160), HOR + 20, 'ferry', time); }
    if (v.done.has('gull')) { const since = v.doneAt && v.doneAt.gull !== undefined ? time - v.doneAt.gull : 99, u = clamp(since / 14, 0, 1), e = 1 - (1 - u) * (1 - u); boat(g, W + 70 - e * 215, HOR + 26, 'gull', time); }

    // --- the game's own things
    if (G) {
      const t = v.t;
      // burst flashes and the ring that shows what a burst reached
      g.globalCompositeOperation = 'lighter';
      for (const r of G.rings) { if (r.water) continue; const a = 1 - (t - r.t0) / 0.5; if (a <= 0) continue; g.globalAlpha = a * a * 0.4; g.drawImage(S.GLOW_WHITE, r.x - r.R * 1.8, r.y - r.R * 1.8, r.R * 3.6, r.R * 3.6); }
      g.globalCompositeOperation = 'source-over';
      for (const r of G.rings) {
        const age = t - r.t0, a = 1 - age / 0.5; if (a <= 0) continue;
        g.globalAlpha = a * 0.8; g.lineWidth = r.water ? 1.5 : 2; g.strokeStyle = r.water ? 'rgba(190,210,255,.7)' : r.gold ? '#ffe29a' : hsl(r.hue, 78);
        g.beginPath();
        if (r.water) g.ellipse(r.x, r.y, r.R * (age / 0.5) * 1.6, r.R * (age / 0.5) * 0.4, 0, 0, TAU); else g.arc(r.x, r.y, r.R * Math.min(1, age / 0.14), 0, TAU);
        g.stroke();
      }
      // where each shell in flight will burst, closing as it arrives
      for (const sh of G.shells) {
        if (sh.kind === 'auto') continue;
        const s = clamp((t - sh.t0) / (sh.t1 - sh.t0), 0, 1);
        g.globalAlpha = 0.2 + 0.55 * s; g.strokeStyle = sh.on ? '#ffe29a' : '#d9e4ff'; g.lineWidth = 1.5;
        g.beginPath(); g.arc(sh.x, sh.y, 4 + (1 - s) * (sh.kind === 'grand' ? 70 : 30), 0, TAU); g.stroke();
        g.globalAlpha = 0.1 + 0.12 * s; g.setLineDash([3, 7]); g.beginPath(); g.arc(sh.x, sh.y, sh.R, 0, TAU); g.stroke(); g.setLineDash([]);
      }
      g.globalAlpha = 1;
      // lanterns, each with a glow and a streak on the water
      for (const Ln of G.lanterns) {
        const s = Ln.size, by = Ln.y + Math.sin(Ln.phase) * 3;
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = 0.6 * Ln.bright; g.drawImage(S.GLOW_WARM, Ln.x - 62 * s, by - 62 * s, 124 * s, 124 * s);
        const ry = HOR + 4 + (HOR - by) * ((H - HOR) / HOR);
        g.globalAlpha = 0.16 * Ln.bright; g.drawImage(S.GLOW_WARM, Ln.x - 26 * s, ry - 60, 52 * s, 120);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.3 + 0.7 * Ln.bright;
        g.save(); g.translate(Ln.x, by); g.rotate(Math.sin(Ln.phase * 0.7) * 0.09); g.drawImage(S.LANTERN, -18 * s, -24 * s, 36 * s, 48 * s); g.restore();
      }
      g.globalAlpha = 1;
    }
    // barge lamps (they flare when a mortar fires)
    g.globalCompositeOperation = 'lighter';
    for (const b of A.BARGES) { g.globalAlpha = 0.3 + b.kick * 0.7; g.drawImage(S.GLOW_WARM, b.x - 40 - b.kick * 30, b.y - 54 - b.kick * 30, 80 + b.kick * 60, 80 + b.kick * 60); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // snow, leaning with the wind that moves the lanterns
    const dt = v.dt;
    g.fillStyle = '#e9eeff';
    for (const f of flakes) {
      f.ph += dt; f.y += (26 + f.z * 52) * dt; f.x += (v.wind * 1.3 * f.z + Math.sin(f.ph) * 8) * dt;
      if (f.y > HOR + 20) { f.y = -6; f.x = Math.random() * W; }
      if (f.x < -10) f.x += W + 20; if (f.x > W + 10) f.x -= W + 20;
      g.globalAlpha = 0.25 + 0.5 * f.z; const s = 1 + f.z * 1.8; g.fillRect(f.x, f.y, s, s);
    }
    g.globalAlpha = 1;
  };
})();
