// The page over the picture: a title, two ways in, a menu, a dot.
import { strokes, write } from './hand.js';
import { G } from './g.js';
import { progress } from './assets.js';

const $ = (s) => document.querySelector(s); const KEY = 'let-yourself-in';
export class UI {
  constructor() {
    this.up = true; this.paused = false; this.fadeTo = 1; this.dot = $('#dot'); this.S = strokes('let yourself in', 3); const c = this.c = $('#words'), size = () => { const r = devicePixelRatio || 1; c.width = innerWidth * r; c.height = innerHeight * r; this.draw(); }; addEventListener('resize', size); this.part = 0; this.mode = null; size();
    const s = this.set = { sens: 1, inv: false, fov: 74, vol: 1, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; const put = () => { G.ctl.sens = s.sens; G.ctl.inv = s.inv ? -1 : 1; G.player.fov = s.fov; G.snd.vol = s.vol; localStorage.setItem(KEY, JSON.stringify(s)); }; for (const [id, k] of [['sens', 'sens'], ['fov', 'fov'], ['vol', 'vol']]) { const e = $('#' + id); e.value = s[k]; e.oninput = () => { s[k] = Number(e.value); put(); }; } const i = $('#inv'); i.checked = s.inv; i.onchange = () => { s.inv = i.checked; put(); }; put();
    $('#walk').onclick = () => this.go(false); $('#show').onclick = () => this.go(true); $('#on').onclick = () => this.resume(); $('#swap').onclick = () => { const T = G.tour; if (T.on) T.stop(); else T.start(); this.resume(); }; $('#again').onclick = async () => { G.tour.stop(); await G.reset(); this.close(); this.title(); }; for (const b of document.querySelectorAll('.full')) b.onclick = () => this.full();
    G.ctl.onLock = (l) => { if (!l && !this.up && !G.tour.on) this.pause(); }; $('#view').addEventListener('click', () => { G.snd?.wake(); if (!this.up && !G.tour.on) G.ctl.lock(); });
    G.ctl.onKey = (k, e) => { if (k === 'KeyM') { G.snd.muted = !G.snd.muted; this.say(G.snd.muted ? 'Sound off' : 'Sound on'); } if (k === 'KeyF' && !e.ctrlKey) this.full(); if (this.up) return; if (k === 'Escape' || k === 'KeyP') { if (this.paused) this.resume(); else if (G.tour.on || k === 'KeyP') { document.exitPointerLock?.(); this.pause(); } return; } if (this.paused) return;
      if (k === 'KeyT') { if (G.tour.on) { G.tour.stop(); this.lockSoon(); } else { G.tour.start(); this.say('Watching. Press W, A, S or D to walk yourself'); } } else if (G.tour.on && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) { G.tour.stop(); this.lockSoon(); } };
    document.addEventListener('visibilitychange', () => { if (document.hidden && !this.up && !DEV) { this.pause(); } }); const DEV = new URLSearchParams(location.search).has('dev');
  }
  lockSoon() { G.ctl.lock(); setTimeout(() => { if (!G.ctl.locked && !this.paused && !this.up) this.say('Click to look around'); }, 250); }
  full() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); }
  hide() { this.up = false; G.fade = 0; this.fadeTo = 0; this.cls('play'); }
  // the name goes up straight away, on black, while the yard is fetched
  first() { this.mode = 'title'; this.part = 0; this.alpha = 1; this.wait = true; let was = performance.now(); const go = (t) => { if (!this.wait) return; this.part += Math.min(.05, (t - was) / 1000) / 2.2; was = t; if (this.part < 1.1) this.draw(); const p = $('#bar'); p.style.transform = `scaleX(${Math.min(1, progress.got / Math.max(40, progress.want))})`; requestAnimationFrame(go); }; requestAnimationFrame(go); }
  title() { if (!this.wait) this.part = 0; this.wait = false; this.up = true; this.mode = 'title'; this.fadeTo = 0; this.cls('title'); document.exitPointerLock?.(); }
  cls(c) { document.body.className = c + (G.all ? ' all' : ''); }
  loaded() { document.body.classList.add('all'); }
  go(tour) { G.snd.wake(); this.up = false; this.mode = 'out'; this.cls('play'); if (tour) { G.tour.start(); this.say('Press W, A, S or D to walk yourself'); } else this.lockSoon(); }
  pause() { if (this.paused || this.up) return; this.paused = true; this.cls('pause'); $('#swap').textContent = G.tour.on ? 'Walk around it yourself' : 'Get shown around'; }
  close() { this.paused = false; this.cls('play'); }
  resume() { this.close(); if (!G.tour.on) this.lockSoon(); }
  say(t) { const e = $('#say'); e.textContent = t; e.classList.add('on'); clearTimeout(this.st); this.st = setTimeout(() => e.classList.remove('on'), 3800); }
  write() { this.mode = 'end'; this.part = 0; }                         // the last thing in it, in the same hand as the first
  draw() {
    const x = this.c.getContext('2d'), W = this.c.width, H = this.c.height; x.clearRect(0, 0, W, H); if (!this.mode) return; const end = this.mode === 'end', k = (end ? Math.min(W * .30, H * .62) : Math.min(W * .40, H * .72)) / this.S.width; x.globalAlpha = this.alpha ?? 1; if (!end) { x.shadowColor = 'rgba(0,0,0,.65)'; x.shadowBlur = k * .35; } write(x, this.S, W / 2 - this.S.width * k / 2, end ? H * .52 : H * .245, k, { part: this.part, color: '#f3ead6', width: .105 }); x.shadowBlur = 0; x.globalAlpha = 1;
  }
  tick(dt, thing) {
    G.fade = Math.abs((G.fade ?? 1) - this.fadeTo) < .004 ? this.fadeTo : (G.fade ?? 1) + (this.fadeTo - (G.fade ?? 1)) * (1 - Math.exp(-dt * 1.6)); const m = this.mode; if (m === 'title' || m === 'end') { this.alpha = m === 'end' && this.part >= 3.2 ? Math.max(0, this.alpha - dt * .8) : 1; this.part += dt / (m === 'end' ? 2.6 : 2.2); if (this.part < 1.05 || (m === 'end' && this.part >= 3.2)) this.draw(); if (m === 'end' && this.alpha <= 0) { this.mode = null; this.draw(); } } else if (m === 'out') { this.alpha = Math.max(0, (this.alpha ?? 1) - dt * 1.3); this.draw(); if (this.alpha <= 0) { this.mode = null; this.draw(); } }
    this.dot.className = G.ending ? 'off' : thing ? 'on' : ''; const p = $('#bar'); if (p) p.style.transform = `scaleX(${Math.min(1, progress.got / Math.max(1, progress.want))})`;
  }
}
