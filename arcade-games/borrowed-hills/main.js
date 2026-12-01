import * as THREE from 'three';
import { Simulation, COURSE_LENGTH, COURSE_END, TERRAIN_FEATURES, halfWidth, baseHeight, coursePoint, SURFACE_GLSL } from './sim.js';
import { createEnvironment } from './environment.js';
import { createRider } from './characters.js';
import { SoundEngine } from './audio.js';
import { MenuControls } from './menu-controls.js';

const $ = id => document.getElementById(id);
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const lerp = (a,b,t) => a+(b-a)*t;
const damp = (a,b,k,dt) => lerp(a,b,1-Math.exp(-k*dt));
const safeRead = key => {try{return JSON.parse(localStorage.getItem(key));}catch{return null;}};
const safeWrite = (key,value) => {try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
const safeRemove = key => {try{localStorage.removeItem(key);}catch{}};
const touchDevice = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0;
document.body.classList.toggle('touch-device',touchDevice);
const defaults={music:55,effects:75,quality:'auto',reducedMotion:matchMedia('(prefers-reduced-motion:reduce)').matches,hints:true};
const settings={...defaults,...safeRead('bh-settings-v1')};
const chapters=[
  {s:0,kicker:'THE LAST SHIFT',name:'The return belt',line:'Make a little room for momentum.'},
  {s:440,kicker:'PASS IT ON',name:'The basin',line:'Someone else is making the hills.'},
  {s:1010,kicker:'THE WAY BETWEEN',name:'Salt country',line:'A good line can belong to more than one person.'},
  {s:1650,kicker:'OUT PAST THE QUARRY',name:'The red headland',line:'Leave the ground. Keep the rhythm.'},
  {s:2290,kicker:'WATER ON EVERY SIDE',name:'The long crossing',line:'The shore is getting closer.'},
  {s:2830,kicker:'ALMOST HOME',name:'The harbor rise',line:'One last hill.'}
];
let mode='loading',previousMode='playing',settingsReturn='title',muted=false;
let audioStartToken=0;
let renderer,scene,camera,sun,ambient,sky,water,environment,sim,audio;
let roadChunks=[],riderModels=[],contactShadows=[],surfaceUniforms,particles,roadMaterials;
let visualTime=0,accumulator=0,lastFrame=performance.now(),frameCount=0,frameTimes=[],frameWindowSeconds=0,fps=60,renderScale=1;
let hudTime=0,saveTime=0,diagTime=0,chapterIndex=-1,cueUntil=0,revealUntil=0,hintDone=false,finishShown=false;
let cameraSnap=true,orbit=0,orbitTimer=0,dragPointer=null,lastDragX=0;
let flashUntil=0,qualityLevel='balanced';
const QUALITY_ORDER=['high','balanced','low','minimal','emergency'];
const QUALITY_PROFILES={
  high:{ratio:1.65,pixels:Infinity,shadows:true,shadowSize:2048,lod:0,cpuRoad:false,detail:1,roadAhead:1180,roadBehind:260,envAhead:1300,envBehind:650,fogNear:250,fogFar:1300,simpleMaterials:false,foliage:true},
  balanced:{ratio:1.25,pixels:1800000,shadows:true,shadowSize:1024,lod:0,cpuRoad:false,detail:1,roadAhead:940,roadBehind:220,envAhead:1050,envBehind:450,fogNear:220,fogFar:940,simpleMaterials:false,foliage:true},
  low:{ratio:.72,pixels:550000,shadows:false,shadowSize:512,lod:1,cpuRoad:false,detail:.35,roadAhead:650,roadBehind:180,envAhead:750,envBehind:300,fogNear:160,fogFar:570,simpleMaterials:true,foliage:true},
  minimal:{ratio:.50,pixels:240000,shadows:false,shadowSize:512,lod:1,cpuRoad:true,detail:0,roadAhead:450,roadBehind:120,envAhead:500,envBehind:220,fogNear:110,fogFar:370,simpleMaterials:true,foliage:false},
  emergency:{ratio:.35,pixels:125000,shadows:false,shadowSize:512,lod:2,cpuRoad:true,detail:0,roadAhead:330,roadBehind:100,envAhead:360,envBehind:140,fogNear:75,fogFar:270,simpleMaterials:true,foliage:false},
};
let renderBudget=QUALITY_PROFILES.balanced,cpuRoadLastTime=-1,cpuRoadDirty=true;
const renderDetail={value:1};
const performanceState={renderer:'unavailable',software:false,reason:'initial',windowSeconds:0,windowFrames:0,goodSeconds:0,lastChange:0,changes:[],cpuRoadMs:0,cpuRoadVertices:0,updateMs:0,renderSubmitMs:0};
const camPos=new THREE.Vector3(),camTarget=new THREE.Vector3(),desiredPos=new THREE.Vector3(),desiredTarget=new THREE.Vector3();
const vTemp=new THREE.Vector3(),normal=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),qTilt=new THREE.Quaternion(),qYaw=new THREE.Quaternion();
const errors=[];
const keys=new Set();
const acknowledgements=new Map();
const menus=new MenuControls();
const touch={forward:0,steer:0,charging:false,tuck:false,pointer:null,startX:0,startY:0,pump:null,tuckPointer:null};
const input={forward:0,steer:0,charging:false,tuck:false};
const diagnostics={version:'0.1.0',ready:false,mode,errors,frame:0,fps:0};
window.addEventListener('error',e=>{errors.push(String(e.message).slice(0,400));if(errors.length>16)errors.shift();});
window.addEventListener('unhandledrejection',e=>{errors.push(String(e.reason?.message||e.reason).slice(0,400));});

function color(hex){return new THREE.Color(hex);}
function makeUniforms(){
  const v4=n=>Array.from({length:n},()=>new THREE.Vector4());
  return {bhTime:{value:0},bhWaveCount:{value:0},bhWaveA:{value:v4(48)},bhWaveB:{value:v4(48)},bhLoads:{value:v4(4)},bhLoadMotion:{value:v4(4)},bhReboundCount:{value:0},bhRebounds:{value:v4(16)},bhReboundMotion:{value:v4(16)}};
}
function fillVectors(target,values){
  if(!values)return;
  const flat=typeof values[0]==='number';
  for(let i=0;i<target.length;i++){
    const a=flat?values.subarray?values.subarray(i*4,i*4+4):values.slice(i*4,i*4+4):values[i];
    if(a&&a.length>=4)target[i].set(a[0]||0,a[1]||0,a[2]||0,a[3]||0);else target[i].set(0,0,0,0);
  }
}
function updateSurface(){
  const d=sim.surfaceData();
  surfaceUniforms.bhTime.value=d.time??sim.time;
  surfaceUniforms.bhWaveCount.value=d.waveCount??d.waveA?.length??0;
  surfaceUniforms.bhReboundCount.value=d.reboundCount??d.rebounds?.length??0;
  for(const [u,k] of [['bhWaveA','waveA'],['bhWaveB','waveB'],['bhLoads','loads'],['bhLoadMotion','loadMotion'],['bhRebounds','rebounds'],['bhReboundMotion','reboundMotion']])fillVectors(surfaceUniforms[u].value,d[k]);
}

const noiseGLSL=`
float hash21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float noise21(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);}
float fbm21(vec2 p){return noise21(p)*.55+noise21(p*2.02+7.3)*.27+noise21(p*4.03-9.2)*.13+noise21(p*8.07+12.1)*.05;}
`;

