const DEFAULT_SETTINGS = {
  volume: 0.72,
  music: 0.48,
  sfx: 0.85,
  muted: false,
  reducedMotion: false,
  touchControls: false,
  quality: 'high'
};

const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));
const two = n => String(Math.max(0, Math.floor(n))).padStart(2, '0');

function clock(seconds, precise = false) {
  const value = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const base = two(value / 60) + ':' + two(value % 60);
  return precise ? base + '.' + Math.floor((value % 1) * 10) : base;
}

const pauseIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';

/**
 * DOM-only presentation. Simulation and all gameplay input belong to main.js.
 * Every destination/requirement shown here comes from LEVEL or the live state.
 */
export function createUI(root, handlers = {}) {
  if (!root) throw new Error('WET SET needs a UI root.');
  let screen = 'title';
  let settings = { ...DEFAULT_SETTINGS };
  let saveAvailable = false;
  let archiveAvailable = false;
  let disposed = false;
  let lastState = null;
  let lastLevel = null;
  let toastTimer = 0;
  let controlsOpen = false;
  let restartSource = null;
  let lastStage = -1;
  let stageTimer = 0;
  let settingsSynced = false;
  const cleanup = [];

  root.classList.add('ws-ui');
  root.dataset.screen = screen;
  root.innerHTML = [
    '<div class="ws-hud" aria-label="Run information" hidden>',
      '<section class="ws-route">',
        '<div class="ws-route-top"><span class="ws-mini-mark" aria-hidden="true">W/S</span><span class="ws-route-index" data-ref="routeIndex">01 / 06</span><span class="ws-material" data-ref="material">WET CONCRETE</span></div>',
        '<h2 data-ref="routeTitle">First cut</h2>',
        '<p data-ref="routeInstruction"></p>',
        '<div class="ws-route-rule" aria-hidden="true"><i data-ref="routeProgress"></i></div>',
      '</section>',
      '<div class="ws-top-actions"><span class="ws-clock" data-ref="runClock" aria-label="Elapsed time">00:00</span><button class="ws-pause-button" type="button" data-action="pause" aria-label="Pause and settings">' + pauseIcon + '<span>Pause</span></button></div>',
      '<div class="ws-motion-readout" aria-hidden="true"><div class="ws-speed"><strong data-ref="speed">00</strong><span>speed</span></div><div class="ws-contact"><span data-ref="contact">ROLLING</span><span class="ws-pressure-track"><i data-ref="pressure"></i></span></div></div>',
      '<button class="ws-controls-link ws-hud-controls" type="button" data-action="controls" aria-expanded="false" aria-controls="ws-controls"><span class="ws-key">?</span> Controls</button>',
      '<div class="ws-release-cue" data-ref="releaseCue" hidden aria-hidden="true">RELEASE<span>ride your bank</span></div>',
    '</div>',

    '<section class="ws-screen ws-title-screen" data-view="title" aria-labelledby="ws-title">',
      '<div class="ws-title-wash" aria-hidden="true"></div>',
      '<div class="ws-title-copy">',
        '<p class="ws-eyebrow"><span class="ws-small-square" aria-hidden="true"></span>A fresh pour. An open invitation.</p>',
        '<h1 class="ws-wordmark" id="ws-title"><span>WET</span><span>SET<span class="ws-wordmark-dot">.</span></span></h1>',
        '<p class="ws-tagline">Leave something worth riding.</p>',
        '<div class="ws-title-actions"><button class="ws-primary" type="button" data-action="start"><span>Make a mark</span></button><button class="ws-continue" type="button" data-action="continue" hidden>Return to your pour</button><button class="ws-continue" type="button" data-action="visit-park" data-archive hidden>Visit your last park</button></div>',
        '<p class="ws-title-description">Press a curve into the concrete.<br>Come back and ride it.</p>',
      '</div>',
      '<footer class="ws-title-footer"><button class="ws-controls-link" type="button" data-action="controls" aria-expanded="false" aria-controls="ws-controls">How it moves</button><button class="ws-sound-toggle" type="button" data-action="mute" aria-pressed="false"><span class="ws-sound-dot" aria-hidden="true"></span><span data-ref="soundLabel">Sound on</span></button></footer>',
      '<div class="ws-title-stamp" aria-hidden="true"><span>SHAPE THE SURFACE</span><span>THEN LET IT SET.</span><i></i></div>',
    '</section>',

    '<section class="ws-screen ws-pause-screen" data-view="paused" aria-labelledby="ws-pause-title" hidden>',
      '<div class="ws-pause-wash" aria-hidden="true"></div>',
      '<div class="ws-sheet ws-pause-sheet">',
        '<div class="ws-sheet-heading"><p class="ws-eyebrow">PAUSED</p><span class="ws-mini-mark" aria-hidden="true">W/S</span></div>',
        '<h2 id="ws-pause-title">Hold that line.</h2>',
        '<button class="ws-primary" type="button" data-action="resume"><span>Back to it</span></button>',
        '<div class="ws-pause-tools"><button class="ws-text-button" type="button" data-action="recover">Recover to a safe spot</button><button class="ws-text-button" type="button" data-action="visit-park" data-archive hidden>Visit your last park</button><button class="ws-text-button" type="button" data-action="continue" data-current-pour hidden>Return to current pour</button><button class="ws-text-button" type="button" data-action="restart-request">Start a fresh pour</button></div>',
        '<div class="ws-restart-confirm" data-confirm="paused" hidden><p>This replaces the current pour and route.</p><div><button class="ws-small-primary" type="button" data-action="restart-confirm">Fresh concrete</button><button class="ws-text-button" type="button" data-action="restart-cancel">Keep this pour</button></div></div>',
        '<details class="ws-settings" open><summary><span>Sound &amp; picture</span><span aria-hidden="true">+</span></summary>',
          '<div class="ws-settings-body">',
            '<label class="ws-slider"><span>Volume <output data-output="volume">72%</output></span><input type="range" min="0" max="100" step="1" value="72" data-setting="volume" aria-label="Master volume"></label>',
            '<div class="ws-slider-pair"><label class="ws-slider"><span>Music <output data-output="music">48%</output></span><input type="range" min="0" max="100" step="1" value="48" data-setting="music" aria-label="Music volume"></label><label class="ws-slider"><span>Contact sound <output data-output="sfx">85%</output></span><input type="range" min="0" max="100" step="1" value="85" data-setting="sfx" aria-label="Sound effects volume"></label></div>',
            '<label class="ws-toggle"><input type="checkbox" data-setting="muted"><span>Mute all sound</span><i aria-hidden="true"></i></label>',
            '<label class="ws-toggle"><input type="checkbox" data-setting="reducedMotion"><span>Reduce camera motion</span><i aria-hidden="true"></i></label>',
            '<label class="ws-toggle"><input type="checkbox" data-setting="touchControls"><span>Show touch controls</span><i aria-hidden="true"></i></label>',
            '<label class="ws-quality"><span>Picture quality</span><select data-setting="quality" aria-label="Picture quality"><option value="high">High</option><option value="balanced">Balanced</option><option value="low">Light</option></select></label>',
          '</div>',
        '</details>',
        '<div class="ws-sheet-footer"><button class="ws-controls-link" type="button" data-action="controls" aria-expanded="false" aria-controls="ws-controls">Controls</button><button class="ws-text-button" type="button" data-action="fullscreen">Fullscreen</button></div>',
      '</div>',
    '</section>',

    '<section class="ws-screen ws-complete-screen" data-view="complete" aria-labelledby="ws-complete-title" hidden>',
      '<div class="ws-sheet ws-complete-sheet">',
        '<p class="ws-eyebrow"><span class="ws-small-square" aria-hidden="true"></span>THE SURFACE IS SET</p>',
        '<h2 id="ws-complete-title">Look what<br>you left.</h2>',
        '<p class="ws-finish-copy">Your lines stay. The courtyard is open.</p>',
        '<dl class="ws-finish-stats"><div><dt>This pour</dt><dd data-ref="finishTime">00:00.0</dd></div><div><dt>Best airtime</dt><dd><span data-ref="finishAir">0.0</span><small>s</small></dd></div><div><dt>Concrete pressed</dt><dd><span data-ref="finishPressed">0</span><small>m</small></dd></div></dl>',
        '<p class="ws-best-note" data-ref="bestNote" hidden></p>',
        '<button class="ws-primary" type="button" data-action="free-ride"><span>Keep riding</span></button>',
        '<button class="ws-text-button ws-fresh-link" type="button" data-action="restart-request">Start a fresh pour</button>',
        '<div class="ws-restart-confirm" data-confirm="complete" hidden><p>This replaces the current pour and route.</p><div><button class="ws-small-primary" type="button" data-action="restart-confirm">Fresh concrete</button><button class="ws-text-button" type="button" data-action="restart-cancel">Keep this pour</button></div></div>',
      '</div>',
    '</section>',

    '<section class="ws-screen ws-error-screen" data-view="error" aria-labelledby="ws-error-title" hidden>',
      '<div class="ws-sheet ws-error-sheet"><p class="ws-eyebrow">WET SET</p><h2 id="ws-error-title">The pour<br>couldn’t open.</h2><p class="ws-error-message" data-ref="errorMessage">Something interrupted the game. Reload the page and try again.</p><button class="ws-primary" type="button" data-action="reload"><span>Try again</span></button></div>',
    '</section>',

    '<aside class="ws-controls-panel" id="ws-controls" aria-labelledby="ws-controls-title" hidden>',
      '<div class="ws-controls-heading"><h2 id="ws-controls-title">Feel your way.</h2><button type="button" data-action="controls-close" aria-label="Close controls">×</button></div>',
      '<p>Make a curve. Turn back across its raised shoulder. Release into the air.</p>',
      '<dl class="ws-control-list ws-desktop-control-list"><div><dt><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></dt><dd>Steer &amp; accelerate</dd></div><div><dt><kbd>SPACE</kbd></dt><dd>Hold to press · release to pop</dd></div><div><dt><kbd>SHIFT</kbd></dt><dd>Brake &amp; turn</dd></div><div><dt><kbd>R</kbd></dt><dd>Recover without erasing</dd></div><div><dt><kbd>P</kbd><span> / </span><kbd>ESC</kbd></dt><dd>Pause &amp; settings</dd></div><div><dt><kbd>M</kbd><span> / </span><kbd>F</kbd></dt><dd>Mute / fullscreen</dd></div></dl>',
      '<dl class="ws-control-list ws-touch-control-list"><div><dt>Left pad</dt><dd>Steer &amp; accelerate</dd></div><div><dt>PRESS</dt><dd>Hold to shape · release to pop</dd></div><div><dt>BRAKE</dt><dd>Slow down &amp; turn</dd></div><div><dt>Recover</dt><dd>Return without erasing</dd></div></dl>',
      '<p class="ws-controls-footnote">Flat concrete gives a small pop. Your banks give it height.</p>',
    '</aside>',
    '<div class="ws-toast" role="status" aria-live="polite" aria-atomic="true" hidden></div>'
  ].join('');

  const refs = {};
  root.querySelectorAll('[data-ref]').forEach(el => { refs[el.dataset.ref] = el; });
  const views = Array.from(root.querySelectorAll('[data-view]'));
  const hud = root.querySelector('.ws-hud');
  const controls = root.querySelector('.ws-controls-panel');
  const toastElement = root.querySelector('.ws-toast');
  const continueButton = root.querySelector('[data-action="continue"]');
  const inputs = Array.from(root.querySelectorAll('[data-setting]'));
  const setText = (element, text) => { if (element && element.textContent !== text) element.textContent = text; };

  function syncSettings(patch = {}) {
    if (settingsSynced && Object.keys(patch).every(key => settings[key] === patch[key])) return;
    settings = { ...settings, ...patch };
    ['volume', 'music', 'sfx'].forEach(key => { settings[key] = clamp(Number(settings[key])); });
    settings.muted = Boolean(settings.muted);
    settings.reducedMotion = Boolean(settings.reducedMotion);
    root.classList.toggle('ws-reduced-motion', settings.reducedMotion);
    inputs.forEach(input => {
      const key = input.dataset.setting;
      if (input.type === 'checkbox') input.checked = Boolean(settings[key]);
      else if (input.type === 'range') {
        const value = String(Math.round(settings[key] * 100));
        if (input.value !== value) input.value = value;
        input.style.setProperty('--range-fill', value + '%');
        const output = root.querySelector('[data-output="' + key + '"]');
        setText(output, value + '%');
        output?.setAttribute('aria-label', ({volume:'Volume',music:'Music',sfx:'Contact sound'}[key]) + ' ' + value + '%');
      } else if (input.tagName === 'SELECT') {
        const available = Array.from(input.options).some(o => o.value === settings[key]);
        if (available) input.value = settings[key];
      }
    });
    const soundButton = root.querySelector('[data-action="mute"]');
    soundButton.setAttribute('aria-pressed', String(settings.muted));
    soundButton.classList.toggle('is-muted', settings.muted);
    setText(refs.soundLabel, settings.muted ? 'Sound off' : 'Sound on');
    settingsSynced = true;
  }

  function setControls(open) {
    controlsOpen = Boolean(open);
    controls.hidden = !controlsOpen;
    root.querySelectorAll('[data-action="controls"]').forEach(button => button.setAttribute('aria-expanded', String(controlsOpen)));
  }

  function cancelRestart() {
    restartSource = null;
    root.querySelectorAll('[data-confirm]').forEach(el => { el.hidden = true; });
  }

  function requestRestart() {
    restartSource = screen === 'complete' ? 'complete' : 'paused';
    const confirm = root.querySelector('[data-confirm="' + restartSource + '"]');
    if (confirm) {
      confirm.hidden = false;
      confirm.scrollIntoView({ block: 'nearest', behavior: settings.reducedMotion ? 'instant' : 'smooth' });
    }
  }

  function invoke(name) {
    if (typeof handlers[name] === 'function') handlers[name]();
  }

  function onClick(event) {
    const button = event.target.closest('[data-action]');
    if (!button || !root.contains(button)) return;
    const action = button.dataset.action;
    if (action === 'controls') { setControls(!controlsOpen); return; }
    if (action === 'controls-close') { setControls(false); return; }
    if (action === 'restart-request') { requestRestart(); return; }
    if (action === 'restart-cancel') { cancelRestart(); return; }
    if (action === 'restart-confirm') {
      if (restartSource) { cancelRestart(); invoke('onRestart'); }
    } else if (action === 'mute') {
      const patch = { muted: !settings.muted };
      syncSettings(patch);
      handlers.onSettings?.(patch);
    } else if (action === 'reload') {
      window.location.reload();
    } else {
      const map = {
        start: 'onStart', continue: 'onContinue', resume: 'onResume',
        recover: 'onRecover', fullscreen: 'onFullscreen',
        'free-ride': 'onFreeRide', pause: 'onPause', 'visit-park': 'onVisitPark'
      };
      if (map[action]) invoke(map[action]);
    }
    // Pointer activation should return gameplay keys to the game. Keyboard
    // activation retains focus so every menu remains keyboard accessible.
    if (event.detail > 0 && ['start', 'continue', 'resume', 'recover', 'free-ride', 'restart-confirm', 'visit-park'].includes(action)) button.blur();
  }

  function onSetting(event) {
    const input = event.target.closest('[data-setting]');
    if (!input) return;
    const key = input.dataset.setting;
    const value = input.type === 'checkbox' ? input.checked : input.type === 'range' ? clamp(Number(input.value) / 100) : input.value;
    const patch = { [key]: value };
    syncSettings(patch);
    handlers.onSettings?.(patch);
  }

  root.addEventListener('click', onClick);
  root.addEventListener('input', onSetting);
  // Select and checkbox input events are supported by current browsers; no
  // duplicate change handler is attached, avoiding two updates per action.
  cleanup.push(() => root.removeEventListener('click', onClick), () => root.removeEventListener('input', onSetting));

  function setSaveAvailable(value) {
    saveAvailable = Boolean(value);
    continueButton.hidden = !saveAvailable;
  }

  function setArchiveAvailable(value) {
    archiveAvailable = Boolean(value);
    root.querySelectorAll('[data-archive]').forEach(button => { button.hidden = !archiveAvailable; });
  }

  function updateFinish(state, extraBest) {
    if (!state) return;
    const stats = state.stats || {};
    const elapsed = Number.isFinite(state.finishedAt) ? state.finishedAt : Number.isFinite(stats.elapsed) && stats.elapsed > 0 ? stats.elapsed : state.elapsed;
    setText(refs.finishTime, clock(elapsed, true));
    setText(refs.finishAir, Math.max(0, Number(stats.bestAir) || 0).toFixed(1));
    setText(refs.finishPressed, String(Math.round(Math.max(0, Number(stats.pressedDistance) || 0))));
    const best = extraBest || state.best;
    let bestTime = typeof best === 'number' ? best : best?.elapsed ?? best?.time ?? best?.bestTime;
    if (best?.stats && !Number.isFinite(bestTime)) bestTime = best.stats.elapsed;
    if (Number.isFinite(bestTime) && bestTime > 0) {
      refs.bestNote.hidden = false;
      setText(refs.bestNote, Math.abs(bestTime - elapsed) < 0.11 ? 'A personal best. Leave this one in the concrete.' : 'Best pour  ' + clock(bestTime, true));
    } else refs.bestNote.hidden = true;
  }

  function showScreen(name, extra = {}) {
    if (disposed) return;
    const allowed = ['title', 'playing', 'paused', 'complete', 'error'];
    screen = allowed.includes(name) ? name : 'playing';
    root.dataset.screen = screen;
    views.forEach(view => { view.hidden = view.dataset.view !== screen; });
    hud.hidden = screen !== 'playing' && screen !== 'complete';
    setControls(false);
    cancelRestart();
    if ('hasSave' in extra) setSaveAvailable(extra.hasSave);
    if ('hasArchive' in extra) setArchiveAvailable(extra.hasArchive);
    if ('visitingArchive' in extra) root.querySelectorAll('[data-current-pour]').forEach(button => { button.hidden = !extra.visitingArchive; });
    if (extra.settings) syncSettings(extra.settings);
    if (screen === 'complete') updateFinish(lastState, extra.best);
    if (screen === 'error') setText(refs.errorMessage, extra.message || 'Something interrupted the game. Reload the page and try again.');
    if (screen === 'paused' || screen === 'error') {
      const view = root.querySelector('[data-view="' + screen + '"]');
      const first = view?.querySelector('button');
      first?.focus({ preventScroll: true });
    }
  }

  function update(state, LEVEL) {
    if (disposed || !state) return;
    lastState = state;
    lastLevel = LEVEL || lastLevel;
    if (state.settings) syncSettings(state.settings);
    const challenges = lastLevel?.challenges || [];
    const count = challenges.length || 6;
    const stage = Math.max(0, Number(state.stage) || 0);
    const done = stage >= count;
    const challenge = challenges[Math.min(stage, count - 1)];
    setText(refs.routeIndex, done ? 'OPEN COURTYARD' : two(stage + 1) + ' / ' + two(count));
    setText(refs.routeTitle, done ? 'Free ride.' : challenge?.title || 'First cut');
    setText(refs.routeInstruction, done ? 'Your surface is set. Stay as long as you like.' : state.hint || challenge?.instruction || 'Press a curve. Ride back across its shoulder.');
    refs.routeProgress.style.width = (done ? 100 : (stage + 1) / count * 100) + '%';
    const wetness = clamp(Number(state.wetness));
    setText(refs.material, wetness < 0.025 ? 'SET CONCRETE' : wetness < 0.96 ? 'SETTING' : 'WET CONCRETE');
    refs.material.classList.toggle('is-set', wetness < 0.025);
    setText(refs.runClock, clock(state.elapsed ?? state.stats?.elapsed));
    const player = state.player || {};
    const speed = Math.max(0, Number(player.speed) || 0);
    setText(refs.speed, two(Math.round(speed)));
    const lift = clamp(Number(player.liftHint));
    setText(refs.contact, !player.grounded ? 'IN THE AIR' : player.pressing && lift > .35 ? 'RELEASE · BANK LIFT' : player.pressing ? wetness > 0.025 ? 'PRESSING' : 'PUMPING' : speed < 0.5 ? 'READY' : 'ROLLING');
    refs.pressure.style.transform = 'scaleX(' + lift + ')';
    const cue=refs.releaseCue,screenPoint=state.presentation?.riderScreen;
    cue.hidden=!(player.grounded&&player.pressing&&lift>.35&&screenPoint);
    if(!cue.hidden){cue.style.left=(screenPoint.x*100)+'%';cue.style.top=(screenPoint.y*100)+'%';}
    root.classList.toggle('ws-is-pressing', Boolean(player.pressing));
    root.classList.toggle('ws-is-airborne', !player.grounded);
    if (stage !== lastStage) {
      lastStage = stage;
      hud.classList.remove('ws-new-stage');
      // Restart only a decorative animation; no simulation side effects.
      void hud.offsetWidth;
      hud.classList.add('ws-new-stage');
      clearTimeout(stageTimer);
      stageTimer = setTimeout(() => { if (!disposed) hud.classList.remove('ws-new-stage'); }, 1100);
    }
    if (screen === 'complete') updateFinish(state);
  }

  function toast(text, seconds = 3) {
    if (disposed) return;
    clearTimeout(toastTimer);
    toastElement.textContent = String(text);
    toastElement.hidden = false;
    toastTimer = setTimeout(() => {
      if (!disposed) toastElement.hidden = true;
    }, clamp(Number(seconds), 0.5, 30) * 1000);
  }

  function dispose() {
    disposed = true;
    cleanup.forEach(fn => fn());
    clearTimeout(toastTimer);
    clearTimeout(stageTimer);
    root.replaceChildren();
    root.classList.remove('ws-ui', 'ws-reduced-motion', 'ws-is-pressing', 'ws-is-airborne');
    delete root.dataset.screen;
  }

  syncSettings();
  setSaveAvailable(false);
  setArchiveAvailable(false);
  return { update, showScreen, toast, setSaveAvailable, setArchiveAvailable, dispose };
}
