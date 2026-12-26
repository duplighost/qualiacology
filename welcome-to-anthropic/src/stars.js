// A gold star, thrown: it sticks to whoever it was for, or it misses, and lies on the floor where you can see that it did.
import * as THREE from 'three';
import { surface } from './mats.js';
import { G } from './g.js';
import { clamp, lerp } from './player.js';

const KEEP = 12, live = [], kept = new WeakMap(); let geo = null; const b = new THREE.Vector3();
const cut = () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .47 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new THREE.ShapeGeometry(s).scale(.030, .030, 1); };
// one star per room is made while the room loads, so the first one you throw costs nothing
export function prime(room) { const m = surface(room.light, { tint: [.95, .60, .13], metal: .35, rough: .36, two: true, uniforms: { uAmb: { value: 1.1 } } }); const o = new THREE.Mesh(geo ||= cut(), m); o.visible = false; room.scene.add(o); kept.set(room, [o]); }
function take(room) { const L = kept.get(room); if (!L) return null; let o = L.find((q) => !q.visible); if (!o) { if (L.length < KEEP) { o = new THREE.Mesh(geo, L[0].material); room.scene.add(o); } else o = L.shift(); L.push(o); } o.visible = true; return o; }
// to: where he is, asked every frame. there: what happens when it lands
export function stick(room, from, to, there) { const o = take(room); if (!o) return there(); const p = from.clone(), D = clamp(p.distanceTo(to(b)) / 9, .10, .90); live.push({ o, t: 0, tick(q, dt) { q.t += dt; const k = Math.min(1, q.t / D); to(b); o.position.set(lerp(p.x, b.x, k), lerp(p.y, b.y, k) + .07 * Math.sin(k * Math.PI), lerp(p.z, b.z, k)); o.rotation.set(0, G.player.yaw, k * 5.5); if (k < 1) return false; o.visible = false; there(); return true; } }); }
export function miss(room, from, dir, vel) {
  const o = take(room); if (!o) return; const p = o.position.copy(from), v = dir.clone().multiplyScalar(3.1).add(vel); v.y += .85; const w = 4 + Math.random() * 3, stop = wall(room, p, v); let far = 0;
  live.push({ o, t: 0, tick(q, dt) {
    q.t += dt; v.y -= 6.2 * dt; const drag = Math.exp(-1.5 * dt); v.x *= drag; v.z *= drag; if (v.y < -1.7) v.y = -1.7; const s = Math.hypot(v.x, v.z) * dt; far += s; if (far > stop) { v.x *= -.12; v.z *= -.12; far = -9; } p.addScaledVector(v, dt); p.x += Math.sin(q.t * w) * .10 * dt; o.rotation.set(-.9 + .5 * Math.sin(q.t * w * 1.7), G.player.yaw + q.t * 2, q.t * 6);
    const f = room.floor ? room.floor({ x: p.x, y: p.y, z: p.z }) : 0; if (p.y <= f + .006) { p.y = f + .006; o.rotation.set(-Math.PI / 2, 0, Math.random() * 6); G.snd.play('sticker', { at: p.clone(), gain: .30, rate: 1.5 }); return true; } if (q.t > 6) { o.visible = false; return true; } return false; } });
}
// how far along the floor to the nearest thing in the way
function wall(room, p, v) {
  const L = Math.hypot(v.x, v.z) || 1, dx = v.x / L, dz = v.z / L; let best = 9;
  for (const k of room.solids) {
    if (k.off || p.y > (k.y1 ?? 1e9) || p.y < (k.y0 ?? -1e9)) continue;
    if (k.t === 'c') { const x = k.x - p.x, z = k.z - p.z, q = x * dx + z * dz, h = x * x + z * z - q * q; if (q > 0 && h < k.r * k.r) best = Math.min(best, q - Math.sqrt(k.r * k.r - h)); }
    else if (k.t === 'b') { const cs = Math.cos(k.a || 0), sn = Math.sin(k.a || 0), x = p.x - k.x, z = p.z - k.z, ox = x * cs - z * sn, oz = x * sn + z * cs, ux = dx * cs - dz * sn, uz = dx * sn + dz * cs; let a = -1e9, c = 1e9; for (const [o, u, h] of [[ox, ux, k.hx], [oz, uz, k.hz]]) { if (Math.abs(u) < 1e-6) { if (Math.abs(o) > h) a = 1e9; continue; } const t0 = (-h - o) / u, t1 = (h - o) / u; a = Math.max(a, Math.min(t0, t1)); c = Math.min(c, Math.max(t0, t1)); } if (a > 0 && a < c) best = Math.min(best, a); }
    else { const ax = k.x1 - k.x0, az = k.z1 - k.z0, d = dx * az - dz * ax; if (Math.abs(d) < 1e-6) continue; const x = k.x0 - p.x, z = k.z0 - p.z, t = (x * az - z * ax) / d, u = (x * dz - z * dx) / d; if (t > 0 && u >= 0 && u <= 1) best = Math.min(best, t); }
  }
  return Math.max(0, best - .05);
}
export function tickStars(dt) { for (let i = live.length - 1; i >= 0; i--) if (live[i].tick(live[i], dt)) live.splice(i, 1); }
