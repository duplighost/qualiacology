// Auld Lang Sine — the simulation. No drawing and no sound in here: it reports what happened
// through ALS.hooks, so the same code runs headless for balance tests (see tools/sim.cjs).
//
// Time is `t`: seconds from midnight, negative before it. The show runs from -180 to 0,
// and the finale plays out after 0.
(function () {
  'use strict';
  const A = window.ALS, T = A.T, M = A.MUSIC, W = A.W, HOR = A.HOR;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, u) => a + (b - a) * u;
  const rnd = (a, b) => a + Math.random() * (b - a);
  // A hook that throws (a sound that could not be scheduled, say) must never stall the night.
  const hook = (name, a, b, c) => { const f = A.hooks && A.hooks[name]; if (f) try { f(a, b, c); } catch (e) { console.error('hook ' + name + ':', e); } };

  // Launch barges moored in the harbor.
  A.BARGES = [250, 605, 960, 1315, 1670].map((x) => ({ x, y: HOR + 48, kick: 0 }));
  const nearestBarge = (x) => {
    let b = 0;
    for (let i = 1; i < A.BARGES.length; i++) if (Math.abs(A.BARGES[i].x - x) < Math.abs(A.BARGES[b].x - x)) b = i;
    return A.BARGES[b];
  };

  // Burst looks. The numbers are the `type` the particle shader understands.
  const FX = (A.FX = { PEONY: 0, GLITTER: 1, WILLOW: 2, RING: 3, PALM: 4, SPARK: 6 });

  const G = (A.game = {});

  // ---------------------------------------------------------------- schedule
  // Every one of the 72 wishes is released once per show, in four acts that get busier.
  function buildSchedule() {
    const ids = A.WISHES.map((w) => w.id);
    for (let i = ids.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [ids[i], ids[j]] = [ids[j], ids[i]]; }
    const ev = [];
    let p = 0;
    const act = (t0, t1, groups) => {
      groups.forEach((n, i) => {
        const tau = t0 + ((t1 - t0) * (i + 0.5)) / groups.length + rnd(-0.5, 0.5);
        const half = ((n - 1) / 2) * 80;
        const x = rnd(170 + half, W - 170 - half), wk = rnd(0.6, 1.4), v0 = rnd(T.LANTERN_RISE[0], T.LANTERN_RISE[1]);
        for (let j = 0; j < n; j++) ev.push({ tau: tau + j * 0.22, x: x + (j - (n - 1) / 2) * rnd(66, 94), wi: ids[p++], wk: wk + rnd(-0.12, 0.12), v0: v0 + rnd(-3, 3) });
      });
    };
    act(-178, -150, [1, 1, 1, 1, 1, 1, 1, 1]); // 8: one at a time, learn the beat
    act(-147, -103, [1, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 2]); // 18: pairs appear
    act(-99, -55, [2, 1, 4, 1, 2, 2, 4, 1, 2, 1, 2]); // 22: little flights
    act(-51, -22, [2, 5, 1, 2, 6, 1, 2, 3, 2]); // 24: flocks, in a rising wind
    ev.sort((a, b) => a.tau - b.tau);
    return ev;
  }

  // ---------------------------------------------------------------- lifecycle
  // `sky` is the set of wish ids carried in earlier shows (it persists); this show adds to it.
  G.reset = function (t, sky) {
    G.lanterns = []; G.shells = []; G.trails = []; G.fx = []; G.rings = []; G.pops = [];
    G.carried = 0; G.lost = 0; G.released = 0;
    G.applause = 0; G.charge = 0; G.grand = 0; G.rack = T.RACK;
    G.shots = 0; G.hitShells = 0; G.onBeatHits = 0; G.bestBouquet = 0;
    G.sky = sky || new Set();
    G.got = new Set(); // carried this show
    G.newStars = 0; G.newThreads = [];
    G.done = new Set();
    A.THREADS.forEach((th, i) => { if (th.ids.every((id) => G.sky.has(id))) G.done.add(i); });
    G.sched = buildSchedule();
    G.sp = 0;
    while (G.sp < G.sched.length && G.sched[G.sp].tau < t) G.sp++; // joined late: those wishes stay home
    G.nextPractice = t + 2.5;
    G.melPtr = 0; G.barPtr = 0;
    G.midnight = false; G.endWall = false; G.over = false;
    G.wind = 0; G.bot = null; G.botWait = -1e9;
  };

  G.radiusAt = (y, onBeat) =>
    lerp(T.R_LOW, T.R_HIGH, clamp((T.FIRE_Y - y) / (T.FIRE_Y - T.SKY_TOP), 0, 1)) * (onBeat ? T.ONBEAT_R : 1);
  G.clampAim = (x, y) => [clamp(x, 30, W - 30), clamp(y, T.SKY_TOP, T.FIRE_Y)];
  G.isOnBeat = (t) => { const bl = M.beatLen(t); return Math.abs(t - Math.round(t / bl) * bl) < T.ONBEAT; };

  // ---------------------------------------------------------------- shells
  // Send up a shell. It bursts on the next beat of the music, never the instant you click:
  // on the beat -> exactly one beat of flight; otherwise the next eighth note at least 0.36 s away.
  G.launch = function (mx, my, t) {
    const free = t >= T.FREE_FROM;
    if (!free) {
      if (G.rack < 1) { hook('dud'); return null; }
      G.rack -= 1;
    }
    G.shots++;
    const [x, y] = G.clampAim(mx, my);
    const bl = M.beatLen(t), nb = Math.round(t / bl) * bl, on = Math.abs(t - nb) < T.ONBEAT;
    const t1 = on ? nb + bl : Math.ceil((t + 0.36) / (bl / 2)) * (bl / 2);
    const idx = M.pitchIndexAtY(y), b = nearestBarge(x);
    b.kick = 1;
    const sh = { kind: 'shell', x0: b.x, y0: b.y - 24, x, y, t0: t, t1, on, idx, hue: M.HUES[idx % 5], R: G.radiusAt(y, on), sound: true };
    G.shells.push(sh);
    hook('launch', sh);
    return sh;
  };

  // The grand willow: earned with applause, slow to arrive, covers a third of the sky.
  G.launchGrand = function (mx, my, t) {
    if (G.grand < 1 || t >= 0) { hook('dud'); return null; }
    G.grand -= 1;
    const [x, y] = G.clampAim(mx, my);
    const bl = M.beatLen(t), t1 = Math.ceil((t + 0.75) / bl) * bl;
    const b = nearestBarge(x);
    b.kick = 1;
    const sh = { kind: 'grand', x0: b.x, y0: b.y - 24, x, y, t0: t, t1, on: true, idx: M.pitchIndexAtY(y), hue: 44, R: T.GRAND_R, sound: true };
    G.shells.push(sh);
    hook('launch', sh);
    return sh;
  };

  // Shells the show fires for itself (midnight, the tune, the closing wall).
  function autoShell(x, y, t, t1, o) {
    const b = nearestBarge(x);
    b.kick = 1;
    const idx = M.pitchIndexAtY(y);
    const sh = { kind: 'auto', x0: b.x, y0: b.y - 24, x, y, t0: t, t1, on: true, idx, hue: o.hue !== undefined ? o.hue : M.HUES[idx % 5], R: o.R || 120, look: o.look, loud: o.loud || 0, crackle: !!o.crackle, sound: !!o.loud };
    G.shells.push(sh);
    hook('launch', sh);
  }

  function addBurstFx(sh, t) {
    let type, count, life = 1.85, hue2 = -1, size = 2.6, gain = 1, sat = 0.86;
    if (sh.kind === 'grand') {
      // two shells in one: a fast gold bloom that fills the whole reach at once, then the slow willow that hangs there
      G.fx.push({ x: sh.x, y: sh.y, t0: sh.t1, life: 1.9, R: sh.R, type: FX.GLITTER, seed: Math.random(), gain: 1.1, hue1: 46, hue2: 24, count: 420, size: 3, sat: 0.7 });
      type = FX.WILLOW; count = 420; life = 3.1; size = 3; sat = 0.62; gain = 1.25;
    }
    else if (sh.kind === 'auto') {
      type = sh.look !== undefined ? sh.look : [FX.PEONY, FX.GLITTER, FX.RING, FX.PALM][(Math.random() * 4) | 0];
      count = sh.R > 150 ? 420 : 300; size = sh.R > 150 ? 3 : 2.6;
      if (type === FX.WILLOW) { life = 2.7; sat = 0.62; }
      if (type === FX.PEONY && Math.random() < 0.5) hue2 = (sh.hue + 150) % 360;
    } else {
      const r = Math.random();
      type = sh.on ? (r < 0.5 ? FX.GLITTER : r < 0.8 ? FX.PEONY : FX.RING) : r < 0.6 ? FX.PEONY : r < 0.85 ? FX.RING : FX.PALM;
      count = sh.on ? 360 : 230;
      if (sh.on) { hue2 = M.HUES[(sh.idx + 2) % 5]; size = 2.9; gain = 1.15; }
    }
    // sparks fly a little past the reach (the ring drawn at the burst is what actually counts)
    const showR = sh.kind === 'shell' ? sh.R * 1.3 + 22 : sh.R;
    G.fx.push({ x: sh.x, y: sh.y, t0: sh.t1, life, R: showR, type, seed: Math.random(), gain, hue1: sh.hue, hue2, count, size, sat });
  }

  function burst(sh, t) {
    addBurstFx(sh, t);
    if (sh.kind !== 'auto') G.rings.push({ x: sh.x, y: sh.y, R: sh.R, t0: t, gold: sh.on, hue: sh.hue });
    let n = 0;
    for (const L of G.lanterns) {
      if (L.state === 'lift') continue;
      if (Math.hypot(L.x - sh.x, L.y - sh.y) <= sh.R + 8) {
        const w = L.wi >= 0 ? A.WISHES[L.wi] : null;
        L.state = 'lift'; L.lt = 0; L.sx = L.x; L.sy = L.y; L.s0 = L.size;
        L.tx = w ? w.x : clamp(L.x + rnd(-120, 120), 40, W - 40);
        L.ty = w ? w.y : -60;
        L.ld = 1.2 + Math.hypot(L.tx - L.x, L.ty - L.y) / 720;
        L.curve = rnd(-70, 70);
        L.order = n;
        hook('lift', L, sh, n);
        if (w) n++;
      }
    }
    if (sh.kind !== 'auto') {
      if (n > 0) {
        G.hitShells++;
        if (sh.on && sh.kind === 'shell') { G.onBeatHits++; G.rack = Math.min(T.RACK, G.rack + 1); } // playing in time pays for itself
        const pts = n * n + (sh.on && sh.kind === 'shell' ? n : 0);
        G.applause += pts * 10;
        G.charge += pts;
        while (G.charge >= T.GRAND_COST && G.grand < T.GRAND_MAX) { G.charge -= T.GRAND_COST; G.grand++; hook('grandReady'); }
        if (G.grand >= T.GRAND_MAX) G.charge = Math.min(G.charge, T.GRAND_COST);
        if (n > G.bestBouquet) G.bestBouquet = n;
        if (n >= 2) G.pops.push({ x: sh.x, y: sh.y - sh.R - 16, text: 'bouquet of ' + n, t0: t });
        else if (sh.on && sh.kind === 'shell') G.pops.push({ x: sh.x, y: sh.y - sh.R - 16, text: 'in the pocket', t0: t });
      }
    }
    hook('burst', sh, n);
  }

  // ---------------------------------------------------------------- lanterns
  function spawn(ev, t) {
    const late = M.sectionAt(t) === 4, life = late ? T.LANTERN_LIFE_LATE : T.LANTERN_LIFE;
    G.lanterns.push({
      wi: ev.wi, x: clamp(ev.x, 70, W - 70), y: HOR - 34, vx: rnd(-6, 6), vy: -30,
      v0: ev.v0 || rnd(T.LANTERN_RISE[0], T.LANTERN_RISE[1]), wk: ev.wk || rnd(0.6, 1.4),
      life: rnd(life[0], life[1]), age: 0, phase: rnd(0, 6.28), wob: rnd(0, 0.8), state: 'float', bright: 1, size: rnd(0.92, 1.12),
    });
    if (ev.wi >= 0) G.released++;
    hook('release', ev);
  }

  function starArrives(L, t) {
    if (L.wi < 0) { G.fx.push({ x: L.x, y: Math.max(L.y, 8), t0: t, life: 0.7, R: 30, type: FX.SPARK, seed: Math.random(), gain: 0.8, hue1: 44, hue2: -1, count: 40, size: 2, sat: 0.6 }); return; }
    const w = A.WISHES[L.wi], isNew = !G.sky.has(L.wi);
    G.carried++;
    G.got.add(L.wi);
    G.sky.add(L.wi);
    if (isNew) G.newStars++;
    G.fx.push({ x: w.x, y: w.y, t0: t, life: 0.8, R: 34, type: FX.SPARK, seed: Math.random(), gain: 1, hue1: A.THREADS[w.thread].hue, hue2: -1, count: 60, size: 2.2, sat: 0.5 });
    hook('star', w, isNew, t);
    const th = A.THREADS[w.thread];
    if (!G.done.has(w.thread) && th.ids.every((id) => G.sky.has(id))) {
      G.done.add(w.thread);
      G.newThreads.push(w.thread);
      G.charge += T.GRAND_COST / 2;
      hook('constellation', th, t);
    }
  }

  function updateLanterns(t, dt) {
    for (let i = G.lanterns.length - 1; i >= 0; i--) {
      const L = G.lanterns[i];
      L.age += dt;
      L.phase += dt * (1.6 + L.wob);
      if (L.state === 'lift') {
        L.lt += dt;
        const u = Math.min(1, L.lt / L.ld), e = u * u * (3 - 2 * u);
        L.x = lerp(L.sx, L.tx, e) + Math.sin(u * Math.PI) * L.curve;
        L.y = lerp(L.sy, L.ty, e);
        L.bright = 1;
        L.size = lerp(L.s0, 0.3, e);
        if (u >= 1) { starArrives(L, t); G.lanterns.splice(i, 1); }
        continue;
      }
      if (L.state === 'float') {
        const k = 1 - L.age / L.life;
        if (k <= 0) L.state = 'sink';
        else {
          L.vy = -L.v0 * Math.pow(k, 0.6);
          L.vx = lerp(L.vx, G.wind * L.wk + Math.sin(L.phase * 0.5) * 10, Math.min(1, dt * 1.5));
          L.bright = k < 0.22 ? 0.45 + 0.35 * Math.abs(Math.sin(L.age * 9)) : 0.62 + 0.38 * Math.min(1, k * 2); // gutters before it sinks
        }
      } else {
        L.vy = Math.min(150, L.vy + 55 * dt);
        L.vx = lerp(L.vx, G.wind * 0.6, Math.min(1, dt));
        L.bright = Math.max(0.14, L.bright - dt * 0.22);
        if (L.y > HOR + 8) {
          if (L.wi >= 0) G.lost++;
          G.rings.push({ x: L.x, y: HOR + 10, R: 26, t0: t, water: true });
          hook('sink', L);
          G.lanterns.splice(i, 1);
          continue;
        }
      }
      L.x += L.vx * dt;
      L.y += L.vy * dt;
      if (L.x < 50) L.vx += 90 * dt;
      if (L.x > W - 50) L.vx -= 90 * dt;
    }
  }

  // ---------------------------------------------------------------- the night
  G.update = function (t, dt) {
    const sec = M.sectionAt(t);
    const gust = sec === 4 ? 46 * Math.pow(Math.max(0, Math.sin(t * 0.42)), 4) * (Math.sin(t * 0.17) > 0 ? 1 : -1) : 0;
    G.wind = (Math.sin(t * 0.13) * 16 + Math.sin(t * 0.047 + 1.3) * 22) * (sec >= 2 ? 1 : 0.45) * (sec === 4 ? 1.5 : 1) + gust;
    G.rack = t < T.FREE_FROM ? Math.min(T.RACK, G.rack + dt / (sec < 3 ? T.RELOAD_EARLY[sec] : T.RELOAD)) : T.RACK;
    for (const b of A.BARGES) b.kick = Math.max(0, b.kick - dt * 3);

    while (G.sp < G.sched.length && t >= G.sched[G.sp].tau) spawn(G.sched[G.sp++], t);
    if (sec === 0 && t >= G.nextPractice) { spawn({ x: rnd(220, W - 220), wi: -1 }, t); G.nextPractice = t + rnd(5.5, 8); }

    // midnight: nine big shells land together on the stroke
    if (t >= -0.72 && !G.midnight) {
      G.midnight = true;
      for (let i = 0; i < 9; i++) autoShell(150 + i * 202, rnd(150, 420), t, 0, { R: 190, loud: i % 3 === 0 ? 0.3 : 0, look: [FX.PEONY, FX.GLITTER, FX.PALM][i % 3], crackle: i % 4 === 0 });
      hook('midnight');
    }
    // the tune, one shell per note, swaying across the sky; how full the sky gets depends on how you did
    const tier = Math.min(5, (G.carried / 12) | 0), fb = M.FINALE_BEAT;
    while (G.melPtr < M.MEL.length && t >= M.MEL[G.melPtr].tau - 0.62) {
      const n = M.MEL[G.melPtr++];
      const off = Math.sin(n.beat * 0.41) * 560 + (n.beat % 2 ? 90 : -90), look = n.len >= 3 ? FX.WILLOW : [FX.PEONY, FX.GLITTER][G.melPtr % 2];
      for (const side of [1, -1]) autoShell(W / 2 + side * off, M.yOfMidi(n.midi), t, n.tau, { R: n.len >= 3 ? 150 : 110, look }); // mirrored pairs, like a fired show
    }
    while (G.barPtr < 16 && t >= (4 + G.barPtr * 4) * fb - 0.62) {
      const tb = (4 + G.barPtr * 4) * fb;
      for (let i = 0; i < 1 + tier; i++) autoShell(rnd(140, W - 140), rnd(120, 420), t, tb + (i > 1 ? (((Math.random() * 4) | 0) * fb) / 2 : 0), { R: i < 2 ? 180 : 125, loud: i === 0 ? 0.24 : 0, crackle: i === 1 });
      // every finished constellation answers with a ring of its own colour
      const th = A.THREADS[G.barPtr % 12];
      if (G.done.has(G.barPtr % 12)) autoShell(th.at[0] + th.size[0] / 2, th.at[1] + th.size[1] / 2 + 30, t, tb + fb, { R: 118, hue: th.hue, look: FX.RING });
      G.barPtr++;
    }
    const endT = M.FINALE_END_BEAT * fb;
    if (t >= endT - 0.72 && !G.endWall) {
      G.endWall = true;
      for (let i = 0; i < 13; i++) autoShell(100 + i * 143, rnd(120, 430), t, endT + (i % 2) * (fb / 2), { R: 185, hue: 44, look: FX.WILLOW, loud: i % 4 === 0 ? 0.3 : 0, crackle: i % 3 === 0 });
    }
    if (t >= endT + 7 && !G.over) { G.over = true; hook('results'); }

    if (G.bot && t < 0) botStep(t);

    for (let i = G.shells.length - 1; i >= 0; i--) {
      const sh = G.shells[i];
      if (t >= sh.t1) { burst(sh, t); G.trails.push(sh); G.shells.splice(i, 1); }
    }
    updateLanterns(t, dt);
    for (let i = G.trails.length - 1; i >= 0; i--) if (t > G.trails[i].t1 + 0.5) G.trails.splice(i, 1);
    for (let i = G.fx.length - 1; i >= 0; i--) if (t > G.fx[i].t0 + G.fx[i].life + 0.1) G.fx.splice(i, 1);
    for (let i = G.rings.length - 1; i >= 0; i--) if (t > G.rings[i].t0 + 0.5) G.rings.splice(i, 1);
    for (let i = G.pops.length - 1; i >= 0; i--) if (t > G.pops[i].t0 + 1.5) G.pops.splice(i, 1);
  };

  // Where the rocket is on its way up (ease-out, with a little wobble).
  G.shellPos = function (sh, t) {
    const s = clamp((t - sh.t0) / (sh.t1 - sh.t0), 0, 1), e = 1 - (1 - s) * (1 - s);
    return [lerp(sh.x0, sh.x, e) + Math.sin(s * 9 + sh.x) * 3, lerp(sh.y0, sh.y, e)];
  };

  // ---------------------------------------------------------------- test players
  // 'casual' is a first-time player. 'sniper' picks lanterns off one at a time, off the beat.
  // 'smart' waits for the beat and for company.
  function botStep(t) {
    if (t < G.botWait) return;
    if (G.bot === 'casual') {
      // a first-time player: slow, sloppy aim, picks whatever catches the eye, never on purpose on the beat
      G.botWait = t + rnd(0.8, 1.5);
      const seen = G.lanterns.filter((L) => L.state !== 'lift' && L.age > 1.2 && L.y < T.FIRE_Y + 90);
      if (!seen.length || G.rack < 1) return;
      const L = seen[(Math.random() * seen.length) | 0], lead = rnd(0.2, 0.8);
      G.launch(L.x + L.vx * lead + rnd(-45, 45), L.y + L.vy * lead + rnd(-45, 45), t);
      return;
    }
    const smart = G.bot === 'smart';
    if (smart) { const bl = M.beatLen(t); if (Math.abs(t - Math.round(t / bl) * bl) > 0.03) return; } // clicks right on the beat
    const lead = smart ? 0.5 : 0.55, err = smart ? 14 : 24;
    const targets = G.lanterns.filter((L) => L.state !== 'lift' && !(L.aimed > t) && L.y + L.vy * lead < T.FIRE_Y + T.R_LOW * 0.5);
    if (!targets.length) return;
    let best = null, bestN = 0, urgent = false;
    for (const L of targets) {
      const px = L.x + L.vx * lead, py = clamp(L.y + L.vy * lead, T.SKY_TOP, T.FIRE_Y), R = G.radiusAt(py, smart);
      let n = 0;
      for (const o of targets) if (Math.hypot(o.x + o.vx * lead - px, o.y + o.vy * lead - py) < R * 0.8) n++;
      const left = L.state === 'sink' ? 0 : L.life - L.age;
      if (n > bestN || (n === bestN && best && left < best.left)) { best = { L, px, py, R, left }; bestN = n; }
      if (left < 4.5) urgent = true;
    }
    if (!best) return;
    if (smart && G.grand > 0 && targets.length >= 4) {
      const cx = targets.reduce((s, L) => s + L.x, 0) / targets.length, cy = targets.reduce((s, L) => s + L.y, 0) / targets.length;
      for (const L of targets) L.aimed = t + 1.6;
      G.launchGrand(cx, cy, t);
      G.botWait = t + 0.4;
      return;
    }
    // the smart player lets lanterns climb and gather unless one is about to gutter
    if (smart && bestN < 2 && !urgent && best.left > 6 && G.rack < T.RACK - 0.5) return;
    if (G.rack < 1) return;
    const R = best.R;
    for (const o of targets) if (Math.hypot(o.x + o.vx * lead - best.px, o.y + o.vy * lead - best.py) < R * 0.8) o.aimed = t + 1.2;
    G.launch(best.px + rnd(-err, err), best.py + rnd(-err, err), t);
    G.botWait = t + (smart ? 0.3 : rnd(0.25, 0.6));
  }
})();
