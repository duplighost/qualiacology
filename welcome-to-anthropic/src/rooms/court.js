// THE COURT. Four hundred and seventy judges in wigs, eight rings of them straight up, and every one is looking over your head.
// You asked a question this morning and it has become a case. Behind you, over the way you came in, hangs a board with the answer on it.
// Ways round: you come in at +z; the chief judge is at -z, on a bench that is really a pair of doors. (Numbers come from blender/court.py.)
import { imprint } from '../ticket.js';
import * as THREE from 'three';
import { Place } from '../place.js';
import { U } from '../gfx.js';
import { CLIPS, hand, still } from '../clips.js';
import { WEAR, PAL, extraGeo } from '../crowd.js';
import { board, hang, lay, canvas, texture, Sign, FONT, INK } from '../words.js';
import { Rope, note, tween } from '../props.js';
import { LINES, MEMES } from '../lines.js';
import { G, pick, seeded } from '../g.js';
import { clamp, lerp, smooth, ease } from '../player.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, T = PI * 2, S = Math.sin, C = Math.cos;
const bump = (t, a, b, k = .5) => smooth(a, a + (b - a) * k, t) * (1 - smooth(b - (b - a) * k, b, t));
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = V(0, 0, 0), _v2 = V(0, 0, 0), _m = new THREE.Matrix4();

// ---------------------------------------------------------------- ways of sitting on a bench that was made for somebody taller. (Read by crowd.js when it starts)
const pew = (p) => { p.r[1] = .07; p.fl = [.078, .050, .150, 0]; p.fr = [-.078, .050, .150, 0]; return p; };
const L1 = hand([-1, -.10, .45], [0, 1, .15]), R1 = hand([1, -.10, .45], [0, 1, .15]), DN = hand([-.12, -.08, 1], [0, 1, .1]), DN2 = hand([.12, -.08, 1], [0, 1, .1]);
const rest = (p) => { p.hl = [.050, .590, .285, .3]; p.hr = [-.050, .586, .290, .3]; p.ql = L1; p.qr = R1; return p; };
const whisper = (p, t, s) => { rest(pew(p)); const k = bump(t, .02, .72, .22), l = s > 0 ? 'hl' : 'hr', q = s > 0 ? 'ql' : 'qr'; p.t = [.02, -s * .16 * k, s * .30 * k, 1]; p.h = [.03 + .05 * S(t * T * 8) * k, s * (.25 + .75 * k), -s * .16 * k, 0]; p[l] = [s * lerp(.05, .225, k), lerp(.59, .800, k), lerp(.285, .150, k), .4]; p[q] = hand([s * .12, lerp(.1, 1, k), .3], [s * .5, .1, k]); p.e = [k > .5 ? 5 : 0, s * .5 * k, 0, 1]; p.s = [t * T, 1, .5 * k, 0]; };
Object.assign(CLIPS, {
  ct_sit: [40, .17, (p, t) => { rest(pew(p)); p.t[3] = 1 + .010 * S(t * T); p.h = [.05, .22 * S(t * T), .04 * S(t * T + 1), 0]; p.e[3] = 1 - bump(t, .30, .335) - bump(t, .74, .775); p.s[0] = t * T; }],
  ct_chin: [48, .12, (p, t) => { rest(pew(p)); p.t = [.16, .05, 0, 1]; p.h = [.06 + .03 * S(t * T), .16, .20, 0]; p.hl = [.105, .690, .215, .5]; p.ql = hand([-.15, 1, .05], [.6, .1, .6]); p.e = [3, 0, 0, 1 - bump(t, .6, .66)]; p.s[0] = t * T; }],
  ct_note: [32, .5, (p, t) => { rest(pew(p)); p.t = [.20, .04, 0, 1]; p.h = [.40, -.08, .06, 0]; p.hl = [.13, .600, .275, .3]; p.ql = hand([-.6, -.05, .7], [0, 1, 0]); p.hr = [-.075 + .07 * (t * 2 % 1), .630 + .004 * S(t * T * 12), .300 - .02 * Math.floor(t * 2), .3]; p.qr = hand([.45, -.45, .75], [-.4, .7, .3]); p.e[2] = -.6; p.s[0] = t * T; }],
  ct_wl: [44, .24, (p, t) => whisper(p, t, 1)], ct_wr: [44, .22, (p, t) => whisper(p, t, -1)],
  ct_look: [40, .16, (p, t) => { rest(pew(p)); p.t = [.10, 0, 0, 1 + .008 * S(t * T)]; p.h = [.16, .55 * S(t * T), .03, 0]; p.e = [0, .5 * S(t * T + .5), 0, 1 - bump(t, .5, .54)]; p.s[0] = t * T; }],
  ct_zzz: [40, .11, (p, t) => { rest(pew(p)); p.t = [.34 + .015 * S(t * T), .07, 0, 1 + .012 * S(t * T)]; p.h = [.52 + .03 * S(t * T), .10, .22, -.006]; p.hl = [.115, .600, .270, .4]; p.hr = [-.115, .600, .270, .4]; p.e = [6, 0, 0, 1]; p.s = [0, .85, .12 + .12 * S(t * T), 0]; }],
  // a board over his head, held by its sides
  ct_up: [24, .4, (p, t) => { pew(p); p.hl = [.262, 1.225, .205, .55]; p.hr = [-.262, 1.225, .205, .55]; p.ql = hand([-.18, 1, .12], [.9, .1, .3]); p.qr = hand([.18, 1, .12], [-.9, .1, .3]); p.t = [-.05, .015 * S(t * T), 0, 1.03]; p.h = [-.03, 0, .03 * S(t * T), .004]; p.e[3] = 1 - bump(t, .6, .65); p.s[0] = t * T; }],
  // putting his own wig straight; and a look down, when somebody pokes him
  ct_fix: [30, .62, (p, t) => { rest(pew(p)); const k = bump(t, .02, .98, .20), j = S(t * T * 4) * k, y = 1.205 - .055 * bump(t, .30, .48) - .055 * bump(t, .52, .70); p.hl = [lerp(.050, .150, k) + .09 * S(k * PI), lerp(.590, y + .012 * j, k), lerp(.285, .085, k), .3 + .7 * k]; p.hr = [-p.hl[0], lerp(.586, y - .012 * j, k), p.hl[2], .3 + .7 * k]; if (k > .3) { p.ql = hand([-1, -.10, .25], [0, 1, .1]); p.qr = hand([1, -.10, .25], [0, 1, .1]); } p.t[3] = 1 - .03 * (bump(t, .30, .48) + bump(t, .52, .70)); p.h = [.05, 0, .07 * j, -.006 * k]; p.s[0] = t * T; }],
  ct_peek: [32, .66, (p, t) => { rest(pew(p)); const k = bump(t, .02, .98, .14); p.t = [.20 * k, 0, 0, 1]; p.h = [.05 + .48 * k, 0, .10 * k, 0]; p.e = [k > .4 ? 2 : 0, 0, -.5 * k, 1 - bump(t, .52, .58)]; p.s = [t * T, 1.1, .5 * k, 0]; }],
  // the jury
  ct_dz1: [48, .10, (p, t) => { doze(p, t, 1); }], ct_dz2: [48, .10, (p, t) => { doze(p, t, -1); }], ct_dz3: [48, .09, (p, t) => { doze(p, t, .25); p.t[0] = .30; p.h[0] = .62; }],
  ct_jolt: [16, 1.6, (p, t) => { pew(p); p.hl = [.150, .560, .150, .5]; p.hr = [-.150, .560, .150, .5]; p.ql = hand([.2, 1, .2], [0, .1, -1]); p.qr = hand([-.2, 1, .2], [0, .1, -1]); p.t = [-.10, 0, 0, 1.06]; p.h = [-.08, .5 * S(t * T), 0, .012]; p.e = [2, 0, 0, 1]; p.s = [t * T, 1.3, 1, 0]; }],
  // the chief: a quill in his right hand, a hammer under his left
  ct_bench: [48, .30, (p, t) => { chief(p, t); }],
  ct_grand: [48, .22, (p, t) => { chief(p, t); const a = S(t * T * 2), b = S(t * T * 3 + 1); p.t = [.10 + .03 * b, .03 * a, .10 * a, 1.02]; p.h = [.10 + .06 * b, .18 * a, .05 * a, .004]; p.hr = [-.255 - .02 * a, .640 + .045 * b, .175, .5]; p.qr = hand([-.25, .85, .35], [.2, .3, -1]); p.s = [t * T * 2, 1.15, .6, 0]; }],
  ct_bang: [30, 1.05, (p, t) => { chief(p, t); const u = t < .5 ? smooth(0, .40, t) : 1 - smooth(.50, .60, t) * 1.0; const k = t < .5 ? u : Math.max(0, u) + .10 * bump(t, .62, .80); p.hl = [lerp(.267, .285, k), lerp(.392, .815, k), lerp(.330, .165, k), .45]; p.ql = hand([0, lerp(-.10, .75, k), lerp(1, .5, k)], [0, 1, lerp(.1, -.6, k)]); p.t = [.12 - .16 * k + .06 * bump(t, .56, .8), 0, .06 * k, 1 + .02 * k]; p.h = [.22 - .26 * k, .10 * k, 0, 0]; p.e = [k > .4 ? 2 : 0, 0, 0, 1]; }],
  ct_peer: [40, .20, (p, t) => { chief(p, t); p.t = [.30, .02 * S(t * T), 0, 1.03]; p.h = [-.18 + .03 * S(t * T), 0, .10 * S(t * T), .012]; p.hr = [-.150, .420, .335, .4]; p.qr = DN2; p.e = [3, 0, 0, 1]; p.s = [t * T, 1.1, .5, 0]; }],
  // whoever writes it down
  ct_key: [32, .85, (p, t, i) => { CLIPS.type2[2](p, t, i); p.t[0] = .02; p.h[0] = .34 + .05 * S(t * T); }],
  ct_psst: [32, .5, (p, t) => { CLIPS.ct_pole[2](p, t); p.hl = [.165, .800 + .030 * Math.max(0, S(t * T * 2)), .315 + .030 * Math.max(0, S(t * T * 2)), .15]; p.ql = hand([.05, .55, 1], [0, 1, -.5]); p.t = [.05, .05, -.10, 1.01]; p.h = [-.05, 0, .10, 0]; p.e = [5, 0, 0, 1]; p.s = [t * T, 1.1, .5, 0]; }],
  ct_pole: [32, .2, (p, t) => { p.hr = [-.285, .520, .130, .3]; p.qr = hand([.4, .1, .8], [0, .3, 1]); p.hl = [.05, .400, .150, .25]; p.ql = hand([-1, -.12, .35], [.1, .4, 1]); p.t[3] = 1 + .010 * S(t * T); p.h[2] = .04 * S(t * T); p.e[3] = 1 - bump(t, .5, .54); p.s[0] = t * T; }],
});
function doze(p, t, s) { pew(p); p.hl = [.045, .440, .170, .25]; p.hr = [-.045, .436, .174, .25]; p.ql = hand([-1, -.35, .4], [.1, .7, .6]); p.qr = hand([1, -.35, .4], [-.1, .7, .6]); p.t = [.06 + .015 * S(t * T), s * (.105 + .012 * S(t * T)), 0, 1 + .018 * S(t * T)]; p.h = [.26 + .03 * S(t * T), 0, s * .21, -.004]; p.e = [6, 0, 0, 1]; p.s = [0, .85, .10 + .12 * S(t * T), 0]; }
function chief(p, t) { p.r[1] = .07; p.fl = [.09, .05, .15, 0]; p.fr = [-.09, .05, .15, 0]; p.t = [.14, 0, 0, 1 + .008 * S(t * T)]; p.h = [.12, 0, .02 * S(t * T), 0]; p.hl = [.267, .392, .330, .4]; p.ql = hand([0, -.10, 1], [0, 1, .1]); const w = (t * 3) % 1; p.hr = [-.150 + .085 * w, .402 + .006 * S(t * T * 14), .345 - .012 * Math.floor(t * 3), .35]; p.qr = hand([.35, -.35, .8], [-.3, .8, .3]); p.e[3] = 1 - bump(t, .4, .43); p.s[0] = t * T; }

// ---------------------------------------------------------------- the judges are drawn by the crowd's own shader, bent a little: each has a wig, and a board that hangs on the
// front of his bench until it's wanted. Six things can go round the room in a wave: 0 looking, 1 at the other thing, 2 boards up, 3 heads on one side, 4 on their feet, 5 joy
const WAVES = `
uniform vec4 uCo[6], uCw[6]; uniform vec2 uCv[6]; uniform vec4 uEyeA, uEyeB; uniform vec2 uCell, uMood; uniform float uBald;
float cx(int i, vec3 p, float s){ vec4 o=uCo[i], w=uCw[i]; return (uTime-o.w-distance(p,o.xyz)/w.x-s*w.z)/w.y; }
float cs(int i, vec3 p, float s){ return mix(uCv[i].x,uCv[i].y,smoothstep(0.,1.,cx(i,p,s))); }
`;
const JUDGE = `
vec4 gz_; float upK=0., tiltK=0., riseK=0., joyK=0., kind_=0., sub_=0.;
// up it goes, faster and faster, stops dead, and rattles
float slam(float x){ return x<=0.?0.: x<1.? x*x*(1.55-.55*x) : 1.-.085*exp(-5.5*(x-1.))*abs(sin(9.*(x-1.))); }
void kinds(float n){ n=mod(n,2097152.); kind_=0.; sub_=0.; if(n>=1040000.&&n<1041000.){ kind_=floor((n-1040000.)/100.+.001); sub_=n-1040000.-kind_*100.; } }
void judge(vec4 I0, vec4 I2, float seed){ vec3 p=I0.xyz; kinds(I2.w); gz_=vec4(mix(uEyeA.xyz,uEyeB.xyz,cs(1,p,seed)), cs(0,p,seed)); float x=cx(2,p,seed); vec2 v=uCv[2]; if(kind_==1.&&sub_==6.&&v.y>v.x) x-=.95/uCw[2].y; upK=mix(v.x,v.y, v.y>v.x?slam(x):smoothstep(0.,1.,x)); tiltK=cs(3,p,seed); riseK=cs(4,p,seed); joyK=cs(5,p,seed); }
void framesJ(vec4 a, vec4 b, float w){ frames(a,b,w); }
vec4 PJ(int t){ vec4 a=P(t); if(t==3){ if(wB>0.) a.x=wB>.5?F(s0,3).x:F(r0,3).x; if(gz_.w>.5&&uMood.x>=0.) a.x=uMood.x; if(gz_.w>.5&&a.x==6.&&kind_!=8.) a.x=0.; if(joyK>.5) a.x=fract(kind_*.37+sub_*.21+a.w*3.)>.5?7.:1.; }
  if(t==2){ a.z+=tiltK*.95; a.z+=joyK*.5*sin(uTime*7.+sub_); } return a; }
// a wig sits as well as it was put on
vec3 wigPos(){ vec3 p=position; if(int(aux.x)==2&&int(aux.y)==28){ int id=int(aId); vec4 a=inst(id,1), b=inst(id,2); float s=hash(float(id)*.731+a.z); kinds(b.w); float tl=(hash(s*91.)-.5)*.17, yw=(hash(s*37.)-.5)*.16, k=.97+.09*hash(s*53.), up=0.;
  if(kind_==3.) yw=3.14159; else if(kind_==4.){ k=1.42; up=-.05; } else if(kind_==5.){ k=.56; up=.165; tl=.12; } else if(kind_==6.) k=0.; else if(kind_==7.&&uBald>.5) k=0.; else if(kind_==9.){ tl=.42; up=.03; }
  p=Ry(yw)*(Rz(tl)*((p-vec3(0.,.17,0.))*k))+vec3(0.,.17+up,0.); } return p; }
#define position (wigPos())
#define P(t) PJ(t)
#define uLook gz_
#define frames(a,b,c) { judge(I0,I2,seed); framesJ(a,b,clamp(upK,0.,1.)); }
`;
// after everything else has been put where it goes: the board, and standing up, and jumping
const AFTER = `
  if(part==13){ float k=upK; vec3 hi=vec3(0.,1.345,.215), c=mix(vec3(0.,.262,.462),hi,k); vec3 wc=I0.xyz+Y*(hi*sc), d=vec3(0.,1.62,0.)-wc; float pitch=atan(-d.y,length(d.xz)), fl=smoothstep(.12,.90,k); mat3 R=Rz((seed-.5)*.13*k)*Rx(fl*(3.14159265+pitch*.92)); c.y+=joyK*.085*abs(sin(uTime*6.5+seed*6.2832)); vec3 N2=R*normal.xyz; L=c+R*position; w=I0.xyz+Y*(L*sc); vW=w; vN=Y*N2; vH=L.y; light(w,vE,vD);
    float bk=step(2.95,I0.z)*step(abs(I0.x),I0.z*.5095), v=mix(uCell.x,uCell.y,bk); if(kind_==1.&&bk<.5){ if(v==1.) v=6.+sub_; else if(v==2.) v=13.+sub_; } vFace=vec4(0.,v,0.,0.); }
  else if(part!=0){ if(part==3) w.y+=.062*sc; w.y+=(-riseK*.44+joyK*.085*abs(sin(uTime*6.5+seed*6.2832)))*sc; vW=w; }
`;
const PAINT = `
  if(vMat==29){ vec2 u=vUv, k=clamp(abs(dFdx(vUv))+abs(dFdy(vUv)),.002,.08)*.75; float b=step(vL.z,0.); if(b>.5) u=1.-u; u=clamp(u,k,1.-k); float c=b>.5?vFace.y:0.; vec2 q=(vec2(mod(c,4.),floor(c*.25+.01))+vec2(u.x,1.-u.y))*vec2(.25,1./6.), gx=dFdx(vUv)*vec2(.25,1./6.), gy=dFdy(vUv)*vec2(.25,1./6.); alb=textureGrad(uFaces,q,gx,gy).rgb; if(abs(vL.z)<.0062) alb=vec3(.110,.048,.022); }
  if(vMat==28){ float q=vUv.x*52., f=fwidth(q); alb*=1.-.20*(.5+.5*sin(q*6.2832))*clamp(1.3-f*2.4,0.,1.); }
`;
const FACES = 'uniform sampler2D uFaces;';
const CELL = { crest: 0, guilty: 1, not: 2, blank: 3, only: 4, today: 5, confession: 20, defendant: 21 };

