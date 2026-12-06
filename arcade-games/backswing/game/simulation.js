/** BACKSWING — deterministic contact model. All lengths are world metres. */
export const FIXED_DT = 1 / 120;

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const finite = (x, fallback = 0) => Number.isFinite(x) ? x : fallback;

/** Normalized cantilever bending under a tip load, including its analytic slope. */
export function bendShape(u) {
  const t = clamp(finite(u), 0, 1);
  return 0.5 * t * t * (3 - t);
}

export function bendSlope(u) {
  const t = clamp(finite(u), 0, 1);
  return 1.5 * t * (2 - t);
}

export function surfacePoint(surface, motion, u, v) {
  const heading = finite(surface.heading);
  const forwardX = Math.sin(heading);
  const forwardZ = Math.cos(heading);
  const length = Math.max(0.01, finite(surface.length, 1));
  const width = Math.max(0.01, finite(surface.width, 1));
  const q = surface.kind === 'spring' ? finite(motion?.q) : 0;
  const along = finite(u) * length;
  const across = finite(v) * width * 0.5;
  return {
    x: finite(surface.x) + forwardX * along + forwardZ * across,
    y: finite(surface.y) - q * bendShape(u),
    z: finite(surface.z) + forwardZ * along - forwardX * across,
  };
}

export function sampleSurface(surface, motion, x, z) {
  const heading = finite(surface.heading);
  const forwardX = Math.sin(heading);
  const forwardZ = Math.cos(heading);
  const length = Math.max(0.01, finite(surface.length, 1));
  const width = Math.max(0.01, finite(surface.width, 1));
  const dx = finite(x) - finite(surface.x);
  const dz = finite(z) - finite(surface.z);
  const u = (dx * forwardX + dz * forwardZ) / length;
  const v = (dx * forwardZ - dz * forwardX) / (width * 0.5);
  const spring = surface.kind === 'spring';
  const q = spring ? finite(motion?.q) : 0;
  const qv = spring ? finite(motion?.qv) : 0;
  const slope = -q * bendSlope(u) / length;
  const nx = -slope * forwardX;
  const nz = -slope * forwardZ;
  const inverseLength = 1 / Math.hypot(nx, 1, nz);
  return {
    inside: u >= -1e-8 && u <= 1 + 1e-8 && Math.abs(v) <= 1 + 1e-8,
    height: finite(surface.y) - q * bendShape(u),
    normal: { x: nx * inverseLength, y: inverseLength, z: nz * inverseLength },
    velocity: { x: 0, y: -qv * bendShape(u), z: 0 },
    u,
    v,
  };
}

export const PHYSICS = Object.freeze({
  gravity: 24,
  runSpeed: 13.5,
  groundAcceleration: 86,
  groundBrake: 68,
  airAcceleration: 27,
  jumpSpeed: 9.2,
  releaseDelay: 0.15,
  coyoteTime: 0.11,
  inputBuffer: 0.15,
  bodyRadius: 0.32,
  standingForce: 10,
  loadingForce: 260,
});

const SAVE_VERSION = 1;
const STAT_KEYS = ['launches', 'landings', 'cleanLandings', 'falls', 'latches', 'maxHeight', 'maxSpeed'];
const EMPTY_INPUT = Object.freeze({moveX: 0, moveZ: 0, load: false});
const copy = value => JSON.parse(JSON.stringify(value));

function moveTowardVector(x, z, targetX, targetZ, maximumDelta) {
  const dx = targetX - x;
  const dz = targetZ - z;
  const distance = Math.hypot(dx, dz);
  if (distance <= maximumDelta || distance < 1e-8) return {x: targetX, z: targetZ};
  return {x: x + dx / distance * maximumDelta, z: z + dz / distance * maximumDelta};
}

function signedAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function newState(level) {
  const beams = {};
  for (const surface of level.surfaces) {
    if (surface.kind === 'spring') beams[surface.id] = {q: 0, qv: 0, latched: false};
  }
  const startSurface = level.surfaces.find(surface => surface.id === level.finish?.surfaceId)
    || level.surfaces.find(surface => surface.checkpoint) || level.surfaces[0];
  return {
    phase: 'ready',
    journey: 'out',
    time: 0,
    player: {
      x: finite(level.spawn?.x), y: finite(level.spawn?.y), z: finite(level.spawn?.z),
      vx: 0, vy: 0, vz: 0, heading: finite(level.spawn?.heading),
      grounded: true, surfaceId: startSurface?.id || null, load: 0, airtime: 0,
    },
    beams,
    checkpointId: startSurface?.id || null,
    maxRouteIndex: 0,
    returnRouteIndex: null,
    targetSurfaceId: null,
    stats: {launches: 0, landings: 0, cleanLandings: 0, falls: 0, latches: 0,
      maxHeight: finite(level.spawn?.y), maxSpeed: 0},
    turnTime: null,
    message: '',
  };
}

class Simulation {
  constructor(level, saved) {
    if (!level || !Array.isArray(level.surfaces) || !level.surfaces.length) {
      throw new Error('BACKSWING needs a level with playable surfaces.');
    }
    this.level = level;
    this.surfaces = level.surfaces;
    this.byId = new Map(this.surfaces.map(surface => [surface.id, surface]));
    this.route = this.surfaces.filter(surface => !surface.service)
      .slice().sort((a, b) => finite(a.routeIndex) - finite(b.routeIndex));
    this.landings = this.route.filter(surface => surface.kind === 'deck' && surface.checkpoint);
    this.state = newState(level);
    this._events = [];
    this._pending = [];
    this._arm = null;
    this._coyote = 0;
    this._buffer = 0;
    this._latchBuffer = 0;
    this._lastSupportVelocity = 0;
    this._wasLoad = false;
    this._suppressLoadUntilRelease = false;
    this._ignoreEdgesOnce = false;
    this._resumePhase = 'playing';
    this._contactAge = 0;
    this._lastGroundVelocity = 0;
    this._lastLandedSurface = null;
    this._lastRecoveryTime = -Infinity;
    this._oldMotions = {};
    this._flightOriginId = null;
    if (saved != null) this._restore(saved);
    this._updateTarget();
  }

  start({freshInput = false} = {}) {
    if (this.state.phase === 'ready') {
      this.state.phase = this._resumePhase;
      // Only the input adapter can distinguish a new physical gesture from
      // held state carried across a menu. Opt in after clearing that adapter.
      if (freshInput) this._clearIntent();
    }
    return this.state;
  }

  pause() {
    if (this.state.phase === 'playing' || this.state.phase === 'finished') {
      this._resumePhase = this.state.phase;
      this.state.phase = 'paused';
    }
    this._clearIntent(true);
  }

  resume({freshInput = false} = {}) {
    if (this.state.phase === 'paused') this.state.phase = this._resumePhase;
    this._clearIntent(!freshInput);
  }

  _clearIntent(suppress = false) {
    this._arm = null;
    this._buffer = 0;
    this._latchBuffer = 0;
    this._wasLoad = false;
    this.state.player.load = 0;
    this._suppressLoadUntilRelease = suppress;
    this._ignoreEdgesOnce = suppress;
  }

  reset() {
    this.state = newState(this.level);
    this._events = [];
    this._pending = [];
    this._coyote = 0;
    this._contactAge = 0;
    this._lastGroundVelocity = 0;
    this._lastSupportVelocity = 0;
    this._lastLandedSurface = null;
    this._lastRecoveryTime = -Infinity;
    this._resumePhase = 'playing';
    this._flightOriginId = null;
    this._clearIntent();
    this._updateTarget();
    return this.state;
  }

  _emit(type, details = {}) {
    const player = this.state.player;
    if (this._events.length < 24) this._events.push({
      type, x: player.x, y: player.y, z: player.z,
      surfaceId: player.surfaceId, ...details,
    });
  }

  _motion(surface) {
    return surface?.kind === 'spring' ? this.state.beams[surface.id] : undefined;
  }

