import { LEVELS, DIFFICULTIES } from './levels.js';

/** Deterministic gameplay authority. No DOM, wall clock, renderer or global RNG. */
export const TUNING = Object.freeze({
  step: 1 / 120, speed: 7.2, acceleration: 78, braking: 96,
  dashSpeed: 19.2, dashTravelTime: 0.25, dashDuration: 0.32, dashCooldown: 0.48,
  listenerRange: 14, listenerCosine: 0.5, inputBuffer: 0.12,
  jab: Object.freeze({ windup: 0.10, active: 0.12, duration: 0.42, length: 2.5, width: 1.05 }),
  sweep: Object.freeze({ windup: 0.16, active: 0.16, duration: 0.62, radius: 2.9 }),
  crossDamage: 3.2, recoveryDamage: 2, counterDamage: 4
});

const EPS = 1e-5;
const TAU = Math.PI * 2;
const HISTORY_LIMIT = 64;
const TYPES = Object.freeze({
  follower: { health: 3, radius: 0.62, speed: 2.55, delay: 1.05, reach: 10.5, width: 1.4, sweep: 3.45, rush: 19, recovery: 0.95, damage: 1 },
  strider: { health: 4, radius: 0.58, speed: 3.2, delay: 1.32, reach: 14, width: 1.2, sweep: 3.8, rush: 24, recovery: 1.20, damage: 1.15 },
  anchor: { health: 6, radius: 0.88, speed: 1.75, delay: 1.55, reach: 6, width: 1.9, sweep: 4.7, rush: 15, recovery: 1.5, damage: 1.5 },
  leader: { health: 36, radius: 1.12, speed: 2.5, delay: 1.35, reach: 13, width: 2.3, sweep: 5.3, rush: 22, recovery: 1.4, damage: 1.4 }
});

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const finite = (n, fallback = 0) => Number.isFinite(n) ? n : fallback;
const integer = (n, fallback = 0, max = 100000000) => clamp(Math.floor(finite(n, fallback)), 0, max);
const approach = (a, b, delta) => a < b ? Math.min(b, a + delta) : Math.max(b, a - delta);
const sq = n => n * n;
const copyHistory = h => Array.isArray(h) ? h.filter(k => k === 'jab' || k === 'sweep').slice(-HISTORY_LIMIT) : [];
const dir = (x, z, fallbackX = 0, fallbackZ = -1) => {
  const d = Math.hypot(x, z);
  return d > EPS ? { x: x / d, z: z / d, d } : { x: fallbackX, z: fallbackZ, d: 0 };
};

export function pointSegmentDistanceSq(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const denom = dx * dx + dz * dz;
  const t = denom > EPS ? clamp(((px - ax) * dx + (pz - az) * dz) / denom, 0, 1) : 0;
  return sq(px - ax - dx * t) + sq(pz - az - dz * t);
}

export function hasLineOfSight(level, ax, az, bx, bz) {
  return !level.obstacles.some(o => pointSegmentDistanceSq(o.x, o.z, ax, az, bx, bz) < sq(o.radius - EPS));
}

function clampToArena(level, actor) {
  const r = actor.radius;
  if (level.shape === 'circle') {
    const limit = Math.max(r, level.radius - r - EPS);
    const d = Math.hypot(actor.x, actor.z);
    if (d > limit) { actor.x *= limit / d; actor.z *= limit / d; }
  } else {
    actor.x = clamp(actor.x, level.bounds.minX + r + EPS, level.bounds.maxX - r - EPS);
    actor.z = clamp(actor.z, level.bounds.minZ + r + EPS, level.bounds.maxZ - r - EPS);
  }
}

/** Small swept disk steps preserve sliding around pillars, including during evades. */
export function moveInArena(level, actor, dx, dz) {
  dx = finite(dx); dz = finite(dz);
  const distance = Math.hypot(dx, dz);
  const increments = Math.max(1, Math.ceil(distance / Math.max(0.08, Math.min(0.18, actor.radius * 0.3))));
  const sx = dx / increments, sz = dz / increments;
  for (let n = 0; n < increments; n++) {
    actor.x += sx; actor.z += sz;
    clampToArena(level, actor);
    for (let pass = 0; pass < 3; pass++) {
      for (const o of level.obstacles) {
        let ox = actor.x - o.x, oz = actor.z - o.z;
        let d = Math.hypot(ox, oz);
        const required = o.radius + actor.radius + EPS;
        if (d >= required) continue;
        if (d < EPS) {
          const back = dir(-sx, -sz, Math.sin((actor.id || 1) * 2.4), Math.cos((actor.id || 1) * 2.4));
          ox = back.x; oz = back.z; d = 1;
        }
        actor.x = o.x + ox / d * required;
        actor.z = o.z + oz / d * required;
      }
      clampToArena(level, actor);
    }
  }
}

/** Clip the shown capsule to exactly the same immovable geometry as bodies. */
function clipRay(level, x, z, dx, dz, maxLength, radius) {
  let length = maxLength;
  for (const o of level.obstacles) {
    const fx = x - o.x, fz = z - o.z;
    const b = fx * dx + fz * dz;
    const c = fx * fx + fz * fz - sq(o.radius + radius);
    const discriminant = b * b - c;
    if (c <= 0 && b < 0) { length = 0; continue; }
    if (discriminant < 0) continue;
    const t = -b - Math.sqrt(discriminant);
    if (t >= 0) length = Math.min(length, Math.max(0, t - EPS));
  }
  if (level.shape === 'circle') {
    const limit = level.radius - radius - EPS;
    const b = x * dx + z * dz;
    const d = b * b - (x * x + z * z - limit * limit);
    if (d >= 0) length = Math.min(length, Math.max(0, -b + Math.sqrt(d)));
  } else {
    const b = level.bounds;
    if (dx > EPS) length = Math.min(length, (b.maxX - radius - EPS - x) / dx);
    else if (dx < -EPS) length = Math.min(length, (b.minX + radius + EPS - x) / dx);
    if (dz > EPS) length = Math.min(length, (b.maxZ - radius - EPS - z) / dz);
    else if (dz < -EPS) length = Math.min(length, (b.minZ + radius + EPS - z) / dz);
  }
  return Math.max(0, length);
}

function insideForRadius(level, p, radius) {
  if (level.shape === 'circle') return Math.hypot(p.x, p.z) <= level.radius - radius - EPS;
  const b = level.bounds;
  return p.x >= b.minX + radius + EPS && p.x <= b.maxX - radius - EPS && p.z >= b.minZ + radius + EPS && p.z <= b.maxZ - radius - EPS;
}

function walkingLineClear(level, a, b, radius) {
  return insideForRadius(level, a, radius) && insideForRadius(level, b, radius) && !level.obstacles.some(o =>
    pointSegmentDistanceSq(o.x, o.z, a.x, a.z, b.x, b.z) < sq(o.radius + radius - EPS));
}

