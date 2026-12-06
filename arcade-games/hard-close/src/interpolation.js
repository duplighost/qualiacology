// Render-only interpolation between consecutive fixed simulation steps.
// Owns its numeric snapshot and reusable render objects; never writes to state.

const TAU = Math.PI * 2;
const PLAYER_FIELDS = ['x', 'y', 'z', 'vx', 'vy', 'vz'];
const EMPTY = [];
const hasOwn = Object.prototype.hasOwnProperty;

function copyOwn(target, source) {
  // Removing absent keys prevents a restored state inheriting an obsolete flag.
  for (const key in target) if (!hasOwn.call(source, key)) delete target[key];
  Object.assign(target, source);
  return target;
}

function blend(a, b, alpha) {
  return Number.isFinite(a) && Number.isFinite(b) ? a + (b - a) * alpha : b;
}

function angleDelta(a, b) {
  let delta = (b - a) % TAU;
  if (delta > Math.PI) delta -= TAU;
  else if (delta < -Math.PI) delta += TAU;
  return delta;
}

function angleBlend(a, b, alpha) {
  if (!Number.isFinite(a) || !Number.isFinite(b) || alpha === 1) return b;
  if (alpha === 0) return a;
  return a + angleDelta(a, b) * alpha;
}

export class RenderInterpolator {
  constructor({ teleportDistance = 2.5, maxStep = 0.05, maxDoorAngle = 0.45 } = {}) {
    this.teleportDistance = Number.isFinite(teleportDistance) && teleportDistance > 0 ? teleportDistance : 2.5;
    this.maxStep = Number.isFinite(maxStep) && maxStep > 0 ? maxStep : 0.05;
    this.maxDoorAngle = Number.isFinite(maxDoorAngle) && maxDoorAngle > 0 ? maxDoorAngle : 0.45;
    this._previousPlayer = {};
    this._previousDoors = new Map();
    this._renderDoorPool = new Map();
    this._render = {};
    this._renderPlayer = {};
    this._renderDoors = [];
    this._captureVersion = 0;
    this._sampleVersion = 0;
    this._valid = false;
    this._stateSource = null;
    this._playerSource = null;
    this.lastSnapReason = 'no-snapshot';
    this.lastAlpha = 1;
  }

  /** Call immediately BEFORE each fixed simulation step, including catch-up steps. */
  capture(state) {
    if (!state || !state.player) {
      this._valid = false;
      return this;
    }
    this._valid = true;
    this._stateSource = state;
    this._playerSource = state.player;
    this._mode = state.mode;
    this._phase = state.phase;
    this._time = state.time;
    this._runTime = state.runTime;
    this._falls = state.falls;
    const player = state.player;
    const previous = this._previousPlayer;
    for (let i = 0; i < PLAYER_FIELDS.length; i++) {
      const field = PLAYER_FIELDS[i];
      previous[field] = player[field];
    }
    previous.yaw = player.yaw;
    previous.attached = player.attached;
    previous.grounded = player.grounded;

    const version = ++this._captureVersion;
    const doors = Array.isArray(state.doors) ? state.doors : EMPTY;
    for (let i = 0; i < doors.length; i++) {
      const door = doors[i];
      let record = this._previousDoors.get(door.id);
      if (!record) {
        record = {};
        this._previousDoors.set(door.id, record);
      }
      record.angle = door.angle;
      record.omega = door.omega;
      record.x = door.x;
      record.y = door.y;
      record.z = door.z;
      record.r = door.r;
      record.axis = door.axis;
      record.seen = version;
    }
    for (const [id, record] of this._previousDoors) {
      if (record.seen !== version) this._previousDoors.delete(id);
    }
    return this;
  }

  /** Optional explicit flush for start/retry/load. State replacement is also detected. */
  reset(state = null) {
    this._valid = false;
    this._stateSource = null;
    this._playerSource = null;
    this.lastSnapReason = 'reset';
    this.lastAlpha = 1;
    if (state) this.capture(state);
    return this;
  }

