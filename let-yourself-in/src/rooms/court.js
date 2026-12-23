// THE COURTYARD. One tree. What time of year it is depends on where you are standing, and once round it is half a year.
// Everything here works out its own date from the angle it stands at, counted from yours; the join is always exactly behind the trunk.
import * as THREE from 'three';
import { Room } from '../room.js';
import { Pack, capture } from '../assets.js';
import { effect, surface, NOISE } from '../mats.js';
import { Grass } from '../grass.js';
import { Figure } from '../figure.js';
import { G } from '../g.js';
import { clamp, ease, smooth, lerp, wrap } from '../player.js';
const V = (...a) => new THREE.Vector3(...a), PI = Math.PI, TAU = PI * 2;

const DATE = `
uniform float uWind; uniform float uTrail;
#ifndef PI
#define PI 3.14159265
#endif
float cn_(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float cno(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(cn_(vec3(i,1.)),cn_(vec3(i+vec2(1,0),1.)),f.x),mix(cn_(vec3(i+vec2(0,1),1.)),cn_(vec3(i+vec2(1,1),1.)),f.x),f.y); }
// the angle something stands at, on the sheet of the year nearest to yours. r is its own coin to toss at the join
float windOf(vec2 d, float r, float soft){ float a=mod(atan(d.x,d.y)-uWind+PI, 2.*PI)-PI; float e=PI-abs(a); if(e<soft && r<.5*(1.-e/soft)) a-=sign(a)*2.*PI; return uWind+a; }
float shape(float x){ return x-.92*sin(2.*PI*x)/(2.*PI); }
// how much of each: summer, autumn, winter, spring
vec4 year(float w){ float s=mod(shape(w/PI),4.); vec4 d=abs(mod(vec4(s)-vec4(0.,1.,2.,3.)+2.,4.)-2.); return max(vec4(0.),1.-d); }
vec4 yearAt(vec3 p){ vec2 d=p.xz-vec2(0.,CZ); return year(windOf(d, .55*cno(p.xz*2.3+p.y*1.7)+.45*cno(p.xz*9.+p.y*7.), .20)); }
vec3 skyC(vec4 y){ return vec3(.95,1.02,1.08)*y.x + vec3(.80,.72,.66)*y.y + vec3(.30,.40,.66)*y.z + vec3(.92,1.0,1.02)*y.w; }
vec3 sunC(vec4 y){ return vec3(1.,.95,.84)*y.x + vec3(1.08,.74,.42)*y.y + vec3(.02,.03,.05)*y.z + vec3(.92,.90,.86)*y.w; }
// light that has come down through the leaves
float dapple(vec3 p, vec4 y){ vec2 q=p.xz+vec2(.939,.636)*(8.-p.y); float in_=smoothstep(6.6,4.6,length(q-vec2(0.,CZ))+(cno(q*.9)-.5)*2.); vec2 u=p.xz-vec2(.939,.636)*p.y; float n=cno(u*2.1+uTime*.05)*.6+cno(u*5.3-uTime*.07)*.4; float g=smoothstep(.50,.66,n); return mix(1.,g,in_*(y.x*.96+y.y*.62+y.w*.55)); }
`;

