import { LEVEL, centerOf } from './level.js';
import { createSimulation, sampleSurface, surfacePoint, FIXED_DT, PHYSICS } from './simulation.js';

const round = (number, places = 3) => +number.toFixed(places);
const clone = value => JSON.parse(JSON.stringify(value));
const requireCondition = (condition, message) => { if (!condition) throw new Error(message); };
const directionTo = (player, point) => {
  const dx = point.x - player.x, dz = point.z - player.z, distance = Math.hypot(dx, dz);
  return {moveX: distance > 0.1 ? dx / distance : 0, moveZ: distance > 0.1 ? dz / distance : 0};
};

/** Continuous full-speed return policy. Reads state; supplies real inputs only. */
export function createReturnController(sim, level = LEVEL, {shortcut = 'ordinary'} = {}) {
  requireCondition(['ordinary', 'kept', 'unprepared'].includes(shortcut), 'Unknown return review mode.');
  const byId = new Map(level.surfaces.map(surface => [surface.id, surface]));
  const point = (id, u) => surfacePoint(byId.get(id), null, u, 0);
  const startTime = sim.state.time, initialFalls = sim.state.stats.falls, initialLaunches = sim.state.stats.launches;
  const galleryTarget = point('return-gallery', 0.83);
  let target = point('span-12', 0.04), lastContact = null, stage = 'normal', frames = 0, actionFrames = 0;
  let opening = null, launch = null, firstLanding = null, galleryArrival = null, galleryExit = null;
  let recoveredBeforeLanding = false;
  const contacts = [], events = [], trajectory = [], timings = {};

  function step() {
    if (sim.state.phase === 'finished') return [];
    const player = sim.state.player, surface = byId.get(player.surfaceId);
    let load = false, latchPressed = false, loadReleased = false;
    if (player.grounded && surface && surface.id !== lastContact) {
      contacts.push({id: surface.id, time: sim.state.time}); lastContact = surface.id;
      if (surface.id === 'span-08' && timings.returnSpan08 == null) timings.returnSpan08 = sim.state.time;
      if (surface.id === 'deck-06' && timings.returnDeck06 == null) timings.returnDeck06 = sim.state.time;
      if (stage === 'normal') {
        if (surface.summit || /^deck-/.test(surface.id)) {
          const index = surface.summit ? 12 : Number(surface.id.slice(-2));
          target = point(`span-${String(index).padStart(2, '0')}`,
            shortcut !== 'ordinary' && index === 8 && !opening ? 0.8 : 0.04);
        } else if (/^span-/.test(surface.id)) {
          const index = Number(surface.id.slice(-2));
          target = point(index === 1 ? 'apron' : `deck-${String(index - 1).padStart(2, '0')}`, 0.4);
        }
      }
    }
    if (shortcut !== 'ordinary' && stage === 'normal' && !opening && player.grounded && surface?.id === 'span-08') {
      const motion = sim.state.beams['span-08'];
      if (shortcut === 'kept') requireCondition(motion.latched, 'The return controller reached an unprepared main span.');
      opening = {time: sim.state.time, q: motion.q, u: sampleSurface(surface, motion, player.x, player.z).u,
        x: player.x, y: player.y, z: player.z, vx: player.vx, vz: player.vz};
      stage = 'orient';
    }
    if (stage === 'orient') {
      target = galleryTarget;
      const desired = directionTo(player, target), speed = Math.hypot(player.vx, player.vz);
      const alignment = speed > 0 ? (player.vx * desired.moveX + player.vz * desired.moveZ) / speed : 0;
      if (player.grounded && surface?.id === 'span-08' && speed > 12 && alignment > 0.97) {
        stage = 'open'; opening.orientSeconds = sim.state.time - opening.time;
        opening.qBeforeOpening = sim.state.beams['span-08'].q;
      }
    }
    if (stage === 'open') {
      target = galleryTarget; load = true; latchPressed = shortcut === 'kept'; stage = 'release';
    } else if (stage === 'release') {
      target = galleryTarget; loadReleased = true; stage = 'flight';
    } else if (stage === 'flight') target = galleryTarget;
    else if (stage === 'gallery') {
      target = point('deck-06', 0.4);
      if (player.grounded && surface?.id === 'deck-06') {
        galleryExit = {time: sim.state.time, x: player.x, y: player.y, z: player.z};
        stage = 'normal'; target = point('span-06', 0.04);
      }
    }
    const emitted = sim.step({...directionTo(player, target), load, loadReleased, latchPressed}, FIXED_DT);
    frames++;
    if (load || loadReleased || latchPressed) actionFrames++;
    if (opening && stage !== 'normal' && frames % 12 === 0 && trajectory.length < 80) {
      trajectory.push({time: round(sim.state.time), stage, surface: player.surfaceId,
        x: round(player.x), y: round(player.y), z: round(player.z), vy: round(player.vy),
        q: round(sim.state.beams['span-08'].q)});
    }
    for (const event of emitted) {
      const record = {...event, time: sim.state.time};
      events.push(record); if (events.length > 120) events.shift();
      if (event.type === 'launch' && event.surfaceId === 'span-08' && !launch) launch = record;
      if (event.type === 'land' && launch && !firstLanding && !recoveredBeforeLanding) {
        firstLanding = record;
        if (event.surfaceId === 'return-gallery') { galleryArrival = record; stage = 'gallery'; }
        else { stage = 'normal'; lastContact = null; }
      }
      if (event.type === 'recover' && launch && !firstLanding) {
        recoveredBeforeLanding = true; stage = 'normal'; lastContact = null;
      }
    }
    return emitted;
  }
  return {
    step,
    get stage() { return stage; },
    get events() { return events.slice(); },
    evidence() { return clone({shortcut, stateSeeding: false, stage, frames, actionFrames,
      seconds: sim.state.time - startTime, falls: sim.state.stats.falls - initialFalls,
      launches: sim.state.stats.launches - initialLaunches, finished: sim.state.phase === 'finished',
      timings, opening, launch, firstLanding, galleryArrival, galleryExit, recoveredBeforeLanding,
      contacts, events, trajectory}); },
  };
}

