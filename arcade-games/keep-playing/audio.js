// KEEP PLAYING: original procedural score and material sounds. No fetched assets.
// Audio is deliberately inert until start() is called from a user gesture.

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, Number.isFinite(x) ? x : a));
const finite = (x, fallback = 0) => Number.isFinite(x) ? x : fallback;
const midiHz = n => 440 * 2 ** ((n - 69) / 12);

function randomGenerator(seed) {
  let n = seed | 0;
  return () => {
    n ^= n << 13; n ^= n >>> 17; n ^= n << 5;
    return (n >>> 0) / 4294967296;
  };
}

const HARMONY = [
  { bass: 38, notes: [50, 57, 60, 64] }, // Dm9
  { bass: 43, notes: [53, 57, 59, 64] }, // G13
  { bass: 36, notes: [48, 55, 59, 62] }, // Cmaj9
  { bass: 33, notes: [45, 55, 59, 60] }, // Am9
  { bass: 38, notes: [50, 57, 60, 64] },
  { bass: 43, notes: [53, 57, 59, 64] },
  { bass: 41, notes: [53, 57, 60, 64] }, // Fmaj9
  { bass: 36, notes: [48, 55, 57, 62] }, // C6/9
];
const OPEN_HARMONY = [
  { bass: 36, notes: [52, 55, 57, 62] },
  { bass: 41, notes: [53, 57, 60, 64] },
  { bass: 38, notes: [53, 57, 60, 64] },
  { bass: 43, notes: [53, 57, 59, 64] },
  { bass: 36, notes: [52, 55, 57, 62] },
  { bass: 33, notes: [52, 55, 59, 60] },
  { bass: 41, notes: [53, 57, 60, 64] },
  { bass: 36, notes: [52, 55, 57, 62] },
];
const MELODY = [64, 62, 60, 57, 59, 60, 62, 64];

