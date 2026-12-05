export function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

export function approach(value, target, amount) {
  if (value < target) return Math.min(target, value + amount);
  if (value > target) return Math.max(target, value - amount);
  return target;
}

export function length2(x, y) {
  return Math.hypot(x, y);
}

export function normalize2(x, y, fallbackX = 0, fallbackY = -1) {
  const length = Math.hypot(x, y);
  if (length < 1e-8) return { x: fallbackX, y: fallbackY };
  return { x: x / length, y: y / length };
}

export function distanceSquared2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function pointSegmentDistanceSquared(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lengthSquared = abx * abx + aby * aby;
  if (lengthSquared <= 1e-9) return distanceSquared2(px, py, ax, ay);
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / lengthSquared, 0, 1);
  return distanceSquared2(px, py, ax + abx * t, ay + aby * t);
}

export function spheresOverlap(ax, ay, az, ar, bx, by, bz, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const dz = az - bz;
  const radius = ar + br;
  return dx * dx + dy * dy + dz * dz <= radius * radius;
}
