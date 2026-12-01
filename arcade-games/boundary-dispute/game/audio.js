/** Original procedural score and tactile court sound for BOUNDARY DISPUTE.
 * The same deterministic PCM kernels feed Web Audio and the offline QA render.
 * No samples, external services, permissions or network resources are used.
 */
const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const finite = (x, fallback = 0) => Number.isFinite(x) ? x : fallback;
const STEP_SECONDS = 60 / 108 / 4;
const MASTER_LEVEL = 0.78;
// A normalized UI value is a user preference, separate from authored mix trim.
const BUS_TRIM = { music: 2.15, sfx: 1.25 };
const MAX_VOICES = 36;
const DURATIONS = {
  kick: 0.33, snare: 0.19, hat: 0.068, brush: 0.14,
  bass: 0.31, rim: 0.09, impact: 0.13, cut: 0.26,
  rail: 0.09, dash: 0.27, foot: 0.08, point: 0.53,
  crowd: 1.28, serve: 0.14,
};

function randomGenerator(seed) {
  let a = (seed | 0) || 0x67a23bd;
  return () => {
    a ^= a << 13; a ^= a >>> 17; a ^= a << 5;
    return (a >>> 0) / 2147483648 - 1;
  };
}

/** A finite, conservative soft limiter; the browser uses this exact curve. */
export function limitSample(x) {
  return Math.tanh(clamp(finite(x), -1, 1) * 1.12) / 1.12;
}

