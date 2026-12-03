/* LONGCASE: shared numbers and small helpers. Everything hangs off window.LC. */
(function () {
  'use strict';
  var LC = window.LC = window.LC || {};

  LC.W = 720;            // inside width of the case
  LC.H = 3900;           // inside height of the case
  LC.CEIL = 34;          // underside of the hood roof
  LC.FLOOR = 3888;       // the board the spider starts on
  LC.G = 1700;           // gravity, units/s^2
  LC.DT = 1 / 120;       // physics step
  LC.VIEW_H = 860;       // world units visible top to bottom
  LC.RANGE = 300;        // how far silk reaches
  LC.SNAP = 150;         // how near the cursor an anchor must be to be picked
  LC.LEAP = 420;         // kick toward the cursor on release
  LC.CLIMB = 380;        // climbing speed up a held thread
  LC.LMIN = 14;          // thread length once the spider has arrived
  LC.SLACK = 60;         // dragline slack before it starts to catch
  LC.DRAG_K = 70;        // dragline spring
  LC.DRAG_C = 9;         // dragline damping
  LC.R = 8;              // spider radius against walls
  LC.FOOT = 22;          // spider centre above the floor when standing
  LC.PEND_A = 0.052;     // pendulum amplitude, radians
  LC.PEND_W = Math.PI;   // 2 s period
  LC.TICK_OFF = 0.06;    // tick lands just after the pendulum passes centre

  LC.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  LC.lerp = function (a, b, t) { return a + (b - a) * t; };
  LC.smooth = function (a, b, v) {
    var t = LC.clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  LC.ease = function (t) { t = LC.clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  LC.dist = function (ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); };

  // small seeded random, so the wood grain and the dust are the same every night
  LC.rng = function (seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // where along segment q1-q2 the move p1-p2 crosses it (0..1), or -1
  LC.cross = function (p1x, p1y, p2x, p2y, q1x, q1y, q2x, q2y) {
    var rx = p2x - p1x, ry = p2y - p1y, sx = q2x - q1x, sy = q2y - q1y;
    var den = rx * sy - ry * sx;
    if (den > -1e-9 && den < 1e-9) return -1;
    var qx = q1x - p1x, qy = q1y - p1y;
    var t = (qx * sy - qy * sx) / den, u = (qx * ry - qy * rx) / den;
    return (t >= 0 && t <= 1 && u >= 0 && u <= 1) ? u : -1;
  };

  // how much light reaches a point: the moon window at the top, the round
  // glass in the trunk door, and a keyhole of lamplight from the hall
  LC.moonLight = function (x, y) {
    var dy = Math.max(0, y - 205);
    var w = 80 + dy * 0.2, bx = (x - 360) / w;
    var beam = Math.exp(-dy / 1100) * Math.exp(-bx * bx * 0.9);
    var hood = Math.exp(-dy / 420) * 0.5;
    var lx = (x - 360) / 240, ly = (y - 2710) / 210;
    var lent = 0.42 * Math.exp(-(lx * lx + ly * ly));
    var floor = 0.26 * Math.exp(-(LC.FLOOR - y) / 170);
    return beam * 0.85 + hood + lent + floor;
  };
  LC.ambient = function (y) { return 0.3 + 0.08 * LC.smooth(1200, 3600, y); };
  LC.light = function (x, y) { return LC.ambient(y) + LC.moonLight(x, y); };

  // tiny event bus between the simulation, the sound and the pictures
  var subs = {};
  LC.on = function (name, fn) { (subs[name] = subs[name] || []).push(fn); };
  LC.emit = function (name, e) {
    var l = subs[name];
    if (l) for (var i = 0; i < l.length; i++) l[i](e);
  };
})();
