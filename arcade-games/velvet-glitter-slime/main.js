import * as THREE from './vendor/three.module.js';
import {createStudioLighting} from './lighting.js';
import {setupInstall} from './install.js';
import {SlimePhysics} from './slime-physics.js';
import {VelvetGarden} from './garden.js';
import {PoolBalls} from './pool-balls.js';
import {VelvetSurface} from './slime-surface.js';
import {createVelvetFX} from './slime-fx.js';
import {TouchInteraction,IdleFold} from './interaction.js';

const $=id=>document.getElementById(id);
const stage=$('stage'),canvas=$('world'),sheet=$('settings');
const SAVE_KEY='velvet-garden-v1';
const COURSE_REVISION=4;
const SOUND_REVISION=5;
const QUALITY={balanced:{resolution:44,dpr:1.5},detail:{resolution:56,dpr:1.85},battery:{resolution:36,dpr:1}};
const PALETTES={
 original:['#6925d9','#e826a4','#234fea'],
 moon:['#294cdc','#87bbf2','#7164ce'],
 pearl:['#b3afc4','#f0e7dd','#7e90b4']
};
let stored=null;
try{stored=JSON.parse(localStorage.getItem(SAVE_KEY));}catch{}
const prefs={palette:'original',contrast:false,closeView:true,sound:true,haptics:true,autoFold:true,quality:'balanced'};
if(stored?.version===1&&stored.prefs){
 const v=stored.prefs;
 if(PALETTES[v.palette])prefs.palette=v.palette;
 if(QUALITY[v.quality])prefs.quality=v.quality;
 for(const key of ['contrast','closeView','sound','haptics','autoFold'])if(typeof v[key]==='boolean')prefs[key]=v[key];
}
// The new recall sound starts enabled once; later deliberate mute choices persist.
if(stored?.soundRevision!==SOUND_REVISION)prefs.sound=true;
// Adopt the requested close default once for existing players too. Subsequent
// deliberate camera choices still persist.
if(stored?.viewRevision!==COURSE_REVISION)prefs.closeView=true;
let ready=false,failed=false,stay=false,stayZ=0,last=0,raf=0;
let renderer,scene,camera,physics,garden,balls,environment,contactShadow,surface,fx,wet,lighting,touch,idle,keyboardTarget=null;
let center=new THREE.Vector3(),cameraZ=0,cameraX=0,halfWidth=4.55,aspect=1;
let furthest=0,saveTimer=0,frameAverage=16.7,slowFrames=0,adaptive=false;
let seed=Number.isInteger(stored?.seed)?stored.seed:46191;
const mobile=matchMedia('(pointer:coarse)').matches;
const reducedMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
const keys=new Set(),contacts=new Set();
const sounds=createSounds();

