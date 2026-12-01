/**
 * Borrowed Hills — one shared physical surface.
 * This module intentionally has no browser, renderer, or audio dependencies.
 * Units are metres, seconds and kilograms. s increases toward the shore.
 */
export const COURSE_LENGTH = 3200;
export const COURSE_END = 3350;
export const SUPPORT_SPACING = 100;
export const APPROACH_START = -100;
export const TERRAIN_FEATURES = Object.freeze([
  Object.freeze({ s: 850, radius: 44, height: 6.0, side: -1, name: 'Basin transfer' }),
  Object.freeze({ s: 1750, radius: 44, height: 7.0, side: 1, name: 'Headland saddle' }),
  Object.freeze({ s: 2850, radius: 44, height: 7.7, side: -1, name: 'Shoreward sweep' }),
]);

const G = 9.81;
const FIXED_STEP = 1 / 120;
const LOAD_RADIUS_S = 14;
const LOAD_RADIUS_U = 8;
const LOAD_DEPTH = 1.05;
const CHARGE_TIME = 0.90;
const REBOUND_TIME = 0.28;
const SOURCE_COAST_TIME = 0.12;
const WAVE_SPEED = 33;
const WAVE_RADIUS_S = 18;
const WAVE_RADIUS_U = 10;
const WAVE_LIFE = 9;
const WAVE_RISE = 0.35;
const WAVE_DAMP = 5;
const WAVE_LIMIT = 3.2;
const MAX_WAVES = 48;
const MAX_REBOUNDS = 16;
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const finite = Number.isFinite;

function smooth(a, b, x) {
  const q = clamp((x - a) / (b - a), 0, 1);
  return q * q * (3 - 2 * q);
}

function smoothD(a, b, x) {
  const q = (x - a) / (b - a);
  return q > 0 && q < 1 ? 6 * q * (1 - q) / (b - a) : 0;
}

function widthWithDerivative(s) {
  const a = (s - 850) / 380;
  const b = (s - 2060) / 310;
  const ea = Math.exp(-a * a), eb = Math.exp(-b * b);
  return {
    w: 12 + 4 * ea - 2 * eb + 10 * smooth(3130, 3220, s),
    ds: -8 * a * ea / 380 + 4 * b * eb / 310 + 10 * smoothD(3130, 3220, s),
  };
}

export function halfWidth(s) { return widthWithDerivative(s).w; }

function baseSample(s, u) {
  const wd = widthWithDerivative(s);
  const w = wd.w, ws = wd.ds;
  const q = u / w;
  const side = Math.abs(u);
  const edge = (side - w + 3.5) / 3.5;
  const rim = smooth(0, 1, edge);
  const rimD = smoothD(0, 1, edge);
  const bank = 0.65 * q * q + 1.15 * rim;
  const bankS = -1.3 * u * u * ws / (w * w * w) - 1.15 * rimD * ws / 3.5;
  const bankU = 1.3 * u / (w * w) + 1.15 * rimD * Math.sign(u) / 3.5;
  const p = Math.PI * s / SUPPORT_SPACING;
  const pin = Math.sin(p) ** 2;
  const pinS = Math.PI / SUPPORT_SPACING * Math.sin(2 * p);
  let crest = 0, crestS = 0, crestU = 0;
  for (const feature of TERRAIN_FEATURES) {
    const [shape, shapeD] = compact((s - feature.s) / feature.radius);
    if (shape === 0) continue;
    const lane = 0.5 + feature.side * u / (1.2 * w);
    const lateral = smooth(0, 1, lane), lateralD = smoothD(0, 1, lane);
    const lateralS = lateralD * -feature.side * u * ws / (1.2 * w * w);
    const lateralU = lateralD * feature.side / (1.2 * w);
    crest += feature.height * shape * lateral;
    crestS += feature.height * (shapeD / feature.radius * lateral + shape * lateralS);
    crestU += feature.height * shape * lateralU;
  }
  const line = 25 - 0.0048 * s - 5.3 * Math.sin(0.0021 * s) - 2.4 * Math.sin(0.0082 * s);
  const lineS = -0.0048 - 0.01113 * Math.cos(0.0021 * s) - 0.01968 * Math.cos(0.0082 * s);
  const route = line - 2.3 * pin + bank + pin * crest;
  const routeS = lineS - 2.3 * pinS + bankS + pinS * crest + pin * crestS;
  const routeU = bankU + pin * crestU;
  const firm = 8.2 + 0.12 * q * q;
  const firmS = -0.24 * u * u * ws / (w * w * w);
  const firmU = 0.24 * u / (w * w);
  const f = smooth(3040, COURSE_LENGTH, s), fd = smoothD(3040, COURSE_LENGTH, s);
  return {
    height: route * (1 - f) + firm * f,
    ds: routeS * (1 - f) + firmS * f + (firm - route) * fd,
    du: routeU * (1 - f) + firmU * f,
    dt: 0,
  };
}

export function baseHeight(s, u = 0) { return baseSample(s, u).height; }
export function supportHeight(s) { return baseHeight(s, 0); }

