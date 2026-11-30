/* LOOSE END — PC preferences, controller input and stage checkpoints. */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const defaultBindings = Object.freeze({ up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD', dash: 'Space' });
  const actionNames = { up: 'Move up', left: 'Move left', down: 'Move down', right: 'Move right', dash: 'Dash' };
  const allowedBinding = code => /^(Key[A-Z]|Digit[0-9]|Space)$/.test(code) && code !== 'KeyP';
  const keyLabel = code => code === 'Space' ? 'Space' : code.replace(/^Key|^Digit/, '');
  const defaults = Object.freeze({ renderScale: 1, effectsIntensity: 1, screenShake: .65,
    cameraZoom: 1, showPerformance: false, reducedMotion: false, controllerDeadzone: .18, bindings: defaultBindings });
  const ranges = { renderScale: [.65, 1.5], effectsIntensity: [0, 1], screenShake: [0, 1], cameraZoom: [.8, 1.2], controllerDeadzone: [.05, .35] };
  function sanitizeSettings(value, prefersReduced = false) {
    const s = { ...defaults, bindings: { ...defaultBindings }, reducedMotion: !!prefersReduced };
    if (!value || typeof value !== 'object') return s;
    for (const [key, [lo, hi]] of Object.entries(ranges)) {
      if (typeof value[key] === 'number' && Number.isFinite(value[key])) s[key] = clamp(value[key], lo, hi);
    }
    for (const key of ['showPerformance', 'reducedMotion']) if (typeof value[key] === 'boolean') s[key] = value[key];
    const codes = Object.keys(defaultBindings).map(key => value.bindings?.[key]);
    if (codes.every(code => typeof code === 'string' && allowedBinding(code)) && new Set(codes).size === codes.length) {
      for (const key of Object.keys(defaultBindings)) s.bindings[key] = value.bindings[key];
    }
    return s;
  }
  function decodeCheckpoint(value) {
    if (!value || value.schema !== 1 || value.campaign !== 'after-hours' ||
        !Number.isInteger(value.roomIndex) || value.roomIndex < 0 || value.roomIndex > 5 ||
        !Number.isFinite(value.score) || value.score < 0 || value.score > 1e9 ||
        !Number.isFinite(value.hp) || value.hp <= 0 || value.hp > 4) return null;
    return { schema: 1, campaign: 'after-hours', roomIndex: value.roomIndex,
      score: Math.round(value.score), hp: clamp(value.hp, 1, 4),
      seed: Number.isInteger(value.seed) ? value.seed >>> 0 : 842,
      savedAt: typeof value.savedAt === 'string' ? value.savedAt : '' };
  }
  function stick(x, y, deadzone) {
    x = Number.isFinite(x) ? clamp(x, -1, 1) : 0;
    y = Number.isFinite(y) ? clamp(y, -1, 1) : 0;
    const length = Math.hypot(x, y);
    if (length <= deadzone) return { x: 0, y: 0 };
    const scale = clamp((length - deadzone) / (1 - deadzone), 0, 1) / length;
    return { x: x * scale, y: y * scale };
  }
  function decodePad(pad, deadzone = .18) {
    deadzone = Number.isFinite(deadzone) ? clamp(deadzone, .05, .35) : .18;
    const left = stick(pad?.axes?.[0], pad?.axes?.[1], deadzone);
    const right = stick(pad?.axes?.[2], pad?.axes?.[3], deadzone);
    const down = i => !!pad?.buttons?.[i]?.pressed || (pad?.buttons?.[i]?.value || 0) > .55;
    return { mx: left.x, my: left.y, ax: right.x, ay: right.y,
      dash: [0, 1, 4, 5].some(down), pause: down(9), confirm: down(0), back: down(1) || down(8),
      up: down(12) || left.y < -.6, down: down(13) || left.y > .6,
      left: down(14) || left.x < -.6, right: down(15) || left.x > .6 };
  }
  class Controls {
    constructor(callbacks) {
      this.callbacks = callbacks; this.previous = {}; this.lastPad = null; this.mode = 'keyboard';
      this.opened = false; this.resumeOnClose = false; this.restoreFocus = null; this.lastPerf = 0; this.captureAction = null;
      let stored = null;
      try { stored = JSON.parse(localStorage.getItem('loose-end-pc-settings-v1')); } catch {}
      this.settings = sanitizeSettings(stored, matchMedia('(prefers-reduced-motion: reduce)').matches);
      this.buildUI();
      window.addEventListener('gamepaddisconnected', event => {
        if (this.mode === 'gamepad' && event.gamepad.index === this.lastPad) {
          this.previous = {}; this.useKeyboard(); callbacks.pause();
        }
      });
    }
    buildUI() {
      const $ = id => document.getElementById(id);
      const button = document.createElement('button');
      button.id = 'pc-settings'; button.className = 'icon-button'; button.title = 'Graphics & controls';
      button.setAttribute('aria-label', 'Graphics and controls'); button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-expanded', 'false');
      button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 21h8m-4-5v5M7 9h4m-2-2v4m6-2h2"/></svg>';
      $('fullscreen').before(button); button.addEventListener('click', () => this.open());
      const pause = document.createElement('button'); pause.id = 'pause-pc'; pause.className = 'secondary-button';
      pause.textContent = 'Graphics & controls'; $('pause-audio').after(pause); pause.addEventListener('click', () => this.open());
      const resume = document.createElement('button'); resume.id = 'continue-run'; resume.className = 'secondary-button continue-run';
      resume.hidden = true; $('play').before(resume); resume.addEventListener('click', () => this.callbacks.continueRun());
      const panel = document.createElement('section'); panel.id = 'pc-panel'; panel.className = 'modal pc-modal'; panel.hidden = true;
      panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'pc-title');
      panel.innerHTML = `<div class="panel pc-panel"><p class="eyebrow">LOOSE END · PC</p><h2 id="pc-title">Graphics <em>& controls.</em></h2>
        <div class="pc-option"><label for="pc-renderScale">Render resolution <output id="pc-renderScale-value"></output></label><input id="pc-renderScale" type="range" min="65" max="150" step="5"><small>100% renders at your display’s native resolution.</small></div>
        <div class="pc-option"><label for="pc-effectsIntensity">Visual effects <output id="pc-effectsIntensity-value"></output></label><input id="pc-effectsIntensity" type="range" min="0" max="100" step="5"><small>Atmosphere and impact effects. Attack warnings stay visible.</small></div>
        <div class="pc-option"><label for="pc-screenShake">Screen shake <output id="pc-screenShake-value"></output></label><input id="pc-screenShake" type="range" min="0" max="100" step="5"></div>
        <div class="pc-option"><label for="pc-cameraZoom">Camera zoom <output id="pc-cameraZoom-value"></output></label><input id="pc-cameraZoom" type="range" min="80" max="120" step="5"><small>Lower values show more of the arena.</small></div>
        <div class="pc-checks"><label><input id="pc-reducedMotion" type="checkbox"> Reduced motion</label><label><input id="pc-showPerformance" type="checkbox"> Frame rate</label></div>
        <details class="pc-bindings"><summary>Customize controls</summary><p>Select an action, then press a key. Esc cancels.</p>
          <div class="pc-binding-grid">${Object.entries(actionNames).map(([key,name])=>`<label>${name}<button type="button" id="pc-bind-${key}" data-bind="${key}"></button></label>`).join('')}</div>
          <p id="pc-binding-status" class="pc-binding-status" role="status" aria-live="polite"></p>
          <small>Arrow keys always move. Shift also dashes. Esc or P pauses.</small>
          <div class="pc-option pc-deadzone"><label for="pc-controllerDeadzone">Stick deadzone <output id="pc-controllerDeadzone-value"></output></label><input id="pc-controllerDeadzone" type="range" min="5" max="35" step="1"><small>Raise this if a resting stick causes movement or aim.</small></div>
          <button id="pc-controls-reset" type="button" class="text-button">Restore control defaults</button>
        </details>
        <dl class="pc-controls-list"><div><dt>Keyboard & mouse</dt><dd>WASD / arrows move · Mouse swings · Space / Shift dashes · Esc pauses</dd></div><div><dt>Controller</dt><dd>Left stick moves · Right stick swings · A / B / shoulders dash · Start pauses</dd></div></dl>
        <p class="pc-save-note">Your adventure saves at each stage. Continue returns to the start of that stage.</p>
        <button id="pc-done" class="primary-button">Done</button></div>`;
      $('game').append(panel); this.panel = panel;
      const perf = document.createElement('output'); perf.id = 'pc-performance'; perf.className = 'pc-performance'; perf.hidden = true;
      perf.setAttribute('aria-label', 'Frame rate'); $('game').append(perf); this.performance = perf;
      for (const key of Object.keys(ranges)) $('pc-' + key).addEventListener('input', event => {
        this.settings[key] = Number(event.target.value) / 100; this.commit();
      });
      for (const key of ['reducedMotion', 'showPerformance']) $('pc-' + key).addEventListener('change', event => {
        this.settings[key] = event.target.checked; this.commit();
      });
      $('pc-done').addEventListener('click', () => this.close());
      for (const button of panel.querySelectorAll('[data-bind]')) button.addEventListener('click', () => {
        this.captureAction = button.dataset.bind; $('pc-binding-status').textContent = 'Press a key for ' + actionNames[this.captureAction].toLowerCase() + '.'; this.sync();
      });
      $('pc-controls-reset').addEventListener('click', () => {
        this.captureAction = null; this.settings.bindings = { ...defaultBindings }; this.settings.controllerDeadzone = .18;
        $('pc-binding-status').textContent = 'Control defaults restored.'; this.commit();
      });
      for (const parent of [document.querySelector('.menu-card'), $('footer')]) {
        const help = document.createElement('div'); help.className = parent.id === 'footer' ? 'controller-help' : 'howto controller-help';
        help.innerHTML = '<span><b>LEFT STICK</b> move</span><span><b>RIGHT STICK</b> swing</span><span><b>A / B / LB / RB</b> dash</span>';
        parent.append(help);
      }
      this.sync();
    }
    sync() {
      for (const key of Object.keys(ranges)) {
        const value = Math.round(this.settings[key] * 100);
        document.getElementById('pc-' + key).value = value;
        document.getElementById('pc-' + key + '-value').value = value + '%';
      }
      for (const key of ['reducedMotion', 'showPerformance']) document.getElementById('pc-' + key).checked = this.settings[key];
      this.performance.hidden = !this.settings.showPerformance;
      document.body.classList.toggle('pc-reduced-motion', this.settings.reducedMotion);
      for (const [key,name] of Object.entries(actionNames)) {
        const button = document.getElementById('pc-bind-' + key);
        button.textContent = this.captureAction === key ? 'Press a key…' : keyLabel(this.settings.bindings[key]);
        button.classList.toggle('listening', this.captureAction === key);
        button.setAttribute('aria-label', name + ': ' + button.textContent);
      }
      this.updateBindingHelp();
    }
    movementLabel() { return ['up','left','down','right'].map(key => keyLabel(this.settings.bindings[key])).join(''); }
    dashLabel() { return keyLabel(this.settings.bindings.dash); }
    updateBindingHelp() {
      const move = this.movementLabel(), dash = this.dashLabel();
      for (const selector of ['.menu-card .desktop-help', '.game-footer .desktop-help']) {
        const row = document.querySelector(selector), bold = row?.querySelectorAll('b');
        if (bold?.length >= 3) { bold[0].textContent = move + (row.closest('footer') ? ' / ARROWS' : ''); bold[2].textContent = dash.toUpperCase(); }
      }
      const pause = document.querySelector('#pause-panel p.desktop-help');
      if (pause) pause.textContent = move + ' or arrows move you. The mouse moves the weight. ' + dash + ' or Shift dashes in your movement direction.';
      const help = document.querySelector('.pc-controls-list dd');
      if (help) help.textContent = move + ' / arrows move · Mouse swings · ' + dash + ' / Shift dashes · Esc / P pauses';
      document.getElementById('world').setAttribute('aria-label', 'Pleasure park. ' + move + ' or arrow keys move you. The mouse controls your wrecking weight without clicking. ' + dash + ' or Shift dashes. Break targets and defeat the guardians to open the exit.');
    }
    commit() {
      this.settings = sanitizeSettings(this.settings); this.sync();
      try { localStorage.setItem('loose-end-pc-settings-v1', JSON.stringify(this.settings)); } catch {}
      this.callbacks.settingsChanged({ ...this.settings });
    }
    open() {
      if (this.opened || !document.getElementById('audio-panel').hidden) return;
      this.restoreFocus = document.activeElement; this.resumeOnClose = this.callbacks.scene() === 'play';
      if (this.resumeOnClose) this.callbacks.pause();
      this.opened = true; this.panel.hidden = false;
      document.getElementById('pc-settings').setAttribute('aria-expanded', 'true');
      this.panel.querySelector('.pc-panel').scrollTop = 0;
      document.getElementById('pc-renderScale').focus({ preventScroll: true });
    }
    close() {
      if (!this.opened) return;
      this.opened = false; this.panel.hidden = true;
      this.captureAction = null; this.sync();
      document.getElementById('pc-settings').setAttribute('aria-expanded', 'false');
      if (this.resumeOnClose && !document.hidden) this.callbacks.resume();
      else this.restoreFocus?.focus({ preventScroll: true });
      this.resumeOnClose = false;
    }
    keydown(event) {
      if (!this.opened) return false;
      if (this.captureAction) {
        event.preventDefault();
        const status = document.getElementById('pc-binding-status');
        if (event.code === 'Escape') { this.captureAction = null; status.textContent = 'Binding unchanged.'; this.sync(); return true; }
        if (event.repeat) return true;
        if (!allowedBinding(event.code) || event.ctrlKey || event.altKey || event.metaKey) {
          status.textContent = 'That key is reserved. Use a letter, number, or Space; P pauses the game.'; return true;
        }
        const duplicate = Object.keys(defaultBindings).find(key => key !== this.captureAction && this.settings.bindings[key] === event.code);
        if (duplicate) { status.textContent = keyLabel(event.code) + ' is already assigned to ' + actionNames[duplicate].toLowerCase() + '.'; return true; }
        const action = this.captureAction; this.settings.bindings = { ...this.settings.bindings, [action]: event.code }; this.captureAction = null;
        status.textContent = actionNames[action] + ' set to ' + keyLabel(event.code) + '.'; this.commit(); return true;
      }
      if (event.code === 'Escape') { event.preventDefault(); this.close(); }
      if (event.code === 'Tab') {
        const controls = [...this.panel.querySelectorAll('input,button,summary')].filter(element=>element.getClientRects().length), first = controls[0], last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      return true;
    }
    useKeyboard() { this.mode = 'keyboard'; document.body.classList.remove('using-gamepad'); }
    poll() {
      let pads;
      try { pads = navigator.getGamepads?.() || []; } catch { return null; }
      const valid = [...pads].filter(p => p?.connected && p.axes.length >= 4);
      let chosen = valid.find(p => p.index === this.lastPad) || valid[0];
      for (const pad of valid) {
        const d = decodePad(pad, this.settings.controllerDeadzone);
        if (Math.hypot(d.mx, d.my, d.ax, d.ay) > .03 || d.dash || d.pause || d.up || d.down) chosen = pad;
      }
      if (!chosen) { this.previous = {}; return null; }
      if (this.lastPad !== chosen.index) this.previous = {};
      this.lastPad = chosen.index;
      const values = decodePad(chosen, this.settings.controllerDeadzone), result = { ...values, connected: true };
      for (const key of ['dash', 'pause', 'confirm', 'back', 'up', 'down', 'left', 'right']) result[key] = values[key] && !this.previous[key];
      this.previous = values;
      result.active = Math.hypot(values.mx, values.my, values.ax, values.ay) > .02 || result.dash || result.pause || result.confirm || result.up || result.down;
      if (result.active) { this.mode = 'gamepad'; document.body.classList.add('using-gamepad'); }
      return result;
    }
    navigate(pad) {
      const panels = ['pc-panel', 'audio-panel', 'encounter-panel', 'result-panel', 'pause-panel', 'menu'];
      const scope = panels.map(id => document.getElementById(id)).find(element => element && !element.hidden);
      if (!scope) return;
      const controls = [...scope.querySelectorAll('button,input,summary')].filter(element => !element.disabled && !element.hidden && element.getClientRects().length);
      if (!controls.length) return;
      const current = controls.indexOf(document.activeElement);
      if (pad.up || pad.down) {
        const next = current < 0 ? 0 : (current + (pad.down ? 1 : -1) + controls.length) % controls.length;
        controls[next].focus({ preventScroll: false });
      }
      const focused = controls.includes(document.activeElement) ? document.activeElement : controls[0];
      if ((pad.left || pad.right) && focused.type === 'range') {
        const step = Number(focused.step) || 1;
        focused.value = clamp(Number(focused.value) + (pad.right ? step : -step), Number(focused.min), Number(focused.max));
        focused.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (pad.confirm) focused.click();
    }
    refreshCheckpoint(checkpoint) {
      const button = document.getElementById('continue-run'); button.hidden = !checkpoint;
      button.textContent = checkpoint ? 'Continue · Stage ' + (checkpoint.roomIndex + 1) + ' / 6' : 'Continue';
      button.title = 'Resume from the start of your saved stage';
    }
    updatePerformance(now, frameMs) {
      if (!this.settings.showPerformance || now - this.lastPerf < 250) return;
      this.lastPerf = now;
      this.performance.textContent = Math.round(1000 / Math.max(1, frameMs)) + ' FPS · ' + frameMs.toFixed(1) + ' ms';
    }
  }
  const api = { Controls, defaults, defaultBindings, sanitizeSettings, decodeCheckpoint, decodePad };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LooseEndPC = api;
})(typeof window === 'undefined' ? globalThis : window);
