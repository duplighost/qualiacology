import { LEVELS } from './levels.js';
import { createState, step, reset, recoverToCheckpoint, telemetry } from './simulation.js';
import { GameInput } from './input.js';
import { GameUI } from './ui.js';
import { GameAudio } from './audio.js';
import { GameFeedback } from './feedback.js';
import { downloadGame } from './download.js';

const params = new URLSearchParams(location.search), debug = params.has('debug');
const qa = debug || params.has('qa');
const activeModes = new Set(['play', 'clear', 'ending']);
const touchDefault = matchMedia('(pointer:coarse)').matches || params.has('touch');
const defaults = { volume:.75, music:.4, quality:'auto', reducedMotion:matchMedia('(prefers-reduced-motion:reduce)').matches,
  touch:touchDefault, muted:false, guides:true, showTimer:false, haptics:true };
const save = { version:1, unlocked:0, best:{}, completed:false, settings:{...defaults} };
if (!qa) {
  let local, portable;
  try { local = JSON.parse(localStorage.getItem('wrongside.save.v1') || 'null'); } catch {}
  try { portable = JSON.parse(document.getElementById('portable-save')?.textContent || 'null'); } catch {}
  // A freshly downloaded copy can carry newer progress; existing local progress
  // can also be newer. Merge achievements and retain the player's local preferences.
  for (const previous of [portable, local]) if (previous?.version === 1) {
    save.unlocked = Math.max(save.unlocked, Math.min(5, Math.max(0, Math.floor(Number(previous.unlocked) || 0))));
    save.completed ||= previous.completed === true;
    for (const level of LEVELS) if (Number.isFinite(previous.best?.[level.id]) && previous.best[level.id] > 0)
      save.best[level.id] = Math.min(save.best[level.id] || Infinity, previous.best[level.id]);
    for (const key of Object.keys(defaults)) if (typeof previous.settings?.[key] === typeof defaults[key]) save.settings[key] = previous.settings[key];
  }
  if (local?.version !== 1 && touchDefault) save.settings.touch = true;
}
save.settings.volume = Math.min(1, Math.max(0, Number.isFinite(save.settings.volume) ? save.settings.volume : defaults.volume));
save.settings.music = Math.min(1, Math.max(0, Number.isFinite(save.settings.music) ? save.settings.music : defaults.music));
if (!['auto','high','low'].includes(save.settings.quality)) save.settings.quality = 'auto';
if (params.has('touch')) save.settings.touch = true;

let renderer, input, state;
let index = debug && params.has('level') ? Math.max(0, Math.min(5, Math.floor(Number(params.get('level')) || 1) - 1)) : 0;
let mode = 'title', returnMode = 'title', pausedFrom = 'play';
let accumulator = 0, lastTime = 0, hudClock = 0, completionShown = false, playFrames = 0;
let clockSamples = [], workSamples = [], testReplay = null, testReplayFrame = 0, qaRoutes = null, captureStopped = false;
let diagnosticsOn = debug, downloading = false;
const captureTick = debug && params.has('frame') ? Math.max(1, Math.floor(Number(params.get('frame')) || 1)) : null;
const audio = new GameAudio(), feedback = new GameFeedback(), ui = new GameUI(handleAction);
const persist = () => { if (!qa) try { localStorage.setItem('wrongside.save.v1', JSON.stringify(save)); } catch {} };
const playing = () => activeModes.has(mode);

