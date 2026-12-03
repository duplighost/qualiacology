/* LONGCASE: silk, the spider, the aim. World space unless it says screen. */
(function () {
  'use strict';
  var LC = window.LC;
  var draw = LC.draw = {};
  var P = { x: 0, y: 0 }, Q = { x: 0, y: 0 };

  // webs: old ones grey and sagging, this climb's bright where the moon reaches
  draw.threads = function (g, list, t, y0, y1, dim) {
    g.lineCap = 'round';
    for (var j = 0; j < list.length; j++) {
      var w = list[j];
      LC.anchorPos(w.a, t, P); LC.anchorPos(w.b, t, Q);
      if (Math.max(P.y, Q.y) < y0 - 20 || Math.min(P.y, Q.y) > y1 + 20) continue;
      var dx = Q.x - P.x, dy = Q.y - P.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
      var off = w.amp * Math.min(9, len * 0.035) * Math.sin(w.ph);
      var nx = -dy / len, ny = dx / len, mx = (P.x + Q.x) / 2, my = (P.y + Q.y) / 2;
      var cx = mx + nx * off, cy = my + ny * off + (w.sag || 0) * len;
      var L = Math.min(1.2, LC.light(mx, my)), a;
      if (w.old) { a = w.alpha * (0.45 + 0.55 * L) + w.glow * 0.25; g.strokeStyle = 'rgba(196,196,204,' + a + ')'; g.lineWidth = 0.9; }
      else { a = ((0.28 + 0.5 * L) * dim + w.glow * 0.55); g.strokeStyle = 'rgba(228,234,248,' + Math.min(1, a) + ')'; g.lineWidth = 1.05 + w.glow * 0.9; }
      g.beginPath(); g.moveTo(P.x, P.y); g.quadraticCurveTo(cx, cy, Q.x, Q.y); g.stroke();
      if (w.glow > 0.05) {
        g.save(); g.globalCompositeOperation = 'lighter';
        g.strokeStyle = 'rgba(170,195,255,' + w.glow * (w.old ? 0.15 : 0.32) + ')'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(P.x, P.y); g.quadraticCurveTo(cx, cy, Q.x, Q.y); g.stroke();
        g.restore();
      }
    }
  };

  function spinneret(sp, x, y) { var f = sp.face; return { x: x - Math.cos(f) * 20, y: y - Math.sin(f) * 20 }; }

  // the held thread, the dragline behind
  draw.lines = function (g, sp, x, y, t) {
    var s = spinneret(sp, x, y);
    if (sp.mode === 'rope') {
      LC.anchorPos(sp.rope, t, P);
      var k = LC.clamp(sp.shot, 0, 1), ex = LC.lerp(x, P.x, k), ey = LC.lerp(y, P.y, k);
      var hx = x + Math.cos(sp.face) * 7, hy = y + Math.sin(sp.face) * 7;
      var age = LC.sim.t - sp.t0, wob = Math.exp(-age * 7) * Math.sin(age * 70) * 5;
      var dx = ex - hx, dy = ey - hy, d = Math.sqrt(dx * dx + dy * dy) || 1;
      var L = Math.min(1.2, LC.light((hx + ex) / 2, (hy + ey) / 2));
      g.strokeStyle = 'rgba(236,240,250,' + (0.5 + 0.4 * L) + ')'; g.lineWidth = 1.3;
      g.beginPath(); g.moveTo(hx, hy);
      g.quadraticCurveTo((hx + ex) / 2 - dy / d * wob, (hy + ey) / 2 + dx / d * wob, ex, ey); g.stroke();
      if (k < 1 || age < 0.12) {
        g.save(); g.globalCompositeOperation = 'lighter';
        var r = 4 + age * 90;
        g.strokeStyle = 'rgba(200,220,255,' + Math.max(0, 0.6 - age * 4) + ')'; g.lineWidth = 1.2;
        g.beginPath(); g.arc(P.x, P.y, r, 0, 6.283); g.stroke();
        g.restore();
      }
    } else if (sp.drag >= 0) {
      LC.anchorPos(sp.drag, t, P);
      var d2 = LC.dist(s.x, s.y, P.x, P.y), slack = Math.max(0, sp.dlen - d2);
      var taut = slack < 2;
      g.strokeStyle = 'rgba(220,226,240,' + (taut ? 0.6 : 0.32) + ')'; g.lineWidth = taut ? 1 : 0.8;
      g.beginPath(); g.moveTo(P.x, P.y);
      g.quadraticCurveTo((P.x + s.x) / 2, (P.y + s.y) / 2 + Math.min(80, slack * 0.45), s.x, s.y); g.stroke();
    }
  };

  var LEG = [0.6, 1.2, 1.95, 2.55];   // leg roots, radians from the head
  draw.spider = function (g, sp, x, y, t, o) {
    o = o || {};
    var L = Math.min(1.2, LC.light(x, y)), face = sp.face, mode = o.still ? 'still' : sp.mode;
    var sh = g.createRadialGradient(x + 3, y + 6, 1, x + 3, y + 6, 24);
    sh.addColorStop(0, 'rgba(0,0,0,' + 0.4 * (o.alpha === undefined ? 1 : o.alpha) + ')'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sh; g.fillRect(x - 21, y - 18, 48, 48);
    g.save(); g.translate(x, y); g.rotate(face + Math.PI / 2); g.scale(1.35, 1.35);
    if (o.alpha !== undefined) g.globalAlpha = o.alpha;
    g.lineCap = 'round'; g.lineJoin = 'round';
    var legc = 'rgb(' + Math.round(20 + 30 * L) + ',' + Math.round(15 + 22 * L) + ',' + Math.round(12 + 18 * L) + ')';
    for (var side = -1; side <= 1; side += 2) {
      for (var i = 0; i < 4; i++) {
        var ang = LEG[i], reach = 1, lift = 0;
        if (mode === 'rope' && !sp.seated) { ang += Math.sin(sp.legs + i * 1.7 + (side > 0 ? Math.PI : 0)) * 0.25; }
        else if (mode === 'rope') { ang = i === 0 ? 0.28 : ang * 0.92; reach = i === 0 ? 1.15 : 0.85; }
        else if (mode === 'air') { ang += 0.12 + Math.sin(t * 17 + i * 2 + side) * 0.06; reach = 1.12; }
        else if (mode === 'still') { reach = 0.72; ang = ang * 0.9 + Math.sin(t * 0.7 + i * 3 + side) * 0.02; }
        var dx = side * Math.sin(ang), dy = -Math.cos(ang);
        var rx = side * 2.2, ry = -1;
        var kx = rx + (dx * 0.8 + side * 0.5) * 10 * reach, ky = ry + (dy * 0.8 - 0.55) * 10 * reach + lift;
        var fx = kx + dx * 11.5 * reach, fy = ky + (dy + 0.35) * 11.5 * reach;
        g.strokeStyle = legc;
        g.lineWidth = 1.9; g.beginPath(); g.moveTo(rx, ry); g.lineTo(kx, ky); g.stroke();
        g.lineWidth = 1.3; g.beginPath(); g.moveTo(kx, ky); g.lineTo(fx, fy); g.stroke();
      }
    }
    var ab = g.createRadialGradient(-2, 6, 1, 0, 9, 9);
    ab.addColorStop(0, 'rgb(' + Math.round(56 + 44 * L) + ',' + Math.round(40 + 32 * L) + ',' + Math.round(30 + 24 * L) + ')');
    ab.addColorStop(1, 'rgb(' + Math.round(12 + 10 * L) + ',' + Math.round(9 + 8 * L) + ',' + Math.round(7 + 6 * L) + ')');
    g.fillStyle = ab; g.beginPath(); g.ellipse(0, 9, 6.6, 8.6, 0, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(214,196,160,' + (0.1 + 0.1 * L) + ')'; g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(-3, 7); g.lineTo(0, 10); g.lineTo(3, 7); g.moveTo(-2.5, 11); g.lineTo(0, 13.5); g.lineTo(2.5, 11); g.stroke();
    g.fillStyle = 'rgb(' + Math.round(22 + 28 * L) + ',' + Math.round(16 + 21 * L) + ',' + Math.round(12 + 16 * L) + ')';
    g.beginPath(); g.ellipse(0, -2, 4.6, 5.2, 0, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(240,245,255,' + (0.35 + 0.4 * L) + ')';
    g.fillRect(-2.2, -6.6, 1.3, 1.3); g.fillRect(0.9, -6.6, 1.3, 1.3);
    g.restore();
    g.save(); g.globalCompositeOperation = 'lighter';           // moonlight along the top of the body
    var bx = x - Math.cos(face) * 12, by = y - Math.sin(face) * 12;
    g.strokeStyle = 'rgba(190,210,255,' + (0.08 + 0.2 * Math.min(1, L)) * (o.alpha === undefined ? 1 : o.alpha) + ')'; g.lineWidth = 1;
    g.beginPath(); g.arc(bx, by, 9.6, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    g.restore();
  };

  // spiders from earlier climbs, resting along the foot of the moon window
  draw.elders = function (g, n, t) {
    var W = LC.WIN;
    for (var i = 0; i < Math.min(6, n); i++) {
      var x = W.x + (i % 2 ? 1 : -1) * (30 + Math.floor(i / 2) * 34), y = W.y + 12;
      draw.spider(g, { face: -Math.PI / 2 + (i % 2 ? 0.25 : -0.25), mode: 'still', legs: 0 }, x, y, t + i * 9, { still: true, alpha: 0.92 });
    }
  };

  // what the cursor would catch; a faint line when silk can reach it
  draw.aim = function (g, sim, x, y, t, y0, y1) {
    var sp = sim.sp, A = LC.anchors, i;
    for (i = 1; i < A.length; i++) {
      if (i === sp.rope) continue;
      LC.anchorPos(i, t, P);
      if (P.y < y0 || P.y > y1) continue;
      if (LC.dist(x, y, P.x, P.y) <= LC.RANGE) {
        g.fillStyle = 'rgba(215,228,255,0.16)'; g.beginPath(); g.arc(P.x, P.y, 9.5, 0, 6.283); g.fill();
      }
    }
    var tg = sim.target;
    if (tg < 0 || tg === sp.rope || sim.locked) return;
    LC.anchorPos(tg, t, P);
    var pend = sim.down && sp.mode !== 'rope';
    var a = sim.inRange ? 0.9 : (pend ? 0.3 + 0.3 * Math.sin(t * 14) : 0.32);
    g.strokeStyle = 'rgba(232,238,255,' + a + ')'; g.lineWidth = 1.6;
    g.beginPath(); g.arc(P.x, P.y, 12.5, 0, 6.283); g.stroke();
    if (sim.inRange) {
      g.save(); g.globalCompositeOperation = 'lighter';
      var rg = g.createRadialGradient(P.x, P.y, 2, P.x, P.y, 22);
      rg.addColorStop(0, 'rgba(190,210,255,0.35)'); rg.addColorStop(1, 'rgba(190,210,255,0)');
      g.fillStyle = rg; g.fillRect(P.x - 22, P.y - 22, 44, 44);
      g.restore();
      g.strokeStyle = 'rgba(228,236,255,' + (sp.mode === 'rope' ? 0.12 : 0.24) + ')'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(P.x, P.y); g.stroke();
    }
  };

  // screen space
  draw.cursor = function (g, sx, sy, down, s) {
    var r = Math.max(4, 5 * s);
    g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.arc(sx, sy, r, 0, 6.283); g.stroke();
    g.lineWidth = 1.4; g.strokeStyle = 'rgba(236,240,250,0.9)'; g.beginPath(); g.arc(sx, sy, r, 0, 6.283); g.stroke();
    if (down) { g.fillStyle = 'rgba(236,240,250,0.9)'; g.beginPath(); g.arc(sx, sy, r * 0.45, 0, 6.283); g.fill(); }
  };

  var vig = null, vw = 0, vh = 0;
  draw.vignette = function (g, W, H) {
    if (!vig || vw !== W || vh !== H) {
      vw = W; vh = H;
      vig = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
      vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.5)');
    }
    g.fillStyle = vig; g.fillRect(0, 0, W, H);
  };
})();