let lastHaptic=0;
function vibrate(ms=10){
 const now=performance.now();if(prefs.haptics&&navigator.vibrate&&now-lastHaptic>90){navigator.vibrate(ms);lastHaptic=now;}
}
function save(){
 if(!physics||!ready)return;
 try{
  localStorage.setItem(SAVE_KEY,JSON.stringify({version:1,courseRevision:COURSE_REVISION,viewRevision:COURSE_REVISION,soundRevision:SOUND_REVISION,seed,prefs,furthest,physics:physics.serialize(),balls:balls.serialize()}));
  $('saveNote').textContent='Saved on this device.';
 }catch{$('saveNote').textContent='Saving is unavailable in this browser.';}
}
function releaseAll(){
 idle?.interrupt();touch?.clear();
 const ids=[...contacts];contacts.clear();
 for(const id of ids)try{canvas.releasePointerCapture(id);}catch{}
 keys.clear();keyboardTarget=null;physics?.endGrab();sounds.rub(0);
}
function stopForOverlay(){releaseAll();save();last=0;}
function updateSettings(){
 for(const key of ['contrast','closeView','sound','haptics','autoFold'])$(key).checked=prefs[key];
 $('stay').checked=stay;$('quality').value=prefs.quality;
 document.body.classList.toggle('high-contrast',prefs.contrast);
 for(const button of document.querySelectorAll('[data-palette]')){
  const selected=button.dataset.palette===prefs.palette;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));
 }
 if(surface){
  const colors=PALETTES[prefs.palette],u=surface.material.userData.slimeUniforms;
  u.uPigmentA.value.set(colors[0]);u.uPigmentB.value.set(colors[1]);u.uPigmentC.value.set(colors[2]);
  surface.material.attenuationColor.set(prefs.palette==='pearl'?'#ddd9e7':prefs.palette==='moon'?'#8eaee6':'#a58be7');
 }
 if(garden){
  const m=garden.materials;
  m.porcelain.color.set(prefs.contrast?'#ffffff':'#faf6ed');
  m.rail.color.set('#ffffff');
  m.glass.color.set(prefs.contrast?'#69716c':'#39403e');
  m.gold.color.set(prefs.contrast?'#e0d5b5':'#b3a17e');
 }
 if(!prefs.sound)sounds.rub(0);
}
function applyQuality(){
 if(!renderer||!surface)return;
 adaptive=false;slowFrames=0;
 const quality=QUALITY[prefs.quality];
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,quality.dpr));
 surface.setResolution(quality.resolution);
 renderer.shadowMap.enabled=true;
 const mapSize=prefs.quality==='battery'?1024:2048;
 if(lighting.key.shadow.mapSize.x!==mapSize){
  lighting.key.shadow.mapSize.set(mapSize,mapSize);lighting.key.shadow.map?.dispose();lighting.key.shadow.map=null;
 }
 resize();fx?.resize();
 $('qualityNote').textContent=prefs.quality==='detail'?'Finer detail uses more battery.':prefs.quality==='battery'?'Lighter detail saves power.':'Adapts to keep touch responsive.';
}
function resize(){
 if(!renderer||!camera)return;
 const rect=stage.getBoundingClientRect();
 aspect=Math.max(.35,rect.width/Math.max(1,rect.height));
 renderer.setSize(rect.width,rect.height,false);updateCamera(0,true);last=0;
}
function updateCamera(dt,snap=false){
 const follow=snap?1:1-Math.exp(-dt*(reducedMotion?10:4));
 if(!stay)cameraZ+=(center.z-cameraZ)*follow;
 const targetX=prefs.closeView?THREE.MathUtils.clamp(center.x*.48,-1.4,1.4):0;
 cameraX+=(targetX-cameraX)*follow;
 const targetWidth=prefs.closeView?4.55:5.9;
 halfWidth+=(targetWidth-halfWidth)*(snap?1:1-Math.exp(-dt*5));
 const hh=Math.max(5.8,halfWidth/aspect),hw=hh*aspect;
 camera.left=-hw;camera.right=hw;camera.top=hh;camera.bottom=-hh;camera.updateProjectionMatrix();
 const lead=aspect>1.3?1.3:2.7;
 camera.position.set(cameraX,14,cameraZ+10.4-lead);
 camera.lookAt(cameraX,.45,cameraZ-lead);camera.updateMatrixWorld();
}
function pointerDown(e){
 if(!ready||failed||sheet.open||e.button>0)return;
 e.preventDefault();idle.interrupt();sounds.unlock();canvas.focus({preventScroll:true});
 contacts.add(e.pointerId);try{canvas.setPointerCapture(e.pointerId);}catch{}
 if(touch.begin(e.pointerId,e.clientX,e.clientY,contacts.size>1)){vibrate(8);sounds.pop(.18);}
}
function pointerMove(e){
 if(!contacts.has(e.pointerId))return;e.preventDefault();touch.move(e.pointerId,e.clientX,e.clientY);
}
function pointerUp(e,cancelled=false){
 if(!contacts.delete(e.pointerId))return;
 const result=touch.end(e.pointerId,cancelled);idle.interrupt();
 try{canvas.releasePointerCapture(e.pointerId);}catch{}
 if(result?.tap){physics.poke(result.point);sounds.pop(.55);vibrate(14);}
 else if(result&&!cancelled){sounds.pop(.25);vibrate(6);}
 save();
}
function fold(){
 if(!ready)return;releaseAll();sounds.unlock();physics.fold();
}
function pointIntersects(point,o,skin=.22){
 if(o.type==='sphere')return Math.hypot(point.x-o.x,point.y-o.y,point.z-o.z)<o.r+skin;
 if(point.y>o.height+skin||point.y<(o.bottom??.16)-skin)return false;
 let x=o.x,z=o.z;
 if(o.type==='bar'){const dx=o.bx-o.ax,dz=o.bz-o.az,t=THREE.MathUtils.clamp(((point.x-o.ax)*dx+(point.z-o.az)*dz)/(dx*dx+dz*dz||1),0,1);x=o.ax+dx*t;z=o.az+dz*t;}
 return Math.hypot(point.x-x,point.z-z)<o.r+skin;
}
function clearRestPoint(origin=center,range=5){
 const point={x:0,y:0,z:0};
 // Choose only an actually valid reset pose. A soft distance penalty could
 // otherwise prefer a nearby intersection over clear floor further away.
 for(const extent of [range,range+8,range+16]){
  let best=null,score=Infinity;
  for(let dz=-extent;dz<=extent;dz+=.5){
   const z=Math.min(3.3,origin.z+dz),colliders=environment.getColliders(z,physics.time);
   for(let x=-3.5;x<=3.50001;x+=.25){
    const candidate=(x-origin.x)**2+(z-origin.z)**2;if(candidate>=score)continue;
    const clear=physics.particles.every(p=>{
     point.x=p.rest.x+x;point.y=Math.max(.405,p.rest.y);point.z=p.rest.z+z;
     return !colliders.some(o=>pointIntersects(point,o,.24));
    });
    if(clear){score=candidate;best={x,z};}
   }
  }
  if(best)return best;
 }
 return null;
}
function intersectsNewCourse(){
 const colliders=environment.getColliders(center.z,physics.time);
 return physics.particles.some(p=>colliders.some(o=>pointIntersects(p.pos,o,.20)));
}
function recall(){
 if(!ready||failed)return;
 idle.interrupt();sounds.unlock();
 const result=physics.recall();
 if(result){sounds.recall(result.count/physics.particles.length);vibrate(14);}
 canvas.focus({preventScroll:true});
}
function updateRecall(){
 const button=$('recallButton');if(!button)return;
 button.classList.toggle('has-slime',physics.detachedCount>0);button.classList.toggle('recalling',physics.recalling);
 button.setAttribute('aria-label',physics.recalling?'Recalling slime':'Recall all slime');
 button.setAttribute('aria-disabled',String(physics.recalling));
 button.style.setProperty('--missing',String(physics.detachedCount/physics.particles.length));
}
function gather(){
 const best=clearRestPoint();
 if(!best)return;
 releaseAll();physics.reset(best.x,best.z);fx.clear();wet.clear();physics.getCenter(center);
 if(stay)stayZ=center.z;save();sheet.close();vibrate(10);
}
function freshGarden(){
 releaseAll();garden.dispose();balls.dispose();seed=(Math.random()*0x7fffffff)|0;garden=new VelvetGarden(scene,seed);balls=new PoolBalls(scene,seed);
 physics.reset();physics.getCenter(center);balls.ensure(center.z,garden,physics.time);balls.updateVisuals();contactShadow.update(physics.particles);fx.clear();wet.dispose();wet=createWetTrail(garden);
 cameraZ=center.z;cameraX=0;furthest=0;stay=false;updateSettings();save();sheet.close();updateCamera(0,true);
}
function bindUI(){
 $('menuButton').onclick=()=>{stopForOverlay();sheet.showModal();};
 $('recallButton').onclick=recall;
 $('closeSettings').onclick=()=>sheet.close();
 sheet.addEventListener('close',()=>{idle.interrupt();last=0;save();});
 sheet.addEventListener('click',e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)sheet.close();}});
 for(const key of ['contrast','closeView','sound','haptics','autoFold'])$(key).onchange=()=>{
  prefs[key]=$(key).checked;if(key==='sound')sounds.unlock();idle.interrupt();updateSettings();save();
 };
 $('stay').onchange=()=>{stay=$('stay').checked;stayZ=center.z;releaseAll();save();};
 $('quality').onchange=()=>{prefs.quality=$('quality').value;applyQuality();save();};
 for(const button of document.querySelectorAll('[data-palette]'))button.onclick=()=>{prefs.palette=button.dataset.palette;updateSettings();save();};
 $('gatherButton').onclick=gather;$('freshButton').onclick=freshGarden;
 canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);
 canvas.addEventListener('pointerup',e=>pointerUp(e));canvas.addEventListener('pointercancel',e=>pointerUp(e,true));
 canvas.addEventListener('lostpointercapture',e=>{if(contacts.has(e.pointerId))pointerUp(e,true);});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('keydown',e=>{
  if(sheet.open||failed)return;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();
  if(e.repeat)return;
  if(e.key===' '){idle.interrupt();physics.poke(physics.getCenter());sounds.unlock();sounds.pop(.5);}
  else if(e.key.toLowerCase()==='f')fold();
  else if(e.key.toLowerCase()==='r')recall();
  else if(e.key==='Escape'){$('menuButton').click();}
  else if(e.key.startsWith('Arrow')){idle.interrupt();keys.add(e.key);}
 });
 canvas.addEventListener('keyup',e=>{if(keys.delete(e.key)&&!keys.size){physics.endGrab('keyboard');keyboardTarget=null;idle.interrupt();}});
 window.addEventListener('blur',stopForOverlay);
 window.addEventListener('orientationchange',()=>{releaseAll();last=0;resize();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopForOverlay();idle.interrupt();last=0;});
 window.addEventListener('pagehide',save);
 new ResizeObserver(resize).observe(stage);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();save();fail('Your phone paused the 3D graphics. Reload to return to your saved garden.');});
}
function updateKeyboard(dt){
 if(!keys.size){keyboardTarget=null;return;}
 if(!keyboardTarget){keyboardTarget=physics.getCenter();physics.beginGrab(keyboardTarget,'keyboard');}
 keyboardTarget.x+=((keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0))*dt*2.4*physics.mobility;
 keyboardTarget.z+=((keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0))*dt*2.4*physics.mobility;
 keyboardTarget.x=THREE.MathUtils.clamp(keyboardTarget.x,-4.8,4.8);
 keyboardTarget.z=Math.min(3.4,keyboardTarget.z);
 if(stay)keyboardTarget.z=THREE.MathUtils.clamp(keyboardTarget.z,stayZ-4.6,Math.min(3.4,stayZ+4.6));
 physics.moveGrab(keyboardTarget,'keyboard');
}
function fail(message){
 failed=true;ready=false;cancelAnimationFrame(raf);releaseAll();
 $('loading').hidden=true;$('unsupported').hidden=false;
 if(message)$('supportMessage').textContent=message;
}
function animate(now){
 raf=requestAnimationFrame(animate);
 if(failed||document.hidden||sheet.open){last=0;return;}
 const dt=last?Math.min(.06,(now-last)/1000):1/60;last=now;
 frameAverage=frameAverage*.98+dt*1000*.02;
 updateKeyboard(dt);touch.update(dt);
 idle.update(dt,{enabled:prefs.autoFold,busy:contacts.size>0||keys.size>0||physics.recalling});
 physics.update(dt);physics.getCenter(center);garden.update(center.z,physics.time);updateRecall();
 surface.update(environment.getColliders(center.z,physics.time));balls.updateVisuals();contactShadow.update(physics.particles);
 surface.material.userData.slimeUniforms.uSlimeTime.value=physics.time;
 fx.update(dt,physics.time);wet.update(dt,center.z,physics.particles);
 updateCamera(dt);lighting.update(camera);
 furthest=Math.max(furthest,garden.getSection(center.z).index);
 sounds.rub(physics.grabbing?Math.min(1,.20+physics.particles.reduce((a,p)=>a+p.vel.length(),0)/180):0);
 if(prefs.quality==='balanced'&&!adaptive&&physics.time>7){
  if(frameAverage>33)slowFrames++;else slowFrames=Math.max(0,slowFrames-2);
  if(slowFrames>110){adaptive=true;surface.setResolution(38);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.15));resize();fx.resize();}
 }
 renderer.render(scene,camera);saveTimer+=dt;if(saveTimer>4){saveTimer=0;save();}
}
async function boot(){
 try{
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
  if(!gl){fail();return;}
  renderer=new THREE.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false});
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color('#181a1a');scene.fog=new THREE.FogExp2('#181a1a',.009);
  camera=new THREE.OrthographicCamera(-6,6,10,-10,.1,120);lighting=createStudioLighting(scene,renderer);
  physics=new SlimePhysics();garden=new VelvetGarden(scene,seed);balls=new PoolBalls(scene,seed);
  const ballCenter=new THREE.Vector3();
  environment={
   get bounds(){return garden.bounds;},
   beginStep(dt,time){balls.step(dt,time,physics.getCenter(ballCenter).z,garden);},
   getColliders(z,time){return [...garden.getColliders(z,time),...balls.getColliders(z)];},
   applyColliderImpulse(id,impulse){balls.applyImpulse(id,impulse);}
  };
  physics.setEnvironment(environment);
  if(stored?.version===1&&physics.restore(stored.physics)){
   furthest=Number.isFinite(stored.furthest)?Math.max(0,stored.furthest):0;
   if(stored.courseRevision===COURSE_REVISION)balls.restore(stored.balls);
  }
  physics.getCenter(center);cameraZ=center.z;stayZ=center.z;
  balls.ensure(center.z,garden,physics.time);balls.updateVisuals();
  if(stored?.courseRevision!==COURSE_REVISION&&intersectsNewCourse()){
   const p=clearRestPoint(center,9);if(p)physics.reset(p.x,p.z);physics.getCenter(center);cameraZ=center.z;stayZ=center.z;
  }
  contactShadow=createContactShadow(scene,physics.particles.length);contactShadow.update(physics.particles);
  surface=new VelvetSurface(physics,QUALITY[prefs.quality].resolution);scene.add(surface.mesh);wet=createWetTrail(garden);
  surface.update(environment.getColliders(center.z,physics.time));
  fx=createVelvetFX(scene,physics,renderer,mobile,p=>surface.densityAt(p));
  physics.onRecallMerge=(point,count,complete)=>{fx.burst(point,Math.min(28,5+count*2));sounds.merge(Math.min(1,.3+count*.10));if(complete){vibrate(24);save();}};
  touch=new TouchInteraction({physics,camera,canvas,surface,getCenter:()=>center,getZBounds:()=>({min:stay?stayZ-4.6:-Infinity,max:stay?Math.min(3.4,stayZ+4.6):3.4}),coarse:mobile,onGrip:()=>vibrate(12)});
  idle=new IdleFold(physics);
  bindUI();applyQuality();updateSettings();updateCamera(0,true);lighting.update(camera);garden.update(center.z,physics.time);
  await Promise.all([garden.materialsReady,lighting.ready]);
  renderer.debug.onShaderError=(gl,program,vs,fs)=>{
   console.error('Velvet Garden shader compilation:',gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs));
   fail('The 3D material couldn’t start in this browser. Try updating your browser and reloading.');
  };
  renderer.render(scene,camera);if(failed)return;
  ready=true;document.body.dataset.ready='true';$('loading').hidden=true;$('unsupported').hidden=true;
  last=0;raf=requestAnimationFrame(animate);
  if(!window.__VELVET_OFFLINE__&&'serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
 }catch(error){console.error('Velvet Garden could not start',error);fail('The garden couldn’t start. Reload the page, or open the link directly in Chrome on your phone.');}
}
function createContactShadow(scene,count){
 const geometry=new THREE.PlaneGeometry(1,1),strength=new THREE.InstancedBufferAttribute(new Float32Array(count),1);
 geometry.setAttribute('shadowStrength',strength);
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
  vertexShader:'attribute float shadowStrength;varying vec2 vUv;varying float vStrength;void main(){vUv=uv;vStrength=shadowStrength;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 vUv;varying float vStrength;void main(){vec2 p=vUv*2.-1.;float r=dot(p,p);float a=exp(-r*3.5)*(1.-smoothstep(.35,1.,r))*vStrength;gl_FragColor=vec4(.025,.022,.019,a);}'
 });
 const mesh=new THREE.InstancedMesh(geometry,material,count);mesh.name='Soft slime contact shadows';mesh.frustumCulled=false;mesh.renderOrder=1;
 mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);strength.setUsage(THREE.DynamicDrawUsage);scene.add(mesh);
 const dummy=new THREE.Object3D();dummy.rotation.x=-Math.PI/2;
 return {update(particles){
  for(let i=0;i<particles.length;i++){
   const p=particles[i],height=Math.max(0,p.pos.y-.4),radius=p.radius*2.3+height*.34;
   dummy.position.set(p.pos.x+height*.22,.167,p.pos.z-height*.2);dummy.scale.set(radius*2,radius*1.8,1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
   strength.setX(i,.13*Math.exp(-height*1.1));
  }
  mesh.instanceMatrix.needsUpdate=true;strength.needsUpdate=true;
 }};
}
function createWetTrail(garden){
 const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');
 const buffer=document.createElement('canvas');buffer.width=buffer.height=512;const bctx=buffer.getContext('2d');
 const texture=new THREE.CanvasTexture(c);texture.minFilter=texture.magFilter=THREE.LinearFilter;
 let origin=Math.round(center.z/4)*4,acc=0;
 const uOrigin={value:origin};
 const material=garden.materials.velvet,previous=material.onBeforeCompile;
 material.onBeforeCompile=shader=>{
  previous(shader);
  shader.uniforms.uGardenWet={value:texture};shader.uniforms.uWetOrigin=uOrigin;
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uGardenWet;\nuniform float uWetOrigin;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nvec2 wetUV=vec2(vGardenWorld.x/12.+.5,.5-(vGardenWorld.z-uWetOrigin)/24.);\nfloat wet=(wetUV.x>0.&&wetUV.x<1.&&wetUV.y>0.&&wetUV.y<1.)?texture2D(uGardenWet,wetUV).r:0.;\nroughnessFactor=max(.25,roughnessFactor-wet*.48);\ndiffuseColor.rgb*=1.-wet*.24;');
 };
 material.customProgramCacheKey=()=> 'velvet-garden-wet-v1';
 function clear(){ctx.fillStyle='#000';ctx.fillRect(0,0,512,512);texture.needsUpdate=true;}
 clear();
 return {
  update(dt,z,particles){
   acc+=dt;if(acc<.10)return;const tick=acc;acc=0;
   const next=Math.round(z/4)*4;
   if(next!==origin){
    bctx.clearRect(0,0,512,512);bctx.drawImage(c,0,0);clear();
    ctx.drawImage(buffer,0,-(next-origin)/24*512);origin=next;uOrigin.value=origin;
   }
   ctx.fillStyle='rgba(0,0,0,'+Math.min(.4,tick*.072)+')';ctx.fillRect(0,0,512,512);
   for(let i=0;i<particles.length;i+=2){
    const p=particles[i].pos;if(p.y>.56)continue;
    const x=(p.x/12+.5)*512,y=(.5+(p.z-origin)/24)*512,r=13;
    const grad=ctx.createRadialGradient(x,y,1,x,y,r);grad.addColorStop(0,'rgba(255,255,255,.20)');grad.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2);
   }
   texture.needsUpdate=true;
  },clear,dispose(){texture.dispose();}
 };
}
function createSounds(){
 let context=null,master=null,rubGain=null,filter=null,lastPop=0,lastMerge=-1,noiseBuffer=null;
 function unlock(){
  if(!prefs.sound)return;
  try{
   if(!context){
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
    context=new Audio();master=context.createGain();master.gain.value=.20;master.connect(context.destination);
    const buffer=context.createBuffer(1,context.sampleRate*2,context.sampleRate),data=buffer.getChannelData(0);
    let brown=0;for(let i=0;i<data.length;i++){brown=(brown+(Math.random()*2-1)*.02)/1.02;data[i]=brown*3;}
    noiseBuffer=buffer;
    const noise=context.createBufferSource();noise.buffer=buffer;noise.loop=true;
    filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=600;
    rubGain=context.createGain();rubGain.gain.value=0;noise.connect(filter);filter.connect(rubGain);rubGain.connect(master);noise.start();
   }
   if(context.state==='suspended')context.resume().catch(()=>{});
  }catch{}
 }
 function wetSound(strength,collecting=false){
  if(!prefs.sound||!context||!noiseBuffer)return;
  const t=context.currentTime,duration=collecting?.7:.28;
  const noise=context.createBufferSource(),band=context.createBiquadFilter(),gain=context.createGain();
  noise.buffer=noiseBuffer;band.type=collecting?'bandpass':'lowpass';band.Q.value=collecting?.65:1.4;
  band.frequency.setValueAtTime(collecting?220:1100,t);
  band.frequency.exponentialRampToValueAtTime(collecting?1450:180,t+duration*.72);
  band.frequency.exponentialRampToValueAtTime(90,t+duration);
  gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime((collecting?.65:.72)*strength+.001,t+(collecting?.18:.022));gain.gain.exponentialRampToValueAtTime(.001,t+duration);
  noise.connect(band);band.connect(gain);gain.connect(master);noise.start(t,.3);noise.stop(t+duration+.02);
  noise.onended=()=>{noise.disconnect();band.disconnect();gain.disconnect();};
  if(!collecting){
   const oscillator=context.createOscillator(),body=context.createGain();oscillator.type='sine';
   oscillator.frequency.setValueAtTime(155,t);oscillator.frequency.exponentialRampToValueAtTime(42,t+.19);
   body.gain.setValueAtTime(.001,t);body.gain.exponentialRampToValueAtTime(.48*strength+.001,t+.012);body.gain.exponentialRampToValueAtTime(.001,t+.24);
   oscillator.connect(body);body.connect(master);oscillator.start(t);oscillator.stop(t+.26);oscillator.onended=()=>{oscillator.disconnect();body.disconnect();};
  }
 }
 return {
  unlock,
  recall(amount){wetSound(.45+amount*.55,true);},
  merge(amount){if(!context||context.currentTime-lastMerge<.095)return;lastMerge=context.currentTime;wetSound(amount,false);},
  rub(amount){if(!context||!rubGain)return;const a=prefs.sound?amount:0;rubGain.gain.setTargetAtTime(a*.22,context.currentTime,.10);filter.frequency.setTargetAtTime(250+a*800,context.currentTime,.12);},
  pop(strength=.4){
   if(!prefs.sound||!context)return;
   const t=context.currentTime;if(t-lastPop<.065)return;lastPop=t;
   const oscillator=context.createOscillator(),gain=context.createGain();oscillator.type='sine';
   oscillator.frequency.setValueAtTime(110+Math.random()*60,t);oscillator.frequency.exponentialRampToValueAtTime(45,t+.16);
   gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.3*strength+.001,t+.012);gain.gain.exponentialRampToValueAtTime(.001,t+.19);
   oscillator.connect(gain);gain.connect(master);oscillator.start(t);oscillator.stop(t+.21);oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
  }
 };
}
setupInstall();
if(window.__VELVET_OFFLINE__&&$('fallbackDownload'))$('fallbackDownload').hidden=true;
updateSettings();
boot();