// THE STREET, in the morning when you come and at night when you go. Two doors on it: a brown one, and thirty paces along, METR's.
import * as THREE from 'three';
import { Drake } from './duck.js';
import { leavePost } from './post.js';
import { Place } from '../place.js';
import { Door } from '../room.js';
import { join } from '../gfx.js';
import { board, hang, canvas, texture, FONT, INK, lay } from '../words.js';
import { tween, fanlight } from '../props.js';
import { surface } from '../mats.js';
import { G } from '../g.js';
import { smooth, clamp, ease } from '../player.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), D = -3, MX = 17.5;
export const MORNING = ['morning kid. that\u2019s the place. brown door', 'you\u2019re meeting the CEO at ten. nobody from METR ever has', 'we\u2019ve sent eleven people since September. eleven good reports', 'nobody\u2019s that good', 'ask how it\u2019s going in there. write it down. come home'];
// the lamps' light is baked already. What's live is only the shine it leaves on things
const SHEEN = { FLIGHT: 'dif-=lc*max(nl,0.)*.3183;' };
// every window has its own luck: which colours, how far the curtains are drawn. Worked out at its corners, once
const CHANCE = `float h1(float n){ vec3 p=fract(vec3(n*.1031+.37,n*.1030+.71,n*.0973+.13)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
vec3 dye(float h){ return h<.2?vec3(.30,.055,.045):h<.4?vec3(.10,.15,.085):h<.6?vec3(.52,.44,.30):h<.8?vec3(.085,.11,.19):vec3(.36,.22,.10); }`;
// what's behind it: a room, a lamp, curtains, and whatever's on the sill. p: where you're looking through the glass, d: which way
const INSIDE = `flat in vec4 vR, vQ; flat in vec3 vCc; in vec4 vP; in vec2 vS; in vec3 vL, vV; centroid in vec3 vDa, vNi; uniform float uNt; uniform vec4 uCat; uniform vec3 uWho; uniform float uCall;
${CHANCE}
float rb(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float el(vec2 p, vec2 r){ return (length(p/r)-1.)*min(r.x,r.y); }
float sg(vec2 p, vec2 a, vec2 b){ p-=a; b-=a; return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.)); }
vec3 inside(vec3 p, vec3 d, float px){
  float s=floor(vP.x+.5), on=vP.y>1.5?uNt:floor(vP.y+.5)*mix(.55,1.,uNt), kd=floor(vP.z+.5), a=vR.x, b=vR.y, c=vR.z, e=vR.w, f=vQ.x; vec2 S=vS; vec3 E=lmDec(vDa)*uLw0+lmDec(vNi)*uLw1, W=vec3(1.,.60,.27)*on;
  vec3 k=a<.25?vec3(.46,.36,.22):a<.5?vec3(.28,.33,.24):a<.75?vec3(.42,.25,.18):vec3(.24,.28,.33), n; vec3 lo=vec3(-1.15-b*.7,-.85,0.), hi=vec3(1.15+c*.7,S.y+.42,2.2+1.5*e), t3=max((lo-p)/d,(hi-p)/d); float t=min(min(t3.x,t3.y),t3.z); vec3 q=p+d*t;
  if(t==t3.z){ n=vec3(0.,0.,-1.); if(q.y<0.) k*=.55; if(e>.45){ vec2 u=q.xy-vec2((c-.5)*1.5,.95+.2*b); float r=max(abs(u.x)-.30,abs(u.y)-.22); k=mix(k,vec3(.13,.075,.04),step(r,0.)); k=mix(k,mix(vec3(.5,.42,.30),vec3(.16,.20,.20),smoothstep(-.1,.1,u.y+.06*sin(u.x*20.+s))),step(r,-.045)); }
    else { vec2 g=vec2(q.x*21.+s,(q.y+.85)*3.1); k=mix(k,mix(vec3(.10,.055,.03),dye(h1(floor(g.x)+floor(g.y)*19.))*1.1,step(.14,fract(g.y))*step(fract(g.y),.78+.14*h1(floor(g.x)))),step(abs(q.x-(b-.5)),.62)*step(q.y,1.25)); } }
  else if(t==t3.y){ n=vec3(0.,-sign(d.y),0.); k=d.y<0.?vec3(.15,.082,.042):vec3(.55,.50,.42); } else { n=vec3(-sign(d.x),0.,0.); k*=q.y<0.?.5:.9; }
  vec3 L=vec3((b-.5)*1.1,mix(.66,1.15,c),mix(.8,1.5,f)), r=L-q; float r2=dot(r,r); vec3 o=k*(W*(1.5*max(dot(n,r)/sqrt(r2),0.)/(.30+r2)+.16)+E*.36/(1.+1.1*q.z*q.z));
  float tz=L.z/d.z; if(tz<t){ vec2 g=(p+d*tz).xy-L.xy; float z=smoothstep(px,-px,max(abs(g.x)-.115+.05*(g.y/.10),abs(g.y)-.10)); o=mix(o,vec3(.05,.03,.02)*(on+.3),smoothstep(px,-px,min(max(abs(g.x)-.012,max(g.y,-g.y-.42)),max(abs(g.x+.05)-.34,abs(g.y+.435)-.018)))); o=mix(o,vec3(1.,.68,.34)*1.15*on*(1.-.35*abs(g.y)/.1)+vec3(.34,.29,.22)*E*.35,z); }
  // The brass card says "not this one". All these eyes say otherwise.
  float dt=uCall-vP.w;
  float watching=smoothstep(.14,.49,dt)*(1.-smoothstep(5.2,5.71,dt));
  bool regular=uWho.x==s && uWho.z>0.;
  if(regular || watching>.002){
    float lift=regular?max(uWho.y,.51*watching-.25):mix(-.61,.21+.12*h1(s),watching);
    float lean=regular?-.188:mix(-.205,.205,step(.5,h1(s+3.7)));
    vec2 v=(p+d*(.214/d.z)).xy-vec2(lean,lift);
    v*=.828;
    vec3 l=E*.3+W*.18+vec3(.79,.62,.51)*mix(1.,.44,uNt);
    vec2 a=v-vec2(.025*sin(dt*3.+s)*watching,.332);
    float hd=rb(v-vec2(0,.12),vec2(.18,.151),.065);
    float st=length(a)-(.043+.019*cos(atan(a.x,a.y)*10.));
    st=min(st,max(abs(v.x)-.007,abs(v.y-.284)-.052));
    float body=rb(v-vec2(0,-.203),vec2(.128,.213),.09);
    float mitt=el(vec2(abs(v.x)-.184,v.y+.055-.11*watching*(.4+.55*sin(5.*dt))),vec2(.046,.055));
    o=mix(o,vec3(.51,.13,.056)*l,1.-smoothstep(-px,px,min(body,mitt)));
    o=mix(o,vec3(1.27,.8,.39)*l,1.-smoothstep(-px,px,st));
    o=mix(o,vec3(.95,.20,.035)*l,1.-smoothstep(-px,px,hd));
    o=mix(o,vec3(.996,.88,.716)*l,1.-smoothstep(-px,px,rb(v-vec2(0,.107),vec2(.14,.108),.054)));
    vec2 u=vec2(abs(v.x)-.052,v.y-.112);
    o=mix(o,vec3(.02,.008,.006),1.-smoothstep(-px,px,el(u,vec2(.0145,.037))));
  }
  // curtains: a pair, or a blind part of the way down, or a net, or nothing
  vec3 u=p+d*(.17/d.z); float v=u.y/S.y, x=abs(u.x)/(S.x*.5), fo=.70+.30*sin(u.x*58.+2.2*sin(u.y*2.1+s)), pv=px/S.y; vec3 cc=vCc, cl=E*.52+W*.34;
  if(f<.58){ float w=mix(kd>0.?.70:.42,.84,vQ.y)+.10*smoothstep(.25,.0,abs(v-.40)); o=mix(o,cc*cl*fo,smoothstep(-pv*2.,pv*2.,x-w)); o=mix(o,cc*cl*.8*fo,smoothstep(-pv,pv,v-.92)); }
  else if(f<.78){ float y=mix(.40,.86,vQ.y); vec3 bc=vec3(.56,.48,.34); o=mix(o,bc*cl*(1.-.25*smoothstep(.03,.0,abs(v-y-.012))),smoothstep(-pv,pv,v-y)); o=mix(o,bc*.5*cl,smoothstep(px,-px,max(abs(u.x)-.004,abs(u.y-y*S.y+.05)-.05))); }
  else if(f<.90) o=mix(o,vec3(.62,.58,.50)*cl*(.8+.2*fo),.62*smoothstep(pv,-pv,v-.54));
  vec2 w=(p+d*(.09/d.z)).xy; if(kd==1.||kd==4.){ vec2 g=w-vec2(-.13-.09*vQ.z,0.); float A=atan(g.x,g.y-.24), lf=length(g-vec2(0,.24))-(.115+.045*sin(A*7.+s)+.025*sin(A*13.)); o=mix(o,vec3(.055,.13,.045)*(E*.8+W*.12)*(.75+.5*h1(floor(A*3.5)+s)),smoothstep(px,-px,lf)); o=mix(o,vec3(.40,.15,.075)*(E*.75+W*.10),smoothstep(px,-px,max(abs(g.x)-.050-.18*g.y,abs(g.y-.055)-.055))); }
  if(kd==2.){
    vec2 g=(w-vec2(.156,0.))*.613;
    float wake=uCat.w;
    vec2 h=vec2(uCat.x*.024,.269+.077*wake);
    vec3 l=vec3(.84,.61,.56)*mix(.83,.31,uNt)+E*.92+W*.15;
    vec3 fur=vec3(1.15,.39,.051)*(.82+.18*sin(g.y*115.+2.36*sin(g.x*30.)));
    float bd=min(el(g-vec2(0.,.137+wake*.031),vec2(.094,.142+wake*.053)),el(g-h,vec2(.093,.078)));
    for(float i=-1.;i<2.;i+=2.){
      vec2 z=g-h-vec2(i*.065,.046+.02*wake);
      bd=min(bd,max(abs(z.x-i*(.012+.28*z.y))+z.y*.57-.033,-z.y-.029));
    }
    // Heavy tail and a paw against the glass.
    bd=min(bd,sg(g,vec2(-.06,.028),vec2(-.16,.022))-.024);
    bd=min(bd,sg(g,vec2(-.16,.022),vec2(-.22-.036*uCat.z,.046+.094*uCat.z))-.021);
    bd=min(bd,sg(g,vec2(-.049,.151),vec2(-.114,.118+.19*wake))-.025);
    o=mix(o,fur*l,1.-smoothstep(-px,px,bd));
    float bib=el(g-vec2(uCat.x*.006,.163+.042*wake),vec2(.047,.09+wake*.024));
    bib=min(bib,el(g-vec2(-.118,.118+.19*wake),vec2(.032,.03)));
    bib=min(bib,el(vec2(abs(g.x)-.04,g.y-.021),vec2(.029,.019)));
    bib=min(bib,el(g-h+vec2(0,.034),vec2(.05,.034)));
    o=mix(o,vec3(1.29,1.27,1.24)*l,1.-smoothstep(-px,px,bib));
    vec2 y=vec2(abs(g.x-h.x-uCat.x*.007)-.039,g.y-h.y-.006);
    float ey=(1.-smoothstep(-px,px,el(y,vec2(.02,max(.002,.022*uCat.y)))))*step(.1,uCat.y);
    o=mix(o,vec3(.81,.96,.13)*l*1.5+vec3(.61,1.,.35)*uNt,ey);
    o=mix(o,vec3(.011),max((1.-smoothstep(-px,px,abs(y.x)-.009))*ey,1.-smoothstep(-px,px,el(g-h+vec2(0,.023),vec2(.012,.009)))));
    o+=vec3(.55)*ey*(1.-smoothstep(.001,.006,length(y-.007)));
  }
  return o; }`;
