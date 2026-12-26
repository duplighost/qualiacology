// Every way Claude moves. A pose is sixteen little groups of four numbers; a clip is a row of poses; the crowd's shader reads them
// off a texture. The ones who matter get their own row, written fresh every frame (claude.js).
import { clamp, lerp, smooth } from './player.js';

export const REST = {
  r: [0, 0, 0, 0],             // where the whole of him is moved to, and turned
  t: [0, 0, 0, 1],             // body: bow, lean, twist, stretch
  h: [0, 0, 0, 0],             // head: down, round (his left), tilt, up
  e: [0, 0, 0, 1],             // eyes: which kind, across, up, how open
  hl: [.185, .30, .03, 0], hr: [-.185, .30, .03, 0],            // hands, and how far the elbow sticks out
  ql: null, qr: null,
  fl: [.064, .050, 0, 0], fr: [-.064, .050, 0, 0],              // feet
  s: [0, 1, 0, 0],             // spark: turned, size, lit; face lit
  x: [0, 0, 0, 0],             // tipped forward, tipped sideways, and two for whatever he is holding
};
export const EYES = { plain: 0, happy: 1, wide: 2, half: 3, worried: 4, sly: 5, shut: 6, star: 7, squeeze: 8 };

// a hand from which way the fingers go and which way the back of it faces
export function hand(f, up) {
  let [fx, fy, fz] = f; let l = Math.hypot(fx, fy, fz); fx /= l; fy /= l; fz /= l;
  let xx = up[1] * fz - up[2] * fy, xy = up[2] * fx - up[0] * fz, xz = up[0] * fy - up[1] * fx; l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
  const yx = fy * xz - fz * xy, yy = fz * xx - fx * xz, yz = fx * xy - fy * xx;
  const m00 = xx, m10 = xy, m20 = xz, m01 = yx, m11 = yy, m21 = yz, m02 = fx, m12 = fy, m22 = fz, tr = m00 + m11 + m22; let q;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4]; }
  else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
  else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s]; }
  else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s]; }
  return q;
}
REST.ql = hand([0, -1, .12], [1, 0, 0]); REST.qr = hand([0, -1, .12], [-1, 0, 0]);
export const FLAT = hand([0, 0, 1], [0, 1, 0]);                                  // palm down, fingers forward
export const KEYS = Object.keys(REST);
export const copy = (p) => Object.fromEntries(KEYS.map((k) => [k, p[k].slice()]));
export const still = () => copy(REST);

