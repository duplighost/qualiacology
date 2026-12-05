import { GameModel, STEP } from './sim.js';
import { LEVEL } from './level.js';
import { createWorld } from './world.js';
import { WetSetAudio } from './audio.js';

// Deliberately separate from main.js: the only simulation mutation in this
// harness is GameModel.start() followed by step(STEP, recordedNormalInput).
// The model's public state, terrain arrays and progression are never assigned.
const byId = id => document.getElementById(id);
const canvas = byId('qa-canvas');
const startButton = byId('start');
const pauseButton = byId('pause');
const auditionButton = byId('audition');
const downloadVideoButton = byId('download-video');
const status = byId('status');
const diagnostics = byId('diagnostics');
const result = byId('result');
const clock = byId('clock');
const progress = byId('progress');
const video = byId('recorded-video');
const audioPreview = byId('recorded-audio');
const videoLink = byId('video-file');
const audioLink = byId('audio-file');
const reportLink = byId('report-file');
const errors = [];
const objectURLs = [];
const FRAME_WIDTH = 1280;
const FRAME_HEIGHT = 720;
const CAPTURE_FPS = 30;
const CAPTURE_TAIL_MS = 280;
const SHIPPED_LEVELS = { volume: 0.7, music: 0.55, sfx: 0.85 };

let trace = null;
let traceSHA256 = '';
let model = null;
let world = null;
let audio = null;
let run = null;
let phase = 'loading';
let lastFrame = performance.now();
let frameNumber = 0;
let videoURL = '';
let finalReport = null;
let finishing = false;

function reportError(value) {
  const message = value instanceof Error ? value.message : String(value);
  errors.push({ wallTime: new Date().toISOString(), message });
  if (run) run.errors.push(message);
  return message;
}
window.addEventListener('error', event => {
  reportError(event.error || event.message);
  if (run?.running) finish('error');
});
window.addEventListener('unhandledrejection', event => {
  reportError(event.reason);
  if (run?.running) finish('error');
});

function timeLabel(seconds) {
  const s = Math.max(0, Number(seconds) || 0);
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0') + '.' + Math.floor((s % 1) * 10);
}
function rounded(value, digits = 4) { return Number.isFinite(value) ? Number(value.toFixed(digits)) : null; }
function blobURL(blob) {
  const url = URL.createObjectURL(blob);
  objectURLs.push(url);
  return url;
}
function clearOutputs() {
  video.pause();
  audioPreview.pause();
  video.removeAttribute('src');
  audioPreview.removeAttribute('src');
  video.load();
  audioPreview.load();
  [video, audioPreview, videoLink, audioLink, reportLink].forEach(el => { el.hidden = true; });
  objectURLs.forEach(url => URL.revokeObjectURL(url));
  objectURLs.length = 0;
  videoURL = '';
  finalReport = null;
  downloadVideoButton.disabled = true;
}
function chooseMime(kind) {
  if (!globalThis.MediaRecorder) throw new Error('MediaRecorder is unavailable in this browser.');
  const options = kind === 'video'
    ? ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm']
    : ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
  const mime = options.find(type => MediaRecorder.isTypeSupported(type));
  if (!mime) throw new Error('This browser cannot record the required ' + kind + ' format.');
  return mime;
}
function recorderSession(stream, kind) {
  const mimeType = chooseMime(kind);
  const options = { mimeType, audioBitsPerSecond: 160000 };
  if (kind === 'video') options.videoBitsPerSecond = 6000000;
  const recorder = new MediaRecorder(stream, options);
  const chunks = [];
  let resolveStopped;
  const stopped = new Promise(resolve => { resolveStopped = resolve; });
  const session = { recorder, stream, kind, mimeType, chunks, stopped, blob: null };
  recorder.addEventListener('dataavailable', event => { if (event.data?.size) chunks.push(event.data); });
  recorder.addEventListener('error', event => {
    reportError(event.error || new Error(kind + ' recording failed.'));
    if (run?.running) finish('error');
  });
  recorder.addEventListener('stop', () => {
    session.blob = new Blob(chunks, { type: recorder.mimeType || mimeType });
    resolveStopped(session);
  }, { once: true });
  recorder.start(1000);
  return session;
}

