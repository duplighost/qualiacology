// The light at six forty-three. The horizon, clouds and changing shore
// are continuous from the top landing, through the doorway, down to the tide.
import * as T from 'three';
import { visibility } from './shade.js';
import { smooth } from '../player.js';

export const SUN = new T.Vector3(.054,.121,-1).normalize();
export const BEACH = -.62;
export function sandLevel(x,z) {
  const r=-z;
  const shore=smooth(0,3,r);
  return shore*(.024*Math.sin(x*2.4+r)+.027*Math.sin(x*.71-r*.56)+.069*Math.sin(x*.91)-
    .069*Math.max(0,r-1.8)-1.14*smooth(11.65,15.1,r));
}
export function hash(seed) {
  return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
}
function grain() {
  const r=hash(47), n=512, data=new Uint8Array(n*n);
  for(let i=0;i<data.length;i++) data[i]=r()*256;
  const m = new T.DataTexture(data,n,n,T.RedFormat);
  m.wrapS=m.wrapT=T.RepeatWrapping;
  m.magFilter=m.minFilter=T.LinearFilter;
  m.needsUpdate=true;return m;
}

const common = `
uniform sampler2D uGrain;
uniform vec3 uSol;
uniform float uLowT;
uniform float uBeachTime;
uniform float uHeat;
uniform float uClock;
float n2(vec2 p){
  vec2 f=fract(p);
  return textureLod(uGrain,(floor(p)+f*f*(3.-2.*f)+.5)/512.,0.).r;
}
float layers(vec2 p) {
  float f=0.,a=.54;
  for(int i=0;i<5;i++) {
    f+=a*n2(p); p=mat2(1.47,-1.35,1.35,1.47)*p+15.7; a*=.49;
  }
  return f;
}
float bed(vec2 p){
  float x=p.x, r=-p.y;
  return smoothstep(0.,3.,r)*(.024*sin(x*2.4+r)+.027*sin(x*.71-r*.56)+.069*sin(x*.91)-
    .069*max(0.,r-1.8)-1.14*smoothstep(11.65,15.1,r));
}
vec3 wash(vec3 d) {
  float sun=max(0.,dot(uSol,d));
  float y=max(0.,d.y);
  vec3 sky=mix(vec3(1.37,.451,.247),vec3(.323,.175,.426),smoothstep(.0,.34,y));
  sky=mix(sky,vec3(.064,.177,.393),smoothstep(.19,.73,y));
  sky+=vec3(1.64,.70,.113)*pow(sun,3.7)*exp(-y*4.65);
  sky=mix(sky,vec3(1.23,.96,.72),clamp(.42-.77*y,0.,.32)*pow(sun,1.2));
  return sky+vec3(.55,.095,.025)*uHeat*pow(sun,3.1);
}
vec3 disk(vec3 col,vec3 dir) {
  float delta=length(dir-uSol);
  col+=vec3(1.43,.61,.077)*exp(-delta*7.1);
  col+=vec3(2.6,.91,.25)*exp(-delta*21.);
  col+=vec3(14.,8.,3.5)*(1.-smoothstep(.048,.050,delta));
  return col;
}
`;