/** Full route from the real spawn. No position, beam, or progression writes. */
export function createRouteController(sim, level = LEVEL, {retainedBend = true} = {}) {
  const byId = new Map(level.surfaces.map(surface => [surface.id, surface]));
  let target = level.surfaces.find(surface => surface.checkpoint && surface.routeIndex === 1).id;
  let holding = 0, lastSurface = '', released = false, frames = 0, capturedQ = null;
  let backController = null, lastEvents = [];
  const kept = {stage: 'seeking', stateSeeding: false, trajectory: []};
  const events = [];

  function remember(emitted) {
    for (const event of emitted) {
      events.push({...event, time: sim.state.time}); if (events.length > 120) events.shift();
      if (retainedBend && event.type === 'latch' && event.surfaceId === 'span-08') {
        capturedQ = sim.state.beams['span-08'].q;
        kept.capture = {time: sim.state.time, q: capturedQ, x: event.x, y: event.y, z: event.z};
      }
    }
    frames++; lastEvents = emitted; return emitted;
  }

  function step() {
    if (sim.state.phase === 'finished') { lastEvents = []; return []; }
    if (sim.state.journey === 'back') {
      if (!backController) {
        if (retainedBend) {
          const motion = sim.state.beams['span-08'];
          requireCondition(motion.latched && motion.q === capturedQ, 'The captured bend changed before the summit.');
          kept.preservedAtSummit = {time: sim.state.time, q: motion.q};
        }
        backController = createReturnController(sim, level, {shortcut: retainedBend ? 'kept' : 'ordinary'});
      }
      return remember(backController.step());
    }
    const player = sim.state.player, surface = byId.get(player.surfaceId);
    let mx = 0, mz = 0, load = false, release = false, latch = false, customHandled = false;
    const setTarget = (point, gain = 1) => {
      const dx = point.x - player.x, dz = point.z - player.z;
      mx = dx * gain; mz = dz * gain; return Math.hypot(dx, dz);
    };
    if (retainedBend) {
      const main = byId.get('span-08'), outside = byId.get('outside-8');
      requireCondition(main && outside && byId.get('return-gallery'), 'The authored retained-state route is unavailable.');
      const motion = sim.state.beams[main.id];
      if (kept.stage === 'seeking' && surface?.id === main.id) kept.stage = 'capture';
      if (kept.stage === 'capture') {
        customHandled = true; load = true;
        const contact = sampleSurface(main, motion, player.x, player.z);
        setTarget(centerOf(main, 0.86), 2.2);
        if (contact.u > 0.79 && motion.q >= 2.6) { latch = true; kept.stage = 'walk-back'; }
      } else if (kept.stage === 'walk-back') {
        customHandled = true; load = true; target = 'deck-07';
        setTarget(centerOf(byId.get(target), 0.78), 2);
        if (surface?.id === 'deck-07' && player.grounded) kept.stage = 'align-outside';
      } else if (kept.stage === 'align-outside') {
        customHandled = true; load = true;
        if (setTarget(surfacePoint(outside, null, -0.04, 0), 3) < 0.22) {
          kept.stage = 'outside'; lastSurface = ''; holding = 0; released = false;
        }
      } else if (kept.stage === 'outside' && surface?.id === 'deck-07' && player.grounded) {
        customHandled = true; load = true; setTarget(centerOf(outside, 0.72), 2);
      }
      if (kept.stage === 'outside' && surface?.id === 'deck-08' && player.grounded) {
        requireCondition(motion.latched && motion.q === capturedQ, 'The outside route did not preserve the captured bend.');
        kept.preservedAtOutsideArrival = {time: sim.state.time, q: motion.q};
        kept.stage = 'align-deck08';
      }
      if (kept.stage === 'align-deck08') {
        // The outside landing is far across a wide rigid deck. Recenter using
        // actual movement before entering the narrow next span.
        if (setTarget(centerOf(byId.get('deck-08'), 0.55), 2.8) > 0.22) customHandled = true;
        else { kept.stage = 'out-complete'; kept.alignedAtDeck08 = sim.state.time; }
      }
      if (capturedQ != null) requireCondition(motion.latched && motion.q === capturedQ, 'The retained latch changed before the return.');
    }
    if (!customHandled && player.grounded && surface) {
      if (surface.id !== lastSurface) { lastSurface = surface.id; holding = 0; released = false; }
      if (surface.kind === 'spring') {
        const next = level.surfaces.find(candidate => candidate.checkpoint && candidate.routeIndex === surface.routeIndex);
        requireCondition(next, `No receiving deck after ${surface.id}.`); target = next.id;
        const sample = sampleSurface(surface, sim.state.beams[surface.id], player.x, player.z);
        const aim = centerOf(surface, 0.72), dx = aim.x - player.x, dz = aim.z - player.z;
        if (sim.state.beams[surface.id].latched) latch = true;
        if (sample.u < 0.69) { mx = dx * 2; mz = dz * 2; load = sample.u > 0.35; }
        else if (holding < 0.24) { mx = dx * 1.5; mz = dz * 1.5; load = true; holding += FIXED_DT; }
        else {
          const to = centerOf(next, 0.44); mx = to.x - player.x; mz = to.z - player.z;
          if (!released) { release = true; released = true; }
        }
      } else {
        const next = level.surfaces.find(candidate => candidate.kind === 'spring' && !candidate.service && candidate.routeIndex > surface.routeIndex);
        requireCondition(next, `No outward span after ${surface.id}.`);
        setTarget(centerOf(next, 0.72));
      }
    } else if (!customHandled) {
      const aimSurface = byId.get(target), to = centerOf(aimSurface, aimSurface.kind === 'spring' ? 0.65 : 0.44);
      mx = (to.x - player.x) * 2.5 - player.vx * 0.8; mz = (to.z - player.z) * 2.5 - player.vz * 0.8;
    }
    if (retainedBend && kept.stage === 'outside' && player.grounded && surface?.id === 'outside-8' && !released) load = true;
    const magnitude = Math.hypot(mx, mz);
    if (magnitude > PHYSICS.runSpeed) { mx *= PHYSICS.runSpeed / magnitude; mz *= PHYSICS.runSpeed / magnitude; }
    return remember(sim.step({moveX: mx / PHYSICS.runSpeed, moveZ: mz / PHYSICS.runSpeed,
      load, loadReleased: release, latchPressed: latch}, FIXED_DT));
  }

  function evidence() {
    const back = backController?.evidence() || null;
    const retained = retainedBend ? {...kept, stage: back ? back.stage : kept.stage,
      opening: back?.opening, galleryLaunch: back?.launch, galleryArrival: back?.galleryArrival,
      galleryExit: back?.galleryExit, trajectory: back?.trajectory || []} : null;
    return clone({controller: 'Fixed 120 Hz route controller; no state assignment', retainedBend,
      stateSeeding: false, steps: frames, returnActionFrames: back?.actionFrames || 0,
      timings: back?.timings || {}, kept: retained, return: back,
      returnSeconds: sim.state.journey === 'back' ? sim.state.time - sim.state.turnTime : null,
      events: events.slice(-24)});
  }
  return {
    step, evidence,
    get lastEvents() { return lastEvents.slice(); },
    get events() { return events.slice(); },
    get stage() { return backController ? `${backController.stage}-return` : retainedBend ? kept.stage : 'ordinary-ascent'; },
  };
}