  _sample(surface, x = this.state.player.x, z = this.state.player.z) {
    return sampleSurface(surface, this._motion(surface), x, z);
  }

  _contactVelocity(surface, sample, player = this.state.player) {
    const slopeX = -sample.normal.x / Math.max(0.001, sample.normal.y);
    const slopeZ = -sample.normal.z / Math.max(0.001, sample.normal.y);
    return sample.velocity.y + slopeX * player.vx + slopeZ * player.vz;
  }

  step(rawInput = EMPTY_INPUT, dt = FIXED_DT) {
    if (this.state.phase !== 'playing' && this.state.phase !== 'finished') return [];
    const elapsed = clamp(finite(dt, FIXED_DT), 0, 0.1);
    if (elapsed === 0) return [];
    this._events = this._pending.splice(0, 24);
    const count = Math.max(1, Math.ceil(elapsed / FIXED_DT - 1e-8));
    const stepSize = elapsed / count;
    for (let index = 0; index < count; index++) {
      const input = index === 0 ? rawInput : {
        ...rawInput, loadPressed: false, loadReleased: false,
        latchPressed: false, recoverPressed: false,
      };
      this._step(input, stepSize);
    }
    return this._events.slice();
  }

  _step(rawInput, dt) {
    const state = this.state;
    const player = state.player;
    if (state.phase === 'playing') state.time += dt;

    if (this._ignoreEdgesOnce) {
      rawInput = {...rawInput, loadPressed: false, loadReleased: false,
        latchPressed: false, recoverPressed: false};
      this._ignoreEdgesOnce = false;
    }

    let moveX = clamp(finite(rawInput.moveX), -1, 1);
    let moveZ = clamp(finite(rawInput.moveZ), -1, 1);
    const movementLength = Math.hypot(moveX, moveZ);
    if (movementLength > 1) { moveX /= movementLength; moveZ /= movementLength; }
    let load = !!rawInput.load;
    let release = !!rawInput.loadReleased || (this._wasLoad && !load);
    let press = !!rawInput.loadPressed || (!this._wasLoad && load);
    if (this._suppressLoadUntilRelease) {
      if (!load) this._suppressLoadUntilRelease = false;
      load = false; press = false; release = false;
    }
    this._wasLoad = load;
    this._coyote = Math.max(0, this._coyote - dt);
    this._buffer = Math.max(0, this._buffer - dt);
    this._latchBuffer = Math.max(0, this._latchBuffer - dt);
    // A deliberate press just before landing should reach the contact. It
    // cannot act on a beam remotely, survive a rigid landing, or repeat.
    if (rawInput.latchPressed && !player.grounded) this._latchBuffer = PHYSICS.inputBuffer;

    if (rawInput.recoverPressed) {
      this._recover(false);
      return;
    }
    const oldPosition = {x: player.x, y: player.y, z: player.z};
    const wasGrounded = player.grounded;
    let surface = this.byId.get(player.surfaceId);

    if (player.grounded && surface) {
      this._contactAge += dt;
      this._coyote = PHYSICS.coyoteTime;
      if (surface.kind !== 'spring') this._latchBuffer = 0;
      if ((rawInput.latchPressed || this._latchBuffer > 0) && surface.kind === 'spring') {
        const buffered = !rawInput.latchPressed;
        this._latchBuffer = 0;
        const motion = this._motion(surface);
        if (motion.latched) {
          motion.latched = false;
          motion.qv = 0;
          this._emit('unlatch', {intensity: clamp(Math.abs(motion.q) / this._maxBend(surface), 0, 1), buffered});
          // Opening restores actual spring motion. It grants no jump contribution.
          if (!load && motion.q > 0.15) this._arm = {
            surfaceId: surface.id, remaining: PHYSICS.releaseDelay, bonus: 0, source: 'recoil',
          };
        } else {
          motion.latched = true;
          motion.qv = 0;
          state.stats.latches++;
          this._arm = null;
          this._buffer = 0;
          player.load = 0;
          this._emit('latch', {intensity: clamp(Math.abs(motion.q) / this._maxBend(surface), 0, 1), buffered});
        }
      }
    } else {
      this._contactAge = 0;
    }

    if (press) this._arm = null;
    if (release) {
      if (player.grounded && surface) this._requestJump(surface);
      else if (this._coyote > 0) this._takeoff(this._lastSupportVelocity, PHYSICS.jumpSpeed, 'coyote');
      else this._buffer = PHYSICS.inputBuffer;
    }
    const canLoad = player.grounded && surface?.kind === 'spring' && !this._motion(surface)?.latched;
    const loading = load && canLoad && !this._arm;
    const desiredLoad = loading ? 1 : 0;
    player.load += clamp(desiredLoad - player.load, -dt * 10, dt * 14);

    // Real damped spring motion is integrated first; collision and the visible mesh
    // sample the same new q. A locked jaw dissipates motion and cannot load further.
    this._oldMotions = {};
    for (const beam of this.surfaces) {
      if (beam.kind !== 'spring') continue;
      const motion = state.beams[beam.id];
      this._oldMotions[beam.id] = {...motion};
      if (motion.latched) { motion.qv = 0; continue; }
      let force = 0;
      if (player.grounded && player.surfaceId === beam.id) {
        const contact = this._sample(beam);
        const leverage = bendShape(contact.u);
        force = leverage * (PHYSICS.standingForce + (loading ? PHYSICS.loadingForce * player.load : 0));
      }
      const stiffness = finite(beam.stiffness, 65);
      const damping = finite(beam.damping, 4.6);
      const acceleration = force - stiffness * motion.q - damping * motion.qv;
      motion.qv += acceleration * dt;
      motion.q += motion.qv * dt;
      const maximum = this._maxBend(beam);
      if (motion.q > maximum) { motion.q = maximum; motion.qv = Math.min(0, motion.qv); }
      if (motion.q < -maximum * 0.58) { motion.q = -maximum * 0.58; motion.qv = Math.max(0, motion.qv); }
      if (Math.abs(motion.q) < 1e-7 && Math.abs(motion.qv) < 1e-6) { motion.q = 0; motion.qv = 0; }
    }

    const speed = PHYSICS.runSpeed * (loading ? 0.94 : 1);
    let acceleration = player.grounded ? PHYSICS.groundAcceleration : PHYSICS.airAcceleration;
    if (movementLength < 0.015) {
      if (player.grounded) acceleration = PHYSICS.groundBrake;
      else acceleration = 0.25;
    }
    const movement = moveTowardVector(player.vx, player.vz, moveX * speed, moveZ * speed, acceleration * dt);
    player.vx = movement.x;
    player.vz = movement.z;
    player.x += player.vx * dt;
    player.z += player.vz * dt;
    if (Math.hypot(player.vx, player.vz) > 0.35) {
      const targetHeading = Math.atan2(player.vx, player.vz);
      player.heading += signedAngle(targetHeading - player.heading) * (1 - Math.exp(-18 * dt));
    }

    if (player.grounded && surface) {
      let contact = this._sample(surface);
      if (!contact.inside) {
        const replacement = this._adjacentSurface(player.x, player.z, oldPosition.y, surface.id);
        if (replacement) {
          surface = replacement.surface;
          contact = replacement.contact;
          player.surfaceId = surface.id;
          if (this._arm && this._arm.surfaceId !== surface.id) this._arm = null;
          this._enterSurface(surface, false);
        } else {
          if (this._arm?.surfaceId === surface.id) {
            const arm = this._arm;
            player.y = contact.height;
            this._takeoff(this._contactVelocity(surface, contact), arm.bonus, 'edge-release');
          } else {
            this._flightOriginId = surface.id;
            player.grounded = false;
            player.surfaceId = null;
            player.vy = this._lastSupportVelocity;
            this._arm = null;
            this._contactAge = 0;
          }
        }
      }
      if (player.grounded) {
        const contactVelocity = this._contactVelocity(surface, contact);
        player.y = contact.height;
        player.vy = contactVelocity;
        this._lastSupportVelocity = contactVelocity;
        const surfaceAcceleration = (contactVelocity - this._lastGroundVelocity) / dt;
        this._lastGroundVelocity = contactVelocity;
        player.airtime = 0;
        if (this._arm && this._arm.surfaceId === surface.id) {
          this._arm.remaining -= dt;
          if (this._arm.remaining <= 0) {
            const arm = this._arm;
            this._arm = null;
            if (arm.bonus > 0 || contactVelocity > 1.8) {
              this._takeoff(contactVelocity, arm.bonus, arm.source);
            }
          }
        } else if (!load && !this._motion(surface)?.latched && this._contactAge > 0.075
          && contactVelocity > 6 && surfaceAcceleration < -PHYSICS.gravity * 1.12) {
          // A rising surface can no longer pull feet down after its cresting motion.
          this._takeoff(contactVelocity, 0, 'passive-recoil');
        }
      }
    }

    if (!player.grounded) {
      const beforeAir = {x: oldPosition.x, y: wasGrounded ? player.y : oldPosition.y, z: oldPosition.z};
      player.vy -= PHYSICS.gravity * dt;
      player.y += player.vy * dt;
      player.airtime += dt;
      const landing = this._sweptLanding(beforeAir, player, wasGrounded);
      if (landing) this._land(landing.surface, landing.contact, landing.relativeSpeed);
    }
    if (player.grounded && player.surfaceId) {
      this._enterSurface(this.byId.get(player.surfaceId), false);
      if (this._buffer > 0 && !load) {
        this._buffer = 0;
        this._requestJump(this.byId.get(player.surfaceId));
      }
    }

    const ground = finite(this.level.bounds?.minY, -14);
    const outside = this.level.bounds && (player.x < this.level.bounds.minX - 35
      || player.x > this.level.bounds.maxX + 35 || player.z < this.level.bounds.minZ - 35
      || player.z > this.level.bounds.maxZ + 35);
    // The drained basin is a recovery zone, never a shortcut between chapters.
    const belowCheckpoint = player.y < this._checkpointHeight() - 28;
    if (player.y < ground || belowCheckpoint || outside || !this._playerFinite()) this._recover(true);
    state.stats.maxHeight = Math.max(state.stats.maxHeight, player.y);
    state.stats.maxSpeed = Math.max(state.stats.maxSpeed, Math.hypot(player.vx, player.vz));
    this._updateTarget();
  }

