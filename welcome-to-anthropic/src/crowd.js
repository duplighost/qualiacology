// The crowd. Any number of Claudes from one model: each frame the processor only decides who is in sight and how finely to draw them;
// where every elbow goes is worked out on the graphics card from two textures (who is where, and how a body moves).
import * as THREE from 'three';
import { U } from './gfx.js';
import { NOISE } from './mats.js';
import { bakeClips, clip, WIDE, TEXELS, put } from './clips.js';
import { url } from './assets.js';

const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// what everything on him and round him is made of: colour, how rough. Same numbers as blender/claude.py's M
export const PAL = {
  0: ['#cf6a45', .38], 1: ['#efe5d0', .42], 2: ['#4a3a34', .62], 3: ['#c89b4e', .30], 4: ['#f3ebd9', .22], 5: ['#f6f0e2', .5], 6: ['#5b2f22', .45], 7: ['#c5653f', .4], 8: ['#33504f', .8],
  16: ['#7a4a2b', .5], 17: ['#54443a', .42], 18: ['#f3ecdc', .85], 19: ['#1c130d', .25], 20: ['#fff2d8', .35], 21: ['#71805f', .9], 22: ['#17130f', .4], 23: ['#f4f0e6', .4], 24: ['#a62f22', .5], 25: ['#dfe9e6', .1], 26: ['#4e7a4a', .35], 27: ['#e2ae3a', .45], 28: ['#f3ead6', .7], 29: ['#f3ead6', .75], 30: ['#c79a63', .8],
};
const palette = Array.from({ length: 32 }, (_, i) => { const [h, r] = PAL[i] || ['#888888', .6]; return new THREE.Vector4(...lin(h), r); });

export class DataTex {
  constructor(w, h, a) { this.w = w; this.h = h; this.a = a || new Float32Array(w * h * 4); this.t = new THREE.DataTexture(this.a, w, h, THREE.RGBAFormat, THREE.FloatType); this.t.minFilter = this.t.magFilter = THREE.NearestFilter; this.t.generateMipmaps = false; this.t.needsUpdate = true; }
  send() { this.t.needsUpdate = true; }
  // just one row, for when one of a hundred thousand is given a star
  sendRow(gfx, y) { const p = gfx.r.properties.get(this.t); if (!p.__webglTexture) { this.send(); return; } const gl = gfx.gl, st = gfx.r.state; st.activeTexture(gl.TEXTURE0); st.bindTexture(gl.TEXTURE_2D, p.__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, this.w, 1, gl.RGBA, gl.FLOAT, this.a.subarray(y * this.w * 4, (y + 1) * this.w * 4)); st.unbindTexture(); }
}