async function start(kind = 'video') {
  if (!trace || run?.running || finishing) return;
  clearOutputs();
  startButton.disabled = true;
  auditionButton.disabled = true;
  pauseButton.disabled = true;
  phase = 'preparing';
  status.textContent = 'Preparing the real renderer and mix…';
  result.textContent = 'Recording the ordinary-input route at its actual playback speed.';
  try {
    // The AudioContext is created/resumed directly from this button gesture.
    if (audio) audio.dispose();
    audio = new WetSetAudio();
    audio.setVolume(SHIPPED_LEVELS.volume);
    audio.setMusic(SHIPPED_LEVELS.music);
    audio.setSfx(SHIPPED_LEVELS.sfx);
    const unlocked = await audio.unlock();
    if (!unlocked) throw new Error('Audio did not unlock. Click Start again in an audio-capable browser.');
    audio.setPaused(false);
    if (world) world.dispose();
    model = new GameModel(LEVEL);
    model.start();
    world = createWorld(canvas, model.terrain, LEVEL);
    world.setQuality('high');
    world.resize(FRAME_WIDTH, FRAME_HEIGHT, 1);
    world.update(model.state, 0);
    world.render();

    const tap = audio.createCaptureTap();
    const audioStream = new MediaStream(tap.stream.getAudioTracks());
    const sessions = [];
    let canvasStream = null;
    run = {
      kind, running: true, paused: false, accumulator: 0, inputIndex: 0,
      startedAt: performance.now(), activeWallSeconds: 0, frames: 0,
      frameTimes: [], longFrames: 0, transitions: [], previousStage: model.state.stage,
      sampledAudioPeak: 0, sampledAudioRmsMax: 0, audioRms: 0,
      audioSamples: new Float32Array(tap.analyser.fftSize),
      tap, audioStream, canvasStream: null, sessions, errors: [],
      captureTracks: { audio: audioStream.getAudioTracks().length, video: 0 }
    };
    if (kind === 'video') {
      if (!canvas.captureStream) throw new Error('Canvas video capture is unavailable.');
      canvasStream = canvas.captureStream(CAPTURE_FPS);
      run.canvasStream = canvasStream;
      const videoStream = new MediaStream([...canvasStream.getVideoTracks(), ...tap.stream.getAudioTracks()]);
      sessions.push(recorderSession(videoStream, 'video'));
      run.captureTracks.video = videoStream.getVideoTracks().length;
    }
    // The audio audition is captured from the identical live mix, not a
    // separately synthesized approximation of the soundtrack.
    sessions.push(recorderSession(audioStream, 'audio'));
    phase = 'running';
    lastFrame = performance.now();
    pauseButton.disabled = false;
    pauseButton.textContent = 'Pause';
    status.textContent = kind === 'video' ? 'Recording game video + the shipped mix…' : 'Rendering the shipped audio through the full recorded route…';
    writeDiagnostics();
  } catch (error) {
    const message = reportError(error);
    status.textContent = 'Capture could not start: ' + message;
    result.textContent = message;
    if (run?.running) await finish('error');
    else {
      phase = 'error';
      startButton.disabled = false;
      auditionButton.disabled = false;
      audio?.setPaused(true);
      writeDiagnostics();
    }
  }
}

function pauseReplay(reason = '') {
  if (!run?.running || finishing) return;
  run.paused = !run.paused;
  audio.setPaused(run.paused);
  for (const session of run.sessions) {
    if (run.paused && session.recorder.state === 'recording') session.recorder.pause();
    if (!run.paused && session.recorder.state === 'paused') session.recorder.resume();
  }
  lastFrame = performance.now();
  pauseButton.textContent = run.paused ? 'Resume' : 'Pause';
  phase = run.paused ? 'paused' : 'running';
  status.textContent = run.paused ? reason || 'Replay paused. No recorded input has been skipped.' : 'Recording resumed from the next ordinary input.';
  writeDiagnostics();
}