  _maxBend(surface) { return Math.max(0.5, finite(surface.maxDeflection, 2.8)); }

  _requestJump(surface) {
    if (!surface) return;
    const motion = this._motion(surface);
    if (surface.kind === 'spring' && !motion.latched) {
      this._arm = {surfaceId: surface.id, remaining: PHYSICS.releaseDelay,
        bonus: PHYSICS.jumpSpeed, source: 'release'};
    } else {
      this._takeoff(this._lastSupportVelocity, PHYSICS.jumpSpeed, 'jump');
    }
  }

  _takeoff(surfaceVelocity, bonus, source) {
    const player = this.state.player;
    const supportId = player.surfaceId;
    this._flightOriginId = supportId;
    // The moving contact contributes ONCE. No second conversion of spring energy.
    player.vy = finite(surfaceVelocity) + bonus;
    if (bonus > 0) player.vy = Math.max(bonus * 0.45, player.vy);
    player.grounded = false;
    player.surfaceId = null;
    player.airtime = 0;
    player.load = 0;
    this._arm = null;
    this._coyote = 0;
    this._buffer = 0;
    this._contactAge = 0;
    this.state.stats.launches++;
    this._emit('launch', {surfaceId: supportId, intensity: clamp(player.vy / 26, 0.05, 1),
      velocity: player.vy, source});
  }

