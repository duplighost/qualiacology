/** DON'T LOOK SMALL — deterministic, renderer-independent rules. */
export const CONFIG = Object.freeze({
  version: 1,
  step: 1 / 120,
  arenaRadius: 27,
  leaveRadius: 34,
  player: {
    bodyRadius: 0.66, mantleFoldedRadius: 0.78, mantleOpenRadius: 3.4,
    mantleThickness: 0.16, acceleration: 34, openAcceleration: 31,
    drag: 2.35, openDrag: 5.65, maximumSpeed: 19,
    turnRate: 14, openRate: 15, closeRate: 19, maxHealth: 4,
    invulnerability: 1.35, freshDisplayAge: 0.46, foldedRest: 0.18,
  },
  watcher: { radius: 1.12, speed: 5.6, chargeSpeed: 15, focus: 0.95, gather: 0.62, commit: 1.2 },
  rusher: { radius: 1.38, speed: 5.3, chargeSpeed: 22, focus: 0.95, gather: 0.48, commit: 1.7 },
  boss: { radius: 2.45, speed: 4.9, chargeSpeed: 18, focus: 1.12, gather: 0.76, commit: 1.35 },
  perception: { range: 32, displayRange: 13.8, frontDot: 0.45, assistFrontDot: 0.25, memoryHalfWidth: 0.55, memoryLife: 10 },
});

const TAU = Math.PI * 2;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const finite = (n, fallback = 0) => Number.isFinite(n) ? n : fallback;
const length = (x, y) => Math.hypot(x, y);
const mix = (a, b, f) => a + (b - a) * f;
export const angleDelta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

function seedValue(seed) {
  if (Number.isFinite(seed)) return (seed >>> 0) || 1;
  let n = 2166136261;
  for (const c of String(seed ?? 'large-water')) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return n >>> 0 || 1;
}
function random(s) { s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0; return s.rng / 4294967296; }
function facing(x, y, fallback = 0) { return length(x, y) > 0.0001 ? Math.atan2(y, x) : fallback; }
function turn(angle, target, rate, dt) { return angle + clamp(angleDelta(target, angle), -rate * dt, rate * dt); }
function event(s, type, actor, extra = {}) {
  const e = { id: s.nextEventId++, type, time: s.time, x: actor?.x ?? s.player.x, y: actor?.y ?? s.player.y, actorId: actor?.id ?? 'player', strength: 1, ...extra };
  s.events.push(e);
  return e;
}

/** The sole authoritative mantle section used for cover, contacts, and drawing. */
export function mantleGeometry(player) {
  const radius = finite(player.radius, CONFIG.player.mantleFoldedRadius);
  const nx = Math.cos(player.angle), ny = Math.sin(player.angle);
  return { x: player.x, y: player.y, nx, ny, tx: -ny, ty: nx, radius, thickness: CONFIG.player.mantleThickness,
    ax: player.x + ny * radius, ay: player.y - nx * radius,
    bx: player.x - ny * radius, by: player.y + nx * radius };
}

export function segmentCircle(ax, ay, bx, by, cx, cy, radius) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((cx - ax) * dx + (cy - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  const x = ax + t * dx, y = ay + t * dy;
  return { hit: (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2, t, x, y, distance: length(x - cx, y - cy) };
}

/** Intersection with the actual finite, thick mantle; endpoints are excluded. */
export function mantleBlocks(player, observer, prey) {
  const g = mantleGeometry(player);
  const ax = (observer.x - g.x) * g.tx + (observer.y - g.y) * g.ty;
  const ay = (observer.x - g.x) * g.nx + (observer.y - g.y) * g.ny;
  const bx = (prey.x - g.x) * g.tx + (prey.y - g.y) * g.ty;
  const by = (prey.x - g.x) * g.nx + (prey.y - g.y) * g.ny;
  const dx = bx - ax, dy = by - ay;
  let t0 = 0.0001, t1 = 0.9999;
  for (const [p, d, half] of [[ax, dx, g.radius], [ay, dy, g.thickness]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(p) > half) return false; }
    else {
      let a = (-half - p) / d, b = (half - p) / d;
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b);
      if (t0 > t1) return false;
    }
  }
  // A body already touching the mantle is not an occluded remote prey.
  return t1 > 0.0001 && t0 < 0.9999 && length(prey.x - player.x, prey.y - player.y) > CONFIG.player.bodyRadius;
}

export function reefBlocks(reefs, observer, prey) {
  return reefs.some(r => {
    const q = segmentCircle(observer.x, observer.y, prey.x, prey.y, r.x, r.y, r.radius);
    return q.hit && q.t > 0.001 && q.t < 0.999;
  });
}

export function apparentMantle(player, observer) {
  const dx = observer.x - player.x, dy = observer.y - player.y;
  const distance = length(dx, dy) || 0.0001;
  const front = (Math.cos(player.angle) * dx + Math.sin(player.angle) * dy) / distance;
  const projectedArea = Math.PI * player.radius ** 2 * (0.075 + 0.925 * Math.abs(front));
  return { distance, front, projectedArea, size: projectedArea / (distance * distance + 14) };
}

