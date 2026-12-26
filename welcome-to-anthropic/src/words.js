// Writing in the world: signs, notes, cards, screens. A sign knows where each of its words is, so tape can go over one.
import * as THREE from 'three';
import { surface } from './mats.js';
import { G } from './g.js';

export const FONT = { serif: 'Literata, Georgia, serif', caps: '"Cormorant Garamond", Georgia, serif', hand: '"Nanum Pen Script", "Segoe Script", cursive', mono: '"IBM Plex Mono", "Courier New", monospace' };
export const INK = { cream: '#f3ead6', paper: '#f6f0e2', ink: '#2a1b14', clay: '#cf6a45', note: '#ffd95c', brass: '#c89b4e', slate: '#2b2622' };
export async function fonts() { await Promise.all(['400 40px Literata', '600 40px Literata', 'italic 400 40px Literata', '600 40px "Cormorant Garamond"', '400 40px "Nanum Pen Script"', '400 40px "IBM Plex Mono"', '600 40px "IBM Plex Mono"'].map((f) => document.fonts.load(f, 'ABC abc').catch(() => 0))); }
export function canvas(w, h, bg) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } return [c, g]; }
export function texture(c, { srgb = true, mip = true } = {}) { const t = new THREE.CanvasTexture(c); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 8; return t; }
// put words in a box, as big as they'll go. Returns where each word went
export function lay(g, text, x, y, w, h, { font = FONT.serif, weight = 600, style = '', color = INK.ink, max = 400, min = 10, lead = 1.16, align = 'center', valign = 'middle', track = 0, draw = true } = {}) {
  const paras = String(text).split('\n').map((p) => p.split(' ').filter(Boolean)); let s = max, lines = []; const set = () => { g.font = `${style} ${weight} ${s}px ${font}`; if ('letterSpacing' in g) g.letterSpacing = track * s + 'px'; };
  // (measuring is slow and most sizes are nowhere near: from the widths at one size, pass over the ones that couldn't fit)
  s = 100; set(); const u0 = g.measureText(' ').width / 106, U = paras.map((p) => p.map((word) => g.measureText(word).width / 106)); s = max; const never = () => { let n = 0; for (const p of U) { let lw = 0; n++; for (const u of p) { const q = u * s; if (q > w) return true; if (lw && lw + u0 * s + q > w) { n++; lw = 0; } lw += (lw ? u0 * s : 0) + q; } } return n * s * lead > h; };
  for (; s >= min; s = Math.floor(s * .95 - .5)) { if (Math.floor(s * .95 - .5) >= min && never()) continue; set(); lines = []; let ok = true; const sp = g.measureText(' ').width; for (const p of paras) { let L = [], lw = 0; for (const word of p) { const q = g.measureText(word).width; if (q > w) ok = false; if (L.length && lw + sp + q > w) { lines.push([L, lw]); L = []; lw = 0; } L.push([word, lw ? lw + sp : 0, q]); lw = (lw ? lw + sp : 0) + q; } lines.push([L, lw]); } if (ok && lines.length * s * lead <= h) break; }
  set(); g.fillStyle = color; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const H = lines.length * s * lead; let yy = y + (valign === 'top' ? 0 : valign === 'bottom' ? h - H : (h - H) / 2) + s * (lead / 2 + .34); const out = [];
  for (const [L, lw] of lines) { const x0 = x + (align === 'left' ? 0 : align === 'right' ? w - lw : (w - lw) / 2); for (const [word, dx, q] of L) { if (draw) g.fillText(word, x0 + dx, yy); out.push({ word, x: x0 + dx, y: yy - s * .80, w: q, h: s * 1.02 }); } yy += s * lead; } if ('letterSpacing' in g) g.letterSpacing = '0px'; out.size = s; return out;
}
// a flat thing with something drawn on it. draw(g, W, H). Lit by the room it hangs in
export function board(room, { w, h, px = 512, draw, rough = .7, emit = 0, tint = [1, 1, 1], amb = null, two = false, alpha = 0, transparent = false }) {
  const W = px, H = Math.round(px * h / w), [c, g] = canvas(W, H, alpha ? null : INK.cream); draw?.(g, W, H); const t = texture(c); const m = surface(room.light, { map: t, tint, rough, emit: emit ? [1, 1, 1] : undefined, two, alpha: alpha || undefined, uvk: new THREE.Vector2(1, 1), code: { FSURF: emit ? `emit=mp.rgb*${emit.toFixed(2)};` : '', ...(room.boardCode ? { FIRR: room.boardCode } : {}) } }); if (amb != null) m.uniforms.uAmb = { value: amb };
  const geo = new THREE.PlaneGeometry(w, h); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i)); const o = new THREE.Mesh(geo, m); o.redraw = (f) => { f(g, W, H); t.needsUpdate = true; }; o.canvas = c; o.g = g; o.W = W; o.H = H; o.tex = t; return o;
}
// where something hangs: its middle, and which way it faces (degrees round from +z)
export function hang(o, x, y, z, yaw = 0, tilt = 0, roll = 0) { o.position.set(x, y, z); o.rotation.set(tilt * Math.PI / 180, yaw * Math.PI / 180, roll * Math.PI / 180, 'YXZ'); o.updateMatrixWorld(true); return o; }

