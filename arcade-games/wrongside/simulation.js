/**
 * WRONGSIDE's authoritative two-dimensional simulation.
 * No DOM, rendering, dependencies, wall clock, random state, or I/O.
 * Geometry is shared with the renderer through the exported frame helpers.
 */

export const PHYSICS = Object.freeze({
  fixedStep: 1 / 120,
  gravity: 22,
  playerRadius: 0.24,
  mass: 1,
  driveSpeed: 15,
  driveAcceleration: 38,
  reverseAcceleration: 52,
  coastDrag: 0.32,
  gripSpeed: 4.8,
  gripAcceleration: 42,
  airAcceleration: 12,
  airControlSpeed: 18,
  airDrag: 0.018,
  maximumSpeed: 30,
  peelImpulse: 2.1,
  flipBuffer: 0.12,
  releaseBuffer: 0.1,
  catchAssistTime: 0.17,
  catchHalo: 0.035,
  assistedCatchHalo: 0.105,
  gripCatchHalo: 0.13,
  baseAdhesion: 2.8,
  gripAdhesion: 39,
  supportGrace: 0.018,
  releaseExclusion: 0.075,
  coyoteTime: 0.09,
  maximumAngularSpeed: 1.8,
  maximumAngularAcceleration: 15,
  recoveryTime: 0.2,
  checkpointSettle: 0.1,
  directionThreshold: 0.22,
  collisionMargin: 0.006,
  tractionCoupling: 1,
});

const TAU = Math.PI * 2;
const EPS = 1e-8;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
const cross = (ax, ay, bx, by) => ax * by - ay * bx;
const length = (x, y) => Math.hypot(x, y);

function surfaceById(state, surface) {
  return typeof surface === 'string' ? state._surfaces[surface] : surface;
}

function motionAt(surface, time) {
  const motion = surface.motion;
  if (!motion) return { dx: 0, dy: 0, vx: 0, vy: 0, ax: 0, ay: 0 };
  const amplitude = finite(motion.amplitude);
  const frequency = finite(motion.frequency);
  const phase = time * frequency + finite(motion.phase);
  const displacement = amplitude * Math.sin(phase);
  const velocity = amplitude * frequency * Math.cos(phase);
  const acceleration = -amplitude * frequency * frequency * Math.sin(phase);
  return motion.axis === 'x'
    ? { dx: displacement, dy: 0, vx: velocity, vy: 0, ax: acceleration, ay: 0 }
    : { dx: 0, dy: displacement, vx: 0, vy: velocity, ax: 0, ay: acceleration };
}

function poseAt(state, surface, time = state.time, hingeOverride = null) {
  const definition = surface.hingeId ? state._hingeDefinitions[surface.hingeId] : null;
  const hinge = hingeOverride || (surface.hingeId ? state.hinges[surface.hingeId] : null);
  return {
    angle: hinge ? hinge.angle : 0,
    omega: hinge ? hinge.omega : 0,
    alpha: hinge ? finite(hinge.alpha) : 0,
    pivotX: definition ? finite(definition.x) : 0,
    pivotY: definition ? finite(definition.y) : 0,
    ...motionAt(surface, time),
  };
}

/** world = pivot + R(angle) * (base - pivot) + (dx,dy). */
export function surfacePose(state, surface) {
  surface = surfaceById(state, surface);
  if (!surface) throw new Error('Unknown surface');
  const p = poseAt(state, surface);
  return { angle: p.angle, pivotX: p.pivotX, pivotY: p.pivotY, dx: p.dx, dy: p.dy };
}

function frameAt(state, surface, u, offset = 0, pose = null) {
  pose ||= poseAt(state, surface);
  u = finite(u);
  let bx, by, tx, ty, nx, ny, pathLength, kx = 0, ky = 0;
  if (surface.type === 'arc') {
    const span = surface.a1 - surface.a0;
    const angle = surface.a0 + u * span;
    nx = Math.cos(angle);
    ny = Math.sin(angle);
    tx = -ny;
    ty = nx;
    const radius = Math.max(0.05, surface.r + offset);
    bx = surface.cx + radius * nx;
    by = surface.cy + radius * ny;
    pathLength = Math.max(0.01, radius * span);
    kx = -nx / radius;
    ky = -ny / radius;
  } else {
    const dx = surface.x2 - surface.x1;
    const dy = surface.y2 - surface.y1;
    pathLength = Math.max(0.01, length(dx, dy));
    tx = dx / pathLength;
    ty = dy / pathLength;
    nx = -ty;
    ny = tx;
    bx = surface.x1 + u * dx + offset * nx;
    by = surface.y1 + u * dy + offset * ny;
  }
  const co = Math.cos(pose.angle), si = Math.sin(pose.angle);
  const rx = co * (bx - pose.pivotX) - si * (by - pose.pivotY);
  const ry = si * (bx - pose.pivotX) + co * (by - pose.pivotY);
  const rotateX = (x, y) => co * x - si * y;
  const rotateY = (x, y) => si * x + co * y;
  return {
    x: pose.pivotX + pose.dx + rx,
    y: pose.pivotY + pose.dy + ry,
    tx: rotateX(tx, ty), ty: rotateY(tx, ty),
    nx: rotateX(nx, ny), ny: rotateY(nx, ny),
    vx: pose.vx - pose.omega * ry,
    vy: pose.vy + pose.omega * rx,
    ax: pose.ax - pose.alpha * ry - pose.omega * pose.omega * rx,
    ay: pose.ay + pose.alpha * rx - pose.omega * pose.omega * ry,
    kx: rotateX(kx, ky), ky: rotateY(kx, ky),
    rx, ry, pathLength, omega: pose.omega, alpha: pose.alpha,
    translationAX: pose.ax, translationAY: pose.ay,
    u,
  };
}

/** Centerline frame. Tangent always points toward increasing normalized u. */
export function surfaceFrame(state, surface, u) {
  surface = surfaceById(state, surface);
  if (!surface) throw new Error('Unknown surface');
  return frameAt(state, surface, u);
}

/** Actual material face; excludes the player's radius. */
export function sampleSurface(state, surface, u, side = 0) {
  surface = surfaceById(state, surface);
  if (!surface) throw new Error('Unknown surface');
  return frameAt(state, surface, u, side * (surface.thickness ?? 0.3) / 2);
}

