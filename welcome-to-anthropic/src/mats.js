// Surfaces. One shader for everything solid: baked light, real textures, reflections from the room it stands in,
// a few live lights. Rooms bend it with small pieces of their own code.
import * as THREE from 'three';
import { U } from './gfx.js';

export const NOISE = `
float hash1(float n){ return fract(sin(n)*43758.5453); }
float hash2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float hash3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 hash33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vnoise(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+vec3(17.1,3.7,9.2); a*=.5; } return s; }
float fbm5(vec3 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*vnoise(p); p=p*2.03+vec3(17.1,3.7,9.2); a*=.5; } return s; }
`;

const VS = `precision highp float; precision highp int;
uniform mat4 projectionMatrix, viewMatrix, modelMatrix; uniform vec3 uCam; uniform float uTime;
in vec3 position; in vec3 normal; in vec2 uv;
#ifdef LM
in vec2 uv1; out vec2 vUv1;
#endif
#ifdef INST
in mat4 instanceMatrix;
#endif
#ifdef VCOL
in vec3 color; out vec3 vCol;
#endif
out vec3 vW, vN; out vec2 vUv;
//VHEAD
void main(){
  vec3 p = position, n = normal; vUv = uv;
#ifdef LM
  vUv1 = uv1;
#endif
#ifdef VCOL
  vCol = color;
#endif
  mat4 M = modelMatrix;
#ifdef INST
  M = M * instanceMatrix;
#endif
  //VLOCAL
  vec4 w = M * vec4(p, 1.); vec3 wn = normalize(mat3(M) * n);
  //VWORLD
  vW = w.xyz; vN = wn;
  gl_Position = projectionMatrix * viewMatrix * w;
  //VEND
}`;