export function coursePoint(s, u = 0) {
  const x0 = 85 * Math.sin(s * 0.0019) + 32 * Math.sin(s * 0.0043);
  const slope = 85 * 0.0019 * Math.cos(s * 0.0019) + 32 * 0.0043 * Math.cos(s * 0.0043);
  const inv = 1 / Math.hypot(slope, 1);
  const dx = slope * inv, dz = inv;
  return { x: x0 + u * dz, y: baseHeight(s, u), z: s - u * dx, dx, dz };
}

function support(s) {
  const p = Math.PI * s / SUPPORT_SPACING;
  const f = 1 - smooth(3040, COURSE_LENGTH, s);
  const fd = -smoothD(3040, COURSE_LENGTH, s);
  const sn = Math.sin(p);
  return {
    value: sn * sn * f,
    ds: Math.PI / SUPPORT_SPACING * Math.sin(2 * p) * f + sn * sn * fd,
  };
}

// C2 compact profile. The wave profile has zero integrated displacement.
function compact(x) {
  if (Math.abs(x) >= 1) return [0, 0];
  const a = 1 - x * x;
  return [a * a * a, -6 * x * a * a];
}

function packetProfile(x) {
  if (Math.abs(x) >= 1) return [0, 0];
  const a = 1 - x * x;
  return [a * a * a * (1 - 9 * x * x), -24 * x * a * a * (1 - 3 * x * x)];
}

function waveEnvelope(age, life = WAVE_LIFE) {
  if (age <= 0 || age >= life) return [0, 0];
  const rise = smooth(0, WAVE_RISE, age), riseD = smoothD(0, WAVE_RISE, age);
  const end = 1 - smooth(life - 1, life, age), endD = -smoothD(life - 1, life, age);
  const decay = Math.exp(-age / WAVE_DAMP);
  return [rise * end * decay, (riseD * end + rise * endD - rise * end / WAVE_DAMP) * decay];
}

function reboundState(r, time) {
  const age = time - r.birth;
  if (age < 0 || age >= REBOUND_TIME) return null;
  const q = age / REBOUND_TIME;
  const h0 = 2 * q ** 3 - 3 * q * q + 1;
  const h1 = q ** 3 - 2 * q * q + q;
  const d0 = (6 * q * q - 6 * q) / REBOUND_TIME;
  const d1 = 3 * q * q - 4 * q + 1;
  const a = Math.min(age, SOURCE_COAST_TIME);
  const travel = a - a * a / (2 * SOURCE_COAST_TIME);
  const velocity = age < SOURCE_COAST_TIME ? 1 - age / SOURCE_COAST_TIME : 0;
  return {
    s: r.s + r.vs * travel, u: r.u + r.vu * travel,
    vs: r.vs * velocity, vu: r.vu * velocity,
    depth: r.depth * h0 + r.depthRate * REBOUND_TIME * h1,
    depthRate: r.depth * d0 + r.depthRate * d1,
  };
}

function depression(s, u, p) {
  const [a, ad] = compact((s - p.s) / LOAD_RADIUS_S);
  const [b, bd] = compact((u - p.u) / LOAD_RADIUS_U);
  const ds = -p.depth * ad / LOAD_RADIUS_S * b;
  const du = -p.depth * a * bd / LOAD_RADIUS_U;
  return {
    h: -p.depth * a * b,
    ds, du,
    dt: -p.depthRate * a * b - ds * p.vs - du * p.vu,
  };
}

function rider(id, name, s, u, vs, mass, role, color, phase) {
  return {
    id, name, s, u, y: baseHeight(s, u), vs, vu: 0, vy: 0,
    grounded: true, charge: 0, steer: 0, impact: 0, mass, role, color,
    airAge: 0, edgeHit: 0, tuck: false, lastSourceId: null,
    _phase: phase, _holding: false, _holdAge: 0, _depthRate: 0,
    _nextPump: 1.5 + phase * 0.65, _pumpUntil: -1, _pumpStarted: -1,
    _safeS: Math.max(3, Math.floor(s / 100) * 100 + 3),
    _targetSpeed: vs, _lastSupportForce: G,
  };
}

/** Inelastic contact removes inward normal velocity and preserves tangential
 * momentum in the moving surface's reference frame. A downhill landing can
 * therefore turn falling motion into forward motion without creating energy. */
export function resolveLandingVelocity(vs, vu, vy, surface) {
  const { ds, du, dt } = surface;
  const den = 1 + ds * ds + du * du;
  const inward = Math.min(0, vy - dt - ds * vs - du * vu);
  const impulse = inward / den;
  return {
    vs: vs + impulse * ds,
    vu: vu + impulse * du,
    vy: vy - impulse,
    impact: -inward / Math.sqrt(den),
  };
}

export class Simulation {
  constructor({ seed = 52741 } = {}) {
    this.seed = seed >>> 0;
    this.reset();
  }