/** Generate one dry mono voice. Envelopes reach zero at both buffer boundaries. */
export function synthVoice(kind, options = {}) {
  const sampleRate = clamp(Math.round(finite(options.sampleRate, 48000)), 8000, 96000);
  const duration = clamp(finite(options.duration, DURATIONS[kind] || 0.15), 0.025, 2);
  const samples = new Float32Array(Math.ceil(duration * sampleRate));
  const random = randomGenerator(finite(options.seed, 23717));
  const note = clamp(finite(options.frequency, 65.4064), 25, 1600);
  let phase = 0, lo = 0, bodyLow = 0, hi = 0, midLow = 0, dc = 0;
  const lowCoefficient = 1 - Math.exp(-TAU * 720 / sampleRate);
  const highCoefficient = 1 - Math.exp(-TAU * 4100 / sampleRate);
  const dcCoefficient = 1 - Math.exp(-TAU * 14 / sampleRate);
  for (let i = 0; i < samples.length; i++) {
    const t = i / sampleRate;
    const n = random();
    lo += lowCoefficient * (n - lo);
    bodyLow += lowCoefficient * (lo - bodyLow);
    hi += highCoefficient * (n - hi);
    midLow += highCoefficient * (hi - midLow);
    const bodyNoise = bodyLow * 4.2;
    const midNoise = (midLow - lo) * 1.9;
    const airNoise = n - hi;
    let x = 0;
    switch (kind) {
      case 'kick': {
        phase += TAU * (46 + 116 * Math.exp(-t * 57)) / sampleRate;
        x = Math.sin(phase) * Math.exp(-t * 12) * 0.85
          + midNoise * Math.exp(-t * 390) * 0.25;
        break;
      }
      case 'snare':
        x = midNoise * Math.exp(-t * 28) * 0.66
          + Math.sin(TAU * 173 * t) * Math.exp(-t * 36) * 0.23
          + airNoise * Math.exp(-t * 70) * 0.08;
        break;
      case 'hat':
        x = airNoise * Math.exp(-t * 70) * 0.31
          + midNoise * Math.exp(-t * 95) * 0.08;
        break;
      case 'brush':
        x = midNoise * Math.sin(Math.PI * t / duration) ** 2 * 0.34
          + airNoise * Math.sin(Math.PI * t / duration) ** 2 * 0.065;
        break;
      case 'bass': {
        phase += TAU * note / sampleRate;
        const envelope = (1 - Math.exp(-t * 280)) * Math.exp(-t * 3.3);
        // Upper partials keep the phrase present on small speakers that cannot
        // reproduce the fundamental. This remains a rounded, nonmetallic bass.
        const osc = Math.tanh(Math.sin(phase) * 1.25) * 0.88
          + 0.30 * Math.sin(phase * 2) + 0.18 * Math.sin(phase * 3)
          + 0.10 * Math.sin(phase * 4) + 0.045 * Math.sin(phase * 5);
        x = osc * envelope * 0.59;
        break;
      }
      case 'rim':
        x = midNoise * Math.exp(-t * 110) * 0.43
          + Math.sin(TAU * 310 * t) * Math.exp(-t * 90) * 0.17;
        break;
      case 'impact': {
        phase += TAU * (105 + 210 * Math.exp(-t * 66)) / sampleRate;
        x = Math.sin(phase) * Math.exp(-t * 36) * 0.65
          + midNoise * Math.exp(-t * 130) * 0.5
          + Math.sin(TAU * 760 * t) * Math.exp(-t * 150) * 0.09;
        break;
      }
      case 'cut': {
        const sweep = (1 - Math.exp(-t * 190)) * Math.exp(-t * 17);
        const grit = 0.7 + 0.3 * Math.sin(TAU * 93 * t);
        x = midNoise * sweep * grit * 0.68
          + bodyNoise * sweep * 0.12
          + Math.sin(TAU * (122 * t - 28 * t * t)) * Math.exp(-t * 38) * 0.27;
        break;
      }
      case 'rail':
        x = Math.sin(TAU * 390 * t) * Math.exp(-t * 83) * 0.36
          + midNoise * Math.exp(-t * 120) * 0.51;
        break;
      case 'dash': {
        const envelope = Math.sin(Math.PI * clamp(t / duration, 0, 1)) ** 1.7;
        x = (midNoise * 0.34 + bodyNoise * 0.13 + airNoise * 0.025) * envelope;
        break;
      }
      case 'foot':
        x = bodyNoise * Math.exp(-t * 78) * 0.34
          + midNoise * Math.exp(-t * 72) * 0.19
          + Math.sin(TAU * 115 * t) * Math.exp(-t * 90) * 0.14;
        break;
      case 'point': {
        phase += TAU * (41 + 57 * Math.exp(-t * 23)) / sampleRate;
        x = Math.sin(phase) * Math.exp(-t * 8.5) * 0.65
          + bodyNoise * Math.exp(-t * 22) * 0.19
          + midNoise * Math.exp(-t * 50) * 0.13;
        break;
      }
      case 'crowd': {
        const breath = (1 - Math.exp(-t * 12)) * Math.exp(-t * 2.7);
        const syllables = 0.62 + 0.17 * Math.sin(TAU * 3.3 * t)
          + 0.12 * Math.sin(TAU * 6.9 * t + 0.8);
        const hands = Math.max(0, Math.sin(TAU * 11.8 * t)) ** 10;
        x = (bodyNoise * 0.29 + midNoise * 0.12) * breath * syllables
          + midNoise * hands * Math.exp(-t * 2.0) * 0.11;
        break;
      }
      case 'serve':
        x = Math.sin(TAU * (167 * t - 55 * t * t)) * Math.exp(-t * 35) * 0.46
          + midNoise * Math.exp(-t * 130) * 0.28;
        break;
      default:
        x = midNoise * Math.exp(-t * 40) * 0.2;
    }
    dc += dcCoefficient * (x - dc);
    const attack = clamp(t / (kind === 'bass' ? 0.008 : 0.0016), 0, 1);
    const tail = clamp((samples.length - 1 - i) / (sampleRate * (kind === 'bass' ? 0.045 : 0.012)), 0, 1);
    samples[i] = (x - dc) * attack * tail;
  }
  return samples;
}

/** Two-bar percussion figures over a four-bar bass phrase, at 108 BPM.
 * Each plan is also used by the real-time scheduler. No input needs beat timing.
 */
