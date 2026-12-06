import {
  applyUpgrade,
  createGame,
  restartStage,
  snapshotGame,
  stepGame,
} from './core/simulation.js';
import { STAGES } from './content/stages.js';
import { createRenderer } from './render/renderer.js';
import { createAudio } from './audio/audio.js';
import { InputController } from './platform/input.js';
import { computeTouchLayout } from './platform/layout.js';
import { loadSettings, saveSettings } from './platform/storage.js';
import { createUI } from './ui/ui.js';

const FIXED_STEP = 1 / 120;
const MAX_FRAME_DELTA = 0.1;
const NEUTRAL_INPUT = Object.freeze({
  moveX: 0,
  moveY: 0,
  aimX: 0,
  aimY: 0,
  fire: false,
  echoPressed: false,
  pausePressed: false,
});

const app = document.getElementById('app');
const canvas = document.getElementById('game-canvas');
if (!app || !canvas) throw new Error('VELOCITY OF TWO could not find its game surface.');

const search = new URLSearchParams(location.search);
const testMode = search.get('test') === '1';
const initialSeed = Number(search.get('seed')) || ((Date.now() ^ 0x56e10c17) >>> 0);
let settings = loadSettings();
const requestedQuality = search.get('quality');
if (['auto', 'high', 'low'].includes(requestedQuality)) settings = { ...settings, quality: requestedQuality };
if (testMode) settings = {
  ...settings,
  quality: requestedQuality === 'high' ? 'high' : 'low',
  reducedShake: true,
  reducedFlash: true,
};
let game = makeGame(initialSeed);
let started = false;
let paused = false;
let disposed = false;
let lastFrameTime = performance.now();
let accumulator = 0;
let lastStageIndex = game.stageIndex;
let lastCoreMode = game.mode;
let lastUiEventId = 0;
let titleClock = 0;
let coarsePointer = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
let touchLayout = computeTouchLayout(innerWidth, innerHeight, readSafeInsets());

const input = new InputController();
let renderer;
let audio;
let ui;

try {
  renderer = createRenderer(canvas, settings);
  audio = createAudio(settings);
} catch (error) {
  showFatal(error);
  throw error;
}

ui = createUI({
  onStart: startRun,
  onResume: resumeRun,
  onRestart: restartRun,
  onReplay: replayRun,
  onUpgrade: chooseUpgrade,
  onSettings: updateSettings,
});
ui.applySettings(settings);
ui.setMode('title', { coarse: coarsePointer });
updateMobileLayout();

input.attach(canvas, {
  getLayout: () => touchLayout,
  onFocusLost: () => {
    if (started && !paused && (game.mode === 'playing' || game.mode === 'ending')) pauseRun();
  },
});

window.addEventListener('resize', handleResize, { passive: true });
window.visualViewport?.addEventListener('resize', handleResize, { passive: true });
window.addEventListener('pagehide', dispose, { once: true });

function makeGame(seed) {
  return createGame(seed, {
    disableSpawns: testMode,
    stageDuration: testMode ? 3600 : null,
    invincible: testMode,
    difficulty: testMode ? 0.65 : 1,
  });
}

function readSafeInsets() {
  const probe = document.createElement('div');
  probe.style.cssText = [
    'position:fixed',
    'visibility:hidden',
    'pointer-events:none',
    'padding-top:env(safe-area-inset-top, 0px)',
    'padding-right:env(safe-area-inset-right, 0px)',
    'padding-bottom:env(safe-area-inset-bottom, 0px)',
    'padding-left:env(safe-area-inset-left, 0px)',
  ].join(';');
  document.body.append(probe);
  const style = getComputedStyle(probe);
  const result = {
    top: Number.parseFloat(style.paddingTop) || 0,
    right: Number.parseFloat(style.paddingRight) || 0,
    bottom: Number.parseFloat(style.paddingBottom) || 0,
    left: Number.parseFloat(style.paddingLeft) || 0,
  };
  probe.remove();
  return result;
}

