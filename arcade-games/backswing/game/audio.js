/**
 * BACKSWING — original procedural sound and music.
 * No context is created until start() is called from a user gesture.
 * Foley follows physical state. The score follows the journey without timing
 * player actions to a musical grid. No external assets or network requests.
 *
 * Optional test export: renderAudioAudition({ duration, sampleRate, levels })
 * renders the same graph offline and returns { buffer, metrics }.
 * Web Audio references used during implementation:
 * https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/AudioContext
 * https://developer.mozilla.org/en-US/docs/Web/API/OfflineAudioContext/startRendering
 * https://developer.mozilla.org/en-US/docs/Web/API/DynamicsCompressorNode
 */

const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : lo));
const midi = note => 440 * 2 ** ((note - 69) / 12);
const DEFAULT_LEVELS = Object.freeze({ master: 0.82, music: 0.56, effects: 0.90 });
const MAX_VOICES = 40;
const OUTPUT_TRIM = 2.5;
const TEMPO = 88;
const EIGHTH = 60 / TEMPO / 2;
const OUT_CHORDS = [[50, 57, 62, 65], [46, 53, 60, 65], [43, 50, 57, 62], [45, 52, 59, 64]];
const BACK_CHORDS = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 57, 62], [45, 52, 57, 64]];
// A human running stride, shared with the renderer. This is distance between
// alternate footfalls, not the complete left/right gait cycle.
const footfallStride = speed => 1.25 + Math.max(0, speed) * 0.105;

/** Original damped-string voice: finite excitation, no metallic inharmonics.
 * The half-sample low-pass delay is compensated in the fractional delay line.
 * Buffers are cached by the graph; no recording or network asset is needed.
 */
function pluckedStringBuffer(context, frequency, seconds, seed) {
  // The voice is deliberately dark; 22.05 kHz retains its useful harmonics and
  // keeps a first-use excitation small enough to build on the main thread.
  const rate = Math.min(22050, context.sampleRate);
  const buffer = context.createBuffer(1, Math.ceil(rate * seconds), rate);
  const output = buffer.getChannelData(0), random = seeded(seed);
  const delay = Math.max(3, rate / frequency - 0.5);
  const ring = new Float32Array(Math.ceil(delay) + 2);
  let previous = 0, smoothed = 0, mean = 0;
  for (let i = 0; i < ring.length; i++) {
    smoothed = smoothed * 0.42 + (random() * 2 - 1) * 0.58;
    ring[i] = smoothed; mean += smoothed;
  }
  mean /= ring.length;
  for (let i = 0; i < ring.length; i++) ring[i] -= mean;
  const damping = Math.exp(-5.2 / (seconds * frequency));
  const dcPole = Math.exp(-Math.PI * 2 * 28 / rate);
  let peak = 0, previousInput = 0, previousOutput = 0;
  for (let i = 0; i < output.length; i++) {
    const write = i % ring.length;
    const read = (write - delay + ring.length) % ring.length;
    const low = Math.floor(read), fraction = read - low;
    const delayed = ring[low] * (1 - fraction) + ring[(low + 1) % ring.length] * fraction;
    const value = (delayed + previous) * 0.5 * damping;
    previous = delayed; ring[write] = value;
    const centered = value - previousInput + dcPole * previousOutput;
    previousInput = value; previousOutput = centered;
    const attack = Math.min(1, i / (rate * 0.003));
    const release = Math.min(1, (output.length - 1 - i) / (rate * 0.08));
    output[i] = centered * attack * release;
    peak = Math.max(peak, Math.abs(output[i]));
  }
  if (peak > 0) for (let i = 0; i < output.length; i++) output[i] *= 0.68 / peak;
  return buffer;
}

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}

function noiseBuffer(context, seconds, seed, color = 'pink') {
  const buffer = context.createBuffer(2, Math.ceil(context.sampleRate * seconds), context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    const random = seeded(seed + channel * 977);
    let low = 0, middle = 0, slow = 0;
    for (let i = 0; i < data.length; i++) {
      const white = random() * 2 - 1;
      low = low * 0.987 + white * 0.013;
      middle = middle * 0.82 + white * 0.18;
      slow = slow * 0.998 + white * 0.002;
      data[i] = color === 'white' ? white * 0.45 : clamp(low * 2.2 + middle * 0.42 + white * 0.07 + slow, -0.85, 0.85);
    }
    // A gentle wrap prevents the loop seam from becoming a periodic click.
    const seam = Math.min(512, Math.floor(data.length / 8));
    for (let i = 0; i < seam; i++) {
      const a = i / seam;
      data[i] *= a;
      data[data.length - i - 1] *= a;
    }
    // A finite colored-noise loop otherwise carries a small channel-specific DC
    // value. Center the actual loop, retaining its matching endpoint values.
    let mean = 0;
    for (let i = 0; i < data.length; i++) mean += data[i];
    mean /= data.length;
    for (let i = 0; i < data.length; i++) data[i] -= mean;
  }
  return buffer;
}

function reverbBuffer(context) {
  const buffer = context.createBuffer(2, Math.ceil(context.sampleRate * 0.92), context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    const random = seeded(8491 + channel * 137);
    let smooth = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / context.sampleRate;
      smooth = smooth * 0.56 + (random() * 2 - 1) * 0.44;
      const attack = Math.min(1, Math.max(0, (t - 0.026) / 0.04));
      data[i] = smooth * attack * Math.exp(-t * 8.5) * 0.55;
    }
  }
  return buffer;
}