export function musicStepVoices(step, intensity = 0.65) {
  const q = ((Math.floor(step) % 32) + 32) % 32;
  const bar = Math.floor(step / 16) % 4;
  const level = clamp(finite(intensity, 0.65), 0, 1);
  const out = [];
  const push = (kind, gain, pan = 0, extra = {}) => out.push({ kind, gain, pan, offset: 0, ...extra });
  if ([0, 7, 10, 16, 22, 24, 30].includes(q)) push('kick', 0.18 + level * 0.07);
  if ([4, 12, 20, 28].includes(q)) push('snare', 0.15 + level * 0.08, 0.08);
  if (q % 2 === 0 || (level > 0.75 && [3, 11, 19, 27, 31].includes(q))) {
    push('hat', q % 4 === 0 ? 0.12 : 0.086, q % 4 === 0 ? -0.32 : 0.29,
      { offset: q % 2 ? 0.009 : 0 });
  }
  if (level > 0.42 && [6, 15, 23, 26].includes(q)) push('rim', 0.065 + level * 0.03, -0.24);
  if (level > 0.65 && [14, 29].includes(q)) push('brush', 0.11, 0.38);
  const bass = { 0: [0, 0.32], 5: [0, 0.20], 8: [7, 0.29], 11: [10, 0.19],
    16: [0, 0.37], 21: [5, 0.24], 24: [7, 0.25], 27: [3, 0.20], 30: [0, 0.23] };
  if (bass[q]) {
    const root = [0, 0, -2, 5][bar];
    push('bass', 0.15 + level * 0.045, -0.035,
      { frequency: 65.4064 * 2 ** ((root + bass[q][0]) / 12), duration: bass[q][1] });
  }
  return out;
}

/** Map simulation events to original sound voices. Strength changes loudness. */
export function eventVoices(event) {
  // Simulation sides are +1 for the near player and -1 for the far rival.
  const rival = event.side === -1;
  const pan = clamp(finite(event.x) / 11.5, -0.83, 0.83);
  const strength = clamp(finite(event.strength, 1), 0.15, 1.5);
  const voice = (kind, gain, offset = 0, p = pan) => ({ kind, gain, pan: p, offset });
  switch (event.type) {
    case 'hit':
      return [voice(event.mode === 'cut' ? 'cut' : 'impact', (event.mode === 'cut' ? 0.64 : 0.46) * Math.sqrt(strength))];
    case 'cut': return [voice('cut', 0.64 * Math.sqrt(strength))];
    case 'rail': return [voice('rail', 0.24 * Math.sqrt(strength))];
    case 'dash': return [voice('dash', rival ? 0.30 : 0.45)];
    case 'serve': return [voice('serve', 0.30)];
    case 'point':
      return [voice('point', 0.48, 0, 0), voice('crowd', 0.39, 0.055, rival ? 0.30 : -0.30)];
    case 'match':
      return [voice('point', 0.40, 0, 0), voice('crowd', 0.50, 0.02, -0.35), voice('crowd', 0.38, 0.17, 0.40)];
    default: return [];
  }
}

/** One filter serves live playback and simulation-driven offline recordings.
 * Fresh event objects are accepted even when their sequence numbers restart.
 */
function createEventFilter() {
  let handled = new WeakSet();
  const cutHitTime = [-100, -100];
  return {
    reset() { handled = new WeakSet(); cutHitTime[0] = cutHitTime[1] = -100; },
    accept(event, fallbackTime = 0) {
      if (!event || typeof event !== 'object' || handled.has(event)) return false;
      handled.add(event);
      const index = event.side === 1 ? 1 : 0;
      const time = finite(event.time, fallbackTime);
      if (event.type === 'hit' && event.mode === 'cut') cutHitTime[index] = time;
      return event.type !== 'cut' || Math.abs(time - cutHitTime[index]) >= 0.065;
    },
  };
}

/** Offline demonstration of exactly these kernels, arrangements and mix stages.
 * It is a QA artifact, not a recorded browser performance.
 */
