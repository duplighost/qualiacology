// The ears. Sounds belong to rooms and reach you through doorways; each room has its own air.
import * as THREE from 'three';
import { url, progress } from './assets.js';
import { G, KNOCK } from './g.js';
import { clamp, ease } from './player.js';

const SLOT = .62;
const FLAC = ['st_grass', 'st_wood', 'st_marble', 'st_carpet', 'st_leaves', 'st_snow', 'st_tile', 'st_parquet', 'st_rubble', 'knock', 'open', 'open2', 'shut', 'blink', 'key', 'click', 'kitchen'];
const MP3 = ['slam', 'bigopen', 'bigshut', 'stomp', 'stretch', 'rush', 'hum1', 'hum2', 'hum3', 'hum4', 'humgiant', 'padA', 'padFsm', 'padD', 'padE', 'a_night', 'a_day', 'a_forest', 'a_sea', 'a_party', 'a_summer', 'a_autumn', 'a_winter', 'a_spring', 'a_attic', 'a_library', 'a_fall', 'a_fire', 'a_drip', 'a_clock', 'a_rocker', 'a_wind', 'a_room', 'a_inside', 'whale1', 'whale2', 'whale3', 'splash', 'under', 'page', 'gust', 'paper'];
const PIANO = { A1: 33, Ds2: 39, A2: 45, Ds3: 51, A3: 57, Ds4: 63, A4: 69, Ds5: 75, A5: 81 };
const FIRST = ['st_grass', 'st_carpet', 'st_marble', 'st_wood', 'knock', 'open', 'shut', 'a_night', 'a_day', 'a_room', 'bigopen', 'bigshut', 'stomp', 'blink', 'hum1', 'hum2', 'hum3', 'hum4', 'humgiant', 'stretch', 'rush', 'slam', 'a_rocker'];

// decay in seconds, how bright, how much of it, gap before it
export const AIR = {
  yard: [.5, .25, .07, .02], hall: [1.0, .5, .22, .006], hallfar: [3.4, .4, .42, .02], sitting: [.42, .35, .13, .004], forest: [1.7, .12, .16, .03], bath: [.95, .9, .34, .003], sea: [4.5, .06, .55, .04],
  ball: [3.2, .4, .36, .02], dining: [1.5, .4, .24, .01], kitchen: [.55, .6, .17, .004], court: [.75, .3, .10, .02], library: [6.0, .28, .50, .04], sky: [.1, .1, 0, .01], attic: [.42, .2, .12, .004], dark: [.05, .1, 0, .001], music: [1.3, .4, .28, .01], last: [.30, .15, .14, .003],
};

export class Sound {
  constructor() {
    const C = window.AudioContext || window.webkitAudioContext; const c = this.c = new C({ latencyHint: 'interactive' }); this.buf = {}; this.beds = new Map(); this.voices = new Set(); this.vol = 1; this.muted = false; this.duck = 1; this.t = 0;
    const g = () => c.createGain();
    this.master = g(); this.master.gain.value = 0; const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .18;
    this.all = c.createBiquadFilter(); this.all.type = 'lowpass'; this.all.frequency.value = 20000; this.all.Q.value = .3; this.all.connect(this.master); this.master.connect(lim); lim.connect(c.destination);
    this.dry = g(); this.dry.connect(this.all); this.send = g(); this.air = [0, 1].map(() => { const v = c.createConvolver(), o = g(); v.normalize = false; o.gain.value = 0; this.send.connect(v); v.connect(o); o.connect(this.all); return { v, o, name: null }; }); this.airI = 0; this.irs = {};
    this.raw = g(); this.raw.connect(this.master);                 // past every filter: for what is not in the house
    this.last = {}; this.humI = 0; this.humNext = 2; this.humHush = 0; this.humV = null; this.ears = { p: new THREE.Vector3(), f: new THREE.Vector3(0, 0, -1), u: new THREE.Vector3(0, 1, 0) };
  }
  async file(n, ext, dir = '') { if (this.buf[n]) return; const r = await fetch(url(`snd/${dir}${n}.${ext}`)); this.buf[n] = await this.c.decodeAudioData(await r.arrayBuffer()); }
  async load(first) {
    const job = (n) => this.file(n, FLAC.includes(n) ? 'flac' : 'mp3').catch((e) => console.warn('sound', n, e.message));
    if (first) { progress.want++; await Promise.all(FIRST.map(job)); progress.got++; return; }
    const rest = [...FLAC, ...MP3].filter((n) => !FIRST.includes(n)); for (let i = 0; i < rest.length; i += 4) await Promise.all(rest.slice(i, i + 4).map(job));
    for (const n in PIANO) await this.file(n, 'mp3', 'piano/').catch(() => {});
    try { await this.c.audioWorklet.addModule(new URL('./scrub.worklet.js', import.meta.url)); this.canScrub = true; } catch (e) { console.warn('scrub', e.message); }
  }
  wake() { if (this.c.state !== 'running') this.c.resume(); }
  get on() { return this.c.state === 'running'; }