function sampleAudio() {
  if (!run?.tap) return;
  run.tap.analyser.getFloatTimeDomainData(run.audioSamples);
  let squares = 0;
  let peak = 0;
  for (const value of run.audioSamples) { squares += value * value; peak = Math.max(peak, Math.abs(value)); }
  run.audioRms = Math.sqrt(squares / run.audioSamples.length);
  run.sampledAudioPeak = Math.max(run.sampledAudioPeak, peak);
  run.sampledAudioRmsMax = Math.max(run.sampledAudioRmsMax, run.audioRms);
}

function buildReport(reason) {
  const state = model.state;
  const expected = trace.metrics;
  const frameTimes = run.frameTimes.slice().sort((a, b) => a - b);
  const percentile = p => frameTimes.length ? frameTimes[Math.min(frameTimes.length - 1, Math.floor(frameTimes.length * p))] : 0;
  const checks = {
    allRecordedInputsConsumed: run.inputIndex === trace.inputs.length,
    allSixChallengesCompleted: state.stage === expected.stage,
    completionTimeMatchesTrace: Math.abs(state.elapsed - expected.seconds) < STEP * 2,
    visitorsMatchTrace: state.crowd.length === expected.visitors,
    recoveriesMatchTrace: state.stats.recoveries === expected.recoveries,
    liveAudioTrackCaptured: run.captureTracks.audio === 1,
    nonSilentAudioObserved: run.sampledAudioPeak > 0.0001,
    noRuntimeErrors: run.errors.length === 0
  };
  return {
    scope: 'Real-time playback of ordinary recorded inputs in the shipped WebGL renderer and Web Audio mix. Not human control/gamefeel evidence.',
    capturedAt: new Date().toISOString(),
    reason,
    trace: {
      source: 'tests/evidence/full-route.json', servedAs: 'qa-input.json',
      sha256: traceSHA256, step: STEP, inputCount: trace.inputs.length,
      consumedInputs: run.inputIndex, expectedSeconds: expected.seconds
    },
    capture: {
      kind: run.kind, width: FRAME_WIDTH, height: FRAME_HEIGHT, pixelRatio: 1,
      requestedVideoFPS: CAPTURE_FPS, tailMilliseconds: CAPTURE_TAIL_MS,
      activeWallSeconds: rounded(run.activeWallSeconds),
      renderedFrames: run.frames, medianFrameMs: rounded(percentile(0.5), 2),
      p95FrameMs: rounded(percentile(0.95), 2), framesOver50Ms: run.longFrames,
      tracks: run.captureTracks,
      codecs: run.sessions.map(session => ({ kind: session.kind, mimeType: session.recorder.mimeType || session.mimeType, bytes: session.blob?.size || 0 }))
    },
    audio: {
      source: 'WetSetAudio post-compressor output',
      levels: SHIPPED_LEVELS,
      sampledPeak: rounded(run.sampledAudioPeak, 6),
      maximumSampledRms: rounded(run.sampledAudioRmsMax, 6),
      note: 'These are periodic live analyser samples, not a full-file clipping measurement.',
      ...audio.diagnostics()
    },
    result: {
      stage: state.stage, mode: state.mode, elapsed: state.elapsed,
      visitors: state.crowd.length, terrainVersion: model.terrain.version,
      position: { x: state.player.x, y: state.player.y, z: state.player.z },
      stats: { ...state.stats }
    },
    transitions: run.transitions,
    expectedTransitions: trace.transitions,
    checks,
    checksPassed: Object.values(checks).every(Boolean),
    render: world.diagnostics(),
    errors: run.errors.slice()
  };
}

