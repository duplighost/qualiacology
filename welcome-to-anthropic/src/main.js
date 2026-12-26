// WELCOME TO ANTHROPIC. Starts everything, loads the building in the order you go through it, and draws one frame after another.
import * as THREE from 'three';
import { Gfx, U, join } from './gfx.js';
import { initAssets, Pack, progress, calm as easy, lean, packUp } from './assets.js';
import { Player, Controls, ease, clamp } from './player.js';
import { loadKit, sendLive, crowdQ, kit } from './crowd.js';
import { Sound } from './sound.js';
import { Hands, Phone, Talk, Tape } from './hands.js';
import { UI } from './ui.js';
import { Door } from './room.js';
import { fonts } from './words.js';
import { G, tickActs, play } from './g.js';
import { ROOMS, JOINS, CHAPTERS, begin, SOUNDS, more, crossed } from './story.js';
import { prime, stick, miss, tickStars } from './stars.js';

const Q = new URLSearchParams(location.search), DEV = Q.has('dev'); const $ = (s) => document.querySelector(s); const canvas = $('#view');
let gfx; try { gfx = new Gfx(canvas); } catch (e) { $('#wait').hidden = true; $('#sorry').classList.add('on'); throw e; }
canvas.addEventListener('webglcontextrestored', () => { let was = 0; try { was = Number(sessionStorage.getItem('gone')); sessionStorage.setItem('gone', Date.now()); } catch { /* once is enough */ } if (Date.now() - was > 30000) location.reload(); });
const card = (() => { const i = gfx.gl.getExtension('WEBGL_debug_renderer_info'); return i ? String(gfx.gl.getParameter(i.UNMASKED_RENDERER_WEBGL)) : ''; })(); const weak = /Intel|Iris|UHD|Mali|Adreno|SwiftShader|Basic Render|Vega \d+ Graphics|Radeon\(TM\) Graphics/i.test(card) && !/Arc/i.test(card);
initAssets(gfx); const ctl = new Controls(canvas), player = new Player(), rooms = G.rooms; Object.assign(G, { gfx, player, ctl, U, THREE, play, captions: true, dev: DEV }); window.__g = G; window.__frames = 0;
const store = { get(k) { try { return JSON.parse(localStorage.getItem('welcome-to-anthropic:' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('welcome-to-anthropic:' + k, JSON.stringify(v)); } catch { /* private window */ } } }; G.store = store;
const nextFrame = () => new Promise((r) => requestAnimationFrame(r)); let WANT = [];

// ---------------------------------------------------------------- loading
const linked = new Set();
async function fetchRoom(n) { easy.on = window.__frames > 2 && !DEV; const r = rooms[n] = new ROOMS[n](); r.gfx = gfx; await r.load(); prime(r); try { await gfx.r.compileAsync(r.scene, player.cam); await gfx.r.compileAsync(r.fx, player.cam); } catch (e) { console.warn('compile', n, e.message); } r.scene.updateMatrixWorld(true); r.fx.updateMatrixWorld(true); await r.after?.(); r.loaded = true; r.ready = true; if (DEV) console.log('room', n); }
function wire() { const port = (s) => { const [r, d] = s.split('.'); return rooms[r]?.loaded ? rooms[r].doors[d] : null; }; for (const j of JOINS) { const [a, b] = j.split('-').map(port); if (a && b && !a.to && !b.to) join(a, b); } for (const n in rooms) { const r = rooms[n]; if (r.loaded && !linked.has(n) && r.link) { if (r.link() !== false) linked.add(n); } } }
G.wire = wire;
async function boot() {
  const save=store.get('save'), first=Q.get('at')||CHAPTERS[0].id;
  const porch=!DEV&&!Q.has('rooms')&&first==='street';
  G.ui=new UI();G.snd=new Sound();settings();
  const entry=porch?['street','lobby'].map(k=>Pack.shell(k)):[];
  const firstSounds=['knock','door_open','city_dawn','rain_far','nudge','buzz','sticker','star','click','send','step_stone1','step_stone2','step_stone3','step_stone4'];
  const voices=G.snd.index().then(()=>{
    if(porch)G.snd.load(firstSounds,['door','in','how']);
  });
  const actors=more();
  const [outside]=await Promise.all([Promise.all(entry),actors,loadKit(actors),fonts(),voices]);
  WANT=Q.get('rooms')?Q.get('rooms').split(','):Object.keys(ROOMS);
  G.hands=new Hands();G.phone=new Phone(G.hands);G.talk=new Talk(G.hands);G.tape=new Tape(G.hands);
  const need=CHAPTERS.find(c=>c.id===first)||(ROOMS[first]?{id:first,rooms:[first]}:CHAPTERS[0]);
  if(porch){
    await fetchRoom('street');
    rooms.street.porch(outside[1]);
  } else {
    G.snd.load(SOUNDS);
    for(const n of need.rooms.filter(q=>WANT.includes(q)))await fetchRoom(n);
  }
  wire();fit();
  if (DEV) { $('#wait').hidden = true; paused = false; started = true; document.body.classList.add('play'); $('#black').style.opacity = 0; begin(need.id); } else title(save); requestAnimationFrame(frame); await nextFrame();
  if (!DEV && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) { $('#title nav').textContent = 'You\u2019ll need a keyboard and a mouse. Come back on a computer.'; return; }          // a phone: nothing to walk or look with, and sixty megabytes it needn't fetch
  if(porch){
    const lobby=fetchRoom('lobby');
    G.snd.load(SOUNDS);
    await lobby; wire();
    if(G.attract)rooms.lobby.peep();
    else if(G.chapter==='street')rooms.lobby.morning();
  }
  if (!DEV) await G.snd.load([], Object.keys(G.snd.vo).filter((k) => /^(door|in|how|hook1|re_\w+|tray2?|same|tag_\w+|record\d?|badge|goon|rain2?|where2?|rope\w*|star\d)$/.test(k)));          // what the front desk says, ahead of the rest of the building: on a slow line he'd be mouthing it
  for (const n of ['drum', ...(CHAPTERS.find((c) => c.id === save?.ch)?.rooms || []), ...WANT].filter((q) => WANT.includes(q))) if (!rooms[n]) { await fetchRoom(n); wire(); if (n === 'drum' && !DEV) tune(); $('#load').textContent = ''; } wire(); try { await gfx.r.compileAsync(G.hands.scene, G.hands.cam); } catch { /* as they come, then */ } G.S = { all: true }; packUp(); if (!DEV) { G.snd.warm(); if (!pace.log) tune(); } $('#on').disabled = false;
}

// ---------------------------------------------------------------- menus
let paused = true, started = false; const sec = (id, on) => $('#' + id).classList.toggle('on', on);
function title(save) { paused = false; G.attract = true; $('#wait').hidden = true; sec('title', true); if (/SwiftShader|Basic Render|llvmpipe|softpipe/i.test(card)) $('#load').insertAdjacentHTML('beforebegin', '<p style="margin-top: 1em">This browser isn\u2019t using the graphics card, so it\u2019ll crawl. Look for graphics acceleration in its settings.</p>'); $('#black').style.transition = 'opacity 1.6s'; $('#black').style.opacity = 0; const c = save && CHAPTERS.find((q) => q.id === save.ch); $('#on').hidden = !c || save.ch === CHAPTERS[0].id; if (!$('#on').hidden) $('#go').before($('#on')); CHAPTERS.title?.();
  const file = store.get('done');
  if (file?.visit) import('./carbon.js').then(m => m.offer(file)).catch(() => {}); // never hold up the door for a souvenir
}
let requestingMouse = false;
async function takeMouse(menu) {
  if (requestingMouse) return false;
  requestingMouse = true;
  const root = $('#'+menu), hint = root.querySelector('.mouseHint');
  hint.hidden = true;
  try {
    // Escape puts Chrome on a short cooldown. A single click on Back is enough.
    const tries = menu==='pause' && canvas.requestPointerLock ? 12 : 1;
    for (let n=0; n<tries; n++) {
      if (!root.classList.contains('on')) return false;
      if (await ctl.lock()) return true;
      if (n+1<tries) await new Promise(r=>setTimeout(r,130));
    }
    hint.textContent = canvas.requestPointerLock ? 'Allow mouse control in this tab, then try again.' : 'You’ll need a desktop browser and a mouse for this one.';
    hint.hidden = false;
    return false;
  } finally { requestingMouse = false; }
}
async function start(ch, save) { if (started) return; G.snd.resume(); if (!await takeMouse('title')) return; G.attract = false; sec('title', false); document.body.classList.add('play'); started = true; paused = false; const c = CHAPTERS.find((q) => q.id === ch); $('#black').style.transition = 'opacity .5s'; $('#black').style.opacity = 1; await new Promise((r) => setTimeout(r, 550)); for (const n of (ch==='street'&&rooms.street?.outside?['street']:c.rooms)) while (!rooms[n]?.ready) { $('#wait').hidden = false; await new Promise((r) => setTimeout(r, 120)); } $('#wait').hidden = !window.__err; if (save) Object.assign(G, { meme: save.meme || 'carpet', has: { ...G.has, ...save.has } }), Object.assign(G.stats, save.stats || {}); if(Array.isArray(save?.thread)) G.phone.msgs=save.thread.filter(m=>typeof m?.t==='string').slice(-160);
  G.stats.t0 = G.time - (save?.spentAll || 0); begin(ch); $('#black').style.transition = 'opacity 1.1s'; $('#black').style.opacity = 0; }
$('#go').onclick = () => start(CHAPTERS[0].id); $('#on').onclick = () => { const s=store.get('save'); if(s&&CHAPTERS.some(c=>c.id===s.ch))start(s.ch,s); else $('#on').hidden=true; }; const back = () => takeMouse('pause');
$('#back').onclick = back; $('#quit').onclick = () => location.reload(); $('#again').onclick = async () => { if (await back()) G.again?.(); };
let from = 'title'; $('#opt').onclick = () => { from = 'title'; sec('title', false); sec('set', true); }; $('#opt2').onclick = () => { from = 'pause'; sec('pause', false); sec('set', true); }; $('#done').onclick = () => { sec('set', false); sec(from, true); };
ctl.onLock = (on) => { if (!started || G.ended || DEV) return; if(!on) G.phone?.endKey(true); paused = !on; sec('pause', !on); sec('set', false); document.body.classList.toggle('play', on); G.snd.hold(!on); }; canvas.onclick = () => { if (started && !ctl.locked && !G.ended) ctl.lock(); };
function settings() {
  const s = { sens: 1, vol: 1, vvol: 1, mvol: 1, caps: true, large: false, steady: false, pic: 'auto', ...(store.get('set') || {}) };
  const put = () => {
    ctl.sens = +s.sens; player.steady = !!s.steady;
    G.snd.vol = { all: +s.vol, voice: +s.vvol, music: +s.mvol };
    G.captions = s.caps; G.pic = s.pic;
    document.body.classList.toggle('largePrint', s.large);
    document.body.classList.toggle('noSpeech', !s.caps);
    store.set('set', s);
  };
  for (const k of ['sens', 'vol', 'vvol', 'mvol', 'pic']) {
    $('#' + k).value = s[k];
    $('#' + k).oninput = (e) => { s[k] = e.target.value; put(); if (k === 'pic') quality(); };
  }
  $('#caps').value = !s.caps ? 'off' : s.large ? 'large' : 'normal';
  $('#caps').oninput = (e) => { s.caps = e.target.value !== 'off'; s.large = e.target.value === 'large'; put(); };
  $('#steady').checked = s.steady;
  $('#steady').onchange = (e) => { s.steady = e.target.checked; put(); };
  put(); quality();
}
const TIERS = [{ s: 1.5, l: 1.9, a: 4 }, { s: 1.25, l: 1.4, a: 4 }, { s: 1, l: 1, a: 4 }, { s: .8, l: .75, a: 4 }, { s: .6, l: .5, a: 2, cheap: true }], use = (q) => { gfx.scale = q.s; crowdQ.lod = q.l; gfx.samples = q.a; gfx.cheap = !!q.cheap; };
function quality() { const p = G.pic === 'auto' ? (weak ? 4 : 2) : { high: 0, mid: 3, low: 4 }[G.pic] ?? 2; pace.lock = G.pic !== 'auto'; pace.top = TIERS[p]; use(pace.top); lean.on = p === 4; if (rooms.drum?.ready && G.pic === 'auto') tune(); }
// how good can this machine make it? While the title's up the great hall is drawn a few times, out of sight, and the card is timed
const tq = gfx.gl.getExtension('EXT_disjoint_timer_query_webgl2'); let bench = null;
const light = () => player.room === rooms.street || player.room === rooms.lobby;      // (a small room to be standing in while it happens)
async function tune(force) {
  const gl = gfx.gl, d = rooms.drum; if (!tq || !d?.ready || (!force && (DEV || G.pic !== 'auto' || !light())) || pace.tuning) return; pace.tuning = true; const cam = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, .05, 220), q = Math.PI / 30; cam.rotation.set(-.07, .10, 0, 'YXZ'); cam.position.set(.3 * Math.cos(q) + 43.4 * Math.sin(q), 49.62, -.3 * Math.sin(q) + 43.4 * Math.cos(q)); cam.updateMatrixWorld(true);
  const ok = () => force || (light() && G.pic === 'auto'), was = pace.top, gaps = []; for (let i = 0, t0 = await nextFrame(); i < 24; i++) { const t = await nextFrame(); gaps.push(t - t0); t0 = t; } gaps.sort((x, y) => x - y); pace.hz = Math.max(4, Math.min(34, gaps[8])); const room = clamp(pace.hz, 8.4, 16.7) * .60; let i = weak ? 3 : 0, got = null;
  for (const end = performance.now() + 900; performance.now() < end && ok();) { bench = { room: d, cam, r: (w) => gl.deleteQuery(w) }; await nextFrame(); }          // (a card that's had nothing to do runs slow until it's been kept at it for a moment)
  for (; i < TIERS.length && ok(); i++) { use(TIERS[i]); const L = []; for (let n = 0; n < 6 && ok(); n++) { const w = await new Promise((r) => { bench = { room: d, cam, r }; }); for (let k = 0; k < 40 && !gl.getQueryParameter(w, gl.QUERY_RESULT_AVAILABLE); k++) await nextFrame(); if (n > 1 && !gl.getParameter(tq.GPU_DISJOINT_EXT)) L.push(gl.getQueryParameter(w, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(w); } L.sort((x, y) => x - y); got = L[L.length >> 1]; pace.log = (pace.log || '') + TIERS[i].s + 'x ' + (got || 0).toFixed(1) + 'ms; '; if (got > 0 && got <= room) break; }
  if (ok() && got > 0) pace.top = TIERS[Math.min(i, TIERS.length - 1)]; else if (force || G.pic === 'auto') pace.top = was; use(pace.top); pace.tuning = false; if (force) return pace.log + 'every ' + pace.hz.toFixed(1) + ' -> ' + pace.top.s;
}
G.tune = tune; G.pace = () => pace;

// ---------------------------------------------------------------- keep up: fewer dots before fewer frames
const pace = { t: 0, n: 0, wait: 3, lock: false, hz: 16.7, top: TIERS[2] };
function keepUp(real) {
  if (DEV || !G.S || pace.lock || pace.tuning || document.hidden) return; pace.long = real > .25 ? (pace.long || 0) + 1 : 0; if (pace.long && pace.long < 5 || real > 3) return;          // (one long frame is a hiccup, five running is a slow machine)
  pace.wait -= real; pace.t += real; pace.n++; if (pace.n < 45 && pace.t < 3) return; const ms = pace.t / pace.n * 1000, T = pace.top, now = performance.now(); pace.t = pace.n = 0; if (pace.wait > 0) return;
  const slow = ms > Math.max(19.5, pace.hz * 1.17); if (!slow) pace.from = 0; if (ms < pace.hz * .85) pace.hz = Math.max(16.7, ms);
  if (slow && gfx.scale > .5) {
    // nearly half the dots gone and no quicker for it: it's the screen that's slow (30 a second on some televisions, or on a battery) and not the card
    if (!pace.from) { pace.from = gfx.scale; pace.was = ms; } else if (gfx.scale < pace.from * .76 && ms > pace.was * .94) { pace.hz = ms; pace.from = 0; use(T); pace.wait = 6; return; }
    gfx.scale = Math.max(.5, gfx.scale * (ms > 30 ? .8 : .9)); crowdQ.lod = Math.max(.45, crowdQ.lod * .9); if (gfx.scale < .75) gfx.samples = 2; if (gfx.scale < .62) gfx.cheap = true; pace.wait = 1.5; pace.low = now; }
  else if (ms < Math.max(17.2, pace.hz * 1.04) && gfx.scale < T.s && now - (pace.low || 0) > 25000) { gfx.scale = Math.min(T.s, gfx.scale * 1.08); crowdQ.lod = Math.min(T.l, crowdQ.lod * 1.08); if (gfx.scale === T.s) use(T); pace.wait = 6; }
}
const fit = () => gfx.resize(innerWidth, innerHeight, Math.max(.5, Math.min(devicePixelRatio, 2, Math.sqrt(3.9e6 / (innerWidth * innerHeight)))));

// ---------------------------------------------------------------- looking and using
const v = new THREE.Vector3(), o3 = new THREE.Vector3();
function aim() {
  if (G.writing) return null;
  let best = null, bd = 1e9; const e = player.eye, d = player.dir;
  for (const t of player.room.things) { if (t.off || !t.on()) continue; v.copy(t.at).sub(e); const q = v.dot(d); if (q < 0 || q > t.reach) continue; const off = Math.sqrt(Math.max(0, v.lengthSq() - q * q)); if (off < t.r && q < bd) { bd = q; best = t; } }
  const w = G.tape.aim(player.room, e, d); if (w && !best) return { tape: true, word: w.q.on ? 'cover "' + w.q.word + '"' : 'peel', use: () => G.tape.use() };
  // somebody with something to say, if you ask him
  for (const c of player.room.casts || []) for (const a of c.all) { if (!a.on || !a.use) continue; a.head(v).sub(e); const q = v.dot(d); if (q < 0 || q > (a.reach || 2.4)) continue; const off = Math.sqrt(Math.max(0, v.lengthSq() - q * q)); if (off < .34 * a.scale && q < bd) { bd = q; best = { word: a.word || 'talk', person: true, use: () => a.use(a) }; } }
  if(!best && G.has.stars && player.room.offerStar?.()) return {word:'give them a star',person:true,use:star};
  return best;
}
function star() {
  if (!G.has.stars || !player.room || G.writing || G.ended || G.frozen) return;
  const room = player.room, vote = room.answers && aim()?.answer;
  if (vote) return room.answers.award(vote);
  const e = player.eye, d = player.dir; let best = null, bd = 9; for (const c of player.room.casts || []) for (const a of c.all) { if (!a.on || a.nostar) continue; a.head(v); v.y -= .1; v.sub(e); const q = v.dot(d); if (q < 0 || q > Math.min(bd, a.starReach || 2.7)) continue; if (Math.sqrt(Math.max(0, v.lengthSq() - q * q)) < .36 * a.scale) { bd = q; best = a; } } if (!best) bd = room.throwRange || 2.7;
  let hit = null; if (!best) for (const c of [...(player.room.crowds || []), player.room.crowd_].filter(Boolean)) { if (!c.on) continue; const h = c.nearest(e, d, bd); if (h && h.d < bd) { bd = h.d; hit = [c, h.i]; } }
  G.hands.star(); const from = new THREE.Vector3(.11, -.10, -.34).applyQuaternion(player.q).add(e); G.snd.play('sticker', { gain: .22, bus: 'ui', rate: 1.35 }); if (room.duck && aim()?.drake) return room.duck.star(from); if (!best && !hit) { if(room.hallStar?.(from))return; miss(player.room, from, d, player.v); return; } G.stats.stars++; const face = hit && ((o) => { const a = hit[0].herd.a, k = hit[1] * 16; return o.set(a[k], a[k + 1] + (hit[0].o.desk ? .84 : .78) * a[k + 8], a[k + 2]); });
  stick(player.room, from, best ? (o) => best.head(o) : face, () => { const at = new THREE.Vector3(); (best ? best.head(at) : face(at)); const voted = room.answers?.atDesk(at); G.snd.play('star', { gain: .55, at, ref: 2.2 }); if (best) { best.num |= 2097152; if (best.onStar?.() !== true) { best.star(); if (!voted && !G.snd.live.size) best.say('star' + (1 + Math.floor(Math.random() * 8)), { clip: null }); } } else { const [c, i] = hit, a = c.herd.a, k = i * 16; c.one(gfx, i, c.o.desk ? 'sitcheer' : 'cheer', 1.9, true); if (voted || player.room.dark || room.reward?.(c,i,at) || G.snd.live.size || Math.random() < .25) { /* one at a time, and nobody who's been turned off */ } else G.starTalk = G.snd.say('star' + (1 + Math.floor(Math.random() * 8)), { at: new THREE.Vector3(a[k], a[k + 1] + .9, a[k + 2]) }); } });
}
// clicking on one of the many: he looks up, delighted
const POKES = { any: ['st_hello', 'st_question', 'st_happy', 'st_catch'], exam: ['exam1', 'ex4', 'ex2'], nave: ['cf12', 'cf15', 'cf23'], court: [] }; let pokes = 0;
function poke() { const L = POKES[player.room.name] || POKES.any; for (const c of [...(player.room.crowds || []), player.room.crowd_].filter(Boolean)) { const h = c.on && (L.length || player.room.poked) && c.nearest(player.eye, player.dir, player.room.chatRange || 2.4); if (!h) continue; if (player.room.poked?.(c, h.i)) return; c.one(gfx, h.i, c.o.desk ? 'sitlook' : 'wave', 1.8); if (!G.snd.live.size) { const a = c.herd.a, k = h.i * 16; G.starTalk = G.snd.say(L[pokes++ % L.length], { at: new THREE.Vector3(a[k], a[k + 1] + .9, a[k + 2]) }); } return; } }
ctl.onKey = (c, e) => { if (paused || !started && !DEV || G.ended || G.frozen) return; if (G.writing) { G.writing.key(c); return; } if (/^(Digit|Numpad)[1-9]$/.test(c)) { if (G.talk.key(+c.at(-1) - 1)) e.preventDefault(); } if (c === 'KeyQ') G.phone.startKey(); if(G.phone.reading && (c==='PageUp'||c==='PageDown')) { G.phone.wheel(c==='PageUp'?1:-1); e.preventDefault(); } if (c === 'KeyF') star(); player.room?.key?.(c); };
addEventListener('keyup',e=>{if(e.code==='KeyQ')G.phone?.endKey(paused||!!G.writing);});
addEventListener('blur',()=>G.phone?.endKey(true));
addEventListener('mousedown', (e) => { if (e.button === 2 && ctl.locked && !paused) star(); }); addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('wheel', (e) => { if (e.ctrlKey && ctl.locked) e.preventDefault(); }, { passive: false }); addEventListener('gesturestart', (e) => { if (ctl.locked) e.preventDefault(); }); /* (two fingers spreading on a trackpad magnify the page) */ let roll = 0, rolled = -1e4, went = -1e4; addEventListener('wheel', (e) => { const d = e.deltaY, t = e.timeStamp, first = t - rolled > 180; if (!d || e.ctrlKey) return; rolled = t; if (paused || !(G.phone?.reading||G.talk?.open)) return; roll = first ? 0 : roll + d; if (first || (Math.abs(roll) >= 60 && t - went > 120)) { roll = 0; went = t; if(G.phone?.reading)G.phone.wheel(-Math.sign(d)); else G.talk.wheel(Math.sign(d)); } }, { passive: true });          // (a trackpad sends dozens of these for one stroke)
addEventListener('beforeunload', (e) => { if (ctl.locked) { e.preventDefault(); e.returnValue = true; } });          // (Cmd and W, or a swipe on the trackpad, in the middle of it: ask first. Leave in the menu doesn't)
// the phone and the pause menu say what's printed on the keys here (where Q is, a French keyboard has an A)
navigator.keyboard?.getLayoutMap?.().then((m) => { const n = (c) => (m.get(c) || c[3]).toUpperCase(); G.keyQ = n('KeyQ'); for (const e of document.querySelectorAll('#pause dt')) { if (e.textContent === 'Q' || e.textContent === 'C') e.textContent = n('Key' + e.textContent); else if (e.textContent === 'W A S D') e.textContent = ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(n).join(' '); } }, () => { /* the American ones, then */ });
G.aim = aim; G.star = star;

// ---------------------------------------------------------------- a frame
function* views() { const seen = new Set([player.room]); const first = { room: player.room, eye: player.eye.clone(), dir: player.dir.clone(), here: true }; yield first; const q = [first]; while (q.length && seen.size < 5) { const w = q.shift(); for (const p of w.room.portals) { if (!p.open || !p.to || seen.has(p.to.room)) continue; const near = p.origin(v).distanceTo(w.eye); if (near > (w.room.sight || 40)) continue; seen.add(p.to.room); const n = { room: p.to.room, via: p.to, here: false, eye: w.eye.clone().applyMatrix4(p.warp), dir: w.dir.clone().transformDirection(p.warp) }; q.push(n); yield n; } } }
const LOOK = { ...gfx.look }; let last = 0;
function frame(t) {
  requestAnimationFrame(frame); const real = (t - last) / 1000; last = t; if (!player.room) return; const dt = paused ? 0 : Math.min(.05, real || .016); U.uDt.value = dt; if (!paused) { keepUp(real); U.uTime.value += dt; G.time += dt; } G.dt = dt; fit();
  if (dt) { let k = ctl.read(); if (window.__drive) Object.assign(k, window.__drive(dt)); if (G.attract || G.frozen) { k = { ...k, mx: 0, mz: 0, use: false, jump: false, focus: false, dyaw: G.attract ? 0 : k.dyaw, dpitch: G.attract ? 0 : k.dpitch }; } k.jump = false; if (G.writing) G.writing.input(k,dt); G.input = k; if (!window.__hold) { player.update(dt, k); if (k.use && !G.talk.click()) { const a = aim(); if (a) a.use(); else { const r = player.room, held = G.hands.pp?.want || r.st?.seated || r.kind?.want; r.onUse?.(); if (!held) poke(); } } } else player.pose(); tickActs(); for (const d of Door.all) d.tick(dt); G.talk.tick(dt); G.phone.tick(dt); G.tape.tick(dt); tickStars(dt); G.hands.tick(dt); G.ui.tick(); G.snd.tick(Math.max(dt, Math.min(.25, real))); }          // (sound doesn't slow down when the picture does)
  player.lens(innerWidth / innerHeight); if (G.lens) G.lens(player, dt); gfx.r.info.reset(); const V = [...views()]; if (dt) for (const w of V) if (w.room.ready) w.room.tick(dt, w); for (const w of V) { w.room.scene.updateMatrixWorld(); w.room.fx.updateMatrixWorld(); } sendLive(); Object.assign(gfx.look, LOOK, player.room.look, G.look || {}); if (gfx.cheap) gfx.look.ao = 0;
  if (bench) { const b = bench, gl = gfx.gl, q = gl.createQuery(); bench = null; gl.beginQuery(tq.TIME_ELAPSED_EXT, q); gfx.world(b.room, b.cam); gl.endQuery(tq.TIME_ELAPSED_EXT); b.r(q); }
  gfx.world(player.room, player.cam); if (!G.attract && !G.bare) G.hands.draw(gfx, innerWidth / innerHeight); gfx.finish(dt || .016, player.cam); if (dt && !G.attract) player.room.afterView?.(gfx.r.domElement); if (dt) { const a = G.attract || G.frozen ? null : aim(); G.ui.cue(a?.word || null, !!a?.person); } window.__frames++;
}
G.black = (k, s = .4) => { $('#black').style.transition = `opacity ${s}s`; $('#black').style.opacity = k; };
player.onCross = crossed;
player.steps = (what, p, hit) => { const r = p.room, k = r.surface?.(p.p) || 'wood'; if (what === 'step') {
    const run = clamp((p.speed-2.1)/1.7,0,1), weight = (.32 + .16*run) * (1 - .59*p.crouch);
    G.snd.step(k, { gain: weight * (r.loud ?? 1), rate: .99 + .055*run - .075*p.crouch });
    r.stepped?.(p);
  } };
G.boot = boot().catch((e) => { const w = $('#wait'); w.dataset.stop = 1; w.hidden = false; w.lastChild.textContent = 'Something didn\u2019t arrive. Try the page again.'; w.className = 'line'; w.style.inset = '9vh auto auto 8vw'; console.error(e); window.__err = String(e.stack || e); });