  ir([decay, bright, , pre]) {
    const c = this.c, sr = c.sampleRate, n = Math.max(64, Math.ceil(decay * 1.25 * sr)), p = Math.floor(pre * sr), b = c.createBuffer(2, n + p, sr); let e = 0;
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0, z = 0; for (let i = 0; i < n; i++) { const t = i / sr, a = (.10 + .85 * bright) * Math.exp(-t / decay * (2.4 - 1.6 * bright)) + .012; const x = (Math.random() * 2 - 1) * Math.exp(-6.9 * t / decay); y += a * (x - y); z += .004 * (y - z); d[i + p] = y - z; e += (y - z) ** 2; }
      // a few first walls
      for (let k = 0; k < 7; k++) { const q = p + Math.floor((.0025 + Math.random() * .02 * Math.min(2, decay)) * sr); if (q < n) d[q] += (Math.random() * 2 - 1) * .5 * bright * Math.sqrt(e / (ch + 1) / n + 1e-9) * 6; } }
    const s = 1 / Math.sqrt(e / 2 + 1e-9); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= s; } return b;
  }
  setAir(name, over = .9) {
    const cur = this.air[this.airI]; if (cur.name === name || !AIR[name]) return; const t = this.c.currentTime, nx = this.air[1 - this.airI]; this.irs[name] ||= this.ir(AIR[name]); nx.v.buffer = this.irs[name]; nx.name = name; nx.o.gain.cancelScheduledValues(t); nx.o.gain.setTargetAtTime(AIR[name][2], t, over / 3); cur.o.gain.cancelScheduledValues(t); cur.o.gain.setTargetAtTime(0, t, over / 3); this.airI = 1 - this.airI;
  }

  // ---------------------------------------------------------------- one sound, somewhere
  play(name, { room = null, at = null, gain = 1, rate = 1, ref = 1.6, loop = false, off = 0, dur, lp = 0, wet = 1, when = 0, pan = null, raw = false, hrtf = false, fadeIn = 0 } = {}) {
    const b = this.buf[name]; if (!b || !this.on) return null; const c = this.c, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = b; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = lp || 20000; f.Q.value = .4;
    s.connect(f); f.connect(g); const v = { name, s, g, f, gain, room, at, ref, lp: lp || 20000, wet, live: true, rate };
    if (at) { const p = v.p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1; p.maxDistance = 1000; g.connect(p); v.out = p; this.place(v, true); } else if (pan != null && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); v.out = p; } else v.out = g;
    v.out.connect(raw ? this.raw : this.dry); if (!raw && wet > 0) { v.w = c.createGain(); v.w.gain.value = wet; v.out.connect(v.w); v.w.connect(this.send); }
    if (!at) g.gain.value = gain; if (fadeIn) { const t = c.currentTime + when; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(gain, t + fadeIn); }
    s.loop = loop; if (loop) { s.loopStart = .12; s.loopEnd = b.duration - .12; } const t = c.currentTime + when; if (dur) s.start(t, off, dur); else s.start(t, off);
    s.onended = () => { v.live = false; this.voices.delete(v); v.out.disconnect(); v.w?.disconnect(); }; this.voices.add(v); return v;
  }
  stop(v, t = .3) { if (!v || !v.live) return; const n = this.c.currentTime; v.g.gain.cancelScheduledValues(n); v.g.gain.setTargetAtTime(0, n, t / 3); v.dying = true; try { v.s.stop(n + t * 1.5); } catch { /* already */ } }
  slot(name, n, o = {}) { let i; do i = Math.floor(Math.random() * n); while (i === this.last[name] && n > 1); this.last[name] = i; return this.play(name, { ...o, off: i * SLOT, dur: SLOT - .02 }); }
  knock(o = {}) { const i = o.inside; return this.slot('knock', 3, { ref: 2.2, ...o, rate: (o.rate || 1) * (.97 + Math.random() * .06) * (i ? .9 : 1), lp: i ? 900 : o.lp, gain: (o.gain ?? 1) }); }
  step(kind, o = {}) { this.foot = -(this.foot || 1); return this.slot('st_' + kind, 8, { pan: o.at ? null : this.foot * .10, ...o, rate: (o.rate || 1) * (.94 + Math.random() * .12), gain: (o.gain ?? .5) * (.85 + Math.random() * .3) }); }

  // where a sound seems to be, given the doorways between it and you
  place(v, now) {
    const p = G.player; if (!p || !p.room) return; const T = _a; let k = 1, lp = v.lp; const at = typeof v.at === 'function' ? v.at() : v.at; if (!at) return;
    if (!v.room || v.room === p.room) T.copy(at);
    else {
      let best = null; for (const d of p.room.portals) if (d.to && d.to.room === v.room) { best = d; if (d.open) break; }
      if (best && best.open) { T.copy(at).applyMatrix4(best.to.warp); lp = Math.min(lp, 7000); k = .9; const o = best.origin(_b); o.y += best.h * .5; const direct = T.distanceTo(p.eye), via = o.distanceTo(p.eye); if (best.normal(_c).dot(_b.copy(p.eye).sub(o)) < 0) { k = .25; lp = 900; } if (via < direct) T.lerp(best.origin(_b).addScaledVector(_y, best.h * .5), .35); }
      else { let far = best; if (!far) for (const d of p.room.portals) if (d.to && d.to.room.portals.some((q) => q.to && q.to.room === v.room)) far = d; if (!far) { v.g.gain.setTargetAtTime(0, this.c.currentTime, .05); return; } far.origin(T).addScaledVector(_y, far.h * .5); k = best ? .30 : .15; lp = best ? 620 : 420; }
    }
    const e = this.ears; T.sub(e.p).divideScalar(p.size).add(e.p); const t = this.c.currentTime, P = v.p; const set = (a, x) => { if (now) a.value = x; else a.setTargetAtTime(x, t, .03); };
    if (P.positionX) { set(P.positionX, T.x); set(P.positionY, T.y); set(P.positionZ, T.z); } else P.setPosition(T.x, T.y, T.z);
    if (!v.dying) set(v.g.gain, v.gain * k); set(v.f.frequency, lp);
  }

  // ---------------------------------------------------------------- the air of a place: loops that swell and fade
  bed(name, want, o = {}) { const b = this.want[name]; if (!b || b.g < want) this.want[name] = { g: want, ...o }; }
  mix(dt, views) {
    const c = this.c; if (!this.on) return; const p = G.player, t = c.currentTime, e = this.ears; this.t += dt; e.p.copy(p.eye); e.f.copy(p.dir); e.u.set(0, 1, 0).applyQuaternion(p.q); const L = c.listener;
    if (L.positionX) { const s = (a, x) => a.setTargetAtTime(x, t, .012); if (this.jumped) { for (const [k, x] of [['positionX', e.p.x], ['positionY', e.p.y], ['positionZ', e.p.z], ['forwardX', e.f.x], ['forwardY', e.f.y], ['forwardZ', e.f.z], ['upX', e.u.x], ['upY', e.u.y], ['upZ', e.u.z]]) { L[k].cancelScheduledValues(t); L[k].setValueAtTime(x, t); } } else { s(L.positionX, e.p.x); s(L.positionY, e.p.y); s(L.positionZ, e.p.z); s(L.forwardX, e.f.x); s(L.forwardY, e.f.y); s(L.forwardZ, e.f.z); s(L.upX, e.u.x); s(L.upY, e.u.y); s(L.upZ, e.u.z); } } else { L.setPosition(e.p.x, e.p.y, e.p.z); L.setOrientation(e.f.x, e.f.y, e.f.z, e.u.x, e.u.y, e.u.z); }
    for (const v of this.voices) if (v.p) this.place(v, this.jumped); this.jumped = false;
    this.want = {}; for (const w of views) { if (!w.room.beds) continue; this.k = w.here ? 1 : w.leak ?? .3; const was = this.want; this.want = {}; w.room.beds(this, w); const got = this.want; this.want = was; for (const n in got) { const q = got[n]; q.g *= this.k; if (!w.here) q.lp = Math.min(q.lp || 20000, 2600); if (!was[n] || was[n].g < q.g) was[n] = q; } }
    for (const n in this.want) if (!this.beds.has(n) && this.want[n].g > .002 && this.buf[n]) { const v = this.play(n, { loop: true, gain: 0, wet: this.want[n].wet ?? .25, off: .12 + Math.random() * 4, pan: 0 }); if (v) { v.lv = 0; this.beds.set(n, v); } }
    for (const [n, v] of this.beds) { const w = this.want[n], g = w ? w.g : 0; v.lv = ease(v.lv, g, w?.k || (g > v.lv ? 1.6 : 1.3), dt); v.g.gain.setTargetAtTime(v.lv, t, .04); v.f.frequency.setTargetAtTime(w?.lp || (w ? 20000 : v.f.frequency.value), t, .12); if (w?.rate) v.s.playbackRate.setTargetAtTime(w.rate, t, .1); if (v.out.pan) v.out.pan.setTargetAtTime(w?.pan || 0, t, .1); if (v.lv < .0015 && !w) { v.idle = (v.idle || 0) + dt; if (v.idle > 3) { this.stop(v, .1); this.beds.delete(n); } } else v.idle = 0; }
    this.setAir(p.room.air?.() || p.room.name); this.lv = ease(this.lv ?? 0, this.muted ? 0 : this.vol * this.duck, 5, dt); this.master.gain.setTargetAtTime(this.lv, t, .03);
    const m = p.room.muffle?.() || 20000; this.all.frequency.setTargetAtTime(this.muffleTo ?? m, t, .08);
    this.humming(dt);
  }

  // somebody is always humming in the next room. They stop when you knock
  hush(s) { this.humHush = s; this.stop(this.humV, .12); this.humV = null; this.humNext = .4; }
  humming(dt) {
    const h = G.player.room.hum?.(); if (this.humHush > 0) { this.humHush -= dt; return; } if (this.humV && !this.humV.live) this.humV = null;
    if (!h || !h.gain) { if (this.humV) { this.stop(this.humV, .8); this.humV = null; } return; } if (this.humV) { this.humV.gain = h.gain; this.humV.room = h.room; this.humV.at = h.at; return; }
    this.humNext -= dt; if (this.humNext > 0) return; const n = 'hum' + (this.humI + 1); this.humV = this.play(n, { room: h.room, at: h.at, gain: h.gain, ref: h.ref || 2.0, lp: h.lp, rate: h.rate || 1, wet: h.wet ?? 1.2 }); this.humI = (this.humI + 1) % 4; this.humNext = this.humI === 0 ? 5.5 : .15 + Math.random() * .5;
  }

  note(midi, { vel = .5, detune = 0, when = 0, lp = 0, room = null, at = null, wet = 1, hold = 0 } = {}) {
    let bn = null, bd = 99; for (const n in PIANO) { const d = Math.abs(PIANO[n] - midi); if (d < bd) { bd = d; bn = n; } } return this.play(bn, { gain: vel, rate: 2 ** ((midi - PIANO[bn] + detune / 100) / 12), when, lp: lp || 1200 + vel * 5200, room, at, wet, pan: at ? null : clamp((midi - 60) / 40, -.6, .6), ref: 3 });
  }

  // ---------------------------------------------------------------- made on the spot
  scrub(name) {                       // a recording you can stop on one instant
    if (!this.canScrub || !this.buf[name]) return null; const b = this.buf[name], n = new AudioWorkletNode(this.c, 'scrub', { numberOfInputs: 0, outputChannelCount: [2] }); n.port.postMessage({ L: b.getChannelData(0), R: b.getChannelData(b.numberOfChannels > 1 ? 1 : 0) }); const g = this.c.createGain(); g.gain.value = 0; n.connect(g); g.connect(this.dry); const w = this.c.createGain(); w.gain.value = .5; g.connect(w); w.connect(this.send);
    return { set: (sec, vol, lp) => { n.port.postMessage({ p: sec }); g.gain.setTargetAtTime(vol, this.c.currentTime, .04); }, end: () => { g.gain.setTargetAtTime(0, this.c.currentTime, .1); setTimeout(() => { n.port.postMessage({ stop: 1 }); n.disconnect(); g.disconnect(); }, 600); } };
  }
  endless() {                          // a tone that falls for ever and never gets lower
    const c = this.c, o = [], g = c.createGain(); g.gain.value = 0; g.connect(this.dry); const w = c.createGain(); w.gain.value = .6; g.connect(w); w.connect(this.send); const N = 9;
    for (let i = 0; i < N; i++) { const a = c.createOscillator(), b = c.createOscillator(), v = c.createGain(); a.type = 'sine'; b.type = 'triangle'; const bv = c.createGain(); bv.gain.value = .22; a.connect(v); b.connect(bv); bv.connect(v); v.gain.value = 0; v.connect(g); a.start(); b.start(); o.push({ a, b, v }); }
    return { set: (ph, vol) => { const t = c.currentTime; o.forEach((q, i) => { const x = (((i + ph) % N) + N) % N; const f = 27.5 * 2 ** x; const e = Math.exp(-((x - 3.6) ** 2) / 4.2); const jump = q.x != null && Math.abs(q.x - x) > N / 2; q.x = x; const k = jump ? .001 : .05; q.a.frequency.setTargetAtTime(f, t, k); q.b.frequency.setTargetAtTime(f * 1.4983, t, k); q.v.gain.setTargetAtTime(jump ? 0 : e * .16, t, .05); }); g.gain.setTargetAtTime(vol, t, .15); }, end: () => { g.gain.setTargetAtTime(0, c.currentTime, .4); setTimeout(() => o.forEach((q) => { q.a.stop(); q.b.stop(); }), 2500); } };
  }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0);
