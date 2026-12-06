// Advice follows the current contact, never elapsed time or a mistake counter.
import { PHYSICS, surfaceFrame } from './simulation.js';

const finite = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
const direction = surface => surface.driveSign === -1 ? -1 : 1;

function movementAction(state, surface, frame) {
  const p = state.player, forward = direction(surface);
  // A held choice survives a bend through vertical in the actual motor. Keep
  // recommending that held choice while it is carrying the authored route.
  if (p._driveSurface === surface.id && p._driveIntent && p._driveIntent * p._drivePolarity === forward)
    return p._driveIntent > 0 ? 'right' : 'left';
  const threshold = state._config?.directionThreshold ?? PHYSICS.directionThreshold;
  if (Math.abs(frame.tx) >= threshold) return frame.tx * forward > 0 ? 'right' : 'left';
  // Near vertical, a fresh press uses the last unambiguous horizontal direction
  // on this surface. With no such evidence, avoid inventing a left/right order.
  const polarity = p._horizontalSurface === surface.id ? p._horizontalPolarity
    : p._driveSurface === surface.id ? p._drivePolarity : null;
  return polarity ? (polarity * forward > 0 ? 'right' : 'left') : 'move';
}

function joinsNext(state, surface, next) {
  if (!next) return false;
  const end = surfaceFrame(state, surface, direction(surface) < 0 ? 0 : 1);
  const start = surfaceFrame(state, next, direction(next) < 0 ? 1 : 0);
  return Math.hypot(end.x - start.x, end.y - start.y) < 0.6;
}