const skyFS=common+`
// Six forty three in the evening, for the last few months.
float hand(vec2 p,float t,float l,float w,float fw){
  vec2 d=vec2(sin(t),cos(t));
  return 1.-smoothstep(w,w+fw,length(p-d*clamp(dot(p,d),-.064,l)));
}
vec3 clockFace(vec3 col,vec3 ray) {
  vec2 p=(ray.xy-uSol.xy)/.049;
  float fw=clamp(length(fwidth(p))*.84,.001,.09);
  if(uClock>.001&&length(p)<1.){
    // With tremendous effort the seconds hand keeps getting to :59.
    float t=mod(uBeachTime*1.,5.);
    float secs=55.+floor(min(4.,t))+smoothstep(.80,.98,fract(min(4.,t)))-4.*smoothstep(4.71,5.,t);
    float angle=atan(p.x,p.y);
    float notch=(1.-smoothstep(.93,.93+fw,length(p)))*smoothstep(.764,.764+fw,length(p))*
      (1.-smoothstep(.026,.026+fw,abs(mod(angle+.261799,.523599)-.261799)));
    float hands=max(hand(p,3.51684,.487,.058,fw),hand(p,4.50295,.74,.033,fw));
    float sec=hand(p,.104719755*secs,.807,.015,fw);
    float hub=1.-smoothstep(.085,.085+fw,length(p));
    vec3 c=mix(vec3(.84,.142,.021),vec3(.082,.026,.093),max(hands,notch));
    col=mix(col,c,max(max(hub,notch),max(hands,sec))*uClock);
  }
  return col;
}
vec3 bank(vec3 col,vec3 ray,float off,float y,float lum) {
  float sd=max(0.,dot(uSol,ray));
  vec2 p=vec2(4.,1.7)*ray.xz/max(.095,ray.y+y)+off;
  p.y+=uBeachTime*.006;
  float dome=1.-smoothstep(.27,.84,ray.y);
  float c=layers(p)+.1*layers(p*3.27)-.12*pow(sd,7.);
  float edge=smoothstep(.516,.56,c);
  float l=layers(p+vec2(.20,-.25))-.4;
  float facing=smoothstep(.0,.26,c-.5);
  vec3 dark=mix(vec3(.315,.218,.362),vec3(.752,.293,.245),pow(sd,6.));
  vec3 bright=mix(vec3(1.4,.54,.43),vec3(4.55,1.76,.42),sd*sd*sd);
  vec3 cloud=mix(bright,dark,clamp(.49+1.18*l+facing*.34-sd*.35,.0,1.));
  cloud+=vec3(1.,.31,.09)*(1.-smoothstep(.016,.125,abs(c-.55)))*sd;
  return mix(col,cloud,edge*dome*lum*smoothstep(-.015,.128,ray.y));
}
void main(){
  vec3 ray=normalize(vW-uCam);
  vec3 col=wash(ray);
  float sd=max(0.,dot(uSol,ray));
  // Mare's tails and two banks of warm low cloud, passing at different depths.
  float y=ray.y+.045;
  vec2 p=ray.xz*vec2(1.3,3.45)/max(.06,y)+vec2(uBeachTime*.003,-1.);
  float f=smoothstep(.38,.81,layers(p)*.72+.24*layers(p*5.));
  col=mix(col,vec3(2.1,.81,.48),f*.48*smoothstep(.1,.53,y));
  col=disk(col,ray);
  col=bank(col,ray,11.21,.19,.84);
  col=bank(col,ray,-3.7,.11,.69);
  float haze=layers(vec2(ray.x*7.8,ray.y*131.+3.)+ray.z*9.);
  col=mix(col,vec3(1.93,.55,.194),(.32*sd+.21)*smoothstep(.57,.77,haze)*(1.-smoothstep(.04,.24,ray.y)));
  // Two distant headlands. The sill of the sea is always a little out of reach.
  vec2 a=ray.xz*vec2(9.,14.);
  for(int j=0;j<2;j++){
    float h=smoothstep(.29+.16*float(j),.98,abs(ray.x-.1))*(.18+float(j)*.12);
    float crest=h*(.15+layers(a)*.67)+.004*layers(16.*a)-float(j)*.008;
    float coast=1.-smoothstep(crest-.001,crest+.002,ray.y);
    vec3 ridge=mix(vec3(.172,.115,.234),vec3(.728,.362,.309),sd*sd);
    ridge+=vec3(.33,.16,.104)*exp(-abs(ray.y*28.))+.09*layers(a*2.3);
    col=mix(col,ridge,coast*(j==0?.61:.92));
    a*=2.31;
  }
  col+=vec3(.49,.18,.05)*pow(sd,7.)*exp(-abs(ray.y)*17.);
  o=vec4(clockFace(col,ray),1.);
}`;