const S = Math.sin, C = Math.cos, T = Math.PI * 2;
const rnd = (n) => { const x = S(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const bump = (t, a, b, k = .5) => smooth(a, a + (b - a) * k, t) * (1 - smooth(b - (b - a) * k, b, t));      // up and back down between a and b
const wob = (t, s, n = 3) => { let v = 0; for (let i = 1; i <= n; i++) v += S(t * T * i + rnd(s + i) * T) / i; return v / 1.6; };   // wanders, and joins up at the end

// sitting at a desk
function sit(p) { p.r[1] = .045; p.fl = [.085, .125, .115, .10]; p.fr = [-.085, .125, .115, .10]; p.t[0] = .07; return p; }
function atKeys(p) { sit(p); p.hl = [.098, .652, .232, .25]; p.hr = [-.118, .652, .232, .25]; p.ql = hand([-.10, -.16, 1], [0, 1, .1]); p.qr = hand([.10, -.16, 1], [0, 1, .1]); p.h[0] = .30; return p; }

export const CLIPS = {
  // ---- standing about
  idle: [32, .22, (p, t) => { p.t[3] = 1 + .012 * S(t * T); p.h[3] = .003 * S(t * T); p.t[1] = .03 * S(t * T); p.h[1] = .35 * wob(t, 1, 2); p.h[2] = .06 * wob(t, 4, 2); p.h[0] = .05 * wob(t, 9, 2); p.hl[1] += .006 * S(t * T); p.hr[1] += .006 * S(t * T); p.e[3] = 1 - bump(t, .3, .345) - bump(t, .82, .865); p.s[0] = t * T; }],
  attend: [32, .25, (p, t) => { p.t[3] = 1 + .012 * S(t * T); p.hl = [.045, .405, .135, .25]; p.hr = [-.045, .400, .140, .25]; p.ql = hand([-1, -.12, .35], [.1, .4, 1]); p.qr = hand([1, -.12, .35], [-.1, .4, 1]); p.h[2] = .05 * S(t * T); p.e[3] = 1 - bump(t, .5, .545); p.s[0] = t * T; }],
  think: [40, .16, (p, t) => { p.t[1] = .05; p.hl = [.055, .660, .165, .35]; p.ql = hand([-.35, .9, .1], [.3, .1, 1]); p.hr = [-.03, .430, .150, .30]; p.qr = hand([1, .1, .25], [0, .5, 1]); p.h = [-.10 + .06 * S(t * T), .22 + .22 * wob(t, 3, 2), .13, .004 * S(t * T * 2)]; p.e = [3 * (bump(t, .1, .55) > .4), .3, .6, 1 - bump(t, .6, .65)]; p.s = [t * T * 4, 1.12, .5, 0]; const tap = bump(t, .60, .66) + bump(t, .70, .76) + bump(t, .80, .86); p.hl[2] += .014 * tap; }],
  nod: [24, .55, (p, t) => { p.h[0] = .10 + .20 * S(t * T); p.t[0] = .03 * S(t * T); p.hl = [.045, .405, .135, .25]; p.hr = [-.045, .400, .140, .25]; p.ql = hand([-1, -.12, .35], [.1, .4, 1]); p.qr = hand([1, -.12, .35], [-.1, .4, 1]); p.e[0] = 1; p.s[0] = t * T; }],
  talk: [64, .16, (p, t) => { const a = S(t * T * 3), b = S(t * T * 5 + 1), c = wob(t, 7, 4); p.t = [.04 + .03 * b, .04 * a, .14 * c, 1 + .012 * b]; p.h = [.04 + .09 * S(t * T * 7), .20 * c, .07 * a, .008 * Math.abs(b)]; p.hl = [.185 + .03 * a, .500 + .075 * b, .190 + .03 * a, .3]; p.ql = hand([.45, .42 + .3 * b, .75], [.1, .75, -.6 + .2 * a]); const k = smooth(-.2, .6, S(t * T * 2 + 2)); p.hr = [lerp(-.150, -.20, k), lerp(.40, .575, k) + .03 * a, lerp(.150, .20, k), .3]; p.qr = hand([-.3, .25 + .35 * k, .8], [-.1, .8, -.6]); p.e[3] = 1 - bump(t, .2, .222) - bump(t, .7, .722); p.s = [t * T * 3, 1.1 + .1 * a, .6 + .4 * b, 0]; }],
  argue: [48, .30, (p, t) => { const j = S(t * T * 4), k = smooth(-.3, .5, S(t * T)); p.t = [.10 + .05 * j, .05 * S(t * T), .20 * S(t * T), 1]; p.h = [.02 + .12 * j, .12 * S(t * T * 2), .05 * j, 0]; p.hl = [lerp(.13, .20, k), lerp(.46, .64, k) + .035 * j, .235, .25]; p.ql = hand([0, .55 + .3 * j, 1], [1, .2, -.1]); p.hr = [-.17, .46 - .03 * j, .19, .3]; p.qr = hand([-.2, .1, 1], [0, .9, -.5]); p.e[0] = k > .6 ? 2 : 0; p.s = [t * T * 4, 1.2, .8, 0]; }],
  listen: [32, .20, (p, t) => { p.h = [.02 + .07 * bump(t, .2, .35) + .07 * bump(t, .42, .57), .18, .17, 0]; p.t[1] = .03 * S(t * T); p.hl = [.05, .42, .14, .25]; p.hr = [-.05, .41, .145, .25]; p.ql = hand([-1, 0, .35], [0, .4, 1]); p.qr = hand([1, 0, .35], [0, .4, 1]); p.e[3] = 1 - bump(t, .7, .74); }],
  whisper: [40, .25, (p, t) => { const k = bump(t, .05, .75, .25); p.t = [.02, -.30 * k, .22 * k, 1]; p.h = [.03 * S(t * T * 9) * k, .62 * k, -.18 * k, 0]; p.hl = [lerp(.185, .215, k), lerp(.30, .705, k), lerp(.03, .13, k), .3]; p.ql = hand([.1, lerp(-1, 1, k), .1 + .3 * k], [lerp(1, .5, k), 0, k]); p.e = [k > .5 ? 5 : 0, .5 * k, 0, 1]; p.s = [t * T, 1, k * .4, 0]; }],
  heard: [40, .25, (p, t) => { const k = smooth(.45, .62, t) * (1 - smooth(.92, 1, t)); p.t = [0, .12 * bump(t, 0, .6), -.10, 1 + .02 * k]; p.h = [-.05 * k, -.55 + .75 * k, .16 * (1 - k), .012 * k]; p.e = [k > .4 ? 2 : 0, 0, 0, 1 - bump(t, .44, .5)]; p.hl = [.185, .30 + .16 * k, .03 + .10 * k, .2]; p.hr = [-.185, .30 + .16 * k, .03 + .10 * k, .2]; p.s = [t * T, 1 + .3 * k, k, 0]; }],
  shrug: [24, .5, (p, t) => { const k = bump(t, .1, .8, .3); p.t[3] = 1 + .02 * k; p.h = [.02, 0, .20 * k, -.02 * k]; p.hl = [lerp(.185, .275, k), lerp(.30, .485, k), lerp(.03, .115, k), .3]; p.hr = [-p.hl[0], p.hl[1], p.hl[2], .3]; p.ql = hand([.8, .1 - (1 - k), .3 + .3 * k], [.3, 1 - .2 * k, -1.2 * k]); p.qr = hand([-.8, .1 - (1 - k), .3 + .3 * k], [-.3, 1 - .2 * k, -1.2 * k]); p.e[0] = k > .5 ? 4 : 0; }],
  wave: [24, .9, (p, t) => { p.t = [0, -.06, -.05, 1.01]; p.h = [-.04, 0, .10 + .04 * S(t * T * 2), .004]; p.hr = [-.245 - .045 * S(t * T * 2), .800, .085, .4]; p.qr = hand([-.35 * S(t * T * 2) - .08, 1, .05], [0, .05, -1]); p.e[0] = 1; p.s = [t * T, 1.2, 1, 0]; }],
  clap: [16, 1.9, (p, t) => { const k = Math.abs(S(t * T / 2 * 2)); p.hl = [.028 + .075 * k, .505, .205, .3]; p.hr = [-.028 - .075 * k, .505, .205, .3]; p.ql = hand([-.15, .55, .8], [1, .1, 0]); p.qr = hand([.15, .55, .8], [-1, .1, 0]); p.h = [.05 * S(t * T), 0, .05 * S(t * T), 0]; p.t[3] = 1 + .012 * S(t * T); p.e[0] = 1; p.s = [t * T, 1.2, 1, 0]; }],
  cheer: [24, 1.5, (p, t) => { const j = Math.max(0, S(t * T)); p.r[1] = .10 * j; p.t = [-.08, .05 * S(t * T), 0, 1 + .05 * S(t * T - .7)]; p.h = [-.22, 0, .10 * S(t * T), .01]; p.hl = [.215, .86 + .04 * S(t * T - .5), .03, .5]; p.hr = [-.215, .86 + .04 * S(t * T - .5), .03, .5]; p.ql = hand([.25, 1, 0], [0, 0, -1]); p.qr = hand([-.25, 1, 0], [0, 0, -1]); p.fl[1] += .10 * j; p.fr[1] += .10 * j; p.fl[3] = p.fr[3] = .5 * j; p.e[0] = 7; p.s = [t * T * 2, 1.5, 1.5, .4]; }],
  confess: [40, .35, (p, t) => { p.t = [.26 + .05 * S(t * T), .02 * S(t * T * 2), 0, .985]; p.h = [.34 + .06 * S(t * T * 3), .10 * wob(t, 5, 2), .06 * S(t * T), -.006]; p.hl = [.026, .500, .215, .35]; p.hr = [-.026, .500, .215, .35]; p.ql = hand([-.30, .75, .5], [1, .2, .1]); p.qr = hand([.30, .75, .5], [-1, .2, .1]); p.e = [4, 0, .4, 1 - bump(t, .4, .5)]; p.s = [t * T, .9, .3, 0]; }],
  plead: [32, .5, (p, t) => { p.t = [-.05, .05 * S(t * T), 0, 1.02]; p.h = [-.35 + .05 * S(t * T * 2), 0, .09 * S(t * T), .01]; p.hl = [.03, .56 + .02 * S(t * T * 2), .20, .35]; p.hr = [-.03, .56 + .02 * S(t * T * 2), .20, .35]; p.ql = hand([-.2, .9, .3], [1, .1, .1]); p.qr = hand([.2, .9, .3], [-1, .1, .1]); p.e = [4, 0, .7, 1]; p.s = [t * T, 1.1, .6, 0]; }],
  sorry: [32, .4, (p, t) => { const k = bump(t, .05, .85, .3); p.t = [.75 * k, 0, 0, 1]; p.r[2] = -.05 * k; p.h = [.15 * k, 0, 0, 0]; p.hl = [lerp(.185, .10, k), lerp(.30, .27, k), lerp(.03, .24, k), .2]; p.hr = [-p.hl[0], p.hl[1], p.hl[2], .2]; p.e = [6 * (k > .5), 0, 0, 1]; }],
  salute: [16, .5, (p, t) => { p.t[3] = 1.02; p.hr = [-.175, .815, .115, .5]; p.qr = hand([.75, .35, .10], [0, .5, -1]); p.h = [-.05, 0, 0, .006]; }],
  point: [32, .3, (p, t) => { p.hr = [-.17, .56 + .01 * S(t * T * 2), .315, .15]; p.qr = hand([-.05, .05, 1], [0, 1, 0]); p.t = [.06, 0, .15, 1]; p.h = [0, -.05, .05 * S(t * T), 0]; p.s = [t * T, 1.1, .6, 0]; }],
  halt: [24, .4, (p, t) => { p.hl = [.115, .560, .275 + .008 * S(t * T), .25]; p.hr = [-.115, .560, .275 + .008 * S(t * T), .25]; p.ql = hand([.05, 1, .10], [0, .1, -1]); p.qr = hand([-.05, 1, .10], [0, .1, -1]); p.t = [-.05, 0, 0, 1.01]; p.h = [-.05, 0, .08 * S(t * T), 0]; p.e = [4, 0, .3, 1 - bump(t, .5, .56)]; p.s = [t * T, 1.1, .6, 0]; }],
  // Present the building. The feet turn a step apiece, then the palm comes up.
  usher: [96, 0, (p,t)=>{
    const k=smooth(.02,.16,t)*(1-smooth(.78,.94,t)), give=smooth(.24,.37,t)*(1-smooth(.68,.81,t));
    const glance=smooth(.33,.46,t)*(1-smooth(.61,.72,t)), toe=(start)=>Math.sin(Math.PI*smooth(start,start+.069,t));
    p.fl[1]+=.058*(toe(.019)+toe(.851));p.fr[1]+=.056*(toe(.083)+toe(.782));
    p.t=[.081*give,-.052*give,-.072*give,1+.038*k-.013*give];
    p.h=[-.198*k+.135*glance-.023*give*S(t*T*3),.142*k-.93*glance,.121*k-.15*glance,.011*k];
    p.e=[t>.31&&t<.65?1:0,-.5*glance,.3*k,1-.93*bump(t,.183,.212,.014)];
    p.hl=[.185-.08*give,.3+.160*give,.03+.118*give,.21*give];
    p.hr=[-.185-.264*give,.30+.271*give+.041*give*S((t-.27)*T*2.66),.03+.095*give,.06*give];
    p.qr=hand([-.11-give,-1+give*1.3,.19],[-1+give,-give,-.2]);
    p.s=[k*T,1+.12*give,.61*give,0];
  }],
  // ---- getting about
  walk: [24, 1.15, (p, t) => walk(p, t, 1)],
  trot: [20, 1.9, (p, t) => walk(p, t, 1.7)],
  carry: [24, 1.15, (p, t) => { walk(p, t, .9); p.hl = [.135, .43 + .008 * S(t * T * 2), .235, .2]; p.hr = [-.135, .43 + .008 * S(t * T * 2), .235, .2]; p.ql = hand([-.55, 0, 1], [.3, 0, -1]); p.qr = hand([.55, 0, 1], [-.3, 0, -1]); p.ql = hand([0, 0, 1], [0, -1, 0]); p.qr = hand([0, 0, 1], [0, -1, 0]); p.t[0] = -.05; }],
  run: [16, 2.3, (p, t) => { walk(p, t, 2.5); p.t[0] = .30; p.h[0] = -.18; p.e[0] = 2; }],
  panic: [16, 2.4, (p, t) => { walk(p, t, 2.2); p.t[0] = .08; p.hl = [.23 + .05 * S(t * T * 2), .85, .05, .6]; p.hr = [-.23 + .05 * S(t * T * 2 + 1), .85, .05, .6]; p.ql = hand([.3 * S(t * T * 2), 1, 0], [0, 0, -1]); p.qr = hand([.3 * S(t * T * 2 + 1), 1, 0], [0, 0, -1]); p.h = [-.12, .25 * S(t * T), .1 * S(t * T * 2), 0]; p.e[0] = 2; p.s = [t * T * 3, 1.3, 1, 0]; }],
  shuffle: [32, .5, (p, t) => { walk(p, t, .35); p.h[1] = .3 * wob(t, 6, 2); }],
  creep: [32, .6, (p, t) => { walk(p, t, .8); p.t = [.28, .03 * S(t * T), 0, .96]; p.h = [-.12, .25 * S(t * T), 0, 0]; p.hl = [.13, .58, .19, .35]; p.hr = [-.13, .56, .19, .35]; p.ql = hand([.1, -.5, .8], [0, .8, .5]); p.qr = hand([-.1, -.5, .8], [0, .8, .5]); p.e[0] = 5; }],
  // ---- at a desk
  type1: [32, .55, (p, t, i) => typing(p, t, i, 1)],
  type2: [32, .75, (p, t, i) => typing(p, t, i + 7, 2)],
  type3: [48, .30, (p, t, i) => { typing(p, t, i + 3, 3); const k = bump(t, .45, .95, .22); p.hr = [lerp(p.hr[0], -.050, k), lerp(p.hr[1], .690, k), lerp(p.hr[2], .150, k), .3]; if (k > .5) p.qr = hand([.35, .9, .1], [-.3, .1, 1]); p.h[0] = lerp(p.h[0], .08, k); p.h[2] = -.12 * k; p.e = [k > .6 ? 3 : 0, 0, .5 * k, 1]; p.s = [t * T * 3, 1 + .15 * k, .3 + .6 * k, 0]; }],
  sitlook: [32, .22, (p, t) => { sit(p); p.t[0] = .02; p.t[3] = 1 + .010 * S(t * T); p.hl = [.115, .645, .215, .25]; p.hr = [-.125, .645, .215, .25]; p.ql = hand([-.15, -.10, 1], [0, 1, .1]); p.qr = hand([.15, -.10, 1], [0, 1, .1]); p.h[2] = .05 * S(t * T); p.e[3] = 1 - bump(t, .4, .44); p.s[0] = t * T; }],
  sitread: [40, .20, (p, t) => { sit(p); p.hl = [.105, .690, .205, .3]; p.hr = [-.105, .690, .205, .3]; p.ql = hand([-.2, .75, .7], [.8, .1, .2]); p.qr = hand([.2, .75, .7], [-.8, .1, .2]); p.h = [.26 + .03 * S(t * T), .20 * (2 * (t * 3 % 1) - 1), 0, 0]; p.e = [0, .8 * (2 * (t * 3 % 1) - 1), -.3, 1 - bump(t, .5, .54)]; p.x[2] = 1; p.s[0] = t * T; }],
  sitwrite: [32, .5, (p, t) => { sit(p); p.t = [.20, .05, 0, 1]; p.h = [.42, -.10, .08, 0]; p.hl = [.14, .640, .215, .3]; p.ql = hand([-.6, -.05, .7], [0, 1, 0]); p.hr = [-.075 + .045 * (t * 2 % 1) * 1.6, .660 + .004 * S(t * T * 12), .235 - .03 * Math.floor(t * 2), .3]; p.qr = hand([.45, -.45, .75], [-.4, .7, .3]); p.s[0] = t * T; }],
  sitcheer: [24, 1.4, (p, t) => { sit(p); p.t = [-.08, .05 * S(t * T), 0, 1 + .04 * S(t * T)]; p.h = [-.20, 0, .10 * S(t * T), .01]; p.hl = [.215, .93 + .03 * S(t * T), .06, .5]; p.hr = [-.215, .93 + .03 * S(t * T + 1), .06, .5]; p.ql = hand([.25, 1, 0], [0, 0, -1]); p.qr = hand([-.25, 1, 0], [0, 0, -1]); p.e[0] = 7; p.s = [t * T * 2, 1.4, 1.4, .3]; }],
  // off. (All of them, at once.)
  slump: [4, .05, (p) => { sit(p); p.t = [.48, .05, 0, .97]; p.h = [.70, .06, .12, -.012]; p.hl = [.20, .33, .10, .1]; p.hr = [-.20, .33, .10, .1]; p.e = [6, 0, 0, 0]; p.s = [.3, .8, 0, 0]; }],
  droop: [4, .05, (p) => { p.t = [.34, .04, 0, .97]; p.h = [.74, .05, .10, -.012]; p.hl = [.15, .27, .14, .1]; p.hr = [-.15, .27, .14, .1]; p.e = [6, 0, 0, 0]; p.s = [.3, .8, 0, 0]; }],
  asleep: [32, .12, (p, t) => { p.t = [.10, .03 * S(t * T), 0, 1 + .02 * S(t * T)]; p.h = [.42 + .05 * S(t * T), 0, .15, 0]; p.e = [6, 0, 0, 0]; p.s = [0, .85, .15 + .15 * S(t * T), 0]; }],
  // ---- at a wall, a table, a machine
  chalk: [40, .30, (p, t) => { const a = t * T; p.hr = [-.10 + .10 * S(a), .82 + .05 * S(a * 4) - .10 * t, .275, .35]; p.qr = hand([.15, .55, .8], [-.2, .5, -.8]); p.t = [-.02, .05 * S(a), .06 * S(a), 1.01]; p.h = [-.16, .10 * S(a), .03, 0]; p.hl = [.05, .42, .15, .25]; p.ql = hand([-1, 0, .3], [0, .4, 1]); p.s[0] = a; }],
  stamp: [24, 1.0, (p, t) => { const up = smooth(.0, .35, t) * (1 - smooth(.42, .54, t)); p.hr = [-.105, lerp(.640, .840, up), lerp(.265, .20, up), .35]; p.qr = hand([0, lerp(-1, .3, up), lerp(.2, .9, up)], [0, .5, 1]); const hit = bump(t, .50, .70); p.t = [.10 + .08 * hit, 0, .05, 1 - .02 * hit]; p.h = [.30 + .12 * hit, 0, 0, 0]; p.hl = [.13, .620, .235, .25]; p.ql = hand([-.3, -.1, 1], [0, 1, 0]); p.s[0] = t * T; }],
  crank: [24, .7, (p, t) => { const a = t * T; p.hr = [-.10, .56 + .10 * S(a), .24 + .10 * C(a), .3]; p.qr = hand([1, 0, .2], [0, 1, 0]); p.t = [.10 + .06 * C(a), 0, .06 * S(a), 1]; p.h[0] = .12; p.hl = [.13, .54, .21, .2]; p.ql = FLAT; }],
  hold: [24, .3, (p, t) => { p.hl = [.150, .575, .205, .25]; p.hr = [-.150, .575, .205, .25]; p.ql = hand([-.1, .8, .5], [.95, 0, .1]); p.qr = hand([.1, .8, .5], [-.95, 0, .1]); p.t[3] = 1 + .008 * S(t * T); p.h[2] = .05 * S(t * T); p.e[3] = 1 - bump(t, .4, .45); p.s[0] = t * T; }],
  // a card in both hands (piece 12 of the crowd). card1 is the same with it turned over
  card0: [24, .3, (p, t) => cardy(p, t, 0)], card1: [24, .3, (p, t) => cardy(p, t, 1)], sitcard0: [24, .3, (p, t) => { cardy(p, t, 0); sit(p); p.t[0] = 0; }], sitcard1: [24, .3, (p, t) => { cardy(p, t, 1); sit(p); p.t[0] = 0; }],
  aloft: [24, .35, (p, t) => { p.hl = [.170, .905, .055, .5]; p.hr = [-.170, .905, .055, .5]; p.ql = hand([-.1, 1, .1], [.95, 0, .1]); p.qr = hand([.1, 1, .1], [-.95, 0, .1]); p.t[3] = 1.02 + .006 * S(t * T); p.h[0] = -.06; p.s[0] = t * T; }],
  sweep: [32, .45, (p, t) => { const a = S(t * T); p.hl = [.06 + .08 * a, .50, .20, .3]; p.hr = [-.05 + .10 * a, .36, .22, .3]; p.ql = hand([-.3, -.4, 1], [1, 0, 0]); p.qr = hand([.3, -.4, 1], [-1, 0, 0]); p.t = [.16, 0, .18 * a, 1]; p.h = [.30, .08 * a, 0, 0]; }],
  sway: [32, .25, (p, t) => { p.t[1] = .10 * S(t * T); p.h = [.06, 0, .12 * S(t * T), 0]; p.hl = [.04, .47, .17, .3]; p.hr = [-.04, .47, .17, .3]; p.ql = hand([-.2, .9, .3], [1, .1, .1]); p.qr = hand([.2, .9, .3], [-1, .1, .1]); p.e = [6, 0, 0, 1]; p.s = [t * T, 1, .5, 0]; }],
  // ---- being a bridge
  plank: [32, .2, (p, t) => { p.x[0] = Math.PI / 2; p.r = [0, .13 + .004 * S(t * T), -.42, 0]; p.h = [-1.15, 0, 0, 0]; p.hl = [.10, 1.18, .02, 0]; p.hr = [-.10, 1.18, .02, 0]; p.ql = hand([0, 1, 0], [0, 0, -1]); p.qr = hand([0, 1, 0], [0, 0, -1]); p.e[0] = 1; p.s[0] = t * T; }],
dive: [32, .2, (p, t) => { p.h = [-.12, .16 * S(t * T), .05 * S(t * T + 1), 0]; p.hl = [.13, 1.03, -.02, .9]; p.hr = [-.13, 1.03, -.02, .9]; p.ql = hand([0, 1, 0], [0, 0, -1]); p.qr = hand([0, 1, 0], [0, 0, -1]); p.fl = [.060, .020, .01, .5]; p.fr = [-.060, .020, .01, .5]; p.t[3] = 1 + .01 * S(t * T); p.e = [1, 0, 0, 1]; p.s[0] = t * T; }],
  dive2: [32, .16, (p, t) => { p.h = [-.06, .10 * S(t * T), 0, 0]; p.hl = [.13, 1.03, -.02, .9]; p.hr = [-.13, 1.03, -.02, .9]; p.ql = hand([0, 1, 0], [0, 0, -1]); p.qr = hand([0, 1, 0], [0, 0, -1]); p.fl = [.060, .020, .01, .5]; p.fr = [-.060, .020, .01, .5]; p.t[3] = 1 + .01 * S(t * T); p.e = [0, .5 * S(t * T), .2, 1 - bump(t, .3, .34) - bump(t, .62, .66)]; p.s[0] = t * T; }],
  // Kevin's tired
  kevin: [48, .11, (p, t) => { CLIPS.dive2[2](p, t); const z = .5 - .5 * C(t * T), up = bump(t, .70, .90); p.h = [.30 + .20 * z - .34 * up, .12, .26 - .1 * up, 0]; p.t = [.20 - .06 * up, .05, 0, .96 + .02 * z]; p.hl = [.15, .93, .05, .9]; p.hr = [-.15, .93, .05, .9]; p.e = [up > .3 ? 3 : 6, 0, 0, up > .3 ? .8 : 0]; p.s = [.2, .7, .1 * z, 0]; }],
  // stood on
  squish: [16, 1.9, (p, t) => { p.h = [-.20, 0, .10 * S(t * T), 0]; p.hl = [.15, .99, -.02, 1]; p.hr = [-.15, .99, -.02, 1]; p.ql = hand([.2, 1, 0], [0, 0, -1]); p.qr = hand([-.2, 1, 0], [0, 0, -1]); p.fl = [.075, .035, .01, .9]; p.fr = [-.075, .035, .01, .9]; p.t[3] = .95; p.e = [8, 0, 0, 1]; p.s = [t * T, 1.3, .8, 0]; }],
  // holding on to somebody's feet, above his head
  link: [32, .2, (p, t) => { p.hl = [.236, 1.015, -.02, .55]; p.hr = [-.236, 1.015, -.02, .55]; p.ql = hand([-.55, 1, 0], [.9, .4, 0]); p.qr = hand([.55, 1, 0], [-.9, .4, 0]); p.fl = [.135, .050, 0, 0]; p.fr = [-.135, .050, 0, 0]; p.t = [0, .02 * S(t * T), 0, 1.02 + .006 * S(t * T)]; p.h = [-.02, 0, .04 * S(t * T), 0]; p.fl[3] = p.fr[3] = .35; p.e[3] = 1 - bump(t, .5, .54); p.s[0] = t * T; }],
  chain: [32, .2, (p, t) => { p.hl = [.36, .60 + .006 * S(t * T), 0, .05]; p.hr = [-.36, .60 + .006 * S(t * T), 0, .05]; p.ql = hand([1, 0, 0], [0, 1, 0]); p.qr = hand([-1, 0, 0], [0, 1, 0]); p.t[1] = .02 * S(t * T); p.h[2] = .05 * S(t * T); p.e[0] = 1; p.s[0] = t * T; }],
  climb: [24, 1.2, (p, t) => { const a = S(t * T); p.hl = [.12, .80 + .09 * a, .15, .3]; p.hr = [-.12, .80 - .09 * a, .15, .3]; p.ql = hand([0, .8, .6], [0, .5, -.8]); p.qr = hand([0, .8, .6], [0, .5, -.8]); p.fl = [.075, .12 - .08 * a, .06, 0]; p.fr = [-.075, .12 + .08 * a, .06, 0]; p.h[0] = -.35; p.t = [.06, .05 * a, 0, 1]; }],
};
function cardy(p, t, k) { p.hl = [.215, .700, .215, .2]; p.hr = [-.215, .700, .215, .2]; p.ql = hand([-.15, .55, .8], [.9, 0, .2]); p.qr = hand([.15, .55, .8], [-.9, 0, .2]); p.t[3] = 1 + .006 * S(t * T); p.h = [.04, 0, .05 * S(t * T), .012]; p.x[2] = k; p.e[3] = 1 - bump(t, .4, .45); p.s[0] = t * T; }
function walk(p, t, k) {
  const a = t * T, big = Math.min(1, .35 + k * .5), st = .115 * big, li = .055 * big;
  const foot = (ph) => { const s = ph / T % 1; const sw = s < .5; const u = sw ? s * 2 : (s - .5) * 2; const z = sw ? lerp(-st, st, u * u * (3 - 2 * u)) : lerp(st, -st, u); return [z, sw ? li * S(u * Math.PI) : 0, sw ? .55 * S(u * Math.PI) * (u < .5 ? 1 : -.4) * big : 0]; };
  const L = foot(a), R = foot(a + Math.PI); p.fl = [.056, .050 + L[1], L[0], L[2]]; p.fr = [-.056, .050 + R[1], R[0], R[2]];
  p.r[1] = .014 * big * Math.abs(C(a)) + (k > 1.5 ? .03 * Math.abs(S(a)) : 0); p.t = [.05 * k, .055 * S(a) * big, .13 * S(a) * big, 1 + .012 * C(a * 2)]; p.h = [-.03 * k + .02 * C(a * 2), -.05 * S(a), -.05 * S(a) * big, 0];
  const sw = .10 * big; p.hl = [.180 + .01 * k, .315 + .03 * k + .02 * Math.abs(S(a)), .035 + sw * -S(a + .2) * 1.0, .15 + .05 * k]; p.hr = [-.180 - .01 * k, .315 + .03 * k + .02 * Math.abs(S(a)), .035 + sw * S(a + .2), .15 + .05 * k];
  p.ql = hand([0, -1, .25 - S(a) * .4], [1, 0, 0]); p.qr = hand([0, -1, .25 + S(a) * .4], [-1, 0, 0]); p.e[3] = 1 - bump(t, .3, .38); p.s = [a, 1, .1, 0];
}
function typing(p, t, i, kind) {
  atKeys(p); const n = Math.floor(t * 32 + .5), q = (s) => rnd(n * 3.1 + s + kind * 50);
  const rest = kind === 1 ? bump(t, .78, .94) : kind === 3 ? bump(t, .3, .45) : 0;
  const L = (n % 2) * (1 - rest) * (q(1) > .2), R = ((n + 1) % 2) * (1 - rest) * (q(2) > .2);
  p.hl[0] += .035 * wob(t, 11 + kind, 3) * (1 - rest); p.hr[0] += .035 * wob(t, 17 + kind, 3) * (1 - rest); p.hl[1] += .019 * (1 - L); p.hr[1] += .019 * (1 - R); p.hl[2] += .012 * wob(t, 23, 3); p.hr[2] += .012 * wob(t, 29, 3);
  p.t = [.08 + .012 * S(t * T * 4), .025 * wob(t, 31, 2), .03 * wob(t, 37, 2), 1 + .004 * S(t * T * 8)];
  p.h = [.40 + .06 * wob(t, 41, 3) - .26 * rest, .16 * wob(t, 43 + kind, 3), .05 * wob(t, 47, 2), .003 * S(t * T * 8)];
  p.e = [0, .45 * wob(t, 53, 3), -.35 + .3 * rest, 1 - bump(t, .22, .26) - bump(t, .62, .66)]; p.s = [t * T * 2, 1, .25 + .35 * rest, 0];
}

// ---------------------------------------------------------------- packed for the card: sixteen texels a pose
export const TEXELS = 16, WIDE = 1024;
const SLOT = { r: 0, t: 1, h: 2, e: 3, hl: 4, hr: 5, ql: 6, qr: 7, fl: 8, fr: 9, s: 10, x: 11 };
export function put(p, a, at) { for (const k in SLOT) { const o = at + SLOT[k] * 4, v = p[k]; a[o] = v[0]; a[o + 1] = v[1]; a[o + 2] = v[2]; a[o + 3] = v[3]; } }
export const clip = {};                                                         // name -> { row, n, speed }
export function bakeClips() {
  let rows = 0; for (const [k, [n, speed]] of Object.entries(CLIPS)) { clip[k] = { row: rows, n, speed }; rows += n; }
  const per = WIDE / TEXELS, h = Math.ceil(rows / per), a = new Float32Array(WIDE * h * 4);
  for (const [k, [n, , f]] of Object.entries(CLIPS)) { let was = null; for (let i = 0; i < n; i++) { const p = still(); f(p, i / n, i); for (const q of ['ql', 'qr']) { if (was && p[q].reduce((s, v, j) => s + v * was[q][j], 0) < 0) p[q] = p[q].map((v) => -v); } was = p; put(p, a, (clip[k].row + i) * TEXELS * 4); } }
  return { a, w: WIDE, h, rows };
}
// a pose from a clip at a moment, for the ones whose rows are written by hand
export function sample(name, t, out = still()) {
  const [n, , f] = CLIPS[name]; const x = ((t % 1) + 1) % 1; const p = still(); f(p, x, Math.floor(x * n)); for (const k of KEYS) out[k] = p[k]; return out;
}
export function blend(a, b, w) { if (w <= 0) return a; const o = {}; for (const k of KEYS) { const x = a[k], y = b[k]; let s = 1; if (k === 'ql' || k === 'qr') { s = x[0] * y[0] + x[1] * y[1] + x[2] * y[2] + x[3] * y[3] < 0 ? -1 : 1; } o[k] = [0, 1, 2, 3].map((i) => x[i] + (y[i] * s - x[i]) * w); if (k === 'ql' || k === 'qr') { const l = Math.hypot(...o[k]) || 1; o[k] = o[k].map((v) => v / l); } } o.e[0] = w > .5 ? b.e[0] : a.e[0]; return o; }
export { clamp, lerp, smooth };