function safetyCurve() {
  const curve = new Float32Array(4097);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    const a = Math.abs(x);
    curve[i] = Math.sign(x) * (a <= 0.72 ? a : 0.72 + 0.23 * Math.tanh((a - 0.72) / 0.23));
  }
  return curve;
}

function smooth(param, value, at, response = 0.045) {
  if (Number.isFinite(value)) param.setTargetAtTime(value, at, response);
}

function retarget(param, value, at, response = 0.012) {
  if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(at);
  else {
    const current = param.value;
    param.cancelScheduledValues(at);
    param.setValueAtTime(current, at);
  }
  smooth(param, value, at, response);
}

function envelope(param, at, peak, attack, duration, release = duration * 0.7) {
  const end = at + duration;
  const held = Math.max(at + attack, end - release);
  param.setValueAtTime(0, at);
  param.linearRampToValueAtTime(Math.max(0.00001, peak), at + attack);
  if (held > at + attack) param.setValueAtTime(Math.max(0.00001, peak), held);
  param.exponentialRampToValueAtTime(0.00001, end);
  param.linearRampToValueAtTime(0, end + 0.012);
}

class SoundGraph {
  constructor(context, { offline = false, levels = DEFAULT_LEVELS } = {}) {
    this.context = context;
    this.offline = offline;
    this.levels = { ...DEFAULT_LEVELS, ...levels };
    this.nodes = new Set();
    this.sources = new Set();
    this.voices = new Set();
    this.created = 0;
    this.ended = 0;
    this.maxActive = 0;
    this.skipped = 0;
    this.lastControl = -Infinity;
    this.nextPulse = 0.04;
    this.pulse = 0;
    this.lastChord = '';
    this.stepPhase = 0;
    this.leftFoot = false;
    this.journey = 'out';
    this.lastState = null;
    this.lastImpactAt = -Infinity;
    this.stringCache = new Map();
    this.footsteps = 0;
    this.stringNotes = 0;
    this.bowNotes = 0;
    this.eventCooldowns = new Map();
    this.disposed = false;
    this.random = seeded(192735);

    const own = node => { this.nodes.add(node); return node; };
    this.own = own;
    this.music = own(context.createGain());
    this.arrangement = own(context.createGain());
    this.arrangement.gain.value = 1;
    this.arrangement.connect(this.music);
    this.effects = own(context.createGain());
    this.mix = own(context.createGain());
    this.compressor = own(context.createDynamicsCompressor());
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 14;
    this.compressor.ratio.value = 4;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.19;
    this.ceiling = own(context.createWaveShaper());
    this.ceiling.curve = safetyCurve();
    this.ceiling.oversample = '2x';
    this.outputTrim = own(context.createGain());
    // Calibrated from the actual player-default and maximum-level PCM renders.
    // Makeup follows compression and precedes the safety curve, preserving the
    // relative action envelopes without letting an unusual overlap bypass it.
    this.outputTrim.gain.value = OUTPUT_TRIM;
    this.master = own(context.createGain());
    this.gate = own(context.createGain());
    this.analyser = own(context.createAnalyser());
    this.analyser.fftSize = 1024;
    this.meter = new Float32Array(this.analyser.fftSize);
    this.music.connect(this.mix);
    this.effects.connect(this.mix);
    this.mix.connect(this.compressor);
    this.compressor.connect(this.outputTrim);
    this.outputTrim.connect(this.ceiling);
    this.ceiling.connect(this.master);
    this.master.connect(this.gate);
    this.gate.connect(this.analyser);
    this.analyser.connect(context.destination);
    this.gate.gain.value = 0;
    this.master.gain.value = clamp(this.levels.master);
    this.music.gain.value = clamp(this.levels.music);
    this.effects.gain.value = clamp(this.levels.effects);
    this.setLevels(this.levels, 0);

    this.room = own(context.createConvolver());
    this.room.buffer = reverbBuffer(context);
    this.room.normalize = true;
    this.musicSend = own(context.createGain());
    this.fxSend = own(context.createGain());
    this.musicSend.gain.value = 0.12;
    this.fxSend.gain.value = 0.035;
    this.music.connect(this.musicSend);
    this.effects.connect(this.fxSend);
    this.musicSend.connect(this.room);
    this.fxSend.connect(this.room);
    this.room.connect(this.mix);

    this.pink = noiseBuffer(context, 3.17, 93841);
    this.white = noiseBuffer(context, 1.73, 82413, 'white');
    this.air = this.noiseLoop(this.pink, 'bandpass', 1450, 0.5, 0);
    this.rub = this.noiseLoop(this.white, 'bandpass', 620, 0.7, 0);
    this.strain = this.noiseLoop(this.pink, 'bandpass', 280, 0.7, 0);
    this.flexure = this.noiseLoop(this.white, 'bandpass', 1120, 0.65, 0);
    this.site = this.noiseLoop(this.pink, 'bandpass', 760, 0.55, 0.006);
    this.tensionOscillators = [];
    this.tensionGain = own(context.createGain());
    this.tensionGain.gain.value = 0;
    const tensionFilter = own(context.createBiquadFilter());
    tensionFilter.type = 'lowpass';
    tensionFilter.frequency.value = 340;
    tensionFilter.Q.value = 0.5;
    this.tensionGain.connect(tensionFilter);
    tensionFilter.connect(this.effects);
    for (const detune of [-14, 13]) {
      const osc = own(context.createOscillator());
      osc.type = 'sine';
      osc.frequency.value = 45;
      osc.detune.value = detune;
      osc.connect(this.tensionGain);
      osc.start(0);
      this.sources.add(osc);
      this.tensionOscillators.push(osc);
    }

    // A warm, harmonic bowed voice has a sustained body and a soft onset;
    // unlike a struck resonator, its overtones do not ring out independently.
    this.bowWave = context.createPeriodicWave(new Float32Array(7),
      new Float32Array([0, 1, 0.38, 0.19, 0.11, 0.045, 0.018]));

    this.pads = [];
    OUT_CHORDS[0].forEach((note, index) => {
      const gain = own(context.createGain());
      const filter = own(context.createBiquadFilter());
      const pan = own(context.createStereoPanner());
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      filter.Q.value = 0.45;
      gain.gain.value = 0;
      pan.pan.value = [-0.62, 0.5, -0.24, 0.72][index];
      filter.connect(gain);
      gain.connect(pan);
      pan.connect(this.arrangement);
      const oscillators = [-4.5, 4.5].map((detune, voice) => {
        const osc = own(context.createOscillator());
        osc.type = voice === 0 ? 'triangle' : 'sine';
        osc.frequency.value = midi(note);
        osc.detune.value = detune;
        osc.connect(filter);
        osc.start(0);
        this.sources.add(osc);
        return osc;
      });
      this.pads.push({ gain, filter, oscillators });
    });
  }