const STAGES = [
  { title: 'First Sight', objective: 'Face the watcher. Open your mantle as it rushes.', enemies: [['watcher', 0, -17, 1, 1.2]] },
  { title: 'Two Witnesses', objective: 'A broad face to one is an edge to the other. Keep moving.', enemies: [['watcher', -19, -6, 2, 1.15], ['watcher', 19, -5, 2, 3.0]] },
  { title: 'The Wrong Audience', objective: 'Open to invite the rusher. Fold aside and let the reef stop it.', enemies: [['rusher', 18, -15, 2, 1.5]] },
  { title: 'In Your Lee', objective: 'Keep the small ones behind your mantle. Drive both hunters away.', enemies: [['watcher', -18, -12, 2, 1.2], ['rusher', 18, -15, 2, 3.6]] },
  { title: 'The Patient One', objective: 'It remembers your approach. Show it a different side.', enemies: [['boss', 0, -22, 4, 2.0]] },
];

function newPlayer(assist) {
  const maxHealth = assist ? 5 : CONFIG.player.maxHealth;
  return { id: 'player', x: 0, y: 7, vx: 0, vy: 0, angle: -Math.PI / 2, open: 0,
    radius: CONFIG.player.mantleFoldedRadius, bodyRadius: CONFIG.player.bodyRadius,
    health: maxHealth, maxHealth, invulnerable: 0, stroke: 0, hit: 0,
    displayHeld: false, displayAge: 0, displaySerial: 0, eligibleDisplay: false,
    foldedFor: 1, heldFor: 0, lastFold: -10, compression: 0, wakeRiding: false };
}

export function createGame(options = {}) {
  const stage = clamp(Math.floor(finite(options.stage)), 0, 4);
  const s = { version: CONFIG.version, seed: options.seed ?? 'large-water', rng: seedValue(options.seed),
    difficulty: options.difficulty === 'challenge' ? 'challenge' : 'normal', assist: Boolean(options.assist),
    time: 0, tick: 0, phase: 'playing', stage, stageTitle: '', objective: '', stageTime: 0, transition: -1,
    player: newPlayer(options.assist), enemies: [], companions: [], wakes: [],
    reefs: [
      { id: 'reef-west', x: -10, y: 1.5, radius: 2.9, height: 4.8 },
      { id: 'reef-east', x: 11, y: 5, radius: 3.2, height: 6 },
      { id: 'reef-low', x: 1, y: -13, radius: 2.7, height: 4.4 },
    ],
    bounds: { x: 0, y: 0, radius: CONFIG.arenaRadius, width: 54, height: 54 },
    progress: { cleared: stage, unlocked: stage, total: 5, completed: false, stageHits: 0, stageNeed: 1 },
    stats: { elapsed: 0, feints: 0, rusherImpacts: 0, hitsTaken: 0, retries: 0, strokes: 0, displays: 0,
      shelterSeconds: 0, peakSpeed: 0, nearMisses: 0, wakeRides: 0, completedAt: null },
    events: [], nextEventId: 1, nextWakeId: 1, danger: 0,
  };
  beginStage(s, stage, true);
  return s;
}

function beginStage(s, stage, resetPlayer = false) {
  const definition = STAGES[stage];
  s.stage = stage; s.stageTitle = definition.title; s.objective = definition.objective;
  s.stageTime = 0; s.transition = -1; s.phase = 'playing';
  s.progress.unlocked = Math.max(s.progress.unlocked, stage);
  if (resetPlayer) {
    const p = newPlayer(s.assist);
    if (stage === 2) { p.x = -3; p.y = 5; }
    s.player = p;
  } else {
    s.player.health = Math.min(s.player.maxHealth, s.player.health + 1);
    s.player.invulnerable = Math.max(s.player.invulnerable, 1);
  }
  s.enemies = definition.enemies.map(([type, x, y, needHits, wait], index) => ({
    id: `stage-${stage}-${type}-${index}`, type, x, y, vx: 0, vy: 0,
    angle: Math.atan2(s.player.y - y, s.player.x - x), radius: CONFIG[type].radius,
    state: 'circle', stateTime: 0, wait, tell: 0, targetId: 'player',
    hits: 0, needHits, memory: [], memoryAngles: [], stun: 0, resolved: false,
    expectedSize: 0, seen: false, lastDisplay: -1, lastRead: -1,
    observedSerial: -1, displayHabit: 0, suspicion: 0,
    attackCycle: 0, lockedX: 0, lockedY: 0, chargeAngle: 0,
    orbitSign: index % 2 ? -1 : 1, drift: random(s) * TAU,
    hitThisCharge: false, startled: 0, impactCooldown: 0,
  }));
  if (stage >= 3 && !s.companions.length) {
    s.companions = [0, 1, 2].map(i => ({ id: `small-${i}`, x: s.player.x + (i - 1) * 1.4, y: s.player.y + 3 + i * 0.7,
      vx: 0, vy: 0, angle: s.player.angle, radius: 0.31, covered: false, coveredBy: [],
      scattered: false, scatterTimer: 0, scatterAngle: 0, index: i, ease: 0 }));
  }
  s.progress.stageHits = 0; s.progress.stageNeed = s.enemies.reduce((n, e) => n + e.needHits, 0);
  event(s, 'stage', s.player, { stage, title: definition.title });
}