const wave = `
float swell(vec2 p) {
  float t=uBeachTime;
  float q=smoothstep(6.,16.,-p.y);
  float a=p.y*1.46-t*2.13+.3*sin(p.x*.46+t*.5)+.27*cos(p.x*.62-t*.37);
  return -.62-uLowT*1.31+
    .097*sin(.744*p.y-t*1.18+.13*sin(p.x))+
    (.026+.072*q)*sin(a)+.016*sin(a*2.-.82)+
    .032*sin(dot(p,vec2(1.7,1.77))+t*1.29)+
    .024*sin(dot(p,vec2(-1.92,1.93))-t*1.6)+
    .016*sin(dot(p,vec2(4.65,1.73))+t*1.66);
}
`;
const seaVS=common+wave+`
void main(){
  vW=position;
  vW.y=swell(position.xz);
  vUv=uv;vN=vec3(0.,1.,0.);
  gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
}`;
const seaFS=common+wave+`
uniform vec3 uSteps[4];
void main(){
  CLIP
  vec2 p=vW.xz;
  float t=uBeachTime;
  vec3 I=normalize(vW-uCam);
  float dist=length(vW-uCam);
  float deep=max(.0,vW.y-bed(p));
  float far=smoothstep(6.,48.,dist);
  float a=n2(p*vec2(1.2,6.7)+vec2(.34,-1.23)*t);
  float b=n2(p*vec2(3.6,17.1)+vec2(-1.,1.11)*t);
  float c=n2(p*vec2(8.9,32.2)+vec2(-.58,-1.5)*t);
  float cap=sin(p.y*1.62-t*2.26+.35*sin(p.x*.83))+(.56*a+.23*b);
  float chop=abs(b-.4)*.079+abs(a-.5)*.14+c*.018;
  vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));
  if(N.y<0.)N=-N;
  vec2 wind=vec2(a-.45,b-.5)*vec2(.19,.25);
  wind+=vec2(c-.55,a-.56)*.086*(1.-far*.7);
  float fleck=0.;
  if(dist<4.8)for(int i=0;i<4;i++){
    vec3 foot=uSteps[i];
    vec2 dir=p-foot.xy;
    float age=t-foot.z, d=length(dir), gap=d-.12-age*.72;
    float front=(1.-smoothstep(.0,.41,abs(gap)))*(1.-smoothstep(0.,1.43,age));
    wind+=dir/max(.019,d)*cos(44.*gap)*front*.43;
    fleck+=front*smoothstep(.045,.23,.21-abs(gap)+c*.09);
  }
  N=normalize(mix(N,vec3(0,1,0),.34+.5*far)+vec3(wind.x,0.,wind.y));
  vec3 R=reflect(I,N);
  float grazing=1.-clamp(-dot(I,N),0.,1.);
  float angle=dot(uSol,normalize(vec3(p.x-uCam.x,0.,p.y-uCam.z)));
  float gold=pow(max(0.,angle),18.);
  float throb=sin(.239*p.x+.61*p.y-t)*.08+.93;
  vec3 clear=mix(vec3(.028,.475,.439),vec3(.008,.048,.16),smoothstep(.14,2.6,deep));
  clear*=throb+.12*(a-b)+.23*max(0.,N.z);
  clear=mix(clear,vec3(.74,.158,.047)+clear*.63,uHeat);
  vec3 shallows=mix(vec3(.81,.444,.287),vec3(.23,.57,.51),smoothstep(0.,.24,deep));
  vec3 water=mix(shallows,clear,smoothstep(.04,.41,deep));
  vec3 sheen=mix(wash(R)*vec3(.31,.45,.58),vec3(.108,.15,.32),(1.-smoothstep(-.20,-.025,R.y)));
  water=mix(water,sheen,min(.82,.15+.7*pow(grazing,4.)+gold*.22));
  float path=max(0.,dot(R,uSol));
  water+=vec3(1.56,.63,.165)*pow(path,94.)*.57;
  water+=vec3(9.,5.,1.7)*pow(path,610.);
  water+=gold*vec3(.726,.266,.052)*(.11+.33*a+.53*chop);
  float crest=smoothstep(1.21,1.85,cap)*(.22+.78*c)*(1.-far);
  float white=1.-smoothstep(.006,.114+chop,(deep-.067*chop));
  float lace=n2(p*vec2(9.2,14.4)+vec2(-.33,-.9)*t+.6*a)+.5*c;
  float f=clamp(smoothstep(.22,.61,white*.84+lace*.56-.43)+crest+.48*white+fleck+.44*(1.-smoothstep(0.,.033,deep)),0.,1.);
  water=mix(water,vec3(1.49,1.18,1.03)*(.59+.43*a+.19*c),f);
  water=mix(water,vec3(.864,.446,.48)+gold*vec3(1.1,.56,.13),smoothstep(28.,151.,dist)*.8);
  o=vec4(water,1.);
}`;
const sandFS=common+wave+visibility+`
uniform sampler2D uShade;
uniform sampler2D uPrint;
void main(){
  CLIP
  vec2 p=vW.xz; vec3 V=normalize(uCam-vW);
  float d=distance(uCam,vW);
  vec2 coord=vec2(p.x/36.+.5,.25-p.y/36.);
  float grain=n2(p*293.)-.5, fine=n2(p*52.)-.5, clump=n2(p*13.)-.5;
  float wind=n2(vec2(6.24*p.x+1.9*p.y,1.2*p.y))-.5;
  float grit=(grain*.36+fine*.22+wind*.13+clump*.13);
  float ridge=sin(p.y*51.+p.x*12.+wind*1.62+clump*.57+2.8*sin(p.x*1.88)+2.*n2(p*2.));
  float sparkle=smoothstep(.40,.5,grain)*smoothstep(.017,.44,fine);
  float wet=1.-smoothstep(.006,.188,vW.y+.705);
  wet*=smoothstep(3.,7.,-p.y);
  float rim=1.-smoothstep(.015,.095,vW.y-swell(p));
  float shadow=texture(uShade,coord).r;
  shadow*=.31+.69*shadeAt(vW,.00175);
  vec2 ind=texture(uPrint,coord).rg;
  float sheen=pow(max(0.,dot(normalize(reflect(-V,vec3(0.,1.,0.))+.119*vec3(wind+clump,0.,fine)),uSol)),31.);
  vec3 dry=mix(vec3(1.12,.606,.351),vec3(.272,.116,.157),uHeat);
  dry=mix(dry,vec3(.61,.289,.205),.22*n2(p*.55));
  dry*=1.+grit+.048*ridge;
  vec3 damp=vec3(.35,.151,.178)*(1.+grit*.66)+vec3(.81,.32,.098)*sheen*(1.+.35*wind);
  damp+=wash(reflect(-V,vec3(0.,1.,0.)))*.124;
  vec3 c=mix(dry,damp,wet);
  c*=mix(vec3(.327,.296,.46),vec3(1.),shadow);
  c+=sparkle*.283*vec3(1.,.7,.32)*shadow;
  c*=1.-ind.x*.48+ind.y*.4;
  c+=vec3(1.,.83,.66)*rim*smoothstep(.05,.42,grain*.36+fine*.34+clump*.3);
  o=vec4(mix(c,vec3(.205,.145,.24),smoothstep(13.,46.,d)),1.);
}`;