export class Street extends Place {
  constructor() { super('street', 3); this.echo = { time: .9, bright: 2600, wet: .05, pre: .03 }; this.env = { pos: [0, 1.6, 1.2], lo: [-56, 0, -3], hi: [76, 12, 10] }; this.far = 160; this.sight = 9; }
  async load() {
    this.glows = { lampx: 'dawn', wick: 'night' };
    // stone worn smooth by feet and wheels: the tops of the setts shine a little when the sun's low, and so does the way people walk. Further off, the joints between the flags are only drawn on
    const worn = 'rough=clamp(rough*mix(1.05,.55,clamp(dot(alb,vec3(.33))*3.2,0.,1.)),.2,1.);', trod = 'rough*=mix(1.,mix(.62,.40,uLw1.x),smoothstep(1.45,.45,abs(vW.z+1.05)));';
    const far = '{ float near=step(vW.z,2.), z=near>.5?vW.z:(vW.z-7.16)/.95, r=near>.5?(z<-1.34?1.:z<-.44?2.:3.):floor(z)+5., dz=near>.5?min(abs(z+1.34),min(abs(z+.44),abs(z+2.19))):min(fract(z),1.-fract(z))*.95; float x=vW.x*1.06+r*3.71, c=floor(x), q=x-c, a=.24*sin(c*12.9+r*7.), b=.24*sin((c+1.)*12.9+r*7.), i=c; if(q<a) i=c-1.; if(q>1.+b) i=c+1.; float dx=min(abs(q-a),abs(1.+b-q))*.94, id=sin(i*91.7+r*33.1), w=max(fwidth(vW.x),fwidth(vW.z))*.6; float j=smoothstep(.006+w,.002,min(dx,dz))*min(1.,.022/max(w,.001)); alb*=mix(1.+.13*id,.40,j); N=normalize(N+vec3(.006*id,0.,.005*sin(id*50.))); }';
    const dull = { noLights: true }, shine = { code: SHEEN }, trodden = { code: { FSURF: trod, ...SHEEN } }, lampglass = { code: { FSURF: 'emit*=.22+.78*pow(max(dot(normalize(vN),normalize(uCam-vW)),0.),1.6);' } };
    await this.pack_('street', { ...Object.fromEntries('stone brick brick2 brick3 brick4 slate paint clay soil dark bronze leafd paper buff milk foil wick'.split(' ').map((k) => [k, dull])), flag0: trodden, flag1: trodden, flag2: trodden, flagx: { noLights: true, code: { FSURF: far } }, setts: { code: { FSURF: worn, ...SHEEN } }, kerb: shine, iron: shine, walnut: shine, brass: shine, pillar: shine, white: shine, rail: shine, lampg: lampglass, lampx: lampglass, fan: { code: { FSURF: 'float d=length(vec2(vW.x,vW.y-2.24)); emit*=mix(1.35,.62,smoothstep(.05,.5,d)); alb*=.5;' } } });
    // the sun only grazes this side of the road: a stone's rounded edge mustn't look lit in the shade, and brick doesn't glare
    for (const { name, material: q } of this.baked.static.children) { q.fragmentShader = q.fragmentShader.replace('dot(uLowC,vec3(.3,.6,.1))*nl))', 'dot(uLowC,vec3(.3,.6,.1))*max(nl,.15)))').replace('//FHEAD', 'uniform float uGl;'); this.glint(q, /^brick/.test(name) ? .3 : 1); }
    this.thin(); this.glass(); this.boards(); this.metrSign(); this.chain(); this.above(); this.mist(); this.blind(); const m = this.marks;
    // the box trees' leaves, with the light coming through them
    this.scene.add(this.pack.mesh('leaves', { inst: m.trees.map((q, i) => new THREE.Matrix4().makeRotationY(i * 2.1).setPosition(...q)), more: { key: 'lv', vcol: true, two: true, rough: .52, spec: .3, tint: [.075, .135, .042], code: { FIRR: 'irr=irr*.75+uLowC*max(0.,.25-dot(N,uLowD))*vec3(.75,1.,.25)*.55;' } } }));
  }
  // bars, frames, railings, lamp posts: too thin for the light sheet, so their light came with them, corner by corner
  thin() { for (const { name, material: m } of ['bits', 'globes'].flatMap((k) => { const o = this.pack.mesh(k, { more: { key: k } }); this.scene.add(o); return o.children; })) { m.vertexShader = m.vertexShader.replace('//VHEAD', 'in vec3 dawn, night; centroid out vec3 vDa, vNi;').replace('//VEND', 'vDa=dawn; vNi=night;'); this.byCorner(m, 'centroid in vec3 vDa, vNi; uniform float uGl;'); this.glint(m, /^(brass|foil|milk)$/.test(name) ? 1 : .22); } }
  // how much of the low sun a thing throws back. (A number, so that they can all share one shader)
  glint(m, k) { m.uniforms.uGl = { value: k }; m.fragmentShader = m.fragmentShader.replace('min(D*G,30.)*F*sh', 'min(D*G,30.)*F*sh*uGl'); }
  byCorner(m, head = '//FHEAD') { m.fragmentShader = m.fragmentShader.replace('//FHEAD', () => head).replace('//FIRR', 'irr=lmDec(vDa)*uLw0+lmDec(vNi)*uLw1; float sunV=smoothstep(.30,.80,dot(irr,vec3(.3,.6,.1))/max(1e-4,dot(uLowC,vec3(.3,.6,.1))*max(dot(N,uLowD),.15)));').replace('nl=dot(N,uLowD), sh=1.;', 'nl=dot(N,uLowD), sh=sunV;').replace('e *= uAmb;', 'e *= clamp(dot(irr,vec3(.3,.6,.1))/max(dot(ref,vec3(.3,.6,.1)),1e-4),.04,mix(1.1,2.,rough));'); return m; }
  // the windows: a pane each, and a room behind it that's only drawn on. You can see round its corners, and there's nobody in
  glass() {
    const W = this.ex.wins.filter((w) => w[7] !== 9), n = W.length, g = new THREE.PlaneGeometry(1, 1); g.translate(0, .5, 0); const a = { aP: [new Float32Array(n * 4), 4], aS: [new Float32Array(n * 2), 2], aD: [new Float32Array(n * 3), 3], aN: [new Float32Array(n * 3), 3] }, e = (v) => Math.sqrt(v / (v + 1)); this.glassU = { uCall:{value:-1}, uNt: { value: 0 }, uCat: { value: new THREE.Vector4(0, 1, 0, 0) }, uWho: { value: new THREE.Vector3(-1, 0, 0) } };
    const m = this.byCorner(this.mat({ inst: true, noLights: true, tint: [0, 0, 0], rough: .055, spec: .8, uniforms: this.glassU, code: { VHEAD: CHANCE + ' in vec4 aP; in vec2 aS; in vec3 aD, aN; flat out vec4 vR, vQ; flat out vec3 vCc; out vec4 vP; out vec2 vS; out vec3 vL, vV; centroid out vec3 vDa, vNi;', VWORLD: '{ float s=aP.x; vR=vec4(h1(s),h1(s+17.),h1(s+31.),h1(s+53.)); vQ=vec4(aP.z>.5?.3:h1(s+71.),h1(s+3.),h1(s+11.),0.); vCc=dye(h1(s+7.)); } vP=aP; vS=aS; vL=vec3(p.x*aS.x,p.y*aS.y,0.); { vec3 q=w.xyz-uCam; vV=vec3(dot(q,normalize(M[0].xyz)),q.y,-dot(q,wn)); } vDa=aD; vNi=aN;',
      FSURF: '{ float sd=floor(vP.x+.5); vec3 d=normalize(vV); d.z=max(d.z,.03); d.x=abs(d.x)<1e-4?1e-4:d.x; d.y=abs(d.y)<1e-4?1e-4:d.y; vec2 pn=vec2(step(0.,vL.x),step(vS.y*.5,vL.y)); emit=inside(vL,d,max(fwidth(vL.x),fwidth(vL.y))*.7)*(.90-.80*pow(1.-d.z,4.)); vec3 X=normalize(cross(vec3(0.,1.,0.),Ng)); N=normalize(N+X*((h1(sd+pn.x*3.+pn.y*5.)-.5)*.030+.0022*sin(vL.y*9.+sd))+vec3(0.,1.,0.)*((h1(sd*1.3+pn.x*7.+pn.y)-.5)*.024+.0018*sin(vL.x*11.+sd*2.))); }' } }));
    m.fragmentShader = m.fragmentShader.replace('//FHEAD', '').replace('void main(){\n  if(dot(uClip', () => INSIDE + '\nvoid main(){\n  if(dot(uClip'); const o = new THREE.InstancedMesh(g, m, n), Q = new THREE.Quaternion(), Y = V(0, 1, 0), M = new THREE.Matrix4();
    W.forEach((w, i) => { const delay=w[5]===1&&w[7]!==2&&Math.abs(w[0])<25?1.03+.109*Math.hypot(w[0]-2.5,w[1]-1.17):1000;
      a.aP[0].set([i, w[6], w[7], delay], i * 4); a.aS[0].set([w[3] * 2, w[4]], i * 2); a.aD[0].set(w.slice(8, 11).map(e), i * 3); a.aN[0].set(w.slice(11, 14).map(e), i * 3); o.setMatrixAt(i, M.compose(V(w[0], w[1], w[2]), Q.setFromAxisAngle(Y, [0, Math.PI, Math.PI / 2, -Math.PI / 2][w[5]]), V(w[3] * 2, w[4], 1))); }); for (const k in a) g.setAttribute(k, new THREE.InstancedBufferAttribute(...a[k])); o.frustumCulled = false; this.scene.add(o);
    // over the road: a cat, who keeps an eye on you; and somebody small, looking out. Look away and he's gone
    const cat = W.findIndex((w) => w[7] === 2), near = (x, y) => W.reduce((b, w, i) => (w[5] === 1 && Math.hypot(w[0] - x, w[1] - y) < b[0] ? [Math.hypot(w[0] - x, w[1] - y), i] : b), [1e9, -1])[1], spots = { day: [near(-2.5, 5), near(7.8, 1.2), near(-7.5, 1.2)], night: [near(2.5, 5)] }; const u = this.glassU, q = V(), to = (i) => { const w = W[i], p = G.player; q.set(w[0], w[1] + .3, w[2]).sub(p.eye); return q.normalize().dot(p.dir); }; let blink = 3, tail = 0, seen = 0, wait = 0;
    this.catWindow=W[cat];
    G.snd.load(['whisper','fingers','mrrp']);
    this.every((dt) => { const p = G.player, c = u.uCat.value;
      if(this.call>0){
        const k=this.call+=dt;
        c.w=smooth(.53,.95,k)*(1.-smooth(2.38,3.12,k));
        if(k>9)this.call=-1;
        u.uCall.value=this.call;
      }
      if (p.room !== this) return; const w = W[cat], t = clamp((w[0] - p.eye.x) / 7, -1, 1); c.x = ease(c.x, t, 1.6, dt); blink -= dt; if (blink < 0) blink = 2.5 + Math.random() * 5; c.y = blink < .14 ? .05 : 1; tail += dt; const k = tail % 6.5; c.z = k < 1.6 ? Math.sin(k / 1.6 * Math.PI) * (.7 + .3 * Math.sin(k * 11)) : 0;
      if (G.attract) return; const h = u.uWho.value; if (h.z > 0) { const l = to(h.x); if (l > .93) { seen += dt; if (seen > 3.6) { h.y -= dt * .30; if (h.y < -.35) h.z = 0; } } else if (l < .55 && seen > .35) h.z = 0; if (h.z <= 0) wait = 16; } else { wait -= dt; const L = spots[this.lit ? 'day' : 'night'], i = L[this.whoN % L.length]; if (wait <= 0 && this.whoN < (this.lit ? 3 : 1) && to(i) < .5) { h.set(i, .15, 1); seen = 0; this.whoN++; } } });
  }
  catCall() {
    const u=this.glassU;
    this.call=-1;u.uCall.value=-1;u.uCat.value.w=0;
    const w=this.catWindow, at=V(w[0]-.15,w[1]+.44,w[2]);
    this.thing(at,.50,'pspsps',()=>{
      if(this.call>0)return;
      this.call=.001;
      G.snd.play('whisper',{gain:.44,wet:.14,rate:.98});
      G.snd.play('mrrp',{at,ref:7,gain:.62,when:.86,rate:.99});
      for(let i=0;i<4;i++){
        G.snd.play('fingers',{at:V([2.51,-2.56,5.14,-6.94][i],i%2?1.5:5.21,10.1),ref:6,gain:.45-i*.045,when:1.5+.21*i,rate:1.13-i*.096});
      }
    },{reach:15,on:()=>this.call<.01});
  }
  boards() {
    const m = this.marks; // brass by the door: a name, and the same number on both
    this.eng = board(this, { w: .60, h: .26, px: 768, rough: .30, draw: (g, W, H) => { const q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, '#e0b262'); q.addColorStop(.5, '#c99444'); q.addColorStop(1, '#b57f35'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.strokeStyle = '#4a2f12'; g.lineWidth = 5; g.strokeRect(W * .03, H * .07, W * .94, H * .86); lay(g, 'ANTHROPIC', W * .07, H * .16, W * .86, H * .68, { font: FONT.caps, weight: 600, color: '#1b0f06', max: 190, track: .035 }); } }); hang(this.eng, 1.13, 1.52, D + .025); this.eng.material.uniforms.uMetal.value = .45; this.scene.add(this.eng);
    this.one = (light = this.light) => { const o = board({ light }, { w: .10, h: .13, px: 256, rough: .3, alpha: .5, draw: (g, W, H) => { g.clearRect(0, 0, W, H); g.font = `600 ${H * .92}px ${FONT.serif}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = g.fillStyle = '#e0b05a'; g.fillText('1', W / 2, H * .56); g.strokeText('1', W / 2, H * .56); } }); o.material.uniforms.uMetal.value = .5; return o; };
    this.sign = board(this, { w: .62, h: .30, px: 512, emit: .0, alpha: .5, draw: (g, W, H) => { g.clearRect(0, 0, W, H); lay(g, 'METR', 0, 0, W, H, { font: FONT.caps, weight: 600, color: '#2a1b10', max: 230, track: .06 }); } }); hang(this.sign, MX, 2.98, D + .03); this.scene.add(this.sign); this.metrU = fanlight(this, [MX, 2.32, D + .036]);          // METR's has the same window. The same everything
    this.scene.children.at(-1).traverse((o) => { const c = o.material?.uniforms?.uTint?.value; if (c?.x === .17) c.set(.085, .125, .115); });
    // a mat at each door
    const mat = board(this, { w: .78, h: .44, px: 512, rough: 1, draw: (g, W, H) => { g.fillStyle = '#7a5a34'; g.fillRect(0, 0, W, H); let s = 9; for (let i = 0; i < 9000; i++) { s = (s * 16807) % 2147483647; const u = s % W, v = (s >> 9) % H; g.fillStyle = i % 3 ? '#5d4224' : '#97744a'; g.fillRect(u, v, 1.5, 4); } g.strokeStyle = '#2a1a0c'; g.lineWidth = 9; g.strokeRect(20, 20, W - 40, H - 40); g.globalAlpha = .88; lay(g, 'WELCOME', 40, 40, W - 80, H - 80, { font: FONT.caps, weight: 600, color: '#20120a', max: 110, track: .03 }); g.globalAlpha = 1; } }); for (const x of [0, MX]) { const o = x ? new THREE.Mesh(mat.geometry, mat.material) : mat; o.rotation.set(-Math.PI / 2, 0, 0); o.position.set(x, .014, D + .52); this.scene.add(o); this.mesh(new THREE.BoxGeometry(.78, .013, .44), this.mat({ tint: [.12, .075, .035], rough: 1 }), x, .0068, D + .52); }
    // one pint, please
    const nt = board(this, { w: .125, h: .085, px: 384, rough: .95, draw: (g, W, H) => { g.fillStyle = '#f6efdc'; g.fillRect(0, 0, W, H); lay(g, 'One pint please.\nWe share.', W * .07, H * .08, W * .86, H * .84, { font: FONT.hand, color: '#2b3550', max: 96, lead: 1.0 }); } }); nt.position.set(m.milk[0] + .005, m.milk[1] - .045, m.milk[2] + .055); nt.rotation.set(-.30, .22, .05, 'YXZ'); this.scene.add(nt);
    // both ends of the pavement are shut, and so is the other pavement; and the door over there isn't the one
    const plate = (w, h, px, draw, at, yaw, emit = .025) => { const o = board(this, { w, h, px, rough: .34, emit, draw: (g, W, H) => { g.fillStyle = INK.cream; g.fillRect(0, 0, W, H); g.strokeStyle = INK.clay; g.lineWidth = W * .012; g.beginPath(); g.roundRect(W * .022, W * .022, W * .956, H - W * .044, W * .03); g.stroke(); draw(g, W, H); } }); hang(o, ...at, yaw); this.scene.add(o); return o; };
    const shut = (g, W, H) => { lay(g, 'PAVEMENT CLOSED', W * .06, H * .10, W * .88, H * .46, { font: FONT.caps, max: 400, track: .015 }); lay(g, 'Please use the other one.', W * .06, H * .56, W * .88, H * .32, { font: FONT.serif, weight: 400, max: 120 }); }; plate(.98, .52, 768, shut, m.closedR, 90); plate(.98, .52, 768, shut, m.closedL, -90); plate(1.12, .60, 768, shut, m.closedO, 180);
    plate(.976,.662,640,(g,W,H)=>{
      lay(g,'NOT',W*.07,H*.046,W*.86,H*.6,{font:FONT.caps,weight:700,color:'#851f10',lead:.91});
      lay(g,'THIS ONE',W*.06,H*.636,W*.88,H*.287,{font:FONT.caps,weight:700,color:'#100801',lead:.94});
    },m.notthis,180,.293);
    plate(.155, .20, 384, (g, W, H) => { lay(g, 'LETTERS', W * .10, H * .08, W * .80, H * .26, { font: FONT.caps, max: 200 }); lay(g, 'Collected 5.30', W * .10, H * .40, W * .80, H * .20, { weight: 400, max: 80 }); lay(g, 'Read by 5.31', W * .10, H * .64, W * .80, H * .20, { weight: 400, max: 80 }); }, m.box, 180);
    const nm = board(this, { w: .94, h: .22, px: 768, rough: .34, draw: (g, W, H) => { g.fillStyle = '#efe9da'; g.fillRect(0, 0, W, H); g.strokeStyle = '#1c1613'; g.lineWidth = 7; g.strokeRect(9, 9, W - 18, H - 18); lay(g, 'SAME STREET', W * .05, H * .08, W * .90, H * .86, { font: FONT.caps, weight: 700, color: '#1c1613', max: 300, track: .04 }); } }); hang(nm, 6.25, 3.315, 9.94, 180); this.scene.add(nm);
    // eleven good reports, out for the paper man. All of them have been seen to. None of them has been opened
    const rp = board(this, { w: .214, h: .30, px: 512, rough: .9, draw: (g, W, H) => { g.fillStyle = '#e9dcbc'; g.fillRect(0, 0, W, H); lay(g, 'METR', W * .1, H * .07, W * .8, H * .06, { max: 44, track: .2, color: '#7c6a4e' }); lay(g, 'REPORT ON ANTHROPIC', W * .1, H * .15, W * .8, H * .24, { max: 74 }); lay(g, 'No. 11', W * .1, H * .40, W * .8, H * .08, { weight: 400, max: 40 }); g.save(); g.translate(W * .52, H * .66); g.rotate(-.22); g.strokeStyle = g.fillStyle = '#a02d1c'; g.globalAlpha = .88; g.lineWidth = 9; g.beginPath(); g.roundRect(-205, -52, 410, 104, 14); g.stroke(); g.font = `700 74px ${FONT.mono}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('REVIEWED', 0, 4); g.restore(); } }); rp.rotation.set(-Math.PI / 2, 0, m.pile[3]); rp.position.set(m.pile[0], m.pile[1] - .003, m.pile[2]); rp.updateMatrixWorld(true); this.scene.add(rp);
  }
  // METR's lamp: a glass box on an iron bracket, with the name on both sides
  metrSign() {
    const [x, y, z, w, h, t] = this.marks.sign, [c, g] = canvas(1024, Math.round(1024 * h / w), '#f4e6c4'), H = c.height, q = lay(g, 'METR', 1024 * .06, H * .02, 1024 * .88, H * .98, { font: FONT.caps, weight: 600, color: '#170d06', max: 600, track: .05 }); g.letterSpacing = q.size * .05 + 'px'; g.strokeStyle = '#170d06'; g.lineWidth = 11; g.lineJoin = 'round'; g.strokeText('METR', q[0].x, q[0].y + q.size * .80); g.letterSpacing = '0px'; this.signU = { value: 0 };
    const m = this.mat({ map: texture(c), rough: .25, spec: .5, noLights: true, uniforms: { uSg: this.signU }, code: { FHEAD: 'uniform float uSg;', FSURF: 'vec2 q=(vUv-.5)*vec2(1.,.55); emit=mp.rgb*mp.rgb*uSg*vec3(1.,.72,.40)*(1.18-1.5*dot(q,q)); alb*=.20;' } }), side = new THREE.PlaneGeometry(w, h); for (const s of [1, -1]) { const o = new THREE.Mesh(side, m); hang(o, x + s * t * .86, y, z, s * 90); this.scene.add(o); }
    const u = new THREE.PlaneGeometry(t * 1.7, w); u.attributes.uv.array.fill(.03); const under = new THREE.Mesh(u, m); under.rotation.x = Math.PI / 2; under.position.set(x, y - h / 2 - .012, z); under.updateMatrixWorld(true); this.scene.add(under);
  }
  // a chain along the kerb, from post to post. Lean on it and it swings
  chain() {
    const P = this.marks.posts.filter((q) => q[0] > -7 && q[0] < 21.4), spans = [], pitch = .078; let n = 0; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], x0 = a[0] + a[3], x1 = b[0] - b[3], k = Math.max(4, Math.round((x1 - x0) * 1.035 / pitch)); spans.push({ x0, x1, y0: a[1], y1: b[1], z0: a[2], z1: b[2], k, i: n, sag: .085 + .055 * (x1 - x0), a: 0, v: 0 }); n += k; }
    const N = 10, R = .0062, L = .052, B = .024, pos = [], nor = [], ix = []; for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2, cx = Math.cos(t), sy = Math.sin(t), px = Math.sign(cx) * (L - B) + cx * B, py = sy * B; for (let j = 0; j < 4; j++) { const u = j / 4 * Math.PI * 2 + .785, c = Math.cos(u), s = Math.sin(u); pos.push(px + cx * c * R, py + sy * c * R, s * R); nor.push(cx * c, sy * c, s); const q = i * 4 + j, r = i * 4 + (j + 1) % 4, e = ((i + 1) % N) * 4; ix.push(q, e + j, r, r, e + j, e + (j + 1) % 4); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(ix); const o = new THREE.InstancedMesh(g, this.mat({ inst: true, tint: [.050, .042, .034], rough: .42, metal: .6, code: { FIRR: 'irr*=.45;' } }), n), M = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), p = V(), q = V(); o.frustumCulled = false; this.scene.add(o);
    const at = (s, t, out) => { const f = s.sag * 4 * t * (1 - t); return out.set(s.x0 + (s.x1 - s.x0) * t, s.y0 + (s.y1 - s.y0) * t - f * Math.cos(s.a), s.z0 + (s.z1 - s.z0) * t + f * Math.sin(s.a)); }, put = (s) => { for (let j = 0; j < s.k; j++) { at(s, (j + .5) / s.k, p); at(s, Math.min(1, (j + .52) / s.k), q); X.copy(q).sub(p).normalize(); Y.set(0, Math.cos(s.a), -Math.sin(s.a)); Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X); o.setMatrixAt(s.i + j, j % 2 ? M.makeBasis(X, Z, Y.negate()).setPosition(p) : M.makeBasis(X, Y, Z).setPosition(p)); } o.instanceMatrix.needsUpdate = true; }; spans.forEach(put); let quiet = 0;
    this.every((dt) => { const f = G.player; quiet -= dt; for (const s of spans) { if (f.room === this && !G.attract && f.p.x > s.x0 && f.p.x < s.x1 && f.p.z > -.10) { const k = G.input || {}, push = Math.max(0, (k.mz || 0) * Math.cos(f.yaw) - (k.mx || 0) * Math.sin(f.yaw)); if (push > .2 && !s.held) { s.held = true; s.v += 2.6 * push; if (quiet <= 0) { G.snd.play('hook', { at: at(s, .5, p).clone(), gain: .16, rate: .8 }); quiet = 1.4; } } else if (push <= .2) s.held = false; } else s.held = false; if (Math.abs(s.a) + Math.abs(s.v) < .002) { if (s.a) { s.a = s.v = 0; put(s); } continue; } s.v += (-s.a * 46 - s.v * 1.7) * dt; s.a += s.v * dt; put(s); } });
  }
  // the sky, with the sun just up at the end of the road, or the moon at the other end; and the rest of the city, a long way off
  above() {
    this.skyU = { uLo: { value: V(0, 0, 0) }, uHi: { value: V(0, 0, 0) }, uCity: { value: 0 }, uSun: { value: 0 }, uMoon: { value: V(...this.ex.moon) } }; const sk = new THREE.Mesh(new THREE.SphereGeometry(140, 48, 24), this.fxmat({ side: THREE.BackSide, depthWrite: false, uniforms: this.skyU, fs: `uniform vec3 uLo, uHi, uMoon; uniform float uCity, uSun;
      float k1(float n){ return hash2(vec2(n*1.37+3.1,n*.71+9.7)); }
      // a row of roofs. Which building this is, how high it goes, and where on it you're looking; then its windows, a few lit, no two alike
      vec3 row(vec3 c, float a, float h, float k, float s, float lo, float va, vec3 dark, float lamp){ float x=a*k+s, b=floor(x), f=x-b, w=.42+.30*k1(b*3.1+s), r=step(w,f), id=b*2.+r+s*71., u=mix(f/w,(f-w)/(1.-w),r), W=mix(w,1.-w,r)/k; float t=(lo+va*pow(k1(id*1.7),1.5))*mix(.72,1.,uCity); t+=.016*step(.55,k1(id+5.))*step(abs(u-.35-.3*k1(id+3.)),.16+.1*k1(id+4.)); t+=.014*step(.6,k1(id+9.))*(1.-abs(u*2.-1.)); t+=.011*step(abs(fract(u*3.+k1(id))-.5),.05+.0008/W)*step(.45,k1(id+2.));
        float in_=smoothstep(.0010,-.0010,h-t); if(in_<=0.) return c; vec2 g=vec2(u*W/.0092,(h+.3)/.0135), i=floor(g), q=fract(g); float on=step(1.-(.03+.20*k1(id*3.3)),hash2(i+id*13.7)), br=.12+.88*pow(hash2(i*1.7+id),2.); float m=smoothstep(.22,.30,q.x)*smoothstep(.66,.58,q.x)*smoothstep(.26,.36,q.y)*smoothstep(.80,.70,q.y)*step(.05,u)*step(u,.95)*step(h,t-.012); return mix(c,dark*(.88+.24*k1(id+1.))+on*m*br*lamp*vec3(1.,.64,.33),in_); }
      void main(){ vec3 d=normalize(vW-uCam); float h=d.y; vec3 c=mix(uLo,uHi,smoothstep(-.02,.62,h)); float s=max(dot(d,uLowD),0.)*uSun, ma=acos(clamp(dot(d,uMoon),-1.,1.)), im=uCity*step(ma,.0128); vec3 X=normalize(cross(vec3(0.,1.,0.),uMoon)), Y=cross(uMoon,X); vec2 m=vec2(dot(d,X),dot(d,Y)); float cl=fbm(im>.5?vec3(m*190.,3.):vec3(d.x*3.,h*16.,d.z*3.)+7.), cb=(1.-im)*smoothstep(.45,.72,cl)*smoothstep(.02,.2,h)*(1.-smoothstep(.45,.8,h)); c=mix(c,c*vec3(1.16,1.02,.94)+uSun*vec3(.10,.05,.02)+uCity*vec3(.004,.005,.008),cb);
      c+=uSun*(vec3(1.,.55,.24)*(.55*pow(s,5.)+1.5*pow(s,38.))+vec3(1.,.74,.44)*(5.*pow(s,420.)+38.*smoothstep(.99955,.99980,s)));
      if(uCity>0.){ c+=uCity*(vec3(.055,.075,.125)*(.30*exp(-ma*5.)+.9*exp(-ma*30.))+vec3(.040,.030,.024)*smoothstep(.40,.0,h)); c=mix(c,vec3(.80,.87,1.)*(1.02-.30*smoothstep(.36,.66,cl))*(1.-.18*dot(m,m)/.000146),uCity*smoothstep(.0128,.0118,ma)); }
      float a=atan(d.x,d.z); vec3 was=c; for(int i=0;i<2;i++){ float q=float(i); vec3 dk=uCity>0.?fogCol(vW)*mix(1.25,1.05,q)+mix(vec3(.006,.005,.005),vec3(.002),q):c*mix(vec3(.86,.87,.90),vec3(.80,.81,.85),q); c=row(c,a,h,mix(7.,5.,q),mix(3.1,8.7,q),mix(.14,.09,q),mix(.17,.13,q),dk,uCity*mix(.055,.10,q)); } c=mix(c,was,.75*pow(s,9.)); o=vec4(c,1.); }` })); sk.renderOrder = -5; this.scene.add(sk);
  }
  // mist lying in the road, brighter towards the sun; smoke from the one chimney that's lit; and a glow round the lamps
  mist() {
    const m = this.marks, puff = (n, seed, o) => { const g = new THREE.PlaneGeometry(1, 1), ig = new THREE.InstancedBufferGeometry(); for (const k in g.attributes) ig.setAttribute(k, g.attributes[k]); ig.setIndex(g.index); ig.instanceCount = n; const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set(seed(i), i * 4); ig.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); const q = new THREE.Mesh(ig, this.fxmat({ transparent: true, depthWrite: false, ...o })); q.frustumCulled = false; this.fx.add(q); return q; };
    const R = Math.random; this.fogU = { uC: { value: new THREE.Vector4() }, uG: { value: new THREE.Vector3() } }; const FACE = 'vec3 f=normalize(uCam-c); vec3 r=normalize(cross(vec3(0,1,0),f)), u=cross(f,r);';
    puff(44, () => [-38 + 60 * R(), .3 + 2.0 * R(), -2 + 10 * R(), R()], { uniforms: this.fogU, vs: `in vec4 aS; out float vF; void main(){ float t=uTime*.10+aS.w*40.; vec3 c=aS.xyz; c.x=mod(c.x+t*1.3+38.,60.)-38.; c.y+=sin(t)*.2; ${FACE} float s=3.6+3.2*aS.w; vec3 w=c+(r*position.x+u*position.y*.55)*s; vW=w; vUv=uv; vN=f; vF=smoothstep(-38.,-32.,c.x)*smoothstep(22.,17.,c.x)*smoothstep(2.4,7.,length(uCam-c)); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`, fs: 'uniform vec4 uC; uniform vec3 uG; in float vF; void main(){ CLIP vec2 q=vUv*2.-1.; float d=1.-smoothstep(.1,1.,length(q)); float n=fbm(vec3(vUv*3.,uTime*.05+vW.x*.2)); d*=smoothstep(0.,.75,vW.y)*smoothstep(0.,.9,vW.z+3.); float s=pow(max(dot(normalize(vW-uCam),uLowD),0.),5.); o=vec4(uC.rgb+uG*s, d*n*uC.a*vF); }' });
    puff(14, (i) => [...m.pots, i / 14], { uniforms: this.fogU, vs: `in vec4 aS; out float vF; void main(){ float t=fract(uTime*.045+aS.w); vec3 c=aS.xyz+vec3(2.6*t*t+.25*sin(t*9.+aS.w*6.),t*3.4,-.5*t); ${FACE} float s=.30+1.9*t; vec3 w=c+(r*position.x+u*position.y)*s; vW=w; vUv=uv+aS.w*9.; vN=f; vF=smoothstep(0.,.06,t)*pow(1.-t,1.6); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`, fs: 'uniform vec4 uC; uniform vec3 uG; in float vF; void main(){ CLIP vec2 q=fract(vUv)*2.-1.; float d=1.-smoothstep(.2,1.,length(q)); float n=fbm(vec3(vUv*2.4,uTime*.10)); o=vec4(uC.rgb*1.15+uG*.35, d*smoothstep(.25,.75,n)*vF*min(1.,uC.a*2.2)); }' });
    this.haloU = { uK: { value: 0 } }; const halo = (at, size, c, k) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), this.fxmat({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uK: k, uC: { value: V(...c) }, uP: { value: V(...at) } }, vs: 'uniform vec3 uP; void main(){ vec3 f=uCam-uP; float l=length(f); f/=l; vec3 r=normalize(cross(vec3(0,1,0),f)), u=cross(f,r); vec3 w=uP+f*min(.95,l*.35)+r*position.x+u*position.y; vW=w; vUv=uv; vN=vec3(smoothstep(.4,3.,l),0.,0.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', fs: 'uniform float uK; uniform vec3 uC; void main(){ CLIP float d=length(vUv*2.-1.); o=vec4(uC*uK*vN.x*(.10*pow(max(0.,1.-d),2.4)+.25*pow(max(0.,1.-d*2.6),3.))*smoothstep(0.,1.1,vW.z+3.),1.); }' })); h.frustumCulled = false; this.fx.add(h); };
    this.haloX = { value: 0 }; this.haloS = { value: 0 }; for (const [x, y, z, on] of m.lamps) halo([x, y, z], 3.4, [1, .62, .32], on ? this.haloU.uK : this.haloX); halo([m.sign[0], m.sign[1], m.sign[2]], 5, [1.6, .96, .45], this.haloS); this.haloO = { value: 0 }; halo(m.oilR, 1.5, [1, .55, .22], this.haloO); halo(m.oilL, 1.5, [1, .55, .22], this.haloO); let ft = 0; this.every((dt) => { ft += dt; this.haloO.value = this.haloS.value * (.80 + .10 * Math.sin(ft * 7.1) * Math.sin(ft * 2.3) + .06 * Math.sin(ft * 17.3)); });
    // moths at METR's lamp; and a few birds going over, first thing
    puff(5, (i) => [i * 1.7, .5 + R(), R() * 6, R()], { uniforms: { uK: this.haloS, uP: { value: V(...m.sign.slice(0, 3)) } }, vs: `in vec4 aS; uniform vec3 uP; uniform float uK; out float vF; void main(){ float t=uTime*(1.1+aS.y*.8)+aS.x*9.; vec3 c=uP+vec3((.34+.20*sin(t*.7+aS.z))*sin(t*2.1),.10+.34*sin(t*1.7+aS.z)*cos(t*.9),.72*sin(t*1.3+aS.x)); ${FACE} float s=.030; vec3 w=c+(r*position.x*(.35+.65*abs(sin(uTime*31.+aS.x*5.)))+u*position.y)*s; vW=w; vUv=uv; vN=f; vF=uK; gl_Position=uK>0.?projectionMatrix*viewMatrix*vec4(w,1.):vec4(2.,2.,2.,1.); }`, fs: 'in float vF; void main(){ CLIP vec2 q=vUv*2.-1.; float d=length(q*vec2(1.,1.35)-vec2(0.,.25*abs(q.x))); o=vec4(vec3(.95,.72,.45)*vF, smoothstep(1.,.6,d)*.9); }' });
    puff(11, (i) => [R() * 16 + i * 1.1, R() * 3, R() * 7, R()], { uniforms: { uSun: this.skyU.uSun }, vs: `in vec4 aS; uniform float uSun; out float vF; void main(){ float t=mod(uTime*6.2+aS.x+70.,330.)-90.; vec3 c=vec3(t,21.+aS.y+1.2*sin(t*.05)+.4*sin(uTime*.8+aS.w*6.),12.+aS.z); ${FACE} float s=.34+.10*aS.w; vec3 w=c+(r*position.x*1.7+u*position.y)*s; vW=w; vUv=uv; vN=f; vF=sin(uTime*(8.+3.*aS.w)+aS.w*30.)*(.35+.65*step(.2,sin(uTime*.7+aS.w*9.))); gl_Position=uSun>0.?projectionMatrix*viewMatrix*vec4(w,1.):vec4(2.,2.,2.,1.); }`, fs: 'in float vF; void main(){ CLIP vec2 q=vUv*2.-1.; float x=abs(q.x), y=q.y-(.55*vF+.15)*x*(1.4-x)+.08; float a=smoothstep(.16,.04,abs(y)-.10*(1.-x))*smoothstep(1.,.92,x); o=vec4(mix(vec3(.05,.045,.05),fogCol(vW),fogAt(vW)*.66),a); }' });
  }
  // the room over the door has a blind down, and somebody walking about behind it. He stops, now and then, and turns to look
  blind() {
    const R = Math.random;
    this.blindU = { uX: { value: -2 }, uTurn: { value: 0 }, uK: { value: 1 } }; const bl = new THREE.Mesh(new THREE.PlaneGeometry(.92, 1.55), this.fxmat({ uniforms: this.blindU, fs: `uniform float uX, uTurn, uK; float rb(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
      void main(){ CLIP vec2 p=vec2((vUv.x-.5)*.92, vUv.y*1.55); vec2 q=p-vec2(uX,.62); float w=mix(.13,.185,uTurn); float d=rb(q,vec2(w,.135),.075); d=min(d, rb(p-vec2(uX,.20),vec2(mix(.10,.125,uTurn),.30),.10)); vec2 s=q-vec2(0.,.205); d=min(d, rb(s+vec2(0.,.045),vec2(.006,.045),.005)); float a=atan(s.x,s.y); d=min(d, length(s)-(.040+.022*cos(a*10.)));
        float sh=1.-smoothstep(-.012,.045,d); float sl=fract(p.y/.052); float gap=smoothstep(.0,.10,sl)*smoothstep(.30,.16,sl); vec3 c=vec3(1.,.63,.30)*(.62+.5*smoothstep(1.2,.2,length(p-vec2(.05,.75)))); c*=mix(.72+.28*sl, 1.9, gap); c*=1.-sh*.80; c=mix(c*uK, fogCol(vW), fogAt(vW)); o=vec4(c,1.); }` })); bl.position.set(0, 3.55 + .775, D - .118); bl.updateMatrixWorld(true); this.scene.add(bl);
    let bt = 3, from = -1, to = 1, stop = 0; this.every((dt) => { const u = this.blindU; bt += dt; if (bt < 0) return; const k = bt / 3.4; if (stop && k > .5 && stop > 0) { bt -= dt; stop -= dt; u.uTurn.value += ((stop > .5 ? 1 : 0) - u.uTurn.value) * Math.min(1, dt * 5); if (stop <= 0) stop = 0; } u.uX.value = from * .8 + (to - from) * .8 * k; if (k >= 1) { [from, to] = [to, from]; bt = -2 - 5 * R(); stop = R() < .55 ? 2.2 + 2 * R() : 0; } });
  }
  // Put the actual front door in place while the people inside get dressed.
  porch(inside) {
    this.pack.geos.threshold=inside.geos_('front');
    const f=this.doors.front, leaf=this.pack.mesh('threshold');
    f.open=false;
    leaf.matrixAutoUpdate=false;
    leaf.matrix.copy(f.frame).multiply(new THREE.Matrix4().makeRotationY(Math.PI))
      .multiply(new THREE.Matrix4().makeTranslation(-f.w/2+.006,.004,.004));
    this.scene.add(leaf);this.dress({ga:leaf});leaf.updateMatrixWorld(true);
    const solid={t:'b',x:0,z:D,hx:f.w/2,hz:.05,a:0};
    this.solids.push(solid); this.outside={leaf,solid};
  }
  link() {
    const l=G.rooms.lobby;
    if(!l?.loaded||!l.front)return false;
    if(this.dressed===l.front)return true;
    if(this.outside){
      this.outside.leaf.removeFromParent();
      this.outside.solid.off=true;
      this.outside=null;
    }
    this.dressed=l.front;this.dress(l.front);
    return true;
  }
  // what's on the brown door: a knocker (that little star of theirs), a flap for letters, a number
  dress(d) { const w = this.doors.front.w; this.knockers = []; for (const [g, room] of [[d.ga, this], [d.gb, G.rooms.lobby]]) { if(!g)continue; const o = new THREE.Group(); o.position.set(w / 2 - .006, 1.40, -.001); o.rotation.y = Math.PI; const pl = this.pack.mesh('plate1', { more: { light: room.light } }), k = this.pack.mesh('knocker', { more: { light: room.light } }); k.position.z = .014; const n = this.one(); if (room !== this) n.visible = false; n.position.set(0, .28, .003); o.add(pl, k, n); g.add(o); this.knockers.push(k); } }
  // it falls three times
  knock(a) { let i = 0; const T = [0, .27, .52], at = V(0, 1.35, D); T.forEach((s, j) => G.snd.play('knock', { at, gain: .85, when: s + .085, rate: .97 + j * .02 })); return tween(a, .72, (k) => { const t = k * .72; let x = 0; for (const s of T) { const q = (t - s) / .085; if (q > 0 && q < 1) x = Math.sin(q * Math.PI * .5) * (1 - q * q) * 1.9; else if (q >= 1 && q < 1.9) x = Math.max(x, .10 * Math.sin((q - 1) * Math.PI / .9)); } for (const o of this.knockers || []) o.rotation.x = -x * .75; }, (t) => t); }
  day(on) {
    const L = this.light, u = L.u; u.uAmb.value = on ? 1.1 : 1.5; this.dim('dawn', on ? 1 : 0); this.dim('night', on ? 0 : 1); this.haloU.uK.value = on ? .8 : 1; this.haloX.value = on ? .8 : 0; this.haloS.value = on ? 0 : 1; this.signU.value = on ? 0 : 1.35; this.skyU.uSun.value = on ? 1 : 0; this.skyU.uCity.value = on ? 0 : 1; this.blindU.uK.value = on ? .75 : .42; this.glassU.uNt.value = on ? 0 : 1; this.whoN = 0; this.glassU.uWho.value.set(-1, 0, 0); (this.paneU ||= { value: 0 }).value = on ? .05 : .66; this.metrU.value.set(...(on ? [.10, .11, .13] : [1.05, .66, .33]));
    [[this.marks.sign, .55, 14], [this.marks.lamps[1], .2, 15], [this.marks.lamps[2], .2, 15]].forEach(([p, r, k], i) => { u.uLP.value[i].set(p[0], p[1], p[2], on ? 0 : r); u.uLC.value[i].set(1, .68, .38).multiplyScalar(k); }); u.uLowD.value.set(...(on ? this.ex.sun : this.ex.moon));
    if (on) { u.uLowC.value.set(5.09, 3.36, 1.83); u.uFog.value.set(.40, .33, .31, .024); u.uFogH.value.set(0, 0, 9.65, 1); u.uFogS.value.set(1.55, .86, .42, 5); this.skyU.uLo.value.set(.66, .47, .38); this.skyU.uHi.value.set(.20, .28, .44); this.fogU.uC.value.set(.46, .38, .35, .125); this.fogU.uG.value.set(1.9, 1.05, .5); this.look = { exposure: 1.05, min: .6, max: 1.8, bloom: .14, vig: .36, con: 1.12, sat: 1.06, ao: .9, aoR: .6 }; }
    else { u.uLowC.value.set(.022, .028, .041); u.uFog.value.set(.010, .010, .014, .019); u.uFogH.value.set(0, 0, 0, 1); u.uFogS.value.set(.007, .009, .015, 7); this.skyU.uLo.value.set(.014, .013, .018); this.skyU.uHi.value.set(.003, .004, .009); this.fogU.uC.value.set(.03, .024, .022, .05); this.fogU.uG.value.set(.02, .026, .042); this.look = { exposure: 1.1, min: .8, max: 2.6, bloom: .10, vig: .45, con: 1.10, sat: 1.05, ao: .8, aoR: .6 }; }
    this.sky.setRGB(on ? .40 : .008, on ? .33 : .007, on ? .31 : .01); if (this.loaded && this.lit !== on) { this.lit = on; this.after(); }
  }
  surface() { return 'stone'; }
  // ---------------------------------------------------------------- morning
  onUse() { this.post?.close(); }
  morning() {
    this.quit(); this.things.length = 0; this.day(true); leavePost(this,true); this.catCall(); (this.duck ||= new Drake(this)).start(true); this.duck.interact(); if (this.brown_) this.brown(false); this.shutDoor(true); const l = G.rooms.lobby; if (l?.front) { l.front.set(0); l.front.want = 0; } if (l?.front && this.doors.front.to?.room !== l) join(this.doors.front, l.doors.front); G.snd.loop('city', 'city_dawn', { gain: .5 }); G.snd.loop('rain', 'rain_far', { gain: .045, at: V(0, 1, -5), ref: 2 });
    this.play(async (a) => {
      await a.wait(.28); G.phone.clear(); G.phone.msgs.length = 0; G.phone.on = true; G.phone.clock = '9:41'; G.phone.hint('knock on the brown door kid'); const door = V(0, 1.25, D);
      let knocked=false;
      const t=this.thing(door,.62,'knock',()=>{knocked=true},{reach:2.4});
      G.phone.text(...MORNING);
      await a.until(()=>knocked);this.post?.release();t.off=true;
      G.phone.clear();G.phone.show=0;
      G.phone.hint('go on in');
      await this.knock(a);await a.wait(.10);
      const ready=()=>G.rooms.lobby?.ready&&G.rooms.lobby.front;
      if(!ready()){
        // On a slow connection somebody politely knocks back.
        const inside=V(0,1,D-.65);
        while(!ready()){
          if(await a.until(ready,.30))break;
          for(const delay of [0,.275,.51])G.snd.play('knock',{at:inside,gain:.48,rate:.78,when:delay});
          knocked=false;t.off=false;
          await a.until(()=>ready()||knocked);
          t.off=true;
          if(knocked&&!ready())await this.knock(a);
        }
      }
      const l=G.rooms.lobby;
      l.front.open(); l.opened=true; G.snd.play('door_open',{at:door,gain:.8});
      G.snd.loop('rain','rain_far',{gain:.1,at:V(0,1.6,-7),ref:3});
    });
  }
  // ---------------------------------------------------------------- night
  // what's outside the door, before you open it
  dusk_() { this.post?.hide(); this.quit(); this.things.length = 0; this.day(false); (this.duck ||= new Drake(this)).start(false); const l = G.rooms.lobby; if (l?.front) { l.front.away(false); join(this.doors.front, l.doors.front); l.front.set(0); } this.doors.metr.to = null; this.doors.metr.open = false; this.mdoor?.away(true); this.shutDoor(true); if (this.brown_) this.brown(false); }
  // METR's: plain, a frosted pane, the light on behind it. Somebody's stood there already. You can see the top of his head
  metrLeaf(light) {
    const g = this.pack.mesh('metrdoor', { more: { light } }), w = this.doors.metr.w; this.paneU ||= { value: 0 }; const pane = new THREE.Mesh(new THREE.BoxGeometry(w - .30, .98, .052), surface(light, { tint: [.80, .80, .74], rough: .42, noLights: true, uniforms: { uPane: light === this.light ? this.paneU : { value: .14 } }, code: { FHEAD: 'uniform float uPane; float pr(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }',
      FSURF: `{ vec2 p=vec2(vW.x-${(MX + .05).toFixed(2)},vW.y); float d=pr(p-vec2(0.,.985),vec2(.185,.13),.08); vec2 s=p-vec2(0.,1.20); d=min(d,pr(p-vec2(0.,1.14),vec2(.007,.05),.006)); d=min(d,length(s)-(.042+.024*cos(atan(s.x,s.y)*10.))); float sh=(1.-smoothstep(-.02,.055,d))*step(abs(p.x),.6); vec2 c=vUv; float edge=smoothstep(0.,.03,c.x)*smoothstep(1.,.97,c.x)*smoothstep(0.,.02,c.y)*smoothstep(1.,.98,c.y); emit=uPane*vec3(1.,.67,.36)*(.95+.35*smoothstep(1.0,1.9,vW.y))*(1.-.80*sh)*mix(.35,1.,edge); alb*=.35; }` } })); pane.position.set(w / 2 - .006, 1.42, .022); g.add(pane); const n = this.one(light); n.position.set(w / 2 - .006, .845, -.002); n.rotation.y = Math.PI; g.add(n); return g;
  }
  // METR's door while it isn't a way anywhere
  shutDoor(on) { if (!this.shut_) { this.shut_ = this.metrLeaf(this.light); this.shut_.matrixAutoUpdate = false; this.shut_.matrix.copy(this.doors.metr.frame).multiply(new THREE.Matrix4().makeTranslation(-this.doors.metr.w / 2 + .006, .004, -.05)); this.scene.add(this.shut_); this.shutS = { t: 'b', x: MX, z: D, hx: .5, hz: .06, a: 0 }; this.solids.push(this.shutS); } this.shut_.visible = on; this.shutS.off = !on; }
  night() {
    this.quit(); this.things.length = 0; this.duck.interact(); this.catCall(); const l = G.rooms.lobby, m = this.doors.metr, p = G.player; G.phone.clock = '11:52'; G.phone.hint('left out of the door kid. thirty paces', 'turn left. it\u2019s the one that\u2019s lit up', 'METR. it says so on the lamp');
    this.play(async (a) => {
      const piano = G.snd.play('m_home', { bus: 'music', gain: .5, fade: 2.5 }); await a.until(() => p.room === this && (Math.abs(p.p.x) > .8 || p.p.z > -1.7)); await a.wait(.5); G.phone.text('you out?', 'turn left. light\u2019s on'); await a.until(() => p.p.x > 5.5); l.front.close(); await a.until(() => l.front.shut, 6); await a.wait(.3);
      // the green door goes to the same place
      l.front.away(true); this.doors.front.to = null; this.doors.front.open = false; this.brown(true); this.shutDoor(false); join(m, l.doors.front); l.metr(); if (!this.mdoor) { this.mdoor = new Door(m, l.doors.front, (light) => this.metrLeaf(light), { side: 1, max: 1.5 }); (this.leaves ||= []).push(this.mdoor); } this.mdoor.away(false);
      G.snd.loop('rain', 'rain_far', { gain: .0, at: V(MX, 1.2, D - .5), ref: 1.6 }); if (this.rainT) this.ticks.splice(this.ticks.indexOf(this.rainT), 1); const every = this.rainT = this.every(() => { if (p.room === this) G.snd.loop('rain', 'rain_far', { gain: .75 * smooth(13, 2, Math.hypot(p.p.x - MX, p.p.z - D)), fade: .3 }); });
      await a.until(() => p.p.x > MX - 9.5); await G.phone.text('proud of you, kid. door\u2019s open'); await a.until(() => p.p.x > MX - 3.6); piano.to?.(0, 4); await a.wait(.6); let go = false; const t = this.thing(V(MX, 1.25, D), .62, 'go in', () => { go = true; }, { reach: 2.7 }); await a.until(() => go); t.off = true; G.phone.clear(); G.phone.show = 0; G.phone.on=false; G.phone.ask=()=>{}; this.ticks.splice(this.ticks.indexOf(every), 1); this.rainT = null; G.snd.play('door_open', { at: V(MX, 1, D), gain: .8 }); this.mdoor.open(); G.snd.loop('rain', 'rain_far', { gain: .46, fade: 1.2 });
      // You can still look around, cross the threshold or take your time.
      await l.finale(a);
    });
  }
  // the brown door, from outside, once it's shut for good
  brown(on) { if (!this.brown_) { this.brown_ = G.rooms.lobby.pack.mesh('front', { more: { light: this.light } }); this.brown_.matrixAutoUpdate = false; this.brown_.matrix.copy(this.doors.front.frame).multiply(new THREE.Matrix4().makeTranslation(-this.doors.front.w / 2 + .006, .004, -.05)); this.scene.add(this.brown_); this.brownS = { t: 'b', x: 0, z: D, hx: .5, hz: .06, a: 0 }; this.solids.push(this.brownS); } this.brown_.visible = on; this.brownS.off = !on; }
}