  _adjacentSurface(x, z, previousHeight, oldId) {
    let best = null;
    for (const surface of this.surfaces) {
      if (surface.id === oldId) continue;
      const contact = this._sample(surface, x, z);
      if (!contact.inside || contact.height > previousHeight + 0.42 || contact.height < previousHeight - 0.65) continue;
      if (!best || contact.height > best.contact.height) best = {surface, contact};
    }
    return best;
  }

  _sweptLanding(previous, next, justDeparted) {
    let best = null;
    for (const surface of this.surfaces) {
      const motion = this._motion(surface);
      const beforeMotion = this._oldMotions[surface.id] || motion;
      const before = sampleSurface(surface, beforeMotion, previous.x, previous.z);
      const after = sampleSurface(surface, motion, next.x, next.z);
      // Landing forgiveness applies while arriving, never while leaving an edge.
      // Otherwise a falling step beyond a deck repeatedly snaps back to its lip.
      if (!after.inside) {
        const outsideBefore = Math.max(0, -before.u, before.u - 1, Math.abs(before.v) - 1);
        const outsideAfter = Math.max(0, -after.u, after.u - 1, Math.abs(after.v) - 1);
        if (before.inside || outsideAfter >= outsideBefore - 1e-9) continue;
      }
      const oldDistance = previous.y - before.height;
      const newDistance = next.y - after.height;
      if (oldDistance < -0.045 || newDistance > 0.025 || oldDistance - newDistance < 1e-7) continue;
      const fraction = clamp(oldDistance / (oldDistance - newDistance), 0, 1);
      const x = previous.x + (next.x - previous.x) * fraction;
      const z = previous.z + (next.z - previous.z) * fraction;
      const contact = this._sample(surface, x, z);
      const paddingU = PHYSICS.bodyRadius * 0.68 / surface.length;
      const paddingV = PHYSICS.bodyRadius * 0.68 / (surface.width * 0.5);
      if (contact.u < -paddingU || contact.u > 1 + paddingU || Math.abs(contact.v) > 1 + paddingV) continue;
      const velocity = this._contactVelocity(surface, after, next);
      const relativeSpeed = next.vy - velocity;
      if (relativeSpeed > 0.1 || (justDeparted && next.vy > velocity + 0.01)) continue;
      if (!best || fraction < best.fraction) best = {surface, contact: after, fraction, relativeSpeed};
    }
    return best;
  }