/** A small visibility graph gives departing performers a real route around solid scenery. */
function walkingPath(level, start, destination, radius) {
  if (walkingLineClear(level, start, destination, radius)) return [{ ...destination }];
  const nodes = [{ x: start.x, z: start.z }, { ...destination }];
  const count = 16;
  for (const o of level.obstacles) {
    // Inflating the sample radius also keeps the chords between samples outside the collider.
    const ring = (o.radius + radius + 0.10) / Math.cos(Math.PI / count);
    for (let i = 0; i < count; i++) {
      const angle = i / count * TAU;
      const p = { x: o.x + Math.sin(angle) * ring, z: o.z + Math.cos(angle) * ring };
      if (insideForRadius(level, p, radius) && !level.obstacles.some(other => Math.hypot(p.x - other.x, p.z - other.z) < other.radius + radius)) nodes.push(p);
    }
  }
  const costs = nodes.map(() => Infinity), parents = nodes.map(() => -1), closed = new Set();
  costs[0] = 0;
  for (let iteration = 0; iteration < nodes.length; iteration++) {
    let current = -1;
    for (let i = 0; i < nodes.length; i++) if (!closed.has(i) && Number.isFinite(costs[i]) && (current < 0 || costs[i] < costs[current])) current = i;
    if (current < 0) break;
    if (current === 1) {
      const path = [];
      for (let cursor = 1; cursor !== 0 && cursor >= 0; cursor = parents[cursor]) path.unshift({ ...nodes[cursor] });
      return path;
    }
    closed.add(current);
    for (let next = 0; next < nodes.length; next++) {
      if (closed.has(next) || !walkingLineClear(level, nodes[current], nodes[next], radius)) continue;
      const cost = costs[current] + Math.hypot(nodes[next].x - nodes[current].x, nodes[next].z - nodes[current].z);
      if (cost < costs[next]) { costs[next] = cost; parents[next] = current; }
    }
  }
  return null;
}

function cleanCheckpoint(source = {}) {
  return {
    score: integer(source.score), totalReleased: integer(source.totalReleased, 0, 500),
    history: copyHistory(source.history), bestCombo: integer(source.bestCombo, 0, 10000),
    hitsTaken: integer(source.hitsTaken, 0, 100000), kills: integer(source.kills, 0, 100000),
    perfects: integer(source.perfects, 0, 100000), crossHits: integer(source.crossHits, 0, 100000),
    time: clamp(finite(source.time), 0, 10000000)
  };
}

function cleanSave(saved) {
  if (!saved || typeof saved !== 'object' || saved.version !== 1) return null;
  const levelIndex = integer(saved.levelIndex, 0, LEVELS.length - 1);
  const unlocked = Math.max(levelIndex, integer(saved.unlocked, 0, LEVELS.length - 1));
  const completed = saved.completed === true && levelIndex === LEVELS.length - 1;
  const checkpoints = Array.isArray(saved.checkpoints) ? saved.checkpoints.slice(0, LEVELS.length).map(c => c && typeof c === 'object' ? cleanCheckpoint(c) : null) : [];
  const completion = completed ? cleanCheckpoint(saved.completion && typeof saved.completion === 'object' ? saved.completion : saved) : null;
  // Early private builds stored their final display totals over the final entry.
  // When that entry is unrecoverable, retain the displayed result and use a fresh
  // chapter-replay baseline instead of treating already-earned rewards as an entry.
  if (completed && !saved.completion && (!checkpoints[levelIndex] || checkpoints[levelIndex].score >= completion.score)) checkpoints[levelIndex] = cleanCheckpoint();
  return {
    ...cleanCheckpoint(saved), levelIndex, unlocked,
    difficulty: Object.hasOwn(DIFFICULTIES, saved.difficulty) ? saved.difficulty : 'normal',
    completed, completion,
    seed: integer(saved.seed, 1031, 0xffffffff),
    checkpoints
  };
}

export class Game {
  constructor({ levelIndex = 0, difficulty = 'normal', saved = null, seed = 1031 } = {}) {
    const progress = cleanSave(saved);
    this.seed = progress ? progress.seed : integer(seed, 1031, 0xffffffff);
    this.difficulty = progress?.difficulty || (Object.hasOwn(DIFFICULTIES, difficulty) ? difficulty : 'normal');
    this._settings = DIFFICULTIES[this.difficulty];
    this._events = [];
    this._checkpoints = Array.from({ length: LEVELS.length }, (_, i) => progress?.checkpoints[i] || null);
    const index = progress ? progress.levelIndex : integer(levelIndex, 0, LEVELS.length - 1);
    this._unlocked = Math.max(index, progress?.unlocked || 0);
    const entry = progress?.completed ? this._checkpoints[index] || cleanCheckpoint(progress) : progress || cleanCheckpoint();
    this._enterLevel(index, entry);
    if (progress?.completed) {
      Object.assign(this.state, cleanCheckpoint(progress.completion));
      this.state.mode = 'victory';
      this.state.enemies = [];
      this.state.player.x = this.state.player.prevX = 0;
      this.state.player.z = this.state.player.prevZ = 5;
      this.state.supporters = [];
      this._createSupporters();
      this._victoryEmitted = true;
      this._events = [];
    }
  }

  _snapshot() { return cleanCheckpoint(this.state); }

  _emit(type, x = this.state.player.x, z = this.state.player.z, extra = {}) {
    this._events.push({ type, x, z, ...extra });
    // Main drains once per rendered frame. This bound also protects abandoned QA clients.
    if (this._events.length > 4096) this._events.splice(0, this._events.length - 4096);
  }

  takeEvents() { const events = this._events; this._events = []; return events; }

  setDifficulty(name) {
    if (!Object.hasOwn(DIFFICULTIES, name)) return false;
    const p = this.state.player;
    const ratio = p.maxHealth > 0 ? clamp(p.health / p.maxHealth, 0, 1) : 1;
    this.difficulty = name;
    this._settings = DIFFICULTIES[name];
    p.maxHealth = this._settings.maxHealth;
    p.health = ratio * p.maxHealth;
    // Existing telegraphs retain their committed duration. Only future replies use the setting.
    return true;
  }