export function createAudio() {
  let ctx = null;
  let graph = null;
  let bank = null;
  let unavailable = false;
  let disposed = false;
  let paused = false;
  let muted = false;
  let musicVolume = 0.55;
  let sfxVolume = 0.82;
  let scheduler = null;
  let suspendTimer = null;
  let nextStepTime = 0;
  let transportStep = 0;
  let lastElapsed = 0;
  let finished = false;
  let lastBrake = 0;
  let wheelDistance = 0;
  let wheelSide = 1;
  let shotEnergy = 0;
  let lastWheelTime = -10;
  let state = { speed: 0, brake: 0, combo: 0, chapter: 0, phase: 'playing', ballSpeed: 0 };
  const voices = new Set();
  const loops = [];
  const noteCache = new Map();
  const lastEvents = new Map();
  const eventRandom = randomGenerator(0x321ecab);
  const MAX_VOICES = 48;

  function buffer(seconds, fill, channels = 1) {
    const length = Math.ceil(seconds * ctx.sampleRate);
    const result = ctx.createBuffer(channels, length, ctx.sampleRate);
    for (let channel = 0; channel < channels; channel++) {
      const data = result.getChannelData(channel);
      fill(data, ctx.sampleRate, channel);
    }
    return result;
  }

  function materialSound(kind, variant = 0) {
    const durations = { ball: 0.065, cushion: 0.12, pocket: 0.22, wall: 0.23, wheel: 0.055, grip: 0.19, scratch: 0.16, clap: 0.095, brush: 0.13, kick: 0.19 };
    return buffer(durations[kind], (data, sr) => {
      const rand = randomGenerator(0x53707 + variant * 1699 + kind.charCodeAt(0) * 1873);
      let low = 0;
      let previous = 0;
      let phase = 0;
      for (let i = 0; i < data.length; i++) {
        const t = i / sr;
        const noise = rand() * 2 - 1;
        low = low * 0.72 + noise * 0.28;
        const high = noise - low;
        let sample = 0;
        if (kind === 'ball') {
          sample = 0.72 * high * Math.exp(-t * 370)
            + 0.32 * Math.sin(TAU * (1430 + variant * 65) * t) * Math.exp(-t * 155)
            + 0.18 * Math.sin(TAU * 490 * t) * Math.exp(-t * 92);
        } else if (kind === 'cushion') {
          sample = 0.8 * low * Math.exp(-t * 83)
            + 0.35 * Math.sin(TAU * (175 + variant * 9) * t) * Math.exp(-t * 51);
        } else if (kind === 'pocket') {
          const drop = Math.max(0, t - 0.068);
          sample = 0.55 * low * Math.exp(-t * 52)
            + 0.32 * Math.sin(TAU * 265 * t) * Math.exp(-t * 65)
            + (t > 0.068 ? (0.4 * low + 0.28 * Math.sin(TAU * 128 * drop)) * Math.exp(-drop * 46) : 0)
            + high * 0.08 * Math.exp(-t * 23) * Math.sin(Math.min(1, t * 30) * Math.PI / 2);
        } else if (kind === 'wall') {
          sample = 0.5 * low * Math.exp(-t * 22)
            + 0.57 * Math.sin(TAU * (73 + variant * 3) * t) * Math.exp(-t * 27)
            + 0.22 * Math.sin(TAU * 153 * t) * Math.exp(-t * 42);
        } else if (kind === 'wheel') {
          sample = 0.64 * low * Math.exp(-t * 135)
            + 0.2 * Math.sin(TAU * (340 + variant * 21) * t) * Math.exp(-t * 115);
        } else if (kind === 'grip') {
          phase += TAU * (430 - 220 * Math.min(t / 0.19, 1)) / sr;
          const envelope = Math.sin(Math.PI * Math.min(t / 0.19, 1)) ** 1.5;
          sample = (0.57 * low + 0.12 * Math.sin(phase) + 0.11 * high) * envelope * Math.exp(-t * 9);
        } else if (kind === 'scratch') {
          sample = (0.64 * low + 0.14 * high) * Math.sin(Math.PI * Math.min(1, t / 0.16)) * Math.exp(-t * 17);
        } else if (kind === 'clap') {
          const pulse = Math.exp(-t * 260) + (t > 0.009 ? Math.exp(-(t - 0.009) * 300) : 0)
            + (t > 0.019 ? Math.exp(-(t - 0.019) * 145) : 0);
          sample = (high * 0.27 + low * 0.48) * pulse;
        } else if (kind === 'brush') {
          sample = (high * 0.29 + low * 0.18) * Math.exp(-t * 31) * Math.min(1, t * 1300);
        } else if (kind === 'kick') {
          phase += TAU * (49 + 30 * Math.exp(-t * 58)) / sr;
          sample = Math.sin(phase) * Math.exp(-t * 27) * Math.min(1, t * 900) + low * Math.exp(-t * 220) * 0.09;
        }
        // Remove DC and gently fade the last samples. Contact sounds have no ringing tail.
        const dcSafe = sample - previous * 0.025;
        previous = sample;
        const fade = Math.min(1, i / 12, (data.length - i - 1) / 96);
        data[i] = clamp(dcSafe * fade, -0.95, 0.95);
      }
    });
  }

  function noiseBuffer() {
    return buffer(2.7, (data, sr, channel) => {
      const rand = randomGenerator(0x91ac53 + channel * 499);
      let brown = 0;
      for (let i = 0; i < data.length; i++) {
        brown = brown * 0.985 + (rand() * 2 - 1) * 0.12;
        data[i] = Math.tanh(brown * 0.8 + (rand() * 2 - 1) * 0.095) * 0.95;
      }
      // Crossfade the loop boundary rather than leaving a periodic click.
      const blend = Math.min(2048, Math.floor(sr * 0.035));
      for (let i = 0; i < blend; i++) {
        const a = i / blend;
        data[data.length - blend + i] = data[data.length - blend + i] * (1 - a) + data[i] * a;
      }
    }, 2);
  }

  function pluckedNote(midi, bass = false) {
    const key = `${bass ? 'b' : 'g'}${midi}`;
    if (noteCache.has(key)) return noteCache.get(key);
    const sound = buffer(bass ? 0.75 : 0.86, (data, sr) => {
      const frequency = midiHz(midi);
      const rand = randomGenerator(0x41f39 + midi * 1723 + (bass ? 331 : 0));
      if (bass) {
        for (let i = 0; i < data.length; i++) {
          const t = i / sr;
          const p = TAU * frequency * t;
          const envelope = Math.min(1, t * 240) * Math.exp(-t * 6.8);
          data[i] = (Math.sin(p) * 0.72 + Math.sin(p * 2) * 0.16 + Math.sin(p * 3) * 0.055) * envelope
            + (rand() * 2 - 1) * 0.035 * Math.exp(-t * 180);
        }
      } else {
        // A damped, noise-excited string: guitar-like attack, no sine/chime voice.
        const period = Math.max(8, Math.round(sr / frequency - 0.5));
        const delay = new Float32Array(period);
        for (let i = 0; i < period; i++) delay[i] = (rand() * 2 - 1) * 0.9;
        let cursor = 0;
        let body = 0;
        for (let i = 0; i < data.length; i++) {
          const sample = delay[cursor];
          const next = (cursor + 1) % period;
          delay[cursor] = (sample + delay[next]) * 0.4983;
          cursor = next;
          body = body * 0.42 + sample * 0.58;
          const t = i / sr;
          const envelope = Math.min(1, t * 900) * Math.exp(-t * 4.8);
          data[i] = body * envelope;
        }
        let peak = 0.001;
        for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
        const normalization = Math.min(4.5, 0.72 / peak);
        for (let i = 0; i < data.length; i++) data[i] *= normalization;
      }
      const tail = Math.min(256, data.length);
      for (let i = 0; i < tail; i++) data[data.length - 1 - i] *= i / tail;
    });
    noteCache.set(key, sound);
    return sound;
  }

  function target(param, value, seconds = 0.045) {
    if (!ctx || !param) return;
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setTargetAtTime(value, now, seconds);
  }

  function cleanupVoice(voice) {
    voices.delete(voice);
    voice.source.onended = null;
    for (const node of voice.nodes) { try { node.disconnect(); } catch {} }
  }

  function stopVoice(voice) {
    try { voice.source.stop(); } catch {}
    cleanupVoice(voice);
  }

  function play(sound, gain = 0.1, pan = 0, when = null, kind = 'sfx', rate = 1) {
    if (!ctx || !graph || disposed || paused || ctx.state !== 'running' || !sound) return;
    if (voices.size >= MAX_VOICES) {
      // Drop a tiny repeated contact before sacrificing a pocket or the transport.
      if (kind === 'contact') return;
      const oldest = [...voices].find(v => v.kind === 'contact') || voices.values().next().value;
      if (oldest) stopVoice(oldest);
    }
    const source = ctx.createBufferSource();
    const volume = ctx.createGain();
    source.buffer = sound;
    source.playbackRate.value = clamp(rate, 0.5, 2);
    volume.gain.value = clamp(gain, 0, 0.8);
    source.connect(volume);
    const nodes = [source, volume];
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = clamp(pan, -1, 1);
      volume.connect(panner);
      panner.connect(kind === 'music' ? graph.music : graph.sfx);
      nodes.push(panner);
    } else volume.connect(kind === 'music' ? graph.music : graph.sfx);
    const voice = { source, nodes, kind };
    voices.add(voice);
    source.onended = () => cleanupVoice(voice);
    source.start(Math.max(ctx.currentTime, when ?? ctx.currentTime));
  }

  function makeLoop(noise, type, frequency, pan = 0) {
    const source = ctx.createBufferSource();
    const tone = ctx.createBiquadFilter();
    const volume = ctx.createGain();
    source.buffer = noise;
    source.loop = true;
    tone.type = type;
    tone.frequency.value = frequency;
    tone.Q.value = 0.65;
    volume.gain.value = 0;
    source.connect(tone);
    tone.connect(volume);
    let panner = null;
    if (typeof ctx.createStereoPanner === 'function') {
      panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      volume.connect(panner);
      panner.connect(graph.sfx);
    } else volume.connect(graph.sfx);
    source.start(0, Math.abs(pan) * 0.9);
    const loop = { source, tone, volume, panner };
    loops.push(loop);
    return loop;
  }

  function makeGraph() {
    const master = ctx.createGain();
    const compressor = ctx.createDynamicsCompressor();
    const music = ctx.createGain();
    const sfx = ctx.createGain();
    const musicTone = ctx.createBiquadFilter();
    const sfxTone = ctx.createBiquadFilter();
    compressor.threshold.value = -13;
    compressor.knee.value = 17;
    compressor.ratio.value = 3.2;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.19;
    musicTone.type = 'lowpass'; musicTone.frequency.value = 3500; musicTone.Q.value = 0.4;
    sfxTone.type = 'lowpass'; sfxTone.frequency.value = 6800; sfxTone.Q.value = 0.4;
    music.connect(musicTone); musicTone.connect(master);
    sfx.connect(sfxTone); sfxTone.connect(master);
    master.connect(compressor); compressor.connect(ctx.destination);
    graph = { master, compressor, music, sfx, musicTone, sfxTone };
    master.gain.value = 0;
    music.gain.value = musicVolume * 0.65;
    sfx.gain.value = sfxVolume * 0.85;
    bank = {};
    for (const kind of ['ball', 'cushion', 'pocket', 'wall', 'wheel', 'grip', 'scratch', 'clap', 'brush', 'kick']) {
      bank[kind] = [materialSound(kind, 0), materialSound(kind, 1), materialSound(kind, 2)];
    }
    const noise = noiseBuffer();
    graph.rumble = makeLoop(noise, 'lowpass', 230, -0.17);
    graph.bearings = makeLoop(noise, 'bandpass', 1350, 0.22);
    graph.cloth = makeLoop(noise, 'bandpass', 610, -0.05);
    graph.braking = makeLoop(noise, 'bandpass', 920, 0.12);
    graph.air = makeLoop(noise, 'lowpass', 420, 0.5);
    graph.air.volume.gain.value = 0.009;
    // Prebuild the fixed score palette to avoid synthesis work during movement.
    const guitarNotes = new Set([...HARMONY, ...OPEN_HARMONY].flatMap(chord => chord.notes).concat(MELODY));
    const bassNotes = new Set([...HARMONY, ...OPEN_HARMONY].flatMap(chord => [chord.bass, chord.bass + 7, chord.bass + 12]));
    for (const note of guitarNotes) pluckedNote(note);
    for (const note of bassNotes) pluckedNote(note, true);
  }

  function applyMixer() {
    if (!graph || !ctx) return;
    target(graph.master.gain, muted || paused ? 0 : 0.8, 0.025);
    target(graph.music.gain, musicVolume * 0.65 * (1 - state.brake * 0.2), 0.065);
    target(graph.sfx.gain, sfxVolume * 0.85, 0.035);
  }

  function strum(notes, when, gain, up = false) {
    const order = up ? [...notes].reverse() : notes;
    order.forEach((note, index) => play(pluckedNote(note), gain * (1 - index * 0.055),
      -0.27 + index * 0.14, when + index * 0.013, 'music'));
  }

  function scheduleStep(index, when) {
    const beat = index % 8;
    const bar = Math.floor(index / 8) % 8;
    const phrase = Math.floor(index / 64) % 4;
    const chord = (finished ? OPEN_HARMONY : HARMONY)[bar];
    const drive = clamp(state.speed / 8 * 0.72 + shotEnergy * 0.3 + state.combo * 0.025);
    const expression = 1 - state.brake * 0.32;
    const bassGain = (0.18 + drive * 0.055) * expression;
    if (beat === 0) {
      play(pluckedNote(chord.bass, true), bassGain, -0.08, when, 'music');
      strum(chord.notes, when + 0.045, 0.058 * expression);
    }
    if (beat === 4) play(pluckedNote(chord.bass + (bar % 2 ? 7 : 12), true), bassGain * 0.65, 0.04, when, 'music');
    if (beat === 3 && drive > 0.23) strum(chord.notes.slice(1), when + 0.008, (0.029 + drive * 0.014) * expression, true);
    if (beat === 6 && (drive > 0.53 || finished)) strum(chord.notes.slice(0, 3), when, 0.031 * expression, true);
    if (beat === 7 && drive > 0.62) play(pluckedNote(chord.bass + 7, true), bassGain * 0.32, 0.08, when, 'music');
    if (beat === 2 || beat === 6) play(bank.brush[(bar + beat) % 3], (0.044 + drive * 0.047) * expression, 0.31, when, 'music', 0.9);
    if ((beat === 0 || beat === 4) && drive > 0.12) play(bank.kick[bar % 3], 0.075 + drive * 0.065, -0.06, when, 'music');
    if (beat % 2 === 1 && drive > 0.42) play(bank.brush[(bar + 1) % 3], 0.021 * drive, -0.31, when, 'music', 1.37);
    if (beat === 5 && (bar % 2 === 1 || finished) && (phrase !== 1 || drive > 0.5)) {
      play(pluckedNote(MELODY[(bar + phrase * 2) % 8]), 0.052 * expression, 0.22, when, 'music');
    }
  }

  function tickMusic() {
    if (!ctx || disposed || paused || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    // A stalled tab does not replay the entire missed score on return.
    if (nextStepTime < now - 0.12) nextStepTime = now + 0.035;
    while (nextStepTime < now + 0.14) {
      scheduleStep(transportStep, nextStepTime);
      const eighth = 60 / 96 / 2;
      nextStepTime += eighth * (transportStep % 2 === 0 ? 1.075 : 0.925);
      transportStep++;
    }
  }

  function beginScheduler() {
    if (scheduler !== null || disposed || paused) return;
    nextStepTime = ctx.currentTime + 0.045;
    tickMusic();
    scheduler = setInterval(tickMusic, 25);
  }

  async function start() {
    if (disposed || unavailable) return false;
    try {
      if (!ctx) {
        const Constructor = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Constructor) { unavailable = true; return false; }
        ctx = new Constructor({ latencyHint: 'interactive' });
        makeGraph();
      }
      if (!paused && ctx.state === 'suspended') await ctx.resume();
      if (!paused) beginScheduler();
      applyMixer();
      return true;
    } catch {
      unavailable = true;
      if (ctx) { try { await ctx.close(); } catch {} }
      ctx = null;
      return false;
    }
  }

  function update(snapshot, dt = 1 / 60) {
    if (disposed || !snapshot) return;
    const elapsed = finite(snapshot.elapsed);
    if (elapsed + 0.2 < lastElapsed) {
      finished = false; shotEnergy = 0; wheelDistance = 0; transportStep = 0;
      lastEvents.clear();
      if (ctx) {
        nextStepTime = ctx.currentTime + 0.045;
        for (const voice of [...voices]) if (voice.kind === 'music') stopVoice(voice);
      }
    }
    lastElapsed = elapsed;
    let ballSpeed = 0;
    let count = 0;
    for (const ball of snapshot.balls || []) if (ball.active !== false) {
      ballSpeed += Math.hypot(finite(ball.vx), finite(ball.vz)); count++;
    }
    state = {
      speed: Math.max(0, finite(snapshot.speed)), brake: clamp(snapshot.brakeAmount),
      combo: Math.max(0, finite(snapshot.combo)), chapter: Math.max(0, finite(snapshot.chapter)),
      phase: snapshot.phase || 'playing', ballSpeed: ballSpeed / Math.max(1, count),
    };
    finished = state.phase === 'finished';
    const delta = clamp(dt, 0, 0.1);
    shotEnergy = Math.max(0, shotEnergy - delta * 0.15);
    if (!ctx || !graph || paused || ctx.state !== 'running') { lastBrake = state.brake; return; }
    const speed = clamp(state.speed / 8);
    const motion = Math.sqrt(speed);
    target(graph.rumble.volume.gain, motion * 0.145, 0.075);
    target(graph.rumble.tone.frequency, 115 + speed * 260, 0.09);
    target(graph.rumble.source.playbackRate, 0.57 + speed * 1.25, 0.08);
    target(graph.bearings.volume.gain, speed * speed * 0.038, 0.07);
    target(graph.bearings.tone.frequency, 780 + speed * 1500, 0.09);
    target(graph.bearings.source.playbackRate, 0.48 + speed * 1.66, 0.08);
    target(graph.cloth.volume.gain, clamp(state.ballSpeed / 4) * 0.033, 0.055);
    target(graph.cloth.source.playbackRate, 0.65 + clamp(state.ballSpeed / 3) * 0.8, 0.08);
    target(graph.braking.volume.gain, state.brake * motion * 0.066, 0.018);
    target(graph.music.gain, musicVolume * 0.65 * (1 - state.brake * 0.2), 0.08);
    if (state.brake > 0.32 && lastBrake <= 0.32 && state.speed > 1.2) {
      play(bank.grip[0], 0.085 + speed * 0.1, 0, null, 'sfx', 0.94 + speed * 0.12);
    }
    lastBrake = state.brake;
    wheelDistance += state.speed * delta;
    const spacing = state.chapter === 2 ? 0.73 : state.chapter === 1 ? 0.92 : 1.3;
    if (wheelDistance >= spacing && ctx.currentTime - lastWheelTime > 0.095) {
      wheelDistance %= spacing;
      lastWheelTime = ctx.currentTime;
      wheelSide *= -1;
      play(bank.wheel[Math.floor(eventRandom() * 3)], 0.025 + speed * 0.055, wheelSide * 0.3, null, 'contact', 0.92 + eventRandom() * 0.17);
    }
  }

  function events(list) {
    if (!ctx || !graph || disposed || paused || ctx.state !== 'running' || !Array.isArray(list)) return;
    const now = ctx.currentTime;
    let contactBudget = 18;
    for (const event of list) {
      if (!event || !event.type) continue;
      const strength = Math.sqrt(clamp(finite(event.strength, 0.4)));
      const pan = clamp(finite(event.x), -1, 1) * 0.6;
      const variant = Math.floor(eventRandom() * 3);
      const contact = event.type === 'ball-hit' || event.type === 'cushion-hit' || event.type === 'wall-hit';
      if (contact && contactBudget-- <= 0) continue;
      const spacing = event.type === 'wall-hit' ? 0.11 : 0.027;
      if (contact && (strength < 0.15 || now - (lastEvents.get(event.type) ?? -10) < spacing)) continue;
      lastEvents.set(event.type, now);
      if (event.type === 'ball-hit') play(bank.ball[variant], 0.085 + strength * 0.25, pan, null, 'contact', 0.97 + eventRandom() * 0.06);
      else if (event.type === 'cushion-hit') play(bank.cushion[variant], 0.08 + strength * 0.24, pan, null, 'contact');
      else if (event.type === 'wall-hit') play(bank.wall[variant], 0.13 + strength * 0.36, pan, null, 'sfx', 0.88 + strength * 0.18);
      else if (event.type === 'pocket') {
        shotEnergy = clamp(shotEnergy + (event.moving ? 0.55 : 0.3));
        play(bank.pocket[variant], event.ballType === 'black' ? 0.44 : 0.34, pan, null, 'sfx', event.ballType === 'black' ? 0.9 : 1);
      } else if (event.type === 'scratch') {
        play(bank.pocket[variant], 0.19, pan, null, 'sfx', 0.87);
        play(bank.scratch[variant], 0.13, -pan * 0.3, now + 0.12, 'sfx');
      } else if (event.type === 'early-black') {
        play(bank.cushion[variant], 0.24, pan, null, 'sfx', 0.86);
        play(bank.scratch[variant], 0.12, 0, now + 0.1, 'sfx');
      } else if (event.type === 'chapter') {
        shotEnergy = clamp(shotEnergy + 0.18);
        play(bank.scratch[variant], 0.1, -0.2, now + 0.08, 'sfx', 0.7);
      } else if (event.type === 'recover') {
        wheelDistance = 0; lastBrake = 0;
        play(bank.grip[variant], 0.1, 0, null, 'sfx', 0.75);
      } else if (event.type === 'finish') {
        finished = true; shotEnergy = 0.65;
        // Small, uneven applause around the table; no victory jingle or UI tones.
        for (let i = 0; i < 9; i++) {
          const offset = 0.27 + i * 0.115 + eventRandom() * 0.11;
          play(bank.clap[i % 3], 0.07 + eventRandom() * 0.045, (eventRandom() * 2 - 1) * 0.8,
            now + offset, 'sfx', 0.84 + eventRandom() * 0.29);
        }
      }
    }
  }

  function setVolumes(music, sfx) {
    musicVolume = clamp(finite(music, musicVolume));
    sfxVolume = clamp(finite(sfx, sfxVolume));
    applyMixer();
  }

  function setMuted(flag) { muted = Boolean(flag); applyMixer(); }

  function setPaused(flag) {
    const next = Boolean(flag);
    if (next === paused || disposed) return;
    paused = next;
    if (suspendTimer !== null) { clearTimeout(suspendTimer); suspendTimer = null; }
    applyMixer();
    if (!ctx) return;
    if (paused) {
      if (scheduler !== null) { clearInterval(scheduler); scheduler = null; }
      // Cancel scheduled notes now; resume never emits a stale queued phrase.
      for (const voice of [...voices]) stopVoice(voice);
      suspendTimer = setTimeout(() => {
        suspendTimer = null;
        if (paused && ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
      }, 55);
    } else {
      const resume = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
      resume.then(() => { if (!disposed && !paused) { beginScheduler(); applyMixer(); } }).catch(() => {});
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (scheduler !== null) clearInterval(scheduler);
    if (suspendTimer !== null) clearTimeout(suspendTimer);
    scheduler = null; suspendTimer = null;
    for (const voice of [...voices]) stopVoice(voice);
    for (const loop of loops) {
      try { loop.source.stop(); } catch {}
      for (const node of [loop.source, loop.tone, loop.volume, loop.panner]) if (node) { try { node.disconnect(); } catch {} }
    }
    loops.length = 0;
    if (graph) for (const node of Object.values(graph)) if (node && typeof node.disconnect === 'function') { try { node.disconnect(); } catch {} }
    if (ctx) { try { ctx.close().catch(() => {}); } catch {} }
    noteCache.clear(); lastEvents.clear(); bank = null; graph = null; ctx = null;
  }

  return { start, update, events, setVolumes, setMuted, setPaused, dispose };
}