  _discontinuity(current) {
    if (!this._valid) return 'no-snapshot';
    if (current !== this._stateSource || current.player !== this._playerSource) return 'state-replaced';
    if (current.mode !== this._mode) return 'mode-change';
    if (current.phase !== this._phase) return 'phase-change';
    if (Number.isFinite(current.time) && Number.isFinite(this._time)) {
      const elapsed = current.time - this._time;
      if (elapsed < -1e-7) return 'time-rewind';
      if (elapsed > this.maxStep) return 'nonconsecutive-step';
    }
    if (Number.isFinite(current.runTime) && Number.isFinite(this._runTime) && current.runTime < this._runTime - 1e-7) return 'run-rewind';
    if (Number.isFinite(current.falls) && Number.isFinite(this._falls) && current.falls !== this._falls) return 'fall-restore';
    const player = current.player;
    const previous = this._previousPlayer;
    const dx = player.x - previous.x;
    const dy = player.y - previous.y;
    const dz = player.z - previous.z;
    if (!Number.isFinite(dx + dy + dz)) return 'invalid-pose';
    if (dx * dx + dy * dy + dz * dz > this.teleportDistance * this.teleportDistance) return 'teleport';
    return null;
  }

  /**
   * Sample for camera/world only. alpha is residual accumulator / fixed timestep.
   * The returned object, player, door array and door objects are reused.
   * Do not retain it as a historical snapshot or mutate it.
   */
  sample(current, alpha = 1) {
    if (!current || !current.player) return current;
    const reason = this._discontinuity(current);
    const amount = reason ? 1 : Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 1));
    this.lastSnapReason = reason;
    this.lastAlpha = amount;
    const render = copyOwn(this._render, current);
    const player = copyOwn(this._renderPlayer, current.player);
    render.player = player;
    render.doors = this._renderDoors;

    if (amount < 1) {
      for (let i = 0; i < PLAYER_FIELDS.length; i++) {
        const field = PLAYER_FIELDS[i];
        player[field] = blend(this._previousPlayer[field], current.player[field], amount);
      }
      player.yaw = angleBlend(this._previousPlayer.yaw, current.player.yaw, amount);
    }

    const currentDoors = Array.isArray(current.doors) ? current.doors : EMPTY;
    const version = ++this._sampleVersion;
    this._renderDoors.length = currentDoors.length;
    for (let i = 0; i < currentDoors.length; i++) {
      const currentDoor = currentDoors[i];
      let entry = this._renderDoorPool.get(currentDoor.id);
      if (!entry) {
        entry = { value: {}, seen: version };
        this._renderDoorPool.set(currentDoor.id, entry);
      }
      entry.seen = version;
      const door = copyOwn(entry.value, currentDoor);
      this._renderDoors[i] = door;
      const previous = this._previousDoors.get(currentDoor.id);
      const sameGeometry = previous && previous.x === door.x && previous.y === door.y && previous.z === door.z && previous.r === door.r && previous.axis === door.axis;
      if (amount < 1 && sameGeometry && Number.isFinite(previous.angle) && Number.isFinite(door.angle) && Math.abs(angleDelta(previous.angle, door.angle)) <= this.maxDoorAngle) {
        door.angle = angleBlend(previous.angle, currentDoor.angle, amount);
        door.omega = blend(previous.omega, currentDoor.omega, amount);
      }
    }
    for (const [id, entry] of this._renderDoorPool) {
      if (entry.seen !== version) this._renderDoorPool.delete(id);
    }

    if (amount < 1 && player.attached !== null && player.attached !== undefined) {
      const door = this._renderDoorPool.get(player.attached)?.value;
      if (door && Number.isFinite(door.x) && Number.isFinite(door.y) && Number.isFinite(door.z) && Number.isFinite(door.r) && Number.isFinite(door.angle) && Number.isFinite(door.omega)) {
        // The INTERFACES.md grip reference is exactly 1.25 m above the feet.
        // Project onto the rendered arc, avoiding the chord/arc discrepancy
        // produced by independently lerping a body and its hinged handhold.
        const sine = Math.sin(door.angle);
        const cosine = Math.cos(door.angle);
        if (door.axis === 'x') {
          player.x = door.x;
          player.y = door.y + sine * door.r - 1.25;
          player.z = door.z + cosine * door.r;
          player.vx = 0;
          player.vy = cosine * door.r * door.omega;
          player.vz = -sine * door.r * door.omega;
        } else {
          player.x = door.x + cosine * door.r;
          player.y = door.y - 1.25;
          player.z = door.z + sine * door.r;
          player.vx = -sine * door.r * door.omega;
          player.vy = 0;
          player.vz = cosine * door.r * door.omega;
        }
        // A newly acquired grip is a new pose, not a blend from free-running yaw.
        if (this._previousPlayer.attached !== player.attached) player.yaw = current.player.yaw;
      }
    }
    return render;
  }
}
