import { hasLineOfSight, pointSegmentDistanceSq } from './core.js';

/**
 * Reproducible QA route through the live game. It reads public simulation state
 * and returns only documented inputs; it never mutates state, resources, timers
 * or difficulty. This is an automated route, not a human-play quality verdict.
 * Decisions run at 20 Hz; blocked navigation plans are cached for 250 ms.
 * The host owns starting, pausing, advancing clear stages and retrying failures.
 * API: const route = createRouteController(); route.inputFor(state, dt);
 */
export function createRouteController() {
  let frame = 0, strikes = 0, lastInput = {}, targetId = null;
  let elapsed = 0, decisionIn = 0, currentStage = -1, pathCache = null;
  let decisions = 0, plannedRoutes = 0;
  const pathClear = (level, ax, az, bx, bz, radius = 0.7) => !level.obstacles.some(o => pointSegmentDistanceSq(o.x, o.z, ax, az, bx, bz) < (o.radius + radius) ** 2);
  function routePoint(level, player, target) {
    if (pathClear(level, player.x, player.z, target.x, target.z)) {
      pathCache = null;
      return { x: target.x, z: target.z, standOff: 2.45 };
    }
    if (pathCache && pathCache.level === currentStage && pathCache.targetId === target.id && elapsed < pathCache.until && Math.hypot(player.x - pathCache.point.x, player.z - pathCache.point.z) > 0.5 && Math.hypot(target.x - pathCache.targetX, target.z - pathCache.targetZ) < 1.8) return pathCache.point;
    const remember = point => { pathCache = { level: currentStage, targetId: target.id, targetX: target.x, targetZ: target.z, until: elapsed + 0.25, point }; return point; };
    plannedRoutes++;
    const cell = 1.45, b = level.bounds;
    const nx = Math.ceil((b.maxX - b.minX) / cell), nz = Math.ceil((b.maxZ - b.minZ) / cell);
    const index = (x, z) => z * nx + x;
    const position = id => ({ x: b.minX + (id % nx + 0.5) * cell, z: b.minZ + (Math.floor(id / nx) + 0.5) * cell });
    const valid = p => (level.shape !== 'circle' || Math.hypot(p.x, p.z) < level.radius - 0.8) && p.x > b.minX + 0.7 && p.x < b.maxX - 0.7 && p.z > b.minZ + 0.7 && p.z < b.maxZ - 0.7 && !level.obstacles.some(o => Math.hypot(p.x - o.x, p.z - o.z) < o.radius + 0.8);
    const nearest = p => {
      let best = 0, distance = Infinity;
      for (let id = 0; id < nx * nz; id++) {
        const q = position(id);
        if (!valid(q)) continue;
        const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
        if (d < distance) { distance = d; best = id; }
      }
      return best;
    };
    const start = nearest(player), goal = nearest(target);
    const distance = id => { const p = position(id), q = position(goal); return Math.hypot(p.x - q.x, p.z - q.z); };
    const open = [start], closed = new Set(), parent = new Map(), score = new Map([[start, 0]]);
    for (let iterations = 0; open.length && iterations < nx * nz; iterations++) {
      open.sort((a, b) => score.get(a) + distance(a) - score.get(b) - distance(b));
      const current = open.shift();
      if (current === goal) {
        let cursor = goal, previous = goal;
        while (parent.has(cursor) && parent.get(cursor) !== start) { previous = cursor; cursor = parent.get(cursor); }
        const q = position(parent.has(cursor) ? cursor : previous);
        return remember({ ...q, standOff: 0 });
      }
      closed.add(current);
      const cx = current % nx, cz = Math.floor(current / nx), cp = position(current);
      for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
        if ((!ox && !oz) || cx + ox < 0 || cx + ox >= nx || cz + oz < 0 || cz + oz >= nz) continue;
        const next = index(cx + ox, cz + oz), np = position(next);
        if (closed.has(next) || !valid(np) || !pathClear(level, cp.x, cp.z, np.x, np.z, 0.7)) continue;
        const tentative = score.get(current) + Math.hypot(ox, oz) * cell;
        if (tentative >= (score.get(next) ?? Infinity)) continue;
        parent.set(next, current); score.set(next, tentative);
        if (!open.includes(next)) open.push(next);
      }
    }
    return remember({ x: target.x, z: target.z, standOff: 2.45 });
  }
  const inputFor = (state, dt = 1 / 120) => {
    if (!state || state.mode !== 'playing') return {};
    if (currentStage !== state.levelIndex) {
      currentStage = state.levelIndex; targetId = null; lastInput = {}; pathCache = null; decisionIn = 0;
    }
    const delta = Math.min(0.1, Math.max(0, Number.isFinite(dt) ? dt : 1 / 120));
    elapsed += delta; decisionIn -= delta; frame++;
    const s = state, p = s.player, alive = s.enemies.filter(e => e.alive);
    if (!alive.length) return {};
    const priority = e => Math.hypot(e.x - p.x, e.z - p.z) + (e.type === 'leader' && alive.length > 1 ? 5 : 0) - (e.phase === 'recover' ? 2 : 0);
    const ordered = alive.slice().sort((a, b) => priority(a) - priority(b));
    let target = alive.find(e => e.id === targetId) || ordered[0];
    if (priority(ordered[0]) + 3 < priority(target)) target = ordered[0];
    targetId = target.id;
    if (decisionIn > 1e-8) return { ...lastInput, aimX: target.x, aimZ: target.z, jab: false, sweep: false, dash: false };
    do { decisionIn += 0.05; } while (decisionIn <= 0);
    decisions++;
    const goal = routePoint(s.level, p, target);
    const threats = alive.filter(e => e.echo && (e.phase === 'windup' || e.phase === 'execute'));
    const threatWeight = (x, z, extra = 0) => {
      let total = 0;
      for (const e of threats) {
        const q = e.echo;
        const d = q.kind === 'jab'
          ? Math.sqrt(pointSegmentDistanceSq(x, z, q.originX, q.originZ, q.originX + q.dirX * q.length, q.originZ + q.dirZ * q.length))
          : Math.hypot(x - q.originX, z - q.originZ);
        const r = (q.kind === 'jab' ? q.width / 2 : q.radius) + p.radius + 0.35 + extra;
        if (d < r && hasLineOfSight(s.level, q.originX, q.originZ, x, z)) total += (e.phase === 'execute' ? 110 : q.remaining < 0.55 ? 60 : 20) * (1 + Math.min(1, r - d));
      }
      return total;
    };
    const imminent = threats.some(e => (e.phase === 'execute' || e.echo.remaining < 0.25) && threatWeight(p.x, p.z) > 0);
    const dash = imminent && p.dashReady && p.action !== 'dash';
    const travel = dash ? 4.55 : 1.35;
    const directAngle = Math.atan2(goal.z - p.z, goal.x - p.x);
    const candidates = [{ x: 0, z: 0 }];
    for (let i = 0; i < 24; i++) {
      const angle = directAngle + i / 24 * Math.PI * 2;
      candidates.push({ x: Math.cos(angle), z: Math.sin(angle) });
    }
    let best = candidates[0], bestScore = Infinity;
    for (const candidate of candidates) {
      const x = p.x + candidate.x * travel, z = p.z + candidate.z * travel;
      let cost = Math.abs(Math.hypot(goal.x - x, goal.z - z) - goal.standOff);
      const b = s.level.bounds;
      if (s.level.shape === 'circle') cost += Math.max(0, Math.hypot(x, z) - s.level.radius + 1) * 80;
      else cost += (Math.max(0, b.minX + 0.9 - x) + Math.max(0, x - b.maxX + 0.9) + Math.max(0, b.minZ + 0.9 - z) + Math.max(0, z - b.maxZ + 0.9)) * 80;
      for (const o of s.level.obstacles) {
        const d = Math.sqrt(pointSegmentDistanceSq(o.x, o.z, p.x, p.z, x, z));
        cost += Math.max(0, o.radius + p.radius + 0.25 - d) * 100;
      }
      cost += threatWeight(x, z) + threatWeight(p.x + candidate.x * travel * 0.5, p.z + candidate.z * travel * 0.5) * (dash ? 0.03 : 0.4);
      if (candidate.x === 0 && candidate.z === 0) cost += 0.08;
      if (cost < bestScore) { bestScore = cost; best = candidate; }
    }
    const input = { moveX: best.x, moveZ: best.z, aimX: target.x, aimZ: target.z, dash };
    const distance = Math.hypot(target.x - p.x, target.z - p.z);
    const ready = p.action === 'run' || p.action === 'idle' || p.actionTime >= p.actionDuration;
    if (ready && !dash && distance < 13.7 && hasLineOfSight(s.level, p.x, p.z, target.x, target.z)) {
      const closeCount = alive.filter(e => Math.hypot(e.x - p.x, e.z - p.z) < 3.4).length;
      const sweep = distance < 4.2 && (closeCount >= 2 || strikes % 6 === 5);
      input[sweep ? 'sweep' : 'jab'] = true;
      strikes++;
    }
    lastInput = input;
    return input;
  };
  return {
    inputFor,
    reset() {
      frame = 0; strikes = 0; lastInput = {}; targetId = null; elapsed = 0;
      decisionIn = 0; currentStage = -1; pathCache = null; decisions = 0; plannedRoutes = 0;
    },
    getInfo() { return { frames: frame, decisions, plannedRoutes, elapsed, levelIndex: currentStage, strikes }; }
  };
}