export class Court extends Room {
  constructor() { super('court'); this.look = { exposure: 1.0, min: .4, max: 1.5, bloom: .10, sat: 1.08, vig: .30 }; this.sky.setRGB(.42, .56, .74); this.far = 120; this.wind = 0; this.dir = 1; this.out = false; }
  async load() {
    const p = this.pack = await Pack.load('court', this.light), E = this.E = p.head.extra, L = this.light.u; L.uAmb.value = .95; const cz = E.CZ.toFixed(3); this.date = DATE.replaceAll('CZ', cz); const D = this.date;
    this.cu = { uWind: { value: 0 }, uTrail: { value: 1 }, uLampK: { value: 1 } }; const u = this.cu; const LP = p.head.marks.lamp.map((x) => x.toFixed(3)).join(','); const LAMP = `vec3 lampE(vec3 p, vec3 n){ vec3 l=vec3(${LP})-p; float d2=dot(l,l); return vec3(1.,.62,.29)*2.9*max(0.,dot(n,l)*inversesqrt(d2))/(d2+.08)*smoothstep(9.,4.,sqrt(d2)); }`; const H = NOISE + D + LAMP + 'uniform float uLampK;';
    const lit = (lamp) => `{ vec3 T,B; tbn(Ng,vW,vUv1,T,B); vec2 q=vec2(dot(N,T),dot(N,B)); irr = LMX(uLm0,uLmd0)*skyC(yr)*.62 + LMX(uLm1,uLmd1)*sunC(yr)*dapple(vW,yr)*1.0+ lampE(vW,N)*yr.z*uLampK; }`;
    // snow lies on whatever faces up, and in the winter somebody is in, behind the windows
    const cover = 'vec4 yr=yearAt(vW); { float n=fbm(vW*2.7); float sn=yr.z*smoothstep(.20,.55,Ng.y*.8+N.y*.25+(n-.5)*.7-.12*(1.-yr.z)); alb=mix(alb,vec3(.80,.85,.93),sn); rough=mix(rough,.86,sn); N=normalize(mix(N,Ng,sn*.85)); alb*=1.-.22*yr.y*(1.-sn); }';
    const st = p.mesh('static', { more: { key: 's', uniforms: u, code: { FHEAD: H, FSURF: cover, FIRR: lit(false) } } }); this.scene.add(st);
    st.children.forEach((m) => { if (m.name === 'dark') m.material = p.material('dark', 'static', { key: 'pane', uniforms: u, code: { FHEAD: H, FSURF: `vec4 yr=yearAt(vW); { bool side=abs(vW.x)>7.9; float u=side?-vW.z:vW.x+8.; float i=floor((u-2.3)/2.85+.5), up=step(3.,vW.y); float wall_=side?(vW.x>0.?1.:2.):(vW.z>-4.?3.:4.); float id=hash3(vec3(i*3.1+.7,up*5.3+1.9,wall_*7.7)); vec2 q=vec2(u-2.3-i*2.85-(i==1.||i==3.?.05*(i-2.):0.), vW.y-(up>.5?3.75:.95)); if(wall_==1.||wall_==4.) q.x=q.x;
        float cur=smoothstep(.30,.42,abs(q.x)+.03*sin(q.y*3.+id*9.))*(.75+.25*sin(q.x*70.)); vec3 wm=mix(vec3(1.,.56,.22),vec3(.80,.26,.08),cur)*(.55+.55*smoothstep(-.2,1.6,q.y)); float on=step(.40,id);
        // one of them has somebody at it
        if(id>.86){ on=1.; vec2 h=vec2(abs(q.x+.04),q.y-.98); float hd=max(max(h.x-.155,abs(h.y)-.13),-9.); hd=min(hd,max(h.y-.13+h.x*.86-.135,.13-h.y-.02)); float bd=max(h.x-.21-.07*smoothstep(.0,-.9,h.y),h.y+.17); bd=max(bd,(h.x-.05)*.5+h.y+.12); float ey=max(abs(h.x-.092)-.030,abs(h.y+.005)-.050); float f=min(hd,bd); wm=mix(wm,vec3(.02,.016,.014),smoothstep(.012,-.012,f)); wm=mix(wm,vec3(1.,.62,.28),smoothstep(.008,-.008,ey)); }
        emit=wm*yr.z*on*1.55; }`, FIRR: lit(false) } }); });
    if (p.head.meshes.flags) this.scene.add(p.mesh('flags', { more: { key: 'fl', uniforms: u, code: { FHEAD: H, FSURF: cover, FIRR: lit(false) } } }));
    const P0 = this.p0 = p.mesh('p0', { more: { key: 'p0', uniforms: u, code: { FHEAD: H, FSURF: cover, FIRR: lit(false) } } }), P2 = this.p2 = p.mesh('p2', { more: { key: 'p2', uniforms: u, code: { FHEAD: H, FSURF: cover, FIRR: lit(true) } } }); this.scene.add(P0, P2);
    this.floor_(p, H, lit(true)); this.leaves(p, H); this.lawn(p, H); this.flowers(); this.falling(); this.dome(); this.lampGlow();
    this.gate('kitchen', p.head.portals.kitchen); this.gate('library', p.head.portals.library); this.doors.kitchen.hide = () => this.now % 2 !== 0; this.doors.library.hide = () => this.now % 2 === 0;
    this.solids.push(...p.head.col); const PW = E.PW; this.sumSeg = [this.seg(-PW, 0, -1.02, 0), this.seg(.92, 0, PW, 0), this.seg(-1.02, 0, -1.02, .3), this.seg(.92, 0, .92, .3)]; this.winSeg = [this.seg(-PW, 0, -.48, 0), this.seg(.48, 0, PW, 0)];
    this.scene.updateMatrixWorld(true); this.fx.updateMatrixWorld(true);
  }
  async after() { this.sheet(0, 0); await capture(this, [0, 2.4, -3.2], [-8, 0, -16], [8, 9, 0]); }

