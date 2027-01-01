// Auld Lang Sine — the page: input, HUD, title and results, saving the sky, and the frame loop
// that ties the simulation (game.js), the sound (audio.js), the town (scene.js) and the light (gfx.js) together.
(function () {
  'use strict';
  const A = window.ALS, T = A.T, M = A.MUSIC, G = A.game, S = A.scene, GX = A.gfx, Au = A.audio;
  const W = A.W, H = A.H, HOR = A.HOR, TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const $ = (id) => document.getElementById(id);
  const qs = new URLSearchParams(location.search);
  const showHud = qs.get('hud') !== '0'; // ?hud=0 is photo mode: no HUD, for card art and clips

  const glc = $('gl'), hud = $('hud'), g = hud.getContext('2d');
  const ov = $('ov'), goBtn = $('go'), go2Btn = $('go2'), backBtn = $('back');
  let sc = 1, ox = 0, oy = 0, dpr = 1;

  // 'title' -> 'play' (the show and the finale) -> 'after' (results) <-> 'sky' (just looking)
  let state = 'title', paused = false, real = false, YEAR = 2027;
  const mouse = { x: W / 2, y: H / 2, seen: false };
  let sky = new Set(), doneIds = new Set(), best = { carried: 0, applause: 0 };
  const born = {}, doneAt = {};
  let sceneKey = '', tickQ = [], tick = null, banner = null, lastDud = -99, usedGrand = false, grandReadyAt = -99;
  const running = () => state !== 'title';

  // ------------------------------------------------------------------ the saved sky
  function load() {
    try {
      const a = JSON.parse(localStorage.getItem('als.sky.v2') || '[]');
      if (Array.isArray(a)) for (const id of a) if (Number.isInteger(id) && id >= 0 && id < A.WISHES.length) sky.add(id);
      const b = JSON.parse(localStorage.getItem('als.best.v2') || 'null');
      if (b && typeof b.carried === 'number') best = b;
    } catch (e) { /* no storage here: the sky just lasts for this visit */ }
    if (qs.get('sky') === 'all') A.WISHES.forEach((w) => sky.add(w.id));
    if (qs.get('sky') === 'half') A.WISHES.forEach((w) => { if (w.thread % 2 === 0 || w.k < 3) sky.add(w.id); });
  }
  function save() {
    if (qs.get('sky')) return;
    try { localStorage.setItem('als.sky.v2', JSON.stringify([...sky])); localStorage.setItem('als.best.v2', JSON.stringify(best)); } catch (e) { /* see load() */ }
  }
  function refreshDone() { doneIds = new Set(A.THREADS.filter((th) => th.ids.every((id) => sky.has(id))).map((th) => th.id)); }

  // ------------------------------------------------------------------ what the simulation tells us
  const pan = (x) => (x / W) * 1.6 - 0.8;
  A.hooks = {
    launch(sh) {
      const syn = Au.synth, at = Au.when(sh.t1);
      if (sh.kind === 'auto') { if (sh.loud) syn.boom(at, sh.loud, pan(sh.x), sh.R > 150); if (sh.crackle) syn.crackle(at + 0.2, 1, 0.08, pan(sh.x)); return; }
      syn.thump(Au.now(), pan(sh.x));
      if (sh.kind === 'grand') { syn.grand(at, pan(sh.x)); usedGrand = true; } else syn.shell(at, sh.idx, pan(sh.x), sh.on);
    },
    burst(sh, n) {
      if (sh.kind === 'auto' || n < 2) return;
      Au.synth.chord(Au.now() + 0.04, sh.idx, n);
      if (n >= 3) Au.synth.cheer(Au.now() + 0.1, 0.03 + 0.012 * n, 1.6 + 0.2 * n);
    },
    lift(L, sh, i) { if (i < 3) Au.synth.gliss(Au.now() + i * 0.06, M.mtof(M.PENTA[Math.min(12, sh.idx + i * 2)]), pan(L.x)); },
    star(w, isNew) {
      Au.synth.star(Au.now(), (w.id * 2) % 13, pan(w.x));
      born[w.id] = performance.now() / 1000;
      tickQ.push(w.id); if (tickQ.length > 3) tickQ.shift();
      if (isNew) save();
    },
    sink(L) { Au.synth.sigh(Au.now(), pan(L.x)); },
    dud() { Au.synth.blip(Au.now()); lastDud = performance.now() / 1000; },
    grandReady() { grandReadyAt = performance.now() / 1000; [69, 72, 77].forEach((m, i) => Au.synth.bell(Au.now() + i * 0.07, M.mtof(m), 0.08, 1.2, 0, 2, 1.2, 0.5, 0.3)); },
    constellation(th) {
      refreshDone();
      doneAt[th.id] = performance.now() / 1000;
      banner = { th, t0: performance.now() / 1000 };
      Au.synth.constellation(Au.now() + 0.25); Au.synth.cheer(Au.now() + 0.35, 0.07, 3);
      if (th.id === 'band') Au.opt.band = true; // the band joins in for the rest of the night
      save();
    },
    results() { showResults(); },
  };

  // ------------------------------------------------------------------ starting a show
  function realWindow() { // ms until the real midnight, if it is New Year's Eve and within the hour
    const n = new Date();
    if (!(n.getMonth() === 11 && n.getDate() === 31)) return 0;
    const ms = new Date(n.getFullYear() + 1, 0, 1) - n;
    return ms <= 3600e3 && ms > 4000 ? ms : 0;
  }
  function start(useReal) {
    if (!GX.ok) return;
    Au.init();
    const n = new Date();
    YEAR = n.getMonth() === 0 && n.getDate() <= 10 ? n.getFullYear() : n.getFullYear() + 1;
    real = useReal;
    const dbg = parseFloat(qs.get('tau'));
    Au.start(real, real ? new Date(n.getFullYear() + 1, 0, 1).getTime() : 0, isFinite(dbg) ? -dbg : 184);
    Au.opt.band = doneIds.has('band');
    if (qs.get('mute')) Au.setMuted(true);
    G.reset(Au.tau(), sky);
    if (qs.get('bot')) G.bot = qs.get('bot');
    if (qs.get('carried')) G.carried = parseInt(qs.get('carried'), 10) || 0; // tests: see the finale a good night earns
    tickQ = []; tick = null; banner = null; usedGrand = false; paused = false;
    GX.clearTrails();
    state = 'play';
    document.body.classList.add('playing');
    ov.classList.add('hide'); backBtn.hidden = true;
  }

  function showResults() {
    if (G.carried > best.carried) best.carried = G.carried;
    if (G.applause > best.applause) best.applause = G.applause;
    save();
    state = 'after';
    const lostLine = G.lost ? ` ${G.lost} slipped into the harbor.` : G.released ? ' Not one was lost.' : '';
    $('sub').textContent = `${G.carried} of ${G.released} wishes reached the sky.${lostLine}`;
    const bits = [`Applause ${G.applause.toLocaleString()}`];
    if (G.bestBouquet >= 2) bits.push(`best bouquet ${G.bestBouquet}`);
    if (G.onBeatHits) bits.push(`${G.onBeatHits} in the pocket`);
    let line = bits.join(' · ');
    if (G.newThreads.length) line += ` — new in your sky: ${G.newThreads.map((i) => A.THREADS[i].name).join(', ')}.`;
    else if (G.newStars) line += ` — ${G.newStars} new star${G.newStars === 1 ? '' : 's'} in your sky.`;
    $('clockline').textContent = line;
    $('how').textContent = skyLine() + ' Point at a star to read its wish.';
    goBtn.textContent = 'Once more'; go2Btn.textContent = 'Look at the sky'; go2Btn.hidden = false;
    ov.classList.add('results'); ov.classList.remove('hide');
    document.body.classList.remove('playing');
  }
  const skyLine = () => `Your sky holds ${sky.size} of ${A.WISHES.length} wishes and ${doneIds.size} of ${A.THREADS.length} constellations.`;

  function titleTick() {
    if (state !== 'title') return;
    const n = new Date(), ms = realWindow(), cl = $('clockline');
    if (ms) {
      const m = (ms / 60000) | 0, s = ((ms / 1000) | 0) % 60;
      cl.textContent = `${clockText(n.getHours() * 3600 + n.getMinutes() * 60 + n.getSeconds())} — ${m ? m + ' min ' : ''}${s} s left in ${n.getFullYear()}. ` +
        (ms > 180e3 ? 'The show starts at 11:57 and ends on the real stroke of midnight.' : 'The show is under way and ends on the real stroke of midnight — jump in.');
      go2Btn.hidden = false; go2Btn.textContent = 'Don’t wait — play now';
    } else {
      go2Btn.hidden = true;
      cl.textContent = n.getMonth() === 0 && n.getDate() === 1 ? `Happy New Year. It’s ${n.getFullYear()} — ring it in again?` : 'Three minutes to midnight, whenever you’re ready.';
    }
    $('skyline').textContent = sky.size ? skyLine() : '';
  }

  // ------------------------------------------------------------------ HUD
  function clockText(tod) {
    tod = ((tod % 86400) + 86400) % 86400;
    const h = (tod / 3600) | 0, m = ((tod / 60) | 0) % 60, s = tod % 60 | 0;
    return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + (h < 12 ? ' AM' : ' PM');
  }
  function bigText(txt, x, y, size, a, italic) {
    g.save();
    g.globalAlpha = clamp(a, 0, 1); g.font = (italic ? 'italic ' : '') + size + 'px Georgia,"Times New Roman",serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(255,180,90,.95)'; g.shadowBlur = size * 0.16; g.fillStyle = '#fff3dc';
    g.fillText(txt, x, y);
    g.restore();
  }
  function hintFor(t, time) {
    if (paused) return 'Paused — Esc to carry on.';
    if (t >= 0) return t < 40 ? 'The sky is yours. Play along.' : '';
    if (t >= T.FREE_FROM) return '';
    if (t < -180) { const s = Math.ceil(-180 - t); return `The show starts at 11:57 — in ${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}. Warm up on the practice lanterns.`; }
    if (G.shots === 0) return 'Click the sky to send up a shell.';
    if (time - lastDud < 4) return 'The racks are empty, and they reload slowly. A shell that lands on the beat reloads itself.';
    if (G.grand > 0 && !usedGrand) return 'Grand willow ready — right-click or press Space.';
    if (G.carried === 0 && G.released > 0) return 'Burst a shell beside a lantern. It lands a beat after you click, so lead it.';
    if (G.carried < 4 && G.released > 0) return 'Higher bursts are bigger. Click as the ring closes, on the beat, and the shell is free.';
    return '';
  }
  function drawHud(t, time) {
    g.textBaseline = 'top';
    if (t >= -10 && t < 0) { const n = Math.ceil(-t), fr = n + t; bigText(String(n), W / 2, 360, 300 * (1 + fr * 0.18), 1 - fr * fr); }
    if (t >= 0 && t < 11) bigText(String(YEAR), W / 2, 360, 300 * (1 + Math.min(t, 10) * 0.012), t < 0.6 ? t / 0.6 : 1 - Math.max(0, t - 6.5) / 4.5);
    if (t >= 4 && t < 16) bigText('Happy New Year', W / 2, 560, 64, Math.min(1, (t - 4) / 2) * (1 - Math.max(0, t - 12) / 4), true);
    if (banner) { // a constellation has just come together: name it, and say what changed in town
      const a = time - banner.t0;
      if (a > 4.6) banner = null;
      else { const al = Math.min(1, a / 0.5) * Math.min(1, (4.6 - a) / 1); bigText(banner.th.name, W / 2, 452, 74, al, true); bigText(banner.th.town, W / 2, 522, 30, al * 0.9, false); }
    }
    // the clock, small, for reading at a glance (the tower keeps the same time)
    g.textAlign = 'center'; g.font = '24px Georgia,serif'; g.fillStyle = 'rgba(255,236,200,.8)'; g.fillText(clockText(86400 + t), W / 2, 14);
    // wishes carried
    g.textAlign = 'left'; g.font = '40px Georgia,serif'; g.fillStyle = 'rgba(255,236,200,.95)'; g.fillText('✦ ' + G.carried, 40, H - 112);
    g.font = '17px Georgia,serif'; g.fillStyle = 'rgba(217,199,174,.8)';
    g.fillText((G.carried === 1 ? 'wish carried' : 'wishes carried') + (G.lost ? ` · ${G.lost} lost to the harbor` : ''), 42, H - 62);
    // the grand willow: applause fills the bar
    if (t < 0) {
      const bx = W - 300, by = H - 84, bw = 260;
      g.textAlign = 'right'; g.font = '17px Georgia,serif';
      g.fillStyle = G.grand ? '#ffe29a' : 'rgba(217,199,174,.7)';
      g.fillText(G.grand ? (G.grand > 1 ? G.grand + ' grand willows — right-click or Space' : 'Grand willow — right-click or Space') : 'applause', W - 40, by - 30);
      g.fillStyle = 'rgba(255,236,200,.14)'; g.fillRect(bx, by, bw, 5);
      g.fillStyle = '#ffd58a'; g.fillRect(bx, by, bw * clamp(G.charge / T.GRAND_COST, 0, 1), 5);
      for (let i = 0; i < G.grand; i++) { g.save(); g.translate(bx - 18 - i * 20, by + 2.5); g.rotate(Math.PI / 4); g.fillStyle = '#ffd58a'; g.fillRect(-5, -5, 10, 10); g.restore(); }
    }
    // hint, floating labels, the wish that just made it
    g.textAlign = 'center';
    const hint = hintFor(t, time);
    if (hint) { g.font = 'italic 22px Georgia,serif'; g.fillStyle = 'rgba(241,220,185,.82)'; g.fillText(hint, W / 2, H - 156); }
    for (const p of G.pops) { const a = (t - p.t0) / 1.5; g.globalAlpha = clamp(1 - a, 0, 1); g.font = 'italic 23px Georgia,serif'; g.fillStyle = '#ffe7b0'; g.fillText(p.text, p.x, Math.max(20, p.y) - a * 30); }
    g.globalAlpha = 1;
    if (tick) {
      const w = A.WISHES[tick.id], a = Math.min(1, tick.age / 0.35) * Math.min(1, (3.4 - tick.age) / 0.6);
      g.globalAlpha = clamp(a, 0, 1); g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 8;
      g.font = 'italic 28px Georgia,serif'; g.fillStyle = '#fff0d0'; g.fillText('“' + w.text + '”', W / 2, H - 104);
      g.font = '18px Georgia,serif'; g.fillStyle = '#d9c3a0'; g.fillText('— ' + w.who, W / 2, H - 64);
      g.shadowBlur = 0; g.globalAlpha = 1;
    }
    // the reticle: where the shell will burst, how far it will reach, and the beat
    if (mouse.seen && state === 'play' && !paused) {
      const [ax, ay] = G.clampAim(mouse.x, mouse.y), R = G.radiusAt(ay, false);
      const bl = M.beatLen(t), ph = (((t / bl) % 1) + 1) % 1, near = ph > 0.83 || ph < 0.17;
      if (mouse.y > T.FIRE_Y + 4) { g.strokeStyle = 'rgba(233,238,255,.35)'; g.lineWidth = 1; g.setLineDash([2, 6]); g.beginPath(); g.moveTo(mouse.x, mouse.y); g.lineTo(ax, ay); g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(233,238,255,.5)'; g.fillRect(mouse.x - 1.5, mouse.y - 1.5, 3, 3); }
      g.strokeStyle = 'rgba(233,238,255,.3)'; g.lineWidth = 1.2; g.setLineDash([3, 8]); g.beginPath(); g.arc(ax, ay, R, 0, TAU); g.stroke(); g.setLineDash([]);
      g.strokeStyle = near ? '#ffe29a' : 'rgba(233,238,255,.8)'; g.lineWidth = near ? 2.6 : 1.5;
      g.beginPath(); g.arc(ax, ay, 7 + (R - 7) * (1 - ph), 0, TAU); g.stroke();
      g.fillStyle = '#fff'; g.fillRect(ax - 1.5, ay - 1.5, 3, 3);
      if (t < T.FREE_FROM) {
        const empty = G.rack < 1, shake = empty && time - lastDud < 0.3 ? Math.sin(time * 70) * 3 : 0;
        for (let i = 0; i < T.RACK; i++) { g.globalAlpha = i < Math.floor(G.rack) ? 0.95 : 0.22; g.fillStyle = empty ? '#ff9d7a' : '#ffd58a'; g.beginPath(); g.arc(ax - (T.RACK - 1) * 6 + i * 12 + shake, ay + R + 16, 3.6, 0, TAU); g.fill(); }
        g.globalAlpha = 1;
      }
    }
  }
  // Point at a star (when not mid-show) to read the wish it carries.
  function drawHover() {
    if (state === 'play' || !mouse.seen) return;
    let bestW = null, bd = 22;
    for (const w of A.WISHES) { const d = Math.hypot(w.x - mouse.x, w.y - mouse.y); if (d < bd) { bd = d; bestW = w; } }
    if (!bestW) return;
    const th = A.THREADS[bestW.thread], have = sky.has(bestW.id);
    const l1 = have ? '“' + bestW.text + '”' : 'A wish still waiting for its lantern.', l2 = have ? '— ' + bestW.who : '', l3 = doneIds.has(th.id) ? th.name : '';
    g.font = 'italic 22px Georgia,serif';
    const wd = Math.max(g.measureText(l1).width, 160) + 36, ht = 44 + (l2 ? 26 : 0) + (l3 ? 24 : 0);
    const x = clamp(bestW.x - wd / 2, 12, W - wd - 12), y = bestW.y + 18;
    g.fillStyle = 'rgba(6,8,22,.88)'; g.strokeStyle = 'rgba(255,220,160,.35)'; g.lineWidth = 1;
    g.beginPath(); g.rect(x, y, wd, ht); g.fill(); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'top'; g.fillStyle = have ? '#fff0d0' : 'rgba(217,199,174,.8)'; g.fillText(l1, x + wd / 2, y + 11);
    g.font = '17px Georgia,serif'; g.fillStyle = '#d9c3a0'; if (l2) g.fillText(l2, x + wd / 2, y + 41);
    if (l3) { g.font = 'italic 15px Georgia,serif'; g.fillStyle = `hsl(${th.hue},80%,80%)`; g.fillText(l3, x + wd / 2, y + (l2 ? 66 : 41)); }
    g.strokeStyle = '#ffe29a'; g.beginPath(); g.arc(bestW.x, bestW.y, 7, 0, TAU); g.stroke();
  }

  // ------------------------------------------------------------------ frame loop
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(2, Math.round(innerWidth * dpr)), h = Math.max(2, Math.round(innerHeight * dpr));
    for (const c of [glc, hud]) { c.width = w; c.height = h; }
    sc = Math.min(w / W, h / H); ox = (w - W * sc) / 2; oy = (h - H * sc) / 2;
    GX.resize();
    sceneKey = '';
  }
  // Before the show there is no clock and no sound, just a few far-off shells so the title is alive.
  const titleFx = [];
  let nextTitleFx = 0;
  function titleShells(time) {
    if (time > nextTitleFx) {
      nextTitleFx = time + 1.6 + Math.random() * 2.6;
      const h = M.HUES[(Math.random() * 5) | 0];
      titleFx.push({ x: 160 + Math.random() * (W - 320), y: 110 + Math.random() * 240, t0: time + 0.02, life: 1.85, R: 70 + Math.random() * 70, type: [0, 1, 3, 4][(Math.random() * 4) | 0], seed: Math.random(), gain: 0.8, hue1: h, hue2: Math.random() < 0.5 ? (h + 150) % 360 : -1, count: 300, size: 2.6, sat: 0.86 });
    }
    while (titleFx.length && time > titleFx[0].t0 + 2.2) titleFx.shift();
  }
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000), time = now / 1000, run = running();
    last = now;
    let t = -1e6;
    if (run) { t = Au.tau(); if (!paused) G.update(t, dt); }
    // the painted town only changes once a second (the clock) or when a wish lands
    let tod;
    if (run) tod = 86400 + t; else { const n = new Date(); tod = n.getHours() * 3600 + n.getMinutes() * 60 + n.getSeconds(); }
    const key = Math.floor(tod) + '|' + sky.size + '|' + doneIds.size;
    if (key !== sceneKey) { sceneKey = key; S.compose(tod, sky.size, doneIds); GX.uploadScene(S.canvas); }
    if (!run) titleShells(time);
    GX.render({ t: run ? t : time, dt: paused ? 0 : dt, time, fx: run ? G.fx : titleFx, rockets: run ? G.shells.concat(G.trails) : [], lifts: run ? G.lanterns.filter((L) => L.state === 'lift') : [] });

    if (tick) { tick.age += dt; if (tick.age > 3.4 || (tick.age > 1.3 && tickQ.length)) tick = null; }
    if (!tick && tickQ.length) tick = { id: tickQ.shift(), age: 0 };
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, hud.width, hud.height);
    g.setTransform(sc, 0, 0, sc, ox, oy);
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    const wind = run ? G.wind : Math.sin(time * 0.13) * 8 + Math.sin(time * 0.047 + 1.3) * 10;
    S.drawLive(g, { time, t, dt: paused ? 0 : dt, wind, sky, done: doneIds, doneAt, born, game: run ? G : null, showGhosts: state !== 'play', playing: state === 'play' });
    if (run && showHud) drawHud(t, time);
    if (showHud) drawHover();
    g.restore();
  }

  // ------------------------------------------------------------------ input
  function toVirtual(e) { mouse.x = (e.clientX * dpr - ox) / sc; mouse.y = (e.clientY * dpr - oy) / sc; mouse.seen = true; }
  addEventListener('pointermove', toVirtual);
  hud.addEventListener('pointerdown', (e) => {
    toVirtual(e);
    e.preventDefault();
    if (!running() || paused) return;
    const t = Au.tau();
    if (e.button === 2) G.launchGrand(mouse.x, mouse.y, t);
    else if (e.button === 0 || e.pointerType !== 'mouse') G.launch(mouse.x, mouse.y, t);
  });
  hud.addEventListener('contextmenu', (e) => e.preventDefault());
  function setPaused(p) {
    if (state !== 'play' || real) return; // the real New Year will not wait
    paused = p;
    if (p) Au.pause(); else Au.resume();
  }
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === ' ' && running() && !paused) { e.preventDefault(); G.launchGrand(mouse.x, mouse.y, Au.tau()); }
    if (k === 'm' && Au.ctx) Au.setMuted(!Au.muted);
    if (k === 'escape' || k === 'p') setPaused(!paused);
    if (k === 'f') { try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (err) { /* not allowed here */ } }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play' && !real && Au.ctx && Au.tau() < 0) setPaused(true); });
  goBtn.onclick = () => start(state === 'title' && !!realWindow());
  go2Btn.onclick = () => {
    if (state === 'title') start(false);
    else { state = 'sky'; ov.classList.add('hide'); backBtn.hidden = false; }
  };
  backBtn.onclick = () => { state = 'after'; ov.classList.remove('hide'); backBtn.hidden = true; };
  addEventListener('resize', resize);

  // ------------------------------------------------------------------ go
  load();
  refreshDone();
  S.paintBase();
  if (!GX.init(glc)) { $('sub').textContent = 'This needs WebGL 2, which this browser or device is not offering.'; goBtn.hidden = true; }
  resize();
  setInterval(titleTick, 250);
  titleTick();
  requestAnimationFrame(frame);

  // for tests and the curious
  A.debug = {
    get s() { return { state, paused, tau: running() ? Au.tau() : null, carried: G.carried, lost: G.lost, released: G.released, rack: G.rack, grand: G.grand, charge: G.charge, applause: G.applause, lanterns: G.lanterns ? G.lanterns.length : 0, shells: G.shells ? G.shells.length : 0, fx: G.fx ? G.fx.length : 0, sky: sky.size, done: [...doneIds], real, gfx: GX.info, ctx: Au.ctx && Au.ctx.state }; },
    start, mouse,
  };
})();