// ---------------------------------------------------------------- shaders
const COMMON = `
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D;
uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam; uniform float uTime;
uniform sampler2D uInst, uPose, uLive;
uniform vec4 uLook, uLookW, uAltO, uAltW, uOffO, uOffW, uOffC;          // who to look at; waves: origin + when it began, how fast + how soft + kind + which way
uniform vec3 uMe;                                                 // the player's feet: those close by lean out of the way
uniform vec4 uShove;
uniform sampler3D uVolA, uVolB; uniform vec3 uVolLo, uVolSz;
#ifdef PICTURE
uniform sampler2D uPic; uniform vec3 uPicE, uPicF, uPicR, uPicU; uniform vec2 uPicS; uniform float uCardK; uniform vec4 uPaper;
// a picture that only comes right from one place: how far whoever sits here has his card turned over, for somebody standing at uPicE looking along uPicF
float picAt(vec3 p){
  // Turn the cards over by rank, even on the balconies behind the visitor.
  float row=abs(p.y-uPicE.y)*.0049;
  float on=smoothstep(row,row+.116,uPaper.w);
  vec3 d=p-uPicE; float z=dot(d,uPicF);
  if(z<4.) return on;
  vec2 u=vec2(dot(d,uPicR),-dot(d,uPicU))/(z*uPicS)*.5+.5;
  if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return on;
  return mix(on,1.-on,textureLod(uPic,u,0.).r);
}
#endif
#ifdef DIP
uniform float uDip;
#endif
in uint aId;
vec4 inst(int i,int k){ int n=i*4+k; return texelFetch(uInst, ivec2(n&1023, n>>10), 0); }
vec4 F(int r,int t){ vec4 v; if(r>=65536) v=texelFetch(uLive, ivec2(((r-65536)&63)*16+t, (r-65536)>>6), 0); else v=texelFetch(uPose, ivec2((r&63)*16+t, r>>6), 0); return v; }
float hash(float n){ return fract(sin(n*12.9898)*43758.5453); }
// how far a wave has got here: 0 not yet, 1 been and gone
float wave(vec4 o, vec4 w, vec3 p, float jit){ if(w.z<.5) return w.w; if(w.z>3.5) return 1.-smoothstep(w.x,w.x+w.y,distance(p,uMe)); float d = w.z<1.5 ? distance(p,o.xyz) : w.z<2.5 ? abs(p.y-o.y) : w.z<3.5 ? distance(p.xz,o.xz) : 0.; float t=(uTime-o.w)-d/w.x-jit; float k=smoothstep(0.,w.y,t); return w.w>0. ? k : 1.-k; }
int r0,r1,s0,s1; float f0,f1,wB;
vec4 P(int t){ vec4 a=mix(F(r0,t),F(r1,t),f0); if(wB>0.) a=mix(a, mix(F(s0,t),F(s1,t),f1), wB); return a; }
vec4 Q(int t){ vec4 a=F(r0,t), b=F(r1,t); a=mix(a, dot(a,b)<0.?-b:b, f0); if(wB>0.){ vec4 c=mix(F(s0,t),F(s1,t),f1); a=mix(a, dot(a,c)<0.?-c:c, wB); } return normalize(a); }
vec3 qr(vec4 q, vec3 v){ return v+2.*cross(q.xyz, cross(q.xyz,v)+q.w*v); }
mat3 Rx(float a){ float c=cos(a),s=sin(a); return mat3(1,0,0, 0,c,s, 0,-s,c); }
mat3 Ry(float a){ float c=cos(a),s=sin(a); return mat3(c,0,-s, 0,1,0, s,0,c); }
mat3 Rz(float a){ float c=cos(a),s=sin(a); return mat3(c,s,0, -s,c,0, 0,0,1); }
float wrap(float a){ return a-6.2831853*floor((a+3.1415927)/6.2831853); }
void frames(vec4 I1, vec4 I3, float w){ float x=fract(uTime*I1.w+I1.z)*I1.y; int a=int(x), b=a+1; if(b>=int(I1.y)) b=0; r0=int(I1.x)+a; r1=int(I1.x)+b; f0=fract(x); wB=0.;
  if(w>0.&&I3.x>=0.){ float y=fract(uTime*I3.z+I1.z)*I3.y; int c=int(y), d=c+1; if(d>=int(I3.y)) d=0; s0=int(I3.x)+c; s1=int(I3.x)+d; f1=fract(y); wB=w; } }
//LIGHT
#ifndef OWNLIGHT
void light(vec3 w, out vec3 e, out vec3 d){ vec3 u=(w-uVolLo)/uVolSz; e=textureLod(uVolA,u,0.).rgb; d=(textureLod(uVolB,u,0.).rgb-.5)*4.; }
#endif
`;
const HIP = '.30', NECK = '.375', SPK = '.428';
const VS = COMMON + `
in vec3 position; in vec4 normal; in uvec4 aux; in vec2 uv;
out vec3 vW, vN, vE, vD; out vec2 vUv; out float vAo, vH; flat out int vMat, vNum, vStar; flat out vec4 vFace; flat out vec4 vTint; flat out float vAtt; out vec3 vL, vR, vRn;
//VHEAD
void main(){
  int id=int(aId); vec4 I0=inst(id,0), I1=inst(id,1), I2=inst(id,2), I3=inst(id,3);
  //VSHIFT

  int part=int(aux.x); vMat=int(aux.y); vAo=float(aux.z)/255.; vUv=uv; vNum=int(I2.w); vStar=vNum>=2097152?1:0; vNum=vNum&2097151; vL=position;
  float seed=hash(float(id)*.731+I1.z), sc=I2.x; vec3 L=position, N=normal.xyz; vFace=vec4(0,0,0,1); vTint=vec4(I2.y, seed, 0., 0.); vAtt=0.;
  float off = wave(uOffO,uOffW,I0.xyz,I3.w*.25+seed*.25), alt = max(off, wave(uAltO,uAltW,I0.xyz,seed*.35)); if(off>0.) I3.xyz=uOffC.xyz; vTint.z=off;
  mat3 Y=Ry(I0.w); float cardK=1.;
#ifdef DIP
  { vec2 q=I0.xz-uMe.xz; I0.y-=uDip*exp(-dot(q,q)*2.6)*step(abs(I0.y-uMe.y),1.2); }
#endif
  if(part!=0){
    frames(I1,I3,alt);
    vec4 T0=P(0), T1=P(1), T2=P(2), TX=P(11); float st=max(.5,T1.w), lk=I2.z*uLook.w*(1.-off);
    if(lk>0.) lk*=wave(vec4(uLookW.xyz,uAltO.w), uAltW, I0.xyz, seed*.35);
    // the player squeezes past
    vec2 away=I0.xz-uMe.xz; float near=length(away); float sh=(1.-smoothstep(uShove.x,uShove.y,near))*step(abs(I0.y-uMe.y),1.6)*uShove.z; vec2 al=vec2(0.); if(sh>0.){ vec2 q=away/max(near,.05); al=vec2(q.x*cos(-I0.w)+q.y*sin(-I0.w), -q.x*sin(-I0.w)+q.y*cos(-I0.w))*sh; }
    float hy=T2.y, hp=T2.x, hr=T2.z;
    if(lk>0.){ vec3 to=uLook.xyz-(I0.xyz+vec3(0.,.85*sc,0.)); float yw=wrap(atan(to.x,to.z)-I0.w), pt=-atan(to.y,length(to.xz)); float cl=clamp(yw,-1.25,1.25); hy=mix(hy,cl,lk); hp=mix(hp,clamp(pt,-1.1,.8),lk); hr*=1.-lk*.6; T1.z+=clamp(yw-cl,-.9,.9)*lk; hy+=clamp(yw-cl,-.9,.9)*lk*.6; }
    mat3 Rt=Ry(T1.z)*Rx(T1.x+al.y*.38)*Rz(T1.y-al.x*.38); vec3 sq=vec3(inversesqrt(st),st,inversesqrt(st)); vec3 hip=vec3(0.,${HIP},0.)+T0.xyz;
    if(part==12){ float turned=TX.z;
#ifdef PICTURE
      turned=picAt(I0.xyz+vec3(0.,.7,0.)); cardK=smoothstep(.35,.75,alt)*uCardK;
#endif
      mat3 R=Rx(-.12+turned*3.14159265); L=vec3(0.,.715+T0.y,.262)+R*(position*cardK); N=R*N; }
    else if(part==1){ L=hip+Rt*(position*sq); N=Rt*N; }
    else if(part<=3){ mat3 Rh=Ry(hy)*Rx(hp+al.y*.2)*Rz(hr-al.x*.25); vec3 nk=hip+Rt*(vec3(0.,${NECK}+T2.w,0.)*sq); vec4 T10=P(10);
      if(part==2){ L=nk+Rh*position; N=Rh*N; vec4 T3=P(3); float bl=1.; if(I2.z*uLook.w>0.) bl=1.-step(.15,lk)*step(lk,.85); vFace=vec4(wB>.5?F(s0,3).x:F(r0,3).x, mix(T3.yz,vec2(0.),lk), T3.w*bl); vTint.w=T10.w; vAtt=lk; }
      else { mat3 Rs=Rz(T10.x); L=nk+Rh*(vec3(0.,${SPK},0.)+Rs*position*T10.y); N=Rh*(Rs*N); vTint.w=T10.z; } }
    else { bool left=(part&1)==0; float sd=left?1.:-1.;
      if(part<=7){ vec4 H=P(left?4:5); vec4 q=Q(left?6:7); vec3 W=H.xyz+vec3(al.x*.05,0.,al.y*.05);
        if(part>=6){ L=W+qr(q,position); N=qr(q,N); }
        else { vec3 S=hip+Rt*(vec3(sd*.064,.280,0.)*sq), fw=qr(q,vec3(0,0,1)); float len=distance(S,W), k=max(.05,.40-len*.42);
          vec3 a=S+(Rt*vec3(sd*.46,-.80,.04))*(k*.75+.03)+vec3(sd,0.,-.3)*H.w*.10, b=W-fw*(k*.65+.045); float t=position.z, u=1.-t;
          vec3 c=u*u*u*S+3.*u*u*t*a+3.*u*t*t*b+t*t*t*W, tg=normalize(3.*u*u*(a-S)+6.*u*t*(b-a)+3.*t*t*(W-b)+1e-5);
          // his sleeve mustn't wring itself out where his arm turns a corner: square to the middle of the arm, and carried from there both ways without a twist
          vec3 tm=normalize(b+b-a-a+(a-S)+(W-b)+1e-5), r=normalize(cross(tm, abs(tm.z)<.9?vec3(0,0,1):vec3(1,0,0))), x=cross(tm,tg); r+=cross(x,r)+cross(x,cross(x,r))/(1.02+dot(tm,tg)); r=normalize(r-tg*dot(r,tg)); vec3 v=cross(tg,r); L=c+r*position.x+v*position.y; N=r*N.x+v*N.y; } }
      else { vec4 G=P(left?8:9); vec3 A=G.xyz+T0.xyz*vec3(1.,0.,1.)*0.;
        if(part>=10){ mat3 R=Rx(G.w); L=A+R*position; N=R*N; }
        else { vec3 S=hip+Rt*(vec3(sd*.062,.022,0.)*sq); vec3 a=S+vec3(sd*.012,-.05,.075), b=A+vec3(0.,.085,.035); float t=position.z, u=1.-t;
          vec3 c=u*u*u*S+3.*u*u*t*a+3.*u*t*t*b+t*t*t*(A+vec3(0.,-.01,0.)), tg=normalize(3.*u*u*(a-S)+6.*u*t*(b-a)+3.*t*t*(A-b)+1e-5);
          vec3 r=normalize(cross(tg, vec3(1,0,0))), v=cross(tg,r); L=c+r*position.x+v*position.y; N=r*N.x+v*N.y; } } }
    if(TX.x!=0.||TX.y!=0.){ mat3 R=Rx(TX.x)*Rz(TX.y); L=R*L; N=R*N; }
#ifdef TILT
    { mat3 R=Rx(I3.w); L=R*L; N=R*N; }
#endif
    if(T0.w!=0.){ mat3 R=Ry(T0.w); L=R*L; N=R*N; }
  }
  vH=L.y; vR=L; vRn=N; vec3 w=I0.xyz+Y*(L*sc); vW=w; vN=Y*N; light(w,vE,vD);
  //VEND
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;
const FSH = `
precision highp float; precision highp int; precision highp sampler2D; precision highp samplerCube; precision highp sampler2DShadow;
uniform vec3 uCam; uniform float uTime; uniform vec4 uClip, uFog, uFogH, uFogT; uniform vec2 uFogY; uniform vec4 uPal[32]; uniform sampler2D uAtlas, uCard;
#ifdef PICTURE
uniform vec4 uPaper;
#endif
uniform samplerCube uEnv; uniform float uEnvK, uGlow, uLampK, uScreenK, uCrush; uniform vec3 uSunDir, uSunCol;
#ifdef SUN
uniform sampler2DShadow uSunMap; uniform mat4 uSunM;
#endif
#ifdef LIGHTS
uniform vec4 uLP[LIGHTS]; uniform vec3 uLC[LIGHTS];
#endif
in vec3 vE, vD; out vec4 o;
${NOISE}
vec3 envBRDF(vec3 F0, float r, float nv){ vec4 q = r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y; vec2 AB=vec2(-1.04,1.04)*a+q.zw; return F0*AB.x+AB.y; }
float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
vec3 fog(vec3 c, vec3 w){ float d=length(uCam-w); float hf = uFogH.y>0. ? exp(-max(0.,w.y-uFogH.x)*uFogH.y) : 1.; float f=min(1.-exp(-max(0.,d-uFogH.z)*uFog.a*hf), uFogH.w); return mix(c,mix(uFog.rgb,uFogT.rgb,uFogT.a*smoothstep(uFogY.x,uFogY.y,w.y)),f); }
float sun(vec3 w){
#ifdef SUN
  vec4 q=uSunM*vec4(w,1.); vec3 p=q.xyz/q.w*.5+.5; if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.)))) return 1.; p.z-=.0012; float s=0.; vec2 px=1.5/vec2(textureSize(uSunMap,0)); for(int i=0;i<4;i++) s+=texture(uSunMap, vec3(p.xy+(vec2(i&1,i>>1)-.5)*px*2., p.z)); return s*.25;