  // what the year does to the ground: grass, fallen leaves, snow with somebody's footprints in it, new grass
  floor_(p, H, lit) {
    const S = this.E.S, g = new THREE.PlaneGeometry(2 * S, 2 * S, 150, 150); g.rotateX(-PI / 2); g.translate(0, 0, -S); const q = g.attributes.position, uv = new Float32Array(q.count * 2), uv1 = new Float32Array(q.count * 2); for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); uv[i * 2] = x; uv[i * 2 + 1] = -z; uv1[i * 2] = (x + S) / (2 * S); uv1[i * 2 + 1] = 1 - (z + 2 * S) / (2 * S); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2));
    const PRINT = `
      float sole(vec2 q){ float a=length((q-vec2(0.,.055))*vec2(1.,.56))-.046; float b=length((q+vec2(0.,.105))*vec2(1.,.86))-.036; return min(a,b); }
      // footprints: round the ring, then in to the door
      float prints(vec3 p, float w){ float k=(2.*PI-abs(mod(w+2.*PI,4.*PI)-2.*PI)); float side=mod(w+2.*PI,4.*PI)-2.*PI; if(side*uTrail<0.&&k>.03) return 0.; vec2 d=p.xz-vec2(0.,CZ_); float r=length(d); float best=1.; 
        if(p.z<CZ_+3.35){ float u=k*3.12; if(u>10.5) return 0.; float i=floor(u/.40); for(float j=-1.;j<=1.;j+=1.){ float n=i+j+.5; if(n<0.) continue; float sd=mod(i+j,2.)*2.-1.; vec2 q=vec2(r-3.12-sd*.095-.02*sin(n*7.), -(u-n*.40)); best=min(best,sole(q)); } }
        else { float u=-p.z; float i=floor(u/.40); for(float j=-1.;j<=1.;j+=1.){ float n=i+j+.5; float sd=mod(i+j,2.)*2.-1.; if(n*.40<.62) continue; vec2 q=vec2(p.x-sd*.095-.02*sin(n*7.), u-n*.40); q.y=-q.y; best=min(best,sole(vec2(q.x,-q.y))); } }
        return smoothstep(.016,-.010,best); }`.replaceAll('CZ_', this.E.CZ.toFixed(2));
    const DUG = `float windV=windOf(vW.xz-vec2(0.,${this.E.CZ.toFixed(2)}), 1., .001);`;
    const m = p.material('soil', 'ground', { key: 'gr', uniforms: this.cu, code: {
      VHEAD: this.date, VLOCAL: `{ vec2 d=p.xz-vec2(0.,${this.E.CZ.toFixed(2)}); vec4 y=year(windOf(d,cno(p.xz*2.3),.2)); float r=length(d); float ring=smoothstep(2.2,2.45,r)*smoothstep(4.1,3.85,r); float h=.075*y.z*(.65+.7*cno(p.xz*.8))+ .02*cno(p.xz*1.1); h=mix(h, .074*y.z-.03*(1.-y.z), ring); { float pth=smoothstep(.75,.62,abs(p.x))*step(${(this.E.CZ + 3.9).toFixed(2)},p.z); h=mix(h,.074*y.z-.03*(1.-y.z),pth); } p.y+=h+y.z*.10*smoothstep(1.25,.75,r); }`,
      FHEAD: H + PRINT, FSURF: `vec4 yr=yearAt(vW); { ${DUG} float n=fbm(vec3(vW.xz*1.3,2.)), f=fbm(vec3(vW.xz*7.,5.)); float lum=dot(mp.rgb,vec3(.3,.6,.1));
        vec3 gr=mix(vec3(.10,.14,.045),vec3(.16,.21,.06),n)*(.35+lum*2.2); vec3 sp=mix(vec3(.13,.20,.05),vec3(.22,.32,.08),n)*(.4+lum*2.);
        // fallen leaves, one cell each
        vec3 au=mix(vec3(.16,.11,.05),vec3(.20,.15,.05),n)*(.4+lum*1.6); { float cov=0.; for(int k=0;k<3;k++){ vec2 q=vW.xz*(6.5+float(k)*2.1)+float(k)*17.3; vec2 c=floor(q); vec2 o2=vec2(hash2(c+3.1),hash2(c+7.7)); float an=hash2(c+1.7)*6.28; vec2 v=(fract(q)-.5-(o2-.5)*.45); v=mat2(cos(an),sin(an),-sin(an),cos(an))*v; float lf=length(v*vec2(1.,1.9+.6*o2.x))-.36; float on=step(hash2(c+11.),.55+.35*n); float a=smoothstep(.03,-.03,lf)*on; vec3 col=mix(vec3(.42,.13,.03),vec3(.50,.32,.06),o2.x)*(.45+.6*o2.y); col*=.75+.35*smoothstep(0.,.05,abs(v.y)); col*=.65+.35*smoothstep(.0,-.12,lf); au=mix(au,col,a); } }
        alb=gr*yr.x+sp*yr.w+au*yr.y; float tot=yr.x+yr.w+yr.y; alb/=max(tot,.001);
        float sn=smoothstep(.12,.62,yr.z+(f-.5)*.55+(n-.5)*.35); float pr=prints(vW,windV)*sn; vec3 snow=vec3(.80,.85,.93)*(.94+.10*f); alb=mix(alb,snow*(1.-.42*pr),sn); rough=mix(rough,.80-.25*step(.985,hash2(floor(vW.xz*240.))),sn);
        vec3 bump=vec3(vnoise(vec3(vW.xz*3.1,1.))-vnoise(vec3(vW.xz*3.1+vec2(.35,0.),1.)),0.,vnoise(vec3(vW.xz*3.1,1.))-vnoise(vec3(vW.xz*3.1+vec2(0.,.35),1.)))*.5; { vec2 e=vec2(.012,0.); float p0=pr, px=prints(vW+e.xyy,windV)*sn, pz=prints(vW+e.yyx,windV)*sn; bump+=vec3(px-p0,0.,pz-p0)*.9; } N=normalize(mix(N, normalize(Ng+bump), sn)); }`, FIRR: lit } });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; this.scene.add(o); this.groundM = o;
  }
  leaves(p, H) {
    const V0 = 'in vec3 leaf; out vec3 vLf;', V1 = '{ vLf=leaf; float t=uTime*.8+position.x*.4; p += leaf.z*vec3(sin(t+position.z),.5*sin(t*1.7),cos(t*.8+position.x))*.045; }'; const SUN = 'vec3(.638,.679,.432)';
    const mk = (key, amount, colour, tall) => p.mesh(key, { more: { key, alpha: 0, two: true, spec: .15, uniforms: this.cu, defines: { A2C: 1 }, state: { alphaToCoverage: true }, code: { VHEAD: V0, VLOCAL: V1, FHEAD: H + 'in vec3 vLf;',
      FSURF: `vec4 yr=year(windOf(vW.xz-vec2(0.,${this.E.CZ.toFixed(2)}), vLf.x, .24)); { float amt=${amount}; if(fract(vLf.x*7.13+.31)>amt) discard; float q=(al-.42)/max(fwidth(al),.0001)+.5; if(q<=0.) discard; al=clamp(q,0.,1.); vec3 tn=${colour}; float ed=vLf.x; alb=tn*mp.r*2.2*(.72+.5*vLf.x); }`,
      FIRR: `{ vec3 vd=normalize(vW-uCam); float back=pow(max(0.,dot(vd,${SUN})),2.); float wr=max(0.,dot(N,${SUN})*.55+.45); ${tall ? `float self=.30+.70*pow(clamp(vLf.y,0.,1.),2.);` : 'float self=.85;'} irr=skyC(yr)*.62*(.62+.38*N.y)*self + sunC(yr)*(wr*.95+back*1.9)*self*1.55; }` } } });
    const L = this.tl = mk('treel', 'yr.x*1.02+yr.y*.70+yr.w*.26', 'vec3(.085,.165,.028)*yr.x + mix(mix(vec3(.55,.10,.02),vec3(.62,.27,.03),smoothstep(.2,.6,ed0)),vec3(.62,.44,.06),smoothstep(.6,.95,ed0))*yr.y*1.05 + vec3(.20,.33,.06)*yr.w + vec3(.2,.12,.05)*yr.z'.replaceAll('ed0', 'fract(vLf.x*3.7)'), true);
    const B = this.tb = mk('treeb', 'yr.w*1.05', 'vec3(1.0,.74,.80)*1.05', true); const I = this.iv = mk('ivy', 'yr.x*1.02+yr.y*.92+yr.z*.10+yr.w*.62', 'vec3(.060,.125,.030)*yr.x + mix(vec3(.42,.035,.02),vec3(.50,.14,.03),fract(vLf.x*5.1))*yr.y + vec3(.10,.07,.045)*yr.z + vec3(.13,.24,.05)*yr.w', false);
    for (const g of [L, B, I]) { g.children.forEach((m) => { m.frustumCulled = false; }); this.scene.add(g); }
  }
  lawn(p, H) {
    const S = this.E.S, cz = this.E.CZ, spots = []; for (let x = -S + 1; x < S; x += 2) for (let z = -2 * S + 1; z < 0; z += 2) spots.push([x, z]);
    const g = this.grass = new Grass(this.light, spots, p.lm.ground, this.E.glm, { uniforms: this.cu, tint: [.1, .15, .04], fine: 1050, near: 9, extra: this.date + `const float cz0=${cz.toFixed(2)};`,
      code: `{ vec2 d=rt-vec2(0.,cz0); float r=length(d); vec4 y=year(windOf(d,hh(rt*3.1),.2)); h*=y.x*1.0+y.y*.62+y.w*.72+y.z*.10; h*=smoothstep(1.0,1.5,r)*(1.-smoothstep(2.12,2.32,r)*(1.-smoothstep(3.98,4.18,r))); h*=smoothstep(.0,.35,min(8.-abs(rt.x),min(-rt.y,rt.y+16.))); if(abs(rt.x)<.72&&rt.y>cz0+3.9) h*=smoothstep(.62,.72,abs(rt.x)); if(rt.y>-1.9&&length(rt-vec2(0.,-.4))<1.7) h*=.35; h*=.7+.6*hh(floor(rt*1.7)); }` });
    for (const s of g.sets) { const m = s.m.material; m.fragmentShader = m.fragmentShader.replace('in vec4 vR;', this.date + '\nin vec4 vR;').replace('vec3 l = dec(texture(uMaps[0],vG).rgb)*uLw[0];', 'vec4 yr=yearAt(vW); vec3 l = dec(texture(uMaps[0],vG).rgb)*skyC(yr)*.62;').replace('l += dec(texture(uMaps[1],vG).rgb)*uLw[1]*1.;', 'l += dec(texture(uMaps[1],vG).rgb)*sunC(yr)*dapple(vW,yr);').replace('l += dec(texture(uMaps[2],vG).rgb)*uLw[2]*1.;', '').replace('vec3 c = uT*', 'vec3 c = (vec3(.10,.165,.040)*yr.x+vec3(.26,.19,.055)*yr.y+vec3(.62,.66,.72)*yr.z+vec3(.17,.29,.065)*yr.w)*'); }
    this.scene.add(g.group);
  }
  flowers() {
    const n = 900, cz = this.E.CZ, a = new Float32Array(n * 4); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n;) { const cx = (r() - .5) * 15, c2 = -16 * r(); const k = 1 + Math.floor(r() * 9); for (let j = 0; j < k && i < n; j++) { const x = cx + (r() - .5) * 1.1, z = c2 + (r() - .5) * 1.1, d = Math.hypot(x, z - cz); if (Math.abs(x) > 7.8 || z > -.3 || z < -15.7 || d < 1.4 || (d > 2.2 && d < 4.1) || (Math.abs(x) < .7 && z > cz + 3.9)) { if (r() < .2) break; continue; } a.set([x, z, r(), r()], i * 4); i++; } }
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.instanceCount = n; g.setAttribute('at', new THREE.InstancedBufferAttribute(a, 4));
    const m = new THREE.Mesh(g, effect(this.light, { side: THREE.DoubleSide, uniforms: this.cu, vs: `${this.date} in vec4 at; out vec3 vC; out float vK; void main(){ vec4 y=year(windOf(at.xy-vec2(0.,${cz.toFixed(2)}),at.z,.2)); float kind=step(.5,at.w); float on=kind<.5? y.w : y.x*.8; float h=(kind<.5?.085:.15)*(.7+.6*at.z)*smoothstep(at.z*.5,at.z*.5+.4,on); float R=(kind<.5?.020:.017)*(.8+.5*at.z)*step(.004,h); float t=uTime*1.2+at.x*3.; vec3 up=normalize(vec3(sin(t)*.12+at.z-.5,1.6,cos(t*.8)*.12+at.w-.5)); vec3 sx=normalize(cross(up,vec3(.3,0.,1.))), sz=cross(sx,up); vec3 c=vec3(at.x,h,at.y); vec3 p=c+(sx*position.x+sz*position.y)*R*2.+up*dot(position.xy,position.xy)*R*1.1; vW=p; vN=up; vUv=uv*2.-1.; vK=kind; vC=skyC(y)*.55+sunC(y)*dapple(p,y)*.62; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fs: 'in vec3 vC; in float vK; void main(){ CLIP float a=atan(vUv.y,vUv.x), r=length(vUv); float pet=.62+.36*abs(cos(a*(vK<.5?3.:6.5))); if(r>pet) discard; vec3 c=vK<.5?mix(vec3(.42,.20,.62),vec3(.62,.42,.80),r):vec3(.92,.92,.86); c=mix(vec3(.90,.58,.08),c,smoothstep(.18,.30,r)); o=vec4(c*vC,1.); }' })); m.frustumCulled = false; this.scene.add(m);
  }
  // seeds, leaves, snow, petals. Each comes down only where it is its time of year
  falling() {
    const n = 5200, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.instanceCount = n; const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('kind', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, (_, i) => (i % 26 < 20 ? 2 : i % 26 < 23 ? 3 : i % 26 < 25 ? 1 : 0))), 1));
    const m = new THREE.Mesh(g, effect(this.light, { transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.cu,
      vs: `${this.date} in vec4 seed; in float kind; out vec3 vC; out float vK; out float vS; void main(){ vK=kind; vS=seed.w; float sp=kind<.5?.05:kind<1.5?.75:kind<2.5?.62:.42; sp*=.7+.6*seed.w; float H=9.; float life=H/sp; float t=uTime+seed.y*life; float cyc=floor(t/life); float ph=fract(t/life); vec2 rn=fract(seed.xz+cyc*vec2(.618,.377)); vec3 p=vec3((rn.x-.5)*15.6, H*(1.-ph), -16.*rn.y);
        if(kind>.5&&(kind<1.5||kind>2.5)){ float R=kind<1.5?6.:6.6; float an=rn.x*6.2832, rr=R*sqrt(rn.y)*.98; p.xz=vec2(0.,${cz(this)})+vec2(cos(an),sin(an))*rr; }
        float w=kind<1.5&&kind>.5?.38:kind>2.5?.30:.16; p.x+=w*sin(t*(1.1+seed.w)+seed.x*30.)+ (kind<.5?.3*sin(uTime*.3+seed.x*20.):0.); p.z+=w*cos(t*(.9+seed.z)+seed.y*30.); p.x=clamp(p.x,-7.9,7.9); p.z=clamp(p.z,-15.9,-.05);
        vec4 y=year(windOf(p.xz-vec2(0.,${cz(this)}),seed.x,.2)); float on=kind<.5?y.x:kind<1.5?y.y:kind<2.5?y.z:y.w; on=smoothstep(seed.z*.55,seed.z*.55+.25,on); float s=(kind<.5?.012:kind<1.5?.085:kind<2.5?.017+.018*seed.w*seed.w:.026)*on; vC=skyC(y)*.6+sunC(y)*dapple(p,y)*(kind<.5?1.6:.8); if(kind>1.5&&kind<2.5) vC+=.10; 
        vUv=uv*2.-1.; if(kind<.5||(kind>1.5&&kind<2.5)){ vec4 v=viewMatrix*vec4(p,1.); float d=-v.z; s*=smoothstep(.15,.5,d); v.xy+=position.xy*s; vW=p; vN=vec3(0.,1.,0.); gl_Position=projectionMatrix*v; }
        else { float r=t*(1.4+seed.w*2.)+seed.x*9., k=t*(1.1+seed.z*2.); vec3 X=vec3(cos(r),sin(k)*.7,sin(r)), Z=normalize(cross(X,vec3(sin(k*.7),1.,cos(k*.6)))); X=normalize(X); vW=p+(X*position.x+Z*position.y*.62)*s; vN=cross(X,Z); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); } if(on<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
      fs: `in vec3 vC; in float vK, vS; void main(){ CLIP float r=length(vUv); if(vK<.5){ o=vec4(vC*vec3(1.,.95,.7),smoothstep(1.,.2,r)*.8); return; } if(vK>1.5&&vK<2.5){ o=vec4(vC*vec3(1.,1.02,1.08),smoothstep(1.,.25,r)*.92); return; }
        vec2 q=vUv; float e=vK<1.5? abs(q.y)-(1.-q.x*q.x)*.9 : r-.92+.2*max(0.,q.x)*step(abs(q.y),.2); if(e>0.) discard; vec3 c=vK<1.5?mix(vec3(.55,.13,.02),vec3(.62,.40,.06),vS)*(1.-.35*step(abs(q.y),.07)):vec3(1.,.76,.82); o=vec4(c*vC,1.); }` })); m.frustumCulled = false; this.fx.add(m);
  }
  dome() {
    const m = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 24, 0, TAU, 0, PI * .56), effect(this.light, { side: THREE.BackSide, uniforms: this.cu, fs: `${this.date} void main(){ CLIP vec3 d=normalize(vW-uCam); float a=mod(atan(d.x,d.z)-uWind+PI,2.*PI)-PI; float w=uWind+a; vec4 y=year(w); float e=PI-abs(a); float mixk=.5*smoothstep(.55,.0,e)*1.; vec4 y2=year(w-sign(a)*2.*PI); y=mix(y,y2,mixk);
        float h=max(d.y,0.); vec2 q=d.xz/(d.y+.22); float n=fbm5(vec3(q*1.5+uTime*.012,1.)), n2=fbm5(vec3(q*.75-uTime*.008,4.)), st=fbm(vec3(q*vec2(.5,2.6),7.));
        vec3 su=mix(vec3(.52,.72,.92),vec3(.10,.30,.72),pow(h,.55)); su=mix(su,vec3(1.35,1.32,1.26),smoothstep(.52,.68,n)*.95);
        vec3 au=mix(vec3(1.25,.80,.42),vec3(.42,.50,.66),pow(h,.6)); au=mix(au,vec3(1.35,.92,.62),smoothstep(.42,.70,st)*.75);
        vec3 wi=mix(vec3(.62,.50,.58),vec3(.10,.15,.32),pow(h,.42)); wi=mix(wi,vec3(.30,.35,.52),smoothstep(.35,.75,n2)*.8);
        vec3 sp=mix(vec3(.72,.86,.95),vec3(.26,.50,.84),pow(h,.6)); sp=mix(sp,vec3(1.25,1.24,1.22),smoothstep(.44,.62,n2)*.9);
        o=vec4((su*y.x*1.05+au*y.y*.95+wi*y.z*.62+sp*y.w*1.05),1.); }` })); m.position.set(0, -4, this.E.CZ); m.frustumCulled = false; this.scene.add(m); this.skyM = m;
  }
  lampGlow() { const P = V(...this.pack.head.marks.lamp); const m = this.glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uP: { value: P } }, vs: 'uniform vec3 uP; void main(){ vUv=position.xy; vW=uP; vN=vec3(0.); vec4 v=viewMatrix*vec4(uP,1.); v.xy+=position.xy*2.4; gl_Position=projectionMatrix*v; }', fs: 'void main(){ CLIP float r=length(vUv)*2.; o=vec4(vec3(1.,.62,.28)*(exp(-r*r*30.)*.9+exp(-r*6.)*.22*(1.-smoothstep(.6,1.,r))),1.); }' })); m.frustumCulled = false; this.fx.add(m); }

  // ---------------------------------------------------------------- which year
  sheet(w, n) { let q = w; while (q > TAU) q -= 2 * TAU; while (q < -TAU) q += 2 * TAU; this.cu.uWind.value = q; this.now = ((n % 2) + 2) % 2; const s = this.now === 0; this.p0.visible = s; this.p2.visible = !s; this.glow.visible = !s; if (this.door) { this.door.ga.visible = !s && this.door.shutNow; } }
  angle(p) { return Math.atan2(p.x, p.z - this.E.CZ); }
  before(cam, depth, from) {
    const e = _e.setFromMatrixPosition(cam.matrixWorld), a = this.angle(e); if (this.capturing) { this.sheet(0, 0); return; }
    if (from === this.doors.kitchen) this.sheet(a, 0); else if (from === this.doors.library) this.sheet(TAU + a, 1); else this.sheet(this.wind + wrap(a - this.wind), Math.round(this.wind / TAU));
  }
  enter(p, d) { this.wind = (d === this.doors.library ? TAU * (this.dir || 1) : 0) + this.angle(p.eye); if (d === this.doors.kitchen) { this.out = false; this.gone = 0; this.dirS = 0; } this.walls(); }
  holeOpen() { return G.player.room !== this || this.mine() === 0; }
  mine() { return ((Math.round(this.wind / TAU) % 2) + 2) % 2; }
  walls() { const s = this.mine() === 0; for (const q of this.sumSeg) q.off = !s; for (const q of this.winSeg) q.off = s; if (this.door) { this.door.solidA.off = s || this.door.ang > .55; if (s && this.door.ang > 0) { this.door.want = 0; this.door.set(0); } } }
  link() {
    const L = G.rooms.library; if (L) { this.door = new G.Door(this.doors.library, L.doors.court, (l) => this.pack.mesh('leaf', { more: { light: l, key: 'leaf' } }), { max: 1.7 }); this.door.shutNow = true; this.things.push({ at: V(0, 1.25, .1), r: .7, reach: 2.2, on: () => this.mine() === 1 && this.door.want === 0 && L.ready, use: () => { this.door.open(); G.snd?.play('open', { room: this, at: V(0, 1.2, 0), gain: .8 }); } }); }
    this.lead = new Figure(this, { glow: 1.3 }); this.lead.visible = false; this.ph = 0;
  }
  reset() { this.wind = 0; this.dir = 1; this.out = false; this.gone = 0; }
  floor(p) { return this.mine() === 1 && Math.abs(p.x) < .85 && p.z > -.54 ? .16 : 0; }
  date_(w) { const s = w / PI, x = s - .92 * Math.sin(TAU * s) / TAU, y = ((x % 4) + 4) % 4; return [0, 1, 2, 3].map((k) => Math.max(0, 1 - Math.abs((((y - k + 2) % 4) + 4) % 4 - 2))); }
  surface(p) { const y = this.date_(this.wind), r = Math.hypot(p.x, p.z - this.E.CZ); if (y[2] > .45) return 'snow'; const flag = (r > 2.33 && r < 3.97) || (Math.abs(p.x) < .64 && p.z > this.E.CZ + 3.9); if (flag) return 'marble'; return y[1] > .45 ? 'leaves' : 'grass'; }

  tick(dt, v) {
    const pl = G.player, e = v.eye; if (v.here) { const was = this.mine(); this.wind += wrap(this.angle(e) - this.wind); if (this.mine() !== was) this.walls(); if (Math.abs(this.wind) > .5 && Math.abs(this.wind) < TAU * .8) { this.dir = Math.sign(this.wind); this.cu.uTrail.value = this.dir; } if (Math.abs(this.wind) > TAU * 1.5) this.wind -= Math.sign(this.wind) * TAU * 2; }
    this.grass.all = true; this.grass.tick(e, v.dir, 1); this.door?.tick(dt); if (this.door) this.door.shutNow = this.door.ang < .002; const s = this.mine() === 0; if (v.here) { this.doors.kitchen.open = s && !!this.doors.kitchen.to; if (this.doors.kitchen.to) this.doors.kitchen.to.open = this.doors.kitchen.open; }
    this.leader(dt, v);
  }
  // somebody is always just going out of sight round the trunk, until they find the door
  leader(dt, v) {
    const L = this.lead; if (!L) return; const CZ = this.E.CZ, K = G.rooms.kitchen; if (!v.here) { if (K && K.T > .62 && G.player.room === K) { const z = lerp(-.1, -3.4, clamp((K.T - .72) / .56, 0, 1)); const d = this.kz == null ? 0 : Math.abs(z - this.kz); this.kz = z; this.ph += d / .74 * PI; L.visible = true; L.pose(V(.1, 0, z), 0, 0, { phase: this.ph, speed: 1.6, dt: Math.min(dt, .016) }); } else { L.visible = false; this.kz = null; } return; }
    const w = this.wind, aw = Math.abs(w); this.dirS = ease(this.dirS || 0, this.dir, 1.6, dt); const at = V(); let yaw; const was = this.lw;
    if (aw > PI * 1.12 && aw < TAU * 1.4 && !this.out) { this.out = true; this.gone = .01; }
    if (this.out) { this.gone += dt; const r = 3.12, t = this.gone * 1.7; const ar = r * PI * .55; if (t < ar) { const a = this.dir * (TAU - (ar - t) / r); at.set(Math.sin(a) * r, 0, CZ + Math.cos(a) * r); yaw = a + (this.dir > 0 ? PI / 2 : -PI / 2) + PI; } else { const z = CZ + r + (t - ar); at.set(0, z > -.5 ? .16 : 0, z); yaw = PI; if (z > -1.5 && this.door && this.door.want === 0 && !this.let) { this.let = true; this.door.want = 1.3; G.snd?.play('open', { room: this, at: V(0, 1.2, 0), gain: .55 }); } if (z > .02) { L.visible = false; if (this.door && this.let && this.door.want > 0 && z > .7) { this.door.want = 0; this.let = false; G.snd?.play('shut', { room: this, at: V(0, 1.2, 0), gain: .5, when: .45 }); } return; } } this.ph += dt * 1.7 / .74 * PI; L.visible = true; L.pose(at, yaw, 0, { phase: this.ph, speed: 1.7, dt }); this.humAt = at.clone().setY(1.5); return; }
    const off = PI - .185 * PI * this.dirS, a = w + off; if (this.la == null) this.la = a; const na = this.la + wrap(a - this.la) * (1 - Math.exp(-5 * dt)); const sp = Math.abs(na - this.la) * 3.1 / Math.max(dt, .001); const d = Math.sign(na - this.la) || this.dir; this.la = na; at.set(Math.sin(na) * 3.1, 0, CZ + Math.cos(na) * 3.1); this.ph += Math.min(sp, 5) * dt / .74 * PI; yaw = sp > .25 ? na + (d > 0 ? PI / 2 : -PI / 2) + PI : Math.atan2(-(v.eye.x - at.x), -(v.eye.z - at.z)); L.visible = true; L.pose(at, yaw, 0, { phase: this.ph, speed: Math.min(sp, 3.4), dt }); this.humAt = at.clone().setY(1.5);
  }
  beds(s, v) {                                      // each ear is in its own month
    const w = v.here ? this.wind : v.eye.z > 0 ? 0 : TAU, e = v.eye, f = v.dir, l = Math.hypot(f.x, f.z) || 1, rx = -f.z / l, rz = f.x / l; const ear = (k) => { const p = _e.set(e.x + rx * k * 3.2, 0, e.z + rz * k * 3.2); return this.date_(w + wrap(this.angle(p) - w)); }; const R = ear(1), L = ear(-1), N = ['a_summer', 'a_autumn', 'a_winter', 'a_spring'];
    N.forEach((n, i) => { const t = R[i] + L[i]; if (t > .02) s.bed(n, .62 * t, { pan: clamp((R[i] - L[i]) / t, -.9, .9), k: 5 }); }); s.bed('padE', .12, { wet: .6 });
  }
  hum() { return this.lead?.visible && this.humAt ? { room: this, at: () => this.humAt, gain: .55, ref: 2.6 } : null; }
}
const _e = new THREE.Vector3();
function cz(c) { return c.E.CZ.toFixed(3); }
