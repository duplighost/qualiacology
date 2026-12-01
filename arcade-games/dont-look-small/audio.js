/* DON’T LOOK SMALL — original local score and material sound.
 * No samples, network requests, media permissions, or bell/mallet voices.
 * The optional context/clock/manualClock arguments support offline verification
 * of this exact graph; ordinary application use is createAudio().
 */

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const finite = (x, fallback = 0) => Number.isFinite(x) ? x : fallback;
const frequency = midi => 440 * 2 ** ((midi - 69) / 12);
const EIGHTH = 60 / 80 / 2;
const LOOKAHEAD = 0.145;

// Sixteen bars: an eight-bar question and its separately composed answer.
// D minor is colored by E natural, the G-minor sixth, and A's flat ninth.
// These are voiced instruments with breath/bow attacks, not struck pitches.
export const AUDIO_SCORE = Object.freeze({
  tempo: 80,
  meter: '4/4',
  chords: [
    { bass: 38, notes: [50, 57, 60, 64] },
    { bass: 34, notes: [53, 57, 60, 64] },
    { bass: 31, notes: [50, 55, 58, 64] },
    { bass: 33, notes: [52, 57, 58, 62] },
    { bass: 41, notes: [53, 57, 60, 64] },
    { bass: 39, notes: [51, 55, 58, 65] },
    { bass: 31, notes: [50, 55, 57, 62] },
    { bass: 33, notes: [49, 55, 58, 64] }
  ],
  // [eighth position, MIDI pitch, length in eighths, relative breath]
  question: [
    [[1, 69, 1.65, .85], [4, 65, 2.15, .9], [7, 64, .95, .65]],
    [[0, 62, 2.35, .8], [3, 60, 1.6, .72], [6, 57, 1.9, .7]],
    [[0, 62, 1.65, .82], [2, 65, 1.7, .9], [5, 64, 2.6, .8]],
    [[1, 62, 2.6, .8], [4, 61, 2.1, .76], [7, 57, .9, .6]],
    [[0, 60, 2.1, .72], [3, 64, 2.05, .85], [6, 65, 1.9, .88]],
    [[1, 67, 2.7, .9], [4, 65, 1.8, .78], [7, 62, .95, .65]],
    [[0, 62, 2.1, .8], [3, 57, 2.1, .7], [6, 55, 1.5, .65]],
    [[0, 58, 1.5, .7], [2, 61, 1.6, .8], [4, 64, 2.6, .88], [7, 62, 1.15, .7]]
  ],
  answer: [
    [[0, 65, 2.6, .82], [3, 64, 1.7, .75], [6, 62, 1.9, .7]],
    [[1, 64, 2.5, .8], [4, 60, 1.7, .7], [6, 57, 1.9, .65]],
    [[0, 58, 1.7, .72], [3, 62, 1.7, .82], [5, 64, 2.8, .85]],
    [[0, 65, 1.8, .86], [3, 62, 2.25, .76], [6, 61, 1.8, .7]],
    [[1, 60, 1.6, .72], [3, 64, 1.7, .8], [5, 69, 2.75, .9]],
    [[0, 67, 2.4, .85], [3, 65, 1.7, .8], [6, 63, 1.8, .75]],
    [[1, 62, 2.6, .82], [4, 57, 2.5, .7]],
    [[0, 58, 1.5, .72], [2, 61, 1.7, .76], [5, 62, 3.0, .82]]
  ]
});

const CODA = [
  { bass: 38, notes: [50, 57, 60, 64] },
  { bass: 34, notes: [53, 57, 60, 62] },
  { bass: 31, notes: [50, 55, 59, 64] },
  { bass: 38, notes: [50, 57, 59, 64] }
];