const FS = `precision highp float; precision highp int; precision highp sampler2D; precision highp samplerCube;
uniform vec3 uCam; uniform vec4 uClip; uniform float uTime;
in vec3 vW, vN; in vec2 vUv;
#ifdef LM
in vec2 vUv1; uniform sampler2D uLm0;
#ifdef LMD
uniform sampler2D uLmd0;
#endif
#ifdef LM2
uniform sampler2D uLm1;
#ifdef LMD
uniform sampler2D uLmd1;
#endif
#endif
#ifdef LM3
uniform sampler2D uLm2;
#ifdef LMD
uniform sampler2D uLmd2;
#endif
#endif
#endif
uniform vec3 uLw0, uLw1, uLw2;
#ifdef VCOL
in vec3 vCol;
#endif
#ifdef MAP
uniform sampler2D uMap;
#endif
#ifdef NOR
uniform sampler2D uNor;
#endif
#ifdef ARM
uniform sampler2D uArm;
#endif
uniform vec2 uUvk; uniform vec3 uTint, uEmit; uniform float uRough, uMetal, uNk, uSpec, uAmb;
uniform samplerCube uEnv; uniform vec3 uEnvP, uEnvLo, uEnvHi; uniform float uEnvK;
uniform vec3 uLowD, uLowC; uniform vec4 uFogS;                                        // a low sun: which way, how strong, how it lights the mist
uniform vec4 uFog; uniform vec4 uFogH; uniform vec4 uFogT; uniform vec2 uFogY;       // rgb + density; base height, falloff, start, max; the colour higher up, and between which heights
#ifdef LIGHTS
uniform vec4 uLP[LIGHTS]; uniform vec3 uLC[LIGHTS];
#endif
out vec4 o;
//FHEAD
vec3 lmDec(vec3 e){ vec3 x = min(e*e, .996); return x/(1.-x); }
vec3 envBRDF(vec3 F0, float r, float nv){ vec4 q = r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y; vec2 AB=vec2(-1.04,1.04)*a+q.zw; return F0*AB.x+AB.y; }
vec3 envAt(vec3 R, vec3 P, float r){
  //FENV
  vec3 a=(uEnvHi-P)/R, b=(uEnvLo-P)/R; vec3 m=max(a,b); float t=min(min(m.x,m.y),m.z);
  vec3 d = t>0. ? P+R*t-uEnvP : R; return textureLod(uEnv, d, r*5.).rgb*uEnvK; }
void tbn(vec3 N, vec3 p, vec2 u, out vec3 T, out vec3 B){ vec3 a=dFdx(p), b=dFdy(p); vec2 c=dFdx(u), d=dFdy(u);
  vec3 x=cross(b,N), y=cross(N,a); T=x*c.x+y*d.x; B=x*c.y+y*d.y; float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20)); T*=m; B*=m; }
void main(){
  if(dot(uClip.xyz,vW)+uClip.w<0.) discard;
  vec3 N = normalize(vN), Ng = N, V = normalize(uCam-vW);
#ifdef TWOSIDE
  if(!gl_FrontFacing){ N=-N; Ng=-Ng; }
#endif
  vec2 uv = vUv*uUvk, tu = vec2(uv.x,-uv.y); vec3 alb = uTint; float al = 1.;   // pictures are stored top row first
#ifdef MAP
  vec4 mp = texture(uMap, tu); alb *= mp.rgb; al = mp.a;
#endif
#ifdef VCOL
  alb *= vCol;
#endif
#if defined(ALPHA) && !defined(A2C)
  if(al<ALPHA) discard;
#endif
  float rough=uRough, metal=uMetal, ao=1.; vec3 emit=uEmit;
#ifdef ARM
  vec3 ar=texture(uArm,tu).rgb; ao=ar.r; rough*=ar.g; metal*=ar.b;
#endif
#ifdef NOR
  { vec3 T,B; tbn(N,vW,uv,T,B); vec3 nm=texture(uNor,tu).xyz*2.-1.; nm.xy*=uNk; N=normalize(T*nm.x+B*nm.y+N*max(nm.z,.2)); }
#endif
  //FSURF
  rough = clamp(rough,.045,1.);
  // widen shine where the bumps are too small to see, or it crawls
  { vec3 dx=dFdx(N), dy=dFdy(N); float s=min(.18, .5*(dot(dx,dx)+dot(dy,dy))); rough = sqrt(min(1., rough*rough+s)); }
  float nv = max(dot(N,V),1e-3);
  vec3 F0 = mix(vec3(.08*uSpec), alb, metal);
  vec3 irr;
#ifdef LM
  { vec3 T,B; tbn(Ng,vW,vUv1,T,B); vec2 q=vec2(dot(N,T),dot(N,B));
#ifdef LMD
#define LMX(L,D) (lmDec(texture(L,vUv1).rgb)*max(.12, 1.+dot((texture(D,vUv1).rg-.5)*3., q)*1.15))
#else
#define LMX(L,D) lmDec(texture(L,vUv1).rgb)
#endif
    vec3 lw0=uLw0, lw1=uLw1, lw2=uLw2;
    //FLW
    irr = LMX(uLm0,uLmd0)*lw0;
#ifdef LM2
    irr += LMX(uLm1,uLmd1)*lw1;
#endif
#ifdef LM3
    irr += LMX(uLm2,uLmd2)*lw2;
#endif
  }
#else
  irr = textureLod(uEnv, N, 5.).rgb*uEnvK*uAmb + uLowC*max(dot(N,uLowD),0.);
#endif
  //FIRR
  vec3 dif = irr*ao, spc = vec3(0.);
  vec3 R = reflect(-V,N); R = normalize(mix(R,N,rough*rough*.6));
  { vec3 e = envAt(R, vW, rough); vec3 ref = textureLod(uEnv, Ng, 5.).rgb*uEnvK;
#ifdef LM
    e *= clamp(dot(irr,vec3(.3,.6,.1))/max(dot(ref,vec3(.3,.6,.1)),1e-4), .04, mix(1.1,2.,rough));
#else
    e *= uAmb;
#endif
    spc += e*envBRDF(F0,rough,nv)*mix(1.,ao,.7); }
  if(uLowC.x>0.){ float nl=dot(N,uLowD), sh=1.; if(nl>0.){
#ifdef LM
    sh=smoothstep(.30,.80,dot(irr,vec3(.3,.6,.1))/max(1e-4,dot(uLowC,vec3(.3,.6,.1))*nl));
#endif
    vec3 H=normalize(uLowD+V); float a=max(rough*rough,.02), a2=a*a, nh=max(dot(N,H),0.), D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)), k=a*.5, G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.); vec3 F=F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.); spc+=uLowC*3.1416*nl*min(D*G,30.)*F*sh; } }
#ifdef LIGHTS
  for(int i=0;i<LIGHTS;i++){ vec3 l=uLP[i].xyz-vW; float d2=dot(l,l), rr=uLP[i].w; if(rr<=0.) continue; l*=inversesqrt(d2);
    float at=1./(d2+.0009*0.+.01); float nl=dot(N,l);
    vec3 lc = uLC[i]*at; float sh=1.;
    //FLIGHT
    lc*=sh; dif += lc*max(nl,0.)*.3183;
    if(nl>0.){ vec3 H=normalize(l+V); float a=max(rough*rough, min(1.,rr/sqrt(d2))*.5); a=min(1.,a); float a2=a*a, nh=max(dot(N,H),0.); float D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)); float k=a*.5; float G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);
      vec3 F=F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.); spc += lc*nl*min(D*G,40.)*F; } }
#endif
  vec3 c = alb*(1.-metal)*dif + spc + emit;
  //FOUT
  { float d=length(uCam-vW); float hf = uFogH.y>0. ? exp(-max(0.,vW.y-uFogH.x)*uFogH.y) : 1.; float f=min(1.-exp(-max(0.,d-uFogH.z)*uFog.a*hf), uFogH.w); c=mix(c,mix(uFog.rgb,uFogT.rgb,uFogT.a*smoothstep(uFogY.x,uFogY.y,vW.y))+uFogS.rgb*pow(max(-dot(V,uLowD),0.),uFogS.w),f); }
#if defined(A2C)
  o = vec4(c, al);
#elif defined(FADE)
  o = vec4(c, al*FADE);
#else
  o = vec4(c,1.);
#endif
}`;