// A sign with a rule on it. read() is what can still be read. changed(words, sign) is told when that changes
export class Sign {
  constructor(room, { text, w = 1.2, h = .5, px = 1024, at, yaw = 0, tilt = 0, style = 'enamel', font = FONT.caps, weight = 600, changed = null, reach = 3.2, pad = .09, back = true, max = 400, track = .03 }) {
    Object.assign(this, { room, text, w, h, changed, reach }); this.words = []; this.group = new THREE.Group(); const S = { enamel: ['#f3ead6', '#2a1b14', '#cf6a45'], clay: ['#b9522f', '#f7efdc', '#f7efdc'], brass: ['#b98d43', '#2a1809', '#2a1809'], paper: ['#f8f3e6', '#2a1b14', null], slate: ['#2a2420', '#f3ead6', '#c89b4e'] }[style];
    this.face = board(room, { w, h, px, rough: style === 'enamel' || style === 'clay' ? .28 : .7, draw: (g, W, H) => { g.fillStyle = S[0]; g.fillRect(0, 0, W, H); if (S[2]) { g.strokeStyle = S[2]; g.lineWidth = W * .008; const q = W * .022; g.beginPath(); g.roundRect(q, q, W - 2 * q, H - 2 * q, W * .02); g.stroke(); g.fillStyle = '#6d6052'; for (const [a, b] of [[.045, .5], [.955, .5]]) { g.beginPath(); g.arc(W * a, H * b, W * .0085, 0, 7); g.fill(); } } this.words = lay(g, text, W * pad, H * .10, W * (1 - 2 * pad), H * .80, { font, weight, color: S[1], max, track }); for (const q of this.words) Object.assign(q, { on: true }); } });
    this.group.add(this.face); if (back) { const b = new THREE.Mesh(new THREE.BoxGeometry(w + .012, h + .012, .016), surface(room.light, { tint: [.24, .19, .15], rough: .5 })); b.position.z = -.0095; this.group.add(b); } hang(this.group, ...at, yaw, tilt); room.scene.add(this.group); (room.signs ||= []).push(this);
  }
  read() { return this.words.filter((q) => q.on).map((q) => q.word); }
  // the point in the middle of a word, in the room
  where(q, out = new THREE.Vector3()) { return out.set(((q.x + q.w / 2) / this.face.W - .5) * this.w, (.5 - (q.y + q.h / 2) / this.face.H) * this.h, .004).applyMatrix4(this.group.matrixWorld); }
  // which word a line of sight goes through
  hit(eye, dir) { const m = this._i ||= new THREE.Matrix4(); m.copy(this.group.matrixWorld).invert(); const a = this._a ||= new THREE.Vector3(), b = this._b ||= new THREE.Vector3(); a.copy(eye).applyMatrix4(m); b.copy(dir).transformDirection(m); if (b.z >= -.02 || a.z <= 0) return null; const t = -a.z / b.z, x = a.x + b.x * t, y = a.y + b.y * t; if (t > this.reach || Math.abs(x) > this.w / 2 + .05 || Math.abs(y) > this.h / 2 + .05) return null; const px = (x / this.w + .5) * this.face.W, py = (.5 - y / this.h) * this.face.H; let best = null, bd = 1e9; for (const q of this.words) { const dx = Math.max(q.x - px, 0, px - q.x - q.w), dy = Math.max(q.y - py, 0, py - q.y - q.h), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = q; } } return bd < this.face.W * .05 ? { word: best, t } : { word: null, t }; }
  toggle(q) { q.on = !q.on; this.changed?.(this.read(), this); }
}