  _land(surface, contact, relativeSpeed) {
    const player = this.state.player;
    const flightTime = player.airtime;
    player.grounded = true;
    player.surfaceId = surface.id;
    if (surface.kind !== 'spring') this._latchBuffer = 0;
    // Pull only a small lip capture back onto the physical footprint.
    if (!contact.inside) {
      const point = surfacePoint(surface, this._motion(surface), clamp(contact.u, 0.002, 0.998), clamp(contact.v, -0.99, 0.99));
      player.x = point.x; player.z = point.z;
      contact = this._sample(surface);
    }
    player.y = contact.height;
    player.vy = this._contactVelocity(surface, contact);
    player.airtime = 0;
    this._contactAge = 0;
    this._lastGroundVelocity = player.vy;
    this._lastSupportVelocity = player.vy;
    this._coyote = PHYSICS.coyoteTime;
    const impact = Math.max(0, -relativeSpeed);
    const motion = this._motion(surface);
    if (motion && !motion.latched) {
      // A relative landing impulse loads the actual beam before its next spring step.
      motion.qv += Math.min(13, impact * 0.24) * bendShape(contact.u);
    }
    if (flightTime > 0.05) {
      this.state.stats.landings++;
      if (flightTime > 0.18 && this._lastLandedSurface !== surface.id && impact < 26) this.state.stats.cleanLandings++;
      this._lastLandedSurface = surface.id;
      this._emit('land', {intensity: clamp(impact / 27, 0.06, 1), impact});
    }
    this._enterSurface(surface, true);
  }