function playerFrame(state, surface, u = state.player.u, side = state.player.side, pose = null) {
  return frameAt(state, surface, u, side * ((surface.thickness ?? 0.3) / 2 + state.player.radius), pose);
}

function emit(state, type, value = 0, surfaceId = undefined, extra = undefined) {
  state.events.push({ type, x: state.player.x, y: state.player.y, value: finite(value),
    ...(surfaceId ? { surfaceId } : {}), ...(extra || {}) });
}

function syncAttached(state, frame = null) {
  const p = state.player;
  const surface = state._surfaces[p.surfaceId];
  if (!surface) return;
  frame ||= playerFrame(state, surface);
  p.x = frame.x; p.y = frame.y;
  p.vx = frame.vx + p.speed * frame.tx;
  p.vy = frame.vy + p.speed * frame.ty;
  p.angle = Math.atan2(frame.ty, frame.tx);
  p.grounded = true;
}

export function createState(level, options = {}) {
  if (!level || !Array.isArray(level.surfaces)) throw new Error('A level with authored surfaces is required');
  const config = { ...PHYSICS, ...(options.physics || {}) };
  const surfaces = Object.fromEntries(level.surfaces.map(surface => [surface.id, surface]));
  const hingeDefinitions = Object.fromEntries((level.hinges || []).map(hinge => [hinge.id, hinge]));
  const hinges = {};
  for (const definition of level.hinges || []) {
    hinges[definition.id] = {
      angle: finite(definition.angle, finite(definition.rest)),
      previousAngle: finite(definition.angle, finite(definition.rest)),
      omega: finite(definition.omega), alpha: 0, torque: 0,
      playerTorque: 0, normalForce: 0, latched: false, _soundCooldown: 0,
    };
  }
  const start = level.start || {};
  const initialSurface = surfaces[start.surfaceId];
  const state = {
    level, time: 0, elapsed: 0, completed: false, completionTime: null,
    attempts: 1, recoveries: 0, checkpoint: null,
    player: {
      x: finite(start.x), y: finite(start.y), vx: finite(start.vx), vy: finite(start.vy),
      previousX: finite(start.x), previousY: finite(start.y),
      radius: config.playerRadius, angle: 0,
      side: start.side === -1 ? -1 : 1,
      surfaceId: initialSurface ? initialSurface.id : null,
      u: clamp(finite(start.u, 0.5), 0, 1), speed: finite(start.speed),
      flipFlash: 0, catchFlash: 0, grounded: Boolean(initialSurface),
      normalForce: 0, grip: false,
      _flipBuffer: 0, _releaseBuffer: 0, _catchAssist: 0,
      _ignoreSurface: null, _ignoreTime: 0, _coyote: 0,
      _lastNX: 0, _lastNY: 1, _unsupported: 0,
      _edgeSurface: null, _edgeEnd: 0,
      _driveSurface: null, _driveIntent: 0,
      _drivePolarity: initialSurface?.driveSign === -1 ? -1 : 1,
      _horizontalSurface: null, _horizontalPolarity: 0,
    },
    hinges, events: [],
    stats: { flips: 0, catches: 0, launches: 0, maxSpeed: 0, hingeWork: 0 },
    diagnostics: { nonFiniteRecoveries: 0, collisionResolutions: 0, maximumSubsteps: 0 },
    _surfaces: surfaces, _hingeDefinitions: hingeDefinitions,
    _config: config, _options: options, _recoveryTimer: 0, _justRecovered: false,
    _checkpointCandidate: -1, _checkpointContactTime: 0, _checkpointHistory: [],
  };
  if (initialSurface) syncAttached(state);
  state.player.previousX = state.player.x;
  state.player.previousY = state.player.y;
  return state;
}

/** Explicit retry starts a new timed attempt while preserving attempt counters. */
export function reset(state) {
  const next = createState(state.level, state._options);
  next.attempts = state.attempts + 1;
  next.recoveries = 0;
  next.events = state.events;
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, next);
  emit(state, 'recover', 0, state.player.surfaceId, { reason: 'retry' });
  return state;
}

function recover(state, reason) {
  const next = createState(state.level, state._options);
  next.attempts = state.attempts + 1;
  next.recoveries = state.recoveries + 1;
  next.elapsed = finite(state.elapsed);
  next.time = finite(state.time);
  next.stats = state.stats;
  next.diagnostics = state.diagnostics;
  next.events = state.events;
  next.completed = state.completed;
  next.completionTime = state.completionTime;
  next.checkpoint = state.checkpoint ? { ...state.checkpoint } : null;
  next._checkpointHistory = state._checkpointHistory.map(checkpoint => ({ ...checkpoint }));
  // Recovery changes the rider, not the world's clock or physical arrangement.
  // A deliberate full reset still starts the chamber from its original state.
  for (const [id, hinge] of Object.entries(state.hinges)) {
    if (!next.hinges[id]) continue;
    for (const [key, value] of Object.entries(hinge)) {
      // A non-finite diagnostic recovery repairs only corrupted values. Normal
      // returns preserve the complete finite mechanical state, including motion.
      if (typeof value !== 'number' || Number.isFinite(value)) next.hinges[id][key] = value;
    }
    next.hinges[id].previousAngle = next.hinges[id].angle;
  }
  let anchor = null;
  for (const checkpoint of [...next._checkpointHistory].reverse()) {
    const surface = next._surfaces[checkpoint.surfaceId];
    if (!surface || surface.hazard) continue;
    Object.assign(next.player, { surfaceId: surface.id, grounded: true,
      u: checkpoint.u, side: checkpoint.side, speed: 0 });
    syncAttached(next);
    if (safeRecoveryAnchor(next, surface)) { anchor = checkpoint; break; }
  }
  if (!anchor) {
    const start = state.level.start || {};
    const surface = next._surfaces[start.surfaceId];
    Object.assign(next.player, { surfaceId: surface?.id || null, grounded: Boolean(surface),
      u: clamp(finite(start.u, 0.5), 0, 1), side: start.side === -1 ? -1 : 1,
      speed: finite(start.speed), x: finite(start.x), y: finite(start.y),
      vx: finite(start.vx), vy: finite(start.vy) });
    if (surface) syncAttached(next);
  }
  next.player.previousX = next.player.x;
  next.player.previousY = next.player.y;
  next._recoveryTimer = state._config.recoveryTime;
  next._justRecovered = true;
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, next);
  emit(state, 'recover', 0, state.player.surfaceId, { reason,
    checkpointId: anchor?.id || null, checkpointName: anchor?.name || null });
}