#else
  return 1.;
#endif
}
// his eyes. p in metres across the plate; returns how much ink
float star(vec2 p, float r){ float a=atan(p.x,p.y); float k=6.2831853/5.; a=mod(a+k*.5,k)-k*.5; vec2 q=length(p)*vec2(cos(a),abs(sin(a))); vec2 d=vec2(r,0.); vec2 e=vec2(cos(k*.5),sin(k*.5))*r*.46; vec2 ab=e-d, ap=q-d; return (ab.x*ap.y-ab.y*ap.x)/length(ab)*-1.; }
float eye(vec2 p, float sd, int kind, float op){
  vec2 h=vec2(.0152,.0395); float r=.0152;
  if(kind==1){ vec2 q=p-vec2(0.,-.021); float a=abs(length(q*vec2(1.,.96))-.0265)-.0072; return max(a,-(q.y-.004)); }
  if(kind==7) return star(p-vec2(0.,.002),.034);
  if(kind==8){ vec2 q=vec2(p.x*-sd,p.y); q.y=abs(q.y); vec2 a=vec2(.018,0.), b=vec2(-.016,.024); vec2 ab=b-a, ap=q-a; float t=clamp(dot(ap,ab)/dot(ab,ab),0.,1.); return length(ap-ab*t)-.0072; }
  if(kind==6) return box(p-vec2(0.,-.012), vec2(.019,.0042), .0042);
  if(kind==2){ h=vec2(.0185,.0465); r=.0185; }
  if(kind==4){ float c=cos(.24*sd), s=sin(.24*sd); p=mat2(c,s,-s,c)*p; h=vec2(.0150,.0325); }
  if(kind==5 && sd>0.) op*=.55;
  h.y=max(.0036,h.y*op); r=min(r,h.y); float d=box(p-vec2(0.,(1.-op)*-.010),h,r);
  if(kind==3||kind==5) d=max(d, p.y-(kind==3?.004:.012)*op);
  return d;
}
`;
const FS = FSH + `
in vec3 vW, vN, vL; in vec2 vUv; in float vAo, vH; flat in int vMat, vNum, vStar; flat in vec4 vFace, vTint; flat in float vAtt; uniform float uFaceK; in vec3 vR, vRn; const vec3 vLampP=vec3(.305,.82,.56); uniform float uOwn;
float digit(vec2 u, int d){ return texture(uAtlas, vec2((float(d)+clamp(u.x,.04,.96))/11., clamp(u.y,0.02,.98)*.5)).r; }
// a number with commas, seven figures at most, in the middle of a box one unit high; x in digits
float number(vec2 u, int n){ int c=0, k=n; for(int i=0;i<7;i++){ if(k==0) break; c++; k/=10; } c=max(c,1); int com=(c-1)/3; float w=float(c)*1.+float(com)*.5; float x=u.x+w*.5; if(x<0.||x>=w||u.y<0.||u.y>1.) return 0.;
  // walk from the right
  float r=w-x; int q=n; for(int i=0;i<c;i++){ if(i>0&&i%3==0){ if(r<.5) return digit(vec2(1.-r-.25,u.y),10); r-=.5; } if(r<1.) return digit(vec2(1.-r,u.y), q%10); r-=1.; q/=10; } return 0.; }