/** Pause/blur should call this once, so resume never fabricates a release stroke. */
export function releaseControls(s) {
  s.player.displayHeld = false; s.player.heldFor = 0; s.player.eligibleDisplay = false;
  s.player.lastFold = s.time; s.player.displayAge = 10;
}

export function retryStage(s) {
  s.stats.retries += 1; s.wakes = []; s.companions = [];
  beginStage(s, s.stage, true);
  return s;
}

export function restoreGame(snapshot) {
  try {
    const s = JSON.parse(JSON.stringify(snapshot));
    if (s?.version !== CONFIG.version || !s.player || !Number.isFinite(s.player.x) || !Number.isFinite(s.player.y) ||
        !Number.isFinite(s.time) || !Number.isInteger(s.stage) || s.stage < 0 || s.stage > 4 ||
        !['playing', 'recover', 'complete'].includes(s.phase) || !Array.isArray(s.enemies) || s.enemies.length > 8 ||
        !Array.isArray(s.reefs) || s.reefs.length > 24 || !Array.isArray(s.wakes) || s.wakes.length > 24 ||
        !Array.isArray(s.companions) || s.companions.length > 6 || !s.progress || !s.stats) throw new Error('Invalid simulation snapshot');
    s.events = Array.isArray(s.events) ? s.events.slice(-128) : [];
    s.nextEventId = Math.max(finite(s.nextEventId, 1), ...s.events.map(e => finite(e.id, 0) + 1));
    releaseControls(s);
    return s;
  } catch { return createGame({ stage: clamp(Math.floor(finite(snapshot?.stage)), 0, 4), assist: snapshot?.assist, difficulty: snapshot?.difficulty }); }
}

function setRadius(p) { p.radius = mix(CONFIG.player.mantleFoldedRadius, CONFIG.player.mantleOpenRadius, clamp(p.open, 0, 1)); }
function speedLimit(actor, max) {
  const speed = length(actor.vx, actor.vy);
  if (speed > max) { actor.vx *= max / speed; actor.vy *= max / speed; }
}
function containPlayer(p) {
  const d = length(p.x, p.y), bound = CONFIG.arenaRadius - p.bodyRadius;
  if (d > bound) {
    const nx = p.x / d, ny = p.y / d;
    p.x = nx * bound; p.y = ny * bound;
    const v = p.vx * nx + p.vy * ny;
    if (v > 0) { p.vx -= v * nx * 1.08; p.vy -= v * ny * 1.08; }
  }
}

function circleContact(a, b, aRadius, bRadius) {
  let dx = a.x - b.x, dy = a.y - b.y;
  const d = length(dx, dy), min = aRadius + bRadius;
  if (d >= min) return false;
  if (d < 0.0001) { dx = 1; dy = 0; }
  const nx = dx / (d || 1), ny = dy / (d || 1);
  a.x += nx * (min - d + 0.002); a.y += ny * (min - d + 0.002);
  const inbound = a.vx * nx + a.vy * ny;
  if (inbound < 0) { a.vx -= inbound * nx; a.vy -= inbound * ny; }
  return { nx, ny, speed: -inbound };
}

function compressMantle(p, obstacle, dt) {
  if (p.open < 0.025) return;
  const g = mantleGeometry(p), radius = obstacle.radius + g.thickness;
  const normalDistance = (obstacle.x - p.x) * g.nx + (obstacle.y - p.y) * g.ny;
  if (Math.abs(normalDistance) > radius) return;
  const tangentDistance = (obstacle.x - p.x) * g.tx + (obstacle.y - p.y) * g.ty;
  const halfChord = Math.sqrt(Math.max(0, radius * radius - normalDistance * normalDistance));
  const allowed = Math.max(0, Math.abs(tangentDistance) - halfChord);
  if (allowed < p.radius && length(obstacle.x - p.x, obstacle.y - p.y) > p.bodyRadius) {
    const allowedOpen = clamp((allowed - CONFIG.player.mantleFoldedRadius) / (CONFIG.player.mantleOpenRadius - CONFIG.player.mantleFoldedRadius), 0, 1);
    p.open = Math.min(p.open, allowedOpen); p.compression = Math.max(p.compression, 0.13);
    p.vx *= Math.exp(-0.45 * dt); p.vy *= Math.exp(-0.45 * dt); setRadius(p);
  }
}