/** Return to an earned safe receiver without rewinding the chamber or run clock. */
export function recoverToCheckpoint(state) {
  recover(state, 'return');
  return state;
}

function safeRecoveryAnchor(state, surface) {
  const p = state.player, c = state._config;
  const terms = contactTerms(state, surface);
  const support = c.mass * p.side * (terms.A * terms.frame.alpha + terms.B);
  if (support < -c.baseAdhesion) return false;
  for (const other of state.level.surfaces) {
    if (other.id === surface.id) continue;
    const pose = poseAt(state, other);
    const near = closestLocal(other, inversePoint(p.x, p.y, pose));
    if (near.distance < (other.thickness ?? 0.3) / 2 + p.radius - 0.012) return false;
  }
  return true;
}

function updateCheckpoint(state, dt) {
  const p = state.player;
  let candidate = -1;
  if (p.grounded && !state._surfaces[p.surfaceId]?.hazard) {
    candidate = (state.level.checkpoints || []).findIndex((point, index) =>
      index > (state.checkpoint?.index ?? -1) && point.surfaceId === p.surfaceId
      && p.side === (point.side === -1 ? -1 : 1)
      && p.u >= (point.fromU ?? 0.06) && p.u <= (point.toU ?? 0.94));
  }
  if (candidate < 0) { state._checkpointCandidate = -1; state._checkpointContactTime = 0; return; }
  if (candidate !== state._checkpointCandidate) {
    state._checkpointCandidate = candidate;
    state._checkpointContactTime = 0;
  }
  state._checkpointContactTime += dt;
  if (state._checkpointContactTime + EPS < state._config.checkpointSettle) return;
  const definition = state.level.checkpoints[candidate];
  const checkpoint = { index: candidate, id: definition.id || definition.surfaceId,
    surfaceId: definition.surfaceId, u: clamp(finite(definition.u, 0.5), 0.06, 0.94),
    side: definition.side === -1 ? -1 : 1, name: definition.name || 'Safe curve' };
  state.checkpoint = checkpoint;
  state._checkpointHistory.push({ ...checkpoint });
  state._checkpointCandidate = -1; state._checkpointContactTime = 0;
  emit(state, 'checkpoint', candidate + 1, definition.surfaceId,
    { checkpointId: checkpoint.id, checkpointName: checkpoint.name });
}

function releasePlayer(state, reason, impulse = 0, frame = null) {
  const p = state.player;
  if (!p.grounded) return;
  const surface = state._surfaces[p.surfaceId];
  frame ||= playerFrame(state, surface);
  syncAttached(state, frame);
  const nx = p.side * frame.nx, ny = p.side * frame.ny;
  p.vx += nx * impulse;
  p.vy += ny * impulse;
  // A tiny skin separation prevents the conservative catch margin undoing a peel.
  p.x += nx * 0.008;
  p.y += ny * 0.008;
  p._ignoreSurface = p.surfaceId;
  p._ignoreTime = state._config.releaseExclusion;
  if (reason === 'edge') {
    p._edgeSurface = surface.id;
    p._edgeEnd = p.u < 0.5 ? 0 : 1;
  } else p._edgeSurface = null;
  p._lastNX = nx; p._lastNY = ny;
  p._coyote = state._config.coyoteTime;
  p.surfaceId = null;
  p._driveSurface = null;
  p.grounded = false;
  p.normalForce = 0;
  p._unsupported = 0;
  state.stats.launches++;
  emit(state, 'launch', length(p.vx, p.vy), surface.id, { reason });
}

function flipPlayer(state) {
  const p = state.player;
  if (!p.grounded) return false;
  const surface = state._surfaces[p.surfaceId];
  const before = playerFrame(state, surface);
  const vx = before.vx + p.speed * before.tx;
  const vy = before.vy + p.speed * before.ty;
  p.side *= -1;
  const after = playerFrame(state, surface);
  p.speed = (vx - after.vx) * after.tx + (vy - after.vy) * after.ty;
  syncAttached(state, after);
  p._flipBuffer = 0;
  p._unsupported = 0;
  p._edgeSurface = null;
  p.flipFlash = 0.22;
  state.stats.flips++;
  emit(state, 'flip', Math.abs(p.speed), surface.id);
  return true;
}

function consumeContactActions(state) {
  const p = state.player;
  if (!p.grounded) return;
  if (p._flipBuffer > 0) flipPlayer(state);
  if (p._releaseBuffer > 0 && p.grounded) {
    p._releaseBuffer = 0;
    releasePlayer(state, 'peel', state._config.peelImpulse);
  }
}

function motorAcceleration(state, input, surface) {
  const p = state.player, c = state._config;
  const rawAxis = clamp(finite(input.axis), -1, 1);
  const intent = Math.abs(rawAxis) >= 0.025 ? Math.sign(rawAxis) : 0;
  const frame = playerFrame(state, surface);
  const horizontal = Math.abs(frame.tx) >= c.directionThreshold;
  if (horizontal) { p._horizontalPolarity = Math.sign(frame.tx); p._horizontalSurface = surface.id; }
  if (!intent) p._driveIntent = 0;
  if (intent && (p._driveIntent !== intent || p._driveSurface !== surface.id)) {
    // A fresh directional intent means screen left/right. Keeping that choice
    // during the hold lets momentum carry a curve through vertical without a
    // surprise motor reversal; TURN never changes this relationship.
    p._drivePolarity = horizontal ? Math.sign(frame.tx)
      : p._horizontalSurface === surface.id ? p._horizontalPolarity
      : p._driveSurface === surface.id ? p._drivePolarity
      : Math.abs(p.speed) > 0.4 ? Math.sign(p.speed) * intent
      : surface.driveSign === -1 ? -1 : 1;
    p._driveIntent = intent; p._driveSurface = surface.id;
  }
  const axis = rawAxis * p._drivePolarity;
  if (input.grip) {
    return clamp((axis * c.gripSpeed - p.speed) * 8, -c.gripAcceleration, c.gripAcceleration);
  }
  const drag = -p.speed * c.coastDrag;
  if (Math.abs(axis) < 0.025) return drag;
  if (axis * p.speed < -0.05) return Math.sign(axis) * c.reverseAcceleration + drag;
  const target = Math.abs(axis) * c.driveSpeed;
  const along = Math.sign(axis) * p.speed;
  if (along >= target) return drag;
  // Taper only motor effort near its limit. Gravity and moving surfaces may exceed it.
  const taper = clamp((target - along) / Math.max(1.6, target * 0.18), 0, 1);
  return Math.sign(axis) * c.driveAcceleration * Math.abs(axis) * taper + drag;
}

