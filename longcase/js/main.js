/* LONGCASE: the loop, the camera, the mouse, and the climb from the floor to the moon. */
(function () {
  'use strict';
  var LC = window.LC, sim = LC.sim, au = LC.audio;
  var cv = document.getElementById('c'), g = cv.getContext('2d');
  var W = 1, H = 1, S = 1, DPR = 1;
  var cam = { x: 360, y: 400, shake: 0 };
  var mouse = { x: 0, y: 0, seen: false, down: false };
  var phase = 'intro', pt = 0, acc = 0, last = 0;
  var notes = [], noteI = 0, melodyEnd = 0, from = 0, to = 0;
  var beamK = 1, glowK = 1, fade = 1, elders = 0, ghost = null;
  var P = { x: 0, y: 0 }, Q = { x: 0, y: 0 };
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    if (innerWidth * innerHeight * DPR * DPR > 2560 * 1600) DPR = Math.sqrt(2560 * 1600 / (innerWidth * innerHeight));
    W = Math.max(1, Math.floor(innerWidth * DPR)); H = Math.max(1, Math.floor(innerHeight * DPR));
    cv.width = W; cv.height = H;
    S = Math.min(H / LC.VIEW_H, W / 820);
    LC.art.setScale(S);
  }

  function clampCam(y) { var half = H / 2 / S; return LC.clamp(y, -40 + half, 3950 - half); }
  function world(sx, sy, out) { out.x = (sx - W / 2) / S + cam.x; out.y = (sy - H / 2) / S + cam.y; return out; }
  function follow(dt, y, k) { cam.y += (clampCam(y) - cam.y) * (1 - Math.exp(-dt * k)); }
  function mid(w) { LC.anchorPos(w.a, sim.t, P); LC.anchorPos(w.b, sim.t, Q); return (P.y + Q.y) / 2; }

  // sound follows what the silk does
  LC.on('grab', function (e) { au.pluck(e.len, { vol: 0.5, x: e.x }); cam.shake = Math.max(cam.shake, 0.5); });
  LC.on('catch', function (e) { au.pluck(e.len, { vol: LC.clamp(e.speed / 1300, 0.22, 0.55), x: e.x }); cam.shake = Math.max(cam.shake, 1.1); });
  LC.on('brush', function (e) { au.pluck(e.len, { vol: e.old ? 0.13 : LC.clamp(e.speed / 1700, 0.1, 0.4), x: e.x, dark: !!e.old }); });
  LC.on('moth', function (e) { au.pluck(e.len, { vol: 0.06, x: e.x, dark: true }); });
  LC.on('tick', function (e) { au.tick(e.k, LC.clamp(1 - Math.abs(cam.y - 640) / 1500, 0, 1)); });
  LC.on('land', function (e) { if (e.speed > 160) au.land(e.speed, e.x); });
  LC.on('release', function (e) { au.release(e.x); });
  LC.on('thread', function (th) { LC.store.add(th.a, th.b); });

  window.addEventListener('mousemove', function (e) { mouse.x = e.clientX * DPR; mouse.y = e.clientY * DPR; mouse.seen = true; });
  window.addEventListener('mousedown', function (e) {
    if (e.button !== 0) return;
    e.preventDefault();
    mouse.x = e.clientX * DPR; mouse.y = e.clientY * DPR; mouse.seen = true;
    au.start();
    if (phase === 'intro') { phase = 'play'; pt = 0; return; }   // the first click only wakes the room
    if (phase === 'rest' && pt > 1.5) { descend(); return; }
    if (phase !== 'play') return;
    mouse.down = true; sim.press();
  });
  window.addEventListener('mouseup', function (e) { if (e.button === 0 && mouse.down) { mouse.down = false; sim.release(); } });
  window.addEventListener('blur', function () { if (mouse.down) { mouse.down = false; sim.release(); } });
  window.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('resize', resize);

  function arrive() { phase = 'arrive'; pt = 0; sim.locked = true; LC.store.finish(); }

  function rewind() {
    phase = 'rewind'; pt = 0;
    notes = sim.web.slice().sort(function (p, q) { return mid(q) - mid(p); });   // lowest thread first
    from = cam.y; to = clampCam(notes.length ? mid(notes[0]) - 40 : LC.FLOOR);
  }

  function melody() {
    phase = 'melody'; pt = 0; noteI = 0;
    var n = notes.length, gap = LC.clamp(13 / Math.max(1, n), 0.2, 0.42), t0 = au.now() + 0.2;
    notes.forEach(function (w, i) {
      w.at = t0 + i * gap;
      LC.anchorPos(w.a, sim.t, P); LC.anchorPos(w.b, sim.t, Q);
      au.pluck(LC.dist(P.x, P.y, Q.x, Q.y), { vol: 0.46, x: (P.x + Q.x) / 2, when: w.at });
    });
    melodyEnd = t0 + n * gap + 1.4;
  }

  function descend() {
    phase = 'descend'; pt = 0;
    ghost = { x: sim.sp.x, y: sim.sp.y, face: sim.sp.face };
    LC.store.retire();
    sim.old = LC.store.threads();
    elders = LC.store.finished();
    sim.newClimb();
    from = cam.y; to = clampCam(sim.sp.y - 90);
    mouse.down = false;
  }

  function step(dt) {
    world(mouse.x, mouse.y, P);
    sim.cx = P.x; sim.cy = P.y;
    sim.step(dt);
    LC.moths.update(dt, sim.t, sim.sp, phase === 'arrive' || phase === 'rest');
    if (phase === 'play' && sim.done) arrive();
  }

  function update(dt) {
    pt += dt;
    var sp = sim.sp;
    fade = Math.max(0, fade - dt / 1.2);
    beamK += ((phase === 'rest' || phase === 'arrive' ? 1.35 : 1) - beamK) * (1 - Math.exp(-dt * 1.5));
    glowK += ((phase === 'rest' ? 1.6 : 1) - glowK) * (1 - Math.exp(-dt * 1.5));
    if (phase === 'intro') {
      cam.y = LC.lerp(clampCam(150), clampCam(sp.y - 90), LC.ease((pt - 1.4) / 4.4));
      if (pt > 5.9) { phase = 'play'; pt = 0; }
    } else if (phase === 'play') {
      follow(dt, sp.y - 90 + LC.clamp(sp.vy * 0.12, -110, 140), 5);
    } else if (phase === 'arrive') {
      follow(dt, sp.y + 40, 2.5);
      if (pt > 2.2) rewind();
    } else if (phase === 'rewind') {
      cam.y = LC.lerp(from, to, LC.ease(pt / 2.8));
      if (pt > 3.1) melody();
    } else if (phase === 'melody') {
      var now = au.now();
      while (noteI < notes.length && now >= notes[noteI].at) { notes[noteI].glow = 1; notes[noteI].amp = 1; noteI++; }
      var cur = notes[Math.max(0, noteI - 1)];
      follow(dt, cur ? mid(cur) - 30 : sp.y, 4.5);
      if (now > melodyEnd) { phase = 'rest'; pt = 0; }
    } else if (phase === 'rest') {
      follow(dt, sp.y + 40, 1.6);
    } else if (phase === 'descend') {
      cam.y = LC.lerp(from, to, LC.ease(pt / 4.6));
      if (pt > 4.8) { phase = 'play'; pt = 0; ghost = null; }
    }
    cam.shake *= Math.exp(-dt * 9);
  }

  function render() {
    var a = acc / LC.DT, t = sim.t - (1 - a) * LC.DT, sp = sim.sp;
    var sx = LC.lerp(sp.ox, sp.x, a), sy = LC.lerp(sp.oy, sp.y, a);
    var k = calm ? 0 : cam.shake * DPR, jx = (Math.random() - 0.5) * k * 2, jy = (Math.random() - 0.5) * k * 2;
    var half = H / 2 / S, hw = W / 2 / S, y0 = cam.y - half, y1 = cam.y + half;
    var ox = W / 2 - cam.x * S + jx, oy = H / 2 - cam.y * S + jy;
    g.setTransform(S, 0, 0, S, ox, oy);
    LC.parts.room(g, cam.x - hw - 20, y0 - 20, cam.x + hw + 20, y1 + 20);
    g.setTransform(1, 0, 0, 1, 0, 0);
    LC.art.draw(g, cam.x - jx / S, cam.y - jy / S, W, H);
    g.setTransform(S, 0, 0, S, ox, oy);
    if (y0 < 560) LC.parts.moon(g, t, glowK);
    LC.parts.chains(g, y0, y1);
    LC.parts.weights(g);
    if (y0 < 900) LC.parts.gears(g, t);
    LC.parts.pendulum(g, t);
    LC.parts.anchors(g, t, y0, y1);
    LC.draw.threads(g, sim.old, t, y0, y1, 1);
    LC.draw.threads(g, sim.web, t, y0, y1, phase === 'rewind' || phase === 'melody' ? 0.45 : 1);
    if (y0 < 420) {
      LC.draw.elders(g, elders - (ghost ? 1 : 0), t);
      if (ghost) {
        var f = LC.clamp(pt / 1.2, 0, 1);
        LC.draw.spider(g, { face: ghost.face, mode: 'still', legs: 0 }, ghost.x, ghost.y, t, { still: true, alpha: 1 - f });
        if (elders > 0) { g.save(); g.globalAlpha = f; LC.draw.elders(g, elders, t); g.restore(); }
      }
    }
    LC.draw.lines(g, sp, sx, sy, t);
    LC.draw.spider(g, sp, sx, sy, t);
    if (y0 < 1250) LC.moths.draw(g);
    LC.parts.beam(g, t, beamK, y0, y1);
    if (phase === 'play') LC.draw.aim(g, sim, sx, sy, t, y0, y1);
    g.setTransform(1, 0, 0, 1, 0, 0);
    LC.draw.vignette(g, W, H);
    if (mouse.seen && phase !== 'intro') LC.draw.cursor(g, mouse.x, mouse.y, mouse.down, DPR);
    if (fade > 0) { g.fillStyle = 'rgba(5,5,8,' + fade + ')'; g.fillRect(0, 0, W, H); }
  }

  function frame(ms) {
    var now = ms / 1000, dt = last ? Math.min(0.1, now - last) : 0;
    last = now;
    if (!LC.test.paused) {
      acc += dt;
      var n = 0;
      while (acc >= LC.DT && n < 24) { step(LC.DT); acc -= LC.DT; n++; }
      if (n === 24) acc = 0;
      update(dt);
      render();
    }
    requestAnimationFrame(frame);
  }

  // hooks for the headless check; the game never calls these
  LC.test = {
    paused: false,
    phase: function () { return phase; },
    play: function () { phase = 'play'; pt = 0; fade = 0; },
    aim: function (wx, wy) { mouse.x = (wx - cam.x) * S + W / 2; mouse.y = (wy - cam.y) * S + H / 2; mouse.seen = true; },
    press: function () { mouse.down = true; sim.press(); },
    release: function () { mouse.down = false; sim.release(); },
    run: function (sec, quiet) { var n = Math.round(sec / LC.DT); for (var i = 0; i < n; i++) { step(LC.DT); update(LC.DT); } if (!quiet) render(); },
    draw: function () { render(); },
    cam: cam
  };

  resize();
  LC.store.load();
  sim.reset();
  sim.old = LC.store.threads();
  elders = LC.store.finished();
  LC.moths.init();
  cam.y = clampCam(150);
  LC.art.warm(9);
  if (calm) { phase = 'play'; cam.y = clampCam(sim.sp.y - 90); }
  requestAnimationFrame(frame);
})();