function stepPlayer(s, input, dt) {
  const p = s.player;
  let mx = clamp(finite(input.moveX), -1, 1), my = clamp(finite(input.moveY), -1, 1);
  const m = Math.max(1, length(mx, my)); mx /= m; my /= m;
  const aim = Number.isFinite(input.aimAngle) ? input.aimAngle : length(mx, my) > 0.08 ? facing(mx, my) : p.angle;
  p.angle = turn(p.angle, aim, CONFIG.player.turnRate, dt);
  p.invulnerable = Math.max(0, p.invulnerable - dt); p.hit *= Math.exp(-5 * dt);
  p.stroke *= Math.exp(-7 * dt); p.compression = Math.max(0, p.compression - dt);
  const display = Boolean(input.display);
  if (display && !p.displayHeld) {
    p.displaySerial++; p.displayAge = 0; p.heldFor = 0;
    p.eligibleDisplay = p.open < 0.28 && p.foldedFor >= CONFIG.player.foldedRest;
    s.stats.displays++; event(s, 'open', p, { strength: p.eligibleDisplay ? 1 : 0.35 });
  }
  if (!display && p.displayHeld) {
    const amount = p.open * clamp(p.heldFor / 0.22, 0, 1);
    if (amount > 0.32 && s.time - p.lastFold > 0.32) {
      const direction = length(mx, my) > 0.1 ? facing(mx, my) : length(p.vx, p.vy) > 1 ? facing(p.vx, p.vy) : p.angle;
      const impulse = amount * 4.1;
      p.vx += Math.cos(direction) * impulse; p.vy += Math.sin(direction) * impulse;
      p.stroke = amount; p.lastFold = s.time; s.stats.strokes++;
      event(s, 'fold', p, { strength: amount, angle: direction });
    }
  }
  p.displayHeld = display;
  p.displayAge += dt; if (display) p.heldFor += dt;
  const desired = display && p.compression <= 0 ? 1 : 0;
  p.open += (desired - p.open) * (1 - Math.exp(-(desired ? CONFIG.player.openRate : CONFIG.player.closeRate) * dt));
  p.open = clamp(p.open, 0, 1); setRadius(p);
  p.foldedFor = p.open < 0.2 ? p.foldedFor + dt : 0;
  const acceleration = mix(CONFIG.player.acceleration, CONFIG.player.openAcceleration, p.open);
  const drag = mix(CONFIG.player.drag, CONFIG.player.openDrag, p.open);
  p.vx += mx * acceleration * dt; p.vy += my * acceleration * dt;
  p.vx *= Math.exp(-drag * dt); p.vy *= Math.exp(-drag * dt);
  let riding = false;
  for (const w of s.wakes) {
    const dx = p.x - w.x, dy = p.y - w.y, nx = Math.cos(w.angle), ny = Math.sin(w.angle);
    const along = dx * nx + dy * ny, side = Math.abs(-dx * ny + dy * nx);
    if (Math.abs(along) < w.length * 0.5 && side < w.width) {
      const force = w.strength * (1 - w.age / w.life) * (1 - side / w.width) * (1 - 0.65 * p.open);
      p.vx += nx * force * dt; p.vy += ny * force * dt; riding = true;
    }
  }
  if (riding && !p.wakeRiding) s.stats.wakeRides++;
  p.wakeRiding = riding;
  speedLimit(p, CONFIG.player.maximumSpeed);
  p.x += p.vx * dt; p.y += p.vy * dt;
  containPlayer(p);
  for (const r of s.reefs) { circleContact(p, r, p.bodyRadius, r.radius); compressMantle(p, r, dt); }
  s.stats.peakSpeed = Math.max(s.stats.peakSpeed, length(p.vx, p.vy));
}