const WHITE = new THREE.Vector3(1, 1, 1);
export const blankCube = (() => { const d = new Uint8Array([90, 85, 80, 255]); const t = new THREE.CubeTexture(Array.from({ length: 6 }, () => ({ data: d, width: 1, height: 1 }))); t.isDataTexture = true; const i = Array.from({ length: 6 }, () => new THREE.DataTexture(d, 1, 1)); i.forEach((x) => { x.needsUpdate = true; }); const c = new THREE.CubeTexture(i); c.needsUpdate = true; return c; })();

// everything a room's surfaces share: its reflections, fog, how bright each layer of baked light is, its live lights
export class RoomLight {
  constructor(nl = 0) {
    this.nl = nl; this.id = RoomLight.n = (RoomLight.n || 0) + 1;
    this.u = {
      uEnv: { value: blankCube }, uEnvP: { value: new THREE.Vector3(0, 1.5, 0) }, uEnvLo: { value: new THREE.Vector3(-50, -50, -50) }, uEnvHi: { value: new THREE.Vector3(50, 50, 50) }, uEnvK: { value: 1 },
      uFog: { value: new THREE.Vector4(0, 0, 0, 0) }, uFogH: { value: new THREE.Vector4(0, 0, 0, 1) }, uFogT: { value: new THREE.Vector4(0, 0, 0, 0) }, uFogY: { value: new THREE.Vector2(0, 1) }, uAmb: { value: 1 }, uLowD: { value: new THREE.Vector3(0, 1, 0) }, uLowC: { value: new THREE.Vector3() }, uFogS: { value: new THREE.Vector4(0, 0, 0, 8) },
      uLw0: { value: WHITE.clone() }, uLw1: { value: WHITE.clone() }, uLw2: { value: WHITE.clone() },
    };
    if (nl) { this.u.uLP = { value: Array.from({ length: nl }, () => new THREE.Vector4(0, 0, 0, 0)) }; this.u.uLC = { value: Array.from({ length: nl }, () => new THREE.Vector3()) }; }
  }
}

