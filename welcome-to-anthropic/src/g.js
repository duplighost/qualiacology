// What everything shares, and time: scripts wait on the game's own clock, so a pause pauses them, and stopping one stops it for good.
export const G = {
  gfx: null, player: null, ctl: null, snd: null, ui: null, talk: null, phone: null, tape: null, hands: null, rooms: {}, time: 0, dt: 0,
  meme: 'carpet',                                                    // the throwaway remark you made at the front desk
  has: { tape: false, stars: false, yet: false, badge: false },
  stats: { t0: 0, stars: 0, talked: 0, taped: 0, asked: 0, absolved: 0, looked: 0, flags: 0, doors: 0, spent: {}, said: [] },
  acts: new Set(),
};
export class Act {
  constructor() { this.on = true; this.w = []; }
  wait(s) { return new Promise((r) => { const t = G.time + s; this.w.push({ f: () => G.time >= t, r }); }); }
  // true when it happens, false if it hasn't after `max` seconds
  until(f, max = Infinity) { return new Promise((r) => { const t = G.time + max; this.w.push({ f: () => (f() ? 1 : G.time >= t ? 2 : 0), r: (k) => r(k === 1) }); }); }
  each(f, max = Infinity) { return this.until(() => f(G.dt) === true, max); }
  tick() { if (!this.on) return; const w = this.w; this.w = []; const go = []; for (const q of w) { const k = q.f(); if (k) go.push([q, k]); else this.w.push(q); } for (const [q, k] of go) q.r(k); }
  stop() { this.on = false; this.w.length = 0; G.acts.delete(this); }
}
// play(async (a) => { await a.wait(1); ... })
export function play(f) { const a = new Act(); G.acts.add(a); Promise.resolve().then(() => f(a)).then(() => { a.done = true; if (!a.w.length) G.acts.delete(a); }, (e) => { console.error('script', e); G.acts.delete(a); }); return a; }
export function tickActs() { for (const a of [...G.acts]) a.tick(); }
export const pick = (a, n) => a[(n ?? Math.floor(Math.random() * a.length)) % a.length];
export function seeded(s = 7) { return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
