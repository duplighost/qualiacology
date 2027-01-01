// Auld Lang Sine — sound. Everything is synthesised (mostly from sines, as the name promises).
//
// ALS.makeSynth(ctx) builds every instrument on any AudioContext, live or offline, and knows the
// score: synth.step(k, t, opt) plays eighth-note step k at audio time t. Steps before midnight are
// negative (120 BPM); from 0 on they are the finale (96 BPM).
// ALS.audio is the live engine: it owns the clock the whole game runs on.
(function () {
  'use strict';
  const A = window.ALS, M = A.MUSIC, mtof = M.mtof;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  A.stepTau = (k) => (k < 0 ? k * 0.25 : (k * M.FINALE_BEAT) / 2);
  A.stepAt = (tau) => (tau < 0 ? tau / 0.25 : tau / (M.FINALE_BEAT / 2));

  A.makeSynth = function (ctx) {
    const S = { ctx };
    const sr = ctx.sampleRate;

    // ---- mix: master -> gentle limiter; a reverb send; a dotted-eighth delay send; a pad bus the kick ducks
    const master = (S.master = ctx.createGain());
    master.gain.value = 1;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.16;
    master.connect(comp);
    comp.connect(ctx.destination);

    const noiseBuf = ctx.createBuffer(1, sr * 2, sr);
    { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const crackBuf = ctx.createBuffer(1, (sr * 1.4) | 0, sr);
    { const d = crackBuf.getChannelData(0); let e = 0; for (let i = 0; i < d.length; i++) { if (Math.random() < 0.0035) e = 0.5 + Math.random() * 0.5; d[i] = (Math.random() * 2 - 1) * e; e *= 0.93; } }

    const conv = ctx.createConvolver();
    {
      const n = (sr * 3.2) | 0, b = ctx.createBuffer(2, n, sr);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let p = 0; for (let i = 0; i < n; i++) { const x = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.8); p = p * 0.5 + x * 0.5; d[i] = p; } }
      conv.buffer = b;
    }
    const revIn = ctx.createGain(), revOut = ctx.createGain();
    revOut.gain.value = 0.5;
    revIn.connect(conv); conv.connect(revOut); revOut.connect(master);

    const dlyIn = ctx.createGain(), dly = ctx.createDelay(1), fb = ctx.createGain(), dlp = ctx.createBiquadFilter(), dOut = ctx.createGain();
    dly.delayTime.value = 0.375; fb.gain.value = 0.34; dlp.type = 'lowpass'; dlp.frequency.value = 2600; dOut.gain.value = 0.22;
    dlyIn.connect(dly); dly.connect(dlp); dlp.connect(fb); fb.connect(dly); dlp.connect(dOut); dOut.connect(master); dOut.connect(revIn);

    const padBus = ctx.createGain(), padLP = ctx.createBiquadFilter(), padSend = ctx.createGain();
    padLP.type = 'lowpass'; padLP.frequency.value = 1100; padSend.gain.value = 0.5;
    padBus.connect(padLP); padLP.connect(master); padLP.connect(padSend); padSend.connect(revIn);

    function out(n, pan, rev, dl) {
      if (pan !== undefined && pan !== null && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); n.connect(p); n = p; }
      n.connect(master);
      if (rev) { const a = ctx.createGain(); a.gain.value = rev; n.connect(a); a.connect(revIn); }
      if (dl) { const a = ctx.createGain(); a.gain.value = dl; n.connect(a); a.connect(dlyIn); }
    }
    function noise(t, dur) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.start(t, Math.random() * 1.8); s.stop(t + dur + 0.05); return s; }
    function filt(type, f, q) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; return b; }

    // ---- drums and harmony
    S.kick = function (t, v) {
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(43, t + 0.12);
      a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      o.connect(a); a.connect(master); o.start(t); o.stop(t + 0.36);
      // the pad breathes around every kick: a sidechain, by hand
      padBus.gain.cancelScheduledValues(t); padBus.gain.setValueAtTime(0.36, t); padBus.gain.linearRampToValueAtTime(1, t + 0.3);
    };
    S.hat = function (t, v, d, pan) {
      const s = noise(t, d), f = filt('highpass', 6800), a = ctx.createGain();
      a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(f); f.connect(a); out(a, pan || 0);
    };
    S.clap = function (t, v) {
      const s = noise(t, 0.22), f = filt('bandpass', 1700, 0.9), a = ctx.createGain();
      a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(v * 0.25, t + 0.012);
      a.gain.setValueAtTime(v * 0.8, t + 0.016); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      s.connect(f); f.connect(a); out(a, 0, 0.3);
    };
    S.bass = function (t, m, d, v) {
      const f = mtof(m), o = ctx.createOscillator(), o2 = ctx.createOscillator(), a = ctx.createGain(), a2 = ctx.createGain(), lp = filt('lowpass', 520);
      o.frequency.value = f; o2.type = 'triangle'; o2.frequency.value = f * 2; a2.gain.value = 0.22;
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(a); o2.connect(a2); a2.connect(a); a.connect(lp); lp.connect(master);
      o.start(t); o2.start(t); o.stop(t + d + 0.05); o2.stop(t + d + 0.05);
    };
    S.pad = function (t, notes, d, v) {
      // each note: a triangle to the left, a sine to the right, and a little sawtooth air an octave up
      for (const m of notes) for (let i = 0; i < 3; i++) {
        const o = ctx.createOscillator(), a = ctx.createGain(), lv = i === 2 ? v * 0.22 : v;
        o.type = ['triangle', 'sine', 'sawtooth'][i]; o.frequency.value = mtof(i === 2 ? m + 12 : m); o.detune.value = [-6, 6, 0][i];
        a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(lv, t + 0.7); a.gain.setValueAtTime(lv, t + Math.max(0.8, d - 1.4)); a.gain.linearRampToValueAtTime(0, t + d);
        o.connect(a);
        if (ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = [-0.55, 0.55, 0][i]; a.connect(pn); pn.connect(padBus); } else a.connect(padBus);
        o.start(t); o.stop(t + d + 0.05);
      }
    };
    // short filtered chord: the house stab
    S.stab = function (t, notes, v) {
      const lp = filt('lowpass', 2400, 2), a = ctx.createGain();
      lp.frequency.setValueAtTime(4400, t); lp.frequency.exponentialRampToValueAtTime(900, t + 0.2);
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      for (const m of notes) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m + 12); o.connect(lp); o.start(t); o.stop(t + 0.3); }
      lp.connect(a); out(a, 0.18, 0.25, 0.45);
    };
    // FM bell: the voice of every firework
    S.bell = function (t, f, v, d, pan, ratio, index, rev, dl) {
      const c = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), a = ctx.createGain();
      c.frequency.value = f; m.frequency.value = f * ratio;
      mg.gain.setValueAtTime(f * index, t); mg.gain.exponentialRampToValueAtTime(f * 0.02 + 0.01, t + d * 0.6);
      m.connect(mg); mg.connect(c.frequency);
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + 0.004); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
      c.connect(a); out(a, pan, rev, dl);
      c.start(t); m.start(t); c.stop(t + d + 0.05); m.stop(t + d + 0.05);
    };
    // bowed line for the band: a sawtooth with vibrato
    S.fiddle = function (t, m, d, v) {
      const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), lp = filt('lowpass', 2300, 1.2), a = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = mtof(m); lfo.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(14, t + Math.min(0.4, d));
      lfo.connect(lg); lg.connect(o.detune);
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + 0.07); a.gain.setValueAtTime(v, t + Math.max(0.08, d - 0.08)); a.gain.linearRampToValueAtTime(0, t + d + 0.1);
      o.connect(lp); lp.connect(a); out(a, -0.25, 0.5, 0.1);
      o.start(t); lfo.start(t); o.stop(t + d + 0.15); lfo.stop(t + d + 0.15);
    };
    S.towerBell = function (t, f, v) {
      for (const [r, amp, d] of [[0.5, 0.35, 6], [1, 1, 5], [1.2, 0.5, 3.5], [1.5, 0.4, 3], [2, 0.6, 2.6], [2.51, 0.36, 2], [3.01, 0.3, 1.6], [4.1, 0.24, 1.1], [5.43, 0.16, 0.8], [6.8, 0.1, 0.5]]) {
        const o = ctx.createOscillator(), a = ctx.createGain();
        o.frequency.value = f * r;
        a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * amp, t + 0.005); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(a); out(a, 0, 0.5); o.start(t); o.stop(t + d + 0.05);
      }
    };
    S.riser = function (t, d) {
      const s = noise(t, d), f = filt('bandpass', 300, 1.4), a = ctx.createGain();
      f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(5200, t + d);
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.1, t + d); a.gain.linearRampToValueAtTime(0, t + d + 0.04);
      s.connect(f); f.connect(a); out(a, 0, 0.3);
    };
    S.crash = function (t, v) {
      const s = noise(t, 3), f = filt('highpass', 3800), a = ctx.createGain();
      a.gain.setValueAtTime(v || 0.24, t); a.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
      s.connect(f); f.connect(a); out(a, 0, 0.5);
    };

    // ---- fireworks and lanterns
    S.thump = function (t, pan) { // mortar: a cough and a rising hiss
      const s = noise(t, 0.16), f = filt('bandpass', 260, 1), a = ctx.createGain();
      a.gain.setValueAtTime(0.26, t); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      s.connect(f); f.connect(a); out(a, pan);
      const w = noise(t, 0.5), wf = filt('bandpass', 500, 3), wa = ctx.createGain();
      wf.frequency.setValueAtTime(500, t); wf.frequency.exponentialRampToValueAtTime(2600, t + 0.45);
      wa.gain.setValueAtTime(0, t); wa.gain.linearRampToValueAtTime(0.045, t + 0.12); wa.gain.linearRampToValueAtTime(0, t + 0.48);
      w.connect(wf); wf.connect(wa); out(wa, pan);
    };
    S.boom = function (t, v, pan, big) {
      const s = noise(t, 1.2), f = filt('lowpass', 1900), a = ctx.createGain();
      f.frequency.setValueAtTime(big ? 5200 : 3400, t); f.frequency.exponentialRampToValueAtTime(140, t + 0.7);
      a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.0001, t + (big ? 1.15 : 0.75));
      s.connect(f); f.connect(a); out(a, pan, 0.35);
      const o = ctx.createOscillator(), b = ctx.createGain();
      o.frequency.setValueAtTime(big ? 74 : 88, t); o.frequency.exponentialRampToValueAtTime(big ? 30 : 38, t + (big ? 0.4 : 0.25));
      b.gain.setValueAtTime(v * 0.9, t); b.gain.exponentialRampToValueAtTime(0.0001, t + (big ? 0.5 : 0.3));
      o.connect(b); b.connect(master); o.start(t); o.stop(t + 0.55);
    };
    S.crackle = function (t, d, v, pan) {
      const s = ctx.createBufferSource(), f = filt('highpass', 2500), a = ctx.createGain();
      s.buffer = crackBuf; a.gain.setValueAtTime(v, t); a.gain.linearRampToValueAtTime(0, t + d);
      s.connect(f); f.connect(a); out(a, pan, 0.2); s.start(t); s.stop(t + d);
    };
    // A player's shell going off: its note, its thud, and a shimmer if it was in the pocket.
    S.shell = function (t, idx, pan, onBeat) {
      const f = mtof(M.PENTA[idx]);
      S.bell(t, f, onBeat ? 0.2 : 0.16, onBeat ? 2.2 : 1.6, pan, 2, onBeat ? 3.8 : 2.9, 0.5, 0.4);
      S.bell(t, f * 3, 0.032, 0.5, pan, 1, 0.3, 0.5, 0.3); // a glint a twelfth up
      if (onBeat) S.bell(t, f * 2, 0.055, 1.6, pan, 1, 0.4, 0.5, 0.3);
      const tk = noise(t, 0.04), tf = filt('highpass', 5000), ta = ctx.createGain();
      ta.gain.setValueAtTime(0.13, t); ta.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
      tk.connect(tf); tf.connect(ta); out(ta, pan, 0.3);
      S.crackle(t + 0.16, onBeat ? 1 : 0.7, onBeat ? 0.09 : 0.055, pan);
      S.boom(t, onBeat ? 0.26 : 0.19, pan, false);
    };
    S.grand = function (t, pan) {
      S.boom(t, 0.42, pan, true);
      [41, 53, 60, 65, 69, 72].forEach((m, i) => S.bell(t + i * 0.03, mtof(m), 0.11, 3.4, pan * 0.5, 2, 1.8, 0.6, 0.3));
      S.crackle(t + 0.3, 1.3, 0.12, pan);
    };
    S.gliss = function (t, f, pan) { // a lantern catching the updraft
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2, t + 0.7);
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.05, t + 0.15); a.gain.linearRampToValueAtTime(0, t + 0.75);
      o.connect(a); out(a, pan, 0.6); o.start(t); o.stop(t + 0.8);
    };
    S.star = function (t, idx, pan) { S.bell(t, mtof(M.PENTA[idx % 13] + 12), 0.09, 2.4, pan, 3.01, 1.2, 0.7, 0.4); };
    S.sigh = function (t, pan) { // a lantern going out in the harbor
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(196, t + 0.5);
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.045, t + 0.06); a.gain.linearRampToValueAtTime(0, t + 0.55);
      o.connect(a); out(a, pan, 0.5); o.start(t); o.stop(t + 0.6);
      const s = noise(t, 0.3), f = filt('highpass', 3500), b = ctx.createGain();
      b.gain.setValueAtTime(0.05, t); b.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      s.connect(f); f.connect(b); out(b, pan);
    };
    S.blip = function (t) { // empty rack
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.frequency.value = 160; a.gain.setValueAtTime(0.09, t); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      o.connect(a); a.connect(master); o.start(t); o.stop(t + 0.08);
    };
    S.chord = function (t, idx, n) { // a bouquet rings out as a stack of the scale
      for (let i = 1; i < Math.min(n, 4); i++) S.bell(t + i * 0.05, mtof(M.PENTA[Math.min(12, idx + i * 2)]), 0.11, 1.9, 0, 2, 1.6, 0.5, 0.4);
    };
    // the town on the quay: two bands of noise that swell, and a few whoops
    S.cheer = function (t, v, d) {
      for (const [f, q, g] of [[760, 0.7, 1], [1900, 0.9, 0.55]]) {
        const s = noise(t, d + 0.3), bp = filt('bandpass', f, q), a = ctx.createGain();
        a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(v * g, t + 0.25); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
        s.connect(bp); bp.connect(a); out(a, 0, 0.3);
      }
      const n = 3 + ((v * 24) | 0);
      for (let i = 0; i < n; i++) {
        const st = t + 0.05 + Math.random() * d * 0.45, f0 = 480 + Math.random() * 520, o = ctx.createOscillator(), a = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f0, st); o.frequency.exponentialRampToValueAtTime(f0 * 1.75, st + 0.22); o.frequency.exponentialRampToValueAtTime(f0 * 1.25, st + 0.5);
        a.gain.setValueAtTime(0, st); a.gain.linearRampToValueAtTime(v * 0.2, st + 0.08); a.gain.linearRampToValueAtTime(0, st + 0.52);
        o.connect(a); out(a, Math.random() * 1.6 - 0.8, 0.5); o.start(st); o.stop(st + 0.55);
      }
    };
    // a constellation completes: its six stars ring upward
    S.constellation = function (t) {
      [65, 69, 72, 77, 81, 84].forEach((m, i) => S.bell(t + i * 0.09, mtof(m), 0.1, 2.6, (i - 2.5) * 0.25, 3.01, 1, 0.7, 0.5));
    };

    // ---- the score
    let lastSec = -1;
    S.step = function (k, t, opt) {
      opt = opt || {};
      if (k < 0) {
        const tk = k * 0.25, s8 = ((k % 8) + 8) % 8, bar = Math.floor(k / 8), sec = M.sectionAt(tk);
        const ch = M.CHORDS[((Math.floor(bar / 2) % 4) + 4) % 4], even = ((bar % 2) + 2) % 2 === 0;
        if (sec !== lastSec) { lastSec = sec; padLP.frequency.setTargetAtTime([1500, 1700, 2300, 3200, 4600, 4600, 2600][sec], t, 1.2); }
        if (s8 === 0 && even && sec < 5) S.pad(t, ch.pad, 4.2, sec === 0 ? 0.034 : 0.04);
        // the tower marks 11:58 and 11:59 with the first notes of the tune to come
        if (k === -480) { S.towerBell(t, mtof(60), 0.16); S.towerBell(t + 0.5, mtof(65), 0.16); }
        if (k === -240) [60, 65, 65, 69].forEach((m, i) => S.towerBell(t + i * 0.5, mtof(m), 0.15));
        if (sec === 0) { // waiting for 11:57
          if (s8 === 0) S.kick(t, 0.3);
          if (s8 === 4) S.hat(t, 0.04, 0.05, 0.3);
        } else if (sec === 1) { // act one: half-time, room to hear your own notes
          if (s8 === 0 || s8 === 4) S.kick(t, 0.55);
          if (s8 === 0) S.bass(t, ch.bass, 0.9, 0.26);
          if (s8 % 2 === 1) S.hat(t, 0.09, 0.045, s8 % 4 === 1 ? -0.3 : 0.3);
        } else if (sec < 5) { // acts two to four: the floor fills in
          if (s8 % 2 === 0) S.kick(t, 0.62);
          if (s8 % 2 === 1) { S.hat(t, 0.16, sec >= 4 ? 0.1 : 0.055, -0.2); S.bass(t, ch.bass + (s8 === 7 ? 12 : 0), 0.2, 0.25); }
          if (s8 === 3 || s8 === 6) S.stab(t, ch.pad.slice(1), sec === 2 ? 0.038 : 0.052);
          if (sec >= 3) {
            if (s8 === 2 || s8 === 6) S.clap(t, 0.2);
            S.hat(t + 0.125, 0.075, 0.03, 0.35);
            if (s8 === 1 || s8 === 4 || s8 === 7) S.bell(t, mtof(ch.pad[k & 3] + 12), 0.038, 0.5, ((k & 3) - 1.5) * 0.4, 3, 1.4, 0.3, 0.5);
          }
          if (sec === 4 && s8 % 2 === 0) S.hat(t + 0.125, 0.08, 0.03, -0.35);
          if (opt.band && s8 % 2 === 0) S.bell(t, mtof(ch.pad[(k >> 1) & 3] + 24), 0.026, 0.35, 0.3, 2, 1, 0.3, 0.4);
        } else { // the last ten seconds
          if (k === -40) S.riser(t, 10);
          if (s8 % 4 === 0) S.bell(t, mtof(77), 0.1, 1.1, 0, 3.01, 1.4, 0.5, 0.2);
          if (s8 % 2 === 0) S.kick(t, 0.66);
          if (k >= -16) { const v = 0.05 + (0.1 * (k + 16)) / 16; S.clap(t, v); S.clap(t + 0.125, v * 0.8); }
        }
      } else {
        const b = k / 2, endB = M.FINALE_END_BEAT, fbeat = M.FINALE_BEAT;
        if (k === 0) { // midnight
          lastSec = 6; padLP.frequency.setTargetAtTime(1700, t, 0.5);
          S.towerBell(t, mtof(53), 0.42); S.towerBell(t, mtof(41), 0.2);
          S.pad(t, [53, 57, 60, 65, 69], 6, 0.05); S.kick(t, 0.85); S.crash(t, 0.3); S.cheer(t, 0.1, 6);
        }
        if (k > 0 && k % 4 === 0 && b <= 22) S.towerBell(t, mtof(53), 0.17); // twelve strokes in all
        for (const n of M.MEL_AT_STEP[k] || []) {
          S.bell(t, mtof(n.midi + 12), 0.15, n.len * fbeat + 1.2, 0, 2, 2.6, 0.5, 0.3);
          S.bell(t, mtof(n.midi), 0.08, n.len * fbeat + 0.8, 0, 1, 0.5, 0.4, 0);
          S.bell(t, mtof(n.midi + 24), 0.035, 1.1, 0.25, 2, 1.2, 0.6, 0.4);
          if (opt.band) S.fiddle(t, n.midi, n.len * fbeat * 0.92, 0.035);
        }
        if (b >= 4 && b < endB) {
          const bb = b - 4, bi = Math.floor(bb / 4), inb = bb - bi * 4, ch = M.FINALE_CHORDS[bi % 8];
          if (inb === 0) { S.pad(t, ch.pad, ch.pad2 ? 1.5 : 2.7, 0.044); S.bass(t, ch.bass, 1.2, 0.27); S.kick(t, 0.5); }
          if (inb === 2) { S.kick(t, 0.4); if (ch.pad2) { S.pad(t, ch.pad2, 1.5, 0.044); S.bass(t, ch.bass2, 1, 0.26); } }
          if (inb % 1 === 0.5) S.hat(t, 0.1, 0.045, inb < 2 ? -0.3 : 0.3);
          if (bi >= 8 && (inb === 1 || inb === 3)) S.clap(t, 0.11);
        }
        if (b === endB) { S.pad(t, [53, 57, 60, 65, 69, 72], 7, 0.05); S.towerBell(t, mtof(53), 0.36); S.crash(t, 0.3); S.kick(t, 0.85); S.cheer(t, 0.12, 7); }
        if (b >= endB + 8 && (b - endB - 8) % 8 === 0) { const c = M.OUTRO_CHORDS[((b - endB - 8) / 8) % 4]; S.pad(t, c.pad, 5.4, 0.036); S.bass(t, c.bass, 2, 0.16); }
      }
    };
    return S;
  };

  // ------------------------------------------------------------------ live engine
  const Au = (A.audio = { ctx: null, synth: null, aMid: 0, lat: 0, real: false, midnightMs: 0, running: false, muted: false, opt: { band: false } });
  let nextStep = null, lastAnchor = 0;

  Au.init = function () {
    if (Au.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    Au.ctx = new AC({ latencyHint: 'interactive' });
    Au.synth = A.makeSynth(Au.ctx);
    setInterval(schedule, 25);
  };
  // Start the night. real: midnight is the real one (midnightMs, epoch ms). Otherwise midnight is `lead` seconds away.
  Au.start = function (real, midnightMs, lead) {
    const c = Au.ctx;
    c.resume();
    Au.lat = clamp((c.outputLatency || 0) + (c.baseLatency || 0), 0, 0.15);
    Au.real = real; Au.midnightMs = midnightMs;
    Au.aMid = real ? c.currentTime + (midnightMs - Date.now()) / 1000 : c.currentTime + lead;
    nextStep = null;
    Au.running = true;
  };
  Au.stop = function () { Au.running = false; };
  Au.tau = () => Au.ctx.currentTime - Au.lat - Au.aMid; // the moment you are hearing, in seconds from midnight
  Au.when = (tau) => Math.max(0, Au.aMid + tau); // when to schedule a sound so it is heard at `tau` (audio time cannot be negative)
  Au.now = () => Au.ctx.currentTime;
  Au.setMuted = function (m) { Au.muted = m; if (Au.synth) Au.synth.master.gain.value = m ? 0 : 1; };
  Au.pause = () => Au.ctx && Au.ctx.suspend();
  Au.resume = () => Au.ctx && Au.ctx.resume();

  function schedule() {
    const c = Au.ctx;
    if (!Au.running || !c || c.state !== 'running') return;
    // while waiting for a real 11:57, keep the music pinned to the wall clock
    if (Au.real && c.currentTime - Au.aMid < -186 && performance.now() - lastAnchor > 5000) { lastAnchor = performance.now(); Au.aMid = c.currentTime + (Au.midnightMs - Date.now()) / 1000; }
    const tr = c.currentTime - Au.aMid, ahead = document.hidden ? 1.6 : 0.22; // hidden tabs get coarse timers, so look further ahead
    if (nextStep === null || A.stepTau(nextStep) < tr - 0.02) nextStep = Math.ceil(A.stepAt(tr + 0.03));
    while (A.stepTau(nextStep) < tr + ahead) { Au.synth.step(nextStep, Au.aMid + A.stepTau(nextStep), Au.opt); nextStep++; }
  }
})();