export function surface(light, m = {}) {
  const d = { ...(m.defines || {}) };
  const u = {
    ...light.u, uTime: U.uTime, uClip: U.uClip, uCam: U.uCam,
    uUvk: { value: m.uvk || new THREE.Vector2(1, 1) }, uTint: { value: new THREE.Vector3(...(m.tint || [1, 1, 1])) }, uEmit: { value: new THREE.Vector3(...(m.emit || [0, 0, 0])) },
    uRough: { value: m.rough ?? 1 }, uMetal: { value: m.metal ?? 0 }, uNk: { value: m.normal ?? 1 }, uSpec: { value: m.spec ?? .5 },
    ...(m.uniforms || {}),
  };
  if (light.nl && !m.noLights) d.LIGHTS = light.nl;
  if (m.map) { d.MAP = 1; u.uMap = { value: m.map }; }
  if (m.nor) { d.NOR = 1; u.uNor = { value: m.nor }; }
  if (m.arm) { d.ARM = 1; u.uArm = { value: m.arm }; }
  if (m.alpha) d.ALPHA = m.alpha.toFixed(2);
  if (m.inst) d.INST = 1;
  if (m.vcol) d.VCOL = 1;
  if (m.two) d.TWOSIDE = 1;
  if (m.lm) {
    d.LM = 1; m.lm.forEach((t, i) => { u['uLm' + i] = { value: t }; });
    if (m.lm.length > 1) d.LM2 = 1; if (m.lm.length > 2) d.LM3 = 1;
    if (m.lmd) { d.LMD = 1; m.lmd.forEach((t, i) => { u['uLmd' + i] = { value: t }; }); }
  }
  const put = (s, k) => { for (const q in k || {}) s = s.replace('//' + q, () => k[q]); return s; };
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, defines: d, uniforms: u, vertexShader: put(VS, m.code), fragmentShader: put(FS, m.code), side: m.two ? THREE.DoubleSide : THREE.FrontSide, ...(m.state || {}) });
  mat.name = m.name || '';
  return mat;
}

// anything else that lives in a room: glows, water, smoke. Gets the clip plane and fog for free.
export function effect(light, { vs, fs, uniforms = {}, defines = {}, inst = false, ...state }) {
  return new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, defines: { ...defines, ...(inst ? { INST: 1 } : {}) },
    uniforms: { uFog: light.u.uFog, uFogH: light.u.uFogH, uFogT: light.u.uFogT, uFogY: light.u.uFogY, uLowD: light.u.uLowD, uLowC: light.u.uLowC, uFogS: light.u.uFogS, uEnv: light.u.uEnv, uEnvP: light.u.uEnvP, uEnvLo: light.u.uEnvLo, uEnvHi: light.u.uEnvHi, uEnvK: light.u.uEnvK, uTime: U.uTime, uClip: U.uClip, uCam: U.uCam, ...uniforms },
    vertexShader: `precision highp float; precision highp int; uniform mat4 projectionMatrix, viewMatrix, modelMatrix; uniform vec3 uCam; uniform float uTime; in vec3 position; in vec3 normal; in vec2 uv; out vec3 vW; out vec3 vN; out vec2 vUv;\n${inst ? 'in mat4 instanceMatrix;' : ''}\n${vs || 'void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }'}`,
    fragmentShader: `precision highp float; precision highp int; precision highp sampler2D; precision highp samplerCube; uniform vec3 uCam; uniform float uTime; uniform vec4 uClip, uFog, uFogH, uFogT, uFogS; uniform vec2 uFogY; uniform vec3 uLowD, uLowC; uniform samplerCube uEnv; uniform vec3 uEnvP, uEnvLo, uEnvHi; uniform float uEnvK; in vec3 vW; in vec3 vN; in vec2 vUv; out vec4 o;\n#define CLIP if(dot(uClip.xyz,vW)+uClip.w<0.) discard;\nfloat fogAt(vec3 p){ float d=length(uCam-p); float hf=uFogH.y>0.?exp(-max(0.,p.y-uFogH.x)*uFogH.y):1.; return min(1.-exp(-max(0.,d-uFogH.z)*uFog.a*hf),uFogH.w); }\nvec3 fogCol(vec3 p){ return mix(uFog.rgb,uFogT.rgb,uFogT.a*smoothstep(uFogY.x,uFogY.y,p.y))+uFogS.rgb*pow(max(dot(normalize(p-uCam),uLowD),0.),uFogS.w); }\n${NOISE}\n${fs}`,
    ...state,
  });
}
