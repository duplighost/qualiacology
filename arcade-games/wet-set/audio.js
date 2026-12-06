const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
const midi = note => 440 * Math.pow(2, (note - 69) / 12);

/**
 * Original procedural score and physical contact sound.
 * No asset, network request, or AudioContext is created until requested.
 * unlock() is called from the player's gesture by main.js.
 */
export class WetSetAudio {
  constructor() {
    this.ctx = null;
    this.volume = 0.72;
    this.music = 0.48;
    this.sfx = 0.85;
    this.muted = false;
    this.paused = false;
    this.disposed = false;
    this.state = null;
    this.step = 0;
    this.nextStep = 0;
    this.tempo = 108;
    this.harmonyPhase = 0;
    this.gates = 0;
    this.seed = 0x50a7c31;
    this.activeVoices = new Set();
    this.continuousSources = [];
    this.nodes = [];
    this.lastEvent = Object.create(null);
    this.pendingMusicBytes = null;
    this.musicDecode = null;
    this.musicSource = null;
    this.musicBuffer = null;
    this.musicStatus = 'procedural';
    this.pauseTimer = 0;
  }

  random() {
    this.seed ^= this.seed << 13;
    this.seed ^= this.seed >>> 17;
    this.seed ^= this.seed << 5;
    return (this.seed >>> 0) / 4294967296;
  }

