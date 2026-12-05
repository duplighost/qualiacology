/**
 * Render-only interpolation between completed fixed simulation steps.
 *
 * capture() must run after each actual fixed step, including every step in a
 * catch-up frame. sample() receives accumulator / FIXED_DT. The visible state
 * trails the live simulation by one fixed tick; there is no extrapolation.
 *
 * Discrete contact, latch, phase, progression and statistics always come from
 * the current authoritative state. Only numeric visual poses are interpolated.
 * The renderer continues to use the simulation's own surface sampler with the
 * interpolated q, so bending geometry and planted-foot IK share one surface.
 */

const POSE_KEYS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'load', 'airtime'];
const SNAP_EVENTS = new Set(['recover', 'reset', 'turn']);

function copyPlain(value) {
  if (Array.isArray(value)) return value.map(copyPlain);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copyPlain(item)]));
  }
  return value;
}

function snapshot(state) {
  if (!state?.player) throw new TypeError('Render interpolation needs a simulation state with a player.');
  return {
    time: state.time,
    phase: state.phase,
    journey: state.journey,
    falls: state.stats?.falls,
    player: copyPlain(state.player),
    beams: copyPlain(state.beams || {}),
  };
}

function snapReason(previous, next, events) {
  if (!previous) return 'initial';
  const discontinuity = events?.find(event => SNAP_EVENTS.has(event.type));
  if (discontinuity) return discontinuity.type;
  if (next.journey !== previous.journey) return 'journey';
  if (next.phase !== previous.phase) return 'phase';
  if (Number.isFinite(next.time) && Number.isFinite(previous.time) && next.time < previous.time) return 'reset';
  if (next.falls !== previous.falls) return 'recover';
  return null;
}

function matchesCapturedState(state, captured) {
  if (!captured || state.time !== captured.time || state.phase !== captured.phase || state.journey !== captured.journey
      || state.stats?.falls !== captured.falls) return false;
  for (const key of [...POSE_KEYS, 'heading', 'grounded', 'surfaceId']) {
    if (state.player[key] !== captured.player[key]) return false;
  }
  const beams = state.beams || {}, keys = Object.keys(beams);
  if (keys.length !== Object.keys(captured.beams).length) return false;
  for (const key of keys) {
    const current = beams[key], saved = captured.beams[key];
    if (!saved || current.q !== saved.q || current.qv !== saved.qv || current.latched !== saved.latched) return false;
  }
  return true;
}

function mix(a, b, alpha) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return b;
  if (alpha === 0) return a;
  if (alpha === 1) return b;
  return a + (b - a) * alpha;
}

function mixHeading(a, b, alpha) {
  if (!Number.isFinite(a) || !Number.isFinite(b) || alpha === 1) return b;
  if (alpha === 0) return a;
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * alpha;
}

export function createRenderInterpolator(initialState = null) {
  let previous = null, current = null, captures = 0, resets = 0, lastSnapReason = 'initial', lastAlpha = 1;

  function reset(state, reason = 'explicit') {
    current = snapshot(state);
    previous = current;
    resets++;
    lastSnapReason = reason;
  }

  function capture(state, events = []) {
    const next = snapshot(state), reason = snapReason(current, next, events);
    previous = reason ? next : current;
    current = next;
    captures++;
    if (reason) { resets++; lastSnapReason = reason; }
  }

  function sample(state, alpha = 1) {
    // Recovery, loading a save, explicit review stepping, or a missed capture
    // must never smear an old pose into a newly supplied authoritative state.
    if (!matchesCapturedState(state, current)) reset(state, snapReason(current, snapshot(state), []) || 'uncaptured-state');
    const t = state.phase === 'ready' || state.phase === 'paused' ? 1
      : Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 1));
    lastAlpha = t;
    const visible = copyPlain(state);
    for (const key of POSE_KEYS) {
      if (key in current.player) visible.player[key] = mix(previous.player[key], current.player[key], t);
    }
    visible.player.heading = mixHeading(previous.player.heading, current.player.heading, t);
    for (const [id, motion] of Object.entries(current.beams)) {
      const before = previous.beams[id] || motion;
      visible.beams[id].q = mix(before.q, motion.q, t);
      visible.beams[id].qv = mix(before.qv, motion.qv, t);
    }
    return visible;
  }

  if (initialState) reset(initialState, 'initial');
  return {
    reset,
    capture,
    sample,
    getDiagnostics() { return { captures, resets, lastSnapReason, alpha: lastAlpha, previousTime: previous?.time, currentTime: current?.time }; },
  };
}