  _enterLevel(index, entry) {
    const level = LEVELS[index];
    const base = cleanCheckpoint(entry);
    this._entryCheckpoint = cleanCheckpoint(base);
    this._checkpoints[index] = cleanCheckpoint(base);
    this._events = [];
    this._nextEnemyId = 1;
    this._nextAttackId = 1;
    this._hitIds = new Map();
    this._inputBuffer = null;
    this._dashCooldown = 0;
    this._playerStrike = null;
    this._waveTimer = -1;
    this._clearEmitted = false;
    this._victoryEmitted = false;
    this._comboTimer = 0;
    this._supportTimer = 6;
    this._supportCursor = 0;
    this._bossCursor = 0;
    this.state = {
      mode: 'playing', time: base.time, stageTime: 0,
      levelIndex: index, level, waveIndex: 0, score: base.score, combo: 0, bestCombo: base.bestCombo,
      totalReleased: base.totalReleased, releasedThisLevel: 0, hitsTaken: base.hitsTaken,
      kills: base.kills, unlocked: this._unlocked, perfects: base.perfects, crossHits: base.crossHits,
      history: base.history.slice(), bossPhrase: [], bossPhraseIndex: 0,
      player: {
        id: 0, x: level.spawn.x, z: level.spawn.z, prevX: level.spawn.x, prevZ: level.spawn.z,
        vx: 0, vz: 0, facing: Math.PI, radius: 0.52, health: this._settings.maxHealth,
        maxHealth: this._settings.maxHealth, action: 'idle', actionTime: 0, actionDuration: 1,
        actionProgress: 0, invuln: 0, counterTime: 0, dashReady: true,
        _dashX: 0, _dashZ: -1, _impulseX: 0, _impulseZ: 0, _attackFacing: Math.PI
      },
      enemies: [], attacks: [], supporters: []
    };
    this._spawnWave(0, false);
    this._createSupporters();
    this._updateListening();
  }

  _spawnEnemy(def, wave) {
    const type = Object.hasOwn(TYPES, def.type) ? def.type : 'follower';
    const t = TYPES[type], id = this._nextEnemyId++;
    const enemy = {
      id, type, x: def.x, z: def.z, prevX: def.x, prevZ: def.z, vx: 0, vz: 0,
      facing: 0, radius: t.radius, health: t.health, maxHealth: t.health,
      phase: 'approach', phaseTime: 0, phaseDuration: 1, action: 'idle', actionTime: 0,
      actionDuration: 1, actionProgress: 0, echo: null, alive: true, released: false,
      bossPhase: type === 'leader' ? 1 : 0, listening: false,
      hitFlash: 0, guardFlash: 0, releaseTargetX: null, releaseTargetZ: null, releaseArrived: false,
      _delayOffset: finite(def.delayOffset), _idleTime: 0, _pressureWait: 1.1 + (id % 3) * 0.22,
      _impulseX: 0, _impulseZ: 0, _staggerCooldown: 0, _pendingPhase: 0,
      _finishExecute: false, _wave: wave, _spawnGrace: wave > 0 ? 0.7 : 0,
      _personality: ((this.seed ^ Math.imul(id, 1597334677)) >>> 0) / 0x100000000
    };
    moveInArena(this.state.level, enemy, 0, 0);
    const safe = this._safeSpawnPosition(enemy.x, enemy.z, enemy.radius, enemy.id);
    enemy.x = safe.x; enemy.z = safe.z;
    enemy.prevX = enemy.x; enemy.prevZ = enemy.z;
    this.state.enemies.push(enemy);
    if (type === 'leader') this._setBossPhase(enemy, 1);
    return enemy;
  }

  _safeSpawnPosition(x, z, radius, id) {
    const s = this.state, p = s.player;
    const occupied = s.enemies.filter(e => e.id !== id && (e.alive || e.released));
    const safe = candidate => insideForRadius(s.level, candidate, radius)
      && Math.hypot(candidate.x - p.x, candidate.z - p.z) >= radius + p.radius + 0.65
      && !s.level.obstacles.some(o => Math.hypot(candidate.x - o.x, candidate.z - o.z) < radius + o.radius + EPS)
      && !occupied.some(e => Math.hypot(candidate.x - e.x, candidate.z - e.z) < radius + e.radius + 0.30);
    const source = { id, x, z, radius };
    moveInArena(s.level, source, 0, 0);
    if (safe(source)) return source;
    const away = Math.atan2(x - p.x, z - p.z);
    for (let ring = 1; ring <= 32; ring++) {
      for (let i = 0; i < 24; i++) {
        const direction = away + (i % 2 ? -1 : 1) * Math.ceil(i / 2) / 24 * TAU;
        const candidate = { id, radius, x: x + Math.sin(direction) * ring * 1.05, z: z + Math.cos(direction) * ring * 1.05 };
        moveInArena(s.level, candidate, 0, 0);
        if (safe(candidate)) return candidate;
      }
    }
    // Authored rooms have far more area than actors. The fallback is still inside solid bounds.
    return source;
  }

  _spawnWave(index, announce = true) {
    this.state.waveIndex = index;
    this._waveTimer = -1;
    this.state.level.waves[index].forEach(d => this._spawnEnemy(d, index));
    if (announce) this._emit('wave', 0, 0, { value: index + 1, text: `Exchange ${index + 1}` });
  }

  _createSupporters() {
    if (this.state.levelIndex < 6 || this.state.totalReleased < 1) return;
    const count = Math.min(3, this.state.totalReleased);
    const level = this.state.level;
    for (let i = 0; i < count; i++) {
      const angle = Math.PI * 0.60 + i * Math.PI * 0.4;
      const r = level.shape === 'circle' ? level.radius - 2 : Math.min(level.bounds.maxX, level.bounds.maxZ) - 1.6;
      const supporter = { id: 10000 + i, x: Math.sin(angle) * r, z: Math.cos(angle) * r, phase: 'ready', phaseTime: 0, cooldown: 6, radius: 0.55 };
      moveInArena(level, supporter, 0, 0);
      this.state.supporters.push(supporter);
    }
  }

  restartLevel() {
    this._unlocked = Math.max(this._unlocked, this.state.unlocked);
    this._enterLevel(this.state.levelIndex, this._entryCheckpoint);
    return true;
  }

  loadLevel(index) {
    if (!Number.isInteger(index) || index < 0 || index >= LEVELS.length || index > this.state.unlocked) return false;
    const entry = this._checkpoints[index] || cleanCheckpoint();
    this._enterLevel(index, entry);
    return true;
  }

  nextLevel() {
    if (this.state.mode !== 'clear') return false;
    if (this.state.levelIndex === LEVELS.length - 1) {
      this.state.mode = 'victory';
      this.state.attacks = [];
      if (!this._victoryEmitted) {
        this._victoryEmitted = true;
        this._emit('victory', 0, 0, { value: this.state.totalReleased, text: 'Your own step.' });
      }
      return true;
    }
    this._enterLevel(this.state.levelIndex + 1, this._snapshot());
    return true;
  }

