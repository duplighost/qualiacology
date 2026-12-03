/* LONGCASE: the case itself, painted once into tall strips at screen resolution and reused. */
(function () {
  'use strict';
  var LC = window.LC;
  var art = LC.art = {};
  var X0 = -180, X1 = 900, CH = 480, ORG = -96, COUNT = 9;
  var cache = {}, scale = 0, G = null;

  // outer edge of the case sides: [y, thickness] — cornice, hood, waist, trunk, base, plinth
  var PROFILE = [[-96, 132], [-56, 120], [-34, 138], [-8, 120], [14, 96], [40, 80], [70, 70], [858, 70], [872, 84],
    [892, 70], [918, 50], [946, 36], [966, 30], [3128, 30], [3146, 42], [3170, 66], [3184, 78], [3800, 78], [3812, 98], [3950, 98]];

  function outline(g) {
    g.beginPath();
    for (var i = 0; i < PROFILE.length; i++) g.lineTo(-PROFILE[i][1], PROFILE[i][0]);
    for (i = PROFILE.length - 1; i >= 0; i--) g.lineTo(LC.W + PROFILE[i][1], PROFILE[i][0]);
    g.closePath();
  }

  function setup() {
    var r = LC.rng(1234), lines = [], knots = [], holes = [], stains = [], k;
    var planks = [[0, 238], [238, 481], [481, 720]];
    for (k = 0; k < 11; k++) knots.push({ x: 24 + r() * 672, y: 120 + r() * 3700, rx: 4 + r() * 7, ry: 10 + r() * 18 });
    for (k = 0; k < 70; k++) holes.push({ x: 12 + r() * 696, y: 60 + r() * 3800, r: 0.8 + r() * 1.6 });
    for (k = 0; k < 14; k++) stains.push({ x: r() * 720, y: 100 + r() * 3780, r: 40 + r() * 140, a: 0.05 + r() * 0.1 });
    planks.forEach(function (p) {
      for (var i = 0; i < 72; i++) {
        var dark = r() < 0.72;
        lines.push({
          x: p[0] + 3 + r() * (p[1] - p[0] - 6), a1: 2 + r() * 10, f1: 6.283 / (600 + r() * 1400), p1: r() * 6.28,
          a2: r() * 2.5, f2: 6.283 / (80 + r() * 200), p2: r() * 6.28, w: 0.5 + r() * r() * 2.6,
          c: dark ? 'rgba(26,13,6,' : 'rgba(176,118,70,', al: dark ? 0.08 + r() * 0.28 : 0.04 + r() * 0.1,
          lo: p[0] + 2, hi: p[1] - 2
        });
      }
    });
    G = { lines: lines, knots: knots, holes: holes, stains: stains, planks: planks };
  }

  function gx(l, y) {
    var x = l.x + l.a1 * Math.sin(y * l.f1 + l.p1) + l.a2 * Math.sin(y * l.f2 + l.p2), ks = G.knots;
    for (var k = 0; k < ks.length; k++) {
      var kn = ks[k], dy = (y - kn.y) / (kn.ry * 1.8);
      if (dy > 3 || dy < -3) continue;
      var dx = x - kn.x, ax = Math.abs(dx);
      if (ax > kn.rx * 8) continue;
      x += (dx < 0 ? -1 : 1) * kn.rx * 2.4 * Math.exp(-dy * dy) * Math.exp(-ax / (kn.rx * 3));
    }
    return LC.clamp(x, l.lo, l.hi);
  }

  function board(g, y0, y1) {
    var top = Math.max(y0, -96), bot = Math.min(y1, LC.FLOOR + 2), i;
    if (bot <= top) return;
    var cols = ['#8a5732', '#7d4e2d', '#90603a'];
    G.planks.forEach(function (p, pi) {
      var gr = g.createLinearGradient(p[0], 0, p[1], 0);
      gr.addColorStop(0, '#53321c'); gr.addColorStop(0.16, cols[pi]); gr.addColorStop(0.82, cols[pi]); gr.addColorStop(1, '#4d2e19');
      g.fillStyle = gr; g.fillRect(p[0], top, p[1] - p[0], bot - top);
    });
    var s0 = Math.floor(top / 8) * 8;
    for (i = 0; i < G.lines.length; i++) {
      var l = G.lines[i];
      g.beginPath();
      for (var y = s0; y <= bot + 8; y += 8) g.lineTo(gx(l, y), y);
      g.strokeStyle = l.c + l.al + ')'; g.lineWidth = l.w; g.stroke();
    }
    G.knots.forEach(function (k) {
      if (k.y + k.ry * 3 < top || k.y - k.ry * 3 > bot) return;
      for (var q = 3; q >= 0; q--) {
        g.beginPath(); g.ellipse(k.x, k.y, k.rx * (1 + q * 0.55), k.ry * (1 + q * 0.35), 0, 0, 6.283);
        g.strokeStyle = 'rgba(24,12,5,' + (0.16 + q * 0.04) + ')'; g.lineWidth = 1.1; g.stroke();
      }
      g.fillStyle = 'rgba(30,15,6,0.65)'; g.beginPath(); g.ellipse(k.x, k.y, k.rx * 0.7, k.ry * 0.5, 0, 0, 6.283); g.fill();
    });
    G.stains.forEach(function (s) {
      if (s.y + s.r < top || s.y - s.r > bot) return;
      var rg = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      rg.addColorStop(0, 'rgba(18,9,4,' + s.a + ')'); rg.addColorStop(1, 'rgba(18,9,4,0)');
      g.fillStyle = rg; g.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
    });
    G.holes.forEach(function (h) {
      if (h.y < top - 4 || h.y > bot + 4) return;
      g.fillStyle = 'rgba(10,5,2,0.8)'; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 6.283); g.fill();
      g.fillStyle = 'rgba(190,140,90,0.12)'; g.beginPath(); g.arc(h.x + 0.6, h.y + h.r * 0.9, h.r * 0.8, 0, 3.14); g.fill();
    });
    for (i = 1; i < G.planks.length; i++) {
      var x = G.planks[i][0];
      g.fillStyle = 'rgba(8,4,2,0.92)'; g.fillRect(x - 1.4, top, 2.8, bot - top);
      g.fillStyle = 'rgba(210,160,110,0.07)'; g.fillRect(x + 1.4, top, 1, bot - top);
    }
  }

  function roofAndFloor(g, y0, y1) {
    if (y0 < 40) {
      g.fillStyle = '#2f1b0e'; g.fillRect(0, -96, LC.W, 130);
      for (var y = -90; y < 34; y += 7) { g.fillStyle = 'rgba(15,7,3,' + (0.2 + 0.15 * Math.sin(y * 1.7)) + ')'; g.fillRect(0, y, LC.W, 1.2); }
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, 28, LC.W, 6);
    }
    if (y1 > 3860) {
      var gr = g.createLinearGradient(0, 3888, 0, 3906);
      gr.addColorStop(0, '#6a462b'); gr.addColorStop(0.25, '#4a2e1a'); gr.addColorStop(1, '#24140a');
      g.fillStyle = gr; g.fillRect(0, 3888, LC.W, 18);
      g.fillStyle = '#1d1008'; g.fillRect(0, 3906, LC.W, 50);
      g.fillStyle = 'rgba(150,110,70,0.18)'; g.fillRect(0, 3916, LC.W, 2); g.fillRect(0, 3930, LC.W, 1.5);
      var r = LC.rng(9);
      for (var i = 0; i < 160; i++) { g.fillStyle = 'rgba(200,180,150,' + (0.05 + r() * 0.12) + ')'; g.fillRect(r() * LC.W, 3885 + r() * 4, 1 + r() * 2.5, 1); }
      crank(g);
    }
  }

  // the winding crank, left on the floor of the case
  function crank(g) {
    g.save(); g.translate(560, 3879); g.rotate(-0.05);
    var b = g.createLinearGradient(0, -8, 0, 8);
    b.addColorStop(0, '#d9b35e'); b.addColorStop(0.45, '#9a7330'); b.addColorStop(1, '#4b3412');
    g.fillStyle = b; g.beginPath(); g.roundRect(-34, -7, 50, 14, 3); g.fill();
    g.fillStyle = '#2a1c0a'; g.fillRect(-36, -4, 3, 8);
    g.fillStyle = b; g.fillRect(14, -9, 7, 18);
    g.strokeStyle = '#8d6a2c'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(20, -2); g.lineTo(46, -18); g.stroke();
    g.fillStyle = '#3a2112'; g.beginPath(); g.ellipse(50, -22, 6, 9, -0.5, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(255,220,160,0.25)'; g.beginPath(); g.ellipse(48, -25, 2, 4, -0.5, 0, 6.283); g.fill();
    g.restore();
  }

  // back plate of the movement and the seat board it stands on
  function movement(g, y0, y1) {
    if (y1 < 420 || y0 > 910) return;
    var gr = g.createLinearGradient(0, 430, 0, 866);
    gr.addColorStop(0, '#6f5631'); gr.addColorStop(0.5, '#4e3a1e'); gr.addColorStop(1, '#2f2210');
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.roundRect(137, 439, 460, 436, 12); g.fill();
    g.fillStyle = gr; g.beginPath(); g.roundRect(130, 430, 460, 436, 12); g.fill();
    g.save(); g.clip();
    var r = LC.rng(55), k;
    for (k = 0; k < 140; k++) {                                  // brushed and tarnished
      var bx = 130 + r() * 460, by = 430 + r() * 436;
      g.strokeStyle = 'rgba(255,222,160,' + (0.02 + r() * 0.04) + ')'; g.lineWidth = 0.6;
      g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + 40 + r() * 60, by - 10 - r() * 14); g.stroke();
    }
    for (k = 0; k < 26; k++) {
      var sx = 130 + r() * 460, sy = 430 + r() * 436, sr = 6 + r() * 30;
      var tg = g.createRadialGradient(sx, sy, 0, sx, sy, sr);
      tg.addColorStop(0, 'rgba(20,30,18,' + (0.12 + r() * 0.15) + ')'); tg.addColorStop(1, 'rgba(20,30,18,0)');
      g.fillStyle = tg; g.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    }
    g.restore();
    g.strokeStyle = 'rgba(20,12,2,0.6)'; g.lineWidth = 1.2; g.beginPath(); g.roundRect(141, 441, 438, 414, 8); g.stroke();
    g.strokeStyle = 'rgba(255,225,160,0.22)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(142, 431.5); g.lineTo(578, 431.5); g.stroke();
    [[154, 454], [566, 454], [154, 842], [566, 842]].forEach(function (p) {
      var rg = g.createRadialGradient(p[0] - 3, p[1] - 3, 1, p[0], p[1], 12);
      rg.addColorStop(0, '#f0d58e'); rg.addColorStop(0.6, '#a57d34'); rg.addColorStop(1, '#4a3310');
      g.fillStyle = rg; g.beginPath(); g.arc(p[0], p[1], 11, 0, 6.283); g.fill();
    });
    LC.gears.forEach(function (w) { g.fillStyle = 'rgba(30,18,4,0.55)'; g.beginPath(); g.arc(w.x, w.y, w.hub + 5, 0, 6.283); g.fill(); });
    var sb = g.createLinearGradient(0, 866, 0, 898);
    sb.addColorStop(0, '#8a6038'); sb.addColorStop(0.3, '#6b4527'); sb.addColorStop(1, '#3a2312');
    g.fillStyle = sb; g.fillRect(112, 866, 496, 32);
    g.fillStyle = 'rgba(20,10,4,0.4)'; for (var x = 116; x < 604; x += 23) g.fillRect(x, 870 + (x % 7), 14, 0.8);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(112, 898, 496, 10);
  }

  function walls(g) {
    [-1, 1].forEach(function (side) {
      g.beginPath();
      for (var i = 0; i < PROFILE.length; i++) g.lineTo(side < 0 ? -PROFILE[i][1] : LC.W + PROFILE[i][1], PROFILE[i][0]);
      for (i = PROFILE.length - 1; i >= 0; i--) g.lineTo(side < 0 ? 0 : LC.W, PROFILE[i][0]);
      g.closePath();
      var gr = g.createLinearGradient(side < 0 ? -138 : LC.W + 138, 0, side < 0 ? 0 : LC.W, 0);
      gr.addColorStop(0, '#24140a'); gr.addColorStop(0.75, '#3f2615'); gr.addColorStop(1, '#5a3820');
      g.fillStyle = gr; g.fill();
      for (i = 1; i < PROFILE.length - 1; i++) {
        var y = PROFILE[i][0], t = PROFILE[i][1];
        g.fillStyle = 'rgba(255,215,160,0.08)'; g.fillRect(side < 0 ? -t : LC.W, y - 1, t, 1.5);
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(side < 0 ? -t : LC.W, y + 0.5, t, 2);
      }
    });
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, -96, 9, 4046); g.fillRect(LC.W - 9, -96, 9, 4046);
  }

  function keyGlow(x, y) { var dx = x - 575, dy = y - 3040; return 0.3 * Math.exp(-(dx * dx + dy * dy) / 12000); }

  function lightMap(g, y0) {
    var st = 8, lw = Math.ceil((LC.W + 280) / st), lh = CH / st + 2;
    var c = document.createElement('canvas'); c.width = lw; c.height = lh;
    var cg = c.getContext('2d'), img = cg.createImageData(lw, lh), d = img.data;
    for (var j = 0; j < lh; j++) for (var i = 0; i < lw; i++) {
      var x = -140 + (i + 0.5) * st, y = y0 + (j - 0.5) * st;
      var out = x < 0 || x > LC.W ? 0.6 : 1, cx = LC.clamp(x, 0, LC.W);
      var L = LC.moonLight(cx, y) * out, am = LC.ambient(y) * out;
      if (y > 870 && y < 1700) L *= 1 - 0.25 * Math.exp(-Math.pow((x - 360) / 190, 2)) * LC.smooth(1700, 900, y);
      var wm = keyGlow(x, y), o = (j * lw + i) * 4;
      d[o] = Math.min(255, 255 * (0.04 + am * 1.02 + L * 0.76 + wm));
      d[o + 1] = Math.min(255, 255 * (0.04 + am * 0.84 + L * 0.86 + wm * 0.6));
      d[o + 2] = Math.min(255, 255 * (0.05 + am * 0.66 + L * 1.0 + wm * 0.25));
      d[o + 3] = 255;
    }
    cg.putImageData(img, 0, 0);
    g.save(); outline(g); g.clip();
    g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true;
    g.drawImage(c, -140, y0 - st, lw * st, lh * st);
    g.restore();
  }

  function patches(g, y0, y1) {
    g.save(); outline(g); g.clip();
    g.globalCompositeOperation = 'lighter';
    if (y0 < 2960 && y1 > 2440) {          // light through the round glass of the trunk door
      var rg = g.createRadialGradient(360, 2705, 8, 360, 2705, 175);
      rg.addColorStop(0, 'rgba(120,150,215,0.2)'); rg.addColorStop(0.6, 'rgba(105,135,200,0.11)'); rg.addColorStop(1, 'rgba(90,120,180,0)');
      g.fillStyle = rg; g.beginPath(); g.ellipse(360, 2705, 175, 150, 0, 0, 6.283); g.fill();
    }
    if (y0 < 3130 && y1 > 2950) {          // a keyhole of lamplight from the hall
      var hg = g.createRadialGradient(575, 3040, 2, 575, 3040, 70);
      hg.addColorStop(0, 'rgba(255,160,80,0.16)'); hg.addColorStop(1, 'rgba(255,140,60,0)');
      g.fillStyle = hg; g.fillRect(500, 2965, 150, 150);
      g.filter = 'blur(1.5px)';
      g.fillStyle = 'rgba(255,190,110,0.6)';
      g.beginPath(); g.arc(575, 3030, 8, 0, 6.283); g.fill();
      g.beginPath(); g.moveTo(571, 3034); g.lineTo(579, 3034); g.lineTo(583, 3062); g.lineTo(567, 3062); g.closePath(); g.fill();
      g.filter = 'none';
    }
    if (y0 < 1000) {                       // the moon window's light on the hood boards
      var mg = g.createRadialGradient(360, 230, 20, 360, 260, 560);
      mg.addColorStop(0, 'rgba(150,175,235,0.2)'); mg.addColorStop(1, 'rgba(120,150,220,0)');
      g.fillStyle = mg; g.fillRect(-140, -96, 1000, 1100);
    }
    for (var y = Math.floor(y0 / 24) * 24; y < y1 + 24; y += 24) {   // inner edges catch the light
      var L = Math.min(1.1, LC.light(0, y)) * 0.32, R = Math.min(1.1, LC.light(LC.W, y)) * 0.32;
      g.fillStyle = 'rgba(190,205,250,' + L + ')'; g.fillRect(9, y, 1.2, 24);
      g.fillStyle = 'rgba(190,205,250,' + R + ')'; g.fillRect(LC.W - 10.2, y, 1.2, 24);
    }
    g.restore();
  }

  function render(k) {
    var y0 = ORG + k * CH, y1 = y0 + CH;
    var c = document.createElement('canvas');
    c.width = Math.ceil((X1 - X0) * scale); c.height = Math.ceil(CH * scale) + 2;
    var g = c.getContext('2d');
    g.setTransform(scale, 0, 0, scale, -X0 * scale, -y0 * scale);
    g.save(); g.beginPath(); g.rect(X0, y0 - 4, X1 - X0, CH + 8); g.clip();
    board(g, y0 - 4, y1 + 4);
    roofAndFloor(g, y0, y1);
    movement(g, y0, y1);
    walls(g);
    lightMap(g, y0);
    patches(g, y0 - 4, y1 + 4);
    g.restore();
    return c;
  }

  art.setScale = function (s) { if (Math.abs(s - scale) > 1e-6) { scale = s; cache = {}; } if (!G) setup(); };
  art.ready = function (k) { return !!cache[k]; };
  art.warm = function (n) {                // paint a few strips ahead of need
    for (var k = 0; k < COUNT && n > 0; k++) if (!cache[k]) { cache[k] = render(k); n--; }
  };
  art.draw = function (ctx, camX, camY, W, H) {
    var top = camY - H / 2 / scale, bot = camY + H / 2 / scale;
    for (var k = Math.floor((top - ORG) / CH); k <= Math.floor((bot - ORG) / CH); k++) {
      if (k < 0 || k >= COUNT) continue;
      var c = cache[k] || (cache[k] = render(k));
      ctx.drawImage(c, Math.round((X0 - camX) * scale + W / 2), Math.round((ORG + k * CH - camY) * scale + H / 2));
    }
  };
})();