export function createAudio(options = {}) {
  let context = options.context || null;
  const ownsContext = !context;
  const manualClock = !!options.manualClock;
  let started = false;
  let disposed = false;
  let paused = false;
  let muted = false;
  let volume = .7;
  let musicVolume = 1;
  let effectsVolume = 1;
  let timer = null;
  let pauseTimer = null;
  let pauseToken = 0;
  let graph = null;
  let noise = null;
  let waves = null;
  let lastState = null;
  let lastTime = -1;
  let lastTick = -1;
  let lastEventId = 0;
  let nextStepTime = 0;
  let scoreStep = 0;
  let currentBar = null;
  let lastControlTime = -10;
  let nextCoverSound = 0;
  let danger = 0;
  let speed = 0;
  let stage = 0;
  let completed = false;
  let recentHitTime = -10;
  let rngState = 0x4d41544c;
  const voices = new Set();
  const continuous = [];
  const diagnostics = {
    available: true, errors: [], scheduledVoices: 0, peakVoices: 0,
    consumedEvents: 0, musicSteps: 0, resets: 0, droppedVoices: 0
  };

  const now = () => context ? Math.max(context.currentTime, finite(options.clock?.(), context.currentTime)) : 0;
  const random = () => {
    rngState ^= rngState << 13;
    rngState ^= rngState >>> 17;
    rngState ^= rngState << 5;
    return (rngState >>> 0) / 4294967296;
  };
  const error = e => {
    if (diagnostics.errors.length < 6) diagnostics.errors.push(String(e?.message || e));
  };
  const target = (param, value, time, tau = .04) => {
    if (!param || !Number.isFinite(value)) return;
    param.setTargetAtTime(value, time, tau);
  };
  const outputVolume = () => muted ? 0 : volume;

  function makePan(value, destination) {
    if (!context.createStereoPanner) return { input: destination, nodes: [] };
    const p = context.createStereoPanner();
    p.pan.value = clamp(value, -.85, .85);
    p.connect(destination);
    return { input: p, nodes: [p] };
  }

  function track(sources, nodes, end, label, fadeParam = null) {
    const at = now();
    let active = 0;
    for (const v of voices) if (v.end > at) active++;
    if (active >= 110) {
      diagnostics.droppedVoices++;
      for (const source of sources) { try { source.stop(at); } catch {} }
      for (const node of nodes) { try { node.disconnect(); } catch {} }
      return;
    }
    const voice = { sources, nodes, end, label, fadeParam };
    voices.add(voice);
    diagnostics.scheduledVoices++;
    diagnostics.peakVoices = Math.max(diagnostics.peakVoices, active + 1);
    sources[0].onended = () => {
      voices.delete(voice);
      for (const node of nodes) { try { node.disconnect(); } catch {} }
    };
  }

  function buildWave(kind) {
    const re = new Float32Array(32);
    const im = new Float32Array(32);
    for (let n = 1; n < 24; n++) {
      if (kind === 'reed') im[n] = (n % 2 ? 1 : .24) / (n ** 1.22) * Math.exp(-n / 18);
      else if (kind === 'bow') im[n] = (n % 2 ? 1 : .62) / (n ** 1.35) * Math.exp(-n / 17);
      else im[n] = (n % 2 ? 1 : .13) / (n ** 1.9);
    }
    return context.createPeriodicWave(re, im, { disableNormalization: false });
  }

  function makeNoise() {
    const b = context.createBuffer(1, Math.ceil(context.sampleRate * 3.7), context.sampleRate);
    const data = b.getChannelData(0);
    let low = 0;
    let slow = 0;
    for (let i = 0; i < data.length; i++) {
      const white = random() * 2 - 1;
      low = low * .82 + white * .18;
      slow = slow * .985 + white * .015;
      data[i] = clamp(white * .35 + low * 1.1 + slow * .3, -.98, .98);
    }
    // A short seam crossfade avoids a periodically clicking atmosphere.
    const fade = Math.min(2048, Math.floor(data.length / 20));
    for (let i = 0; i < fade; i++) {
      const a = i / fade;
      data[data.length - fade + i] = data[data.length - fade + i] * (1 - a) + data[i] * a;
    }
    return b;
  }

  function makeImpulse() {
    const seconds = 1.25;
    const b = context.createBuffer(2, Math.ceil(context.sampleRate * seconds), context.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      let l = 0;
      for (let i = 0; i < d.length; i++) {
        l = .72 * l + .28 * (random() * 2 - 1);
        const t = i / context.sampleRate;
        const entrance = clamp((t - .012) / .018, 0, 1);
        d[i] = l * Math.exp(-t * 5.8) * entrance * .53;
      }
      for (const [delay, amount] of [[.031, .16], [.067, .11], [.109, .075]]) {
        const index = Math.floor((delay + ch * .003) * context.sampleRate);
        d[index] += amount;
      }
    }
    return b;
  }

  function buildGraph() {
    const master = context.createGain();
    const scene = context.createGain();
    const music = context.createGain();
    const effects = context.createGain();
    const compressor = context.createDynamicsCompressor();
    const limiter = context.createWaveShaper();
    const reverb = context.createConvolver();
    const musicSend = context.createGain();
    const effectSend = context.createGain();
    const wetGain = context.createGain();
    const wetFilter = context.createBiquadFilter();
    const lowCut = context.createBiquadFilter();
    scene.gain.value = paused ? 0 : 1;
    master.gain.value = outputVolume();
    music.gain.value = .7;
    effects.gain.value = .82;
    compressor.threshold.value = -14;
    compressor.knee.value = 12;
    compressor.ratio.value = 4.5;
    compressor.attack.value = .004;
    compressor.release.value = .18;
    const curve = new Float32Array(4097);
    for (let i = 0; i < curve.length; i++) curve[i] = .84 * Math.tanh((i / (curve.length - 1) * 2 - 1) * 1.2);
    limiter.curve = curve;
    try { limiter.oversample = '2x'; } catch {}
    lowCut.type = 'highpass'; lowCut.frequency.value = 31; lowCut.Q.value = .5;
    music.connect(scene); effects.connect(scene);
    music.connect(musicSend); effects.connect(effectSend);
    musicSend.gain.value = .2; effectSend.gain.value = .105;
    musicSend.connect(reverb); effectSend.connect(reverb);
    reverb.buffer = makeImpulse();
    wetFilter.type = 'lowpass'; wetFilter.frequency.value = 3300; wetFilter.Q.value = .4;
    wetGain.gain.value = .7;
    reverb.connect(wetFilter); wetFilter.connect(wetGain); wetGain.connect(scene);
    scene.connect(master); master.connect(lowCut); lowCut.connect(compressor); compressor.connect(limiter); limiter.connect(context.destination);

    const flowSource = context.createBufferSource();
    flowSource.buffer = noise; flowSource.loop = true;
    const flowFilter = context.createBiquadFilter();
    flowFilter.type = 'bandpass'; flowFilter.frequency.value = 460; flowFilter.Q.value = .42;
    const flowGain = context.createGain(); flowGain.gain.value = 0;
    flowSource.connect(flowFilter); flowFilter.connect(flowGain); flowGain.connect(effects);
    flowSource.start(); continuous.push(flowSource);

    const pressureSource = context.createBufferSource();
    pressureSource.buffer = noise; pressureSource.loop = true;
    const pressureFilter = context.createBiquadFilter();
    pressureFilter.type = 'bandpass'; pressureFilter.frequency.value = 125; pressureFilter.Q.value = 1.3;
    const pressureGain = context.createGain(); pressureGain.gain.value = .004;
    pressureSource.connect(pressureFilter); pressureFilter.connect(pressureGain); pressureGain.connect(effects);
    pressureSource.start(0, 1.37); continuous.push(pressureSource);

    graph = { master, scene, music, effects, flowFilter, flowGain, pressureFilter, pressureGain,
      nodes: [master, scene, music, effects, compressor, limiter, reverb, musicSend, effectSend, wetGain, wetFilter, lowCut, flowSource, flowFilter, flowGain, pressureSource, pressureFilter, pressureGain] };
  }

  function instrument({ time, midi, duration, gain, kind = 'reed', pan = 0, from = null, destination = null }) {
    if (!graph || gain < .0001) return;
    const dest = destination || graph.music;
    const lead = kind === 'reed';
    const bass = kind === 'bass';
    const end = time + duration + (bass ? .21 : .36);
    const attack = Math.min(duration * .23, bass ? .045 : lead ? .075 : .32);
    const release = bass ? .21 : .36;
    const amp = context.createGain();
    const filter = context.createBiquadFilter();
    const p = makePan(pan, dest);
    filter.type = 'lowpass';
    filter.Q.value = lead ? .65 : .4;
    filter.frequency.setValueAtTime(bass ? 360 : lead ? 1500 : 1050, time);
    filter.frequency.linearRampToValueAtTime(bass ? 480 : lead ? 2050 : 1450, time + Math.min(duration, .4));
    filter.frequency.linearRampToValueAtTime(bass ? 220 : lead ? 1100 : 760, time + duration + release);
    amp.gain.setValueAtTime(0, time);
    amp.gain.linearRampToValueAtTime(gain, time + Math.max(.008, attack));
    amp.gain.linearRampToValueAtTime(gain * (lead ? .71 : .79), time + Math.max(attack, duration * .72));
    amp.gain.linearRampToValueAtTime(gain * .58, time + duration);
    amp.gain.exponentialRampToValueAtTime(.00003, end - .012);
    amp.gain.linearRampToValueAtTime(0, end);
    filter.connect(amp); amp.connect(p.input);
    const osc = context.createOscillator();
    osc.setPeriodicWave(waves[bass ? 'bass' : lead ? 'reed' : 'bow']);
    const hz = frequency(midi);
    osc.frequency.setValueAtTime(from == null ? hz : frequency(from), time);
    if (from != null) osc.frequency.exponentialRampToValueAtTime(hz, time + Math.min(.11, duration * .2));
    osc.detune.value = lead ? -2 : bass ? 0 : -4;
    osc.connect(filter);
    const sources = [osc];
    const nodes = [osc, filter, amp, ...p.nodes];

    if (!bass) {
      const second = context.createOscillator();
      const balance = context.createGain();
      second.setPeriodicWave(waves[lead ? 'reed' : 'bow']);
      second.frequency.setValueAtTime(hz, time);
      second.detune.value = lead ? 4.5 : 5.5;
      balance.gain.value = lead ? .21 : .33;
      second.connect(balance); balance.connect(filter);
      sources.push(second); nodes.push(second, balance);
      const vibrato = context.createOscillator();
      const depth = context.createGain();
      vibrato.frequency.value = lead ? 4.9 : 4.1;
      depth.gain.setValueAtTime(0, time);
      depth.gain.linearRampToValueAtTime(lead ? 7.0 : 4.0, time + Math.min(.25, duration * .5));
      vibrato.connect(depth); depth.connect(osc.detune); depth.connect(second.detune);
      sources.push(vibrato); nodes.push(vibrato, depth);
    }
    if (lead) {
      const breath = context.createBufferSource();
      breath.buffer = noise; breath.loop = true;
      const mouth = context.createBiquadFilter();
      const breathLevel = context.createGain();
      mouth.type = 'bandpass'; mouth.frequency.value = hz * 3.2; mouth.Q.value = .7;
      breathLevel.gain.value = .11;
      breath.connect(mouth); mouth.connect(breathLevel); breathLevel.connect(filter);
      sources.push(breath); nodes.push(breath, mouth, breathLevel);
    }
    for (const source of sources) { source.start(time); source.stop(end); }
    track(sources, nodes, end, destination ? 'effect-tone' : `music-${kind}`, amp.gain);
  }

  function noiseVoice({ time, duration = .28, gain = .1, frequency: freq = 380, to = null, q = .8, pan = 0, type = 'bandpass', attack = .009, label = 'foley' }) {
    const source = context.createBufferSource(); source.buffer = noise; source.loop = true;
    const filter = context.createBiquadFilter(); filter.type = type; filter.Q.value = q;
    const amp = context.createGain();
    const p = makePan(pan, label.startsWith('music') ? graph.music : graph.effects);
    filter.frequency.setValueAtTime(Math.max(32, freq), time);
    if (to != null) filter.frequency.exponentialRampToValueAtTime(Math.max(32, to), time + duration);
    const end = time + duration;
    const up = Math.min(attack, duration * .3);
    amp.gain.setValueAtTime(0, time);
    amp.gain.linearRampToValueAtTime(gain, time + up);
    amp.gain.exponentialRampToValueAtTime(.00003, Math.max(time + up + .003, end - .008));
    amp.gain.linearRampToValueAtTime(0, end);
    source.connect(filter); filter.connect(amp); amp.connect(p.input);
    source.start(time, random() * 2.0); source.stop(end);
    track([source], [source, filter, amp, ...p.nodes], end, label, amp.gain);
  }

  function lowStrike(time, gain, pan = 0, heavy = false, musical = false) {
    const osc = context.createOscillator();
    const amp = context.createGain();
    const p = makePan(pan, musical ? graph.music : graph.effects);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 79 : 110, time);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 37 : 57, time + .22);
    amp.gain.setValueAtTime(0, time);
    amp.gain.linearRampToValueAtTime(gain, time + .008);
    amp.gain.exponentialRampToValueAtTime(.00003, time + (heavy ? .4 : .25));
    amp.gain.linearRampToValueAtTime(0, time + (heavy ? .42 : .27));
    osc.connect(amp); amp.connect(p.input);
    const end = time + (heavy ? .42 : .27);
    osc.start(time); osc.stop(end);
    track([osc], [osc, amp, ...p.nodes], end, musical ? 'music-drum' : 'low-body', amp.gain);
  }

  function wood(time, gain, pan, lower = false) {
    noiseVoice({ time, duration: .105, gain, frequency: lower ? 215 : 420, to: lower ? 175 : 340, q: 2.6, pan, attack: .003, label: 'music-wood' });
    noiseVoice({ time: time + .006, duration: .065, gain: gain * .35, frequency: lower ? 510 : 760, to: 420, q: 1.1, pan, attack: .002, label: 'music-wood' });
  }

  function scoreTick(index, time) {
    const step = index % 8;
    const bar = Math.floor(index / 8);
    const harmonicIndex = bar % 8;
    if (step === 0 || !currentBar) {
      const chord = completed ? CODA[bar % 4] : AUDIO_SCORE.chords[harmonicIndex];
      currentBar = { chord, stage, completed, answer: Math.floor(bar / 8) % 2 === 1, register: Math.floor(bar / 16) % 2 };
      const swell = .022 + stage * .0018 + danger * .003;
      chord.notes.forEach((note, i) => instrument({
        time: time + i * .021, midi: note,
        duration: EIGHTH * (completed ? 8.4 : 7.55),
        gain: swell * (i === 3 ? .7 : 1), kind: 'bow', pan: [-.53, -.19, .23, .58][i]
      }));
    }
    const { chord, completed: coda } = currentBar;
    const energy = .48 + danger * .42 + Math.min(speed / 24, .22);
    if (step === 0 || (!coda && step === 4)) {
      instrument({ time, midi: chord.bass + (step === 4 ? 12 : 0), duration: EIGHTH * (coda ? 7.1 : 3.3), gain: (coda ? .073 : .072 + energy * .024), kind: 'bass', pan: -.04 });
    }
    if (!coda && stage >= 1 && (step === 3 || (step === 7 && bar % 2 === 1))) {
      instrument({ time: time + .012, midi: chord.bass + (step === 3 ? 7 : 11), duration: EIGHTH * .8, gain: .032 + danger * .013, kind: 'bass', pan: .07 });
    }

    if (coda) {
      if (bar % 2 === 0 && (step === 1 || step === 5)) {
        instrument({ time, midi: step === 1 ? 64 : 62, duration: EIGHTH * 3.2, gain: .061, kind: 'reed', pan: step === 1 ? -.17 : .18, from: step === 1 ? 62 : 64 });
      }
      return;
    }

    const phrase = (currentBar.answer ? AUDIO_SCORE.answer : AUDIO_SCORE.question)[harmonicIndex];
    // The opening leaves alternate bars for the first animal's sound. Later
    // arrangements develop the same melodic identity rather than swap tracks.
    if (stage > 0 || bar % 2 === 0) {
      for (const [where, midi, length, strength] of phrase) if (where === step) {
        const lowerRegister = currentBar.register && stage < 3 && midi > 63;
        instrument({ time: time + .009, midi: midi - (lowerRegister ? 12 : 0), duration: length * EIGHTH,
          gain: (.057 + stage * .003) * strength * (1 - danger * .12),
          kind: 'reed', pan: currentBar.answer ? .19 : -.18,
          from: midi - (lowerRegister ? 12 : 0) - (step === 0 ? 0 : 1) });
      }
    }
    if (stage >= 3 && (step === 2 || step === 6) && bar % 2 === 1) {
      instrument({ time: time + .026, midi: chord.notes[step === 2 ? 0 : 1], duration: EIGHTH * 1.7,
        gain: .023 + danger * .008, kind: 'bow', pan: step === 2 ? .48 : -.42 });
    }
    if (stage >= 1 && (step === 0 || step === 3 || step === 6)) {
      wood(time + (step === 3 ? .017 : 0), (.025 + energy * .017) * (step === 0 ? 1 : .65), step === 3 ? .28 : -.24, step === 0);
    }
    if (stage >= 2 && (step === 0 || (step === 4 && danger > .3))) lowStrike(time, .027 + danger * .025, 0, true, true);
    if (stage >= 2 && step % 2 === 1 && danger > .26) {
      noiseVoice({ time, duration: .075, gain: .009 + danger * .008, frequency: 1550, to: 1250, q: .45, pan: step % 4 === 1 ? -.36 : .33, attack: .013, label: 'music-brush' });
    }
  }

  function schedule() {
    if (!graph || disposed || paused || !started) return;
    try {
      const t = now();
      if (nextStepTime < t - .4) nextStepTime = t + .025;
      let guard = 0;
      while (nextStepTime < t + LOOKAHEAD && guard++ < 4) {
        scoreTick(scoreStep++, nextStepTime);
        diagnostics.musicSteps++;
        nextStepTime += EIGHTH;
      }
    } catch (e) { error(e); }
  }

  function resetRun(time) {
    lastEventId = 0;
    currentBar = null;
    scoreStep = 0;
    nextStepTime = time + .06;
    nextCoverSound = time;
    recentHitTime = -10;
    diagnostics.resets++;
    for (const v of voices) if (v.end > time) {
      if (v.fadeParam) {
        try {
          if (v.fadeParam.cancelAndHoldAtTime) v.fadeParam.cancelAndHoldAtTime(time);
          else { v.fadeParam.cancelScheduledValues(time); v.fadeParam.setValueAtTime(v.fadeParam.value, time); }
          v.fadeParam.linearRampToValueAtTime(0, time + .04);
        } catch {}
      }
      for (const s of v.sources) { try { s.stop(time + .045); } catch {} }
    }
  }

  function eventSound(event, state, time) {
    const px = finite(state.player?.x);
    const pan = Number.isFinite(event.x) ? clamp((event.x - px) / 23, -.82, .82) : 0;
    const strength = clamp(finite(event.strength, 1), .15, 1.5);
    const actorId = event.actorId ?? event.enemyId ?? event.actor ?? event.idOfActor;
    const actor = state.enemies?.find(e => e.id === actorId);
    const type = String(event.enemyType || actor?.type || 'watcher').toLowerCase();
    const rusher = type.includes('rush');
    const boss = /patient|boss|mature/.test(type);
    switch (event.type) {
      case 'open':
        noiseVoice({ time, duration: .33, gain: .15 * strength, frequency: 175, to: 640, q: .72, pan, attack: .028 });
        instrument({ time, midi: 43, from: 39, duration: .21, gain: .032, kind: 'bow', pan, destination: graph.effects });
        break;
      case 'fold':
        noiseVoice({ time, duration: .22, gain: .115 * strength, frequency: 880, to: 170, q: .45, pan, attack: .012 });
        break;
      case 'tell':
        noiseVoice({ time, duration: boss ? .86 : rusher ? .59 : .49,
          gain: boss ? .19 : .155, frequency: boss ? 130 : rusher ? 610 : 210,
          to: boss ? 78 : rusher ? 140 : 410, q: boss ? 1.4 : .95, pan, attack: .045 });
        instrument({ time, midi: boss ? 33 : rusher ? 44 : 40, from: boss ? 35 : rusher ? 48 : 38,
          duration: boss ? .54 : .32, gain: boss ? .057 : .038, kind: 'bow', pan, destination: graph.effects });
        break;
      case 'feint':
        lowStrike(time, .15 * strength, pan, !!boss);
        noiseVoice({ time, duration: .46, gain: .23, frequency: boss ? 190 : 380, to: 95, q: .65, pan, attack: .013 });
        noiseVoice({ time: time + .12, duration: .43, gain: .08, frequency: 760, to: 330, q: .42, pan, attack: .07 });
        break;
      case 'read':
        noiseVoice({ time, duration: .22, gain: .15, frequency: 550, to: 235, q: 1.25, pan, attack: .006 });
        break;
      case 'impact':
        lowStrike(time, .14 * strength, pan, true);
        noiseVoice({ time, duration: .36, gain: .21 * strength, frequency: 420, to: 110, q: .45, pan, attack: .005 });
        break;
      case 'hurt':
        recentHitTime = time;
        lowStrike(time, .18, 0, true);
        noiseVoice({ time, duration: .4, gain: .24, frequency: 760, to: 95, q: .4, pan: 0, attack: .006 });
        instrument({ time: time + .02, midi: 35, from: 40, duration: .24, gain: .051, kind: 'bow', destination: graph.effects });
        break;
      case 'wake':
        noiseVoice({ time, duration: .6, gain: .065 * strength, frequency: 310, to: 590, q: .42, pan, attack: .11 });
        break;
      case 'cover':
        if (time < nextCoverSound) break;
        nextCoverSound = time + .8;
        noiseVoice({ time, duration: .27, gain: .045, frequency: 220, to: 140, q: .75, pan, attack: .045 });
        break;
      case 'stage':
        instrument({ time: time + .08, midi: 50, duration: 1.0, gain: .043, kind: 'bow', pan: -.2, destination: graph.effects });
        instrument({ time: time + .19, midi: 57, duration: .93, gain: .027, kind: 'reed', pan: .2, destination: graph.effects });
        break;
      case 'complete':
        [50, 57, 62, 64].forEach((midi, i) => instrument({ time: time + i * .14, midi,
          duration: 1.8 - i * .15, gain: .037 - i * .003, kind: i < 2 ? 'bow' : 'reed',
          pan: -.3 + i * .2, destination: graph.effects }));
        break;
      default:
        break;
    }
  }

  function update(state, dt = 1 / 60) {
    if (!state || disposed) return;
    const stateTime = finite(state.time);
    const stateTick = finite(state.tick);
    const newRun = state !== lastState || stateTime < lastTime - .01 || stateTick < lastTick;
    lastState = state; lastTime = stateTime; lastTick = stateTick;
    stage = clamp(Math.floor(finite(state.stage)), 0, 4);
    completed = state.phase === 'complete';
    speed = Math.hypot(finite(state.player?.vx), finite(state.player?.vy));
    let threat = 0;
    for (const enemy of state.enemies || []) {
      if (enemy.resolved || /retreat|gone|leav/.test(enemy.state || '')) continue;
      const distance = Math.hypot(finite(enemy.x) - finite(state.player?.x), finite(enemy.y) - finite(state.player?.y));
      const intention = /commit|charge|rush|attack/.test(enemy.state || '') ? 1 : /gather|tell|focus/.test(enemy.state || '') ? .7 : .3;
      threat = Math.max(threat, intention * clamp(1 - distance / 43, .03, 1));
    }
    danger += (clamp(threat, 0, 1) - danger) * (1 - Math.exp(-Math.max(.001, finite(dt, 1 / 60)) * 5));
    if (!graph || !started) return;
    try {
      const time = now();
      if (newRun) resetRun(time);
      if (!paused) {
        let eventCount = 0;
        for (const event of state.events || []) {
          const id = finite(event.id, -1);
          if (id <= lastEventId) continue;
          lastEventId = id;
          diagnostics.consumedEvents++;
          if (eventCount++ < 12) eventSound(event, state, time + .006 + eventCount * .001);
        }
      }
      if (time - lastControlTime >= .045) {
        lastControlTime = time;
        const open = clamp(finite(state.player?.open), 0, 1);
        let nearbyWake = 0;
        for (const wake of state.wakes || []) {
          const d = Math.hypot(finite(wake.x) - finite(state.player?.x), finite(wake.y) - finite(state.player?.y));
          nearbyWake += clamp(finite(wake.strength, 1), 0, 2) * Math.exp(-d / Math.max(3, finite(wake.width, 4) * 2.5));
        }
        nearbyWake = clamp(nearbyWake, 0, 1);
        target(graph.flowGain.gain, clamp(speed / 18, 0, 1.4) * .054 + nearbyWake * .025, time, .11);
        target(graph.flowFilter.frequency, 280 + Math.min(speed, 23) * (open > .5 ? 30 : 68) + nearbyWake * 350, time, .1);
        target(graph.pressureGain.gain, .0035 + open * (.012 + danger * .009), time, .13);
        target(graph.pressureFilter.frequency, 105 + open * 125 + danger * 70, time, .12);
        // Leave audible room for a close tell and for the immediate hit.
        const hitDuck = time - recentHitTime < .3 ? .75 : 1;
        const musicGain = musicVolume * (completed ? .73 : .68 - danger * .13) * hitDuck;
        target(graph.music.gain, musicGain, time, .12);
        target(graph.effects.gain, effectsVolume * .82, time, .06);
      }
      if (manualClock) schedule();
    } catch (e) { error(e); }
  }

  async function start() {
    if (disposed) return false;
    try {
      if (!context) {
        const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AudioContextClass) { diagnostics.available = false; return false; }
        context = new AudioContextClass({ latencyHint: 'interactive' });
      }
      if (!graph) {
        noise = makeNoise();
        waves = { reed: buildWave('reed'), bow: buildWave('bow'), bass: buildWave('bass') };
        buildGraph();
        nextStepTime = now() + .065;
      }
      // Call resume in this gesture's call stack; do not await a network/task first.
      const resumed = !manualClock && context.state === 'suspended' && context.resume ? context.resume() : null;
      if (resumed) await resumed;
      started = true;
      target(graph.scene.gain, paused ? 0 : 1, now(), .025);
      target(graph.master.gain, outputVolume(), now(), .025);
      if (!manualClock && !timer) timer = setInterval(schedule, 25);
      schedule();
      return context.state !== 'closed';
    } catch (e) { error(e); diagnostics.available = false; return false; }
  }

  function setVolume(value) {
    volume = clamp(finite(value, volume), 0, 1);
    if (graph) { try { target(graph.master.gain, outputVolume(), now(), .025); } catch (e) { error(e); } }
  }

  function setMuted(value) {
    muted = !!value;
    if (graph) { try { target(graph.master.gain, outputVolume(), now(), .025); } catch (e) { error(e); } }
  }

  function setPaused(value) {
    paused = !!value;
    const token = ++pauseToken;
    if (pauseTimer != null) clearTimeout(pauseTimer);
    pauseTimer = null;
    if (!graph || disposed) return;
    try {
      target(graph.scene.gain, paused ? 0 : 1, now(), .022);
      if (manualClock) return;
      if (paused) {
        // Let the short gain ramp finish before stopping the audio clock.
        pauseTimer = setTimeout(() => {
          pauseTimer = null;
          if (token !== pauseToken || !paused || disposed) return;
          try { context.suspend?.().catch(error); } catch (e) { error(e); }
        }, 100);
      } else {
        const promise = context.resume?.();
        promise?.catch(error);
        schedule();
      }
    } catch (e) { error(e); }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (timer) clearInterval(timer);
    if (pauseTimer != null) clearTimeout(pauseTimer);
    timer = null; pauseTimer = null;
    for (const source of continuous) { try { source.stop(); } catch {} }
    for (const v of voices) {
      for (const source of v.sources) { try { source.stop(); } catch {} }
      for (const node of v.nodes) { try { node.disconnect(); } catch {} }
    }
    voices.clear();
    for (const node of graph?.nodes || []) { try { node.disconnect(); } catch {} }
    if (ownsContext && context?.close) { try { context.close().catch(error); } catch {} }
  }

  return {
    start, update, setVolume, setMuted, setPaused, dispose,
    setMusicVolume(value) {
      musicVolume = clamp(finite(value, musicVolume), 0, 1);
      if (graph) { try { target(graph.music.gain, musicVolume * (completed ? .73 : .68 - danger * .13), now(), .03); } catch (e) { error(e); } }
    },
    setEffectsVolume(value) {
      effectsVolume = clamp(finite(value, effectsVolume), 0, 1);
      if (graph) { try { target(graph.effects.gain, effectsVolume * .82, now(), .03); } catch (e) { error(e); } }
    },
    getDiagnostics() {
      const t = now();
      return { ...diagnostics, errors: [...diagnostics.errors], started, paused, muted, volume,
        musicVolume, effectsVolume, contextState: context?.state || 'uninitialized',
        activeVoices: [...voices].filter(v => v.end > t).length, continuousSources: continuous.length,
        stage, danger, speed, scoreBar: Math.floor(scoreStep / 8), lastEventId };
    }
  };
}
