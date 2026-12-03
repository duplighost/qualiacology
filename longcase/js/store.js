/* LONGCASE: webs from earlier climbs, kept in this browser only. Every read and write may fail. */
(function () {
  'use strict';
  var LC = window.LC;
  var KEY = 'longcase-webs-1', KEEP = 7;
  var st = LC.store = { climbs: [], cur: null };

  function valid(c) {
    if (!c || !Array.isArray(c.th)) return false;
    var n = LC.anchors.length;
    c.th = c.th.filter(function (p) {
      return Array.isArray(p) && p.length === 2 && p[0] >= 0 && p[1] >= 0 && p[0] < n && p[1] < n &&
        p[0] === (p[0] | 0) && p[1] === (p[1] | 0) && p[0] !== p[1];
    });
    c.d = c.d ? 1 : 0;
    return c.th.length >= 2;
  }

  st.load = function () {
    var list = [];
    try {
      var s = window.localStorage.getItem(KEY);
      var o = s ? JSON.parse(s) : null;
      if (o && o.v === 1 && Array.isArray(o.c)) list = o.c.filter(valid);
    } catch (e) { list = []; }
    st.climbs = list.slice(-KEEP);
    st.cur = { th: [], d: 0 };
    return st.climbs;
  };

  st.save = function () {
    try {
      var all = st.climbs.slice();
      if (st.cur && st.cur.th.length >= 2) all.push(st.cur);
      window.localStorage.setItem(KEY, JSON.stringify({ v: 1, c: all.slice(-KEEP) }));
    } catch (e) { /* private window or storage off: the web just won't be remembered */ }
  };

  st.add = function (a, b) { if (st.cur) { st.cur.th.push([a, b]); st.save(); } };
  st.finish = function () { if (st.cur) { st.cur.d = 1; st.save(); } };

  // this climb becomes an old web; a fresh one starts
  st.retire = function () {
    if (st.cur && st.cur.th.length >= 2) st.climbs.push(st.cur);
    st.climbs = st.climbs.slice(-KEEP);
    st.cur = { th: [], d: 0 };
    st.save();
  };

  // old webs as thread objects for the simulation, faintest for the oldest
  st.threads = function () {
    var out = [], n = st.climbs.length;
    st.climbs.forEach(function (c, ci) {
      var age = n - 1 - ci, alpha = 0.34 * Math.pow(0.78, age);
      c.th.forEach(function (p) { out.push({ a: p[0], b: p[1], amp: 0, ph: ci * 1.7, cd: 0, glow: 0, old: 1, alpha: alpha, sag: 0.03 + age * 0.012 }); });
    });
    return out;
  };

  st.finished = function () { return st.climbs.filter(function (c) { return c.d; }).length; };
})();
