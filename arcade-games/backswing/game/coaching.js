import { bendShape, sampleSurface } from './simulation.js';

/**
 * Observational player guidance. No DOM, clocks, randomness or simulation writes.
 * Call observe after each fixed step, then read when drawing the HUD.
 * Learning is deliberately separate from a run: replay does not reteach a skill
 * that the player has already demonstrated. reset clears only run observations.
 */
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const LEARNING_VERSION = 1;
const FLAGS = ['moved', 'loaded', 'recoiled', 'transferred', 'latched', 'usedGallery', 'finished'];
const CONTROLS = {
  keyboard: {move: 'WASD', load: 'SPACE', latch: 'E', recover: 'R', camera: 'C'},
  gamepad: {move: 'left stick', load: 'A', latch: 'X', recover: 'B', camera: 'Y'},
  touch: {move: 'left thumb', load: 'LOAD', latch: 'HOLD', recover: 'Safe footing', camera: 'LOOK'},
};

function restoreLearning(value) {
  const learned = Object.fromEntries(FLAGS.map(key => [key, false]));
  if (value?.version === LEARNING_VERSION) {
    for (const key of FLAGS) learned[key] = value[key] === true;
  }
  return learned;
}

export function createCoach(level, savedLearning = null) {
  const byId = new Map(level.surfaces.map(surface => [surface.id, surface]));
  const totalSpans = level.surfaces.filter(surface => surface.kind === 'spring' && !surface.branch && !surface.service).length;
  const learned = restoreLearning(savedLearning);
  let revision = 0, run = 0, observedTime = null, previousGrounded = true;
  let lastGround = null, flight = null, releaseUntil = -1, surfaceEnteredAt = 0;
  let previousSurface = null, previousLoad = 0, feedback = null, milestone = null;
  let runFinished = false, explored = false, kept08 = false, openedKept08 = false;
  let lastRecovery = -1, notices = new Set();

  function learn(key) {
    if (!learned[key]) { learned[key] = true; revision++; }
  }

  function notice(state, key, kicker, text, seconds = 5) {
    if (notices.has(key)) return;
    notices.add(key);
    milestone = {id: `${run}:${key}`, kicker, text, tone: 'milestone', expiresAt: state.time + seconds};
  }

  function reset(state = null) {
    run++; observedTime = state?.time ?? null; previousGrounded = state?.player?.grounded ?? true;
    previousSurface = state?.player?.surfaceId ?? null; surfaceEnteredAt = state?.time ?? 0;
    previousLoad = 0; lastGround = null; flight = null; releaseUntil = -1;
    feedback = null; milestone = null; notices = new Set(); lastRecovery = -1;
    runFinished = state?.phase === 'finished'; explored = false;
    kept08 = !!state?.beams?.['span-08']?.latched; openedKept08 = false;
  }

  function recoveryAdvice() {
    if (flight?.latched) return {key: 'held-jump', action: 'latch', text: 'That span was held. Open it before loading another leap.'};
    if (flight?.kind === 'spring'
      && (flight.source === 'walk-off' || (flight.u > .89 && flight.source === 'edge-release'))) {
      return {key: 'late-release', action: 'load', text: 'Release while your feet are still on the span.'};
    }
    if (flight?.kind === 'spring' && (flight.u < .48 || flight.velocity < 10.8)) {
      return {key: 'more-give', action: 'load', text: 'Load farther along the span. The free end gives more.'};
    }
    if (flight?.kind === 'spring' && flight.speed < 4.5) {
      return {key: 'carry-speed', action: 'move', text: 'Keep moving as you release, then steer toward the landing.'};
    }
    return {key: 'steer-landing', action: 'move', text: 'Keep your line through the air and steer toward the landing.'};
  }

  function observe(state, events = []) {
    const beforeRevision = revision, p = state.player;
    if (observedTime != null && state.time < observedTime - 1e-6) reset(state);
    observedTime = state.time;
    const surface = byId.get(p.surfaceId), motion = state.beams?.[p.surfaceId];
    if (p.surfaceId !== previousSurface) { surfaceEnteredAt = state.time; previousSurface = p.surfaceId; }
    if (Math.hypot(p.x - level.spawn.x, p.z - level.spawn.z) > 1.2) learn('moved');
    if (state.stats?.latches > 0) learn('latched');
    // A saved run beyond the first receiver already demonstrates a transfer.
    if (!events.some(event => event.type === 'land')
      && (state.maxRouteIndex >= 2 || (state.maxRouteIndex >= 1 && state.checkpointId !== level.finish?.surfaceId))) learn('transferred');
    if (state.phase === 'finished') { runFinished = true; learn('finished'); if (Math.hypot(p.vx, p.vz) > 1) explored = true; }

    if (!p.grounded && previousGrounded) {
      flight = lastGround ? {...lastGround, source: 'walk-off', velocity: p.vy, departedAt: state.time} : null;
    }
    if (p.grounded && surface) {
      const contact = sampleSurface(surface, motion, p.x, p.z);
      if (surface.kind === 'spring' && p.load > .5 && motion?.q > .3) learn('loaded');
      if (p.load < previousLoad - .01 && !motion?.latched && state.time > releaseUntil) releaseUntil = state.time + .20;
      lastGround = {surfaceId: surface.id, kind: surface.kind, u: contact.u, v: contact.v,
        load: p.load, q: motion?.q ?? 0, latched: !!motion?.latched, speed: Math.hypot(p.vx, p.vz)};
    }

    for (const event of events) {
      if (event.type === 'launch') {
        const origin = byId.get(event.surfaceId);
        const contact = origin && sampleSurface(origin, state.beams[event.surfaceId], event.x, event.z);
        flight = {...(lastGround || {}), surfaceId: event.surfaceId, kind: origin?.kind,
          u: contact?.u ?? lastGround?.u ?? 0, v: contact?.v ?? 0, source: event.source,
          velocity: event.velocity, speed: Math.hypot(p.vx, p.vz), departedAt: state.time};
        releaseUntil = -1;
        if (origin?.kind === 'spring' && event.velocity > 11.5 && event.source !== 'jump') learn('recoiled');
      }
      if (event.type === 'land') {
        const destination = byId.get(event.surfaceId);
        const origin = byId.get(flight?.surfaceId);
        const transferred = flight?.kind === 'spring' && flight.surfaceId !== event.surfaceId
          && destination && destination.routeIndex >= origin.routeIndex
          && (!destination.service || destination.returnGallery);
        if (transferred && !learned.transferred) {
          learn('transferred');
          notice(state, 'first-transfer', 'THAT’S THE GIVE', 'Carry your movement through the next landing.', 3.5);
        }
        if (destination?.returnGallery) {
          learn('usedGallery');
          notice(state, 'gallery', openedKept08 ? 'YOU LEFT THIS FOR YOURSELF' : 'ACROSS THE SWITCHBACK',
            openedKept08 ? 'Your kept bend carried you onto the gallery.' : 'The gallery joins the lower deck.', 4.5);
        }
      }
      if (event.type === 'latch') {
        learn('latched');
        if (event.surfaceId === 'span-08' && state.journey === 'out') kept08 = true;
        const depth = state.beams[event.surfaceId]?.q ?? 0;
        feedback = {id: `${run}:latch:${state.stats.latches}`, kicker: depth > .65 ? 'BEND KEPT' : 'SPAN HELD FLAT',
          text: depth > .65 ? 'It will stay in this shape until you open it.' : 'This holds the current shape. Open it to load a deeper bend.',
          tone: depth > .65 ? 'kept' : 'help', action: 'latch', expiresAt: state.time + 4};
        releaseUntil = -1;
      }
      if (event.type === 'unlatch') {
        if (event.surfaceId === 'span-08' && state.journey === 'back' && kept08) openedKept08 = true;
        if (p.load < .01) releaseUntil = state.time + .20;
      }
      if (event.type === 'checkpoint' && state.journey === 'out') {
        if (event.surfaceId === 'deck-04') notice(state, 'offset-works', 'THE OFFSET WORKS', 'A bend can be spent. Or kept.');
        if (event.surfaceId === 'deck-08') notice(state, 'high-span', 'THE HIGH SPAN',
          Object.values(state.beams).some(beam => beam.latched) ? 'Your held spans are waiting below.' : 'The high walk is ahead. Your return starts there.');
      }
      if (event.type === 'turn') notice(state, 'turn', 'BRING IT HOME',
        kept08 ? 'Your bend is waiting in 08. The return clock is running.' : 'Find your line home. The return clock is running.', 5);
      if (event.type === 'recover') {
        const advice = event.automatic ? recoveryAdvice() : {key: 'manual', text: 'Back on stable footing. Your held bends are unchanged.', action: null};
        feedback = {id: `${run}:recover:${state.stats.falls}`, kicker: 'FOOTING RECOVERED',
          text: advice.text, action: advice.action, tone: 'help', reason: advice.key, expiresAt: state.time + 6};
        flight = null; lastRecovery = state.time; releaseUntil = -1;
      }
      if (event.type === 'finish') {
        runFinished = true; learn('finished');
        notice(state, 'finish', 'BACK ON YOUR OWN TWO FEET', openedKept08 && learned.usedGallery
          ? 'You came home on a bend you left behind.' : 'Same yard. Your way through.', 5);
      }
    }
    previousGrounded = p.grounded; previousLoad = p.load;
    return {learningChanged: revision !== beforeRevision, revision};
  }

  function read(state, {scheme = 'keyboard', inspecting = false} = {}) {
    const controls = CONTROLS[scheme] || CONTROLS.keyboard;
    const p = state.player, surface = byId.get(p.surfaceId), motion = state.beams?.[p.surfaceId];
    const contact = surface && sampleSurface(surface, motion, p.x, p.z);
    const activeFeedback = feedback && state.time <= feedback.expiresAt ? {...feedback} : null;
    const activeMilestone = milestone && state.time <= milestone.expiresAt ? {...milestone} : null;
    const total = totalSpans;
    // Hold the last real contact position during flight; a checkpoint fallback
    // would make progress jump ahead on takeoff, or backwards on the return.
    const progressSurface = surface || byId.get(flight?.surfaceId);
    const progressU = surface ? contact.u : flight?.u;
    let routePosition = progressSurface?.routeIndex
      ?? (state.journey === 'out' ? state.maxRouteIndex : state.returnRouteIndex ?? state.maxRouteIndex);
    if (progressSurface?.kind === 'spring') routePosition = progressSurface.routeIndex - 1 + clamp(progressU, 0, 1);
    const completed = clamp(state.journey === 'out' ? routePosition : total - routePosition, 0, total);
    const result = {
      objective: state.journey === 'out' ? 'Reach the high walk.' : 'Bring it home.',
      detail: state.journey === 'out' ? 'Shape your return as you climb.' : 'Use the shape you left.',
      stage: state.journey === 'out' ? 'traversal' : 'return',
      progress: {completed, total, fraction: total ? completed / total : 0, journey: state.journey},
      hint: null, feedback: activeFeedback, milestone: activeMilestone,
      bend: surface?.kind === 'spring' ? {
        surfaceId: surface.id, held: !!motion?.latched, u: contact.u,
        fraction: clamp((motion?.q ?? 0) / (surface.maxDeflection || 2.8), 0, 1),
        travel: Math.max(0, (motion?.q ?? 0) * bendShape(contact.u)),
        surfaceVelocity: contact.velocity.y,
        releasing: state.time <= releaseUntil,
      } : null,
    };
    const hint = (id, kicker, text, action = null, tone = 'guide') => ({id, kicker, text, action,
      control: action ? controls[action] : null, tone});

    if (runFinished || state.phase === 'finished') {
      result.objective = inspecting ? 'The yard is yours.' : 'You made it back.';
      result.detail = inspecting ? 'Your completed time is saved.' : 'Same yard. A different shape.';
      result.stage = inspecting ? 'explore' : 'complete';
      if (inspecting && !explored) result.hint = hint('explore', 'TAKE A LOOK', 'Move freely. Your completed time will stay put.', 'move');
      return result;
    }
    if (surface?.service && !surface.returnGallery) {
      result.stage = 'service';
      result.hint = hint('service-footing', 'SERVICE LEDGE', scheme === 'touch'
        ? 'Use Safe footing in the pause menu to return to the loading deck.'
        : `${controls.recover} returns you to the last loading deck. Your held bends stay put.`, 'recover');
      return result;
    }
    if (motion?.latched) {
      const outside = byId.get(`outside-${Number(surface.label)}`);
      if (state.journey === 'out' && outside) {
        result.stage = 'leave-bend';
        result.hint = hint('leave-held-bend', 'LEAVE IT HERE', 'Turn back to the wide deck, then take the OUTSIDE line.', 'move', 'kept');
      } else if (state.journey === 'back' && surface.id === 'span-08' && motion.q > 1.6) {
        result.stage = 'kept-return';
        result.hint = hint('open-for-gallery', 'YOUR WAY ACROSS', `Face HOMEWARD GALLERY, then use ${scheme === 'touch' ? 'OPEN' : controls.latch} to release the bend.`, 'latch', 'kept');
      } else result.hint = hint('open-held', 'BEND HELD', `Use ${scheme === 'touch' ? 'OPEN' : controls.latch} to let this span move.`, 'latch');
      return result;
    }
    if (state.journey === 'out') {
      for (const index of [4, 8]) {
        const held = state.beams[`span-${String(index).padStart(2, '0')}`]?.latched;
        if (held && surface?.id === `deck-${String(index - 1).padStart(2, '0')}`) {
          result.stage = 'outside';
          result.hint = hint(`outside-${index}`, 'OUTSIDE LINE', `Take OUTSIDE ${String(index).padStart(2, '0')}. Your main bend will wait.`, 'move', 'kept');
          return result;
        }
      }
    }
    if (!learned.transferred && state.journey === 'out') {
      if (surface?.id === level.finish?.surfaceId) {
        result.stage = 'approach';
        result.hint = hint('approach', 'FIND THE GIVE', `Use ${controls.move} to move onto the blue span.`, 'move');
      } else if (surface?.kind === 'spring') {
        result.stage = 'learn-load';
        if (state.time <= releaseUntil) result.hint = hint('release-followthrough', 'KEEP YOUR LINE', 'Keep moving toward the landing.', 'move');
        else if (p.load > .45 && contact.u >= .60 && motion.q > .65) {
          result.stage = 'learn-release';
          result.hint = hint('release', 'LET IT GO', `Release ${controls.load} before the edge. Keep moving.`, 'load', 'ready');
        } else if (p.load > .45) result.hint = hint('find-give', 'FIND THE GIVE', 'Keep moving along the span. The free end bends more.', 'move');
        else result.hint = hint('load', 'PUT YOUR WEIGHT INTO IT', `Hold ${controls.load} as you move along the span.`, 'load');
      } else if (!p.grounded && p.airtime > .18) {
        result.hint = hint('air-steer', 'STAY WITH IT', `Steer with ${controls.move} through the landing.`, 'move');
      }
      return result;
    }
    if (state.journey === 'out' && surface?.kind === 'spring'
      && ['span-04', 'span-08'].includes(surface.id) && !learned.latched && p.load > .5 && motion.q > .65) {
      result.stage = 'keep-bend';
      result.hint = hint('keep-bend', 'A BEND CAN WAIT', `${controls.latch} holds this shape. Take OUTSIDE to leave it here.`, 'latch', 'kept');
    } else if (state.journey === 'out' && surface?.id === 'deck-07' && !state.beams['span-08']?.latched) {
      result.stage = 'prepare-08';
      result.hint = hint('prepare-08', 'MAKE A WAY HOME', `A deep bend kept in 08 can reach the gallery on your return. ${controls.latch} holds it.`, 'latch', 'kept');
    } else if (state.journey === 'back' && kept08 && state.beams['span-08']?.latched
      && surface?.routeIndex >= 8 && surface.routeIndex <= 9) {
      result.stage = 'kept-return';
      result.hint = hint('remember-08', 'YOUR KEPT BEND', 'The bend in 08 is waiting. It can carry you across to the gallery.', null, 'kept');
    } else if (surface?.branch && state.time - surfaceEnteredAt < 2.6) {
      result.stage = 'outside';
      result.hint = hint('outside-entered', 'OUTSIDE LINE', 'The main span stays in the shape you kept.', null, 'kept');
    } else if (state.time - lastRecovery < 5 && activeFeedback) {
      result.stage = 'recover';
      result.hint = hint(`retry-${activeFeedback.reason}`, 'TRY THIS LINE', activeFeedback.text, activeFeedback.action, 'help');
    }
    return result;
  }

  return {
    observe, read, reset,
    serializeLearning: () => ({version: LEARNING_VERSION, ...learned}),
    get revision() { return revision; },
  };
}