function enter(s, e, state) {
  e.state = state; e.stateTime = 0; e.tell = 0;
  if (state === 'focus') event(s, 'tell', e, { enemyType: e.type, targetId: e.targetId, strength: e.type === 'boss' ? 1.6 : 0.75 });
  if (state === 'commit') { e.attackCycle++; e.hitThisCharge = false; event(s, 'charge', e, { angle: e.chargeAngle, enemyType: e.type }); }
}
function targetFor(s, e) { return s.companions.find(c => c.id === e.targetId) ?? s.player; }
function chooseTarget(s, e) {
  if (s.stage >= 3 && e.type !== 'rusher') {
    const available = s.companions.filter(c => !c.scattered && length(c.x - e.x, c.y - e.y) < CONFIG.perception.range &&
      !reefBlocks(s.reefs, e, c) && !mantleBlocks(s.player, e, c));
    if (available.length) return available.sort((a, b) => length(a.x - e.x, a.y - e.y) - length(b.x - e.x, b.y - e.y))[0].id;
  }
  return 'player';
}
function enemyVelocity(s, e, desiredX, desiredY, dt, avoid = true) {
  if (avoid) for (const reef of s.reefs) {
    const dx = e.x - reef.x, dy = e.y - reef.y, d = length(dx, dy) || 0.001;
    const reach = reef.radius + e.radius + 3;
    if (d < reach) {
      const force = (1 - d / reach) * 24;
      desiredX += dx / d * force; desiredY += dy / d * force;
    }
  }
  const blend = 1 - Math.exp(-5 * dt);
  e.vx = mix(e.vx, desiredX, blend); e.vy = mix(e.vy, desiredY, blend);
}
function addWake(s, e, angle, strength = 1) {
  const w = { id: `wake-${s.nextWakeId++}`, x: e.x - Math.cos(angle) * 2, y: e.y - Math.sin(angle) * 2,
    angle, strength: 17 * strength, age: 0, life: 3.6, length: 11, width: 3, speed: 2.8 };
  s.wakes.push(w); if (s.wakes.length > 20) s.wakes.shift();
  event(s, 'wake', w, { strength, angle });
}
function startRetreat(s, e, final, angle) {
  e.retreatAngle = angle;
  e.vx = Math.cos(angle) * (final ? 12 : 10); e.vy = Math.sin(angle) * (final ? 12 : 10);
  enter(s, e, final ? 'leaving' : 'recoil'); e.startled = 1;
}
function registerFeint(s, e) {
  e.hits++; e.lastDisplay = s.player.displaySerial; s.stats.feints++;
  const angle = Math.atan2(e.y - s.player.y, e.x - s.player.x);
  if (e.type === 'boss') {
    e.memory.push({ angle: Math.atan2(s.player.y - e.y, s.player.x - e.x), expires: s.time + CONFIG.perception.memoryLife, cycle: e.attackCycle });
    e.memory = e.memory.slice(-2); e.memoryAngles = e.memory.map(m => m.angle);
  }
  event(s, 'feint', e, { enemyType: e.type, strength: e.type === 'boss' ? 1.6 : 1, final: e.hits >= e.needHits, angle });
  addWake(s, e, angle, e.type === 'boss' ? 1.4 : 1);
  startRetreat(s, e, e.hits >= e.needHits, angle);
}

function tryDisplay(s, e) {
  if (e.type === 'rusher' || e.resolved) return;
  const p = s.player, data = apparentMantle(p, e);
  const canSee = data.distance < CONFIG.perception.range && !reefBlocks(s.reefs, e, p) &&
    Math.cos(e.angle) * (p.x - e.x) / (data.distance || 1) + Math.sin(e.angle) * (p.y - e.y) / (data.distance || 1) > 0.25;
  if (!canSee) { e.seen = false; return; }
  if (!e.seen) { e.expectedSize = Math.min(data.size, p.open < 0.28 ? data.size : data.size * 0.9); e.seen = true; }
  // A seen pattern ceases to be a surprise when it repeats. This is observer
  // memory, not a global ability cooldown: unseen/back-facing displays do not
  // teach this animal, and another observer can still be startled immediately.
  if (p.open > 0.26 && data.front > 0.25 && e.observedSerial !== p.displaySerial) {
    e.observedSerial = p.displaySerial;
    e.displayHabit = Math.min(2.6, e.displayHabit + 1);
  }
  e.suspicion = clamp((e.displayHabit - 1) / 1.6, 0, 1);
  const susceptible = e.state === 'commit' && e.stateTime < (s.assist ? 0.98 : 0.86) ||
    s.stage === 0 && e.state === 'gather' && e.stateTime > 0.28;
  const fresh = p.displayHeld && p.eligibleDisplay && p.open > 0.57 && p.displayAge < CONFIG.player.freshDisplayAge && e.lastDisplay !== p.displaySerial;
  const enough = data.size > 0.105 && data.size - e.expectedSize > 0.052;
  const face = data.front >= (s.assist ? CONFIG.perception.assistFrontDot : CONFIG.perception.frontDot);
  const range = data.distance < CONFIG.perception.displayRange + (s.stage === 0 ? 2 : 0) && data.distance > e.radius + 0.3;
  if (susceptible && fresh && enough && face && range) {
    const bearing = Math.atan2(p.y - e.y, p.x - e.x);
    const prepared = e.type === 'boss' && e.memory.some(m => Math.abs(angleDelta(bearing, m.angle)) < CONFIG.perception.memoryHalfWidth);
    if (!prepared && e.displayHabit <= (s.assist ? 1.7 : 1.4)) registerFeint(s, e);
    else if (e.lastRead !== p.displaySerial) {
      e.lastRead = p.displaySerial; event(s, 'read', e, { angle: bearing, strength: 0.8, reason: prepared ? 'sector' : 'repeat' });
    }
  }
}

function rusherImpact(s, e, obstacle, angle) {
  if (e.state !== 'commit' || e.impactCooldown > 0) return;
  e.hits++; s.stats.rusherImpacts++; e.impactCooldown = 1.2;
  event(s, 'impact', e, { enemyType: 'rusher', obstacleId: obstacle.id, strength: 1.5, final: e.hits >= e.needHits });
  addWake(s, e, angle, 0.9);
  if (e.hits >= e.needHits) startRetreat(s, e, true, facing(e.x, e.y, angle));
  else { enter(s, e, 'stunned'); e.stun = 1.25; e.vx = Math.cos(angle) * 4; e.vy = Math.sin(angle) * 4; }
}