function updateMobileLayout() {
  const echo = document.getElementById('echo-control');
  const pause = document.getElementById('pause-control');
  const move = document.getElementById('move-control');
  const aim = document.getElementById('aim-control');
  if (!echo || !pause || !move || !aim) return;

  const diameter = touchLayout.echoButton.radius * 2;
  Object.assign(echo.style, {
    left: `${touchLayout.echoButton.x - touchLayout.echoButton.radius}px`,
    top: `${touchLayout.echoButton.y - touchLayout.echoButton.radius}px`,
    right: 'auto',
    bottom: 'auto',
    width: `${diameter}px`,
    height: `${diameter}px`,
  });
  Object.assign(pause.style, {
    left: `${touchLayout.pauseButton.x}px`,
    top: `${touchLayout.pauseButton.y}px`,
    right: 'auto',
    width: `${touchLayout.pauseButton.width}px`,
    height: `${touchLayout.pauseButton.height}px`,
  });
  Object.assign(move.style, {
    left: `${touchLayout.moveRegion.x0}px`,
    top: `${touchLayout.moveRegion.y0}px`,
    bottom: 'auto',
    width: `${touchLayout.moveRegion.x1 - touchLayout.moveRegion.x0}px`,
    height: `${touchLayout.moveRegion.y1 - touchLayout.moveRegion.y0}px`,
    borderRadius: '0',
  });
  Object.assign(aim.style, {
    left: `${touchLayout.aimRegion.x0}px`,
    top: `${touchLayout.aimRegion.y0}px`,
    right: 'auto',
    bottom: 'auto',
    width: `${touchLayout.aimRegion.x1 - touchLayout.aimRegion.x0}px`,
    height: `${touchLayout.aimRegion.y1 - touchLayout.aimRegion.y0}px`,
    borderRadius: '0',
  });
}

function handleResize() {
  coarsePointer = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  touchLayout = computeTouchLayout(innerWidth, innerHeight, readSafeInsets());
  updateMobileLayout();
  renderer.resize();
  if (ui.mode === 'playing') ui.setMode('playing', { coarse: coarsePointer });
}

async function startRun() {
  if (started) return;
  started = true;
  paused = false;
  game.paused = false;
  input.clear();
  accumulator = 0;
  ui.setMode('playing', { coarse: coarsePointer });
  ui.showStage(game.stageIndex);
  canvas.focus({ preventScroll: true });
  try { await audio.start(); } catch { /* Audio remains optional when a browser blocks it. */ }
  audio.setPaused(false);
}

function pauseRun() {
  if (!started || paused || !['playing', 'ending'].includes(game.mode)) return;
  paused = true;
  game.paused = true;
  input.clear();
  audio.setPaused(true);
  ui.setMode('paused', { coarse: coarsePointer });
}

function resumeRun() {
  if (!started || !paused) return;
  paused = false;
  game.paused = false;
  input.clear();
  accumulator = 0;
  lastFrameTime = performance.now();
  audio.setPaused(false);
  ui.setMode(game.mode === 'ending' ? 'ending' : 'playing', { coarse: coarsePointer });
  canvas.focus({ preventScroll: true });
}

function restartRun() {
  restartStage(game);
  paused = false;
  game.paused = false;
  input.clear();
  accumulator = 0;
  lastCoreMode = game.mode;
  ui.setMode('playing', { coarse: coarsePointer });
  ui.showStage(game.stageIndex);
  ui.announce('ROUTE RECONSTRUCTED');
  audio.setPaused(false);
  canvas.focus({ preventScroll: true });
}

function replayRun() {
  game = makeGame((Date.now() ^ game.seed ^ 0xa17e5eed) >>> 0);
  started = true;
  paused = false;
  lastStageIndex = game.stageIndex;
  lastCoreMode = game.mode;
  lastUiEventId = 0;
  accumulator = 0;
  input.clear();
  renderer.resetRun();
  audio.resetRun();
  audio.setStage(0);
  audio.setPaused(false);
  ui.setMode('playing', { coarse: coarsePointer });
  ui.showStage(0);
  canvas.focus({ preventScroll: true });
}

function chooseUpgrade(id) {
  if (game.mode !== 'upgrade') return;
  const accepted = applyUpgrade(game, id);
  if (!accepted) return;
  paused = false;
  game.paused = false;
  accumulator = 0;
  lastCoreMode = game.mode;
  lastStageIndex = game.stageIndex;
  ui.setMode('playing', { coarse: coarsePointer });
  ui.showStage(game.stageIndex);
  audio.setStage(game.stageIndex);
  audio.setPaused(false);
  canvas.focus({ preventScroll: true });
}

function updateSettings(next) {
  settings = saveSettings(undefined, next);
  ui.applySettings(settings);
  renderer.setSettings(settings);
  audio.setSettings(settings);
}

function processUiEvents(snapshot) {
  for (const event of snapshot.events) {
    if (event.id <= lastUiEventId) continue;
    lastUiEventId = Math.max(lastUiEventId, event.id);
    switch (event.type) {
      case 'boss-enter':
        ui.announce(event.name || 'BOSS APPROACHING', 'danger');
        break;
      case 'boss-phase':
        ui.announce(`PHASE ${['I', 'II', 'III'][Math.max(0, (event.phase || 1) - 1)]}`, 'danger');
        break;
      case 'boss-defeated':
        ui.announce('ROUTE SEVERED', 'victory');
        break;
      case 'secret':
        ui.announce('HIDDEN ROUTE READ', 'secret');
        break;
      case 'near-miss':
        if ((snapshot.stats.nearMisses || 0) % 5 === 0) ui.announce('GRACE UNDER PRESSURE');
        break;
      case 'player-hit':
        ui.damageFlash();
        break;
      case 'echo-start':
        if (snapshot.stats.cuts === 0) ui.announce('SECOND POSITION HELD');
        break;
      case 'ending-ready':
        break;
      default:
        break;
    }
  }
}