export function renderOffline(options = {}) {
  const sampleRate = clamp(Math.round(finite(options.sampleRate, 48000)), 8000, 96000);
  const duration = clamp(finite(options.duration, 18), 1, 120);
  const count = Math.ceil(sampleRate * duration);
  const channels = [new Float32Array(count), new Float32Array(count)];
  const settings = { music: 0.65, sfx: 0.85, ...options.settings };
  const voices = [];
  let sequence = 0;
  for (let step = 0; step * STEP_SECONDS < duration; step++) {
    const intensity = clamp(0.25 + step * STEP_SECONDS / duration, 0.25, 1);
    for (const voice of musicStepVoices(step, intensity)) {
      voices.push({ ...voice, time: step * STEP_SECONDS + voice.offset, bus: 'music', seed: 23717 + (sequence++ % 4) * 103 });
    }
  }
  const events = options.events || [
    { type: 'serve', time: 0.35, x: 0 },
    { type: 'hit', mode: 'drive', time: 1.2, x: -3, side: 1 },
    { type: 'hit', mode: 'drive', time: 2.0, x: 4, side: -1 },
    { type: 'dash', time: 2.6, x: -5, side: 1 },
    { type: 'hit', mode: 'cut', time: 3.0, x: -6, side: 1 },
    { type: 'rail', time: 3.8, x: 9 },
    { type: 'hit', mode: 'drive', time: 4.4, x: 6, side: -1 },
    { type: 'hit', mode: 'drive', time: 5.2, x: 2, side: 1, strength: 1.4 },
    { type: 'point', time: 6.0, side: 1 },
    { type: 'serve', time: 7.3, x: 0 },
    { type: 'hit', mode: 'cut', time: 8.2, x: 3, side: -1 },
    { type: 'hit', mode: 'drive', time: 9.0, x: -2, side: 1 },
    { type: 'dash', time: 9.6, x: 5, side: -1 },
    { type: 'hit', mode: 'cut', time: 10.0, x: 6, side: -1 },
    { type: 'rail', time: 10.8, x: -9 },
    { type: 'hit', mode: 'drive', time: 11.4, x: -7, side: 1 },
    { type: 'point', time: 12.3, side: -1 },
    { type: 'match', time: 15.2, side: 1 },
  ];
  const eventFilter = createEventFilter();
  for (const event of events) {
    if (!eventFilter.accept(event)) continue;
    for (const voice of eventVoices(event)) {
      voices.push({ ...voice, time: finite(event.time) + voice.offset, bus: 'sfx', seed: 23717 + (sequence++ % 4) * 103 });
    }
  }
  for (const voice of voices) {
    const frequency = Math.round(finite(voice.frequency, 65.4064) * 1000) / 1000;
    const source = synthVoice(voice.kind, { ...voice, frequency, sampleRate });
    const gain = voice.gain * clamp(finite(settings[voice.bus], 0), 0, 1) * BUS_TRIM[voice.bus];
    const angle = (clamp(voice.pan, -1, 1) + 1) * Math.PI / 4;
    const left = Math.cos(angle) * gain, right = Math.sin(angle) * gain;
    const start = Math.round(voice.time * sampleRate);
    for (let j = 0; j < source.length && start + j < count; j++) {
      if (start + j < 0) continue;
      channels[0][start + j] += source[j] * left;
      channels[1][start + j] += source[j] * right;
    }
  }
  for (const channel of channels) for (let i = 0; i < channel.length; i++) {
    const endFade = clamp((count - 1 - i) / (sampleRate * 0.12), 0, 1);
    channel[i] = settings.muted ? 0 : limitSample(channel[i] * MASTER_LEVEL) * endFade;
  }
  return { sampleRate, duration, channels, voices: voices.length, diagnostics: measureAudio(channels, sampleRate) };
}

export function measureAudio(channels, sampleRate = 48000) {
  let peak = 0, square = 0, sum = 0, discontinuity = 0, nonFinite = 0, silence = 0, count = 0;
  for (const channel of channels) for (let i = 0; i < channel.length; i++) {
    const x = channel[i];
    if (!Number.isFinite(x)) { nonFinite++; continue; }
    peak = Math.max(peak, Math.abs(x)); square += x * x; sum += x;
    if (i) discontinuity = Math.max(discontinuity, Math.abs(x - channel[i - 1]));
    if (Math.abs(x) < 0.00001) silence++;
    count++;
  }
  const rms = Math.sqrt(square / Math.max(1, count));
  return { sampleRate, peak, peakDbFS: peak ? 20 * Math.log10(peak) : null,
    rms, rmsDbFS: rms ? 20 * Math.log10(rms) : null, mean: sum / Math.max(1, count),
    maxAdjacentStep: discontinuity, nearSilentFraction: silence / Math.max(1, count), nonFinite };
}

