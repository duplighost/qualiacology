// HARD CLOSE — local synthesis. Gameplay remains the sole source of events.
// No network, timers, DOM, or dependency on the renderer is required.

const MAX_VOICES = 24;
const MAX_TRANSIENT_SOURCES = 48;
const EIGHTH = 60 / 96 / 2;
const ROOTS = [46.249, 41.203, 36.708, 41.203];
const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, Number.isFinite(n) ? n : a));
const finite = (n, fallback = 0) => Number.isFinite(n) ? n : fallback;

export function createAudio() {
  let context = null;
  let graph = null;
  let startPromise = null;
  let disposed = false;
  let available = null;
  let ready = false;
  let disabled = false;
  let muted = false;
  let volume = 0.76;
  let manualPause = false;
  let simulationPause = false;
  let effectivePause = false;
  let mode = 'title';
  let phase = 'outbound';
  let lastPhase = 'outbound';
  let stateDoors = [];
  let listener = { x: 0, y: 0, z: 0 };
  let seed = 0x6b27d1f3;
  let beat = 0;
  let scoreEpoch = 0;
  let lastUpdateAudioTime = null;
  let energy = 0;
  let scoreDipUntil = 0;
  let duckUntil = 0;
  let duckDepth = 1;
  let lastControlTime = -Infinity;
  let lastMeterTime = -Infinity;
  let masterTarget = -1;
  let stepSide = 1;
  let finishedAt = -Infinity;
  let bucket = 45;
  let bucketTime = 0;
  const voices = new Set();
  const previousShutters = new Map();
  const recentEvents = new Map();
  const motorCandidates = [];
  const paramTargets = new WeakMap();
  const counters = {
    starts: 0, contexts: 0, events: 0, played: 0, dropped: 0,
    steals: 0, scoreLoopStarts: 0, clockResets: 0, renderGaps: 0,
    longestRenderGap: 0, pauses: 0,
    failures: 0, maxVoices: 0, maxTransientSources: 0,
    createdNodes: 0, createdSources: 0, peak: 0, rms: 0,
    peakEver: 0, lastError: '', warnings: 0,
  };

  function random() {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  }

  function recordFailure(error) {
    counters.failures++;
    counters.lastError = String(error?.message || error || 'Audio error').slice(0, 180);
    // A malfunctioning sound graph must never become a malfunctioning game.
    if (counters.failures > 8) {
      disabled = true;
      try { clearVoices(); } catch { /* The emergency path must also be safe. */ }
      try { syncMaster(); } catch { /* A closed device cannot affect gameplay. */ }
    }
  }

  function own(node, list) {
    counters.createdNodes++;
    list.push(node);
    return node;
  }

  function gain(value, list) {
    const node = own(context.createGain(), list);
    node.gain.value = value;
    return node;
  }

  function filter(type, frequency, q, list) {
    const node = own(context.createBiquadFilter(), list);
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    return node;
  }

  function panner(value, list) {
    if (typeof context.createStereoPanner !== 'function') return gain(1, list);
    const node = own(context.createStereoPanner(), list);
    node.pan.value = clamp(value, -1, 1);
    return node;
  }

  function setTarget(param, value, now, smoothing = 0.035) {
    if (!param || !Number.isFinite(value)) return;
    const previous = paramTargets.get(param);
    if (previous && Math.abs(previous.value - value) < 0.00015 && now - previous.time < 0.3) return;
    if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(now);
    else param.cancelScheduledValues(now);
    param.setTargetAtTime(value, now, Math.max(0.004, smoothing));
    paramTargets.set(param, { value, time: now });
  }

  function syncMaster() {
    if (!graph || !context) return;
    const target = muted || effectivePause || disposed || disabled ? 0 : volume;
    if (masterTarget === target) return;
    masterTarget = target;
    const now = context.currentTime;
    const param = graph.master.gain;
    if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(now);
    else {
      param.cancelScheduledValues(now);
      param.setValueAtTime(param.value, now);
    }
    // A short ramp reaches true zero: muting does not leave a decaying residue.
    param.linearRampToValueAtTime(target, now + (target === 0 ? 0.008 : 0.025));
  }

  function makeNoise(seconds, type, channels = 1) {
    const length = Math.max(128, Math.ceil(context.sampleRate * seconds));
    const buffer = context.createBuffer(channels, length, context.sampleRate);
    for (let channel = 0; channel < channels; channel++) {
      const data = buffer.getChannelData(channel);
      let slow = 0;
      let slower = 0;
      let grit = 0;
      for (let i = 0; i < length; i++) {
        const white = random() * 2 - 1;
        slow = slow * 0.97 + white * 0.03;
        slower = slower * 0.997 + white * 0.003;
        if (random() < 0.003) grit = 0.3 + random() * 0.7;
        else grit *= 0.991;
        data[i] = type === 'air' ? white * 0.48
          : type === 'grit' ? clamp((white * 0.3 + slow * 1.7) * (0.38 + grit), -0.8, 0.8)
          : clamp(slow * 2.3 + slower * 4.0 + white * 0.08, -0.85, 0.85);
      }
      // The loops contain no hard boundary clicks.
      const edge = Math.min(512, length >> 3);
      for (let i = 0; i < edge; i++) {
        const fade = Math.sin(i / edge * Math.PI * 0.5);
        data[i] *= fade;
        data[length - 1 - i] *= fade;
      }
    }
    return buffer;
  }

  function makeRoomImpulse() {
    const duration = 0.74;
    const length = Math.ceil(context.sampleRate * duration);
    const buffer = context.createBuffer(2, length, context.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let low = 0;
      for (let i = 0; i < length; i++) {
        low = low * 0.71 + (random() * 2 - 1) * 0.29;
        const time = i / context.sampleRate;
        data[i] = low * Math.exp(-time * 9) * 0.009 * Math.min(1, time / 0.015);
      }
      // A few offset early reflections suggest a depot without smearing contact.
      for (const [time, amount] of [[0.023, 0.17], [0.041, -0.11], [0.067, 0.075], [0.113, 0.035]]) {
        data[Math.min(length - 1, Math.floor((time + channel * 0.003) * context.sampleRate))] += amount;
      }
    }
    return buffer;
  }

  function bandpassSample(frequency, q) {
    const w = Math.PI * 2 * frequency / context.sampleRate;
    const alpha = Math.sin(w) / (2 * q);
    const a0 = 1 + alpha;
    const b0 = alpha / a0;
    const a1 = -2 * Math.cos(w) / a0;
    const a2 = (1 - alpha) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    return value => {
      const result = b0 * value - b0 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = value; y2 = y1; y1 = result;
      return result;
    };
  }

  function makeRhythm(kind, steps) {
    // These are actual PCM layers, not a render-thread sequence of future notes.
    // Once started, the browser's audio clock continues them through RAF stalls.
    const rate = context.sampleRate;
    const length = Math.ceil(EIGHTH * 16 * rate);
    const buffer = context.createBuffer(2, length, rate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);
    const pink = graph.buffers.pink.getChannelData(0);
    const grit = graph.buffers.grit.getChannelData(0);
    for (let hit = 0; hit < steps.length; hit++) {
      const position = Math.floor(steps[hit] * EIGHTH * rate);
      const duration = kind === 'body' ? 0.23 : kind === 'brush' ? 0.14 : 0.22;
      const frames = Math.ceil(duration * rate);
      const offset = Math.floor(random() * Math.max(1, pink.length - frames - 2));
      const gritOffset = Math.floor(random() * Math.max(1, grit.length - frames - 2));
      const bodyNoise = bandpassSample(kind === 'body' ? 210 : kind === 'brush' ? 820 : 420, kind === 'brush' ? 0.55 : 0.9);
      const upperNoise = bandpassSample(1120, 0.85);
      const pan = kind === 'body' ? (hit % 2 ? -0.09 : 0.07) : (hit % 2 ? 0.3 : -0.27);
      const leftScale = Math.sqrt((1 - pan) / 2);
      const rightScale = Math.sqrt((1 + pan) / 2);
      const velocity = 0.92 + random() * 0.16;
      let angle = 0;
      let low = 0;
      const smoothing = 1 - Math.exp(-Math.PI * 2 * 180 / rate);
      for (let i = 0; i < frames; i++) {
        const t = i / rate;
        let sample;
        if (kind === 'body') {
          angle += Math.PI * 2 * (43 + 48 * Math.exp(-t / 0.045)) / rate;
          const triangle = Math.asin(Math.sin(angle)) * 2 / Math.PI;
          low += (triangle - low) * smoothing;
          const envelope = (1 - Math.exp(-t / 0.003)) * Math.exp(-t / 0.055);
          sample = (low * 0.84 + bodyNoise(pink[offset + i]) * 0.55) * envelope;
        } else if (kind === 'brush') {
          const envelope = (1 - Math.exp(-t / 0.004)) * Math.exp(-t / 0.031);
          sample = bodyNoise(pink[offset + i]) * envelope;
        } else {
          const envelope = (1 - Math.exp(-t / 0.002)) * Math.exp(-t / 0.044);
          const flutter = 0.68 + 0.32 * Math.cos(t * 95) ** 2;
          sample = (bodyNoise(grit[gritOffset + i]) + upperNoise(pink[offset + i]) * 0.3) * envelope * flutter;
        }
        const index = (position + i) % length;
        left[index] += sample * velocity * leftScale;
        right[index] += sample * velocity * rightScale;
      }
    }
    let peak = 0;
    for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
    const normalization = peak > 0.00001 ? 0.78 / peak : 1;
    for (let i = 0; i < length; i++) {
      left[i] *= normalization;
      right[i] *= normalization;
    }
    return buffer;
  }

  function rhythmLoop(buffer, at) {
    const source = own(context.createBufferSource(), graph.nodes);
    counters.createdSources++;
    source.buffer = buffer;
    source.loop = true;
    const level = gain(0, graph.nodes);
    source.connect(level);
    level.connect(graph.music);
    source.start(at);
    graph.sources.push(source);
    counters.scoreLoopStarts++;
    return { source, level };
  }

  function continuousNoise(buffer, bus, type, frequency, q, pan = 0) {
    const nodes = graph.nodes;
    const source = own(context.createBufferSource(), nodes);
    counters.createdSources++;
    source.buffer = buffer;
    source.loop = true;
    const tone = filter(type, frequency, q, nodes);
    const level = gain(0, nodes);
    const position = panner(pan, nodes);
    source.connect(tone);
    tone.connect(level);
    level.connect(position);
    position.connect(bus);
    source.start(context.currentTime, random() * Math.max(0.01, buffer.duration - 0.01));
    graph.sources.push(source);
    return { source, tone, level, position };
  }

  function continuousTone(bus, type, frequency, cutoff, detune = 0, pan = 0) {
    const nodes = graph.nodes;
    const source = own(context.createOscillator(), nodes);
    counters.createdSources++;
    source.type = type;
    source.frequency.value = frequency;
    source.detune.value = detune;
    const tone = filter('lowpass', cutoff, 0.5, nodes);
    const level = gain(0, nodes);
    const position = panner(pan, nodes);
    source.connect(tone);
    tone.connect(level);
    level.connect(position);
    position.connect(bus);
    source.start();
    graph.sources.push(source);
    return { source, tone, level, position };
  }

  function buildGraph() {
    graph = { nodes: [], sources: [], motors: [], pads: [], rhythm: [], buffers: {} };
    const nodes = graph.nodes;
    const mix = gain(0.82, nodes);
    const highpass = filter('highpass', 24, 0.65, nodes);
    const saturator = own(context.createWaveShaper(), nodes);
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) {
      const x = i * 2 / (curve.length - 1) - 1;
      curve[i] = Math.tanh(x * 1.35) / Math.tanh(1.35) * 0.86;
    }
    saturator.curve = curve;
    saturator.oversample = '2x';
    const compressor = own(context.createDynamicsCompressor(), nodes);
    compressor.threshold.value = -18;
    compressor.knee.value = 16;
    compressor.ratio.value = 5;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.17;
    graph.master = gain(0, nodes);
    graph.analyser = own(context.createAnalyser(), nodes);
    graph.analyser.fftSize = 512;
    graph.meter = new Float32Array(512);
    mix.connect(highpass);
    highpass.connect(saturator);
    saturator.connect(compressor);
    compressor.connect(graph.master);
    graph.master.connect(graph.analyser);
    graph.analyser.connect(context.destination);

    graph.effects = gain(0.84, nodes);
    graph.ambience = gain(0.62, nodes);
    graph.music = gain(0.78, nodes);
    graph.musicDuck = gain(1, nodes);
    graph.effects.connect(mix);
    graph.ambience.connect(mix);
    graph.music.connect(graph.musicDuck);
    graph.musicDuck.connect(mix);

    const room = own(context.createConvolver(), nodes);
    room.normalize = false;
    room.buffer = makeRoomImpulse();
    const roomSend = gain(0.18, nodes);
    const roomCut = filter('lowpass', 2500, 0.5, nodes);
    const roomReturn = gain(0.25, nodes);
    graph.effects.connect(roomSend);
    roomSend.connect(room);
    room.connect(roomCut);
    roomCut.connect(roomReturn);
    roomReturn.connect(mix);

    graph.buffers.air = makeNoise(3.73, 'air', 2);
    graph.buffers.pink = makeNoise(3.19, 'pink');
    graph.buffers.grit = makeNoise(2.87, 'grit');
    graph.wind = continuousNoise(graph.buffers.air, graph.ambience, 'bandpass', 900, 0.45);
    graph.hinge = continuousNoise(graph.buffers.grit, graph.ambience, 'bandpass', 180, 1.8);
    graph.hingeBody = continuousTone(graph.ambience, 'sawtooth', 39, 180);
    graph.slide = continuousNoise(graph.buffers.pink, graph.ambience, 'bandpass', 620, 0.8);
    for (let i = 0; i < 2; i++) {
      graph.motors.push({
        noise: continuousNoise(graph.buffers.pink, graph.ambience, 'bandpass', 155 + i * 19, 1.2),
        body: continuousTone(graph.ambience, 'sawtooth', 38 + i * 3.3, 170, i ? 7 : -5),
      });
    }
    const types = ['triangle', 'sawtooth', 'sawtooth', 'triangle'];
    for (let i = 0; i < 4; i++) {
      graph.pads.push(continuousTone(graph.music, types[i], ROOTS[0] * [1, 2.002, 3, 3.36][i], 360, [-4, 5, -7, 3][i], [-0.12, 0.18, -0.3, 0.3][i]));
    }
    const rhythmBuffers = [
      makeRhythm('body', [0, 8]),
      makeRhythm('body', [3, 6, 11, 14]),
      makeRhythm('brush', [2, 5, 7, 10, 13, 15]),
      makeRhythm('rack', [4, 12, 15]),
    ];
    scoreEpoch = context.currentTime + 0.025;
    for (const buffer of rhythmBuffers) graph.rhythm.push(rhythmLoop(buffer, scoreEpoch));
    syncMaster();
  }

  function sourceCount() {
    let count = 0;
    for (const voice of voices) count += voice.sources.length;
    return count;
  }

  function reservedCount() {
    let count = 0;
    for (const voice of voices) count += voice.budget;
    return count;
  }

  function stopVoice(voice) {
    if (!voice || voice.dead) return;
    voice.dead = true;
    voices.delete(voice);
    for (const source of voice.sources) {
      source.onended = null;
      try { source.stop(); } catch { /* Already ended or not started. */ }
    }
    for (const node of voice.nodes) {
      try { node.disconnect(); } catch { /* Disposal is idempotent. */ }
    }
  }

  function clearVoices(group = null) {
    for (const voice of [...voices]) if (!group || voice.group === group) stopVoice(voice);
  }

  function voice(type, priority, duration, level, pan, at, group = 'effect', budget = 3, attack = 0.003) {
    const now = context.currentTime;
    // Critical contacts may take an old decorative tail; decorative hits never
    // displace a warning or a fresh physical impact.
    while (voices.size >= MAX_VOICES || reservedCount() + budget > MAX_TRANSIENT_SOURCES) {
      let candidate = null;
      for (const old of voices) {
        if (old.priority > priority) continue;
        if (!candidate || old.priority < candidate.priority || (old.priority === candidate.priority && old.at < candidate.at)) candidate = old;
      }
      if (!candidate) { counters.dropped++; return null; }
      stopVoice(candidate);
      counters.steals++;
    }
    const result = {
      type, priority, group, budget, at: Math.max(now, at),
      end: Math.max(now, at) + duration, nodes: [], sources: [], ended: 0,
      built: false, dead: false,
    };
    result.output = gain(0, result.nodes);
    const position = panner(pan, result.nodes);
    result.output.connect(position);
    position.connect(group === 'score' ? graph.music : graph.effects);
    const env = result.output.gain;
    env.setValueAtTime(0, result.at);
    env.linearRampToValueAtTime(Math.max(0.0001, level), result.at + attack);
    env.exponentialRampToValueAtTime(0.0001, result.end);
    env.setValueAtTime(0, result.end + 0.003);
    voices.add(result);
    counters.maxVoices = Math.max(counters.maxVoices, voices.size);
    return result;
  }

  function registerSource(v, source, at, end, offset = undefined) {
    v.sources.push(source);
    counters.createdSources++;
    source.onended = () => {
      if (v.dead) return;
      v.ended++;
      if (v.built && v.ended >= v.sources.length) stopVoice(v);
    };
    if (offset === undefined) source.start(at);
    else source.start(at, offset);
    source.stop(end);
    counters.maxTransientSources = Math.max(counters.maxTransientSources, sourceCount());
  }

  function finishVoice(v) {
    if (!v) return;
    v.built = true;
    if (!v.sources.length || v.ended >= v.sources.length) stopVoice(v);
  }

  function noiseLayer(v, name, frequency, q, weight = 1, options = {}) {
    const duration = Math.min(v.end - v.at, options.duration || v.end - v.at);
    const source = own(context.createBufferSource(), v.nodes);
    source.buffer = graph.buffers[name];
    const tone = filter(options.type || 'bandpass', frequency, q, v.nodes);
    const amplitude = gain(weight, v.nodes);
    if (options.endFrequency) tone.frequency.exponentialRampToValueAtTime(Math.max(25, options.endFrequency), v.at + duration);
    // Short layers fade independently of the longer material body.
    amplitude.gain.setValueAtTime(weight, v.at);
    amplitude.gain.exponentialRampToValueAtTime(0.0001, v.at + duration);
    source.connect(tone);
    tone.connect(amplitude);
    amplitude.connect(v.output);
    const offset = random() * Math.max(0, source.buffer.duration - duration - 0.02);
    registerSource(v, source, v.at, v.at + duration + 0.003, offset);
  }

  function toneLayer(v, type, from, to, weight, options = {}) {
    const duration = Math.min(v.end - v.at, options.duration || v.end - v.at);
    const source = own(context.createOscillator(), v.nodes);
    source.type = type;
    source.frequency.setValueAtTime(Math.max(20, from), v.at);
    source.frequency.exponentialRampToValueAtTime(Math.max(20, to), v.at + duration * 0.86);
    const tone = filter('lowpass', options.cutoff || 230, 0.5, v.nodes);
    const amplitude = gain(0, v.nodes);
    amplitude.gain.setValueAtTime(0, v.at);
    amplitude.gain.linearRampToValueAtTime(weight, v.at + 0.004);
    if (options.double) {
      amplitude.gain.exponentialRampToValueAtTime(Math.max(0.0001, weight * 0.12), v.at + 0.022);
      amplitude.gain.linearRampToValueAtTime(weight * 0.48, v.at + 0.037);
    }
    amplitude.gain.exponentialRampToValueAtTime(0.0001, v.at + duration);
    source.connect(tone);
    tone.connect(amplitude);
    amplitude.connect(v.output);
    registerSource(v, source, v.at, v.at + duration + 0.003);
  }

  function spatial(event) {
    const x = finite(event.x, listener.x) - listener.x;
    const y = finite(event.y, listener.y) - listener.y;
    const z = finite(event.z, listener.z) - listener.z;
    const distance = Math.hypot(x, y, z);
    return { pan: clamp(x / 15, -0.8, 0.8), level: 1 / (1 + (distance / 24) ** 2), distance };
  }

  function duck(depth, duration, now) {
    duckDepth = now < duckUntil ? Math.min(duckDepth, depth) : depth;
    duckUntil = Math.max(duckUntil, now + duration);
    setTarget(graph.musicDuck.gain, duckDepth, now, 0.008);
  }

  function admit(event, now) {
    bucket = Math.min(45, bucket + Math.max(0, now - bucketTime) * 36);
    bucketTime = now;
    const cooldowns = {
      step: 0.065, jump: 0.08, grab: 0.065, release: 0.065,
      land: 0.11, doorImpact: 0.13, slam: 0.12, fall: 0.2, shutterWarning: 0.4,
      turnaround: 1.5, finish: 1.5,
    };
    const key = event.type === 'slam' || event.type === 'doorImpact' || event.type === 'shutterWarning'
      ? `${event.type}:${event.doorId || Math.round(finite(event.z))}` : event.type;
    const last = recentEvents.get(key) ?? -Infinity;
    const critical = event.type === 'shutterWarning' || event.type === 'slam' || event.type === 'turnaround';
    // Preserve a little admission capacity for the information that prevents a
    // collision, even if a faulty emitter floods the frame with ordinary steps.
    if (now - last < (cooldowns[event.type] ?? 0.1) || bucket < (critical ? 1 : 5)) return false;
    bucket--;
    recentEvents.set(key, now);
    if (recentEvents.size > 64) recentEvents.delete(recentEvents.keys().next().value);
    return true;
  }

  function materialEvent(event) {
    if (!event || typeof event.type !== 'string') return;
    if (event.type === 'checkpoint') return; // No reward ping.
    const now = context.currentTime;
    if (!admit(event, now)) { counters.dropped++; return; }
    const s = clamp(event.strength === undefined ? 0.55 : event.strength);
    const position = spatial(event);
    if (position.distance > 85) { counters.dropped++; return; }
    const at = now + 0.001;
    const level = position.level;
    let v = null;
    let door = null;
    if (event.doorId) door = stateDoors.find(item => item.id === event.doorId);
    const mass = clamp(Math.sqrt(Math.max(0.6, finite(door?.mass, 1))), 0.75, 2.6);
    switch (event.type) {
      case 'step':
        stepSide *= -1;
        v = voice('step', 1, 0.115, (0.11 + s * 0.09) * level, position.pan + stepSide * 0.055, at, 'effect', 2);
        if (v) {
          noiseLayer(v, 'pink', 640 + random() * 120, 0.7, 0.95, { duration: 0.085 });
          toneLayer(v, 'triangle', stepSide > 0 ? 100 : 91, 48, 0.55, { duration: 0.075, cutoff: 180 });
        }
        break;
      case 'jump':
        v = voice('jump', 2, 0.16, 0.15 * level, position.pan, at, 'effect', 2);
        if (v) {
          noiseLayer(v, 'grit', 470, 0.6, 0.9, { duration: 0.09, endFrequency: 900 });
          noiseLayer(v, 'air', 1400, 0.6, 0.27, { duration: 0.14 });
        }
        break;
      case 'grab':
        v = voice('grab', 5, 0.24, (0.24 + s * 0.06) * level, position.pan, at);
        if (v) {
          noiseLayer(v, 'grit', 740, 0.8, 1.1, { duration: 0.19, endFrequency: 410 });
          noiseLayer(v, 'air', 1900, 0.8, 0.28, { duration: 0.04 });
          toneLayer(v, 'triangle', 112 / mass, 61 / mass, 0.7, { duration: 0.18, cutoff: 260, double: true });
        }
        duck(0.63, 0.11, now);
        break;
      case 'release':
        v = voice('release', 3, 0.16, (0.16 + s * 0.06) * level, position.pan, at, 'effect', 2);
        if (v) {
          noiseLayer(v, 'pink', 1300, 0.65, 1.05, { endFrequency: 560 });
          noiseLayer(v, 'air', 2300, 0.6, 0.24, { duration: 0.035 });
        }
        break;
      case 'land':
        v = voice('land', 4, 0.23 + s * 0.13, (0.19 + s * 0.29) * level, position.pan, at);
        if (v) {
          noiseLayer(v, 'pink', 480, 0.6, 1.1, { duration: 0.23, endFrequency: 230 });
          toneLayer(v, 'sine', 103, 39, 1.0, { duration: 0.16 + s * 0.1, cutoff: 155 });
          noiseLayer(v, 'grit', 1100, 0.7, 0.5, { duration: 0.12, endFrequency: 590 });
        }
        if (s > 0.4) duck(0.7, 0.13, now);
        break;
      case 'slam':
        v = voice('slam', 7, 0.75 + s * 0.25, (0.34 + s * 0.2) * level, position.pan, at);
        if (v) {
          noiseLayer(v, 'pink', 190 / mass, 1.1, 1.4, { endFrequency: 72 });
          noiseLayer(v, 'grit', 570 / mass, 2.1, 1.05, { duration: 0.62, endFrequency: 270 / mass });
          toneLayer(v, 'triangle', 78 / mass, 28, 1.0, { duration: 0.35, cutoff: 210 });
        }
        duck(0.38, 0.27, now);
        break;
      case 'doorImpact':
        v = voice('doorImpact', 4, 0.3 + s * 0.15, (0.15 + s * 0.15) * level, position.pan, at, 'effect', 2);
        if (v) {
          noiseLayer(v, 'grit', 370 / mass, 1.2, 1.2, { endFrequency: 180 / mass });
          toneLayer(v, 'triangle', 95 / mass, 37, 0.7, { duration: 0.2, cutoff: 210 });
        }
        if (s > 0.6) duck(0.76, 0.09, now);
        break;
      case 'fall':
        v = voice('fall', 3, 0.32, 0.18, 0, at, 'effect', 1);
        if (v) noiseLayer(v, 'pink', 230, 0.65, 1, { endFrequency: 65 });
        scoreDipUntil = now + 0.65;
        break;
      case 'shutterWarning':
        v = voice('shutterWarning', 6, 0.48, 0.27 * level, position.pan, at);
        if (v) {
          noiseLayer(v, 'grit', 290, 1.1, 1.2, { endFrequency: 480 });
          toneLayer(v, 'sawtooth', 41, 64, 0.46, { cutoff: 190, duration: 0.46 });
          noiseLayer(v, 'pink', 820, 0.7, 0.32, { duration: 0.07 });
        }
        counters.warnings++;
        duck(0.5, 0.32, now);
        break;
      case 'turnaround':
        v = voice('turnaround', 8, 1.45, 0.37, position.pan * 0.3, at);
        if (v) {
          toneLayer(v, 'sawtooth', 104, 24, 0.74, { cutoff: 270, duration: 1.3 });
          noiseLayer(v, 'pink', 960, 0.65, 0.95, { duration: 1.2, endFrequency: 150 });
          noiseLayer(v, 'grit', 175, 1.3, 0.9, { duration: 1.4, endFrequency: 60 });
        }
        phase = 'return';
        duck(0.27, 0.75, now);
        for (const motor of graph.motors) {
          setTarget(motor.body.level.gain, 0, now, 0.02);
          setTarget(motor.noise.level.gain, 0, now, 0.02);
        }
        break;
      case 'finish':
        v = voice('finish', 3, 0.5, 0.12, 0, at, 'effect', 1, 0.015);
        if (v) noiseLayer(v, 'pink', 700, 0.6, 1, { endFrequency: 160 });
        finishedAt = now;
        for (const layer of graph.rhythm) setTarget(layer.level.gain, 0, now, 0.025);
        break;
      default:
        break;
    }
    if (v) {
      finishVoice(v);
      counters.played++;
    }
  }

  function changePause() {
    const next = manualPause || simulationPause;
    if (next === effectivePause) return;
    effectivePause = next;
    if (next) {
      counters.pauses++;
      clearVoices();
    }
    syncMaster();
  }

  function updateMotors(state, dt, now, audible) {
    motorCandidates.length = 0;
    const shutters = Array.isArray(state.shutters) ? state.shutters : [];
    for (const shutter of shutters) {
      const opening = clamp(shutter.opening);
      const old = previousShutters.get(shutter.id);
      previousShutters.set(shutter.id, opening);
      if (old === undefined || shutter.jammed || !audible) continue;
      const difference = Math.abs(opening - old);
      // A checkpoint jump is a restoration, not a motor moving at huge speed.
      if (difference > 0.4) continue;
      const motion = clamp(difference / Math.max(0.008, dt) * 1.1);
      if (motion < 0.005) continue;
      const position = spatial(shutter);
      if (position.distance > 65) continue;
      motorCandidates.push({ motion, position, score: motion * position.level, closing: opening < old });
    }
    if (previousShutters.size > 64) previousShutters.clear();
    motorCandidates.sort((a, b) => b.score - a.score);
    for (let i = 0; i < graph.motors.length; i++) {
      const motor = graph.motors[i];
      const candidate = motorCandidates[i];
      const strength = candidate ? candidate.score : 0;
      setTarget(motor.noise.level.gain, strength * 0.085, now, 0.08);
      setTarget(motor.body.level.gain, strength * 0.015, now, 0.1);
      if (candidate) {
        const frequency = (candidate.closing ? 44 : 37) + candidate.motion * 9;
        setTarget(motor.body.source.frequency, frequency + i * 1.7, now, 0.09);
        setTarget(motor.noise.tone.frequency, 150 + candidate.motion * 210, now, 0.08);
        setTarget(motor.noise.position.pan, candidate.position.pan, now, 0.07);
        setTarget(motor.body.position.pan, candidate.position.pan, now, 0.07);
      }
    }
  }

  function updateGraph(state, dt) {
    const now = context.currentTime;
    for (const old of voices) if (now > old.end + 0.08) stopVoice(old);
    const player = state.player || {};
    listener.x = finite(player.x);
    listener.y = finite(player.y);
    listener.z = finite(player.z);
    stateDoors = Array.isArray(state.doors) ? state.doors : [];
    const previousMode = mode;
    mode = state.mode || 'playing';
    phase = state.phase === 'return' ? 'return' : 'outbound';
    simulationPause = mode === 'paused';
    changePause();
    if (mode === 'playing' && previousMode !== 'playing' && previousMode !== 'paused') {
      finishedAt = -Infinity;
      scoreDipUntil = 0;
    }
    if (phase !== lastPhase) {
      lastPhase = phase;
      lastControlTime = -Infinity;
    }
    if (effectivePause || context.state !== 'running') {
      lastUpdateAudioTime = null;
      return;
    }
    if (lastUpdateAudioTime !== null) {
      const gap = now - lastUpdateAudioTime;
      if (gap > 0.25) counters.renderGaps++;
      counters.longestRenderGap = Math.max(counters.longestRenderGap, gap);
    }
    lastUpdateAudioTime = now;
    beat = Math.floor(Math.max(0, now - scoreEpoch) / EIGHTH);
    const audible = mode === 'playing' || mode === 'won';
    const speed = Math.hypot(finite(player.vx), finite(player.vy), finite(player.vz));
    const desiredEnergy = audible ? clamp(clamp(state.flow) * 0.7 + clamp(speed / 23) * 0.25 + clamp(finite(state.chain) / 10) * 0.12) : 0;
    energy += (desiredEnergy - energy) * (1 - Math.exp(-Math.min(0.1, dt) / 0.75));
    // A return phase is not permission to silence a shutter that still moves.
    // Actual movement/jam state, supplied by simulation, always wins.
    updateMotors(state, dt, now, audible);
    if (now - lastControlTime >= 1 / 30) {
      lastControlTime = now;
      const air = audible ? clamp((speed - 3) / 28) : 0;
      setTarget(graph.wind.level.gain, air ** 1.5 * (player.grounded ? 0.085 : 0.14), now, 0.09);
      setTarget(graph.wind.tone.frequency, 450 + air * 1900, now, 0.12);
      const door = player.attached ? stateDoors.find(item => item.id === player.attached) : null;
      const angular = door ? clamp(Math.abs(finite(door.omega)) / 3.4) : 0;
      const mass = door ? clamp(Math.sqrt(Math.max(0.6, finite(door.mass, 1))), 0.75, 2.6) : 1;
      setTarget(graph.hinge.level.gain, audible && door ? 0.018 + angular * 0.15 : 0, now, 0.035);
      setTarget(graph.hinge.tone.frequency, (120 + angular * 270) / mass, now, 0.065);
      setTarget(graph.hingeBody.level.gain, audible && door ? 0.004 + angular * 0.02 : 0, now, 0.045);
      setTarget(graph.hingeBody.source.frequency, (31 + angular * 28) / mass, now, 0.065);
      const skid = audible && player.grounded && player.slide ? clamp(speed / 15) : 0;
      setTarget(graph.slide.level.gain, skid * 0.16, now, 0.025);
      setTarget(graph.slide.tone.frequency, 370 + skid * 800, now, 0.06);

      const root = ROOTS[Math.floor(beat / 16) % ROOTS.length];
      const intervals = phase === 'return' ? [1, 2.002, 3, 4.5] : [1, 2.002, 3, 3.364];
      const exitTail = mode === 'won' ? Math.max(0.1, Math.exp(-Math.max(0, now - finishedAt) / 4)) : 1;
      const musicLevel = audible ? (0.4 + energy * 0.6) * exitTail * (now < scoreDipUntil ? 0.35 : 1) : 0;
      for (let i = 0; i < graph.pads.length; i++) {
        const pad = graph.pads[i];
        setTarget(pad.source.frequency, root * intervals[i], now, 0.7);
        setTarget(pad.tone.frequency, 250 + energy * 360 + (phase === 'return' ? 120 : 0) + Math.sin(now * 0.21 + i) * 35, now, 0.3);
        setTarget(pad.level.gain, [0.045, 0.023, 0.021, 0.022][i] * musicLevel, now, 0.5);
      }
      const rhythmLevel = mode === 'playing' ? (now < scoreDipUntil ? 0.22 : 1) : 0;
      const layers = [
        0.12 + energy * 0.08,
        clamp((energy - 0.12) / 0.64) * 0.17,
        clamp((energy - 0.27) / 0.64) * 0.11,
        clamp((energy - 0.5) / 0.45) * 0.095,
      ];
      for (let i = 0; i < graph.rhythm.length; i++) {
        setTarget(graph.rhythm[i].level.gain, layers[i] * rhythmLevel, now, 0.13);
      }
      setTarget(graph.musicDuck.gain, now < duckUntil ? duckDepth : 1, now, now < duckUntil ? 0.01 : 0.16);
    }
    if (now - lastMeterTime > 0.25) {
      lastMeterTime = now;
      graph.analyser.getFloatTimeDomainData(graph.meter);
      let peak = 0;
      let squares = 0;
      for (const sample of graph.meter) { peak = Math.max(peak, Math.abs(sample)); squares += sample * sample; }
      counters.peak = peak;
      counters.peakEver = Math.max(counters.peakEver, peak);
      counters.rms = Math.sqrt(squares / graph.meter.length);
    }
  }

  function start() {
    counters.starts++;
    if (disposed || disabled) return Promise.resolve(false);
    if (startPromise) return startPromise;
    try {
      if (!context) {
        const Constructor = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Constructor) { available = false; return Promise.resolve(false); }
        available = true;
        // Construction and resume happen synchronously inside the user gesture.
        context = new Constructor({ latencyHint: 'interactive' });
        counters.contexts++;
        buildGraph();
        context.onstatechange = () => {
          if (disposed) return;
          if (context.state !== 'running') clearVoices();
        };
      }
      if (context.state === 'closed') { disabled = true; return Promise.resolve(false); }
      const resuming = context.state !== 'running';
      const resume = resuming ? context.resume() : Promise.resolve();
      startPromise = Promise.resolve(resume).then(() => {
        if (disposed) return false;
        ready = context.state === 'running';
        syncMaster();
        return ready;
      }).catch(error => {
        recordFailure(error);
        ready = false;
        return false;
      }).finally(() => { startPromise = null; });
      return startPromise;
    } catch (error) {
      recordFailure(error);
      ready = false;
      disabled = true;
      destroyGraph();
      if (context && context.state !== 'closed') {
        try { Promise.resolve(context.close()).catch(() => {}); } catch { /* No usable device. */ }
      }
      return Promise.resolve(false);
    }
  }

  function update(state, dt) {
    if (disposed || disabled || !ready || !graph || !state) return;
    try { updateGraph(state, clamp(finite(dt, 1 / 60), 0.001, 0.1)); }
    catch (error) { recordFailure(error); }
  }

  function event(value) {
    counters.events++;
    if (disposed || disabled || !ready || !graph || effectivePause || context.state !== 'running') return;
    try { materialEvent(value); }
    catch (error) { recordFailure(error); }
  }

  function setMuted(value) {
    muted = Boolean(value);
    if (disposed) return;
    try { syncMaster(); } catch (error) { recordFailure(error); }
  }

  function setVolume(value) {
    volume = clamp(finite(Number(value), volume));
    if (disposed) return;
    try { syncMaster(); } catch (error) { recordFailure(error); }
  }

  function setPaused(value) {
    manualPause = Boolean(value);
    if (disposed) return;
    try { changePause(); } catch (error) { recordFailure(error); }
  }

  function destroyGraph() {
    clearVoices();
    if (context) context.onstatechange = null;
    if (graph) {
      for (const source of graph.sources) {
        try { source.stop(); } catch { /* Already ended. */ }
      }
      for (const node of graph.nodes) {
        try { node.disconnect(); } catch { /* Already disconnected. */ }
      }
      graph = null;
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    ready = false;
    destroyGraph();
    previousShutters.clear();
    recentEvents.clear();
    stateDoors = [];
    if (context && context.state !== 'closed') {
      try { Promise.resolve(context.close()).catch(() => {}); } catch { /* Closing is best effort. */ }
    }
  }

  function getStats() {
    return {
      available, started: ready, disposed, disabled,
      contextState: context?.state || 'not-created',
      muted, volume, paused: effectivePause, mode, phase,
      voices: voices.size, transientSources: sourceCount(),
      persistentSources: graph?.sources.length || 0,
      maxVoicesAllowed: MAX_VOICES,
      maxTransientSourcesAllowed: MAX_TRANSIENT_SOURCES,
      scoreMode: 'audio-clock-loops', rhythmicLoops: graph?.rhythm.length || 0,
      schedulerLookahead: 0, energy,
      baseLatency: finite(context?.baseLatency),
      ...counters,
    };
  }

  return { start, update, event, setMuted, setVolume, setPaused, dispose, getStats };
}
