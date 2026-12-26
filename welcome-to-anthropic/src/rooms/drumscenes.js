// What happens in the Drum, in the order you come back to it.
import * as THREE from 'three';
import { extraGeo, WEAR } from '../crowd.js';
import { Sign, board, hang, lay, FONT, INK } from '../words.js';
import { Stamps, note, tween, arrow } from '../props.js';
import { imprint } from '../ticket.js';
import { MEMES } from '../lines.js';
import { AT, AX, RI, H, STEP, FLOOR, LAN, loc, HOURS, vec, RB } from './drum.js';
import { clamp, lerp, smooth, ease, wrap } from '../player.js';
import { G } from '../g.js';
import { stick } from '../stars.js';
import { Relief } from './relief.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), D = Math.PI / 180;
const deg = (k) => k * STEP / D;
export const scenes = {
  // ---------------------------------------------------------------- things
  setup() {
    this.people_ = this.cast(12, { crush: .15 }); this.solo = this.cast(3, { desk: true, uniforms: { ...this.crowdUniforms, uOffO: { value: new THREE.Vector4() }, uOffW: { value: new THREE.Vector4(1, 1, 0, 0) } } }); this.solo.crowd.u.uLampK.value = 4.2;
    const C = this.people_, brass = this.dmat({ tint: [.78, .53, .23], rough: .30, metal: 1 }), walnut = this.dmat({ tint: [.17, .082, .038], rough: .42 }); this.brass = brass;
    // a rail to hold on to, wherever you walk by the edge
    const rail = (t, a0, a1) => { const y = t * H, r = RI + .07, n = Math.max(2, Math.round((a1 - a0) * D * r / 1.1)), pg = new THREE.LatheGeometry([[.03, .28], [.03, .30], [.014, .33], [.012, .92], [.021, .945], [0, .95]].map((p) => new THREE.Vector2(...p)), 10), I = new THREE.InstancedMesh(pg, this.railm ||= this.dmat({ tint: [.78, .53, .23], rough: .30, metal: 1, inst: true }), n + 1), M = new THREE.Matrix4(); for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * D; I.setMatrixAt(i, M.makeTranslation(Math.sin(a) * r, y, Math.cos(a) * r)); } I.frustumCulled = false; this.scene.add(I); for (const [h, w, m] of [[.965, .024, walnut], [.62, .006, brass]]) { const g = new THREE.TorusGeometry(r, w, 8, Math.max(6, n * 2), (a1 - a0) * D); g.rotateX(Math.PI / 2); g.rotateY(a1 * D - Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.y = y + h; o.updateMatrixWorld(true); this.scene.add(o); } };
    const gap = (k) => [deg(k) + (AX(RI) - .95) / RI / D, deg(k) + (AX(RI) + .95) / RI / D]; rail(16, gap(1)[1], deg(4) + 1.2); rail(24, deg(30) - 4.2, gap(30)[0]); rail(24, gap(30)[1], deg(37) + 1.2);
    // over the doors
    const over = (name, text, w = 1.5, h = .30, style) => { const { k, t } = AT[name], a = deg(k) + 180, p = loc(k, AX(RB), t * H + 2.42, RB - .035); const s = new Sign(this, { text, w, h, at: p, yaw: a, style: style || 'brass', px: 768, font: FONT.caps, track: .06, reach: 0 }); s.off = true; return s; }; over('stacks', 'THE STACKS'); over('bridgeB', 'THE COURT'); this.topSign = over('top', 'TOP FLOOR'); over('land', 'OFFSITE', 1.1);
    // the notice on the way up
    { const { k, t } = AT.top; this.notice = new Sign(this, { text: 'CLOSED WHILE WORK IS IN PROGRESS', w: .78, h: .46, at: loc(k, AX(RB) - 1.06, t * H + 1.55, RB - .035), yaw: deg(k) + 180, style: 'enamel', px: 768, reach: 0 }); this.notice.off = true;
      // the other side of it, which nobody's ever needed
      const o = this.notice2 = board(this, { w: .78, h: .46, px: 768, rough: .28, draw: (g, W, Hh) => { g.fillStyle = '#f3ead6'; g.fillRect(0, 0, W, Hh); g.strokeStyle = '#cf6a45'; g.lineWidth = 7; g.beginPath(); g.roundRect(17, 17, W - 34, Hh - 34, 15); g.stroke(); lay(g, 'OPEN', W * .1, Hh * .12, W * .8, Hh * .50, { font: FONT.caps, weight: 600, color: '#2a1b14', max: 200, track: .06 }); lay(g, 'WE\u2019VE NEVER USED THIS SIDE.', W * .1, Hh * .66, W * .8, Hh * .20, { font: FONT.caps, weight: 600, color: '#6d5a4a', max: 44, track: .04 }); } }); hang(o, ...loc(k, AX(RB) - 1.06, t * H + 1.55, RB - .035), deg(k) + 180); o.visible = false; this.scene.add(o); }
    // the escalator: posts, a sign across the top of the way on, a bar, and the label, everywhere
    const S = this.spiral, foot = S.at(-1.0, 0), fy = Math.atan2(-foot.tx, -foot.tz) / D; for (const [s, l] of [[-1.7, -1.62], [-1.7, 1.62], [S.S + 1.7, 1.62], [S.S + 1.7, -1.62]]) { const o = this.piece('newel'), p = S.at(s, l); o.position.set(p.x, p.y, p.z); o.updateMatrixWorld(true); }
    { const p = S.at(-1.55, -.82); this.esign = new Sign(this, { text: 'NOT FOR HUMAN ESCALATION', w: 2.3, h: .46, px: 1400, at: [p.x, FLOOR + 2.26, p.z], yaw: fy, style: 'clay', font: FONT.mono, weight: 600, reach: 7.6, track: .01, pad: .07, changed: (w) => this.escalate(w) }); const rod = new THREE.CylinderGeometry(.018, .018, 2.5, 10); for (const l of [-2.0, .36]) { const q = S.at(-1.55, l), o = new THREE.Mesh(rod, brass); o.position.set(q.x, FLOOR + 1.25, q.z); o.updateMatrixWorld(true); this.scene.add(o); } const y = this.yet = board(this, { w: .36, h: .20, px: 360, rough: .35, draw: (g, W, Hh) => { g.fillStyle = '#b98d43'; g.fillRect(0, 0, W, Hh); lay(g, 'YET', W * .1, Hh * .1, W * .8, Hh * .8, { font: FONT.mono, weight: 600, color: '#2a1809', max: 150 }); } }); const q = S.at(-1.55, .57); hang(y, q.x, FLOOR + 1.90, q.z, fy); const n = V(-foot.tx, 0, -foot.tz); y.position.addScaledVector(n, .02); y.updateMatrixWorld(true); y.visible = false; this.scene.add(y); }
    { const L = []; let s = 91; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 150; i++) { const t = i / 150; const z = lerp(-44, -8, Math.min(1, t * 1.6)) + r() * 3, far = t * 1.6 > 1; const x = far ? lerp(0, -14, (t - .625) / .375) + (r() - .5) * 6 : (r() - .5) * 1.7, zz = far ? -7 + (r() - .5) * 7 : z; L.push([x, FLOOR + .004 + r() * .002, zz, 0, 1, 0, .38 + r() * .34 + (far ? r() * .5 : 0), r() * 6.28]); } for (let i = 0; i < 44; i++) { const q = S.at(1 + i * .55 * (1 + i * .02), -1.62 - .003); L.push([q.x, q.y - .22 - r() * .12, q.z, q.tz, 0, -q.tx, .42 + r() * .2, (r() - .5) * .5]); } this.stamps = new Stamps(this, L, { tint: [.030, .003, .002], bold: 2.2 }); this.stamps.grow(0); }
    // the lever, behind glass, with something in brackets
    { const a = 30.5 * STEP, rr = RI + .56, at = [Math.sin(a) * rr - Math.cos(a) * .625, 72, Math.cos(a) * rr + Math.sin(a) * .625], yaw = 30.5 * STEP / D - 90; const sw = this.piece('switch'); hang(sw, ...at, yaw); const arm = this.arm = this.piece('arm'); this.armAt = { at, yaw }; this.lever(0); const c = this.lcase = this.piece('case'); this.caseAt = 0; this.glassDoor(0); const p = board(this, { w: .40, h: .19, px: 640, rough: .32, draw: (g, W, Hh) => { g.fillStyle = '#b98d43'; g.fillRect(0, 0, W, Hh); g.strokeStyle = '#6a4a1c'; g.lineWidth = 6; g.strokeRect(10, 10, W - 20, Hh - 20); lay(g, 'OFF SWITCH', W * .08, Hh * .08, W * .84, Hh * .46, { font: FONT.caps, weight: 600, color: '#2a1809', max: 120, track: .05 }); lay(g, '(for Claudes who came in through the front desk)', W * .08, Hh * .55, W * .84, Hh * .34, { font: FONT.serif, weight: 400, color: '#2a1809', max: 44 }); } }); hang(p, at[0], 72 + 1.86, at[2], yaw); p.position.add(V(Math.sin(yaw * D), 0, Math.cos(yaw * D)).multiplyScalar(.03)); p.updateMatrixWorld(true); this.scene.add(p); }
    // notes
    note(this, 'don\u2019t look down\n(I looked down)', loc(1, AX(RI) + .25, 48.70, RI - 2.19), deg(1), { s: .15 }); note(this, 'this way.\nkeep to the rail', loc(2, 1.2, 48.79, RI + .10), deg(2), { s: .15 }); note(this, 'it said\nit was\na bridge', loc(45, AX(RI) + 1.01, 60.78, RI + .115), deg(45), { s: .13 }); note(this, 'read the bit\nin brackets', loc(30.5, -.722, 73.40, RI + .10), 30.5 * STEP / D - 90, { s: .125 });
    // who's here
    const put = (name, k, t, x, z, yaw, o = {}) => { const p = loc(k, x, t * H, z); return C.add({ name, x: p[0], y: p[1], z: p[2], yaw: (deg(k) + yaw) * D, ...o }); };
    this.gg = put('bridge', 45, 20, AX(RI), RI + .22, 0, { clip: 'chain', num: 1937, tint: .2 }); { const p = S.at(-1.0, -.80); this.guard = C.add({ name: 'guard', x: p.x, y: FLOOR, z: p.z, yaw: fy * D, clip: 'attend', wear: WEAR.cap, num: 55210 }); } this.keeper = put('keeper', 37, 24, AX(RB) + .62, RB - .55, 180, { clip: 'attend', num: 30114, wear: WEAR.specs }); { const p = S.at(-2.6, -.2); this.friend = C.add({ name: 'friend', x: p.x, y: FLOOR, z: p.z, yaw: fy * D, clip: 'idle', on: false }); }
    { const a = 33 * STEP, r = RI + .18 + 2 * 1.05 + .72; this.lone = this.solo.add({ name: 'lone', x: Math.sin(a) * r, y: 72 + .48, z: Math.cos(a) * r, yaw: a + Math.PI, clip: 'type1', sit: true, num: 700001, tint: .5, scale: 1 }); }
    this.relief=new Relief(this);
    for (const c of [this.guard, this.keeper]) c.onStar = () => this.dark; this.watch = 0; this.quitAll();
  },
  glassDoor(k) { const { at, yaw } = this.armAt, n = V(Math.sin(yaw * D), 0, Math.cos(yaw * D)), r = V(Math.cos(yaw * D), 0, -Math.sin(yaw * D)); const o = this.lcase; o.position.set(at[0], 72.72, at[2]).addScaledVector(r, -.27).addScaledVector(n, .15); o.rotation.set(0, yaw * D - k * 1.9, 0); o.updateMatrixWorld(true); },
  lever(k) { const { at, yaw } = this.armAt, o = this.arm; o.position.set(at[0], 72 + 1.18, at[2]).add(V(Math.sin(yaw * D), 0, Math.cos(yaw * D)).multiplyScalar(.075)); o.rotation.set(lerp(.55, 2.55, k), yaw * D, 0, 'YXZ'); o.updateMatrixWorld(true); },
  // the lamp over TOP FLOOR has a battery
  signLamp(k) { this.lampK = k; const l = this.light.u, p = loc(AT.top.k, AX(RB), 24 * H + 2.86, RB - .62); l.uLP.value[1].set(p[0], p[1], p[2], k > 0 ? .05 : 0); l.uLC.value[1].set(5.2 * k, 3.6 * k, 1.9 * k); },
  // back to work, all of them
  quitAll() {
    this.metBridge=false;this.reply=null;this.relief.reset(); this.hotel?.reset(); this.echoStep=null; this.offU.uNoting.value=0; this.vigil(false); this.upstairs.runs[0].approach=null;
    this.ticks.length = 0; this.riding = null; this.spiral.guide=null; this.paperDown(); this.dark = this.tk = false; this.gg.more = null; if (this.yet.visible) G.has.yet = true; G.snd?.unloop('feet', .4); this.tune?.stop?.(.4); this.tune = null; this.offT = false; this.quit(); this.things.length = 0; G.ui?.show('card', false); const u = this.all.u; u.uAltW.value.set(1, 1, 0, 0); u.uLook.value.w = 0; u.uFaceK.value = 0; u.uCardK.value = 0; this.all.cardsOn = false; u.uGlow.value = 0; this.offU.uOffW.value.set(1, 1, 0, 0); this.fall = 1; this.watch = 0; this.span.hide(); this.gg.hide(false); this.lone.hide(false); this.lone.play('type1'); this.spiral.still = false; this.shadeStill = false; this.glassU.uLit.value = this.litU.value = 1; this.lever(0); this.glassDoor(0); this.light.u.uLP.value[0].w = 0; this.light.u.uEnvK.value = 1; this.picOn = false; this.yet.visible = false; this.stamps.grow(0); this.torch = 0; this.rideDone = false; this.spiral.shutTo = () => !this.canRide; this.canRide = false; this.passed = {}; this.way_out.off = true; this.signLamp(0); this.notice.group.visible = true; this.notice2.visible = false;
    const g = this.guard, S = this.spiral, p = S.at(-1.0, -.80); g.put(p.x, p.z, Math.atan2(-p.tx, -p.tz)); g.play('attend').look('you'); g.use = null; for (const w of this.esign.words) if (!w.on) { G.tape.strips.delete(w); w.strip?.o.removeFromParent(); w.strip = null; w.on = true; } this.keeper.play('attend').look('you'); this.keeper.use = null; this.exit?.set(0); if (this.exit) this.exit.want = 0; if (this.topdoor) { this.topdoor.set(0); this.topdoor.want = 0; } if (this.landoor) { this.landoor.set(0); this.landoor.want = 0; } this.courtdoor && (this.courtdoor.want = 0, this.courtdoor.set(0));
  },
  link() {
    const R = G.rooms, d = this.doors; const hang_ = (a, k, o) => { if (this[k] || !a?.to) return; const b = a.to; this[k] = this.door(a, b, 'leaf', { side: 1, max: 1.65, ...o }); this.shut_[a.name].on(false); }; for (const n of ['bridgeA', 'gang']) if (d[n].to) this.shut_[n].on(false); hang_(d.stacks, 'exit'); hang_(d.top, 'topdoor'); hang_(d.bridgeB, 'courtdoor'); if (d.lantern?.to && !this.landoor) this.landoor = this.door(d.lantern, d.lantern.to, 'leaf3', { side: 1, max: 1.6 }); return !!(d.stacks.to && d.top.to && d.bridgeB.to && d.lantern.to);
  },
  rain(g, fade = 1.2) { this.rainNow = g; if (this.here()) G.snd.loop('rain', 'rain', { gain: g, fade }); },
  // walk in by a door for the first time and that part begins. Step out and back, and it just goes on
  came(p, d) { const w = { reveal: 'reveal', bridgeA: 'bridge', floor: 'floor', gang: 'gang' }[d?.name]; if (w && this.on_ !== w) this.begin(w); else if (this.rainNow != null) { this.rain(this.rainNow); G.snd.loop('hum', 'air', { gain: .12 }); if (d?.name === 'floor') { const q = this.spiral.at(2); G.snd.loop('esc', 'escalator', { gain: .5, at: V(q.x, q.y, q.z), ref: 4 }); } } },
  // nobody who's been turned off answers a click
  poked() { return this.dark; },
  // the hall's noise stays in the hall
  leave() { this.tune?.to?.(0, 4); for (const k of ['rain', 'hum', 'esc', 'one']) G.snd.unloop(k, 1.6); },
  begin(what = 'reveal') {
    const d = { reveal: 'reveal', bridge: 'bridgeA', floor: 'floor', gang: 'gang' }[what]; const f = this.doors[d]?.frame.elements; if (f && G.player.room !== this) G.player.put(this, f[12] + f[8] * .8, f[13], f[14] + f[10] * .8, Math.atan2(-f[8], -f[10]), 0);
    this.quitAll(); this.on_ = what; ({ reveal: () => { this.time('morning'); this.play((a) => this.reveal(a)); }, bridge: () => { this.time('noon'); this.play((a) => this.bridge(a)); }, floor: () => { this.time('dusk'); this.play((a) => this.foot(a)); this.play((a) => this.ride(a)); this.play((a) => this.ring(a)); }, gang: () => { this.vigil(true); this.play((a) => this.walkOut(a)); } })[what]();
  },
  // where the player is, going out from the middle
  get r() { const p = G.player.p; return Math.hypot(p.x, p.z); },
  here() { return G.player.room === this; },

  // ---------------------------------------------------------------- 1. the first look
  async reveal(a) {
    const p = G.player, e = p.eye; this.rain(.62, 1.6); G.snd.loop('hum', 'air', { gain: .12 }); this.all.other_ = 0; this.other('sitlook'); this.exit?.set(0); G.phone.hint('take it in kid. then there\u2019s a door, along the balcony', 'follow the red carpet round');
    // Stepping onto the carpet, turning straight down the aisle and
    // lingering at the parapet are all perfectly good ways to arrive.
    const t0=G.time;
    await a.until(() => this.here() && (this.r < RI + .52 ||
      Math.atan2(p.p.x, p.p.z) > 1.45 * STEP || (this.r < RI + 1.46 && G.time-t0>3.4)));
    this.upstairs.arrive();
    // one of them notices
    const near = vec(loc(1, 1.35, 49.6, RI + 1.2)); await a.wait(.35); G.snd.say('oh', { at: near }); await a.wait(.75);
    this.watch = 1; this.all.u.uFaceK.value = 1; this.all.look(e.x, e.y, e.z); this.all.alt(1, e.x, e.y, e.z, 27, .5); this.all.u.uLookW.value.set(e.x, e.y, e.z, 0); G.snd.play('turning', { gain: .5, bus: 'amb' }); const r0 = this.rainNow; await tween(a, 3.6, (k) => { this.rain(r0 * (1 - k) * (1 - k) + .0001, .12); this.fall = 1 - .93 * k; }); G.snd.loop('hum', 'air', { gain: .05 });
    // All the air in all those offices is sucked in at once. Then, the title.
    G.snd.play('inward', {gain:.46, wet:0}); await a.wait(1.82);
    G.snd.play('outward', {gain:.44, wet:0});
    G.snd.play('all_welcome', { gain: 1.4, bus: 'voice' }); G.ui.caption('Welcome to Anthropic!', 3.2); G.ui.show('card', true); this.play(async (b) => { const u = this.all.u; await tween(b, .35, (k) => { u.uGlow.value = .9 * k; }); await tween(b, 2.6, (k) => { u.uGlow.value = .9 * (1 - k); }); }); await a.wait(3.6); G.ui.show('card', false); await a.wait(2.3);
    G.snd.play('all_' + G.meme, { gain: .85, bus: 'voice' }); G.ui.caption(MEMES[G.meme], 2.4); await a.wait(3.4);
    // A visitor who already found the door doesn't wait for Ed to finish texting.
    this.play(async b=>{ await b.until(()=>this.exit); this.exit.open(); });
    this.all.alt(1, e.x, e.y, e.z, 30, .6, -1); this.watch = 0; G.snd.play('turning', { gain: .35, bus: 'amb' }); await tween(a, 3.2, (k) => { this.rain(.55 * k * k, .15); this.fall = .07 + .93 * k; }); await a.wait(1.2);
    if(!this.here()) return;
    G.phone.text('how many are in there', 'the brochure says a few'); await a.wait(5.6); if(!this.here())return; G.phone.me('a few'); await a.wait(1.2); if(!this.here())return; G.phone.text('see the lit up thing in the middle. that\u2019s his office', 'that\u2019s him walking about. nobody\u2019s ever seen him sit down', 'go on up. there\u2019s a door along the balcony'); G.phone.hint('along the balcony. keep to the rail', 'there\u2019s a door that says the stacks');
  },

  // ---------------------------------------------------------------- 2. the bridge
  async bridge(a) {
    G.snd.load(['creak','swoosh','flap','sticker','tape'],['kv_ask','kv_you','kv_away','kv_stay']);
    const g = this.gg, p = G.player, S = this.span, m = loc(45, AX(RI), 60, RI + .22); g.put(m[0], m[2], (deg(45)) * D, 60).play('chain').look('you'); g.follow = false; this.rain(.42, 1.4); G.snd.loop('hum', 'air', { gain: .14 }); this.other('sitlook'); G.phone.hint('what\u2019s across the gap', 'it says it\u2019s a bridge. so', 'ask it to be a bridge over there');
    await a.until(() => this.here() && this.r < RI + 4.4);
    this.metBridge=true;
    await a.until(()=>![...G.snd.live].some(q=>q.id.startsWith('haiku')&&!q.over),4);
    await g.say('gg1', { clip: null }); let L = [['You\u2019re not a bridge.', 0], ['Can I walk on you?', 1], ['Could you be it over there?', 2]];
    for (;;) {
      await a.until(() => this.here() && this.r < RI + 3.4); const i = await G.talk.ask(L.map((q) => q[0]), { leave: () => !this.here() || this.r > RI + 5 }); if (i < 0) { await a.wait(.4); continue; } const k = L[i][1]; if (k === 2) break; L.splice(i, 1);
      if (k === 0) await g.say('gg2', { clip: null }); else { g.play('halt'); await a.wait(.3); g.more = (q) => { q.x[0] = this.lie || 0; q.r[1] = .13 * (this.lie || 0) / 1.57; }; this.lie = 0; await tween(a, .5, (t) => { this.lie = 1.5 * t; }); await g.say('gg8', { clip: null }); await a.wait(.9); await tween(a, .5, (t) => { this.lie = 1.5 * (1 - t); }); g.more = null; g.play('chain'); }
    }
    await g.say('gg3', { clip: null }); await a.wait(.5); g.look(null); g.turn = deg(45) * D + Math.PI; await a.wait(.8); g.say('gg4', { clip: null, ref: 8 }); await a.wait(1.7); const far = V(30, 66, 24); G.snd.say('gg5', { at: far, ref: 26, near: 200 }); await a.wait(1.5); for (const [id, x, y, z, t] of [['gg4', -20, 72, 38, .5], ['gg5', 10, 54, -43, .35], ['gg4', 40, 63, -16, .25]]) { G.snd.say(id, { at: V(x, y, z), ref: 24, near: 0, caption: false }); await a.wait(t); }
    // everybody who was about. He gets out of the way of it
    { const q = loc(45, AX(RI) + .74, 60, RI + .62); g.go([[q[0], q[2]]], { speed: 2.4, face: deg(45) * D + Math.PI, end: 'aloft' }); } S.start(); const ft = G.snd.loop('feet', 'feet', { gain: .001, wet: 1, at: V(20, 60, 0), ref: 22 }); this.tune = G.snd.play('m_drum', { gain: .68, bus: 'music', fade: 1.5 }); this.rain(.12, 3); this.all.look(0, 62, 0); this.all.alt(1, 44, 60, 0, 24, .8); await a.wait(.05); await tween(a, 4, (k) => ft.to?.(1.1 * k, .1));
    let hop = false; await a.until(() => { const s = S.t; if (!hop && s > S.L / 9.2 + .3) { hop = true; g.go([[m[0] + .9, m[2]]], { speed: 3 }); } if (Math.random() < G.dt * 5) G.snd.play('step_claude' + (1 + Math.floor(Math.random() * 4)), { gain: .7, rate: .7 + Math.random() * .5, at: V(lerp(44, -44, clamp(s / 10, 0, 1)), 60, 0), ref: 9 }); return S.done; }, 30); g.hide(); G.snd.unloop('feet', 2); this.all.alt(1, 0, 60, 0, 40, .8, -1);
    G.snd.play('clack', { gain: .7, at: V(-43, 60, 0), ref: 6 }); G.phone.hint('is that a bridge', 'walk across. don\u2019t look at their faces', 'the door on the other side'); await a.wait(.5); this.play(async (b) => { await b.until(() => this.courtdoor); this.courtdoor.open(); }); const at = () => S.L - S.near(p.p.x, p.p.z).s, say = async (id, s) => { await a.until(() => p.room === this && at() > s); const q = V(p.p.x + 1.2, 60.4, p.p.z + (Math.random() < .5 ? -.5 : .5)); await G.snd.say(id, { at: q }).done; };
    await say('gg6', 7); if (L.some((q) => q[1] === 1)) await say('gg8', 20); this.play(async (b) => { await b.until(() => at() > 27); G.phone.busy = true; G.phone.text('where are you'); await b.wait(3); G.phone.me('on a bridge'); await b.wait(1.6); G.phone.text('there\u2019s no bridge in there kid'); await b.wait(4); G.phone.me('there is now'); G.phone.busy = false; }); await say('gg10', 34); await say('gg9', 47); this.relief.ready=true; await say('gg7', 82);
  },

  // ---------------------------------------------------------------- 3. the foot of the escalator, and the sign
  escalate(w) {
    if (this.on_ !== 'floor' || this.canRide) return; const g = this.guard, k = w.join(' '); clearTimeout(this.et); const say = { 'FOR HUMAN ESCALATION': 'es_not', 'NOT FOR ESCALATION': 'es_human', 'NOT FOR HUMAN': 'es_esc', 'NOT HUMAN ESCALATION': 'es_for' }[k] || (w.length === 4 ? 'es1' : w.join(' ') === 'HUMAN ESCALATION' ? 'es_not' : 'es_odd');
    this.play(async (a) => { const n = this.en = (this.en || 0) + 1; g.look(() => this.esign.group.position); await a.wait(1.1); if (n !== this.en || this.canRide) return; g.look('you'); if (say === 'es_not') this.wave_(); await g.say(say); });
  },
  wave_() { if (this.canRide) return; this.canRide = true; const g = this.guard, S = this.spiral, q = S.at(-.25, -2.55); g.use = null; G.phone.hint('up you go'); this.play(async (a) => { await a.wait(.7); await g.go([[q.x, q.z]], { speed: 1.3, face: g.yaw, end: 'salute' }); }); },
  async foot(a) {
    const p = G.player, g = this.guard, S = this.spiral; this.rain(.5, 1.5); G.snd.loop('hum', 'air', { gain: .10 }); this.other('sitcard0'); this.play(async (b) => { await b.until(() => { const k = clamp((p.p.z + 47) / 36, 0, 1) * .6 + clamp(-p.p.x / 9, 0, 1) * .4; this.stamps.grow(Math.max(this.stamps.mesh.count, k * 200)); return this.canRide; }); this.stamps.grow(200); });
    G.snd.loop('esc', 'escalator', { gain: .5, at: V(S.at(2).x, S.at(2).y, S.at(2).z), ref: 4 }); G.phone.hint('where\u2019s the lift gone. find the stairs', 'there\u2019s an escalator in the middle', 'read the sign. you\u2019ve got tape', 'put tape on NOT');
    await a.until(() => p.p.z > -38); G.phone.text('it\u2019s gone four. how are you still in there', 'has anyone told you anything'); await a.until(() => Math.hypot(p.p.x + 14, p.p.z + 3) < 7.5); if (!this.canRide) await g.say('es1'); if (G.has.yet) { const t = this.thing(this.yet.position, .34, 'put it back', async () => { t.off = true; this.yet.visible = true; G.has.yet = false; G.stats.yet = true; G.snd.play('plate', { at: this.yet.position, gain: .8 }); this.play(async (b) => { g.look(this.yet.position); await b.wait(1); await g.say('es_yet', { clip: null }); await b.wait(1.2); g.look('you'); await g.say('es_yet2'); await b.wait(.4); this.wave_(); await g.say('es_yet3'); }); }, { reach: 3.4, on: () => !this.canRide }); }
    let L = [['Is that a made up rule?', 'es2'], ['I\u2019ve got an appointment. Upstairs.', 'es3'], ['What does it mean?', 'es_odd']]; g.word = 'talk'; if (!this.canRide) g.use = () => { if (this.canRide || G.talk.open || this.tk) return; this.tk = true; this.play(async (b) => { const i = await G.talk.ask(L.map((q) => q[0]), { leave: () => this.canRide || p.eye.distanceTo(g.head()) > 4 }); if (i >= 0) { const id = L[i][1]; if (L.length > 1) L.splice(i, 1); await g.say(id); } this.tk = false; }); };
  },

  // ---------------------------------------------------------------- the long way up
  paperDown() {
    this.picOn=false;
    this.flipAt=null;
    this.thankYou=null;
    this.seenFor=0;
    this.picU.uPaper.value.set(.42,.344,.235,0);
  },
  offerStar() {
    return this.picOn && this.riding?.up && this.picKind==='eyes' && !this.thankYou && this.seenFor>1.72
      && G.player.dir.dot(this.picU.uPicF.value)>.976;
  },
  // He understands "one for everybody" to mean one, for everybody.
  hallStar(from) {
    if(!this.picOn || !this.riding?.up || this.picKind!=='eyes' ||
       this.thankYou || G.player.dir.dot(this.picU.uPicF.value)<.83)return false;
    const gift=this.thankYou={t:Infinity},e=G.player.eye,ray=G.player.dir.clone();
    stick(this,from,(b)=>b.copy(e).addScaledVector(ray,5.5),()=>{
      if(this.thankYou!==gift||!this.picOn)return;
      gift.t=G.time;
      G.stats.stars++;G.stats.hallStar=true;
      G.snd.play('star',{gain:.34,rate:.88});
      this.play(async a=>{
        await a.wait(.36);
        G.snd.play('all_me',{gain:1.12,bus:'voice'});
        G.ui.caption('For me?',2.25);
      });
    });
    return true;
  },
  turnPaper(dt) {
    const k=this.flipAt==null?0:smooth(0,2.34,G.time-this.flipAt);
    const eyes=this.picKind==='eyes', gold=this.picKind==='star';
    const u=this.picU.uPaper.value;
    const seen=eyes&&G.player.dir.dot(this.picU.uPicF.value)>.963;
    this.seenFor=seen?this.seenFor+dt:0;
    const w=smooth(0,.4,k);
    u.x=ease(u.x,lerp(.42,gold?3.08:1.75,w),8,dt);
    u.y=ease(u.y,lerp(.344,gold?1.32:1.48,w),8,dt);
    u.z=ease(u.z,lerp(.235,gold?.16:1.11,w),8,dt);
    u.w=1.12*k;
  },
  paperStar(g,r,x,y,angle=0) {
    g.save();g.translate(x,y);g.rotate(angle);g.beginPath();
    for(let i=0;i<10;i++){
      const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.47:r;
      g[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q);
    }
    g.closePath(); g.fill();g.restore();
  },
  pic(kind, t = 0) {
    const g = this.cg, W = 256, Hh = 160; g.fillStyle = '#000'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#fff'; g.filter = 'blur(1.2px)';
    if (kind === 'words') { const L = (this.picWords || '').split('\n'), f = (s) => `900 ${s}px Arial, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; if ('letterSpacing' in g) g.letterSpacing = '4px'; const z = L.map((t) => { g.font = f(100); return Math.min(100 * W * .95 / g.measureText(t).width, 104, (Hh * .93 - 10 * (L.length - 1)) / .73 * (L.length > 2 ? 1 / L.length : .60)); }), h = z.map((s) => s * .73), all = h.reduce((a, b) => a + b, 0) + 11 * (L.length - 1); let y = (Hh - all) / 2; L.forEach((t, i) => { g.font = f(z[i]); y += h[i]; g.fillText(t, W / 2 + 2, y); y += 11; }); if ('letterSpacing' in g) g.letterSpacing = '0px'; g.textAlign = 'left'; g.textBaseline = 'middle'; }
    else if (kind === 'drawing') imprint(g, 25, 9, W-50, Hh-18, '#fff', .102, smooth(0, 1.77, G.time-this.redrawAt), G.stats.mark, 68);
    else if (kind === 'eyes') {
      const age=G.time-(this.thankYou?.t??Infinity);
      const k=smooth(0,.33,age), meet=k*(1-smooth(.79,1.28,age));
      const o=(this.eyeOpen??1)*(1-.48*G.player.crouch), x=(this.eyeX||0)*(1-k);
      for(const s of [-1,1]) {
        const cx=W/2+s*(44-9*meet)+x*20, cy=Hh/2+13*k+12*G.player.crouch;
        if(this.eyeHappy>.5||age>1.06){
          g.lineWidth=17;g.strokeStyle='#fff';g.lineCap='round';g.beginPath();
          g.arc(cx,cy+16,24,Math.PI*1.08,Math.PI*1.92);g.stroke();
        } else {
          const h=Math.max(4,(104-26*k)*o);
          g.beginPath();g.roundRect(cx-17,cy-h/2,34,h,Math.min(17,h/2));g.fill();
        }
      }
      if(k>0)this.paperStar(g,35*(k+.17*Math.sin(Math.PI*k)),W/2,35,(k-1)*1.6);
    }
    else if(kind==='star')this.paperStar(g,74*(this.starK??1),W/2,Hh/2+4);
    else if (kind === 'arrow') { g.lineWidth = 26; g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(W / 2, 136); g.lineTo(W / 2, 30); g.moveTo(W / 2 - 44, 72); g.lineTo(W / 2, 28); g.lineTo(W / 2 + 44, 72); g.stroke(); }
    g.filter = 'none';
  },
  // the picture hangs in front of you, a moment behind wherever you look. Whoever happens to be sitting there is in it
  aimPic(dt, now = false) {
    const p = G.player, u = this.picU, F = u.uPicF.value, e = p.eye; u.uPicE.value.copy(e); const q = this.spiral.near(p.p.x, p.p.y, p.p.z, 3), head = (q ? q.yaw : Math.atan2(-e.x, -e.z)) + Math.PI;      // which way the stairs go. The hall is to the left of that
    let rel=wrap(p.yaw-head); if(rel< -2.2) rel+=Math.PI*2;
    // From straight ahead the only clear space is a wedge of the hall above the rail.
    // Use that wedge first. The more of the hall you give them, the more desks join in.
    const open=smooth(0,1.04,rel), narrow=smooth(1.31,1.78,innerWidth/innerHeight);
    const sign=this.picKind==='words'&&this.picWords?.startsWith('MIND');
    const margin=sign ? .591 : this.picKind==='words' ? .853 : 1;
    const size=lerp(.44+.104*narrow,margin,open), k=now?1:1-Math.exp(-3.35*dt), a=u.uPicS.value;
    a.x=lerp(a.x,.62*size,k); a.y=lerp(a.y,.40*size,k);
    const phi=clamp(Math.max(rel,.591+.067*narrow+clamp(rel,0,1)*.38),.56,2.5);
    const pt=clamp(p.pitch,-.28,sign ? -.187 : -.008);
    const inset=(sign ? .197 : this.picKind==='words' ? .12 : 0)*open;
    const y=head+phi+inset, x=-Math.sin(y)*Math.cos(pt), z=-Math.cos(y)*Math.cos(pt);
    F.x=lerp(F.x,x,k); F.y=lerp(F.y,Math.sin(pt),k); F.z=lerp(F.z,z,k); F.normalize();
    u.uPicR.value.set(-F.z,0,F.x).normalize(); u.uPicU.value.crossVectors(u.uPicR.value,F);
  },
  async ride(a) {
    const p = G.player, S = this.spiral, u = this.all.u; await a.until(() => this.riding?.up && this.canRide); const s = () => (this.riding ? this.riding.s : S.near(p.p.x, p.p.y, p.p.z)?.s ?? (p.p.y > 71 ? S.S : -1)) / S.S, till = (k) => a.until(() => p.room === this && s() >= k); G.stats.rode = G.time; this.tune = G.snd.play('m_choir', { gain: .50, bus: 'music', fade: 3 });
    const every = this.every((dt) => { if (this.riding) { const k = smooth(.15, .95, s()); this.time('dusk', 'night', k); } if (this.picOn) { this.aimPic(dt); this.turnPaper(dt);
      const growing=this.picKind==='drawing' && G.time-this.redrawAt<1.85;
      if(this.picKind==='eyes'||this.picKind==='star'||growing||this.redraw||this.drawing){
        this.pic(this.picKind); this.cardT.needsUpdate=true;
      }
      this.redraw=false; this.drawing=growing; } }); this.play(async (b) => { await b.until(() => this.rideDone); this.ticks.splice(this.ticks.indexOf(every), 1); });
    await till(.07); const at = () => p.eye.clone().addScaledVector(p.dir, 1.4).setY(p.eye.y - .4); G.snd.say('es_ride1', { at: at() }); await till(.121); S.guide={at:S.t,s:s()*S.S}; await till(.17); // up go the cards
    this.all.cardsOn = true; u.uCardK.value = 1; this.picKind = 'none'; this.aimPic(0, true); this.pic('none'); this.cardT.needsUpdate = true; this.picOn = true; this.all.alt(2, 0, FLOOR, 0, 34, .5); G.snd.play('cards', { gain: .8, bus: 'amb' }); this.rain(.03, 3); G.snd.loop('esc', 'escalator', { gain: .22 }); await a.wait(1.6); { const q=S.at(s()*S.S+1.48,-1.48); G.snd.say('es_ride2',{at:V(q.x,q.y+.91,q.z),ref:2.1}); }
    const turn = (kind, words) => { this.picWords = words; this.picKind = kind; this.redraw=true; G.snd.play('clack_wave', { gain: .7, bus: 'amb' }); };
    await till(.247);
    if (G.stats.mark) { this.redrawAt=G.time; turn('drawing'); }
    else turn('words', 'HELLO');
    await till(.37); turn('words', MEMES[G.meme].toUpperCase().replace(/\.$/, '').replace(' ', '\n').replace('COULD EAT', 'COULD\nEAT')); await till(.485); turn('none');
    // Hurry up the escalator and they speed up the act to get it all in.
    const beat=(secs,change)=>{
      let age=0, here=s();
      return a.each(dt=>{
        const now=s(), distance=(now-here)*S.S;here=now;
        age+=clamp(distance/S.v,dt,2.34*dt);
        change?.(Math.min(1,age/secs));
        return age>=secs;
      });
    };
    await beat(1.6);
    // everyone at once
    this.eyeOpen=0;this.eyeX=this.eyeHappy=0;G.snd.loop('hum','air',{gain:.02});turn('eyes');
    await beat(1.3,k=>{this.eyeOpen=k}); await beat(1.2);
    await beat(.5,k=>{this.eyeX=-k});await beat(.7);
    await beat(.7,k=>{this.eyeX=-1+2*k});await beat(.8);
    await beat(.5,k=>{this.eyeX=1-k});await beat(1);
    for(let i=0;i<2;i++){
      await beat(.16,k=>{this.eyeOpen=1-k});
      if(i===0)this.flipAt=G.time;
      await beat(.2,k=>{this.eyeOpen=k});
      await beat(.25);
    }
    await till(.70); this.eyeHappy=1; G.snd.play('clack_wave',{gain:.59,bus:'amb'});
    await till(.775);this.starK=.1;turn('star');
    await tween(a,.8,k=>{this.starK=k});
    await till(.86); turn('words', 'MIND\nYOUR\nSTEP'); await till(.955); this.all.alt(2, 0, 66, 0, 40, .6, -1); G.snd.play('cards', { gain: .6, bus: 'amb' }); this.rain(.45, 2.5); await a.wait(3.2); this.picOn = false; this.rideDone = true; this.paperDown(); this.all.cardsOn = false; u.uCardK.value = 0; u.uAltW.value.set(1, 1, 0, 0); this.other('sitlook');
  },

  // ---------------------------------------------------------------- 4. the ring, the lever, the dark
  // A reply. While the three dots move across your screen, three lamps on the
  // unpowered desks take turns. They stay where they are if you look away.
  writingBack() {
    const p=G.phone, e=G.player.eye, d=G.player.dir, idle=!p.q.length;
    p.text('You\u2019re absolutely right!');
    if(!idle)return;
    p.show=3.14;p.typing=2.97;p.dot=8;p.draw();
    const arcs=this.packs[0].head.extra, r=arcs.R0+2*arcs.DEEP+.72;
    let score=-Infinity, lamps;
    for(let i=154;i<=182;i++){
      if(Math.abs(i-165)<=1)continue; // the one who's still working
      const pos=(j)=>vec(loc(j/5,-.305,72+arcs.RISE*2+.805,r-.56));
      const v=pos(i).sub(e), dist=v.length();
      const s=v.dot(d)/dist-.12*Math.abs(dist-3.6);
      if(s>score) {
        lamps=[pos(i-1),pos(i),pos(i+1)];score=s;
      }
    }
    const right=V(1,0,0).applyQuaternion(G.player.q);
    if(lamps[0].dot(right)>lamps[2].dot(right))lamps.reverse();
    this.reply={row:p.q[0],lamps};
  },
  dots() {
    const p=G.phone,l=this.light.u;
    if(p.q[0]!==this.reply.row||p.typing<=0) {
      this.reply=null;this.signLamp(0);return;
    }
    const lamp=this.reply.lamps[2-p.dot%3], t=(p.typing*3)%1;
    const k=smooth(0,.17,t)*(1-smooth(.83,1,t));
    l.uLP.value[1].set(lamp.x,lamp.y,lamp.z,.04);
    l.uLC.value[1].set(.38*k,.53*k,.72*k);
  },
  async ring(a) {
    const p = G.player, k = this.keeper, up = () => p.room === this && p.p.y > 71.4 && !this.riding, lv = this.armAt.at; await a.until(up); await a.until(() => this.r > RI - .2 && up()); this.time('night'); G.snd.unloop('esc', 2); G.phone.hint('top floor. follow the rail round', 'what does the notice say', 'they\u2019d all have to stop', 'there was a lever by the escalator');
    // the lever
    const L = V(lv[0], 73.25, lv[2]); let open = false, pulled = false; const t1 = this.thing(L, .34, 'open', () => { t1.off = true; open = true; G.snd.play('latch', { at: L, gain: .6 }); this.play(async (b) => { await tween(b, .5, (q) => this.glassDoor(q)); t2.off = false; }); if (!this.passed.lever) { this.passed.lever = true; const w = vec(loc(31, .4, 73.4, RI + 2.6)); G.snd.say('off_lever', { at: w }); } }, { reach: 3.9 }); const t2 = this.thing(L, .34, 'pull', () => { t2.off = true; pulled = true; }, { reach: 3.9 }); t2.off = true;
    // The back of the landing is a perfectly good hotel.
    const activate=()=>this.hotel?.invite();
    if (this.hotel) activate(); else this.play(async b=>{await b.until(()=>this.hotel); activate();});
    this.play(async (b) => { const d = this.doors.top, f = V(0, 1, 0).applyMatrix4(d.frame); await b.until(() => pulled || (up() && p.p.distanceTo(f) < 4.2)); if (pulled) return; await k.say('off_door'); await b.wait(.5); if (pulled) return; await k.say('off_door2'); if (!pulled) G.phone.text('it\u2019s shut till they\u2019re all finished', 'did i see a lever back there. by the escalator'); });
    await a.until(() => pulled); this.hotel?.hush(); this.dark = true; this.tune?.to?.(0, .3); G.phone.hint('are you all right in there'); G.snd.play('lever', { at: L, gain: 1 }); await tween(a, .38, (q) => this.lever(q * q)); G.snd.play('clack', { gain: .9, at: L }); await a.wait(.12); const e = p.eye; this.all.off(1, e.x, e.y, e.z, 31, .10); for (const c of this.casts) if (c !== this.solo) c.crowd.u.uOffC.value.copy(c.crowd.u.uOffC.value); G.snd.play('off', { gain: .9, bus: 'amb' }); const r0 = this.rainNow; this.play(async (b) => { await tween(b, 4.4, (q) => { this.rain(Math.max(.0001, r0 * (1 - q)), .2); this.fall = 1 - q; this.light.u.uEnvK.value = 1 - .95 * Math.min(1, q * 2.2); }); G.snd.unloop('rain', .5); }); this.spiral.still = true; G.snd.unloop('hum', 4); this.shadeStill = false;
    // his lamp goes out last
    await a.wait(4.8); G.snd.play('relay', { gain: .4, at: V(0, 74, 0), ref: 10 }); this.glassU.uLit.value = this.litU.value = .02; this.lone.hide(false); this.lone.play('type1').look(null); this.lone.mood('plain', 0); const LP = this.lone.head(); const typing = G.snd.loop('one', 'typing1', { gain: .0, at: LP, ref: 1.3 }); await a.wait(1.4); G.snd.play('click', { gain: .5, bus: 'ui' }); this.torch = 1;
    await a.wait(1.6); G.phone.clear(); G.phone.busy = true; G.phone.me('they\u2019ve all stopped'); await a.wait(1.8); G.phone.me('there\u2019s nobody in here, ed. no people. it\u2019s just them, all the way up'); G.phone.typing = 0; await a.wait(2.08); this.writingBack(); await a.wait(7.52); G.phone.text('sorry. autocorrect', 'get to the top floor kid. i\u2019m right here'); G.phone.busy = false; G.phone.hint('the door should be open now. keep walking', 'top floor. round to the end'); this.notice.group.visible = false; this.notice2.visible = true; this.play(async (b) => { await tween(b, 1.1, (q) => this.signLamp(q)); }); this.play(async (b) => { await b.until(() => this.topdoor); this.topdoor.open(this.dark ? .55 : 1); }); G.snd.play('latch', { gain: .7, at: vec(loc(37, AX(RB), 73, RB)), ref: 5 });
    // one of them is still at it
    const one = this.lone; G.snd.loop('one', 'typing1', { gain: .9, at: LP, ref: 1.6 }); await a.until(() => p.eye.distanceTo(LP) < 9); one.voiceP = one.say('off_primes', { clip: null }); await a.until(() => p.eye.distanceTo(LP) < 3.4); one.voice?.end?.(); G.snd.unloop('one', .1); one.play('sitlook').look('you'); one.mood('wide', 1.4); await a.wait(1.1); await one.say('off_not1', { clip: null }); await a.wait(.7); await one.say('off_not2', { clip: null }); await a.wait(.5); await one.say('off_not3', { clip: null }); await a.wait(.4); one.look(() => vec(loc(37, AX(RB), 74.4, RB))); await a.wait(.9);
    this.all.off(1, LP.x, LP.y, LP.z, 3.2, .35, -1); G.snd.say('off_wake', { at: LP }); G.snd.play('peep', { gain: .5, at: LP }); await a.wait(1.5); G.snd.play('turning', { gain: .4, bus: 'amb' }); const o = this.offU, t0 = G.time; this.spiral.still = false; await tween(a, 7, (q) => { o.uOffW.value.x = 3.2 + 26 * q * q; this.rain(.0001 + .5 * q * q, .2); this.fall = q; this.light.u.uEnvK.value = .05 + .95 * smooth(.05, .45, q); this.torch = 1 - smooth(.5, 1, q); this.glassU.uLit.value = this.litU.value = Math.max(.02, smooth(.55, .7, q)); }); this.torch = 0; this.dark = false; this.play(async (b) => { await tween(b, 1.5, (q) => this.signLamp(1 - q)); }); o.uOffW.value.set(1, 1, 0, 0); one.play('type1').look(null); if (this.here()) this.topdoor?.open(); k.look('you');
  },

  // ---------------------------------------------------------------- 5. out to the lantern
  async walkOut(a) {
    const p = G.player, e = p.eye; this.rain(.45, 1.4); G.snd.loop('hum', 'air', { gain: .10 }); this.other('sitlook'); this.way_out.off = false; G.phone.hint('that\u2019s his door', 'go on kid. just talk to him'); await a.until(() => this.here() && this.r < RI - .4); G.phone.clock = '9:59'; G.phone.text('ten o\u2019clock. you\u2019re right on time', 'ask how it\u2019s going. write it down. come home'); await a.until(() => this.r < 34);
    this.watch = 1; this.all.u.uFaceK.value = .068; this.all.look(e.x, e.y, e.z); this.all.alt(1, e.x, e.y, e.z, 22, .8); G.snd.play('turning', { gain: .4, bus: 'amb' }); const r0 = this.rainNow; await tween(a, 4, (k) => { this.rain(Math.max(.0001, r0 * (1 - k)), .2); this.fall = 1 - .95 * k; }); await a.until(() => this.r < 10.6); await a.wait(.5); G.snd.play('latch', { gain: .6, at: V(Math.sin(this.doorA) * 7.4, 73, Math.cos(this.doorA) * 7.4) }); await a.until(() => this.landoor); this.landoor.open(); G.snd.play('door_open', { gain: .55, at: V(Math.sin(this.doorA) * 7.4, 73, Math.cos(this.doorA) * 7.4) });
  },
  scene_(dt) {
    if(this.on_==='bridge')this.relief.tick(dt);
    if(this.reply)this.dots();
    const p = G.player; if (this.watch && p.room === this) { const e = p.eye; this.all.look(e.x, e.y, e.z); } if (this.torch != null && this.torchNow !== this.torch) { this.torchNow = this.torch; } const l = this.light.u; if (this.torch > 0 && p.room === this) { const e = p.eye, d = p.dir; l.uLP.value[0].set(e.x + d.x * .35 - d.z * -.18, e.y - .22, e.z + d.z * .35 + d.x * -.18, .03); const k = 1.9 * this.torch * (1 + .02 * Math.sin(G.time * 13)); l.uLC.value[0].set(.92 * k, .96 * k, 1.05 * k); } else l.uLP.value[0].w = 0;
  },
};