function contactTerms(state, surface, frame = null) {
  const p = state.player, c = state._config;
  frame ||= playerFrame(state, surface);
  const ux = p.speed * frame.tx, uy = p.speed * frame.ty;
  const knownX = frame.translationAX - frame.omega * frame.omega * frame.rx
    - 2 * frame.omega * uy + p.speed * p.speed * frame.kx;
  const knownY = frame.translationAY - frame.omega * frame.omega * frame.ry
    + 2 * frame.omega * ux + p.speed * p.speed * frame.ky + c.gravity;
  const A = cross(frame.rx, frame.ry, frame.nx, frame.ny);
  const B = knownX * frame.nx + knownY * frame.ny;
  return { frame, A, B };
}

function permittedAdhesion(state, grip) {
  return state._config.mass * (grip ? state._config.gripAdhesion : state._config.baseAdhesion);
}

function evaluateSupport(state, surface, grip, dt, immediate = false) {
  const terms = contactTerms(state, surface);
  const N = state._config.mass * state.player.side * (terms.A * terms.frame.alpha + terms.B);
  state.player.normalForce = finite(N);
  const limit = permittedAdhesion(state, grip);
  if (N < -limit - 0.6) {
    state.player._unsupported += dt;
    if (immediate || state.player._unsupported >= state._config.supportGrace || N < -limit - 70) {
      releasePlayer(state, 'curvature', 0, terms.frame);
      return false;
    }
  } else state.player._unsupported = 0;
  return true;
}

function passiveTorque(definition, hinge) {
  const spring = finite(definition.spring, 180);
  const damping = finite(definition.damping, 72);
  const rest = finite(definition.rest);
  const min = finite(definition.min, -0.65), max = finite(definition.max, 0.65);
  let torque = -spring * (hinge.angle - rest) - damping * hinge.omega;
  const edge = 0.035;
  if (hinge.angle < min + edge && hinge.omega < 0) torque -= hinge.omega * damping * 0.65;
  if (hinge.angle > max - edge && hinge.omega > 0) torque -= hinge.omega * damping * 0.65;
  return torque;
}

function integrateHinges(state, input, motor, dt) {
  const c = state._config, p = state.player;
  const attached = p.grounded ? state._surfaces[p.surfaceId] : null;
  const old = {};
  for (const definition of state.level.hinges || []) {
    const hinge = state.hinges[definition.id];
    old[definition.id] = { angle: hinge.angle, omega: hinge.omega, alpha: hinge.alpha };
    hinge.previousAngle = hinge.angle;
    hinge._soundCooldown = Math.max(0, hinge._soundCooldown - dt);
    const passive = passiveTorque(definition, hinge);
    const I = Math.max(0.25, finite(definition.inertia, 35));
    let alpha = passive / I;
    let normal = 0, playerTorque = 0;
    if (attached?.hingeId === definition.id) {
      const { frame, A, B } = contactTerms(state, attached);
      const qx = frame.rx - p.side * p.radius * frame.nx;
      const qy = frame.ry - p.side * p.radius * frame.ny;
      const traction = -c.mass * motor * cross(qx, qy, frame.tx, frame.ty) * c.tractionCoupling;
      alpha = hinge.latched ? 0 : (passive + traction - c.mass * A * B) / (I + c.mass * A * A);
      alpha = clamp(alpha, -c.maximumAngularAcceleration, c.maximumAngularAcceleration);
      normal = c.mass * p.side * (A * alpha + B);
      // The two side factors are the contact-direction conversion, not a fake reversal.
      playerTorque = -normal * p.side * A + traction;
      if (normal < -permittedAdhesion(state, input.grip) - 0.6
          && (p._unsupported + dt >= c.supportGrace || normal < -70 - permittedAdhesion(state, input.grip))) {
        releasePlayer(state, 'curvature', 0, frame);
        normal = 0; playerTorque = 0;
        alpha = passive / I;
      }
    }
    hinge.alpha = hinge.latched ? 0 : clamp(alpha, -c.maximumAngularAcceleration, c.maximumAngularAcceleration);
    hinge.torque = finite(passive + playerTorque);
    hinge.playerTorque = finite(playerTorque);
    hinge.normalForce = finite(normal);
    if (hinge.latched) { hinge.omega = 0; continue; }
    const oldOmega = hinge.omega;
    hinge.omega = clamp(hinge.omega + hinge.alpha * dt, -c.maximumAngularSpeed, c.maximumAngularSpeed);
    hinge.angle += hinge.omega * dt;
    const min = finite(definition.min, -0.65), max = finite(definition.max, 0.65);
    if (hinge.angle < min) { hinge.angle = min; hinge.omega = Math.max(0, hinge.omega); }
    if (hinge.angle > max) { hinge.angle = max; hinge.omega = Math.min(0, hinge.omega); }
    if (Number.isFinite(definition.latchAngle)) {
      const target = clamp(definition.latchAngle, min, max);
      const direction = definition.latchDirection === -1 ? -1 : definition.latchDirection === 1 ? 1
        : target >= finite(definition.rest) ? 1 : -1;
      if ((direction > 0 && hinge.angle >= target) || (direction < 0 && hinge.angle <= target)) {
        hinge.angle = target; hinge.omega = 0; hinge.alpha = 0; hinge.latched = true;
        emit(state, 'latch', Math.abs(playerTorque), attached?.id, { hingeId: definition.id });
      }
    }
    state.stats.hingeWork += Math.abs(playerTorque * hinge.omega) * dt;
    if (Math.abs(hinge.omega) > 0.16 && Math.abs(oldOmega) <= 0.16 && hinge._soundCooldown === 0) {
      emit(state, 'hinge', Math.abs(hinge.omega), attached?.id, { hingeId: definition.id });
      hinge._soundCooldown = 0.3;
    }
  }
  return old;
}