export function createAudio() {
  let context = null, master = null, musicBus = null, sfxBus = null, limiter = null;
  let unlocking = null, paused = false, destroyed = false, error = null;
  let settings = { music: 0.65, sfx: 0.85, muted: false };
  let nextTime = null, musicStep = 0, intensity = 0.25, sequence = 0;
  let eventCount = 0, noteCount = 0, maxVoices = 0, lastStateTime = 0;
  let stateIdentity = null;
  const active = new Set(), buffers = new Map();
  const eventFilter = createEventFilter(), strides = [0, 0];

  function ramp(parameter, value, seconds = 0.035) {
    if (!context || !parameter) return;
    const now = context.currentTime;
    parameter.cancelScheduledValues(now);
    parameter.setValueAtTime(parameter.value, now);
    parameter.linearRampToValueAtTime(value, now + seconds);
  }

  function applyMix() {
    if (!context) return;
    ramp(master.gain, settings.muted ? 0 : MASTER_LEVEL, 0.025);
    ramp(musicBus.gain, paused ? 0 : settings.music * BUS_TRIM.music, 0.045);
    ramp(sfxBus.gain, paused ? 0 : settings.sfx * BUS_TRIM.sfx, 0.025);
  }

  async function unlock() {
    if (destroyed) return false;
    if (unlocking) return unlocking;
    unlocking = (async () => {
      try {
        if (!context) {
          const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
          if (!AudioContextClass) { error = 'Web Audio is unavailable'; return false; }
          context = new AudioContextClass({ latencyHint: 'interactive' });
          master = context.createGain();
          musicBus = context.createGain(); sfxBus = context.createGain();
          limiter = context.createWaveShaper();
          const curve = new Float32Array(65537);
          for (let i = 0; i < curve.length; i++) curve[i] = limitSample(i / (curve.length - 1) * 2 - 1);
          limiter.curve = curve; limiter.oversample = 'none';
          musicBus.connect(master); sfxBus.connect(master);
          master.connect(limiter); limiter.connect(context.destination);
          master.gain.value = 0; musicBus.gain.value = 0; sfxBus.gain.value = 0;
        }
        if (context.state === 'suspended') await context.resume();
        applyMix(); nextTime = context.currentTime + 0.07;
        error = null; return context.state === 'running';
      } catch (cause) {
        error = String(cause?.message || cause); return false;
      }
    })();
    // Clear after awaiting, even if the context was already running and the
    // inner task completed synchronously. A later browser suspension must be
    // resumable instead of reusing a stale resolved promise.
    try { return await unlocking; }
    finally { unlocking = null; }
  }

  function bufferFor(voice) {
    // Four noise variants prevent robotic repetition while bounding memory.
    const variant = (sequence++ % 4);
    const frequency = Math.round(finite(voice.frequency, 65.4064) * 1000) / 1000;
    const duration = finite(voice.duration, DURATIONS[voice.kind] || 0.15);
    const key = `${voice.kind}:${frequency}:${duration}:${variant}`;
    if (buffers.has(key)) return buffers.get(key);
    const samples = synthVoice(voice.kind, { sampleRate: context.sampleRate, frequency, duration, seed: 23717 + variant * 103 });
    const buffer = context.createBuffer(1, samples.length, context.sampleRate);
    buffer.copyToChannel(samples, 0);
    buffers.set(key, buffer);
    if (buffers.size > 96) buffers.delete(buffers.keys().next().value);
    return buffer;
  }

  function disconnectVoice(voice) {
    active.delete(voice);
    try { voice.source.disconnect(); voice.gain.disconnect(); voice.pan?.disconnect(); } catch (_) { /* already closed */ }
  }

  function play(voice, bus, time) {
    if (!context || context.state !== 'running' || paused || settings.muted || destroyed) return;
    if (settings[bus] <= 0.0001) return;
    if (active.size >= MAX_VOICES) {
      // Protect contact feedback by retiring the oldest accompaniment first.
      const victim = [...active].find(v => v.bus === 'music') || active.values().next().value;
      if (victim) { try { victim.source.stop(); } catch (_) {} disconnectVoice(victim); }
    }
    const source = context.createBufferSource(), gain = context.createGain();
    const pan = context.createStereoPanner ? context.createStereoPanner() : null;
    source.buffer = bufferFor(voice);
    gain.gain.value = clamp(finite(voice.gain, 0.2), 0, 1.5);
    source.connect(gain);
    if (pan) { pan.pan.value = clamp(finite(voice.pan), -1, 1); gain.connect(pan); pan.connect(bus === 'music' ? musicBus : sfxBus); }
    else gain.connect(bus === 'music' ? musicBus : sfxBus);
    const record = { source, gain, pan, bus, time };
    active.add(record); maxVoices = Math.max(maxVoices, active.size);
    source.onended = () => disconnectVoice(record);
    try { source.start(Math.max(context.currentTime, finite(time, context.currentTime))); }
    catch (_) { disconnectVoice(record); }
  }

  function setSettings(next = {}) {
    if ('music' in next) settings.music = clamp(finite(Number(next.music), settings.music), 0, 1);
    if ('sfx' in next) settings.sfx = clamp(finite(Number(next.sfx), settings.sfx), 0, 1);
    if ('muted' in next) settings.muted = !!next.muted;
    applyMix();
  }

  function stopVoices(fade = 0.035) {
    if (!context) return;
    const now = context.currentTime;
    for (const voice of active) {
      try {
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setValueAtTime(voice.gain.gain.value, now);
        voice.gain.gain.linearRampToValueAtTime(0, now + fade);
        voice.source.stop(now + fade + 0.004);
      } catch (_) { disconnectVoice(voice); }
    }
  }

  function setPaused(value) {
    const next = !!value;
    if (next === paused) return;
    paused = next;
    if (paused) { stopVoices(); nextTime = null; }
    else if (context) nextTime = context.currentTime + 0.06;
    applyMix(); strides[0] = strides[1] = 0;
  }

  function update(state, dt) {
    if (destroyed) return;
    if (state !== stateIdentity || (state?.time ?? 0) < lastStateTime - 0.1) {
      stateIdentity = state; eventFilter.reset();
    }
    lastStateTime = finite(state?.time);
    if (!context || context.state !== 'running' || paused) return;
    const delta = clamp(finite(dt, 1 / 60), 0, 0.1);
    const target = state?.phase === 'rally' ? clamp(0.32 + finite(state.rally) / 17, 0.32, 1) : 0.2;
    intensity += (target - intensity) * (1 - Math.exp(-delta * 2.4));
    const now = context.currentTime;
    if (nextTime === null || nextTime < now - 0.2) nextTime = now + 0.04;
    let scheduled = 0;
    while (nextTime < now + 0.13 && scheduled++ < 8) {
      for (const voice of musicStepVoices(musicStep, intensity)) {
        play(voice, 'music', nextTime + voice.offset); noteCount++;
      }
      musicStep++; nextTime += STEP_SECONDS;
    }
    if (state?.players && ['ready', 'rally', 'point'].includes(state.phase)) {
      for (let i = 0; i < Math.min(2, state.players.length); i++) {
        const body = state.players[i];
        const speed = Math.hypot(finite(body.vx), finite(body.vy));
        strides[i] += speed * delta;
        if (strides[i] >= 2.15 && speed > 1.3 && !body.dashTime) {
          strides[i] %= 2.15;
          play({ kind: 'foot', gain: (i ? 0.10 : 0.15) * Math.min(1, speed / 8), pan: clamp(body.x / 12, -0.75, 0.75) }, 'sfx', now);
        }
      }
    }
  }

  function handle(events) {
    if (!Array.isArray(events) || destroyed) return;
    for (const event of events) {
      if (!eventFilter.accept(event, lastStateTime)) continue;
      eventCount++;
      if (!context || context.state !== 'running' || paused) continue;
      for (const voice of eventVoices(event)) play(voice, 'sfx', context.currentTime + voice.offset);
    }
  }

  function diagnostics() {
    return { state: destroyed ? 'destroyed' : context?.state || 'locked', supported: !!(globalThis.AudioContext || globalThis.webkitAudioContext),
      sampleRate: context?.sampleRate || null, latency: context?.baseLatency || null,
      voices: active.size, maxObservedVoices: maxVoices, voiceLimit: MAX_VOICES,
      buffers: buffers.size, eventsHandled: eventCount, scheduledNotes: noteCount,
      paused, ...settings, mixTrim: { ...BUS_TRIM }, limiter: 'bounded soft curve', error };
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true; stopVoices(0.015); buffers.clear(); nextTime = null;
    if (context && context.state !== 'closed') context.close().catch(() => {});
    for (const voice of [...active]) disconnectVoice(voice);
    try { musicBus?.disconnect(); sfxBus?.disconnect(); master?.disconnect(); limiter?.disconnect(); } catch (_) {}
  }
  return { unlock, setSettings, setPaused, update, handle, destroy, diagnostics };
}
