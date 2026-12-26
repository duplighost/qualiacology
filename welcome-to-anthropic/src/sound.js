// Everything you hear. Voices and noises sit where they come from; each room has its own echo; a hundred thousand keyboards are rain.
import * as THREE from 'three';
import { url } from './assets.js';
import { LINES } from './lines.js';
import { G } from './g.js';
import { clamp } from './player.js';

const LOOPS = new Set(['rain', 'rain_far', 'typing1', 'typing2', 'typing3', 'feet', 'feet_few', 'hum', 'escalator', 'train', 'lift', 'city_dawn', 'city_night', 'wind', 'air', 'bustle', 'murmur', 'murmur_far', 'confessing', 'whispers', 'hum_tiny', 'top_fan', 'm_lobby', 'm_lift', 'm_nave']);
const f3 = new THREE.Vector3(), u3 = new THREE.Vector3();
// where somebody's mouth is, for you: if he's on the other side of a doorway, that's through the doorway
const heard = (a, out) => { a.head(out); const r = a.cast?.room, here = G.player?.room; if (r && here && r !== here) { const d = here.portals.find((q) => q.open && q.to?.room === r); if (d) out.applyMatrix4(d.to.warp); } return out; };
export class Sound {
  constructor() {
    const C = window.AudioContext || window.webkitAudioContext; const c = this.c = new C({ latencyHint: 'interactive' }); this.buf = {}; this.want = {}; this.vo = {}; this.live = new Set(); this.loops = {}; this.vol = { all: 1, voice: 1, music: 1 };
    const lim = this.lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = .002; lim.release.value = .16; this.out = c.createGain(); this.out.gain.value = .82; this.out.connect(lim); lim.connect(c.destination);
    this.master = c.createGain(); this.master.connect(this.out); const bus = (g = 1) => { const n = c.createGain(); n.gain.value = g; n.connect(this.master); return n; }; this.bus = { sfx: bus(), voice: bus(.74), amb: bus(.9), music: bus(.8), ui: c.createGain() }; this.bus.ui.connect(this.out);
    // two echoes, so one can fade into the next as you change rooms
    this.rv = [0, 1].map(() => { const v = c.createConvolver(), g = c.createGain(); g.gain.value = 0; v.connect(g); g.connect(this.master); return { v, g }; }); this.ri = 0; this.send = c.createGain(); this.send.gain.value = 1; this.voiceSend = c.createGain(); this.voiceSend.connect(this.send); for (const r of this.rv) this.send.connect(r.v); this.irs = {}; this.duck = 1;
  }
  resume() { if (this.c.state !== 'running') this.c.resume(); }
  async load(names, voices = []) { await Promise.all([...names.map((n) => this.get(n)), ...voices.map((n) => this.get('vo/' + n))]); }
  // assets/snd/<name>.mp3, or a line. Kept once fetched
  get(n) { return (this.want[n] ||= (async () => { const r = await fetch(url((n.startsWith('vo/') ? n : 'snd/' + n) + '.mp3')); if (!r.ok) throw new Error(n + ' ' + r.status); const b = await this.c.decodeAudioData(await r.arrayBuffer()); return (this.buf[n] = LOOPS.has(n) ? this.seam(b) : b); })().catch((e) => { console.warn('sound', n, e.message); delete this.want[n]; return null; })); }
  // mp3s come with a little silence at each end: take it off, and fold the end into the beginning
  seam(b, x = .14) { const sr = b.sampleRate, d = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i)); let i0 = 0, i1 = b.length - 1; const q = (i) => d.some((c) => Math.abs(c[i]) > 2e-4); while (i0 < i1 && !q(i0)) i0++; while (i1 > i0 && !q(i1)) i1--; const n = i1 - i0 + 1, f = Math.min(Math.floor(x * sr), n >> 2), o = this.c.createBuffer(d.length, n - f, sr); d.forEach((c, k) => { const w = o.getChannelData(k); w.set(c.subarray(i0, i0 + n - f)); for (let i = 0; i < f; i++) { const t = i / f * Math.PI / 2; w[i] = w[i] * Math.sin(t) + c[i0 + n - f + i] * Math.cos(t); } }); return o; }
  // bring everything into the browser's own cache, a few at a time, so nothing has to come from far away later
  async warm() { let L = []; try { L = await (await fetch(url('snd/list.json'))).json(); } catch { /* it'll come when it's wanted */ } const q = [...L.map((n) => 'snd/' + n), ...Object.keys(this.vo).map((n) => 'vo/' + n)]; await Promise.all([0, 1, 2].map(async () => { while (q.length) { const n = q.shift(); if (this.want[n.replace(/^snd\//, '')]) continue; try { await (await fetch(url(n + '.mp3'), { priority: 'low' })).arrayBuffer(); } catch { /* later, then */ } } })); }
  async index() { this.vo = await (await fetch(url('vo/vo.json'))).json(); }
  // a room's echo: how long, how bright, how soon it starts, how loud
  room({ time = .5, bright = 4000, pre = .006, wet = .16 } = {}, fade = .8) {
    const k = [time, bright, pre].join(); if (!this.irs[k]) { const sr = this.c.sampleRate, n = Math.max(64, Math.floor(sr * (time * 1.25 + pre))), b = this.c.createBuffer(2, n, sr); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; const s0 = Math.floor(pre * sr); for (let i = s0; i < n; i++) { const t = (i - s0) / sr, e = Math.exp(-6.9 * t / time); const cut = Math.exp(-2 * Math.PI * bright * (.25 + .75 * Math.exp(-3 * t / time)) / sr); lp = lp * cut + (Math.random() * 2 - 1) * (1 - cut); d[i] = lp * e * (t < .012 ? t / .012 : 1); } for (let j = 0; j < 7; j++) { const at = s0 + Math.floor(sr * (.004 + Math.random() * Math.min(.05, time * .12))); if (at < n) d[at] += (Math.random() * 2 - 1) * .5; } } this.irs[k] = b; }
    if (this.rkey === k) { this.rv[this.ri].g.gain.setTargetAtTime(wet, this.c.currentTime, fade / 3); return; } this.rkey = k; const t = this.c.currentTime; this.rv[this.ri].g.gain.setTargetAtTime(0, t, fade / 3); this.ri ^= 1; const r = this.rv[this.ri]; r.v.buffer = this.irs[k]; r.g.gain.setTargetAtTime(wet, t, fade / 3);
  }
  panner(at, { ref = 1.6, roll = 1.1, max = 90 } = {}) { const p = this.c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = roll; p.maxDistance = max; this.set(p, at); return p; }
  set(p, at) { if (p.positionX) { p.positionX.value = at.x; p.positionY.value = at.y; p.positionZ.value = at.z; } else p.setPosition(at.x, at.y, at.z); }
  // a noise. at: where (or nothing: in your head). Returns something you can stop, move and turn down
  play(name, { at = null, gain = 1, rate = 1, bus = 'sfx', loop = false, wet = 1, when = 0, ref, roll, fade = 0, offset = 0, lp = 0 } = {}, handle) {
    const b = this.buf[name], h = handle || { over: false, name, stop() { this.dead = this.over = true; } };
    if (!b) {
      // A loop can move or change level before its first sample arrives. Keep the same handle.
      const t0 = performance.now(), version = this.take;
      h.to = (v) => { gain=v; }; h.move = (v) => { at=v; }; h.speed = (v) => { rate=v; };
      this.get(name).then((q) => {
        if (q && !h.dead && this.take === version && (loop || bus === 'music' || performance.now() - t0 < 350))
          this.play(name, { at, gain, rate, bus, loop, wet, when, ref, roll, fade, offset, lp }, h);
        else h.over = true;
      });
      return h;
    }
    const c = this.c, t = c.currentTime + when, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = loop; s.playbackRate.value = rate; g.gain.value = fade ? 0 : gain; if (fade) g.gain.setTargetAtTime(gain, t, fade / 3); let n = s; if (lp) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; n.connect(q); n = q; h.lp = q; } n.connect(g); let o = g; if (at) { const p = this.panner(at, { ref, roll }); g.connect(p); o = p; h.p = p; } o.connect(this.bus[bus] || this.bus.sfx); if (wet && bus !== 'ui' && bus !== 'music') { const w = c.createGain(); w.gain.value = wet; o.connect(w); w.connect(bus === 'voice' ? this.voiceSend : this.send); h.w = w; }
    s.start(t, loop ? Math.random() * b.duration : offset); (this.hot ||= new Set()).add(h); s.onended = () => { h.over = true; this.hot.delete(h); try { o.disconnect(); h.w?.disconnect(); } catch { /* gone already */ } }; h.g = g; h.s = s; h.dur = b.duration / rate; h.t0 = t;
    h.stop = (f = .08) => { const T = c.currentTime; g.gain.cancelScheduledValues(T); g.gain.setTargetAtTime(0, T, f / 3); try { s.stop(T + f * 1.6); } catch { /* it had finished */ } }; h.to = (v, f = .3) => g.gain.setTargetAtTime(v, c.currentTime, f / 3); h.move = (q) => h.p && this.set(h.p, q); h.speed = (r, f = .1) => s.playbackRate.setTargetAtTime(r, c.currentTime, f / 3); return h;
  }
  // a loop with a name: asking again changes it instead of starting another
  loop(key, name, o = {}) { const was = this.loops[key]; if (was && was.name === name && !was.over) { if (o.gain != null) was.to?.(o.gain, o.fade || .8); if (o.at) was.move?.(o.at); return was; } was?.stop?.(o.fade || .8); return (this.loops[key] = this.play(name, { bus: 'amb', wet: 0, fade: .8, ...o, loop: true })); }
  unloop(key, f = .8) { this.loops[key]?.stop?.(f); delete this.loops[key]; }
  // somebody says something. from: an actor (follows him), or at: a place. The caption goes up by itself
  say(id, { from = null, at = null, gain = 1, rate = 1, caption = true, near = 26, wet = 1, ref = 2.2, roll = 1, head = false, text = null } = {}) {
    const L = LINES[id]; if (!L) { console.error('no line', id); return { done: Promise.resolve(), over: true, amp: () => 0, dur: 0 }; } const info = this.vo[id], dur = (info ? info[0] : Math.max(.9, L[0].length / 14)) / rate, env = info ? info[1] : null;
    const q = { id, over: false, dur, t: 0 }; let ok; q.done = new Promise((r) => { ok = r; }); q.end = () => { if (q.over) return; q.over = true; if (q.cap) q.cap.t = 0; this.live.delete(q); q.h?.stop?.(.05); ok(); }; q.tick = (dt) => { if (q.wait > 0) { q.wait -= dt; if(q.cap)q.cap.t+=dt; return; } q.t += dt; if (from) q.h?.move?.(heard(from, f3)); if (q.t >= dur + .06) { q.over = true; this.live.delete(q); ok(); } };
    q.amp = () => { if (!env) return q.over ? 0 : .5 + .5 * Math.sin(q.t * 21) * Math.sin(q.t * 7.3); const x = q.t * rate * 30; const i = Math.floor(x), a = +(env[i] || 0), b = +(env[i + 1] || 0); return (a + (b - a) * (x - i)) / 9; };
    const p = from ? heard(from, new THREE.Vector3()) : at; const start = () => { if (q.over) return; q.h = this.play('vo/' + id, { at: head ? null : p, gain, rate, bus: 'voice', ref, roll, wet, offset: Math.min(q.t, Math.max(0, dur - .05)) }); }; if (info) { if (this.buf['vo/' + id]) start(); else { q.wait = 1.4; this.get('vo/' + id).then((b) => { if (b && q.t < dur * .6) start(); q.wait = 0; }); } }
    this.live.add(q); if (caption && G.ui) { const d = p && !head && G.player ? p.distanceTo(G.player.eye) : 0; if (d < near) G.ui.spoken(q, text || L[0], dur + .5, d); } return q;
  }
  // everything, at once
  cut() { this.take = (this.take || 0)+1; for (const h of [...(this.hot || [])]) h.stop?.(.02); for (const k in this.loops) this.unloop(k, .02); for (const q of [...this.live]) q.end(); this.duckNow = 0; this.master.gain.value = 0; }
  hush() { for (const q of [...this.live]) q.end(); }
  step(what, { gain = .5, rate = 1 } = {}) {
    const last = this.lastShoe ?? 0;
    const i = this.lastShoe = (last + 1 + Math.floor(Math.random() * 3)) % 4;
    const n = 'step_' + what + (i+1);
    this.play(this.buf[n] ? n : 'step_stone1', { gain, rate: rate * (.955 + Math.random() * .09), wet: .42 });
  }
  tick(dt) {
    const p = G.player; if (!p) return; const l = this.c.listener, e = p.eye; f3.set(0, 0, -1).applyQuaternion(p.q); u3.set(0, 1, 0).applyQuaternion(p.q); if (l.positionX) { const t = this.c.currentTime; const s = (a, v) => a.setTargetAtTime(v, t, .02); s(l.positionX, e.x); s(l.positionY, e.y); s(l.positionZ, e.z); s(l.forwardX, f3.x); s(l.forwardY, f3.y); s(l.forwardZ, f3.z); s(l.upX, u3.x); s(l.upY, u3.y); s(l.upZ, u3.z); } else { l.setPosition(e.x, e.y, e.z); l.setOrientation(f3.x, f3.y, f3.z, u3.x, u3.y, u3.z); }
    for (const q of [...this.live]) q.tick(dt); this.duckNow = this.duckNow ?? 1; this.duckNow += (this.duck - this.duckNow) * Math.min(1, dt * 5); this.master.gain.value = clamp(this.duckNow * this.vol.all, 0, 1); // Make a little space for words even with the phone and hundreds of feet in motion.
    const talking=this.live.size && this.vol.voice>0;
    const bed=this.bed=(this.bed ?? 1)+((talking ? .71 : 1)-(this.bed ?? 1))*(1-Math.exp(-dt*(talking?14:2.6)));
    this.bus.amb.gain.value=.9*bed;
    this.bus.voice.gain.value=.74*this.vol.voice;
    this.voiceSend.gain.value=this.vol.voice;
    this.bus.music.gain.value = .8 * this.vol.music * (.54 + .46*bed); this.bus.ui.gain.value = this.vol.all;
  }
  hold(on) { if (on) this.c.suspend(); else this.c.resume(); }
}