function hurtPlayer(s, e) {
  const p = s.player;
  if (p.invulnerable > 0 || s.phase !== 'playing') return;
  p.health = Math.max(0, p.health - 1); p.invulnerable = CONFIG.player.invulnerability;
  p.hit = 1; p.open *= 0.25; p.compression = 0.3; setRadius(p);
  const angle = Math.atan2(p.y - e.y, p.x - e.x);
  p.vx += Math.cos(angle) * 9; p.vy += Math.sin(angle) * 9;
  s.stats.hitsTaken++; event(s, 'hurt', p, { enemyId: e.id, strength: e.type === 'boss' ? 1.4 : 1, angle });
  if (!p.health) { s.phase = 'recover'; releaseControls(s); event(s, 'recover', p, { stage: s.stage }); }
}

function stepEnemy(s, e, dt) {
  if (e.resolved) return;
  e.stateTime += dt; e.startled *= Math.exp(-4 * dt); e.impactCooldown = Math.max(0, e.impactCooldown - dt);
  e.displayHabit = Math.max(0, e.displayHabit - dt * 0.5);
  e.suspicion = clamp((e.displayHabit - 1) / 1.6, 0, 1);
  e.memory = e.memory.filter(m => m.expires > s.time && e.attackCycle - m.cycle < 3);
  e.memoryAngles = e.memory.map(m => m.angle);
  const cfg = CONFIG[e.type];
  const pace = (s.difficulty === 'challenge' ? 1.15 : 1) * (s.assist ? 0.87 : 1);
  let target = targetFor(s, e);
  if (['circle', 'focus', 'gather'].includes(e.state) && e.targetId !== 'player' &&
      (target.scattered || mantleBlocks(s.player, e, target) || reefBlocks(s.reefs, e, target))) {
    e.targetId = 'player'; target = s.player;
  }
  const dx = target.x - e.x, dy = target.y - e.y, dist = length(dx, dy) || 0.001;
  const toward = Math.atan2(dy, dx);
  if (e.state === 'circle') {
    const preferred = e.type === 'boss' ? 16 : e.type === 'rusher' ? 14 : 12;
    const radial = clamp((dist - preferred) * 1.2, -cfg.speed, cfg.speed);
    const side = e.orbitSign * (e.type === 'rusher' ? 2 : 2.7);
    enemyVelocity(s, e, dx / dist * radial - dy / dist * side, dy / dist * radial + dx / dist * side, dt);
    e.angle = turn(e.angle, toward, 3.5, dt);
    const clear = !reefBlocks(s.reefs, e, s.player);
    const bait = e.type !== 'rusher' || s.player.open > 0.53;
    if (e.stateTime > e.wait && dist < (e.type === 'boss' ? 21 : 19) && clear && bait) {
      e.targetId = chooseTarget(s, e); enter(s, e, 'focus');
    }
  } else if (e.state === 'focus') {
    const distanceGoal = e.type === 'boss' ? 14 : 11;
    const radial = clamp((dist - distanceGoal) * 1.8, -2, cfg.speed * 0.8);
    enemyVelocity(s, e, dx / dist * radial, dy / dist * radial, dt);
    e.angle = turn(e.angle, toward, 4.5, dt); e.tell = 0.25 + 0.35 * clamp(e.stateTime / cfg.focus, 0, 1);
    if (e.stateTime >= cfg.focus / pace) {
      e.lockedX = target.x + target.vx * 0.18; e.lockedY = target.y + target.vy * 0.18;
      enter(s, e, 'gather');
    }
  } else if (e.state === 'gather') {
    e.vx *= Math.exp(-7 * dt); e.vy *= Math.exp(-7 * dt);
    // Tracking slows into commitment; this locked trajectory is an honest dodge opportunity.
    if (e.stateTime < cfg.gather * 0.55 / pace) {
      e.lockedX = target.x + target.vx * 0.16; e.lockedY = target.y + target.vy * 0.16;
    }
    const lockedAngle = Math.atan2(e.lockedY - e.y, e.lockedX - e.x);
    e.angle = turn(e.angle, lockedAngle, 5.5, dt); e.tell = 0.6 + 0.4 * clamp(e.stateTime / (cfg.gather / pace), 0, 1);
    if (e.stateTime >= cfg.gather / pace) {
      e.chargeAngle = lockedAngle; e.angle = lockedAngle;
      const speed = cfg.chargeSpeed * pace * (s.stage === 0 ? 0.78 : 1) * (e.type === 'boss' ? 1 + e.hits * 0.04 : 1);
      e.vx = Math.cos(lockedAngle) * speed; e.vy = Math.sin(lockedAngle) * speed;
      enter(s, e, 'commit'); e.tell = 1;
    }
  } else if (e.state === 'commit') {
    e.tell = 1;
    if (e.stateTime > cfg.commit / pace) {
      enter(s, e, 'circle'); e.wait = e.type === 'boss' ? 1.8 : 1.5; e.orbitSign *= -1;
    }
  } else if (e.state === 'recoil') {
    e.vx *= Math.exp(-1.6 * dt); e.vy *= Math.exp(-1.6 * dt);
    if (e.stateTime > 1.2) { enter(s, e, 'circle'); e.wait = 1.65; e.orbitSign *= -1; }
  } else if (e.state === 'stunned') {
    e.stun = Math.max(0, e.stun - dt); e.vx *= Math.exp(-3.5 * dt); e.vy *= Math.exp(-3.5 * dt);
    if (e.stun <= 0) { enter(s, e, 'circle'); e.wait = 1.3; e.orbitSign *= -1; }
  } else if (e.state === 'leaving') {
    const outward = facing(e.x, e.y, e.retreatAngle);
    e.retreatAngle = turn(e.retreatAngle, outward, 1.8, dt);
    e.angle = turn(e.angle, e.retreatAngle, 4, dt);
    e.vx = Math.cos(e.retreatAngle) * (e.type === 'boss' ? 11 : 13);
    e.vy = Math.sin(e.retreatAngle) * (e.type === 'boss' ? 11 : 13);
    if (length(e.x, e.y) > CONFIG.leaveRadius) { e.resolved = true; e.vx = 0; e.vy = 0; }
  }
  e.x += e.vx * dt; e.y += e.vy * dt;
  if (e.state !== 'leaving') {
    for (const r of s.reefs) {
      const previousSpeed = length(e.vx, e.vy), contact = circleContact(e, r, e.radius, r.radius);
      if (contact && e.state === 'commit') {
        if (e.type === 'rusher' && previousSpeed > 8) rusherImpact(s, e, r, Math.atan2(contact.ny, contact.nx));
        else { enter(s, e, 'stunned'); e.stun = 0.8; event(s, 'impact', e, { enemyType: e.type, obstacleId: r.id, strength: 0.6 }); }
      }
    }
    const d = length(e.x, e.y), bound = CONFIG.arenaRadius - e.radius;
    if (d > bound) {
      const nx = e.x / d, ny = e.y / d; e.x = nx * bound; e.y = ny * bound;
      const speed = e.vx * nx + e.vy * ny;
      if (speed > 0) { e.vx -= speed * nx; e.vy -= speed * ny; }
      if (e.state === 'commit') { enter(s, e, 'circle'); e.wait = 1.8; e.orbitSign *= -1; }
    }
  }
  tryDisplay(s, e);
  const apparent = apparentMantle(s.player, e);
  if (e.seen) e.expectedSize = mix(e.expectedSize, apparent.size, 1 - Math.exp(-3.0 * dt));
  if (!e.resolved && e.state !== 'leaving') {
    const bodyDistance = length(e.x - s.player.x, e.y - s.player.y);
    if (bodyDistance < e.radius + s.player.bodyRadius) {
      if (e.state === 'commit' && !e.hitThisCharge) { hurtPlayer(s, e); e.hitThisCharge = true; }
      circleContact(s.player, e, s.player.bodyRadius, e.radius);
    } else compressMantle(s.player, e, dt);
  }
  if (e.state === 'commit') {
    for (const c of s.companions) if (!c.scattered && length(e.x - c.x, e.y - c.y) < e.radius + 1.0) {
      c.scattered = true; c.scatterTimer = 2.0; c.scatterAngle = Math.atan2(c.y - e.y, c.x - e.x);
      s.stats.nearMisses++; event(s, 'scatter', c, { enemyId: e.id });
    }
  }
}

