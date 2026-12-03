/* LONGCASE: moths around the moonlight. They brush the threads too, very softly. */
(function () {
  'use strict';
  var LC = window.LC;
  var M = LC.moths = { list: [] };
  var CX = LC.WIN.x, CY = LC.WIN.y;

  M.init = function () {
    var r = LC.rng(77);
    M.list = [];
    for (var i = 0; i < 7; i++) {
      M.list.push({
        x: CX + (r() - 0.5) * 300, y: CY + 40 + r() * 240, vx: 0, vy: 0,
        a: r() * 6.28, ar: 50 + r() * 120, spin: (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.7),
        fl: r() * 6.28, fr: 10 + r() * 6, size: 0.8 + r() * 0.55, cd: 0, wob: r() * 100, dart: -r() * 4
      });
    }
  };

  M.update = function (dt, t, spider, gather) {
    var sim = LC.sim;
    for (var i = 0; i < M.list.length; i++) {
      var m = M.list[i];
      m.a += m.spin * dt * (gather ? 0.7 : 1);
      var tx = CX + Math.cos(m.a) * m.ar * 1.25, ty = CY + 50 + Math.sin(m.a) * m.ar * 0.6;
      if (gather) { tx = CX + Math.cos(m.a) * (46 + m.ar * 0.35); ty = CY - 30 + Math.sin(m.a) * (26 + m.ar * 0.18); }
      m.dart -= dt;
      if (m.dart < -2.5 - (m.wob % 3)) m.dart = 0.45;               // now and then, at the glass
      if (m.dart > 0) { tx = CX + (m.wob % 70) - 35; ty = CY - 55; }
      var ax = (tx - m.x) * 3.4 + Math.sin(t * 7.3 + m.wob) * 280 + Math.sin(t * 13.1 + m.wob * 2) * 150;
      var ay = (ty - m.y) * 3.4 + Math.cos(t * 6.1 + m.wob * 1.3) * 280 + Math.sin(t * 11.7 + m.wob) * 130;
      var dx = m.x - spider.x, dy = m.y - spider.y, d2 = dx * dx + dy * dy;
      if (d2 < 8100) { var d = Math.sqrt(d2) || 1; ax += dx / d * 2800; ay += dy / d * 2800; }
      m.vx = (m.vx + ax * dt) * Math.exp(-dt * 2.2);
      m.vy = (m.vy + ay * dt) * Math.exp(-dt * 2.2);
      var s = Math.sqrt(m.vx * m.vx + m.vy * m.vy);
      if (s > 250) { m.vx *= 250 / s; m.vy *= 250 / s; }
      var ox = m.x, oy = m.y;
      m.x = LC.clamp(m.x + m.vx * dt, 16, LC.W - 16);
      m.y = LC.clamp(m.y + m.vy * dt, 70, 1150);
      m.fl += dt * m.fr * 6.283;
      m.cd -= dt;
      if (m.cd <= 0 && sim.web) {
        var hit = function (w, u, len) {
          if (m.cd > 0) return;
          m.cd = 2.4; w.cd = 0.8; w.amp = Math.max(w.amp, 0.35); w.glow = Math.max(w.glow, 0.4);
          LC.emit('moth', { th: w, len: len, x: m.x, y: m.y });
        };
        sim.crossThreads(sim.web, ox, oy, m.x, m.y, hit);
        sim.crossThreads(sim.old, ox, oy, m.x, m.y, hit);
      }
    }
  };

  M.draw = function (ctx) {
    for (var i = 0; i < M.list.length; i++) {
      var m = M.list[i], open = Math.abs(Math.sin(m.fl)), s = 5.2 * m.size;
      var L = Math.min(1.2, LC.light(m.x, m.y));
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(LC.clamp(m.vx / 900, -0.4, 0.4) + Math.sin(m.fl * 0.37) * 0.12);
      ctx.fillStyle = 'rgba(' + Math.round(150 + 90 * L) + ',' + Math.round(142 + 84 * L) + ',' + Math.round(128 + 76 * L) + ',0.88)';
      for (var side = -1; side <= 1; side += 2) {
        ctx.save();
        ctx.scale(side * (0.2 + 0.8 * open), 1);
        ctx.beginPath(); ctx.ellipse(s * 0.85, -s * 0.25, s, s * 0.6, -0.55, 0, 6.283); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * 0.62, s * 0.42, s * 0.64, s * 0.44, 0.45, 0, 6.283); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(70,60,50,0.95)';
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.26, s * 0.82, 0, 0, 6.283); ctx.fill();
      ctx.restore();
    }
  };
})();