  getSave() {
    const s = this.state;
    const cleared = s.mode === 'clear' || s.mode === 'victory';
    const completed = cleared && s.levelIndex === LEVELS.length - 1;
    const target = cleared && !completed ? s.levelIndex + 1 : s.levelIndex;
    const checkpoint = cleared && !completed ? this._snapshot() : cleanCheckpoint(this._entryCheckpoint);
    const completion = completed ? this._snapshot() : null;
    const checkpoints = this._checkpoints.map(c => c ? cleanCheckpoint(c) : null);
    checkpoints[target] = cleanCheckpoint(checkpoint);
    return {
      version: 1, levelIndex: target, unlocked: Math.max(this._unlocked, target),
      ...checkpoint, difficulty: this.difficulty, seed: this.seed, completed, completion, checkpoints
    };
  }

  /** The host supplies 1/120s. Bounded subdivision also makes isolated long-step tests safe. */
  step(dt, input = {}) {
    if (!Number.isFinite(dt) || dt <= 0 || this.state.mode === 'dead') return;
    const duration = Math.min(dt, 0.25);
    const steps = Math.max(1, Math.ceil(duration / TUNING.step - 1e-9));
    const h = duration / steps;
    for (let i = 0; i < steps; i++) {
      this._step(h, i === 0 ? input : { ...input, jab: false, sweep: false, dash: false });
      if (this.state.mode === 'dead') break;
    }
  }

  _step(dt, input) {
    const s = this.state;
    s.time += dt;
    if (s.mode === 'playing') s.stageTime += dt;
    const all = [s.player, ...s.enemies];
    for (const a of all) { a.prevX = a.x; a.prevZ = a.z; }
    this._updatePlayer(dt, input, s.mode === 'playing');
    if (s.mode !== 'playing') {
      for (const e of s.enemies) {
        e.phaseTime += dt; e.actionTime += dt;
        if (e.released) this._updateReleased(e, dt);
      }
      return;
    }
    this._comboTimer = Math.max(0, this._comboTimer - dt);
    if (this._comboTimer === 0) s.combo = 0;
    for (const e of s.enemies) this._updateEnemy(e, dt);
    this._resolveAttacks(dt);
    for (const e of s.enemies) {
      if (e._finishExecute && e.alive) {
        e._finishExecute = false;
        this._setPhase(e, 'recover', TYPES[e.type].recovery + (e.type === 'leader' ? 0.12 : 0));
        e.echo = null;
        this._removeOwnerAttacks(e.id);
      }
    }
    if (s.mode === 'dead') return;
    this._updateSupporters(dt);
    this._updateListening();
    if (!s.enemies.some(e => e.alive)) {
      if (this._waveTimer < 0) this._waveTimer = 1.1;
      this._waveTimer -= dt;
      if (this._waveTimer <= 0) {
        if (s.waveIndex + 1 < s.level.waves.length) this._spawnWave(s.waveIndex + 1);
        else this._clearLevel();
      }
    } else this._waveTimer = -1;
  }

  _setPlayerAction(action, duration) {
    const p = this.state.player;
    p.action = action; p.actionTime = 0; p.actionDuration = duration; p.actionProgress = 0;
  }

  _updatePlayer(dt, input, canFight) {
    const s = this.state, p = s.player;
    p.invuln = Math.max(0, p.invuln - dt);
    p.counterTime = Math.max(0, p.counterTime - dt);
    this._dashCooldown = Math.max(0, this._dashCooldown - dt);
    p.dashReady = this._dashCooldown <= 0;
    if (this._inputBuffer) {
      this._inputBuffer.remaining -= dt;
      if (this._inputBuffer.remaining <= 0) this._inputBuffer = null;
    }
    let mx = finite(input.moveX), mz = finite(input.moveZ);
    const magnitude = Math.hypot(mx, mz);
    if (magnitude > 1) { mx /= magnitude; mz /= magnitude; }
    const attacking = p.action === 'jab' || p.action === 'sweep';
    if (!attacking) {
      if (Number.isFinite(input.aimX) && Number.isFinite(input.aimZ) && Math.hypot(input.aimX - p.x, input.aimZ - p.z) > 0.12) {
        p.facing = Math.atan2(input.aimX - p.x, input.aimZ - p.z);
      } else if (magnitude > 0.08) p.facing = Math.atan2(mx, mz);
    }
    if (canFight && (input.jab || input.sweep)) this._inputBuffer = { kind: input.sweep ? 'sweep' : 'jab', remaining: TUNING.inputBuffer };
    const canEvade = p.action !== 'dead' && (p.action !== 'hurt' || p.actionTime > 0.07) && (p.action !== 'dash');
    if (input.dash && this._dashCooldown <= 0 && canEvade) {
      const d = magnitude > 0.08 ? dir(mx, mz) : { x: -Math.sin(p.facing), z: -Math.cos(p.facing) };
      p._dashX = d.x; p._dashZ = d.z;
      this._setPlayerAction('dash', TUNING.dashDuration);
      this._dashCooldown = TUNING.dashCooldown;
      this._playerStrike = null;
      this._removeOwnerAttacks(0);
      this._emit('dash');
    }
    const ready = p.action === 'idle' || p.action === 'run' || p.actionTime >= p.actionDuration;
    if (ready && this._inputBuffer && canFight) this._startPlayerStrike(this._inputBuffer.kind);
    else if (ready && p.action !== 'idle' && p.action !== 'run') this._setPlayerAction(magnitude > 0.08 ? 'run' : 'idle', 1);
    p.actionTime += dt;
    p.actionProgress = clamp(p.actionTime / Math.max(0.001, p.actionDuration), 0, 1);
    let desiredX = mx * TUNING.speed, desiredZ = mz * TUNING.speed;
    if (p.action === 'dash' && p.actionTime <= TUNING.dashTravelTime) {
      p.vx = p._dashX * TUNING.dashSpeed; p.vz = p._dashZ * TUNING.dashSpeed;
      if (p.actionTime >= 0.025 && p.actionTime <= 0.23) p.invuln = Math.max(p.invuln, dt * 1.6);
    } else {
      let control = 1;
      if (p.action === 'jab' || p.action === 'sweep') control = p.actionTime < TUNING[p.action].windup + TUNING[p.action].active ? 0.65 : 0.88;
      if (p.action === 'hurt') control = 0.4;
      desiredX *= control; desiredZ *= control;
      const accel = magnitude > 0.08 ? TUNING.acceleration : TUNING.braking;
      p.vx = approach(p.vx, desiredX, accel * dt);
      p.vz = approach(p.vz, desiredZ, accel * dt);
    }
    p._impulseX *= Math.exp(-13 * dt); p._impulseZ *= Math.exp(-13 * dt);
    let lunge = 0;
    if (p.action === 'jab' && p.actionTime < 0.13) lunge = 2.4;
    moveInArena(s.level, p, (p.vx + p._impulseX + Math.sin(p.facing) * lunge) * dt, (p.vz + p._impulseZ + Math.cos(p.facing) * lunge) * dt);
    if (p.action !== 'dash') {
      for (const e of s.enemies) {
        if (!e.alive || e.phase === 'execute' || e._spawnGrace > 0) continue;
        const d = dir(p.x - e.x, p.z - e.z, Math.sin(p.facing), Math.cos(p.facing));
        const overlap = p.radius + e.radius - d.d;
        if (overlap > 0) moveInArena(s.level, p, d.x * overlap, d.z * overlap);
      }
    }
    if (p.action === 'idle' || p.action === 'run') {
      p.action = Math.hypot(p.vx, p.vz) > 0.15 ? 'run' : 'idle';
    }
    if (this._playerStrike && canFight) {
      const st = this._playerStrike, tune = TUNING[st.kind];
      if (p.action !== st.kind || p.actionTime >= tune.windup + tune.active) {
        this._removeOwnerAttacks(0); this._playerStrike = null;
      } else if (p.actionTime >= tune.windup) {
        let attack = s.attacks.find(a => a.id === st.id);
        if (!attack) {
          attack = { id: st.id, ownerId: 0, kind: st.kind, x: p.x, z: p.z, dx: Math.sin(st.facing), dz: Math.cos(st.facing), length: tune.length || 0, width: tune.width || 0, radius: tune.radius || 0, age: 0, duration: tune.active, counter: st.counter };
          s.attacks.push(attack); this._hitIds.set(attack.id, new Set());
        }
        attack.x = p.x; attack.z = p.z; attack.age = p.actionTime - tune.windup;
        if (attack.kind === 'jab') attack.length = clipRay(s.level, p.x, p.z, attack.dx, attack.dz, tune.length, tune.width / 2);
      }
    }
  }