function stepCompanions(s, dt) {
  const p = s.player, heading = length(p.vx, p.vy) > 1.4 ? Math.atan2(p.vy, p.vx) : p.angle;
  const nx = Math.cos(heading), ny = Math.sin(heading);
  for (const c of s.companions) {
    c.scatterTimer = Math.max(0, c.scatterTimer - dt); c.scattered = c.scatterTimer > 0;
    let tx, ty;
    if (c.scattered) { tx = c.x + Math.cos(c.scatterAngle) * 5; ty = c.y + Math.sin(c.scatterAngle) * 5; }
    else {
      const spread = s.phase === 'complete' ? 2.5 : 1.1;
      const offset = (c.index - 1) * spread;
      tx = p.x - nx * (3 + c.index * 0.7) - ny * offset;
      ty = p.y - ny * (3 + c.index * 0.7) + nx * offset;
      tx += Math.sin(s.time * 1.1 + c.index * 2) * 0.25;
      ty += Math.cos(s.time * 0.9 + c.index) * 0.25;
    }
    const dx = tx - c.x, dy = ty - c.y, d = length(dx, dy) || 0.001;
    const speed = c.scattered ? 8 : Math.min(16, d * 3.2 + length(p.vx, p.vy) * 0.35);
    c.vx = mix(c.vx, dx / d * speed, 1 - Math.exp(-5 * dt));
    c.vy = mix(c.vy, dy / d * speed, 1 - Math.exp(-5 * dt));
    c.x += c.vx * dt; c.y += c.vy * dt; c.angle = turn(c.angle, facing(c.vx, c.vy, c.angle), 8, dt);
    for (const reef of s.reefs) circleContact(c, reef, c.radius, reef.radius);
    const bound = CONFIG.arenaRadius - c.radius, distance = length(c.x, c.y);
    if (distance > bound) { c.x *= bound / distance; c.y *= bound / distance; }
    c.coveredBy = s.enemies.filter(e => !e.resolved && !['leaving', 'recoil', 'stunned'].includes(e.state) &&
      length(e.x - c.x, e.y - c.y) < CONFIG.perception.range && !reefBlocks(s.reefs, e, c) && mantleBlocks(p, e, c)).map(e => e.id);
    const covered = c.coveredBy.length > 0;
    if (covered && !c.covered) event(s, 'cover', c, { strength: p.open, observerId: c.coveredBy[0] });
    c.covered = covered; c.ease = mix(c.ease, covered ? 1 : 0, 1 - Math.exp(-5 * dt));
    if (covered) s.stats.shelterSeconds += dt;
  }
}