  reset(startS = 12) {
    startS = clamp(finite(startS) ? startS : 12, 3, COURSE_LENGTH - 1);
    this.time = 0;
    this.finished = false;
    this.waves = [];
    this.rebounds = [];
    this._loads = [];
    this._events = [];
    this._received = new Set();
    this._nextWaveId = 1;
    this._random = this.seed;
    this.stats = { wavesMade: 0, sharedGiven: 0, sharedReceived: 0, airtime: 0, maxAir: 0, recoveries: 0, finishTime: null };
    this.diagnostics = { supportForceLimits: 0, waveCapacitySkips: 0, steps: 0, npcRecoveries: 0 };
    this.riders = [
      rider('player', 'You', startS, 0, 11.5, 75, 'player', 0xd59e64, 0),
      rider('mara', 'Mara', startS + 35, 1.2, 13.5, 100, 'heavy', 0xa8583f, 1.3),
      rider('ivo', 'Ivo', startS + 90, -3.2, 14.5, 62, 'light', 0x668e94, 2.8),
      rider('nell', 'Nell', startS - 32, 3.2, 18.5, 78, 'tall', 0xc6b476, 4.2),
    ];
    this.player = this.riders[0];
    this._syncLoads();
    for (const r of this.riders) {
      const h = this.sample(r.s, r.u);
      r.y = h.height;
      r.vy = h.ds * r.vs;
    }
    return this;
  }

  _rand() {
    this._random = (Math.imul(1664525, this._random) + 1013904223) >>> 0;
    return this._random / 4294967296;
  }

  _syncLoads() {
    this._loads = this.riders.map(r => ({
      s: r.s, u: r.u, vs: r.vs, vu: r.vu,
      depth: r.grounded ? LOAD_DEPTH * r.charge * Math.sqrt(r.mass / 75) : 0,
      depthRate: r.grounded ? r._depthRate : 0,
      maxDepth: LOAD_DEPTH * Math.sqrt(r.mass / 75),
      id: r.id,
    }));
  }

  sample(s, u, time = this.time) {
    const out = baseSample(s, u);
    const pin = support(s);
    let localH = 0, localS = 0, localU = 0, localT = 0;
    const delta = time - this.time;
    for (const load of this._loads) {
      if (load.depth <= 0 && load.depthRate === 0) continue;
      const depth = clamp(load.depth + load.depthRate * delta, 0, load.maxDepth);
      const p = {
        s: load.s + load.vs * delta, u: load.u + load.vu * delta,
        vs: load.vs, vu: load.vu, depth,
        depthRate: depth > 0 && depth < load.maxDepth ? load.depthRate : 0,
      };
      const h = depression(s, u, p);
      localH += h.h; localS += h.ds; localU += h.du; localT += h.dt;
    }
    for (const rebound of this.rebounds) {
      const p = reboundState(rebound, time);
      if (!p) continue;
      const h = depression(s, u, p);
      localH += h.h; localS += h.ds; localU += h.du; localT += h.dt;
    }
    let wh = 0, ws = 0, wu = 0, wt = 0;
    const contributions = [];
    for (const wave of this.waves) {
      const age = time - wave.birth;
      if (age <= 0 || age >= wave.lifetime) continue;
      const x = (s - wave.s - wave.speed * age) / wave.radiusS;
      const y = (u - wave.u) / wave.radiusU;
      if (Math.abs(x) >= 1 || Math.abs(y) >= 1) continue;
      const [p, pd] = packetProfile(x), [l, ld] = compact(y);
      const [e, ed] = waveEnvelope(age, wave.lifetime);
      const a = wave.amplitude * e;
      const h = a * p * l;
      const hs = a * pd / wave.radiusS * l;
      const hu = a * p * ld / wave.radiusU;
      const ht = wave.amplitude * ed * p * l - hs * wave.speed;
      wh += h; ws += hs; wu += hu; wt += ht;
      contributions.push({ id: wave.id, sourceId: wave.sourceId, h, ds: hs, du: hu, dt: ht });
    }
    const sat = Math.tanh(wh / WAVE_LIMIT);
    const satD = 1 - sat * sat;
    const dynamicH = localH + WAVE_LIMIT * sat;
    const dynamicS = localS + ws * satD;
    const dynamicU = localU + wu * satD;
    const dynamicT = localT + wt * satD;
    out.height += pin.value * dynamicH;
    out.ds += pin.ds * dynamicH + pin.value * dynamicS;
    out.du += pin.value * dynamicU;
    out.dt = pin.value * dynamicT;
    out.dynamic = pin.value * dynamicH;
    out.contributors = contributions;
    let strongest = null, weight = 0;
    for (const c of contributions) {
      c.ds = pin.ds * c.h + pin.value * c.ds * satD;
      c.du *= pin.value * satD;
      c.dt *= pin.value * satD;
      c.h *= pin.value;
      if (Math.abs(c.h) > weight) { weight = Math.abs(c.h); strongest = c; }
    }
    out.sourceId = strongest?.sourceId ?? null;
    out.waveId = strongest?.id ?? null;
    return out;
  }