  _startPlayerStrike(kind) {
    const s = this.state, p = s.player;
    this._inputBuffer = null;
    this._removeOwnerAttacks(0);
    this._setPlayerAction(kind, TUNING[kind].duration);
    p._attackFacing = p.facing;
    this._playerStrike = { id: this._nextAttackId++, kind, facing: p.facing, counter: p.counterTime > 0 };
    s.history.push(kind);
    if (s.history.length > HISTORY_LIMIT) s.history.splice(0, s.history.length - HISTORY_LIMIT);
    this._emit(kind, p.x, p.z, { kind });
    for (const e of this._eligibleEnemies()) {
      const answer = e.type === 'leader' ? this._nextBossKind() : kind;
      this._startEcho(e, answer, false);
    }
  }

  _eligibleEnemies() {
    const s = this.state, p = s.player;
    const fx = Math.sin(p.facing), fz = Math.cos(p.facing);
    return s.enemies.filter(e => {
      if (!e.alive || e.echo || e.phase !== 'approach' || e._spawnGrace > 0) return false;
      const d = dir(e.x - p.x, e.z - p.z);
      return d.d <= TUNING.listenerRange && (d.d < 0.1 || d.x * fx + d.z * fz >= TUNING.listenerCosine) && hasLineOfSight(s.level, p.x, p.z, e.x, e.z);
    }).sort((a, b) => sq(a.x - p.x) + sq(a.z - p.z) - sq(b.x - p.x) - sq(b.z - p.z) || a.id - b.id).slice(0, s.level.maxListeners);
  }

  _updateListening() {
    const ids = new Set(this._eligibleEnemies().map(e => e.id));
    for (const e of this.state.enemies) e.listening = ids.has(e.id);
  }

  _setPhase(e, phase, duration = 1) {
    e.phase = phase; e.phaseTime = 0; e.phaseDuration = duration;
    e.actionTime = 0; e.actionDuration = duration; e.actionProgress = 0;
    if (phase === 'approach') e.action = 'run';
    else if (phase === 'recover') e.action = 'idle';
    else if (phase === 'hurt') e.action = 'hurt';
    else if (phase === 'dead' || phase === 'released') e.action = 'dead';
    else if (e.echo) e.action = e.echo.kind;
  }

  _startEcho(e, kind, pressure = false) {
    if (!e.alive || e.echo || e.phase !== 'approach') return false;
    const s = this.state, p = s.player, t = TYPES[e.type];
    const d = dir(p.x - e.x, p.z - e.z, Math.sin(e.facing), Math.cos(e.facing));
    const phaseScale = e.type === 'leader' ? 1 - (e.bossPhase - 1) * 0.06 : 1;
    const total = Math.max(0.68, (t.delay * s.level.delayScale * this._settings.delayScale + e._delayOffset + (pressure ? 0.2 : 0)) * phaseScale);
    const width = t.width;
    const maxLength = pressure ? Math.min(t.reach, 3.4) : t.reach;
    const desiredLength = Math.min(maxLength, Math.max(2.7, d.d + 1.1));
    const length = kind === 'jab' ? clipRay(s.level, e.x, e.z, d.x, d.z, desiredLength, Math.max(e.radius, width / 2)) : 0;
    e.echo = {
      kind, originX: e.x, originZ: e.z, targetX: p.x, targetZ: p.z, dirX: d.x, dirZ: d.z,
      length, width, radius: kind === 'sweep' ? t.sweep + (e.type === 'leader' ? (e.bossPhase - 1) * 0.2 : 0) : width / 2,
      remaining: total, total, locked: false, pressure
    };
    e.vx = 0; e.vz = 0; e._impulseX = 0; e._impulseZ = 0;
    e.facing = Math.atan2(d.x, d.z); e._idleTime = 0;
    this._setPhase(e, 'windup', total);
    return true;
  }

