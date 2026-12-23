// Plays a recording at whatever moment it is told, forwards, backwards or standing still, out of overlapping grains.
class Scrub extends AudioWorkletProcessor {
  constructor() { super(); this.p = 0; this.want = 0; this.v = 0; this.g = []; this.next = 0; this.on = true; this.port.onmessage = ({ data: d }) => { if (d.L) { this.L = d.L; this.R = d.R; } if (d.p != null) this.want = d.p; if (d.stop) this.on = false; }; }
  process(_, [out]) {
    if (!this.on) return false; const L = this.L, R = this.R; if (!L) return true; const n = out[0].length, sr = sampleRate, N = Math.floor(.085 * sr), H = Math.floor(N / 4);
    for (let i = 0; i < n; i++) {
      const d = (this.want - this.p) * .0009; this.p += d; this.v += (d * sr - this.v) * .0008;
      if (this.next-- <= 0) { this.next = H; const back = this.v < -.03 ? -1 : 1; const still = Math.abs(this.v) < .05; const j = (Math.random() - .5) * (still ? .034 : .010); this.g.push({ s: Math.floor((this.p + j) * sr) - (back > 0 ? 0 : -N), d: back, i: 0 }); if (this.g.length > 6) this.g.shift(); }
      let l = 0, r = 0; for (const g of this.g) { if (g.i >= N) continue; const k = g.s + g.d * g.i; const w = .5 - .5 * Math.cos(2 * Math.PI * g.i / N); if (k >= 0 && k < L.length) { l += L[k] * w; r += R[k] * w; } g.i++; }
      out[0][i] = l * .62; if (out[1]) out[1][i] = r * .62;
    }
    return true;
  }
}
registerProcessor('scrub', Scrub);