  async unlock() {
    if (this.disposed) return false;
    try {
      const wasRunning = this.ctx?.state === 'running';
      if (!this.ctx) {
        const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Context) return false;
        this.ctx = new Context({ latencyHint: 'interactive' });
        this.buildGraph();
      }
      if (this.ctx.state !== 'running') await this.ctx.resume();
      if (!wasRunning || !this.nextStep) this.nextStep = this.ctx.currentTime + 0.045;
      this.applyLevels();
      if (this.pendingMusicBytes && !this.musicDecode) this.decodeMusic();
      return this.ctx.state === 'running';
    } catch {
      // Sound failure never prevents riding.
      return false;
    }
  }

  gain(value = 1) {
    const node = this.ctx.createGain();
    node.gain.value = value;
    this.nodes.push(node);
    return node;
  }

  filter(type, frequency, q = 0.65) {
    const node = this.ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    this.nodes.push(node);
    return node;
  }

  buildGraph() {
    const ctx = this.ctx;
    this.master = this.gain(0);
    this.musicBus = this.gain(0);
    this.fxBus = this.gain(0);
    this.proceduralBus = this.gain(1);
    this.assetBus = this.gain(0);
    this.proceduralBus.connect(this.musicBus);
    this.assetBus.connect(this.musicBus);
    this.musicBus.connect(this.master);
    this.fxBus.connect(this.master);
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -11;
    this.limiter.knee.value = 14;
    this.limiter.ratio.value = 4;
    this.limiter.attack.value = 0.004;
    this.limiter.release.value = 0.18;
    this.master.connect(this.limiter);
    this.limiter.connect(ctx.destination);
    this.nodes.push(this.limiter);

    // Deterministic, locally generated contact textures. No sampled library.
    const samples = Math.ceil(ctx.sampleRate * 2);
    this.white = ctx.createBuffer(1, samples, ctx.sampleRate);
    this.brown = ctx.createBuffer(1, samples, ctx.sampleRate);
    const white = this.white.getChannelData(0);
    const brown = this.brown.getChannelData(0);
    let low = 0;
    for (let i = 0; i < samples; i++) {
      const value = this.random() * 2 - 1;
      low = low * 0.975 + value * 0.025;
      white[i] = value * 0.8;
      brown[i] = clamp(low * 4.4, -0.95, 0.95);
    }
    // Remove the loop's edge discontinuity with a short cyclic crossfade.
    const seam = Math.min(1200, Math.floor(samples / 8));
    for (let i = 0; i < seam; i++) {
      const f = i / seam;
      const j = samples - seam + i;
      brown[j] = brown[j] * (1 - f) + brown[i] * f;
      white[j] = white[j] * (1 - f) + white[i] * f;
    }

    this.wetFilter = this.filter('lowpass', 750, 0.5);
    this.wetGain = this.gain(0);
    this.wetFilter.connect(this.wetGain).connect(this.fxBus);
    this.wetSource = this.loop(this.brown, this.wetFilter, 0.83);

    this.dryHigh = this.filter('highpass', 640, 0.55);
    this.dryFilter = this.filter('lowpass', 2200, 0.5);
    this.dryGain = this.gain(0);
    this.dryHigh.connect(this.dryFilter).connect(this.dryGain).connect(this.fxBus);
    this.drySource = this.loop(this.white, this.dryHigh, 1.13);

    this.pressFilter = this.filter('bandpass', 330, 0.7);
    this.pressGain = this.gain(0);
    this.pressFilter.connect(this.pressGain).connect(this.fxBus);
    this.pressSource = this.loop(this.white, this.pressFilter, 0.72);

    this.airFilter = this.filter('highpass', 2400, 0.65);
    this.airGain = this.gain(0);
    this.airFilter.connect(this.airGain).connect(this.fxBus);
    this.airSource = this.loop(this.white, this.airFilter, 1.7);

    this.strainGain = this.gain(0);
    this.strainFilter = this.filter('lowpass', 230, 0.45);
    this.strain = ctx.createOscillator();
    this.strain.type = 'triangle';
    this.strain.frequency.value = 68;
    this.strain.connect(this.strainFilter).connect(this.strainGain).connect(this.fxBus);
    this.strain.start();
    this.continuousSources.push(this.strain);
  }

  loop(buffer, destination, rate = 1) {
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = rate;
    source.connect(destination);
    source.start(0, this.random() * 1.5);
    this.continuousSources.push(source);
    return source;
  }

  target(param, value, timeConstant = 0.065) {
    if (!this.ctx || !param) return;
    const now = this.ctx.currentTime;
    if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(now);
    else param.cancelScheduledValues(now);
    param.setTargetAtTime(value, now, timeConstant);
  }

  applyLevels() {
    if (!this.ctx) return;
    this.target(this.master.gain, this.muted || this.paused ? 0 : this.volume * 0.84, 0.07);
    this.target(this.musicBus.gain, this.music * 0.57, 0.08);
    this.target(this.fxBus.gain, this.sfx * 0.94, 0.06);
  }

  setMuted(value) { this.muted = Boolean(value); this.applyLevels(); }
  setVolume(value) { this.volume = clamp(Number(value)); this.applyLevels(); }
  setMusic(value) { this.music = clamp(Number(value)); this.applyLevels(); }
  setSfx(value) { this.sfx = clamp(Number(value)); this.applyLevels(); }

  setPaused(value) {
    const paused = Boolean(value);
    if (paused === this.paused) return;
    this.paused = paused;
    clearTimeout(this.pauseTimer);
    if (!this.ctx) return;
    this.applyLevels();
    if (paused) {
      // First fade, then suspend. Optional music and the sound clock retain
      // their position instead of silently playing through a long pause.
      this.pauseTimer = setTimeout(() => {
        if (this.paused && !this.disposed && this.ctx?.state === 'running') this.ctx.suspend().catch(() => {});
      }, 240);
    } else {
      this.nextStep = this.ctx.currentTime + 0.055;
      if (this.ctx.state === 'suspended') this.ctx.resume().then(() => {
        if (!this.disposed) {
          this.nextStep = this.ctx.currentTime + 0.055;
          this.applyLevels();
        }
      }).catch(() => {});
    }
  }

  update(dt, state) {
    this.state = state;
    if (!this.ctx || this.disposed || this.ctx.state === 'closed') return;
    const p = state?.player || {};
    const velocity = clamp((Number(p.speed) || Math.hypot(p.vx || 0, p.vz || 0)) / 15);
    const contact = p.grounded && !this.paused ? 1 : 0;
    const wetness = clamp(Number(state?.wetness));
    const pressing = p.pressing ? 1 : 0;
    const charge = clamp(Number(p.charge));
    const lean = clamp(Math.abs(Number(p.lean) || 0));
    const rolling = Math.sqrt(velocity) * contact;
    this.target(this.wetGain.gain, rolling * (0.038 + wetness * 0.115) * (1 + pressing * 0.35));
    this.target(this.dryGain.gain, rolling * (0.01 + (1 - wetness) * 0.056));
    this.target(this.pressGain.gain, rolling * pressing * (0.04 + wetness * 0.065) * (0.7 + lean * 0.5), 0.035);
    this.target(this.airGain.gain, !p.grounded && !this.paused ? velocity * 0.023 : 0, 0.12);
    this.target(this.strainGain.gain, rolling * pressing * (0.018 + lean * 0.024), 0.045);
    this.target(this.wetFilter.frequency, 320 + velocity * 1050 + pressing * 200);
    this.target(this.dryFilter.frequency, 1000 + velocity * 3300);
    this.target(this.pressFilter.frequency, 190 + velocity * 430 + lean * 210, 0.04);
    this.target(this.strain.frequency, 53 + velocity * 31 + charge * 17 + lean * 13, 0.05);
    this.target(this.wetSource.playbackRate, 0.55 + velocity * 0.8, 0.13);
    this.target(this.drySource.playbackRate, 0.75 + velocity * 0.95, 0.12);
    if (this.paused || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const stepDuration = 60 / this.tempo / 4;
    // A stalled tab must never schedule an old backlog of percussion.
    if (this.nextStep < now - 0.25) this.nextStep = now + 0.025;
    let scheduled = 0;
    while (this.nextStep < now + 0.11 && scheduled < 5) {
      if (!this.musicBuffer && this.music > 0.001 && !this.muted) this.rhythm(this.step, this.nextStep);
      this.step++;
      this.nextStep += stepDuration;
      scheduled++;
    }
  }

  track(source, nodes) {
    this.activeVoices.add(source);
    source.onended = () => {
      this.activeVoices.delete(source);
      for (const node of nodes) { try { node.disconnect(); } catch {} }
    };
  }

  tone(time, frequency, length, level, options = {}) {
    if (!this.ctx || this.activeVoices.size > 160) return;
    const ctx = this.ctx;
    const when = Math.max(ctx.currentTime, time);
    const duration = Math.max(0.035, length);
    const oscillator = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const envelope = ctx.createGain();
    oscillator.type = options.type || 'triangle';
    oscillator.frequency.setValueAtTime(Math.max(20, frequency), when);
    if (options.endFrequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, options.endFrequency), when + duration * 0.78);
    if (options.detune) oscillator.detune.value = options.detune;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(options.cutoff || 950, when);
    filter.Q.value = 0.45;
    if (options.endCutoff) filter.frequency.exponentialRampToValueAtTime(options.endCutoff, when + duration);
    const attack = Math.min(duration * 0.3, options.attack || 0.008);
    envelope.gain.setValueAtTime(0, when);
    envelope.gain.linearRampToValueAtTime(Math.max(0.0001, level), when + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    oscillator.connect(filter).connect(envelope).connect(options.bus || this.proceduralBus);
    this.track(oscillator, [oscillator, filter, envelope]);
    oscillator.start(when);
    oscillator.stop(when + duration + 0.025);
  }

  noise(time, length, level, options = {}) {
    if (!this.ctx || this.activeVoices.size > 160) return;
    const ctx = this.ctx;
    const when = Math.max(ctx.currentTime, time);
    const duration = Math.max(0.025, length);
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const envelope = ctx.createGain();
    source.buffer = options.brown ? this.brown : this.white;
    source.playbackRate.value = options.rate || 1;
    filter.type = options.type || 'bandpass';
    filter.frequency.setValueAtTime(options.frequency || 1200, when);
    filter.Q.value = options.q || 0.6;
    if (options.endFrequency) filter.frequency.exponentialRampToValueAtTime(options.endFrequency, when + duration);
    const attack = Math.min(duration * 0.3, options.attack || 0.003);
    envelope.gain.setValueAtTime(0, when);
    envelope.gain.linearRampToValueAtTime(Math.max(0.0001, level), when + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    source.connect(filter).connect(envelope).connect(options.bus || this.proceduralBus);
    this.track(source, [source, filter, envelope]);
    source.start(when, this.random() * 0.7);
    source.stop(when + duration + 0.025);
  }

  kick(time, strength = 1) {
    this.tone(time, 128, 0.27, 0.47 * strength, { type: 'sine', endFrequency: 42, cutoff: 900, attack: 0.002 });
    this.noise(time, 0.03, 0.018 * strength, { type: 'lowpass', frequency: 1400 });
  }

  snare(time, strength = 1) {
    this.noise(time, 0.14, 0.19 * strength, { type: 'highpass', frequency: 1050 });
    this.noise(time + 0.009, 0.095, 0.06 * strength, { type: 'bandpass', frequency: 2800, q: 0.8 });
    this.tone(time, 177, 0.105, 0.105 * strength, { type: 'triangle', endFrequency: 129, cutoff: 850, attack: 0.002 });
  }

  chord(time, notes, level, length, bus = this.proceduralBus) {
    notes.forEach((note, index) => {
      const frequency = midi(note);
      this.tone(time + index * 0.004, frequency, length, level, {
        type: 'sawtooth', cutoff: 1100 + index * 85, endCutoff: 380 + index * 65,
        attack: 0.028, detune: index % 2 ? 5 : -4, bus
      });
      this.tone(time + index * 0.004, frequency * 0.5, length * 0.85, level * 0.23, {
        type: 'triangle', cutoff: 420, attack: 0.035, bus
      });
    });
  }

  rhythm(index, time) {
    const step = index % 16;
    const bar = Math.floor(index / 16);
    const phrase = bar % 16;
    const flow = clamp(Number(this.state?.flow));
    const moving = clamp((Number(this.state?.player?.speed) || 0) / 14);
    const intensity = 0.65 + flow * 0.23 + moving * 0.12;
    if (step === 0) this.harmonyPhase = this.state?.wetness < 0.55 ? 1 : 0;
    const roots = this.harmonyPhase ? [38, 35, 31, 33] : [38, 41, 34, 36];
    const voicings = this.harmonyPhase
      ? [[12, 16, 19, 23, 26], [12, 15, 19, 22, 26], [12, 16, 19, 23, 26], [12, 16, 19, 21, 26]]
      : [[12, 15, 19, 22, 26], [12, 16, 19, 23, 26], [12, 16, 19, 23, 26], [12, 16, 19, 21, 26]];
    const progression = Math.floor(bar / 2) % 4;
    const root = roots[progression];
    // Sixteen-bar arrangement breathes: a sparse first phrase, denser second,
    // one half-time turnaround, and a small pickup rather than a looping fill.
    const turnaround = phrase === 15;
    const sparse = phrase === 0 || phrase === 8;
    if (step === 0 || step === 8 || (!sparse && step === 6) || (flow > 0.6 && step === 11)) this.kick(time, intensity * (step === 6 || step === 11 ? 0.72 : 1));
    if (step === 4 || step === 12) this.snare(time + 0.006, intensity * (turnaround && step === 4 ? 0.65 : 0.9));
    if (turnaround && (step === 14 || step === 15)) this.snare(time, intensity * (step === 14 ? 0.28 : 0.45));
    if (step % 2 === 0 || (!sparse && step % 4 === 3)) {
      const offbeat = step % 4 === 2;
      this.noise(time + (step % 2 ? 0.012 : 0.002), offbeat ? 0.068 : 0.037, (offbeat ? 0.045 : 0.025) * intensity, { type: 'highpass', frequency: 6200 + moving * 1100 });
    }
    if (!sparse && (step === 3 || step === 10)) this.noise(time + 0.004, 0.075, 0.045 * intensity, { type: 'bandpass', frequency: 1250, q: 1.3, brown: true });

    const bassSteps = sparse ? [0, 6, 10] : [0, 3, 6, 8, 11, 14];
    if (bassSteps.includes(step)) {
      const interval = step === 3 ? 7 : step === 11 ? 12 : step === 14 ? progression === 3 ? 2 : 7 : 0;
      const note = root + interval;
      const strength = (step === 0 || step === 8 ? 0.185 : 0.138) * intensity;
      this.tone(time + 0.009, midi(note), step === 6 ? 0.32 : 0.22, strength, { type: 'triangle', cutoff: 660 + flow * 400, attack: 0.007 });
      this.tone(time + 0.009, midi(note), 0.16, strength * 0.19, { type: 'sawtooth', cutoff: 370, detune: -3, attack: 0.008 });
    }
    if (step === 2 || (!sparse && step === 10)) {
      const notes = voicings[progression].map(interval => root + interval);
      this.chord(time + 0.013, notes, (this.harmonyPhase ? 0.026 : 0.023) * intensity, this.harmonyPhase ? 0.72 : 0.43);
    }
    // A soft, low-register answer enters as the concrete sets. Its attack is
    // breath-like; there are no metallic oscillators or bell envelopes.
    if (this.harmonyPhase && !sparse && (step === 5 || step === 13)) {
      const interval = voicings[progression][step === 5 ? 2 : 4];
      this.tone(time + 0.02, midi(root + interval), 0.52, 0.032 + flow * 0.013, {
        type: 'triangle', cutoff: 850, endCutoff: 500, attack: 0.075, detune: step === 5 ? -5 : 5
      });
    }
  }

  trigger(type, amount = 1) {
    if (!this.ctx || this.disposed || this.paused || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const cooldown = { press: 0.08, release: 0.1, land: 0.11, bump: 0.12, gate: 0.16, recover: 0.2, cure: 0.5, finish: 0.5 }[type] ?? 0.08;
    if (now - (this.lastEvent[type] ?? -100) < cooldown) return;
    this.lastEvent[type] = now;
    const strength = clamp(Number(amount), 0.08, 1.4);
    const bus = this.fxBus;
    switch (type) {
      case 'press':
        this.noise(now, 0.13, 0.1 * strength, { frequency: 380, endFrequency: 170, brown: true, bus });
        break;
      case 'release':
        this.noise(now, 0.23, 0.14 * strength, { frequency: 900, endFrequency: 2200, q: 0.4, attack: 0.014, bus });
        this.tone(now, 91, 0.14, 0.07 * strength, { type: 'triangle', endFrequency: 57, cutoff: 500, bus });
        break;
      case 'land':
        this.tone(now, 88, 0.22, 0.29 * strength, { type: 'sine', endFrequency: 38, cutoff: 650, attack: 0.002, bus });
        this.noise(now, 0.16, 0.31 * strength, { type: 'lowpass', frequency: 830, endFrequency: 270, brown: true, bus });
        this.noise(now + 0.008, 0.065, 0.095 * strength, { frequency: 1550, q: 0.7, bus });
        break;
      case 'bump':
        this.noise(now, 0.09, 0.17 * strength, { type: 'lowpass', frequency: 600, brown: true, bus });
        this.tone(now, 126, 0.1, 0.1 * strength, { type: 'triangle', endFrequency: 65, cutoff: 500, bus });
        break;
      case 'gate':
        if (strength < 0.7) {
          this.noise(now, 0.13, 0.05, { type: 'bandpass', frequency: 1200, q: 0.4, bus });
        } else {
          const notes = this.harmonyPhase ? [50, 54, 57, 61] : [50, 53, 57, 60];
          this.chord(now, notes.map(note => note + (this.gates % 2 ? 0 : -12)), 0.021, 0.46, bus);
          this.noise(now, 0.115, 0.105, { type: 'highpass', frequency: 950, bus });
          this.gates++;
        }
        break;
      case 'recover':
        this.noise(now, 0.24, 0.11, { frequency: 740, endFrequency: 190, brown: true, attack: 0.035, bus });
        break;
      case 'cure':
        this.chord(now + 0.015, [50, 54, 57, 61, 64], 0.019, 1.15, bus);
        this.noise(now, 0.4, 0.05, { type: 'lowpass', frequency: 1300, endFrequency: 360, brown: true, attack: 0.05, bus });
        break;
      case 'finish':
        this.chord(now + 0.05, [38, 50, 54, 57, 61, 64], 0.025, 1.5, bus);
        this.tone(now, 94, 0.4, 0.21, { type: 'sine', endFrequency: 42, cutoff: 700, attack: 0.002, bus });
        this.noise(now + 0.03, 0.25, 0.1, { type: 'highpass', frequency: 800, attack: 0.012, bus });
        break;
    }
  }

  /**
   * Optional, explicitly supplied local track. No automatic fetch is performed.
   * A fetch failure leaves the complete procedural score running.
   */
  async loadMusic(url) {
    if (this.disposed || !url) return false;
    try {
      const response = await fetch(url);
      if (!response.ok) return false;
      const bytes = await response.arrayBuffer();
      if (this.disposed) return false;
      this.pendingMusicBytes = bytes;
      this.musicStatus = 'queued';
      return this.ctx ? await this.decodeMusic() : true;
    } catch {
      this.musicStatus = this.musicBuffer ? 'asset' : 'procedural';
      return false;
    }
  }

  async decodeMusic() {
    if (this.musicDecode) return this.musicDecode;
    if (!this.ctx || !this.pendingMusicBytes || this.disposed) return false;
    this.musicDecode = (async () => {
      try {
        const buffer = await this.ctx.decodeAudioData(this.pendingMusicBytes.slice(0));
        if (this.disposed || !this.ctx || this.ctx.state === 'closed') return false;
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(this.assetBus);
        try { this.musicSource?.stop(); } catch {}
        try { this.musicSource?.disconnect(); } catch {}
        this.musicSource = source;
        this.musicBuffer = buffer;
        this.pendingMusicBytes = null;
        this.musicStatus = 'asset';
        source.start(this.ctx.currentTime + 0.03);
        this.target(this.assetBus.gain, 0.74, 0.38);
        this.target(this.proceduralBus.gain, 0, 0.3);
        return true;
      } catch {
        this.pendingMusicBytes = null;
        this.musicStatus = this.musicBuffer ? 'asset' : 'procedural';
        return false;
      } finally {
        this.musicDecode = null;
      }
    })();
    return this.musicDecode;
  }

  // A read-only tap of the same post-compressor mix sent to the speakers.
  // Used by the separate QA recorder; this does not create a microphone or
  // alter the game's signal chain, settings, score, or event scheduling.
  createCaptureTap() {
    if (!this.ctx || this.disposed) throw new Error('Unlock game audio before capturing it.');
    const destination = this.ctx.createMediaStreamDestination();
    const analyser = this.ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.1;
    this.limiter.connect(destination);
    this.limiter.connect(analyser);
    let disconnected = false;
    return {
      stream: destination.stream,
      analyser,
      disconnect: () => {
        if (disconnected) return;
        disconnected = true;
        try { this.limiter?.disconnect(destination); } catch {}
        try { this.limiter?.disconnect(analyser); } catch {}
        destination.stream.getTracks().forEach(track => track.stop());
        try { destination.disconnect(); } catch {}
        try { analyser.disconnect(); } catch {}
      }
    };
  }

  diagnostics() {
    return {
      available: Boolean(this.ctx),
      context: this.ctx?.state || 'locked',
      music: this.musicStatus,
      activeVoices: this.activeVoices.size,
      continuousSources: this.continuousSources.length,
      muted: this.muted,
      paused: this.paused
    };
  }

  dispose() {
    this.disposed = true;
    clearTimeout(this.pauseTimer);
    for (const source of this.activeVoices) { try { source.stop(); } catch {} try { source.disconnect(); } catch {} }
    this.activeVoices.clear();
    for (const source of this.continuousSources) { try { source.stop(); } catch {} try { source.disconnect(); } catch {} }
    this.continuousSources.length = 0;
    try { this.musicSource?.stop(); } catch {}
    try { this.musicSource?.disconnect(); } catch {}
    this.nodes.forEach(node => { try { node.disconnect(); } catch {} });
    this.nodes.length = 0;
    if (this.ctx && this.ctx.state !== 'closed') this.ctx.close().catch(() => {});
    this.ctx = null;
    this.pendingMusicBytes = null;
    this.musicBuffer = null;
    this.state = null;
  }
}