function roadMaterial(side=false,cpu=false){
  const options={color:side?0xaaa28c:0x657b78,side:THREE.DoubleSide};
  const m=cpu?new THREE.MeshLambertMaterial(options):new THREE.MeshStandardMaterial({...options,roughness:side?.96:.87,metalness:0});
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,surfaceUniforms);
    shader.uniforms.bhRenderDetail=renderDetail;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>\nattribute vec2 aRoad;attribute vec2 aBasis;attribute float aDepth;varying vec2 vRoad;uniform float bhRenderDetail;\n${cpu?'':SURFACE_GLSL}`);
    if(!cpu&&!side)shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      float bhCentreHeight=bhHeight(aRoad.x,aRoad.y);
      float dsBh;float duBh;
      if(bhRenderDetail>.5){
        dsBh=(bhHeight(aRoad.x+.2,aRoad.y)-bhHeight(aRoad.x-.2,aRoad.y))/.4;
        duBh=(bhHeight(aRoad.x,aRoad.y+.2)-bhHeight(aRoad.x,aRoad.y-.2))/.4;
      }else{
        dsBh=(bhHeight(aRoad.x+.3,aRoad.y)-bhCentreHeight)/.3;
        duBh=(bhHeight(aRoad.x,aRoad.y+.3)-bhCentreHeight)/.3;
      }
      objectNormal=normalize(vec3(-duBh*aBasis.y-dsBh*aBasis.x,1.,duBh*aBasis.x-dsBh*aBasis.y));`);
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n${cpu?'':`transformed.y=${side?'bhHeight(aRoad.x,aRoad.y)':'bhCentreHeight'}+aDepth;`}vRoad=aRoad;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec2 vRoad;uniform float bhRenderDetail;${noiseGLSL}`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float s=vRoad.x;float u=vRoad.y;
      float grain=.5;float fine=.5;
      if(bhRenderDetail>.5){grain=fbm21(vec2(u*1.7,s*.38));fine=noise21(vec2(u*24.,s*8.));}
      else if(bhRenderDetail>.1){grain=noise21(vec2(u*1.7,s*.38));}
      float footprint=max(fwidth(u),fwidth(s));
      fine=mix(fine,.5,smoothstep(.018,.10,footprint));
      diffuseColor.rgb*=.81+grain*.28+fine*.035;
      ${side?`float layer=sin(vRoad.y*120.);diffuseColor.rgb*=.82+layer*.04;`:`
      float splice=1.-smoothstep(.045,.14,abs(mod(s+6.,12.)-6.));
      float spliceWide=1.-smoothstep(.18,.24,abs(mod(s+6.,12.)-6.));
      diffuseColor.rgb*=1.-splice*.34-spliceWide*.09;
      vec2 boltCoord=vec2(mod(u+.7,1.4)-.7,mod(s+6.,12.)-6.);
      float bolt=1.-smoothstep(.035,.065,length(boltCoord));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.34,.31),bolt*.7);
      float patchRow=floor(s/37.);
      float patchX=(hash21(vec2(patchRow,4.2))-.5)*20.;
      float patchZ=mod(s,37.)-18.;
      float repairMask=(1.-smoothstep(2.,2.12,abs(u-patchX)))*(1.-smoothstep(2.6,2.7,abs(patchZ)));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.73,.79,.78),repairMask*.84);
      float panelTone=hash21(vec2(floor((s+6.)/12.),floor((u+24.)/6.)));
      diffuseColor.rgb*=.94+panelTone*.12;
      float laneWear=exp(-pow((abs(u)-3.2)/1.9,2.));
      float saltWear=(.045+grain*.11)*laneWear;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.41,.39,.30),saltWear);
      float highSide=s<1300.?${TERRAIN_FEATURES[0].side.toFixed(1)}:(s<2300.?${TERRAIN_FEATURES[1].side.toFixed(1)}:${TERRAIN_FEATURES[2].side.toFixed(1)});
      float crest=s<1300.?${TERRAIN_FEATURES[0].s.toFixed(1)}:(s<2300.?${TERRAIN_FEATURES[1].s.toFixed(1)}:${TERRAIN_FEATURES[2].s.toFixed(1)});
      float approach=smoothstep(crest-135.,crest-100.,s)*(1.-smoothstep(crest-30.,crest-12.,s));
      float bankMark=(1.-smoothstep(.32,.55,abs(u*highSide-6.4)))*approach;
      float wornDashes=(1.-smoothstep(2.4,2.7,mod(s,5.4)))*(.48+grain*.3);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.38,.12),bankMark*wornDashes);
      `}
    `);
    m.userData.shader=shader;
  };
  m.customProgramCacheKey=()=>`bh-belt-${side?'side':'top'}-${cpu?'cpu':'gpu'}-v3`;
  return m;
}
function roadDepthMaterial(){
  const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,surfaceUniforms);
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>\nattribute vec2 aRoad;attribute float aDepth;\n${SURFACE_GLSL}`);
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y=bhHeight(aRoad.x,aRoad.y)+aDepth;');
  };
  m.customProgramCacheKey=()=> 'bh-depth-v1';return m;
}
function roadGeometry(a,b,lod){
    const spacing=[1.55,3.1,4.5][lod],cross=[24,12,10][lod],segments=Math.ceil((b-a)/spacing);
    const positions=[],coords=[],basis=[],depths=[],indices=[];
    for(let iz=0;iz<=segments;iz++){
      const s=lerp(a,b,iz/segments),w=halfWidth(s);
      for(let ix=0;ix<=cross;ix++){
        const u=lerp(-w,w,ix/cross),p=coursePoint(s,u);
        positions.push(p.x,0,p.z);coords.push(s,u);basis.push(p.dx??0,p.dz??1);depths.push(0);
      }
    }
    for(let z=0;z<segments;z++)for(let x=0;x<cross;x++){const i=z*(cross+1)+x;indices.push(i,i+cross+1,i+1,i+1,i+cross+1,i+cross+2);}
    const geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geom.setAttribute('aRoad',new THREE.Float32BufferAttribute(coords,2));geom.setAttribute('aBasis',new THREE.Float32BufferAttribute(basis,2));geom.setAttribute('aDepth',new THREE.Float32BufferAttribute(depths,1));geom.setIndex(indices);geom.computeVertexNormals();geom.computeBoundingBox();geom.boundingBox.min.y=-20;geom.boundingBox.max.y=110;geom.boundingSphere=new THREE.Sphere();geom.boundingBox.getBoundingSphere(geom.boundingSphere);
    const edgeP=[],edgeC=[],edgeB=[],edgeD=[],edgeI=[];
    const guideProfile=[[-.65,0],[-.65,.70],[-.43,.74],[-.20,.22],[.10,.16],[.23,-.06],[.10,-.42]];
    for(const side of [-1,1]){
      const offset=edgeP.length/3;
      for(let iz=0;iz<=segments;iz++){
        const s=lerp(a,b,iz/segments),w=halfWidth(s);
        for(const [shift,dep] of guideProfile){
          const u=(w+shift)*side,p=coursePoint(s,u);edgeP.push(p.x,dep,p.z);edgeC.push(s,u);edgeB.push(p.dx??0,p.dz??1);edgeD.push(dep);
        }
      }
      const stride=guideProfile.length;
      for(let z=0;z<segments;z++)for(let x=0;x<stride-1;x++){const i=offset+z*stride+x;edgeI.push(i,i+stride,i+1,i+1,i+stride,i+stride+1);}
    }
    const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.Float32BufferAttribute(edgeP,3));eg.setAttribute('aRoad',new THREE.Float32BufferAttribute(edgeC,2));eg.setAttribute('aBasis',new THREE.Float32BufferAttribute(edgeB,2));eg.setAttribute('aDepth',new THREE.Float32BufferAttribute(edgeD,1));eg.setIndex(edgeI);eg.computeVertexNormals();eg.boundingBox=geom.boundingBox.clone();eg.boundingSphere=geom.boundingSphere.clone();
    geom.userData.baseNormals=new Float32Array(geom.attributes.normal.array);
    eg.userData.baseNormals=new Float32Array(eg.attributes.normal.array);
    return {top:geom,edge:eg};
}
function setRoadLOD(chunk,lod){
  if(chunk.lod===lod)return;
  let geometry=chunk.geometryCache.get(lod);
  if(!geometry){geometry=roadGeometry(chunk.a,chunk.b,lod);chunk.geometryCache.set(lod,geometry);}
  chunk.top.geometry=geometry.top;chunk.edge.geometry=geometry.edge;chunk.lod=lod;cpuRoadDirty=true;
}
function setRoadMaterials(){
  if(!roadMaterials)return;
  for(const chunk of roadChunks){
    chunk.top.material=renderBudget.cpuRoad?roadMaterials.cpuTop:roadMaterials.gpuTop;
    chunk.edge.material=renderBudget.cpuRoad?roadMaterials.cpuSide:roadMaterials.gpuSide;
    if(!renderBudget.cpuRoad){
      for(const mesh of [chunk.top,chunk.edge]){
        const normals=mesh.geometry.attributes.normal;
        normals.array.set(mesh.geometry.userData.baseNormals);normals.needsUpdate=true;
      }
    }
  }
  cpuRoadDirty=true;
}
function buildRoad(){
  roadMaterials={gpuTop:roadMaterial(),gpuSide:roadMaterial(true),cpuTop:roadMaterial(false,true),cpuSide:roadMaterial(true,true)};
  const depthMat=roadDepthMaterial(),start=-120,end=COURSE_END+12,chunkSize=200;
  for(let a=start;a<end;a+=chunkSize){
    const b=Math.min(a+chunkSize,end),geometry=roadGeometry(a,b,renderBudget.lod);
    const top=new THREE.Mesh(geometry.top,renderBudget.cpuRoad?roadMaterials.cpuTop:roadMaterials.gpuTop);
    top.receiveShadow=true;top.castShadow=false;top.customDepthMaterial=depthMat;
    const edge=new THREE.Mesh(geometry.edge,renderBudget.cpuRoad?roadMaterials.cpuSide:roadMaterials.gpuSide);edge.receiveShadow=true;
    const group=new THREE.Group();group.add(top,edge);scene.add(group);
    roadChunks.push({group,top,edge,a,b,center:(a+b)/2,lod:renderBudget.lod,geometryCache:new Map([[renderBudget.lod,geometry]])});
  }
  const endPoint=coursePoint(COURSE_END,0);
  const stop=new THREE.Mesh(new THREE.BoxGeometry(halfWidth(COURSE_END)*2,.72,.55),new THREE.MeshStandardMaterial({color:0x514d40,roughness:.93}));
  stop.position.set(endPoint.x,baseHeight(COURSE_END,0)+.36,endPoint.z);stop.rotation.y=Math.atan2(endPoint.dx,endPoint.dz);stop.castShadow=true;stop.receiveShadow=true;scene.add(stop);
}

function updateRoadBudget(playerS){
  for(const chunk of roadChunks){
    // Use span overlap: center-only culling can remove the road under the
    // chase camera immediately after a 200 m boundary on the lowest tier.
    const visible=chunk.b>playerS-renderBudget.roadBehind&&chunk.a<playerS+renderBudget.roadAhead;
    if(visible&&!chunk.group.visible)cpuRoadDirty=true;
    chunk.group.visible=visible;
    if(visible)setRoadLOD(chunk,renderBudget.lod);
  }
  if(!renderBudget.cpuRoad){performanceState.cpuRoadMs=0;performanceState.cpuRoadVertices=0;return;}
  if(!cpuRoadDirty&&cpuRoadLastTime===sim.time){performanceState.cpuRoadMs=0;return;}
  const begin=performance.now();let vertices=0;
  for(const chunk of roadChunks){
    if(!chunk.group.visible)continue;
    for(const mesh of [chunk.top,chunk.edge]){
      const geometry=mesh.geometry,position=geometry.attributes.position,normalAttribute=geometry.attributes.normal;
      const coords=geometry.attributes.aRoad.array,basis=geometry.attributes.aBasis.array,depth=geometry.attributes.aDepth.array,original=geometry.userData.baseNormals;
      for(let i=0;i<position.count;i++){
        const j=i*2,k=i*3,field=sim.sample(coords[j],coords[j+1]);
        position.array[k+1]=field.height+depth[i];
        const hx=field.ds*basis[j]+field.du*basis[j+1],hz=field.ds*basis[j+1]-field.du*basis[j];
        const nx=original[k]-hx*original[k+1],ny=original[k+1],nz=original[k+2]-hz*original[k+1],inv=1/Math.max(1e-8,Math.hypot(nx,ny,nz));
        normalAttribute.array[k]=nx*inv;normalAttribute.array[k+1]=ny*inv;normalAttribute.array[k+2]=nz*inv;
      }
      position.needsUpdate=true;normalAttribute.needsUpdate=true;vertices+=position.count;
    }
  }
  cpuRoadLastTime=sim.time;cpuRoadDirty=false;
  performanceState.cpuRoadMs=performance.now()-begin;performanceState.cpuRoadVertices=vertices;
}

function buildSky(){
  const material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{time:{value:0},daylight:{value:1},sunDir:{value:new THREE.Vector3(-.5,.35,.8).normalize()},bhRenderDetail:renderDetail},vertexShader:`varying vec3 vRay;void main(){vRay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,fragmentShader:`
    varying vec3 vRay;uniform float time;uniform float daylight;uniform vec3 sunDir;uniform float bhRenderDetail;${noiseGLSL}
    void main(){
      vec3 d=normalize(vRay);float y=max(d.y,0.);float night=1.-daylight;
      vec3 horizon=mix(vec3(.48,.62,.66),vec3(.25,.36,.48),night);
      vec3 zenith=mix(vec3(.055,.19,.32),vec3(.045,.10,.23),night);
      vec3 c=mix(horizon,zenith,pow(y,.38));
      float warm=pow(max(dot(d,normalize(vec3(-.65,.08,-.35))),0.),6.)*pow(1.-y,3.);
      c+=vec3(.34,.19,.07)*warm*daylight;
      float sun=pow(max(dot(d,sunDir),0.),1400.);c+=vec3(1.5,1.1,.65)*sun*daylight;
      float halo=pow(max(dot(d,sunDir),0.),15.);c+=vec3(.13,.085,.04)*halo*daylight;
      if(d.y>.025&&bhRenderDetail>.1){
        vec2 cp=d.xz/(d.y+.24)*1.55+vec2(time*.0018,0.);
        float shape=bhRenderDetail>.5?fbm21(cp*1.8):noise21(cp*1.8);
        float cloud=smoothstep(.56,.76,shape)*smoothstep(.025,.16,d.y);
        float detail=bhRenderDetail>.5?fbm21(cp*7.5+vec2(2.,time*.0008)):.5;
        vec3 cloudColor=mix(vec3(.64,.71,.71),vec3(.95,.89,.76),smoothstep(.35,.72,detail)*daylight);
        cloudColor=mix(cloudColor,vec3(.40,.48,.60),night*.75);
        c=mix(c,cloudColor,cloud*.86);
        if(bhRenderDetail>.5){float high=smoothstep(.63,.83,fbm21(cp*3.4+27.))* .16;c+=high*daylight;}
      }
      if(d.y<0.)c=mix(c,horizon,clamp(-d.y*5.,0.,1.));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  // Opaque coast/road depth rejects covered background fragments before their
  // procedural shading. The sky is explicitly at far depth, not in front of sea.
  sky=new THREE.Mesh(new THREE.SphereGeometry(6000,24,16),material);sky.frustumCulled=false;sky.renderOrder=10000;scene.add(sky);
}
function buildWater(){
  const geometry=new THREE.PlaneGeometry(14000,14000,1,1);geometry.rotateX(-Math.PI/2);
  const mat=new THREE.ShaderMaterial({uniforms:{time:{value:0},daylight:{value:1},sunDir:{value:new THREE.Vector3(-.5,.35,.8).normalize()},fogColor:{value:color(0xa9bcb9)},bhRenderDetail:renderDetail},vertexShader:`varying vec3 vWorld;uniform float time;void main(){vec3 p=position;vWorld=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`,fragmentShader:`
    varying vec3 vWorld;uniform float time;uniform float daylight;uniform vec3 sunDir;uniform vec3 fogColor;uniform float bhRenderDetail;${noiseGLSL}
    void main(){
      vec2 p=vWorld.xz;
      float a=p.x*.16+p.y*.11+time*.8;
      float b=p.x*.27-p.y*.19-time*.57;
      float c=p.x*.045+p.y*.072+time*.3;
      float grain=.5;float mottled=.5;
      if(bhRenderDetail>.5){grain=noise21(p*.35+vec2(time*.12,0.));mottled=fbm21(p*.008);}
      else if(bhRenderDetail>.1)mottled=noise21(p*.008);
      vec3 n;
      if(bhRenderDetail<.1)n=normalize(vec3(cos(a)*.10,1.,sin(a)*.075));
      else n=normalize(vec3(cos(a)*.105+cos(b)*.075+cos(c)*.045+(grain-.5)*.08,1.,cos(a)*.07-cos(b)*.09+cos(c)*.07));
      vec3 eye=normalize(cameraPosition-vWorld);float f=pow(1.-max(dot(n,eye),0.),4.);
      vec3 deep=mix(vec3(.025,.14,.18),vec3(.055,.23,.27),mottled);
      vec3 reflection=mix(vec3(.38,.56,.57),vec3(.22,.34,.47),1.-daylight);
      vec3 col=mix(deep,reflection,f*.83);
      float glint=pow(max(dot(reflect(-sunDir,n),eye),0.),180.);
      col+=vec3(1.,.76,.44)*glint*daylight*.85;
      float ripple=pow(max(sin(a)*sin(b),0.),15.)*.022;col+=ripple*daylight;
      col*=.55+daylight*.45;
      float dist=length(cameraPosition.xz-p);float haze=smoothstep(260.,1800.,dist);
      col=mix(col,fogColor,haze*.90);
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  water=new THREE.Mesh(geometry,mat);water.position.set(0,-1.4,1500);water.frustumCulled=false;water.renderOrder=9000;scene.add(water);
}
function shadowTexture(){
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,3,32,32,32);g.addColorStop(0,'rgba(9,17,20,.58)');g.addColorStop(.45,'rgba(9,17,20,.28)');g.addColorStop(1,'rgba(9,17,20,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);
}
function buildRiders(){
  const tex=shadowTexture();
  for(const r of sim.riders){
    const model=createRider(THREE,{color:r.color,role:r.role,name:r.name});scene.add(model.group);riderModels.push(model);
    const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
    const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1.7,2.7),mat);shadow.geometry.rotateX(-Math.PI/2);shadow.renderOrder=2;scene.add(shadow);contactShadows.push(shadow);
  }
}
function makeParticles(){
  const count=240,pos=new Float32Array(count*3),colors=new Float32Array(count*3),life=new Float32Array(count),velocity=new Float32Array(count*3);
  pos.fill(-9999);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const mat=new THREE.PointsMaterial({size:.105,vertexColors:true,transparent:true,opacity:.43,depthWrite:false,sizeAttenuation:true});const mesh=new THREE.Points(geo,mat);mesh.frustumCulled=false;scene.add(mesh);let cursor=0;
  return {emit(s,u,y,strength=1){const p=coursePoint(s,u);for(let j=0;j<Math.min(22,8+strength*8);j++){const i=cursor++%count,k=i*3;pos[k]=p.x+(Math.random()-.5)*.9;pos[k+1]=y+.15;pos[k+2]=p.z+(Math.random()-.5)*.9;velocity[k]=(Math.random()-.5)*2.4;velocity[k+1]=.5+Math.random()*1.6*strength;velocity[k+2]=(Math.random()-.5)*2.4;life[i]=.5+Math.random()*.5;colors[k]=.65;colors[k+1]=.55;colors[k+2]=.36;}},update(dt){for(let i=0;i<count;i++){if(life[i]>0){const k=i*3;life[i]-=dt;velocity[k+1]-=4.2*dt;pos[k]+=velocity[k]*dt;pos[k+1]+=velocity[k+1]*dt;pos[k+2]+=velocity[k+2]*dt;if(life[i]<=0)pos[k+1]=-9999;}}geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true;}};
}

