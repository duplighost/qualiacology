import { STAGES } from '../content/stages.js';

function midiToFrequency(note) {
  return 440 * 2 ** ((note - 69) / 12);
}

function createNoopAudio() {
  return {
    start: async () => false,
    setSettings() {},
    handleEvents() {},
    setStage() {},
    setPaused() {},
    resetRun() {},
    getStats: () => ({ lastEventId: 0, stageIndex: 0, started: false }),
    dispose() {},
    get started() { return false; },
  };
}

export function createAudio(initialSettings = {}) {
  const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AudioContextClass) return createNoopAudio();

  let settings = {
    musicVolume: 0.62,
    effectsVolume: 0.82,
    ...initialSettings,
  };
  let context = null;
  let master = null;
  let musicGain = null;
  let effectsGain = null;
  let compressor = null;
  let timer = null;
  let stageIndex = 0;
  let beat = 0;
  let lastEventId = 0;
  let paused = false;
  let disposed = false;

  function ensureGraph() {
    if (context || disposed) return;
    context = new AudioContextClass();
    master = context.createGain();
    musicGain = context.createGain();
    effectsGain = context.createGain();
    compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 18;
    compressor.ratio.value = 5;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.16;
    musicGain.connect(master);
    effectsGain.connect(master);
    master.connect(compressor);
    compressor.connect(context.destination);
    applyVolumes();
  }

  function applyVolumes() {
    if (!context) return;
    const now = context.currentTime;
    musicGain.gain.cancelScheduledValues(now);
    effectsGain.gain.cancelScheduledValues(now);
    master.gain.cancelScheduledValues(now);
    musicGain.gain.setTargetAtTime(paused ? 0.0001 : Math.max(0.0001, settings.musicVolume), now, 0.035);
    effectsGain.gain.setTargetAtTime(paused ? 0.12 : Math.max(0.0001, settings.effectsVolume), now, 0.025);
    master.gain.setTargetAtTime(0.72, now, 0.02);
  }

  function tone({ frequency, duration = 0.08, gain = 0.08, type = 'sine', destination = effectsGain, detune = 0, attack = 0.006, release = 0.08 }) {
    if (!context || paused || disposed) return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(Math.max(20, frequency), now);
    oscillator.detune.setValueAtTime(detune, now);
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain), now + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration + release);
    oscillator.connect(envelope);
    envelope.connect(destination);
    oscillator.start(now);
    oscillator.stop(now + duration + release + 0.02);
  }

  function noiseBurst(duration = 0.06, gain = 0.06, highpass = 450, destination = effectsGain) {
    if (!context || paused || disposed) return;
    const sampleCount = Math.ceil(context.sampleRate * duration);
    const buffer = context.createBuffer(1, sampleCount, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < sampleCount; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / sampleCount);
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    filter.type = 'highpass';
    filter.frequency.value = highpass;
    envelope.gain.value = gain;
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(destination);
    source.start();
  }

  function musicTick() {
    if (!context || paused || disposed || context.state !== 'running') return;
    const stage = STAGES[stageIndex] || STAGES[0];
    const scale = stage.music.scale;
    const root = stage.music.root;
    const step = beat % 16;
    const note = root + scale[(beat * 3 + stageIndex) % scale.length] + (step >= 8 ? 12 : 0);
    if (step % 2 === 0) {
      tone({
        frequency: midiToFrequency(note),
        duration: 0.07,
        gain: 0.025 + stageIndex * 0.003,
        type: stageIndex === 1 ? 'square' : stageIndex === 3 ? 'sine' : 'triangle',
        destination: musicGain,
        release: 0.11,
      });
    }
    if (step % 4 === 0) {
      tone({
        frequency: midiToFrequency(root - 12 + (step === 12 ? 7 : 0)),
        duration: 0.11,
        gain: 0.035,
        type: 'sine',
        destination: musicGain,
        release: 0.18,
      });
    }
    if (step === 6 || step === 14) noiseBurst(0.025, 0.018, 2200, musicGain);
    beat += 1;
  }

  function restartClock() {
    if (timer) clearInterval(timer);
    const stage = STAGES[stageIndex] || STAGES[0];
    const interval = Math.max(54, 60000 / stage.music.tempo / 4);
    timer = setInterval(musicTick, interval);
  }

  async function start() {
    ensureGraph();
    if (!context) return false;
    if (context.state !== 'running') await context.resume();
    restartClock();
    return true;
  }

  function setStage(nextStage) {
    const normalized = Math.max(0, Math.min(STAGES.length - 1, Number(nextStage) | 0));
    if (normalized === stageIndex) return;
    stageIndex = normalized;
    beat = 0;
    if (context) restartClock();
  }

  function eventSound(event) {
    switch (event.type) {
      case 'shot':
        tone({ frequency: 520, duration: 0.025, gain: 0.035, type: 'square', detune: -120, release: 0.035 });
        break;
      case 'enemy-hit':
      case 'boss-hit':
        tone({ frequency: event.type === 'boss-hit' ? 150 : 240, duration: 0.025, gain: 0.045, type: 'sawtooth', release: 0.035 });
        break;
      case 'enemy-destroyed':
        tone({ frequency: 640, duration: 0.045, gain: 0.055, type: 'triangle', release: 0.1 });
        tone({ frequency: 910, duration: 0.035, gain: 0.03, type: 'sine', release: 0.13 });
        noiseBurst(0.055, 0.035, 900);
        break;
      case 'echo-start':
        tone({ frequency: 280, duration: 0.12, gain: 0.07, type: 'sine', release: 0.16 });
        tone({ frequency: 420, duration: 0.12, gain: 0.04, type: 'triangle', detune: 7, release: 0.16 });
        break;
      case 'echo-resolve':
        tone({ frequency: 760, duration: 0.045, gain: 0.075, type: 'sawtooth', release: 0.11 });
        tone({ frequency: 380, duration: 0.11, gain: 0.055, type: 'sine', release: 0.16 });
        noiseBurst(0.04, 0.045, 1700);
        break;
      case 'projectile-cut':
        tone({ frequency: 980, duration: 0.04, gain: 0.045, type: 'square', release: 0.07 });
        break;
      case 'near-miss':
        tone({ frequency: 1120, duration: 0.025, gain: 0.032, type: 'sine', release: 0.05 });
        break;
      case 'player-hit':
        tone({ frequency: 92, duration: 0.16, gain: 0.1, type: 'sawtooth', release: 0.2 });
        noiseBurst(0.12, 0.09, 180);
        break;
      case 'boss-enter':
        tone({ frequency: 52, duration: 0.38, gain: 0.1, type: 'sawtooth', release: 0.45 });
        tone({ frequency: 78, duration: 0.34, gain: 0.06, type: 'sine', release: 0.5 });
        break;
      case 'boss-phase':
        tone({ frequency: 120 + event.phase * 55, duration: 0.18, gain: 0.08, type: 'square', release: 0.22 });
        break;
      case 'boss-defeated':
        [0, 4, 7, 12].forEach((offset, index) => {
          setTimeout(() => tone({ frequency: midiToFrequency(48 + offset), duration: 0.2, gain: 0.07, type: 'triangle', release: 0.35 }), index * 80);
        });
        break;
      case 'secret':
        [0, 7, 12].forEach((offset, index) => {
          setTimeout(() => tone({ frequency: midiToFrequency(72 + offset), duration: 0.08, gain: 0.05, type: 'sine', release: 0.14 }), index * 55);
        });
        break;
      case 'upgrade-applied':
        [0, 3, 7, 12].forEach((offset, index) => {
          setTimeout(() => tone({ frequency: midiToFrequency(60 + offset), duration: 0.1, gain: 0.06, type: 'triangle', release: 0.2 }), index * 65);
        });
        break;
      case 'ending-resolve':
        [0, 5, 9, 12, 17].forEach((offset, index) => {
          setTimeout(() => tone({ frequency: midiToFrequency(55 + offset), duration: 0.22, gain: 0.07, type: 'sine', release: 0.55 }), index * 120);
        });
        break;
      default:
        break;
    }
  }

  function handleEvents(events = [], nextStageIndex = stageIndex) {
    setStage(nextStageIndex);
    if (!context || disposed) return;
    for (const event of events) {
      if (event.id <= lastEventId) continue;
      lastEventId = Math.max(lastEventId, event.id);
      eventSound(event);
    }
  }

  function setSettings(nextSettings = {}) {
    settings = { ...settings, ...nextSettings };
    applyVolumes();
  }

  function setPaused(value) {
    paused = Boolean(value);
    applyVolumes();
  }

  function resetRun() {
    lastEventId = 0;
    beat = 0;
  }

  function getStats() {
    return {
      lastEventId,
      stageIndex,
      started: Boolean(context && context.state === 'running'),
    };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (timer) clearInterval(timer);
    timer = null;
    if (context) context.close().catch(() => {});
    context = null;
  }

  return {
    start,
    setSettings,
    handleEvents,
    setStage,
    setPaused,
    resetRun,
    getStats,
    dispose,
    get started() { return Boolean(context && context.state === 'running'); },
  };
}