  _updateEnemy(e, dt) {
    e.phaseTime += dt; e.actionTime = e.phaseTime;
    e.hitFlash = Math.max(0, finite(e.hitFlash) - dt);
    e.guardFlash = Math.max(0, finite(e.guardFlash) - dt);
    e.actionProgress = clamp(e.phaseTime / Math.max(0.001, e.phaseDuration), 0, 1);
    if (!e.alive) { if (e.released) this._updateReleased(e, dt); return; }
    const s = this.state, p = s.player, t = TYPES[e.type];
    const previousGrace = e._spawnGrace;
    e._spawnGrace = Math.max(0, e._spawnGrace - dt);
    if (previousGrace > 0 && e._spawnGrace === 0) {
      const overlaps = Math.hypot(e.x - p.x, e.z - p.z) < e.radius + p.radius + 0.05
        || s.enemies.some(other => other !== e && other.alive && Math.hypot(e.x - other.x, e.z - other.z) < e.radius + other.radius + 0.05);
      if (overlaps) {
        const safe = this._safeSpawnPosition(e.x, e.z, e.radius, e.id);
        e.x = e.prevX = safe.x; e.z = e.prevZ = safe.z;
      }
    }
    e._staggerCooldown = Math.max(0, e._staggerCooldown - dt);
    if (e.phase === 'windup') {
      const echo = e.echo;
      if (!echo) { this._setPhase(e, 'recover', 0.4); return; }
      e.x = echo.originX; e.z = echo.originZ; e.vx = 0; e.vz = 0;
      echo.remaining = Math.max(0, echo.total - e.phaseTime);
      if (!echo.locked && echo.remaining <= 0.48) {
        echo.locked = true;
        this._emit('lock', e.x, e.z, { enemyId: e.id, kind: echo.kind, value: echo.remaining });
      }
      if (echo.remaining <= EPS) this._executeEcho(e);
      return;
    }
    if (e.phase === 'execute') {
      const echo = e.echo;
      if (!echo) { this._setPhase(e, 'recover', 0.7); return; }
      if (echo.kind === 'jab') {
        const travel = Math.max(0, echo.length - 0.65);
        const f = clamp(e.phaseTime / e.phaseDuration, 0, 1);
        const nx = echo.originX + echo.dirX * travel * f, nz = echo.originZ + echo.dirZ * travel * f;
        e.vx = (nx - e.x) / dt; e.vz = (nz - e.z) / dt;
        e.x = nx; e.z = nz;
      } else { e.x = echo.originX; e.z = echo.originZ; e.vx = 0; e.vz = 0; }
      const a = s.attacks.find(a => a.ownerId === e.id);
      if (a) a.age = Math.min(e.phaseTime, a.duration);
      if (e.phaseTime + EPS >= e.phaseDuration) e._finishExecute = true;
      return;
    }
    e._impulseX *= Math.exp(-10 * dt); e._impulseZ *= Math.exp(-10 * dt);
    if (e.phase === 'recover' || e.phase === 'hurt') {
      moveInArena(s.level, e, e._impulseX * dt, e._impulseZ * dt);
      e.vx = e._impulseX; e.vz = e._impulseZ;
      if (e.phaseTime >= e.phaseDuration) {
        if (e._pendingPhase) this._setBossPhase(e, e._pendingPhase);
        else this._setPhase(e, 'approach', 1);
      }
      return;
    }
    if (e._pendingPhase) { this._setBossPhase(e, e._pendingPhase); return; }
    const d = dir(p.x - e.x, p.z - e.z);
    e.facing = Math.atan2(d.x, d.z);
    const comfort = e.type === 'leader' ? 5 : e.type === 'anchor' ? 3 : 2.5;
    let vx = 0, vz = 0;
    if (d.d > comfort + 0.25) { vx = d.x * t.speed; vz = d.z * t.speed; }
    else if (d.d < comfort - 0.7) { vx = -d.x * t.speed * 0.55; vz = -d.z * t.speed * 0.55; }
    else {
      const side = e.id % 2 ? 1 : -1;
      vx = -d.z * 0.48 * side; vz = d.x * 0.48 * side;
    }
    // Deterministic separation only changes bodies which have not made a commitment.
    for (const other of s.enemies) {
      if (other.id === e.id || !other.alive || other._spawnGrace > 0) continue;
      const separation = dir(e.x - other.x, e.z - other.z, e.id < other.id ? -1 : 1, 0);
      const desired = e.radius + other.radius + 0.45;
      if (separation.d < desired) {
        const push = (desired - separation.d) * 3.8;
        vx += separation.x * push; vz += separation.z * push;
      }
    }
    const speed = Math.hypot(vx, vz);
    if (speed > t.speed * 1.4) { vx *= t.speed * 1.4 / speed; vz *= t.speed * 1.4 / speed; }
    if (e._spawnGrace > 0) { vx *= 0.2; vz *= 0.2; }
    moveInArena(s.level, e, (vx + e._impulseX) * dt, (vz + e._impulseZ) * dt);
    e.vx = (e.x - e.prevX) / dt; e.vz = (e.z - e.prevZ) / dt;
    e.action = Math.hypot(e.vx, e.vz) > 0.1 ? 'run' : 'idle';
    e._idleTime += dt;
    const activeCount = s.enemies.filter(a => a.alive && (a.phase === 'windup' || a.phase === 'execute')).length;
    if (e._spawnGrace <= 0 && activeCount < s.level.maxListeners && hasLineOfSight(s.level, e.x, e.z, p.x, p.z)) {
      if (e.type === 'leader' && d.d <= 8 && e._idleTime >= 1.0) this._startEcho(e, this._nextBossKind(), false);
      else if (d.d <= 3.5 && e._idleTime >= e._pressureWait) this._startEcho(e, 'jab', true);
    }
  }

  _executeEcho(e) {
    const echo = e.echo, t = TYPES[e.type];
    const duration = echo.kind === 'jab' ? Math.max(0.18, Math.max(0, echo.length - 0.65) / t.rush) : 0.28 + (e.type === 'anchor' ? 0.12 : 0);
    this._setPhase(e, 'execute', duration);
    echo.remaining = 0; echo.locked = true;
    const attack = {
      id: this._nextAttackId++, ownerId: e.id, kind: echo.kind,
      x: echo.originX, z: echo.originZ, dx: echo.dirX, dz: echo.dirZ,
      length: echo.length, width: echo.width, radius: echo.radius, age: 0, duration
    };
    this.state.attacks.push(attack); this._hitIds.set(attack.id, new Set());
    this._emit('echo', e.x, e.z, { enemyId: e.id, kind: echo.kind, value: echo.pressure ? 0 : 1 });
  }

  _removeOwnerAttacks(ownerId) {
    const removing = this.state.attacks.filter(a => a.ownerId === ownerId);
    removing.forEach(a => this._hitIds.delete(a.id));
    this.state.attacks = this.state.attacks.filter(a => a.ownerId !== ownerId);
  }