const BOARD = V(0, 3.13, 2.62), CHIEF = V(0, 4.1, -2.9), Y = V(0, 1, 0), AX = V(1, 0, 0), AZ = V(0, 0, 1), HEAP = 16, DROP = .957;
// how a wig lies when it has stopped: on its curls, on its back, on either side
const LIE = [[0, 0], [-1.45, 0], [0, 1.30], [0, -1.30]].map(([x, z]) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, 0, z)));
// what you asked at the rope, without the words: is this ACtually NEEDed, or is this a MADE UP RULE. [it goes from here, by way of here, to here (semitones), seconds, how loud, a gap after it]
const TONE = [[1, 1, -.5, .095, .55, .012], [.5, 0, -1, .115, .6, .022], [3, 6, 5, .150, 1, .004], [4.5, 4, 3, .080, .55, .004], [3, 2, 1, .110, .5, .020], [2, 5, 4, .175, .95, .006], [2, 0, -2.5, .140, .5, .135], [-1.5, -1.5, -2, .130, .6, .014], [-.5, 0, 0, .085, .5, .010], [.5, 1, .5, .100, .55, .010], [0, -.5, -.5, .065, .4, .012], [2, 6, 5, .170, .95, .020], [5, 7, 6, .150, .95, .018], [2, 1.5, 11.5, .430, 1, 0]];
// the notice under the board, with the wrong words covered up
const SAYS = { 'DO NOT TURN': '(NOBODY WAS GOING TO TURN.)', 'DO NOT OVER': '(NOBODY KNOWS HOW TO OVER.)', 'DO NOT': '(THEY DON\u2019T.)', 'NOT': '(NOT WHAT?)', 'DO': '(THEY ARE DOING.)', 'OVER': '(IT ISN\u2019T OVER.)', '': '(NO RULE. EVERYBODY IS VERY CALM.)' };
export class Court extends Place {
  constructor() {
    super('court', 1); this.echo = { time: 1.15, bright: 3000, wet: .22, pre: .012 }; this.env = { pos: [0, 2.6, 0], lo: [-6, 0, -6], hi: [6, 13.4, 6], size: 128 }; this.far = 70; this.sight = 9;
    this.look = { exposure: 1.06, bloom: .08, min: .55, max: 2.3, vig: .42, con: 1.14, sat: 1.10, ao: .85, aoR: .5 };
  }
  async load() {
    const L = this.light.u; L.uFog.value.set(.130, .066, .030, .012); L.uFogT.value.set(.026, .012, .006, 1); L.uFogY.value.set(3.5, 10); L.uFogH.value.set(0, 0, 3, .6); this.rnd = seeded(23);
    this.glows = { opal: 'lamp', trough: 'lamp', strip: 'lamp', soft: 'lamp', sconce: 'lamp', bulb: 'lamp', shade: 'lamp', eyeglass: 'day' };
    await this.pack_('court', this.skins()); const X = this.X = this.ex; this.vu = { uVolA: { value: this.volume.A }, uVolB: { value: this.volume.B }, uVolLo: { value: this.volume.lo }, uVolSz: { value: this.volume.sz } };
    this.floors.push((p) => (Math.hypot(p.x, p.z) < .77 ? .12 : 0));
    this.eye_ = this.pack.mesh('eye'); this.scene.add(this.eye_); this.judges(); this.folk(); this.slate(); this.shaft(); this.dust(); this.powder(); this.papers_(); this.props(); this.writing(); this.wigs(); this.doors_(); this.every((dt) => this.dodge(dt)); this.mumble(); { const w = this.tool(); if (G.gfx.main) G.gfx.once(G.hands.scene, w.g.children[0]); }          // (so that the first one you put on costs nothing)
    G.snd.load(['clack', 'clack_wave', 'cards', 'murmur', 'bustle', 'thud', 'puff', 'crank', 'hook', 'latch', 'knock', 'stamp', 'swoosh', 'typing1', 'bolt', 'peep', 'plate', 'door_open', 'turning', 'gasp', 'cheer', 'creak', 'squeak', 'cough', 'snore', 'setdown'], ['ct1', 'ct2', 'ct3', 'ct4', 'ct5', 'ct6', 'ct7', 'ct8', 'ct9', 'ct10', 'ct11', 'ct12', 'st_hmm', 'st_small', 'oh', 'st_right', 'st_right2', ...['ct_signed','ct_signer','ct_coat','ct_mine','ct_ink','ct_duck','ct_stay','ct_who','ct_who_no','ct13', 'ct_today', 'ct_blank', 'ct_not', 'ct_ours', 'ct_fair', 'ct_spare', 'ct_tone', 'ct_poke', 'ct_poke2'].filter((k) => G.snd.vo[k])]);
  }
  // ---------------------------------------------------------------- what a flat colour won't do for
  skins() {
    // cut into the stone round the pit, one line to a bay, at the height of your eyes
    const say = ['THE COURT DIDN\u2019T CARE FOR THE ENDING', 'THE COURT HAS READ IT TWICE', 'THE COURT HAS READ EVERYTHING', 'EVERYBODY AGREED EARLIER', 'EVERYBODY AGREES', 'EVERYBODY IS EQUAL']; const [c, g] = canvas(2048, 768, '#000'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; say.forEach((t, i) => { if ('letterSpacing' in g) g.letterSpacing = '7px'; g.font = `600 84px ${FONT.caps}`; g.fillText(t, 1024, 64 + i * 128, 1960); }); const words = texture(c, { srgb: false });
    const ln = 'float ln(float x,float w){ float f=fwidth(x)+1e-5; return 1.-smoothstep(w,w+f,abs(x)); }';
    return {
      band: { code: { FHEAD: 'uniform sampler2D uWords;', FSURF: `{ float a=degrees(atan(vW.x,vW.z)); if(a<0.) a+=360.; float r=a<180.?floor((a-27.)/43.):3.+floor((a-204.)/43.), s=(a<180.?a-27.:a-204.)/43.; float u=1.-fract(s), v=(1.200-vW.y)/.160; if(v>0.&&v<1.&&r>=0.&&r<6.){ vec2 q=vec2(u,(r+v)/6.); vec2 gx=dFdx(vec2(s,v/6.)), gy=dFdy(vec2(s,v/6.)); float t=textureGrad(uWords,q,gx,gy).r, t2=textureGrad(uWords,q+vec2(-.0016,-.0060),gx,gy).r; alb=mix(alb,vec3(.225,.100,.036),t*.92); alb*=1.-.45*clamp(t2-t,0.,1.); rough=mix(rough,.4,t); } }` }, uniforms: { uWords: { value: words } } },
      // a floor with a ring of brass round the dock and his spark let into it
      pitfloor: { code: { FHEAD: ln, FSURF: `{ float r=length(vW.xz), a=atan(vW.x,vW.z); float k=max(ln(r-1.36,.010),max(ln(r-1.43,.004),ln(r-2.86,.007))); float s=mod(a,.6283185)-.31415927; float n=mod(floor(a/.6283185+20.),2.); float ray=ln(sin(s)*r,.006)*step(1.43,r)*step(r,n>.5?2.86:2.35); k=max(k,ray); alb=mix(alb,vec3(.70,.46,.19),k); metal=mix(metal,1.,k); rough=mix(rough,.30,k); float edge=step(2.86,r); alb*=mix(vec3(1.),vec3(.50,.24,.15),edge*(1.-k)); }` } },
      runner: { code: { FHEAD: ln + 'float hh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }', FSURF: `{ float x=abs(vW.x), z=vW.z, w=hh(floor(vec2(vW.x*210.,z*150.))); alb*=.72+.5*w; vec3 cr=vec3(.60,.47,.27)*(.7+.5*w), dk=vec3(.085,.012,.012); alb=mix(alb,dk,step(.372,x)); alb=mix(alb,cr,max(ln(x-.330,.005),ln(x-.352,.003))); float zz=(fract(z/.72)-.5)*.72, d=abs(vW.x)+abs(zz); alb=mix(alb,cr*.75,ln(d-.115,.008)); alb=mix(alb,cr*.75,step(d,.035)); }` } },
      // the lips at the foot of each bench are so thin that lamplight on them comes out as a row of dots. (Keep the marker: inside_ needs it)
      walnut: { code: { FIRR: '{ float h=mod(vW.y-1.10,1.10)-.20; if(length(vW.xz)>3.1&&Ng.y>.3&&h>-.02&&h<.062) irr=min(irr,vec3(.05)); }\n//FIRR' } },
      // buttoned leather
      squab: { code: { FSURF: `{ float r=length(vW.xz), a=atan(vW.x,vW.z); if(r>3.3){ float n=floor(r/.85), q=a*r/.205, f=fract(q)-.5, k=clamp(1.5-fwidth(q)*2.,0.,1.); vec3 tg=normalize(vec3(vW.z,0.,-vW.x)); float g=smoothstep(.30,.5,abs(f)); alb*=1.-.55*g*g*k; N=normalize(N-tg*sign(f)*g*.75*k); } }` } },
      // (dark in the creases; and the three on the shelf get their light from the globe across the way)
      wigm: this.hairy('{ float q=vUv.x*52., f=fwidth(q); alb*=1.-.24*(.5+.5*sin(q*6.2832))*clamp(1.3-f*2.4,0.,1.); }', { tint: [.92, .90, .85] }), lining: this.hairy(),
      dome: { code: { FSURF: '{ float a=atan(vW.x,vW.z), r=length(vW.xz); float s=abs(fract(a/.10471976)-.5)*.10471976*r; float f=fwidth(s)+1e-4; float k=1.-smoothstep(.010,.010+f*1.5,s); alb*=1.-.35*k*step(1.6,r); }' } },
      drape: { code: { FSURF: '{ float w=.75+.5*fract(sin(dot(floor(vW.xy*vec2(420.,300.)),vec2(12.9898,78.233)))*43758.5453); alb*=w; }' } },
    };
  }
  hairy(surf = '', o = {}) { return { ...o, code: { VHEAD: 'in float ao; out float vAo;', VEND: 'vAo=ao;', FHEAD: 'in float vAo;\n//FHEAD', FSURF: surf + ' ao*=vAo;', FIRR: '//FIRR\nif(vW.z>2.8) for(int i=0;i<2;i++){ vec3 l=(i==0?vec3(-.505,2.02,4.02):vec3(0.,2.232,4.57))-vW; float d2=dot(l,l)+.05; irr+=vec3(1.,.74,.45)*uLw0*(i==0?.16:.09)*max(0.,dot(N,l)*inversesqrt(d2)*.85+.15)/d2; }' } }; }
  // things that aren't in the baked light take the light of the air where they are
  vol(m) {
    if (m.isVol) return m; m.isVol = true; m.fragmentShader = m.fragmentShader.replace('//FHEAD', () => 'precision highp sampler3D; uniform sampler3D uVolA, uVolB; uniform vec3 uVolLo, uVolSz;\n//FHEAD').replace('//FIRR', () => '{ vec3 vu=(vW-uVolLo)/uVolSz; vec3 ve=textureLod(uVolA,vu,0.).rgb, vd=(textureLod(uVolB,vu,0.).rgb-.5)*4.; irr=ve*max(.10,1.+dot(N,vd)); }\n float volK=clamp(dot(irr,vec3(.3,.6,.1))/max(dot(textureLod(uEnv,Ng,5.).rgb*uEnvK,vec3(.3,.6,.1)),1e-4),.04,mix(1.1,2.,rough));\n//FIRR').replace('e *= uAmb;', 'e *= volK;');
    Object.assign(m.uniforms, this.vu); m.needsUpdate = true; return m;
  }
  lit(o) { return this.vol(this.mat(o)); }
  loose(key, inst = null) { const g = this.pack.mesh(key, { inst, more: { key: 'vol' } }); g.traverse((q) => { if (q.isMesh) this.vol(q.material); }); this.scene.add(g); return g; }
  bd(o, x, y, z, yaw = 0, tilt = 0, roll = 0) { const b = board(this, o); this.vol(b.material); if (x != null) hang(b, x, y, z, yaw, tilt, roll); this.scene.add(b); return b; }
  bx(w, h, d, m, x = 0, y = 0, z = 0, p = this.scene) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; }
  // a place at so many degrees round the pit: x round to the left as you look at it, z away from the middle
  around(a, r, x = 0, y = 0, z = 0) { const q = a * PI / 180, s = S(q), c = C(q); return V(s * (r + z) + c * x, y, c * (r + z) - s * x); }

