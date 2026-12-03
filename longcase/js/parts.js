/* LONGCASE: the moving clock — moon window, light, pendulum, weights, chains, wheels, anchors. World space. */
(function () {
  'use strict';
  var LC = window.LC;
  var parts = LC.parts = {};
  var P = { x: 0, y: 0 };

  function lit(L, r, g, b) {
    var k = Math.min(1.3, L);
    return 'rgb(' + Math.round(Math.min(255, r * (0.25 + 0.75 * k) + 12 * k)) + ',' + Math.round(Math.min(255, g * (0.25 + 0.75 * k) + 14 * k)) + ',' + Math.round(Math.min(255, b * (0.25 + 0.8 * k) + 22 * k)) + ')';
  }
  parts.lit = lit;

  // the room around the case: dark wall, a far window's moonlight
  parts.room = function (g, x0, y0, x1, y1) {
    g.fillStyle = '#07070b'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    var rg = g.createRadialGradient(-620, 620, 40, -620, 620, 1100);
    rg.addColorStop(0, 'rgba(70,84,120,0.16)'); rg.addColorStop(1, 'rgba(70,84,120,0)');
    g.fillStyle = rg; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (y1 > 3948) { g.fillStyle = '#0d0907'; g.fillRect(x0, 3948, x1 - x0, y1 - 3948); }
  };

  var stars = (function () { var r = LC.rng(42), s = []; for (var i = 0; i < 18; i++) s.push([r() * 190 - 95, -r() * 90, r() * 6.28, 0.6 + r()]); return s; })();

  parts.moon = function (g, t, glow) {
    var W = LC.WIN;
    g.save();
    g.beginPath(); g.arc(W.x, W.y, W.r, Math.PI, 0); g.closePath(); g.clip();
    var sky = g.createLinearGradient(0, W.y - W.r, 0, W.y);
    sky.addColorStop(0, '#16244a'); sky.addColorStop(1, '#3a5288');
    g.fillStyle = sky; g.fillRect(W.x - W.r, W.y - W.r, W.r * 2, W.r);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i], a = 0.45 + 0.4 * Math.sin(t * 1.1 + s[2]);
      g.fillStyle = 'rgba(235,240,255,' + a + ')'; g.fillRect(W.x + s[0], W.y + s[1], s[3], s[3]);
    }
    var mx = W.x - 14 + Math.sin(t * 0.013) * 12, my = W.y - 50;
    var halo = g.createRadialGradient(mx, my, 10, mx, my, 95);
    halo.addColorStop(0, 'rgba(225,235,255,0.55)'); halo.addColorStop(1, 'rgba(200,215,255,0)');
    g.fillStyle = halo; g.fillRect(W.x - W.r, W.y - W.r, W.r * 2, W.r);
    var md = g.createRadialGradient(mx - 9, my - 10, 3, mx, my, 31);
    md.addColorStop(0, '#ffffff'); md.addColorStop(0.6, '#e6ecf6'); md.addColorStop(1, '#b9c4da');
    g.fillStyle = md; g.beginPath(); g.arc(mx, my, 30, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(150,160,190,0.3)';
    g.beginPath(); g.arc(mx - 9, my - 5, 8, 0, 6.283); g.fill();
    g.beginPath(); g.arc(mx + 8, my + 8, 6, 0, 6.283); g.fill();
    g.beginPath(); g.arc(mx + 10, my - 11, 4, 0, 6.283); g.fill();
    for (var h = -1; h <= 1; h += 2) {           // the two painted half-globes at the foot of the arch
      var hx = W.x + h * W.r / 2, hg = g.createRadialGradient(hx - 8, W.y - 26, 4, hx, W.y, W.r / 2);
      hg.addColorStop(0, '#2c3c66'); hg.addColorStop(1, '#121a30');
      g.fillStyle = hg; g.beginPath(); g.arc(hx, W.y, W.r / 2, Math.PI, 0); g.fill();
      g.strokeStyle = 'rgba(214,180,100,0.5)'; g.lineWidth = 1.2; g.stroke();
    }
    g.restore();
    var rim = g.createLinearGradient(0, W.y - W.r - 6, 0, W.y + 6);
    rim.addColorStop(0, '#f6dc94'); rim.addColorStop(1, '#8a6526');
    g.strokeStyle = rim; g.lineWidth = 7;
    g.beginPath(); g.arc(W.x, W.y, W.r + 3, Math.PI, 0); g.lineTo(W.x - W.r - 3, W.y); g.closePath(); g.stroke();
    g.save(); g.globalCompositeOperation = 'lighter';
    var bl = g.createRadialGradient(W.x, W.y - 40, 20, W.x, W.y - 20, 300);
    bl.addColorStop(0, 'rgba(160,185,255,' + 0.26 * glow + ')'); bl.addColorStop(1, 'rgba(120,150,230,0)');
    g.fillStyle = bl; g.fillRect(W.x - 320, W.y - 330, 640, 640);
    g.restore();
  };

  // the shaft of moonlight, painted soft once and laid over the case
  var shaft = null;
  function makeShaft() {
    shaft = document.createElement('canvas'); shaft.width = 200; shaft.height = 640;
    var g = shaft.getContext('2d');
    g.filter = 'blur(6px)';
    for (var k = 0; k < 3; k++) {
      var gr = g.createLinearGradient(0, 0, 0, 640);
      gr.addColorStop(0, 'rgba(178,192,226,' + (0.3 - k * 0.07) + ')');
      gr.addColorStop(0.3, 'rgba(160,176,214,' + (0.1 - k * 0.02) + ')');
      gr.addColorStop(1, 'rgba(140,156,200,0)');
      g.fillStyle = gr;
      var a = 22 - k * 6, b = 90 - k * 30;
      g.beginPath(); g.moveTo(100 - a, 8); g.lineTo(100 + a, 8); g.lineTo(100 + b, 640); g.lineTo(100 - b, 640); g.closePath(); g.fill();
    }
  }
  var motes = (function () { var r = LC.rng(17), m = []; for (var i = 0; i < 90; i++) m.push([r(), r(), r() * 6.28, 6 + r() * 14, 0.6 + r() * 1.4]); return m; })();

  parts.beam = function (g, t, k, y0, y1) {
    if (!shaft) makeShaft();
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, k);
    g.drawImage(shaft, 0, 190, 720, 2300);
    g.globalAlpha = 1;
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i], y = 220 + ((m[1] * 2200 + t * m[3]) % 2200);
      if (y < y0 - 10 || y > y1 + 10) continue;
      var half = 60 + (y - 205) * 0.17, x = 360 + (m[0] * 2 - 1) * half + Math.sin(t * 0.3 + m[2]) * 14;
      var a = (0.25 + 0.25 * Math.sin(t * 1.7 + m[2] * 3)) * Math.exp(-(y - 205) / 1300) * k;
      g.fillStyle = 'rgba(215,225,255,' + a + ')'; g.fillRect(x, y, m[4], m[4]);
    }
    g.restore();
  };

  parts.pendulum = function (g, t) {
    var th = LC.pend(t), P0 = LC.PIVOT, len = LC.BOB, R = LC.BOB_R;
    g.save(); g.translate(P0.x, P0.y); g.rotate(-th);
    g.fillStyle = '#c9cdd6'; g.fillRect(-2.5, -6, 5, 26);              // suspension spring
    var gr = g.createLinearGradient(0, 0, 0, len);
    for (var s = 0; s <= 4; s++) {
      var L = LC.light(P0.x, P0.y + len * s / 4);
      gr.addColorStop(s / 4, lit(L, 142, 128, 108));
    }
    g.fillStyle = gr; g.fillRect(-4, 18, 8, len - R - 10);
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(1.6, 18, 2.4, len - R - 10);
    g.fillStyle = 'rgba(255,250,235,0.16)'; g.fillRect(-3.2, 18, 1.4, len - R - 10);
    var Lb = LC.light(P0.x, P0.y + len);
    var bg = g.createRadialGradient(-22, len - 26, 6, 0, len, R);
    bg.addColorStop(0, lit(Lb * 1.3, 255, 236, 170)); bg.addColorStop(0.45, lit(Lb, 200, 150, 64)); bg.addColorStop(1, lit(Lb * 0.7, 92, 62, 22));
    g.fillStyle = bg; g.beginPath(); g.arc(0, len, R, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(40,25,6,0.6)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(255,255,255,' + 0.18 * Math.min(1, Lb) + ')';
    g.beginPath(); g.ellipse(-24, len - 30, 18, 9, -0.6, 0, 6.283); g.fill();
    g.fillStyle = lit(Lb, 120, 84, 30); g.beginPath(); g.arc(0, len, 7, 0, 6.283); g.fill();   // rating nut
    g.restore();
    g.fillStyle = lit(LC.light(360, 880), 170, 125, 50); g.fillRect(P0.x - 16, P0.y - 14, 32, 12);  // back cock
  };

  parts.weights = function (g) {
    LC.weights.forEach(function (w) {
      var L = LC.light(w.x, (w.top + w.bot) / 2), hw = 40;
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.roundRect(w.x - hw + 7, w.top + 8, hw * 2, w.bot - w.top, 6); g.fill();
      var gr = g.createLinearGradient(w.x - hw, 0, w.x + hw, 0);
      gr.addColorStop(0, lit(L * 0.6, 90, 62, 22)); gr.addColorStop(0.3, lit(L * 1.25, 236, 196, 110));
      gr.addColorStop(0.55, lit(L, 176, 128, 50)); gr.addColorStop(1, lit(L * 0.5, 70, 46, 16));
      g.fillStyle = gr; g.beginPath(); g.roundRect(w.x - hw, w.top, hw * 2, w.bot - w.top, 6); g.fill();
      g.fillRect(w.x - hw - 3, w.top + 10, hw * 2 + 6, 9); g.fillRect(w.x - hw - 3, w.bot - 20, hw * 2 + 6, 9);
      g.fillStyle = 'rgba(40,24,6,0.45)'; g.fillRect(w.x - hw - 3, w.top + 18, hw * 2 + 6, 1.5); g.fillRect(w.x - hw - 3, w.bot - 12, hw * 2 + 6, 1.5);
      g.fillStyle = lit(L, 170, 124, 48);                                  // pulley and finial
      g.beginPath(); g.arc(w.x, w.hook + 8, 12, 0, 6.283); g.fill();
      g.fillStyle = 'rgba(30,18,4,0.7)'; g.beginPath(); g.arc(w.x, w.hook + 8, 4, 0, 6.283); g.fill();
      g.fillStyle = lit(L, 170, 124, 48); g.fillRect(w.x - 3, w.top - 12, 6, 14);
      g.beginPath(); g.moveTo(w.x - 10, w.bot); g.lineTo(w.x + 10, w.bot); g.lineTo(w.x + 3, w.bot + 18); g.lineTo(w.x - 3, w.bot + 18); g.closePath(); g.fill();
    });
  };

  parts.chains = function (g, y0, y1) {
    LC.weights.forEach(function (w) {
      var a = Math.max(w.chainTop, Math.floor((y0 - 10) / 9) * 9), b = Math.min(w.hook, y1 + 10);
      for (var y = a; y < b; y += 9) {
        var L = LC.light(w.x, y), odd = (Math.round(y / 9) & 1);
        g.strokeStyle = lit(L, odd ? 150 : 120, odd ? 112 : 88, odd ? 50 : 36); g.lineWidth = odd ? 1.6 : 2.2;
        g.beginPath();
        if (odd) g.ellipse(w.x, y + 4.5, 2.8, 5.6, 0, 0, 6.283); else { g.moveTo(w.x, y - 1); g.lineTo(w.x, y + 10); }
        g.stroke();
      }
    });
  };

  parts.gears = function (g, t) {
    LC.gears.forEach(function (w, wi) {
      var a = LC.gearAngle(w, t), L = Math.min(1.25, LC.light(w.x, w.y));
      g.save(); g.translate(w.x, w.y); g.rotate(a);
      var ux = -Math.sin(a), uy = -Math.cos(a);
      var gr = g.createLinearGradient(ux * w.r, uy * w.r, -ux * w.r, -uy * w.r);
      gr.addColorStop(0, lit(L * 1.3, 246, 214, 130)); gr.addColorStop(0.5, lit(L, 186, 138, 56)); gr.addColorStop(1, lit(L * 0.6, 96, 66, 22));
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.beginPath(); g.arc(4, 5, w.r, 0, 6.283); g.arc(4, 5, w.r - 15, 0, -Math.PI * 2, true); g.fill();
      g.beginPath();
      var n = w.n, ro = w.r, ri = w.r - 5.5;
      for (var i = 0; i < n; i++) {
        var q = i / n * 6.283, d = 6.283 / n;
        g.lineTo(Math.cos(q) * ri, Math.sin(q) * ri); g.lineTo(Math.cos(q + d * 0.28) * ro, Math.sin(q + d * 0.28) * ro);
        g.lineTo(Math.cos(q + d * 0.55) * ro, Math.sin(q + d * 0.55) * ro); g.lineTo(Math.cos(q + d * 0.8) * ri, Math.sin(q + d * 0.8) * ri);
      }
      g.closePath();
      g.moveTo(w.r - 15, 0); g.arc(0, 0, w.r - 15, 0, -Math.PI * 2, true);
      g.fillStyle = gr; g.fill('evenodd');
      g.strokeStyle = 'rgba(28,16,3,0.75)'; g.lineWidth = 1.1; g.stroke();
      var spokes = wi === 1 ? 4 : 5, sw = wi === 1 ? 4 : 7, k, sa;
      g.lineCap = 'butt';
      for (var pass = 0; pass < 2; pass++) {
        g.strokeStyle = pass ? gr : 'rgba(28,16,3,0.75)'; g.lineWidth = pass ? sw : sw + 2.2;
        for (k = 0; k < spokes; k++) {
          sa = k / spokes * 6.283;
          g.beginPath(); g.moveTo(Math.cos(sa) * w.hub, Math.sin(sa) * w.hub); g.lineTo(Math.cos(sa) * (w.r - 14.5), Math.sin(sa) * (w.r - 14.5)); g.stroke();
        }
      }
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, w.hub, 0, 6.283); g.fill();
      g.strokeStyle = 'rgba(28,16,3,0.7)'; g.lineWidth = 1.1; g.stroke();
      g.fillStyle = 'rgba(40,26,8,0.8)'; g.beginPath(); g.arc(0, 0, 3.5, 0, 6.283); g.fill();
      g.restore();
    });
    var e = LC.gears[1], rock = LC.pend(t) * 3.2;            // the pallets rock over the escape wheel
    g.save(); g.translate(e.x, e.y - e.r - 14); g.rotate(rock);
    g.strokeStyle = lit(LC.light(e.x, e.y - 80), 150, 156, 170); g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-40, 26); g.lineTo(-30, 4); g.lineTo(0, -6); g.lineTo(30, 4); g.lineTo(40, 26); g.stroke();
    g.fillStyle = 'rgba(30,20,8,0.9)'; g.beginPath(); g.arc(0, -6, 4, 0, 6.283); g.fill();
    g.restore();
  };

  // nails, rings, collars, pins, hooks: everything silk can hold
  parts.anchors = function (g, t, y0, y1) {
    var A = LC.anchors;
    for (var i = 1; i < A.length; i++) {
      var a = A[i]; LC.anchorPos(i, t, P);
      if (P.y < y0 - 30 || P.y > y1 + 30) continue;
      var L = Math.min(1.3, LC.light(P.x, P.y)), x = P.x, y = P.y;
      if (a.k === 'nail') {
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.arc(x + 1.8, y + 2.2, 5, 0, 6.283); g.fill();
        var ng = g.createRadialGradient(x - 1.6, y - 1.8, 0.5, x, y, 5);
        ng.addColorStop(0, lit(L + 0.5, 200, 205, 215)); ng.addColorStop(0.5, lit(L, 92, 92, 100)); ng.addColorStop(1, lit(L * 0.6, 40, 38, 40));
        g.fillStyle = ng; g.beginPath(); g.arc(x, y, 4.8, 0, 6.283); g.fill();
      } else if (a.k === 'ring' || a.k === 'weight') {
        g.strokeStyle = lit(L * 1.1, 214, 168, 80); g.lineWidth = 2.6;
        g.beginPath(); g.arc(x, y, 6.5, 0, 6.283); g.stroke();
        g.strokeStyle = 'rgba(255,240,200,' + 0.3 * L + ')'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 6.5, 3.6, 5.2); g.stroke();
      } else if (a.k === 'pend' || a.k === 'pivot') {
        g.fillStyle = lit(L * 1.1, 210, 160, 70); g.beginPath(); g.roundRect(x - 7, y - 4, 14, 8, 2); g.fill();
        g.fillStyle = 'rgba(40,24,6,0.7)'; g.fillRect(x - 7, y + 2, 14, 1.4);
      } else if (a.k === 'gear') {
        g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.arc(x + 1.5, y + 2, 4.6, 0, 6.283); g.fill();
        g.fillStyle = lit(L, 200, 204, 214); g.beginPath(); g.arc(x, y, 4.3, 0, 6.283); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x - 1.2, y - 1.4, 1.5, 0, 6.283); g.fill();
      } else if (a.k === 'top') {                     // a brass ring on a short chain from the arch
        for (var cy = LC.WIN.y + 8, c = 0; cy < y - 12; cy += 9, c++) {
          g.strokeStyle = lit(L, c & 1 ? 200 : 160, c & 1 ? 156 : 120, c & 1 ? 70 : 50); g.lineWidth = c & 1 ? 1.6 : 2.2;
          g.beginPath();
          if (c & 1) g.ellipse(x, cy + 4.5, 2.8, 5.6, 0, 0, 6.283); else { g.moveTo(x, cy - 1); g.lineTo(x, cy + 10); }
          g.stroke();
        }
        g.strokeStyle = lit(L * 1.2, 236, 196, 110); g.lineWidth = 3.2;
        g.beginPath(); g.arc(x, y, 8, 0, 6.283); g.stroke();
        g.strokeStyle = 'rgba(255,245,215,0.45)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, 8, 3.6, 5.4); g.stroke();
      }
    }
  };
})();