function inversePoint(x, y, pose) {
  const dx = x - pose.pivotX - pose.dx, dy = y - pose.pivotY - pose.dy;
  const co = Math.cos(pose.angle), si = Math.sin(pose.angle);
  return { x: pose.pivotX + co * dx + si * dy, y: pose.pivotY - si * dx + co * dy };
}

function sweepPose(state, surface, context, fraction) {
  let hinge = null;
  if (surface.hingeId) {
    const now = state.hinges[surface.hingeId];
    const before = context.oldHinges[surface.hingeId] || now;
    const globalFraction = context.from + (context.to - context.from) * fraction;
    hinge = {
      angle: before.angle + (now.angle - before.angle) * globalFraction,
      omega: before.omega + (now.omega - before.omega) * globalFraction,
      alpha: now.alpha,
    };
  }
  const time = context.time0 + context.fullDt * (context.from + (context.to - context.from) * fraction);
  return poseAt(state, surface, time, hinge);
}

function circleRoots(px, py, dx, dy, cx, cy, radius) {
  const x = px - cx, y = py - cy;
  const a = dx * dx + dy * dy;
  if (a < EPS) return [];
  const b = 2 * (x * dx + y * dy);
  const cc = x * x + y * y - radius * radius;
  const discriminant = b * b - 4 * a * cc;
  if (discriminant < -1e-7) return [];
  const root = Math.sqrt(Math.max(0, discriminant));
  return [(-b - root) / (2 * a), (-b + root) / (2 * a)];
}

function angleParameter(surface, x, y) {
  const angle = Math.atan2(y - surface.cy, x - surface.cx);
  const middle = (surface.a0 + surface.a1) * 0.5;
  const branch = angle + TAU * Math.round((middle - angle) / TAU);
  return (branch - surface.a0) / (surface.a1 - surface.a0);
}

function closestLocal(surface, point) {
  let u;
  if (surface.type === 'arc') {
    const raw = angleParameter(surface, point.x, point.y);
    if (raw >= 0 && raw <= 1) u = raw;
    else {
      const ax = surface.cx + surface.r * Math.cos(surface.a0);
      const ay = surface.cy + surface.r * Math.sin(surface.a0);
      const bx = surface.cx + surface.r * Math.cos(surface.a1);
      const by = surface.cy + surface.r * Math.sin(surface.a1);
      u = length(point.x - ax, point.y - ay) <= length(point.x - bx, point.y - by) ? 0 : 1;
    }
    const angle = surface.a0 + u * (surface.a1 - surface.a0);
    const nx = Math.cos(angle), ny = Math.sin(angle);
    const x = surface.cx + surface.r * nx, y = surface.cy + surface.r * ny;
    return { u, x, y, nx, ny, distance: length(point.x - x, point.y - y),
      side: (point.x - x) * nx + (point.y - y) * ny >= 0 ? 1 : -1 };
  }
  const dx = surface.x2 - surface.x1, dy = surface.y2 - surface.y1;
  const ll = Math.max(EPS, dx * dx + dy * dy), L = Math.sqrt(ll);
  u = clamp(((point.x - surface.x1) * dx + (point.y - surface.y1) * dy) / ll, 0, 1);
  const x = surface.x1 + u * dx, y = surface.y1 + u * dy;
  const nx = -dy / L, ny = dx / L;
  return { u, x, y, nx, ny, distance: length(point.x - x, point.y - y),
    side: (point.x - x) * nx + (point.y - y) * ny >= 0 ? 1 : -1 };
}

function sweepSurface(state, surface, x0, y0, x1, y1, context, halo) {
  const duration = Math.max(EPS, context.fullDt * (context.to - context.from));
  const pose0 = sweepPose(state, surface, context, 0);
  const pose1 = sweepPose(state, surface, context, 1);
  const start = inversePoint(x0, y0, pose0), end = inversePoint(x1, y1, pose1);
  const dx = end.x - start.x, dy = end.y - start.y;
  const physicalDistance = (surface.thickness ?? 0.3) / 2 + state.player.radius;
  const distance = physicalDistance + (surface.hazard ? 0 : halo) + state._config.collisionMargin;
  let best = null;

  function candidate(fraction, u, side, cap = false, penetrating = false) {
    if (!Number.isFinite(fraction) || fraction < -1e-7 || fraction > 1 + 1e-7) return;
    fraction = clamp(fraction, 0, 1);
    if (u < -1e-6 || u > 1 + 1e-6) return;
    u = clamp(u, 0, 1);
    const pose = sweepPose(state, surface, context, fraction);
    const frame = playerFrame(state, surface, u, side, pose);
    let nx = side * frame.nx, ny = side * frame.ny;
    let capAlignment = 1;
    let pointX = frame.x, pointY = frame.y, pointVX = frame.vx, pointVY = frame.vy;
    if (cap) {
      const center = frameAt(state, surface, u, 0, pose);
      const hx = x0 + (x1 - x0) * fraction - center.x;
      const hy = y0 + (y1 - y0) * fraction - center.y;
      const ll = length(hx, hy);
      if (ll > EPS) { nx = hx / ll; ny = hy / ll; }
      capAlignment = Math.abs(nx * frame.nx + ny * frame.ny);
      // The rounded end has its own normal. Do not snap its entire semicircle
      // back onto one fixed face of the adjacent arc or line.
      pointX = center.x + nx * physicalDistance;
      pointY = center.y + ny * physicalDistance;
      const rx = pointX - pose.pivotX - pose.dx;
      const ry = pointY - pose.pivotY - pose.dy;
      pointVX = pose.vx - pose.omega * ry;
      pointVY = pose.vy + pose.omega * rx;
    }
    const relativeVX = (x1 - x0) / duration - pointVX;
    const relativeVY = (y1 - y0) / duration - pointVY;
    const approach = relativeVX * nx + relativeVY * ny;
    // Merely touching two surfaces at a corner must not alternate the attachment.
    if (!penetrating && approach >= -0.015) return;
    if (best && best.fraction < fraction - 1e-7) return;
    best = { fraction, u, side, frame, nx, ny, cap, capAlignment, surface,
      pointX, pointY, pointVX, pointVY, penetrating, approach };
  }

  const near = closestLocal(surface, start);
  // A moving press may already overlap after a conservative previous correction.
  if (near.distance < distance - 0.008) {
    candidate(0, near.u, near.side, near.u === 0 || near.u === 1, near.distance < physicalDistance - 0.015);
  }

  if (surface.type === 'arc') {
    for (const side of [1, -1]) {
      const radius = surface.r + side * distance;
      if (radius <= 0.02) continue;
      for (const fraction of circleRoots(start.x, start.y, dx, dy, surface.cx, surface.cy, radius)) {
        const x = start.x + dx * fraction, y = start.y + dy * fraction;
        candidate(fraction, angleParameter(surface, x, y), side);
      }
    }
    for (const u of [0, 1]) {
      const angle = surface.a0 + u * (surface.a1 - surface.a0);
      const nx = Math.cos(angle), ny = Math.sin(angle);
      const cx = surface.cx + surface.r * nx, cy = surface.cy + surface.r * ny;
      for (const fraction of circleRoots(start.x, start.y, dx, dy, cx, cy, distance)) {
        const px = start.x + dx * fraction - cx, py = start.y + dy * fraction - cy;
        candidate(fraction, u, px * nx + py * ny >= 0 ? 1 : -1, true);
      }
    }
  } else {
    const sx = surface.x2 - surface.x1, sy = surface.y2 - surface.y1;
    const L = Math.max(0.01, length(sx, sy));
    const tx = sx / L, ty = sy / L, nx = -ty, ny = tx;
    const height = (start.x - surface.x1) * nx + (start.y - surface.y1) * ny;
    const delta = dx * nx + dy * ny;
    if (Math.abs(delta) > EPS) {
      for (const side of [1, -1]) {
        const fraction = (side * distance - height) / delta;
        const u = ((start.x + dx * fraction - surface.x1) * tx
          + (start.y + dy * fraction - surface.y1) * ty) / L;
        candidate(fraction, u, side);
      }
    }
    for (const u of [0, 1]) {
      const cx = surface.x1 + u * sx, cy = surface.y1 + u * sy;
      for (const fraction of circleRoots(start.x, start.y, dx, dy, cx, cy, distance)) {
        const px = start.x + dx * fraction - cx, py = start.y + dy * fraction - cy;
        candidate(fraction, u, px * nx + py * ny >= 0 ? 1 : -1, true);
      }
    }
  }
  return best;
}

