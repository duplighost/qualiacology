/* BORROWED HILLS — synchronized original score and material sound.
 * All score assets are local. No instrument or effect uses a bell/chime timbre.
 * Audio starts only after init() is called by a user gesture.
 */

const STEMS = ["body", "motion", "people", "shore"];
const LOOP_SECONDS = 80;
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));

export class SoundEngine {
  constructor() {
    this.ready = false;
    this.status = "idle";
    this.failure = null;
    this.context = null;
    this.buffers = new Map();
    this.stemGains = new Map();
    this.sources = new Set();
    this.loops = [];
    this.transients = new Map();
    this.musicVolume = 0.72;
    this.effectsVolume = 0.70;
    this.running = false;
    this.paused = false;
    this.finished = false;
    this.fallback = false;
    this.transportOffset = 0;
    this.transportOrigin = 0;
    this._wantRunning = false;
    this._initPromise = null;
    this._disposed = false;
    this._eventKeys = new Set();
    this._eventOrder = [];
    this._randomState = 1957;
    this._abort = null;
    this._loadTimer = null;
    this._waveSlots = [];
    this._state = { speed: 0, grounded: true, charge: 0, progress: 0, exchanges: 0 };
  }

  async init() {
    if (this._disposed) return false;
    if (this._initPromise) {
      this._unlock();
      return this._initPromise;
    }
    const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioContextClass) {
      this.status = "unavailable";
      this.failure = "This browser does not expose Web Audio.";
      return false;
    }
    try {
      // Construct and resume synchronously in the originating gesture.
      this.context = new AudioContextClass({ latencyHint: "interactive" });
      this._createGraph();
      this._unlock();
    } catch (error) {
      this.status = "unavailable";
      this.failure = `Audio could not start: ${error?.message || "unknown error"}`;
      return false;
    }
    this.status = "loading";
    this._abort = new AbortController();
    this._loadTimer = setTimeout(() => this._abort?.abort(), 18000);
    this._initPromise = (async () => {
      const loaded = await Promise.allSettled(STEMS.map(async (name) => {
        const buffer = await this._loadFile(`${name}.ogg`);
        return [name, buffer];
      }));
      if (this._disposed) return false;
      const failures = [];
      for (let i = 0; i < loaded.length; i++) {
        const result = loaded[i];
        if (result.status === "fulfilled") this.buffers.set(...result.value);
        else failures.push(STEMS[i]);
      }
      if (failures.length) {
        // A local complete mix also permits playback on a browser unable to decode Vorbis.
        try {
          const fallback = await this._loadFile("the-ground-we-give.mp3");
          this.buffers.clear();
          this.buffers.set("body", fallback);
          this.fallback = true;
          this.failure = "The complete score is playing; separate layers were unavailable.";
        } catch {
          this.failure = `Some score layers could not load (${failures.join(", ")}). Material sound remains available.`;
        }
      }
      clearTimeout(this._loadTimer);
      this._loadTimer = null;
      this.ready = true;
      this.status = this.failure ? "partial" : "ready";
      if (this._wantRunning) this.start();
      return true;
    })().catch((error) => {
      clearTimeout(this._loadTimer);
      this._loadTimer = null;
      if (this._disposed) return false;
      this.failure = `Score unavailable: ${error?.message || "load failed"}. Material sound remains available.`;
      this.ready = Boolean(this.context);
      this.status = "partial";
      if (this._wantRunning && this.ready) this.start();
      return this.ready;
    });
    return this._initPromise;
  }

  async _loadFile(filename) {
    const url = new URL(`./audio/${filename}`, import.meta.url);
    const response = await fetch(url, { signal: this._abort.signal });
    if (!response.ok) throw new Error(`${filename}: HTTP ${response.status}`);
    const bytes = await response.arrayBuffer();
    return this.context.decodeAudioData(bytes);
  }

  _unlock() {
    if (this.context && this.context.state !== "closed") {
      const promise = this.context.resume();
      if (promise?.catch) promise.catch(() => { /* A later gesture may unlock it. */ });
    }
  }

  _createGraph() {
    const c = this.context;
    this.musicBus = c.createGain();
    this.effectsBus = c.createGain();
    this.master = c.createGain();
    this.limiter = c.createDynamicsCompressor();
    this.limiter.threshold.value = -5;
    this.limiter.knee.value = 7;
    this.limiter.ratio.value = 12;
    this.limiter.attack.value = 0.003;
    this.limiter.release.value = 0.18;
    this.master.gain.value = 0.84;
    this.musicBus.gain.value = this.musicVolume;
    this.effectsBus.gain.value = this.effectsVolume;
    this.musicBus.connect(this.master);
    this.effectsBus.connect(this.master);
    this.master.connect(this.limiter);
    this.limiter.connect(c.destination);
    for (const name of STEMS) {
      const gain = c.createGain();
      gain.gain.value = 0;
      gain.connect(this.musicBus);
      this.stemGains.set(name, gain);
    }
    this._noise = this._makeNoise(6, false);
    this._brownNoise = this._makeNoise(8, true);
    this._impact = this._makeTransient("land");
    this._release = this._makeTransient("release");
    this._receive = this._makeTransient("receive");
  }

  _random() {
    this._randomState = (1664525 * this._randomState + 1013904223) >>> 0;
    return this._randomState / 4294967296;
  }

  _makeNoise(seconds, brown) {
    const c = this.context;
    const buffer = c.createBuffer(2, Math.round(seconds * c.sampleRate), c.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        const white = this._random() * 2 - 1;
        last = brown ? 0.974 * last + 0.026 * white : 0.22 * last + 0.78 * white;
        data[i] = last * (brown ? 4.4 : 0.75);
      }
      // Smooth the periodic join without a repeated silence or audible hard edge.
      const edge = Math.min(512, Math.floor(data.length / 4));
      const midpoint = (data[0] + data[data.length - 1]) * 0.5;
      for (let i = 0; i < edge; i++) {
        const t = i / edge;
        const blend = t * t * (3 - 2 * t);
        data[i] = midpoint * (1 - blend) + data[i] * blend;
        data[data.length - 1 - i] = midpoint * (1 - blend) + data[data.length - 1 - i] * blend;
      }
    }
    return buffer;
  }

  _makeTransient(kind) {
    const c = this.context;
    const duration = kind === "land" ? 0.40 : kind === "release" ? 0.68 : 0.80;
    const buffer = c.createBuffer(1, Math.ceil(duration * c.sampleRate), c.sampleRate);
    const data = buffer.getChannelData(0);
    let low = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / c.sampleRate;
      const white = this._random() * 2 - 1;
      low = low * 0.86 + white * 0.14;
      if (kind === "land") {
        const phase = 2 * Math.PI * (43 * t + 2.3 * (1 - Math.exp(-t * 22)));
        data[i] = (Math.sin(phase) * Math.exp(-t * 21) * 0.64
          + low * Math.exp(-t * 48) * 0.5) * Math.min(1, t / 0.003);
      } else if (kind === "release") {
        const envelope = Math.sin(Math.min(1, t / duration) * Math.PI) ** 1.4;
        data[i] = (low * 0.72 + white * 0.05) * envelope * Math.exp(-t * 2.5);
      } else {
        const envelope = Math.sin(Math.min(1, t / duration) * Math.PI) ** 2;
        data[i] = low * envelope * 0.65;
      }
    }
    return buffer;
  }

  start() {
    this._wantRunning = true;
    if (!this.ready || this._disposed) return false;
    this._unlock();
    if (this.running && !this.paused) return true;
    this._startTransport(this.transportOffset);
    return true;
  }

  _startTransport(offset) {
    this._stopLoops();
    const c = this.context;
    const when = c.currentTime + 0.035;
    this.transportOffset = ((offset % LOOP_SECONDS) + LOOP_SECONDS) % LOOP_SECONDS;
    this.transportOrigin = when - this.transportOffset;
    for (const [name, buffer] of this.buffers) {
      const source = c.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = 0;
      source.loopEnd = Math.min(LOOP_SECONDS, buffer.duration);
      source.connect(this.stemGains.get(name));
      this._registerLoop(source, [], "music");
      source.start(when, this.transportOffset % source.loopEnd);
    }
    this._wheel = this._texture(this._noise, "bandpass", 800, 0.7, when);
    this._wind = this._texture(this._brownNoise, "lowpass", 1100, 0.45, when);
    this._strain = this._texture(this._brownNoise, "bandpass", 150, 1.7, when);
    this._waveSlots = [];
    for (let i = 0; i < 3; i++) {
      this._waveSlots.push(this._texture(this._brownNoise, "bandpass", 240, 0.8, when, true));
    }
    this.running = true;
    this.paused = false;
    this._ramp(this.master.gain, 0.84, 0.08);
    this.update(0, this._state);
  }

  _texture(buffer, type, frequency, q, when, panned = false) {
    const c = this.context;
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = c.createGain();
    gain.gain.value = 0;
    const pan = panned && c.createStereoPanner ? c.createStereoPanner() : null;
    source.connect(filter);
    filter.connect(gain);
    if (pan) { gain.connect(pan); pan.connect(this.effectsBus); }
    else gain.connect(this.effectsBus);
    this._registerLoop(source, [filter, gain, ...(pan ? [pan] : [])], "texture");
    source.start(when, this._random() * Math.min(2, buffer.duration));
    return { source, filter, gain, pan };
  }

  _registerLoop(source, nodes, kind) {
    this.sources.add(source);
    this.loops.push({ source, nodes, kind });
    source.onended = () => this.sources.delete(source);
  }

  _ramp(parameter, value, seconds = 0.15) {
    if (!this.context || !parameter || !Number.isFinite(value)) return;
    const now = this.context.currentTime;
    parameter.cancelScheduledValues(now);
    parameter.setTargetAtTime(value, now, Math.max(0.006, seconds));
  }

  update(dt, state = {}) {
    this._state = { ...this._state, ...state };
    if (!this.running || this.paused || !this.context || this._disposed) return;
    const speed = clamp(Math.abs(this._state.speed || 0) / 30);
    const grounded = this._state.grounded !== false;
    const charge = clamp(this._state.charge || 0);
    const progress = clamp(this._state.progress || 0);
    const exchange = clamp((this._state.exchanges || 0) / 7);
    const arrival = progress > 0.985 || this.finished;

    // Four continuously phase-locked parts. The piece still develops musically
    // during a solo run; exchanges open its answering voices without moral scoring.
    const gains = this.fallback ? { body: 0.88 } : {
      body: 0.66 + 0.10 * speed,
      motion: (0.12 + 0.36 * speed + 0.06 * exchange) * (arrival ? 0.48 : 1),
      people: 0.17 + 0.30 * progress + 0.22 * exchange,
      shore: Math.max(0, progress - 0.14) * 0.46 + 0.21 * exchange,
    };
    for (const [name, gain] of this.stemGains) this._ramp(gain.gain, gains[name] || 0, 0.9);

    const wheelGain = grounded ? (0.008 + 0.050 * speed ** 0.8) * (1 - charge * 0.20) : 0;
    this._ramp(this._wheel.gain.gain, wheelGain, 0.055);
    this._ramp(this._wheel.filter.frequency, 420 + 1550 * speed, 0.13);
    this._ramp(this._wheel.source.playbackRate, 0.64 + speed * 0.83, 0.15);
    this._ramp(this._wind.gain.gain, (0.016 + 0.043 * speed) * (grounded ? 1 : 1.35) * (arrival ? 0.55 : 1), 0.3);
    this._ramp(this._wind.filter.frequency, 570 + 1100 * speed, 0.4);
    this._ramp(this._strain.gain.gain, grounded ? 0.075 * charge ** 1.4 : 0, 0.075);
    this._ramp(this._strain.filter.frequency, 95 + charge * 190, 0.10);

    // Optional root-supplied positions of actual simulated packets. If absent,
    // there is no fabricated traveling-wave ambience.
    const cues = Array.isArray(this._state.waveCues)
      ? [...this._state.waveCues].filter(c => Number.isFinite(c.distance)).sort((a,b) => a.distance-b.distance).slice(0,3)
      : [];
    for (let i = 0; i < this._waveSlots.length; i++) {
      const slot = this._waveSlots[i];
      const cue = cues[i];
      const amplitude = cue ? clamp(cue.strength, 0, 1.5) : 0;
      const distance = cue ? Math.max(0, cue.distance) : 999;
      const level = amplitude * Math.exp(-distance / 24) * 0.065;
      this._ramp(slot.gain.gain, level, 0.07);
      this._ramp(slot.filter.frequency, 150 + amplitude * 150 + (1 - clamp(distance/60)) * 160, 0.09);
      if (slot.pan) this._ramp(slot.pan.pan, cue ? clamp(cue.pan, -1, 1) : 0, 0.08);
    }
  }

  event(event, pan = 0) {
    if (!event || !this.running || this.paused || !this.ready || this._disposed) return;
    const key = [event.type, event.riderId, event.sourceId, event.waveId, event.time].join("|");
    if (event.time != null || event.waveId != null) {
      if (this._eventKeys.has(key)) return;
      this._eventKeys.add(key);
      this._eventOrder.push(key);
      while (this._eventOrder.length > 160) this._eventKeys.delete(this._eventOrder.shift());
    }
    const strength = clamp(event.strength ?? 0.6, 0, 1.5);
    const distanceGain = Number.isFinite(event.distance) ? Math.exp(-Math.max(0,event.distance)/55) : 1;
    if (event.type === "land") this._oneShot(this._impact, (0.055 + strength*0.10)*distanceGain, pan, 0.93 + this._random()*0.14, 1500);
    else if (event.type === "release") this._oneShot(this._release, (0.09 + strength*0.12)*distanceGain, pan, 0.90 + this._random()*0.16, 1050);
    else if (event.type === "receive") this._oneShot(this._receive, (0.07 + strength*0.10)*distanceGain, pan, 1, 760);
    else if (event.type === "recover") {
      this._stopTransients();
      const now = this.context.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(0.40, now, 0.035);
      this.master.gain.setTargetAtTime(0.84, now + 0.20, 0.13);
    } else if (event.type === "finish") {
      this.finished = true;
      this.update(0, { progress: 1 });
    }
  }

  _oneShot(buffer, level, panValue, rate, cutoff) {
    if (!buffer) return;
    if (this.transients.size >= 24) {
      const first = this.transients.entries().next().value;
      if (first) this._endTransient(first[0], first[1]);
    }
    const c = this.context;
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    filter.Q.value = 0.55;
    const gain = c.createGain();
    gain.gain.value = Math.max(0, level);
    const pan = c.createStereoPanner ? c.createStereoPanner() : null;
    if (pan) pan.pan.value = clamp(panValue, -1, 1);
    source.connect(filter);
    filter.connect(gain);
    if (pan) { gain.connect(pan); pan.connect(this.effectsBus); }
    else gain.connect(this.effectsBus);
    const nodes = [filter, gain, ...(pan ? [pan] : [])];
    this.sources.add(source);
    this.transients.set(source, nodes);
    source.onended = () => this._endTransient(source, nodes, false);
    source.start(c.currentTime + 0.004);
  }

  _endTransient(source, nodes, stop = true) {
    source.onended = null;
    if (stop) { try { source.stop(); } catch { /* Already ended. */ } }
    try { source.disconnect(); } catch { /* Already disconnected. */ }
    for (const node of nodes) { try { node.disconnect(); } catch { /* Safe cleanup. */ } }
    this.sources.delete(source);
    this.transients.delete(source);
  }

  _stopTransients() {
    for (const [source, nodes] of [...this.transients]) this._endTransient(source, nodes);
  }

  _stopLoops() {
    for (const { source, nodes } of this.loops) {
      source.onended = null;
      try { source.stop(); } catch { /* It may not have started. */ }
      try { source.disconnect(); } catch { /* Already disconnected. */ }
      for (const node of nodes) { try { node.disconnect(); } catch { /* Safe cleanup. */ } }
      this.sources.delete(source);
    }
    this.loops.length = 0;
    this._waveSlots.length = 0;
  }

  setVolumes(music, effects) {
    this.musicVolume = clamp(music);
    this.effectsVolume = clamp(effects);
    if (this.context) {
      this._ramp(this.musicBus.gain, this.musicVolume, 0.05);
      this._ramp(this.effectsBus.gain, this.effectsVolume, 0.05);
    }
  }

  pause() {
    this._wantRunning = false;
    if (!this.context || !this.running || this.paused) { this.paused = true; return; }
    this.transportOffset = Math.max(0, this.context.currentTime - this.transportOrigin) % LOOP_SECONDS;
    this._stopLoops();
    this._stopTransients();
    this.running = false;
    this.paused = true;
    const promise = this.context.suspend();
    if (promise?.catch) promise.catch(() => {});
  }

  resume() {
    if (this._disposed) return false;
    this._wantRunning = true;
    if (!this.ready) { this._unlock(); return false; }
    this._unlock();
    if (!this.running) this._startTransport(this.transportOffset);
    this.paused = false;
    return true;
  }

  restart() {
    const keepPlaying = this.running && !this.paused;
    this._stopLoops();
    this._stopTransients();
    this.transportOffset = 0;
    this.transportOrigin = this.context?.currentTime || 0;
    this.finished = false;
    this._eventKeys.clear();
    this._eventOrder.length = 0;
    this._state = { speed: 0, grounded: true, charge: 0, progress: 0, exchanges: 0, waveCues: [] };
    this.running = false;
    if (keepPlaying && this.ready) this._startTransport(0);
  }

  get diagnostics() {
    return {
      status: this.status, ready: this.ready, failure: this.failure,
      contextState: this.context?.state || "not-created", running: this.running, paused: this.paused,
      activeSources: this.sources.size, musicSources: this.loops.filter(x=>x.kind==="music").length,
      materialLoops: this.loops.filter(x=>x.kind==="texture").length, transients: this.transients.size,
      transportSeconds: this.running && this.context
        ? Math.max(0,this.context.currentTime-this.transportOrigin)%LOOP_SECONDS : this.transportOffset,
      stemDurations: Object.fromEntries([...this.buffers].map(([name,buffer])=>[name,buffer.duration])),
      fallback: this.fallback,
    };
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this._wantRunning = false;
    this._abort?.abort();
    clearTimeout(this._loadTimer);
    this._stopLoops();
    this._stopTransients();
    for (const node of [...this.stemGains.values(), this.musicBus, this.effectsBus, this.master, this.limiter]) {
      if (node) { try { node.disconnect(); } catch { /* Safe cleanup. */ } }
    }
    this.buffers.clear();
    this.stemGains.clear();
    this.ready = false;
    this.running = false;
    this.status = "disposed";
    if (this.context && this.context.state !== "closed") {
      const promise = this.context.close();
      if (promise?.catch) promise.catch(() => {});
    }
  }
}
