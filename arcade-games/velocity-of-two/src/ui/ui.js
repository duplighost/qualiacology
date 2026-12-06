import { STAGES } from '../content/stages.js';
import { UPGRADE_DEFS } from '../core/progression.js';

function byId(id) {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing required UI element #${id}`);
  return element;
}

function formatScore(score) {
  return Math.max(0, Math.round(Number(score) || 0)).toLocaleString('en-US', {
    minimumIntegerDigits: 6,
    useGrouping: false,
  });
}

function formatTime(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function gradeFor(snapshot) {
  const score = snapshot.score || 0;
  const damage = snapshot.stats?.damageTaken || 0;
  const bosses = snapshot.stats?.bossesDefeated || 0;
  const precision = snapshot.stats?.shots ? (snapshot.stats.hits || 0) / snapshot.stats.shots : 0;
  const value = score + bosses * 2000 + (snapshot.secrets || 0) * 750 + precision * 3500 - damage * 850;
  if (value >= 35000) return 'S';
  if (value >= 25000) return 'A';
  if (value >= 15500) return 'B';
  if (value >= 8000) return 'C';
  return 'D';
}

export function createUI(callbacks = {}) {
  const app = byId('app');
  const screens = {
    title: byId('title-screen'),
    upgrade: byId('upgrade-screen'),
    paused: byId('pause-screen'),
    dead: byId('dead-screen'),
    ending: byId('ending-screen'),
    complete: byId('complete-screen'),
  };
  const hud = byId('hud');
  const mobileControls = byId('mobile-controls');
  const stageCard = byId('stage-card');
  const announcement = byId('announcement');
  const damageVignette = byId('damage-vignette');
  const upgradeCards = byId('upgrade-cards');
  const elements = {
    stageNumber: byId('stage-number'),
    stageName: byId('stage-name'),
    score: byId('score-value'),
    health: byId('health-pips'),
    combo: byId('combo-value'),
    echoFill: byId('echo-energy-fill'),
    echoStatus: byId('echo-status'),
    routeFill: byId('route-progress-fill'),
    routeLabel: byId('route-progress-label'),
    bossHud: byId('boss-hud'),
    bossName: byId('boss-name'),
    bossFill: byId('boss-health-fill'),
    bossPhase: byId('boss-phase'),
  };

  let healthSignature = '';
  let stageCardTimer = null;
  let announceTimer = null;
  let damageTimer = null;
  let lastMode = 'title';

  function setMode(mode, { coarse = matchMedia('(pointer: coarse)').matches } = {}) {
    lastMode = mode;
    app.dataset.gameMode = mode;
    for (const [name, screen] of Object.entries(screens)) {
      screen.classList.toggle('is-hidden', name !== mode);
    }
    const inRun = !['title', 'complete'].includes(mode);
    hud.classList.toggle('is-hidden', !inRun);
    mobileControls.classList.toggle('is-hidden', !(coarse && mode === 'playing'));
    if (['paused', 'upgrade', 'dead', 'ending', 'complete'].includes(mode)) {
      clearTimeout(stageCardTimer);
      stageCard.classList.add('is-hidden');
    }
    if (['paused', 'ending', 'complete'].includes(mode)) {
      clearTimeout(announceTimer);
      announcement.classList.add('is-hidden');
    }
  }

  function showStage(stageIndex) {
    const stage = STAGES[stageIndex] || STAGES[0];
    byId('stage-card-index').textContent = `ROUTE ${String(stageIndex + 1).padStart(2, '0')} / ${String(STAGES.length).padStart(2, '0')}`;
    byId('stage-card-title').textContent = stage.title;
    byId('stage-card-subtitle').textContent = stage.subtitle;
    stageCard.classList.remove('is-hidden');
    stageCard.style.animation = 'none';
    void stageCard.offsetWidth;
    stageCard.style.animation = '';
    clearTimeout(stageCardTimer);
    stageCardTimer = setTimeout(() => stageCard.classList.add('is-hidden'), 2700);
  }

  function showUpgrade(choiceIds = []) {
    upgradeCards.replaceChildren(...choiceIds.map((id, index) => {
      const definition = UPGRADE_DEFS[id];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'upgrade-card';
      button.dataset.index = String(index + 1).padStart(2, '0');
      button.dataset.upgrade = id;
      const name = document.createElement('strong');
      name.textContent = definition?.name || id.toUpperCase();
      const description = document.createElement('span');
      description.textContent = definition?.description || 'Change the route.';
      button.append(name, description);
      button.addEventListener('click', () => callbacks.onUpgrade?.(id), { once: true });
      return button;
    }));
    setMode('upgrade');
  }

  function announce(message, kind = 'normal') {
    if (!message) return;
    announcement.textContent = message;
    announcement.dataset.kind = kind;
    announcement.classList.remove('is-hidden');
    announcement.style.animation = 'none';
    void announcement.offsetWidth;
    announcement.style.animation = '';
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => announcement.classList.add('is-hidden'), 1450);
  }

  function damageFlash() {
    damageVignette.classList.add('hit');
    clearTimeout(damageTimer);
    damageTimer = setTimeout(() => damageVignette.classList.remove('hit'), 90);
  }

  function renderHealth(player) {
    const signature = `${player.health}/${player.maxHealth}`;
    if (signature === healthSignature) return;
    healthSignature = signature;
    elements.health.replaceChildren(...Array.from({ length: player.maxHealth }, (_, index) => {
      const pip = document.createElement('span');
      pip.className = `health-pip${index >= player.health ? ' empty' : ''}`;
      return pip;
    }));
  }

  function update(snapshot) {
    const stage = STAGES[snapshot.stageIndex] || STAGES[0];
    app.dataset.stage = String(snapshot.stageIndex);
    elements.stageNumber.textContent = `ROUTE ${String(snapshot.stageIndex + 1).padStart(2, '0')}`;
    elements.stageName.textContent = stage.title;
    elements.score.textContent = formatScore(snapshot.score);
    renderHealth(snapshot.player);
    elements.combo.textContent = `×${Number(snapshot.combo || 1).toFixed(2)}`;
    elements.combo.classList.toggle('hot', snapshot.combo >= 3);

    const echo = snapshot.player.echo;
    const energyRatio = Math.max(0, Math.min(1, echo.energy / Math.max(1, echo.maxEnergy)));
    elements.echoFill.style.width = `${energyRatio * 100}%`;
    elements.echoStatus.textContent = echo.active
      ? `SPLIT ${Math.max(0, echo.maxDuration - echo.timer).toFixed(1)}S`
      : echo.cooldown > 0
        ? `RETURN ${echo.cooldown.toFixed(1)}S`
        : echo.energy < 20
          ? 'CHARGING'
          : 'READY';

    const routeRatio = snapshot.boss
      ? 1
      : Math.max(0, Math.min(1, snapshot.stageTime / Math.max(.001, snapshot.stageDuration)));
    elements.routeFill.style.width = `${routeRatio * 100}%`;
    elements.routeLabel.textContent = `${Math.round(routeRatio * 100)}%`;

    if (snapshot.boss) {
      elements.bossHud.classList.remove('is-hidden');
      elements.bossName.textContent = snapshot.boss.name || stage.bossName;
      elements.bossFill.style.width = `${Math.max(0, snapshot.boss.hp / Math.max(1, snapshot.boss.maxHp)) * 100}%`;
      elements.bossPhase.textContent = `PHASE ${['I', 'II', 'III'][Math.max(0, (snapshot.boss.phase || 1) - 1)]}`;
    } else {
      elements.bossHud.classList.add('is-hidden');
    }
  }

  function showComplete(snapshot) {
    byId('result-score').textContent = Math.round(snapshot.score || 0).toLocaleString('en-US');
    byId('result-cuts').textContent = String(snapshot.stats?.cuts || 0);
    byId('result-near-misses').textContent = String(snapshot.stats?.nearMisses || 0);
    byId('result-secrets').textContent = String(snapshot.secrets || 0);
    byId('result-time').textContent = formatTime(snapshot.totalTime);
    byId('result-grade').textContent = gradeFor(snapshot);
    setMode('complete');
  }

  function applySettings(settings) {
    byId('music-volume').value = String(settings.musicVolume);
    byId('effects-volume').value = String(settings.effectsVolume);
    byId('reduced-shake').checked = settings.reducedShake;
    byId('reduced-flash').checked = settings.reducedFlash;
    byId('quality-select').value = settings.quality;
    app.dataset.reducedFlash = String(settings.reducedFlash);
  }

  const settingIds = ['music-volume', 'effects-volume', 'reduced-shake', 'reduced-flash', 'quality-select'];
  for (const id of settingIds) {
    const element = byId(id);
    element.addEventListener('input', () => callbacks.onSettings?.({
      musicVolume: Number(byId('music-volume').value),
      effectsVolume: Number(byId('effects-volume').value),
      reducedShake: byId('reduced-shake').checked,
      reducedFlash: byId('reduced-flash').checked,
      quality: byId('quality-select').value,
    }));
  }

  byId('start-button').addEventListener('click', () => callbacks.onStart?.());
  byId('resume-button').addEventListener('click', () => callbacks.onResume?.());
  byId('restart-button').addEventListener('click', () => callbacks.onRestart?.());
  byId('replay-button').addEventListener('click', () => callbacks.onReplay?.());

  return {
    setMode,
    showStage,
    showUpgrade,
    showComplete,
    announce,
    damageFlash,
    update,
    applySettings,
    get mode() { return lastMode; },
  };
}