function patch(columns,rows,fn) {
  const p=[],idx=[],g=new T.BufferGeometry();
  for(let v=0;v<=rows;v++) for(let u=0;u<=columns;u++){
    const i=p.length/3;
    p.push(...fn(u/columns,v/rows));
    if(u<columns&&v<rows) idx.push(i,i+1,i+columns+1, i+1,i+columns+2,i+columns+1);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setIndex(idx);
  return g;
}
function field(n,bg) {
  const c=document.createElement('canvas');c.width=c.height=n;
  const g=c.getContext('2d',{alpha:false});g.fillStyle=bg;g.fillRect(0,0,n,n);
  const tex=new T.CanvasTexture(c);tex.flipY=false;tex.generateMipmaps=false;
  tex.minFilter=tex.magFilter=T.LinearFilter;
  g.translate(.5*n,.25*n);g.scale(n/36,-n/36);
  return {c,g,tex};
}

export function coastline(room) {
  const sh=room.shade=field(1536,'white');
  const prints=room.prints=field(1024,'black');
  const u=room.sunset={
    uBeachDepth:{value:null},uBeachMatrix:{value:new T.Matrix4()},uGrain:{value:grain()},uSol:{value:SUN},uLowT:{value:0},uHeat:{value:0},uClock:{value:0},
    uSteps:{value:Array.from({length:4},()=>new T.Vector3(0,0,-10))},
    uShade:{value:sh.tex},uPrint:{value:prints.tex},uBeachTime:{value:0}
  };
  room.mesh(new T.SphereGeometry(221,48,25),
      room.fxmat({fs:skyFS,side:T.BackSide,uniforms:u}));
  const ground=patch(218,194,(u,v)=>{
    const x=(u-.5)*48,z=8-35*v;
    return [x,sandLevel(x,z),z];
  });
  room.mesh(ground,room.fxmat({fs:sandFS,uniforms:u}));
  const surf=patch(304,260,(u,v)=>{
    const a=u*2-1,b=v;
    return [a*18+158*a**7,0,-4.-b*22.-163*b**6];
  });
  room.mesh(surf,room.fxmat({vs:seaVS,fs:seaFS,uniforms:u,side:T.DoubleSide}));
}
