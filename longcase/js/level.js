/* LONGCASE: the inside of the clock. Anchors keep their order: saved webs refer to them by number. */
(function () {
  'use strict';
  var LC = window.LC;
  var D2R = Math.PI / 180;

  LC.PIVOT = { x: 360, y: 880 };   // pendulum suspension under the movement
  LC.BOB = 1840;                   // rod length to the centre of the bob
  LC.BOB_R = 72;
  LC.WIN = { x: 360, y: 205, r: 95 };   // moon-phase arch: centre of its base and radius

  // wheels of the movement. step is degrees per tick.
  LC.gears = [
    { x: 330, y: 640, r: 104, n: 60, step: -4 * D2R, ph: 0.3, pins: 4, hub: 16 },  // third wheel
    { x: 482, y: 536, r: 60, n: 30, step: 12 * D2R, ph: 0.0, pins: 3, hub: 10 },   // escape wheel
    { x: 452, y: 748, r: 108, n: 72, step: 1.5 * D2R, ph: 0.2, pins: 4, hub: 18 }, // centre wheel
    { x: 226, y: 470, r: 70, n: 40, step: 2.5 * D2R, ph: 1.0, pins: 3, hub: 12 }   // moon wheel
  ];

  // the two weights hang on chains from the movement
  LC.weights = [
    { x: 150, top: 2310, bot: 2640, hook: 2290, chainTop: 862 },
    { x: 570, top: 1880, bot: 2210, hook: 1860, chainTop: 862 }
  ];

  var A = LC.anchors = [];
  function add(k, o) { o.k = k; o.i = A.length; A.push(o); return o; }
  function nail(x, y) { return add('nail', { x: x, y: y }); }
  function ring(x, y) { return add('ring', { x: x, y: y }); }
  function pend(d) { return add('pend', { d: d, x: LC.PIVOT.x, y: LC.PIVOT.y + d }); }

  add('start', { x: 360, y: LC.FLOOR });           // 0: where the first thread is tied
  // base
  nail(250, 3690); nail(470, 3530); nail(90, 3600); nail(650, 3700);
  nail(230, 3345); nail(505, 3170);
  // lower trunk
  nail(300, 3000); nail(612, 2900); nail(88, 2860);
  add('weight', { x: 150, y: 2662 });              // finial under the left weight
  pend(1768);                                      // top of the bob
  add('weight', { x: 150, y: 2290 });              // left pulley hook
  pend(1440);
  nail(660, 2420);
  add('weight', { x: 570, y: 2232 });              // finial under the right weight
  ring(150, 1990);
  pend(1110);
  add('weight', { x: 570, y: 1860 });              // right pulley hook
  nail(70, 2140);
  ring(150, 1670);
  pend(780);
  ring(570, 1620);
  ring(570, 1380);
  ring(150, 1350);
  pend(450);
  nail(660, 1220);
  ring(150, 1030);
  ring(570, 1060);
  add('pivot', { x: 360, y: 880 });
  // hood
  nail(80, 760); nail(650, 600); nail(90, 420);
  // pins on the wheel rims
  LC.gears.forEach(function (g, gi) {
    for (var p = 0; p < g.pins; p++) {
      add('gear', { g: gi, o: p * Math.PI * 2 / g.pins, r: g.r - 11, x: g.x, y: g.y });
    }
  });
  LC.TOP = add('top', { x: 360, y: 300 }).i;     // the hook under the moon window

  // pendulum angle at time t
  LC.pend = function (t) { return LC.PEND_A * Math.sin(LC.PEND_W * t); };

  // ticks: one each second, just after the pendulum passes the middle
  LC.tickIndex = function (t) { return Math.floor(t - LC.TICK_OFF); };
  function backOut(x) { var c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
  // wheels jump on each tick and recoil a little, as an anchor escapement does
  LC.gearAngle = function (g, t) {
    var x = t - LC.TICK_OFF, k = Math.floor(x), u = x - k;
    var e = u >= 0.11 ? 1 : backOut(u / 0.11);
    return g.ph + g.step * (k + e);
  };

  LC.anchorPos = function (i, t, out) {
    var a = A[i];
    if (a.k === 'pend') {
      var th = LC.pend(t);
      out.x = LC.PIVOT.x + Math.sin(th) * a.d;
      out.y = LC.PIVOT.y + Math.cos(th) * a.d;
    } else if (a.k === 'gear') {
      var g = LC.gears[a.g], an = LC.gearAngle(g, t) + a.o;
      out.x = g.x + Math.cos(an) * a.r;
      out.y = g.y + Math.sin(an) * a.r;
    } else {
      out.x = a.x; out.y = a.y;
    }
    return out;
  };

  var tmp = { x: 0, y: 0 };
  LC.anchorVel = function (i, t, out) {
    var k = A[i].k;
    if (k !== 'pend' && k !== 'gear') { out.x = 0; out.y = 0; return out; }
    var h = 1 / 240;
    LC.anchorPos(i, t - h, tmp);
    LC.anchorPos(i, t, out);
    out.x = (out.x - tmp.x) / h; out.y = (out.y - tmp.y) / h;
    return out;
  };

  LC.moving = function (i) { var k = A[i].k; return k === 'pend' || k === 'gear'; };
})();
