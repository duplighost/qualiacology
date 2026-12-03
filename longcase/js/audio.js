/* LONGCASE: plucked silk (Karplus-Strong), a wooden tick-tock, a room hush. No bells. */
(function () {
  'use strict';
  var LC = window.LC;
  var au = LC.audio = { ctx: null };
  var ctx = null, master, verbIn, notes = {}, live = 0, clickBuf = null;

  // A minor pentatonic across four octaves
  var SCALE = [];
  (function () {
    var pcs = [0, 3, 5, 7, 10];
    for (var o = 33; o <= 93; o += 12) for (var i = 0; i < 5; i++) SCALE.push(o + pcs[i]);
  })();

  // shorter thread, higher note, snapped to the scale
  au.noteFor = function (len) {
    var x = LC.clamp(Math.log(Math.max(len, 1) / 60) / Math.log(520 / 60), 0, 1);
    var m = 84 - x * 36, best = SCALE[0], bd = 1e9;
    for (var i = 0; i < SCALE.length; i++) { var d = Math.abs(SCALE[i] - m); if (d < bd) { bd = d; best = SCALE[i]; } }
    return best;
  };

  au.now = function () { return ctx ? ctx.currentTime : performance.now() / 1000; };
  au.on = function () { return !!ctx && ctx.state === 'running'; };

  au.start = function () {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = null; return; }
    au.ctx = ctx;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 14; comp.ratio.value = 4;
    comp.attack.value = 0.005; comp.release.value = 0.25;
    master = ctx.createGain(); master.gain.value = 0.62;
    master.connect(comp); comp.connect(ctx.destination);
    var verb = ctx.createConvolver(); verb.buffer = room(2.1);
    verbIn = ctx.createGain(); verbIn.gain.value = 0.3;
    verbIn.connect(verb); verb.connect(master);
    clickBuf = noise(0.035, 7, 90);
    hush();
    // tune the rest of the strings a few at a time, off the input path
    var todo = SCALE.filter(function (m) { return m >= 45 && m <= 86; });
    (function next() { if (todo.length) { string(todo.shift()); setTimeout(next, 40); } })();
  };

  function noise(sec, seed, decay) {
    var n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = LC.rng(seed);
    for (var i = 0; i < n; i++) d[i] = (r() * 2 - 1) * Math.exp(-i / ctx.sampleRate * decay);
    return b;
  }

  // inside of a wooden box: short, dark
  function room(sec) {
    var sr = ctx.sampleRate, n = Math.floor(sr * sec), b = ctx.createBuffer(2, n, sr);
    for (var c = 0; c < 2; c++) {
      var d = b.getChannelData(c), r = LC.rng(31 + c * 17), lp = 0;
      for (var i = 0; i < n; i++) {
        var t = i / sr, k = 0.12 + 0.6 * Math.exp(-t * 4);
        lp += ((r() * 2 - 1) - lp) * k;
        d[i] = lp * Math.exp(-t * 2.6) * (t < 0.012 ? t / 0.012 : 1);
      }
    }
    return b;
  }

  // a plucked thread: noise into a tuned, slowly losing delay loop
  function string(m) {
    if (notes[m]) return notes[m];
    var sr = ctx.sampleRate, f = 440 * Math.pow(2, (m - 69) / 12);
    var dur = LC.clamp(3.6 - (m - 45) * 0.055, 1.3, 3.6), len = Math.floor(sr * dur);
    var period = sr / f - 0.5, N = Math.max(2, Math.floor(period)), frac = period - N;
    var C = (1 - frac) / (1 + frac), M = N + 1;
    var h = new Float32Array(M), buf = ctx.createBuffer(1, len, sr), out = buf.getChannelData(0);
    var r = LC.rng(m * 7919 + 3), lp = 0, exc = new Float32Array(M), mean = 0, i;
    for (i = 0; i < M; i++) { lp += ((r() * 2 - 1) - lp) * 0.5; exc[i] = lp; mean += lp; }
    mean /= M;
    var pick = Math.max(1, Math.floor(M * 0.13));
    for (i = M - 1; i >= 0; i--) exc[i] = (exc[i] - mean) - 0.6 * (i >= pick ? exc[i - pick] - mean : 0);
    var rho = Math.pow(0.001, 1 / (f * dur * 0.85)), apx = 0, apy = 0, peak = 1e-6;
    for (i = 0; i < len; i++) {
      var o;
      if (i < M) o = exc[i];
      else {
        var v = rho * 0.5 * (h[(i + 1) % M] + h[i % M]);
        o = C * v + apx - C * apy; apx = v; apy = o;
      }
      h[i % M] = o; out[i] = o;
      if (i < M * 4) peak = Math.max(peak, Math.abs(o));
    }
    var g = 0.8 / peak, fadeN = Math.floor(sr * 0.25);
    for (i = 0; i < len; i++) out[i] *= g * (i > len - fadeN ? (len - i) / fadeN : 1);
    notes[m] = buf;
    return buf;
  }

  function out(node, x, wet) {
    var dst = master;
    if (ctx.createStereoPanner) {
      var p = ctx.createStereoPanner();
      p.pan.value = LC.clamp((x - 360) / 460, -0.75, 0.75);
      node.connect(p); node = p;
    }
    node.connect(dst);
    if (wet > 0) { var w = ctx.createGain(); w.gain.value = wet; node.connect(w); w.connect(verbIn); }
  }

  // pluck a thread of a given length. o: {vol, x, dark, when}
  au.pluck = function (len, o) {
    if (!au.on()) return -1;
    o = o || {};
    var vol = o.vol === undefined ? 0.5 : o.vol;
    if (live > 22 && vol < 0.3) return -1;
    var m = au.noteFor(len);
    var src = ctx.createBufferSource(); src.buffer = string(m);
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.value = o.dark ? 1400 : 4200 + vol * 3000; lp.Q.value = 0.3;
    var g = ctx.createGain(); g.gain.value = vol;
    src.connect(lp); lp.connect(g);
    out(g, o.x === undefined ? 360 : o.x, o.dark ? 0.5 : 0.85);
    live++; src.onended = function () { live--; };
    src.start(o.when || 0);
    return m;
  };

  // the escapement: a quiet wooden tick, then tock. near = 0..1, how close the movement is
  au.tick = function (k, near) {
    if (!au.on()) return;
    var t = ctx.currentTime, odd = k & 1, vol = 0.035 + 0.2 * near;
    var src = ctx.createBufferSource(); src.buffer = clickBuf;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = odd ? 1750 : 2300; bp.Q.value = 2.2;
    var g = ctx.createGain(); g.gain.value = vol;
    src.connect(bp); bp.connect(g); out(g, odd ? 340 : 380, 0.5);
    var o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.setValueAtTime(odd ? 380 : 450, t);
    o.frequency.exponentialRampToValueAtTime(odd ? 210 : 250, t + 0.03);
    og.gain.setValueAtTime(vol * 0.4, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    o.connect(og); out(og, 360, 0.25);
    src.start(t); o.start(t); o.stop(t + 0.045);
  };

  // a soft tap on wood when the spider lands
  au.land = function (speed, x) {
    if (!au.on()) return;
    var t = ctx.currentTime, v = LC.clamp(speed / 1400, 0.05, 0.5) * 0.35;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.08);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(g); out(g, x, 0.4); o.start(t); o.stop(t + 0.12);
  };

  // the faint breath of letting go
  au.release = function (x) {
    if (!au.on()) return;
    var src = ctx.createBufferSource(); src.buffer = clickBuf;
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5200;
    var g = ctx.createGain(); g.gain.value = 0.05;
    src.playbackRate.value = 0.55;
    src.connect(hp); hp.connect(g); out(g, x, 0.2); src.start();
  };

  // the room: very low, very soft
  function hush() {
    var sr = ctx.sampleRate, n = sr * 4, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), r = LC.rng(5), lp = 0;
    for (var i = 0; i < n; i++) { lp += ((r() * 2 - 1) - lp) * 0.02; d[i] = lp * 6; }
    var s = ctx.createBufferSource(); s.buffer = b; s.loop = true;
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
    var g = ctx.createGain(); g.gain.value = 0.05;
    s.connect(f); f.connect(g); g.connect(master); s.start();
  }
})();
