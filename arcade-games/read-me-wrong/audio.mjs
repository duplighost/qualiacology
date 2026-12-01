// READ ME WRONG — original adaptive synthesis, no sampled assets.
// All timings use AudioContext.currentTime; gameplay never depends on audio.

const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : lo));
const midi = n => 440 * Math.pow(2, (n - 69) / 12);

export function createAudio() {
  return createEngine();
}

function createEngine({contextFactory = null, offline = false} = {}) {
  const MAX_VOICES = 40;
  const MUSIC_VOICE_LIMIT = 29;
  const LOOKAHEAD = 0.115;
  let context = null;
  let musicBus = null;
  let effectsBus = null;
  let output = null;
  let noiseBuffer = null;
  let permanentNodes = [];
  let volume = 0.7;
  let muted = false;
  let paused = false;
  let hidden = !offline && typeof document !== 'undefined' && !!document.hidden;
  let disposed = false;
  let unlockPromise = null;
  let lastMode = 'title';
  let scoreActive = false;
  let nextMusicTime = 0;
  let musicStep = 0;
  let silenceUntil = 0;
  let voiceId = 0;
  let seed = 0x5eeda11;
  let lastError = '';
  let outcomeUntil = 0;
  let previousRound = -1;
  const voices = new Map();
  const lastSounds = new Map();
  const externalStepAt = {player: -10, rival: -10};
  const stride = {player: 0, rival: 0};
  const mood = {round: 0, speed: 0, proximity: 0, confidence: 0, learned: false};
  const counters = {
    unlockAttempts: 0, voicesCreated: 0, nodesCreated: 0, peakVoices: 0,
    voicesStolen: 0, voicesDropped: 0, eventsRequested: 0, eventsPlayed: 0,
    eventsBeforeUnlock: 0, eventsSuppressed: 0, musicStepsScheduled: 0,
    musicNotesScheduled: 0, footfallsScheduled: 0, breakSubtractions: 0,
    eventTypes: {}, instruments: {}
  };

  function random() {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  }

  function node(type) {
    counters.nodesCreated++;
    return context[type]();
  }

  function smooth(param, value, at, duration = 0.025) {
    if (!param) return;
    try {
      if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(at);
      else {
        param.cancelScheduledValues(at);
        param.setValueAtTime(param.value, at);
      }
      param.linearRampToValueAtTime(value, at + duration);
    } catch { param.value = value; }
  }

  function cleanup(record) {
    if (record.cleaned) return;
    record.cleaned = true;
    for (const source of record.sources) source.onended = null;
    for (const item of record.nodes) {
      try { item.disconnect(); } catch { /* A stopped context may already detach nodes. */ }
    }
    voices.delete(record.id);
  }

  function stopVoice(record, fade = 0.009) {
    if (!record || record.cleaned) return;
    const now = context.currentTime;
    smooth(record.gain.gain, 0, now, fade);
    for (const source of record.sources) {
      try { source.stop(now + fade + 0.002); } catch { /* Already stopped. */ }
    }
    record.end = now + fade + 0.02;
  }

  function stopAll(kind = null, immediate = false) {
    for (const record of Array.from(voices.values())) {
      if (kind && record.kind !== kind) continue;
      stopVoice(record, immediate ? 0 : 0.009);
      if (immediate) cleanup(record);
    }
  }

  function reap() {
    if (!context) return;
    const now = context.currentTime;
    for (const record of voices.values()) if (record.end < now - 0.04) cleanup(record);
  }

  function makeVoice(kind, at, duration, pan, label, level, attack = 0.003, release = 0.035) {
    if (!context || disposed || paused || hidden || context.state !== 'running') return null;
    reap();
    if (kind === 'music' && voices.size >= MUSIC_VOICE_LIMIT) {
      counters.voicesDropped++;
      return null;
    }
    if (voices.size >= MAX_VOICES) {
      const victim = Array.from(voices.values()).find(v => v.kind === 'music') || voices.values().next().value;
      if (victim) {
        stopVoice(victim, 0);
        cleanup(victim);
        counters.voicesStolen++;
      }
    }
    at = Math.max(context.currentTime, at);
    duration = Math.max(0.025, duration);
    const gain = node('createGain');
    const panNode = node('createStereoPanner');
    panNode.pan.setValueAtTime(clamp(pan, -0.75, 0.75), at);
    gain.connect(panNode);
    panNode.connect(kind === 'music' ? musicBus : effectsBus);
    gain.gain.setValueAtTime(0.00001, at);
    gain.gain.linearRampToValueAtTime(Math.max(0.00002, level), at + Math.min(attack, duration * 0.4));
    gain.gain.setValueAtTime(Math.max(0.00002, level), at + Math.max(attack, duration - release));
    gain.gain.exponentialRampToValueAtTime(0.00001, at + duration);
    const record = {
      id: ++voiceId, kind, label, at, end: at + duration + 0.035,
      gain, nodes: [gain, panNode], sources: [], ended: 0, cleaned: false
    };
    voices.set(record.id, record);
    counters.voicesCreated++;
    counters.peakVoices = Math.max(counters.peakVoices, voices.size);
    counters.instruments[label] = (counters.instruments[label] || 0) + 1;
    return record;
  }

  function addSource(record, source, at, duration, offset = null) {
    record.nodes.push(source);
    record.sources.push(source);
    source.onended = () => {
      record.ended++;
      if (record.ended >= record.sources.length) cleanup(record);
    };
    if (offset === null) source.start(at);
    else source.start(at, offset);
    source.stop(at + duration + 0.015);
  }

  function tone(kind, at, frequency, duration, level, options = {}) {
    const record = makeVoice(kind, at, duration, options.pan || 0, options.label || 'tone', level,
      options.attack || 0.004, options.release || Math.min(0.08, duration * 0.45));
    if (!record) return false;
    const filter = node('createBiquadFilter');
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(options.cutoff || 1500, at);
    filter.Q.setValueAtTime(options.q || 0.55, at);
    if (options.endCutoff) filter.frequency.exponentialRampToValueAtTime(options.endCutoff, at + duration);
    filter.connect(record.gain);
    record.nodes.push(filter);
    const source = node('createOscillator');
    source.type = options.wave || 'triangle';
    source.frequency.setValueAtTime(Math.max(12, frequency), at);
    if (options.endFrequency) source.frequency.exponentialRampToValueAtTime(Math.max(12, options.endFrequency), at + duration * 0.78);
    source.connect(filter);
    addSource(record, source, at, duration);
    if (options.double) {
      const second = node('createOscillator');
      second.type = options.wave || 'sawtooth';
      second.frequency.setValueAtTime(frequency * 1.004, at);
      second.connect(filter);
      addSource(record, second, at, duration);
    }
    if (kind === 'music') counters.musicNotesScheduled++;
    return true;
  }

  function noise(kind, at, duration, level, options = {}) {
    const record = makeVoice(kind, at, duration, options.pan || 0, options.label || 'air', level,
      options.attack || 0.002, options.release || Math.min(duration * 0.7, 0.12));
    if (!record) return false;
    const source = node('createBufferSource');
    source.buffer = noiseBuffer;
    source.playbackRate.setValueAtTime(options.rate || 1, at);
    const high = node('createBiquadFilter');
    high.type = 'highpass';
    high.frequency.setValueAtTime(options.high || 90, at);
    high.Q.value = 0.5;
    const low = node('createBiquadFilter');
    low.type = 'lowpass';
    low.frequency.setValueAtTime(options.low || 1800, at);
    low.Q.value = options.q || 0.5;
    if (options.endLow) low.frequency.exponentialRampToValueAtTime(options.endLow, at + duration);
    source.connect(high);
    high.connect(low);
    low.connect(record.gain);
    record.nodes.push(high, low);
    addSource(record, source, at, duration, random() * 0.9);
    return true;
  }

  function kick(at, force = 1, kind = 'music', pan = 0) {
    tone(kind, at, 136, 0.19, 0.19 * force, {endFrequency: 43, cutoff: 550, wave: 'sine', pan, label: 'low_drum'});
    noise(kind, at, 0.027, 0.11 * force, {high: 350, low: 2100, pan, label: 'drum_contact'});
  }

  function snare(at, force = 1) {
    tone('music', at, 176, 0.085, 0.052 * force, {endFrequency: 122, cutoff: 950, label: 'skin_drum'});
    noise('music', at, 0.115, 0.115 * force, {high: 650, low: 4600, endLow: 1100, label: 'dry_backbeat'});
  }

  function scheduleStep(at, step) {
    const index = step % 16;
    const bar = Math.floor(step / 16);
    const phrase = bar % 4;
    const roots = [40, 43, 38, 45];
    const root = roots[phrase];
    const bpm = 98 + mood.round * 8;
    const beat = 60 / bpm;
    const close = mood.proximity;
    const energy = 0.67 + close * 0.17 + mood.speed * 0.12 + mood.round * 0.08;
    counters.musicStepsScheduled++;
    if (index === 0 || index === 8 || (index === 6 && close > 0.25) || (index === 14 && mood.round > 0)) {
      kick(at, energy * (index === 0 || index === 8 ? 1 : 0.63));
    }
    if (index === 4 || index === 12) snare(at, energy * 0.81);
    if ([2, 6, 10, 14].includes(index) || (mood.round === 2 && index % 2 === 1)) {
      noise('music', at, index === 14 ? 0.065 : 0.035, 0.025 + mood.speed * 0.013,
        {high: 2900, low: 6300, pan: index % 4 === 2 ? -0.22 : 0.22, label: 'brush_tick'});
    }
    // Syncopation changes the pressure while preserving one recognizable phrase.
    if ([0, 3, 6, 8, 11, 14].includes(index)) {
      const passing = index === 14 ? (phrase === 3 ? -1 : 2) : index === 11 ? 7 : 0;
      tone('music', at, midi(root - 12 + passing), beat * (index === 0 || index === 8 ? 0.72 : 0.34),
        0.077 * energy, {wave: 'sawtooth', cutoff: 330 + mood.speed * 260, endCutoff: 135,
          attack: 0.006, release: 0.07, label: 'warm_bass'});
      if (index === 0 || index === 8) {
        tone('music', at, midi(root - 12), beat * 0.58, 0.087 * energy,
          {wave: 'sine', cutoff: 210, attack: 0.008, label: 'bass_fundamental'});
      }
    }
    if (index === 0) {
      const intervals = phrase === 1 ? [7, 11, 14] : phrase === 2 ? [7, 12, 14] : [7, 10, 14];
      for (let i = 0; i < intervals.length; i++) {
        tone('music', at + i * 0.017, midi(root + intervals[i]), beat * 3.35, 0.011,
          {wave: 'sawtooth', cutoff: 710 + mood.round * 130, double: true,
            attack: 0.19, release: 0.42, pan: (i - 1) * 0.44, label: 'bowed_sustain'});
      }
    }
    // A short, breath-led upper line. The slow attack avoids struck, ringing timbres.
    if (mood.round > 0 && [2, 7, 10, 15].includes(index)) {
      const pitches = [12, 7, 10, 14];
      const n = [2, 7, 10, 15].indexOf(index);
      tone('music', at, midi(root + pitches[n]), beat * 0.58, 0.023 + mood.round * 0.003,
        {wave: 'sawtooth', cutoff: 1200, endCutoff: 580, attack: 0.025, release: 0.07,
          pan: n % 2 ? 0.24 : -0.24, label: 'short_bowed_line'});
    }
    if (mood.learned && mood.confidence > 0.6 && index % 4 === 3) {
      noise('music', at, 0.055, 0.031, {high: 450, low: 1500, pan: index > 8 ? 0.33 : -0.33, label: 'read_pressure'});
      tone('music', at, midi(root + 1), 0.08, 0.018, {wave: 'sawtooth', cutoff: 630, label: 'read_friction'});
    }
  }

  function applyOutput(immediate = false) {
    if (!context || !output) return;
    const level = muted || paused || hidden ? 0 : volume * 0.72;
    smooth(output.gain, level, context.currentTime, immediate ? 0.004 : 0.025);
  }

  function createGraph() {
    const Audio = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : globalThis.AudioContext;
    if (!Audio && !contextFactory) {
      lastError = 'Web Audio is unavailable.';
      return false;
    }
    context = contextFactory ? contextFactory() : new Audio({latencyHint: 'interactive'});
    musicBus = node('createGain');
    effectsBus = node('createGain');
    const sum = node('createGain');
    const softClip = node('createWaveShaper');
    const limiter = node('createDynamicsCompressor');
    output = node('createGain');
    musicBus.gain.value = 0.59;
    effectsBus.gain.value = 0.9;
    sum.gain.value = 0.8;
    const curve = new Float32Array(2048);
    for (let i = 0; i < curve.length; i++) {
      const x = i / (curve.length - 1) * 2 - 1;
      curve[i] = Math.tanh(x * 1.1) / Math.tanh(1.1);
    }
    softClip.curve = curve;
    softClip.oversample = '2x';
    limiter.threshold.value = -9;
    limiter.knee.value = 5;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.14;
    musicBus.connect(sum);
    effectsBus.connect(sum);
    sum.connect(softClip);
    softClip.connect(limiter);
    limiter.connect(output);
    output.connect(context.destination);
    output.gain.value = muted || paused || hidden ? 0 : volume * 0.72;
    permanentNodes = [musicBus, effectsBus, sum, softClip, limiter, output];
    noiseBuffer = context.createBuffer(1, Math.ceil(context.sampleRate * 2.1), context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let low = 0;
    for (let i = 0; i < data.length; i++) {
      const white = random() * 2 - 1;
      low = low * 0.97 + white * 0.03;
      data[i] = white * 0.8 + low * 0.9;
    }
    return true;
  }

  async function unlock() {
    counters.unlockAttempts++;
    if (disposed) return false;
    if (unlockPromise) return unlockPromise;
    const pending = (async () => {
      try {
        if (!context && !createGraph()) return false;
        if (context.state === 'suspended') await context.resume();
        if (disposed) return false;
        if (paused || hidden) await context.suspend();
        applyOutput();
        nextMusicTime = context.currentTime + 0.045;
        lastError = '';
        return true;
      } catch (error) {
        lastError = String(error?.message || error);
        return false;
      }
    })();
    unlockPromise = pending;
    try { return await pending; }
    finally { if (unlockPromise === pending) unlockPromise = null; }
  }

  function event(type, data = {}) {
    if (disposed) return;
    counters.eventsRequested++;
    counters.eventTypes[type] = (counters.eventTypes[type] || 0) + 1;
    if (!context) {
      counters.eventsBeforeUnlock++;
      return;
    }
    if (context.state !== 'running' || paused || hidden || muted || volume === 0) {
      counters.eventsSuppressed++;
      return;
    }
    const at = context.currentTime + 0.003;
    const actor = data.actor === 'rival' ? 'rival' : 'player';
    const pan = clamp((Number(data.x) || 0) / 15, -0.6, 0.6);
    const force = clamp(Number(data.power) || 1, 0.35, 1.6);
    const key = `${type}:${actor}`;
    const cooldown = type === 'step' ? 0.105 : type === 'strike' ? 0.05 : type === 'menu' ? 0.07 : 0.018;
    if (at - (lastSounds.get(key) ?? -10) < cooldown) {
      counters.eventsSuppressed++;
      return;
    }
    lastSounds.set(key, at);
    let played = true;
    switch (type) {
      case 'dash':
        noise('fx', at, 0.20, 0.20, {high: 210, low: 2800, endLow: 680, pan, attack: 0.012, label: 'dash_air'});
        tone('fx', at, 93, 0.12, 0.08, {wave: 'sine', endFrequency: 46, cutoff: 420, pan, label: 'dash_body'});
        break;
      case 'strike':
        noise('fx', at, 0.105, 0.16, {high: 350, low: 3300, endLow: 1200, pan, attack: 0.006, label: 'glove_air'});
        break;
      case 'hit':
        tone('fx', at, 160, 0.16, 0.27 * force, {wave: 'sine', endFrequency: 51, cutoff: 710, pan, label: 'hit_body'});
        noise('fx', at, 0.075, 0.33 * force, {high: 170, low: 3300, endLow: 750, pan, label: 'glove_contact'});
        noise('fx', at + 0.012, 0.12, 0.08, {high: 90, low: 650, pan, label: 'cloth_followthrough'});
        break;
      case 'hurt':
        tone('fx', at, 103, 0.22, 0.22 * force, {wave: 'triangle', endFrequency: 38, cutoff: 720, pan, label: 'hurt_body'});
        noise('fx', at, 0.14, 0.27, {high: 100, low: 1850, endLow: 520, pan, label: 'hurt_contact'});
        break;
      case 'block':
        noise('fx', at, 0.065, 0.27, {high: 600, low: 4200, endLow: 1500, pan, label: 'guard_slap'});
        tone('fx', at, 220, 0.052, 0.085, {wave: 'square', endFrequency: 145, cutoff: 1500, pan, label: 'guard_thud'});
        break;
      case 'step':
        if (!data.synthetic) externalStepAt[actor] = at;
        counters.footfallsScheduled++;
        tone('fx', at, 110 + random() * 26, 0.058, (actor === 'player' ? 0.068 : 0.052) * force,
          {wave: 'sine', endFrequency: 58, cutoff: 420, pan, label: 'foot_body'});
        noise('fx', at, 0.055, (actor === 'player' ? 0.055 : 0.04) * force,
          {high: 180, low: 1300 + random() * 450, pan, label: 'shoe_friction'});
        break;
      case 'commit': {
        const confident = Number(data.confidence) >= 0.6 || data.learned === true;
        noise('fx', at, confident ? 0.18 : 0.11, confident ? 0.14 : 0.085,
          {high: 160, low: confident ? 1750 : 1000, endLow: 520, pan, attack: 0.02, label: 'commit_breath'});
        tone('fx', at, confident ? 76 : 92, confident ? 0.19 : 0.10, confident ? 0.11 : 0.055,
          {wave: 'sawtooth', cutoff: 370, endCutoff: 145, pan, attack: 0.012, label: 'planted_read'});
        break;
      }
      case 'readBroken':
        // A physical failure is heard as an interruption, not a decorative sparkle.
        counters.breakSubtractions++;
        silenceUntil = at + 0.215;
        stopAll('music');
        nextMusicTime = Math.max(nextMusicTime, silenceUntil + 0.015);
        noise('fx', at, 0.14, 0.26, {high: 90, low: 1650, endLow: 390, pan, attack: 0.003, label: 'balance_break'});
        tone('fx', at, 92, 0.18, 0.26, {wave: 'sine', endFrequency: 33, cutoff: 440, pan, label: 'break_weight'});
        tone('fx', at + 0.21, midi(52), 0.27, 0.06, {wave: 'sawtooth', cutoff: 850, endCutoff: 320,
          attack: 0.03, pan: -0.18, label: 'break_answer'});
        tone('fx', at + 0.225, midi(59), 0.25, 0.035, {wave: 'sawtooth', cutoff: 750,
          attack: 0.035, pan: 0.18, label: 'break_answer'});
        break;
      case 'boutWin':
      case 'matchWin': {
        if (at < outcomeUntil) { played = false; break; }
        outcomeUntil = at + 0.4;
        stopAll('music');
        const final = type === 'matchWin';
        kick(at, 0.95, 'fx');
        const pitches = final ? [40, 47, 52, 55, 59] : [40, 47, 55];
        pitches.forEach((pitch, i) => tone('fx', at + 0.08 + i * 0.065, midi(pitch), final ? 1.1 : 0.7,
          i === 0 ? 0.055 : 0.034, {wave: 'sawtooth', cutoff: 1250, endCutoff: 400,
            attack: 0.10, release: 0.32, pan: (i - 2) * 0.13, label: final ? 'final_sustain' : 'round_sustain'}));
        noise('fx', at + 0.06, 0.34, 0.07, {high: 850, low: 3000, attack: 0.04, label: 'release_air'});
        break;
      }
      case 'loss':
        stopAll('music');
        tone('fx', at, 82.4, 0.65, 0.15, {wave: 'sawtooth', endFrequency: 41.2,
          cutoff: 600, endCutoff: 130, attack: 0.025, release: 0.25, label: 'loss_fall'});
        noise('fx', at, 0.29, 0.14, {high: 100, low: 900, endLow: 260, label: 'loss_floor'});
        break;
      case 'menu':
        noise('fx', at, 0.03, 0.052, {high: 350, low: 1900, label: 'button_brush'});
        tone('fx', at, 147, 0.042, 0.04, {wave: 'triangle', cutoff: 680, label: 'button_body'});
        break;
      default: played = false;
    }
    if (played) counters.eventsPlayed++;
    else counters.eventsSuppressed++;
  }

  function update(sim = {}, dt = 0) {
    if (disposed) return;
    const mode = sim.mode || 'title';
    const playing = mode === 'playing';
    const step = clamp(Number(dt), 0, 0.05);
    const blend = 1 - Math.exp(-step * 7);
    const player = sim.player || {};
    const rival = sim.rival || {};
    mood.round = Math.round(clamp(Number(sim.round), 0, 2));
    const speed = Math.hypot(Number(player.vx) || 0, Number(player.vz) || 0);
    const distance = Math.hypot((Number(player.x) || 0) - (Number(rival.x) || 0),
      (Number(player.z) || 0) - (Number(rival.z) || 0));
    mood.speed += (clamp(speed / 7) - mood.speed) * blend;
    mood.proximity += (clamp(1 - distance / 8) - mood.proximity) * blend;
    mood.confidence = clamp(Number(rival.confidence));
    mood.learned = !!rival.learned;
    if (!context || context.state === 'closed') { lastMode = mode; return; }
    reap();
    if (!playing) {
      if (scoreActive) stopAll('music');
      scoreActive = false;
      stride.player = 0;
      stride.rival = 0;
      if (mode === 'paused' && lastMode !== 'paused') stopAll(null, true);
      lastMode = mode;
      return;
    }
    if (paused || hidden || muted || volume === 0 || context.state !== 'running') {
      scoreActive = false;
      lastMode = mode;
      return;
    }
    if (!scoreActive) {
      nextMusicTime = context.currentTime + 0.045;
      scoreActive = true;
      if (previousRound !== mood.round || lastMode === 'title' || lastMode === 'lost' || lastMode === 'won') musicStep = 0;
      previousRound = mood.round;
    }
    const now = context.currentTime;
    if (nextMusicTime < now - 0.045) nextMusicTime = now + 0.035;
    let scheduled = 0;
    while (nextMusicTime < now + LOOKAHEAD && scheduled < 8) {
      if (nextMusicTime >= silenceUntil) scheduleStep(nextMusicTime, musicStep);
      musicStep++;
      nextMusicTime += 60 / (98 + mood.round * 8) / 4;
      scheduled++;
    }
    // Real movement distance supplies restrained footfalls if the simulation does not emit them.
    for (const [name, actor] of [['player', player], ['rival', rival]]) {
      const pace = Math.hypot(Number(actor.vx) || 0, Number(actor.vz) || 0);
      if (pace > 0.8 && !(actor.dashTimer > 0) && !(actor.attackTimer > 0.12) && actor.state !== 'strike') {
        stride[name] += pace * step;
        if (stride[name] >= 1.02 && now - externalStepAt[name] > 0.2) {
          stride[name] %= 1.02;
          event('step', {actor: name, x: actor.x, power: clamp(pace / 5, 0.45, 1), synthetic: true});
        }
      } else stride[name] = 0;
    }
    lastMode = mode;
  }

  function setVolume(value) {
    volume = clamp(Number(value));
    applyOutput();
    if (volume === 0 && context) { stopAll('music'); scoreActive = false; }
  }

  function setMuted(value) {
    muted = !!value;
    applyOutput();
    if (muted && context) { stopAll(); scoreActive = false; }
  }

  function setPaused(value) {
    const desired = !!value;
    if (disposed || paused === desired) return;
    paused = desired;
    scoreActive = false;
    if (!context || context.state === 'closed') return;
    applyOutput(true);
    if (paused) {
      stopAll(null, true);
      context.suspend().catch(error => { lastError = String(error?.message || error); });
    } else if (!hidden) {
      context.resume().then(() => {
        if (disposed || paused || hidden) return;
        nextMusicTime = context.currentTime + 0.045;
        applyOutput();
      }).catch(error => { lastError = String(error?.message || error); });
    }
  }

  function visibilityChanged() {
    hidden = typeof document !== 'undefined' && !!document.hidden;
    if (!context || disposed || context.state === 'closed') return;
    scoreActive = false;
    if (hidden) {
      applyOutput(true);
      stopAll(null, true);
      context.suspend().catch(() => {});
    } else if (!paused) {
      context.resume().then(() => {
        if (disposed || paused || hidden) return;
        nextMusicTime = context.currentTime + 0.045;
        applyOutput();
      }).catch(() => {});
    }
  }

  if (!offline && typeof document !== 'undefined') document.addEventListener('visibilitychange', visibilityChanged);

  function stats() {
    reap();
    let activeSourceNodes = 0;
    let liveVoiceNodes = 0;
    for (const voice of voices.values()) {
      activeSourceNodes += voice.sources.length;
      liveVoiceNodes += voice.nodes.length;
    }
    return {
      contextState: context?.state || 'locked', sampleRate: context?.sampleRate || 0,
      unlocked: !!context && context.state !== 'closed', disposed,
      muted, volume, paused, hidden, scoreActive, round: mood.round, bpm: 98 + mood.round * 8,
      activeVoices: voices.size, activeSourceNodes, liveNodes: liveVoiceNodes + permanentNodes.length,
      maxVoices: MAX_VOICES, lastError,
      ...counters, eventTypes: {...counters.eventTypes}, instruments: {...counters.instruments}
    };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    scoreActive = false;
    if (!offline && typeof document !== 'undefined') document.removeEventListener('visibilitychange', visibilityChanged);
    if (context) {
      stopAll(null, true);
      for (const item of permanentNodes) { try { item.disconnect(); } catch { /* Already closed. */ } }
      permanentNodes = [];
      noiseBuffer = null;
      if (context.state !== 'closed') context.close().catch(() => {});
    }
  }

  return {unlock, update, event, setVolume, setMuted, setPaused, stats, dispose};
}

/**
 * Optional QA export. Renders the actual music/SFX graph into a stereo PCM WAV.
 * It never changes or routes through a live game AudioContext. The supplied
 * snapshots are scripted test stimuli, not a recording of a completed match.
 */
export async function renderAudioProof(options = {}) {
  const Offline = typeof window !== 'undefined'
    ? window.OfflineAudioContext || window.webkitOfflineAudioContext
    : globalThis.OfflineAudioContext;
  if (!Offline) throw new Error('OfflineAudioContext is unavailable in this browser.');
  const seconds = clamp(Number(options.seconds) || 20, 12, 30);
  const sampleRate = Number(options.sampleRate) === 44100 ? 44100 : 48000;
  const frameCount = Math.ceil(seconds * sampleRate);
  const target = new Offline(2, frameCount, sampleRate);
  if (typeof target.suspend !== 'function' || typeof target.resume !== 'function') {
    throw new Error('Offline audio scheduling checkpoints are unavailable in this browser.');
  }
  let completed = false;
  // The engine is allowed to schedule while the offline renderer is at a
  // checkpoint. Native nodes and currentTime always come from the real target.
  const facade = {
    get currentTime() { return target.currentTime; },
    get sampleRate() { return target.sampleRate; },
    get state() { return completed ? 'closed' : 'running'; },
    destination: target.destination,
    createGain: () => target.createGain(),
    createStereoPanner: () => target.createStereoPanner(),
    createBiquadFilter: () => target.createBiquadFilter(),
    createBufferSource: () => target.createBufferSource(),
    createOscillator: () => target.createOscillator(),
    createWaveShaper: () => target.createWaveShaper(),
    createDynamicsCompressor: () => target.createDynamicsCompressor(),
    createBuffer: (...args) => target.createBuffer(...args),
    resume: () => Promise.resolve(),
    suspend: () => Promise.resolve(),
    close: () => Promise.resolve()
  };
  const engine = createEngine({contextFactory: () => facade, offline: true});
  engine.setVolume(0.7);
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const script = [
    [0.0, 'menu'], [0.72, 'dash'], [1.10, 'commit', {confidence: 0.4}],
    [1.45, 'strike'], [1.50, 'hit'], [2.15, 'strike'], [2.18, 'block'],
    [2.85, 'hurt'], [3.40, 'commit', {confidence: 0.82}], [3.63, 'dash'],
    [3.86, 'readBroken'], [4.05, 'strike'], [4.10, 'hit', {power: 1.5}],
    [5.30, 'dash'], [5.60, 'commit', {confidence: 0.75}], [5.90, 'boutWin'],
    [7.10, 'dash'], [7.50, 'commit', {confidence: 0.83}], [8.00, 'strike'],
    [8.05, 'block'], [8.60, 'hurt'], [9.00, 'loss'], [9.70, 'menu'],
    [10.00, 'dash'], [10.40, 'commit', {confidence: 0.86}], [10.60, 'dash'],
    [10.90, 'readBroken'], [11.10, 'strike'], [11.15, 'hit'], [12.10, 'boutWin'],
    [13.00, 'dash'], [13.20, 'commit', {confidence: 0.7}], [13.60, 'hit'],
    [13.90, 'hurt'], [14.50, 'commit', {confidence: 0.83}], [14.80, 'dash'],
    [15.00, 'readBroken'], [15.22, 'hit'], [16.00, 'commit', {confidence: 0.9}],
    [16.20, 'dash'], [16.60, 'readBroken'], [16.80, 'hit', {power: 1.4}],
    [17.20, 'dash'], [17.70, 'commit', {confidence: 0.9}], [18.00, 'dash'],
    [18.22, 'readBroken'], [18.40, 'hit', {power: 1.5}], [18.70, 'matchWin']
  ];
  const scale = seconds / 20;
  let eventIndex = 0;
  let checkpoints = 0;
  function feed(at, dt) {
    const t = at / scale;
    const mode = t >= 18.70 ? 'won' : t >= 12.10 && t < 12.60 ? 'between'
      : t >= 9 && t < 9.60 ? 'lost' : t >= 5.90 && t < 6.50 ? 'between' : 'playing';
    const round = t < 6.50 ? 0 : t < 12.60 ? 1 : 2;
    engine.update({
      mode, round,
      player: {x: -2 + Math.sin(t * 0.9), z: Math.cos(t * 0.6), vx: 2.8 + Math.sin(t) * 1.4,
        vz: Math.cos(t * 0.6), dashTimer: 0, attackTimer: 0},
      rival: {x: 1.6, z: -0.7, vx: -1.5, vz: 0.7, state: 'approach',
        confidence: t > 3 ? 0.78 + Math.sin(t) * 0.1 : 0.4, learned: t > 3}
    }, dt);
    while (eventIndex < script.length && script[eventIndex][0] <= t + 0.00001) {
      const [, type, extra = {}] = script[eventIndex++];
      engine.event(type, {actor: ['commit', 'readBroken', 'hit'].includes(type) ? 'rival' : 'player',
        x: ['commit', 'readBroken', 'hit'].includes(type) ? 2 : -2, ...extra});
    }
    checkpoints++;
  }
  let rendering = null;
  try {
    if (!await engine.unlock()) throw new Error(engine.stats().lastError || 'Could not create the audio proof graph.');
    const checkpointFrames = 2048; // Exact render-quantum multiple; under the 115 ms scheduling horizon.
    const dt = checkpointFrames / sampleRate;
    feed(0, dt);
    let checkpointFrame = checkpointFrames;
    let suspended = target.suspend(checkpointFrame / sampleRate);
    rendering = target.startRendering();
    while (checkpointFrame < frameCount) {
      await suspended;
      feed(target.currentTime, dt);
      checkpointFrame += checkpointFrames;
      if (checkpointFrame < frameCount) suspended = target.suspend(checkpointFrame / sampleRate);
      await target.resume();
      if (checkpointFrame >= frameCount) break;
    }
    const buffer = await rendering;
    completed = true;
    const engineStats = engine.stats();
    const channels = [buffer.getChannelData(0), buffer.getChannelData(1)];
    let peak = 0, sum = 0, sumSquares = 0, clippedSamples = 0, nonFiniteSamples = 0;
    const total = buffer.length * 2;
    const channelPeaks = [0, 0];
    const channelSquares = [0, 0];
    let tailSquares = 0;
    let tailCount = 0;
    const tailStart = Math.max(0, buffer.length - Math.floor(sampleRate * 0.5));
    for (let c = 0; c < 2; c++) {
      const samples = channels[c];
      for (let i = 0; i < samples.length; i++) {
        const value = samples[i];
        if (!Number.isFinite(value)) { nonFiniteSamples++; continue; }
        const absolute = Math.abs(value);
        peak = Math.max(peak, absolute);
        channelPeaks[c] = Math.max(channelPeaks[c], absolute);
        channelSquares[c] += value * value;
        sum += value;
        sumSquares += value * value;
        if (absolute >= 0.999) clippedSamples++;
        if (i >= tailStart) { tailSquares += value * value; tailCount++; }
      }
    }
    const rms = Math.sqrt(sumSquares / total);
    const db = value => value > 0 ? 20 * Math.log10(value) : null;
    const wav = new ArrayBuffer(44 + total * 2);
    const view = new DataView(wav);
    const ascii = (offset, value) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
    ascii(0, 'RIFF'); view.setUint32(4, wav.byteLength - 8, true); ascii(8, 'WAVE');
    ascii(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
    view.setUint16(22, 2, true); view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 4, true); view.setUint16(32, 4, true); view.setUint16(34, 16, true);
    ascii(36, 'data'); view.setUint32(40, total * 2, true);
    let byte = 44;
    for (let i = 0; i < buffer.length; i++) {
      for (let c = 0; c < 2; c++) {
        const value = Number.isFinite(channels[c][i]) ? clamp(channels[c][i], -1, 1) : 0;
        view.setInt16(byte, Math.round(value * (value < 0 ? 32768 : 32767)), true);
        byte += 2;
      }
    }
    engine.dispose();
    const finalStats = engine.stats();
    const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt;
    return {
      blob: new Blob([wav], {type: 'audio/wav'}),
      filename: 'READ_ME_WRONG_Audio_Proof.wav',
      metrics: {
        test: 'Real OfflineAudioContext rendering of the live synthesis engine with scripted snapshots/events',
        durationSeconds: buffer.duration, sampleRate, channels: 2, sampleFrames: buffer.length,
        wavBytes: wav.byteLength, renderMilliseconds: Math.round(elapsed), checkpoints,
        peak, peakDbfs: db(peak), rms, rmsDbfs: db(rms), crestDb: rms > 0 ? db(peak / rms) : null,
        dcOffset: sum / total, channelPeaks, channelRms: channelSquares.map(n => Math.sqrt(n / buffer.length)),
        tailRms: Math.sqrt(tailSquares / Math.max(1, tailCount)), clippedSamples, nonFiniteSamples,
        signalPresent: rms > 0.0001, allFinite: nonFiniteSamples === 0,
        noFullScaleClipping: clippedSamples === 0, voiceBudgetRespected: engineStats.peakVoices <= engineStats.maxVoices,
        liveNodesAfterDispose: finalStats.liveNodes, engine: engineStats,
        limitation: 'Signal/resource evidence only; not subjective listening, device latency, or an actual gameplay recording.'
      }
    };
  } catch (error) {
    engine.dispose();
    // Let a renderer already started reach completion after a failed checkpoint.
    if (rendering) { target.resume().catch(() => {}); rendering.catch(() => {}); }
    throw error;
  }
}
