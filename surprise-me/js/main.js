// SURPRISE ME. One button: hold to squeeze the spring, let go to jump.
import * as THREE from 'three';
import { Gfx } from './gfx.js';
import { Room, ERAS } from './room.js';
import { Box, gate } from './box.js';
import { Jack, jackDoll, REST } from './jack.js';
import { CAST } from './cast.js';
import { Sound } from './audio.js';
import { TUNE, POP_AT, TUNE_LEN } from './tune.js';
import { Paper, Print } from './fx.js';
import { V, clamp, lerp, damp, smooth, deg } from './kit.js';
import { story } from './story.js';

const _a = V(), _b = V();

export class Game {
  constructor(canvas) {
    this.cv = canvas; const g = (this.gfx = new Gfx(canvas)); this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#000'); this.cam = new THREE.PerspectiveCamera(52, 1.6, 0.02, 60); this.scene.add(this.cam);
    this.room = new Room(this.scene, g.r); this.box = new Box(); this.scene.add(this.box.g); this.jack = new Jack(this.cam); this.scene.add(this.jack.g); this.paper = new Paper(this.scene); this.print = new Print(this.cam); this.dolls = {}; this.A = null;
    this.t = 0; this.scale = 1; this.stopT = 0; this.scripts = []; this.hold = false; this.was = false; this.mx = 0; this.my = 0; this.released = 0; this.pressed = 0;
    this.phase = 0; this.crank = 0; this.crankWant = 0; this.crankK = 16; this.silent = false; this.exp = 1; this.adapt = 1; this.focus = 2; this.flash = 0; this.zoom = 0; this.fade = 1; this.wantFade = 1; this.fadeK = 6; this.coil = 0; this.seamWant = 1; this.seamCol = new THREE.Color('#ffd9a0'); this.titleCam = null; this.bonks = 0; this.onBonk = null; this.onHand = null; this.face = null; this.closed = true; this.sway = 0; this.openK = 0; this.snaps = []; this.puppet = null;
    this.box.onLid = (k, v) => { const A = this.A; if (!A) return; if (k === 'fall') A.lid(clamp(v / 5)); else if (k === 'latch') A.latchHold(clamp(v / 6)); else A.lidStop(clamp(v / 14)); };
    this.box.onMarble = (k) => this.A && this.A.clink(clamp(k * 0.9));
  }
  doll(n) { let d = this.dolls[n]; if (!d) { d = this.dolls[n] = n === 'puppet' ? jackDoll() : CAST[n](); this.scene.add(d.g); } return d; }
  clearDolls() { for (const k in this.dolls) this.dolls[k].visible(false); }

  // ---- little scheduler: scripts are generators; yield seconds, or a condition, or nothing for one frame
  run(gen) { const s = { gen, w: 0, dead: false }; this.scripts.push(s); return s; }
  stepScripts(dt) {
    for (const s of this.scripts.slice()) { if (s.dead) continue; let b = dt, n = 0;
      while (n++ < 40) {
        if (typeof s.w === 'number') { if (s.w > b) { s.w -= b; break; } b -= s.w; s.w = null; } else if (typeof s.w === 'function') { if (!s.w(dt)) break; s.w = null; } else if (s.w === undefined) { s.w = null; if (n > 1) { s.w = undefined; break; } }
        const r = s.gen.next(dt); if (r.done) { s.dead = true; break; } s.w = r.value; if (s.w === undefined) break;
      } }
    this.scripts = this.scripts.filter((s) => !s.dead);
  }
  *tween(d, fn, e = (x) => x) { let t = 0; while (t < d) { const dt = yield; t += dt; fn(e(clamp(t / d))); } }