  _enterSurface(surface, landed) {
    if (!surface) return;
    const state = this.state;
    const routeIndex = finite(surface.routeIndex);
    state.maxRouteIndex = Math.max(state.maxRouteIndex, routeIndex);
    if (surface.checkpoint && surface.kind === 'deck' && state.checkpointId !== surface.id) {
      state.checkpointId = surface.id;
      this._emit('checkpoint', {surfaceId: surface.id, intensity: 0.25});
    }
    if (surface.summit && state.journey === 'out') {
      state.journey = 'back';
      state.turnTime = state.time;
      state.returnRouteIndex = routeIndex;
      state.message = 'Turn for home. The bends you kept are still here.';
      this._emit('turn', {surfaceId: surface.id, intensity: 0.7});
    }
    if (state.journey === 'back') {
      state.returnRouteIndex = Math.min(state.returnRouteIndex ?? routeIndex, routeIndex);
      if (surface.id === this.level.finish?.surfaceId && state.phase === 'playing') {
        state.phase = 'finished';
        // Results freeze the simulation. Settle the authoritative pose so the
        // renderer and audio do not keep reading the arrival velocity forever.
        // Inspect mode can apply fresh movement on later finished-state steps.
        this._clearIntent();
        state.player.vx = state.player.vy = state.player.vz = 0;
        this._lastSupportVelocity = this._lastGroundVelocity = 0;
        state.message = 'Back where you started. With a different way through.';
        this._emit('finish', {surfaceId: surface.id, intensity: 0.65});
      }
    }
  }

  _checkpointHeight() { return finite(this.byId.get(this.state.checkpointId)?.y, finite(this.level.spawn?.y)); }

  _playerFinite() {
    const p = this.state.player;
    return ['x', 'y', 'z', 'vx', 'vy', 'vz'].every(key => Number.isFinite(p[key]));
  }

  _recover(automatic) {
    const state = this.state;
    const surface = this.byId.get(state.checkpointId) || this.byId.get(this.level.finish?.surfaceId);
    const player = state.player;
    let point;
    if (surface?.id === this.level.finish?.surfaceId) point = this.level.spawn;
    else point = surfacePoint(surface, this._motion(surface), state.journey === 'back' ? 0.25 : 0.68, 0);
    player.x = point.x; player.y = point.y; player.z = point.z;
    player.vx = 0; player.vy = 0; player.vz = 0;
    player.heading = (surface?.heading || 0) + (state.journey === 'back' ? Math.PI : 0);
    player.grounded = true;
    player.surfaceId = surface.id;
    player.airtime = 0;
    player.load = 0;
    this._clearIntent(true);
    this._coyote = PHYSICS.coyoteTime;
    this._lastSupportVelocity = 0;
    this._lastGroundVelocity = 0;
    this._contactAge = 0;
    if (state.time - this._lastRecoveryTime > 0.2) state.stats.falls++;
    this._lastRecoveryTime = state.time;
    state.message = automatic ? 'Footing recovered. Your held bends remain.' : 'Back on the last stable landing.';
    this._emit('recover', {surfaceId: surface.id, intensity: 0.4, automatic});
    this._updateTarget();
  }

  recover() {
    const previousEvents = this._events;
    this._events = [];
    this._recover(false);
    const result = this._events.slice();
    this._events = previousEvents;
    return result;
  }

  _updateTarget() {
    const state = this.state;
    if (state.phase === 'finished') { state.targetSurfaceId = this.level.finish?.surfaceId; return; }
    if (state.journey === 'out') {
      const currentSurface = this.byId.get(state.player.surfaceId || this._flightOriginId);
      const current = finite(currentSurface?.routeIndex, state.maxRouteIndex);
      const threshold = currentSurface?.kind === 'deck' ? current + 1e-5 : current - 1e-5;
      const target = this.landings.find(surface => finite(surface.routeIndex) > threshold)
        || this.landings.find(surface => surface.summit) || this.landings[this.landings.length - 1];
      state.targetSurfaceId = target?.id || this.level.finish?.surfaceId;
    } else {
      const current = state.returnRouteIndex ?? state.maxRouteIndex;
      const candidates = this.landings.filter(surface => finite(surface.routeIndex) < current - 1e-5);
      state.targetSurfaceId = candidates[candidates.length - 1]?.id || this.level.finish?.surfaceId;
    }
  }