export function guidanceFor(state) {
  if (!state?.player || !state.level || state.completed) return null;
  const p = state.player;
  const surface = state.level.surfaces.find(s => s.id === p.surfaceId);
  const route = Array.isArray(state.level.route) ? state.level.route : [];
  const hint = (action, text, urgent = false) => ({ action, text, urgent });
  if (!p.grounded || !surface) {
    if (!p.grip) return hint('grip', p._catchAssist > 0
      ? 'Catch armed. Hold for the landing.' : 'Hold as you meet the next surface.');
    return hint('move', p._catchAssist > 0
      ? 'Catch armed. Keep your grip and steer.' : 'Steer toward the next catch. Keep your grip.');
  }
  if (surface.hazard) return hint('return', 'Return to your safe surface.', true);

  const index = route.indexOf(surface.id), onRoute = index >= 0;
  // The low metal recovery bowls are optional returns. A usable overhang is
  // also outside the route list, but its underside must receive contact advice.
  if (route.length && !onRoute && surface.type === 'arc' && surface.material === 'metal')
    return hint('return', 'Return to your safe curve, or find your way back.');

  const forward = direction(surface) < 0 ? 1 - finite(p.u) : finite(p.u);
  const forwardSpeed = finite(p.speed) * direction(surface);
  const advancing = forwardSpeed > 1;
  const frame = surfaceFrame(state, surface, finite(p.u));
  const move = movementAction(state, surface, frame);
  const next = onRoute ? state.level.surfaces.find(s => s.id === route[index + 1]) : null;
  const joint = surface.hingeId && state.hinges?.[surface.hingeId];
  const hinge = joint && state.level.hinges?.find(h => h.id === surface.hingeId);
  const wingTransfer = Boolean(joint && next?.type === 'line' && next.hingeId === surface.hingeId);
  const openingDirection = hinge?.latchDirection === -1 ? -1 : 1;
  const openingReady = joint?.latched || (Number.isFinite(hinge?.latchAngle)
    && Math.abs(joint.angle - hinge.latchAngle) < 0.035 && joint.omega * openingDirection > 0.04);

  if (surface.type === 'line') {
    const normalY = frame.ny * p.side;
    const arrival = surface.id === 'arrival' || (onRoute && index === route.length - 1);
    const wing = Boolean(surface.hingeId);
    if (normalY < -0.2) {
      if (onRoute || arrival || wing) return hint('turn', wing ? 'Turn onto the top of the wing.' : 'Turn onto the upper face.', true);
      return p.grip ? hint(move, 'Carry your grip along the underside.')
        : hint('grip', 'Hold the underside to stay attached.', true);
    }
    if (Math.abs(normalY) <= 0.2) return p.grip
      ? hint(move, 'Keep moving through the steep section.')
      : hint('grip', 'Hold this face through the steep section.');
    if (arrival) return hint(move, 'Carry your movement through the opening.');
    if (joinsNext(state, surface, next)) return hint(move, 'Ride across the joined edge toward the opening.');
    if (p.grip) return hint('releaseGrip', 'Release your grip. Build speed toward the far edge.');
    return hint(move, wing && forward > 0.66 && advancing
      ? 'Ride off the far edge toward the next catch.'
      : wing ? 'Carry your speed along the wing.' : 'Carry your speed toward the open end.');
  }

  // Classify the posed curve, not its name or the body's INSIDE/OUTSIDE alone.
  const upperArc = surface.type === 'arc' && surfaceFrame(state, surface, 0.5).ny > 0.25;
  if (upperArc) {
    if (p.side < 0) {
      if (forward > 0.84 && advancing) return hint('turn', 'Turn onto the far lip. Keep your movement.', true);
      return p.grip ? hint(move, 'Keep your grip around the underside.')
        : hint('grip', 'Hold the underside to stay on the crown.', true);
    }
    return hint(move, forward > 0.72 ? 'Ride over the far lip toward the opening.' : 'Ride over the crown.');
  }
  if (p.side > 0) return p.grip
    ? hint('turn', 'Turn back onto the inner face.', true)
    : hint('grip', 'Hold the outside. TURN takes the inside.', true);

  if (joint && !joint.latched && !(wingTransfer && openingReady && forward > 0.86)) return p.grip
    ? hint('releaseGrip', 'Build speed through the bottom to lift the wing.')
    : hint(move, 'Drive through the low curve. Your pressure lifts the wing.');
  if (p.grip) return hint('releaseGrip', 'Let the curve build your speed.');

  const firstTurn = state.level.id === 'the-lip' && index === 0;
  const liftedTransfer = wingTransfer && openingReady;
  const underhandTransfer = state.level.id === 'underhand' && index === 0;
  if (firstTurn) {
    if (forward >= 0.80 && forwardSpeed > 7) return hint('turn', 'Turn now. Carry your speed into the next curve.', true);
    return hint(move, forward > 0.55 ? 'Keep climbing. Get ready to TURN at the high lip.'
      : 'Ride down the curve, then up the other side.');
  }
  if (liftedTransfer || underhandTransfer) {
    const cue = underhandTransfer ? 0.90 : 0.92;
    if (forward >= cue && forwardSpeed > 7) return hint('turnPeel', 'Turn and peel together. Hold GRIP in flight.', true);
    return hint(move, forward > 0.7 ? 'Climb to the lip. Prepare to TURN + PEEL together.'
      : 'Build speed through the inner curve.');
  }
  if (forward > 0.7) return hint(move, 'Ride up and over the lip. Keep your speed.');
  if (state.level.id === 'finishing-room' && surface.id === 'entry')
    return hint(move, 'Read the press. Aim for the moving catch.');
  return hint(move, 'Ride the inner face. Keep your next catch in view.');
}

export function actionLabel(action, device = 'keyboard') {
  const maps = {
    keyboard: { move: 'A / D', left: 'A / ←', right: 'D / →', turn: 'SPACE', turnPeel: 'SPACE + X', peel: 'X / ↑', grip: 'HOLD SHIFT', releaseGrip: 'RELEASE SHIFT', return: 'R' },
    gamepad: { move: 'STICK', left: 'STICK LEFT', right: 'STICK RIGHT', turn: 'A', turnPeel: 'A + X', peel: 'X', grip: 'HOLD B / TRIGGER', releaseGrip: 'RELEASE GRIP', return: 'PAUSE · RETURN' },
    touch: { move: 'LEFT / RIGHT', left: 'LEFT', right: 'RIGHT', turn: 'TURN', turnPeel: 'TURN + PEEL', peel: 'PEEL', grip: 'HOLD GRIP', releaseGrip: 'RELEASE GRIP', return: 'RETURN' },
  };
  return (maps[device] || maps.keyboard)[action] || '';
}
