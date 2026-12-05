(function attachTrail(root) {
  const WIAV = root.WIAV ||= {};
  const distance3 = (a, b) => Math.hypot(a.x - b.x, (a.y || 0) - (b.y || 0), a.z - b.z);
  function createTrailState(options = {}) {
    return {
      points: [],
      pointSpacing: options.pointSpacing ?? 0.55,
      waterDelay: options.waterDelay ?? 1.8,
      delayRemaining: options.waterDelay ?? 1.8,
      waterSpeed: options.waterSpeed ?? 12,
      maxAge: options.maxAge ?? 26,
      totalLength: 0,
      waterDistance: 0,
      waterHead: { x: 0, y: 0, z: 0 },
      broken: false,
      breakReason: '',
      wakeCooldown: 0,
      generation: 0,
    };
  }
  function appendTrailPoint(trail, position, time, metadata = {}) {
    const point = { x: position.x, y: position.y || 0, z: position.z, time, cumulative: 0, wet: false, evaporated: false, width: metadata.width ?? 1, sheltered:Boolean(metadata.sheltered) };
    const last = trail.points.at(-1);
    if (last) {
      const segment = distance3(last, point);
      if (segment < trail.pointSpacing) return false;
      trail.totalLength += segment;
      point.cumulative = trail.totalLength;
    }
    trail.points.push(point);
    if (trail.points.length === 1) trail.waterHead = { x: point.x, y: point.y, z: point.z };
    return true;
  }
  function pointAtDistance(trail, distance) {
    if (!trail.points.length) return { x: 0, y: 0, z: 0 };
    if (distance <= 0) return { ...trail.points[0] };
    const points = trail.points;
    for (let i = 1; i < points.length; i += 1) {
      const b = points[i]; const a = points[i - 1];
      if (b.cumulative >= distance) {
        const span = Math.max(0.0001, b.cumulative - a.cumulative);
        const t = (distance - a.cumulative) / span;
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, index: i - 1 };
      }
    }
    return { ...points.at(-1), index: points.length - 1 };
  }
  function stepTrail(trail, dt, now, playerPosition, rules = {}) {
    trail.wakeCooldown = Math.max(0, trail.wakeCooldown - dt);
    let activeDt = dt;
    if (trail.delayRemaining > 0) {
      activeDt = Math.max(0, dt - trail.delayRemaining);
      trail.delayRemaining = Math.max(0, trail.delayRemaining - dt);
    }
    if (!trail.broken && activeDt > 0) {
      const speed = rules.waterSpeed ?? trail.waterSpeed;
      trail.waterDistance = Math.min(trail.totalLength, trail.waterDistance + speed * activeDt);
    }
    trail.waterHead = pointAtDistance(trail, trail.waterDistance);
    for (const point of trail.points) {
      point.wet = point.cumulative <= trail.waterDistance + 0.001;
      const ageLimit=(rules.maxAge ?? trail.maxAge)*(rules.shadePreserves&&point.sheltered?1.8:1);
      if (!point.wet && now - point.time > ageLimit) {
        point.evaporated = true;
        trail.broken = true;
        trail.breakReason = 'evaporated';
      }
    }
    if (!trail.broken && playerPosition && trail.points.length > 1) {
      const last = trail.points.at(-1);
      if (distance3(last, playerPosition) > (rules.maxGap ?? trail.pointSpacing * 4.5)) {
        trail.broken = true;
        trail.breakReason = 'gap';
      }
    }
    return trail;
  }
  function findWakeCross(trail, position, options = {}) {
    if (trail.wakeCooldown > 0) return null;
    const radius = options.radius ?? 1.25;
    const ignoreRecent = options.ignoreRecent ?? 12;
    const limit = Math.max(0, trail.points.length - ignoreRecent);
    let best = null; let bestDistance = radius;
    for (let i = 0; i < limit; i += 1) {
      const point = trail.points[i];
      if (!point.wet || point.evaporated) continue;
      const d = distance3(point, position);
      if (d <= bestDistance) { bestDistance = d; best = { point, index: i, distance: d }; }
    }
    return best;
  }
  function consumeWakeCross(trail, cooldown = 1.15) { trail.wakeCooldown = cooldown; }
  function resetTrailFrom(trail, position, time) {
    const options = { pointSpacing: trail.pointSpacing, waterDelay: trail.waterDelay, waterSpeed: trail.waterSpeed, maxAge: trail.maxAge };
    const next = createTrailState(options);
    appendTrailPoint(next, position, time);
    return next;
  }
  WIAV.createTrailState = createTrailState;
  WIAV.appendTrailPoint = appendTrailPoint;
  WIAV.stepTrail = stepTrail;
  WIAV.pointAtTrailDistance = pointAtDistance;
  WIAV.findWakeCross = findWakeCross;
  WIAV.consumeWakeCross = consumeWakeCross;
  WIAV.resetTrailFrom = resetTrailFrom;
})(globalThis);
