// What you're carrying, drawn over the world: the phone with Ed in it, the clipboard with what you could say, the roll of black tape,
// the sheet of gold stars.
import * as THREE from 'three';
import { RoomLight, surface } from './mats.js';
import { canvas, texture, lay, FONT, INK } from './words.js';
import { ease, clamp, lerp, smooth } from './player.js';
import { G } from './g.js';

const HALF = Math.PI / 180;
function slab(w, h, d, r, seg = 6) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: Math.min(.002, d * .3), bevelSize: Math.min(.002, d * .3), bevelSegments: 2, curveSegments: seg }); g.translate(0, 0, -d); return g; }
// something held: where it rests out of sight, where it's held up, and a little spring between
class Held {
  constructor(hands, up, down) { this.hands = hands; this.g = new THREE.Group(); this.up = up; this.down = down; this.k = 0; this.v = 0; this.want = 0; this.tw = 0; this.jolt = 0; hands.scene.add(this.g); this.g.visible = false; }
  tick(dt, sway) { this.v += ((this.want - this.k) * 150 - this.v * 19) * dt; this.k += this.v * dt; this.jolt = ease(this.jolt, 0, 9, dt); const k = this.k; this.g.visible = k > .004; if (!this.g.visible) return; const a = this.down, b = this.up; const q = (i) => lerp(a[i], b[i], k); this.g.position.set(q(0) + sway.x * .012 + Math.sin(G.time * 61) * this.jolt * .0022, q(1) + sway.y * .012 + sway.b * .004 + (this.over ? this.hands.said * .016 : 0), q(2)); this.g.rotation.set(q(3) * HALF, q(4) * HALF + sway.x * .05, q(5) * HALF + sway.x * .03, 'YXZ'); this.more?.(this.g, dt); }
}
export class Hands {
  constructor() {
    this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = true; this.cam = new THREE.PerspectiveCamera(38, 1.78, .01, 5); this.light = new RoomLight(1); this.sway = { x: 0, y: 0, b: 0 }; this.ly = 0; this.lp = 0; this.light.u.uFog.value.set(0, 0, 0, 0);
    this.tools = []; this.phone(); this.board(); this.roll(); this.sheet();
  }
  mat(o) { return surface(this.light, o); }
  phone() {
    const h = this.ph = new Held(this, [-.163, -.046, -.44, -7, 15, 3], [-.20, -.34, -.44, -40, 26, 12]); const body = new THREE.Mesh(slab(.0765, .158, .0085, .011), this.mat({ tint: [.018, .018, .02], rough: .32 })); h.g.add(body);
    const [c, g] = canvas(612, 1272, '#101012'); this.pc = c; this.pg = g; this.pt = texture(c); const m = this.mat({ map: this.pt, rough: .12, spec: .4, tint: [.02, .02, .02], code: { FSURF: 'alb*=1.; emit=mp.rgb*uScr;', FHEAD: 'uniform float uScr;' }, uniforms: { uScr: { value: 1 } } }); this.scr = m.uniforms.uScr; const sg = new THREE.PlaneGeometry(.0715, .1486); const s = new THREE.Mesh(sg, m); s.position.z = .0024; h.g.add(s);
  }
  board() {
    const h = this.cb = new Held(this, [.190, -.016, -.60, -7, -16, -2], [.25, -.46, -.60, -46, -26, -10]); const wood = new THREE.Mesh(slab(.232, .318, .0036, .008), this.mat({ tint: [.33, .20, .115], rough: .55 })); h.g.add(wood); const [c, g] = canvas(1000, 1336, '#f6f0e2'); this.bc = c; this.bg = g; this.bt = texture(c); const p = new THREE.Mesh(new THREE.PlaneGeometry(.212, .2832), this.mat({ map: this.bt, rough: .9 })); p.position.set(0, -.008, .0026); h.g.add(p); const p2 = new THREE.Mesh(new THREE.PlaneGeometry(.212, .2832), this.mat({ tint: [.78, .72, .60], rough: .9 })); p2.position.set(.0022, -.0105, .0022); p2.rotation.z = -.012; h.g.add(p2);
    const metal = this.mat({ tint: [.72, .66, .56], rough: .28, metal: 1 }); const clip = new THREE.Mesh(slab(.092, .026, .005, .004), metal); clip.position.set(0, .149, .008); h.g.add(clip); const bar = new THREE.Mesh(new THREE.CylinderGeometry(.0042, .0042, .08, 12), metal); bar.rotation.z = Math.PI / 2; bar.position.set(0, .160, .009); h.g.add(bar);
  }
  roll() { const h = this.tp = new Held(this, [.165, -.115, -.42, 14, -34, 8], [.20, -.36, -.42, 30, -60, 20]); const blk = this.mat({ tint: [.012, .011, .011], rough: .22 }), core = this.mat({ tint: [.50, .36, .21], rough: .9 }); const g1 = new THREE.LatheGeometry([[.021, -.0125], [.041, -.0125], [.0418, -.012], [.0418, .012], [.041, .0125], [.021, .0125]].map((p) => new THREE.Vector2(...p)), 48), g2 = new THREE.LatheGeometry([[.019, -.013], [.0212, -.013], [.0212, .013], [.019, .013], [.019, -.013]].map((p) => new THREE.Vector2(...p)), 40); for (const [g, m] of [[g1, blk], [g2, core]]) { g.rotateX(Math.PI / 2); const o = new THREE.Mesh(g, m); this.rollG ||= new THREE.Group(); this.rollG.add(o); } const tail = new THREE.Mesh(new THREE.PlaneGeometry(.05, .024), blk); tail.rotation.set(0, -Math.PI / 2, 0); tail.position.set(-.041, -.02, 0); tail.rotation.set(Math.PI / 2 * 0, Math.PI / 2, Math.PI / 2, 'YXZ'); this.rollG.add(tail); h.g.add(this.rollG); }
  sheet() {
    const h = this.st = new Held(this, [.10, -.085, -.38, -6, -18, 6], [.16, -.34, -.38, -30, -30, 10]); const [c, g] = canvas(512, 512, '#f8f4ea'); g.fillStyle = '#d9d2c0'; g.fillRect(0, 0, 512, 6); this.drawStars(g, 512); this.sc = c; this.sg = g; this.sT = texture(c); const o = new THREE.Mesh(new THREE.PlaneGeometry(.105, .105), this.mat({ map: this.sT, rough: .45, two: true })); h.g.add(o); this.left = 25;
  }
  drawStars(g, S, n = 25) { g.fillStyle = '#f8f4ea'; g.fillRect(0, 0, S, S); for (let i = 0; i < 25; i++) { const x = (i % 5 + .5) * S / 5, y = (Math.floor(i / 5) + .5) * S / 5; starPath(g, x, y, S * .078); if (i < n) { const q = g.createLinearGradient(x - 30, y - 30, x + 30, y + 30); q.addColorStop(0, '#ffe58a'); q.addColorStop(.5, '#e9b23a'); q.addColorStop(1, '#b97e15'); g.fillStyle = q; g.fill(); } else { g.strokeStyle = '#d8cfb8'; g.lineWidth = 2; g.stroke(); } } }
  // something else in your hand: build(group), where it is held up and where it rests (x y z, tilt turn roll). want = 1 brings it up
  tool(build, up, down) { const h = new Held(this, up, down); build(h.g, this); this.tools.push(h); return h; }
  star() { this.left--; if (this.left < 0) this.left = 24; this.drawStars(this.sg, 512, this.left); this.sT.needsUpdate = true; this.st.want = 1; this.st.v += 3; this.starT = 1.1; }
  tick(dt) {
    this.said = ease(this.said || 0, G.ui?.lines.length ? 1 : 0, 7, dt); this.cb.over = true; if (this.pp) this.pp.over = true; for (const h of this.tools) h.over = true;          // paper moves up, out of the way of what's being said
    const p = G.player, r = p.room; const dy = wrap(p.yaw - this.ly), dp = p.pitch - this.lp; this.ly = p.yaw; this.lp = p.pitch; this.sway.x = ease(this.sway.x, clamp(dy / Math.max(dt, .004) * .35, -1.6, 1.6), 9, dt); this.sway.y = ease(this.sway.y, clamp(-dp / Math.max(dt, .004) * .35, -1.6, 1.6), 9, dt); this.sway.b = Math.sin(p.phase * 2) * p.bob;
    if (this.starT > 0) { this.starT -= dt; if (this.starT <= 0) this.st.want = 0; } this.tp.want = (G.tape?.near || (this.coverUntil||0)>G.time) && this.st.want === 0 && !this.cb.want && !this.tools.some((h) => h.want) ? 1 : 0; this.rollG.rotation.z += (this.spin || 0) * dt; this.spin = ease(this.spin || 0, 0, 6, dt); for (const h of [this.ph, this.cb, this.tp, this.st, this.pp, ...this.tools]) h?.tick(dt, this.sway);
    if (r) { const a = this.light.u, b = r.light.u; a.uEnv.value = b.uEnv.value; a.uEnvP.value.copy(b.uEnvP.value); a.uEnvLo.value.copy(b.uEnvLo.value); a.uEnvHi.value.copy(b.uEnvHi.value); a.uEnvK.value = b.uEnvK.value * (r.handK ?? 1); a.uAmb.value = 1.1; const k = r.handLight || [.9, .72, .5]; a.uLP.value[0].set(-.25, .5, .15, .06); a.uLC.value[0].set(k[0], k[1], k[2]).multiplyScalar(r.handLamp ?? .55); }
  }
  get up() { return this.ph.k > .01 || this.cb.k > .01 || this.tp.k > .01 || this.st.k > .01 || (this.pp?.k || 0) > .01 || this.tools.some((h) => h.k > .01); }
  draw(gfx, aspect) { if (!this.up) return; this.cam.aspect = aspect; this.cam.fov = aspect > 1.6 ? 38 : 38 * 1.6 / Math.max(.8, aspect); this.cam.updateProjectionMatrix(); this.scene.updateMatrixWorld(); gfx.over(this.scene, this.cam); }
}
export function starPath(g, x, y, r, k = .47) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * k : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }
const wrap = (x) => { x = (x + Math.PI) % (2 * Math.PI); return (x < 0 ? x + 2 * Math.PI : x) - Math.PI; };