  _event(type, r, extra = {}) {
    this._events.push({ type, riderId: r.id, s: r.s, u: r.u, time: this.time, ...extra });
    if (this._events.length > 160) this._events.splice(0, this._events.length - 160);
  }

  consumeEvents() { const events = this._events; this._events = []; return events; }

  _release(r, emit = true) {
    if (!r.grounded || r.charge <= 0.00001) {
      r.charge = 0; r._holdAge = 0; r._depthRate = 0; r._holding = false;
      return;
    }
    const depth = LOAD_DEPTH * r.charge * Math.sqrt(r.mass / 75);
    this.rebounds.push({ s: r.s, u: r.u, birth: this.time, depth,
      depthRate: r._depthRate, vs: r.vs, vu: r.vu, sourceId: r.id });
    if (this.rebounds.length > MAX_REBOUNDS) this.rebounds.shift();
    const effective = support(r.s).value;
    // This packet coefficient is calibrated alongside the retained rebound;
    // there is no conventional jump impulse or event-based velocity reward.
    const amplitude = 1.20 * r.charge * Math.sqrt(r.mass / 75) * effective / Math.SQRT2;
    if (emit && amplitude > 0.012) {
      let emitted = 0;
      for (const direction of [-1, 1]) {
        if (this.waves.length >= MAX_WAVES) {
          const disposable = this.waves.findIndex(w => (this.time - w.birth) > w.lifetime - 1.2);
          if (disposable >= 0) this.waves.splice(disposable, 1);
          else { this.diagnostics.waveCapacitySkips++; continue; }
        }
        this.waves.push({ id: this._nextWaveId++, sourceId: r.id, s: r.s, u: r.u,
          birth: this.time, amplitude, speed: direction * WAVE_SPEED,
          radiusS: WAVE_RADIUS_S, radiusU: WAVE_RADIUS_U, lifetime: WAVE_LIFE });
        emitted++;
      }
      if (emitted) {
        if (r.id === 'player') this.stats.wavesMade++;
        this._event('release', r, { sourceId: r.id, strength: clamp(r.charge * effective, 0, 1) });
      }
    }
    r.charge = 0; r._holdAge = 0; r._depthRate = 0; r._holding = false;
  }

  _npcInput(r) {
    const parking = 3230 + (this.riders.indexOf(r) - 1) * 22;
    // The open spans allow a visibly tucked commute after the cautious start.
    // This schedule depends on the worker's own place, never player distance.
    const opens = r.role === 'heavy' ? smooth(450, 850, r.s)
      : r.role === 'light' ? smooth(650, 1050, r.s) : smooth(700, 1200, r.s);
    const openCruise = r.role === 'heavy' ? 21.7 : r.role === 'light' ? 21.4 : 21.0;
    let targetSpeed = r._targetSpeed * (1 - opens) + openCruise * opens;
    if (r.s > 3080) targetSpeed = Math.min(targetSpeed, Math.sqrt(Math.max(0, 10 * (parking - r.s))));
    const forward = clamp((targetSpeed - r.vs) * 0.65, -1, 1);
    const lane = (r.role === 'heavy' ? 1.2 : r.role === 'light' ? -3.2 : 3.2)
      + Math.sin(this.time * 0.13 + r._phase) * 1.25;
    let avoid = 0;
    for (const other of this.riders) {
      if (other === r || Math.abs(other.y - r.y) > 2.4) continue;
      const distance = other.s - r.s;
      if (Math.abs(distance) > 18) continue;
      const predicted = distance + (other.vs - r.vs) * 0.72;
      const nearS = distance * predicted < 0 ? 0 : Math.min(Math.abs(distance), Math.abs(predicted));
      const separation = r.u - other.u;
      const futureSeparation = separation + (r.vu - other.vu) * 0.4;
      const nearU = separation * futureSeparation < 0 ? 0 : Math.min(Math.abs(separation), Math.abs(futureSeparation));
      let side = Math.abs(separation) > 0.15 ? Math.sign(separation) : r.id < other.id ? -1 : 1;
      if (Math.abs(r.u + side * 2.5) > halfWidth(r.s) - 1.5) side *= -1;
      avoid += side * 0.95 * (1 - smooth(1.8, 7.5, nearS)) * (1 - smooth(0.7, 2.2, nearU));
    }
    const steer = clamp((lane - r.u) * 0.22 - r.vu * 0.25 + avoid, -0.95, 0.95);
    if (r.s >= 3070) return { forward, steer, charging: false, tuck: false };
    if (r._pumpUntil < 0 && this.time >= r._nextPump && r.grounded) {
      const duration = r.role === 'heavy' ? 0.97 : r.role === 'light' ? 0.64 : 0.84;
      r._pumpStarted = this.time;
      r._pumpUntil = this.time + duration;
    }
    let charging = r._pumpUntil >= 0 && r.grounded;
    if (charging && this.time >= r._pumpUntil) {
      // Delay a release briefly when a rigid drum currently carries the load.
      if (support(r.s).value < 0.22 && this.time < r._pumpUntil + 0.7) charging = true;
      else {
        charging = false;
        r._pumpUntil = -1;
        r._nextPump = this.time + (r.role === 'heavy' ? 3.3 : r.role === 'light' ? 2.6 : 3.0) + this._rand() * 0.6;
      }
    }
    if (!r.grounded && r._pumpUntil >= 0) {
      r._pumpUntil = -1; r._nextPump = this.time + 1.2 + this._rand();
    }
    return { forward, steer, charging, tuck: opens > 0.25 && !charging };
  }