  _resolveAttacks() {
    const s = this.state, p = s.player;
    for (const a of [...s.attacks]) {
      const hits = this._hitIds.get(a.id);
      if (!hits) continue;
      if (a.ownerId === 0) {
        for (const e of s.enemies) {
          if (!e.alive || hits.has(e.id)) continue;
          const hit = a.kind === 'jab'
            ? pointSegmentDistanceSq(e.x, e.z, a.x, a.z, a.x + a.dx * a.length, a.z + a.dz * a.length) <= sq(a.width / 2 + e.radius)
            : sq(e.x - a.x) + sq(e.z - a.z) <= sq(a.radius + e.radius);
          if (!hit || !hasLineOfSight(s.level, a.x, a.z, e.x, e.z)) continue;
          hits.add(e.id);
          const vulnerable = e.phase === 'recover';
          const amount = a.counter ? TUNING.counterDamage : vulnerable ? TUNING.recoveryDamage : 1;
          const applied = this._damageEnemy(e, amount, false, a.kind, a.x, a.z, a.counter || vulnerable);
          this._emit('hit', e.x, e.z, { enemyId: e.id, targetId: e.id, amount: applied, requestedAmount: amount, guarded: applied + EPS < amount, kind: a.kind, value: applied });
          if (a.counter && applied > 0) p.counterTime = 0;
          if (e.alive && e.phase !== 'windup' && e.phase !== 'execute') {
            const force = a.kind === 'sweep' ? 8.5 : 4.6;
            const away = dir(e.x - a.x, e.z - a.z, a.dx, a.dz);
            e._impulseX += away.x * force; e._impulseZ += away.z * force;
            if (e.phase === 'approach' && e._staggerCooldown <= 0) {
              this._setPhase(e, 'hurt', 0.16); e._staggerCooldown = 0.8;
            }
          }
        }
        continue;
      }
      const owner = s.enemies.find(e => e.id === a.ownerId);
      if (!owner?.alive || owner.phase !== 'execute') continue;
      for (const target of [p, ...s.enemies]) {
        if (target.id === a.ownerId || (target.id !== 0 && !target.alive) || hits.has(target.id)) continue;
        let distanceSq, threshold;
        if (a.kind === 'sweep') {
          distanceSq = sq(target.x - a.x) + sq(target.z - a.z);
          threshold = a.radius + target.radius;
        } else {
          // Relative swept contact detects a dash crossing a rushing body between ticks.
          distanceSq = pointSegmentDistanceSq(0, 0,
            owner.prevX - target.prevX, owner.prevZ - target.prevZ,
            owner.x + a.dx * 0.65 - target.x, owner.z + a.dz * 0.65 - target.z);
          threshold = a.width / 2 + target.radius;
        }
        const visible = hasLineOfSight(s.level, a.x, a.z, target.x, target.z);
        if (!visible) continue;
        const evading = target.id === 0 && p.action === 'dash' && p.actionTime >= 0.025 && p.actionTime <= 0.24;
        if (evading && distanceSq <= sq(threshold + 0.55)) {
          hits.add(0);
          p.counterTime = Math.max(p.counterTime, 2.2);
          p.invuln = Math.max(p.invuln, 0.18);
          s.perfects++;
          this._addCombo(); s.score += 60;
          this._emit('perfect', p.x, p.z, { enemyId: owner.id, kind: a.kind, value: s.combo, text: 'Your opening' });
          continue;
        }
        if (distanceSq > threshold * threshold) continue;
        hits.add(target.id);
        if (target.id === 0) {
          if (p.invuln <= 0) this._hurtPlayer(TYPES[owner.type].damage * this._settings.damageScale, a.dx, a.dz, owner.id);
        } else {
          const applied = this._damageEnemy(target, TUNING.crossDamage + (owner.type === 'anchor' ? 0.8 : 0), true, a.kind, owner.x, owner.z);
          s.crossHits++;
          this._addCombo(); s.score += 90;
          this._emit('crosshit', target.x, target.z, { enemyId: target.id, ownerId: owner.id, targetId: target.id, amount: applied, kind: a.kind, value: s.combo });
        }
      }
    }
  }

  _addCombo() {
    const s = this.state;
    s.combo++; s.bestCombo = Math.max(s.bestCombo, s.combo); this._comboTimer = 5;
  }

  _damageEnemy(e, amount, cross, kind, sourceX, sourceZ, earned = false) {
    if (!e.alive) return 0;
    const previousHealth = e.health;
    let health = Math.max(0, e.health - amount);
    const committed = e.phase === 'windup' || e.phase === 'execute';
    if (!cross && !earned && committed && e.type !== 'leader') health = Math.max(Math.min(previousHealth, 1), health);
    if (e.type === 'leader' && e.bossPhase < 3) {
      const threshold = e.maxHealth * (3 - e.bossPhase) / 3;
      if (health <= threshold) { health = threshold; e._pendingPhase = e.bossPhase + 1; }
    }
    e.health = health;
    const applied = Math.max(0, previousHealth - health);
    this.state.score += Math.round(applied * 10);
    e.hitFlash = 0.16;
    if (!cross && applied + EPS < amount) e.guardFlash = 0.2;
    if (health <= 0) {
      e.alive = false; e.released = cross; e.echo = null;
      e.vx = 0; e.vz = 0; e._impulseX = 0; e._impulseZ = 0;
      this._setPhase(e, cross ? 'released' : 'dead', 1.1);
      this._removeOwnerAttacks(e.id);
      this.state.kills++;
      if (cross) {
        this.state.totalReleased++; this.state.releasedThisLevel++;
        this.state.score += 160;
        this._startReleased(e);
        this._emit('release', e.x, e.z, { enemyId: e.id, kind, value: this.state.totalReleased });
      } else {
        this.state.score += 100;
        this._emit('defeat', e.x, e.z, { enemyId: e.id, kind });
      }
      // Killing the leader closes its phrase; remaining companions still have to resolve.
    }
    return applied;
  }

  _startReleased(e) {
    const s = this.state, level = s.level, stations = [];
    const inset = e.radius + 1.15;
    if (level.shape === 'circle') {
      for (let i = 0; i < 32; i++) {
        const angle = i / 32 * TAU;
        stations.push({ x: Math.sin(angle) * (level.radius - inset), z: Math.cos(angle) * (level.radius - inset) });
      }
    } else {
      const b = level.bounds;
      for (let i = 0; i < 10; i++) {
        const t = (i + 0.5) / 10;
        const x = b.minX + inset + (b.maxX - b.minX - inset * 2) * t;
        const z = b.minZ + inset + (b.maxZ - b.minZ - inset * 2) * t;
        stations.push({ x, z: b.minZ + inset }, { x, z: b.maxZ - inset }, { x: b.minX + inset, z }, { x: b.maxX - inset, z });
      }
    }
    const available = stations.filter(p =>
      Math.hypot(p.x - level.exit.x, p.z - level.exit.z) > level.exit.radius + e.radius + 0.4
      && !level.obstacles.some(o => Math.hypot(p.x - o.x, p.z - o.z) < o.radius + e.radius + 0.1)
      && !s.supporters.some(a => Math.hypot(p.x - a.x, p.z - a.z) < e.radius + 1)
      && !s.enemies.some(a => a !== e && a.released && Number.isFinite(a.releaseTargetX) && Math.hypot(p.x - a.releaseTargetX, p.z - a.releaseTargetZ) < e.radius + a.radius + 0.3));
    available.sort((a, b) => sq(a.x - e.x) + sq(a.z - e.z) - sq(b.x - e.x) - sq(b.z - e.z));
    e._releasePath = [];
    for (const station of available) {
      const path = walkingPath(level, e, station, e.radius);
      if (!path) continue;
      e.releaseTargetX = station.x; e.releaseTargetZ = station.z;
      e._releasePath = path;
      break;
    }
    e._releaseWaypoint = 0;
    e.releaseArrived = e._releasePath.length === 0;
    e.action = 'idle'; e.actionTime = 0; e.actionDuration = 1;
    e._releaseWait = 0.36 + (e.id % 3) * 0.06;
  }