void main(){
  if(dot(uClip.xyz,vW)+uClip.w<0.) discard;
  vec3 N=normalize(vN), V=normalize(uCam-vW); if(dot(N,V)<-.35) N=-N; vec4 pl=uPal[vMat]; vec3 alb=pl.rgb; float rough=pl.a, metal=vMat==3?1.:0., ao=vAo; vec3 emit=vec3(0.); float off=vTint.z;
  if(vMat==0||vMat==7||vMat==6){ alb*=mix(.80,1.12,vTint.x); alb.g*=mix(.92,1.10,vTint.y); }
  if(vMat==4){ vec2 p=(vUv-.5)*vec2(.322,.232); float d=1e3; int kind=int(vFace.x+.5); vec2 lk=vFace.yz*vec2(.022,.014);
    for(int i=0;i<2;i++){ float sd=i==0?1.:-1.; d=min(d, eye((p-vec2(sd*.0595,-.004)-lk)*1., sd, kind, vFace.w)); }
    float aa=max(fwidth(p.x),fwidth(p.y))*.75+1e-5; float k=1.-smoothstep(-aa,aa,d); vec3 ink=kind==7?vec3(.62,.36,.04):vec3(.028,.016,.011);
    alb=mix(alb,ink,k); rough=mix(rough,.12,k); float g=uGlow*(1.-off)+vTint.w; emit+=k*g*vec3(1.,.55,.20)*1.6; float hal=exp(-max(d,0.)*70.)*(1.-k); emit+=hal*g*vec3(.9,.42,.12)*.16; emit+=(1.-k)*vAtt*uFaceK*vec3(1.,.83,.60)*.75;
    if(vStar==1){ vec2 q=p-vec2(.118,.078); q=mat2(.966,-.259,.259,.966)*q; float sd=star(q,.030); float sk=1.-smoothstep(-aa,aa,sd); alb=mix(alb, mix(vec3(.72,.42,.06),vec3(1.,.80,.28),smoothstep(-.02,.02,q.x+q.y)), sk); rough=mix(rough,.22,sk); emit+=sk*vec3(1.,.7,.2)*.10; } }
  else if(vMat==5){ vec2 u=vUv; if(u.x>0.||u.y>0.){ alb=mix(alb,uPal[0].rgb,step(.70,u.y)); float t=texture(uAtlas, vec2(clamp((u.x-.08)/.84,0.,1.), .5+clamp((u.y-.44)/.20,0.,1.)*.5)).r*step(.44,u.y)*step(u.y,.64); t=max(t, number(vec2((u.x-.5)*(vNum>999999?8.8:7.6),(u.y-.16)/.20),vNum)); alb=mix(alb,vec3(.05,.03,.02),t*.92); } }
  else if(vMat==7){ if(vUv.x>0.||vUv.y>0.){ float t=number(vec2((vUv.x-.5)*8.2,(vUv.y-.27)/.46),vNum); alb=mix(alb,uPal[1].rgb,t); } }
  else if(vMat==3){ emit+=vec3(1.,.55,.18)*vTint.w*(1.-off)*.55; }
  else if(vMat==19){ vec2 u=vUv; float on=(1.-off)*uScreenK; float row=floor(u.y*9.), q=hash2(vec2(row+floor(uTime*.7+vTint.y*9.),vTint.y*77.)); float lines=step(.12,u.x)*step(u.x,.14+q*.74)*step(.28,fract(u.y*9.))*step(fract(u.y*9.),.72); emit+=on*(vec3(1.,.62,.26)*(.10+lines*1.15)); alb*=.4; }
  else if(vMat==20){ float on=(1.-off)*uLampK; emit+=on*vec3(1.,.74,.42); }
  else if(vMat==29){ vec2 u=vec2(vUv.x, 1.-vUv.y); alb=textureGrad(uCard, vec2((u.x+(vL.z>0.?0.:1.))*.5, u.y), vec2(dFdx(vUv.x)*.5,dFdx(vUv.y)), vec2(dFdy(vUv.x)*.5,dFdy(vUv.y))).rgb; if(abs(vL.z)<.0015) alb=uPal[28].rgb;
#ifdef PICTURE
    emit+=(vL.z>0.?1.:0.)*uPaper.rgb*(1.-off);
#endif
  }
  else if(vMat==18){ float l=step(.35,fract(vL.z*62.))*step(abs(vL.x),.052)*step(abs(vL.z),.075); alb*=1.-.16*l; }
  float crush=mix(1., smoothstep(-.10,.95,vH), uCrush); ao*=crush;
  float dn=dot(N,vD); vec3 irr=vE*max(.10,1.+dn); vec3 dif=irr*ao, spc=vec3(0.);
  if(dot(uSunCol,vec3(1.))>0.){ float nl=max(dot(N,uSunDir),0.); if(nl>0.) dif+=uSunCol*nl*sun(vW)*.3183*3.1416; }
  float nv=max(dot(N,V),1e-3); vec3 F0=mix(vec3(.045),alb,metal);
#ifdef FINE
  vec3 R=reflect(-V,N); vec3 e=textureLod(uEnv,R,rough*5.).rgb*uEnvK; vec3 rf=textureLod(uEnv,N,5.).rgb*uEnvK; e*=clamp(dot(irr,vec3(.3,.6,.1))/max(dot(rf,vec3(.3,.6,.1)),1e-4),.04,2.); spc+=e*envBRDF(F0,rough,nv)*mix(1.,ao,.8);
#else
  spc+=irr*envBRDF(F0,rough,nv)*ao;
#endif
#ifdef LIGHTS
  for(int i=0;i<LIGHTS;i++){ if(uLP[i].w<=0.) continue; vec3 l=uLP[i].xyz-vW; float d2=dot(l,l); l*=inversesqrt(d2); vec3 lc=uLC[i]/(d2+.01); float nl=max(dot(N,l),0.); dif+=lc*nl*.3183*mix(1.,ao,.5);
    if(nl>0.){ vec3 H=normalize(l+V); float a=rough*rough, a2=a*a, nh=max(dot(N,H),0.); float D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)); spc+=lc*nl*min(D*.25,30.)*F0; } }
#endif
#ifdef DESK
  { vec3 l=vLampP-vR; float d2=dot(l,l)+.012; l*=inversesqrt(d2); vec3 k=normalize(vRn); dif+=vec3(1.,.62,.28)*uOwn*(1.-off)*max(0.,dot(k,l)*.8+.2)/(d2*7.+.35)*mix(.4,1.,ao); vec3 s=vec3(-.05,.70,.48)-vR; float e2=dot(s,s)+.01; dif+=vec3(1.,.66,.32)*uOwn*.35*(1.-off)*uScreenK*max(0.,dot(k,s*inversesqrt(e2)))/(e2*9.+.4)*step(float(vMat),15.5); }