  _prepareCharge(r, input, dt) {
    const charging = Boolean(input.charging);
    if (!charging && r._holding) this._release(r, true);
    if (charging && r.grounded) {
      if (!r._holding) { r._holding = true; r._holdAge = 0; }
      const age = r._holdAge;
      r.charge = smooth(0, CHARGE_TIME, age);
      r._depthRate = LOAD_DEPTH * Math.sqrt(r.mass / 75) * smoothD(0, CHARGE_TIME, age);
      r._nextHoldAge = Math.min(CHARGE_TIME, age + dt);
    } else {
      r._depthRate = 0;
      r._nextHoldAge = 0;
      if (!r.grounded && r.charge > 0) {
        // Automatic unloading is handled at contact loss, not by floating loads.
        r.charge = 0; r._holding = false; r._holdAge = 0;
      }
    }
  }

  _integrate(r, input, dt) {
    const oldS = r.s, oldU = r.u;
    const old = this.sample(r.s, r.u);
    const wasGrounded = r.grounded;
    const forward = clamp(Number(input.forward) || 0, -1, 1);
    const steer = clamp(Number(input.steer) || 0, -1, 1);
    r.tuck = Boolean(input.tuck);
    r.steer += (steer - r.steer) * (1 - Math.exp(-dt / 0.12));
    r.impact *= Math.exp(-dt * 5.5);
    r.edgeHit *= Math.exp(-dt * 7);

    if (r.grounded) {
      const materialVelocity = old.dt + old.ds * r.vs + old.du * r.vu;
      const rawNormal = G + (materialVelocity - r.vy) / Math.max(dt, 0.0001);
      const normal = clamp(rawNormal, 0, G * 4);
      if (rawNormal > G * 4) this.diagnostics.supportForceLimits++;
      r._lastSupportForce = normal;
      const den = 1 + old.ds * old.ds + old.du * old.du;
      let accS = -normal * old.ds / den;
      let accU = -normal * old.du / den;
      const tuck = input.tuck ? 1 : 0;
      const pushTaper = 1 - smooth(12, tuck ? 28 : 23.5, Math.max(0, r.vs));
      if (forward > 0) accS += forward * 4.9 * pushTaper;
      else if (forward < 0 && r.vs > 0) accS += forward * 11;
      const drag = (0.020 * r.vs + (tuck ? 0.00105 : 0.0017) * r.vs * Math.abs(r.vs)) * (1 + r.charge * 0.12);
      accS -= drag;
      const targetSideSpeed = r.steer * Math.min(11, 2.0 + Math.abs(r.vs) * (tuck ? 0.31 : 0.43));
      accU += (targetSideSpeed - r.vu) * (tuck ? 3.3 : 4.8);
      accS -= Math.abs(r.vu) * Math.abs(r.steer) * 0.035;
      r.vs = clamp(r.vs + accS * dt, 0, 40);
      r.vu = clamp(r.vu + accU * dt, -13, 13);
    } else {
      const target = r.steer * Math.min(9, 2 + Math.abs(r.vs) * 0.3);
      r.vu += (target - r.vu) * Math.min(1, dt * 1.7);
      r.vs *= Math.exp(-0.006 * dt);
    }

    let nextS = r.s + r.vs * dt;
    let nextU = r.u + r.vu * dt;
    const width = halfWidth(nextS);
    let rimContact = false;
    const rimU = Math.sign(nextU || 1) * (width - 0.65);
    const rimHeight = Math.abs(nextU) > width - 0.65 ? this.sample(nextS, rimU, this.time + dt).height : -Infinity;
    // The visible cable guide catches low wheel hops. A deliberate high jump
    // can clear it; ordinary carving into the bank cannot eject the rider.
    if (Math.abs(nextU) > width - 0.65 && (r.grounded || r.y <= rimHeight + 0.7)) {
      nextU = Math.sign(nextU) * (width - 0.65);
      if (Math.sign(r.vu) === Math.sign(nextU)) r.vu *= -0.12;
      r.vs *= 0.998;
      r.edgeHit = 1;
      rimContact = true;
    }
    if (nextS >= COURSE_END - 0.65) {
      nextS = COURSE_END - 0.65; r.vs = 0;
    }
    if (nextS < APPROACH_START + 1) { nextS = APPROACH_START + 1; r.vs = 0; }
    const next = this.sample(nextS, nextU, this.time + dt);
    const groundVelocity = (next.height - old.height) / dt;
    let nextY;
    if (r.grounded) {
      const requiredNormal = G + (groundVelocity - r.vy) / dt;
      if (!rimContact && requiredNormal < -0.85 && Math.abs(groundVelocity - r.vy) > 0.012) {
        r.grounded = false;
        nextY = r.y + r.vy * dt - 0.5 * G * dt * dt;
        r.vy -= G * dt;
        r.airAge = 0;
      } else {
        nextY = next.height;
        r.vy = groundVelocity;
      }
    } else {
      nextY = r.y + r.vy * dt - 0.5 * G * dt * dt;
      r.vy -= G * dt;
      const surfaceVelocity = next.dt + next.ds * r.vs + next.du * r.vu;
      if (Math.abs(nextU) <= width - 0.15 && r.y >= old.height - 0.12 && nextY <= next.height + 0.006 && r.vy <= surfaceVelocity + 0.3) {
        const landing = resolveLandingVelocity(r.vs, r.vu, r.vy, next);
        const impact = landing.impact;
        r.grounded = true;
        nextY = next.height;
        r.vs = clamp(landing.vs, 0, 40);
        r.vu = clamp(landing.vu, -13, 13);
        r.vy = landing.vy;
        r.impact = clamp(impact / 8, 0.08, 1);
        this._event('land', r, { strength: r.impact });
        r.airAge = 0;
      }
    }
    r.s = nextS; r.u = nextU; r.y = nextY;

    if (!r.grounded) {
      r.airAge += dt;
      if (r.id === 'player') {
        this.stats.airtime += dt;
        this.stats.maxAir = Math.max(this.stats.maxAir, r.airAge);
      }
    }
    if (wasGrounded) this._countReceived(r, next);

    if (wasGrounded && !r.grounded && r.charge > 0.001) {
      // The actual body leaving the surface unloads it even while a key is held.
      // Retain the last contact coordinate; no airborne wave source is created.
      const savedS = r.s, savedU = r.u;
      r.s = oldS; r.u = oldU; r.grounded = true;
      this._release(r, true);
      r.s = savedS; r.u = savedU; r.grounded = false;
    }

    if (r.grounded && Math.abs(r.u) < width - 3 && r.charge < 0.08 && Math.abs(next.dynamic) < 0.25) {
      const safe = Math.floor((r.s - 3) / SUPPORT_SPACING) * SUPPORT_SPACING + 3;
      if (safe >= 3 && safe > r._safeS) r._safeS = safe;
    }
    if (!finite(r.y) || !finite(r.vs) || !finite(r.vy) || r.y < -2 || Math.abs(r.u) > width + 11 || r.y < next.height - 12) {
      this._recoverRider(r);
    }
    if (r.id === 'player' && !this.finished && oldS < COURSE_LENGTH && r.s >= COURSE_LENGTH) {
      this.finished = true;
      this.stats.finishTime = this.time + dt;
      this._event('finish', r, { strength: 1 });
    }
  }