  noiseLoop(buffer, type, frequency, q, gainValue) {
    const source = this.own(this.context.createBufferSource());
    const filter = this.own(this.context.createBiquadFilter());
    const gain = this.own(this.context.createGain());
    source.buffer = buffer;
    source.loop = true;
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    gain.gain.value = gainValue;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.effects);
    source.start(0, this.random() * buffer.duration);
    this.sources.add(source);
    return { source, filter, gain };
  }

  setLevels(levels, at = this.context.currentTime) {
    for (const name of ['master', 'music', 'effects']) {
      if (levels[name] !== undefined) this.levels[name] = clamp(levels[name]);
    }
    smooth(this.master.gain, this.levels.master, at, 0.025);
    smooth(this.music.gain, this.levels.music, at, 0.045);
    smooth(this.effects.gain, this.levels.effects, at, 0.025);
  }

  setGate(open, at = this.context.currentTime) {
    smooth(this.gate.gain, open ? 1 : 0, at, open ? 0.045 : 0.012);
  }

  activeCount(at) {
    let count = 0;
    for (const voice of this.voices) if (voice.end > at) count++;
    return count;
  }

  voice(nodes, source, end, at, amp) {
    const voice = { nodes, source, end, amp };
    this.voices.add(voice);
    this.created++;
    this.maxActive = Math.max(this.maxActive, this.activeCount(at));
    source.onended = () => {
      for (const node of nodes) { try { node.disconnect(); } catch { /* already disposed */ } }
      this.voices.delete(voice);
      this.ended++;
    };
    source.stop(end + 0.02);
  }

  noise(at, { frequency = 650, type = 'bandpass', q = 0.7, gain = 0.1, duration = 0.16, attack = 0.004, pan = 0, bus = this.effects, color = 'white', rate = 1 } = {}) {
    if (this.disposed || this.activeCount(at) >= MAX_VOICES) { this.skipped++; return; }
    const context = this.context;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const amp = context.createGain();
    const stereo = context.createStereoPanner();
    // GainNode defaults to 1. Keep it silent before the scheduled envelope: at
    // fractional sample boundaries a newly starting noise source can otherwise
    // leak one full-scale sample before setValueAtTime(0, at) takes effect.
    amp.gain.value = 0;
    source.buffer = color === 'pink' ? this.pink : this.white;
    source.loop = true;
    source.playbackRate.value = rate;
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    stereo.pan.value = clamp(pan, -0.85, 0.85);
    source.connect(filter);
    filter.connect(amp);
    amp.connect(stereo);
    stereo.connect(bus);
    envelope(amp.gain, at, gain, attack, duration);
    source.start(at, this.random() * source.buffer.duration);
    this.voice([source, filter, amp, stereo], source, at + duration + 0.012, at, amp);
  }

  tone(at, { frequency = 80, endFrequency = frequency, type = 'triangle', cutoff = 500, gain = 0.06, duration = 0.24, attack = 0.009, pan = 0, bus = this.effects } = {}) {
    if (this.disposed || this.activeCount(at) >= MAX_VOICES) { this.skipped++; return; }
    const context = this.context;
    const source = context.createOscillator();
    const filter = context.createBiquadFilter();
    const amp = context.createGain();
    const stereo = context.createStereoPanner();
    amp.gain.value = 0;
    source.type = type;
    source.frequency.setValueAtTime(Math.max(20, frequency), at);
    if (endFrequency !== frequency) source.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), at + duration * 0.75);
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    filter.Q.value = 0.5;
    stereo.pan.value = clamp(pan, -0.85, 0.85);
    source.connect(filter);
    filter.connect(amp);
    amp.connect(stereo);
    stereo.connect(bus);
    envelope(amp.gain, at, gain, attack, duration);
    source.start(at);
    this.voice([source, filter, amp, stereo], source, at + duration + 0.012, at, amp);
  }

  pluck(at, { note = 57, gain = 0.085, duration = 2.35, muted = false, pan = 0 } = {}) {
    if (this.disposed || this.activeCount(at) >= MAX_VOICES) { this.skipped++; return; }
    const context = this.context, variant = Math.floor(this.random() * 3);
    const key = `${note}:${variant}`;
    let buffer = this.stringCache.get(key);
    if (!buffer) {
      buffer = pluckedStringBuffer(context, midi(note), 2.7, 7109 + note * 97 + variant * 139);
      this.stringCache.set(key, buffer);
      if (this.stringCache.size > 24) this.stringCache.delete(this.stringCache.keys().next().value);
    }
    const source = context.createBufferSource(), filter = context.createBiquadFilter();
    const body = context.createBiquadFilter(), amp = context.createGain(), stereo = context.createStereoPanner();
    source.buffer = buffer;
    filter.type = 'lowpass'; filter.frequency.value = muted ? 680 : 1050; filter.Q.value = 0.5;
    body.type = 'peaking'; body.frequency.value = 240; body.Q.value = 0.72; body.gain.value = 2.5;
    amp.gain.value = 0;
    stereo.pan.value = clamp(pan, -0.7, 0.7);
    source.connect(filter); filter.connect(body); body.connect(amp); amp.connect(stereo); stereo.connect(this.arrangement);
    envelope(amp.gain, at, gain, muted ? 0.018 : 0.035, duration, duration * 0.3);
    source.start(at);
    this.stringNotes++;
    this.voice([source, filter, body, amp, stereo], source, at + duration + 0.012, at, amp);
  }

  bow(at, { note = 62, gain = 0.06, duration = 1.1, pan = -0.13 } = {}) {
    if (this.disposed || this.activeCount(at) >= MAX_VOICES) { this.skipped++; return; }
    const context = this.context, source = context.createOscillator();
    const filter = context.createBiquadFilter(), amp = context.createGain(), stereo = context.createStereoPanner();
    source.setPeriodicWave(this.bowWave);
    source.frequency.value = midi(note);
    source.detune.setValueAtTime(-3, at);
    source.detune.linearRampToValueAtTime(1.5, at + Math.min(0.24, duration / 3));
    source.detune.linearRampToValueAtTime(0, at + duration);
    filter.type = 'lowpass'; filter.frequency.value = 1250; filter.Q.value = 0.45;
    amp.gain.value = 0; stereo.pan.value = clamp(pan, -0.7, 0.7);
    source.connect(filter); filter.connect(amp); amp.connect(stereo); stereo.connect(this.arrangement);
    envelope(amp.gain, at, gain, 0.095, duration, Math.min(0.48, duration * 0.48));
    source.start(at); this.bowNotes++;
    this.voice([source, filter, amp, stereo], source, at + duration + 0.012, at, amp);
  }

  footstep(at, speed, flexible) {
    this.leftFoot = !this.leftFoot;
    this.footsteps++;
    const pan = this.leftFoot ? -0.14 : 0.14;
    const weight = clamp(speed / 13.5), variation = 0.9 + this.random() * 0.2;
    // A spring carries a muted elastic body; a receiving deck adds a dry sole
    // scrape. Neither surface produces a ringing metallic note.
    this.noise(at, { frequency: flexible ? 470 : 870, q: 0.55, gain: (0.034 + weight * 0.047) * variation,
      duration: flexible ? 0.09 : 0.064, attack: 0.005, pan, color: 'pink' });
    this.tone(at, { frequency: flexible ? 78 : 98, endFrequency: flexible ? 43 : 58,
      cutoff: 260, gain: (0.020 + weight * 0.020) * variation, duration: flexible ? 0.092 : 0.065, attack: 0.005, pan });
    this.noise(at + 0.011, { frequency: flexible ? 1250 : 1850, q: 0.45,
      gain: (flexible ? 0.014 : 0.025) * variation, duration: 0.04, attack: 0.006, pan });
  }

  event(event, state, at) {
    const type = event?.type;
    if (!type) return;
    const cooldown = type === 'land' ? 0.075 : type === 'launch' ? 0.065 : 0.035;
    const last = this.eventCooldowns.get(type) ?? -Infinity;
    if (at - last < cooldown) return;
    this.eventCooldowns.set(type, at);
    const intensity = clamp(event.intensity ?? 0.58, 0.08, 1);
    const player = state.player || {};
    const dx = (event.x ?? player.x ?? 0) - (player.x || 0);
    const dz = (event.z ?? player.z ?? 0) - (player.z || 0);
    const pan = clamp((dx * Math.cos(player.heading || 0) - dz * Math.sin(player.heading || 0)) / 12, -0.6, 0.6);
    switch (type) {
      case 'land':
        this.stepPhase = 0;
        this.leftFoot = false;
        this.lastImpactAt = at;
        this.noise(at, { frequency: 460 + intensity * 460, gain: 0.10 + intensity * 0.15, duration: 0.08 + intensity * 0.09, pan, color: 'pink' });
        this.tone(at, { frequency: 94 + intensity * 28, endFrequency: 49, gain: 0.035 + intensity * 0.045, duration: 0.10 + intensity * 0.12, cutoff: 290, pan });
        this.noise(at + 0.013, { frequency: 1650, q: 0.55, gain: 0.035 + intensity * 0.045, duration: 0.065, attack: 0.006, pan });
        break;
      case 'launch':
        this.lastImpactAt = at;
        this.noise(at, { frequency: 600 + intensity * 480, q: 0.48, gain: 0.11 + intensity * 0.1, duration: 0.27 + intensity * 0.18, attack: 0.018, pan, color: 'pink' });
        if (event.source !== 'jump') {
          this.tone(at, { frequency: 116 + intensity * 32, endFrequency: 60, type: 'triangle', cutoff: 320, gain: 0.025 + intensity * 0.035, duration: 0.25, attack: 0.018, pan });
          this.noise(at + 0.018, { frequency: 1430, q: 0.6, gain: 0.035 + intensity * 0.025, duration: 0.16, attack: 0.01, pan });
        }
        break;
      case 'latch':
        this.lastImpactAt = at;
        this.noise(at, { frequency: 1550, q: 0.85, gain: 0.20, duration: 0.045, pan });
        this.noise(at + 0.038, { frequency: 620, gain: 0.17, duration: 0.075, pan, color: 'pink' });
        this.tone(at + 0.007, { frequency: 105, endFrequency: 55, gain: 0.05, duration: 0.08, pan });
        break;
      case 'unlatch':
        this.lastImpactAt = at;
        this.noise(at, { frequency: 1050, gain: 0.12, duration: 0.055, pan });
        this.noise(at + 0.035, { frequency: 570, gain: 0.12, duration: 0.28, attack: 0.012, pan, color: 'pink' });
        break;
      case 'recover':
        this.stepPhase = 0; this.leftFoot = false;
        this.noise(at, { frequency: 780, type: 'lowpass', gain: 0.065, duration: 0.38, attack: 0.06, color: 'pink' });
        break;
      case 'turn':
        // The same six-note idea returns with a changed third; the player
        // remains free to move while the phrase opens into its homeward form.
        this.pulse = 0; this.nextPulse = at + 0.05; this.lastChord = '';
        this.tone(at, { frequency: midi(38), cutoff: 320, gain: 0.06, duration: 1.7, attack: 0.26, bus: this.arrangement });
        break;
      case 'finish':
        this.stepPhase = 0;
        this.pads.forEach((pad, i) => { for (const osc of pad.oscillators) smooth(osc.frequency, midi(BACK_CHORDS[0][i]), at, 0.28); });
        this.pluck(at + 0.08, { note: 50, gain: 0.085, duration: 2.5, muted: true, pan: 0.16 });
        this.bow(at + 0.22, { note: 62, gain: 0.05, duration: 2.5, pan: -0.13 });
        this.tone(at, { frequency: midi(38), cutoff: 380, gain: 0.065, duration: 2.1, attack: 0.22, bus: this.arrangement });
        this.noise(at, { frequency: 800, type: 'lowpass', gain: 0.045, duration: 1.1, attack: 0.15, color: 'pink' });
        break;
      // Checkpoints are spatial progress, not a machine dispensing prizes.
      default: break;
    }
  }

  musicalPulse(at, state, speed, altitude, grounded) {
    const index = this.pulse++;
    const part = index % 32;
    const chordIndex = Math.floor(index / 32) % 4;
    const chords = state.journey === 'back' ? BACK_CHORDS : OUT_CHORDS;
    const chord = chords[chordIndex];
    const chordKey = `${state.journey || 'out'}:${chordIndex}`;
    if (chordKey !== this.lastChord) {
      this.lastChord = chordKey;
      this.pads.forEach((pad, i) => {
        for (const osc of pad.oscillators) smooth(osc.frequency, midi(chord[i]), at, 0.21);
      });
    }
    const activity = clamp(speed / 11);
    // Six separated notes leave room for the player's own rhythm. The second
    // note borrows the chord's third, opening from F to F# on the return.
    const phrase = { 2: chord[2], 5: chord[3], 7: chord[2] + 2,
      18: chord[1], 21: chord[1] + 2, 23: chord[2] };
    if (phrase[part] !== undefined) {
      const lift = !grounded ? 1.09 : 1;
      this.bow(at, { note: phrase[part], gain: (0.055 + activity * 0.012 + altitude * 0.006) * lift,
        duration: part === 7 || part === 23 ? 1.65 : 1.02, pan: -0.13 });
    }
    if (part === 0 || part === 16) {
      this.pluck(at, { note: chord[0], gain: 0.105 + activity * 0.020, duration: 1.6, muted: true, pan: 0.21 });
      if (part === 0) this.tone(at, { frequency: midi(chord[0] - 12), cutoff: 240,
        gain: 0.027 + activity * 0.012, duration: 0.92, attack: 0.055, bus: this.arrangement });
    }
    if ([11, 27].includes(part) && activity > 0.18) {
      this.pluck(at, { note: chord[1], gain: 0.045 + activity * 0.020,
        duration: 0.72, muted: true, pan: 0.28 });
    }
    if ((part === 8 || part === 24) && grounded && speed > 2) {
      this.noise(at, { frequency: 1200, q: 0.45, gain: 0.022 + activity * 0.02,
        duration: 0.074, attack: 0.012, bus: this.arrangement, pan: part === 8 ? -0.25 : 0.25 });
      this.tone(at, { frequency: 146, endFrequency: 95, cutoff: 400, gain: 0.016 + activity * 0.008,
        duration: 0.075, attack: 0.006, bus: this.arrangement });
    }
  }

  update(state, dt, events = [], at = this.context.currentTime) {
    if (this.disposed || !state?.player) return;
    this.lastState = state;
    const player = state.player;
    const active = state.phase === 'playing' || state.phase === 'finished';
    const speed = Math.hypot(player.vx || 0, player.vz || 0);
    const vertical = Math.abs(player.vy || 0);
    const altitude = clamp((player.y || 0) / 48);
    const grounded = !!player.grounded;
    const motion = state.beams?.[player.surfaceId] || { q: 0, qv: 0, latched: false };
    const deflection = clamp(Math.abs(motion.q || 0) / 2.4);
    const deformationSpeed = clamp(Math.abs(motion.qv || 0) / 10);
    const load = clamp(player.load || 0);
    const airSpeed = clamp((speed + vertical * 0.58) / 20);

    if (at - this.lastControl >= 1 / 35) {
      this.lastControl = at;
      smooth(this.air.gain.gain, active ? 0.010 + airSpeed * airSpeed * 0.15 + (!grounded ? 0.011 : 0) : 0, at, 0.08);
      smooth(this.air.filter.frequency, 800 + airSpeed * 4800, at, 0.08);
      smooth(this.rub.gain.gain, active && grounded ? clamp(speed / 12) * (0.012 + load * 0.017) : 0, at, 0.025);
      smooth(this.rub.filter.frequency, 480 + speed * 75 + load * 220, at, 0.04);
      smooth(this.strain.gain.gain, active && grounded ? (motion.latched ? 0.002 : deflection * 0.020 + deformationSpeed * 0.035) : 0, at, 0.024);
      smooth(this.strain.filter.frequency, 245 + deflection * 245 + deformationSpeed * 90, at, 0.04);
      const flexGrain = 0.72 + Math.sin(at * 23) * 0.18 + Math.sin(at * 47) * 0.10;
      smooth(this.flexure.gain.gain, active && grounded && !motion.latched ? (load * 0.012 + deflection * 0.014 + deformationSpeed * 0.028) * flexGrain : 0, at, 0.018);
      smooth(this.flexure.filter.frequency, 820 + load * 430 + deformationSpeed * 320, at, 0.035);
      smooth(this.tensionGain.gain, active && grounded && !motion.latched ? (deflection * 0.0035 + load * 0.002) : 0, at, 0.035);
      for (const osc of this.tensionOscillators) smooth(osc.frequency, 40 + deflection * 28 + deformationSpeed * 4, at, 0.05);
      smooth(this.site.gain.gain, active ? 0.006 + altitude * 0.003 : 0, at, 0.3);
      const impactDuck = 0.18 * Math.exp(-Math.max(0, at - this.lastImpactAt) / 0.18);
      smooth(this.arrangement.gain, (1 - load * 0.22) * (1 - impactDuck), at, 0.035);
      this.pads.forEach((pad, i) => {
        const airLift = grounded ? 1 : 1.12;
        const endMix = state.phase === 'finished' ? 0.55 : 1;
        smooth(pad.gain.gain, active ? (0.003 + altitude * 0.0015 + clamp(speed / 12) * 0.001) * (i === 0 ? 0.6 : 1) * airLift * endMix : 0, at, 0.32);
        smooth(pad.filter.frequency, 530 + altitude * 360 + clamp(speed / 14) * 320, at, 0.4);
      });
    }

    if (!active) return;
    for (const event of events.slice(0, 32)) this.event(event, state, at);
    if (grounded && speed > 0.55) {
      const stride = footfallStride(speed);
      this.stepPhase += speed * clamp(dt, 0, 0.05) / stride;
      if (this.stepPhase >= 1) {
        this.stepPhase %= 1;
        this.footstep(at, speed, !!state.beams?.[player.surfaceId]);
      }
    }

    // The completed route has a deliberate resolution, not another drum loop.
    if (state.phase === 'finished') { this.journey = state.journey || 'back'; return; }
    if (this.nextPulse < at - EIGHTH) this.nextPulse = at + 0.02;
    let scheduled = 0;
    while (this.nextPulse < at + 0.095 && scheduled++ < 2) {
      this.musicalPulse(this.nextPulse, state, speed, altitude, grounded);
      this.nextPulse += EIGHTH;
    }
    this.journey = state.journey || 'out';
  }

  diagnostics(at = this.context.currentTime) {
    this.analyser.getFloatTimeDomainData(this.meter);
    let peak = 0, sum = 0;
    for (const value of this.meter) { peak = Math.max(peak, Math.abs(value)); sum += value * value; }
    return {
      sampleRate: this.context.sampleRate,
      baseLatency: this.context.baseLatency ?? null,
      outputLatency: this.context.outputLatency ?? null,
      continuousSources: this.sources.size,
      continuousNodes: this.nodes.size,
      activeVoices: this.activeCount(at),
      maximumActiveVoices: this.maxActive,
      voiceLimit: MAX_VOICES,
      voicesCreated: this.created,
      voicesEnded: this.ended,
      voicesSkipped: this.skipped,
      footfalls: this.footsteps,
      stringNotes: this.stringNotes,
      bowedNotes: this.bowNotes,
      cachedStringVoices: this.stringCache.size,
      scoreVersion: 4,
      outputTrim: OUTPUT_TRIM,
      peak,
      rms: Math.sqrt(sum / this.meter.length),
      compressorReduction: this.compressor.reduction,
      journey: this.journey,
      levels: { ...this.levels }
    };
  }

  resetRun(at = this.context.currentTime) {
    if (this.disposed) return;
    // A paused context can contain frozen impacts and a finish can still carry
    // its final plucks. Fade those voices before the fresh opening; do not tear
    // down the context or its bounded original-string cache.
    for (const voice of this.voices) {
      if (voice.end <= at) continue;
      retarget(voice.amp.gain, 0, at, 0.006);
      voice.end = at + 0.036;
      try { voice.source.stop(voice.end); } catch { /* already stopped */ }
    }
    for (const loop of [this.air, this.rub, this.strain, this.flexure, this.site]) retarget(loop.gain.gain, 0, at);
    retarget(this.tensionGain.gain, 0, at);
    retarget(this.arrangement.gain, 1, at, 0.025);
    this.pads.forEach((pad, i) => {
      retarget(pad.gain.gain, 0, at);
      for (const oscillator of pad.oscillators) retarget(oscillator.frequency, midi(OUT_CHORDS[0][i]), at, 0.04);
    });
    this.stepPhase = 0; this.leftFoot = false;
    this.pulse = 0; this.nextPulse = at + 0.04; this.lastChord = '';
    this.lastControl = -Infinity; this.lastImpactAt = -Infinity;
    this.journey = 'out'; this.lastState = null;
    this.eventCooldowns.clear();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const source of this.sources) { try { source.stop(); } catch { /* already stopped */ } }
    for (const voice of this.voices) {
      try { voice.source.stop(); } catch { /* already stopped */ }
      for (const node of voice.nodes) { try { node.disconnect(); } catch { /* already disconnected */ } }
    }
    for (const node of this.nodes) { try { node.disconnect(); } catch { /* already disconnected */ } }
    this.voices.clear();
    this.nodes.clear();
    this.sources.clear();
    this.stringCache.clear();
  }
}