async function finish(reason = 'complete') {
  if (!run || finishing || (!run.running && phase !== 'preparing')) return;
  finishing = true;
  run.running = false;
  run.paused = false;
  phase = 'finalizing';
  pauseButton.disabled = true;
  status.textContent = reason === 'complete' ? 'Route ended. Finalizing the recorded streams…' : 'Stopping the capture after an error…';
  audio?.setPaused(true);
  // Retain the true final rendered frame while the live audio fades and
  // MediaRecorder receives its last frame; no further simulation steps occur.
  await new Promise(resolve => setTimeout(resolve, CAPTURE_TAIL_MS));
  for (const session of run.sessions) {
    if (session.recorder.state !== 'inactive') session.recorder.stop();
  }
  await Promise.all(run.sessions.map(session => session.stopped));
  finalReport = buildReport(reason);

  for (const session of run.sessions) {
    const blob = session.blob;
    if (!blob?.size) continue;
    const url = blobURL(blob);
    if (session.kind === 'video') {
      videoURL = url;
      video.src = url;
      video.hidden = false;
      videoLink.href = url;
      videoLink.download = 'wet-set-recorded-playtest.webm';
      videoLink.hidden = false;
      downloadVideoButton.disabled = false;
    } else {
      audioPreview.src = url;
      audioPreview.hidden = false;
      audioLink.href = url;
      audioLink.download = blob.type.includes('ogg') ? 'wet-set-shipped-audio.ogg' : 'wet-set-shipped-audio.webm';
      audioLink.hidden = false;
    }
  }
  run.canvasStream?.getTracks().forEach(track => track.stop());
  run.tap.disconnect();
  const json = new Blob([JSON.stringify(finalReport, null, 2)], { type: 'application/json' });
  reportLink.href = blobURL(json);
  reportLink.download = 'wet-set-capture-report.json';
  reportLink.hidden = false;
  phase = finalReport.checksPassed ? 'complete' : 'review';
  status.textContent = finalReport.checksPassed ? 'Capture complete. The ordinary-input route matched its expected result.' : 'Capture finished with a discrepancy. Inspect the report.';
  result.textContent = 'Reached challenge ' + model.state.stage + '/' + LEVEL.challenges.length +
    ' in ' + timeLabel(model.state.elapsed) + '; ' + model.state.crowd.length + ' visitors; ' +
    model.state.stats.recoveries + ' recoveries. ' +
    (finalReport.checksPassed ? 'All route and capture checks passed. Play the files below to inspect motion and sound.' : 'One or more checks need review; the actual output is retained below.');
  startButton.disabled = false;
  auditionButton.disabled = false;
  finishing = false;
  writeDiagnostics();
}

function writeDiagnostics() {
  if (finalReport && !run?.running && !finishing) {
    diagnostics.textContent = JSON.stringify(finalReport, null, 2);
    return;
  }
  const state = model?.state;
  diagnostics.textContent = JSON.stringify({
    phase,
    traceSHA256: traceSHA256 || 'pending',
    input: run ? run.inputIndex + ' / ' + trace.inputs.length : 'ready',
    simulationSeconds: rounded(state?.elapsed),
    stage: state?.stage,
    visitors: state?.crowd?.length,
    authoredTerrainVersion: model?.terrain.version,
    position: state ? [state.player.x, state.player.y, state.player.z].map(value => rounded(value, 3)) : null,
    speed: rounded(state?.player?.speed, 2),
    grounded: state?.player?.grounded,
    pressure: state?.player?.pressing,
    wetness: rounded(state?.wetness, 3),
    audioRms: rounded(run?.audioRms, 6),
    sampledAudioPeak: rounded(run?.sampledAudioPeak, 6),
    audio: audio?.diagnostics() || { context: 'not created before gesture' },
    recorder: run?.sessions.map(session => ({ kind: session.kind, state: session.recorder.state, chunks: session.chunks.length })),
    render: world?.diagnostics(),
    errors
  }, null, 2);
}