  _countReceived(r, sample) {
    for (const c of sample.contributors) {
      if (c.sourceId === r.id || Math.abs(c.h) < 0.025 || c.dt < 0.22 || r.vy < 0.35) continue;
      const key = `${c.id}:${r.id}`;
      if (this._received.has(key)) continue;
      this._received.add(key);
      r.lastSourceId = c.sourceId;
      if (r.id === 'player') this.stats.sharedReceived++;
      if (c.sourceId === 'player' && r.id !== 'player') this.stats.sharedGiven++;
      this._event('receive', r, { sourceId: c.sourceId, waveId: c.id, strength: clamp(c.dt / 4, 0.05, 1) });
    }
  }

  step(dt, input = {}) {
    if (!finite(dt) || dt <= 0) return;
    let left = Math.min(dt, 0.1);
    if (input.cancelCharge) this.cancelInputs();
    while (left > 0.0000001) {
      const h = Math.min(left, FIXED_STEP);
      const controls = this.riders.map((r, i) => i === 0 ? input : this._npcInput(r));
      for (let i = 0; i < this.riders.length; i++) this._prepareCharge(this.riders[i], controls[i], h);
      this._syncLoads();
      for (let i = 0; i < this.riders.length; i++) this._integrate(this.riders[i], controls[i], h);
      this.time += h;
      for (let i = 0; i < this.riders.length; i++) {
        const r = this.riders[i];
        if (r.grounded && controls[i].charging && r._holding) {
          r._holdAge = r._nextHoldAge;
          r.charge = smooth(0, CHARGE_TIME, r._holdAge);
          r._depthRate = LOAD_DEPTH * Math.sqrt(r.mass / 75) * smoothD(0, CHARGE_TIME, r._holdAge);
        } else r._depthRate = 0;
      }
      this.waves = this.waves.filter(w => this.time - w.birth < w.lifetime);
      this.rebounds = this.rebounds.filter(r => this.time - r.birth < REBOUND_TIME);
      if (this._received.size > 240) {
        const alive = new Set(this.waves.map(w => String(w.id)));
        this._received = new Set([...this._received].filter(key => alive.has(key.split(':')[0])));
      }
      this._syncLoads();
      this.diagnostics.steps++;
      left -= h;
    }
  }