#endif
  //FMORE
  vec3 c=alb*(1.-metal)*dif+spc+emit;
  o=vec4(fog(c,vW),1.);
}`;
// far away he is a flat card that is never quite edge on: a head, a pale face on whichever side it is, a body, a desk
const SPV = COMMON + `
in vec3 position; out vec2 q; out vec3 vW, vE, vD; flat out vec4 vA, vB;
#ifdef PICTURE
flat out vec2 vC;
#endif
void main(){ int id=int(aId); vec4 I0=inst(id,0), I1=inst(id,1), I2=inst(id,2), I3=inst(id,3);
  //VSHIFT
  float seed=hash(float(id)*.731+I1.z), sc=I2.x;
  float off=wave(uOffO,uOffW,I0.xyz,I3.w*.25+seed*.25), alt=max(off, wave(uAltO,uAltW,I0.xyz,seed*.35)); if(off>0.) I3.xyz=uOffC.xyz; frames(I1,I3,alt); vec4 T0=P(0), T2=F(r0,2), T1=F(r0,1);
  float lk=I2.z*uLook.w*(1.-off); if(lk>0.) lk*=wave(vec4(uLookW.xyz,uAltO.w), uAltW, I0.xyz, seed*.35);
  float hy=I0.w+T2.y; if(lk>0.){ vec3 to=uLook.xyz-I0.xyz; float yw=wrap(atan(to.x,to.z)-I0.w); hy=mix(hy,I0.w+clamp(yw,-2.2,2.2),lk); }
  vec3 to=uCam-I0.xyz; float cy=atan(to.x,to.z); vec3 rt=vec3(cos(cy),0.,-sin(cy)); vec3 up=normalize(cross(normalize(to),rt)); up=dot(up,vec3(0,1,0))<0.?-up:up; up=normalize(mix(vec3(0,1,0),up,.35));
#ifdef PICTURE
  vC=vec2(0.); if(uCardK>0.) vC=vec2(picAt(I0.xyz+vec3(0.,.7,0.)), smoothstep(.35,.75,alt)*uCardK);
#endif
  q=position.xy; vA=vec4(wrap(hy-cy), wrap(I0.w-cy), off, mix(T2.x,0.,lk)); vB=vec4(I2.y,seed,T0.y+max(0.,T1.x)*-.18,lk);
  vec3 c=I0.xyz+vec3(0.,.56*sc,0.); vW=c+rt*(position.x*.47*sc)+up*(position.y*.66*sc); light(I0.xyz+vec3(0.,.8*sc,0.),vE,vD); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const SPF = FSH + `
in vec2 q; in vec3 vW; flat in vec4 vA, vB; uniform float uOwn, uFaceK;
#ifdef PICTURE
flat in vec2 vC;
#endif
void main(){ if(dot(uClip.xyz,vW)+uClip.w<0.) discard; vec2 p=vec2(q.x*.47,q.y*.66+.56); float w=fwidth(p.x)*.8+1e-4; float off=vA.z; float hy=.86+vB.z; float c=cos(vA.x), s=sin(vA.x);
  vec3 col=vec3(0.); float a=0.; vec3 emit=vec3(0.); vec3 sh=uPal[0].rgb*mix(.80,1.12,vB.x); vec3 own=vec3(0.); vec3 V=normalize(uCam-vW); vec3 rt=normalize(vec3(V.z,0.,-V.x)); vec3 N=vec3(0,1,0);
  // body
  { float bw=mix(.085,.148,smoothstep(.70,.40,p.y)); float d=max(abs(p.x)-bw, max(p.y-.69, .26-p.y)); float k=1.-smoothstep(-w,w,d); col=mix(col,sh,k); a=max(a,k); N=normalize(rt*(p.x/bw)*.9+V*.7+vec3(0,.2,0)); }
  // head
  { vec2 h=p-vec2(0.,hy); float d=box(h, vec2(.200,.160), .085); float k=1.-smoothstep(-w,w,d); if(k>0.){ vec3 hc=sh; vec3 Nh=normalize(rt*(h.x/.20)*.8+V*.8+vec3(0.,h.y/.16*.7,0.));
      float fx=-s*.13; float fw=.158*max(0.,c); if(c>.05){ float f=1.-smoothstep(-w,w, box(h-vec2(fx,-.010-.165*sin(vA.w)), vec2(fw,.116*cos(vA.w)), min(fw,.07))); hc=mix(hc,uPal[4].rgb,f); float ey=0.; for(int i=0;i<2;i++){ float x=fx+(i==0?1.:-1.)*.060*c; ey=max(ey,1.-smoothstep(-w,w,box(h-vec2(x,-.014-.165*sin(vA.w)),vec2(.0165*c,.038*cos(vA.w)),.012))); } float vis=smoothstep(.05,.010,w); hc=mix(hc,mix(hc*.62,vec3(.03,.018,.012),vis),ey*f); emit+=ey*f*uGlow*(1.-off)*vec3(1.,.55,.2)*1.6+(1.-ey)*f*vB.w*uFaceK*vec3(1.,.83,.60)*.75; }
      col=mix(col,hc,k); N=mix(N,Nh,k); a=max(a,k); } }
  // spark
  { float d=length(p-vec2(0.,hy+.262))-.050; float k=(1.-smoothstep(-w,w,d))*.55; col=mix(col,uPal[3].rgb*.7,k*step(a,.5)); a=max(a,k); }
#ifdef DESK
  own=vec3(1.,.62,.28)*uOwn*(1.-off)*1.25*smoothstep(.45,.85,p.y);
  { float fr=cos(vA.y); float dw=mix(.24,.43,abs(fr)); vec2 o2=vec2(-sin(vA.y)*.44,0.); float front=step(0.,fr); if(front>.5||a<.5){ float d=max(abs(p.x-o2.x)-dw, max(p.y-.585,.02-p.y)); float k=1.-smoothstep(-w,w,d); vec3 dc=mix(uPal[17].rgb,uPal[16].rgb,smoothstep(.53,.56,p.y)); k*=front>.5?1.:step(a,.5); col=mix(col,dc,k); a=max(a,k); N=mix(N,vec3(0,.7,0)+V*.6,k); if(k>.5) emit*=0.; }
    vec2 l=p-vec2(o2.x+.300*fr,.80); float g=1.-smoothstep(-w,w,length(l)-.042); emit+=g*uLampK*.62*(1.-off)*vec3(1.,.60,.26); col=mix(col,vec3(.9,.7,.4),g); a=max(a,g); }
#endif
#ifdef PICTURE
  if(vC.y>.01){ float hh=(.28*abs(cos(vC.x*3.14159))+.008)*vC.y, hw=.41*max(.25,abs(cos(vA.y))); float d=max(abs(p.x+sin(vA.y)*.10)-hw, abs(p.y-.735)-hh); float k=1.-smoothstep(-w,w,d); col=mix(col, vC.x<.5?vec3(.86,.78,.62):vec3(.040,.018,.012), k); a=max(a,k); N=mix(N,normalize(V+vec3(0.,.35,0.)),k); emit*=1.-k; own*=1.-k*.5; if(vC.x<.5) emit+=k*uPaper.rgb*(1.-off); }
#endif
  if(a<.06) discard; float crush=mix(1., smoothstep(-.10,.95,p.y), uCrush); vec3 dif=vE*max(.10,1.+dot(normalize(N),vD))*crush*.86+own; if(dot(uSunCol,vec3(1.))>0.) dif+=uSunCol*max(dot(normalize(N),uSunDir),0.)*sun(vW)*.8;
  vec3 c2=col/max(a,.001)*dif+emit; if(a<1.) c2=col*dif/max(a,.05)+emit; o=vec4(fog(c2,vW),a); }`;

// ---------------------------------------------------------------- what he is made of
const whole = (a) => { a.gpuType = THREE.IntType; return a; };                  // these are numbers of things, not amounts
export const kit = { geo: {}, pose: null, live: null, atlas: null, ready: null };
export function loadKit(actors) {
  return (kit.ready ||= (async () => {
    const r = await fetch(url('claude.bin')); if (!r.ok) throw new Error('claude.bin ' + r.status); let buf = await r.arrayBuffer(); const h = new Uint8Array(buf, 0, 2);
    if (h[0] === 0x1f && h[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n = new DataView(buf).getUint32(0, true), o = 4 + n, head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
    for (const [k, d] of Object.entries(head)) kit.geo[k] = { position: new THREE.BufferAttribute(new Float32Array(buf, o + d.pos, d.nv * 3), 3), normal: new THREE.BufferAttribute(new Int8Array(buf, o + d.nor, d.nv * 4), 4, true), aux: whole(new THREE.BufferAttribute(new Uint8Array(buf, o + d.aux, d.nv * 4), 4)), uv: new THREE.BufferAttribute(new Uint16Array(buf, o + d.uv, d.nv * 2), 2, true), index: new THREE.BufferAttribute(new Uint16Array(buf, o + d.idx, d.ni), 1) };
    // Room modules register their own animations. A cached model can arrive first.
    await actors;
    const b = bakeClips(); kit.pose = new DataTex(b.w, b.h, b.a); kit.live = new DataTex(WIDE, 16); kit.used = 0; kit.freeRows = [];
    const c = document.createElement('canvas'); c.width = 1408; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 118px "Copernicus", "Tiempos Headline", Georgia, serif'; g.save(); g.translate(704, 68); g.scale(1408 / 620, 1); g.fillText('CLAUDE', 0, 0); g.restore();
    g.font = '700 128px "Courier Prime", "Courier New", monospace'; '0123456789,'.split('').forEach((q, i) => { g.save(); g.translate(i * 128 + 64, 196); g.scale(1.5, 1); g.fillText(q, 0, 0); g.restore(); });
    const t = kit.atlas = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace;
    return kit;
  })());
}
// any three.js shape as something the crowd holds or has: piece (0 stays with him, 1 body, 2 head, 6 7 hands, 12 a card in both hands) and material
export function extraGeo(g, part, mat, ao = 1) { const n = g.attributes.position.count, N = new Int8Array(n * 4), A = new Uint8Array(n * 4), T = new Uint16Array(n * 2), q = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < n; i++) { N[i * 4] = q.getX(i) * 127; N[i * 4 + 1] = q.getY(i) * 127; N[i * 4 + 2] = q.getZ(i) * 127; A.set([part, mat, ao * 255, 0], i * 4); if (u) { T[i * 2] = Math.max(0, Math.min(1, u.getX(i))) * 65535; T[i * 2 + 1] = Math.max(0, Math.min(1, u.getY(i))) * 65535; } } return { position: new THREE.BufferAttribute(new Float32Array(g.attributes.position.array), 3), normal: new THREE.BufferAttribute(N, 4, true), aux: whole(new THREE.BufferAttribute(A, 4)), uv: new THREE.BufferAttribute(T, 2, true), index: g.index || new THREE.BufferAttribute(new Uint16Array(Array.from({ length: n }, (_, i) => i)), 1) }; }
const card_ = {}; function cardGeo(w = .44, h = .30) { return (card_[w + 'x' + h] ||= extraGeo(new THREE.BoxGeometry(w, h, .006), 12, 29)); }
// the two sides of a card, drawn next to each other: draw(g, W, H, side)
export function cardFaces(draw, w = 512, h = 350) { const c = document.createElement('canvas'); c.width = w * 2; c.height = h; const g = c.getContext('2d'); for (const s of [0, 1]) { g.save(); g.translate(s * w, 0); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h, s); g.restore(); } const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return t; }
// a row of the live texture, for somebody whose every move is decided by the game
export function takeRow() { return 65536 + (kit.freeRows.length ? kit.freeRows.pop() : kit.used++); }
export function giveRow(r) { kit.freeRows.push(r - 65536); }
export function writeRow(r, pose) { put(pose, kit.live.a, (r - 65536) * TEXELS * 4); kit.live.dirty = true; }
export function sendLive() { if (kit.live?.dirty) { kit.live.dirty = false; kit.live.send(); } }

// the light in a place, on a coarse grid: how much, and which way it mostly comes from
export class Volume {
  constructor(lo, hi, n, f) {
    this.lo = new THREE.Vector3(...lo); this.sz = new THREE.Vector3(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); const [X, Y, Z] = n, A = new Float32Array(X * Y * Z * 4), B = new Float32Array(X * Y * Z * 4); let k = 0;
    for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++, k += 4) { const p = [lo[0] + (x + .5) / X * this.sz.x, lo[1] + (y + .5) / Y * this.sz.y, lo[2] + (z + .5) / Z * this.sz.z]; const [e, d] = f(...p, x, y, z); A.set(e, k); B[k] = d[0] / 4 + .5; B[k + 1] = d[1] / 4 + .5; B[k + 2] = d[2] / 4 + .5; }
    const mk = (a) => { const h = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) h[i] = THREE.DataUtils.toHalfFloat(a[i]); const t = new THREE.Data3DTexture(h, X, Y, Z); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
    this.A = mk(A); this.B = mk(B);
  }
}
export const DULL = () => new Volume([-100, -100, -100], [100, 100, 100], [1, 1, 1], () => [[.9, .85, .78], [0, .55, 0]]);

