/* LONGCASE: the spider, its threads and its web, on a fixed 120 Hz step. */
(function () {
  'use strict';
  var LC = window.LC;
  var sim = LC.sim = {};
  var P = { x: 0, y: 0 }, Q = { x: 0, y: 0 }, V = { x: 0, y: 0 };

  function newSpider() {
    var a = LC.anchors[0], y = LC.FLOOR - LC.FOOT;
    return {
      x: a.x, y: y, ox: a.x, oy: y, vx: 0, vy: 0,
      mode: 'ground', rope: -1, L: 0, t0: 0, seated: false,
      drag: -1, dlen: 0, dcaught: false, prev: 0,
      face: -Math.PI / 2, legs: 0, shot: 1, shotA: -1, air: 0
    };
  }

  sim.reset = function (t) {
    sim.t = t === undefined ? 2.3 : t;
    sim.sp = newSpider();
    sim.web = [];
    sim.old = sim.old || [];
    sim.down = false;
    sim.queue = [];
    sim.cx = 360; sim.cy = 3600;
    sim.target = -1; sim.inRange = false;
    sim.locked = false; sim.done = false;
    sim.lastTick = LC.tickIndex(sim.t);
  };

  // a new spider at the floor, keeping the clock running
  sim.newClimb = function () {
    sim.sp = newSpider();
    sim.web = [];
    sim.down = false; sim.queue.length = 0;
    sim.locked = false; sim.done = false;
  };

  sim.press = function () { sim.queue.push(1); };
  sim.release = function () { sim.queue.push(0); };

  function canReach(i) {
    var sp = sim.sp;
    if (i === sp.drag || i === sp.rope) return true;
    LC.anchorPos(i, sim.t, P);
    return LC.dist(sp.x, sp.y, P.x, P.y) <= LC.RANGE;
  }
  sim.canReach = canReach;

  function pick() {
    var best = -1, bd = LC.SNAP * LC.SNAP, n = LC.anchors.length;
    for (var i = 1; i < n; i++) {
      LC.anchorPos(i, sim.t, P);
      var dx = P.x - sim.cx, dy = P.y - sim.cy, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    sim.target = best;
    sim.inRange = best >= 0 && canReach(best);
  }

  function addThread(a, b) {
    if (a < 0 || a === b) return;
    for (var j = 0; j < sim.web.length; j++) {
      var w = sim.web[j];
      if ((w.a === a && w.b === b) || (w.a === b && w.b === a)) { w.amp = 1; w.glow = 1; return; }
    }
    var th = { a: a, b: b, amp: 0.7, ph: 0, cd: 0.45, glow: 1, old: 0, alpha: 1 };
    sim.web.push(th);
    LC.emit('thread', th);
  }

  function grab(i) {
    var sp = sim.sp;
    LC.anchorPos(i, sim.t, P);
    var L = Math.max(LC.LMIN, LC.dist(sp.x, sp.y, P.x, P.y));
    if (sp.prev !== i) addThread(sp.prev, i);
    sp.prev = i;
    sp.mode = 'rope'; sp.rope = i; sp.L = L; sp.t0 = sim.t;
    sp.seated = false; sp.drag = -1; sp.shot = 0; sp.shotA = i;
    LC.emit('grab', { a: i, len: L, x: P.x, y: P.y, sx: sp.x, sy: sp.y });
  }

  function kick(fromFloor) {
    var sp = sim.sp, dx = sim.cx - sp.x, dy = sim.cy - sp.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1) { dx = 0; dy = -1; d = 1; }
    dx /= d; dy /= d;
    if (fromFloor && dy > -0.35) { dy = -0.35; d = Math.sqrt(dx * dx + dy * dy); dx /= d; dy /= d; }
    sp.vx += dx * LC.LEAP; sp.vy += dy * LC.LEAP;
  }

  function letGo() {
    var sp = sim.sp;
    if (sp.mode === 'rope') {
      var a = sp.rope;
      kick(false);
      sp.mode = 'air'; sp.rope = -1; sp.seated = false; sp.air = 0;
      LC.anchorPos(a, sim.t, P);
      sp.drag = a; sp.dlen = LC.dist(sp.x, sp.y, P.x, P.y) + LC.SLACK; sp.dcaught = false;
      LC.emit('release', { x: sp.x, y: sp.y });
    } else if (sp.mode === 'ground') {
      kick(true);
      sp.mode = 'air'; sp.air = 0;
      LC.emit('release', { x: sp.x, y: sp.y });
    }
  }

  function angTo(a, b, k) {
    var d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * k;
  }

  function move(dt) {
    var sp = sim.sp, t = sim.t;
    sp.ox = sp.x; sp.oy = sp.y;
    if (sp.mode === 'ground') { sp.vx = 0; sp.vy = 0; return; }
    var ax = 0, ay = LC.G;
    // the safety line from the last anchor: pays out on the way up, catches on the way down
    if (sp.mode === 'air' && sp.drag >= 0) {
      LC.anchorPos(sp.drag, t, P);
      var dx = sp.x - P.x, dy = sp.y - P.y, d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      if (!sp.dcaught && sp.vy < 250) sp.dlen = Math.max(sp.dlen, d + LC.SLACK);
      var ext = d - sp.dlen;
      if (ext > 0) {
        LC.anchorVel(sp.drag, t, V);
        var nx0 = dx / d, ny0 = dy / d, vr = (sp.vx - V.x) * nx0 + (sp.vy - V.y) * ny0;
        if (!sp.dcaught) {
          sp.dcaught = true;
          if (vr > 80) LC.emit('catch', { a: sp.drag, len: sp.dlen, speed: vr, x: sp.x, y: sp.y });
        }
        var f = LC.DRAG_K * ext + LC.DRAG_C * vr;
        if (f > 0) { ax -= nx0 * f; ay -= ny0 * f; }
      }
    }
    sp.vx += ax * dt; sp.vy += ay * dt;
    var fall = sp.vy;
    var nx = sp.x + sp.vx * dt, ny = sp.y + sp.vy * dt;
    if (sp.mode === 'rope') {
      // climb the held thread; slack is taken in at once
      LC.anchorPos(sp.rope, t, P);
      var rx = nx - P.x, ry = ny - P.y, rd = Math.sqrt(rx * rx + ry * ry) || 1e-6;
      var climb = LC.CLIMB * (0.35 + 0.65 * LC.smooth(0, 0.3, t - sp.t0));
      var L = Math.min(sp.L, rd) - climb * dt;
      if (L < LC.LMIN) L = LC.LMIN;
      sp.L = L;
      if (rd > L) { nx = P.x + rx / rd * L; ny = P.y + ry / rd * L; }
      if (!sp.seated && L <= LC.LMIN + 0.01) {
        sp.seated = true;
        LC.emit('arrive', { a: sp.rope });
        if (sp.rope === LC.TOP) sim.done = true;
      }
    }
    var r = LC.R, landed = false;
    if (nx < r) nx = r; else if (nx > LC.W - r) nx = LC.W - r;
    if (ny < LC.CEIL + r) ny = LC.CEIL + r;
    if (ny > LC.FLOOR - LC.FOOT) { ny = LC.FLOOR - LC.FOOT; landed = true; }
    sp.vx = (nx - sp.x) / dt; sp.vy = (ny - sp.y) / dt;
    if (sp.seated) {
      LC.anchorVel(sp.rope, t, V);
      var k = Math.exp(-14 * dt);
      sp.vx = V.x + (sp.vx - V.x) * k; sp.vy = V.y + (sp.vy - V.y) * k;
    }
    sp.x = nx; sp.y = ny;
    if (sp.mode === 'air') sp.air += dt;
    if (landed && sp.mode === 'air') {
      sp.mode = 'ground'; sp.vx = 0; sp.vy = 0;
      LC.emit('land', { speed: fall, x: sp.x, y: sp.y });
    }
  }

  // call fn(thread, u, len) for every thread the move (ax,ay)-(bx,by) passes through
  sim.crossThreads = function (list, ax, ay, bx, by, fn) {
    for (var j = 0; j < list.length; j++) {
      var w = list[j];
      if (w.cd > 0) continue;
      LC.anchorPos(w.a, sim.t, P); LC.anchorPos(w.b, sim.t, Q);
      var u = LC.cross(ax, ay, bx, by, P.x, P.y, Q.x, Q.y);
      if (u < 0) continue;
      var len = LC.dist(P.x, P.y, Q.x, Q.y);
      if (u * len < 22 || (1 - u) * len < 22) continue;
      fn(w, u, len);
    }
  };

  function brush() {
    var sp = sim.sp, mx = sp.x - sp.ox, my = sp.y - sp.oy;
    if (mx * mx + my * my < 0.04) return;
    var speed = Math.sqrt(mx * mx + my * my) / LC.DT;
    var hit = function (w, u, len) {
      w.cd = 0.22; w.hit = u;
      w.amp = Math.min(1, 0.35 + speed / 900); w.glow = Math.max(w.glow, 0.8);
      LC.emit('brush', { th: w, len: len, speed: speed, x: sp.x, y: sp.y, old: w.old });
    };
    sim.crossThreads(sim.web, sp.ox, sp.oy, sp.x, sp.y, hit);
    sim.crossThreads(sim.old, sp.ox, sp.oy, sp.x, sp.y, hit);
  }

  function settle(list, dt) {
    var damp = Math.exp(-dt * 3.2), fade = Math.exp(-dt * 1.4);
    for (var j = 0; j < list.length; j++) {
      var w = list[j];
      w.cd -= dt; w.amp *= damp; w.glow *= fade; w.ph += dt * 27;
    }
  }

  sim.step = function (dt) {
    var sp = sim.sp;
    sim.t += dt;
    var k = LC.tickIndex(sim.t);
    if (k !== sim.lastTick) { sim.lastTick = k; LC.emit('tick', { k: k }); }
    while (sim.queue.length) {
      if (sim.queue.shift() === 1) {
        sim.down = true;
        if (!sim.locked && sp.mode !== 'rope') { pick(); if (sim.target >= 0 && sim.inRange) grab(sim.target); }
      } else if (sim.down) {
        sim.down = false;
        if (!sim.locked) letGo();
      }
    }
    pick();
    if (sim.down && !sim.locked && sp.mode !== 'rope' && sim.target >= 0 && sim.inRange) grab(sim.target);
    move(dt);
    brush();
    settle(sim.web, dt); settle(sim.old, dt);
    // which way the spider looks, and its legs
    var want = -Math.PI / 2;
    if (sp.mode === 'rope') { LC.anchorPos(sp.rope, sim.t, P); want = Math.atan2(P.y - sp.y, P.x - sp.x); }
    else if (sp.mode === 'air') want = -Math.PI / 2 + LC.clamp(sp.vx / 700, -1.1, 1.1) * (sp.vy < 300 ? 1 : 0.5);
    sp.face = angTo(sp.face, want, 1 - Math.exp(-dt * 12));
    if (sp.mode === 'rope' && !sp.seated) sp.legs += dt * 16;
    else if (sp.mode === 'air') sp.legs += dt * 5;
    sp.shot = Math.min(1, sp.shot + dt / 0.06);
  };

  // for the headless climb test: copy and restore the moving state
  sim.snap = function () {
    return { t: sim.t, sp: JSON.parse(JSON.stringify(sim.sp)), down: sim.down, n: sim.web.length,
      lastTick: sim.lastTick, done: sim.done };
  };
  sim.restore = function (s) {
    sim.t = s.t; sim.sp = JSON.parse(JSON.stringify(s.sp)); sim.down = s.down;
    sim.web.length = Math.min(sim.web.length, s.n); sim.lastTick = s.lastTick; sim.done = s.done;
    sim.queue.length = 0; sim.locked = false;
  };
})();