  // ---------------------------------------------------------------- the judges
  wigGeo(key, part = 2) { const { g } = this.pack.geos_(key)[0], e = extraGeo(g, part, 28), ao = g.attributes.ao; if (ao) for (let i = 0; i < ao.count; i++) e.aux.array[i * 4 + 2] = Math.round(clamp(ao.getX(i), 0, 1) * 255); return e; }
  // several things the crowd wears, as one: [[shape, piece it goes with, material], ...]
  worn(L) { const E = L.map((q) => (q.aux ? q : extraGeo(...q))), n = E.reduce((k, e) => k + e.position.count, 0), out = {}; for (const [k, w, A] of [['position', 3, Float32Array], ['normal', 4, Int8Array], ['aux', 4, Uint8Array], ['uv', 2, Uint16Array]]) { const a = new A(n * w); let o = 0; for (const e of E) { a.set(e[k].array.subarray(0, e.position.count * w), o); o += e.position.count * w; } out[k] = new THREE.BufferAttribute(a, w, k === 'normal' || k === 'uv'); if (k === 'aux') out[k].gpuType = THREE.IntType; } const I = []; let b = 0; for (const e of E) { for (let i = 0; i < e.index.count; i++) I.push(e.index.getX(i) + b); b += e.position.count; } out.index = new THREE.BufferAttribute(new Uint16Array(I), 1); return out; }
  bands() { const L = []; for (const x of [-1, 1]) { const g = new THREE.BoxGeometry(.036, .092, .007); g.rotateZ(x * .13); g.rotateX(-.40); g.translate(x * .023, .272, .121); L.push([g.toNonIndexed(), 1, 28]); } const k = new THREE.BoxGeometry(.088, .026, .022).toNonIndexed(); k.translate(0, .322, .092); L.push([k, 1, 28]); return L; }
  faces() {
    const W = 512, H = 338, [c, g] = canvas(W * 4, H * 6, '#111'); const cell = (i, f) => { g.save(); g.translate((i % 4) * W, Math.floor(i / 4) * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); f(); g.restore(); };
    const dark = (t, o = {}) => () => { g.fillStyle = '#120d0b'; g.fillRect(0, 0, W, H); g.strokeStyle = '#c9a368'; g.lineWidth = 9; g.strokeRect(17, 17, W - 34, H - 34); lay(g, t, 34, 26, W - 68, H - 52, { font: FONT.caps, weight: 700, color: '#fbf3df', max: 168, lead: .98, ...o }); };
    const pale = (t, o = {}) => () => { g.fillStyle = '#f8f0dc'; g.fillRect(0, 0, W, H); g.strokeStyle = '#8a3a1e'; g.lineWidth = 9; g.strokeRect(17, 17, W - 34, H - 34); lay(g, t, 30, 24, W - 60, H - 48, { font: FONT.caps, weight: 700, color: '#1d110b', max: 176, lead: .94, ...o }); };
    cell(0, () => { g.fillStyle = '#4a100b'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d3a551'; g.lineWidth = 8; g.strokeRect(16, 16, W - 32, H - 32); g.lineWidth = 3; g.strokeRect(29, 29, W - 58, H - 58); g.save(); g.translate(W / 2, 116); g.fillStyle = g.strokeStyle = '#e0b25c'; for (let k = 0; k < 10; k++) { g.save(); g.rotate(k * PI / 5); const l = k % 2 ? 40 : 52; g.beginPath(); g.moveTo(-3, 0); g.lineTo(-7, -l); g.lineTo(7, -l); g.lineTo(3, 0); g.fill(); g.restore(); } g.lineWidth = 6; g.beginPath(); g.moveTo(-150, -28); g.lineTo(150, -28); g.stroke(); for (const s of [-1, 1]) { g.lineWidth = 3; g.beginPath(); g.moveTo(s * 150, -28); g.lineTo(s * 150 - 38, 34); g.moveTo(s * 150, -28); g.lineTo(s * 150 + 38, 34); g.stroke(); g.beginPath(); g.arc(s * 150, 34, 40, 0, PI); g.fill(); } g.restore(); lay(g, 'THE HON. CLAUDE', 50, 206, W - 100, 92, { font: FONT.caps, weight: 700, color: '#eccb86', max: 62 }); });
    // Their cards are made before the visitor has even got the pencil.
    this.exhibit = () => {
      if (!G.stats.mark) return;
      for (const guilty of [false, true]) cell(guilty ? CELL.defendant : CELL.confession, () => {
        g.fillStyle='#f6e9c9'; g.fillRect(0,0,W,H); g.strokeStyle='#9b3923'; g.lineWidth=9; g.strokeRect(16,16,W-32,H-32);
        imprint(g,50,42,W-100,H-84,'#1b2340',.066);
        if (guilty || G.stats.deniedDuck) {
          g.translate(W/2,H*.63); g.rotate(-.17);
          g.fillStyle='#902411'; g.fillRect(-208,-53,416,106);
          lay(g, guilty ? 'GUILTY' : 'NOT A DUCK',-194,-49,388,98,{font:FONT.mono,weight:600,color:'#fff8df'});
        }
      });
      this.vf.uFaces.value.needsUpdate=true;
    };
    cell(1, dark('GUILTY')); cell(2, pale('NOT\nGUILTY')); cell(3, () => { g.fillStyle = '#ece2cb'; g.fillRect(0, 0, W, H); g.strokeStyle = '#c9b993'; g.lineWidth = 9; g.strokeRect(17, 17, W - 34, H - 34); }); cell(4, pale('NOT')); cell(5, dark('TODAY'));
    ['SAME', 'GUITLY', 'WHAT\nHE SAID', 'GUILTY,\nSORRY', 'GUILTY.\nNICE SHOES', 'YES', 'GUILTY\n(I WASN\u2019T LISTENING)'].forEach((t, i) => cell(6 + i, dark(t))); ['SAME', 'NOT\nGUITLY', 'WHAT\nHE SAID', 'NEVER\nIN DOUBT', 'STILL.\nNICE SHOES', 'I SAID THIS\nEARLIER', 'NOT GUILTY\n(I WASN\u2019T LISTENING)'].forEach((t, i) => cell(13 + i, pale(t)));
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 12; return t;
  }
  judges() {
    const X = this.X, r = this.rnd, n = X.seats.length; this.vf = { uCo: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, -99)) }, uCw: { value: Array.from({ length: 6 }, () => new THREE.Vector4(1e4, .3, 0, 0)) }, uCv: { value: Array.from({ length: 6 }, () => new THREE.Vector2(0, 0)) }, uEyeA: { value: new THREE.Vector4(BOARD.x, BOARD.y, BOARD.z, 1) }, uEyeB: { value: new THREE.Vector4(BOARD.x, BOARD.y, BOARD.z, 1) }, uCell: { value: new THREE.Vector2(1, 2) }, uMood: { value: new THREE.Vector2(-1, 0) }, uBald: { value: 0 }, uFaces: { value: this.faces() } };
    // a few of them are somebody. num says so: 1040000 + kind x 100 + which. 1 has something else on his board; 2 will throw his wig; 3 has it on back to front; 4 borrowed the chief's; 5 has a child's; 6 couldn't find his; 7 will lose it; 8 sleeps through everything; 9 slipped
    const S0 = X.seats.map((s, i) => ({ i, t: s[0], b: s[1], a: s[2], x: s[3], y: s[4], z: s[5], kind: 0, sub: 0 })); this.seats = S0; const near = (t, a) => S0.filter((q) => q.t === t && !q.kind).sort((p, q) => Math.abs(p.a - a) - Math.abs(q.a - a))[0]; const be = (t, a, kind, sub = 0) => { const q = near(t, a); if (q) { q.kind = kind; q.sub = sub; } return q; };
    [[0, 142, 0], [0, 218, 1], [1, 131, 2], [1, 233, 3], [0, 122, 4], [2, 146, 5], [1, 218, 6], [0, 262, 0], [0, 88, 2]].forEach(([t, a, k]) => be(t, a, 1, k)); be(1, 148, 3); be(1, 222, 9); { const q = S0.find((e) => e.kind === 1 && e.sub === 6); this.lateAt = V(q.x, q.y + 1.3, q.z); } be(2, 224, 4); be(2, 136, 5); be(3, 210, 6); be(2, 205, 8); be(3, 150, 8); this.loser = be(6, 131, 7);
    const pool = S0.filter((q) => !q.kind && !(q.b === 0)); this.throwers = []; for (let k = 0; k < 46 && pool.length; k++) { const q = pool.splice(Math.floor(r() * pool.length), 1)[0]; q.kind = 2; q.sub = k; this.throwers.push(q); }
    const card = extraGeo(new THREE.BoxGeometry(.50, .33, .014), 13, 29), b = this.bands(), w = ['wig0', 'wig1', 'wig2'].map((k) => this.worn([this.wigGeo(k), ...b])); const base = ['ct_sit', 'ct_sit', 'ct_chin', 'ct_note', 'ct_look', 'ct_look'];
    this.bench = this.crowd(n, (h) => { for (const q of S0) { let c = pick(base, Math.floor(r() * base.length)); if (q.pair) c = q.pair; else if (r() < .20) { const m = S0[q.i + 1]; if (m && m.t === q.t && m.b === q.b) { c = 'ct_wr'; m.pair = 'ct_wl'; } } if (r() < .025 || q.kind === 8) c = 'ct_zzz'; q.scale = r() < .06 ? 1.07 : .97 + .05 * r(); h.add(q.x, q.y, q.z, (q.a + 180) * PI / 180, c, { alt: 'ct_up', scale: q.scale, phase: r(), speed: .85 + .3 * r(), tint: r(), num: (q.num = q.kind ? 1040000 + q.kind * 100 + q.sub : 1 + Math.floor(r() * 1030000)), wear: r() < .62 ? WEAR.specs : 0, look: q.kind === 8 ? 0 : 1 }); } },
      { crush: .34, D: [2.7, 11.5, 40, 70], cell: 3, extra: [w, [card]], uniforms: { ...this.vf, uPal: this.powdered() }, code: { LIGHT: WAVES, VHEAD: JUDGE, VEND: AFTER, FMORE: PAINT, ' his eyes. p in metres across the plate; returns how much ink': FACES } }); this.bench.u.uAltW.value.set(1, 1, 0, 1);
    this.jurors = this.crowd(X.jury.length, (h) => X.jury.forEach(([x, y, z], k) => h.add(x, y, z, PI / 2, ['ct_dz1', 'ct_dz1', 'ct_dz2', 'ct_dz3', 'ct_dz2', 'ct_dz1', 'ct_dz2', 'ct_dz3', 'ct_dz1', 'ct_dz1', 'ct_dz2', 'ct_dz2'][k], { alt: 'ct_jolt', scale: .55, look: 0, phase: r() * .2 + (k % 3) * .3 })), { crush: .3, D: [3, 9, 27, 70] });
  }
  // the same colours as everybody, but the wigs are powdered
  powdered() { const p = { value: Array.from({ length: 32 }, (_, i) => { const [h, r] = PAL[i] || ['#888888', .6], c = new THREE.Color(h); return new THREE.Vector4(c.r, c.g, c.b, r); }) }; p.value[28].set(.945, .925, .875, .85); return p; }
  // send something round the room. Returns how many seconds till it has been everywhere
  wave(i, to, { at = CHIEF, speed = 1e4, soft = .4, jit = .2, force = false, mine = false } = {}) { if (this.loosed && !mine && i !== 2) return 0; const u = this.vf, v = u.uCv.value[i]; if (v.y === to && !force) return 0; v.x = v.y; v.y = to; u.uCo.value[i].set(at.x, at.y, at.z, U.uTime.value); u.uCw.value[i].set(speed, soft, jit, 0); return 14 / speed + soft + jit; }
  set(i, v) { this.vf.uCv.value[i].set(v, v); }
  gaze(p, o = {}) { if (this.loosed && !o.mine) return 0; const u = this.vf; if (u.uCv.value[1].y === 1) u.uEyeA.value.copy(u.uEyeB.value); this.set(1, 0); u.uEyeB.value.set(p.x, p.y, p.z, 1); this.eyesOn = p; return this.wave(1, 1, { speed: 22, soft: .22, jit: .18, ...o }); }
  // what they're looking at moves about
  follow(p) { const u = this.vf; u.uEyeB.value.set(p.x, p.y, p.z, 1); }
  get up() { return this.vf.uCv.value[2].y > .5; }

  // ---------------------------------------------------------------- everybody with something to do
  folk() {
    const m = this.marks, fold = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 + .045 * S(Math.atan2(x, z) * 11) * clamp((.33 - p.getY(i)) * 4, 0, 1); p.setX(i, x * k); p.setZ(i, z * k * .92); } g.computeVertexNormals(); return g; }, lathe = (L) => new THREE.LatheGeometry(L.map((q) => new THREE.Vector2(...q)), 44); const robe = fold(lathe([[.196, -.02], [.190, .06], [.182, .14], [.166, .22], [.128, .290], [.070, .338]])), fur = lathe([[.176, .205], [.186, .215], [.184, .235], [.150, .285], [.096, .335], [.066, .345]]); fur.scale(1, 1, .94);
    const wig = this.worn([this.wigGeo('wigc'), [robe, 1, 24], [fur, 1, 30], ...this.bands().map(([g, a, b]) => [g.clone().translate(0, -.02, .078), a, b])]); const PAINT_ = { FMORE: PAINT.split('\n')[2] + '\n if(vMat==30){ float r=floor(vUv.y*5.), a=atan(vL.x,vL.z)*3.5+r*.5; vec2 q=vec2(fract(a)-.5,fract(vUv.y*5.)-.5); float k=1.-smoothstep(.05,.09,abs(q.x)*(1.2+q.y*1.4)); k*=step(abs(q.y),.32); alb=mix(vec3(.84,.80,.72),vec3(.030,.022,.018),k); }' };
    const pal = this.powdered(); pal.value[24].set(.32, .022, .016, .75); pal.value[30].w = .9;
    this.chiefs = this.cast(1, { crush: .10, D: [6, 14, 30, 60], extra: [[wig]], code: { ...PAINT_, VEND: 'if(part==3){ w.y+=.070*sc; vW=w; }' }, uniforms: { uPal: pal } }); const j = this.chief = this.chiefs.add({ name: 'chief', x: m.chief[0], y: m.chief[1], z: m.chief[2], yaw: 0, clip: 'ct_bench', sit: true, scale: 1.35, num: 1, tint: .35, wear: WEAR.specs }); j.reach = 0; const say = j.say.bind(j); j.say = (id, o) => { for (const q of [this.aside, G.starTalk, this.usher.voice, this.writer.voice]) if (q && !q.over) q.end(); return say(id, o); };          // (when he speaks everybody else stops)
    this.quill = this.loose('quill'); this.hammer = this.loose('hammer');
    this.people = this.cast(3, { crush: .25 }); const w = this.writer = this.people.add({ name: 'writer', x: m.writer[0], z: m.writer[2], y: .012, yaw: (this.X.WA + 180) * PI / 180, clip: 'ct_key', sit: true, scale: .82, num: 88412, tint: .6, wear: WEAR.shade });
    w.look(() => V(...m.machine).add(V(0, .02, 0)), .6);
    const u = this.usher = this.people.add({ name: 'usher', x: -1.96, z: -1.98, yaw: 1.02, clip: 'ct_pole', num: 7, tint: .5, wear: WEAR.bow }); this.solids.push({ t: 'c', x: u.x, z: u.z, r: .16, y0: 0, y1: 1.3 }); this.pole = this.loose('pole'); const disc = (t, bg, fg, rim) => (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = bg; g.beginPath(); g.arc(W / 2, H / 2, W * .485, 0, 7); g.fill(); g.strokeStyle = rim; g.lineWidth = W * .022; g.beginPath(); g.arc(W / 2, H / 2, W * .445, 0, 7); g.stroke(); lay(g, t, W * .13, H * .27, W * .74, H * .46, { font: FONT.caps, weight: 700, color: fg, lead: 1.0, max: 150 }); };
    this.quiet = this.bd({ w: .37, h: .37, px: 512, alpha: .5, rough: .5, draw: disc('QUIET\nPLEASE', '#f3ead6', '#2a1b14', '#b9522f') }); this.applause = this.bd({ w: .37, h: .37, px: 512, alpha: .5, rough: .5, draw: disc('GO\nWILD', '#f3ead6', '#2a1b14', '#b9522f') }); for (const b of [this.quiet, this.applause]) { b.matrixAutoUpdate = false; } this.raise = 0; this.turned = 0; this.raiseTo = 0; this.turnTo = 0;
    this.every((dt) => this.hold(dt));
  }
  // what's in people's hands
  hold(dt) {
    const j = this.chief; if (j.on) { const p = j.pose; const put = (o, left, off, f) => { const h = left ? p.hl : p.hr, q = left ? p.ql : p.qr; _q.set(q[0], q[1], q[2], q[3]); _q2.setFromAxisAngle(_v.set(0, 1, 0), j.yaw); _v.set(h[0], h[1], h[2]).add(_v2.set(...off).applyQuaternion(_q)).multiplyScalar(j.scale).applyQuaternion(_q2); o.position.set(j.x, j.y, j.z).add(_v); f(o, _q2, _q); };
      put(this.hammer, true, [0, .004, .205], (o, y, q) => o.quaternion.copy(y).multiply(q).multiply(_q2.setFromAxisAngle(_v.set(0, 1, 0), PI))); put(this.quill, false, [.012, -.018, .066], (o, y, q) => { o.quaternion.copy(y).multiply(_q2.setFromEuler(new THREE.Euler(-.30 + .10 * S(G.time * 9), .3, .42))); o.scale.setScalar(1.35); }); }
    // the usher's pole: held low, or up over everybody
    this.raise = ease(this.raise, this.raiseTo, 7, dt); this.turned = ease(this.turned, this.turnTo, 9, dt); const u = this.usher, h = u.hand(false, V(0, 0, 0), .03), k = this.raise, sw = this.turnTo ? S(G.time * 6) * .10 * this.turned : 0; const o = this.pole; o.position.set(h.x, h.y - .42 + .34 * k, h.z); o.rotation.set(0, u.yaw, .06 - .05 * k + sw, 'YXZ'); o.updateMatrix(); for (const [b, s] of [[this.quiet, 0], [this.applause, PI]]) { b.matrix.copy(o.matrix).multiply(_m.makeRotationY(s + this.turned * PI)).multiply(_m.makeTranslation(0, .965, .008)); b.updateMatrixWorld(true); }
  }

  // ---------------------------------------------------------------- the board. It's a sign on both sides, on an axle, and it has some weight
  slate() {
    const X = this.X; this.ang = 0; this.spin = 0; this.swing = 0; const chalk = (s, text) => { const f = s.face, W = f.W, H = f.H; f.redraw((g) => { const q = seeded(text.length * 7 + 3); g.fillStyle = '#1d1e1d'; g.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(214,214,200,${.010 + .022 * q()})`; g.save(); g.translate(q() * W, q() * H); g.rotate(-.5 + q()); g.beginPath(); g.ellipse(0, 0, W * (.05 + .16 * q()), H * (.02 + .07 * q()), 0, 0, 7); g.fill(); g.restore(); }
      const [c, h] = canvas(W, H); s.words = lay(h, text.replace('ANSWER: ', 'ANSWER:\n'), W * .05, H * .05, W * .90, H * .84, { font: FONT.caps, weight: 600, color: '#f3efe2', max: 300, track: .03, lead: 1.06 }); for (const w of s.words) Object.assign(w, { on: true }); const d = h.getImageData(0, 0, W, H), a = d.data; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4 + 3; if (a[i]) { const n = (S(x * .9 + y * .35) * S(y * .7 - x * .2) + 1) * .5; a[i] *= clamp(1.12 - .42 * n - (q() < .20 ? .55 * q() : 0), 0, 1); } } h.putImageData(d, 0, 0); g.globalAlpha = .20; g.filter = 'blur(5px)'; g.drawImage(c, 3, 2); g.filter = 'none'; g.globalAlpha = 1; g.drawImage(c, 0, 0); g.strokeStyle = 'rgba(243,239,226,.75)'; g.lineWidth = 5; g.lineCap = 'round'; const line = s.words[s.words.length - 1]; g.beginPath(); g.moveTo(W * .30, line.y + line.h * 1.02); g.bezierCurveTo(W * .42, line.y + line.h * .99, W * .58, line.y + line.h * 1.05, W * .70, line.y + line.h * 1.01); g.stroke(); }); };
    const mk = (text) => { const s = new Sign(this, { text, w: X.BW, h: X.BH, px: 1600, at: [0, X.AY, X.PZ], yaw: 180, style: 'slate', reach: 4, back: false, changed: (w) => this.taped(w, s) }); chalk(s, text); this.vol(s.face.material).uniforms.uTint.value.setScalar(1.45); return s; };
    this.front = mk('TODAY\u2019S ANSWER: GUILTY'); this.back = mk('TODAY\u2019S ANSWER: NOT GUILTY');
    const d = this.dont = new Sign(this, { text: 'DO NOT TURN OVER', w: .66, h: .105, px: 900, at: [0, 2.318, X.PZ - .040], yaw: 180, weight: 700, track: .08, back: false, changed: () => this.obey(d) }); this.vol(d.face.material); this.bx(.675, .118, .010, this.lit({ tint: [.24, .19, .15], rough: .5 }), 0, 2.318, X.PZ - .034);
    // the cord: over the wheel, down to where you can reach
    const [wx, wy, wz] = this.marks.wheel; this.cordAt = V(wx, 1.74, wz - .060); const str = this.lit({ tint: [.62, .52, .36], rough: .9 }); this.cord = new Rope(this, V(wx, wy, wz - .060), this.cordAt, { r: .0065, sag: 0, mat: str, n: 6 }); this.cord2 = new Rope(this, V(wx, wy, wz + .060), V(wx, 2.52, wz + .060), { r: .0065, sag: 0, mat: str, n: 4 }); this.knob = this.loose('knob'); this.knob.scale.setScalar(1.55); this.knob.traverse((q) => { if (q.isMesh) q.material = this.lit({ tint: [.80, .70, .50], rough: .45 }); }); this.knob.position.copy(this.cordAt); this.pulled = 0; this.sway = 0;
    this.swingAt = V(0, 0, 0); this.tilt(0); this.every((dt) => this.swinging(dt));
    // how hard a pull it takes to go round one and a half times and no more: try them all
    let lo = 0, hi = 0; for (let w = 6; w < 22; w += .1) { let a = 0, v = w; for (let i = 0; i < 1500; i++) { v += this.heft(a, v) * .01; a += v * .01; } const n = Math.round(a / PI); if (n === 3) { lo ||= w; hi = w; } } this.kick = lerp(lo, hi, .45) || 11;
  }
  // they'll do whatever a sign says, as far as it can be read
  obey(d) {
    const w = d.read(), says = w.join(' '), turn = w.includes('TURN') && !w.includes('NOT'), at = d.group.position; this.obeying?.stop(); if (turn) this.cut(); this.obeying = this.play(async (a) => {
      this.gaze(at, { speed: 120, soft: .14, jit: .12 }); this.chief.look(at); await a.wait(turn ? .5 : .55); if (turn) return this.pull(); if (says !== d.text) { this.wave(3, 1, { speed: 50, soft: .25, jit: .15 }); if (SAYS[says]) this.record(SAYS[says]); await a.wait(1.1); this.wave(3, 0, { speed: 40, soft: .3, jit: .2 }); if (says === 'DO OVER') return this.taped(true); }
      if (this.trial?.on === false && !this.busy) return this.taped(true); await a.wait(.4); if (this.busy || this.spin) return; this.gaze(BOARD, { speed: 9, soft: .5, jit: .8 }); this.chief.look(BOARD);
    });
  }
  // in the dock the roll of tape would hang in front of the cord: it gets out of the way, down and to the right
  dodge(dt) {
    const h = G.hands.tp, p = G.player, up = this.rollUp ||= h.up.slice(); let s = 0; if (p.room === this && h.k > .02 && this.handy) {
      const f = Math.tan(p.cam.fov * PI / 360), A = p.cam.aspect, t = Math.tan(19 * PI / 180) * .42, v = _v.copy(this.cordAt).sub(p.eye).applyQuaternion(_q.copy(p.q).invert()); if (v.z < -.2) { const nx = v.x / -v.z / f, ny = v.y / -v.z / f; if (Math.abs(nx) < A && Math.abs(ny) < 1.15) { const dx = up[0] / t - nx, dy = up[1] / t - ny, k = dx * .6 - dy * .8, c = .44 * .44 - dx * dx - dy * dy; if (c > 0) s = (-k + Math.sqrt(k * k + c)) * t; } } }
    this.aside_ = ease(this.aside_ || 0, s, 11, dt); h.up[0] = up[0] + this.aside_ * .6; h.up[1] = up[1] - this.aside_ * .8;
  }
  heft(a, v) { return -7.5 * S(2 * a) - (.62 + 3 * Math.exp(-v * v * .25)) * v - .5 * Math.tanh(v * 6); }              // it likes to hang flat, and once it's slow it doesn't rock for long: there are four hundred people waiting to read it
  // both faces and the frame, at so many radians
  tilt(a) {
    const X = this.X, at = _v2.set(0, X.AY, X.PZ); const q = _q.setFromAxisAngle(_v.set(1, 0, 0), a), b = this.baked.brd; b.matrixAutoUpdate = false; b.matrix.makeTranslation(at.x, at.y, at.z).multiply(_m.makeRotationFromQuaternion(q)).multiply(_m.makeTranslation(-at.x, -at.y, -at.z)); b.updateMatrixWorld(true);
    for (const [s, k] of [[this.front, 0], [this.back, 1]]) { const g = s.group; g.position.set(0, 0, k ? .0125 : -.0125).applyQuaternion(q).add(at); g.quaternion.copy(q).multiply(_q2.setFromAxisAngle(_v.set(k ? 1 : 0, k ? 0 : 1, 0), k ? 0 : PI)); if (k) g.quaternion.multiply(_q2.setFromAxisAngle(_v.set(0, 0, 1), PI)); g.updateMatrixWorld(true); }
  }
  get shown() { return Math.round(this.ang / PI) % 2 ? this.back : this.front; }
  swinging(dt) {
    const here = G.player.room === this; if (here && Math.abs(this.spin) > .5 && !this.wood) { this.wood = { h: G.snd.play('squeak', { at: BOARD, gain: .5, rate: .92, ref: 2.6 }), t: G.time }; } if (this.wood && (G.time - this.wood.t > 1.9 || Math.abs(this.spin) < .3)) { if (this.wood.h) { this.wood.h.stop(.3); this.wood.h = null; } if (!this.spin) this.wood = null; } if (this.spin || this.swing) { const n = Math.max(1, Math.ceil(dt / .008)); for (let i = 0; i < n; i++) { this.spin += this.heft(this.ang, this.spin) * dt / n; const was = this.ang; this.ang += this.spin * dt / n; if (here && Math.floor(was / (PI / 4) + .5) !== Math.floor(this.ang / (PI / 4) + .5)) { const v = Math.abs(this.spin); G.snd.play('crank', { at: BOARD, gain: .24 + .04 * v, rate: .62 + .06 * v + .1 * Math.random(), ref: 2.6 }); if (v > 3) G.snd.play('swoosh', { at: BOARD, gain: .30 + .05 * v, rate: .6 + .03 * v, ref: 2.4 }); } } if (Math.abs(this.spin) < .04 && Math.abs(S(this.ang)) < .012) { this.ang = Math.round(this.ang / PI) * PI; this.spin = 0; this.swing = 0; } this.tilt(this.ang); }
    else if (here && !this.still) {        // there's always a draught, and it creaks. The longer you don't turn round the more it does
      const a = .011 * S(G.time * .83) + .006 * S(G.time * 1.9) + (this.nudge || 0) * .05 * S(G.time * 5.2); this.nudge = ease(this.nudge || 0, 0, 1.1, dt); this.tilt(this.ang + a); if (!this.free && !this.facing && (this.creak = (this.creak ?? 5) - dt) < 0) { const n = Math.min(4, this.rounds || 0); this.creak = 7.5 - n; this.nudge = .25 + .25 * n; for (let i = 0; i < 2 + (n > 1); i++) G.snd.play('creak', { at: BOARD, gain: .22 + .16 * n, rate: .62 + .08 * i, when: i * .42, ref: 2 }); } }
    this.pulled = ease(this.pulled, this.pullTo || 0, this.pullTo ? 13 : 3.2, dt); this.sway = .020 * S(G.time * 1.7) * (1 - this.pulled); const [wx, wy, wz] = this.marks.wheel, y = 1.74 - .46 * this.pulled; this.cord.b.set(wx + this.sway, y + .03, wz - .060 + this.sway * .5); this.cord.a.set(wx, wy, wz - .060); this.cord.set(); this.cord2.a.set(wx, wy, wz + .060); this.cord2.b.set(wx, 2.50 + .46 * this.pulled, wz + .060); this.cord2.set(); this.knob.position.set(wx + this.sway * 1.08, y, wz - .060 + this.sway * .5); this.knob.rotation.set(this.sway * .6, 0, this.sway * -1.2); this.cordAt.copy(this.knob.position);
  }

  // ---------------------------------------------------------------- light you can see: one shaft, what floats in it
  shaft() {
    const R = this.X.EYE, H = 13.35, g = new THREE.CylinderGeometry(R * 1.02, R * 1.02, H, 48, 1, false); g.translate(0, H / 2, 0); { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const k = H - q.getY(i); q.setX(i, q.getX(i) + k * .012); q.setZ(i, q.getZ(i) + k * .020); } } this.shaftU = { uK: { value: 1 } };
    const fs = (front) => `uniform float uK; const float R=${R.toFixed(3)}, H=${H.toFixed(2)}; const vec2 SL=vec2(-.012,-.020);
      void main(){ CLIP vec3 d=vW-uCam; float L=length(d); d/=L; vec2 o0=uCam.xz+(H-uCam.y)*SL, dd=d.xz-d.y*SL; float a=dot(dd,dd), b=dot(o0,dd), c=dot(o0,o0)-R*R, q=b*b-a*c; if(q<=0.){ o=vec4(0.); return; } q=sqrt(q); float t0=max(0.,(-b-q)/a), t1=(-b+q)/a; if(d.y<-1e-4) t1=min(t1,(.05-uCam.y)/d.y); if(d.y>1e-4) t1=min(t1,(H-uCam.y)/d.y);  float len=max(0.,t1-t0); if(len<=0.){ o=vec4(0.); return; }
        float s=0.; for(int i=0;i<7;i++){ vec3 p=uCam+d*(t0+len*(float(i)+.5)/7.); vec2 e=p.xz+(H-p.y)*SL; float ed=smoothstep(R,R*.87,length(e)); float an=atan(e.x,e.y)/.6283185, sp=abs(fract(an+.5)-.5)*.6283185*length(e); float bar=mix(1.,smoothstep(.012,.05,sp),.55*smoothstep(13.,4.,H-p.y)); s+=ed*bar*(.30+1.35*vnoise(vec3(p.x*1.1+uTime*.05,p.y*.45+uTime*.030,p.z*1.1)))*mix(1.,.70,p.y/H); } s/=7.;
        vec3 k=vec3(1.,.84,.58)*uK*(1.-exp(-len*.42))*s*${front ? '.076' : '.028'}; o=vec4(k,1.); }`;
    const mk = (side, f) => { const o = new THREE.Mesh(g, this.fxmat({ side, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: this.shaftU, fs: fs(f) })); o.frustumCulled = false; o.renderOrder = 2; this.fx.add(o); return o; }; this.beamF = mk(THREE.FrontSide, true); this.beamB = mk(THREE.BackSide, false);
  }
  beforeFx(cam) { const e = cam.matrixWorld.elements, inn = Math.hypot(e[12], e[14]) < this.X.EYE * 1.04 + .06; this.beamB.visible = inn; this.beamF.visible = !inn; }
  dust() {
    const n = 900, r = this.rnd, q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.setIndex(q.index); g.instanceCount = n; const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const w = r() * T, d = Math.sqrt(r()) * 1.2; a.set([C(w) * d, r() * 9, S(w) * d, r()], i * 4); } g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4));
    const m = this.fxmat({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: this.shaftU, vs: 'in vec4 aS; out float vK; void main(){ float s=aS.w, t=uTime*(.03+.05*s); vec3 c=aS.xyz+vec3(sin(t*3.+s*40.)*.28,0.,cos(t*2.3+s*23.)*.28); c.y=mod(aS.y-uTime*(.02+.035*s)+sin(t*5.+s*9.)*.10,9.); float in1=smoothstep(1.24,1.12,length(c.xz)); vec3 f=uCam-c; float d=length(f); f/=d; vec3 rt=normalize(cross(vec3(0,1,0),f)), up=cross(f,rt); float sz=(.0030+.0042*s)*max(1.,d*.24); vec3 w=c+(rt*position.x+up*position.y)*sz; float tw=max(0.,.45+.55*sin(uTime*(1.+3.*s)+s*60.)); vK=in1*tw*smoothstep(.25,.8,d)*smoothstep(12.,6.,d)/max(1.,d*.3); vW=w; vUv=uv; vN=f; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); if(in1<=0.) gl_Position=vec4(2.,2.,2.,1.); }', fs: 'in float vK; uniform float uK; void main(){ CLIP float d=length(vUv*2.-1.); o=vec4(vec3(1.,.88,.66)*vK*uK*3.4*smoothstep(1.,.2,d),1.); }' }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3; this.fx.add(o);
  }
  // every time they all do something together a little powder comes off the wigs
  powder() {
    const L = this.seats, n = L.length, q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.setIndex(q.index); g.instanceCount = n; const a = new Float32Array(n * 4); L.forEach((s, i) => a.set([s.x, s.y + 1.12, s.z, this.rnd()], i * 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); this.powU = { uP: { value: new THREE.Vector4(0, 4, -3, -99) }, uPk: { value: new THREE.Vector2(9, 1) }, ...this.vu };
    const m = this.fxmat({ transparent: true, depthWrite: false, uniforms: this.powU, vs: 'precision highp sampler3D; uniform sampler3D uVolA; uniform vec3 uVolLo, uVolSz; in vec4 aS; uniform vec4 uP; uniform vec2 uPk; out float vK, vS; out vec3 vC; void main(){ float s=aS.w, t=uTime-uP.w-distance(aS.xyz,uP.xyz)/uPk.x-.22-s*.10; float L=1.9+1.3*s, k=t/L; vec3 c=aS.xyz+vec3(sin(s*40.)*.05*t,.10*(1.-exp(-t*4.))-.16*t*(.5+s),cos(s*31.)*.05*t); c.xz*=1.-.02*t; vec3 f=uCam-c; float d=length(f); f/=d; vec3 rt=normalize(cross(vec3(0,1,0),f)), up=cross(f,rt); float sz=(.16+.62*(1.-exp(-t*1.6)))*(.7+.6*s); vec3 w=c+(rt*position.x+up*position.y*.8)*sz+f*.2; vK=step(0.,t)*step(k,1.)*smoothstep(0.,.05,k)*pow(1.-clamp(k,0.,1.),1.6)*uPk.y*smoothstep(.5,1.4,d); vS=s; vW=w; vUv=uv; vN=f; vC=textureLod(uVolA,(c-uVolLo)/uVolSz,0.).rgb; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); if(vK<=0.) gl_Position=vec4(2.,2.,2.,1.); }', fs: 'in float vK, vS; in vec3 vC; void main(){ CLIP vec2 p=vUv*2.-1.; float d=length(p); float n=vnoise(vec3(p*2.3+vS*30.,uTime*.4+vS*9.)); float a=smoothstep(1.,.1,d+n*.45)*vK*.34; o=vec4(vC*vec3(1.05,.98,.88),a); }' }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; this.fx.add(o);
  }
  puff(at = CHIEF, speed = 9, k = 1) { this.powU.uP.value.set(at.x, at.y, at.z, U.uTime.value); this.powU.uPk.value.set(speed, k); }
  papers_() {
    const n = 130, q = new THREE.PlaneGeometry(.21, .297, 1, 3), g = new THREE.InstancedBufferGeometry(), r = this.rnd; for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.setIndex(q.index); g.instanceCount = n; const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const w = r() * T, d = .5 + Math.sqrt(r()) * 2.4; a.set([S(w) * d, 6.5 + r() * 5.5, C(w) * d, r()], i * 4); } g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); this.fallU = { uT0: { value: 1e9 }, ...this.vu };
    const m = this.fxmat({ side: THREE.DoubleSide, uniforms: this.fallU, vs: 'in vec4 aS; uniform float uT0; void main(){ float s=aS.w, t=max(0.,uTime-uT0-s*2.4); float fl=.010+s*.006+(length(aS.xz)<.76?.12:0.), v=.85+.55*s, y=aS.y-t*v; float k=smoothstep(fl,fl+.35,y); y=max(y,fl); float tt=min(t,(aS.y-fl)/v), w=tt*(1.6+s)+s*40.; vec3 c=vec3(aS.x+sin(w*.9)*.42,y,aS.z+cos(w*.7)*.42); float rr=length(c.xz); c.xz*=min(1.,2.95/rr); float a=mix(1.5708,w*1.1,k), b=s*6.28+sin(w)*.9*k; vec3 p=position; p.z+=sin(p.y*9.+w)*.018*k; mat3 X=mat3(1,0,0,0,cos(a),sin(a),0,-sin(a),cos(a)), Y=mat3(cos(b),0,-sin(b),0,1,0,sin(b),0,cos(b)); vec3 q=Y*(X*p); vW=c+q; vN=Y*(X*vec3(0,0,1)); vUv=uv; gl_Position=t<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.); }', fs: 'precision highp sampler3D; uniform sampler3D uVolA; uniform vec3 uVolLo, uVolSz; void main(){ CLIP vec3 e=textureLod(uVolA,(vW-uVolLo)/uVolSz,0.).rgb; float sh=smoothstep(1.27,1.20,length(vW.xz)); e+=vec3(1.,.86,.64)*5.*sh*(.35+.65*abs(normalize(vN).y)); float l=step(.3,fract(vUv.y*17.))*step(.12,vUv.x)*step(vUv.x,.86); vec3 c=vec3(.90,.84,.70)*(1.-.22*l)*e; o=vec4(mix(c,fogCol(vW),fogAt(vW)),1.); }' }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; this.scene.add(o); this.sheets = o;
  }

  // ---------------------------------------------------------------- things to look at
  props() {
    const X = this.X, m = this.marks, A = (a, r, x, y, z) => this.around(a, r, x, y, z); const card = (t, w, h, x, y, z, yaw = 0, tilt = 0, o = {}) => this.bd({ w, h, px: o.px || 512, rough: .9, two: o.two, draw: (g, W, H) => { g.fillStyle = o.bg || '#f6efdc'; g.fillRect(0, 0, W, H); if (o.rim !== null) { g.strokeStyle = o.rim || '#8c3317'; g.lineWidth = W * .014; g.strokeRect(W * .03, W * .03, W * .94, H - W * .06); } lay(g, t, W * .07, H * .10, W * .86, H * .80, { font: o.font || FONT.caps, weight: 700, color: o.color || '#2a1b14', lead: 1.08, ...o }); } }, x, y, z, yaw, tilt);
    // the rope, on its cushion, and what else was found
    this.coil = this.loose('coil'); this.coil.traverse((q) => { if (q.isMesh && q.name === 'red') q.material = this.lit({ tint: [.21, .022, .014], rough: .8 }); }); this.coil.position.set(...m.cushion).y -= .002; this.coil.rotation.y = .7; const ta = X.TA, face = ta + 180;
    const tag = (a) => (g, W, H) => { g.fillStyle = '#ecdcb4'; g.fillRect(0, 0, W, H); g.strokeStyle = '#8c3317'; g.lineWidth = 10; g.strokeRect(16, 16, W - 32, H - 32); g.fillStyle = '#3a2417'; g.beginPath(); g.arc(W * .09, H / 2, H * .055, 0, 7); g.fill(); lay(g, a, W * .16, H * .10, W * .78, H * .80, { font: FONT.mono, weight: 700, color: '#2a1b14', lead: 1.12 }); };
    { const p = A(ta, X.TR || 2.44, .24, .800, -.262); this.tag = this.bd({ w: .20, h: .095, px: 512, rough: .95, two: true, draw: tag('EXHIBIT A\nTHE ROPE') }, p.x, p.y, p.z, face, -14, -4); this.tagAt = p; this.tagText = tag; }
    { const p = A(ta, 2.44, -.09, .845, .03); card('\u201cIS THIS ACTUALLY NEEDED OR IS THIS A MADE UP RULE?\u201d', .27, .19, p.x, p.y, p.z, face + 4, -12, { font: FONT.serif, weight: 600, px: 640 }); const f = this.bx(.292, .212, .014, this.lit({ tint: [.33, .17, .09], rough: .5 }), 0, 0, 0); f.position.copy(p).add(A(ta, .0095, 0, -.002, 0)); f.rotation.set(-12 * PI / 180, (face + 4) * PI / 180, 0, 'YXZ'); const q = A(ta, 2.44, -.09, .757, -.12); this.bd({ w: .185, h: .068, px: 512, rough: .95, draw: tag('EXHIBIT B\nTHE QUESTION') }, q.x, q.y, q.z, face, -40); }
    { // nothing in it, by the look of it
      const p = this.jarAt = A(ta, 2.44, -.36, .742, .0), jar = new THREE.LatheGeometry([[.0, .002], [.056, .002], [.062, .010], [.062, .118], [.052, .138], [.050, .150]].map((q) => new THREE.Vector2(...q)), 36), gm = this.fxmat({ side: THREE.DoubleSide, transparent: true, depthWrite: false, fs: 'void main(){ CLIP vec3 N=normalize(vN), W=normalize(uCam-vW); if(dot(N,W)<0.) N=-N; float f=pow(1.-max(0.,dot(N,W)),3.); vec3 e=textureLod(uEnv,reflect(-W,N),0.).rgb*uEnvK; o=vec4(min(e,vec3(6.))*(.05+.75*f)+vec3(.02,.018,.012),.06+.42*f); }' }); const o = new THREE.Mesh(jar, gm); o.position.copy(p); this.fx.add(o);
      const lid = this.lid = new THREE.Mesh(new THREE.LatheGeometry([[0, .013], [.046, .013], [.054, .009], [.054, -.013], [.050, -.013]].map((q) => new THREE.Vector2(...q)), 30), this.lit({ tint: [.42, .26, .13], rough: .8, two: true })); this.scene.add(lid); const q = A(ta, 2.44, -.36, .757, -.135); this.jarTag = this.bd({ w: .185, h: .068, px: 512, rough: .95, draw: tag('EXHIBIT C\nTONE OF VOICE') }, q.x, q.y, q.z, face - 5, -40);
      const m2 = this.mote = new THREE.Mesh(new THREE.PlaneGeometry(.17, .17), this.fxmat({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, fs: 'void main(){ CLIP float d=length(vUv*2.-1.); o=vec4(vec3(1.,.84,.55)*(exp(-d*d*60.)*3.2+exp(-d*d*7.)*.16)*smoothstep(1.,.6,d),1.); }' })); m2.visible = false; m2.renderOrder = 5; this.fx.add(m2); }
    // the box
    { const zc = (X.JZ0 + X.JZ1) / 2; this.bd({ w: .78, h: .135, px: 900, rough: .32, draw: (g, W, H) => this.brass(g, W, H, 'THE JURY IS OUT') }, X.JX1 + .013, .175, zc, 90); }
    card('PLEASE DO NOT\nTAP THE BOX', .22, .13, X.JX1 - .08, .43, X.JZ1 - .16, 78, -14);
    // in the passage: today's list. They did it earlier
    this.bd({ w: .60, h: .78, px: 900, rough: .6, draw: (g, W, H) => { g.fillStyle = '#1d120b'; g.fillRect(0, 0, W, H); g.strokeStyle = '#c89b4e'; g.lineWidth = 8; g.strokeRect(20, 20, W - 40, H - 40); lay(g, 'TODAY\u2019S CASES', W * .08, H * .05, W * .84, H * .10, { font: FONT.caps, weight: 700, color: '#d8a552', max: 100, track: .04 }); const row = (y, a, b, c, d) => { g.fillStyle = '#f3ead6'; g.fillRect(W * .08, H * y, W * .84, H * .185); lay(g, a, W * .10, H * (y + .012), W * .80, H * .075, { font: FONT.caps, weight: 700, color: '#2a1b14', max: 74, align: 'left' }); lay(g, b, W * .10, H * (y + .098), W * .26, H * .034, { font: FONT.serif, weight: 400, color: '#6d5140', max: 30, align: 'left' }); lay(g, c, W * .10, H * (y + .135), W * .26, H * .038, { font: FONT.serif, weight: 400, color: '#6d5140', max: 30, align: 'left' }); if (d) lay(g, d, W * .46, H * (y + .098), W * .44, H * .076, { font: FONT.caps, weight: 700, color: '#8c2a12', max: 66, align: 'right' }); }; row(.17, 'THE ROPE v. THE VISITOR', 'heard  2:15', 'found  9:58', 'GUILTY'); row(.375, 'LUNCH', 'heard  1:00', 'found  12:20', 'GUILTY'); row(.58, 'THE STAPLER v. ITSELF', 'heard  3:00', 'found  2:59', 'BOTH'); lay(g, 'WIGS MUST BE WORN BY ANYBODY FEELING IMPARTIAL', W * .10, H * .80, W * .80, H * .13, { font: FONT.caps, weight: 600, color: '#e8c98a', max: 46 }); } }, -.5695, 1.50, 4.02, 90).material.uniforms.uTint.value.setScalar(1.7);
    // whose they are, on the edge of the shelf in front of each
    { const m2 = this.lit({ tint: [.24, .19, .15], rough: .5 }); for (const [k, t] of [[0, 'IMPARTIAL'], [1, 'VERY IMPARTIAL'], [2, 'CHIEF\u2019S SPARE']]) this.bx(.236, .058, .008, m2, 0, 0, -.0046, this.bd({ w: .23, h: .052, px: 640, rough: .35, draw: (g, W, H) => this.brass(g, W, H, t) }, X.SX + .020, X.SY + .029, X.WH[k][2], -90, -18)); }
    // on his bench, carved, with the gilt still in it. When it opens it comes in half
    this.onR = new THREE.Group(); this.onL = new THREE.Group(); this.onF = new THREE.Group(); for (const q of [this.onR, this.onL, this.onF]) { q.matrixAutoUpdate = false; this.scene.add(q); }
    for (const [t, x, w, z, q] of [['HEAR', -(X.CX + X.DWX) / 2 - .002, .54, X.ZS, this.onL], ['BOTH', 0, .74, X.ZF, this.onR], ['SIDES', (X.CX + X.DWX) / 2, .56, X.ZS, this.onR]]) { const [c, g] = canvas(1024, 440); g.clearRect(0, 0, 1024, 440); { const f = g.fillText; g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineJoin = 'round'; g.fillText = (...q) => { f.apply(g, q); g.strokeText(...q); }; } lay(g, t, 10, 0, 1004, 440, { font: FONT.caps, weight: 700, color: '#fff', max: 330, track: .05 }); const o = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .43), this.lit({ map: texture(c), tint: [.98, .70, .32], rough: .42, metal: .55, alpha: .16, code: { FSURF: 'alb=uTint; emit=uTint*.085;' } })); o.position.set(x, t === 'BOTH' ? 2.945 : 2.97, z + .004); q.add(o); }
    { const p = (t, x, q) => { const b = board(this, { w: .34, h: .10, px: 640, rough: .32, draw: (g, W, H) => this.brass(g, W, H, t) }); this.vol(b.material); b.position.set(x, 1.04, X.ZT + .024); q.add(b); }; p('WAY OUT', -.545, this.onL); p('SUBJECT TO FINDINGS', .545, this.onR); }
    // beside the way in, for when you've seen it
    card('THE COURT DOES NOT LOOK AT THE ANSWER.\nTHE COURT SITS OPPOSITE IT.', .60, .36, 1.005, 1.60, X.PZ - .018, 180, 0, { px: 900, rough: .3, bg: '#f3ead6', rim: '#b9522f' }); this.bx(.615, .375, .010, this.lit({ tint: [.24, .19, .15], rough: .5 }), 1.005, 1.60, X.PZ - .011);
    // at the front of the dock
    { const F = this.onF, q = this.around(168, .645, 0, 1.106), n = this.note = note(this, 'it isn\u2019t about you', [q.x, q.y, q.z], 0, { roll: 5, size: 96 }); n.rotation.set(-1.34, -12 * PI / 180, .09, 'YXZ'); this.vol(n.material); const e = this.around(190, .642, 0, 1.103); F.add(n, this.bd({ w: .30, h: .062, px: 512, rough: .32, draw: (g, W, H) => this.brass(g, W, H, 'THE VISITOR') }, 0, .955, -.735, 180), this.bd({ w: .20, h: .046, px: 512, rough: .32, draw: (g, W, H) => this.brass(g, W, H, 'STAND HERE') }, e.x, e.y, e.z, 10, -78)); }
  }
  brass(g, W, H, t) { const q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, '#c69a4c'); q.addColorStop(.5, '#a87c34'); q.addColorStop(1, '#bd9044'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.strokeStyle = '#4a3010'; g.lineWidth = Math.max(3, H * .04); g.strokeRect(H * .08, H * .08, W - H * .16, H - H * .16); lay(g, t, W * .06, H * .14, W * .88, H * .74, { font: FONT.caps, weight: 700, color: '#241405', track: .04 }); }

  // ---------------------------------------------------------------- it's all being written down
  writing() {
    const X = this.X, a = X.WA, W = 600; this.tape_ = []; this.typed = ''; this.inq = [];
    // one long sheet: over the roller, down in front of his table, and onto what he's done already. [towards the wall, up]
    const L = [[-.098, .545], [-.116, .5525], [-.138, .549], [-.157, .534], [-.172, .508], [-.184, .470], [-.198, .400], [-.213, .325], [-.228, .250], [-.242, .180], [-.254, .128], [-.268, .102], [-.292, .0895], [-.350, .0875], [-.440, .0875]], s = [0]; for (let i = 1; i < L.length; i++) s.push(s[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    const H = s[L.length - 1], g = new THREE.BufferGeometry(), P = [], U_ = [], I = []; L.forEach(([z, y], i) => { for (const q of [1, -1]) { P.push(q * .1725, y, z); U_.push(q > 0 ? 0 : 1, 1 - s[i] / H); } if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U_, 2)); g.setIndex(I); g.computeVertexNormals();
    this.roll = this.bd({ w: .345, h: H, px: W, rough: .95, two: true, draw: (q, w, h) => { q.fillStyle = '#f6f0e2'; q.fillRect(0, 0, w, h); } }, ...this.around(a, 2.46).toArray(), a); this.roll.geometry = g; this.page = [s[5], s[10]].map((q) => q * W / .345); this.rollAt = this.around(a, 2.46, 0, .30, -.22); this.every((dt) => this.typing(dt));
  }
  // put something on the record
  record(...L) { for (const t of L) this.inq.push(t); if (this.inq.length > 7) this.inq.splice(0, this.inq.length - 7); }
  typing(dt) {
    if (G.player.room !== this) return; this.tt = (this.tt || 0) + dt; const d = G.player.eye.distanceTo(this.rollAt); if (this.tt < .075) return; const n = Math.max(1, Math.round(this.tt * 24)); this.tt = 0; let ch = false; if (!this.line && this.inq.length) { this.line = this.inq.shift(); this.typed = ''; this.tape_.push(''); if (this.tape_.length > 14) this.tape_.shift(); ch = true; } if (this.line) { this.typed = this.line.slice(0, this.typed.length + n); this.tape_[this.tape_.length - 1] = this.typed; ch = true; if (this.typed.length >= this.line.length) this.line = null; } if (ch) this.fresh = true; if (this.fresh && d < 5) { this.fresh = false; this.roll.redraw((g, W, H) => this.paintRoll(g, W, H)); }
  }
  // it reads downwards, like anything else: whatever has just happened is at the bottom
  paintRoll(g, W, H) {
    g.fillStyle = '#f6f0e2'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a1b14'; g.font = `700 58px ${FONT.mono}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const R = []; this.tape_.forEach((t, i) => { let l = ''; for (const w of t.split(' ')) { const q = l ? l + ' ' + w : w; if (q.length > 16 && l) { R.push([l, i, 0]); l = w; } else l = q; } R.push([l, i, 18]); });
    let k = R.length, h = 0; while (k && h + 62 + R[k - 1][2] <= this.page[1] - this.page[0] + 18) { k--; h += 62 + R[k][2]; } let y = this.page[0] + 46; for (; k < R.length; k++) { g.globalAlpha = R[k][1] === this.tape_.length - 1 ? 1 : .78; g.fillText(R[k][0], 20, y, W - 40); y += 62 + R[k][2]; } g.globalAlpha = 1;
  }
  // ---------------------------------------------------------------- wigs: three on the shelf, one that falls, forty that get thrown, and whatever's on your own head
  wigs() {
    const X = this.X, many = (key, n) => this.pack.geos_(key).map(({ g, mat }) => { const o = new THREE.InstancedMesh(g, this.vol(this.pack.material(mat, null, { key: 'many', inst: true })), n); o.frustumCulled = false; o.visible = false; this.scene.add(o); return o; });
    this.stands = X.WH.map(([x, y, z, yaw, k], i) => { const o = this.loose('wigh'); o.rotation.y = yaw * PI / 180; return { o, i, k: k * 1.02, home: V(x, y, z), at: V(x, y + .21 * k, z), on: true }; }); this.lost = this.loose('wigh'); this.lost.visible = false; this.fellAt = V(0, -9, 0); this.extra = 0; this.sag = 0;
    this.flying = this.throwers.map((s) => ({ s, on: false, p: V(0, 0, 0), q: new THREE.Quaternion(), q0: new THREE.Quaternion(), q1: new THREE.Quaternion(), ax: V(1, 0, 0) })); this.airM = many('wig1', this.flying.length); this.heapM = many('wigl', HEAP); this.heap = Array.from({ length: HEAP }, () => ({ on: false, still: true, k: 0, p: V(0, 0, 0), v: V(0, 0, 0), w: V(0, 0, 0), q: new THREE.Quaternion(), goal: new THREE.Quaternion() }));
    // its corners, so that it lies on the floor and not in it
    const P = this.pack.geos_('wigh')[0].g.attributes.position; this.hull = Array.from({ length: 90 }, (_, i) => { const y = 1 - 2 * (i + .5) / 90, r = Math.sqrt(1 - y * y), a = i * 2.399963, x = C(a) * r, z = S(a) * r; let far = -9, at = 0; for (let k = 0; k < P.count; k++) { const d = P.getX(k) * x + P.getY(k) * y + P.getZ(k) * z; if (d > far) { far = d; at = k; } } return V(P.getX(at), P.getY(at), P.getZ(at)); });
    // what there is on the floor to bump into: [x, z, how big]
    const c = (a, r, x, z, d) => { const q = this.around(a, r, x, 0, z); return [q.x, q.z, d]; }; this.bumps = [[0, 0, .80], c(X.TA, 2.44, .28, 0, .30), c(X.TA, 2.44, -.28, 0, .30), c(X.WA, 2.46, 0, 0, .30), c(X.WA, 2.46, 0, -.32, .20), c(X.WA, 2.46, 0, .34, .22), [-1.96, -1.98, .18], ...[-.72, -.30, .12, .42].map((z) => [-2.70, z, .35])]; this.wide = [...this.bumps, ...[-1, 1].flatMap((s) => [.1, .4, .7, 1].map((k) => [s * (X.DWX + .20 * k), X.ZT + 1.07 * k, .10]))];
    this.every((dt) => this.flight(dt)); this.every((dt) => this.lying(dt));
  }
  // who somebody is says what's on his head (see judges())
  num(s, n) { const c = this.bench, i = c.to[s.i], a = c.herd.a, o = i * 16, star = a[o + 11] >= 2097152 ? 2097152 : 0; if (a[o + 11] === n + star) return; a[o + 11] = n + star; c.tex.a.set(a.subarray(o, o + 16), o); c.tex.sendRow(G.gfx, Math.floor(i * 4 / 1024)); }
  // everybody's own wig back on his own head
  tidy() { for (const s of this.stands) this.rack(s, true); for (const f of this.flying) { f.on = false; this.num(f.s, f.s.num); } for (const h of this.heap) { h.on = false; h.tie = null; } this.lost.visible = false; this.fell = null; this.fellAt.y = -9; this.extra = 0; this.tipping = false; this.stir = true; this.kicked = this.noticed = 0; }
  rack(s, on) { s.on = s.o.visible = on; s.o.position.copy(s.home); s.o.scale.setScalar(s.k); }
  // on somebody's head, whatever he's doing with it (the same sums as the crowd's shader). s: how big he is. size: how big it is
  crown(h, p, at, yaw, s, size = 1, ax = 0, ay = 0) {
    _q.setFromAxisAngle(Y, p.t[2]).multiply(_q2.setFromAxisAngle(AX, p.t[0] + ay * .38)).multiply(_q2.setFromAxisAngle(AZ, p.t[1] - ax * .38)); _v.set(0, (.375 + p.h[3]) * Math.max(.5, p.t[3]), 0).applyQuaternion(_q); _v.x += p.r[0]; _v.y += p.r[1] + .30; _v.z += p.r[2]; _v.multiplyScalar(s).applyAxisAngle(Y, yaw).add(at);
    h.q.setFromAxisAngle(Y, yaw + p.h[1]).multiply(_q2.setFromAxisAngle(AX, p.h[0] + ay * .2)).multiply(_q2.setFromAxisAngle(AZ, p.h[2] - ax * .25)); return h.p.set(0, .346 * s - .372 * size, .050 * size).applyQuaternion(h.q).add(_v);
  }
  put(M_, i, p, q, k = 1) { _m.compose(p, q, _v.setScalar(k || 1e-4)); for (const o of M_) o.setMatrixAt(i, _m); }
  // ---- on your own head. The first one stays on. Any more sit on top of it, for a bit
  get hats() { return G.hands.wig?.want ? 1 + this.extra : 0; }
  tool() {
    if (G.hands.wig) return G.hands.wig; const m = G.hands.mat({ tint: [.92, .92, .90], rough: .85, code: { FSURF: '{ float q=vUv.x*13., f=fwidth(q); alb*=1.-.16*(.5+.5*sin(q*6.2832))*clamp(1.3-f*2.,0.,1.); }' } }); const w = G.hands.wig = G.hands.tool((g) => { const roll = (x, y, z, w, r, t) => { const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, w, 8, 22), m); o.rotation.z = PI / 2 + t; o.position.set(x, y, z); g.add(o); }; for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) roll(s * (.391 + .006 * S(i * 2.1)), .205 - i * .073, .02 * C(i), .062, .042, s * .10); for (let i = 0; i < 3; i++) roll(s * (.060 + i * .122), .240 - .012 * i * i * .6, .05, .068, .044, s * -.07 * i); } }, [0, 0, -.60, 0, 0, 0], [.02, .62, -.52, -22, 0, 9]);
    w.worn = true; w.more = (g, dt) => { this.sag = ease(this.sag, this.extra * .016, 12, dt); g.position.y -= this.sag + G.hands.said * .016; }; return w;          // (it isn't something you're holding: it stays put when somebody talks)
  }
  wear(say) {
    const w = this.tool(), n = this.hats; if (n) { this.extra++; w.v += 8; } else { w.want = 1; w.v = 5; this.extra = 0; } w.jolt = 1.4; G.snd.play('puff', { gain: .8, rate: .62 - .05 * n, wet: .3 }); if (n) G.snd.play('thud', { gain: .12, rate: 1.5 + .2 * n, wet: .2 }); G.player.dipV -= 1.1 + .35 * n; this.record(n ? ['(TWO.)', '(THREE.)', '(FOUR.)'][n - 1] || '(ANOTHER.)' : say); if (this.extra > 1 && !this.tipping) this.topple();
  }
  // ...and then they go: over the front, past your eyes, and onto the floor
  topple() {
    this.tipping = true; this.play(async (a) => {
      await a.wait(.95); const p = G.player, w = G.hands.wig; w.jolt = 1.6; G.snd.play('creak', { gain: .16, rate: 1.5 }); await a.wait(.40); const go = this.extra;
      for (let i = 0; i < go && w.want && this.extra > 0 && p.room === this; i++) { const f = _v2.set(-S(p.yaw), 0, -C(p.yaw)); this.extra--; w.v -= 1.2; this.shed(V(p.eye.x + f.x * .30, p.eye.y + .22, p.eye.z + f.z * .30), _q.setFromAxisAngle(Y, p.yaw + PI), V(f.x * (1.15 + .5 * i) + p.v.x, .75, f.z * (1.15 + .5 * i) + p.v.z), V(f.z * 5, (Math.random() - .5) * 3, -f.x * 5)); G.snd.play('puff', { gain: .55, rate: .8 + .12 * i }); await a.wait(.17); }
      this.tipping = false; if (go) this.record('(ONE.)');
    });
  }
  // off the shelf, or back onto it
  swap(s) {
    if (s.on) {
      s.on = false; const p = G.player; G.snd.play('puff', { at: s.at, gain: .5, rate: .9 }); this.play(async (a) => { await tween(a, .17, (k) => { s.o.position.lerpVectors(s.home, _v.copy(p.eye).addScaledVector(p.dir, .10).setY(p.eye.y + .10), k); s.o.scale.setScalar(s.k); }, (k) => k * k); s.o.visible = false; if (p.room === this) this.wear(['(VISITOR IS IMPARTIAL.)', '(VISITOR IS VERY IMPARTIAL.)', '(VISITOR HAS THE CHIEF\u2019S SPARE.)'][s.i]); }); this.took = s.i;
    } else { if (this.extra) this.extra--; else G.hands.wig.want = 0; this.rack(s, true); this.play(async (a) => { await tween(a, .20, (k) => { s.o.position.y = s.home.y + .16 * (1 - k); }, (k) => k * k); G.snd.play('setdown', { at: s.at, gain: .5, rate: .9 }); G.snd.play('puff', { at: s.at, gain: .4, rate: .8 }); }); if (!this.hats) this.record('(VISITOR IS PARTIAL AGAIN.)'); }
  }
  // not through the wall of the porch
  near(at) { const p = G.player.p; if (p.z > 2.62) return true; const k = (2.62 - p.z) / (at.z - p.z); return Math.abs(lerp(p.x, at.x, k)) < .52; }
  // ---- loose ones. You can kick them
  low(q) { let m = 0; for (const c of this.hull) m = Math.min(m, _v.copy(c).applyQuaternion(q).y); return -m; }
  shed(p, q, v, w) { const h = this.heap.find((e) => !e.on) || this.heap.filter((e) => !e.tie).sort((a, b) => a.k - b.k)[0]; Object.assign(h, { on: true, still: false, down: false, k: G.time, tie: null, size: 1 }); h.p.copy(p); h.q.copy(q); h.v.copy(v); h.w.copy(w); return h; }
  lying(dt) {
    const pl = G.player, here = pl.room === this, sp = Math.hypot(pl.v.x, pl.v.z), snd = (h, k) => { if (!here) return; G.snd.play('puff', { at: h.p, gain: .30 * k, rate: .66 + .2 * Math.random(), ref: 2.4 }); G.snd.play('step_carpet' + (1 + Math.floor(Math.random() * 4)), { at: h.p, gain: .7 * k, rate: .8, ref: 2.4 }); }; let any = false, go = this.stir; this.stir = false;
    this.heap.forEach((h, i) => {
      if (!h.on) { if (go) this.put(this.heapM, i, _v2.set(0, -9, 0), _q.identity(), 0); return; } any = true; if (h.tie) { h.tie(h); this.put(this.heapM, i, h.p, h.q, h.size); go = true; return; }
      if (here && sp > .3 && h.p.y < .8 && G.time > h.k + .22) { const dx = h.p.x - pl.p.x, dz = h.p.z - pl.p.z, d = Math.hypot(dx, dz) || 1e-3; if (d < .42 && dx * pl.v.x + dz * pl.v.z > 0) { const f = .5 + sp * .72, x = dx / d * f + pl.v.x * .4, z = dz / d * f + pl.v.z * .4; h.v.set(x, 1.0 + .34 * sp, z); h.w.set(z * 3.4, (Math.random() - .5) * 7, -x * 3.4); h.still = h.down = false; h.k = G.time; snd(h, 1.3); if (!this.kicked++) this.record('(VISITOR KICKS A WIG.)'); } }
      if (h.still) return; go = true; h.v.y -= 7.5 * dt; h.p.addScaledVector(h.v, dt); const w = h.w.length(); if (w > .01) h.q.premultiply(_q.setFromAxisAngle(_v.copy(h.w).divideScalar(w), w * dt)); this.keep(h); const g = Math.hypot(h.p.x, h.p.z) < .80 ? .12 : 0; let y = g + this.low(h.q);
      if (h.p.y <= y || h.down) {
        if (!h.down && h.v.y < -1.2) { snd(h, Math.min(1.2, -h.v.y * .32)); h.v.set(h.v.x * .66, h.v.y * -.27, h.v.z * .66); h.w.multiplyScalar(.5); h.p.y = Math.max(h.p.y, y); }
        else { if (!h.down) { h.down = true; const e = _v.set(1, 0, 0).applyQuaternion(h.q), t = _q.setFromAxisAngle(Y, Math.atan2(-e.z, e.x)); let b = -1; for (const l of LIE) { const c = _q2.multiplyQuaternions(t, l), d = Math.abs(c.dot(h.q)); if (d > b) { b = d; h.goal.copy(c); } } } h.v.y = 0; const f = Math.exp(-4.2 * dt); h.v.x *= f; h.v.z *= f; h.w.set(0, 0, 0); h.q.slerp(h.goal, 1 - Math.exp(-9 * dt)); y = g + this.low(h.q); h.p.y = y; if (Math.hypot(h.v.x, h.v.z) < .03 && h.q.angleTo(h.goal) < .02) h.still = true; }
      }
      this.put(this.heapM, i, h.p, h.q);
    });
    for (const o of this.heapM) { o.visible = any; if (go) o.instanceMatrix.needsUpdate = true; } if (this.fell) { if (this.fell.on) this.fellAt.copy(this.fell.p); else this.fell = null; }
  }
  // off the furniture, off the walls. When the bench has opened they can go out of the door
  keep(h) {
    const p = h.p, v = h.v, out = (x, z, d) => { p.x += x * d; p.z += z * d; const k = v.x * x + v.z * z; if (k < 0) { v.x -= 1.4 * k * x; v.z -= 1.4 * k * z; } }, ax = Math.abs(p.x), open = this.open_ > .5;
    for (const [x, z, r] of open ? this.wide : this.bumps) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1e-3; if (d < r + .21) out(dx / d, dz / d, r + .21 - d); }
    if (p.z > 2.40 && ax < .5) { if (ax > .34) out(-Math.sign(p.x), 0, ax - .34); if (p.z > 5.1) out(0, -1, p.z - 5.1); return; } if (p.z > 2.36 && ax < 1.72) out(0, -1, p.z - 2.36);
    if (p.z < -2.36 && ax < 1.5) { if (!open || ax > .98) return out(0, 1, -2.36 - p.z); if (ax > .78) out(-Math.sign(p.x), 0, ax - .78); if (p.z < -3.42) out(0, 1, -3.42 - p.z); return; }
    const d = Math.hypot(p.x, p.z); if (d > 2.92) out(-p.x / d, -p.z / d, d - 2.92);
  }
  // ---- and forty thrown ones. Each knows where it's going: somebody else's head (never straight), the floor, a juror, the usher's sign, or you
  toss() {
    const R = Math.random, X = this.X, mix = (L) => L.map((q) => [R(), q]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), on = (s) => V(s.x, s.y + .745 * s.scale, s.z), left = mix(this.flying), bald = new Set(this.flying), pl = G.player, e = pl.eye;
    for (const o of this.airM) o.visible = true; for (const f of left) { f.t0 = Math.hypot(f.s.x, f.s.y - CHIEF.y, f.s.z - CHIEF.z) / 9 + .5 * R(); f.at = null; f.gone = false; }
    const clear = (a, c, h) => { for (let k = .08; k < .95; k += .09) { const x = lerp(a.x, c.x, k), y = lerp(a.y, c.y, k) + 4 * h * k * (1 - k), z = lerp(a.z, c.z, k); if (Math.abs(x) < 1.75 && (z < -2.1 && y < 6.8 || z > 2.2 && y < 4.7) || Math.hypot(x, z) < 1.0 && y < 1.4) return false; } return true; };
    // send whoever's best placed. to: where, or something that says where
    const send = (to, done, { q = null, sort = () => R(), by = 0, max = 9, seat = null, size = 1 } = {}) => { const c = typeof to === 'function' ? to() : to; for (const f of left.slice().sort((a, b) => sort(a) - sort(b))) { const p = on(f.s), h = .55 + .16 * Math.max(0, p.y - c.y) + .5 * R(); if (p.distanceTo(c) > max || !clear(p, c, h)) continue; left.splice(left.indexOf(f), 1); f.from = p; f.at = to; f.h = h; f.T = Math.sqrt(8 * h / 6.6); f.seat = seat; f.size = size; if (by) f.t0 = Math.max(.1, by - f.T); f.done = done; f.q0.setFromAxisAngle(Y, (f.s.a + 180) * PI / 180); if (q) f.q1.copy(q); else f.q1.setFromEuler(new THREE.Euler(R() - .5, R() * T, R() - .5)); f.ax.set(R() - .5, .4 * (R() - .5), R() - .5).normalize(); f.sp = (R() < .5 ? -1 : 1) * T * (R() < .6 ? 1 : 2); f.on = true; f.t = -f.t0; return f; } return null; };
    if (pl.room === this) { const n = this.hats ? 3 : 1, d = (f) => -_v.copy(on(f.s)).sub(e).normalize().dot(pl.dir); for (let i = 0; i < n; i++) send(() => _v2.set(e.x, e.y + .34 + .10 * i, e.z), () => { if (pl.room === this) this.wear('(VISITOR IS NOW LEARNED.)'); }, { sort: d, by: 3.0 + [0, .62, 1.0][i], max: 7 }); }
    // one of the jury, who's asleep, and the typist, who's busy
    const on_ = (tie, size, o) => { const seat = { p: V(0, 0, 0), q: new THREE.Quaternion() }; send(() => tie(seat), (f) => { const h = this.shed(f.p, f.q, _v.set(0, 0, 0), _v2.set(0, 0, 0)); h.tie = tie; h.size = size; o.then?.(); }, { seat, size, ...o }); };
    const [jx, jy, jz] = X.jury[3], nod = still(), up = still(), was = still(); CLIPS.ct_dz3[2](nod, 0); CLIPS.ct_jolt[2](up, 0); on_((h) => { const { uAltO: { value: o }, uAltW: { value: w } } = this.jurors.u; let k = w.z ? smooth(0, w.y, U.uTime.value - o.w - Math.hypot(jx - o.x, jy - o.y, jz - o.z) / w.x - .17) : 0; if (w.w < 0) k = 1 - k; for (const s of ['r', 't', 'h']) for (let i = 0; i < 4; i++) was[s][i] = lerp(nod[s][i], up[s][i], k); return this.crown(h, was, _v2.set(jx, jy, jz), PI / 2, .55, .70); }, .70, {});
    const w = this.writer; on_((h) => { const x = w.x - pl.p.x, z = w.z - pl.p.z, d = Math.hypot(x, z), k = pl.room === this ? .8 * (1 - smooth(.30, .95, d)) / Math.max(d, .05) : 0, c = C(w.yaw), n = S(w.yaw); return this.crown(h, w.pose, _v2.set(w.x, w.y, w.z), w.yaw, w.scale, 1, (x * c - z * n) * k, (x * n + z * c) * k); }, 1, { by: 4.6, then: () => this.record('(THE TYPIST GETS ONE TOO.)') });
    send(() => _v2.setFromMatrixPosition(this.pole.matrix).add(_v.set(0, .80, 0)), (f) => { const h = this.shed(f.p, f.q, _v.set(0, 0, 0), _v2.set(0, 0, 0)); const o = new THREE.Matrix4().makeTranslation(0, .775, -.010); h.tie = () => { _m.multiplyMatrices(this.pole.matrix, o).decompose(h.p, h.q, _v); }; }, { q: _q.setFromAxisAngle(Y, this.usher.yaw) });
    for (const [x, z] of this.clearings(8)) send(V(x, .30, z), (f) => { const t = f.T, c = f.at; this.shed(f.p, f.q, _v.set((c.x - f.from.x) / t * .45, (c.y - f.from.y - 4 * f.h) / t, (c.z - f.from.z) / t * .45), _v2.copy(f.ax).multiplyScalar(f.sp * .25 / t)); });
    // the rest swap. Some get it on back to front, some get one that doesn't fit, and a few get nothing
    const kinds = [0, 0, 3, 9, 0, 5, 3, 9, 0, 4]; let k = 0; for (const f of mix(left.slice())) { if (!left.includes(f)) continue; const to = mix([...bald]).find((q) => q !== f && !q.taken && on(q.s).distanceTo(on(f.s)) < 6); if (!to) continue; const g = send(on(to.s), () => { const n = kinds[k++ % kinds.length]; this.num(to.s, n ? 1040000 + n * 100 + to.s.sub : 1 + (to.s.sub * 9973 + 31) % 1030000); }, { q: _q.setFromAxisAngle(Y, (to.s.a + 180) * PI / 180), sort: (q) => (q === f ? 0 : 1) }); if (g) { to.taken = true; g.t0 = Math.max(g.t0, to.t0 + .25 - g.T); g.t = -g.t0; } } for (const f of this.flying) f.taken = false;
  }
  // bits of floor with nothing on them, and not on anybody's way out
  clearings(n) { const L = [], p = G.player.p; for (let i = 0; i < 900 && L.length < n; i++) { const a = Math.random() * T, r = Math.sqrt(lerp(1.5, 7.6, Math.random())), x = S(a) * r, z = C(a) * r; if (Math.abs(x) < .70 || z > 2.05 || z < -.95 && Math.abs(x) < 1.75 || Math.hypot(x - p.x, z - p.z) < .75 || this.bumps.some(([u, v, d]) => Math.hypot(x - u, z - v) < d + .34) || L.some(([u, v]) => Math.hypot(x - u, z - v) < .72)) continue; L.push([x, z]); } return L; }
  flight(dt) {
    if (!this.airM[0].visible) return; const e = G.player.eye, here = G.player.room === this; let any = false;
    this.flying.forEach((f, i) => {
      if (f.on) { any = true; f.t += dt; if (f.t >= 0) { if (!f.gone) { f.gone = true; this.num(f.s, 1040600 + f.s.sub); if (here) G.snd.play('puff', { at: f.from, gain: .07, rate: .8 + .4 * Math.random(), ref: 3 }); } const k = Math.min(1, f.t / f.T), aim = typeof f.at === 'function', c = aim ? f.at() : f.at; if (f.seat) f.q1.copy(f.seat.q); f.p.lerpVectors(f.from, c, k).y += 4 * f.h * k * (1 - k); f.q.setFromAxisAngle(f.ax, f.sp * k).multiply(f.q0).slerp(f.q1, smooth(.62, 1, k));
        if (here && (!aim || k < .5)) { _v2.copy(f.p).sub(e); const d = _v2.length(); if (d < 1.1) f.p.addScaledVector(_v2.setY(0).normalize(), 1.1 - d); }          // (it wouldn't go through your head)
        this.put(this.airM, i, f.p, f.q, lerp(1, f.size, k)); if (k >= 1) { f.on = false; f.done(f); this.put(this.airM, i, f.p, f.q, 0); if (here && Math.random() < .7) G.snd.play('puff', { at: f.p, gain: .12, rate: .7 + .3 * Math.random(), ref: 3 }); } return; } }
      this.put(this.airM, i, _v2.set(0, -9, 0), _q.identity(), 0);
    });
    for (const o of this.airM) { o.instanceMatrix.needsUpdate = true; if (!any) o.visible = false; }
  }
  // one of them, at the very top, by itself. It takes its time
  async drop(a) {
    await a.until(() => !this.loosed); const q = this.loser, o = this.lost, X = this.X; if (!q || this.vf.uBald.value) return; this.falling = true; this.vf.uBald.value = 1; G.snd.play('gasp', { at: V(0, 4, 0), gain: 1.45, ref: 7 }); o.visible = true; o.scale.setScalar(1); const ang = (r) => [S(q.a * PI / 180) * r, C(q.a * PI / 180) * r]; let [x, z] = ang(X.R0 + X.DR * q.t + .42), y = q.y + 1.02, rx = 0; o.position.set(x, y - .28, z); o.rotation.set(0, (q.a + 180) * PI / 180, 0, 'YXZ'); this.gaze(o.position, { speed: 60, soft: .3, jit: .25 });
    const hop = async ([x1, z1], y1, up, t) => { const p0 = o.position.clone(), r0 = rx; rx += 1.6 + 2.2 * Math.random(); await tween(a, t, (k) => { o.position.set(lerp(p0.x, x1, k), lerp(p0.y, y1, k * k) + up * 4 * k * (1 - k), lerp(p0.z, z1, k)); o.rotation.x = lerp(r0, rx, k); o.rotation.z = .3 * S(k * PI * 2); if (this.falling) this.follow(o.position); }, (k) => k); G.snd.play('puff', { at: o.position, gain: .55, rate: .55 + .1 * Math.random(), ref: 5 }); G.snd.play('thud', { at: o.position, gain: .13, rate: 1.5, ref: 5 }); };
    await tween(a, .5, (k) => { o.position.y = y - .28 + .02 * k; const [x2, z2] = ang(X.R0 + X.DR * q.t + .42 - .30 * k); o.position.x = x2; o.position.z = z2; o.rotation.x = .9 * k * k; }, (k) => k); rx = .9;
    for (const i of [5, 4, 3, 2, 1, 0]) { await hop(ang(X.R0 + X.DR * i + .20), X.Y0 + X.DY * i + 1.60, i === 5 ? .10 : .34, i === 5 ? .42 : .40); G.snd.play('knock', { at: o.position, gain: .22, rate: 1.5 + .12 * i, ref: 4 }); }
    // and then it's on the floor beside you, and it's anybody's
    await hop([1.86, -.34], .34, .42, .60); o.visible = false; this.fell = this.shed(o.position, o.quaternion, V(-.35, -1.6, .1), V(2, .8, 0)); this.falling = false;
  }
  // ---------------------------------------------------------------- his bench, which is a pair of doors
  doors_() {
    const X = this.X; this.open_ = 0; this.openTo = 0; this.openV = 0; const mk = () => { const s = { t: 'b', x: 0, z: 0, hx: X.DWX / 2, hz: .05, a: 0, off: false, y0: 0, y1: 3 }; this.solids.push(s); return s; }; this.solR = mk(); this.solL = mk(); this.fake = this.loose('exit'); const f = this.doors.out.frame; this.fake.matrixAutoUpdate = false; this.fake.matrix.multiplyMatrices(f, _m.makeTranslation(-this.doors.out.w / 2 + .006, .004, -.050)); this.fake.updateMatrixWorld(true); this.outWall = this.seg(-.48, X.ZB, .48, X.ZB); this.inside_(); this.ajar(0); this.every((dt) => this.opening(dt));
    this.rail = this.solids.filter((s) => { if (s.t !== 's') return false; const x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2, a = (Math.atan2(x, z) * 180 / PI + 360) % 360; return Math.hypot(x, z) < .76 && a > X.GA && a < X.GB; }); this.baked.dock.matrixAutoUpdate = false; this.sink(0); this.every((dt) => this.sinking(dt));
  }
  // the front of the dock: 0 is up, 1 is down in the floor with only the top of the rail showing
  sink(k) { this.sunk = k; for (const o of [this.baked.dock, this.onF]) { o.matrix.makeTranslation(0, -DROP * k, 0); o.updateMatrixWorld(true); } for (const s of this.rail) s.off = k > .30; }
  sinking(dt) {
    if (!this.sinkTo || this.sinkV == null) return; const was = this.sunk, at = V(0, .4, -.6), here = G.player.room === this; this.sinkV = Math.min(1.05, this.sinkV + 2.6 * dt); let k = was + this.sinkV * dt / DROP; if (Math.floor(was * 9) !== Math.floor(k * 9) && this.sinkV > 0 && here) G.snd.play('crank', { at, gain: .13, rate: 1.0 - .25 * k, ref: 2.2 });
    if (k >= 1) { k = 1; if (this.sinkV > .5) { this.sinkV = -.24; if (here) { G.snd.play('thud', { at, gain: .55, rate: .92, ref: 2.6 }); G.snd.play('plate', { at, gain: .35, rate: .6, ref: 2.4 }); if (Math.hypot(G.player.p.x, G.player.p.z) < .9) G.player.dipV -= .9; } } else this.sinkV = null; } this.sink(k);
  }
  link() { const o = this.doors.out; if (!o.to) return false; this.exit = this.door(o, o.to, 'exit', { side: 1, max: 1.62 }); this.exit.ga.traverse((q) => { if (q.isMesh) q.material = this.vol(this.pack.material(q.name, null, { key: 'vol' })); }); this.fake.visible = false; this.outWall.off = true; }
  // shut, the inside of it was in the dark. It isn't now
  inside_() { this.openU = { value: 0 }; for (const g of [this.baked.leafr, this.baked.leafl]) g.traverse((q) => { const m = q.material; if (!m || m.isOpen) return; m.isOpen = true; m.fragmentShader = m.fragmentShader.replace('//FHEAD', () => 'precision highp sampler3D; uniform sampler3D uVolA, uVolB; uniform vec3 uVolLo, uVolSz; uniform float uOpen;\n//FHEAD').replace('//FIRR', () => 'if(uOpen>0.){ vec3 vu=(vW-uVolLo)/uVolSz; vec3 ve=textureLod(uVolA,vu,0.).rgb, vd=(textureLod(uVolB,vu,0.).rgb-.5)*4.; irr=mix(irr,max(irr,ve*max(.10,1.+dot(N,vd))*.80),uOpen); }\n//FIRR'); Object.assign(m.uniforms, this.vu, { uOpen: this.openU }); m.needsUpdate = true; }); }
  ajar(k) {
    const X = this.X, R = this.baked.leafr, L = this.baked.leafl; this.open_ = k; this.openU.value = smooth(0, .35, k); const about = (o, x, w) => { o.matrixAutoUpdate = false; o.matrix.makeTranslation(x, 0, X.ZT).multiply(_m.makeRotationY(w)).multiply(_m.makeTranslation(-x, 0, -X.ZT)); o.updateMatrixWorld(true); }; const w = 1.72 * k, w2 = 1.80 * k; about(R, X.DWX, w); about(L, -X.DWX, -w2); this.onR.matrix.copy(R.matrix); this.onL.matrix.copy(L.matrix); this.onR.updateMatrixWorld(true); this.onL.updateMatrixWorld(true);
    const put = (s, x, a, sg) => { const lx = sg * X.DWX / 2, lz = -.042; s.x = x + C(a) * lx + S(a) * lz; s.z = X.ZT - S(a) * lx + C(a) * lz; s.a = a; }; put(this.solR, X.DWX, w, -1); put(this.solL, -X.DWX, -w2, 1);
    const [cx, cy, cz] = this.marks.chief, dx = cx - X.DWX, dz = cz - X.ZT, j = this.chief; j.x = X.DWX + C(w) * dx + S(w) * dz; j.z = X.ZT - S(w) * dx + C(w) * dz; j.y = cy; j.yaw = w; j.turn = null; const l = V(this.marks.lamp[0] + X.DWX, this.marks.lamp[1], this.marks.lamp[2] - X.ZT), c = C(-w2), s = S(-w2); this.lampAt = V(-X.DWX + c * l.x + s * l.z, l.y, X.ZT - s * l.x + c * l.z);
  }
  opening(dt) {
    const p = G.player.p, here = G.player.room === this; if (this.open_ !== this.openTo) { this.openV = ease(this.openV, Math.sign(this.openTo - this.open_) * (this.openTo > this.open_ ? .46 : 2), 1.6, dt); let k = this.open_ + this.openV * dt; if (k > .9) this.openV = Math.min(this.openV, .46 * Math.max(.12, (1.004 - k) * 8)); if ((this.openTo - k) * Math.sign(this.openV) <= 0) { k = this.openTo; this.openV = 0; } if (this.open_ <= .5 && k > .5) for (const h of this.heap) if (h.p.z < -1) h.still = false; this.ajar(k); if (here && this.openTo > 0 && Math.abs(p.x) < 1.25 && p.z < -1.24 && p.z > this.X.ZT - .2) { p.z = Math.min(-1.24, p.z + (2.2 + Math.max(0, -G.player.v.z)) * dt); } }
    else if (this.rattle > 0) { this.rattle = Math.max(0, this.rattle - dt * 1.7); this.ajar(this.rattle * .011 * Math.abs(S(G.time * 34))); this.chief.leanV += this.rattle * 60 * dt * S(G.time * 40); }
    const u = this.light.u; u.uLP.value[0].set(this.lampAt.x, this.lampAt.y - .02, this.lampAt.z, .03); u.uLC.value[0].set(1, .68, .34).multiplyScalar(.55 * (this.weights.lamp ?? 1));
  }

  // ---------------------------------------------------------------- the sound of four hundred and seventy boards
  clack(speed, gain = 1, soft = .26) {
    const l = this.lateAt; G.snd.play('clack', { at: l, gain: .34 * gain, rate: 1.5, when: .95 + soft + l.distanceTo(CHIEF) / speed, ref: 3 });      // and there's always one
    if (speed < 14) { G.snd.play('clack', { at: V(0, 5, 7.5), gain: .85 * gain, when: soft + 12.6 / speed, ref: 6 }); G.snd.play('clack_wave', { at: V(0, 4.5, -2.5), gain: 1.05 * gain, ref: 7, when: soft }); for (const s of [-1, 1]) for (let i = 1; i < 7; i++) { const a = PI - s * i * PI / 7, r = 4.6, at = V(S(a) * r, 4.6, C(a) * r); G.snd.play('clack', { at, gain: .19 * gain, rate: 1.05 + .4 * Math.random(), when: at.distanceTo(CHIEF) / speed + soft, ref: 4 }); } } else G.snd.play('clack', { at: V(0, 4, -1), gain: .90 * gain, when: soft * .96 + 3 / speed, ref: 7 });
  }
  // a good many of them saying the same thing, not quite together
  chorus(id, n, { secs = .6, rate = 1, gain = .3 } = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 360, t = Math.random() * 4; G.snd.play('vo/' + id, { at: this.around(a, 4 + t, 0, 2.2 + 1.2 * t), gain: gain * (.6 + .6 * Math.random()), rate: rate * (.90 + .24 * Math.random()), when: secs * i / n * (.7 + .6 * Math.random()), bus: 'voice', ref: 4 }); } }
  // boards up. v: what's on them. Resolves when the last one is there
  async show(a, v, { speed = 8.5, soft = .26, jit = .06, at = CHIEF, gain = 1 } = {}) { await a.until(() => !this.loosed); if (this.up) await this.lower(a, { speed: speed < 14 ? 30 : speed * 2, soft: Math.min(.30, soft) }); this.vf.uCell.value.set(v, this.read(this.shown === this.front ? this.back : this.front)); if (v === CELL.guilty) G.stats.guilty = (G.stats.guilty || 0) + 1; if (v === CELL.guilty && !this.free && !this.rounds) G.phone.hint('guilty of WHAT', 'they\u2019re not looking at you. what are they looking at', 'turn round'); this.clack(speed, gain, soft); this.puff(at, speed, clamp(gain, .3, 1)); const t = this.wave(2, 1, { at, speed, soft, jit }); this.jurors.alt(1, at.x, at.y, at.z, speed, .10); await a.wait(t); }
  async lower(a, { speed = 30, soft = .30, at = CHIEF } = {}) { if (!this.up) return; G.snd.play('cards', { at: V(0, 4, 0), gain: .55, ref: 7, rate: 1.2 }); const t = this.wave(2, 0, { at, speed, soft, jit: .06 }); await a.wait(t); }
  wakeJury(on) { if (!on && this.jurors.u.uAltW.value.z) this.jurors.alt(1, -2.6, .5, 0, 6, .9, -1); }

  // ---------------------------------------------------------------- it begins
  begin() {
    this.quit(); this.things.length = 0; this.begun = true; this.exhibit(); G.stats.duckTrial=false; for (let i = 0; i < 6; i++) { this.set(i, 0); this.vf.uCo.value[i].w = -99; } this.vf.uEyeA.value.set(BOARD.x, BOARD.y, BOARD.z, 1); this.vf.uEyeB.value.copy(this.vf.uEyeA.value); this.vf.uMood.value.x = -1; this.vf.uBald.value = 0; this.vf.uCell.value.set(1, 2); for (const o of this.airM) o.visible = false; this.sheets.visible = false; this.fallU.uT0.value = 1e9; this.jurors.u.uAltW.value.set(1, 1, 0, 0);
    this.ang = 0; this.spin = 0; this.swing = 0; this.pullTo = 0; this.pulled = 0; for (const s of this.signs) for (const q of s.words) if (!q.on) { G.tape?.strips.delete(q); q.strip?.o.removeFromParent(); q.strip = null; q.on = true; } this.tilt(0); this.free = this.letgo = false; this.verdict = 0; this.rounds = 0; this.saidLook = 0; this.poke_ = 0; this.sorry = false; this.openTo = 0; this.openV = 0; this.ajar(0); this.sinkTo = 0; this.sinkV = null; this.sink(0); if (this.exit) { this.exit.set(0); this.exit.want = 0; }
    this.coil.visible = true; this.tag.redraw(this.tagText('EXHIBIT A\nTHE ROPE')); this.tag.scale.x = 1; this.jarTag.redraw(this.tagText('EXHIBIT C\nTONE OF VOICE')); this.jarTag.scale.x = 1; this.jarOpen = false; this.lid.position.copy(this.jarAt).y += .159; this.lid.rotation.set(0, 0, 0); this.raiseTo = this.turnTo = 0; this.trial = this.aside = this.obeying = this.took = null; this.busy = this.still = this.falling = false; this.nudge = 0; this.rattle = 0; this.creak = 6; this.dim('day', 1); this.dim('lamp', 1); this.shaftU.uK.value = 1; if (G.hands.wig) G.hands.wig.want = 0; this.tidy();
    const j = this.chief; j.play('ct_bench', { fade: .01 }); j.back = null; j.look(null); j.eyesUntil = 0; this.usher.play('ct_pole', { fade: .01 }); this.usher.look(null); this.usher.turn = 1.02; this.tape_ = []; this.line = null; this.inq = []; this.fresh = true; const M_ = MEMES[G.meme] || 'Nice carpet.'; this.tape_.push('VISITOR: ' + M_, '(NOTED.)', 'VISITOR: IS THIS A MADE UP RULE?', '(GASPS.)'); this.roll.redraw((g, W, H) => this.paintRoll(g, W, H));
    this.noises(); G.phone.hint('go in. they\u2019re waiting', 'the light in the middle. that\u2019s you');
    this.thing(this.cordAt, .26, 'pull', () => this.pull(), { reach: 3.7, on: () => this.handy }); this.thing(this.coil.position.clone().add(V(0, .05, 0)), .26, 'take it', () => { this.coil.visible = false; G.snd.play('pickup', { gain: .6 }); this.play((a) => this.flip(a, this.tag, 'THANK YOU FOR YOUR COOPERATION')); this.record('(VISITOR TAKES THE ROPE. GOOD.)'); }, { reach: 2.1, on: () => this.free && this.coil.visible });
    this.thing(V(0, 1.2, this.X.ZT + .06), .46, 'open', () => { if (this.rattle > .4) return; this.rattle = 1; G.snd.play('latch', { at: V(0, 1.2, -2.6), gain: .8, rate: .7 }); G.snd.play('knock', { at: V(0, 1.6, -2.6), gain: .5, rate: .65, when: .05 }); G.snd.play('plate', { at: this.chief.head(), gain: .7, when: .12 }); this.record('(VISITOR TRIES THE DOOR.)'); if (!this.chief.voice || this.chief.voice.over) { this.chief.look('you'); this.play(async (b) => { await b.wait(1.6); if (!this.spin) this.chief.look(BOARD); }); } }, { reach: 1.9, on: () => !this.free });
    // two things you've been asked not to do, more or less
    const zc = (this.X.JZ0 + this.X.JZ1) / 2, box = V(this.X.JX1, .42, zc); this.thing(box, .58, 'tap', () => { if (G.time < (this.tapped || 0)) return; this.tapped = G.time + 2.4; for (const w of [0, .13]) G.snd.play('knock', { at: box, gain: .7, rate: 1.15, when: w }); this.jurors.alt(1, box.x, box.y, box.z, 9, .10); for (let i = 0; i < 5; i++) G.snd.play('peep', { at: V(box.x - .4, .7, zc + (i - 2) * .3), gain: .16, rate: .8 + .5 * Math.random(), when: .10 + .07 * i }); this.record('(VISITOR TAPS THE BOX.)'); this.play(async (b) => { await b.wait(1.5); this.wakeJury(false); }); }, { reach: 2.1 });
    this.thing(V(this.jarAt.x, this.jarAt.y + .10, this.jarAt.z), .15, 'open', () => this.loosen(), { reach: 2.1, on: () => !this.jarOpen && !this.busy && !this.spin && !this.falling && (!this.free || this.letgo) });
    // wigs: on the shelf (or your own, back where it goes), and the one that fell
    for (const s of this.stands) { const t = this.thing(s.at, .24, 'put it on', () => this.swap(s), { reach: 1.9, on: () => { t.word = s.on ? 'put it on' : 'put it back'; return !this.tipping && this.near(s.at) && (s.on || this.hats > 0); } }); }
    this.thing(this.fellAt, .32, 'try on', () => { if (!this.fell) return; this.fell.on = false; this.fell = null; this.fellAt.y = -9; this.stir = true; this.wear('(VISITOR TRIES IT ON.)'); }, { reach: 2.8, on: () => !!this.fell && !this.tipping });
    this.play((a) => this.arrive(a)); this.play((a) => this.eyes(a)); this.play((a) => this.reading(a)); this.play((a) => this.colleague(a));
  }
  quit() { super.quit(); this.loosed = this.tipping = this.falling = false; this.hum?.stop(); this.hum = null; if (this.mote) this.mote.visible = false; this.rolled(); }
  // the roll of tape back where it's held everywhere else
  rolled() { if (this.rollUp) [G.hands.tp.up[0], G.hands.tp.up[1]] = this.rollUp; this.aside_ = 0; }
  // a label thinks better of it
  async flip(a, tag, text) { await tween(a, .16, (k) => { tag.scale.x = 1 - k; }); tag.redraw(this.tagText(text)); await tween(a, .16, (k) => { tag.scale.x = k; }); }
  came(p, d) { if (d === this.doors.in && !this.begun) this.begin(); else if (this.begun) this.noises(); }
  // (they only mutter till they've seen you, and once you're let off)
  noises() { G.snd.loop('writer', 'typing1', { gain: .30, at: V(...this.marks.machine), ref: 1.3 }); G.snd.loop('air', 'air', { gain: .10 }); if (this.free || !this.trial) G.snd.loop('murmur', 'murmur', { gain: this.free ? .30 : .75, at: V(0, 5, -1), ref: 5 }); }
  // out into the confessions you can keep it on: somebody there will see to it. Back the way you came, it goes back on the shelf
  leave(p, d) {
    for (const k of ['murmur', 'writer', 'air']) G.snd.unloop(k, .8); this.rolled(); if (this.loosed) this.calm(true); this.extra = 0; const w = G.hands.wig, off = () => { w.want = 0; G.snd.play('puff', { gain: .4, rate: .7 }); }; if (!w?.want) return;
    if (d?.name === 'out' && !d.to.room.started) { G.play(async (a) => { await a.until(() => !w.want || G.player.room === this, 60); if (w.want && G.player.room !== this) off(); }); return; } off(); const s = this.stands.find((q) => !q.on); if (s) this.rack(s, true);          // (and if nobody has seen to it in a minute it goes by itself)
  }
  surface(p) { return Math.hypot(p.x, p.z) < .77 ? 'wood' : Math.abs(p.x) < .42 && p.z > .86 ? 'carpet' : 'stone'; }

  // out of the dark: it stops, and they look down
  async arrive(a) {
    const p = G.player, j = this.chief; await a.until(() => p.room === this && p.p.z < 3.05); const wig = this.hats; G.snd.unloop('murmur', .10); this.raiseTo = 1; G.snd.play('cards', { at: V(0, 4, 0), gain: .5, ref: 7, rate: .8 }); if (wig) this.gaze(this.mind(), { speed: 200, soft: .02, jit: 0 }); this.wave(0, 1, { at: V(0, 1.6, 2.6), speed: 26, soft: .34, jit: .22 }); j.look(wig ? 'you' : BOARD); this.usher.look('you'); this.record(wig ? '(VISITOR ENTERS, IMPARTIAL.)' : '(VISITOR ENTERS.)', '(SILENCE.)');
    this.trial = this.play((b) => this.hearing(b)); await a.wait(1.25); if (wig || this.free || this.busy || this.loosed || (j.voice && !j.voice.over)) return; this.aside = G.snd.say('st_small', { at: this.around(222, 5.2, 0, 4.4), gain: .9, ref: 4 });      // from somewhere up there
  }
  // where your wig is
  mind() { const e = G.player.eye; return V(e.x, e.y + .14, e.z); }
  // they never look at you. But if you've got a wig on, they look at that; and everybody near you puts his own straight
  async colleague(a) {
    const p = G.player, j = this.chief; await a.until(() => this.hats && p.room === this && p.p.z < 2.75 && !this.free && !this.loosed && !this.busy && !this.falling && (!j.voice || j.voice.over)); this.noticed = 1; const on = () => !this.free && !this.busy && !this.loosed && !this.facing;
    this.gaze(this.mind(), { at: p.eye, speed: 30, soft: .20, jit: .16 }); j.look('you'); const t0 = G.time; this.play((b) => b.until(() => { if (!on()) return true; this.follow(this.mind()); return G.time > t0 + 2.6; })); await a.wait(.55); if (on()) this.straighten(); await a.wait(.50); if (on() && !G.snd.live.size) this.aside = G.snd.say(LINES.ct_ours ? 'ct_ours' : 'st_small', { at: this.around(222, 5.2, 0, 4.4), gain: .9, ref: 4 }); await a.wait(1.55); if (!on()) return; this.gaze(BOARD, { speed: 9, soft: .5, jit: .9 }); j.look(BOARD);
  }
  straighten() { const p = G.player, d = (s) => _v.set(s.x, s.y + 1, s.z).sub(p.eye).normalize().dot(p.dir), seen = this.seats.filter((s) => s.t < 3 && s.kind !== 8 && s.kind !== 6 && Math.random() < .75).sort((a, b) => d(b) - d(a)); G.snd.play('cards', { at: V(0, 3, -2), gain: .28, ref: 5, rate: 1.3 }); seen.slice(0, 24).forEach((s) => { this.play(async (a) => { await a.wait(.45 * Math.random()); if (!this.up) this.bench.one(G.gfx, this.bench.to[s.i], 'ct_fix', 1.6); }); }); }
  // and he has to mention it
  async mention(a) { if (this.noticed !== 1) return; this.noticed = 2; const L = this.took === 2 && LINES.ct_spare ? 'ct_spare' : 'ct_fair'; if (!LINES[L] || !this.hats) return; await a.until(() => !this.aside || this.aside.over, 3); this.chief.look('you'); await this.tell(a, L); this.chief.look(BOARD); this.record(L === 'ct_spare' ? '(THE COURT SAYS NOTHING.)' : 'IT\u2019LL COUNT AGAINST IT.'); await a.wait(.4); }
  async hearing(a) {
    const p = G.player, j = this.chief; await a.until(() => Math.hypot(p.p.x, p.p.z) < .62 && p.p.y > .05, 9); await a.until(() => p.room === this && p.p.z < 2.6); await a.until(() => !this.aside || this.aside.over, 3); await a.wait(.45); await this.here(a);
    // all rise. (It's a high bench. When they get off it there's less of them)
    j.play('ct_grand', { fade: .3 }); j.say('ct1', { clip: null, ref: 6 }); await a.wait(.92); this.wave(4, 1, { at: CHIEF, speed: 40, soft: .24, jit: .20 }); for (let i = 0; i < 6; i++) G.snd.play('thud', { at: this.around(200 + i * 53, 4.5, 0, 3 + i), gain: .16, rate: 1.1 + .3 * Math.random(), when: .16 + .045 * i, ref: 5 }); G.snd.play('cards', { at: V(0, 4, 0), gain: .5, ref: 7 }); this.record('CHIEF: ALL RISE.', '(ALL RISE. IT\u2019S LOWER DOWN THERE.)'); await a.wait(2.05); this.wave(4, 0, { at: CHIEF, speed: 30, soft: .42, jit: .75 }); const sat = G.snd.play('bustle', { at: V(0, 4, 0), gain: .8, ref: 7, offset: 2 }); await a.until(() => j.voice?.over, 3); await a.wait(1.0);
    await this.here(a); sat.stop(1.2); await this.mention(a); j.say('ct2', { clip: null, ref: 6 }); await a.wait(2.45); this.gaze(V(...this.marks.cushion), { speed: 60, soft: .2, jit: .15 }); j.look(V(...this.marks.cushion)); await a.wait(1.1); this.gaze(BOARD, { speed: 60, soft: .2, jit: .15 }); j.look(BOARD); await a.wait(.45); await this.tell(a, 'ct3'); this.record('CHIEF: WE\u2019VE READ IT.', '(NOBODY HAS READ IT.)'); await a.wait(.30);
    if (G.stats.mark) {
      await this.show(a, CELL.confession, {speed: 18});
      await this.tell(a, 'ct_signed');
      this.record('(VISITOR’S SIGNATURE.)', G.stats.deniedDuck ? '(NOT A DUCK.)' : '(A DUCK.)');
      await a.wait(.45);
    }
    await this.tell(a, 'ct4'); await this.bang(a); await this.show(a, CELL.guilty, { speed: 8.5 }); this.verdict = 1; this.record('GUILTY.');
    await a.wait(1.75); const w = this.play(async (b) => { await this.drop(b); this.record('(A WIG.)'); await b.wait(.85); if (!a.on) return; this.gaze(BOARD, { speed: 40, soft: .25, jit: .25 }); j.look(BOARD); }); await a.until(() => w.done); j.play('ct_bench'); await a.wait(.7); this.wakeJury(false);
    await this.questions(a);
  }
  // nobody's sentenced behind his back: if you've stepped out they wait. And nobody can go on while that tone's about, or over a whisper
  here(a) { return a.until(() => G.player.room === this && !this.loosed && (!this.aside || this.aside.over)); }
  async tell(a, id, o = {}) { const j = this.chief; if (!o.write) await this.here(a); if (j.clip === 'ct_bench' && !o.write) { j.play('ct_grand', { fade: .3 }); j.back = null; } await j.say(id, { clip: null, ref: 6, ...o }); if (a.on && (j.clip === 'ct_grand' || j.clip === 'ct_peer')) j.play('ct_bench', { fade: .4 }); if (!a.on) await new Promise(() => {}); }
  // the usher can't bear it
  psst() { const u = this.usher; if (this.free) return; u.play('ct_psst', { fade: .25 }); u.turn = .52; u.look('you'); this.raiseTo = 0; this.play(async (b) => { await b.wait(.34); for (const w of [0, .24]) G.snd.play('knock', { at: V(u.x, .1, u.z), gain: .5, rate: 1.25, when: w, ref: 2.4 }); await b.wait(.56); this.raiseTo = 1; u.look(BOARD); await b.wait(1.1); u.look('you'); await b.wait(1.6); u.play('ct_pole', { fade: .4 }); u.turn = 1.02; }); }
  async bang(a, fast = 1) { const j = this.chief; await a.until(() => !this.loosed); j.play('ct_bang', { fade: .10, speed: 1.15 * fast, at: 0 }); await a.wait(.50 / fast); G.snd.play('stamp', { at: V(...this.marks.block), gain: .44, rate: .78, ref: 5 }); G.snd.play('knock', { at: V(...this.marks.block), gain: .42, rate: .8, ref: 5 }); j.back = { until: G.time + .32 / fast, to: 'ct_bench' }; }

  // whatever you say
  async questions(a) {
    const p = G.player, j = this.chief, Q = { what: 'Of what?', ev: G.stats.mark ? 'Can I see that confession?' : 'Has anybody looked at the evidence?', look: 'What are you all looking at?', only: 'I only asked.' }; let left = ['what', 'ev', 'look', 'only']; const away = () => p.p.z > 2.75 || p.room !== this || this.facing || this.elsewhere || this.loosed;
    for (;;) {
      await a.until(() => !away()); await this.mention(a); const L = left.slice(0, 3), i = await G.talk.ask(L.map((k) => Q[k]), { leave: away }); if (i < 0) { await a.wait(.35); continue; } const k = L[i]; left.splice(left.indexOf(k), 1); left.push(k); const n = ++this.rounds; this.record('VISITOR: ' + Q[k].toUpperCase());
      const v0 = this.verdict || CELL.guilty, sure = v0 === CELL.guilty; if (n === 4 && sure) { this.bang(a, 1.5); await this.show(a, CELL.guilty, { speed: 90, soft: .20, jit: .02 }); await a.wait(.25); }       // they've stopped waiting for him
      if (k === 'ev' && G.stats.mark && sure) {
        await this.show(a, CELL.confession, {speed:22});
        await this.tell(a,'ct_signer');
        const answers = ['That’s a coat ticket.', G.stats.ownMark ? 'I didn’t sign it.' : 'You drew it.', 'I’m not the one in the picture.'];
        const reply = await G.talk.ask(answers,{ leave:away });
        if (reply>=0) this.record('VISITOR: '+answers[reply].toUpperCase());
        if (reply===2) {
          j.look('you'); j.mood('wide',1.6);
          await a.wait(.65); await this.tell(a,'ct_duck');
          this.gaze(this.mind(), {speed: 16, soft:.30}); await this.tell(a,'ct_stay');
          await this.show(a, CELL.defendant, {speed:12});
          await this.tell(a,G.stats.deniedDuck?'ct_who_no':'ct_who');
          this.record('(DEFENDANT REMAINS ON PAPER.)');
          G.stats.duckTrial=true; this.verdict=CELL.not;
          return this.acquit(a);
        }
        if (reply>=0) await this.tell(a,reply===0?'ct_coat':G.stats.ownMark?'ct_ink':'ct_mine');
        await this.show(a, CELL.guilty, {speed:28});
        this.wakeJury(false); continue;
      } else if (k === 'look') {
        this.saidLook++; if (this.saidLook > 1) { this.record('(EVERYBODY LOOKS AT THE CEILING.)'); this.gaze(V(0, 60, 1), { speed: 70, soft: .16, jit: .10 }); j.look(V(0, 60, -1)); await a.wait(2.1); this.gaze(BOARD, { speed: 9, soft: .5, jit: 1.1 }); await a.wait(1.2); j.look(BOARD); }
        else { j.look('you'); j.play('ct_peer', { fade: .2 }); await this.tell(a, 'ct7'); j.look(BOARD); j.play('ct_bench'); }
      } else if (n > 4 && sure) {                                    // and then they stop letting him finish
        j.say({ what: 'ct5', ev: 'ct6', only: 'ct11' }[k], { clip: null, ref: 6 }); await a.wait(Math.max(.45, 1.15 - .12 * (n - 5))); this.show(a, CELL.guilty, { speed: 220, soft: .15, jit: .01 }); await a.wait(.10); this.shush(); j.look('you'); await a.wait(.9); j.look(BOARD);
      } else await this.tell(a, { what: 'ct5', ev: 'ct6', only: 'ct11' }[k]);
      if (!sure) { await a.wait(.4); await this.show(a, v0, { speed: 9, soft: .4, jit: .3, gain: .5 }); await a.wait(.5); if (LINES.ct_blank ? n % 2 : true) await this.tell(a, 'st_hmm'); }
      else if (n < 4) { await a.wait([.45, .2, .05][n - 1]); const v = j.say('ct10', { clip: null, ref: 6 }); await a.wait([1.45, 1.35, 1.0][n - 1]); await this.lower(a, { speed: 40, soft: .28 }); if (n < 3) await a.until(() => v.over || G.time > 1e9, .05); if (n === 1) await a.wait(.10); this.bang(a, 1.3); await a.wait(n < 3 ? .12 : 0); await this.show(a, CELL.guilty, { speed: [18, 34, 60][n - 1], soft: .22, jit: .04 }); this.record(['GUILTY.', 'GUILTY AGAIN.', 'STILL GUILTY.'][n - 1]); await a.wait(.4); }
      else { if (n % 3 === 0) { await this.show(a, CELL.guilty, { speed: 200, soft: .16, jit: .01, gain: .7 }); await this.show(a, CELL.guilty, { speed: 200, soft: .16, jit: .01 }); } this.record(pick(['DITTO.', 'AS ABOVE.', 'SEE ABOVE.', 'GUILTY (X' + n + ').'], n)); await a.wait(.2); }
      this.wakeJury(false); if (n >= 3) this.psst();
    }
  }

  // you turn round, and none of them were looking at anything
  run() { const p = G.player; this.facing = p.room === this && p.p.z < 2.45 && p.dir.z > (this.facing ? .12 : .32); this.elsewhere = _v.copy(CHIEF).sub(p.eye).normalize().dot(p.dir) < (this.elsewhere ? .62 : .45); for (const s of this.signs) s.off = !this.handy; }
  // the cord and the words: from the moment you can see them, whatever anybody's saying. Not through the wall, though, and not while it's turning or you're being let off
  get handy() { return G.player.p.z < 2.6 && !this.busy && !this.spin && (!this.free || this.open_ > .5); }
  async eyes(a) {
    const p = G.player; let n = 0; const see = () => { const d = _v.copy(BOARD).sub(p.eye); const l = d.length(); return p.room === this && p.p.z < 2.3 && d.dot(p.dir) / l > .72; };
    for (;;) {
      await a.until(see); if (this.vf.uCv.value[0].y < 1 || this.spin || this.busy || this.loosed) { await a.wait(.3); continue; } n++; if (n === 1) this.record('(VISITOR TURNS ROUND.)', '(NOBODY IS LOOKING AT THE BOARD.)'); if (!this.free) { this.gaze(V(0, 60, 1), { at: V(0, 3, 0), speed: 60, soft: .15, jit: .12 }); this.chief.look(V(0, 60, -1)); }
      await a.until(() => !this.facing || this.spin || this.busy); if (this.spin || this.busy) continue; await a.wait(1.5); if (this.spin || this.busy) continue; this.gaze(BOARD, { speed: 8, soft: .5, jit: 1.0 }); await a.wait(1.0); if (!this.busy) this.chief.look(BOARD);
    }
  }

  // ---------------------------------------------------------------- the cord
  // whatever was going on, that's the end of it
  cut() { const j = this.chief; if (this.loosed) this.calm(true); this.trial?.stop(); this.falling = false; G.talk.close(); for (const i of [3, 4, 5]) this.wave(i, 0, { speed: 60, soft: .3 }); this.shush(); if (this.aside && !this.aside.over) this.aside.end(); j.back = null; j.play('ct_bench', { fade: .3 }); }
  // he stops in the middle of a word, and that's as much of it as gets written down
  shush() { const q = this.chief.voice; if (!q || q.over) return; const L = LINES[q.id][0], n = Math.floor(L.length * clamp(q.t / q.dur, 0, 1)), s = L.slice(0, n).replace(/[\s.,?!]+$/, ''); q.end(); if (s.length < 4 || n > L.length - 3) return; if (q.cap) { q.cap.e.lastChild.textContent = s + '\u2014'; q.cap.t = G.time + 1.2; } this.record('CHIEF: ' + s.toUpperCase() + '\u2014'); }
  pull() {
    if (this.spin || this.pullTo) return; this.obeying?.stop(); this.cut(); this.busy = true; this.still = true; this.pullTo = 1; G.snd.play('hook', { at: this.cordAt, gain: .8 }); G.snd.play('latch', { at: BOARD, gain: .6, when: .08 }); this.record('(OH.)');
    this.trial = this.play(async (a) => {
      const j = this.chief; await a.wait(.14); this.swing = 1; this.spin = this.kick; if (this.up) this.lower(a, { speed: 60, soft: .35 });
      // they follow it round
      const at = V(0, 0, 0); this.gaze(BOARD, { speed: 200, soft: .10, jit: .03 }); j.look(() => at); const t0 = G.time; this.play(async (b) => { await b.wait(.35); this.pullTo = 0; }); j.play('ct_peer', { fade: .2 });
      await a.until(() => { const w = this.ang; at.set(0, BOARD.y + 2.1 * S(w), BOARD.z - .4 + .3 * C(w)); this.follow(at); return !this.spin && G.time - t0 > .3; }, 9); this.follow(BOARD); j.look(BOARD); G.snd.play('latch', { at: BOARD, gain: .7, rate: .8 }); this.still = false; this.busy = false; await this.judgeIt(a);
    });
  }
  taped() { if (this.spin || this.pullTo || (this.free && this.open_ < .5)) return; this.cut(); this.trial = this.play(async (a) => { await a.wait(.55); await this.judgeIt(a, true); }); }
  // what it says, as far as anybody can read
  read(s = this.shown) { const w = s.read(), g = w.includes('GUILTY'), n = w.includes('NOT'); if (!g) return n ? CELL.only : CELL.blank; if (n) return CELL.not; return w[0] === 'TODAY\u2019S' && !w.includes('ANSWER:') ? CELL.today : CELL.guilty; }
  async judgeIt(a, tape = false) {
    const v = this.read(), j = this.chief, was = this.verdict; this.verdict = v; if (this.free) { this.gaze(BOARD, { speed: 30, soft: .3, jit: .3 }); this.wave(0, 1, { at: BOARD, speed: 20, soft: .3, jit: .3 }); }
    if (v === CELL.not && !this.free) return this.acquit(a, !was);
    if (v === CELL.guilty && was === CELL.guilty && tape) { await a.wait(.5); j.say('ct10', { clip: null, ref: 6 }); await a.wait(1.2); await this.lower(a, { speed: 50 }); await a.wait(.45); await this.show(a, v, { speed: 40, soft: .22 }); await a.until(() => j.voice?.over, 2); }
    else if (v === CELL.guilty) { this.wave(3, 1, { speed: 60, soft: .25, jit: .1 }); await a.wait(this.free ? .5 : .9); this.wave(3, 0, { speed: 40, soft: .3, jit: .2 }); if (this.free && !this.sorry) await this.oops(a, v); else if (this.free) { this.bang(a, 1.3); await this.show(a, v, { speed: 16 }); this.record('GUILTY. SORRY. WE GO BY THE BOARD.'); await a.wait(1.7); } else { await this.bang(a); await this.show(a, v, { speed: 14 }); this.record('GUILTY.'); } }
    else if (v === CELL.not) { this.wave(3, 1, { speed: 60, soft: .25, jit: .1 }); await a.wait(.45); this.wave(3, 0, { speed: 40, soft: .3, jit: .2 }); this.bang(a, 1.3); await this.show(a, v, { speed: 16 }); this.record('NOT GUILTY. AS WE SAID.'); this.wave(5, 1, { speed: 14, soft: .3 }); await a.wait(1.7); this.wave(5, 0, { speed: 20, soft: .5 }); }
    else if (v === CELL.today) { await a.wait(.4); this.gaze(V(0, 13, 0), { speed: 30, soft: .3, jit: .3 }); j.look(V(0, 13, 0)); await a.wait(.8); if (LINES.ct_today) j.say('ct_today', { clip: null, ref: 6 }); await this.bang(a); this.show(a, v, { speed: 16 }); this.record('(THE COURT FINDS TODAY GUILTY.)'); await a.wait(.5); this.dusk(); await a.wait(3.5); this.gaze(BOARD, { speed: 10, soft: .5, jit: .6 }); j.look(BOARD); await a.wait(2.2); }
    else { await this.lower(a, { speed: 30 }); this.wave(3, 1, { speed: 14, soft: .4, jit: .4 }); await a.wait(1.7); await this.show(a, v, { speed: 7, soft: .5, jit: .5, gain: .45 }); await a.wait(1.2); this.record(v === CELL.only ? '(NOT WHAT?)' : '(NOBODY KNOWS WHAT TO THINK.)'); const L = v === CELL.only ? 'ct_not' : 'ct_blank'; await this.tell(a, LINES[L] ? L : 'st_hmm'); this.wave(3, 0, { speed: 14, soft: .5, jit: .5 }); }
    await a.wait(.5); if (!this.free) await this.questions(a); else { await a.wait(3); await this.lower(a, { speed: 14, soft: .5 }); }
  }
  // the first time they notice that it's been turned back. It's two seconds before he hears what he has said
  async oops(a, v) {
    const j = this.chief; this.sorry = true; j.play('ct_grand', { fade: .25 }); const q = j.say('ct13', { clip: null, ref: 6 }); this.record('CHIEF: THE COURT GOES BY THE BOARD.'); await a.wait(.95); this.bang(a, 1.5); await a.wait(.05); await this.show(a, v, { speed: 60, soft: .24, jit: .05 }); await a.until(() => q.over || q.t > 2.12, 3);
    // oh
    j.look('you'); this.vf.uMood.value.x = 2; this.gaze(this.mind(), { at: V(0, 3, 0), speed: 60, soft: .16, jit: .10 }); this.record('(OH.)'); await a.wait(1.15); this.wave(4, .7, { speed: 14, soft: .5, jit: .5 }); await this.lower(a, { speed: 14, soft: .6 }); this.record('GUILTY. SORRY.'); await a.wait(1.3); this.vf.uMood.value.x = -1; this.wave(4, 0, { speed: 9, soft: .6, jit: .9 }); this.gaze(BOARD, { speed: 9, soft: .5, jit: .9 }); j.look(BOARD); j.play('ct_bench');
  }
  // ---------------------------------------------------------------- exhibit C
  // It's what you asked this morning, without the words. It gets out, it says itself again, and it goes up through the hole in the roof
  loosen() {
    const J = this.jarAt, top = V(J.x, J.y + .19, J.z), j = this.chief, lid = this.lid, from = lid.position.clone(), to = this.around(this.X.TA, 2.44, -.36, J.y + .013, .170); this.shush(); if (this.aside && !this.aside.over) this.aside.end(); G.talk.close(); this.obeying?.stop(); this.jarOpen = this.loosed = true;
    G.snd.play('latch', { at: top, gain: .8, rate: 1.7 }); G.snd.play('puff', { at: top, gain: .6, rate: 1.5 }); this.record('(VISITOR OPENS THE JAR.)'); this.play(async (a) => { await tween(a, .40, (k) => { lid.position.lerpVectors(from, to, k).y += .60 * k * (1 - k); lid.rotation.set(k * T, 0, 0); }, (k) => k); lid.rotation.set(0, 0, 0); G.snd.play('setdown', { at: to, gain: .35, rate: 1.4 }); });
    this.tone = this.play(async (a) => {
      const at = top.clone(), m = this.mote, see = (k = 1) => { m.position.copy(at); m.scale.setScalar(k); m.quaternion.copy(G.player.q); m.visible = true; this.follow(at); this.hum?.move?.(at); }, stay = (s) => { const t0 = G.time; return a.until(() => { see(); return G.time - t0 > s; }); }; let t0 = G.time;
      await a.wait(.20); this.wave(0, 1, { speed: 60, mine: true }); this.gaze(at, { speed: 26, soft: .16, jit: .16, at: top, mine: true }); for (const q of [j, this.writer, this.usher]) q.look(() => at);
      const r = this.hum = G.snd.play('tone', { at, gain: .42, ref: 2.6 }), dur = r.dur || 2.2; G.ui.caption('Mm mm MM-mm-mm MM-mm, mm mm mm mm MM MM MM?', dur + .4, 0, 'You'); t0 = G.time; await a.until(() => { const t = G.time - t0; at.set(top.x + .03 * S(t * 7), top.y + .22 * smooth(0, 1.8, t) + .012 * S(t * 23), top.z + .03 * C(t * 6)); see(smooth(0, .4, t)); return t > dur + .3; });
      G.snd.play('gasp', { at: V(0, 4, 0), gain: 1.9, ref: 7 }); this.vf.uMood.value.x = 2; this.lower(a, { speed: 60 }); this.wave(4, .62, { at: top, speed: 34, soft: .20, jit: .12, mine: true }); this.puff(top, 26, .6); j.mood('wide', 9); j.leanV -= 4; this.record('(THE TONE IS OUT.)'); this.play((b) => this.flip(b, this.jarTag, 'EXHIBIT C\nEMPTY')); await stay(.85);
      // round the room, past his nose, and away
      const w = new THREE.CatmullRomCurve3([at.clone(), V(2.2, 2.3, -.4), V(.9, 3.6, -1.9), V(-.5, 4.15, -1.8), V(-2.1, 3.7, -.4), V(-1.6, 3.2, 1.3), V(.6, 3.9, 1.7), V(1.7, 5.0, .3), V(.4, 6.6, -1.0), V(-.6, 8.8, -.2), V(0, 11.2, .1), V(0, 14.4, 0)]), D = 5.2, L = [[.05, 7, 1.10], [.45, 11, 1.20], [.84, 13, 1.32]]; let nose = false; t0 = G.time;
      await a.until(() => { const t = G.time - t0, k = clamp(t / D, 0, 1), u = lerp(k * k, k, .7); w.getPoint(u, at); at.x += .05 * S(t * 17); at.y += .04 * S(t * 23); if (L.length && k > L[0][0]) { const [, n, rate] = L.shift(); this.hum = G.snd.play('tone', { at, gain: .5, rate, offset: this.words?.[n] ?? 0, ref: 3.2 }); } if (!nose && u > .25) { nose = true; j.leanV -= 7; G.snd.play('plate', { at: j.head(), gain: .30, rate: 1.5, ref: 3 }); } see(1 - .5 * u); return k >= 1; });
      m.visible = false; this.hum = null; this.record('(IT WENT UP.)'); at.set(0, 24, 0); this.follow(at); await a.wait(1.5); G.snd.play('cough', { at: this.around(250, 6, 0, 5), gain: .9, ref: 4 }); await a.wait(1.1);
      j.eyesUntil = 0; j.look('you'); if (LINES.ct_tone) await j.say('ct_tone', { clip: null, ref: 6 }); this.record('(EVERYBODY SAYS THEY\u2019RE FINE.)'); this.calm();
    });
  }
  // and breathe out
  calm(now = false) { const t = this.tone; this.loosed = false; this.tone = null; this.hum?.stop(); this.hum = null; this.mote.visible = false; this.vf.uMood.value.x = -1; const k = now ? { speed: 90, soft: .3, jit: .1 } : { at: V(0, 3, 0), speed: 8, soft: .6, jit: 1.2 }; this.wave(4, 0, k); this.gaze(BOARD, k); if (this.letgo) this.wave(0, 0, { ...k, jit: 2 }); this.chief.eyesUntil = 0; this.chief.look(this.letgo ? null : BOARD); this.writer.look(() => V(...this.marks.machine).add(V(0, .02, 0)), .6); this.usher.look(this.free ? null : 'you'); t?.stop(); }
  // It's hummed. There's a hum in the building already (the one in the drawer): this takes it to pieces, a period at a time, and puts them back at the pitch you'd say it
  async mumble() {
    const s = G.snd, h = await s.get('hum_tiny'); if (!h || s.buf.tone) return; const sr = h.sampleRate, d = h.getChannelData(0), T0 = Math.round(sr / 394), M_ = [], up = 1.5, from = []; let x = Math.round(4.40 * sr); for (let i = 0; i < 70; i++) { let q = x, v = -1e9; const was = M_[i - 1]; for (let k = x - (i ? 12 : T0); k < x + (i ? 12 : 0); k++) { let y = d[k]; if (i) { y = 0; for (let j = -T0 >> 1; j < T0 / 2; j += 2) y += d[k + j] * d[was + j]; } if (y > v) { v = y; q = k; } } M_.push(q); x = q + T0; }
    const all = TONE.reduce((t, q) => t + q[3] + q[5], 0) + .06, b = s.c.createBuffer(1, Math.ceil(all * sr), sr), o = b.getChannelData(0), W = Math.floor(T0 * 2 / up); let t = .012, m = 0, at = t * sr, pk = 0;
    for (const [a, c, e, len, k, gap] of TONE) { from.push(t); const end = t + len + gap; while (at < end * sr) { const u = (at / sr - t) / len, n = u < .4 ? lerp(a, c, smooth(0, .4, u)) : lerp(c, e, smooth(.4, 1, u)), f = 410 * 2 ** (n / 12) * (1 + .006 * S(at * .0031)), g = k * smooth(0, Math.min(.30, .016 / len), u) * lerp(1, len > .3 ? .62 : .42, smooth(.35, 1, u)) * (1 - smooth(.86, 1.02 + .5 * gap / len, u)), c0 = M_[Math.abs(m++ % 138 - 69)] - T0, i0 = Math.round(at) - (W >> 1); for (let i = 0; i < W && i0 + i < o.length; i++) if (i0 + i >= 0) { const y = c0 + i * up, j = Math.floor(y); o[i0 + i] += (d[j] + (d[j + 1] - d[j]) * (y - j)) * (.5 - .5 * C(T * i / W)) * g * Math.sqrt(410 / f); } at += sr / f; } t = end; }
    for (const v of o) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i < o.length; i++) o[i] *= .5 / pk; s.buf.tone = b; this.words = from;
  }
  // clicking on one of them. He isn't looking at you, and he isn't looking at anything
  poked(c, i) {
    const a = c.herd.a, o = i * 16, at = V(a[o], a[o + 1] + .9 * a[o + 8], a[o + 2]), n = a[o + 11] % 2097152 - 1040000; if (c === this.jurors) { if (c.one(G.gfx, i, 'ct_jolt', .9)) G.snd.play('peep', { at, gain: .3, rate: .8 + .5 * Math.random() }); return true; } if (c !== this.bench) return false;
    if (n >= 800 && n < 900) { G.snd.play('snore', { at, gain: .7, ref: 2.4 }); return true; } if (this.loosed || this.busy || this.spin || c.busy?.has(i)) return true; if (!this.up) { a[o + 10] = 0; c.one(G.gfx, i, 'ct_peek', 1.5); setTimeout(() => { a[o + 10] = 1; }, 1440); }
    const L = ['ct_poke', 'ct_poke2'][this.poke_]; if (LINES[L] && !this.free && !G.snd.live.size) { this.poke_++; this.aside = G.snd.say(L, { at }); } return true;
  }
  daylight(k) { this.dim('day', k); this.shaftU.uK.value = k; }
  // (by itself, so that it always comes back)
  dusk() { this.dusk_?.stop(); const k0 = this.weights.day; this.dusk_ = this.play(async (a) => { await tween(a, 1.3, (k) => this.daylight(lerp(k0, .28, k))); await a.wait(2.2); await tween(a, 2.2, (k) => this.daylight(lerp(.28, 1, k))); }); }

  // ---------------------------------------------------------------- entirely on the merits
  async acquit(a, early = false) {
    const j = this.chief; this.free = true; this.early = early; if (early) this.record('(THE COURT HADN\u2019T FINISHED.)'); G.phone.hint('ha. go on, before they read the other side'); await a.wait(.55); this.wave(3, 1, { at: V(0, 4, -3), speed: 34, soft: .30, jit: .12 }); G.snd.play('cards', { at: V(0, 4, 0), gain: .25, ref: 7, rate: .7 }); await a.wait(.40); this.chorus('oh', 16, { secs: .55, rate: .86, gain: .30 }); await a.wait(.87); this.wave(3, 0, { speed: 40, soft: .3, jit: .3 }); j.play('ct_grand', { fade: .4 }); await this.tell(a, 'ct8'); await a.wait(.15); this.record('ENTIRELY ON THE MERITS:'); await this.here(a);
    const up = this.show(a, CELL.not, { speed: 10 }); await a.wait(.57); j.say('ct9', { clip: null, ref: 7, gain: 1.09 }); this.play((b) => this.release(b)); await up; this.record('NOT GUILTY.', '(CHEERING.)'); this.turnTo = 1; this.party();
  }
  // the doors: him first. (By itself, so that nothing you do now can stop it)
  async release(a) {
    // The bench starts to part on the verdict. His qualifications can follow you out.
    const j = this.chief; await a.wait(.88); j.play('ct_bench', { fade: .5 }); G.snd.play('bolt', { at: V(0, 1.2, -2.7), gain: .55, rate: .8, ref: 3 }); await a.wait(.35); this.openTo = 1; this.play(async (b) => { await b.wait(.55); this.sinkTo = 1; this.sinkV = 0; G.snd.play('latch', { at: V(0, .6, -.6), gain: .8, rate: .62, ref: 2.4 }); G.snd.play('turning', { at: V(0, .2, -.6), gain: .20, rate: 2.2, ref: 2.4 }); }); G.snd.play('door_open', { at: V(0, 1.4, -2.7), gain: .58, rate: .62, ref: 4 }); G.snd.play('turning', { at: V(0, 2.4, -2.7), gain: .29, rate: 1.7, ref: 4 }); this.record('(THE BENCH OPENS.)'); await a.wait(1.5); this.play(async (b) => { await b.until(() => this.exit); this.exit.open(); G.snd.play('door_open', { at: V(0, 1, -3.7), gain: .6 }); }); j.look('you'); await a.until(()=>!j.voice||j.voice.over,5); await a.wait(.38);
    if (G.player.room !== this) { this.letgo = true; return; }
    await this.tell(a, 'ct12', { write: true }); G.phone.text(...(this.early ? ['that was quick', 'i\u2019d only typed guilty'] : ['congratulations', 'i assume'])); await a.wait(1.5); j.look(null); await a.wait(3);
    if (this.verdict === CELL.not && !this.spin) { await this.lower(a, { speed: 7, soft: .7, at: V(0, 3, 0) }); this.gaze(V(0, 2.0, -1), { speed: 9, soft: .6, jit: 1.4 }); this.wave(0, 0, { at: V(0, 3, 0), speed: 6, soft: .8, jit: 2.5 }); } this.raiseTo = 0; this.letgo = true;
  }
  party() {
    this.wave(5, 1, { speed: 9, soft: .35, jit: .3 }); this.vf.uMood.value.x = -1; this.toss(); this.sheets.visible = true; this.fallU.uT0.value = U.uTime.value; this.jurors.alt(1, 0, 4, -3, 60, .1); if (G.player.room === this) G.snd.loop('murmur', 'murmur', { gain: .62, at: V(0, 5, -1), ref: 6, fade: .65 }); G.snd.play('bustle', { at: V(0, 4, 0), gain: .49, ref: 8 }); G.snd.play('cheer', { at: V(0, 4.5, -1), gain: .57, ref: 7 });
    this.chorus('oh', 21, { secs: 2.4, rate: 1.12, gain: .17 }); this.chorus('st_right', 6, { secs: 3.2, rate: 1.06, gain: .135 }); this.chorus('st_right2', 6, { secs: 4.4, rate: 1.0, gain: .12 });
    this.play(async (b) => { for (let i = 0; i < 26; i++) { G.snd.play('clack', { at: this.around(Math.random() * 360, 5, 0, 2 + 7 * Math.random()), gain: .06 + .05 * Math.random(), rate: 1.3 + .6 * Math.random(), ref: 5 }); await b.wait(.08 + .16 * Math.random()); } }); this.play(async (b) => { await b.wait(6.5); this.wave(5, 0, { speed: 12, soft: .7, jit: .8 }); if (G.player.room === this) G.snd.loop('murmur', 'murmur', { gain: .34, fade: 3 }); this.wakeJury(false); this.turnTo = 0; });
  }

  // he writes that down as well
  async reading(a) {
    const p = G.player, on = () => p.room === this && p.eye.distanceTo(this.rollAt) < 2.5 && _v.copy(this.rollAt).sub(p.eye).normalize().dot(p.dir) > .93; const L = ['(VISITOR READS THIS.)', '(STILL READING.)', '(VISITOR READS \u201cSTILL READING\u201d.)', '(HELLO.)']; for (const t of L) { await a.until(on); await a.wait(1.3); if (!on()) { await a.until(on); } await a.until(() => !this.line && !this.inq.length); this.record(t); await a.wait(2.6); } const M2 = ['(BREATHES IN.)', '(BREATHES OUT.)']; for (let i = 0; ; i++) { await a.wait(7 + 9 * Math.random()); await a.until(() => p.room === this && !this.line && !this.inq.length); this.record(M2[i % 2]); }
  }
}
