// What everything shares.
export const G = {
  player: null, ctl: null, snd: null, gfx: null, rooms: {}, tour: null, time: 0, dt: 0,
  loop: 0,                 // how many times round
  rec: [], recT: 0,        // you, in the yard, the first time: position and gaze twenty times a second
  cues: [],                // [when, what happened] in the same clock as rec
  watching: false,         // true while the tour has the controls
  say() {},
};
// a small timeline: at(seconds, fn) after start()
export class Beats {
  constructor() { this.t = -1; this.list = []; this.i = 0; }
  start(list) { this.list = list.slice().sort((a, b) => a[0] - b[0]); this.t = 0; this.i = 0; }
  get on() { return this.t >= 0; } stop() { this.t = -1; }
  tick(dt) { if (this.t < 0) return; this.t += dt; while (this.i < this.list.length && this.list[this.i][0] <= this.t) this.list[this.i++][1](); if (this.i >= this.list.length) this.t = -1; }
}
export const KNOCK = [0, .27, .405, .54, .81], BITS = [0, .27];     // shave and a haircut. Two bits.