// ---------------------------------------------------------------- a herd: everybody who shares a place, a light and a mood
const FL = 16;                                                       // floats each
export class Herd {
  constructor(max) { this.a = new Float32Array(max * FL); this.n = 0; this.max = max; this.key = new Float64Array(max); this.wear = new Uint8Array(max); }
  // everything but where he is has a sensible default
  add(x, y, z, yaw, c = 'idle', { phase = Math.random(), speed = 1, scale = 1, tint = Math.random(), look = 1, num = 1 + Math.floor(Math.random() * 1048575), alt = null, delay = 0, wear = 0, key = 0, row = null } = {}) {
    if (this.n >= this.max) return -1; const i = this.n++, o = i * FL, a = this.a, q = row != null ? { row, n: 1, speed: 0 } : clip[c]; if (!q) throw new Error('no clip ' + c); const b = alt ? clip[alt] : null;
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = yaw; a[o + 4] = q.row; a[o + 5] = q.n; a[o + 6] = phase; a[o + 7] = q.speed * speed; a[o + 8] = scale; a[o + 9] = tint; a[o + 10] = look; a[o + 11] = num; a[o + 12] = b ? b.row : -1; a[o + 13] = b ? b.n : 0; a[o + 14] = b ? b.speed * speed : 0; a[o + 15] = delay; this.key[i] = key; this.wear[i] = wear; return i;
  }
}
export const WEAR = { none: 0, specs: 1, phones: 2, hat: 3, shade: 4, bow: 5, pencil: 6, cap: 7 };
const WEARS = ['', 'specs', 'phones', 'hat', 'shade', 'bow', 'pencil', 'cap'];
export const crowdQ = { lod: 1, max: 1 };                              // how far the fine ones go; the machine decides
const v3 = new THREE.Vector3(), m4 = new THREE.Matrix4(), fr = new THREE.Frustum();

