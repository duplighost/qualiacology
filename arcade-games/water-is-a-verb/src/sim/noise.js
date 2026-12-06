(function attachNoise(root) {
  const WIAV = root.WIAV ||= {};
  const fract = (x) => x - Math.floor(x);
  const smooth = (t) => t * t * (3 - 2 * t);
  function hash2(x, y, seed = 0) {
    return fract(Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123);
  }
  function valueNoise2D(x, y, seed = 0) {
    const ix = Math.floor(x); const iy = Math.floor(y);
    const fx = smooth(x - ix); const fy = smooth(y - iy);
    const a = hash2(ix, iy, seed);
    const b = hash2(ix + 1, iy, seed);
    const c = hash2(ix, iy + 1, seed);
    const d = hash2(ix + 1, iy + 1, seed);
    const ab = a + (b - a) * fx;
    const cd = c + (d - c) * fx;
    return (ab + (cd - ab) * fy) * 2 - 1;
  }
  function fractalNoise2D(x, y, seed = 0, octaves = 4) {
    let total = 0; let amp = 0.5; let freq = 1; let norm = 0;
    for (let i = 0; i < octaves; i += 1) {
      total += valueNoise2D(x * freq, y * freq, seed + i * 19) * amp;
      norm += amp; amp *= 0.5; freq *= 2.03;
    }
    return total / norm;
  }
  WIAV.hash2 = hash2;
  WIAV.valueNoise2D = valueNoise2D;
  WIAV.fractalNoise2D = fractalNoise2D;
})(globalThis);