function frame(now) {
  const raw = (now - lastFrame) / 1000;
  lastFrame = now;
  frameNumber++;
  if (run?.running && !run.paused && !finishing) {
    const dt = Math.min(Math.max(raw, 0), 0.05);
    run.activeWallSeconds += Math.max(raw, 0);
    run.frameTimes.push(raw * 1000);
    if (raw > 0.05) run.longFrames++;
    run.accumulator = Math.min(run.accumulator + dt, 0.067);
    let steps = 0;
    while (run.accumulator >= STEP && steps < 8 && run.inputIndex < trace.inputs.length) {
      // The sole source of all motion, sculpture, launches and progression.
      model.step(STEP, trace.inputs[run.inputIndex]);
      run.inputIndex++;
      run.accumulator -= STEP;
      steps++;
      if (model.state.stage !== run.previousStage) {
        const p = model.state.player;
        run.transitions.push({ stage: model.state.stage, time: model.state.time, x: p.x, y: p.y, z: p.z });
        run.previousStage = model.state.stage;
      }
    }
    // Match main.js's render/audio/event order.
    world.update(model.state, dt);
    world.render();
    audio.update(dt, model.state);
    for (const event of model.popEvents()) audio.trigger(event.type, event.amount);
    run.frames++;
    if (frameNumber % 3 === 0) sampleAudio();
    progress.value = run.inputIndex / trace.inputs.length;
    clock.textContent = timeLabel(run.inputIndex * STEP) + ' / ' + timeLabel(trace.inputs.length * STEP);
    if (run.inputIndex >= trace.inputs.length) finish('complete');
  }
  if (frameNumber % 15 === 0 && !finalReport) writeDiagnostics();
  requestAnimationFrame(frame);
}

startButton.addEventListener('click', () => start('video'));
auditionButton.addEventListener('click', () => start('audio'));
pauseButton.addEventListener('click', () => pauseReplay());
downloadVideoButton.addEventListener('click', () => { if (videoURL) videoLink.click(); });
video.addEventListener('play', () => audioPreview.pause());
audioPreview.addEventListener('play', () => video.pause());
document.addEventListener('visibilitychange', () => {
  if (document.hidden && run?.running && !run.paused) pauseReplay('Paused while the page is hidden. Resume to continue the same trace.');
});
window.addEventListener('pagehide', () => {
  if (run?.running) {
    run.running = false;
    run.sessions.forEach(session => { if (session.recorder.state !== 'inactive') session.recorder.stop(); });
  }
  run?.tap?.disconnect();
  audio?.dispose();
  world?.dispose();
  objectURLs.forEach(url => URL.revokeObjectURL(url));
});

async function initialize() {
  try {
    const response = await fetch('./qa-input.json');
    if (!response.ok) throw new Error('The ordinary-input trace could not be loaded.');
    const bytes = await response.arrayBuffer();
    trace = JSON.parse(new TextDecoder().decode(bytes));
    if (!Array.isArray(trace.inputs) || !trace.inputs.length || Math.abs(trace.step - STEP) > 1e-12) throw new Error('The trace has an incompatible simulation timestep.');
    const allowed = new Set(['x', 'z', 'press', 'brake', 'recover']);
    for (const input of trace.inputs) {
      if (!input || Object.keys(input).some(key => !allowed.has(key))) throw new Error('The trace contains something other than ordinary controls.');
      for (const key of ['x', 'z']) if (key in input && (!Number.isFinite(input[key]) || Math.abs(input[key]) > 1.000001)) throw new Error('An input axis is invalid.');
      for (const key of ['press', 'brake', 'recover']) if (key in input && typeof input[key] !== 'boolean') throw new Error('An input action is invalid.');
    }
    if (globalThis.crypto?.subtle) {
      const hash = await crypto.subtle.digest('SHA-256', bytes);
      traceSHA256 = Array.from(new Uint8Array(hash)).map(value => value.toString(16).padStart(2, '0')).join('');
    } else traceSHA256 = 'Web Crypto unavailable';
    model = new GameModel(LEVEL);
    world = createWorld(canvas, model.terrain, LEVEL);
    world.setQuality('high');
    world.resize(FRAME_WIDTH, FRAME_HEIGHT, 1);
    world.update(model.state, 0);
    world.render();
    phase = 'ready';
    startButton.disabled = false;
    auditionButton.disabled = false;
    status.textContent = 'Ready: ' + trace.inputs.length + ' ordinary inputs, ' + timeLabel(trace.inputs.length * STEP) + ' of simulation.';
    clock.textContent = '00:00.0 / ' + timeLabel(trace.inputs.length * STEP);
    writeDiagnostics();
  } catch (error) {
    phase = 'error';
    const message = reportError(error);
    status.textContent = 'Playtest could not open: ' + message;
    result.textContent = message;
    writeDiagnostics();
  }
}

requestAnimationFrame(frame);
initialize();
