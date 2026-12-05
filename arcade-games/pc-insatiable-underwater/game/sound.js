/* The songs stay with the animals, wherever the player puts them. */
(() => {
  "use strict";

  const pulse = 0.27;
  const bar = 12;
  const phrases = [
    { wave: "glass", tint: 3200, notes: [[0, 74, 1.9], [3, 81, 0.85], [5, 79, 3.1]] },
    { wave: "wood", tint: 1900, notes: [[1, 64, 0.65], [2, 67, 0.65], [4, 69, 2.5], [9, 62, 1.6]] },
    { wave: "bow", tint: 1500, notes: [[0, 57, 3.6], [6, 60, 1.6], [8, 62, 3.2]] },
    { wave: "bell", tint: 3800, notes: [[2, 86, 0.6], [4, 81, 0.7], [7, 83, 1.5], [10, 79, 1.3]] },
    { wave: "reed", tint: 2100, notes: [[0, 69, 0.9], [2, 67, 1.1], [5, 64, 2.5], [10, 62, 1.5]] },
    { wave: "choir", tint: 1700, notes: [[1, 74, 2.2], [5, 72, 1.5], [8, 69, 4.3]] },
  ];
  const spectra = {
    glass: [1, .05, .27, .015, .095, 0, .035],
    wood:  [1, .27, .12, .045, .02],
    bow:   [1, .36, .23, .21, .08, .075, .039],
    bell:  [1, .08, .42, .01, .17, .026, .066, .021, .032],
    reed:  [1, .03, .47, .03, .21, .012, .1],
    choir: [1, .53, .13, .21, .12, .04, .035],
    bass:  [1, .27, .16, .08, .035],
    child: [1, .12, .25, .026, .075],
  };
  const near = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * .72);
  const limit = (n, min, max) => Math.min(max, Math.max(min, n));
  const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);
  let ctx, master, bus, echoSend, noiseBuffer, tideGain;
  let waves = {}, volume = .72, paused = false, state, nextTime = 0, step = 0;
  let previousTime = -1, lastWarning = -10, childReplyUntil = 0;
  let random = 0x197941ac;
  function grain() {
    random = (Math.imul(1664525, random) + 1013904223) >>> 0;
    return random / 4294967296 * 2 - 1;
  }

  function create() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio({ latencyHint: "interactive" });
    bus = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -13;
    limiter.knee.value = 10;
    limiter.ratio.value = 7;
    limiter.attack.value = .004;
    limiter.release.value = .19;
    master = ctx.createGain();
    master.gain.value = paused ? 0 : volume;
    bus.connect(limiter).connect(master).connect(ctx.destination);
    for (const [name, partials] of Object.entries(spectra)) {
      const imag = Float32Array.from([0, ...partials]);
      waves[name] = ctx.createPeriodicWave(new Float32Array(imag.length), imag);
    }

    // An irregular stereo reflection. The early taps precede the diffuse tail.
    const ir = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 1.8), ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const samples = ir.getChannelData(channel);
      let filtered = 0;
      for (let i = 0; i < samples.length; i++) {
        const t = i / ctx.sampleRate;
        filtered = .66 * filtered + .34 * grain();
        samples[i] = t < .025 ? 0 : filtered * Math.exp(-4.1 * t) * .42;
      }
      for (const delay of [.046, .092, .153, .264]) {
        samples[Math.floor((delay + channel * .007) * ctx.sampleRate)] += .85;
      }
    }
    const cavern = ctx.createConvolver();
    cavern.buffer = ir;
    echoSend = ctx.createGain();
    echoSend.gain.value = .22;
    echoSend.connect(cavern).connect(bus);

    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const noise = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noise.length; i++) noise[i] = grain();
    const deepWater = ctx.createBufferSource();
    deepWater.buffer = noiseBuffer;
    deepWater.loop = true;
    const waterFilter = ctx.createBiquadFilter();
    waterFilter.type = "lowpass";
    waterFilter.frequency.value = 260;
    tideGain = ctx.createGain();
    tideGain.gain.value = .022;
    deepWater.connect(waterFilter).connect(tideGain).connect(bus);
    deepWater.start();
  }

  function connectVoice(env, pan, nodes, source) {
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = limit(pan, -.87, .87);
    env.connect(stereo);
    stereo.connect(bus);
    stereo.connect(echoSend);
    source.onended = () => {
      for (const node of [...nodes, env, stereo, source]) node.disconnect();
    };
  }

  function note(at, midi, length, loudness, voice, pan = 0, cutoff = 2600, bend = 0) {
    if (loudness < .001) return;
    const osc = ctx.createOscillator(), filter = ctx.createBiquadFilter();
    osc.setPeriodicWave(waves[voice]);
    osc.frequency.setValueAtTime(hz(midi), at);
    if (bend) osc.frequency.exponentialRampToValueAtTime(hz(midi + bend), at + length);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.max(150, cutoff), at);
    filter.frequency.exponentialRampToValueAtTime(Math.max(140, cutoff * .56), at + length);
    filter.Q.value = .55;
    const slow = voice === "bow" || voice === "choir" || voice === "bass";
    const attack = Math.min(length * .22, slow ? .16 : .016);
    const env = ctx.createGain();
    env.gain.setValueAtTime(.00001, at);
    env.gain.exponentialRampToValueAtTime(loudness, at + attack);
    env.gain.exponentialRampToValueAtTime(loudness * (slow ? .64 : .27), at + length * .68);
    env.gain.exponentialRampToValueAtTime(.00001, at + length);
    osc.connect(filter).connect(env);
    connectVoice(env, pan, [filter], osc);
    osc.start(at);
    osc.stop(at + length + .025);
  }

  function wash(at, length, from, to, level, pan = 0, resonance = .8) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = resonance;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    const env = ctx.createGain();
    env.gain.setValueAtTime(.00001, at);
    env.gain.exponentialRampToValueAtTime(level, at + Math.min(length * .28, .09));
    env.gain.exponentialRampToValueAtTime(.00001, at + length);
    src.connect(filter).connect(env);
    connectVoice(env, pan, [filter], src);
    src.start(at, Math.abs(grain()) * 1.5);
    src.stop(at + length + .02);
  }

  function position(s, school) {
    if (school.status === "carried") return { pan: 0, level: .083, color: .55 };
    if (school.status === "spent") return null;
    const planted = school.status === "planted";
    const place = planted ? s.nests.find(n => n.voice === school.id) : school;
    if (!place) return null;
    const radius = planted ? 1300 : 950;
    const distance = near(s, place);
    if (distance >= radius) return null;
    return {
      pan: (place.x - s.x) / 690,
      level: (planted ? .123 : .101) * Math.pow(1 - distance / radius, 1.25),
      color: planted ? 1.25 : 1,
    };
  }

  function beat(s, at, tick) {
    const p = tick % bar, measure = Math.floor(tick / bar);
    const base = [38, 33, 36, 31][measure % 4];
    if (p === 0) {
      note(at, base, 3.14, .089, "bass", -.06, 500);
      note(at + .16, base + 19, 2.78, .025, "choir", -.31, 1050);
    }
    if (p === 7) note(at, base + 12, 1.04, .031, "wood", .35, 780);
    for (const school of s.schools || []) {
      const place = position(s, school);
      const phrase = phrases[school.id % phrases.length];
      if (!place || !phrase) continue;
      const syllable = phrase.notes.find(n => n[0] === p);
      if (!syllable) continue;
      const [, pitch, duration] = syllable;
      const length = duration * pulse + (school.status === "planted" ? .34 : .18);
      note(at, pitch, length, place.level, phrase.wave, place.pan, phrase.tint * place.color);
      if (school.status === "planted") {
        note(at + .11, pitch - 12, length * 1.24, place.level * .34, "choir", place.pan * .84, 1250);
      }
    }
    const known = s.learnedVoices || [];
    if (s.child && known.length && measure % 2 === 1 && at >= childReplyUntil) {
      // It can only answer a phrase actually encountered in this crossing.
      const id = known.includes(s.replyVoice) && s.replyUntil > s.time
        ? s.replyVoice : known[Math.floor(measure / 2) % known.length];
      const reply = phrases[id]?.notes.find(n => n[0] === p);
      if (reply) {
        const pan = (s.child.x - s.x) / 330;
        note(at, reply[1], reply[2] * pulse + .22, .075, "child", pan, 2450, -.08);
      }
    }
  }

  function motif(id, at, mode) {
    const phrase = phrases[id % phrases.length] || phrases[0];
    const take = mode === "take";
    for (const [j, [, pitch]] of phrase.notes.slice(0, 3).entries()) {
      const t = at + j * (take ? .073 : .21);
      note(t, pitch, take ? .32 : .91, .101 - j * .015, phrase.wave, 0,
        phrase.tint * (take ? .8 - j * .19 : .9 + j * .25));
      if (!take) note(t + .065, pitch - 12, 1.14, .044, "bow", -.15 + j * .15, 1100);
    }
  }

  function event(e, at) {
    const pan = Number.isFinite(e.x) && state ? (e.x - state.x) / 720 : 0;
    switch (e.type) {
      case "take":
        wash(at, .38, 1900, 320, .14, pan);
        motif(e.id, at + .015, "take");
        break;
      case "plant":
        wash(at, .97, 350, 2350, .15, pan);
        motif(e.id, at + .02, "plant");
        break;
      case "burst": {
        const phrase = phrases[e.id % phrases.length] || phrases[0];
        note(at, phrase.notes[0][1], .43, .13, phrase.wave, pan, 2350, -17);
        note(at, 44, .47, .132, "bass", 0, 620, -11);
        wash(at, .61, 2900, 180, .24, pan);
        break;
      }
      case "stroke":
        wash(at, .22, 760, 230, .14, pan, 1.1);
        note(at, 55, .15, .037, "wood", pan, 890, -3);
        break;
      case "sling":
        wash(at, .58, 220, 2080, .19, pan);
        note(at, 50, .55, .1, "choir", pan, 1300, 7);
        break;
      case "hit":
        wash(at, .48, 1150, 180, .23, pan);
        note(at, 42, .56, .135, "reed", pan, 550, -9);
        break;
      case "wake":
        [[0, 74], [.32, 77], [.76, 81], [1.29, 79], [1.62, 74]].forEach(([d, n]) =>
          note(at + d, n, .98, .108, "child", pan, 2500, .1));
        break;
      case "echo": {
        if (at < childReplyUntil) break;
        const phrase = phrases[e.id % phrases.length];
        const replyPan = state?.child ? (state.child.x - state.x) / 330 : pan;
        if (phrase) for (const [tick, pitch, length] of phrase.notes) {
          note(at + tick * pulse, pitch, length * pulse + .18, .068, "child", replyPan, 2400);
        }
        if (phrase) childReplyUntil = at + bar * pulse + 1.2;
        break;
      }
      case "listen":
        wash(at, .48, 690, 295, .057, pan);
        break;
      case "finish":
        [[0, 50], [.12, 57], [.27, 62], [.44, 69], [.81, 74]].forEach(([d, n]) =>
          note(at + d, n, 2.6, .09, "choir", (n - 62) / 37, 2150));
        break;
    }
  }

  function update(s, events = []) {
    if (!s) return;
    if (s.time + .05 < previousTime) {
      step = 0;
      nextTime = ctx ? ctx.currentTime + .025 : 0;
      lastWarning = -10;
      childReplyUntil = 0;
    }
    state = s;
    previousTime = s.time;
    if (!ctx || ctx.state !== "running" || paused) return;
    const now = ctx.currentTime;
    for (const e of events) event(e, now + .004);
    if (nextTime < now) nextTime = now + .016;
    while (nextTime < now + .115) {
      beat(s, nextTime, step++);
      nextTime += pulse;
    }
    const speed = Math.hypot(s.vx || 0, s.vy || 0);
    tideGain.gain.setTargetAtTime(.022 + Math.min(speed / 10000, .065), now, .21);
    const warning = (s.hazards || []).find(h => h.warning && near(s, h) < 350);
    if (warning && now - lastWarning > 2.2) {
      const pan = (warning.x - s.x) / 360;
      note(now + .01, 41, .51, .065, "bow", pan, 770, 1);
      note(now + .34, 43, .46, .046, "bow", pan, 520, -2);
      lastWarning = now;
    }
  }

  function start() {
    if (!ctx) create();
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    if (!nextTime) nextTime = ctx.currentTime + .022;
  }
  function setVolume(value) {
    if (!Number.isFinite(value)) return;
    volume = limit(value, 0, 1);
    if (ctx) master.gain.setTargetAtTime(paused ? 0 : volume, ctx.currentTime, .023);
  }
  function pause(isPaused) {
    paused = Boolean(isPaused);
    if (ctx) {
      master.gain.setTargetAtTime(paused ? 0 : volume, ctx.currentTime, .023);
      if (!paused) nextTime = ctx.currentTime + .015;
    }
  }
  window.TideSound = {start, update, pause, volume: setVolume};
})();