function enemyContacts(s) {
  for (let i = 0; i < s.enemies.length; i++) for (let j = i + 1; j < s.enemies.length; j++) {
    const a = s.enemies[i], b = s.enemies[j];
    if (a.resolved || b.resolved || a.state === 'leaving' || b.state === 'leaving') continue;
    const dx = a.x - b.x, dy = a.y - b.y, distance = length(dx, dy), separation = a.radius + b.radius;
    if (distance > separation) continue;
    const rusher = a.type === 'rusher' && a.state === 'commit' ? a : b.type === 'rusher' && b.state === 'commit' ? b : null;
    if (rusher) {
      const other = rusher === a ? b : a;
      rusherImpact(s, rusher, other, Math.atan2(rusher.y - other.y, rusher.x - other.x));
      enter(s, other, 'stunned'); other.stun = 1.1;
    }
    const nx = distance > 0.0001 ? dx / distance : 1, ny = distance > 0.0001 ? dy / distance : 0;
    const correction = (separation - distance + 0.002) * 0.5;
    a.x += nx * correction; a.y += ny * correction; b.x -= nx * correction; b.y -= ny * correction;
  }
}

function stepOnce(s, input, dt) {
  if (s.phase === 'recover') return;
  s.time += dt; s.tick++; s.stageTime += dt;
  if (s.phase === 'playing') s.stats.elapsed += dt;
  s.events = s.events.filter(e => s.time - e.time < 2.5).slice(-128);
  for (const w of s.wakes) { w.age += dt; w.x += Math.cos(w.angle) * w.speed * dt; w.y += Math.sin(w.angle) * w.speed * dt; }
  s.wakes = s.wakes.filter(w => w.age < w.life);
  stepPlayer(s, input, dt);
  stepCompanions(s, dt);
  if (s.phase === 'playing') {
    for (const e of s.enemies) { stepEnemy(s, e, dt); if (s.phase === 'recover') break; }
    enemyContacts(s);
    s.progress.stageHits = s.enemies.reduce((n, e) => n + e.hits, 0);
    s.danger = s.enemies.reduce((danger, e) => {
      if (e.resolved || ['leaving', 'recoil', 'stunned'].includes(e.state)) return danger;
      const distance = length(e.x - s.player.x, e.y - s.player.y);
      const stateWeight = e.state === 'commit' ? 1 : e.state === 'gather' ? 0.85 : e.state === 'focus' ? 0.6 : 0.25;
      return Math.max(danger, clamp(1 - distance / 28, 0, 1) * stateWeight);
    }, 0);
    if (s.phase === 'playing' && s.enemies.length && s.enemies.every(e => e.resolved)) {
      s.progress.cleared = Math.max(s.progress.cleared, s.stage + 1);
      if (s.stage === 4) {
        s.phase = 'complete'; s.progress.completed = true; s.stats.completedAt = s.stats.elapsed;
        s.objective = 'There is room for all of you.'; s.danger = 0; event(s, 'complete', s.player, { elapsed: s.stats.elapsed });
      } else {
        if (s.transition < 0) { s.transition = 2.5; event(s, 'breathing', s.player); }
        s.transition -= dt;
        if (s.transition <= 0) beginStage(s, s.stage + 1);
      }
    }
  }
}

export function stepGame(state, input = {}, dt = CONFIG.step) {
  dt = clamp(finite(dt), 0, 0.1);
  if (!dt) return state;
  const steps = Math.max(1, Math.ceil(dt / CONFIG.step));
  for (let i = 0; i < steps; i++) stepOnce(state, input, dt / steps);
  return state;
}