function findCollision(state, x0, y0, x1, y1, context, hazardsOnly = false) {
  const p = state.player, c = state._config;
  const halo = p.grip ? c.gripCatchHalo : p._catchAssist > 0 ? c.assistedCatchHalo : c.catchHalo;
  let best = null;
  for (const surface of state.level.surfaces) {
    if (hazardsOnly && !surface.hazard) continue;
    if (!surface.hazard && p.grounded && surface.id === p.surfaceId) continue;
    // Release exclusion disables generous snapping, never the material collision.
    const localHalo = p._ignoreTime > 0 && surface.id === p._ignoreSurface ? 0 : halo;
    const hit = sweepSurface(state, surface, x0, y0, x1, y1, context, localHalo);
    if (!hit) continue;
    if (!best || hit.fraction < best.fraction - 1e-6
        || (Math.abs(hit.fraction - best.fraction) < 1e-6 && surface.hazard)) best = hit;
  }
  return best;
}

function advanceAttached(state, input, dt) {
  const p = state.player;
  if (!p.grounded || dt <= 0) return;
  const surface = state._surfaces[p.surfaceId];
  let frame = playerFrame(state, surface);
  const motor = motorAcceleration(state, input, surface);
  const acceleration = -frame.ax * frame.tx + (-state._config.gravity - frame.ay) * frame.ty + motor;
  p.speed = clamp(p.speed + acceleration * dt, -state._config.maximumSpeed, state._config.maximumSpeed);
  const startU = p.u;
  p.u += p.speed * dt / frame.pathLength;
  if (p.u < 0 || p.u > 1) {
    const end = p.u < 0 ? 0 : 1;
    const fraction = Math.abs(p.u - startU) > EPS ? clamp((end - startU) / (p.u - startU), 0, 1) : 1;
    p.u = end;
    frame = playerFrame(state, surface);
    releasePlayer(state, 'edge', 0, frame);
    return dt * (1 - fraction);
  }
  syncAttached(state);
  evaluateSupport(state, surface, input.grip, dt);
  return 0;
}