  _recoverRider(r) {
    r.s = clamp(r._safeS, 3, COURSE_END - 3);
    r.u = 0; r.vs = 10; r.vu = 0; r.charge = 0;
    r._holding = false; r._holdAge = 0; r._depthRate = 0;
    r.grounded = true; r.airAge = 0; r.impact = 0.25;
    this._syncLoads();
    const ground = this.sample(r.s, 0);
    r.y = ground.height; r.vy = ground.dt + ground.ds * r.vs;
    if (r.id === 'player') this.stats.recoveries++;
    else this.diagnostics.npcRecoveries++;
    this._event('recover', r, { strength: 1 });
  }

  recover() { this._recoverRider(this.player); }

  /** Pause/blur cancellation is not an intentional release and makes no waves. */
  cancelInputs() {
    const r = this.player;
    r.charge = 0; r._holding = false; r._holdAge = 0; r._depthRate = 0;
    this._syncLoads();
    if (r.grounded) {
      const ground = this.sample(r.s, r.u);
      r.y = ground.height; r.vy = ground.dt + ground.ds * r.vs + ground.du * r.vu;
    }
  }

  surfaceData() {
    const waveA = Array.from({ length: MAX_WAVES }, () => [0, 0, 0, 0]);
    const waveB = Array.from({ length: MAX_WAVES }, () => [0, 1, 1, 0]);
    this.waves.forEach((w, i) => {
      waveA[i] = [w.s, w.u, w.birth, w.amplitude];
      waveB[i] = [w.speed, w.radiusS, w.radiusU, w.lifetime];
    });
    const loads = this._loads.map(l => [l.s, l.u, l.depth, this.time]);
    const loadMotion = this._loads.map(l => [l.vs, l.vu, l.depthRate, l.maxDepth]);
    const rebounds = Array.from({ length: MAX_REBOUNDS }, () => [0, 0, 0, 0]);
    const reboundMotion = Array.from({ length: MAX_REBOUNDS }, () => [0, 0, 0, 0]);
    this.rebounds.forEach((r, i) => {
      rebounds[i] = [r.s, r.u, r.birth, r.depth];
      reboundMotion[i] = [r.vs, r.vu, r.depthRate, 0];
    });
    return { time: this.time, waveCount: this.waves.length, waveA, waveB, loads, loadMotion,
      reboundCount: this.rebounds.length, rebounds, reboundMotion };
  }

  snapshot() {
    return {
      version: 1, seed: this.seed, random: this._random, time: this.time,
      finished: this.finished, stats: { ...this.stats }, diagnostics: { ...this.diagnostics },
      riders: this.riders.map(r => ({ ...r })), waves: this.waves.map(w => ({ ...w })),
      rebounds: this.rebounds.map(r => ({ ...r })), received: [...this._received].slice(-240), nextWaveId: this._nextWaveId,
    };
  }

  restore(data) {
    try {
      if (!data || data.version !== 1 || !finite(data.time) || data.time < 0 || data.time > 86400) return false;
      if (!Array.isArray(data.riders) || data.riders.length !== 4 || !Array.isArray(data.waves) || data.waves.length > MAX_WAVES) return false;
      if (!Array.isArray(data.rebounds) || data.rebounds.length > MAX_REBOUNDS) return false;
      const keys = ['s', 'u', 'y', 'vs', 'vu', 'vy', 'charge', 'mass', '_safeS', '_holdAge', '_depthRate', '_targetSpeed', '_nextPump', '_phase', '_pumpUntil'];
      if (data.riders.some(r => keys.some(k => !finite(r[k])) || r.s < APPROACH_START || r.s > COURSE_END || Math.abs(r.u) > 60 || r.mass < 30 || r.mass > 180)) return false;
      if (data.riders.some((r, i) => r.id !== ['player', 'mara', 'ivo', 'nell'][i])) return false;
      if (data.waves.some(w => ['s','u','birth','amplitude','speed','radiusS','radiusU','lifetime','id'].some(k => !finite(w[k])) || w.radiusS <= 0 || w.radiusU <= 0 || w.lifetime <= 0)) return false;
      if (data.rebounds.some(r => ['s','u','birth','depth','depthRate','vs','vu'].some(k => !finite(r[k])))) return false;
      const statKeys = ['wavesMade', 'sharedGiven', 'sharedReceived', 'airtime', 'maxAir', 'recoveries'];
      if (!data.stats || statKeys.some(k => !finite(data.stats[k]) || data.stats[k] < 0) || (data.stats.finishTime !== null && !finite(data.stats.finishTime))) return false;
      this.seed = data.seed >>> 0; this._random = data.random >>> 0;
      this.time = data.time; this.finished = Boolean(data.finished);
      this.stats = { ...data.stats }; this.diagnostics = { supportForceLimits: 0, waveCapacitySkips: 0, steps: 0, npcRecoveries: 0, ...data.diagnostics };
      this.riders = data.riders.map(r => ({ ...r })); this.player = this.riders[0];
      this.waves = data.waves.map(w => ({ ...w })); this.rebounds = data.rebounds.map(r => ({ ...r }));
      this._received = new Set((data.received || []).filter(x => typeof x === 'string').slice(-240));
      this._nextWaveId = Math.max(1, Number(data.nextWaveId) || 1);
      this._events = [];
      this._syncLoads();
      // A saved held key is not an active key after reopening the game.
      this.cancelInputs();
      return true;
    } catch { return false; }
  }
}