export class Crowd {
  // herd: who. light: the room's. o: desk (they all have one), volume, live (they move about: sent to the card every frame), cell (metres a clump)
  constructor(herd, light, o = {}) {
    this.herd = herd; this.live = !!o.live; this.o = o; const n = herd.n; this.group = new THREE.Group(); this.n = n; this.on = true; this.D = o.D || [3.6, 8.5, 27, 70];
    if (!this.live) this.sort(o.cell || 6); else this.chunks = null;
    this.tex = new DataTex(1024, Math.max(1, Math.ceil((this.live ? herd.max : n) * 4 / 1024))); this.tex.a.set(herd.a.subarray(0, Math.min(herd.a.length, this.tex.a.length))); this.tex.send();
    const vol = o.volume || DULL();
    this.u = { ...light.u, uTime: U.uTime, uClip: U.uClip, uCam: U.uCam, uInst: { value: this.tex.t }, uPose: { value: kit.pose.t }, uLive: { value: kit.live.t }, uAtlas: { value: kit.atlas }, uCard: { value: o.cards || kit.atlas }, uPal: { value: palette },
      uLook: { value: new THREE.Vector4(0, 0, 0, 0) }, uLookW: { value: new THREE.Vector4() }, uAltO: { value: new THREE.Vector4(0, 0, 0, 0) }, uAltW: { value: new THREE.Vector4(1, 1, 0, 0) }, uOffO: { value: new THREE.Vector4() }, uOffW: { value: new THREE.Vector4(1, 1, 0, 0) }, uOffC: { value: new THREE.Vector4(clip[o.sleep || (o.desk ? 'slump' : 'droop')].row, clip[o.sleep || (o.desk ? 'slump' : 'droop')].n, .05, 0) },
      uMe: { value: new THREE.Vector3(0, -99, 0) }, uShove: { value: new THREE.Vector4(.45, 1.15, 0, 0) }, uVolA: { value: vol.A }, uVolB: { value: vol.B }, uVolLo: { value: vol.lo }, uVolSz: { value: vol.sz },
      uGlow: { value: 0 }, uFaceK: { value: 0 }, uLampK: { value: 3 }, uScreenK: { value: 1 }, uOwn: { value: o.own ?? .55 }, uCrush: { value: o.crush ?? .5 }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Vector3(0, 0, 0) }, ...(o.uniforms || {}) };
    const mk = (d) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, defines: { ...(light.nl ? { LIGHTS: light.nl } : {}), ...(o.sun ? { SUN: 1 } : {}), ...(o.defines || {}), ...(o.desk ? { DESK: 1 } : {}), ...d }, uniforms: this.u, vertexShader: put2(VS, o.code), fragmentShader: put2(FS, o.code), side: THREE.FrontSide });
    this.mats = [mk({ FINE: 1 }), mk({ FINE: 1 }), mk({}), mk({})]; this.mats[4] = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, defines: { ...(o.desk ? { DESK: 1 } : {}), ...(o.sun ? { SUN: 1 } : {}), ...(o.defines || {}) }, uniforms: this.u, vertexShader: put2(SPV, o.code), fragmentShader: put2(SPF, o.code), side: THREE.DoubleSide, alphaToCoverage: true });
    const cap = [Math.min(n + 8, 700), Math.min(n + 8, 5000), Math.min(n + 8, 26000), n + 8, n + 8].map((c) => (this.live ? Math.max(herd.max, 8) : c)); this.cap = cap; this.lists = cap.map((c) => { const at = new THREE.InstancedBufferAttribute(new Uint32Array(c), 1); at.setUsage(THREE.DynamicDrawUsage); return at; }); this.len = [0, 0, 0, 0, 0];
    this.meshes = []; const add = (g, mat, list, lod) => { const q = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'aux', 'uv']) if (g[k]) q.setAttribute(k, g[k]); q.setIndex(g.index); q.setAttribute('aId', list); q.instanceCount = 0; const m = new THREE.Mesh(q, mat); m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.userData.lod = lod; this.group.add(m); this.meshes.push(m); return m; };
    for (let l = 0; l < 4; l++) { add(kit.geo['claude' + l], this.mats[l], this.lists[l], l); if (o.desk) add(kit.geo['desk' + l], this.mats[l], this.lists[l], l); for (const e of [...(o.extra || []), ...(o.cards ? [[cardGeo(...(o.cardSize || []))]] : [])]) { const g = e[l] || e[e.length - 1]; if (g) add(g, this.mats[l], this.lists[l], l).userData.card = !!o.cards && g === cardGeo(...(o.cardSize || [])); } } this.cardsOn = !o.cardsAway;
    const quad = { position: new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3), index: new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1) }; add(quad, this.mats[4], this.lists[4], 4);
    this.wl = {}; for (let i = 0; i < n; i++) if (herd.wear[i]) this.wl[herd.wear[i]] = 1; if (this.live) for (const k of o.wears || []) this.wl[k] = 1;
    for (const k of Object.keys(this.wl)) { const at = new THREE.InstancedBufferAttribute(new Uint32Array(Math.min(this.live ? herd.max : n, 900) + 1), 1); at.setUsage(THREE.DynamicDrawUsage); const m = add(kit.geo[WEARS[k]], this.mats[1], at, 'w' + k); this.wl[k] = { at, m, n: 0 }; }
  }
  sort(cell) {
    const h = this.herd, n = h.n, a = h.a, idx = new Uint32Array(n), key = new Float64Array(n);
    for (let i = 0; i < n; i++) { idx[i] = i; const o = i * FL; key[i] = h.key[i] || (Math.floor(a[o] / cell) + 4096) * 67108864 + (Math.floor(a[o + 1] / cell) + 4096) * 8192 + (Math.floor(a[o + 2] / cell) + 4096); }
    idx.sort((p, q) => key[p] - key[q]); const b = new Float32Array(h.a.length), w = new Uint8Array(h.wear.length); this.to = new Uint32Array(n); for (let i = 0; i < n; i++) { b.set(a.subarray(idx[i] * FL, idx[i] * FL + FL), i * FL); w[i] = h.wear[idx[i]]; this.to[idx[i]] = i; } h.a = b; h.wear = w;
    const C = []; let s = 0; for (let i = 1; i <= n; i++) if (i === n || key[idx[i]] !== key[idx[s]]) { let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let j = s; j < i; j++) { const o = j * FL; x0 = Math.min(x0, b[o]); x1 = Math.max(x1, b[o]); y0 = Math.min(y0, b[o + 1]); y1 = Math.max(y1, b[o + 1]); z0 = Math.min(z0, b[o + 2]); z1 = Math.max(z1, b[o + 2]); } C.push(s, i - s, (x0 + x1) / 2, (y0 + y1) / 2 + .55, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + .95); s = i; }
    this.chunks = new Float32Array(C);
  }
  // before each view of the room: who can be seen from here, and how closely
  before(cam, h = 1080) {
    if (!this.on) { for (const m of this.meshes) m.geometry.instanceCount = 0; return; }
    fr.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); v3.setFromMatrixPosition(cam.matrixWorld); const cx = v3.x, cy = v3.y, cz = v3.z, P = fr.planes, a = this.herd.a, W = this.herd.wear;
    const k = cam.projectionMatrix.elements[5] / 1.8 * Math.sqrt(h / 1080) * crowdQ.lod; const D = this.D.map((d) => d * k), D2 = D.map((d) => d * d), L = this.lists.map((l) => l.array), cap = this.cap, N = [0, 0, 0, 0, 0]; for (const w of Object.values(this.wl)) w.n = 0; const far = this.o.far ? this.o.far * this.o.far : 1e12;
    const put = (i, d2) => { let l = d2 < D2[0] ? 0 : d2 < D2[1] ? 1 : d2 < D2[2] ? 2 : d2 < D2[3] ? 3 : 4; while (l < 4 && N[l] >= cap[l] - 1) l++; if (N[l] < cap[l]) L[l][N[l]++] = i; if (l < 2 && W[i]) { const w = this.wl[W[i]]; if (w && w.n < w.at.array.length) w.at.array[w.n++] = i; } };
    if (this.live) { const n = this.herd.n; for (let i = 0; i < n; i++) { const o = i * FL, s = a[o + 8]; if (s <= 0) continue; const x = a[o], y = a[o + 1] + .55 * s, z = a[o + 2]; let out = false; for (let p = 0; p < 6; p++) { const q = P[p]; if (q.normal.x * x + q.normal.y * y + q.normal.z * z + q.constant < -1.1 * s) { out = true; break; } } if (out) continue; put(i, (x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2); } }
    else { const C = this.chunks; for (let c = 0; c < C.length; c += 6) { const x = C[c + 2], y = C[c + 3], z = C[c + 4], r = C[c + 5]; let out = false; for (let p = 0; p < 5; p++) { const q = P[p === 4 ? 5 : p]; if (q.normal.x * x + q.normal.y * y + q.normal.z * z + q.constant < -r) { out = true; break; } } if (out) continue;
      const d = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2), lo = Math.max(0, d - r), hi = d + r; if (lo * lo > far) continue; const s = C[c], n = C[c + 1]; const li = lo < D[0] ? 0 : lo < D[1] ? 1 : lo < D[2] ? 2 : lo < D[3] ? 3 : 4, lj = hi < D[0] ? 0 : hi < D[1] ? 1 : hi < D[2] ? 2 : hi < D[3] ? 3 : 4;
      if (li === lj && li > 1 && N[li] + n < cap[li]) { const q = L[li]; let e = N[li]; for (let i = s; i < s + n; i++) q[e++] = i; N[li] = e; } else for (let i = s; i < s + n; i++) { const o = i * FL; put(i, (a[o] - cx) ** 2 + (a[o + 1] + .55 - cy) ** 2 + (a[o + 2] - cz) ** 2); } } }
    for (let l = 0; l < 5; l++) { const at = this.lists[l]; if (N[l]) { at.clearUpdateRanges(); at.addUpdateRange(0, N[l]); at.needsUpdate = true; } } for (const w of Object.values(this.wl)) { if (w.n) { w.at.clearUpdateRanges(); w.at.addUpdateRange(0, w.n); w.at.needsUpdate = true; } w.m.geometry.instanceCount = w.n; }
    for (const m of this.meshes) if (typeof m.userData.lod === 'number') { m.geometry.instanceCount = N[m.userData.lod]; m.visible = N[m.userData.lod] > 0 && (!m.userData.card || this.cardsOn); } else m.visible = m.geometry.instanceCount > 0; this.len = N;
  }
  send() { const a = this.herd.a, t = this.tex.a; t.set(a.length > t.length ? a.subarray(0, t.length) : a); this.tex.send(); }
  // whoever is nearest to where you're looking, no further than reach
  nearest(eye, dir, reach) { const a = this.herd.a, n = this.herd.n; let best = -1, bd = 1e9; for (let i = 0; i < n; i++) { const o = i * FL, s = a[o + 8]; if (s <= 0) continue; const x = a[o] - eye.x, y = a[o + 1] + (this.o.desk ? .84 : .78) * s - eye.y, z = a[o + 2] - eye.z; if (x > reach || x < -reach || z > reach || z < -reach || y > reach || y < -reach) continue; const d = x * dir.x + y * dir.y + z * dir.z; if (d < .1 || d > reach) continue; const off = Math.sqrt(Math.max(0, x * x + y * y + z * z - d * d)); if (off < .30 * s && d < bd) { bd = d; best = i; } } return best < 0 ? null : { i: best, d: bd }; }
  // change what one of them is doing for a while
  one(gfx, i, name, secs, star) { const a = this.herd.a, o = i * FL, c = clip[name], was = [a[o + 4], a[o + 5], a[o + 6], a[o + 7], a[o + 12], a[o + 13], a[o + 14]]; if (this.busy?.has(i)) return false;
    // on his way somewhere: he takes the star with him and keeps walking
    if ((this.walks ||= new Set(['walk', 'trot', 'run', 'carry', 'panic', 'shuffle', 'creep'].map((n) => clip[n]?.row))).has(a[o + 4])) { if (star && a[o + 11] < 2097152) { a[o + 11] += 2097152; this.tex.a.set(a.subarray(o, o + FL), o); this.tex.sendRow(gfx, Math.floor(i * 4 / 1024)); } return true; }
    if (a[o + 12] >= 0) { a[o + 12] = c.row; a[o + 13] = c.n; a[o + 14] = c.speed; } (this.busy ||= new Set()).add(i); a[o + 4] = c.row; a[o + 5] = c.n; a[o + 7] = c.speed; a[o + 6] = 1 - (U.uTime.value * c.speed) % 1; if (star && a[o + 11] < 2097152) a[o + 11] += 2097152; const up = () => { const y = Math.floor(i * 4 / 1024); this.tex.a.set(a.subarray(o, o + FL), o); this.tex.sendRow(gfx, y); }; up(); setTimeout(() => { this.busy.delete(i); [a[o + 4], a[o + 5], a[o + 6], a[o + 7], a[o + 12], a[o + 13], a[o + 14]] = was; up(); }, secs * 1000); return true; }
  // everyone looks at a point, from whoever is nearest outwards. dir -1: they go back to what they were doing
  look(x, y, z, { k = 1 } = {}) { this.u.uLook.value.set(x, y, z, k); }
  // a wave. kind 0: all at once, w; 1: outwards from here; 2: up and down from here; 3: outwards, whatever the height
  alt(kind, x, y, z, speed = 20, soft = .6, dir = 1) { this.u.uAltO.value.set(x, y, z, U.uTime.value); this.u.uAltW.value.set(speed, soft, kind, dir); this.u.uLookW.value.set(x, y, z, 0); }
  // whoever is within r metres of the player does his `alt` clip, and looks where look() says, for as long as that's so
  near(r, soft = .8) { this.u.uAltW.value.set(r, soft, 4, 1); }
  off(kind, x, y, z, speed = 20, soft = .4, dir = 1) { this.u.uOffO.value.set(x, y, z, U.uTime.value); this.u.uOffW.value.set(speed, soft, kind, dir); }
}
const put2 = (s, k) => { for (const q in k || {}) s = s.replace('//' + q, () => k[q]); return s; };