  // ---- the crank turns the drum, the drum plays the comb
  turn(dt) {
    this.crank = damp(this.crank, this.crankWant, this.crankK, dt); if (Math.abs(this.crank) < 0.01 && !this.crankWant) this.crank = 0; if (!this.crank) return;
    const p0 = this.phase; let p1 = p0 + this.crank * dt; if (this.gateAt !== undefined && p0 < this.gateAt && p1 >= this.gateAt) { p1 = this.gateAt; this.crank = this.crankWant = 0; }
    if (!this.silent && this.A) { const now = this.A.now(); for (const [t, m, v] of TUNE) if (t >= p0 && t < p1) { const q = now + (t - p0) / Math.max(0.01, this.crank); this.A.note(m, v, q); this.box.pluck(m, v); } const k0 = Math.floor(p0 * 2), k1 = Math.floor(p1 * 2); if (k1 > k0) this.A.tick(0.6 + 0.4 * Math.random(), now); }
    this.phase = p1; this.box.setPhase(p1);
  }

  bonk(k) {
    const b = this.box, j = this.jack; this.bonks++; this.lastBonk = k; if (b.latched) { b.lidHeld = false; b.lidV = Math.max(b.lidV, 1.2 + 4.2 * k); } j.shake = Math.min(1, j.shake + 0.35 + 0.5 * k); j.vpitch -= 0.9 * k; j.vroll += (Math.random() - 0.5) * 2.4 * k; b.knock(k); this.A && this.A.bonk(k); this.stopT = 0.022 * k; this.onBonk && this.onBonk(k);
  }

