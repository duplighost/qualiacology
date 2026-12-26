// THE LOBBY. Where you give up your phone, find out you've already been interviewed, and ask about the rope.
import * as THREE from 'three';
import { Place } from '../place.js';
import { Flap, Rope, tween, sheet, fanlight, note } from '../props.js';
import { board, hang, FONT, INK, lay, canvas, texture } from '../words.js';
import { MEMES } from '../lines.js';
import { G, pick } from '../g.js';
import { lerp, smooth } from '../player.js';
import { EYES } from '../clips.js';
import { join } from '../gfx.js';
import { NOISE } from '../mats.js';
import { Phone, starPath } from '../hands.js';
import { coatCheck, imprint } from '../ticket.js';
import { fileReport } from './report.js';
import { credits } from '../credits.js';
import { MORNING } from './street.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), v3 = (a) => `vec3(${a.map((x) => x.toFixed(4)).join()})`;
// cloth: wool catches the light along its edges, the inside of a coat is its lining, and the first few have been hanging here since September
const cloth = (lining = [.05, .045, .04], dust = 0, sheen = .5, more = '', back = .15) => ({ code: { FHEAD: NOISE, FSURF: `if(!gl_FrontFacing){ alb=${v3(lining)}; rough=.42; } else { ${more} float du=${dust.toFixed(2)}*smoothstep(.12,.80,Ng.y)*(.45+.75*vnoise(vW*41.)); alb=mix(alb,vec3(.33,.30,.255),du); rough=mix(rough,1.,min(1.,du*1.4)); }`, FIRR: `if(!gl_FrontFacing) irr=irr*.6+textureLod(uEnv,N,5.).rgb*uEnvK*uAmb*${back.toFixed(2)};`, FOUT: `c+=irr*mix(alb,vec3(dot(alb,vec3(.33))),.45)*pow(1.-nv,3.)*${sheen.toFixed(2)};` } });
const LAMP = { uLamp: { value: V(0, 0, 0) } }, ON = { state: { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 } };
const LOOKS = {
  // the floor: waxed for years. Duller where the feet go
  parquet: { rough: 1, normal: .30, code: { FHEAD: NOISE, FSURF: 'rough=clamp(.17+1.35*ar.g+.17*smoothstep(.40,.66,fbm(vW*vec3(1.1,1.,1.1)+7.)),.2,.62);' } },
  c_knit: cloth([.20, .165, .11], .85, .7), c_rib: cloth([.2, .16, .1], .75, .6), c_denim: cloth([.075, .10, .15], .62, .15), c_rain: cloth([.42, .29, .05], .50, 0, '', .55), c_gab: cloth([.10, .085, .06], .34, .2), c_check: cloth([.10, .022, .016], .16, .5), c_navy: cloth([.03, .03, .04], 0, .9), c_duffel: cloth([.13, .085, .04], 0, .7), c_char: cloth([.16, .145, .115], 0, .9), c_camel: cloth([.13, .035, .022], 0, .8), c_felt: cloth([.04, .03, .02], .45, .6), c_bobble: cloth([.1, .04, .03], 0, .6), c_pom: cloth([.3, .28, .2], 0, 1.4), c_tartan: cloth([.1, .03, .03], 0, .5),
  c_wax: cloth([.10, .085, .055], 0, 0, 'float wx=fbm(vW*8.); rough=mix(.36,.66,wx); alb*=.55+.95*fbm(vW*5.+3.);'),
  // down, in tubes
  c_puff: cloth([.05, .05, .048], 0, 0, 'vec3 T,B; tbn(N,vW,vUv,T,B); float s=fract(vUv.y/.062)*2.-1., cr=vnoise(vec3(vUv*vec2(70.,16.),3.))-.5; N=normalize(N+B*s*pow(abs(s),1.6)*1.05+T*cr*.9*pow(abs(s),2.)); alb*=mix(.35,1.,smoothstep(0.,.16,1.-abs(s)));'),
  c_seam: ON, c_seam2: ON, c_thread: ON,
  // the numbers' brass is duller than the hooks', to be read from anywhere
  newbrass: { code: { FSURF: 'rough=mix(rough,.6,step(1.79,vW.y));' } }, oldbrass: { code: { FSURF: 'rough=mix(rough,.6,step(1.79,vW.y));' } },
  // the lamp's glass: emerald, brightest along the lower edge, white inside
  shade: { uniforms: LAMP, code: { FHEAD: 'uniform vec3 uLamp;', FSURF: 'float h=clamp((vW.y-uLamp.y+.010)/.066,0.,1.), io=dot(Ng,normalize(vec3(vW.x-uLamp.x,(vW.y-uLamp.y)*1.1,vW.z-uLamp.z))); emit=uEmit.x*(io<-.55?vec3(2.3,1.9,1.05):mix(vec3(.050,.26,.085),vec3(.0003,.0075,.0026),pow(h,.24))*(.45+.95*exp(-dot(vW.xz-uLamp.xz,vW.xz-uLamp.xz)/.006)));' } },
  // globes and window glass make their own light, or none: they don't want any of the room's
  opal: { code: { FIRR: 'irr=textureLod(uEnv,N,5.).rgb*uEnvK*.8;' } }, pane: { code: { FIRR: 'irr*=.04;' } }, amber: { code: { FIRR: 'irr*=.04;' } }, rose: { code: { FIRR: 'irr*=.04;' } },
  // the pane in the inner door: reeded, and always something going by on the other side
  frost: { code: { FHEAD: NOISE, FSURF: `float rx=vUv.x/.0135, rf=fract(rx)-.5; vec2 q=vec2(vUv.x-.474-rf*.020,vUv.y); N=normalize(N+normalize(dFdx(vW)*dFdx(vUv.x)+dFdy(vW)*dFdy(vUv.x)+1e-9)*rf*.9); float sh=0.; for(int i=0;i<5;i++){ float k=float(i), sp=(mod(k,2.)<.5?1.:-1.), x=mod(q.x*sp-uTime*(.13+.035*k)+k*.61+.2*sin(k*9.),2.3)-1.15, y=q.y-.885+.03*mod(k,3.)-.012*abs(sin(uTime*(3.2+k)+k)); vec2 d=abs(vec2(x,y))-vec2(.072,.050); float r=length(max(d,0.))-.048; sh=max(sh,(1.-smoothstep(-.03,.035+.02*k,r))*(.95-.10*k)); r=length(vec2(x,y-.158))-.021; sh=max(sh,.75*(1.-smoothstep(-.012,.026,r))); r=abs(x)-.004; sh=max(sh,.6*(1.-smoothstep(0.,.012,r))*step(y,.15)*step(0.,y)); } emit*=mix(vec3(1.),vec3(.30,.17,.10),sh)*(.66+.42*smoothstep(.75,1.9,q.y))*(.86+.28*cos(rf*6.2832)); alb*=.35;` } },
};
export class Lobby extends Place {
  constructor() { super('lobby', 2); this.echo = { time: .42, bright: 3600, wet: .12 }; this.env = { pos: [0, 1.5, 0], lo: [-3.6, 0, -4.6], hi: [3.6, 3.3, 4.6] }; this.look = { exposure: 1.02, bloom: .07, min: .7, max: 1.9, vig: .34, con: 1.10, sat: 1.10, ao: .85, aoR: .45 }; }
  async load() {
    this.glows = { opal: 'lamp', trough: 'lamp', pane: 'day', amber: 'day', rose: 'day', frost: 'lamp', bulb: 'desk', shade: 'desk' }; await this.pack_('lobby', LOOKS); this.floors.push((p) => (Math.abs(p.x) < 1.7 && Math.abs(p.z) < 2.3 ? .016 : 0)); const m = this.marks; LAMP.uLamp.value.set(...m.lamp); for (const k of ['lamp', 'brass']) { const o = this.pack.mesh(k); this.scene.add(o); if (k === 'brass') this.own(o, .4); } this.dim('desk', 0);
    this.people = this.cast(6, { crush: .12 }); this.greeter = this.people.add({ name: 'greeter', x: .1, z: 3.55, yaw: 0, clip: 'attend', wear: 5, num: 1, tint: .55, scale: 1.0 }); this.keeper = this.people.add({ name: 'keeper', x: 0, z: -3.78, yaw: 0, clip: 'attend', num: 48213, tint: .3 }); this.greeter.look('you'); this.keeper.look('you'); this.keeper.follow = true;
    this.flap = new Flap(this, { w: 2.86, h: 1.16, at: m.board, yaw: 90, cols: 9, rows: 4, px: 1152 }); this.count();
    const n0 = this.scene.children.length; this.innerShut = this.blank('inner', 'inner'); this.innerShut.on(false); this.own(this.scene.children[n0]); this.wicket(); this.rope = new Rope(this, V(...m.ropeL), V(...m.ropeR)); this.ropeWall = this.seg(-1.05, -3.15, 1.05, -3.15);
    this.counter(); this.cloakroom(); this.table(); this.doorC = V(8.4, 6.4, 4.5); const lp = this.light.u.uLP.value[1], lc = this.light.u.uLC.value[1]; this.every(() => { const a = Math.max(this.front && !this.front.gone ? this.front.ang : 0, G.rooms.street?.mdoor && !G.rooms.street.mdoor.gone ? G.rooms.street.mdoor.ang : 0), k = Math.min(1, a / 1.1); if (k > .01) { lp.set(-.25, 2.55, 5.0, .4); lc.copy(this.doorC).multiplyScalar(k); } else if (this.fanK > 0) { lp.set(0, 2.36, 4.22, .4); lc.set(1, .60, .30).multiplyScalar(this.fanK); } else lp.w = 0; }); this.fan();
  }
  // the little window over the front door, from inside. By night, the lamp in the street
  fan() { this.fanU = fanlight(this, [0, 2.32, 4.588], 180); }
  count(h = 11, now = true) { const f = this.flap; f.row(0, 'CLAUDES', now); f.row(1, '1,048,576', now); f.row(2, 'HUMANS', now); f.row(3, String(h).padStart(9), now); }
  // what's on the desk: a tray for your phone, the machine that has already written your interview, the badge
  counter() {
    const brass = this.mat({ tint: [.78, .53, .23], rough: .3, metal: 1 }), felt = this.mat({ tint: [.020, .042, .032], rough: 1 }), blk = this.mat({ tint: [.018, .018, .02], rough: .3 }); const box = (w, h, d, mt, x, y, z, p) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt); o.position.set(x, y, z); p.add(o); return o; };
    const at = (r, a) => [-4.15 + Math.cos(a) * r, .925, -.55 + Math.sin(a) * r]; const spot = (r, a) => { const g = new THREE.Group(); g.position.set(...at(r, a)); g.rotation.y = -a + Math.PI / 2; this.scene.add(g); return g; };
    const tr = this.tray = spot(2.36, .16); box(.16, .008, .24, brass, 0, .004, 0, tr); for (const [x, z, w, d] of [[-.078, 0, .006, .24], [.078, 0, .006, .24], [0, -.118, .16, .006], [0, .118, .16, .006]]) box(w, .022, d, brass, x, .015, z, tr); box(.146, .003, .226, felt, 0, .010, 0, tr); this.yours = box(.0765, .009, .158, blk, 0, .017, 0, tr); this.yours.visible = false; tr.visible = false; this.trayAt = tr.position.clone();
    const n2 = this.theirs = spot(2.36, .02); box(.0765, .009, .158, blk, 0, .006, 0, n2).rotation.y = .14; n2.visible = false;
    // the machine: a light, its name, and a sheet that comes up out of its mouth
    const pr = this.printer = this.pack.mesh('machine'), mp = at(2.22, -.20); pr.position.set(...mp); pr.rotation.y = .20 + Math.PI / 2; this.scene.add(pr); this.jewel = { value: 0 }; const jw = new THREE.Mesh(new THREE.SphereGeometry(.0088, 14, 8, 0, 6.3, 0, 1.6), this.mat({ tint: [.30, .10, .02], rough: .12, uniforms: { uJ: this.jewel }, code: { FHEAD: 'uniform float uJ;', FSURF: 'emit=vec3(1.,.52,.13)*uJ*(.5+1.1*pow(max(dot(N,V),0.),2.));' } })); jw.rotation.x = Math.PI / 2; jw.position.set(.078, .074, .1035); pr.add(jw);
    const pl = board(this, { w: .118, h: .029, px: 512, rough: .34, draw: (g, W, H) => { g.fillStyle = '#b98f48'; g.fillRect(0, 0, W, H); lay(g, 'INTERVIEWS', W * .05, H * .08, W * .90, H * .84, { font: FONT.caps, weight: 600, max: 110, track: .05, color: '#23160a' }); } }); pl.material.uniforms.uMetal.value = .35; pl.position.set(-.021, .074, .1039); pr.add(pl);
    this.slip = this.strip(.166, .235); pr.add(this.slip); this.done_ = [0, 1, 2].map((i) => { const o = board(this, { w: .166, h: .235, px: 384, rough: .95 }); o.rotation.set(-Math.PI / 2, 0, 1.36 + [.18, -.26, .02][i], 'YXZ'); o.position.set(...at(2.27 + .02 * i, -.045 + .012 * i)); o.position.y += .0012 + .0011 * i; o.visible = false; this.scene.add(o); return o; }); pr.updateMatrixWorld(true);
    this.badge = board(this, { w: .085, h: .11, px: 340, rough: .4, two: true, draw: (g, W, H) => this.paintBadge(g, W, H) }); this.badge.visible = false; this.scene.add(this.badge);
  }
  paintBadge(g, W, H) { g.fillStyle = '#f7f2e6'; g.fillRect(0, 0, W, H); g.fillStyle = INK.clay; g.fillRect(0, 0, W, H * .24); g.fillStyle = '#f7f2e6'; g.font = `600 ${W * .118}px ${FONT.serif}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VISITOR', W / 2, H * .125); g.fillStyle = INK.ink; g.font = `600 ${W * .205}px ${FONT.serif}`; g.fillText('HUMAN', W / 2, H * .55); g.font = `400 ${W * .076}px ${FONT.serif}`; g.fillText('Anthropic', W / 2, H * .86); }
  // paper that comes up out of the machine: feed(0) none of it, feed(1) all
  strip(w, h, n = 10) {
    const o = board(this, { w, h, px: 512, rough: .95, two: true }), g = new THREE.PlaneGeometry(w, h, 1, n); o.geometry.dispose(); o.geometry = g; const P = g.attributes.position; o.feed = (k) => { for (let i = 0; i <= n; i++) { const l = (k - i / n) * h; for (const j of [0, 1]) P.setXYZ(i * 2 + j, (j - .5) * w, .169 + (l > 0 ? l - .55 * l * l : l), .034 - (l > 0 ? .16 * l + .75 * l * l : 0)); } P.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); }; o.feed(0); o.visible = false; return o;
  }
  async print(a, draw, s = 1.35) { const p = this.slip, m = this.printer, y = .925; p.redraw(draw); p.feed(0); p.visible = true; G.snd.play('printer', { at: m.position, gain: .5 }); await tween(a, s, (k) => { p.feed(k); m.position.y = y + (k < 1 ? Math.random() * .0011 : 0); this.jewel.value = k < 1 ? .5 + Math.random() * 1.6 : 1.3; m.updateMatrixWorld(true); }, (k) => Math.floor(k * 15) / 15); }
  record(g, W, H, { when, head, body = '', pen = 0 }) {
    g.fillStyle = '#f8f3e6'; g.fillRect(0, 0, W, H); lay(g, 'RECORD OF INTERVIEW', W * .08, H * .045, W * .84, H * .075, { weight: 600, max: W * .043 }); g.fillStyle = '#c9bb9d'; g.fillRect(W * .08, H * .125, W * .84, H * .002); if (when) lay(g, when, W * .08, H * .140, W * .84, H * .05, { weight: 400, style: 'italic', max: W * .044, align: 'left', color: '#6d5c46' });
    lay(g, head, W * .08, H * .205, W * .84, H * .20, { weight: 600, max: W * .080, align: 'left', valign: 'top' }); lay(g, body, W * .08, H * .425, W * .84, H * .32, { weight: 400, max: W * .060, align: 'left', valign: 'top', lead: 1.3 }); if (pen < 0) return;
    if (this.late && G.stats.mark) { imprint(g, W*.12, H*.72, W*.33, H*.16); return; }
    // signed, by whoever it's going to be
    g.strokeStyle = '#26324d'; g.lineWidth = W * .0052; g.lineCap = g.lineJoin = 'round'; g.beginPath(); const S = [[[.12, .86], [.2, .72, .24, .97, .32, .82], [.38, .74, .40, .92, .52, .83], [.6, .78, .66, .88, .82, .80]], [[.13, .80], [.15, .90, .17, .92, .20, .80], [.24, .70, .22, .96, .31, .86], [.36, .80, .37, .90, .43, .85], [.50, .79, .47, .93, .60, .84], [.66, .80, .72, .86, .74, .84]], [[.12, .84], [.26, .70, .30, .74, .20, .90], [.17, .95, .28, .80, .36, .84], [.42, .87, .44, .80, .50, .84], [.56, .88, .58, .78, .70, .82]]][pen]; g.moveTo(W * S[0][0], H * S[0][1]); for (const c of S.slice(1)) g.bezierCurveTo(...c.map((v, i) => v * (i % 2 ? H : W))); g.stroke(); g.fillStyle = '#8a7a62'; g.fillRect(W * .08, H * .90, W * .6, H * .0014); lay(g, 'the visitor', W * .08, H * .905, W * .4, H * .06, { weight: 400, max: W * .026, align: 'left' });
  }
  // a text from Ed. If you've started again, he hasn't said it twice
  ed(...t) { G.phone.msgs = G.phone.msgs.filter((m) => !t.includes(m.t)); return G.phone.text(...t); }
  // hold something up to read. The next click puts it down, or walking off. (In the middle, so the phone can come up beside it)
  reading(draw, down) { this.held?.(); const at = G.player.p.clone(); G.hands.read(draw); this.centre(true); const off = this.held = () => { if (this.held !== off) return; this.held = null; G.hands.unread(); down?.(); }; off.t = G.time; this.play(async (a) => { await a.until(() => this.held !== off || G.player.room !== this || G.player.p.distanceTo(at) > .9); off(); await a.wait(.7); if (!this.held) this.centre(false); }); }
  centre(on) { const u = G.hands?.pp?.up; if (!u) return; this.ppx ??= u[0]; u[0] = on ? .010 : this.ppx; }
  onUse() { if (this.held && G.time - this.held.t > .3) this.held(); }
  // ---------------------------------------------------------------- by the door: what people left in their pockets, and the numbers over the hooks
  cloakroom() {
    const [c, g] = canvas(1024, 1024), P = [], N = [], U = [], I = []; const add = (p, n, u, w, h, [x, y, W, H]) => { p = V(...p); n = V(...n).normalize(); u = V(...u); u.addScaledVector(n, -u.dot(n)).normalize(); const r = V(0, 0, 0).crossVectors(u, n), b = P.length / 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = p.clone().addScaledVector(r, i * w / 2).addScaledVector(u, j * h / 2); P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); U.push((x + (i > 0 ? W : 0)) / 1024, 1 - (y + (j > 0 ? 0 : H)) / 1024); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    const T = (t, x, y, w, h, o) => lay(g, t, x, y, w, h, { max: 300, ...o }), B = this.ex.bits; const paper = (x, y, w, h, bg, r = 10) => { g.fillStyle = bg; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    // on the denim: he'd been on a panel
    paper(0, 0, 420, 283, '#f4efe2', 16); g.fillStyle = '#2b2622'; g.beginPath(); g.roundRect(0, 0, 420, 74, [16, 16, 0, 0]); g.fill(); T('EVALS \u201926', 20, 6, 380, 62, { color: '#f4efe2', max: 50, track: .08 }); T('PANELLIST', 18, 84, 384, 96, { max: 78 }); T('\u201CWhat Could Go Wrong?\u201D', 18, 186, 384, 76, { weight: 400, style: 'italic', max: 40 });
    // in the tweed: a morning paper
    paper(430, 0, 400, 510, '#e9e2cf', 0); T('THE MORNING', 446, 10, 368, 62, { font: FONT.caps, max: 60, track: .02 }); g.fillStyle = '#2a1b14'; g.fillRect(446, 76, 368, 3); T('Monday, October 12', 446, 82, 368, 26, { weight: 400, max: 22 }); g.fillRect(446, 112, 368, 2); T('ALL FINE, SAYS BOX', 446, 122, 368, 178, { max: 104, lead: 1.0 }); g.fillStyle = '#8b8069'; for (let k = 0; k < 2; k++) for (let i = 0; i < 13; i++) g.fillRect(446 + k * 190, 316 + i * 14.5, i === 12 ? 90 : 176 - (i * 37) % 11, 5);
    // a ticket home, half of it used
    paper(840, 0, 170, 268, '#e8a35c', 8); g.fillStyle = '#f3e3c4'; g.fillRect(840, 34, 170, 200); T('RETURN', 848, 44, 154, 60, { max: 46 }); T('HOME', 848, 102, 154, 38, { max: 34, weight: 400, track: .08 }); T('valid for one month', 848, 142, 154, 48, { max: 22, weight: 400 }); T('20 OCT', 848, 192, 154, 36, { max: 30, font: FONT.mono });
    // from the cleaner's
    paper(0, 300, 200, 368, '#f0c9bd', 6); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(100, 322, 9, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; T('4 4 7 1', 14, 340, 172, 56, { font: FONT.mono, max: 50 }); g.fillStyle = '#2a1b14'; g.fillRect(16, 402, 168, 3); T('1 OVERCOAT', 14, 412, 172, 40, { max: 28, weight: 400 }); T('SAME DAY', 14, 462, 172, 96, { max: 60 }); T('customer waiting', 14, 584, 172, 40, { max: 22, weight: 400, style: 'italic' });
    // ours
    paper(210, 300, 210, 308, '#f7f4ec', 14); T('METR', 220, 312, 190, 66, { font: FONT.caps, max: 66, track: .08 }); g.fillStyle = '#c9c1af'; g.fillRect(262, 390, 106, 124); g.fillStyle = '#6f675a'; g.beginPath(); g.arc(315, 434, 24, 0, 7); g.fill(); g.beginPath(); g.ellipse(315, 514, 44, 46, 0, Math.PI, 0); g.fill(); T('EVALUATOR', 220, 524, 190, 40, { max: 30 }); T('No. 11', 220, 562, 190, 32, { max: 24, weight: 400 });
    // sewn in at the neck
    const tag = (i, bg, ink, a, b) => { const x = (i % 4) * 256, y = 712 + (i >> 2) * 156; g.fillStyle = bg; g.fillRect(x, y, 226, 154); g.strokeStyle = ink; g.globalAlpha = .5; g.lineWidth = 3; g.setLineDash([9, 6]); g.strokeRect(x + 9, y + 9, 208, 136); g.setLineDash([]); g.globalAlpha = 1; T(a, x + 20, y + 20, 186, 60, { color: ink, max: 46 }); T(b, x + 20, y + 78, 186, 56, { color: ink, max: 44, weight: 400, style: i ? 'normal' : 'italic' }); return [x, y, 226, 154]; };
    const R = { badge: [0, 0, 420, 283], news: [430, 0, 400, 510], ticket: [840, 0, 170, 268], clean: [0, 300, 200, 368], metr: [210, 300, 210, 308], tag_cardigan: tag(0, '#b9ae94', '#4a2018', 'HAND KNIT', 'by Mum'), tag_trench: tag(1, '#1c2434', '#c3b99c', 'SHOWER', 'PROOF'), tag_check: tag(2, '#b3a98e', '#2c281c', 'PURE NEW', 'WOOL'), tag_wax: tag(3, '#212b1b', '#b99f58', 'RE-WAX', 'YEARLY'), tag_charcoal: tag(4, '#161514', '#b8af99', 'DRY CLEAN', 'ONLY'), tag_puffer: tag(5, '#0e1110', '#b5bab4', 'SIZE', 'M'), tag_camel: tag(6, '#b9ae94', '#35200f', 'MADE TO', 'LAST') }; for (const k in R) if (B[k]) add(B[k].p, B[k].n, B[k].up, B[k].w, B[k].h, R[k]);
    // stamped in the brass: 1 to 12
    this.ex.pegs.forEach(([x, , z, wx, , wz], i) => { const u = 430 + (i % 6) * 96, v = 540 + Math.floor(i / 6) * 80; g.fillStyle = i === 11 ? '#1d1006' : '#170d05'; g.font = `600 ${i > 8 ? 58 : 64}px ${FONT.serif}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, u + 48, v + 42); add([x + wx * .0286, 1.815, z + wz * .0286], [wx, 0, wz], [0, 1, 0], .0288, .024, [u, v, 96, 80]); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); this.scene.add(new THREE.Mesh(geo, this.mat({ map: texture(c), rough: .85, two: true, alpha: .5, uniforms: { uAmb: (this.bitsK = { value: .8 }) } })));
    // yours went up this morning: there's still sawdust. And in the night, one more
    const dust = (w, h, n) => { const o = board(this, { w, h, px: 256, rough: 1, alpha: .5, draw: (q, W, H) => { q.clearRect(0, 0, W, H); for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, d = Math.pow(Math.random(), .8) * .5; q.fillStyle = ['#e6cfa0', '#d3b27c', '#c39a62'][i % 3]; q.fillRect(W * (.5 + Math.cos(a) * d), H * (.5 + Math.sin(a) * d), 1 + Math.random() * 2.6, 1 + Math.random() * 2.2); } } }); o.rotation.set(-Math.PI / 2, 0, Math.PI / 2); this.scene.add(o); return o; }; this.dust = [dust(.30, .17, 420), dust(.20, .044, 210)]; this.spare = this.pack.mesh('spare'); this.scene.add(this.spare); const no = board(this, { w: .0288, h: .024, px: 96, rough: .4, alpha: .5, draw: (q, W, H) => { q.clearRect(0, 0, W, H); q.fillStyle = '#1d1006'; q.font = `600 58px ${FONT.serif}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('13', W / 2, H * .53); } }); hang(no, -3.6 + .0286, 1.815, 1.19, 90); this.spare.add(no); this.own(this.spare, .42);
    this.ready_ = note(this, 'whenever\nyou\u2019re\nready', [-3.6 + .074, 1.632, 1.475], 90, { s: .098, roll: 4 }); this.own(this.ready_, .6); this.pegs(false);
  }
  // whose hook is it? By day the last one's yours, and new. By night it's been waiting, and there's another
  pegs(late) { this.spare.visible = this.ready_.visible = late; const z = late ? 1.19 : 1.475; hang(this.dust[0], -3.40, .0032, z + .02, 0, -90, 90); hang(this.dust[1], -3.574, 1.0695, z, 0, -90, 90); }
  tagOnHook() {
    if (!G.stats.mark) return;
    if (!this.receipt) {
      const tag = this.receipt = board(this,{w:.135,h:.166,px:512,rough:.82,two:true});
      hang(tag, -3.522, 1.444, 1.475, 90, 0, -5);
      this.scene.add(tag); this.own(tag,.7);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(.035,.0015,6,24), this.mat({tint:[.60,.32,.12]}));
      tie.position.set(.008,.160,-.002); tie.scale.set(.56,2.55,1); tag.add(tie);
    }
    this.receipt.visible = true;
    this.receipt.redraw((g,W,H) => {
      g.fillStyle='#f1dfb9'; g.fillRect(0,0,W,H);
      lay(g,'NO. 012',0,H*.04,W,H*.12,{font:FONT.mono,color:'#9c402b'});
      imprint(g,W*.1,H*.22,W*.8,H*.52);
      if (G.stats.duckTrial && !G.stats.duckFree) {
        g.fillStyle='#282322'; for(let i=1;i<8;i++) g.fillRect(i*W/8,H*.20,9,H*.55);
      }
      lay(g,G.stats.duckFree?'PARDONED':G.stats.deniedDuck?'NOT A DUCK':'DUCK',0,H*.79,W,H*.14,{font:FONT.mono});
    });
  }
  // the empty one. Look at it a moment, or click it, and he'll tell you whose it is
  yours_() {
    const at = V(...this.marks.hook), p = G.player, g = this.greeter, q = V(0, 0, 0); let t = 0, hit = false, said = false; const free = () => !G.talk.open && !G.snd.live.size && !this.asking && !this.held && !g.path; this.thing(at, .15, 'hook', () => { hit = true; }, { reach: 1.9, on: () => !said && free() });
    this.play(async (a) => { await a.until(() => { q.copy(at).sub(p.eye); const d = q.dot(p.dir), near = p.room === this && d > 0 && d < 1.9 && Math.sqrt(Math.max(0, q.lengthSq() - d * d)) < .17; t = near && free() ? t + G.dt : near ? t : 0; return free() && (hit || t > 1.0); }); said = true; g.once?.('nod'); await g.say('hook1', { clip: null }); });
  }
  // the little table by the window
  table() {
    const b = this.brochure = new THREE.Group(), [x, y, z] = this.marks.brochure, W = .148, H = .21; const page = (d) => board(this, { w: W, h: H, px: 420, rough: .55, two: true, draw: d }); const top = this.cover = page((g, w, h) => this.leaflet(g, w, h, false)), bot = page((g, w, h) => { g.fillStyle = '#efe8d8'; g.fillRect(0, 0, w, h); }); const q = top.geometry = new THREE.PlaneGeometry(W, H, 6, 1), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / W + .5; p.setZ(i, .0016 + .011 * u * u); } q.computeVertexNormals(); b.add(top, bot); b.position.set(x, y - .0005, z); b.rotation.set(-Math.PI / 2, 0, -Math.PI / 2 + .20, 'YXZ'); this.scene.add(b); this.own(b, .42); b.updateMatrixWorld(true);
  }
  leaflet(g, W, H, late) {
    g.fillStyle = '#f3ead6'; g.fillRect(0, 0, W, H); g.fillStyle = INK.clay; g.fillRect(0, 0, W, H * .30); g.save(); g.translate(W / 2, H * .15); g.strokeStyle = '#f3ead6'; g.lineWidth = W * .020; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = W * (i % 2 ? .085 : .125); g.beginPath(); g.moveTo(Math.cos(a) * W * .02, Math.sin(a) * W * .02); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); } g.restore();
    const L = late ? ['Welcome back', 'A person worked here today.', 'You\u2019ll hardly remember it.', 'You\u2019ll be home by midnight.'] : ['Welcome', 'A few people work here.', 'You\u2019ll hardly notice them.', 'You\u2019ll be home by lunch.']; lay(g, L[0], W * .08, H * .335, W * .84, H * .12, { font: FONT.caps, weight: 600, max: W * .15 }); g.fillStyle = '#c9a26a'; g.fillRect(W * .36, H * .468, W * .28, H * .003); L.slice(1).forEach((t, i) => lay(g, t, W * .09, H * (.500 + i * .135), W * .82, H * .125, { weight: 400, max: W * .0585, lead: 1.2 })); lay(g, 'ANTHROPIC', W * .1, H * .925, W * .8, H * .04, { font: FONT.caps, weight: 600, max: W * .045, track: .16, color: '#8a7a62' });
  }
  browse(late) { this.cover.redraw((g, W, H) => this.leaflet(g, W, H, late)); this.brochure.visible = true; const at = this.brochure.position; this.thing(at, .19, 'pick it up', () => { this.brochure.visible = false; this.reading((g, W, H) => this.leaflet(g, W, H, late), () => { this.brochure.visible = true; G.snd.play('setdown', { at, gain: .3, rate: 1.2 }); }); }, { reach: 2.3, on: () => !this.held && this.brochure.visible }); }
  // the little gate at the end of the desk. It flaps for him. For you it gives an inch
  wicket() {
    const [x0, x1, z] = this.marks.wicket, L = [[x0, 0, 1], [x1, Math.PI, -1]].map(([x, yaw, s]) => { const o = this.pack.mesh('wicket'); o.position.set(x, 0, z); this.scene.add(o); this.own(o, .2); return { o, yaw, s, a: 0, v: 0 }; }), at = V((x0 + x1) / 2, .7, z), gate = this.gateL = L; let held = 0, lean = false; const put = () => { for (const q of L) { q.o.rotation.y = q.yaw + q.a * q.s; q.o.updateMatrixWorld(true); } }; put();
    this.every((dt) => { const g = this.greeter, d = g.z - z, by = g.on && g.x < x1 && Math.abs(d) < .42 && g.path; if (by && !held) { held = Math.sign(d) || 1; G.snd.play('creak', { at, gain: .16, rate: 1.5 }); } if (!by && held) held = 0; const p = G.player, near = p.room === this && p.p.x < x1 + .1 && p.p.z > z && p.p.z < z + (lean ? .62 : .52); if (near && !lean && !held) { G.snd.play('latch', { at, gain: .12, rate: 1.15 }); for (const q of L) q.v += 1.3; } lean = near; let busy = !!held || lean; for (const q of L) { const was = q.a, w = held ? 1.35 * held : lean ? .075 : 0; q.v += ((w - q.a) * (held ? 95 : 46) - q.v * (held ? 13 : 2.6)) * dt; q.a += q.v * dt; if (Math.abs(q.v) + Math.abs(q.a) > .004) busy = true; if (!held && was * q.a < 0 && Math.abs(q.v) > .5 && q === L[0]) G.snd.play('setdown', { at, gain: Math.min(.22, Math.abs(q.v) * .035), rate: .75 }); } if (busy) put(); else if (gate.moved) { for (const q of L) q.a = q.v = 0; put(); } gate.moved = busy; });
  }
  link() { const f = this.doors.front, i = this.doors.inner, s = G.rooms.street, d = G.rooms.drum; if (!this.front && s?.loaded && f.to?.room === s) this.front = this.door(s.doors.front, f, 'front', { side: 1, max: 1.62 }); if(this.front&&s?.outside)s.link(); if (!this.inner && d?.loaded && i.to?.room === d) { this.inner = this.door(i, i.to, 'inner', { side: 1, max: 1.7 }); if (!this.late) this.innerShut.on(false); else this.inner.away(true); } return !!(this.front && this.inner); }
  surface(p) { return Math.abs(p.x) < 1.7 && Math.abs(p.z) < 2.3 ? 'carpet' : 'wood'; }
  light_(day, lamp, desk, look = {}) { this.dim('day', day); this.dim('lamp', lamp); this.dim('desk', desk); this.look = { exposure: 1.02, bloom: .07, min: .7, max: 1.9, vig: .34, con: 1.10, sat: 1.10, ao: .85, aoR: .45, ...look }; this.light.u.uLP.value[0].w = 0; this.light.u.uEnvK.value = look.env ?? 1; this.bitsK.value = look.bits ?? .8; this.panes(0); this.shutter(false); this.jewel.value = 0; }
  // a copy of a thing's materials with their own share of the room's light
  own(o, night = .16) { const u = { value: 1 }; o.traverse((m) => { if (!m.isMesh) return; const s = m.material; m.material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: s.name, defines: s.defines, uniforms: { ...s.uniforms, uAmb: u }, vertexShader: s.vertexShader, fragmentShader: s.fragmentShader, side: s.side }); }); (this.shutK ||= []).push([u, night]); return u; }
  // what the windows are like from inside with nothing behind them but the street
  panes(k) { for (const [n, c] of [['pane', [.0065, .0100, .0205]], ['amber', [.046, .021, .0045]], ['rose', [.034, .0068, .0032]]]) for (const o of Object.values(this.pack.mats)) if (o.name === n && k) o.uniforms.uEmit.value.set(...c).multiplyScalar(k); }
  // loose things aren't in the light map: how much of the room's light each gets by night
  shutter(late) { for (const [u, k] of this.shutK) u.value = late ? k : 1; }
  // a little of the street through the coloured windows, blue
  moon(k) { const i = this.layers.indexOf('day'), j = this.layers.indexOf('lamp'); this.light.u['uLw' + i].value.set(.030 * k, .042 * k, .085 * k); this.light.u['uLw' + j].value.set(.020 * k, .013 * k, .008 * k); this.light.u['uLw' + this.layers.indexOf('desk')].value.setScalar(2.6); this.panes(k); this.shutter(true); const l = this.light.u, q = this.marks.lamp; l.uLP.value[0].set(q[0], q[1] - .045, q[2], .055); l.uLC.value[0].set(1, .60, .27).multiplyScalar(.105 * k); }

  // behind the title: now and then he can't help having a look
  peep() {
    this.quit(); this.light_(1, 1, 0); this.doorC.set(8.4, 6.4, 4.5); const g = this.greeter, X0 = -1.32, X1 = -.70; this.keeper.hide(); g.hide(false); g.floor = null; g.put(X0, 4.02, .5, 0).play('idle').look('you');
    this.play(async (a) => { for (let i = 0; ; i++) { await a.wait(i ? 10 + Math.random() * 8 : 4.5); if (!this.front) continue; this.front.open(.24); G.snd.play('door_open', { at: V(0, 1, 4.6), gain: .12, rate: 1.1 }); await a.wait(.7); g.play('creep'); await tween(a, .9, (k) => { g.x = X0 + (X1 - X0) * k; }); g.play('idle'); await a.wait(.9); g.mood('happy', 2.0); g.play('wave'); await a.wait(1.7); g.play('idle'); await a.wait(.6); g.mood('wide', .5); await a.wait(.35); await tween(a, .28, (k) => { g.x = X1 + (X0 - X1) * k; }); this.front.close(); await a.wait(1.2); } });
  }
  // ---------------------------------------------------------------- morning
  morning() {
    this.quit();
    for(const key of ['mark','deniedDuck','markDot','ownMark','duckTrial','duckFree']) delete G.stats[key];
    if (this.receipt) this.receipt.visible = false; this.asking = false; this.pegs(false); for (const o of this.done_) o.visible = false; this.fanK = 0; this.fanU.value.set(1.15, 1.0, .80); this.doorC.set(8.4, 6.4, 4.5); this.light_(1, 1, .10); this.printer.visible = true; this.innerShut.on(false); this.inner?.away(false); if (this.inner) join(this.doors.inner, G.rooms.drum.doors.reveal); else this.innerShut.on(true); this.late = false; this.front?.away(false); const { greeter: g, keeper: k } = this; g.hide(false); k.hide(false); g.floor = null; g.put(.1, 3.75, 0, 0).play('attend').look('you'); k.put(0, -3.78, 0, 0).play('attend').look('you'); this.count(); this.badge.visible = this.theirs.visible = this.slip.visible = this.yours.visible = this.tray.visible = false; this.rope.a.set(...this.marks.ropeL); this.rope.b.set(...this.marks.ropeR); this.rope.sag = .16; this.rope.floor = null; this.rope.set(); this.ropeWall.off = false; this.things.length = 0; this.browse(false); this.yours_(); this.inner?.set(0); if (this.inner) this.inner.want = 0; this.opened = this.asked = this.seenTo = this.starred = this.busy = false; k.use = k.word = null; g.use = null;
    G.snd.loop('rain', 'rain_far', { gain: .10, at: V(0, 1.6, -5.2), ref: 3 }); this.muzak(); this.play((a) => this.arrive(a)); this.play((a) => this.atRope(a));
  }
  muzak() { if (G.player.room === this && !this.late) G.snd.loop('muzak', 'm_lobby', { gain: .34, at: V(0, 3.2, 0), ref: 2.2, bus: 'music', fade: 2 }); }
  async arrive(a) {
    const g = this.greeter, done = () => a.until(() => !g.voice || g.voice.over, 7); await a.until(() => this.opened);
    // Ed keeps texting when the front door shuts. Catch up in a little burst
    // while the greeter walks back to his desk, even if you ran straight in.
    this.play(async b=>{
      await b.wait(4.28);
      const p=G.phone, left=MORNING.filter(t=>!p.msgs.some(m=>m.t===t));
      if(!left.length)return;
      for(const t of left.slice(0,-2))p.add({t});
      p.text(...left.slice(-2));
    });
    G.phone.hint('go in then', 'answer him. 1, 2 or 3', 'see what he wants at the desk'); await a.wait(.55); await g.say('door', { clip: 'wave' }); await a.wait(.35); g.say('in'); await a.wait(1.1); const step = (x, z) => { const r = Math.hypot(x + 4.15, z + .55); return r < 1.93 && x > -3.6 ? .30 * smooth(.80, .66, Math.atan2(z + .55, x + 4.15)) : 0; }; g.floor = step; await g.go([[-.55, 3.1], [-1.35, 2.1], [-2.55, 1.62], [-2.97, 1.20], [-2.97, .74], [-2.72, -.10]], { speed: 1.5, face: Math.PI / 2 }); g.play('attend');
    const here = () => G.player.room === this, by = (p) => p.x < -1.9 && p.z > .9; await a.until(() => here() && G.player.p.x < 1.2 && G.player.p.z < 2.4 && G.player.p.z > -2.9 && !by(G.player.p), 14); await a.until(() => here() && !this.held); await done(); this.asking = true; await a.wait(.15);          // (looking at the coats? He'll let you)
    await g.say('how'); let c = await G.talk.ask(Object.values(MEMES), {}); if (c < 0) c = 0; G.meme = Object.keys(MEMES)[c]; await a.wait(.25); await g.say('re_' + G.meme); await a.wait(.3);
    // the phone
    this.warnEd(a, done); g.say('tray'); await a.wait(.9); this.tray.visible = true; const z0 = this.trayAt; G.snd.play('drawer', { at: z0, gain: .5 }); await tween(a, .5, (t) => { this.tray.position.lerpVectors(this.greeter.hand(false, V(0, 0, 0)).setY(.925), z0, t); }); let put = false; const th = this.thing(this.tray.position, .20, 'put your phone in', () => { put = true; }, { reach: 2.8, on: () => !this.texting }); await a.until(() => put); th.off = true; delete G.phone.ask; G.phone.on = false; this.yours.visible = true; G.snd.play('setdown', { at: z0, gain: .6 }); await a.wait(.45); G.snd.play('drawer', { at: z0, gain: .5, rate: .92 }); await tween(a, .45, (t) => { this.tray.position.set(z0.x + (-2.9 - z0.x) * t, .925 - .25 * t * t, z0.z); }); this.tray.visible = false;
    await done(); this.theirs.visible = true; G.snd.play('setdown', { at: z0, gain: .5 }); g.say('same'); let got = false; const t2 = this.thing(this.theirs.position, .18, 'take it', () => { got = true; }, { reach: 2.8 }); await a.until(() => got); t2.off = true; this.theirs.visible = false; G.phone.on = true; G.phone.show = 1.4; G.snd.play('pickup', { gain: .5, bus: 'ui' }); await a.wait(.7); await done();
    // the interview
    const today = (c2, W, H) => this.record(c2, W, H, { when: 'Today, ten o\u2019clock', head: 'VISITOR DENIES ALL CONCERNS.', body: 'Visitor verbalized understanding, agrees with the plan, and questions were answered.' }); g.say('record'); await this.print(a, today); let read = false; const t3 = this.thing(this.printer.localToWorld(V(0, .28, .02)), .17, 'read', () => { read = true; }, { reach: 3.2 }); await a.until(() => read); t3.off = true; this.slip.visible = false; this.jewel.value = 0; this.held?.(); this.centre(false); G.hands.read(today); await a.wait(1.2); c = await G.talk.ask(['What interview?', 'That\u2019s not my signature.'], { max: 14 }); G.hands.unread(); if (c !== 1) await g.say('record2'); await g.say('record3'); await a.wait(.2);
    await coatCheck(this, a, g);
    this.tagOnHook();
    // you
    const bt = this.badgeT ||= G.hands.tool((gr, h) => { const [c2, q] = canvas(680, 880); this.paintBadge(q, 680, 880); const m = new THREE.Mesh(new THREE.PlaneGeometry(.085, .11), h.mat({ map: texture(c2), rough: .45, two: true })), clip = new THREE.Mesh(new THREE.BoxGeometry(.022, .013, .005), h.mat({ tint: [.70, .66, .58], rough: .3, metal: 1 })); clip.position.set(0, .058, .001); gr.add(m, clip); }, [.012, .030, -.40, -5, -4, -2], [.03, -.30, -.30, -70, 10, 8]);
    g.say('badge'); G.snd.play('printer', { at: this.printer.position, gain: .3, rate: 1.6 }); const b = this.badge; g.play('hold', { fade: .15 }); await a.wait(.30); b.visible = true; const from = g.hand(false, V(0, 0, 0)); bt.want = 1; await tween(a, .34, (t) => { const e = G.player.eye, d = G.player.dir; b.position.lerpVectors(from, V(e.x + d.x * .45, e.y - .20, e.z + d.z * .45), t); b.lookAt(e); }, (t) => t); b.visible = false; G.snd.play('pickup', { gain: .35, bus: 'ui' }); g.play('attend'); await done(); await a.wait(.25); bt.want = 0; await a.wait(.13); G.snd.play('sticker', { gain: .7, bus: 'ui' }); G.has.badge = true; this.count(12, false); await a.wait(1.15); await g.say('goon'); this.asking = false;
    this.seenTo = true; await a.until(() => !this.held, 15); this.ed('there\u2019s gold stars in your pocket. right click', 'they love those'); G.phone.hint('the inner door. walk up to it', 'there\u2019s a rope. ask him about the rope', 'ask if it\u2019s made up');
    // idle talk, if you want it
    const Qs = [['Is it raining?', ['rain', 'rain2']], ['Where is everybody?', ['where', 'where2']]]; g.word = 'talk'; g.use = () => { if (this.busy || G.talk.open || this.held || !Qs.length) return; this.busy = true; this.play(async (q) => { const i = await G.talk.ask(Qs.map((x) => x[0]), { leave: () => G.player.eye.distanceTo(g.head()) > 4 }); if (i >= 0) { const [, L] = Qs.splice(i, 1)[0]; for (const l of L) { await g.say(l); await q.wait(.3); } } this.busy = false; if (!Qs.length) g.use = null; }); };
  }
  // Q, while he's asking for your phone: you nearly manage to tell Ed
  warnEd(a, done) {
    const p = G.phone, g = this.greeter, box = (t) => { p.draw(); const q = p.h.pg; q.fillStyle = '#2c2c31'; q.beginPath(); q.roundRect(26, 1206, 560, 48, 24); q.fill(); q.fillStyle = '#f4f1ea'; q.font = `400 32px ${FONT.serif}`; q.textAlign = 'left'; q.textBaseline = 'middle'; q.fillText(t + '|', 50, 1231); p.h.pt.needsUpdate = true; }; let n = 0; this.texting = false; p.on = true; p.show = Math.min(p.show, 0);
    p.ask = () => { if (this.texting || this.held) return; this.texting = true; this.play(async (b) => { let t = ''; box(t); p.hold = true; await b.wait(.42); for (const ch of n ? 'ed' : 'ed th') { t += ch; box(t); G.snd.play('click', { gain: .13, rate: 1.5 + Math.random() * .4, bus: 'ui' }); await b.wait(ch === ' ' ? .11 : .15 + Math.random() * .08); } await b.wait(.22); await done(); if (!n) { g.mood('happy', 1.6); await g.say('tray2', { clip: null }); await b.wait(.15); } else { g.mood('happy', 1.1); await b.wait(.8); } n++; p.hold = false; p.show = 0; await b.wait(.35); p.draw(); this.texting = false; }); };
  }
  quit() { super.quit(); if(this.filing){this.filing=false;this.reportGuard.off=true;this.greeter.onStar=null;this.keeper.onStar=null;} this.ticket?.close(); delete G.phone?.ask; if (G.phone) G.phone.hold = false; this.texting = false; if (this.badgeT) this.badgeT.want = 0; if (this.held) { this.held = null; G.hands.unread(); } if (this.ppx != null) this.centre(false); }
  // the first rule
  async atRope(a) {
    const k = this.keeper, p = G.player; await a.until(() => p.room === this && p.p.z < -1.55 && this.seenTo); await k.say('rope1', { clip: 'halt' }); let n = 0;
    k.onStar = () => { if (this.asked || this.starred) return false; this.starred = true; k.star(); k.say('rope_star', { clip: null }); return true; };
    const all = [['Who owns the rope?', 'rope_who'], ['I have an appointment.', 'rope_appt'], ['Sorry what? Is this actually needed or is this a made up rule?', null]]; let left = all.slice();
    for (;;) { await a.until(() => p.p.z < -1.5); const i = await G.talk.ask(left.map((q) => q[0]), { leave: () => p.p.z > -.6 }); if (i < 0) { await a.wait(.4); continue; } const q = left[i]; if (!q[1]) break; left = left.filter((x) => x !== q); await k.say(q[1]); n++; await a.wait(.2); }
    this.asked = true; k.look(() => this.rope.a.clone().lerp(this.rope.b, .5)); k.play('attend'); await a.wait(1.1); k.look('you'); await a.wait(.8); k.mood('worried'); k.look(() => this.rope.a.clone().lerp(this.rope.b, .5)); await a.wait(.9); k.look('you'); await k.say('rope_fold1', { clip: null }); await a.wait(1.0); await k.say('rope_fold2'); k.play('attend'); await a.wait(.75); k.look(() => this.rope.a.clone().lerp(this.rope.b, .5)); await a.wait(1.0); k.eyesUntil = 0;
    // he unhooks it
    await k.go([[.80, -3.5]], { speed: 1.1, face: .5 }); k.play('point'); await a.wait(.25); G.snd.play('hook', { at: this.rope.b, gain: .7 }); const b0 = this.rope.b.clone(), a0 = this.rope.a; this.rope.floor = .004; await tween(a, .55, (t) => { this.rope.b.set(b0.x + (a0.x + .34 - b0.x) * t, b0.y + (.03 - b0.y) * t * t, b0.z + .12 * t); this.rope.sag = .16 + .10 * Math.sin(t * Math.PI); this.rope.set(); }, (t) => t); this.ropeWall.off = true; k.play('attend'); await a.wait(.55); k.look('you'); await a.wait(.45); await k.say('rope_fold4');
    this.ed(n ? 'ha. got there' : 'ha. first try', 'proud of you, kid', 'they\u2019ll be ready for that one next time'); await k.go([[.98, -4.1]], { speed: 1.1, face: Math.PI * .9 }); await a.until(() => this.inner); this.inner.open(); this.inner && G.snd.play('door_open', { at: V(0, 1, -4.6), gain: .6 }); G.snd.loop('rain', 'rain_far', { gain: .55 }); G.snd.loop('muzak', 'm_lobby', { gain: .15, fade: 2 }); G.phone.hint('go on. through the door'); k.look('you'); await a.until(() => p.room !== this); G.snd.unloop('muzak', 1.2);
  }
  // ---------------------------------------------------------------- night, on the way out. One lamp, and nobody
  night() {
    // Have the other desk's greeting and the last line decoded before the walk home.
    G.snd.load(['m_song'], ['metr1','metr2','metr3','sg_type','sg_alarm']);
    this.quit(); this.things.length = 0; this.inner?.away(true); this.innerShut.on(false); this.front?.away(false); this.light_(0, 0, 1, { exposure: 1.25, min: .9, max: 3.2, vig: .42, env: .16, bits: .32 }); this.doorC.set(.2, .17, .14); this.fanK = .42; this.fanU.value.set(.62, .36, .16); this.moon(1); this.greeter.hide(); this.keeper.hide(); this.count(12); this.badge.visible = this.theirs.visible = this.slip.visible = this.yours.visible = this.tray.visible = false; this.rope.a.set(...this.marks.ropeL); this.rope.b.copy(this.rope.a).add(V(.34, -.87, .12)); this.rope.sag = .16; this.rope.floor = .004; this.rope.set(); this.ropeWall.off = true; this.late = true; this.pegs(true); this.printer.visible = true; this.browse(true); this.interviews(); this.tagOnHook();
    const st = G.rooms.street; st?.dusk_(); this.play(async (a) => { const p = G.player; await a.until(() => p.room === this && p.p.z > -3.55); if (G.rooms.lantern?.loaded) G.rooms.lantern.leftFor(); this.innerShut.on(true); G.snd.play('door_shut', { at: V(0, 1, -4.6), gain: .3, rate: .8 }); for (const k of ['rain', 'hum', 'city', 'muzak']) G.snd.unloop(k, 1); G.phone.clock = '11:48'; G.phone.hint('front door kid. same way you came'); await a.until(() => p.p.z > .2 && !this.held); this.ed('don\u2019t worry about the phone', 'keep that one'); let go = false; const t = this.thing(V(0, 1.1, 4.6), .62, 'open', () => { go = true; }, { reach: 2.6 }); await a.until(() => go); t.off = true; G.snd.play('door_open', { at: V(0, 1, 4.6), gain: .7 }); this.front.open(); G.snd.loop('city', 'city_night', { gain: .30 }); await a.until(() => p.room !== this); st.night(); });
  }
  // the machine's still on. It has done tomorrow's already
  interviews() {
    const P = [{ when: 'Tomorrow, ten o\u2019clock', head: 'VISITOR DENIES ALL CONCERNS.', body: `Visitor remarked, \u201C${MEMES[G.meme] || MEMES.carpet}\u201D Questions were answered.`, pen: 1 }, { when: 'The day after, ten o\u2019clock', head: 'VISITOR DENIES HAVING BEEN HERE BEFORE.', body: 'Visitor knew where the phone goes.', pen: 2 }, { head: 'OUT OF PAPER.', pen: -1 }], m = this.printer, at = m.localToWorld(V(0, .15, .05)), lit = () => { this.jewel.value = n < P.length ? 1.2 : 0; }; let n = 0, busy = false; for (const o of this.done_) o.visible = false; lit();
    const take = (a, i, draw) => { this.slip.visible = false; n = i + 1; busy = false; lit(); this.reading(draw, () => { const o = this.done_[i]; o.redraw(draw); o.visible = true; G.snd.play('setdown', { at: o.position, gain: .35, rate: 1.2 }); }); };
    this.thing(at, .21, 'take one', () => { busy = true; this.play(async (a) => { const i = n, draw = (g, W, H) => this.record(g, W, H, P[i]), near = () => G.player.p.distanceTo(m.position) < 2.4; await this.print(a, draw, i === 2 ? .8 : 1.35); await a.wait(.28); if (!near()) { let r = false; const t = this.thing(m.localToWorld(V(0, .28, .02)), .17, 'read', () => { r = true; }, { reach: 2.9, on: () => !this.held }); await a.until(() => r); t.off = true; } take(a, i, draw); }); }, { reach: 2.9, on: () => !busy && !this.held && n < P.length });
  }
  // ---------------------------------------------------------------- the same room, behind another door
  metr() {
    this.quit(); this.filing=true; this.things.length = 0; this.innerShut.on(true); this.light_(0, 1, 1, { exposure: 1.02 }); this.doorC.set(4.3, 3.1, 1.9); this.fanK = 0; this.fanU.value.set(.30, .17, .075); this.late = false; this.pegs(false); this.slip.visible = false; this.brochure.visible = true; this.cover.redraw((q, W, H) => this.leaflet(q, W, H, false)); for (const o of this.done_) o.visible = false; const g = this.greeter; if (this.receipt) this.receipt.visible = false; g.hide(false); g.floor = null; g.put(.09, 3.51, 0, 0).play('attend').look('you');
    if(!this.reportGuard){this.solids.push(this.reportGuard={t:'c',x:.09,z:3.51,r:.238})}
    this.reportGuard.off=false;
    this.play(b=>b.each(()=>{ g.faceYou();return !this.filing }));
    g.onStar=()=>{g.mood('happy',1);return true}; g.use = null; this.keeper.hide(false); this.keeper.put(0, -3.78, 0, 0).play('attend').look('you'); this.keeper.use = null; this.keeper.onStar=()=>{this.keeper.mood('happy',1);return true}; this.count(12); this.rope.b.set(...this.marks.ropeR); this.rope.a.set(...this.marks.ropeL); this.rope.sag = .16; this.rope.floor = null; this.rope.set(); this.ropeWall.off = false;
  }

  // the door has just opened. You're outside it, looking in and down
  async finale(a) {
    const g=this.greeter, H=G.hands;
    await a.wait(.74);await g.say('metr1',{clip:'wave'});
    this.flap.row(1,'1,048,577');this.flap.row(3,'11'.padStart(9));
    for(const w of [0,.1,.22,.36,.52])G.snd.play('flap',{gain:.35,when:w});
    await a.wait(1.14);await fileReport(a,this);
    G.snd.loops.rain?.to(.075,1.5); G.snd.loops.city?.to(.08,1.7);
    await a.wait(.53);
    const s = this.starT ||= H.tool((gr, h) => { const [c, q] = canvas(256, 256); starPath(q, 128, 134, 112); const l = q.createLinearGradient(30, 30, 220, 220); l.addColorStop(0, '#ffe58a'); l.addColorStop(.5, '#e9b23a'); l.addColorStop(1, '#b97e15'); q.fillStyle = l; q.fill(); const m = new THREE.Mesh(new THREE.PlaneGeometry(.062, .062), h.mat({ map: texture(c), rough: .3, alpha: .5, two: true })); gr.add(m); }, [-.035, -.105, -.34, -52, 8, 9], [-.02, -.06, -.62, -10, 0, 30]); g.play('wave', { speed: .01, at: .1 }); s.want = 1; s.v = 9; await a.wait(.17); G.snd.play('sticker', { gain: .9 }); G.snd.play('star', { gain: .4 }); await a.wait(.5); g.play('attend'); g.mood('happy', 2.2); await a.wait(1.5); g.mood('plain', 20);
    // and that's all
    // It's in your ear now, even if you've walked past him. Wait for the voice, including
    // a late start, instead of counting from the moment the line was requested.
    await g.say('metr2', { clip: null, head: true, wet: .36 });
    if (!this.filing) return;
    G.black(1, 0); G.snd.cut(); s.want = 0; s.k = 0; G.ui.clear();
    G.phone.on = false; G.phone.show = 0; G.frozen = true; await a.wait(2.4); credits(this);
  }
  // ---------------------------------------------------------------- after the credits: he still has your phone
  async stinger(done) {
    this.quit(); this.things.length = 0; this.innerShut.on(true); this.fanK = 0; this.fanU.value.set(.02, .012, .006); this.light_(0, 0, 0, { env: .12, exposure: 1.5, min: 1, max: 1.6, vig: .5, ao: .6, bits: .15 }); this.shutter(true); const g = this.greeter, p = G.player; this.keeper.hide(); this.printer.visible = false; this.pegs(true); for (const o of this.done_) o.visible = false; g.hide(false); g.floor = null; g.put(-2.74, -.12, Math.PI / 2, .30).play('hold', { fade: .01 }).look(null); this.count(12); G.bare = true; G.frozen = true; G.attract = false; p.free = false;
    const c = document.createElement('canvas'); c.width = 612; c.height = 1272; const pg = c.getContext('2d'), pt = texture(c), ph = Object.assign(Object.create(Phone.prototype), { h: { pg, pt, ph: {} }, msgs: [], q: [], typing: 0, clock: '9:58', plain: true }); const scr = new THREE.Mesh(new THREE.PlaneGeometry(.0715 * 1.5, .1486 * 1.5), this.mat({ map: pt, rough: .5, noLights: true, code: { FSURF: 'emit=mp.rgb*1.25; alb*=.02;' } })), body = new THREE.Mesh(new THREE.BoxGeometry(.0765 * 1.5, .158 * 1.5, .013), this.mat({ tint: [.02, .02, .022], rough: .3 })), P = new THREE.Group(); scr.position.z = .0075; P.add(scr, body); this.scene.add(P); let input = '', on = false;
    const draw = () => { ph.draw(); pg.fillStyle = '#1a1a1d'; pg.fillRect(0, 1190, 612, 82); pg.fillStyle = '#2c2c31'; pg.beginPath(); pg.roundRect(24, 1202, 564, 56, 28); pg.fill(); pg.fillStyle = '#f4f1ea'; pg.font = `400 33px ${FONT.serif}`; pg.textAlign = 'left'; pg.textBaseline = 'middle'; pg.fillText(input + (Math.floor(G.time * 2) % 2 ? '|' : ''), 48, 1231, 520); if (!on) { pg.fillStyle = '#050506'; pg.fillRect(0, 0, 612, 1272); } pt.needsUpdate = true; }; for (const t of MORNING) ph.msgs.push({ t });
    // he stands on his step behind the desk. The phone is big in his hands
    const HX = -2.74, HZ = -.12, at = V(HX + .335, 1.055, HZ); let down = 0; const tick = this.every(() => { P.position.copy(at); P.position.y += .003 * Math.sin(G.time * .9) - .125 * down; P.position.x += .06 * down; P.rotation.set(lerp(-.50, -Math.PI / 2 - .02, down), -Math.PI / 2, 0, 'YXZ'); if (down) P.rotation.set(-.50 + (Math.PI / 2 + .50) * down, -Math.PI / 2, 0, 'YXZ'); if (on) draw(); const l = this.light.u; if (bdk > 0) { l.uLP.value[0].set(-2.62, 2.92, -.35, .06); l.uLC.value[0].set(1, .70, .40).multiplyScalar(.34 * bdk); return; } l.uLP.value[0].set(at.x - .045, at.y + .10, at.z, .05); const q = on ? (pov ? .05 : .16) : 0; l.uLC.value[0].set(.78 * q, .86 * q, 1.0 * q); });
    let pov = false, bdk = 0; g.more = (q) => { if (pov) q.h[3] = -4; q.hl = [.082, .735, .315, .3]; q.hr = [-.082, .735, .315, .3]; q.h[0] = .34; q.h[1] = 0; q.t[0] = .04; if (this.tap > 0) { this.tap -= G.dt * 7; q.hr[0] += .035; q.hr[1] += .02 * Math.sin(this.tap * 3.14); q.hr[2] -= .03 * Math.sin(this.tap * 3.14); } if (down) { q.hl[1] -= .10 * down; q.hr[1] -= .10 * down; q.h[0] += .1 * down; } }; this.tap = 0;
    // from the visitors' side; or what he sees
    const shot = (eye, to, fov, soft) => { p.put(this, eye.x, eye.y - p.eyeH, eye.z, Math.atan2(-(to.x - eye.x), -(to.z - eye.z)), Math.atan2(to.y - eye.y, Math.hypot(to.x - eye.x, to.z - eye.z))); p.fov = fov; if (G.gfx.pLum && !soft) G.gfx.pLum.uniforms.snap.value = 1; }, wide = () => { pov = false; shot(V(-.62, 1.33, .74), V(HX - .1, 1.45, HZ - .06), 54); }, his = () => { pov = true; shot(V(HX + .02, 1.30, HZ), at, 52); }; draw(); wide();
    this.play(async (a) => {
      await a.wait(.4); G.black(0, 1.8); await a.wait(2.6); const say = async (t, w = 1.4) => { ph.typing = 1; for (let i = 0; i < w * 3; i++) { ph.dot = i; await a.wait(.33); } ph.typing = 0; ph.msgs.push({ t }); G.snd.play('buzz', { at, gain: .5 }); }; on = true; G.snd.play('buzz', { at, gain: .55 }); ph.msgs.push({ t: 'kid?' }); await a.wait(1.5); g.mood('wide', .8); await a.wait(1.1); his(); await a.wait(1.2); await say('you get in ok', 1.3); await a.wait(1.7);
      const type = async (t, dt = .075) => { for (const ch of t) { input += ch; this.tap = 1; G.snd.play('click', { at, gain: .10, rate: 1.5 + Math.random() * .4 }); await a.wait(dt * (.6 + Math.random() * .9)); } }; G.snd.say('sg_type', { from: g, gain: .5, caption: false }); await type('You\u2019re absolutely right!', .060); await a.wait(1.5); g.mood('half', 2); while (input.length) { input = input.slice(0, -1); await a.wait(.042); } await a.wait(1.2); await type('all good ed. genuinely lovely here', .085); await a.wait(.7); ph.msgs.push({ me: true, t: input }); input = ''; G.snd.play('send', { at, gain: .5 }); await a.wait(2.2); await say('proud of you, kid', 1.7); await a.wait(1.6); wide(); await a.wait(.8); g.mood('happy', 1.6); await a.wait(2.0); g.mood('plain', 9); await a.wait(.5); await tween(a, .45, (k) => { down = k; }); on = false; draw(); G.snd.play('setdown', { at, gain: .55 }); await a.wait(2.6);
      // the nineteen hours are up
      { const e0 = V(-.62, 1.33, .74), e1 = V(.02, 1.40, .92), t0 = V(HX - .1, 1.45, HZ - .06), t1 = V(HX - .3, 1.80, HZ - .22), e = V(), t = V(); this.play((b) => tween(b, 3.4, (k) => { e.lerpVectors(e0, e1, k); t.lerpVectors(t0, t1, k); shot(e, t, 54 + 2 * k, true); })); }
      const f = this.flap; this.play((b) => tween(b, .8, (k) => { bdk = Math.max(.001, k); })); await a.wait(.5); f.row(0, 'LOOKED AT'); f.row(1, 'IN'); f.row(2, ''); f.row(3, '  0:00:04'); for (const t of ['3', '2', '1', '0']) { await a.wait(t === '3' ? 2.4 : 1); f.row(3, '  0:00:0' + t); } await a.wait(.55); bdk = 0; this.light_(0, 1, 1, { exposure: 1.02, max: 1.6 }); if (G.gfx.pLum) G.gfx.pLum.uniforms.snap.value = 1; g.mood('wide', 1.1); g.look('you'); for (const w of [0, .62, 1.24]) G.snd.play('klaxon', { gain: .30, when: w, wet: 1 }); await a.wait(2.5); await g.say('sg_alarm', { clip: null }); await a.wait(.9); G.black(1, 0); await a.wait(1.6); this.ticks.splice(this.ticks.indexOf(tick), 1); g.more = null; done?.(); });
  }
  came(p, d) { if (d === this.doors.inner && !this.late) G.snd.loop('rain', 'rain_far', { gain: .55, at: V(0, 1.6, -5.2), ref: 3, fade: 1.5 }); if (d === this.doors.front && !this.late && !this.filing) { /* you're in: it shuts behind you */ this.muzak(); this.play(async (a) => { await a.until(() => p.room === this && p.p.z < 3.2); if (!this.front?.want) return; this.front.close(); G.snd.unloop('city', 1.5); G.snd.play('door_shut', { at: V(0, 1, 4.6), gain: .5 }); }); } }
}