export function createAudio() {
  let context = null;
  let graph = null;
  let disposed = false;
  let muted = false;
  let paused = false;
  let lastError = null;
  let suspension = null;
  let levels = { ...DEFAULT_LEVELS };
  let started = false;
  const hidden = () => typeof document !== 'undefined' && document.hidden;

  function applyGate() {
    if (!graph || !context || disposed) return;
    graph.setGate(started && !muted && !paused && !hidden());
  }

  function suspendSoon() {
    if (!context || disposed) return;
    if (suspension !== null) clearTimeout(suspension);
    applyGate();
    suspension = setTimeout(() => {
      suspension = null;
      if (context?.state === 'running' && (paused || hidden())) context.suspend().catch(() => {});
    }, 65);
  }

  async function resumeContext() {
    if (suspension !== null) { clearTimeout(suspension); suspension = null; }
    if (!context || disposed || paused || hidden()) return false;
    try {
      if (context.state === 'suspended') await context.resume();
      if (graph) graph.nextPulse = context.currentTime + 0.025;
      applyGate();
      return context.state === 'running';
    } catch (error) { lastError = String(error?.message || error); return false; }
  }

  const visibility = () => {
    if (!started || disposed) return;
    if (hidden()) suspendSoon();
    else if (!paused) void resumeContext();
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', visibility);

  return {
    async start() {
      if (disposed) return false;
      try {
        if (!context) {
          const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
          if (!Context) { lastError = 'Web Audio is unavailable in this browser.'; return false; }
          context = new Context({ latencyHint: 'interactive' });
          graph = new SoundGraph(context, { levels });
        }
        started = true;
        paused = false;
        return await resumeContext();
      } catch (error) { lastError = String(error?.message || error); return false; }
    },
    update(state, dt, events = []) {
      if (!graph || disposed || !started || context.state !== 'running' || paused || hidden()) return;
      graph.update(state, dt, events);
    },
    setLevels(next = {}) {
      for (const name of ['master', 'music', 'effects']) if (next[name] !== undefined) levels[name] = clamp(next[name]);
      if (graph) graph.setLevels(levels);
    },
    setMuted(value) { muted = !!value; applyGate(); },
    resetRun() { if (!disposed) graph?.resetRun(); },
    pause() { paused = true; suspendSoon(); },
    resume() { paused = false; return resumeContext(); },
    getDiagnostics() {
      return {
        available: !!(globalThis.AudioContext || globalThis.webkitAudioContext),
        started, muted, paused, hidden: hidden(), disposed,
        contextState: context?.state || 'uninitialized',
        lastError,
        levels: { ...levels },
        ...(graph ? graph.diagnostics() : {})
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (suspension !== null) clearTimeout(suspension);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', visibility);
      graph?.dispose();
      if (context && context.state !== 'closed') context.close().catch(() => {});
    }
  };
}

/** Deterministic test scene; not used by the game or its rules. */
function auditionFrame(t, previous) {
  const eventTimes = [[3, 'launch', 0.55], [4.5, 'land', 0.5], [6.7, 'latch', 0.7], [7.5, 'launch', 0.35], [8.8, 'land', 0.75], [11.4, 'turn', 0.8], [14.2, 'unlatch', 0.8], [14.43, 'launch', 0.92], [16, 'land', 0.85], [17.3, 'recover', 0.5], [19, 'finish', 0.7]];
  let grounded = true, vy = 0, load = 0, q = 0, qv = 0, latched = false;
  const speed = 3 + Math.min(7, t * 0.6);
  if (t > 2.35 && t < 3) { load = (t - 2.35) / 0.65; q = load * 1.4; qv = 2.2; }
  if (t >= 3 && t < 4.5) { grounded = false; vy = 11 - (t - 3) * 14.7; }
  if (t > 6 && t < 6.7) { load = (t - 6) / 0.7; q = load * 2; qv = 2.8; }
  if (t >= 6.7 && t < 7.5) { q = 2; latched = true; }
  if (t >= 7.5 && t < 8.8) { grounded = false; vy = 9.5 - (t - 7.5) * 14.6; }
  if (t >= 13.7 && t < 14.2) { q = 2; latched = true; }
  if (t >= 14.2 && t < 14.43) { q = 2 * (1 - (t - 14.2) / 0.23); qv = -8.7; }
  if (t >= 14.43 && t < 16) { grounded = false; vy = 12 - (t - 14.43) * 15.3; }
  const state = {
    phase: t >= 19 ? 'finished' : 'playing',
    journey: t >= 11.4 ? 'back' : 'out',
    time: t,
    player: { x: 0, y: t < 11.4 ? t * 2.8 : Math.max(0, (19 - t) * 4.2), z: t * 5, vx: t >= 19 ? 0 : Math.sin(t * 0.6) * 2, vy, vz: t >= 19 ? 0 : speed, heading: 0, grounded, surfaceId: t < 1.5 ? 'audition-deck' : 'audition-span', load, airtime: grounded ? 0 : 0.5 },
    beams: { 'audition-span': { q, qv, latched } }
  };
  const events = eventTimes.filter(([time]) => time > previous && time <= t).map(([, type, intensity]) => ({ type, intensity, x: state.player.x, y: state.player.y, z: state.player.z, surfaceId: 'audition-span' }));
  return { state, events };
}

export async function renderAudioAudition({ duration = 22, sampleRate = 32000, levels = DEFAULT_LEVELS } = {}) {
  const Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  if (!Offline) throw new Error('OfflineAudioContext is unavailable.');
  duration = clamp(duration, 3, 60);
  sampleRate = clamp(sampleRate, 16000, 48000);
  const context = new Offline(2, Math.ceil(duration * sampleRate), sampleRate);
  const graph = new SoundGraph(context, { offline: true, levels });
  graph.setGate(true, 0.02);
  let previous = -1;
  for (let t = 0; t < duration - 0.2; t += 1 / 60) {
    const frame = auditionFrame(t, previous);
    graph.update(frame.state, 1 / 60, frame.events, t + 0.025);
    previous = t;
  }
  graph.setGate(false, duration - 0.15);
  const buffer = await context.startRendering();
  let peak = 0, sum = 0, clippedSamples = 0, nonFiniteSamples = 0;
  let maxAdjacentSampleDelta = 0, maxAdjacentDeltaTime = 0, largeAdjacentDeltaSamples = 0;
  const dcOffsetPerChannel = [];
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    let channelSum = 0;
    for (let index = 0; index < samples.length; index++) {
      const value = samples[index];
      if (!Number.isFinite(value)) { nonFiniteSamples++; continue; }
      peak = Math.max(peak, Math.abs(value));
      sum += value * value;
      channelSum += value;
      if (Math.abs(value) >= 0.999) clippedSamples++;
      if (index > 0) {
        const delta = Math.abs(value - samples[index - 1]);
        if (delta > maxAdjacentSampleDelta) {
          maxAdjacentSampleDelta = delta;
          maxAdjacentDeltaTime = index / buffer.sampleRate;
        }
        // Diagnostic only: a deliberate dry impact can exceed this threshold.
        if (delta > 0.035) largeAdjacentDeltaSamples++;
      }
    }
    dcOffsetPerChannel.push(channelSum / samples.length);
  }
  const rms = Math.sqrt(sum / (buffer.length * buffer.numberOfChannels));
  const metrics = {
    duration: buffer.duration, sampleRate: buffer.sampleRate, channels: buffer.numberOfChannels,
    peak, peakDb: peak > 0 ? 20 * Math.log10(peak) : -Infinity,
    rms, rmsDb: rms > 0 ? 20 * Math.log10(rms) : -Infinity,
    clippedSamples, nonFiniteSamples, voicesCreated: graph.created,
    maximumActiveVoices: graph.maxActive, voiceLimit: MAX_VOICES, voicesSkipped: graph.skipped,
    maxAdjacentSampleDelta, maxAdjacentDeltaTime, largeAdjacentDeltaSamples,
    dcOffsetPerChannel, auditVersion: 4,
    footfalls: graph.footsteps, stringNotes: graph.stringNotes, bowedNotes: graph.bowNotes,
    cachedStringVoices: graph.stringCache.size, outputTrim: OUTPUT_TRIM,
    // Before the fix, the 32 kHz default render leaked one noise sample here.
    sampleProbe601600: buffer.length > 601604 ? Array.from({length: buffer.numberOfChannels}, (_, channel) =>
      Array.from(buffer.getChannelData(channel).slice(601597, 601604))) : null
  };
  graph.dispose();
  return { buffer, metrics };
}