  step(dt) { // one tick of the world
    this.t += dt; const { box, jack, room, A } = this;
    this.pressed = this.hold && !this.was; this.released = 0; if (!this.hold && this.was) this.released = Math.max(0.001, this.coilC || 0); this.was = this.hold;
    this.stepScripts(dt); this.turn(dt);
    jack.mx = damp(jack.mx, this.mx, 20, dt); jack.my = damp(jack.my, this.my, 20, dt);
    if (this.puppetMode) { if (this.puppetStep) this.puppetStep(dt); } else {
      jack.step(dt, this.hold && !this.noHold, this); this.coilC = jack.c || this.coilC * 0.9;
      if (this.hold && !this.noHold && A) { const n = Math.floor(jack.c * 9.4); if (n > this.coil) { this.coil = n; A.coil(n - 1); } } else this.coil = 0;
      if (this.hold) this.coilC = jack.c;
      if (A) { const out = jack.mode === 'out' || jack.mode === 'launch'; A.spring((jack.y - jack.R) * 1.1, out ? (jack.mode === 'launch' ? 12 : jack.vy) : 0); if (out && jack.jing > 3.2) A.jingle(clamp((jack.jing - 3) / 7)); }
    }
    this.openK = clamp(box.lidA / deg(34)); const open = box.broken ? 1 : this.openK; jack.wantAim = this.aimForce ?? (box.lidA > 0.2 || box.broken ? 1 : 0);
    box.seamK = damp(box.seamK, this.seamWant, 3.2, dt); box.seam.lerp(this.seamCol, 1 - Math.exp(-dt * 3.2)); box.update(dt, this.t, open); if (A) { A.open(Math.max(open, this.airK || 0)); A.roll(box.rollSpeed); A.tickAmbience(); }
    room.update(dt); room.atticBeam.visible = open > 0.3; this.paper.update(dt, this.puppetMode ? null : jack.eye);
    if (this.face) { this.face.headPos(_a); jack.aim.set(_a.x * (this.aimX ?? 1), _a.y, _a.z); }
    if (!this.puppetMode) jack.view(dt, this.aimRate || 6);
    const eye = this.puppetMode ? this.cam.position : jack.eye; for (const k in this.dolls) { const d = this.dolls[k]; if (d.g.visible) { if (d.crank !== undefined) { box.knobPos(_b); d.hand(d.crank, [_b.x, _b.y - 0.1, _b.z - 0.07], [0.15, 0, 0], 'grip', 26); } d.update(dt, eye); } }
    // eyes: dazzled going out, blind going in
    this.exp = damp(this.exp, this.adapt, this.exp > this.adapt ? 6.5 : 1.9, dt); this.flash = damp(this.flash, 0, 9, dt); this.zoom = damp(this.zoom, 0, 7.5, dt); this.fade = damp(this.fade, this.wantFade, this.fadeK, dt);
    const L = this.gfx.look, out = this.puppetMode ? 1 : smooth(0.02, 0.5, open);
    let f = 0.6; if (this.puppetMode) f = this.focusAt || 3; else if (out > 0.3) { this.cam.getWorldDirection(_b); _a.copy(jack.aim).sub(eye); const D = _a.length(), ang = _a.normalize().angleTo(_b); const wall = (-8 - eye.z) / Math.min(-0.2, _b.z), tab = _b.y < -0.05 ? -eye.y / _b.y : 99; f = ang < 0.3 ? Math.max(0.45, D - 0.42) : clamp(Math.min(wall, tab), 0.8, 9); if (this.focusAt) f = this.focusAt; } else if (Math.abs(jack.lx) < 0.16 && jack.ly > -0.1 && jack.ly < 0.3 && jack.c < 0.4) f = 2.4;
    this.focus = 1 / damp(1 / this.focus, 1 / f, 8, dt); L.focus = this.focus; L.aperture = this.puppetMode ? (this.titleAp ?? 1.6) : lerp(0.12, this.ap ?? 2.0, out); L.exp = this.exp * (1 + clamp(box.lidA / deg(5)) * (1 - out) * 0.5); L.bloom = lerp(0.13, 0.075, out); L.vig = lerp(1.2, 0.72, out); L.flash.setScalar(this.flash); L.zoom = this.zoom; L.fade = this.fade;
    const E = room.era; if (E) { L.tint.set(lerp(1, E.tint[0], out), lerp(1, E.tint[1], out), lerp(1, E.tint[2], out)); L.sat = lerp(1, E.sat ?? 1, out); E.lift ? L.lift.set(E.lift[0] * out, E.lift[1] * out, E.lift[2] * out) : L.lift.set(0, 0, 0); }
  }
  tick(dt) { if (this.stopT > 0) { this.stopT -= dt; dt *= 0.06; } dt *= this.scale; const n = Math.max(1, Math.ceil(dt / 0.0125)); for (let i = 0; i < n; i++) this.step(dt / n); }
  render() {
    if (this.wantSnap) { // a proper portrait: from where you'd be if you ever held still
      const s = this.wantSnap; this.wantSnap = null; const c = (this.snapCam ||= new THREE.PerspectiveCamera(31, 1.6, 0.05, 60)), L = this.gfx.look, j = this.jack; c.aspect = this.cam.aspect; c.position.set(0, 2.35, 0);
      s.at ? _a.copy(s.at) : this.face ? this.face.headPos(_a) : _a.copy(j.aim); _a.y -= 0.1; c.lookAt(_a); c.updateProjectionMatrix(); c.updateMatrixWorld(true); const was = [j.g.visible, j.nose.visible, L.focus, L.aperture, L.exp, L.zoom, L.dust]; j.g.visible = j.nose.visible = false; L.focus = c.position.distanceTo(_a) - 0.42; L.aperture = 1.5; L.exp = 1; L.zoom = 0; L.dust = 0;
      this.gfx.render(this.scene, c, this.t); this.room.hang(s.i, this.gfx.snapshot(s.sepia || 0, 0.96), s.year); [j.g.visible, j.nose.visible, L.focus, L.aperture, L.exp, L.zoom, L.dust] = was;
    }
    this.gfx.render(this.scene, this.cam, this.t);
  }
  snap(i, year, sepia, at) { this.wantSnap = { i, year, sepia, at }; }
  resize() { const w = innerWidth, h = innerHeight; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.gfx.size(w, h, Math.min(devicePixelRatio || 1, 2)); }