// ---------------------------------------------------------------- Ed
export class Phone {
  constructor(hands) { this.h = hands; this.msgs = []; this.q = []; this.show = 0; this.typing = 0; this.hints = []; this.hi = 0; this.on = true; this.draw(); }
  // Tap to ask. Holding it brings the screen closer without sending a question.
  startKey() {
    if(!this.on||this.hold||this.down!=null)return;
    this.down=performance.now();
    this.show=Math.max(this.show,.64);
  }
  endKey(cancel=false) {
    if(this.down==null&&!this.reading)return;
    const tap=!cancel&&this.down!=null&&!this.reading&&performance.now()-this.down<295;
    this.down=null;
    if(this.reading){
      this.reading=false; this.skip=0;
      this.show=Math.max(this.show,1.07);
      this.draw();
    }
    if(tap&&this.on)this.ask();
  }
  wheel(dir) {
    if(!this.reading)return;
    const n=clamp((this.skip||0)+dir,0,Math.max(0,this.msgs.length-1));
    if((dir>0&&!this.older)||n===(this.skip||0))return;
    this.skip=n;this.draw();
  }
  add(m) {
    if(this.reading&&this.skip>0)this.skip++;
    this.msgs.push(m);
    if(this.msgs.length>160)this.msgs.shift();
    this.skip=Math.min(this.skip||0,this.msgs.length-1);
  }
  consult(dt) {
    if(this.down!=null) {
      if(!this.on||G.writing||G.frozen||G.ended)this.endKey(true);
      else if(!this.reading&&performance.now()-this.down>=245){
        this.reading=true;this.skip=0;this.draw();
      }
    }
    const k=this.closeUp=ease(this.closeUp||0,this.reading?1:0,16,dt);
    if(!this.reading&&k<.001&&this.near===0)return;
    this.near=this.reading||k>=.001?k:0;
    const a=this.h.ph.up, home=[-.163,-.046,-.44,-7,15,3], near=[-.091,.004,-.275,-2,6,-1];
    for(let i=0;i<a.length;i++)a[i]=lerp(home[i],near[i],this.near);
  }
  // things Ed sends. gap: seconds after the one before
  text(...t) { return new Promise((r) => { t.flat().forEach((m, i, a) => this.q.push({ m, r: i === a.length - 1 ? r : null })); }); }
  me(t) { this.add({ me: true, t }); this.draw(); this.show = Math.max(this.show, 4); G.snd?.play('send', { gain: .35, bus: 'ui' }); }
  // what he'd say if you asked now, vaguest first
  hint(...h) { this.hints = h.flat(); this.hi = 0; this.draw(); }
  ask() { if (!this.on) return; if (this.busy) { this.show = Math.max(this.show, 3); return; }          // (busy: a conversation's going on that you'd only be interrupting)
    if (this.q.length || this.typing > 0) { this.later = true; this.show = 4; return; }          // (he's in the middle of something: he'll answer when he's done)
    if (this.show > .5 && this.asked && G.time - this.asked < 1.2) return; this.asked = G.time; if (!this.hints.length) { this.show = 4; return; } G.stats.asked++; this.me('?'); this.text(this.hints[Math.min(this.hi++, this.hints.length - 1)]); }
  clear() { this.endKey(true); this.q.length = 0; this.typing = this.gap = 0; this.lastPing=-10; this.later = this.busy = false; }
  tick(dt) {
    this.consult(dt);
    if (this.typing > 0) { this.typing -= dt; this.show = Math.max(this.show, .6); if (this.typing <= 0) { const { m, r } = this.q.shift(); this.add({ t: m }); if (G.gfx.h < 700) G.ui?.caption(m, Math.max(2.8, 1 + m.length * .06), 0, 'Ed');          // (drawn that small, the phone's hard to read)
      this.show = Math.max(3.2, 1.6 + m.length * .062); const burst=G.time-(this.lastPing ?? -10)<4.8; this.lastPing=G.time; this.h.ph.jolt = burst ? .48 : .86; G.snd?.play(burst?'nudge':'buzz', { gain: burst ? .28 : .40, bus: 'ui' }); this.draw(); r?.(); this.gap = Math.min(2.1, .55 + m.length * .028); } else if (Math.floor(this.typing * 3) !== this.dot) { this.dot = Math.floor(this.typing * 3); this.draw(); } }
    else if (this.gap > 0) this.gap -= dt; else if (this.later && !this.q.length) { this.later = false; this.ask(); } else if (this.q.length) { this.typing = Math.min(1.5, .45 + this.q[0].m.length * .016); this.draw(); }
    this.show -= dt * (G.player?.speed > 1.2 && this.show < 2.6 ? 2.2 : 1); this.h.ph.want = this.on && (this.show > 0 || this.hold || this.reading) ? 1 : 0;
  }
  draw() {
    const g = this.h.pg, W = 612, H = 1272; g.fillStyle = '#0c0c0e'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a1a1d'; g.fillRect(0, 0, W, 150); g.fillStyle = '#8b8b90'; g.font = `400 25px ${FONT.serif}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(this.clock || '9:41', 40, 34); g.textAlign = 'center'; g.fillStyle = '#f2eee6'; g.font = `600 40px ${FONT.serif}`; g.fillText('Ed Caul', W / 2, 92); g.fillStyle = '#77777c'; g.font = `400 24px ${FONT.serif}`; g.fillText('METR', W / 2, 128); g.fillStyle = '#2b2b2f'; g.fillRect(0, 149, W, 2);
    if (!this.plain && (this.reading || this.hints?.length && !this.busy)) { g.fillStyle = '#1d1d20'; g.beginPath(); g.roundRect(26, H - 66, W - 52, 48, 24); g.fill(); g.fillStyle = '#cacacf'; g.font = `400 32px ${FONT.serif}`; g.textAlign = 'left'; g.fillText(this.reading ? (this.skip ? this.skip+' newer · wheel down' : 'mouse wheel to scroll') : (G.keyQ || 'Q')+' to text · hold to read', 50, H - 41, 510); }
    let y = H - 84; const put = (t, me) => { g.font = `400 45px ${FONT.serif}`; const ws = t.split(' '), L = []; let l = ''; for (const w of ws) { const q = l ? l + ' ' + w : w; if (g.measureText(q).width > 448 && l) { L.push(l); l = w; } else l = q; } L.push(l); const w = Math.max(...L.map((q) => g.measureText(q).width)) + 56, h = L.length * 56 + 34; y -= h + 14; if (y < 154) return false; const x = me ? W - w - 26 : 26; g.fillStyle = me ? '#4a5a7a' : '#2c2c31'; g.beginPath(); g.roundRect(x, y, w, h, 30); g.fill(); g.fillStyle = '#f4f1ea'; g.textAlign = 'left'; L.forEach((q, i) => g.fillText(q, x + 28, y + 46 + i * 56)); return true; };
    if (!this.skip && this.typing > 0) { y -= 78; g.fillStyle = '#2c2c31'; g.beginPath(); g.roundRect(26, y, 128, 66, 33); g.fill(); for (let i = 0; i < 3; i++) { g.fillStyle = (this.dot || 0) % 3 === 2 - i ? '#f4f1ea' : '#77777c'; g.beginPath(); g.arc(60 + i * 30, y + 33, 8, 0, 7); g.fill(); } y -= 6; }
    for (let i = this.msgs.length - 1 - (this.skip||0); i >= 0; i--) if (!put(this.msgs[i].t, this.msgs[i].me)) break;
    this.older=y<154; g.fillStyle = '#1a1a1d'; g.fillRect(0, 0, W, 150); g.textAlign = 'left'; g.fillStyle = '#8b8b90'; g.font = `400 25px ${FONT.serif}`; g.fillText(this.clock || '9:41', 40, 34); g.textAlign = 'center'; g.fillStyle = '#f2eee6'; g.font = `600 40px ${FONT.serif}`; g.fillText('Ed Caul', W / 2, 88); g.fillStyle = '#77777c'; g.font = `400 24px ${FONT.serif}`; g.fillText('METR', W / 2, 126); this.h.pt.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- what you could say
export class Talk {
  constructor(hands) { this.h = hands; this.o = null; this.sel = -1; this.done = null; this.tick_ = 0; this.head = 'METR  ·  RECORD OF VISIT'; }
  get open() { return !!this.o; }
  // ask(['one', 'two', 'three'], { leave: () => far enough away }) -> which (0..), or -1 if you didn't say anything
  ask(lines, { leave = null, max = Infinity, dim = [], form = null } = {}) { this.close(-1); return new Promise((r) => { this.o = { lines, leave, r, t: G.time, max, dim, form }; this.sel = -1; this.done = null; this.draw(); this.h.cb.want = 1; G.snd?.play('paper', { gain: .35, bus: 'ui' }); }); }
  close(k = -1) { const o = this.o; if (!o) return; this.o = this.done = null; this.shut = G.time; this.h.cb.want = 0; o.r(k); }
  key(n) { const o = this.o; if (!o || G.time - o.t < .15) { if (this.done == null && G.time - (this.shut || -9) > .6) this.early = { n, t: G.time }; return false; }          // (pressed while he was still finishing: it counts as soon as the board's up)
    if (this.done != null || n < 0 || n >= o.lines.length) return false; this.done = n; this.tick_ = 0; if (o.form) o.form.choice=n; else { G.stats.talked++; G.stats.said.push(o.lines[n]); } G.snd?.play('pen', { gain: .5, bus: 'ui' }); return true; }
  wheel(d) { const o = this.o; if (!o) return; const n = o.lines.length; this.sel = ((this.sel < 0 ? (d > 0 ? -1 : n) : this.sel) + (d > 0 ? 1 : -1) + n) % n; this.draw(); }
  click() { if (this.o && this.sel >= 0) return this.key(this.sel); return false; }
  tick(dt) { const o = this.o; if (!o) return; if (this.early && this.done == null && G.time - o.t > .24) { const e = this.early; this.early = null; if (G.time - e.t < 1.7) this.key(e.n); } if (this.done != null) { if (!o.form || this.tick_<.18) { this.tick_+=dt; this.draw(); } if (!o.form && this.tick_ > .42) this.close(this.done); return; } if (o.leave?.() || G.time - o.t > o.max) this.close(-1); }
  draw() {
    const g = this.h.bg, W = 1000, H = 1336, o = this.o; if (!o) return; if(o.form){o.form.draw(g,o.form,this.done,this.sel,Math.min(1,this.tick_/.16));this.h.bt.needsUpdate=true;return} g.fillStyle = '#f6f0e2'; g.fillRect(0, 0, W, H); g.fillStyle = '#b9ab90'; g.font = `600 30px ${FONT.serif}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(this.head, W / 2, 150); g.fillRect(70, 178, W - 140, 3); const n = o.lines.length, top = 215, h = (H - top - 60) / Math.max(3, n);
    o.lines.forEach((t, i) => { const y = top + i * h, on = this.sel === i || this.done === i; if (on) { g.fillStyle = 'rgba(207,106,69,.16)'; g.beginPath(); g.roundRect(48, y + 10, W - 96, h - 20, 22); g.fill(); } g.fillStyle = on ? '#a8431f' : '#8a7a62'; g.font = `600 92px ${FONT.serif}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, 128, y + h / 2 + 4); g.strokeStyle = '#d8ccb2'; g.lineWidth = 2; g.beginPath(); g.moveTo(80, y + h); g.lineTo(W - 80, y + h); g.stroke(); lay(g, t, 210, y + 20, W - 290, h - 40, { font: FONT.serif, weight: 400, max: 70, min: 30, align: 'left', color: o.dim.includes(i) ? '#a89a80' : '#2a1b14', lead: 1.2 });
      if (this.done === i) { const k = Math.min(1, this.tick_ / .16); g.strokeStyle = '#26324d'; g.lineWidth = 13; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(84, y + h / 2 + 6); const a = Math.min(1, k * 3), b = Math.max(0, (k - .33) / .67); g.lineTo(84 + 34 * a, y + h / 2 + 6 + 40 * a); if (b > 0) g.lineTo(118 + 80 * b, y + h / 2 + 46 - 112 * b); g.stroke(); } }); this.h.bt.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- the black tape
export class Tape {
  constructor(hands) { this.h = hands; this.near = false; this.at = null; this.strips = new Map(); this.count = 0; }
  aim(room, eye, dir) { this.near = false; this.at = null; if (!G.has.tape || !room.signs) return null; for (const s of room.signs) { if (s.off || !s.group.visible) continue; const d = s.group.position.distanceTo(eye); if (d < s.reach + .8) { const h = s.hit(eye, dir); if (h) { this.near = true; if (h.word) { this.at = { s, q: h.word }; return this.at; } } } } return null; }
  use() { const a = this.at; if (!a) return false; const { s, q } = a; if (q.on) this.stick(s, q); else this.peel(s, q); return true; }
  stick(s, q, quiet = false) {
    if (q.strip) { q.strip.o.removeFromParent(); this.strips.delete(q); }          // (peeled and covered again before the first strip had gone)
    const f = s.face, w = (q.w + f.W * .045) / f.W * s.w, h = Math.min(s.h * .40, (q.h * 1.12) / f.H * s.h), m = this.m ||= new Map(); let mat = m.get(s.room); if (!mat) { mat = surface(s.room.light, { tint: [.011, .010, .010], rough: .20, spec: .6, code: { FSURF: '{ float a=sin(vUv.x*31.+vW.x*70.)*sin(vUv.y*9.+vW.y*50.); N=normalize(N+vec3(a*.035,cos(vUv.x*47.+vW.z*30.)*.03,0.)); rough+=.10*a; }' } }); m.set(s.room, mat); }
    const g = new THREE.PlaneGeometry(1, 1, 10, 1), p = g.attributes.position; for (const i of [0, 10, 11, 21]) p.setX(i, p.getX(i) + (Math.random() - .5) * .02 * (i % 11 === 0 ? 1 : 1)); g.translate(.5, 0, 0); const o = new THREE.Mesh(g, mat); o.scale.set(.01, h, 1); const c = [((q.x + q.w / 2) / f.W - .5) * s.w, (.5 - (q.y + q.h * .52) / f.H) * s.h]; o.rotation.z = (Math.random() - .5) * .055; o.position.set(c[0] - w / 2, c[1], .0035 + Math.random() * .001); s.group.add(o); o.updateMatrixWorld(true); q.strip = { o, w, k: quiet ? 1 : 0, dir: 1 }; o.scale.x = quiet ? w : .01; this.strips.set(q, q.strip); if (!quiet) { G.snd.play('tape', { at: s.group.position, gain: .8 }); this.h.spin = -22; G.stats.taped++; this.count++; } s.toggle(q);
  }
  peel(s, q) { if (!q.strip) return; q.strip.dir = -1; G.snd.play('peel', { at: s.group.position, gain: .7 }); s.toggle(q); }
  tick(dt) { for (const [q, t] of this.strips) { t.k = clamp(t.k + t.dir * dt / .17, 0, 1); t.o.scale.x = Math.max(.001, t.w * (t.k * t.k * (3 - 2 * t.k))); t.o.updateMatrixWorld(true); if (t.dir < 0 && t.k <= 0) { t.o.removeFromParent(); this.strips.delete(q); if (q.strip === t) q.strip = null; } else if (t.dir > 0 && t.k >= 1 && !t.set) { t.set = true; } } }
}

// a sheet of paper held up to read
Hands.prototype.read = function (draw, size = 1) { if (!this.pp) { this.pp = new Held(this, [-.075, .004, -.56, -6, 7, 1], [-.08, -.50, -.56, -60, 7, 4]); const [c, g] = canvas(1024, 1448, '#f6f0e2'); this.ppc = c; this.ppg = g; this.ppt = texture(c); this.pp.g.add(new THREE.Mesh(new THREE.PlaneGeometry(.21, .297), this.mat({ map: this.ppt, rough: .95, two: true }))); } this.pp.g.scale.setScalar(size); draw(this.ppg, 1024, 1448); this.ppt.needsUpdate = true; this.pp.want = 1; G.snd?.play('paper', { gain: .4, bus: 'ui' }); };
Hands.prototype.unread = function () { if (this.pp) this.pp.want = 0; };
