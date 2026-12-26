// The Golden Gate Bridge, made of whoever was about. Everybody in it has somewhere to come from, somewhere to be, and a moment to get there.
import * as THREE from 'three';
import { Herd, Crowd } from '../crowd.js';
import { clip } from '../clips.js';
import { clamp, lerp, smooth } from '../player.js';
import { G } from '../g.js';

const HP = Math.PI / 2;
export class Span {
  // from, to: the two mouths, [x, y, z]
  constructor(room, a, b, { floor = -3.6 } = {}) {
    this.room = room; this.a = new THREE.Vector3(...a); this.b = new THREE.Vector3(...b); this.floor = floor; const d = this.b.clone().sub(this.a); this.L = Math.hypot(d.x, d.z); this.dx = d.x / this.L; this.dz = d.z / this.L; this.y0 = a[1]; this.CAMBER = 1.5; this.TOW = [.235, .765]; this.TOP = 17; this.HW = 1.12; this.on = false; this.t = 0; this.plan(); this.done = false;
  }
  deck(s) { return this.y0 + this.CAMBER * Math.sin(Math.PI * clamp(s / this.L, 0, 1)); }
  // s along, w across (to the right), y
  pt(s, w, y, o) { o[0] = this.a.x + this.dx * s - this.dz * w; o[1] = y; o[2] = this.a.z + this.dz * s + this.dx * w; return o; }
  cable(s) { const [p, q] = this.TOW.map((k) => k * this.L), top = this.y0 + this.TOP, low = this.y0 + this.CAMBER + 2.3; if (s < p) { const k = s / p, e = this.y0 + 4.2; return e + (top - e) * (k * k * .35 + k * .65); } if (s > q) return this.cable(this.L - s); const k = (s - (p + q) / 2) / ((q - p) / 2); return low + (top - low) * k * k; }
  plan() {
    const M = this.M = [], L = this.L, yaw = Math.atan2(this.dx, this.dz), R = (() => { let s = 11; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })(); this.yaw = yaw; const T = this.TOW.map((k) => k * L);
    // the deck: head to one side, head to the other
    const np = this.np = Math.round(L / .305); for (let i = 0; i < np; i++) { const s = (i + .5) / np * L, k = i % 2 ? 1 : -1, t1 = 1.2 + s / 9.2 + R() * .2; const kev = i === Math.round((L - 59.4) / L * np - .5); M.push({ k: 'deck', kev, s, w: -k * .56, y: this.deck(s) - (kev ? .33 : .155), yaw: yaw + k * HP, tilt: -HP, t1, t0: t1 - (s + 5.5) / 10.5, c: kev ? 'kevin' : R() < .45 ? 'dive' : 'dive2', j: (R() - .5) * .7 }); }
    // a girder down each side of it
    const nb = Math.round(L / 1.02); for (const w of [-.80, .80]) for (let i = 0; i < nb; i++) { const s = i / nb * L, t1 = 1.7 + s / 9.2 + R() * .3; M.push({ k: 'deck', s, w, y: this.deck(s) - .33, yaw: yaw + Math.PI, tilt: -HP + Math.atan(this.CAMBER * Math.PI / L * Math.cos(Math.PI * s / L)), t1, t0: t1 - (s + 6) / 10.5, c: R() < .5 ? 'dive' : 'dive2', j: w * .6 }); }
    // two towers, standing on each other's heads from the floor
    for (const s of T) for (const w of [-this.HW - .22, this.HW + .22]) for (const [a, b] of [[-.2, -.17], [.2, -.17], [-.2, .17], [.2, .17]]) { const h = this.y0 + this.TOP - this.floor, n = Math.round(h / .955); for (let i = 0; i < n; i++) { const t1 = .4 + i * .098 + R() * .1, out = (w > 0 ? 1 : -1); M.push({ k: 'tower', s: s + a, w: w + b, y: this.floor + i * h / n, yaw: yaw + (a < 0 ? Math.PI : 0) + (R() - .5) * .25, tilt: 0, t1, t0: t1 - i * h / n / 13 - .5, c: 'link', side: a < 0 ? -.42 : .42, look: .9 }); } }
    // hand in hand between the legs
    for (const s of T) for (const dy of [3.4, 7.2, 11, 14.4, 16.6]) for (let i = -1; i <= 1; i++) for (const e of [-.18, .18]) M.push({ k: 'pop', s: s + e, w: i * .74, y: this.y0 + dy, yaw: yaw + (e < 0 ? Math.PI : 0), tilt: 0, t1: 8.8 + dy * .05 + R() * .2, c: 'chain', from: [s + e, i > 0 ? this.HW : -this.HW, this.y0 + dy], look: 1 });
    // the big cables: each has hold of the next one's feet
    for (const w of [-this.HW - .1, this.HW + .1]) for (const off of [-.14, .14]) { let s = 0; while (s < L) { const y = this.cable(s), y2 = this.cable(s + .2), sl = Math.atan2(y2 - y, .2), near = Math.min(Math.abs(s - T[0]), Math.abs(s - T[1])), up = sl > 0, t1 = 9.2 + near * .085 + R() * .2, seg = 1.14 * Math.cos(sl); M.push({ k: 'cable', s: up ? s : s + seg, w: w + off, y: (up ? y : this.cable(s + seg)) - .15, yaw: up ? yaw : yaw + Math.PI, tilt: HP - Math.abs(sl), t1, t0: t1 - near * .075 - .3, c: 'link', tow: Math.abs(s - T[0]) < Math.abs(s - T[1]) ? T[0] : T[1] }); s += seg; } }
    // and the ones that hang from them
    for (const w of [-this.HW, this.HW]) for (let s = 2.2; s < L - 1; s += 2.05) { if (Math.min(Math.abs(s - T[0]), Math.abs(s - T[1])) < 1.2) continue; const top = this.cable(s) - .25, bot = this.deck(s) - .12, n = Math.max(1, Math.round((top - bot) / 1.02)), p = (top - bot) / n, near = Math.min(Math.abs(s - T[0]), Math.abs(s - T[1])); for (let i = 0; i < n; i++) { const t1 = 10.6 + near * .085 + i * .09 + R() * .1; M.push({ k: 'hang', s, w, y: top - (i + 1) * p, yaw: yaw + (w > 0 ? 1 : -1) * -HP + (R() - .5) * .5, tilt: 0, t1, t0: t1 - i * p / 9 - .15, c: 'link', top, look: 1 }); } }
    this.n = M.length; this.end = Math.max(...M.map((m) => m.t1)) + .5;
    const h = this.h = new Herd(this.n); for (const m of M) h.add(0, 0, 0, 0, m.c, { scale: 1, look: m.look || 0, delay: 0, wear: m.kev ? 7 : R() < .1 ? 1 + Math.floor(R() * 7) : 0 }); const R2 = this.room;
    this.c = new Crowd(h, R2.light, { live: true, crush: .15, D: [3.6, 8.5, 27, 400], code: R2.crowdCode, defines: { ...R2.crowdDefines, TILT: 1, DIP: 1 }, uniforms: { ...R2.crowdUniforms, uDip: { value: .055 } }, wears: [1, 2, 3, 4, 5, 6, 7] }); this.c.on = false; R2.scene.add(this.c.group); R2.crowds.push(this.c);
  }
  // t seconds after somebody said yes
  pose(t) {
    const a = this.h.a, o = [0, 0, 0], run = clip.run, cl = clip.climb, trot = clip.trot; let left = 0;
    for (let i = 0; i < this.n; i++) {
      const m = this.M[i], k = i * 16; let s = m.s, w = m.w, y = m.y, yaw = m.yaw, tilt = m.tilt, c = clip[m.c], sp = c.speed, sc = 1; if (t < m.t1 && !(m.set && t >= m.t1)) {
        left++; const q = m.t1 - t;
        if (m.k === 'deck') { if (t < m.t0) sc = 0; else if (q < .30) { const e = 1 - q / .30, ee = e * e * (3 - 2 * e); tilt = m.tilt * ee; w = lerp(m.j, m.w, ee); y = lerp(this.deck(s), m.y, ee) + .42 * Math.sin(Math.PI * e); yaw = this.yaw + Math.atan2(Math.sin(m.yaw - this.yaw), Math.cos(m.yaw - this.yaw)) * ee; } else { s = m.s - (q - .30) * 10.5; w = m.j; y = s < 0 ? this.y0 : this.deck(s); yaw = this.yaw; tilt = 0; c = run; sp = c.speed * 1.5; if (s < -6) sc = 0; } }
        else if (m.k === 'tower') { if (t < m.t0) sc = 0; else { const up = m.y - this.floor, tt = q * 13; if (tt < up) { y = m.y - tt; s += m.side * Math.min(1, q * 6); yaw = this.yaw + (m.side < 0 ? 0 : Math.PI); c = cl; sp = c.speed * 2.6; } else { const g = Math.min(8, (tt - up) * .8); y = this.floor; s += m.side + (m.side < 0 ? -g : g); yaw = this.yaw + (m.side < 0 ? 0 : Math.PI); c = run; sp = c.speed * 1.6; } } }
        else if (m.k === 'cable') { if (t < m.t0) sc = 0; else { const e = clamp(1 - q / (m.t1 - m.t0), 0, 1); s = lerp(m.tow, m.s, e); y = this.cable(s) + .10 * (1 - e); c = cl; sp = c.speed * 2.4; } }
        else if (m.k === 'hang') { if (t < m.t0) sc = 0; else { const e = clamp(1 - q / (m.t1 - m.t0), 0, 1); y = lerp(m.top - 1, m.y, e * e); c = cl; sp = c.speed * 2; } }
        else if (q > .25) sc = 0; else { const e = 1 - q / .25; w = lerp(m.from[1], m.w, e); }
      }
      this.pt(s, w, y, o); a[k] = o[0]; a[k + 1] = o[1]; a[k + 2] = o[2]; a[k + 3] = yaw; a[k + 4] = c.row; a[k + 5] = c.n; a[k + 7] = sp; a[k + 8] = sc; a[k + 15] = tilt;
    }
    this.c.send(); return left;
  }
  start() { this.t = 0; this.on = this.c.on = true; this.done = false; this.pose(0); }
  show() { this.t = this.end; this.on = this.c.on = true; this.pose(this.end); this.done = true; }
  hide() { this.on = this.c.on = false; this.done = false; }
  tick(dt) { if (!this.on) return; if (!this.done) { this.t += dt; if (this.pose(this.t) === 0 && this.t > this.end) this.done = true; } const e = G.player.eye; this.c.look(e.x, e.y, e.z); this.c.u.uAltW.value.set(1, 1, 0, 1); }
  // whoever you've just put your foot on
  underfoot(x, z) { const q = this.near(x, z), i = clamp(Math.round(q.s / this.L * this.np - .5), 0, this.np - 1); return i; }
  // how far along and how far to the side a point is
  near(x, z) { const px = x - this.a.x, pz = z - this.a.z; return { s: px * this.dx + pz * this.dz, w: -px * this.dz + pz * this.dx }; }
}