  _updateReleased(e, dt) {
    e.vx = 0; e.vz = 0;
    if (e.releaseArrived || e.phaseTime < (e._releaseWait || 0.4)) { e.action = 'idle'; return; }
    const path = e._releasePath || [];
    while (e._releaseWaypoint < path.length && Math.hypot(path[e._releaseWaypoint].x - e.x, path[e._releaseWaypoint].z - e.z) < 0.13) e._releaseWaypoint++;
    if (e._releaseWaypoint >= path.length) {
      e.releaseArrived = true; e.action = 'idle';
      e.facing = Math.atan2(-e.x, -e.z);
      return;
    }
    const point = path[e._releaseWaypoint];
    const d = dir(point.x - e.x, point.z - e.z);
    const speed = e.type === 'anchor' || e.type === 'leader' ? 1.95 : 2.35;
    const travel = Math.min(d.d, speed * dt);
    const p = this.state.player;
    const approachingPlayer = (p.x - e.x) * d.x + (p.z - e.z) * d.z > 0;
    if (approachingPlayer && Math.hypot(e.x - p.x, e.z - p.z) < e.radius + p.radius + 0.45) { e.action = 'idle'; return; }
    const beforeX = e.x, beforeZ = e.z;
    moveInArena(this.state.level, e, d.x * travel, d.z * travel);
    e.vx = (e.x - beforeX) / dt; e.vz = (e.z - beforeZ) / dt;
    const targetFacing = Math.atan2(d.x, d.z);
    const angle = Math.atan2(Math.sin(targetFacing - e.facing), Math.cos(targetFacing - e.facing));
    e.facing += clamp(angle, -5 * dt, 5 * dt);
    e.action = Math.hypot(e.vx, e.vz) > 0.05 ? 'run' : 'idle';
    e.actionDuration = 1;
  }

  _hurtPlayer(amount, dx, dz, enemyId) {
    const s = this.state, p = s.player;
    if (s.mode !== 'playing' || p.invuln > 0) return;
    p.health = Math.max(0, p.health - amount);
    p.invuln = 0.7;
    p._impulseX += dx * 6; p._impulseZ += dz * 6;
    s.hitsTaken++; s.combo = 0; this._comboTimer = 0;
    this._playerStrike = null; this._removeOwnerAttacks(0);
    this._setPlayerAction(p.health <= 0 ? 'dead' : 'hurt', p.health <= 0 ? 1.4 : 0.2);
    this._emit('hurt', p.x, p.z, { enemyId, amount, value: p.health });
    if (p.health <= 0) {
      s.mode = 'dead'; p.vx = 0; p.vz = 0;
      this._inputBuffer = null;
      this._emit('death', p.x, p.z, { value: s.score });
    }
  }

  _setBossPhase(e, phase) {
    e.bossPhase = phase; e._pendingPhase = 0;
    const history = copyHistory(this.state.history).slice(-4);
    const fallback = ['jab', 'sweep', 'jab', 'sweep'];
    this.state.bossPhrase = history.length ? [...fallback.slice(0, Math.max(0, 4 - history.length)), ...history] : fallback;
    this.state.bossPhraseIndex = 0; this._bossCursor = 0;
    if (phase > 1) {
      e.echo = null; this._removeOwnerAttacks(e.id);
      this._setPhase(e, 'recover', 1.35);
      const aliveCompanions = this.state.enemies.filter(a => a.alive && a.type !== 'leader').length;
      const slots = Math.max(0, Math.min(2, 3 - aliveCompanions));
      const positions = phase === 2 ? [{ type: 'strider', x: -7.5, z: -8, delayOffset: 0.2 }, { type: 'follower', x: 7.5, z: -8, delayOffset: 0.4 }]
        : [{ type: 'anchor', x: -7.5, z: -6, delayOffset: 0.24 }, { type: 'strider', x: 7.5, z: -6, delayOffset: 0.43 }];
      positions.slice(0, slots).forEach(d => this._spawnEnemy(d, 1));
    }
    this._emit('phase', e.x, e.z, { enemyId: e.id, value: phase, text: `Phrase ${phase}` });
  }

  _nextBossKind() {
    const phrase = this.state.bossPhrase.length ? this.state.bossPhrase : ['jab', 'sweep', 'jab', 'sweep'];
    const index = this._bossCursor % phrase.length;
    this.state.bossPhraseIndex = index;
    this._bossCursor = (index + 1) % phrase.length;
    return phrase[index];
  }

  _updateSupporters(dt) {
    const s = this.state;
    if (!s.supporters.length) return;
    this._supportTimer = Math.max(0, this._supportTimer - dt);
    for (const a of s.supporters) {
      a.phaseTime += dt; a.cooldown = this._supportTimer;
      if (a.phase === 'gesture' && a.phaseTime >= 0.85) { a.phase = 'ready'; a.phaseTime = 0; }
    }
    const threat = s.enemies.some(e => e.alive && (e.phase === 'execute' || (e.phase === 'windup' && e.echo?.locked)));
    if (this._supportTimer <= 0 && threat) {
      const a = s.supporters[this._supportCursor++ % s.supporters.length];
      a.phase = 'gesture'; a.phaseTime = 0;
      s.player.invuln = Math.max(s.player.invuln, 0.75);
      s.player.counterTime = Math.max(s.player.counterTime, 1.6);
      this._supportTimer = 10.5 - s.supporters.length * 0.65;
      this._emit('support', a.x, a.z, { enemyId: a.id, value: s.supporters.length, text: 'They answer with you' });
    }
  }

  _clearLevel() {
    const s = this.state;
    if (this._clearEmitted || s.mode !== 'playing') return;
    this._clearEmitted = true;
    s.mode = 'clear'; s.attacks = []; this._hitIds.clear(); this._playerStrike = null; this._inputBuffer = null;
    s.player.counterTime = 0;
    s.score += 250 + Math.round(s.player.health * 12);
    this._unlocked = Math.max(this._unlocked, Math.min(LEVELS.length - 1, s.levelIndex + 1));
    s.unlocked = this._unlocked;
    if (s.levelIndex + 1 < LEVELS.length) this._checkpoints[s.levelIndex + 1] = this._snapshot();
    this._emit('clear', s.level.exit.x, s.level.exit.z, { value: s.levelIndex, text: s.level.name });
  }
}