function advanceAir(state, input, dt, context, depth = 0) {
  if (dt <= 1e-7 || state._justRecovered) return;
  const p = state.player, c = state._config;
  const x0 = p.x, y0 = p.y;
  const initialVX = p.vx, initialVY = p.vy;
  const axis = clamp(finite(input.axis), -1, 1);
  if (Math.abs(p.vx) < c.airControlSpeed || axis * p.vx < 0) p.vx += axis * c.airAcceleration * dt;
  p.vx *= Math.max(0, 1 - c.airDrag * dt);
  p.vy -= c.gravity * dt;
  const speed = length(p.vx, p.vy);
  if (speed > c.maximumSpeed) { p.vx *= c.maximumSpeed / speed; p.vy *= c.maximumSpeed / speed; }
  const x1 = x0 + p.vx * dt, y1 = y0 + p.vy * dt;
  const hit = findCollision(state, x0, y0, x1, y1, context);
  if (!hit) {
    p.x = x1; p.y = y1; p.speed = length(p.vx, p.vy);
    if (p.speed > 0.2) p.angle = Math.atan2(p.vy, p.vx);
    return;
  }
  state.diagnostics.collisionResolutions++;
  p.x = hit.pointX; p.y = hit.pointY;
  // Only advance acceleration to the actual hit. The remainder is integrated below.
  p.vx = initialVX + (p.vx - initialVX) * hit.fraction;
  p.vy = initialVY + (p.vy - initialVY) * hit.fraction;
  const relativeVX = p.vx - hit.pointVX, relativeVY = p.vy - hit.pointVY;
  const vn = relativeVX * hit.nx + relativeVY * hit.ny;
  if (hit.surface.hazard) {
    emit(state, 'impact', Math.abs(vn), hit.surface.id, { hazard: true });
    recover(state, 'press');
    return;
  }
  if (Math.abs(vn) > 0.6) emit(state, 'impact', Math.abs(vn), hit.surface.id);
  const tangentSpeed = relativeVX * hit.frame.tx + relativeVY * hit.frame.ty;
  p.u = hit.u; p.side = hit.side; p.speed = tangentSpeed;
  p.surfaceId = hit.surface.id; p.grounded = true; p._unsupported = 0;
  const remaining = dt * (1 - hit.fraction);
  const from = context.from + (context.to - context.from) * hit.fraction;
  const remainderContext = { ...context, from };
  const capReject = rejectsEndpointAttachment(state, hit, tangentSpeed);
  let supported = false;
  if (!capReject) {
    syncAttached(state);
    const hadContactAction = p._flipBuffer > 0 || p._releaseBuffer > 0;
    // The TURN can choose the supportable opposite face at the actual impact.
    // Do not reject that action merely because the incoming face cannot retain it.
    consumeContactActions(state);
    if (!p.grounded) {
      if (depth < 3 && remaining > 1e-6) advanceAir(state, input, remaining, remainderContext, depth + 1);
      return;
    }
    supported = evaluateSupport(state, hit.surface, input.grip, 0, true);
    if (!supported && hadContactAction) {
      // A deliberate turn that releases must retain its new-side trajectory.
      if (depth < 3 && remaining > 1e-6) advanceAir(state, input, remaining, remainderContext, depth + 1);
      return;
    }
  }
  if (capReject || !supported) {
    p.grounded = false; p.surfaceId = null; p._driveSurface = null;
    // Preserve the true cap-tangent component while removing inward motion.
    const normalRemoval = Math.min(0, vn) * 1.02;
    p.vx = hit.pointVX + relativeVX - normalRemoval * hit.nx;
    p.vy = hit.pointVY + relativeVY - normalRemoval * hit.ny;
    p.x = hit.pointX + hit.nx * 0.012;
    p.y = hit.pointY + hit.ny * 0.012;
    p.normalForce = 0;
    p._ignoreSurface = hit.surface.id; p._ignoreTime = 0.028;
    if (depth < 3 && remaining > 1e-6) advanceAir(state, input, remaining, remainderContext, depth + 1);
    return;
  }
  // Once attached, move with the current rigid shell pose, not the old collision pose.
  syncAttached(state);
  p.catchFlash = 0.25;
  p._coyote = 0; p._ignoreSurface = null; p._ignoreTime = 0;
  p._edgeSurface = null;
  state.stats.catches++;
  emit(state, 'catch', Math.abs(vn), hit.surface.id);
  consumeContactActions(state);
  if (p.grounded) {
    const airborneRemainder = advanceAttached(state, input, remaining) || 0;
    if (!p.grounded && airborneRemainder > 1e-6 && depth < 3) {
      advanceAir(state, input, airborneRemainder,
        { ...remainderContext, from: context.to - airborneRemainder / context.fullDt }, depth + 1);
    }
  } else if (depth < 3 && remaining > 1e-6) advanceAir(state, input, remaining, remainderContext, depth + 1);
}

function rejectsEndpointAttachment(state, hit, tangentSpeed) {
  const p = state.player;
  if (p._edgeSurface === hit.surface.id) {
    const distanceAlong = Math.abs(hit.u - p._edgeEnd) * hit.frame.pathLength;
    const reentryDistance = p.radius * 2.5 + (hit.surface.thickness ?? 0.3) / 2;
    // Keep real material collision, but require a spatially meaningful re-entry
    // before restoring the one-dimensional rail constraint at the same lip.
    if (distanceAlong < reentryDistance) return true;
    p._edgeSurface = null;
  }
  return hit.cap && (hit.capAlignment < 0.32
    || (hit.u <= 1e-6 && tangentSpeed <= 0.25)
    || (hit.u >= 1 - 1e-6 && tangentSpeed >= -0.25));
}

function resolveAttachedObstruction(state, input, hit) {
  const p = state.player;
  const vx = p.vx, vy = p.vy;
  const relativeVX = vx - hit.pointVX, relativeVY = vy - hit.pointVY;
  const vn = relativeVX * hit.nx + relativeVY * hit.ny;
  p.x = hit.pointX; p.y = hit.pointY;
  if (hit.surface.hazard) {
    emit(state, 'impact', Math.abs(vn), hit.surface.id, { hazard: true });
    recover(state, 'press');
    return;
  }
  if (Math.abs(vn) > 0.6) emit(state, 'impact', Math.abs(vn), hit.surface.id);
  p.u = hit.u; p.side = hit.side;
  p.speed = relativeVX * hit.frame.tx + relativeVY * hit.frame.ty;
  if (rejectsEndpointAttachment(state, hit, p.speed)) {
    p.grounded = false; p.surfaceId = null; p.normalForce = 0; p._driveSurface = null;
    const normalRemoval = Math.min(0, vn) * 1.02;
    p.vx = hit.pointVX + relativeVX - normalRemoval * hit.nx;
    p.vy = hit.pointVY + relativeVY - normalRemoval * hit.ny;
    p.x += hit.nx * 0.012; p.y += hit.ny * 0.012;
    p._ignoreSurface = hit.surface.id; p._ignoreTime = 0.028;
    state.stats.launches++;
    emit(state, 'launch', length(p.vx, p.vy), hit.surface.id, { reason: 'cap' });
    return;
  }
  p.surfaceId = hit.surface.id; p.grounded = true; p._unsupported = 0;
  syncAttached(state);
  const flipsBefore = state.stats.flips;
  consumeContactActions(state);
  if (!p.grounded) return;
  if (!evaluateSupport(state, hit.surface, input.grip, 0, true)) {
    if (state.stats.flips === flipsBefore) {
      p.vx += Math.max(0.04, -vn * 0.035) * hit.nx;
      p.vy += Math.max(0.04, -vn * 0.035) * hit.ny;
    }
    return;
  }
  p.catchFlash = 0.2;
  p._edgeSurface = null;
  state.stats.catches++;
  emit(state, 'catch', Math.abs(vn), hit.surface.id);
  consumeContactActions(state);
}

function segmentInGoal(x0, y0, x1, y1, goal) {
  const minX = goal.x - goal.w / 2, maxX = goal.x + goal.w / 2;
  const minY = goal.y - goal.h / 2, maxY = goal.y + goal.h / 2;
  let lo = 0, hi = 1;
  for (const [start, delta, min, max] of [[x0, x1 - x0, minX, maxX], [y0, y1 - y0, minY, maxY]]) {
    if (Math.abs(delta) < EPS) { if (start < min || start > max) return false; }
    else {
      const a = (min - start) / delta, b = (max - start) / delta;
      lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b));
      if (lo > hi) return false;
    }
  }
  return hi >= 0 && lo <= 1;
}

