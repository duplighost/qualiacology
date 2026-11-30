/* LOOSE END — input, sound, scenes and a small DOM interface. */
(() => {
  'use strict';
  const VERSION = '6.0.0-pc';
  const $ = id => document.getElementById(id);
  const canvas = $('world');
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const coarse = () => matchMedia('(pointer: coarse)').matches;
  const qaEnabled = new URLSearchParams(location.search).has('qa');
  const CHECKPOINT_KEY = 'loose-end-afterhours-checkpoint-v1';
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
  const savedSettings = read('loose-end-settings-v1', {});
  const defaults = { muted: false, musicVolume: .48, effectsVolume: .82, ambienceVolume: .34 };
  const settings = { ...defaults, muted: savedSettings?.muted === true };
  for (const key of ['musicVolume', 'effectsVolume', 'ambienceVolume']) {
    const value = savedSettings?.[key];
    if (typeof value === 'number' && Number.isFinite(value)) settings[key] = clamp(value, 0, 1);
  }
  let scene = 'menu', practice = false, encounter = null, match, renderer, lastTime = 0, accumulator = 0, frames = 0;
  let frameAverage = 16.7, renderAverage = 0, lastHUD = 0, lastSnapshot = 0;
  let demoTime = 0, bannerUntil = 0, hintUntil = 0, dashQueued = false;
  let pendingGuardianBanner = null;
  let graphicsReady = false, graphicsProgress = 0, graphicsPreparationMS = 0;
  let gameAudio, audioPanelReturnFocus, audioPanelResume = false;
  let pcControls, pcSettings = { ...LooseEndPC.defaults }, padInput = null, qaInput = null, qaDriver = null, qaFrozen = false, capture = null;
  let bindings = { ...LooseEndPC.defaultBindings };
  const movementKeys = new Set();
  function refreshBindings() {
    bindings = { ...pcSettings.bindings }; movementKeys.clear();
    for (const key of [bindings.up, bindings.left, bindings.down, bindings.right, 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) movementKeys.add(key);
  }
  const diagnostics = { errors: [], events: [] };
  const keys = new Set(), pointer = { x: 0, y: 0, seen: false };
  const touches = { move: null, aim: null };
  const input = { mx: 0, my: 0, target: null, dash: false, view: null };

  function reportError(error, where = 'runtime') {
    const text = error?.stack || error?.message || String(error);
    diagnostics.errors.push({ where, text, at: new Date().toISOString() });
    if (diagnostics.errors.length > 20) diagnostics.errors.shift();
    console.error('Loose End ' + where + ' error:', error);
  }
  function readCheckpoint() { return LooseEndPC.decodeCheckpoint(read(CHECKPOINT_KEY, null)); }
  function checkpointAtStage() {
    if (practice || encounter !== null || !match || match.state.phase === 'won') return;
    const s = match.state;
    const checkpoint = { schema: 1, campaign: 'after-hours', roomIndex: s.roomIndex,
      score: match._roomStartScore || 0, hp: s.player.hp, seed: match._seed >>> 0, savedAt: new Date().toISOString() };
    save(CHECKPOINT_KEY, checkpoint); pcControls?.refreshCheckpoint(checkpoint);
  }
  function continueGame() {
    if (!graphicsReady) return false;
    const checkpoint = readCheckpoint();
    if (!checkpoint) { pcControls?.refreshCheckpoint(null); return false; }
    startGame(false, null, checkpoint); return true;
  }
  function configurePC(value) {
    const graphicsChanged = ['renderScale','effectsIntensity','screenShake','cameraZoom','reducedMotion'].some(key => pcSettings[key] !== value[key]);
    pcSettings = { ...value }; refreshBindings(); refreshInputHint();
    if (renderer && graphicsChanged) { renderer.configure?.(pcSettings); resize(); }
  }
  async function prepareGraphics() {
    const status = document.createElement('div'); status.id = 'pc-preparing';
    status.innerHTML = '<div class="pc-preparing-row"><span role="status" aria-live="polite">Preparing the park…</span><span class="pc-preparing-percent" aria-hidden="true">0%</span></div><progress max="1" value="0" aria-label="Preparing the park"></progress>';
    $('continue-run').before(status); $('menu').setAttribute('aria-busy', 'true');
    const buttons = ['play','practice','encounters','continue-run'].map($);
    for (const button of buttons) button.disabled = true;
    const started = performance.now();
    const progress = value => {
      const fraction = typeof value === 'number' ? value : (value?.completed ?? value?.done ?? 0) / Math.max(1, value?.total || 1);
      if (!Number.isFinite(fraction)) return;
      graphicsProgress = Math.max(graphicsProgress, clamp(fraction, 0, 1));
      status.querySelector('progress').value = graphicsProgress;
      status.querySelector('.pc-preparing-percent').textContent = Math.floor(graphicsProgress * 100) + '%';
    };
    try {
      await renderer.prepareAssets(progress);
      graphicsPreparationMS = performance.now() - started; graphicsReady = true; graphicsProgress = 1;
      status.hidden = true; $('menu').setAttribute('aria-busy', 'false');
      for (const button of buttons) button.disabled = false;
    } catch (error) {
      graphicsPreparationMS = performance.now() - started;
      status.querySelector('[role="status"]').textContent = 'Preparation failed. Reload to try again.';
      $('menu').setAttribute('aria-busy', 'false'); reportError(error, 'graphics preparation'); $('error-message').hidden = false;
    }
  }

  function unlockAudio() { gameAudio?.unlock(); }
  function syncAudio() {
    if (gameAudio && match) gameAudio.update(match.state, { scene, view: input.view, now: performance.now() });
  }
  function setMuted(value, interact = true) {
    settings.muted = !!value; save('loose-end-settings-v1', settings);
    $('sound').setAttribute('aria-pressed', String(settings.muted));
    $('sound').setAttribute('aria-label', settings.muted ? 'Unmute sound' : 'Mute sound');
    $('sound').title = settings.muted ? 'Sound off' : 'Sound on';
    $('audio-mute').checked = settings.muted;
    gameAudio?.setSettings(settings);
    if (!settings.muted && interact) unlockAudio();
    syncAudio();
  }
  function refreshAudioControls() {
    for (const channel of ['music', 'effects', 'ambience']) {
      const value = Math.round(settings[channel + 'Volume'] * 100);
      $('audio-' + channel).value = String(value);
      $('audio-' + channel + '-value').value = value + '%';
    }
    $('audio-mute').checked = settings.muted;
  }
  function openAudioPanel() {
    audioPanelReturnFocus = document.activeElement;
    audioPanelResume = scene === 'play';
    if (audioPanelResume) pauseGame();
    unlockAudio(); refreshAudioControls();
    $('audio-panel').hidden = false;
    $('audio-settings').setAttribute('aria-expanded', 'true');
    $('audio-music').focus({ preventScroll: true });
  }
  function closeAudioPanel() {
    $('audio-panel').hidden = true;
    $('audio-settings').setAttribute('aria-expanded', 'false');
    if (audioPanelResume && scene === 'pause') resumeGame();
    else audioPanelReturnFocus?.focus({ preventScroll: true });
    audioPanelResume = false;
  }
  function clearInputs() {
    keys.clear(); touches.move = null; touches.aim = null; pointer.seen = false;
    input.mx = input.my = 0; input.target = null; input.dash = false; dashQueued = false;
    qaInput = null; qaDriver = null;
  }
  function banner(kicker, title, note = '', duration = 1.5) {
    $('banner-kicker').textContent = kicker; $('banner-title').textContent = title;
    $('banner-note').textContent = note; $('room-banner').classList.add('show');
    bannerUntil = performance.now() + duration * 1000;
  }
  function deferGuardianBanner() {
    const s = match.state;
    if (pendingGuardianBanner?.player === s.player && pendingGuardianBanner.roomIndex === s.roomIndex) return;
    pendingGuardianBanner = { player: s.player, roomIndex: s.roomIndex, at: s.time + .55 };
    $('room-banner').classList.remove('show');
  }
  function updateGuardianBanner() {
    if (!pendingGuardianBanner) return;
    const s = match.state, pending = pendingGuardianBanner;
    if ((scene !== 'play' && scene !== 'pause') || s.player !== pending.player || s.roomIndex !== pending.roomIndex) { pendingGuardianBanner = null; return; }
    if (scene === 'play' && s.time >= pending.at) {
      pendingGuardianBanner = null;
      banner('GUARDIAN DOWN', 'WAY CLEAR', 'Take the open exit.', 1.4);
    }
  }
  function roomBanner() {
    const s = match.state;
    banner(practice ? 'FREE SMASH' : encounter !== null ? 'ENCOUNTER PRACTICE' : (s.roomType === 'boss' ? 'GUARDIAN' : 'STAGE') + ' ' + String(s.roomIndex + 1).padStart(2, '0') + ' / ' + String(s.roomCount || 6).padStart(2, '0'),
      s.roomName, s.roomSubtitle || 'Break enough targets to open the exit.', 1.45);
  }
  function inputHint() {
    return pcControls?.mode === 'gamepad'
      ? 'Left stick moves. Sweep the right stick to swing. A, B, or a shoulder button dodges.'
      : coarse() ? 'Left thumb moves. Sweep your right thumb to smash the marked targets.'
      : 'Sweep the weight through targets. ' + (pcControls?.movementLabel() || 'WASD') + ' moves you. ' + (pcControls?.dashLabel() || 'Space') + ' dodges.';
  }
  function refreshInputHint() { if (!$('hint').hidden && $('hint').textContent !== inputHint()) $('hint').textContent = inputHint(); }
  function onEvent(event) {
    if (scene !== 'play') return;
    renderer?.onEvent?.(event, match.state);
    if (qaEnabled) { diagnostics.events.push({ ...event, at: match.state.time }); if (diagnostics.events.length > 150) diagnostics.events.shift(); }
    if (event.type === 'room') { pendingGuardianBanner = null; syncAudio(); checkpointAtStage(); }
    gameAudio?.event(event, match.state);
    const power = clamp(event.power ?? .6, 0, 1);
    if (event.type === 'break') {
      if (match.state.destroyed >= 2) $('hint').hidden = true;
      if (coarse() && power > .7 && navigator.vibrate) navigator.vibrate(10);
    } else if (event.type === 'boss-break') {
      deferGuardianBanner();
    } else if (event.type === 'hurt') {
      if (!pcSettings.reducedMotion && pcSettings.effectsIntensity > 0) {
        $('game').classList.remove('damage-flash');
        void $('game').offsetWidth; $('game').classList.add('damage-flash');
      }
      if (coarse() && navigator.vibrate) navigator.vibrate(25);
    } else if (event.type === 'exit') {
      if (match.state.roomType === 'boss') deferGuardianBanner();
      else banner('WAY CLEAR', 'EXIT OPEN', 'Walk through the open archway.', 1.2);
    } else if (event.type === 'room') roomBanner();
    else if (event.type === 'win' || event.type === 'dead') showResult(event.type === 'win');
  }
  function showGameUI(visible) {
    for (const id of ['hud','footer','room-heading','pause']) $(id).hidden = !visible;
    $('touch-dash').hidden = !visible || !coarse();
    if (!visible) $('boss-hud').hidden = true;
    document.body.classList.toggle('playing', visible);
  }
  function startGame(free = false, chosenEncounter = null, checkpoint = null) {
    if (!graphicsReady) return false;
    pendingGuardianBanner = null; unlockAudio(); practice = free; encounter = chosenEncounter; clearInputs(); scene = 'starting';
    match = new WreckPhysics.Match({ onEvent, practice, encounter, ...(checkpoint ? {seed: checkpoint.seed} : {}) });
    if (checkpoint) { match.state.score = checkpoint.score; match.loadRoom(checkpoint.roomIndex, checkpoint.hp); }
    scene = 'play'; match.start();
    $('menu').hidden = true; $('encounter-panel').hidden = true; $('pause-panel').hidden = true; $('result-panel').hidden = true;
    $('combo').hidden = true; showGameUI(true);
    $('hint').textContent = inputHint();
    $('hint').hidden = match.state.roomType === 'boss'; hintUntil = performance.now() + 6500;
    accumulator = 0; lastTime = performance.now();
    roomBanner(); syncAudio(); updateHUD(); canvas.focus({ preventScroll: true });
  }
  function pauseGame() {
    if (scene !== 'play') return;
    scene = 'pause'; clearInputs(); $('pause-panel').hidden = false;
    $('room-banner').classList.remove('show'); $('hint').hidden = true;
    syncAudio(); $('resume').focus({ preventScroll: true }); updateHUD();
  }
  function resumeGame() {
    if (scene !== 'pause') return;
    unlockAudio(); clearInputs(); scene = 'play'; $('pause-panel').hidden = true;
    accumulator = 0; lastTime = performance.now(); canvas.focus({ preventScroll: true }); syncAudio(); updateHUD();
  }
  function retryRoom() {
    pendingGuardianBanner = null; unlockAudio(); clearInputs(); scene = 'starting';
    match.retry(); scene = 'play'; match.start();
    $('pause-panel').hidden = true; $('result-panel').hidden = true; $('combo').hidden = true;
    showGameUI(true); accumulator = 0; lastTime = performance.now(); roomBanner();
    canvas.focus({ preventScroll: true }); syncAudio(); updateHUD();
  }
  function showResult(won) {
    pendingGuardianBanner = null; scene = 'over'; clearInputs(); $('result-panel').hidden = false;
    $('room-banner').classList.remove('show'); $('hint').hidden = true; $('combo').hidden = true;
    $('touch-dash').hidden = true;
    const s = match.state;
    $('result-kicker').textContent = won ? (encounter !== null ? 'GUARDIAN DEFEATED' : 'AFTER HOURS · COMPLETE') : 'ONE MORE SWING';
    $('result-title').innerHTML = won ? (encounter !== null ? 'Well<br><em>swung.</em>' : 'Some<br><em>night.</em>') : 'Down.<br><em>Not done.</em>';
    $('result-copy').textContent = won ? (encounter !== null ? s.roomName + ' defeated. Try another guardian or take on the whole park.' : 'Six stages. Three guardians. A spectacularly rearranged pleasure park.') : 'Retry this stage with full health. Your progress through the park is kept.';
    $('final-score').textContent = Math.round(s.score).toLocaleString();
    $('final-room').textContent = (s.roomIndex + 1) + ' / ' + (s.roomCount || 6);
    $('retry').textContent = won ? (encounter !== null ? 'Fight again' : 'One more night') : 'Try this stage again';
    $('retry').dataset.won = String(won);
    const best = Math.max(Number(read('loose-end-afterhours-best-v1', 0)) || 0, s.score);
    if (encounter === null) save('loose-end-afterhours-best-v1', best); updateRecord();
    if (won && !practice && encounter === null) {
      try { localStorage.removeItem(CHECKPOINT_KEY); } catch {}
      pcControls?.refreshCheckpoint(null);
    }
    syncAudio(); $('retry').focus({ preventScroll: true }); updateHUD();
  }
  function updateRecord() {
    const best = Number(read('loose-end-afterhours-best-v1', 0)) || 0;
    $('record').hidden = !best; $('record').textContent = 'BEST NIGHT  ' + Math.round(best).toLocaleString();
  }
  function makeDemo() {
    pendingGuardianBanner = null;
    match = new WreckPhysics.Match({ onEvent, practice: true, seed: 842 });
    match.start(); demoTime = 0;
  }
  function toMenu() {
    clearInputs(); scene = 'menu'; showGameUI(false);
    $('menu').hidden = false; $('encounter-panel').hidden = true; $('pause-panel').hidden = true; $('result-panel').hidden = true;
    $('room-banner').classList.remove('show'); $('combo').hidden = true; $('hint').hidden = true;
    practice = false; encounter = null; makeDemo(); syncAudio(); updateRecord();
    const checkpoint = readCheckpoint(); pcControls?.refreshCheckpoint(checkpoint);
    (checkpoint ? $('continue-run') : $('play')).focus({ preventScroll: true });
  }
  function updateHUD() {
    if (!match || !renderer) return;
    const s = match.state, p = s.player;
    $('room-number').textContent = practice ? 'FREE SMASH' : encounter !== null ? 'ENCOUNTER PRACTICE' : 'STAGE ' + String(s.roomIndex + 1).padStart(2, '0') + ' / ' + String(s.roomCount || 6).padStart(2, '0');
    document.body.dataset.theme = s.theme || 'garden';
    $('room-name').textContent = s.roomName;
    $('score').textContent = Math.round(s.score).toLocaleString();
    $('break-count').textContent = Math.min(s.destroyed, s.required) + ' / ' + s.required;
    const threats = s.enemies.filter(e => !e.destroyed).length;
    $('enemy-count').textContent = String(threats);
    $('enemy-status').hidden = practice || s.roomType === 'boss' || s.exit.open;
    $('break-fill').style.width = clamp(s.destroyed / Math.max(1, s.required), 0, 1) * 100 + '%';
    $('objective').textContent = s.exit.open ? 'EXIT OPEN' : s.roomType === 'boss' ? 'GUARDIAN' : 'BREAK TARGETS';
    document.querySelector('.progress').hidden = s.roomType === 'boss' && !s.exit.open;
    document.querySelector('.progress').classList.toggle('open', s.exit.open);
    $('exit-status').textContent = s.exit.open ? 'THROUGH THE OPEN ARCHWAY' : s.roomType === 'boss' ? 'WATCH. DODGE. SWING.' : threats > 0 ? 'CLEAR THE THREATS' : 'BREAK YOUR WAY THROUGH';
    const boss = s.boss;
    $('boss-hud').hidden = !boss || boss.destroyed || scene !== 'play';
    if (boss && !boss.destroyed) {
      $('boss-name').textContent = boss.name;
      $('boss-hp').textContent = Math.ceil(boss.hp) + ' / ' + boss.maxHp;
      $('boss-fill').style.width = clamp(boss.hp / boss.maxHp, 0, 1) * 100 + '%';
      const danger = ['windup','warning','aim','charge-warning','charge','sweep','sweep-windup','pulse-windup','pulse','volley','slam-warning','slam','double-windup','double-charge'].includes(boss.phase);
      $('boss-hud').classList.toggle('exposed', !!boss.vulnerable);
      $('boss-hud').classList.toggle('danger', danger);
      $('boss-phase').textContent = boss.displayPhase || (danger ? (['charge','sweep'].includes(boss.phase) ? 'DODGE NOW' : 'WATCH THE WINDUP') : boss.vulnerable ? 'OPEN TO STRIKE' : 'ARMORED');
      $('boss-hint').textContent = boss.hint || 'Watch for an opening.';
      const parts = boss.parts || [];
      $('boss-parts').textContent = parts.length ? parts.filter(part => part.destroyed).length + ' / ' + parts.length + ' JOINTS BROKEN' : boss.kind === 'bathmaster' && boss.vulnerable ? boss.openCharges + ' / 2 SHUTTERS OPEN' : boss.stage === 2 ? 'PHASE II' : '';
    }
    const health = Math.ceil(p.hp);
    const healthKey = (practice ? 'free' : health) + ':' + p.maxHp;
    if ($('health-pips').dataset.value !== healthKey) {
      $('health-pips').dataset.value = healthKey;
      $('health-pips').innerHTML = Array.from({ length: p.maxHp }, (_, i) => '<i class="health-pip' + (i >= health && !practice ? ' empty' : '') + '"></i>').join('');
      document.querySelector('.health').setAttribute('aria-label', practice ? 'Free smash: no damage' : 'Health ' + health + ' of ' + p.maxHp);
    }
    const ready = p.dashCooldown <= .01;
    $('dash-ready').textContent = practice ? 'NO DAMAGE' : ready ? 'DASH READY' : 'DASH ' + Math.max(0, p.dashCooldown).toFixed(1) + 's';
    $('dash-ready').classList.toggle('cooling', !ready); $('touch-dash').classList.toggle('cooling', !ready);
    const combo = s.combo || 0, comboTime = s.comboTimer || 0;
    $('combo').hidden = scene !== 'play' || combo < 2 || comboTime <= 0;
    $('combo-number').textContent = combo + '×';
    $('combo-label').textContent = combo >= 8 ? 'BEAUTIFUL DAMAGE' : combo >= 4 ? 'FULL SWING' : 'KEEP BREAKING';
    $('combo-fill').style.transform = 'scaleX(' + clamp(comboTime / (s.comboDuration || 3), 0, 1) + ')';
  }
  function inspectState() {
    if (!match || !renderer) return { version: VERSION, scene };
    const s = match.state, p = s.player;
    const pos = renderer.worldToScreen(p.x, p.y), head = renderer.worldToScreen(p.headX, p.headY);
    const nodes = p.rope.nodes, anchor = nodes[0];
    const center = renderer.worldToScreen(s.exit.x + s.exit.w / 2, s.exit.y + s.exit.h / 2);
    const number = x => Math.round((Number(x) || 0) * 10) / 10;
    return {
      version: VERSION, scene, phase: s.phase, time: number(s.time), frameMS:number(frameAverage),renderMS:number(renderAverage),roomIndex: s.roomIndex,
      roomName: s.roomName, roomType: s.roomType, theme: s.theme, roomCount: s.roomCount, encounter, destroyed: s.destroyed, required: s.required, score: s.score, combo: s.combo,
      player: { x: number(p.x), y: number(p.y), hp: p.hp, screenX: number(pos.x), screenY: number(pos.y), headX: number(p.headX), headY: number(p.headY), headScreenX: number(head.x), headScreenY: number(head.y), dashCooldown: number(p.dashCooldown) },
      rope: { length: p.rope.length, nodes: nodes.length, span: number(Math.hypot(p.headX - anchor.x, p.headY - anchor.y)) },
      exit: { ...s.exit, screenX: number(center.x), screenY: number(center.y) },
      objects: s.objects.filter(o => !o.destroyed).map(o => { const q = renderer.worldToScreen(o.x, o.y); return { id: o.id, kind: o.kind, x: number(o.x), y: number(o.y), hp: number(o.hp), required: o.required, screenX: number(q.x), screenY: number(q.y) }; }),
      enemies: s.enemies.filter(e => e.hp > 0).map(e => ({ id: e.id, x: number(e.x), y: number(e.y), hp: number(e.hp), phase: e.phase, kind:e.archetype, r:e.r, angle:number(e.angle), telegraph:e.telegraph, screen:renderer.worldToScreen(e.x,e.y) })),
      boss: s.boss ? {kind:s.boss.kind,name:s.boss.name,x:number(s.boss.x),y:number(s.boss.y),r:s.boss.r,hp:s.boss.hp,maxHp:s.boss.maxHp,phase:s.boss.phase,phaseTimer:number(s.boss.phaseTimer),displayPhase:s.boss.displayPhase,stage:s.boss.stage,openCharges:s.boss.openCharges,telegraph:s.boss.telegraph,pulse:s.boss.pulse,angle:number(s.boss.angle),vulnerable:s.boss.vulnerable,destroyed:s.boss.destroyed,hint:s.boss.hint,screen:renderer.worldToScreen(s.boss.x,s.boss.y),parts:(s.boss.parts||[]).map(part=>({id:part.id,x:number(part.x),y:number(part.y),hp:part.hp,maxHp:part.maxHp,destroyed:part.destroyed,screen:renderer.worldToScreen(part.x,part.y)}))} : null,
      projectiles:(s.projectiles||[]).map(q=>({x:number(q.x),y:number(q.y),r:q.r,kind:q.kind,reflectable:q.reflectable,reflected:q.reflected,screen:renderer.worldToScreen(q.x,q.y)})),
      hazards:(s.hazards||[]).map(h=>({id:h.id,x:h.x,y:h.y,r:h.r,phase:h.phase,timer:number(h.timer),disabled:h.disabled})),
      art: renderer.assets ? [...renderer.assets].filter(([,value])=>value.ready).map(([key])=>key) : [],
      combat:s.combat,view:input.view,audio:gameAudio?.inspect() || null,
      settings:{...pcSettings},controller:pcControls?.mode || 'keyboard',
      canvas:{width:canvas.width,height:canvas.height,cssWidth:innerWidth,cssHeight:innerHeight},
      input: { mx: input.mx, my: input.my, target: input.target }, touches: { move: !!touches.move, aim: !!touches.aim }
    };
  }
  function gatherInput() {
    const viewA = renderer.screenToWorld(0, 0);
    const viewB = renderer.screenToWorld(innerWidth, innerHeight);
    input.view = { left: Math.min(viewA.x, viewB.x), right: Math.max(viewA.x, viewB.x),
      top: Math.min(viewA.y, viewB.y), bottom: Math.max(viewA.y, viewB.y) };
    input.mx = (keys.has(bindings.right) || keys.has('ArrowRight') ? 1 : 0) - (keys.has(bindings.left) || keys.has('ArrowLeft') ? 1 : 0);
    input.my = (keys.has(bindings.down) || keys.has('ArrowDown') ? 1 : 0) - (keys.has(bindings.up) || keys.has('ArrowUp') ? 1 : 0);
    if (!input.mx && !input.my && padInput && pcControls.mode === 'gamepad') { input.mx = padInput.mx; input.my = padInput.my; }
    if (touches.move) {
      const t = touches.move, dx = t.x - t.ox, dy = t.y - t.oy, distance = Math.hypot(dx, dy);
      if (distance > 5) {
        const strength = clamp((distance - 5) / 49, 0, 1);
        input.mx = dx / distance * strength; input.my = dy / distance * strength;
      }
    }
    const length = Math.hypot(input.mx, input.my);
    if (length > 1) { input.mx /= length; input.my /= length; }
    const movement = renderer.screenVectorToWorld(input.mx, input.my);
    input.mx = movement.x; input.my = movement.y; input.target = null;
    if (touches.aim) {
      const t = touches.aim, dx = t.x - t.ox, dy = t.y - t.oy, distance = Math.hypot(dx, dy);
      if (distance > 4) {
        const direction = renderer.screenVectorToWorld(dx / distance, dy / distance);
        const reach = match.state.player.rope.length + 25;
        const amount = clamp(distance / 75, .15, 1);
        input.target = { x: match.state.player.x + direction.x * reach * amount, y: match.state.player.y + direction.y * reach * amount };
      }
    } else if (padInput && pcControls.mode === 'gamepad' && Math.hypot(padInput.ax, padInput.ay) > .01) {
      const direction = renderer.screenVectorToWorld(padInput.ax, padInput.ay);
      const p = match.state.player, reach = p.rope.length + 25;
      input.target = { x: p.x + direction.x * reach, y: p.y + direction.y * reach };
    } else if (pointer.seen && pcControls.mode !== 'gamepad') input.target = renderer.screenToWorld(pointer.x, pointer.y);
    input.dash = dashQueued;
    if (qaInput) {
      input.mx = clamp(Number(qaInput.mx) || 0, -1, 1); input.my = clamp(Number(qaInput.my) || 0, -1, 1);
      input.target = qaInput.target || null; input.dash = !!qaInput.dash || dashQueued;
    }
  }
  function pollController() {
    padInput = pcControls.poll();
    if (!padInput) return;
    if (padInput.active) { pointer.seen = false; refreshInputHint(); }
    if (padInput.pause) {
      unlockAudio();
      if (pcControls.opened) pcControls.close();
      else if (!$('audio-panel').hidden) closeAudioPanel();
      else if (scene === 'play') pauseGame();
      else if (scene === 'pause') resumeGame();
      else if (scene === 'menu') { if (!continueGame()) startGame(false); }
      return;
    }
    if (scene === 'play') { if (padInput.dash) { dashQueued = true; unlockAudio(); } return; }
    if (padInput.back) {
      if (pcControls.opened) pcControls.close();
      else if (!$('audio-panel').hidden) closeAudioPanel();
      else if (scene === 'pause') resumeGame();
      else if (scene === 'select') { scene = 'menu'; $('encounter-panel').hidden = true; $('encounters').focus(); }
      else if (scene === 'over') toMenu();
      return;
    }
    if (padInput.confirm) unlockAudio();
    pcControls.navigate(padInput);
  }
  function animateDemo(dt) {
    demoTime += dt;
    if (demoTime > 22 || match.state.phase === 'won' || match.state.phase === 'dead') makeDemo();
    const p = match.state.player;
    const destinationX = 850 + Math.sin(demoTime * .46) * 320;
    const destinationY = 500 + Math.sin(demoTime * .7) * 250;
    match.update(dt, { mx: clamp((destinationX - p.x) / 160, -1, 1), my: clamp((destinationY - p.y) / 160, -1, 1),
      target: { x: p.x + Math.cos(demoTime * 3.7) * 235, y: p.y + Math.sin(demoTime * 3.7) * 235 }, dash: false });
  }
  function tick(now) {
    try {
      const elapsed = Math.max(0, now - lastTime);
      if (elapsed < 500) frameAverage += (elapsed - frameAverage) * .05;
      const dt = clamp(elapsed / 1000, 0, .065); lastTime = now;
      pollController();
      if (scene === 'play' && !qaFrozen) {
        gatherInput(); accumulator += dt;
        for (let step = 0; accumulator >= 1 / 120 && step < 9; step++) {
          if (qaDriver) {
            const controls = qaDriver(match.state, 1 / 120) || {};
            input.mx = clamp(Number(controls.mx) || 0, -1, 1); input.my = clamp(Number(controls.my) || 0, -1, 1);
            input.target = controls.target || null; input.dash = !!controls.dash;
          }
          renderer.captureTransforms?.(match.state);
          match.update(1 / 120, input); accumulator -= 1 / 120;
          input.dash = false; dashQueued = false; if (qaInput) qaInput.dash = false;
          if (scene !== 'play') { accumulator = 0; break; }
        }
      } else if (!qaFrozen && (scene === 'menu' || scene === 'select')) animateDemo(dt);
      updateGuardianBanner();
      const renderStart = performance.now();
      renderer.render(match.state, { ...input, touches, pointer: pointer.seen ? pointer : null, scene,
        reducedMotion: pcSettings.reducedMotion, settings: pcSettings, effectsIntensity: pcSettings.effectsIntensity,
        screenShake: pcSettings.screenShake, cameraZoom: pcSettings.cameraZoom,
        interpolation: scene === 'play' && !qaFrozen ? accumulator * 120 : 1 });
      const renderMS = performance.now() - renderStart;
      renderAverage += (renderMS - renderAverage) * .05;
      if (capture && capture.frames.length < 18000) { capture.frames.push(elapsed); capture.render.push(renderMS); }
      syncAudio();
      frames++;
      if (now - lastHUD >= 1000 / 30) { updateHUD(); lastHUD = now; }
      if (qaEnabled && now - lastSnapshot >= 250) { canvas.dataset.state = JSON.stringify(inspectState()); lastSnapshot = now; }
      pcControls.updatePerformance(now, frameAverage);
      if (now > bannerUntil) $('room-banner').classList.remove('show');
      if (now > hintUntil) $('hint').hidden = true;
      requestAnimationFrame(tick);
    } catch (error) { reportError(error); clearInputs(); $('error-message').hidden = false; }
  }

  canvas.addEventListener('pointerdown', event => {
    if (scene !== 'play') return;
    unlockAudio(); canvas.focus({ preventScroll: true });
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      pointer.seen = false; event.preventDefault();
      const role = event.clientX < innerWidth / 2 ? 'move' : 'aim';
      if (!touches[role]) {
        touches[role] = { id: event.pointerId, ox: event.clientX, oy: event.clientY, x: event.clientX, y: event.clientY };
        canvas.setPointerCapture(event.pointerId);
      }
    } else { pcControls.useKeyboard(); pointer.x = event.clientX; pointer.y = event.clientY; pointer.seen = true; }
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      for (const role of ['move','aim']) {
        const t = touches[role];
        if (t && t.id === event.pointerId) { t.x = event.clientX; t.y = event.clientY; event.preventDefault(); }
      }
    } else if (scene === 'play') { pcControls.useKeyboard(); refreshInputHint(); pointer.x = event.clientX; pointer.y = event.clientY; pointer.seen = true; }
  });
  function releaseTouch(event) { for (const role of ['move','aim']) if (touches[role]?.id === event.pointerId) touches[role] = null; }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name, releaseTouch);
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  $('touch-dash').addEventListener('pointerdown', event => {
    event.preventDefault(); if (scene === 'play') { dashQueued = true; unlockAudio(); }
  });
  document.addEventListener('keydown', event => {
    pcControls?.useKeyboard();
    if (scene === 'play') refreshInputHint();
    if (pcControls?.keydown(event)) return;
    if (!$('audio-panel').hidden) {
      if (event.code === 'Escape') { event.preventDefault(); closeAudioPanel(); }
      if (event.code === 'Tab') {
        const controls = [...$('audio-panel').querySelectorAll('input, button')];
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      return;
    }
    if (event.code === 'Escape' || event.code === 'KeyP') {
      if (scene === 'play' || scene === 'pause' || scene === 'select') event.preventDefault();
      if (!event.repeat) { if (scene === 'play') pauseGame(); else if (scene === 'pause') resumeGame(); else if (scene === 'select') { scene = 'menu'; $('encounter-panel').hidden = true; $('encounters').focus(); } }
      return;
    }
    if (scene === 'over' && event.code === 'KeyR' && !event.repeat) { event.preventDefault(); if (match.state.phase === 'won') startGame(false, encounter); else retryRoom(); return; }
    if (scene !== 'play') return;
    if (movementKeys.has(event.code)) { event.preventDefault(); keys.add(event.code); unlockAudio(); }
    if ([bindings.dash,'ShiftLeft','ShiftRight'].includes(event.code)) { event.preventDefault(); if (!event.repeat) dashQueued = true; unlockAudio(); }
  });
  document.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => {
    if (pcControls) pcControls.resumeOnClose = false; audioPanelResume = false;
    if (scene === 'play') pauseGame(); else clearInputs();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (scene === 'play') pauseGame(); else clearInputs(); if (pcControls) pcControls.resumeOnClose = false; audioPanelResume = false; }
    accumulator = 0; lastTime = performance.now(); syncAudio();
  });
  $('play').addEventListener('click', () => startGame(false));
  $('practice').addEventListener('click', () => startGame(true));
  $('encounters').addEventListener('click', () => { scene = 'select'; $('encounter-panel').hidden = false; document.querySelector('.encounter-button').focus(); });
  $('encounter-back').addEventListener('click', () => { scene = 'menu'; $('encounter-panel').hidden = true; $('encounters').focus(); });
  for (const button of document.querySelectorAll('.encounter-button')) button.addEventListener('click', () => startGame(false, Number(button.dataset.encounter)));
  $('pause').addEventListener('click', pauseGame); $('resume').addEventListener('click', resumeGame);
  $('restart').addEventListener('click', retryRoom); $('quit').addEventListener('click', toMenu);
  $('home').addEventListener('click', () => { if (scene === 'play') pauseGame(); else if (scene === 'pause') resumeGame(); else if (scene === 'over') toMenu(); });
  $('retry').addEventListener('click', () => { if ($('retry').dataset.won === 'true') startGame(false, encounter); else retryRoom(); });
  $('result-menu').addEventListener('click', toMenu);
  $('sound').addEventListener('click', () => setMuted(!settings.muted));
  $('audio-settings').addEventListener('click', openAudioPanel);
  $('pause-audio').addEventListener('click', openAudioPanel);
  $('audio-done').addEventListener('click', closeAudioPanel);
  $('audio-mute').addEventListener('change', event => setMuted(event.target.checked));
  $('audio-preview').addEventListener('click', () => { unlockAudio(); gameAudio?.ui('preview'); });
  for (const channel of ['music', 'effects', 'ambience']) {
    $('audio-' + channel).addEventListener('input', event => {
      const value = clamp(Number(event.target.value) || 0, 0, 100);
      settings[channel + 'Volume'] = value / 100;
      $('audio-' + channel + '-value').value = value + '%';
      save('loose-end-settings-v1', settings); gameAudio?.setSettings(settings);
    });
  }
  $('fullscreen').addEventListener('click', async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else if ($('game').requestFullscreen) await $('game').requestFullscreen(); } catch {}
  });
  document.addEventListener('fullscreenchange', () => $('fullscreen').setAttribute('aria-label', document.fullscreenElement ? 'Exit full screen' : 'Enter full screen'));
  function resize() { renderer.resize(innerWidth, innerHeight); }
  window.addEventListener('error', event => { if (event.error) reportError(event.error, 'uncaught'); });
  window.addEventListener('unhandledrejection', event => reportError(event.reason, 'promise'));
  try {
    pcControls = new LooseEndPC.Controls({ scene: () => scene, pause: pauseGame, resume: resumeGame,
      continueRun: continueGame, settingsChanged: configurePC });
    pcSettings = { ...pcControls.settings };
    refreshBindings();
    gameAudio = new WreckAudio(settings);
    renderer = new WreckRenderer(canvas); renderer.configure?.(pcSettings); makeDemo(); resize();
    setMuted(settings.muted, false); refreshAudioControls(); updateRecord();
    pcControls.refreshCheckpoint(readCheckpoint());
    window.addEventListener('resize', () => { clearInputs(); resize(); });
    lastTime = performance.now(); requestAnimationFrame(tick);
    const qa = qaEnabled ? Object.freeze({
      inspect: inspectState,
      get match() { return match; },
      get state() { return match.state; },
      get renderer() { return renderer; },
      get errors() { return diagnostics.errors.slice(); },
      get events() { return diagnostics.events.slice(); },
      start: startGame, pause: pauseGame, resume: resumeGame, menu: toMenu, continue: continueGame,
      room(index, options = {}) {
        if (!graphicsReady) throw new Error('Graphics preparation has not finished.');
        if (!Number.isInteger(index) || index < 0 || index > 5) throw new RangeError('Stage index must be 0 through 5.');
        startGame(!!options.practice, null);
        match.state.score = Number.isFinite(options.score) ? Math.max(0, options.score) : 0;
        match.loadRoom(index, clamp(options.hp || 4, 1, 4)); match.start();
        $('hint').hidden = match.state.roomType === 'boss';
        renderer.cameraNeedsSnap = true; accumulator = 0; clearInputs(); updateHUD(); return inspectState();
      },
      pose(x, y) {
        if (!Number.isFinite(x) || !Number.isFinite(y)) throw new TypeError('Position must be finite.');
        const p = match.state.player, dx = x - p.x, dy = y - p.y;
        for (const node of p.rope.nodes) { node.x += dx; node.oldX += dx; node.y += dy; node.oldY += dy; node.vx = node.vy = 0; }
        p.x = x; p.y = y; p.vx = p.vy = p.headVX = p.headVY = 0;
        p.handX += dx; p.handY += dy; p.headX += dx; p.headY += dy; p.prevHeadX = p.headX; p.prevHeadY = p.headY;
        renderer.cameraNeedsSnap = true; return inspectState();
      },
      invulnerable(seconds = 10000) { match.state.player.invulnerable = Math.max(0, Number(seconds) || 0); },
      input(value) { qaInput = value ? { ...value, target: value.target ? { ...value.target } : null } : null; },
      drive(controller) { if (controller !== null && typeof controller !== 'function') throw new TypeError('Controller must be a function or null.'); qaDriver = controller; },
      freeze(value = true) { qaFrozen = !!value; accumulator = 0; },
      step(seconds = 1 / 120, controls = {}) {
        const count = Math.ceil(clamp(Number(seconds) || 0, 0, 15) * 120);
        for (let n = 0; n < count && scene === 'play'; n++) {
          renderer.captureTransforms?.(match.state);
          match.update(1 / 120, { ...controls, dash: n === 0 && !!controls.dash });
        }
        updateGuardianBanner(); updateHUD(); return inspectState();
      },
      settings(value) { pcControls.settings = LooseEndPC.sanitizeSettings({ ...pcSettings, ...value }); pcControls.commit(); return { ...pcSettings }; },
      checkpoint: readCheckpoint,
      beginCapture() { capture = { startedAt: performance.now(), frames: [], render: [] }; },
      endCapture() { const result = capture; capture = null; return result ? { ...result, endedAt: performance.now(), state: inspectState(), errors: diagnostics.errors.slice() } : null; },
      assetsReady() { return graphicsReady && [...renderer.assets.values()].every(asset => asset.ready || asset.failed); },
      preparation() { return { ready: graphicsReady, progress: graphicsProgress, durationMS: graphicsPreparationMS }; }
    }) : undefined;
    window.looseEnd = Object.freeze({ getState: () => JSON.parse(JSON.stringify(inspectState())), version: VERSION,
      ...(qa ? { qa } : {}),
      ...(new URLSearchParams(location.search).has('audioQA') ? {
        createAudioCaptureStream: () => gameAudio.createCaptureStream(),
        releaseAudioCaptureStream: () => gameAudio.releaseCaptureStream()
      } : {})
    });
    prepareGraphics();
  } catch (error) { reportError(error, 'startup'); $('error-message').hidden = false; }
})();