/** Same height equations and parameters as sample(); finite-difference normals
 * may be formed in the renderer from bhHeight. All arrays are vec4 arrays. */
export const SURFACE_GLSL = /* glsl */`
uniform float bhTime;
uniform int bhWaveCount;
uniform vec4 bhWaveA[48];
uniform vec4 bhWaveB[48];
uniform vec4 bhLoads[4];
uniform vec4 bhLoadMotion[4];
uniform int bhReboundCount;
uniform vec4 bhRebounds[16];
uniform vec4 bhReboundMotion[16];
float bhSmooth(float a,float b,float x){float q=clamp((x-a)/(b-a),0.0,1.0);return q*q*(3.0-2.0*q);}
float bhCompact(float x){if(abs(x)>=1.0)return 0.0;float a=1.0-x*x;return a*a*a;}
float bhPacket(float x){if(abs(x)>=1.0)return 0.0;float a=1.0-x*x;return a*a*a*(1.0-9.0*x*x);}
float bhHalfWidth(float s){float a=(s-850.0)/380.0;float b=(s-2060.0)/310.0;return 12.0+4.0*exp(-a*a)-2.0*exp(-b*b)+10.0*bhSmooth(3130.0,3220.0,s);}
float bhBase(float s,float u){
  float w=bhHalfWidth(s);float q=u/w;
  float bank=0.65*q*q+1.15*bhSmooth(0.0,1.0,(abs(u)-w+3.5)/3.5);
  float p=3.141592653589793*s/100.0;
  float line=25.0-0.0048*s-5.3*sin(0.0021*s)-2.4*sin(0.0082*s);
  float crest=6.0*bhCompact((s-850.0)/44.0)*bhSmooth(0.0,1.0,0.5-u/(1.2*w));
  crest+=7.0*bhCompact((s-1750.0)/44.0)*bhSmooth(0.0,1.0,0.5+u/(1.2*w));
  crest+=7.7*bhCompact((s-2850.0)/44.0)*bhSmooth(0.0,1.0,0.5-u/(1.2*w));
  float route=line-2.3*sin(p)*sin(p)+bank+sin(p)*sin(p)*crest;
  return mix(route,8.2+0.12*q*q,bhSmooth(3040.0,3200.0,s));
}
float bhPin(float s){float p=sin(3.141592653589793*s/100.0);return p*p*(1.0-bhSmooth(3040.0,3200.0,s));}
float bhDepression(float s,float u,float ps,float pu,float d){return -d*bhCompact((s-ps)/14.0)*bhCompact((u-pu)/8.0);}
float bhHeight(float s,float u){
  float localH=0.0;
  for(int i=0;i<4;i++){
    vec4 p=bhLoads[i];vec4 m=bhLoadMotion[i];float elapsed=bhTime-p.w;
    float depth=clamp(p.z+m.z*elapsed,0.0,m.w);
    localH+=bhDepression(s,u,p.x+m.x*elapsed,p.y+m.y*elapsed,depth);
  }
  for(int i=0;i<16;i++){
    if(i>=bhReboundCount)break;
    vec4 p=bhRebounds[i];vec4 m=bhReboundMotion[i];float age=bhTime-p.z;
    if(age<0.0||age>=0.28)continue;
    float q=age/0.28;float h0=2.0*q*q*q-3.0*q*q+1.0;float h1=q*q*q-2.0*q*q+q;
    float depth=p.w*h0+m.z*0.28*h1;
    float a=min(age,0.12);float travel=a-a*a/(2.0*0.12);
    localH+=bhDepression(s,u,p.x+m.x*travel,p.y+m.y*travel,depth);
  }
  float waves=0.0;
  for(int i=0;i<48;i++){
    if(i>=bhWaveCount)break;
    vec4 a=bhWaveA[i];vec4 b=bhWaveB[i];float age=bhTime-a.z;
    if(age<=0.0||age>=b.w)continue;
    float x=(s-a.x-b.x*age)/b.y;float y=(u-a.y)/b.z;
    if(abs(x)>=1.0||abs(y)>=1.0)continue;
    float envelope=bhSmooth(0.0,0.35,age)*(1.0-bhSmooth(b.w-1.0,b.w,age))*exp(-age/5.0);
    waves+=a.w*envelope*bhPacket(x)*bhCompact(y);
  }
  float e=exp(clamp(2.0*waves/3.2,-20.0,20.0));
  float saturated=3.2*(e-1.0)/(e+1.0);
  return bhBase(s,u)+bhPin(s)*(localH+saturated);
}
`;