function synchronizeMode(snapshot) {
  if (!started) return;

  if (snapshot.stageIndex !== lastStageIndex) {
    lastStageIndex = snapshot.stageIndex;
    audio.setStage(snapshot.stageIndex);
  }

  if (snapshot.mode === lastCoreMode) return;
  lastCoreMode = snapshot.mode;
  switch (snapshot.mode) {
    case 'playing':
      if (!paused) ui.setMode('playing', { coarse: coarsePointer });
      break;
    case 'upgrade':
      audio.setPaused(true);
      ui.showUpgrade(snapshot.upgradeChoices);
      break;
    case 'dead':
      audio.setPaused(true);
      ui.setMode('dead', { coarse: coarsePointer });
      break;
    case 'ending':
      audio.setPaused(false);
      ui.setMode('ending', { coarse: coarsePointer });
      break;
    case 'complete':
      audio.setPaused(true);
      ui.showComplete(snapshot);
      break;
    default:
      break;
  }
}

function runSimulation(frameDelta) {
  if (!started || paused || !['playing', 'ending'].includes(game.mode)) {
    const state = input.sample();
    if (paused && state.pausePressed) resumeRun();
    return;
  }

  const state = input.sample();
  if (state.pausePressed) {
    pauseRun();
    return;
  }

  accumulator = Math.min(accumulator + frameDelta, 0.25);
  let firstStep = true;
  while (accumulator >= FIXED_STEP) {
    stepGame(game, {
      ...state,
      echoPressed: firstStep && state.echoPressed,
      pausePressed: false,
    }, FIXED_STEP);
    firstStep = false;
    accumulator -= FIXED_STEP;
  }
}

function frame(now) {
  if (disposed) return;
  const frameDelta = Math.min(MAX_FRAME_DELTA, Math.max(0, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  titleClock += frameDelta;

  runSimulation(frameDelta);
  let snapshot = snapshotGame(game);
  processUiEvents(snapshot);
  synchronizeMode(snapshot);
  ui.update(snapshot);
  audio.handleEvents(snapshot.events, snapshot.stageIndex);

  if (!started) {
    snapshot = {
      ...snapshot,
      totalTime: titleClock,
      stageTime: titleClock * 0.65,
    };
  }
  renderer.renderFrame(snapshot);
  requestAnimationFrame(frame);
}

function showFatal(error) {
  const message = document.createElement('section');
  message.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:28px;background:#020712;color:#eafaff;font:600 16px/1.5 system-ui;text-align:center';
  const content = document.createElement('div');
  const title = document.createElement('h1');
  title.textContent = 'THE ROUTE COULD NOT OPEN';
  const body = document.createElement('p');
  body.textContent = error instanceof Error ? error.message : String(error);
  content.append(title, body);
  message.append(content);
  document.body.append(message);
}

function dispose() {
  if (disposed) return;
  disposed = true;
  input.detach?.();
  renderer.dispose();
  audio.dispose();
  window.removeEventListener('resize', handleResize);
  window.visualViewport?.removeEventListener('resize', handleResize);
}

function forceBossForTest() {
  if (!testMode || game.mode !== 'playing') return false;
  game.stageTime = game.stageDuration + 0.01;
  stepGame(game, NEUTRAL_INPUT, FIXED_STEP);
  return Boolean(game.boss);
}

function defeatBossForTest() {
  if (!testMode || !game.boss) return false;
  game.boss.hp = 0;
  stepGame(game, NEUTRAL_INPUT, FIXED_STEP);
  return true;
}

function forceDeathForTest() {
  if (!testMode) return false;
  game.player.health = 0;
  game.player.invulnerability = 0;
  game.mode = 'dead';
  return true;
}

window.__VOT_DEBUG__ = {
  snapshot: () => snapshotGame(game),
  peekInput: () => input.peek(),
  rendererStats: () => renderer.getStats(),
  audioStats: () => audio.getStats(),
  forceBoss: forceBossForTest,
  defeatBoss: defeatBossForTest,
  forceDeath: forceDeathForTest,
  pause: pauseRun,
  resume: resumeRun,
  get touchLayout() { return structuredClone(touchLayout); },
};

renderer.renderFrame(snapshotGame(game));
window.__VOT_READY__ = true;
requestAnimationFrame(frame);