function tick(state, input, dt) {
  const p = state.player, c = state._config;
  state._justRecovered = false;
  if (!state.completed) state.elapsed += dt;
  p.previousX = p.x; p.previousY = p.y;
  p.flipFlash = Math.max(0, p.flipFlash - dt);
  p.catchFlash = Math.max(0, p.catchFlash - dt);
  p._flipBuffer = Math.max(0, p._flipBuffer - dt);
  p._releaseBuffer = Math.max(0, p._releaseBuffer - dt);
  p._catchAssist = Math.max(0, p._catchAssist - dt);
  p._ignoreTime = Math.max(0, p._ignoreTime - dt);
  p._coyote = Math.max(0, p._coyote - dt);
  if (p._edgeSurface && state._surfaces[p._edgeSurface]) {
    const edge = surfaceFrame(state, p._edgeSurface, p._edgeEnd);
    const thickness = (state._surfaces[p._edgeSurface].thickness ?? 0.3) / 2;
    if (length(p.x - edge.x, p.y - edge.y) > thickness + p.radius * 3.3 + 0.2) p._edgeSurface = null;
  }
  p.grip = Boolean(input.grip);
  if (input.flip) { p._flipBuffer = c.flipBuffer; p._catchAssist = c.catchAssistTime; }
  if (input.release) p._releaseBuffer = c.releaseBuffer;
  // Recovery's brief visual grace does not freeze world motion or player input.
  if (state._recoveryTimer > 0) state._recoveryTimer = Math.max(0, state._recoveryTimer - dt);
  if (Math.abs(finite(input.axis)) < 0.025) p._driveIntent = 0;
  if (!p.grounded) p._driveSurface = null;

  consumeContactActions(state);
  if (!p.grounded && p._releaseBuffer > 0 && p._coyote > 0) {
    p.vx += p._lastNX * c.peelImpulse; p.vy += p._lastNY * c.peelImpulse;
    p._releaseBuffer = 0; p._coyote = 0;
  }
  const attached = p.grounded ? state._surfaces[p.surfaceId] : null;
  const motor = attached ? motorAcceleration(state, input, attached) : 0;
  const time0 = state.time;
  const oldHinges = integrateHinges(state, input, motor, dt);
  state.time += dt;
  const context = { time0, fullDt: dt, from: 0, to: 1, oldHinges };
  if (p.grounded) {
    const remainder = advanceAttached(state, input, dt) || 0;
    if (!p.grounded && remainder > 1e-7) {
      advanceAir(state, input, remainder, { ...context, from: 1 - remainder / dt });
    }
  } else advanceAir(state, input, dt, context);
  if (state._justRecovered) return;

  // Riding one surface never grants permission to pass through another solid.
  if (attached && p.grounded && p.surfaceId === attached.id) {
    const obstruction = findCollision(state, p.previousX, p.previousY, p.x, p.y, context);
    if (obstruction) resolveAttachedObstruction(state, input, obstruction);
    if (state._justRecovered) return;
  }
  // Attached bodies can be struck by a moving press too.
  const hazard = findCollision(state, p.previousX, p.previousY, p.x, p.y, context, true);
  if (hazard) {
    emit(state, 'impact', Math.abs(hazard.approach), hazard.surface.id, { hazard: true });
    recover(state, 'press');
    return;
  }
  const values = [p.x, p.y, p.vx, p.vy, p.speed, p.u, p.angle, state.time, state.elapsed];
  if (!values.every(Number.isFinite) || Object.values(state.hinges).some(h => ![h.angle, h.omega, h.alpha].every(Number.isFinite))) {
    state.diagnostics.nonFiniteRecoveries++;
    recover(state, 'non-finite');
    return;
  }
  state.stats.maxSpeed = Math.max(state.stats.maxSpeed, length(p.vx, p.vy));
  updateCheckpoint(state, dt);
  if (!state.completed && state.level.goal && segmentInGoal(p.previousX, p.previousY, p.x, p.y, state.level.goal)) {
    state.completed = true; state.completionTime = state.elapsed;
    emit(state, 'complete', state.completionTime);
  }
  const bounds = state.level.bounds;
  if (bounds && (p.y < bounds.minY - 2 || p.x < bounds.minX - 10
      || p.x > bounds.maxX + 10 || p.y > bounds.maxY + 35)) recover(state, 'fall');
}

/** Advance fixed time. Larger caller steps are deterministically subdivided. */
export function step(state, input = {}, dt = PHYSICS.fixedStep) {
  if (!Number.isFinite(dt) || dt <= 0) return state;
  const duration = Math.min(dt, 0.125);
  const count = Math.max(1, Math.ceil(duration / state._config.fixedStep - 1e-9));
  const h = duration / count;
  state.diagnostics.maximumSubsteps = Math.max(state.diagnostics.maximumSubsteps, count);
  for (let i = 0; i < count; i++) {
    tick(state, { axis: input.axis, grip: input.grip,
      flip: Boolean(input.flip) && i === 0, release: Boolean(input.release) && i === 0 }, h);
  }
  return state;
}

export function telemetry(state) {
  const round = value => Number.isFinite(value) ? Math.round(value * 10000) / 10000 : null;
  const p = state.player;
  return {
    version: 'wrongside-physics-2', level: state.level.id,
    time: round(state.time), elapsed: round(state.elapsed), completed: state.completed,
    completionTime: state.completionTime == null ? null : round(state.completionTime),
    attempts: state.attempts, recoveries: state.recoveries,
    checkpoint: state.checkpoint ? { ...state.checkpoint } : null,
    player: { x: round(p.x), y: round(p.y), vx: round(p.vx), vy: round(p.vy),
      u: round(p.u), speed: round(p.speed), side: p.side, surfaceId: p.surfaceId,
      grounded: p.grounded, normalForce: round(p.normalForce), grip: p.grip,
      drivePolarity: p._drivePolarity, driveIntent: p._driveIntent },
    hinges: Object.fromEntries(Object.entries(state.hinges).map(([id, h]) => [id, {
      angle: round(h.angle), omega: round(h.omega), torque: round(h.torque),
      playerTorque: round(h.playerTorque), normalForce: round(h.normalForce), latched: h.latched,
    }])),
    stats: { ...state.stats }, diagnostics: { ...state.diagnostics },
  };
}