function detectGraphicsDevice(){
  try{
    const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
    performanceState.renderer=String(debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER));
    performanceState.software=/swiftshader|llvmpipe|lavapipe|software|basic render/i.test(performanceState.renderer);
  }catch{performanceState.renderer='unavailable';}
}
function resizeRenderTarget(){
  const pixelLimit=Math.sqrt(renderBudget.pixels/Math.max(1,innerWidth*innerHeight));
  renderScale=Math.min(devicePixelRatio||1,renderBudget.ratio,pixelLimit);
  renderer.setPixelRatio(renderScale);renderer.setSize(innerWidth,innerHeight,false);
}
function setQualityTier(tier,reason='quality selection'){
  const next=QUALITY_PROFILES[tier]||QUALITY_PROFILES.balanced;
  const old=renderBudget;
  qualityLevel=QUALITY_PROFILES[tier]?tier:'balanced';renderBudget=next;
  resizeRenderTarget();renderDetail.value=next.detail;
  renderer.shadowMap.enabled=next.shadows;
  if(sun&&old.shadowSize!==next.shadowSize){
    sun.shadow.mapSize.set(next.shadowSize,next.shadowSize);
    if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}
  }else if(sun)sun.shadow.mapSize.set(next.shadowSize,next.shadowSize);
  renderer.shadowMap.needsUpdate=true;
  if(scene?.fog){scene.fog.near=next.fogNear;scene.fog.far=next.fogFar;}
  environment?.setRenderBudget?.({ahead:next.envAhead,behind:next.envBehind,simpleMaterials:next.simpleMaterials,foliage:next.foliage});
  setRoadMaterials();
  const now=performance.now();performanceState.reason=reason;performanceState.lastChange=now;
  performanceState.windowSeconds=0;performanceState.windowFrames=0;performanceState.goodSeconds=0;
  performanceState.changes.push({at:Math.round(now),tier:qualityLevel,reason});
  if(performanceState.changes.length>12)performanceState.changes.shift();
}
function applyQuality(){
  if(!renderer)return;
  let tier=settings.quality==='auto'?(touchDevice?'balanced':'high'):settings.quality;
  if(performanceState.software&&(settings.quality==='auto'||settings.quality==='low'))tier='minimal';
  setQualityTier(tier,performanceState.software&&tier==='minimal'?'software renderer fallback':'quality selection');
}
function adaptRendering(now,elapsed){
  if(document.hidden||!Number.isFinite(elapsed)||elapsed<=0){performanceState.windowSeconds=0;performanceState.windowFrames=0;return;}
  if(settings.quality!=='auto'&&settings.quality!=='low')return;
  performanceState.windowSeconds+=elapsed;performanceState.windowFrames++;
  // Wall time, not rendered-frame count: four 550 ms frames are enough to react.
  if(performanceState.windowSeconds<2.2||performanceState.windowFrames<3||now-performanceState.lastChange<1800)return;
  const seconds=performanceState.windowSeconds,rate=performanceState.windowFrames/seconds;
  performanceState.windowSeconds=0;performanceState.windowFrames=0;
  const index=QUALITY_ORDER.indexOf(qualityLevel);
  let target=index;
  if(rate<12)target=4;
  else if(rate<26)target=Math.min(4,index+2);
  else if(rate<43)target=Math.min(4,index+1);
  if(target>index){setQualityTier(QUALITY_ORDER[target],`measured ${rate.toFixed(1)} FPS over ${seconds.toFixed(1)} s`);return;}
  performanceState.goodSeconds=rate>56?performanceState.goodSeconds+seconds:0;
  const bestAllowed=performanceState.software?3:settings.quality==='low'?2:touchDevice?1:0;
  if(performanceState.goodSeconds>=12&&index>bestAllowed)setQualityTier(QUALITY_ORDER[index-1],'sustained rendering headroom');
}
function setSettingsUI(){
  $('music-volume').value=settings.music;$('effects-volume').value=settings.effects;$('music-output').value=`${settings.music}%`;$('effects-output').value=`${settings.effects}%`;$('quality').value=settings.quality;$('reduced-motion').checked=settings.reducedMotion;$('show-hints').checked=settings.hints;
}
function applyVolumes(){audio?.setVolumes(muted?0:settings.music/100,muted?0:settings.effects/100);$('sound-button').classList.toggle('muted',muted);$('sound-button').setAttribute('aria-label',muted?'Unmute sound':'Mute sound');}
function clearInput(){keys.clear();touch.forward=touch.steer=0;touch.charging=touch.tuck=false;touch.pointer=touch.pump=touch.tuckPointer=null;input.forward=input.steer=0;input.charging=input.tuck=false;$('stick-knob').style.transform='';$('pump-button').classList.remove('held');$('tuck-button').classList.remove('held');sim?.cancelInputs?.();}
function savePostcard(){
  renderer.render(scene,camera);
  const copy=document.createElement('canvas');copy.width=renderer.domElement.width;copy.height=renderer.domElement.height;
  copy.getContext('2d').drawImage(renderer.domElement,0,0);
  copy.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`borrowed-hills-${Math.round(sim.player.s)}m.png`;link.click();setTimeout(()=>URL.revokeObjectURL(url),3000);},'image/png');
}
function hidePanels(){for(const id of ['pause-panel','settings-panel','modal-shade'])$(id).classList.add('hidden');}
function setMode(next){mode=next;diagnostics.mode=next;$('game').dataset.mode=next;}
function startGame(resume=false){
  clearInput();hidePanels();$('title-screen').classList.add('hidden');$('finish-panel').classList.add('hidden');$('hud').classList.remove('hidden');$('touch-controls').classList.toggle('hidden',!touchDevice);
  const saved=resume?safeRead('bh-save-v1'):null;
  let restored=false;
  if(saved){try{restored=sim.restore(saved)===true;if(!restored){errors.push('Saved journey was invalid; starting a new journey.');safeRemove('bh-save-v1');}}catch(e){errors.push('Save could not be restored: '+e.message);safeRemove('bh-save-v1');}}
  if(!restored)sim.reset(12);
  acknowledgements.clear();finishShown=false;chapterIndex=-1;hintDone=sim.stats.wavesMade>1;saveTime=0;cameraSnap=true;accumulator=0;lastFrame=performance.now();setMode('playing');
  $('first-hint').classList.toggle('dismissed',hintDone||!settings.hints);
  const audioRun=++audioStartToken;
  Promise.resolve(audio.init()).then(()=>{
    if(audioRun!==audioStartToken||!['playing','finished','freeride'].includes(mode))return;
    if(!audio.ready){errors.push('Audio: '+(audio.failure||'initialization unavailable'));cue('Sound could not start. The road is still open.',4);return;}
    audio.restart?.();audio.start();applyVolumes();
  }).catch(e=>{if(audioRun!==audioStartToken||!['playing','finished','freeride'].includes(mode))return;errors.push('Audio: '+e.message);cue('Sound could not start. The road is still open.',4);});
  renderer.domElement.focus();
  $('screen-reader-status').textContent='Journey started. W A S D moves. Hold Space to load the road and release to spring. Escape pauses.';
}
function pause(){if(!['playing','finished','freeride'].includes(mode))return;previousMode=mode;clearInput();setMode('paused');$('modal-shade').classList.remove('hidden');$('pause-panel').classList.remove('hidden');$('touch-controls').classList.add('hidden');audio.pause();$('resume-button').focus();saveProgress();}
function resume(){hidePanels();clearInput();setMode(previousMode==='finished'?'finished':previousMode==='freeride'?'freeride':'playing');$('touch-controls').classList.toggle('hidden',!touchDevice);audio.resume();lastFrame=performance.now();accumulator=0;renderer.domElement.focus();}
function showSettings(from){settingsReturn=from;clearInput();$('pause-panel').classList.add('hidden');$('modal-shade').classList.remove('hidden');$('settings-panel').classList.remove('hidden');setSettingsUI();setMode('settings');$('music-volume').focus();}
function closeSettings(){
  $('settings-panel').classList.add('hidden');
  if(settingsReturn==='title'){hidePanels();setMode('title');$('title-settings').focus();}else{setMode('paused');$('pause-panel').classList.remove('hidden');$('resume-button').focus();}
}
function returnTitle(){saveProgress();clearInput();hidePanels();audio.pause();setMode('title');$('hud').classList.add('hidden');$('touch-controls').classList.add('hidden');$('finish-panel').classList.add('hidden');$('title-screen').classList.remove('hidden');$('continue-button').classList.toggle('hidden',!safeRead('bh-save-v1'));$('ride-button').focus();}
function saveProgress(){if(sim&&!sim.finished&&sim.time>2&&typeof sim.snapshot==='function')safeWrite('bh-save-v1',sim.snapshot());}
function cue(text,duration=2.6){$('context-cue').textContent=text;$('context-cue').classList.add('visible');cueUntil=visualTime+duration;}
function showFinish(){
  if(finishShown)return;finishShown=true;safeRemove('bh-save-v1');setMode('finished');
  const stats=sim.stats,t=Number(stats.finishTime)||sim.time;
  $('finish-time').textContent=`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
  $('finish-given').textContent=stats.sharedGiven||0;$('finish-received').textContent=stats.sharedReceived||0;$('finish-air').textContent=`${(stats.maxAir||0).toFixed(1)}s`;
  $('finish-line').textContent=(stats.sharedGiven>0&&stats.sharedReceived>0)?'You gave the road a little lift. It came back to you.':stats.sharedReceived>0?'You crossed on hills somebody else helped make.':'The coast is behind you. The road is still there.';
  $('finish-panel').classList.remove('hidden');$('first-hint').classList.add('dismissed');$('screen-reader-status').textContent='You made it home. Ride again or stay a little.';
  const best=safeRead('bh-best-v1')||{};safeWrite('bh-best-v1',{time:best.time?Math.min(best.time,t):t,given:Math.max(best.given||0,stats.sharedGiven||0),air:Math.max(best.air||0,stats.maxAir||0)});
}

function bindUI(){
  $('postcard-button').onclick=savePostcard;
  $('recover-button').onclick=()=>{sim.recover();resume();};
  $('ride-button').onclick=()=>startGame(false);$('continue-button').onclick=()=>startGame(true);$('pause-button').onclick=pause;$('resume-button').onclick=resume;$('restart-button').onclick=()=>startGame(false);$('again-button').onclick=()=>startGame(false);$('keep-button').onclick=()=>{$('finish-panel').classList.add('hidden');setMode('freeride');renderer.domElement.focus();};$('return-title').onclick=returnTitle;$('title-settings').onclick=()=>showSettings('title');$('pause-settings').onclick=()=>showSettings('pause');$('settings-back').onclick=closeSettings;$('sound-button').onclick=()=>{muted=!muted;applyVolumes();};$('reload-button').onclick=()=>location.reload();
  for(const id of ['music','effects'])$(`${id}-volume`).addEventListener('input',e=>{settings[id]=Number(e.target.value);$(`${id}-output`).value=`${settings[id]}%`;safeWrite('bh-settings-v1',settings);applyVolumes();});
  $('quality').onchange=e=>{settings.quality=e.target.value;safeWrite('bh-settings-v1',settings);applyQuality();};$('reduced-motion').onchange=e=>{settings.reducedMotion=e.target.checked;safeWrite('bh-settings-v1',settings);};$('show-hints').onchange=e=>{settings.hints=e.target.checked;safeWrite('bh-settings-v1',settings);$('first-hint').classList.toggle('dismissed',hintDone||!settings.hints);};
  window.addEventListener('keydown',e=>{
    if(e.code==='Backquote'||e.key==='`'){e.preventDefault();if(!e.repeat)$('qa-panel').classList.toggle('hidden');return;}
    // Escape is a dialog command even while a range input or select owns focus.
    if(e.code==='Escape'){e.preventDefault();if(!e.repeat){if(mode==='settings')closeSettings();else if(mode==='paused')resume();else pause();}return;}
    if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLTextAreaElement||e.target?.isContentEditable)return;
    // Preserve normal keyboard activation of buttons/links in every menu.
    if(['Space','Enter'].includes(e.code)&&e.target?.closest?.('button,a,[role="button"]'))return;
    if(e.code==='KeyP'){e.preventDefault();if(!e.repeat){if(mode==='settings')closeSettings();else if(mode==='paused')resume();else pause();}return;}
    if(e.code==='KeyM'){if(!e.repeat){muted=!muted;applyVolumes();}return;}
    if(!['playing','freeride','finished'].includes(mode))return;
    if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
    if(e.code==='KeyR'){if(!e.repeat)sim.recover();return;}
    keys.add(e.code);
  });
  window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space'&&['playing','freeride','finished'].includes(mode)&&!e.target?.closest?.('button,a,input,select,textarea,[role="button"]'))e.preventDefault();});
  window.addEventListener('blur',()=>{if(['playing','finished','freeride'].includes(mode))pause();else clearInput();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){saveProgress();if(['playing','finished','freeride'].includes(mode))pause();}else{lastFrame=performance.now();frameTimes=[];frameWindowSeconds=0;performanceState.windowSeconds=0;performanceState.windowFrames=0;}});
  window.addEventListener('pagehide',saveProgress);
  renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','The coastal road. Use W A S D and hold then release Space to ride.');
  renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
  renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===2){dragPointer=e.pointerId;lastDragX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId);}});
  renderer.domElement.addEventListener('pointermove',e=>{if(e.pointerId===dragPointer){orbit=clamp(orbit+(e.clientX-lastDragX)*.004,-1.4,1.4);lastDragX=e.clientX;orbitTimer=visualTime+2.5;}});
  renderer.domElement.addEventListener('pointerup',()=>dragPointer=null);renderer.domElement.addEventListener('pointercancel',()=>dragPointer=null);
  const zone=$('steer-zone'),base=$('stick-base'),knob=$('stick-knob');
  zone.addEventListener('pointerdown',e=>{if(touch.pointer!==null)return;e.preventDefault();touch.pointer=e.pointerId;touch.startX=e.clientX;touch.startY=e.clientY;zone.setPointerCapture(e.pointerId);const r=zone.getBoundingClientRect();base.style.left=`${e.clientX-r.left-base.offsetWidth/2}px`;base.style.bottom=`${r.bottom-e.clientY-base.offsetHeight/2}px`;});
  zone.addEventListener('pointermove',e=>{if(e.pointerId!==touch.pointer)return;e.preventDefault();const dx=e.clientX-touch.startX,dy=e.clientY-touch.startY,range=45;touch.steer=clamp(dx/range,-1,1);touch.forward=clamp(-dy/range,-1,1);knob.style.transform=`translate(${touch.steer*31}px,${-touch.forward*31}px)`;});
  const endSteer=e=>{if(e.pointerId!==touch.pointer)return;touch.pointer=null;touch.steer=touch.forward=0;knob.style.transform='';base.style.left='';base.style.bottom='';};
  zone.addEventListener('pointerup',endSteer);zone.addEventListener('pointercancel',endSteer);zone.addEventListener('lostpointercapture',endSteer);
  const bindHold=(id,field,pointerField)=>{const el=$(id);el.addEventListener('pointerdown',e=>{e.preventDefault();touch[field]=true;touch[pointerField]=e.pointerId;el.classList.add('held');el.setPointerCapture(e.pointerId);});const end=e=>{if(touch[pointerField]!==e.pointerId)return;if(e.type!=='pointerup'&&field==='charging')sim.cancelInputs();touch[field]=false;touch[pointerField]=null;el.classList.remove('held');};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end);};
  bindHold('pump-button','charging','pump');bindHold('tuck-button','tuck','tuckPointer');
  window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();resizeRenderTarget();clearInput();cameraSnap=true;});
}
let gamepadPause=false,gamepadRecover=false;
function readGamepad(){return Array.from(navigator.getGamepads?.()||[]).find(Boolean)||null;}
function pollGamepadPause(gp){
  const pressed=!!gp?.buttons[9]?.pressed;
  if(pressed&&!gamepadPause){if(mode==='paused')resume();else if(mode==='settings')closeSettings();else pause();}
  gamepadPause=pressed;
}
function pollInput(gp){
  const recover=!!gp?.buttons[3]?.pressed;
  if(recover&&!gamepadRecover)sim.recover();
  gamepadRecover=recover;
  input.forward=clamp((keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)+touch.forward,-1,1);
  input.steer=clamp((keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+touch.steer,-1,1);
  input.charging=keys.has('Space')||touch.charging;input.tuck=keys.has('ShiftLeft')||keys.has('ShiftRight')||touch.tuck;
  if(gp){const dead=v=>Math.abs(v)>.15?Math.sign(v)*(Math.abs(v)-.15)/.85:0;input.steer=clamp(input.steer+dead(gp.axes[0]||0),-1,1);input.forward=clamp(input.forward-dead(gp.axes[1]||0),-1,1);input.charging ||= !!gp.buttons[0]?.pressed;input.tuck ||=!!gp.buttons[5]?.pressed||!!gp.buttons[7]?.pressed;}
  // The camera looks along +s: positive track-u is screen-left.
  input.steer*=-1;
}

function handleEvents(){
  const events=sim.consumeEvents();
  for(const e of events){
    const r=sim.riders.find(r=>r.id===e.riderId)||sim.player;
    const eventU=e.u??r.u,eventS=e.s??r.s;
    const pan=clamp((sim.player.u-eventU)/18,-1,1);
    const distance=Math.hypot(eventS-sim.player.s,eventU-sim.player.u);
    if(!['finish','recover'].includes(e.type)||e.riderId===sim.player.id)audio.event({...e,distance},pan);
    if(e.type==='release'||e.type==='land')particles.emit(e.s,e.u,r.y,clamp(e.strength||.6,.3,1.5));
    if(e.type==='release'&&e.riderId===sim.player.id){hintDone=true;$('first-hint').classList.add('dismissed');}
    if(e.type==='receive'){
      const source=sim.riders.find(a=>a.id===e.sourceId);
      if(e.riderId===sim.player.id&&source&&source.id!==sim.player.id)cue(`${source.name}'s wave`,2.2);
      else if(e.sourceId===sim.player.id&&r.id!==sim.player.id){cue(`${r.name} caught your wave`,2.2);acknowledgements.set(r.id,{time:visualTime,side:Math.sign(sim.player.u-r.u)});}
    }
    if(e.type==='recover'&&e.riderId===sim.player.id){$('recovery-shade').classList.add('active');flashUntil=visualTime+.18;cameraSnap=true;clearInput();cue('Back on the road',1.8);}
    if(e.type==='finish'&&e.riderId===sim.player.id)showFinish();
  }
  if(sim.finished&&!finishShown)showFinish();
}
function updateCharacters(dt){
  for(let i=0;i<sim.riders.length;i++){
    const r=sim.riders[i],m=riderModels[i],point=coursePoint(r.s,r.u),sample=sim.sample(r.s,r.u);
    const ack=acknowledgements.get(r.id),acknowledgement=ack?Math.sin(Math.PI*clamp((visualTime-ack.time)/1.5,0,1)):0;
    const dx=point.dx??0,dz=point.dz??1;
    normal.set(-sample.du*dz-sample.ds*dx,1,sample.du*dx-sample.ds*dz).normalize();
    const heading=Math.atan2(dx,dz)+Math.atan2(r.vu,Math.max(Math.abs(r.vs),4));
    qYaw.setFromAxisAngle(up,heading);
    if(r.grounded)qTilt.setFromUnitVectors(up,normal);else qTilt.setFromAxisAngle(vTemp.set(dz,0,-dx),clamp(-r.vy*.015,-.17,.2));
    qTilt.multiply(qYaw);m.group.position.set(point.x,r.y,point.z);m.group.quaternion.slerp(qTilt,cameraSnap?1:1-Math.exp(-dt*13));
    m.update({acknowledgement,lookSide:ack?.side||0,speed:Math.hypot(r.vs,r.vu),steer:r.steer??input.steer,charge:r.charge,tuck:r.tuck,grounded:r.grounded,vy:r.vy,impact:r.impact||0,time:sim.time||visualTime,mass:r.mass,role:r.role},dt);
    m.group.visible=Math.abs(r.s-sim.player.s)<Math.min(650,renderBudget.roadAhead+120);
    const sh=contactShadows[i],height=Math.max(0,r.y-sample.height);sh.position.set(point.x,sample.height+.025,point.z);sh.quaternion.setFromUnitVectors(up,normal);sh.scale.setScalar(1+height*.06);sh.material.opacity=clamp(.82-height*.035,.1,.82);sh.visible=m.group.visible;
  }
}
function updateCamera(dt){
  const p=sim.player,pt=coursePoint(p.s,p.u),speed=Math.hypot(p.vs,p.vu),forward=new THREE.Vector3(pt.dx??0,0,pt.dz??1);
  if(visualTime>orbitTimer&&dragPointer===null)orbit=damp(orbit,0,1.8,dt);
  forward.applyAxisAngle(up,orbit);
  const behind=mode==='title'?11.8:9.3+clamp(speed-14,0,16)*.055;
  const terrainBehind=sim.sample(Math.max(-110,p.s-behind),p.u*.7).height;
  const base=baseHeight(p.s,p.u),height=Math.max(0,p.y-base);
  desiredPos.set(pt.x-forward.x*behind+forward.z*1.35,Math.max(p.y+3.6+height*.045,terrainBehind+2.65),pt.z-forward.z*behind-forward.x*1.35);
  desiredTarget.set(pt.x+forward.x*7.8,p.y+1.25,pt.z+forward.z*7.8);
  if(mode==='title'){desiredPos.y+=1.5;desiredTarget.y+=.35;}
  if(cameraSnap){camPos.copy(desiredPos);camTarget.copy(desiredTarget);}else{camPos.lerp(desiredPos,1-Math.exp(-dt*(settings.reducedMotion?10:6.8)));camTarget.lerp(desiredTarget,1-Math.exp(-dt*9));}
  camera.position.copy(camPos);camera.lookAt(camTarget);
  const fov=mode==='title'?54:settings.reducedMotion?58:58+clamp(speed-12,0,22)*.16;
  camera.fov=damp(camera.fov,fov,3,dt);camera.updateProjectionMatrix();
  sky.position.copy(camera.position);cameraSnap=false;
}
function updateWorld(dt){
  const p=sim.player,progress=clamp(p.s/COURSE_LENGTH,0,1);
  const daylight=1-.62*Math.pow(progress,2.1);
  sky.material.uniforms.time.value=visualTime;sky.material.uniforms.daylight.value=daylight;
  water.material.uniforms.time.value=visualTime;water.material.uniforms.daylight.value=daylight;
  const fogColor=color(0xafc5c8).lerp(color(0x607f9e),1-daylight);scene.fog.color.copy(fogColor);water.material.uniforms.fogColor.value.copy(fogColor);
  ambient.intensity=1.15-.15*(1-daylight);ambient.color.copy(color(0xb6d3df).lerp(color(0x779fce),1-daylight));ambient.groundColor.copy(color(0x8e7152));
  sun.intensity=3.2*daylight+.4;sun.color.copy(color(0xffd4a1).lerp(color(0xf0ae85),1-daylight));
  const pt=coursePoint(p.s,p.u);sun.position.set(pt.x-110,p.y+80,pt.z+190);sun.target.position.set(pt.x,p.y,pt.z+25);sun.target.updateMatrixWorld();
  updateRoadBudget(p.s);
  environment.update(visualTime,p.s,daylight);
  updateSurface();updateCharacters(dt);updateCamera(dt);particles.update(dt);
  const waveCues=[];
  const sd=sim.surfaceData();
  for(let i=0;i<sd.waveCount;i++){
    const a=sd.waveA[i],b=sd.waveB[i];if(!a||!b)continue;
    const age=sim.time-a[2],center=a[0]+b[0]*age,ds=center-p.s,du=a[1]-p.u,distance=Math.hypot(ds,du);
    if(distance<70)waveCues.push({id:i,pan:clamp(-du/16,-1,1),distance,strength:clamp(Math.abs(a[3])*Math.exp(-age/5)/2,0,1)});
  }
  waveCues.sort((a,b)=>a.distance-b.distance);
  audio.update(dt,{speed:Math.hypot(p.vs,p.vu),grounded:p.grounded,charge:p.charge,airtime:sim.stats.airtime||0,progress,exchanges:(sim.stats.sharedGiven||0)+(sim.stats.sharedReceived||0),time:sim.time,waveCues:waveCues.slice(0,3)});
}
function updateHUD(){
  const p=sim.player,stats=sim.stats,speed=Math.hypot(p.vs,p.vu);
  $('speed-value').textContent=Math.round(speed*3.6);$('route-fill').style.width=`${clamp(p.s/COURSE_LENGTH,0,1)*100}%`;
  $('load-meter').classList.toggle('active',p.charge>.035&&['playing','freeride','finished'].includes(mode));$('load-fill').style.width=`${clamp(p.charge,0,1)*100}%`;$('load-word').textContent=p.charge>.85?'LET IT GO':'LOAD THE ROAD';
  const given=stats.sharedGiven||0,received=stats.sharedReceived||0;
  $('shared-label').textContent=given+received>0?`${given} passed · ${received} caught`:'A shared road';
  let idx=0;for(let i=0;i<chapters.length;i++)if(p.s>=chapters[i].s)idx=i;
  if(idx!==chapterIndex){chapterIndex=idx;const c=chapters[idx];$('chapter-kicker').textContent=c.kicker;$('chapter-name').textContent=c.name;if(idx>0&&mode==='playing'){const el=$('chapter-reveal');el.querySelector('span').textContent=c.kicker;el.querySelector('strong').textContent=c.name;el.classList.add('visible');revealUntil=visualTime+4;}}
  if(visualTime>cueUntil)$('context-cue').classList.remove('visible');if(visualTime>revealUntil)$('chapter-reveal').classList.remove('visible');if(visualTime>flashUntil)$('recovery-shade').classList.remove('active');
}
function updateDiagnostics(){
  Object.assign(diagnostics,{ready:true,mode,frame:frameCount,fps:Math.round(fps*10)/10,renderScale,quality:qualityLevel,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,time:Math.round(sim.time*100)/100,player:{s:Math.round(sim.player.s*100)/100,u:Math.round(sim.player.u*100)/100,y:Math.round(sim.player.y*100)/100,vs:Math.round(sim.player.vs*100)/100,vy:Math.round(sim.player.vy*100)/100,grounded:sim.player.grounded,charge:Math.round(sim.player.charge*100)/100},stats:sim.stats,waves:sim.waves.length,finished:sim.finished,environment:environment.stats,audio:audio.diagnostics,rendering:{device:performanceState.renderer,software:performanceState.software,reason:performanceState.reason,surface:renderBudget.cpuRoad?'CPU analytic':'GPU analytic',lod:renderBudget.lod,cpuSurfaceMs:Math.round(performanceState.cpuRoadMs*100)/100,surfaceVertices:performanceState.cpuRoadVertices,updateMs:Math.round(performanceState.updateMs*100)/100,renderSubmitMs:Math.round(performanceState.renderSubmitMs*100)/100,changes:performanceState.changes}});
  $('game').dataset.diagnostics=JSON.stringify(diagnostics);
  $('qa-panel').textContent=`${diagnostics.fps} FPS · ${diagnostics.drawCalls} draws · ${Math.round(diagnostics.triangles/1000)}k triangles · scale ${renderScale.toFixed(2)}\n${qualityLevel} · ${renderBudget.cpuRoad?'CPU':'GPU'} surface LOD ${renderBudget.lod} · surface ${diagnostics.rendering.cpuSurfaceMs} ms${performanceState.software?' · software graphics':''}\ns ${diagnostics.player.s} · u ${diagnostics.player.u} · t ${diagnostics.time} · ${mode}\naudio ${audio.diagnostics.status} · ${audio.diagnostics.activeSources} voices · ${audio.diagnostics.contextState}\n${errors.join(' | ')}`;
}
function frame(now){
  requestAnimationFrame(frame);let elapsed=(now-lastFrame)/1000;lastFrame=now;if(!Number.isFinite(elapsed)||elapsed<0)elapsed=0;let dt=Math.min(elapsed,.12);visualTime+=dt;frameCount++;
  if(!document.hidden&&elapsed>0){frameTimes.push(elapsed);frameWindowSeconds+=elapsed;while(frameTimes.length>2&&(frameTimes.length>90||frameWindowSeconds>3))frameWindowSeconds-=frameTimes.shift();fps=frameTimes.length/Math.max(.0001,frameWindowSeconds);}
  const gamepad=readGamepad();pollGamepadPause(gamepad);
  const menuPanel=mode==='title'?$('title-screen'):mode==='paused'?$('pause-panel'):mode==='settings'?$('settings-panel'):mode==='finished'?$('finish-panel'):null;
  const menuOwnsPad=menus.update(gamepad,menuPanel,{trapFocus:mode==='paused'||mode==='settings',onBack:()=>{
    if(mode==='settings')closeSettings();else if(mode==='paused')resume();else if(mode==='finished')$('keep-button').click();
  }});
  if(['playing','finished','freeride'].includes(mode)){
    pollInput(menuOwnsPad?null:gamepad);accumulator=Math.min(accumulator+dt,.1);let steps=0;while(accumulator>=1/120&&steps<12){sim.step(1/120,input);accumulator-=1/120;steps++;}handleEvents();saveTime+=dt;if(saveTime>4){saveTime=0;saveProgress();}
  }else accumulator=0;
  const updateBegin=performance.now();updateWorld(dt);performanceState.updateMs=performance.now()-updateBegin;
  hudTime+=elapsed;if(hudTime>.065){hudTime=0;updateHUD();}
  const renderBegin=performance.now();renderer.render(scene,camera);performanceState.renderSubmitMs=performance.now()-renderBegin;
  diagTime+=elapsed;if(diagTime>.5){diagTime=0;updateDiagnostics();}
  adaptRendering(now,elapsed);
}

async function bootstrap(){
  try{
    $('loading-status').textContent='Unrolling the road';
    renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false});renderer.setSize(innerWidth,innerHeight,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.setClearColor(0x9fbabc);$('canvas-host').appendChild(renderer.domElement);detectGraphicsDevice();
    scene=new THREE.Scene();scene.fog=new THREE.Fog(0xb3c6c1,250,1300);camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.12,9000);
    ambient=new THREE.HemisphereLight(0xb6d3df,0x8e7152,1.65);scene.add(ambient);
    sun=new THREE.DirectionalLight(0xffd4a1,3.6);sun.castShadow=true;sun.shadow.camera.left=-65;sun.shadow.camera.right=65;sun.shadow.camera.top=90;sun.shadow.camera.bottom=-55;sun.shadow.camera.near=2;sun.shadow.camera.far=400;sun.shadow.bias=-.00015;sun.shadow.normalBias=.12;sun.shadow.radius=2;scene.add(sun,sun.target);
    applyQuality();
    sim=new Simulation({seed:241126});audio=new SoundEngine();surfaceUniforms=makeUniforms();buildSky();buildWater();buildRoad();
    $('loading-status').textContent='Opening the harbor';
    environment=createEnvironment(THREE,scene,{length:COURSE_LENGTH,end:COURSE_END,point:coursePoint,halfWidth,baseHeight});buildRiders();particles=makeParticles();bindUI();setSettingsUI();applyQuality();
    updateWorld(1/60);renderer.compile(scene,camera);renderer.render(scene,camera);
    $('loading').classList.add('hidden');$('title-screen').classList.remove('hidden');$('continue-button').classList.toggle('hidden',!safeRead('bh-save-v1'));setMode('title');diagnostics.ready=true;updateDiagnostics();lastFrame=performance.now();requestAnimationFrame(frame);
  }catch(e){console.error(e);errors.push(String(e.stack||e));$('loading').classList.add('hidden');$('fatal-error').classList.remove('hidden');$('error-detail').textContent=`This game needs a browser with WebGL 2 graphics. ${e.message||e} You can try reloading or enabling hardware acceleration.`;$('reload-button').onclick=()=>location.reload();$('game').dataset.diagnostics=JSON.stringify(diagnostics);}
}
bootstrap();
