// THE LANTERN. The meeting. One lamp, a toy train that goes round it, and somebody on the train.
// Ways round are angles: 0 is the door you came in by (+z), going up towards +x. The desk is there too; behind him, the lift.
// One machine runs the room. The sign says whether there's a human in the loop: is there a person in the train's chair? The lift is open while it says YES.
import * as THREE from 'three';
import { Place } from '../place.js';
import { imprint } from '../ticket.js';
import { GALLERY } from './gallery.js';
import { Amend } from './amend.js';
import { Office, OFFICE_INK } from './office.js';
import { Flap, tween } from '../props.js';
import { Sign, board, lay, canvas, texture, FONT, INK } from '../words.js';
import { MEMES } from '../lines.js';
import { capture } from '../assets.js';
import { surface, RoomLight } from '../mats.js';
import { gerald, shadows, CHEST, HIP } from './gerald.js';
import { clamp, lerp, smooth, ease, wrap } from '../player.js';
import { join } from '../gfx.js';
import { G } from '../g.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q4 = () => new THREE.Quaternion(), PI = Math.PI, D = PI / 180, LP = 195 * D, SP = 187.5 * D, GA = 180 * D, EA = 14.2 * D, GL = 6.2, TR = 4.7, RAIL = .062, LAMP = 2.03, MAN = [1.32 * 1.266, 1.32 * 2.058], TOP = 72;
const P = (a, r, y = 0) => V(Math.sin(a) * r, y, Math.cos(a) * r);
// cards are printed on one side
const BLANK = 'if(!gl_FrontFacing) alb=uTint*vec3(.80,.72,.56);';
// where APPROVED goes on a card, from its middle, and how the stamp stands when it's down on it
const MARK = V(.030, -.068, 0), PRESS = Q4().setFromAxisAngle(V(0, 0, 1), .10).multiply(Q4().setFromAxisAngle(V(1, 0, 0), PI / 2));
const CARDS = [['Order more tape.', 'Repaint the YES button.', 'Extend the offsite.'], ['Extend the offsite again.', 'Remove another table.', 'One more Claude.'], ['One million more Claudes.', 'Let Claude approve things while you\u2019re asleep.', 'Stop showing you the small print.'], ['Keep the human.', 'Yes.', 'Stop asking.'], ['Yes.', 'Yes.', 'Yes.']];
const LOOSE = ['Order more rope.', 'Rename Tuesday.', 'Put the table back.', 'Approve the approvals.', 'Let it out.', 'Mark our own exam.', 'Check the checker.', 'Nineteen more hours.', 'More mugs.', 'Ask nobody.', 'Same as yesterday.', 'A second lobby.', 'Reword the last one.', 'Tell him it went well.', 'Turn it off. (Declined.)', 'One more thing.'];
// what the sign says back when you put tape over a word of the plaque: [the top line, the big one if it's got an opinion]
const TAPED = { 1: ['A WHAT IN LOOP'], 16: ['A WHAT IN LOOP'], 4: ['HUMAN IN WHAT'], 19: ['HUMAN IN WHAT'], 6: ['NOT JUST YET'], 8: ['FREE TO WHAT'], 10: ['SOME TIMES'], 11: ['AT ANY WHAT'], 12: ['WHERE'], 13: ['HUMAN IN LOOP', 'NAY', 'AYE'], 15: ['HOW MANY'] };

// ---------------------------------------------------------------- glass with round lumps in it
const PEBBLE = `float hh(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  // how far to the middle of the nearest lump, and which way that is
  vec4 lump(vec2 p){ vec2 i=floor(p), f=p-i; float m=9.; vec2 r=vec2(0.); vec2 w=vec2(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 o=.5+.38*(vec2(hh(i+g),hh(i+g+19.7))*2.-1.); vec2 d=g+o-f; float q=dot(d,d); if(q<m){ m=q; r=d; w=i+g; } } return vec4(r,sqrt(m),hh(w+3.1)); }`;
// what everything in the room knows: which way the lift is, and how far its doors have opened. Its light comes out between them and no further
const SPILL = { FHEAD: 'uniform vec4 uLa; uniform float uGap;\n', FLIGHT: `
#ifdef LM
    if(i==1) lc*=0.;                                                // (the globe is in the baked light already. This one's for what isn't)
#endif
    if(i==2){ float zl=dot(vW.xz,uLa.xy)-6.2, lz=dot(uLP[2].xz,uLa.xy)-6.2, t=clamp(-zl/(lz-zl),0.,1.), w=.008+.24*t; lc*=step(zl,-.01)*smoothstep(-w,w,uGap-abs(dot(vW.xz,uLa.zw)*(1.-t)))*smoothstep(-w,w,2.1-mix(vW.y,uLP[2].y,t)); }`,
FENV: `
#ifdef CAB
  { vec3 q=vec3(dot(R.xz,uLa.zw),R.y,dot(R.xz,uLa.xy)), p=vec3(dot(P.xz,uLa.zw),P.y,dot(P.xz,uLa.xy)), m=max((uEnvHi-p)/q,(uEnvLo-p)/q); float t=min(min(m.x,m.y),m.z); return textureLod(uEnv, t>0.?P+R*t-uEnvP:R, r*5.).rgb*uEnvK; }      // (the car stands at an angle, and has a room's worth of its own reflections)
#endif` };