const STAGES = {
  loaded: {label: 'Loaded span 01', test: state => state.player.surfaceId === 'span-01'
    && state.player.grounded && state.player.load > 0.8 && state.beams['span-01'].q > 1.9},
  flight: {label: 'First spring flight', test: state => !state.player.grounded && state.stats.launches >= 1},
  'first-three': {label: 'First three spans crossed', test: state => state.journey === 'out' && state.checkpointId === 'deck-03'},
  held: {label: 'Actual bend captured in span 08', keptOnly: true, test: state => state.beams['span-08'].latched},
  summit: {label: 'Summit reached — objective turned homeward', test: state => state.journey === 'back'},
  gallery: {label: 'Retained-bend gallery landing', keptOnly: true, test: state => state.player.grounded && state.player.surfaceId === 'return-gallery'},
  home: {label: 'Complete route returned to the apron', test: state => state.phase === 'finished'},
};

async function bootReview() {
  const $ = id => document.getElementById(id);
  const [{createRenderer}, {createAudio}] = await Promise.all([import('./render.js'), import('./audio.js')]);
  const canvas = $('review-canvas');
  const view = await createRenderer(canvas, LEVEL, {quality: 'balanced', reducedMotion: true});
  const audio = createAudio();
  let sim, controller, busy = false, renderCount = 0, audioEnabled = false;
  let lastDestination = 'Spawn', drag = null;
  let pendingVisualEvents = [];

  function status(message) { $('status').textContent = message; }
  function setBusy(value) {
    busy = value;
    for (const button of document.querySelectorAll('.buttons button')) button.disabled = value;
    $('route-mode').disabled = value;
    if (!value && $('route-mode').value !== 'kept') {
      for (const button of document.querySelectorAll('[data-stage="held"], [data-stage="gallery"]')) button.disabled = true;
    }
  }
  function readout() {
    const state = sim.state, p = state.player, held = state.beams['span-08'];
    $('state-time').textContent = `${state.time.toFixed(2)} s`;
    $('state-journey').textContent = `${state.journey === 'out' ? 'Outward' : 'Homeward'} · ${state.phase}`;
    $('state-contact').textContent = p.grounded ? p.surfaceId : 'Airborne';
    $('state-checkpoint').textContent = state.checkpointId;
    $('state-held').textContent = `${held.latched ? 'Held' : 'Open'} · q ${held.q.toFixed(3)}`;
    $('state-transfers').textContent = `${state.stats.launches} / ${state.stats.cleanLandings}`;
    $('state-falls').textContent = String(state.stats.falls);
    $('state-stage').textContent = controller.stage;
    $('scene-stamp').textContent = `${lastDestination} · ${state.time.toFixed(2)} s · simulation review`;
    $('recent-events').replaceChildren(...controller.events.slice(-8).map(event => {
      const item = document.createElement('li');
      item.textContent = `${event.time.toFixed(2)} · ${event.type} · ${event.surfaceId || 'air'}${Number.isFinite(event.velocity) ? ` · ${event.velocity.toFixed(2)} m/s` : ''}`;
      return item;
    }));
    const evidence = controller.evidence();
    $('review-evidence').textContent = JSON.stringify({review: 'Simulation route review — not a live-input playtest',
      destination: lastDestination, simulatedSeconds: state.time, fixedStep: FIXED_DT,
      phase: state.phase, journey: state.journey, player: p, span08: held, checkpoint: state.checkpointId,
      stats: state.stats, renderCalls: renderCount, renderer: view.getDiagnostics(),
      audioEnabled, ...evidence}, null, 2);
  }
  function renderState(camera = {}, settle = false) {
    view.resize();
    const visualEvents = pendingVisualEvents;
    pendingVisualEvents = [];
    const iterations = settle ? 18 : 1;
    for (let i = 0; i < iterations; i++) {
      view.render(sim.state, 1 / 30, i === 0 ? camera : {}, i === 0 ? visualEvents : []);
      renderCount++;
    }
    if (audioEnabled) audio.update(sim.state, 1 / 30, []);
    readout();
  }
  async function resetRoute(render = true) {
    sim?.dispose();
    sim = await createSimulation(LEVEL);
    sim.start();
    controller = createRouteController(sim, LEVEL, {retainedBend: $('route-mode').value === 'kept'});
    pendingVisualEvents = [];
    lastDestination = 'Real spawn';
    if (render) renderState({reset: true}, true);
    setBusy(false);
    status('Ready at the actual spawn. Choose a reachable state to review.');
  }
  async function advance(stage = null) {
    if (busy) return;
    setBusy(true);
    try {
      audio.pause();
      const destination = stage ? STAGES[stage] : null;
      if (destination) {
        requireCondition(!destination.keptOnly || $('route-mode').value === 'kept', 'Choose the kept-bend route for this checkpoint.');
        // A named destination is always replayed from spawn. This also makes
        // backwards review repeatable without inventing a checkpoint snapshot.
        await resetRoute(false);
        setBusy(true);
      }
      const untilTime = sim.state.time + (destination ? 180 : 1);
      let steps = 0;
      status(destination ? `Replaying real inputs from spawn to ${destination.label.toLowerCase()}…` : 'Advancing 120 real simulation steps…');
      while (sim.state.phase !== 'finished' && sim.state.time < untilTime - FIXED_DT * 0.25
        && !(destination && destination.test(sim.state))) {
        controller.step(); steps++;
        if (steps % 480 === 0) {
          $('state-time').textContent = `${sim.state.time.toFixed(2)} s`;
          await new Promise(resolve => setTimeout(resolve, 0));
        }
      }
      requireCondition(!destination || destination.test(sim.state), 'The controller could not reach this checkpoint within its bounded run.');
      lastDestination = destination?.label || (sim.state.phase === 'finished' ? 'Complete homeward route' : 'One-second advance');
      pendingVisualEvents = controller.lastEvents;
      renderState(destination ? {reset: true} : {}, true);
      if (audioEnabled) { await audio.resume(); audio.update(sim.state, 1 / 30, controller.lastEvents); }
      status(`${lastDestination}. ${steps} fixed steps applied; ${sim.state.stats.falls} recoveries. Scene is now held for inspection.`);
    } catch (error) {
      status(`Review stopped: ${error.message}`);
      console.error('BACKSWING route review:', error);
      renderState({}, true);
    } finally { setBusy(false); }
  }

  $('advance-second').addEventListener('click', () => void advance());
  $('reset-route').addEventListener('click', () => { if (!busy) void resetRoute(); });
  $('route-mode').addEventListener('change', () => { if (!busy) void resetRoute(); });
  for (const button of document.querySelectorAll('[data-stage]')) button.addEventListener('click', () => void advance(button.dataset.stage));
  $('look-left').addEventListener('click', () => renderState({yaw: -0.32}, true));
  $('look-right').addEventListener('click', () => renderState({yaw: 0.32}, true));
  $('look-up').addEventListener('click', () => renderState({pitch: -0.12}, true));
  $('look-down').addEventListener('click', () => renderState({pitch: 0.12}, true));
  $('look-route').addEventListener('click', () => renderState({reset: true}, true));
  $('scene-only').addEventListener('click', () => {
    document.body.classList.toggle('scene-only');
    $('scene-only').textContent = document.body.classList.contains('scene-only') ? 'Show controls' : 'Scene only';
    renderState({}, true);
  });
  canvas.addEventListener('pointerdown', event => {
    if (busy) return;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
    canvas.setPointerCapture(event.pointerId); event.preventDefault();
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id || busy) return;
    const camera = {yaw: (event.clientX - drag.x) * 0.0042, pitch: (event.clientY - drag.y) * 0.0034};
    drag.x = event.clientX; drag.y = event.clientY;
    renderState(camera); event.preventDefault();
  });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, event => {
    if (drag?.id === event.pointerId) { drag = null; renderState({}, true); }
  });
  $('review-audio').addEventListener('change', async event => {
    audioEnabled = event.target.checked;
    if (audioEnabled) { await audio.start(); audio.update(sim.state, 1 / 30, controller.lastEvents); }
    else audio.pause();
    readout();
  });
  const soundTimer = setInterval(() => { if (audioEnabled && !busy && !document.hidden) audio.update(sim.state, 0.1, []); }, 100);
  window.addEventListener('resize', () => { if (sim && !busy) renderState({}, true); });
  window.addEventListener('pagehide', () => { clearInterval(soundTimer); audio.pause(); });
  await resetRoute();
}

if (typeof document !== 'undefined' && document.getElementById('review-canvas')) {
  bootReview().catch(error => {
    const status = document.getElementById('status');
    if (status) status.textContent = `Review could not start: ${error.message}`;
    console.error('BACKSWING route review boot:', error);
  });
}