  // ---- load everything behind the curtain so nothing hitches later
  *load() {
    const names = ['puppet', ...Object.keys(CAST)], eras = Object.keys(ERAS), total = names.length + eras.length + 1; let n = 0;
    for (const k of names) { this.doll(k).snap(); yield ++n / total; }
    for (const k of names) this.dolls[k].show(); for (const k in this.box.items) this.box.items[k].visible = true; this.box.shafts.visible = this.box.beam.visible = true;
    const w = this.gfx.w, h = this.gfx.h; for (const k of eras) { this.room.set(k); this.gfx.render(this.scene, this.cam, 0); yield ++n / total; }
    for (const k in this.box.items) this.box.items[k].visible = false; this.clearDolls(); yield 1;
  }
}

// ---------- start
// let the stars draw, but don't wait for a frame that isn't coming: an off-screen pane hardly gets any
const breathe = () => new Promise((r) => { let done = false; const ok = () => { if (!done) { done = true; r(); } }, c = new MessageChannel(), t = performance.now(); requestAnimationFrame(ok); c.port1.onmessage = () => { if (!done) performance.now() - t > 34 ? ok() : c.port2.postMessage(0); }; c.port2.postMessage(0); });
export async function boot() {
  const cv = document.getElementById('stage'), stars = document.getElementById('sky'), G = new Game(cv); window.G = G; G.resize();
  const N = stars.children.length; let last = performance.now();
  for (const p of G.load()) { const n = Math.ceil(p * N); for (let i = 0; i < n; i++) stars.children[i].classList.add('on'); if (performance.now() - last > 24) { await breathe(); last = performance.now(); } }
  const wake = () => { if (!G.A) { const C = window.AudioContext || window.webkitAudioContext; if (C) { const c = new C({ latencyHint: 'interactive' }); G.A = new Sound(c); G.A.master.gain.value = G.mute ? 0 : 0.9; if (G.room.id) G.A.ambience(G.room.id); } } else if (G.A.c.state === 'suspended') G.A.c.resume(); };
  const KEYS = { Space: 1, Enter: 1, ArrowDown: 1, KeyS: 1, KeyZ: 1 }; const down = () => { wake(); G.hold = true; }, up = () => { G.hold = false; };
  addEventListener('pointerdown', (e) => { if (e.button === 0) { down(); move(e); cv.setPointerCapture && e.target === cv && cv.setPointerCapture(e.pointerId); } }); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up); addEventListener('contextmenu', (e) => e.preventDefault());
  const move = (e) => { G.mx = clamp((e.clientX / innerWidth) * 2 - 1, -1, 1); G.my = clamp(1 - (e.clientY / innerHeight) * 2, -1, 1); }; addEventListener('pointermove', move);
  addEventListener('keydown', (e) => { if (KEYS[e.code]) { e.preventDefault(); if (!e.repeat) down(); } else if (e.code === 'KeyF' && !e.repeat) { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); } else if (e.code === 'KeyM' && !e.repeat) { G.mute = !G.mute; if (G.A) G.A.master.gain.setTargetAtTime(G.mute ? 0 : 0.9, G.A.c.currentTime, 0.02); } });
  addEventListener('keyup', (e) => { if (KEYS[e.code]) up(); }); addEventListener('resize', () => G.resize()); document.addEventListener('visibilitychange', () => { if (G.A) document.hidden ? G.A.c.suspend() : G.A.c.resume(); });
  G.run(story(G)); G.fade = 0; stars.classList.add('gone');
  let prev = performance.now(), slow = 0, fast = 0; const frame = (now) => { requestAnimationFrame(frame); const raw = (now - prev) / 1000; prev = now; if (raw > 0.5) return; const dt = Math.min(0.05, raw); G.tick(dt); G.render();
    // give up pixels before giving up smoothness
    if (raw > 1 / 48) { slow++; fast = 0; } else { fast++; if (fast > 30) slow = 0; } if (slow > 50 && G.gfx.quality > 0.5) { G.gfx.quality *= 0.84; slow = 0; G.resize(); } };
  requestAnimationFrame(frame);
}
if (!window.NOBOOT) boot();