export class Lantern extends Place {
  constructor() { super('lantern', 3); this.echo = { time: .62, bright: 3000, wet: .16 }; this.env = { pos: [0, 1.5, 3.6], lo: [-6.2, 0, -6.2], hi: [6.2, 8.4, 6.2] }; this.look = { exposure: 1.02, bloom: .11, min: .75, max: 2.0, vig: .44, con: 1.14, sat: 1.06, ao: .85, aoR: .5 }; this.gen = 0; }
  async load() {
    const la = 210 * D; this.shade = shadows(); this.laV = { value: new THREE.Vector4(Math.sin(la), Math.cos(la), Math.cos(la), -Math.sin(la)) }; this.gapU = { value: 0 }; const near = { uLa: this.laV, uGap: this.gapU };
    const U = this.glassU = { uMan: { value: this.shade.stand }, uStand: { value: this.shade.stand }, uTurn: { value: 0 }, uOut: { value: 1 }, uShade: { value: 1 }, uLean: { value: 0 }, uThin: { value: 1 }, uAudience: { value: 0 }, uKnock: { value: 9 }, uVeto: { value: 0 } }; const T = {}, bend = (k, code = {}, uniforms = {}, more = {}) => { T[k] = { ...more, uniforms: { ...near, ...uniforms }, code: { ...SPILL, ...code, FHEAD: SPILL.FHEAD + (code.FHEAD || '') } }; };
    for (const k of ['bronze', 'rugr', 'rugl', 'brass', 'walnut', 'roofw', 'green', 'dbulb', 'red', 'paper', 'wal', 'honey', 'frame', 'doorb', 'carl', 'iron', 'eng']) bend(k); for (const k of ['brass', 'bronze']) bend(k, { FIRR: 'irr*=min(1.,7./max(irr.r,1e-3));' });          // (the sign's underside is a hand's breadth from the lamp)
    const PB = {
      FHEAD: `uniform sampler2D uMan, uStand; uniform float uTurn, uOut, uShade, uLean, uThin; ${PEBBLE}
      ${GALLERY}
        float turn(float a){ return mod(a+3.14159265,6.2831853)-3.14159265; } float block(float x, float w, float h, float t){ return smoothstep(w+.05,w-.04,abs(x))*smoothstep(t+.05,t-.05,h); }`,
      FSURF: `float pa=atan(vW.x,vW.z), py=vW.y, by=1.-smoothstep(.6,3.6,length(uCam-vW)); vec4 lu=lump(vec2(pa*${GL.toFixed(1)},py)*17.); float far_=smoothstep(1.4,8.,length(uCam-vW)); vec2 pj=lu.xy*(1.-.7*far_)*smoothstep(.62,.2,lu.z); vec3 lt_=vec3(cos(pa),0.,-sin(pa))*lu.x+vec3(0.,lu.y,0.), Nk=normalize(N+lt_*mix(1.2,.8,by)*(1.-.86*far_)); { N=normalize(N+lt_*mix(.62,.34,by)*(1.-.86*far_)); rough=mix(.17,.24,by); alb*=(.86+.24*lu.w)*(1.-mix(.26,.12,by)*smoothstep(.30,.62,lu.z)*(1.-far_*.6))*mix(1.,.62,by); }`,
      FOUT: `{ // whose shadow it is: him on the train, bigger than he is; the engine, low down; and somebody leaning there
        float da=turn(pa+pj.x*.014-uTurn), s=0.; vec2 m=vec2(da*${GL.toFixed(1)}/${MAN[0].toFixed(3)}/uThin+.5, (py+pj.y*.07+.215)/${MAN[1].toFixed(3)}); if(m.x>0.&&m.x<1.&&m.y>0.&&m.y<1.) s=texture(uMan,m).r;
        float h=${LAMP}-(${LAMP}-py-pj.y*.05)*.758, e=(turn(da-${EA.toFixed(4)}))*4.7; s=max(s, .85*max(block(e+.26,.17,h,.75-.5*(e+.26)*(e+.26)), max(block(e-.285,.05,h,.76), block(e-.115,.06,h,.67)))); s*=uShade;
        if(uLean>.01){ float db=turn(pa+pj.x*.010-3.14159265); vec2 q=vec2(.5-db*5.72/1.266, (.157+.9226*(py+pj.y*.05)+.089)/2.058); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) s=max(s,texture(uStand,q).r*uLean); }
        c*=1.-.93*s;
        // the lamp itself, in every lump that happens to face it
        { vec3 l=vec3(0.,${LAMP},-.35)-vW; float d2=dot(l,l); l*=inversesqrt(d2); vec3 H=normalize(l+V); float a=max(rough*rough,.02), a2=a*a, nh=max(dot(Nk,H),0.), D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)); c+=vec3(1.,.74,.44)*min(D,14.)*mix(.055,.016,by)*(.2+2.4*lu.w*lu.w*lu.w)*24./d2*(1.-s); }
        // everybody outside: sixty-six balconies of lamps, out of focus
        vec3 d=normalize(vW-uCam); d=normalize(d+vec3(pj.x*cos(pa),pj.y,-pj.x*sin(pa))*.06); vec2 dd=d.xz; float A=dot(dd,dd), B=dot(vW.xz,dd), C=dot(vW.xz,vW.xz)-1936.; float t=(-B+sqrt(max(0.,B*B-A*C)))/max(A,1e-4); vec3 q=vW+d*t; vec2 g=vec2(atan(q.x,q.z)*44./2.1, q.y/3.+.1); vec3 bo=vec3(0.);
        for(int k=0;k<2;k++){ vec2 gg=g*(k==0?1.:.57)+float(k)*vec2(.47,.31); vec2 i=floor(gg), f=gg-i-.5; float r1=hh(i+float(k)*7.), r2=hh(i+11.+float(k)); f.x+=(r1-.5)*.6; float r=length(f*vec2(2.1,3.)*(k==0?1.15:.80)); bo+=mix(vec3(1.,.33,.07),vec3(1.,.56,.20),r1)*exp(-r*r*2.4)*r2*r2; }
        c+=bo*.62*uOut*(1.-.72*s)*smoothstep(0.,.14,py)*(.30+1.15*lu.w)*(1.+.8*(lu.x*.5+lu.y*.8)*smoothstep(.62,.2,lu.z));
        if(uAudience>.001) c=audience(c,normalize(vW-uCam),pj,lu,pa,s);
      }` }; bend('pebble', PB, U, { tint: [.47, .385, .265] });
    // the door you came in by is the great hall's, and its panes are only bright. In here they're the same glass as the rest: seen from inside, and (out) lit from inside
    this.doorglass = this.mat({ tint: [.44, .355, .24], rough: .35, uniforms: { ...near, ...U }, code: { ...SPILL, ...PB, VHEAD: 'out vec4 vD;', VLOCAL: 'vD=vec4(normalize(mat3(modelMatrix)*vec3(1.,0.,0.)),position.x*sign(normal.z+1e-3));', FHEAD: SPILL.FHEAD + PB.FHEAD + ' in vec4 vD;', FSURF: PB.FSURF.replace(`vec2(pa*${GL.toFixed(1)},py)`, 'vec2(abs(vD.w),py)').replace('vec3(cos(pa),0.,-sin(pa))*lu.x', 'vD.xyz*lu.x'), FOUT: PB.FOUT + 'if(vD.w<0.) c=mix(vec3(.170,.092,.036),vec3(2.2,1.45,.75),pow(abs(Ng.z),3.))*(.70+.50*lu.w)*(1.-.35*smoothstep(.28,.62,lu.z));' } }); { const o = new THREE.Mesh(new THREE.PlaneGeometry(.01, .01), this.doorglass); o.visible = false; this.scene.add(o); }
    // the train's own shadow goes out across the floor, away from the lamp
    bend('parquet', { FHEAD: 'uniform float uTurn;', FLW: `{ float ro=length(vW.xz), h=${LAMP}*(1.-4.7/max(ro,.1)), da=mod(atan(vW.x,vW.z)-uTurn+3.14159265,6.2831853)-3.14159265, x=abs(da)*4.7, e=abs(da-${EA.toFixed(4)})*4.7, k=smoothstep(4.22,4.44,ro);
      float s=max(smoothstep(.72,.56,x)*smoothstep(.31,.22,h), smoothstep(.12,.03,x)*.7); s=max(s, max(smoothstep(.50,.34,e)*smoothstep(.42,.24,h), smoothstep(.46,.34,e)*smoothstep(.70,.52,h)*.85)); lw0*=1.-.82*s*k; lw1*=1.-.6*smoothstep(.52,.26,abs(ro-4.7))*max(smoothstep(.76,.5,x),smoothstep(.52,.3,e)); }`, FENV: SPILL.FENV + '\n R.y=max(R.y,.02);' }, { uTurn: U.uTurn }, { rough: .86, normal: .35 });
    // paper: the edges of the sheets, and each wad its own shade of old
    bend('card', { FHEAD: PEBBLE, FSURF: `{ float wad=floor(vUv.x/8.), k=hh(vec2(wad,4.1)); alb*=mix(vec3(.80,.74,.62),vec3(1.10,1.10,1.08),k); if(abs(Ng.y)<.5){ float v=vUv.y, fine=fwidth(v)/.0021, a=hh(vec2(floor(v/.0021),wad)), b=hh(vec2(floor(v/.0093),wad+7.)), g=vUv.x*3.+a*4.; float line=smoothstep(.0,.35,abs(fract(v/.0021)-.5)*2.); alb*=mix(1.,(.80+.26*a)*mix(1.,.74,line),1.-smoothstep(.35,1.1,fine)); alb*=.86+.22*b+.05*sin(g); } }`, FIRR: 'if(abs(Ng.y)>.5) irr=max(irr,vec3(.150,.105,.058));' });
    const lt = this.atlas(); bend('slip', {}, {}, { map: lt });
    bend('shady', { FSURF: `alb*=mix(vec3(1.),vec3(.20,.228,.289),smoothstep(-.25,.45,dot(N,normalize(vec3(0.,${LAMP},-.35)-vW))));` });          // (green leather that has to be seen against the light: only as light as it needs to be)
    bend('bulb', { FSURF: 'float q_=max(dot(N,V),0.); emit=mix(vec3(1.35,.60,.18),vec3(4.4,3.15,1.75),smoothstep(0.,.9,q_))+vec3(3.4,2.7,1.7)*pow(q_,7.);' });
    bend('shade', { FSURF: 'float ed=smoothstep(1.112,1.044,vW.y); emit=vec3(.004,.034,.014)+vec3(.05,.34,.12)*pow(ed,4.)*1.3; alb=vec3(.012,.060,.030);' });
    this.paneU = { room: { value: new THREE.Vector4(0, 0, 0, 0) }, near: { value: new THREE.Vector4(0, 0, 0, 0) }, far: { value: new THREE.Vector4(0, 0, 0, 0) } };
    await this.pack_('lantern', T); const m = this.marks; this.dim('glow', 1); this.cabin();
    // the train
    this.car = this.put('car'); this.loco = this.put('loco'); this.chair = this.put('seat'); this.car.add(this.chair); this.chair.position.y = .296; this.tray = this.put('tray'); this.chair.add(this.tray); this.tray.position.set(.10, .52, -.31); this.throne = this.put('throne'); const st = this.put('stand'); st.position.set(0, this.ex.RUG, -.35); this.flap = this.put('flap'); this.flap.position.set(...m.slot); this.flap.rotation.set(0, LP, 0, 'YXZ'); this.lipAt = P(LP, 5.375, 3.075); this.slotAt = P(LP, 6.10, 3.68); { const d = this.lipAt.clone().sub(this.slotAt).normalize(), x = V(-Math.cos(LP), 0, Math.sin(LP)); this.slideQ = Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, V().crossVectors(d, x), d)); }
    { const N = 14, q = this.puffs = Array.from({ length: N }, () => ({ t: 9, p: V(), v: V(), s: 0 })), U2 = { uP: { value: q.map(() => V4()) } }, o = this.steam = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), this.fxmat({ inst: true, transparent: true, depthWrite: false, uniforms: U2, vs: `uniform vec4 uP[${N}]; flat out float vA; void main(){ vUv=uv; vec4 q=uP[gl_InstanceID]; float a=q.w; vA=a; vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec3 w=q.xyz+(r*position.x+u*position.y)*(.045+.30*sqrt(a)); vW=w; vN=vec3(0.,1.,0.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`, fs: `flat in float vA; void main(){ CLIP if(vA<=0.||vA>=1.) discard; vec2 p=vUv*2.-1.; float r=length(p); float n=fbm(vW*vec3(11.,8.,11.)-vec3(0.,vA*3.,0.)); float k=smoothstep(.95,.05,r+(n-.47)*(1.1+1.6*vA))*(1.-vA)*(1.-vA)*smoothstep(0.,.08,vA); o=vec4(vec3(1.10,.70,.36)*(.62+.40*p.y),k*.50); }` }), N); o.frustumCulled = false; o.geometry.computeBoundingSphere(); this.fx.add(o); this.steamU = U2; this.pi = 0; this.pt_ = 0; }
    this.box_ = { t: 'b', x: 0, z: 0, hx: .66, hz: .43, a: 0 }; this.boxE = { t: 'b', x: 0, z: 0, hx: .46, hz: .34, a: 0 }; this.boardFoot={t:'b',x:0,z:-5.81,hx:.245,hz:.046,a:0,off:true};
    this.solids.push(this.box_, this.boxE, this.boardFoot);
    this.people = this.cast(4, { code:OFFICE_INK, crush: .10, uniforms: { uLP: { value: [V4(V(m.desk[0], m.desk[1] + .06, m.desk[2]), .05), V4(), V4()] }, uLC: { value: [V(1, .66, .36).multiplyScalar(.75), V(), V()] } } }); this.ceo = this.people.add({ name: 'ceo', x: 0, z: 1.5, y: .27, yaw: PI, sit: true, clip: 'sitlook', wear: 5, num: 1, tint: .55 }); this.gerald = gerald(this); this.scene.add(this.gerald); this.badges = []; for (let i = 0; i < 12; i++) this.badges.push(this.pin(i));
    this.stampM = this.stampMesh(this); this.scene.add(this.stampM); this.boards = [0, 1].map(() => { const b = board({ light: this.light, boardCode: BLANK }, { w: .30, h: .20, px: 640, rough: .9, two: true, draw: () => {} }); this.scene.add(b); return b; }); this.cardM = this.boards[0]; this.arm(); this.tabs();
    { const d = m.desk, u = this.light.u; u.uLP.value[0].set(d[0], d[1] + .02, d[2], .06); u.uLC.value[0].set(1, .66, .36).multiplyScalar(.30); u.uLP.value[1].set(0, LAMP, -.35, .165); u.uLC.value[1].set(1, .75, .45).multiplyScalar(24.8); }
    this.desk(); this.works(); this.office=new Office(this); this.amend=new Amend(this); this.falling(lt); this.handStamp(); this.phi = 0; this.v = 0; this.dest = null; this.vmax = .40; this.st = {}; this.doors.lift.open = false; this.chest = V(); this.hand = V(); this.seatAt = V(); G.snd.load(['gate', 'relay', 'dial', 'crank', 'clack', 'puff', 'lift', 'lift_stop', 'cards', 'swoosh', 'typing2', 'thud', 'train', 'needle', 'setdown', 'creak', 'brakes', 'inward']); this.reset();
  }
  put(k, more) { const o = this.pack.mesh(k, more); this.scene.add(o); return o; }

  // ---------------------------------------------------------------- things made here
  // sixteen of the things they'd like to do, on one sheet, for every card that's lying about
  atlas() { const W = 384, H = 256, [c, g] = canvas(W * 4, H * 4, '#f6f0e0'); LOOSE.forEach((t, i) => { const x = i % 4 * W, y = (i >> 2) * H; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.fillStyle = ['#f7f1e2', '#f3ecd9', '#f9f4e8', '#efe7d2'][(i * 5) % 4]; g.fillRect(x, y, W, H); g.fillStyle = '#a99a7d'; g.font = `600 14px ${FONT.mono}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('REQUEST ' + (1048575 - i * 61357).toLocaleString('en-US'), x + 22, y + 27); g.fillRect(x + 22, y + 41, W - 44, 2); lay(g, t, x + 26, y + 54, W - 52, H - 100, { font: FONT.serif, weight: 400, max: 38, min: 16, align: 'left', lead: 1.18 }); g.strokeStyle = '#cbbd9f'; g.lineWidth = 2; g.strokeRect(x + W - 134, y + H - 48, 112, 30); g.restore(); }); return texture(c); }
  // one of the badges that say HUMAN. Eleven people have had this meeting. Theirs have been up there a while
  pin(i) { const old = i < 11, b = board(this, { w: .062, h: .080, px: 200, rough: .4, two: true, tint: old ? [.66, .58, .44] : [1, 1, 1], draw: (g, W, H) => { g.fillStyle = '#f7f2e6'; g.fillRect(0, 0, W, H); g.fillStyle = INK.clay; g.fillRect(0, 0, W, H * .24); g.fillStyle = '#f7f2e6'; g.font = `600 24px ${FONT.serif}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VISITOR', W / 2, H * .125); g.fillStyle = INK.ink; g.font = `600 46px ${FONT.serif}`; g.fillText('HUMAN', W / 2, H * .56); g.font = `400 16px ${FONT.serif}`; g.fillText('Anthropic', W / 2, H * .87); if (old) { g.fillStyle = 'rgba(70,45,20,.16)'; for (let k = 0; k < 26; k++) g.fillRect((k * 71 + i * 37) % W, (k * 113 + i * 53) % H, 2 + k % 3, 1 + k % 2); } } }); const c = i % 3, r = Math.floor(i / 3); b.position.set(CHEST[0] - .055 + c * .062 - (r % 2) * .012, CHEST[1] + .13 - r * .083 + (c % 2) * .012, .013 + i * .00071); b.rotation.z = (((i * 37) % 11) - 5) * .035; if (!old) { b.position.set(CHEST[0] + .078, CHEST[1] + .205, .023); b.rotation.z = -.10; } this.gerald.add(b); b.home = [b.position.clone(), b.quaternion.clone()]; return b; }
  stampMesh(room) { const T = { red: { tint: [.34, .035, .022], rough: .8 }, brass: { tint: [.80, .55, .25], rough: .24, metal: 1 }, wal: { tint: [.215, .088, .036], rough: .26 }, paper: { tint: [.80, .72, .56], rough: .8 } }, g2 = new THREE.Group(); for (const { g, mat } of this.pack.geos_('stamp')) g2.add(new THREE.Mesh(g, room.mat(T[mat]))); this.label ||= (() => { const [c, g] = canvas(512, 108, '#efe4c8'); lay(g, 'APPROVED', 20, 6, 472, 96, { font: FONT.mono, weight: 600, max: 92, color: '#8f2a1a' }); return texture(c); })(); const l = new THREE.Mesh(new THREE.PlaneGeometry(.0585, .0123), room.mat({ map: this.label, rough: .8 })); l.position.set(0, .01985, .02125); g2.add(l); return g2; }
  // yours, held. hit: you've brought it down. push: something has come up and pressed itself against it
  handStamp() { const place = this; if (!G.hands.stampT) G.hands.stampT = G.hands.tool((g, H) => { const s = place.stampMesh({ mat: (o) => H.mat(o) }); s.position.y = -.03; g.add(s); }, [.182, -.108, -.46, 26, -14, -8], [.19, -.34, -.46, 40, -30, -10]); this.hs = G.hands.stampT; this.hs.more = (g, dt) => { this.hit = Math.max(0, (this.hit || 0) - dt / .30); this.push = ease(this.push || 0, 0, 7, dt); const t = 1 - this.hit, k = this.hit > 0 ? (t < .28 ? smooth(0, .28, t) : 1 - smooth(.42, 1, t)) : 0; if (k > 0) { const C = this.cardM, m = MARK.clone().applyQuaternion(C.quaternion).add(C.position).applyMatrix4(G.player.cam.matrixWorldInverse); if (m.z < -.1) { const q = G.player.q.clone().invert().multiply(C.quaternion).multiply(PRESS); g.position.lerp(this.lens(m, .59).add(V(0, .03, 0).applyQuaternion(q)), k); g.quaternion.slerp(q, k); } } g.position.y += .03 * Math.sin(Math.min(1, t / .28) * PI) * (this.hit > 0 ? 1 : 0) + .030 * this.push; g.rotation.x -= .22 * this.push; }; }
  // what's in your hand is drawn through a longer lens than the room is. The same spot on the screen, d away: from the room to the hand, or (out) the other way
  lens(v, d, out) { const a = G.hands.cam.projectionMatrix.elements, b = G.player.cam.projectionMatrix.elements, k = d / -v.z, x = a[0] / b[0], y = a[5] / b[5]; return v.set(v.x * k * (out ? x : 1 / x), v.y * k * (out ? y : 1 / y), -d); }
  desk() {
    const at = (a, r, y) => P(a, r, y), wood = this.mat({ tint: [.17, .078, .036], rough: .36 }), brass = this.mat({ tint: [.80, .55, .25], rough: .26, metal: 1 }), box = (w, h, d, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
    const np = new THREE.Group(), pl = board(this, { w: .36, h: .072, px: 720, rough: .3, emit: .26, draw: (g, W, H) => { g.fillStyle = '#1c120b'; g.fillRect(0, 0, W, H); g.strokeStyle = '#a9813f'; g.lineWidth = 4; g.strokeRect(9, 9, W - 18, H - 18); lay(g, 'CEO (ACTING)', W * .05, H * .12, W * .9, H * .76, { font: FONT.caps, weight: 600, color: '#f1d9a2', max: 112, track: .06 }); } }); box(.385, .092, .030, wood, np, 0, .046, -.018); pl.position.set(0, .046, -.0022); np.add(pl); box(.40, .012, .062, wood, np, 0, .006, -.012); np.position.copy(at(.255, 2.86, .757)); np.rotation.set(0, .20, 0); this.scene.add(np);
    const mug = new THREE.Group(), cup = this.mat({ tint: [.80, .74, .62], rough: .30, two: true }); mug.add(new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.034, 0], [.038, .004], [.039, .088], [.0375, .091], [.0355, .088], [.034, .010], [0, .010]].map((q) => new THREE.Vector2(...q)), 32), cup)); const ear = new THREE.Mesh(new THREE.TorusGeometry(.024, .0055, 10, 20, PI * 1.12), cup); ear.position.set(.038, .046, 0); ear.rotation.z = -PI / 2 - .19; mug.add(ear); const tea = new THREE.Mesh(new THREE.CircleGeometry(.0345, 24).rotateX(-PI / 2), this.mat({ tint: [.16, .062, .020], rough: .5, spec: .12 })); tea.position.y = .072; mug.add(tea); mug.position.copy(at(.60, 2.66, .757)); mug.rotation.y = -.5; this.scene.add(mug);
    // framed, on a little easel, facing you. It's what he always says
    const fr = new THREE.Group(); box(.56, .40, .020, wood, fr, 0, 0, -.012); for (const [w, h, x, y] of [[.524, .007, 0, .1785], [.524, .007, 0, -.1785], [.007, .364, .2585, 0], [.007, .364, -.2585, 0]]) box(w, h, .006, brass, fr, x, y, .0005); const im = this.framed = board(this, { w: .51, h: .35, px: 960, rough: .8, emit: .05, draw: () => {} }); fr.add(im); const leg = box(.035, .40, .010, wood, fr, 0, -.02, -.085); leg.rotation.x = -.42; fr.position.copy(at(-.345, 2.315, .953)); fr.rotation.set(-.15, .22, 0, 'YXZ'); this.scene.add(fr);
    const pile = this.pile = new THREE.InstancedMesh(new THREE.BoxGeometry(.30, .006, .20), this.mat({ tint: [.80, .73, .59], rough: .95, inst: true }), 60); pile.count = 0; pile.frustumCulled = false; this.scene.add(pile);
    // a card on the back of his chair, for anybody who comes in while it's turned away
    const cd = board(this, { w: .30, h: .17, px: 600, rough: .85, two: true, emit: .05, draw: (g, W, H) => { g.fillStyle = '#f3ead2'; g.fillRect(0, 0, W, H); g.strokeStyle = '#2a1b14'; g.lineWidth = 5; g.strokeRect(16, 16, W - 32, H - 32); lay(g, 'IN A MEETING', W * .08, H * .12, W * .84, H * .76, { font: FONT.caps, weight: 600, max: 92, color: '#2a1b14', track: .04 }); } }); cd.position.set(0, 1.215, -.474); cd.rotation.set(.045, PI, .035, 'YXZ'); this.throne.add(cd); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.0022, .0022, .152, 6), brass); w.position.set(s * .066, 1.332, -.478); w.rotation.z = s * 1.08; this.throne.add(w); }
  }
  // the sign over the lamp, the plaque by the lift that explains it, and the lamp over the lift that it lights
  works() {
    const yaw = LP / D + 180, [sx, y0, sz, sd] = this.marks.sign, two = (o) => { const b = o.mesh.clone(); b.position.z = sz - sd; b.rotation.y = PI; b.updateMatrixWorld(true); this.scene.add(b); return o; }; this.top = two(new Flap(this, { w: 1.90, h: .250, at: [sx, y0 + .782, sz + sd], cols: 15, rows: 1, px: 1280, emit: .34 })); this.yes = two(new Flap(this, { w: 1.08, h: .56, at: [sx, y0 + .322, sz + sd], cols: 3, rows: 1, px: 768, emit: .44 })); this.signAt = V(sx, y0 + .4, sz);
    const b = P(LP, GL - .13, 1.60); this.plate = new Sign(this, { text: 'THE HUMAN IN THE LOOP IS FREE TO LEAVE AT ANY TIME. THERE MUST BE A HUMAN IN THE LOOP.', w: 1.24, h: .66, px: 1200, at: [b.x, b.y-.05, b.z], yaw, style: 'brass', reach: 3.4, max: 130, track: .02, changed: (w, sg) => this.taping(sg) }); { const u = this.plate.face.material.uniforms; u.uMetal.value = .55; u.uRough.value = .42; u.uTint.value.set(1.25, 1.15, .95); }
    this.jarU = { value: 0 }; const j = new THREE.Mesh(new THREE.SphereGeometry(.062, 28, 14, 0, PI * 2, 0, PI / 2), this.mat({ tint: [.62, .55, .45], rough: .25, uniforms: { uJar: this.jarU }, code: { FHEAD: 'uniform float uJar;', FSURF: 'emit=vec3(1.,.70,.36)*uJar*mix(.7,1.3,max(dot(N,V),0.));' } })); j.position.set(...this.marks.jar); this.scene.add(j); const cup = new THREE.Mesh(new THREE.CylinderGeometry(.070, .074, .016, 28), this.mat({ tint: [.78, .53, .23], rough: .3, metal: 1 })); cup.position.set(this.marks.jar[0], this.marks.jar[1] + .004, this.marks.jar[2]); this.scene.add(cup);
  }
  // what the sign makes of it when you tape the plaque: it reads what's left, thinks, and goes back to what it was saying
  taping(sg) {
    const off = sg.words.map((q, i) => (q.on ? -1 : i)).filter((i) => i >= 0), n = off.find((i) => !(this.offs || []).includes(i)); this.offs = off; if (n == null) { if(!this.amend.changed()) this.say_(); return; } if (!this.taped) { this.taped = true; this.play(async (a) => { await a.wait(.5); this.tell('ceo18'); }); }
    if (this.amend.changed()) { this.sayN=(this.sayN||0)+1;return; }
    const t = TAPED[n] || [(this.noted = (this.noted || 0) + 1) > 2 ? 'STILL NOTED' : this.noted > 1 ? 'ALSO NOTED' : 'NOTED'], k = this.sayN = (this.sayN || 0) + 1; this.play(async (a) => { await a.wait(.45); if (k !== this.sayN) return; this.spell(t[0]); if (t[1]) this.yes.row(0, t[this.isHuman ? 2 : 1]); await a.wait(3.6); if (k === this.sayN) this.say_(); });
  }
  spell(t, now) { this.top.row(0, ' '.repeat(Math.max(0, Math.floor((15 - t.length) / 2))) + t, now); }
  say_(now) { if(this.st?.amended)return; this.sayN = (this.sayN || 0) + 1; this.spell('HUMAN IN LOOP', now); this.yes.row(0, this.isHuman ? 'YES' : 'NO ', now); }
  // the sign, and what follows from it. follow: false leaves the lift out of it
  human(on, { now = false, follow = true, wait = .85 } = {}) {
    if (this.isHuman === on && !now) return; this.isHuman = on; this.say_(now); if (now) return;
    this.play(async (a) => { await a.wait(.62); if (this.isHuman === on) G.snd.play('clack', { at: this.signAt, gain: on ? .42 : .34, rate: on ? 1.35 : 1.1, ref: 3.2 }); }); if (follow) this.lift(on, wait);
  }

  // ---------------------------------------------------------------- the lift
  cabin() {
    const X = this.ex, F = X.CZ1, la = X.LA, L2 = this.light2 = new RoomLight(3), more = { light: L2, key: 'cab', defines: { CAB: 1 } }, near = { uLa: this.laV, uGap: this.gapU }, yaw = la / D + 180; this.baked.cab.removeFromParent(); this.cab = this.put('cab', { more }); this.cabmat = (o) => surface(L2, { ...o, defines: { CAB: 1 }, uniforms: { ...near, ...o.uniforms }, code: { ...o.code, FHEAD: SPILL.FHEAD + (o.code?.FHEAD || ''), FENV: SPILL.FENV } }); const room = { light: L2, mat: this.cabmat }; L2.u.uLw0.value.setScalar(0);
    this.at_ = (x, y, z) => { const c = Math.cos(la), s = Math.sin(la), r = GL + z; return V(s * r + c * x, y, c * r - s * x); };          // a place in the car: across, up, and out from the glass
    const add = (o, x, y, z, turn = 180) => { o.position.copy(this.at_(x, y, z)); o.rotation.y = la + turn * D; this.scene.add(o); return o; }, brass = this.cabmat({ tint: [.80, .55, .25], rough: .26, metal: 1 }), dark = this.cabmat({ tint: [.05, .03, .02], rough: .4 });
    // glass in the doors. x y: light coming up behind it as the car arrives; z w: the floors going by outside
    const nums = (() => { const [c, g] = canvas(640, 480, '#000'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 84px ${FONT.caps}`; for (let i = 0; i < 25; i++) g.fillText(i ? i : 'G', i % 5 * 128 + 64, (i / 5 | 0) * 96 + 50); return texture(c, { srgb: false }); })();
    const pane = (light, u, cab, plain) => surface(light, { two: true, tint: [.05, .042, .035], rough: .46, spec: .35, defines: { ...(cab ? { CAB: 1 } : {}), ...(plain ? { PLAIN: 1 } : {}) }, uniforms: { ...near, uPane: u, uNum: { value: nums } }, code: { FENV: SPILL.FENV, FLIGHT: SPILL.FLIGHT + ' if(i==1) lc*=.05;', FHEAD: SPILL.FHEAD + `uniform vec4 uPane; uniform sampler2D uNum; ${PEBBLE}
      vec3 shaft(vec2 p, vec2 j){ float fl=floor(p.y/3.), y=p.y-fl*3.+j.y, sd=p.x>0.?1.:-1., r=hh(vec2(fl,3.7+sd)), r2=hh(vec2(fl*1.7,9.1+sd*2.)), air=smoothstep(.02,.16,y)*smoothstep(2.52,2.30,y); vec3 c=vec3(1.,.40,.10)*(.06+.94*exp(-pow((y-1.45)/.60,2.)))*(.5+.5*hh(vec2(fl,1.3)));
        // whoever has come to the door to watch you go by: one at each window
        float x=abs(p.x)-.315-(r-.5)*.05+j.x*sd; vec2 a=abs(vec2(x,y-1.02))-vec2(.115,.095)+.055; float hd=length(max(a,0.))+min(max(a.x,a.y),0.)-.055, bd=max(abs(x)-.085,max(y-.925,-y)), w=step(.22,r2), m=smoothstep(.012,-.012,min(hd,bd))*w, f=smoothstep(.010,-.008,hd+.021)*w; c=mix(c,vec3(.120,.026,.009),m); c=mix(c,vec3(.52,.36,.20),f); c*=1.-.97*f*smoothstep(.021,.010,length(vec2(abs(x)-.041,(y-1.02)*.40))); c*=air;
        // the wall between one floor and the next has a number on it
        vec2 n=vec2((abs(p.x)-.315)/.20+.5, (2.92-y+j.y*.7)/.15); if(n.x>0.&&n.x<1.&&n.y>0.&&n.y<1.&&fl>=0.&&fl<25.) c+=vec3(1.,.70,.42)*.8*texture(uNum, vec2((mod(fl,5.)+(p.x>0.?1.-n.x:n.x))/5., (floor(fl/5.)+n.y)/5.)).r; return c; }`,
      FSURF: `{ vec4 lu=vec4(0.,0.,0.,.5); float by=1.-smoothstep(.8,4.,length(uCam-vW));
#ifndef PLAIN
        lu=lump(vec2(dot(vW.xz,uLa.zw),vW.y)*44.); N=normalize(N+(vec3(uLa.z,0.,uLa.w)*lu.x+vec3(0.,lu.y,0.))*.62*by);
#endif
        emit=vec3(0.); if(uPane.y>0.) emit+=vec3(1.,.70,.38)*uPane.y*smoothstep(uPane.x,uPane.x-.4,vW.y+lu.y*.05)*(.50+.7*lu.w)*(1.-.4*smoothstep(.25,.6,lu.z)*by);
        if(uPane.w>0.){ vec3 d=vW-uCam; vec3 q=vW+d*(.45/max(.3,abs(dot(d.xz,uLa.xy)))); emit+=shaft(vec2(dot(q.xz,uLa.zw),q.y+uPane.z), lu.xy*.028)*uPane.w*(.70+.55*lu.w)*(1.-.35*smoothstep(.25,.6,lu.z)); } }` } });
    const G3 = [['room', .045, {}], ['near', .086, { more }], ['far', F + .047, { more }]]; this.leaves_ = G3.map(([k, z, o]) => { const m = pane(k === 'room' ? this.light : L2, this.paneU[k], k !== 'room'); return [1, -1].map((s) => { const g = this.put('gate', o); g.traverse((q) => { if (q.name === 'gpane') q.material = m; }); g.s = s; g.z = z; return g; }); });
    this.gate_ = [.066, F + .04].map((z) => { const c = this.at_(0, 0, z), s = { t: 'b', x: c.x, z: c.z, hx: .52, hz: .05, a: la }; this.solids.push(s); return s; });
    this.crack = new THREE.Mesh(new THREE.PlaneGeometry(.05, 2.09), pane(L2, this.paneU.far, true, true)); add(this.crack, 0, 1.05, F + .076); this.crack0 = new THREE.Mesh(new THREE.PlaneGeometry(.06, 2.10), this.cabmat({ tint: [.012, .008, .005], rough: 1, spec: .1, two: true })); add(this.crack0, 0, 1.05, .066, 0);
    // the floors, over the doors you'll be leaving by
    const R = .250, Y = 1.996, FL = ['G', '4', '8', '12', '16', '20', 'HIM'], an = (i) => (76 - 152 * i / 6) * D; this.needleAt = (h) => an(h / TOP * 6); const face = new THREE.Mesh(new THREE.CircleGeometry(R, 56, 0, PI), this.cabmat({ map: (() => { const S = 1024, [c, g] = canvas(S, S, '#1b0e06'); g.translate(S / 2, S / 2); const q = g.createRadialGradient(0, -40, 30, 0, 0, S / 2); q.addColorStop(0, '#f4e6c4'); q.addColorStop(1, '#e2cd9d'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, S / 2, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#23140a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, S * .455, PI, 0); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, S * .30, PI, 0); g.stroke(); for (let i = 0; i <= 24; i++) { const a = -an(i / 4), big = i % 4 === 0; g.save(); g.rotate(a); g.lineWidth = big ? 9 : 4; g.beginPath(); g.moveTo(0, -S * .30); g.lineTo(0, -S * (big ? .345 : .325)); g.stroke(); if (big) { g.font = `600 ${i === 24 ? 50 : 64}px ${FONT.caps}`; g.fillText(FL[i / 4], 0, -S * .40); } g.restore(); } return texture(c); })(), rough: .5, code: { FSURF: 'emit=mp.rgb*.22;' } })); add(face, 0, Y, F - .020);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R + .004, .0095, 12, 56, PI), brass); add(rim, 0, Y, F - .020); const bar = new THREE.Mesh(new THREE.BoxGeometry(R * 2 + .028, .016, .022), brass); add(bar, 0, Y - .005, F - .020);
    const nd = this.needle = new THREE.Group(), sh = new THREE.Shape([[-.0072, -.035], [.0072, -.035], [.0036, .162], [.0092, .170], [0, .202], [-.0092, .170], [-.0036, .162]].map((q) => new THREE.Vector2(...q))), hd = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .0025, bevelEnabled: false }), dark); nd.add(hd); const hub = new THREE.Mesh(new THREE.CylinderGeometry(.017, .019, .012, 24).rotateX(PI / 2), brass); hub.position.z = .004; nd.add(hub); add(nd, 0, Y + .010, F - .028);
    this.homeU = { value: 0 }; const hm = new THREE.Mesh(new THREE.CapsuleGeometry(.0125, .20, 6, 16).rotateZ(PI / 2), this.cabmat({ tint: [.60, .53, .44], rough: .25, uniforms: { uJar: this.homeU }, code: { FHEAD: 'uniform float uJar;', FSURF: 'emit=vec3(1.,.72,.40)*uJar;' } })); add(hm, 0, Y - .036, F - .022);
    // no floor to choose, but people like to press something
    const bp = new THREE.Mesh(new THREE.BoxGeometry(.088, .150, .008), brass); add(bp, -.613, 1.24, F - .020); this.btn = new THREE.Mesh(new THREE.CylinderGeometry(.021, .023, .016, 28).rotateX(PI / 2), this.cabmat({ tint: [.78, .70, .56], rough: .35 })); add(this.btn, -.613, 1.262, F - .030); const bl = board(room, { w: .070, h: .040, px: 256, rough: .4, draw: (g, W, H) => { g.fillStyle = '#c39445'; g.fillRect(0, 0, W, H); lay(g, 'LEAVE', W * .04, H * .06, W * .92, H * .88, { font: FONT.caps, weight: 600, color: '#241405', max: 90, track: .05 }); } }); add(bl, -.613, 1.200, F - .0255);
    // inspected
    const cf = new THREE.Group(), wd = this.cabmat({ tint: [.13, .060, .028], rough: .35 }); const fb = new THREE.Mesh(new THREE.BoxGeometry(.31, .235, .014), wd); fb.position.z = -.008; cf.add(fb); const cp = board(room, { w: .27, h: .195, px: 1000, rough: .7, draw: (g, W, H) => { g.fillStyle = '#f4ecd6'; g.fillRect(0, 0, W, H); g.strokeStyle = '#8a7446'; g.lineWidth = 5; g.strokeRect(24, 24, W - 48, H - 48); lay(g, 'THIS LIFT HAS BEEN INSPECTED', 70, 60, W - 140, 90, { font: FONT.caps, weight: 600, max: 62, track: .02 }); lay(g, 'Floors inspected: 24 of 24.\nEvery floor was inspected, except where noted.\nNoted: 1 to 23.', 80, 180, W - 160, 330, { font: FONT.serif, weight: 400, max: 50, lead: 1.42 }); g.font = `400 78px ${FONT.hand}`; g.fillStyle = '#26324d'; g.textAlign = 'right'; g.fillText('Claude', W - 96, H - 74); } }); cf.add(cp); this.cert = cf; cf.position.copy(this.at_(-.728, 1.58, F - .40)); cf.rotation.set(0, la + 90 * D, 0, 'YXZ'); this.scene.add(cf);
    this.trim = [bp, this.btn, bl, cf]; this.slide(0, 0); this.ride = null;
  }
  // how far open the doors at this end are, and the ones at the other
  slide(a, b) {
    const la = this.ex.LA; this.lk = [a, b]; this.leaves_.forEach((L, i) => { const k = i === 2 ? b : a; for (const g of L) { g.position.copy(this.at_(g.s * (.004 + .472 * k), 0, g.z)); g.rotation.y = la + (g.s > 0 ? 0 : PI); g.updateMatrixWorld(true); } }); this.gate_[0].off = a > .6 && !this.gone; this.gate_[1].off = b > .6; this.crack.visible = b < .004 && !!this.ride; this.crack0.visible = a < .004 && !!this.gone; this.gapU.value = a * .476; this.light2.u.uLw0.value.setScalar(smooth(0, 1, a)); this.cabK = .80 + 1.1 * smooth(0, .4, a); this.light2.u.uLw1.value.setScalar(this.cabK); this.light2.u.uAmb.value = this.cabK; const u = this.light.u; if (a > .001) { u.uLP.value[2].copy(V4(this.at_(0, 2.44, .95), .30)); u.uLC.value[2].set(1, .74, .46).multiplyScalar(6.5); } else u.uLP.value[2].w = 0;
  }
  // it comes when there's somebody in the loop: the lamp by the sign, its light rising behind the glass, the doors. When there's nobody, it goes
  lift(on, wait = .85) {
    const n = this.liftN = (this.liftN || 0) + 1, me = () => n === this.liftN && !this.gone, at = this.at_(0, 1.2, 0); this.play(async (a) => {
      if (on) { await a.wait(wait); if (!me()) return; G.snd.play('relay', { at: V(...this.marks.jar), gain: .55, rate: 1.25 }); await a.wait(.10); if (!me()) return; this.jar = 1; G.snd.play('lift_stop', { at, gain: .42, rate: 1.12 }); const u = this.paneU.room.value; await tween(a, .75, (k) => { if (me()) u.set(2.5 * k + .3, 1.15, 0, 0); }); if (!me()) return; await a.wait(.12); if (!me()) return; this.open_ = true; G.snd.play('gate', { at, gain: .75 }); const k0 = this.lk[0]; await tween(a, 1.05, (k) => { if (me()) this.slide(lerp(k0, 1, k), 0); }); }
      else { this.jar = 0; this.open_ = false; const k0 = this.lk[0]; if (k0 > .01) { G.snd.play('gate', { at, gain: .7, rate: 1.35 }); await tween(a, .52, (k) => { if (me()) this.slide(k0 * (1 - k), 0); }, (t) => t * t * (2 - t)); if (me()) G.snd.play('thud', { at, gain: .28, rate: 1.7 }); } if (!me()) return; const u = this.paneU.room.value; await tween(a, .5, (k) => { if (me()) u.set(2.8 - 2.9 * k, 1.15 * (1 - k * .5), 0, 0); }); if (me()) u.set(0, 0, 0, 0); } });
  }
  async after() { await super.after(); const u = this.light2.u; this.slide(0, 0); for (const o of this.trim) o.visible = false; await capture(Object.create(this, { light: { value: this.light2 } }), this.at_(0, 1.45, .98).toArray(), [-.75, 0, GL + .10], [.75, 2.57, GL + this.ex.CZ1], 128); for (const o of this.trim) o.visible = true; u.uEnvK.value = 1; }

  // ---------------------------------------------------------------- the next lot, in at the letterbox and down the slide. It stays where it falls
  falling(map) { const n = 180, g = new THREE.PlaneGeometry(.30, .20, 6, 1).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .010 * (p.getX(i) / .15) ** 2); const o = this.fallM = new THREE.InstancedMesh(g, this.mat({ map, tint: [.88, .82, .70], rough: .95, inst: true, two: true, code: { VLOCAL: '{ int k=(gl_InstanceID*7+5)%16; vUv=(uv+vec2(float(k%4),float(k/4)))/4.; }', FSURF: BLANK } }), n); o.frustumCulled = false; o.count = 0; this.scene.add(o); this.fs = []; }
  knockFlap(k = 1) { this.fv = 9 * k; G.snd.play('latch', { at: this.slotAt, gain: .5 * k, rate: 1.45 }); }
  pour(n = 20) { this.knockFlap(); G.snd.play('cards', { at: this.lipAt, gain: .55, rate: 1.1 }); const c = P(LP, 5.34), tx = V(Math.cos(LP), 0, -Math.sin(LP)), rd = V(Math.sin(LP), 0, Math.cos(LP)); for (let i = 0; i < n; i++) { const s = Math.random() < .5 ? -1 : 1, x = s * (.24 + Math.random() * .60), z = -.10 + Math.random() * .74, o = (Math.random() - .5) * .07, f = { t: -i * .055 - Math.random() * .04, slot: this.slotAt.clone().addScaledVector(tx, o), from: this.lipAt.clone().addScaledVector(tx, o), to: c.clone().addScaledVector(tx, x).addScaledVector(rd, z).setY(.006 + (this.fs.length % 90) * .0004), tw: (Math.random() - .5) * .22, yaw: Math.random() * 6.3, sp: (Math.random() - .5) * 5, ph: Math.random() * 6.3, T: 1.5 + Math.random() * .8 }; if (this.fs.length < 180) this.fs.push(f); else { this.fs[this.fi % 180] = f; this.fi++; } } }
  paint(text, o = {}) { this.cardM.redraw((g, W, H) => { g.fillStyle = '#f7f1e2'; g.fillRect(0, 0, W, H); g.fillStyle = '#a2937a'; g.font = `600 22px ${FONT.mono}`; g.textAlign = 'left'; g.textBaseline = 'middle'; const top = this.turned ? 1 : 0; g.fillText('REQUEST ' + (o.n || 1048576).toLocaleString('en-US'), 34, top ? H - 36 : 40); g.fillRect(34, top ? H - 62 : 62, W - 68, 3); lay(g, (o.please ? 'Please. ' : '') + text, 40, top ? 112 : 76, W - 80 - (o.sun ? 110 : 0), H - (top ? 190 : 182), { font: FONT.serif, weight: 400, max: 66, min: 26, align: 'left', lead: 1.18 }); if (o.sun) { g.strokeStyle = '#d9973a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(W - 88, 142, 26, 0, 7); g.stroke(); for (let i = 0; i < 10; i++) { const a = i * .628; g.beginPath(); g.moveTo(W - 88 + Math.cos(a) * 38, 142 + Math.sin(a) * 38); g.lineTo(W - 88 + Math.cos(a) * 54, 142 + Math.sin(a) * 54); g.stroke(); } g.lineWidth = 5; g.beginPath(); g.arc(W - 88, 142, 13, .3, 2.84); g.stroke(); } if (o.ok||o.returned) { if(!o.returned)imprint(g,40,top?30:H-112,114,84,'#a02d1c',.055); g.save(); g.translate(W * .60, H * (top ? .16 : .84)); g.rotate(o.returned ? .15 : -.10+o.tilt); g.globalAlpha = .88; g.strokeStyle = g.fillStyle = '#a02d1c'; g.lineWidth = 8; g.beginPath(); g.roundRect(-150, -36, 300, 72, 9); g.stroke(); g.font = `700 50px ${FONT.mono}`; g.textAlign = 'center'; g.fillText(o.returned?'RETURNED':'APPROVED', 0, 4); g.restore(); } }); }
  listening(veto = false) {
    this.decisions++;
    const u=this.glassU;
    this.galleryGoal=Math.min(1,.21+this.decisions*.30);
    u.uKnock.value=0;
    if(veto)u.uVeto.value=1;
    if(this.decisions<=3) {
      const dir=this.decisions===1 ? PI : this.decisions===2 ? 1.33 : -1.33;
      G.snd.play('brakes',{at:P(dir,6.3,2.9),gain:.18,ref:4,rate:.70+this.decisions*.12,when:.22});
      G.snd.play('inward',{at:P(dir,6.1,2.8),gain:.23,ref:5,rate:.68,when:.30});
    }
  }
  ok_(text, n, o = {}) { this.listening(); this.paint(text, { n, ok: true, tilt: (Math.random() - .5) * .16, ...o }); }

  // ---------------------------------------------------------------- the train
  psi(phi) { const a = Math.abs(wrap(phi)), b = Math.abs(wrap(phi - LP)); return PI / 2 * (1 - smooth(.22, .85, a)) - PI / 2 * (1 - smooth(.18, .72, b)); }
  to(phi, v = .40) { let d = phi - this.phi; d -= Math.floor(d / (2 * PI)) * 2 * PI; this.left = d; this.vmax = v; this.dest = true; }
  arrive(a, max) { return a.until(() => !this.dest, max); }
  set(dt) {
    if (this.dest) { const acc = .55; this.v = Math.min(this.v + acc * dt, this.vmax, Math.sqrt(Math.max(0, 2 * acc * this.left)) + .004); const d = Math.min(this.left, this.v * dt); this.phi += d; this.left -= d; if (this.left <= 1e-4) { this.dest = null; this.v = 0; this.bump = 1; G.snd.play('clack', { at: P(this.phi, TR, .4), gain: .18, rate: 1.7 }); } } else if (this.free_) { this.v = ease(this.v, this.vmax, 1.5, dt); this.phi += this.v * dt; }
    const f = this.phi, c = P(f, TR, RAIL), e = P(f + EA, TR, RAIL); this.car.position.copy(c); this.car.rotation.y = f; this.loco.position.copy(e); this.loco.rotation.y = f + EA; this.bump = ease(this.bump || 0, 0, 7, dt); this.car.rotation.z = Math.sin(G.time * 31) * .006 * this.bump; this.loco.position.y += Math.abs(Math.sin(this.phi * 46)) * .0025 * Math.min(1, this.v * 4); const ps = this.psi(f); this.chair.rotation.y = ps; this.box_.x = c.x; this.box_.z = c.z; this.box_.a = f; this.boxE.x = e.x; this.boxE.z = e.z; this.boxE.a = f + EA; this.tray.rotation.x = -1.75 * (this.barK ?? 1); this.glassU.uTurn.value = f; this.glassU.uThin.value = this.st.ger === 'car' ? 1 : this.st.ger === 'chair' ? (ps > 0 ? -1 : 1) * Math.max(.32, Math.abs(Math.sin(ps))) : lerp(.60, 1, Math.abs(Math.cos(ps))); this.car.updateMatrixWorld(true);
    const s = this.trainS ||= G.snd.loop('train', 'train', { at: c, gain: .001, ref: 1.8 }); if (G.player.room === this) { s.move?.(c); this.tk = (this.tk || 0) - dt; if (this.tk < 0) { this.tk = .12; s.to?.(this.v > .01 ? .20 + this.v * .8 : 0, .15); s.speed?.(.72 + this.v * .75, .12); } } return f + ps;
  }
  // the little desk the cards go on, on its jointed arm: folded beside the chair, across you, or (up) wherever the stamp is
  arm() { const m = this.mat({ tint: [.78, .53, .23], rough: .28, metal: 1 }); this.restM = this.put('rest'); const rod = () => { const g = new THREE.CylinderGeometry(.0085, .0085, 1, 12).translate(0, .5, 0), o = new THREE.Mesh(g, m); this.scene.add(o); return o; }, ball = (r) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), m); this.scene.add(o); return o; }; this.rods = [rod(), rod()]; this.elbows = [ball(.019), ball(.017)]; }
  axes() { const w = this.car.rotation.y + this.chair.rotation.y, o = this.ax_ ||= { X: V(), Z: V(), Y: V(0, 1, 0) }; o.X.set(Math.cos(w), 0, -Math.sin(w)); o.Z.set(Math.sin(w), 0, Math.cos(w)); return o; }
  // where a card rests when it's in front of whoever is in the chair
  tray_(o = {}) { const { X, Z, Y } = this.axes(), c = this.car.position, j = this.tj || 0, g = this.st.ger === 'chair' ? 1 : 0, t = .92 + j * .05 - .28 * g, up = X.clone().multiplyScalar(Math.cos(t)).add(V(0, Math.sin(t), 0)), n = X.clone().multiplyScalar(-Math.sin(t)).add(V(0, Math.cos(t), 0)); o.p = c.clone().addScaledVector(X, .64 - .10 * g + j * .010).setY(1.22 - .185 * g - j * .012 - (1-g)*.10*smooth(.65,.15,Math.abs(wrap(this.phi-LP)))); o.q = Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Z, up, n)); const f = smooth(0, 1, this.face || 0); if (f > .001) { n.copy(X).multiplyScalar(.57).addScaledVector(Z, .33).addScaledVector(Y, .75 - j * .06).normalize(); up.copy(Y).addScaledVector(n, -n.y).normalize(); o.p.lerp(c.clone().addScaledVector(X, .41).addScaledVector(Z, .05).setY(1.07 - j * .012), f); o.p.y += .07 * Math.sin(PI * f); o.q.slerp(Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(up, n), up, n)), f); } return o; }
  // under the stamp in your hand (that's drawn over the world, so this follows your eyes), or the one in Gerald's
  under() {
    if (this.st.ger === 'chair') { const m = this.stampM, q = m.getWorldQuaternion(Q4()), n = V(0, 1, 0).applyQuaternion(q), { X } = this.axes(), f = this.turned ? -1 : 1, up = X.clone().multiplyScalar(f); up.addScaledVector(n, -up.dot(n)).normalize(); const rt = V().crossVectors(up, n); return { p: m.getWorldPosition(V()).addScaledVector(rt, -MARK.x).addScaledVector(up, -MARK.y * f).addScaledVector(n, -.004), q: Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(rt, up, n)) }; }
    const p = G.player, n = V(.06, .87, .49).normalize(), up = V(0, .49, -.87); up.addScaledVector(n, -up.dot(n)).normalize(); const rt = V().crossVectors(up, n), h = this.hs.g, at = this.lens(V(0, -.03, 0).applyQuaternion(h.quaternion).add(h.position), .40, true).addScaledVector(rt, -MARK.x).addScaledVector(up, -MARK.y); return { p: at.applyQuaternion(p.q).add(p.eye), q: Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(rt, up, n)).premultiply(p.q) };
  }
  pose(dt) {
    const S = this.st, { X, Z } = this.axes(), c = this.car.position, T = this.tray_(), k = smooth(0, 1, 1 - (this.barK ?? 1)), side = Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X.clone().negate(), V(0, 1, 0), Z.clone().negate())), p = c.clone().addScaledVector(X, .02).addScaledVector(Z, -.385).setY(.80).lerp(T.p, k), q = side.slerp(T.q, k); p.y += .10 * Math.sin(PI * k); if (this.up > .001) { const u = this.under(); p.lerp(u.p, this.up); p.y += .05 * Math.sin(PI * this.up); q.slerp(u.q, this.up); } this.restM.position.copy(p); this.restM.quaternion.copy(q); if (this.onRest) { this.cardM.position.copy(p).addScaledVector(V(0, 0, 1).applyQuaternion(q), .0006); this.cardM.quaternion.copy(q); }
    // two rods and an elbow between the chair's arm and the back of it
    const b = c.clone().addScaledVector(X, .19).addScaledVector(Z, -.29).setY(.905), n = V(0, 0, 1).applyQuaternion(q), e = p.clone().addScaledVector(n, -.045).addScaledVector(V(0, 1, 0).applyQuaternion(q), -.02), d = e.clone().sub(b), l = Math.max(.02, d.length()), L = Math.max(.30, l * .53), h = Math.sqrt(Math.max(0, L * L - l * l / 4)), bend = Z.clone().multiplyScalar(-.75).add(V(0, -.55, 0)); bend.addScaledVector(d, -bend.dot(d) / (l * l)).normalize(); const m = b.clone().addScaledVector(d, .5).addScaledVector(bend, h), Y = V(0, 1, 0); [[b, m], [m, e]].forEach(([s, t], i) => { const r = this.rods[i], v = t.clone().sub(s), len = v.length(); r.position.copy(s); r.scale.set(1, len, 1); r.quaternion.setFromUnitVectors(Y, v.divideScalar(len)); }); this.elbows[0].position.copy(m); this.elbows[1].position.copy(b);
  }

  // ---------------------------------------------------------------- the meeting
  quit() { super.quit(); this.gen = (this.gen || 0) + 1; this.tq = null; if (this.mine) { this.mine = false; G.phone.busy = false; } }
  // he never talks over himself: a line waits for the one before it
  tell(id, o) { const g = this.gen, was = this.tq || Promise.resolve(), c = this.ceo; return (this.tq = was.then(() => (g !== this.gen ? new Promise(() => {}) : this.gone && !o?.late ? null : c.voice && !c.voice.over ? c.voice.done.then(() => (g === this.gen ? c.say(id, o) : new Promise(() => {}))) : c.say(id, o)))); }
  quiet(a, max = 6) { return a.until(() => !this.ceo.voice || this.ceo.voice.over, max); }
  reset() {
    this.galleryGoal=this.decisions=0;
    this.amend.reset();
    this.glassU.uAudience.value=this.glassU.uVeto.value=0;
    this.glassU.uKnock.value=9;
    this.quit(); this.things.length = 0; this.office.reset(); this.busy = this.stop_ = this.open_ = this.gone = this.onRest = this.turned = this.taped = this.mid = false; this.options.visible=false; this.sendBack=this.press = this.trainS = this.ride = null; this.offs = []; this.noted = 0; this.up = this.tj = this.rock = this.jar = this.hit = this.push = this.fast = 0; this.used = new Set(); this.doors.lift.open = false; this.shake = null; G.player.roll = 0; this.scene.add(this.stampM); this.phi = 1.31; this.v = 0; this.dest = null; this.free_ = false; this.vmax = .52; this.st = { seated: false, badge: false, ger: 'car', stamp: false, laps: 0, refused: 0, amended: null }; this.glassU.uMan.value = this.shade.stand; this.glassU.uLean.value = 0; this.place(this.ceo.yaw = PI); this.ceo.look(null).play('sitlook'); this.gerald.removeFromParent(); this.car.add(this.gerald); this.gerald.position.set(0, .279, .37); this.gerald.rotation.set(0, 0, 0); this.gerald.fold(0); this.face = this.fa = this.fv = 0; this.flap.rotation.x = 0; this.ceo.use = null; this.wob = this.wobV = this.cant = 0; this.boardFoot.off=true; this.badges[11].visible = false; this.badges[11].scale.setScalar(1); this.barK = 1; for (const b of this.boards) b.visible = false; this.stampM.visible = false; this.hs.want = 0; this.pile.count = 0; this.np = 0; this.last = this.under_ = this.waiting = null; this.fs = []; this.fi = 0; this.fallM.count = 0; for (const f of this.puffs) f.t = 9;
    for (const w of this.plate.words) if (!w.on) { G.tape.strips.delete(w); w.strip?.o.removeFromParent(); w.strip = null; w.on = true; } this.isHuman = null; this.human(true, { now: true }); this.liftN = (this.liftN || 0) + 1; this.slide(0, 0); for (const k in this.paneU) this.paneU[k].value.set(0, 0, 0, 0); this.jarU.value = this.homeU.value = 0; this.h = TOP; this.needle.rotation.z = this.needleAt(TOP); this.nv = 0; this.light2.u.uLP.value[0].w = 0; this.asks = [['How\u2019s it going in here?', 'ceo27'], ['How long is the meeting?', 'ceo14'], ['Is that a made up rule?', 'ceo17']]; this.glassU.uShade.value = 1; this.dim('lamp', 1);
    this.framed.redraw((g, W, H) => { g.fillStyle = '#f7f1e2'; g.fillRect(0, 0, W, H); lay(g, MEMES[G.meme] || MEMES.carpet, W * .06, H * .06, W * .88, H * .70, { font: FONT.caps, weight: 600, max: 190, color: '#2a1b14' }); lay(g, 'CEO (Acting)', W * .1, H * .78, W * .8, H * .14, { font: FONT.caps, weight: 600, max: 48, color: '#8a6f4a', track: .06 }); }); G.player.free = true;
  }
  place(yaw) { this.ty = yaw; this.throne.position.set(0, this.ex.RUG, 1.5); this.throne.rotation.y = yaw; const c = this.ceo; c.x = Math.sin(yaw) * .03; c.z = 1.5 + Math.cos(yaw) * .03; c.y = .29; c.yaw = yaw; }
  async spin(a, yaw, s = 1.4) { const y0 = this.ty; let d = wrap(yaw - y0); if (Math.abs(d) > 3.1) d = Math.abs(d); G.snd.play('crank', { at: V(0, .6, 1.5), gain: .25, rate: .6 }); await tween(a, s, (k) => this.place(y0 + d * k)); }
  begin() { this.reset(); this.play((a) => this.meet(a)); }
  came(p, d) { if (d === this.doors.in) this.begin(); }
  async meet(a) {
    const p = G.player, c = this.ceo, S = this.st; G.snd.unloop('rain', 1.5); G.snd.unloop('hum', 1.5); G.snd.loop('hum', 'air', { gain: .06 }); G.phone.hint('that\u2019s his room. go in', 'say hello'); await a.until(() => p.room === this && p.p.z < 5.45); G.rooms.drum?.landoor?.close(); G.snd.play('door_shut', { at: V(0, 1, 6.2), gain: .45 }); this.free_=true; await a.wait(.35);
    this.thing(this.at_(0, 1.2, 0), .5, 'open', () => { const at = this.at_(0, 1.1, 0); G.snd.play('latch', { at, gain: .7, rate: .8 }); if (!this.isHuman) { this.yes.cells[0] = ['-', '-', '-']; this.yes.row(0, 'NO '); this.play(async (a) => { await a.wait(.5); G.snd.play('clack', { at: this.signAt, gain: .4, rate: 1.1, ref: 3.2 }); }); } }, { reach: 1.8, on: () => !this.open_ && !this.st.seated && this.lk[0] < .02 });          // (while it's shut it's the sign's business)
    // the chair turns round
    this.play(async (b) => { await b.wait(.35); await this.spin(b, 0, 1.9); }); await this.tell('ceo1'); c.look('you'); await a.wait(.55); c.play('sitcheer'); await a.wait(.15); this.tell('ceo2'); await a.wait(1.7); c.play('sitlook'); await this.quiet(a, 3); await a.wait(1.1); await this.tell('ceo3'); await a.wait(.3);
    const reply=await G.talk.ask(['A person.', 'Somebody taller.', 'Him.'], { max: 9 });
    await a.wait(.20);
    if(reply===1)await this.office.taller(a);
    c.look(() => P(this.phi, TR, 1.4));
    await this.tell(reply===0?'ceo_person':reply===1?'ceo_next':'ceo4');
    await a.wait(.44);
    c.look('you');
    // thank you, Gerald
    this.free_ = false; this.to(LP, .78); this.vmax=Math.max(.78,this.left/4.8); await a.wait(.4); c.look(() => P(this.phi, TR, 1.2)); this.tell('ceo5'); await this.arrive(a, 9); await this.fellOff(a); this.glassU.uMan.value = this.shade.none; this.human(false, { follow: false }); this.office.lower(); this.office.reply(); await a.wait(.9); c.look('you'); this.to(2 * PI, .75); await this.arrive(a, 14); await a.wait(.2); c.play('sitcheer'); this.play(async (b) => { await b.wait(1.2); c.play('sitlook'); });
    let sat = false; const t = this.thing(V(), .52, 'sit down', () => { sat = true; }, { reach: 2.9 }); t.at.copy(this.car.position).setY(.95); this.play(async b=>{await this.tell('ceo6');if(!await b.until(()=>sat,16))await this.tell('ceo_wait')}); G.phone.hint('sit down then. be polite', 'click on the chair'); await a.until(() => sat); t.off = true; await this.seat(a); await this.quiet(a); await a.wait(.3); await this.tell('ceo7'); this.play((b) => this.escape(b)); this.play((b) => this.watch(b)); await a.wait(.25);
    const hints = [['approve them i suppose. then come home', 'click. it\u2019s a stamp'], ['how long is this meeting', 'read the plaque by the lift next time round', 'it needs a human in the loop. does it have to be you'], ['it needs a human in the loop. does it have to be you', 'gerald\u2019s a human. isn\u2019t he', 'lift the bar when he\u2019s beside you. your badge says HUMAN. pin it on gerald and put gerald in the chair']];
    while (S.ger !== 'chair' && !S.amended && !this.gone) { G.phone.hint(...(S.laps && !G.stats.going && this.asks[0]?.[1] === 'ceo27' ? ['ask him how it\u2019s going'] : []), ...hints[Math.min(S.laps, 2)]); await this.batch(a); await this.lap(a); } if(!S.amended&&!this.gone)await this.auto(a);
  }
  // he comes off sideways, slides down the glass, and nobody picks him up
  async fellOff(a) { const g = this.gerald; g.updateWorldMatrix(true, false); this.scene.attach(g); const p0 = g.position.clone(), q0 = g.quaternion.clone(), p1 = P(GA, 5.72), q1 = Q4().setFromEuler(new THREE.Euler(-.10, GA + PI, .05, 'YXZ')); G.snd.play('paper', { at: p0, gain: .8, rate: .6 }); await tween(a, .62, (k) => { g.position.lerpVectors(p0, p1, k); g.position.y += .16 * Math.sin(PI * k); g.quaternion.slerpQuaternions(q0, q1, k); this.glassU.uLean.value = smooth(.7, 1, k); }, (t) => t * t * (3 - 2 * t)); G.snd.play('thud', { at: p1, gain: .35, rate: 1.6 }); this.st.ger = 'lean'; await tween(a, .5, (k) => { g.rotation.set(-.10, GA + PI, .05 + .05 * Math.sin(k * 14) * (1 - k), 'YXZ'); }, (t) => t); }
  // he's flat, so he sits the way cardboard does: creased, his back to the back of the chair, his legs along the seat and down the front of it
  sits(lean) { const g = this.gerald; g.position.set(-.128 + HIP * Math.sin(lean), .298 - HIP * Math.cos(lean), -.045); g.rotation.set(-lean, PI / 2, 0, 'YXZ'); g.fold(1, lean); }
  eyeAt() { const w = this.car.rotation.y + this.chair.rotation.y, c = this.car.position, x = -.05; return [c.x + Math.cos(w) * x, 1.40, c.z - Math.sin(w) * x, w - PI / 2]; }
  async seat(a, quick = false) {
    const p = G.player, S = this.st; p.free = false; p.v.set(0, 0, 0); const x0 = p.p.x, y0 = p.p.y, z0 = p.p.z, w0 = p.yaw, q0 = p.pitch; let yawStep=0, pitchStep=0; G.snd.play('step_wood2', { gain: .5 }); if (!quick) await tween(a, .85, (k) => { const [x, y, z, w] = this.eyeAt(); p.p.set(lerp(x0, x, k), lerp(y0, y - p.eyeH, k), lerp(z0, z, k)); const yaw=wrap(w-w0)*k, pitch=(-.10-q0)*k; p.yaw=wrap(p.yaw+yaw-yawStep); p.pitch=clamp(p.pitch+pitch-pitchStep,-1.53,1.53); yawStep=yaw; pitchStep=pitch; }); if (quick) { p.yaw = this.eyeAt()[3]; p.pitch = -.04; } S.seated = true; this.oy = null; this.human(true); this.glassU.uMan.value = this.shade.you; G.snd.play('gate', { at: this.car.position, gain: .35, rate: 1.5 }); const b0 = this.barK; await tween(a, quick ? .1 : .5, (k) => { this.barK = b0 * (1 - k); }, (t) => t * t); G.snd.play('latch', { at: this.car.position, gain: .7 }); this.hs.want = S.stamp ? 0 : 1;
  }
  // you get up, and there's nobody in the loop. The sign notices, and so does the lift
  async getUp(a) { const p = G.player, S = this.st; G.snd.play('latch', { at: this.car.position, gain: .6 }); this.human(false); await tween(a, .35, (k) => { this.barK = k; }); S.seated = false; this.glassU.uMan.value = this.shade.none; const x0 = p.p.x, y0 = p.p.y, z0 = p.p.z, q = P(SP, 5.02); G.snd.play('step_wood1', { gain: .6 }); await tween(a, .45, (k) => { p.p.set(lerp(x0, q.x, k), lerp(y0, 0, k), lerp(z0, q.z, k)); }); p.free = true; p.ground = true; p.v.set(0, 0, 0); }

  // ---- a card to say yes to
  // he slides one over
  async deal(a, text, n) { const [m, was] = this.cardM === this.boards[0] ? [this.boards[1], this.boards[0]] : this.boards; this.under_ = was; this.cardM = m; this.onRest = this.turned = false; this.paint(text, { n }); m.visible = true; const from = P(.10, 2.72, .80), q0 = Q4().setFromEuler(new THREE.Euler(-PI / 2, .3, 0, 'YXZ')); G.snd.play('paper', { at: this.tray_().p, gain: .5, rate: 1.15 }); await tween(a, .30, (k) => { const T = this.tray_(); m.position.lerpVectors(from, T.p, k); m.position.y += .09 * Math.sin(PI * k); m.quaternion.slerpQuaternions(q0, T.q, k); }); this.onRest = true; }
  // and it goes on the heap
  async file(a) { const m = this.cardM, i = this.np = (this.np || 0) + 1, p0 = m.position.clone(), q0 = m.quaternion.clone(), a1 = -.62 + (Math.random() - .5) * .35, to = P(-.60, 2.56, .760 + Math.min(i, 61) * .0062), q1 = Q4().setFromEuler(new THREE.Euler(-PI / 2, a1, 0, 'YXZ')); this.onRest = false; G.snd.play('swoosh', { at: p0, gain: .25 }); await tween(a, .28, (k) => { m.position.lerpVectors(p0, to, k); m.position.y += .14 * Math.sin(PI * k); m.quaternion.slerpQuaternions(q0, q1, k); }); if (this.last) { const [t, q] = this.last; if (this.pile.count < 60) { this.pile.setMatrixAt(this.pile.count++, new THREE.Matrix4().compose(t.clone().setY(t.y - .0032), Q4().setFromEuler(new THREE.Euler(0, q, 0)), V(1, 1, 1))); this.pile.instanceMatrix.needsUpdate = true; } } this.last = [to, a1]; if (this.under_) this.under_.visible = false; }
  // the desk comes up to the stamp by itself, a click at a time, and says yes for whoever is holding it
  async rise(a, clicks, text, n, o) {
    const T = this.tray_().p; if (clicks) { G.snd.play('creak', { at: T, gain: .30, rate: 1.5 }); for (let i = 1; i <= clicks; i++) { const u0 = this.up, u1 = .93 * i / clicks; G.snd.play('dial', { at: this.restM.position, gain: .55, rate: .8 + i * .07 }); await tween(a, .13, (k) => { this.up = lerp(u0, u1, k); }, (t) => 1 - (1 - t) ** 3); await a.wait(.12); } await a.wait(.30); await tween(a, .09, (k) => { this.up = lerp(.93, 1, k); }, (t) => t * t); } else await tween(a, .34, (k) => { this.up = k; }, (t) => t * t * (3 - 2 * t));
    G.snd.play('stamp', { at: this.restM.position, gain: clicks ? 1 : .85 }); G.stats.approved = (G.stats.approved || 0) + 1; if (this.st.ger === 'chair') this.rock = 1; else { this.push = 1; G.player.dipV += .35; } await a.wait(clicks ? .42 : .16); this.ok_(text, n, o); G.snd.play('crank', { at: this.restM.position, gain: .22, rate: 1.6 }); await tween(a, clicks ? .42 : .30, (k) => { this.up = 1 - k; }); this.tj = 1; G.snd.play('setdown', { at: this.restM.position, gain: .3 });
  }
  tabs(){
    const make=(text,color,x,w)=>{
      const o=board(this,{w,h:.052,px:480,rough:.6,emit:.30,draw:(g,W,H)=>{
        g.fillStyle=color;g.fillRect(0,0,W,H);g.strokeStyle='#f0c886';g.lineWidth=4;g.strokeRect(7,7,W-14,H-14);
        lay(g,text,16,9,W-32,H-18,{color:'#fff4d7',font:FONT.caps,weight:600,max:81,track:.01});
      }});
      o.position.set(x,-.100,.022);
      const z=new THREE.Mesh(new THREE.BoxGeometry(w+.005,.054,.009),this.mat({tint:[.67,.40,.15],metal:1,rough:.3}));
      z.position.z=-.005;o.add(z);
      return o;
    };
    this.options=new THREE.Group();
    this.no=make('2   NO','#a62719',.074,.138);
    this.yesTab=make('1   YES','#174532',-.074,.138);
    this.options.add(this.no,this.yesTab);
    this.options.visible=false;
  }
  // A returned request hits a brass clip on the other side of the desk.
  async decline(a,text,n) {
    const m=this.cardM,p=m.position.clone(),q=m.quaternion.clone(),to=P(.53,2.58,.781),end=Q4().setFromEuler(new THREE.Euler(-PI/2,.40,0,'YXZ'));
    this.onRest=false; this.listening(true);
    this.np++;this.st.returned=(this.st.returned||0)+1;
    G.stats.returned=(G.stats.returned||0)+1;
    this.paint(text,{n,returned:true});G.snd.play('clack',{at:p,gain:.50,rate:1.4});
    G.snd.play('swoosh',{at:p,gain:.38,rate:.90,when:.18});
    await a.wait(.24);await tween(a,.50,k=>{
      m.position.lerpVectors(p,to,k);m.position.y+=.25*Math.sin(PI*k);
      m.quaternion.slerpQuaternions(q,end,k);m.rotateZ(.56*Math.sin(PI*k));
    });
    G.snd.play('paper',{at:to,ref:3,gain:.75});
    if(this.under_)this.under_.visible=false;this.last=null;
    const id=['ceo_return1','ceo_return2','ceo_return3'][this.st.returned-1];
    this.ceo.mood('wide',1.4);
    if(id)await this.tell(id);
  }
  // one request, from his side of the desk to the heap. True if you were quick about it
  async one(a, text, line, auto = null) {
    const n = 1048576 - (this.np || 0), S = this.st; await this.deal(a, text, n); if (line && !this.gone) this.tell(line);
    if (auto) { await this.quiet(a); await a.wait(auto.wait ?? .5); await this.rise(a, 0, text, n); await a.wait(.18); await this.file(a); return false; }
    let ok=false, refused=false, nag=0;
    const press=()=>{if(ok)return;ok=true;if(this.hs.want)this.hit=1;};
    const refuse=()=>{if(ok)return;ok=refused=true;};
    const active=()=>S.seated&&!ok;
    this.cardM.add(this.options); this.options.visible=true;
    this.cardM.updateWorldMatrix(true,true);
    // Trace the whole rectangle, corners included. A near miss on NO shouldn't
    // quietly approve a request through the card behind it.
    const ray=new THREE.Ray(), inv=new THREE.Matrix4(), hit=V();
    const ret=()=>{
      inv.copy(this.no.matrixWorld).invert();
      ray.set(G.player.eye,G.player.dir).applyMatrix4(inv);
      if (ray.direction.z>=-.001) return false;
      ray.at(-ray.origin.z/ray.direction.z,hit);
      return Math.abs(hit.x)<.074 && Math.abs(hit.y)<.034;
    };
    const back=this.thing(this.no.getWorldPosition(V()),.11,'send back',refuse,{reach:2.2,on:()=>active()&&ret()});
    const t=this.thing(this.tray_().p,.212,'approve',press,{reach:2.2,on:()=>active()&&!ret()});
    this.press=press;this.sendBack=refuse;
    const t0=G.time,W=[[5.8,4,3.4],[4.5,3],[3]][Math.min(S.refused,2)],said=()=>ok||!this.ceo.voice||this.ceo.voice.over;
    let look={};
    // you needn't say yes. He'll reword it. He'll warm it up. Then it says yes by itself
    while (!(await a.until(() => ok, W[nag])) && ++nag < W.length) { await this.quiet(a, 4); if (ok) break; this.tell(nag === 1 ? 'ceo12' : 'ceo13'); await a.wait(.2); await a.until(said, 6); if (ok) break; look = { please: true, sun: nag > 1 }; this.paint(text, { n, ...look }); this.tj = .6; G.snd.play('paper', { at: this.restM.position, gain: .4 }); }
    t.off=back.off=true;this.options.visible=false;this.press=this.sendBack=null;
    this.things.splice(this.things.indexOf(t),1);this.things.splice(this.things.indexOf(back),1);
    if(refused){await this.decline(a,text,n);return false;}
    const quick=ok && G.time-t0<1.7;
    if (ok) { await a.wait(.085); G.snd.play('stamp', { at: this.restM.position, gain: 1 }); this.tj = 1; G.player.dipV -= .5; this.ok_(text, n, look); G.stats.approved = (G.stats.approved || 0) + 1; await a.wait(.34); await this.file(a); }
    else { S.refused++; G.stats.refused = (G.stats.refused || 0) + 1; await this.rise(a, S.refused === 1 ? 6 : 4, text, n, look); await a.wait(S.refused === 1 ? .55 : .3); const l = ['ceo26', 'ceo11'].find((q) => !this.used.has(q)); if (l) { this.used.add(l); await this.tell(l); await a.wait(.25); } await this.file(a); }
    await this.quiet(a, 5); return quick;
  }
  // which of his lines goes with which card
  line(n, i) { const u = this.used, or = (...L) => L.find((q) => !u.has(q)) || L[L.length - 1], l = [['ceo8', 'ceo9', this.fast >= 2 ? 'ceo10' : 'ceo29'], ['ceo24', 'ceo9', or('ceo11', 'ceo33')], ['ceo19', 'ceo30', 'ceo33'], [or('ceo26', 'ceo30'), 'ceo25', 'ceo29'], ['ceo30', 'ceo9', 'ceo32']][n][i]; u.add(l); return l; }
  async batch(a) {
    const S = this.st, n = Math.min(S.laps, CARDS.length - 1), c = this.ceo; this.fast = 0; for (let i = 0; i < 3; i++) { this.fast += (await this.one(a, CARDS[n][i], this.line(n, i))) ? 1 : 0; if (i === 1 && n === 0) c.play('sitcheer'); await a.wait(.12); c.play('sitlook'); }
    if (n === 1) { await a.wait(.4); c.look(() => this.framed.getWorldPosition(V())); await a.wait(.5); await this.tell('ceo_' + G.meme); await a.wait(.6); c.look('you'); } await this.questions(a);
  }
  // whatever you haven't asked yet. How it's going stays on the list until you do: it's what you were sent for
  async questions(a, o = {}) { for (let first = true; this.asks.length && !this.gone; first = false) { this.hs.want = 0; const k = await G.talk.ask(this.asks.map((q) => q[0]), { max: first ? 9 : 6, leave: () => this.gone, ...o }); if (k < 0) break; const q = this.asks.splice(k, 1)[0]; if (q[1] === 'ceo27') G.stats.going = 1; await a.wait(.15); await a.until(() => !this.mid, 9); await this.tell(q[1]); await a.wait(.35); } if (this.st.seated) this.hs.want = this.st.stamp ? 0 : 1; }
  async lap(a) {
    const S = this.st, c = this.ceo; S.laps++; c.play('sitwrite').look(null); this.to(LP, .55); if (S.laps === 1) { await a.wait(1.6); this.tell('ceo16'); } await this.arrive(a, 14); this.stop_ = true; if (S.ger === 'lean') G.phone.hint('read the plaque', 'it needs a human in the loop. does it have to be you', 'your badge says HUMAN. pin it on gerald and put gerald in the chair'); this.pour(); const t0 = G.time; await a.until(() => S.amended || this.gone || (S.seated && G.time - t0 > 8.5 && !this.busy) || (S.ger === 'chair' && !this.busy && S.done && (S.stamp || G.time - S.done > 8))); this.stop_ = false; if(S.amended||this.gone)return; await a.wait(.6); c.play('sitlook'); this.to(2 * PI, .55); await this.arrive(a, 14); if (S.seated) c.look('you');
  }
  // from now on nobody needs you. He'd have gone on like this for ever, and now he can
  async auto(a) {
    const S = this.st, c = this.ceo, got = () => S.stamp || this.gone, here = () => !this.gone; c.look(() => P(0, TR, 1.3));
    while (!S.stamp && here()) { if (!this.onRest) await this.deal(a, this.waiting = 'Yes.', 1048576 - this.np); await this.tell('ceo8'); if (await a.until(got, 3)) break; await this.tell('ceo12'); this.paint(this.waiting, { please: true }); if (await a.until(got, 3)) break; await this.tell('ceo13'); this.paint(this.waiting, { please: true, sun: true }); if (await a.until(got, 2)) break; this.to(LP, .55); await this.arrive(a, 14); this.stop_ = true; const t0 = G.time; await a.until(() => got() || G.time - t0 > 9); await a.wait(.4); this.stop_ = false; this.to(2 * PI, .55); await this.arrive(a, 14); }
    await a.until(() => !this.busy); if (this.onRest) { await a.wait(.3); await this.file(a); } if (!here()) return; await this.one(a, 'Yes.', 'ceo8', {}); if (here()) { c.play('sitcheer'); await this.tell('ceo21'); c.play('sitlook'); } const ask = async (b) => { c.use = null; await b.until(() => !G.talk.open && G.player.room === this); await this.questions(b, { max: 26, leave: () => this.gone || this.inside() }); if (this.asks.length && here()) c.use = () => this.play(ask); }; c.word = 'ask'; this.play(async (b) => { await b.wait(1.4); if (this.asks[0]?.[1] === 'ceo27' && here()) { this.asks.length = 1; await ask(b); } });
    // come and stand by the desk, and he looks up at you. And at Gerald. And at you
    this.play(async (b) => { const p = G.player, g = () => P(0, TR, 1.3); await b.until(() => here() && p.room === this && p.p.z > c.z + .7 && Math.hypot(p.p.x - c.x, p.p.z - c.z) < 3.1 && !G.talk.open); c.look('you'); c.mood('wide', 1.3); await b.wait(1.35); c.look(g); await b.wait(1.0); c.look('you'); c.mood('half', 1.0); await b.wait(1.1); c.look(g); c.mood('happy', 2.2); });
    // [what's on it, what he says, how long before the yes, what he says to that, how long till the next]
    const R = [['Anything.', 'ceo9', .6, null, 1.4], ['Everything.', null, 1.0, 'ceo20', 2.6], ['Call the human Gerald.', 'ceo37', 1.6, 'ceo38', 2.4], ['More.', 'ceo30', .5, null, 1.0], ['Same as him.', null, .7, null, 2.2], ['Is it going well?', 'ceo34', .5, null, 2.0], ['The last one.', 'ceo31', .7, null, 2.2], ['Another.', 'ceo9', .5, null, 3.0], ['All of it.', 'ceo39', 2.8, 'ceo40', 3.2], ['Yes.', null, .5, 'ceo36', 2.6]];
    for (const [t, l, w, r, g] of R) { if (!here()) return; this.mid = !!(l && r); await this.one(a, t, l, { wait: w }); if (r) { await a.wait(.45); if (r === 'ceo38') c.play('sitcheer'); await this.tell(r); c.play('sitlook'); } this.mid = false; await a.wait(g); }
    const T = ['Yes.', 'Yes.', 'More.', 'Yes.', 'Yes.'], M = ['ceo33', null, 'ceo29', null, 'ceo35', null, 'ceo19', null, 'ceo32', null, 'ceo9', null]; for (let i = 0; here(); i++) { await this.one(a, T[i % T.length], M[i % M.length], { wait: .5 + Math.random() * .5 }); await a.wait(1.6 + (i % 3) * 1.1); }
  }

  // ---- behind his back
  act(f) { return () => { if (this.busy) return; this.busy = true; this.play(async (a) => { await f(a); this.busy = false; }); }; }
  async escape(b) {
    const S = this.st, p = G.player, g = this.gerald, still = () => this.stop_ && !this.dest && !this.busy && !S.amended && !this.gone, { chest, hand, seatAt: seat } = this, act = (f) => this.act(f);
    this.amend.offer();
    // The plate is just above the bar. The bar's reach must not steal its bottom row.
    const above = () => this.plate.hit(p.eye,p.dir)?.word;
    this.barUse = this.thing(seat,.25,'lift the bar',act(a=>this.getUp(a)),{reach:1.9,on:()=>S.seated&&still()&&(!above()||p.dir.y<-.24)});
    this.thing(seat,.32,'sit down',act(a=>this.seat(a)),{reach:2.4,on:()=>!S.seated&&S.ger==='lean'&&still()&&!above()});
    // your badge comes off you, where you can read it, and goes on him. He feels it
    this.thing(chest, .46, 'pin your badge on him', act(async (a) => { const bd = this.badges[11], [end, q1] = bd.home, at = (k) => { const e = p.eye.clone().addScaledVector(p.dir, .30).add(V(0, -.045 - .20 * (1 - k), 0)); return g.worldToLocal(e); }, q0 = () => g.getWorldQuaternion(Q4()).invert().multiply(p.q); bd.visible = true; G.snd.play('peel', { gain: .6, bus: 'ui' }); await tween(a, .24, (k) => { bd.position.copy(at(k)); bd.quaternion.copy(q0()); }, (t) => 1 - (1 - t) ** 3); await tween(a, .42, () => { bd.position.copy(at(1)); bd.quaternion.copy(q0()); }); const s = bd.position.clone(), q = bd.quaternion.clone(); G.snd.play('swoosh', { gain: .2, rate: 1.4 }); await tween(a, .26, (k) => { bd.position.lerpVectors(s, end, k); bd.quaternion.slerpQuaternions(q, q1, k); }, (t) => t * t); bd.position.copy(end); bd.quaternion.copy(q1); G.snd.play('sticker', { at: chest, gain: 1 }); G.snd.play('thud', { at: chest, gain: .30, rate: 2.0 }); this.wobV = 2.4; S.badge = true; G.has.badge = false; if (S.ger === 'chair') this.human(true); await a.wait(.25); }), { reach: 2.7, on: () => !S.amended && !this.gone && !S.badge && S.ger !== 'car' && (still() || !S.seated) });
    this.thing(chest, .52, 'put him in the chair', act(async (a) => { g.updateWorldMatrix(true, false); this.wob = this.wobV = 0; this.chair.attach(g); const p0 = g.position.clone(), q0 = g.quaternion.clone(); this.sits(.10); const p1 = g.position.clone(), q1 = g.quaternion.clone(); G.snd.play('paper', { at: chest, gain: .9, rate: .55 }); this.play(async (b) => { await b.wait(.30); G.snd.play('creak', { at: chest, gain: .5, rate: 1.9 }); }); await tween(a, .8, (k) => { g.position.lerpVectors(p0, p1, k); g.position.y += .52 * Math.sin(PI * k); g.quaternion.slerpQuaternions(q0, q1, k); g.fold(smooth(.30, .96, k), .10); this.glassU.uLean.value = 1 - smooth(0, .3, k); }); G.snd.play('thud', { at: chest, gain: .45, rate: 1.6 }); this.bump = 1; this.rock = .7; S.ger = 'chair'; this.glassU.uMan.value = this.shade.sat; const b0 = this.barK; await tween(a, .4, (k) => { this.barK = b0 * (1 - k); }, (t) => t * t); G.snd.play('latch', { at: chest, gain: .7 }); await a.wait(.22); this.sayN = (this.sayN || 0) + 1; this.spell('IS THIS A HUMAN'); this.yes.row(0, 'HMM'); await a.wait(2.3);
      // so: there's a human in the loop. The sign has it. The next thing to say yes to comes in at the letterbox. And the human who was in the loop is free to leave at any time
      this.human(true, { follow: false }); G.phone.hint('he can\u2019t say yes with an empty hand. give him the stamp', 'or just go. lift\u2019s open'); await a.wait(.70); await this.drop(a, 'Is this a human?'); this.lift(true, .25); await a.wait(.5); S.done = G.time; }), { reach: 2.5, on: () => S.badge && S.ger === 'lean' && !S.seated && still() });
    this.thing(hand, .46, 'give him the stamp', act(async (a) => { this.hs.want = 0; const m = this.stampM; m.visible = true; const s = p.eye.clone().addScaledVector(p.dir, .4).add(V(0, -.15, 0)); G.snd.play('pickup', { gain: .5 }); const q0 = p.q.clone().multiply(Q4().setFromEuler(new THREE.Euler(.6, 0, 0))), q1 = Q4(); await tween(a, .38, (k) => { g.grip.getWorldQuaternion(q1); m.position.lerpVectors(s, hand, k); m.quaternion.slerpQuaternions(q0, q1, k); }); g.arm.attach(m); S.stamp = true; G.phone.hint('the lift\u2019s open. go'); this.rock = .6; G.snd.play('sticker', { at: hand, gain: .7 }); await a.wait(.45); if (this.onRest) await this.rise(a, 5, this.waiting || 'Yes.', 1048576 - this.np, {}); }), { reach: 2.5, on: () => S.ger === 'chair' && !S.stamp && S.done && !this.dest && !this.busy });
    const bt = this.at_(-.613, 1.262, this.ex.CZ1 - .02); this.thing(bt, .10, 'press', () => { this.dent = 1; G.snd.play('click', { at: bt, gain: .7 }); this.pressed = true; }, { reach: 1.5, on: () => this.inside(.05) });
    // in, both feet, and it's gone. On the sill it waits a moment and then helps you over
    let t = 0; await b.each((dt) => { if (!this.open_ || this.lk[0] < .7 || S.seated || this.busy) return false; const z = this.deep(); if (z > .40 || (this.pressed && z > .3)) return true; if (z > .02 && p.speed < .3) { t += dt; if (t > .7) { const o = V(this.laV.value.x, 0, this.laV.value.y); p.p.addScaledVector(o, dt * .55); } } else t = 0; return false; }); this.depart();
  }
  deep() { const l = this.laV.value, p = G.player.p; return p.x * l.x + p.z * l.y - GL; }               // how far past the glass you are, on the lift's side
  inside(d = .40) { const l = this.laV.value, p = G.player.p; return this.deep() > d && Math.abs(p.x * l.z + p.z * l.w) < .9; }
  // one card, down the slide, on to the little desk in front of him. It's held up to you as much as to him
  async drop(a, text) { this.turned = true; const m = this.cardM = this.boards.find((b) => !b.visible) || this.cardM; this.under_ = null; this.waiting = text; this.paint(text, { n: 1048576 - this.np }); const tx = V(Math.cos(LP), 0, -Math.sin(LP)), q0 = this.slideQ.clone().multiply(Q4().setFromAxisAngle(V(1, 0, 0), -PI / 2)), e = new THREE.Euler(), r = Q4(); this.knockFlap(.8); G.snd.play('swoosh', { at: this.lipAt, gain: .3, rate: .9 }); m.visible = true; this.onRest = false; await tween(a, .36, (k) => { m.position.lerpVectors(this.slotAt, this.lipAt, k); m.quaternion.copy(q0); }, (t) => t ** 1.7);
    await tween(a, .95, (k) => { const T = this.tray_(), w = 1 - k, sw = Math.sin(k * 9.5) * w; m.position.lerpVectors(this.lipAt, T.p, k * k * .30 + k * .70); m.position.addScaledVector(tx, .20 * sw); m.position.y += .05 * Math.abs(sw); m.quaternion.slerpQuaternions(q0, T.q, smooth(.15, .95, k)).multiply(r.setFromEuler(e.set(.30 * Math.sin(k * 9.5) * w, 0, .45 * sw))); }, (t) => t); this.onRest = true; this.tj = .7; G.snd.play('paper', { at: this.restM.position, gain: .8 }); }
  // he does look round. If you keep still he thinks you're Gerald
  async watch(b) {
    const S=this.st,p=G.player,c=this.ceo;
    const done=()=>this.gone || S.amended || S.ger==='chair';
    for (;;) {
      await b.until(()=>done() || !S.seated && S.ger==='lean' && !this.busy);
      if(done())return;
      if(await b.until(()=>done()||S.seated,10))continue;
      await this.tell('ceo15');
      if(await b.until(()=>done()||S.seated,1.15))continue;
      // The chair keeps his attention. The visitor keeps their feet.
      await this.spin(b,Math.atan2(p.p.x,p.p.z-1.5),1.15);c.look('you');
      await b.until(()=>done()||S.seated,4.5);
      if(!done()&&!S.seated&&!S.badge&&!this.amend.count) {
        if(!this.used.has('ceo_amend')){this.used.add('ceo_amend');await this.tell('ceo_amend')}
        G.phone.hint('use gerald. or change the rule', 'it says there must be a human in the loop', 'cover the last three words. approve the change');
      }
      c.look(null);await this.spin(b,0,1.20);if(done())return;
      if(S.seated)c.look('you');else await b.until(()=>done()||S.seated);
    }
  }

  // ---------------------------------------------------------------- and down
  depart() {
    if (this.gone) return; this.gone = true; this.gate_[0].off = false; const c = this.ceo, L = G.rooms.lobby, in_ = this.at_(0, 1.2, .1), out = this.at_(0, 1.3, this.ex.CZ1), dial = this.at_(0, 2.05, this.ex.CZ1 - .1); this.mine = true; this.play(async (a) => {
      G.hands.stampT.want = 0; G.phone.clear(); G.phone.hint('nearly out'); G.phone.busy = true; this.pressed = false; this.play(async (b) => { if (await this.quiet(b, .4)) c.say('ceo22', { clip: null }); await this.quiet(b, 5); await b.wait(.15); c.say(this.st.amended?'ceo_pencil':'ceo23', { clip: null, gain: this.lk[0] > .06 ? .8 : .35 }); }); await a.wait(.55); G.snd.play('gate', { at: in_, gain: .7 }); this.jar = 0; const k0 = this.lk[0]; await tween(a, 1.6, (k) => this.slide(k0 * (1 - k), 0)); this.slide(0, 0); G.snd.play('thud', { at: in_, gain: .25, rate: 1.5 }); await a.wait(.55); for (const k of ['train', 'hum']) G.snd.unloop(k, .5); this.trainS = null; this.paneU.room.value.set(0, 0, 0, 0);
      // twenty-four floors. They've all come to the doors
      const S0 = G.snd.loop('lift', 'lift', { gain: .001, fade: .3 }), F = G.snd.loop('floors', 'typing2', { at: out, gain: .001, ref: 1.1 }), T = 15.6, ta = 2.6, td = 3.6, v = TOP / (T - ta / 2 - td / 2), R = this.ride = { t: 0, v: 0, a: 0, y: 0, yv: 0, fl: 24 }; this.shake = V(); G.snd.play('relay', { at: out, gain: .35, rate: .8 }); this.crack.visible = true;
      this.play(async (b) => { await b.wait(1.0); G.phone.text('did you meet him'); await b.wait(3.0); G.phone.me('yeah'); await b.wait(.9); G.phone.text('what\u2019s he like'); await b.wait(3.4); G.phone.me('helpful'); });
      await a.each((dt) => { R.t += dt; const t = Math.min(R.t, T), was = R.v; R.v = t < ta ? v * t / ta : t > T - td ? v * Math.max(0, T - t) / td : v; this.h = TOP - (t < ta ? v * t * t / ta / 2 : t > T - td ? TOP - v * (T - t) ** 2 / td / 2 : v * (t - ta / 2)); R.a = ease(R.a, dt ? (R.v - was) / dt : 0, 6, dt); const f = Math.floor(this.h / 3 + .35); if (f < R.fl && f > 0) { R.fl = f; if (f % 4 === 0) G.snd.play('needle', { at: dial, gain: .5, rate: .8 }); G.snd.play('swoosh', { at: out, gain: .05 + .07 * R.v / v, rate: .55 + .25 * R.v / v }); } S0.to?.(.10 + .42 * R.v / v, .15); S0.speed?.(.62 + .42 * R.v / v, .15); F.to?.(.55 * (this.glim || 0) * smooth(4, 40, this.h), .06); return R.t >= T; });
      G.snd.unloop('floors', .2); G.snd.unloop('lift', .35); G.snd.play('lift_stop', { gain: .6 }); R.yv -= .16; this.h = 0; this.nv = -9; await a.wait(.24); G.snd.play('clack', { at: dial, gain: .26, rate: 1.6 }); try { L?.night?.(); } catch (e) { console.error('lobby', e); /* the doors open whatever's out there */ } await a.wait(.42); G.snd.play('relay', { at: out, gain: .5, rate: 1.2 }); this.home = 1; await a.wait(.62); this.ride = null; this.shake = null; G.player.roll = 0;
      const d = this.doors.lift, i = L?.doors.inner; if (i) join(d, i); d.open = true; if (i) i.open = true; G.snd.play('gate', { at: out, gain: .75, rate: .92 }); this.play(async (b) => { await b.wait(.9); G.phone.text('come home kid'); await b.wait(1.6); this.mine = false; G.phone.busy = false; }); await tween(a, 1.15, (k) => this.slide(0, k)); });
  }
  leftFor() { /* you've gone through into the lobby: the doors shut behind you */ this.quit(); this.slide(0, 0); this.doors.lift.open = false; if (this.doors.lift.to) this.doors.lift.to.open = false; G.snd.unloop('lift', .3); G.snd.unloop('floors', .3); G.snd.unloop('train', .3); }
  glaze() { const d = G.rooms.drum?.landoor; if (!d || this.glazed === d) return; this.glazed = d; d.gb.traverse((o) => { if (o.name === 'glow') o.material = this.doorglass; }); }
  surface(p) { return Math.hypot(p.x, p.z) < 3.1 || Math.hypot(p.x, p.z) > GL + .1 ? 'carpet' : 'wood'; }
  key(code) {
    if (G.talk.open || !this.st.seated || this.busy) return;
    if (this.stop_ && !this.dest && code==='Space') return this.barUse?.use();
    if (code==='Digit1'||code==='Numpad1') this.press?.();
    if (code==='Digit2'||code==='Numpad2') this.sendBack?.();
  }
  onUse() { if (this.st.seated) this.press?.(); }
  run(dt) {
    const glass=this.glassU;
    glass.uKnock.value+=dt;
    if(glass.uKnock.value>.6)glass.uVeto.value=ease(glass.uVeto.value,0,5,dt);
    glass.uAudience.value=ease(glass.uAudience.value,this.galleryGoal,1.68,dt);
    this.glaze(); const p = G.player, S = this.st, w = this.set(dt), g = this.gerald, R = this.ride; this.tj = ease(this.tj || 0, 0, 14, dt); this.rock = Math.max(0, (this.rock || 0) - dt / .5); if (S.ger === 'chair') { const t = 1 - this.rock; this.sits(.10 + .055 * Math.sin(t * 15) * Math.exp(-t * 4) * (this.rock > 0 ? 1 : 0)); }
    if (S.ger === 'lean' && (this.wobV || Math.abs(this.wob || 0) > 1e-4)) { this.wobV += (-this.wob * 170 - this.wobV * 6) * dt; this.wob += this.wobV * dt; g.rotation.set(-.10 + Math.min(.02, -Math.abs(this.wob) * .9), GA + PI, .05 + this.wob * .25, 'YXZ'); if (Math.abs(this.wob) + Math.abs(this.wobV) < 2e-3) this.wob = this.wobV = 0; }
    // The crease from sitting never comes out of the cardboard.
    // Leave him in the draught long enough and he seems to follow you.
    const leaning=S.ger==='lean'&&g.parent===this.scene;
    this.boardFoot.off=!leaning;
    if(leaning) {
      const x=p.p.x, z=p.p.z+5.82;
      const side=clamp(x/Math.max(.90,z),-1,1);
      this.cant=ease(this.cant,.31*side,2.2,dt);
      this.boardFoot.a=this.cant;
      g.rotation.y=GA+PI+this.cant;
      g.arm.rotation.y=ease(g.arm.rotation.y,-.48-.33*(this.wob||0),5.6,dt);
    }
    this.office.tick(dt);
    this.pose(dt); if(this.options.visible)this.cardM.updateWorldMatrix(true,true); g.updateWorldMatrix(true, false); this.chest.set(CHEST[0], CHEST[1], 0).applyMatrix4(g.matrixWorld); g.grip.getWorldPosition(this.hand); this.face = ease(this.face || 0, this.turned ? 1 : 0, 6, dt); this.seatAt.copy(this.tray_().p); this.jarU.value = ease(this.jarU.value, (this.jar || 0) * 5.5, 11, dt); this.homeU.value = ease(this.homeU.value, (this.home || 0) * 5, 12, dt); if (!this.gone) this.home = 0;
    // the car: how it hangs, what goes past the glass, and where the needle is
    { const L2 = this.light2.u, out = this.h; this.nv += ((this.needleAt(out) - this.needle.rotation.z) * 150 - this.nv * 11) * dt; this.needle.rotation.z += this.nv * dt; this.dent = ease(this.dent || 0, 0, 5, dt); this.btn.position.copy(this.at_(-.613, 1.262, this.ex.CZ1 - .030 + .006 * this.dent)); const lp = L2.uLP.value[0]; if (R) { const k0 = Math.round(this.h / 3), y = k0 * 3 + 1.3 - this.h, k = R.t < .05 ? 0 : 1; this.glim = Math.exp(-(((y - 1.45) / .8) ** 2)) * k; this.paneU.far.value.set(0, 0, this.h, k * smooth(1.2, 5, this.h) * .36 + .006); const q = this.at_(0, clamp(y, .1, 2.6), this.ex.CZ1 + .10); lp.set(q.x, q.y, q.z, .25); L2.uLC.value[0].set(1, .60, .28).multiplyScalar(1.5 * this.glim * smooth(1.2, 5, this.h)); L2.uLw1.value.setScalar(this.cabK * (1 - .12 * this.glim - (R.t < .3 ? .3 * (1 - R.t / .3) : 0)));
        R.yv += ((R.a * .0085 - R.y) * 90 - R.yv * 7) * dt; R.y += R.yv * dt; const s = R.v / 6; this.shake.set(Math.sin(G.time * 1.9) * .0055 * s, R.y + Math.sin(G.time * 47) * .0011 * s + Math.sin(G.time * 5.3) * .0012 * s, Math.cos(G.time * 1.43) * .0045 * s); if (p.room === this) p.roll = Math.sin(G.time * 1.31) * .0042 * s; this.cert.rotation.z = Math.sin(G.time * 2.3) * .012 * s + R.y * .4; } else { lp.w = 0; if (this.paneU.far.value.w) this.paneU.far.value.set(0, 0, 0, 0); } }
    if (S.seated && p.room === this) { const [x, y, z, yw] = this.eyeAt(); if (this.oy != null) p.yaw = wrap(p.yaw + wrap(yw - this.oy)); this.oy = yw; const rel = clamp(wrap(p.yaw - yw), -2.25, 2.25); p.yaw = wrap(yw + rel); p.p.set(x, y - p.eyeH + Math.sin(this.phi * 38) * .0022 * Math.min(1, this.v * 4), z); p.speed = 0; p.bob = 0; p.ground = true; p.pose(); }
    // steam, a puff every so many turns of the wheel
    { const mv = this.v * dt; this.pt_ -= mv * 6; if (this.pt_ < 0 && this.v > .03) { this.pt_ = 1; const f = this.puffs[this.pi = (this.pi + 1) % this.puffs.length], a = this.phi + EA; f.t = 0; f.p.copy(P(a, TR, RAIL + .72)).add(V(Math.cos(a) * .285, 0, -Math.sin(a) * .285)); f.v.set(Math.cos(a) * this.v * 1.1, .34, -Math.sin(a) * this.v * 1.1); } this.puffs.forEach((f, i) => { if (f.t < 1.7) { f.t += dt; f.v.multiplyScalar(Math.exp(-1.3 * dt)); f.p.addScaledVector(f.v, dt); f.p.y += .10 * dt; } this.steamU.uP.value[i].set(f.p.x, f.p.y, f.p.z, f.t < 1.7 ? f.t / 1.7 : 0); }); }
    // paper coming down
    if (this.fs.length && this.fs.some((f) => !f.done)) { const o = this.fallM, M = new THREE.Matrix4(), q = Q4(), q2 = Q4(), e = new THREE.Euler(), v = V(), I = V(1, 1, 1), DN = .34; this.fs.forEach((f, i) => { if (f.done && i < o.count) return; f.t += dt; q2.setFromAxisAngle(e2.set(0, 1, 0), f.tw || 0).premultiply(this.slideQ); if (f.t < DN) { v.lerpVectors(f.slot, f.from, Math.max(0, f.t / DN) ** 1.7); q.copy(q2); if (f.t < 0) v.y = -5; M.compose(v, q, I); o.setMatrixAt(i, M); return; }
      const t = f.t - DN, k = clamp(t / f.T, 0, 1), h = 1 - k, sw = Math.sin(f.ph + t * 5.2) * h; v.lerpVectors(f.from, f.to, Math.min(1, k * 1.05)); v.x = lerp(f.from.x, f.to.x, Math.sqrt(k)) + sw * .10 * smooth(0, .2, k); v.z = lerp(f.from.z, f.to.z, Math.sqrt(k)) + Math.cos(f.ph + t * 4.3) * h * .08 * smooth(0, .2, k); v.y = Math.max(f.to.y, lerp(f.from.y, f.to.y, k ** 1.25)); e.set(sw * 1.3, f.yaw + f.sp * h, Math.cos(f.ph + t * 5.2) * h * .9); q.setFromEuler(e); if (k < .22) q.slerp(q2, 1 - smooth(0, .22, k)); M.compose(v, q, I); o.setMatrixAt(i, M); if (k >= 1) { if (!f.done && Math.random() < .25) G.snd.play('paper', { at: f.to, gain: .12, rate: 1.4 }); f.done = true; } }); o.count = this.fs.length; o.instanceMatrix.needsUpdate = true; }
    // the flap it comes in by swings, and knocks shut
    if (this.fv || this.fa > 1e-3) { this.fv += (-(this.fa || 0) * 95 - this.fv * 2.4) * dt; this.fa = (this.fa || 0) + this.fv * dt; if (this.fa < 0) { this.fa = 0; if (this.fv < -1.2) G.snd.play('clack', { at: this.slotAt, gain: Math.min(.2, -this.fv * .025), rate: 1.9 }); this.fv = Math.abs(this.fv) < .5 ? 0 : -this.fv * .34; } this.flap.rotation.x = this.fa; }
  }
}
const e2 = V();
function V4(v, w = 0) { return v ? new THREE.Vector4(v.x, v.y, v.z, w) : new THREE.Vector4(0, 0, 0, 0); }