  serialize() {
    return {version: SAVE_VERSION, levelId: this.level.id,
      resumePhase: this.state.phase === 'paused' ? this._resumePhase : this.state.phase,
      state: copy(this.state)};
  }

  _restore(saved) {
    try {
      if (typeof saved === 'string') saved = JSON.parse(saved);
      if (!saved || saved.version !== SAVE_VERSION || saved.levelId !== this.level.id || !saved.state) throw new Error('version');
      const value = saved.state;
      if (!['ready', 'playing', 'paused', 'finished'].includes(value.phase)
        || !['out', 'back'].includes(value.journey)) throw new Error('phase');
      if (!Number.isFinite(value.time) || value.time < 0 || value.time > 1e7) throw new Error('time');
      const checkpoint = this.byId.get(value.checkpointId);
      if (!checkpoint?.checkpoint || checkpoint.kind !== 'deck') throw new Error('checkpoint');
      const p = value.player;
      if (!p || !['x', 'y', 'z', 'vx', 'vy', 'vz', 'heading', 'load', 'airtime']
        .every(key => Number.isFinite(p[key]))) throw new Error('player');
      if (Math.abs(p.x) > 1e4 || Math.abs(p.y) > 1e4 || Math.abs(p.z) > 1e4
        || Math.hypot(p.vx, p.vy, p.vz) > 250 || p.load < 0 || p.load > 1 || p.airtime < 0) throw new Error('bounds');
      if (typeof p.grounded !== 'boolean' || (p.grounded && !this.byId.has(p.surfaceId))) throw new Error('contact');
      if (!Number.isFinite(value.maxRouteIndex) || value.maxRouteIndex < 0) throw new Error('progress');
      if (value.journey === 'back' && (!Number.isFinite(value.turnTime) || value.turnTime < 0
        || value.turnTime > value.time || !Number.isFinite(value.returnRouteIndex))) throw new Error('return');
      if (!value.stats || !STAT_KEYS.every(key => Number.isFinite(value.stats[key]) && value.stats[key] >= 0)) throw new Error('stats');
      const restored = newState(this.level);
      for (const surface of this.surfaces) {
        if (surface.kind !== 'spring') continue;
        const beam = value.beams?.[surface.id];
        const maximum = this._maxBend(surface);
        if (!beam || !Number.isFinite(beam.q) || !Number.isFinite(beam.qv) || typeof beam.latched !== 'boolean'
          || beam.q > maximum + 1e-5 || beam.q < -maximum * 0.58 - 1e-5 || Math.abs(beam.qv) > 150
          || (beam.latched && Math.abs(beam.qv) > 1e-6)) throw new Error('beam');
        restored.beams[surface.id] = {q: beam.q, qv: beam.qv, latched: beam.latched};
      }
      restored.phase = 'ready';
      restored.journey = value.journey;
      restored.time = value.time;
      restored.player = {...restored.player, ...Object.fromEntries(Object.keys(restored.player).map(key => [key, p[key]])), load: 0};
      restored.checkpointId = value.checkpointId;
      restored.maxRouteIndex = value.maxRouteIndex;
      restored.returnRouteIndex = value.returnRouteIndex ?? null;
      restored.stats = Object.fromEntries(STAT_KEYS.map(key => [key, value.stats[key]]));
      restored.turnTime = value.turnTime ?? null;
      restored.message = 'Your saved run is ready. Held bends are unchanged.';
      this.state = restored;
      this._resumePhase = value.phase === 'finished' || saved.resumePhase === 'finished' ? 'finished' : 'playing';
      this._clearIntent(true);
      if (p.grounded) this._coyote = PHYSICS.coyoteTime;
    } catch (_) {
      this.state = newState(this.level);
      this.state.message = 'The saved run could not be restored. A new run is ready.';
    }
  }

  dispose() {
    this._events.length = 0;
    this._pending.length = 0;
    this._arm = null;
  }
}

export async function createSimulation(level, saved = null) {
  return new Simulation(level, saved);
}