function applySettings() {
  const s = save.settings;
  audio.setVolume(s.volume); audio.setMusicVolume(s.music); audio.setMuted(s.muted);
  renderer?.setQuality(s.quality); renderer?.setReducedMotion(s.reducedMotion); renderer?.setGuides(s.guides);
  feedback.setEnabled(s.haptics); document.body.dataset.motion=s.reducedMotion?'reduced':'full'; ui.settings(s); persist();
}
function setMode(next) {
  const wasActive = playing(); mode = next;
  if (input && input.enabled !== playing()) input.setEnabled(playing());
  // Completion keeps the physical world and held controls alive. A menu pauses both.
  audio.setPaused(!playing());
  if (wasActive !== playing()) accumulator = 0;
  document.getElementById('qa-badge').hidden = !testReplay;
  document.getElementById('qa-badge').textContent = next === 'inspect' ? 'QA still · input replay' : 'QA · input replay';
  ui.screen(next, save.settings.touch);
  if (next === 'chapters') ui.chapters(save);
  if (next === 'title') ui.title(save.unlocked);
  if (next === 'pause') ui.pause(state, index);
}
function loadLevel(i, play = true) {
  index = i;
  testReplay = qaRoutes?.find(r => r.level === LEVELS[index].id && r.completed)?.runs || null;
  captureStopped = false; state = createState(LEVELS[index]); completionShown = false;
  ui.startRun(); renderer.setLevel(LEVELS[index], state);
  audio.setLevel(i); audio.setCompleted(false);
  testReplayFrame = 0; accumulator = 0; hudClock = 0; clockSamples = []; workSamples = []; playFrames = 0;
  pausedFrom = 'play'; setMode(play ? 'play' : 'title'); ui.touchContext(state); ui.hud(state, index, input?.kind);
}
function togglePause() {
  if (playing()) { pausedFrom = mode; setMode('pause'); }
  else if (mode === 'pause') setMode(pausedFrom);
  else if (mode === 'inspect') setMode('play');
  else if (mode === 'settings' || mode === 'chapters') setMode(returnMode);
}
function retry() {
  if (!state) return;
  reset(state); completionShown = false; ui.startRun(); renderer.setLevel(LEVELS[index], state);
  audio.setLevel(index); audio.setCompleted(false); testReplayFrame = 0; captureStopped = false;
  accumulator = 0; pausedFrom = 'play'; setMode('play'); ui.touchContext(state); ui.hud(state, index, input?.kind);
}
function quickReturn() {
  if (!state) return;
  recoverToCheckpoint(state);
  const resume = mode === 'pause' ? pausedFrom : playing() ? mode : 'play';
  setMode(resume); ui.touchContext(state); ui.hud(state, index, input?.kind);
}
async function download() {
  if (downloading) return;
  downloading = true; ui.downloading(true);
  try { await downloadGame(qa ? {version:1,unlocked:0,best:{},completed:false,settings:save.settings} : save); ui.toast('Download started. Open WRONGSIDE.html to play offline.', 'download', 5200); }
  catch (error) { console.warn('Offline copy could not be prepared', error); ui.toast('The download did not finish. Please try again.', 'recover', 4800); }
  finally { downloading = false; ui.downloading(false); }
}
function handleAction(action, value) {
  if (action === 'reload') { location.reload(); return; }
  if (action === 'download') { download(); return; }
  if (!renderer) return;
  if (['start','resume','retry','restart','next','chapter','explore','return','mute'].includes(action)) audio.init();
  if (action === 'start') loadLevel(debug && params.has('level') ? index : save.completed ? 0 : save.unlocked);
  else if (action === 'resume') setMode(pausedFrom);
  else if (action === 'pause') togglePause();
  else if (action === 'restart' || action === 'retry') retry();
  else if (action === 'return') quickReturn();
  else if (action === 'next') { if (index < LEVELS.length - 1) loadLevel(index + 1); else handleAction('explore'); }
  else if (action === 'chapter') loadLevel(value);
  else if (action === 'title') loadLevel(0, false);
  else if (action === 'settings' || action === 'chapters') { if (!['settings','chapters'].includes(mode)) returnMode = mode; setMode(action); }
  else if (action === 'back') setMode(returnMode);
  else if (action === 'mute') { save.settings.muted = !save.settings.muted; applySettings(); }
  else if (action === 'explore') { completionShown = true; setMode('play'); }
  else if (action === 'setting') {
    const names = {volume:'volume','music-volume':'music',quality:'quality','reduced-motion':'reducedMotion','touch-controls':'touch','landing-guides':'guides','show-timer':'showTimer',haptics:'haptics'};
    if (!names[value.id]) return;
    save.settings[names[value.id]] = ['volume','music-volume'].includes(value.id) ? Number(value.value) : value.value;
    applySettings();
  }
}
function onComplete() {
  if (completionShown) return;
  completionShown = true;
  const time = state.completionTime, previous = save.best[state.level.id], record = !previous || time < previous;
  if (!qa && !testReplay) {
    if (record) save.best[state.level.id] = time;
    save.unlocked = Math.max(save.unlocked, Math.min(5, index + 1));
    if (index === 5) save.completed = true;
    persist();
  }
  audio.setCompleted(true);
  if (index === 5) { ui.ending(save, !!testReplay || qa); setMode('ending'); }
  else { ui.clear(state, index, record, !!testReplay || qa); setMode('clear'); }
}
function diagnostics() {
  if (!diagnosticsOn || !state) return;
  const el = document.getElementById('diagnostics'); el.hidden = false;
  const work = [...workSamples].sort((a,b) => a-b), frames = [...clockSamples].sort((a,b) => a-b);
  const percentile = (data, q) => data.length ? +data[Math.min(data.length-1, Math.floor(data.length*q))].toFixed(2) : null;
  el.textContent = JSON.stringify({mode, inputReplay:!!testReplay, offline:!!document.querySelector('meta[name="wrongside-offline"]'),
    input:input?.kind, inputEnabled:input?.enabled, frame:playFrames, frameMedianMs:percentile(frames,.5), frameP95Ms:percentile(frames,.95),
    fpsMedian:frames.length ? +(1000/frames[Math.floor(frames.length*.5)]).toFixed(1) : null,
    frameWorkMedianMs:percentile(work,.5), frameWorkP95Ms:percentile(work,.95), ...telemetry(state), render:renderer.getMetrics?.(), audio:audio.getMetrics()}, null, 1);
}
function frame(now) {
  const workStart = performance.now(), rawDt = lastTime ? (now-lastTime)/1000 : 1/60;
  lastTime = now; const dt = Math.min(.1, Math.max(0, rawDt)); input.pollGamepad();
  if (playing()) {
    accumulator += dt; let count = 0;
    while (accumulator >= 1/120 && count < 12) {
      let action = input.consume();
      if (testReplay) {
        const run = testReplay.find(r => testReplayFrame >= r.from && testReplayFrame < r.to);
        action = run ? {...run.input} : {axis:0};
        if (run && testReplayFrame !== run.from) { action.flip = false; action.release = false; }
        testReplayFrame++;
      }
      step(state, action, 1/120); accumulator -= 1/120; count++;
      if (testReplay && captureTick && !captureStopped && testReplayFrame >= captureTick) { captureStopped = true; break; }
    }
    accumulator = Math.min(accumulator, 1/120);
    const events = state.events.splice(0);
    audio.onEvents(events); renderer.onEvents?.(events); ui.events(events); feedback.onEvents(events, input.kind);
    audio.update(state, dt);
    if (state.completed && !completionShown) onComplete();
    if (captureStopped && captureTick && testReplayFrame === captureTick) { ui.hud(state,index,input?.kind); setMode('inspect'); }
    hudClock += dt;
    if (hudClock > .08) { ui.hud(state,index,input?.kind); diagnostics(); hudClock = 0; }
    if (playFrames++ > 30) { clockSamples.push(rawDt*1000); if (clockSamples.length > 240) clockSamples.shift(); }
  }
  if(playing())ui.touchContext(state);
  renderer.update(state, dt, {menu:mode==='title', paused:!playing(), touch:save.settings.touch, alpha:accumulator*120});
  if (playing() && playFrames > 30) { workSamples.push(performance.now()-workStart); if (workSamples.length > 240) workSamples.shift(); }
  if (diagnosticsOn && !playing()) diagnostics();
  requestAnimationFrame(frame);
}
async function boot() {
  try {
    const renderOptions = {quality:save.settings.quality,reducedMotion:save.settings.reducedMotion,guides:save.settings.guides,touch:save.settings.touch};
    const canvas = document.getElementById('world');
    const graphics = params.has('canvas') ? null : canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,stencil:false,powerPreference:'high-performance'});
    if (graphics) try { const {GameRenderer} = await import('./render.js'); renderer = new GameRenderer(canvas,renderOptions); }
    catch (error) { console.warn('Using compatible graphics after initialization failed.',error); }
    if (!renderer) {
      const {CanvasGameRenderer} = await import('./render-canvas.js');
      const compatibleCanvas = canvas.cloneNode(false); canvas.replaceWith(compatibleCanvas);
      renderer = new CanvasGameRenderer(compatibleCanvas,renderOptions);
    }
    input = new GameInput({pause:togglePause,
      padStart:() => { if (mode === 'clear') handleAction('next'); else if (mode === 'ending') handleAction('explore'); else if (playing() || mode === 'pause') togglePause(); else ui.menuConfirm(); },
      menuMove:d => ui.menuMove(d),menuAdjust:d => ui.menuAdjust(d),menuConfirm:() => ui.menuConfirm(),
      menuBack:() => { if (mode === 'settings' || mode === 'chapters') setMode(returnMode); else if (mode === 'pause') setMode(pausedFrom); },
      restart:quickReturn,mute:() => handleAction('mute'),blur:() => { if (playing()) { pausedFrom=mode;setMode('pause'); } },gesture:() => audio.init()});
    applySettings(); const resize = () => renderer.resize(innerWidth,innerHeight); window.addEventListener('resize',resize); resize();
    document.getElementById('world').addEventListener('webglcontextlost',e => {e.preventDefault();setMode('pause');ui.error('The graphics connection was interrupted. Reload to resume from your saved chamber.');});
    window.addEventListener('keydown',e => {
      if (e.code === 'F2') { e.preventDefault(); diagnosticsOn = !diagnosticsOn; document.getElementById('diagnostics').hidden = !diagnosticsOn; diagnostics(); }
      if (e.code === 'Enter' && !e.repeat && playing() && state.completed) { e.preventDefault(); handleAction(index < 5 ? 'next' : 'explore'); }
    });
    loadLevel(index,false); ui.ready(); requestAnimationFrame(frame);
    // QA uses only recorded ordinary input. Its controls and records are visibly separate.
    if (debug && params.has('replay')) {
      let data; const embedded = document.getElementById('offline-routes');
      if (embedded) data = JSON.parse(embedded.textContent);
      else { const response = await fetch('./qa-routes.json'); if (response.ok) data = await response.json(); }
      if (data?.routes) { qaRoutes = data.routes; handleAction('start'); }
    }
  } catch (error) { console.error(error); ui.error(`The world could not start. ${error.message || 'Try a current browser.'}`); }
}
boot();
