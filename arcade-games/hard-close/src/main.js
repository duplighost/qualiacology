import * as THREE from '../vendor/three.module.js';
import {buildLevel} from './levels.js';
import {GameSimulation,edgePosition,edgeVelocity,launchVelocity,PHYSICS} from './simulation.js';
import {InputController} from './input.js';
import {screenToWorld,cameraPose} from './camera-input.js';
import {RenderInterpolator} from './interpolation.js';
import {createRouteDriver} from './demo-driver.js';
import {createEnvironment} from './environment.js';

const $=id=>document.getElementById(id);
const show=(id,yes)=>$(id)?.classList.toggle('hidden',!yes);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const params=new URLSearchParams(location.search);
// The complete depot is the default. The short course remains available for learning and QA.
const level=buildLevel({prototype:params.has('lab')});
const sim=new GameSimulation(level);
const interpolation=new RenderInterpolator();
const demoDriver=createRouteDriver({edgePosition,edgeVelocity,launchVelocity,physics:PHYSICS,fastReturn:true});
let demonstrating=false,demoSpeed=1;
const saveKey=`hard-close:checkpoint:v2:${level.prototype?'lab':'route'}`;
const bestKey=`hard-close:best:v2:${level.prototype?'lab':'route'}`;
const getStored=(key,fallback=null)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const setStored=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
const deleteStored=key=>{try{localStorage.removeItem(key);}catch{}};
const options={volume:.65,muted:false,visualQuality:'auto',reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,...getStored('hard-close:options:v1',{})};
if(!['auto','performance','quality'].includes(options.visualQuality))options.visualQuality='auto';
let renderer,scene,camera,world,audio,controls,ready=false,last=performance.now(),accumulator=0,toastUntil=0,lastHud=0,menuFromTitle=false,lastCheckpoint=null,finishShown=false;
let frameTimes=[],quality='high',qualityChecked=false,pendingPressed=false,pendingReleased=false,renderFrames=0,contextLost=false;
let shake=0,landingDip=0,currentFov=50;
const cameraPosition=new THREE.Vector3(28,29,-26),cameraLook=new THREE.Vector3(-1,2,23);
const temp=new THREE.Vector3();
let sun,sunTarget;
const debug={version:'0.6.0',frames:0,events:{},lastEvent:null,errors:[],fps:0,p95:0,lastFrameMs:0,stalls:0,lastInput:null,screenInput:null,workMs:0,maxWorkMs:0};
const timeString=(t,precise=false)=>{t=Math.max(0,t);const m=Math.floor(t/60),s=Math.floor(t%60);return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}${precise?'.'+Math.floor((t%1)*10):''}`;};

function fail(err){
  console.error(err);debug.errors.push(String(err?.message||err));show('boot',false);show('error-screen',true);$('error-message').textContent=err?.message?.includes('WebGL')?'This browser could not start WebGL 2. Try enabling hardware acceleration or opening the game in a current desktop or mobile browser.':`The game hit a loading problem: ${err?.message||err}. Refresh to try again.`;
}
window.addEventListener('error',e=>{debug.errors.push(e.message);if(!ready)fail(e.error||new Error(e.message));});
window.addEventListener('unhandledrejection',e=>{debug.errors.push(String(e.reason));if(!ready)fail(e.reason);});
$('reload').onclick=()=>location.reload();

function saveOptions(){setStored('hard-close:options:v1',options);}
function applyAudioOptions(){audio?.setVolume(options.volume);audio?.setMuted(options.muted);$('sound').textContent=options.muted?'SOUND OFF':'SOUND ON';$('sound').setAttribute('aria-label',options.muted?'Unmute sound':'Mute sound');$('title-sound').textContent=options.muted?'Sound off':'Sound on';$('volume').value=String(Math.round(options.volume*100));$('reduced-motion').checked=options.reducedMotion;}
function toggleSound(){options.muted=!options.muted;audio?.start();applyAudioOptions();saveOptions();if(controls?.active)$('game').focus({preventScroll:true});}
function toast(text,duration=2){$('event-toast').textContent=text;$('event-toast').classList.add('visible');toastUntil=performance.now()+duration*1000;}

function startGame(practice=false,resume=false,watch=false){
  if(!ready)return;
  if(watch)practice=true;
  demonstrating=watch;document.body.classList.toggle('is-demo',watch);demoSpeed=1;show('demo-controls',watch);$('demo-speed').textContent='1× SPEED';
  menuFromTitle=false;$('pause-title').textContent='SHIFT PAUSED';$('resume').textContent='BACK TO IT';show('retry',true);show('restart',true);show('pause-title-return',true);
  if(resume&&!sim.restoreSaved(getStored(saveKey)))sim.start(practice);else if(!resume)sim.start(practice);
  demoDriver.reset(sim);interpolation.reset(sim.state);audio.start();audio.setPaused(false);applyAudioOptions();controls.reset();controls.active=!watch;finishShown=false;lastCheckpoint=null;pendingPressed=false;pendingReleased=false;accumulator=0;
  shake=0;landingDip=0;updateCamera(sim.state,0,true);
  show('title-screen',false);show('pause-screen',false);show('result-screen',false);show('hud',true);$('game').focus({preventScroll:true});
  updateHud(performance.now());
  toast(watch?'WATCH THE SWING. TAKE OVER ANYTIME.':sim.state.phase==='return'?'STAFF EXIT IS OPEN':'LAST SHIFT. MAKE IT OUT.',2.2);
}
function pause(force){
  if(!ready)return;
  if(sim.state.mode==='title'){if(menuFromTitle)closePause();else openControls();return;}
  if(sim.state.mode==='won'){show('result-screen',true);controls.reset();controls.active=false;$('replay').focus();return;}
  const paused=force===true||sim.state.mode==='playing';
  sim.pause(paused);controls.reset();controls.active=!paused&&!demonstrating;pendingPressed=false;pendingReleased=false;audio.setPaused(paused);show('pause-screen',paused);menuFromTitle=false;
  if(paused)$('resume').focus();else $('game').focus({preventScroll:true});
}
function openControls(){menuFromTitle=true;show('pause-screen',true);$('pause-title').textContent='HOW TO MOVE';$('resume').textContent='GOT IT';show('retry',false);show('restart',false);show('pause-title-return',false);$('resume').focus();}
function closePause(){
  if(menuFromTitle){show('pause-screen',false);menuFromTitle=false;$('pause-title').textContent='SHIFT PAUSED';$('resume').textContent='BACK TO IT';show('retry',true);show('restart',true);show('pause-title-return',true);$('start').focus();return;}
  pause(false);
}
function retry(){if(!ready||sim.state.mode==='title')return;sim.retry();interpolation.reset(sim.state);demoDriver.reset(sim);controls.reset();controls.active=!demonstrating;pendingPressed=false;pendingReleased=false;shake=0;landingDip=0;updateCamera(sim.state,0,true);audio.setPaused(false);show('pause-screen',false);show('result-screen',false);finishShown=false;toast('BACK ON YOUR FEET',1);}

$('start').onclick=()=>startGame(false);$('practice').onclick=()=>startGame(true);$('resume-save').onclick=()=>startGame(false,true);
$('title-controls').onclick=openControls;$('title-sound').onclick=toggleSound;$('sound').onclick=toggleSound;$('pause-button').onclick=()=>pause();$('resume').onclick=closePause;$('retry').onclick=retry;
$('restart').onclick=()=>startGame(sim.state.practice);$('replay').onclick=()=>startGame(false);$('result-practice').onclick=()=>startGame(true);$('explore-yard').onclick=()=>{demonstrating=false;document.body.classList.remove('is-demo');show('demo-controls',false);show('result-screen',false);controls.active=true;$('game').focus();};
$('watch-demo').onclick=()=>startGame(true,false,true);
$('demo-speed').onclick=()=>{demoSpeed=demoSpeed===1?8:1;$('demo-speed').textContent=`${demoSpeed}× SPEED`;};
$('demo-takeover').onclick=()=>{demonstrating=false;document.body.classList.remove('is-demo');show('demo-controls',false);controls.reset();controls.active=sim.state.mode==='playing';pendingPressed=false;pendingReleased=false;accumulator=0;$('game').focus();toast(sim.state.player.attached?'YOUR GRIP. YOUR TIMING.':'YOUR SHIFT NOW.',1.8);};
function returnToTitle(){demonstrating=false;menuFromTitle=false;document.body.classList.remove('is-demo');show('demo-controls',false);sim.resetState();interpolation.reset(sim.state);controls.reset();controls.active=false;audio.setPaused(false);show('hud',false);show('result-screen',false);show('pause-screen',false);show('title-screen',true);show('resume-save',!!getStored(saveKey));$('start').focus();}
$('demo-exit').onclick=returnToTitle;$('pause-title-return').onclick=returnToTitle;$('result-title-return').onclick=returnToTitle;
$('volume').oninput=e=>{options.volume=Number(e.target.value)/100;audio?.setVolume(options.volume);saveOptions();};
$('reduced-motion').onchange=e=>{options.reducedMotion=e.target.checked;saveOptions();};
$('visual-quality').onchange=e=>{options.visualQuality=e.target.value;qualityChecked=options.visualQuality!=='auto';frameTimes=[];setQuality(options.visualQuality==='performance'?'low':'high');saveOptions();};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('game-shell').requestFullscreen();}catch{toast('FULLSCREEN IS UNAVAILABLE IN THIS BROWSER',2);}};
document.addEventListener('fullscreenchange',()=>{$('fullscreen').textContent=document.fullscreenElement?'Exit fullscreen':'Enter fullscreen';resize();});

function makeSky(){
  const geo=new THREE.SphereGeometry(850,24,12);
  const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:{value:new THREE.Color('#7fadb9')},bottom:{value:new THREE.Color('#eed3ab')},sunDirection:{value:new THREE.Vector3(-.45,.48,-.5).normalize()}},vertexShader:'varying vec3 vDir; void main(){vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 vDir;uniform vec3 top;uniform vec3 bottom;uniform vec3 sunDirection;void main(){vec3 d=normalize(vDir);float h=pow(max(d.y+.12,0.),.42);vec3 c=mix(bottom,top,clamp(h,0.,1.));float s=max(dot(d,sunDirection),0.);c+=vec3(1.,.66,.32)*pow(s,65.)*.32;c+=vec3(1.,.87,.63)*pow(s,1800.);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>}',fog:false});
  const sky=new THREE.Mesh(geo,mat);sky.position.z=level.length*.4;sky.renderOrder=-100;scene.add(sky);
}
function resize(){
  if(!renderer)return;const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
}
function setQuality(next){
  quality=next;renderer.setPixelRatio(Math.min(devicePixelRatio,next==='low'?1.05:innerWidth<800?1.35:1.65));world.setQuality?.(next);
  const size=next==='low'?1024:2048;if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.set(size,size);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
  resize();
}

function event(e){
  debug.events[e.type]=(debug.events[e.type]||0)+1;debug.lastEvent=e.type;audio.event(e);world.onEvent?.(e);
  if(e.type==='grab'){if(sim.state.grabs<=2)toast('GRIP. PUMP. RELEASE.',1.1);controls.rumble(.12,38);}
  if(e.type==='release'){shake=Math.max(shake,.045);controls.rumble(.16,55);}
  if(e.type==='land'){landingDip=Math.max(landingDip,e.strength*.35);shake=Math.max(shake,e.strength*.11);controls.rumble(e.strength*.25,55);}
  if(e.type==='slam'){shake=.24;toast(e.doorId==='main-drive'?'THE MAIN DRIVE GIVES':'SHUTTER HELD OPEN',2);controls.rumble(.45,140);}
  if(e.type==='checkpoint'){toast(sim.state.phase==='return'?'ONE BAY CLOSER':'SAFE LANDING',1.2);}
  if(e.type==='fall'){toast('BACK ON YOUR FEET',1.15);controls.reset();pendingPressed=false;pendingReleased=false;shake=0;landingDip=0;updateCamera(sim.state,0,true);}
  if(e.type==='turnaround'){toast('STAFF EXIT UNLOCKED\nGO BACK THE WAY YOU CHANGED',4);}
  if(e.type==='finish')finish();
}
function finish(){
  if(finishShown)return;finishShown=true;const s=sim.state,storedBest=getStored(bestKey,0),best=Number.isFinite(storedBest)&&storedBest>0?storedBest:0,newBest=!s.practice&&(!best||s.finishTime<best);
  if(newBest)setStored(bestKey,s.finishTime);if(!demonstrating)deleteStored(saveKey);
  $('finish-time').textContent=timeString(s.finishTime,true);$('personal-best').textContent=demonstrating?'DEMONSTRATION COMPLETE':s.practice?'FREE RUN COMPLETE':newBest?(best?'NEW PERSONAL BEST':'YOUR FIRST COMPLETE SHIFT'):`BEST ${timeString(best,true)}`;
  $('finish-chain').textContent=s.bestChain;$('finish-slams').textContent=s.slams;$('finish-falls').textContent=s.falls;show('result-screen',true);controls.active=false;$('replay').focus();
}

function updateHud(now){
  const s=sim.state,p=s.player,sec=level.sections[s.sectionIndex];
  $('speed').textContent=String(Math.round(Math.hypot(p.vx,p.vz)*3.6));$('goal').textContent=s.goal;$('phase-label').textContent=s.phase==='return'?'WAY BACK':'OUTBOUND';$('section-name').textContent=sec?.name||'STAFF EXIT';$('section-count').textContent=`${String(s.sectionIndex+1).padStart(2,'0')} / ${String(level.sections.length).padStart(2,'0')}`;
  $('clock').innerHTML=`${timeString(s.practice?s.runTime:s.remaining)}<span>${demonstrating?`DEMO · ${demoSpeed}×`:s.practice?'FREE RUN':'UNTIL LOCKOUT'}</span>`;$('clock').style.color=!s.practice&&s.remaining<45?'#f3a085':'';
  const progress=s.phase==='outbound'?clamp(p.z/level.length,0,1):1-clamp(p.z/level.length,0,1);$('progress-fill').style.width=`${progress*100}%`;
  $('flow-fill').style.width=`${s.flow*100}%`;$('flow-label').textContent=s.chain>1?`CHAIN ${String(s.chain).padStart(2,'0')}`:s.flow>.5?'KEEP THE MOMENTUM':'FIND YOUR LINE';
  const touchLayout=innerWidth<800||matchMedia('(pointer: coarse)').matches;
  let hint=s.hint;
  if(s.phase==='outbound'&&s.sectionIndex===0&&s.grabs===0&&!s.nearestDoor)hint='WASD TO MOVE · HOLD SPACE AS YOU APPROACH THE WHITE EDGE';
  if(p.attached&&s.grabs<=2){const d=s.doors.find(d=>d.id===p.attached);hint=Math.abs(d?.omega||0)<.75?'KEEP HOLDING SPACE · STEER TO SWING':'RELEASE SPACE TO LAUNCH · STEER TOWARD THE LANDING';}
  if(p.attached&&!demonstrating&&!debug.screenInput?.grip)hint='TAP SPACE TO RELEASE · STEER TO SWING';
  $('hint').textContent=controls.gamepad?hint.replaceAll('SPACE','A / RT').replaceAll('WASD','LEFT STICK'):touchLayout?hint.replaceAll('SPACE','GRIP').replaceAll('WASD','LEFT THUMB'):hint;$('route-direction').textContent=s.phase==='return'?'STAFF EXIT / BEHIND YOU':'MAIN DRIVE / AHEAD';
  $('fall-flash').style.opacity=String(s.fallFlash*.27);
  $('speed-lines').style.opacity=options.reducedMotion?'0':String(clamp((Math.hypot(p.vx,p.vz)-15)/30,0,.4));
  if(now>toastUntil)$('event-toast').classList.remove('visible');
  if(sim.checkpoint&&s.checkpointKey!==lastCheckpoint&&s.mode==='playing'&&!demonstrating){setStored(saveKey,sim.serializeCheckpoint());lastCheckpoint=s.checkpointKey;}
  if(demonstrating)$('demo-label').textContent=demoDriver.getStatus().failed?'DEMONSTRATION STOPPED':'DEMONSTRATION';
  const sorted=frameTimes.slice().sort((a,b)=>a-b);const mean=frameTimes.reduce((a,b)=>a+b,0)/(frameTimes.length||1);debug.fps=mean?Math.round(1000/mean):0;debug.p95=sorted[Math.floor(sorted.length*.95)]||0;
  const currentDoor=s.doors.find(d=>d.id===p.attached);
  const diagnostic={version:debug.version,assets:world.assetStatus,mode:s.mode,phase:s.phase,prototype:level.prototype,demonstration:demonstrating,playbackRate:demonstrating?demoSpeed:1,demoStatus:demonstrating?demoDriver.getStatus():null,position:[p.x,p.y,p.z].map(n=>+n.toFixed(2)),velocity:[p.vx,p.vy,p.vz].map(n=>+n.toFixed(2)),grounded:p.grounded,attached:p.attached,eligible:s.nearestDoor,angle:currentDoor?+currentDoor.angle.toFixed(3):null,omega:currentDoor?+currentDoor.omega.toFixed(3):null,checkpoint:s.checkpointKey,grabs:s.grabs,launches:s.launchCount,slams:s.slams,falls:s.falls,remaining:+s.remaining.toFixed(1),runTime:+s.runTime.toFixed(2),doors:s.doors.map(d=>({id:d.id,a:+d.angle.toFixed(2),w:+d.omega.toFixed(2),ratchet:d.jammed})),shutters:s.shutters.map(g=>({id:g.id,open:+g.opening.toFixed(2),jammed:g.jammed})),events:debug.events,fps:debug.fps,p95ms:+debug.p95.toFixed(1),lastFrameMs:+debug.lastFrameMs.toFixed(1),workMs:+debug.workMs.toFixed(2),maxWorkMs:+debug.maxWorkMs.toFixed(2),visibility:document.visibilityState,focused:document.hasFocus(),stalls:debug.stalls,renderFrames,input:debug.lastInput,screenInput:debug.screenInput,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,quality,audio:audio.getStats?.(),errors:debug.errors.slice(-5)};
  $('qa-readout').textContent=JSON.stringify(diagnostic,null,2);
}
function updateCamera(state,dt,snap=false){
  const p=state.player,title=state.mode==='title',portrait=camera.aspect<.9;
  const pose=cameraPose(state,level,portrait),desired=new THREE.Vector3(pose.position.x,pose.position.y,pose.position.z),look=new THREE.Vector3(pose.look.x,pose.look.y,pose.look.z);
  const k=snap?1:1-Math.exp(-(title?1.9:7.5)*dt);cameraPosition.lerp(desired,k);cameraLook.lerp(look,k);
  camera.position.copy(cameraPosition);
  if(!options.reducedMotion){camera.position.y-=landingDip;camera.position.x+=Math.sin(state.time*43)*shake;camera.position.y+=Math.sin(state.time*57)*shake*.5;}
  camera.lookAt(cameraLook);shake*=Math.exp(-12*dt);landingDip*=Math.exp(-12*dt);
  const speed=Math.hypot(p.vx,p.vz),targetFov=50+(portrait?5:0)+(options.reducedMotion?0:clamp((speed-10)*.3,0,4.5));
  currentFov+=(targetFov-currentFov)*(snap?1:1-Math.exp(-4*dt));if(Math.abs(camera.fov-currentFov)>.025){camera.fov=currentFov;camera.updateProjectionMatrix();}
  sun.position.set(p.x-35,p.y+47,p.z-28);sunTarget.position.set(p.x,p.y,p.z+10);sunTarget.updateMatrixWorld();
}

function updateGripPrompt(state){
  const d=state.mode==='playing'&&!state.player.attached&&state.doors.find(d=>d.id===state.nearestDoor);
  if(!d){show('grip-prompt',false);return;}
  const e=edgePosition(d);temp.set(e.x,e.y,e.z).project(camera);
  const visible=temp.z>-1&&temp.z<1&&Math.abs(temp.x)<.92&&Math.abs(temp.y)<.84;
  show('grip-prompt',visible);if(!visible)return;
  const el=$('grip-prompt'),text=controls.gamepad?'HOLD A / RT':innerWidth<800||matchMedia('(pointer: coarse)').matches?'HOLD GRIP':'HOLD SPACE';
  if(el.textContent!==text)el.textContent=text;
  el.style.transform=`translate3d(${(temp.x*.5+.5)*innerWidth}px,${(-temp.y*.5+.5)*innerHeight-18}px,0) translate(-50%,-100%)`;
}

function frame(now){
  requestAnimationFrame(frame);if(!ready||contextLost)return;
  const workStart=performance.now();
  let frameMs=now-last;last=now;if(frameMs<0)frameMs=16.6;const dt=Math.min(frameMs/1000,.075);
  debug.lastFrameMs=frameMs;if(frameMs>250)debug.stalls++;
  if(frameMs>0&&!document.hidden){frameTimes.push(frameMs);if(frameTimes.length>180)frameTimes.shift();}
  const screenInput=controls.sample(),input=screenToWorld(screenInput,cameraPosition,cameraLook);debug.screenInput=screenInput;debug.lastInput=input;pendingPressed ||=input.gripPressed;pendingReleased ||=input.gripReleased;
  accumulator+=dt*(demonstrating?demoSpeed:1);let steps=0;const maxSteps=demonstrating?96:12;
  while(accumulator>=1/120&&steps<maxSteps){interpolation.capture(sim.state);const action=demonstrating?demoDriver.nextInput(sim):{...input,gripPressed:pendingPressed,gripReleased:pendingReleased};debug.lastInput=action;sim.update(1/120,action);pendingPressed=false;pendingReleased=false;accumulator-=1/120;steps++;}
  if(steps>=maxSteps)accumulator=0;
  for(const e of sim.consumeEvents())event(e);
  const state=sim.state,visual=interpolation.sample(state,accumulator/(1/120)),visualDt=state.mode==='paused'?0:dt*(demonstrating?demoSpeed:1);updateCamera(visual,visualDt);world.update(visual,visualDt,camera);audio.update(state,dt);renderer.render(scene,camera);updateGripPrompt(visual);renderFrames++;
  debug.workMs=performance.now()-workStart;debug.maxWorkMs=Math.max(debug.maxWorkMs,debug.workMs);
  if(now-lastHud>100){updateHud(now);lastHud=now;}
  if(!qualityChecked&&renderFrames>120){const samples=frameTimes.filter(ms=>ms<150).sort((a,b)=>a-b);if(samples.length>=60){qualityChecked=true;if(samples[Math.floor(samples.length*.95)]>28)setQuality('low');}}
}

async function boot(){
  try{
    renderer=new THREE.WebGLRenderer({canvas:$('game'),antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<800?1.35:1.65));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
    scene=new THREE.Scene();scene.background=new THREE.Color('#b2c2bd');scene.fog=new THREE.Fog('#b6c7bf',90,240);
    camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.1,950);camera.position.copy(cameraPosition);camera.lookAt(cameraLook);
    const environment=createEnvironment(THREE);scene.environment=environment.texture;scene.environmentIntensity=.55;
    scene.add(new THREE.HemisphereLight('#d3e3e5','#57706c',.5));
    sun=new THREE.DirectionalLight('#ffdda9',3.35);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-44;sun.shadow.camera.right=44;sun.shadow.camera.top=48;sun.shadow.camera.bottom=-40;sun.shadow.camera.near=1;sun.shadow.camera.far=135;sun.shadow.bias=-.00035;sun.shadow.normalBias=.055;sunTarget=new THREE.Object3D();scene.add(sunTarget);sun.target=sunTarget;scene.add(sun);
    const fill=new THREE.DirectionalLight('#94bfce',.35);fill.position.set(20,8,15);scene.add(fill);makeSky();
    const [worldModule,audioModule]=await Promise.all([import('./world.js'),import('./audio.js')]);
    world=worldModule.createWorld(THREE,scene,level);audio=audioModule.createAudio();
    if(world.ready)await world.ready;
    qualityChecked=options.visualQuality!=='auto';setQuality(options.visualQuality==='performance'?'low':'high');$('visual-quality').value=options.visualQuality;show('fullscreen',!!document.fullscreenEnabled);
    // Warm shader/environment work under the loading screen, before the first input.
    world.update(sim.state,0,camera);await renderer.compileAsync(scene,camera);renderer.render(scene,camera);
    controls=new InputController($('game'),{onPause:pause,onRetry:retry,onStart:()=>{if(sim.state.mode==='paused')closePause();else if(sim.state.mode==='title')startGame(false);else pause();}});
    window.addEventListener('resize',resize);resize();applyAudioOptions();
    const saved=getStored(saveKey);show('resume-save',!!saved?.state&&saved.state.doors?.length===level.doors.length);show('boot',false);show('title-screen',true);show('qa-readout',params.has('qa'));
    $('course-link').textContent=level.prototype?'PLAY THE FULL DEPOT →':'TRY THE SHORT COURSE →';$('course-link').href=location.pathname+(level.prototype?'':'?lab');
    $('game').addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;if(sim.state.mode==='playing')pause(true);toast('GRAPHICS PAUSED · RESTORING',8);});
    $('game').addEventListener('webglcontextrestored',()=>{contextLost=false;last=performance.now();resize();toast('GRAPHICS RESTORED',2);});
    window.addEventListener('keydown',e=>{if(e.code==='F2'){e.preventDefault();$('qa-readout').classList.toggle('hidden');}});
    ready=true;last=performance.now();requestAnimationFrame(frame);
  }catch(e){fail(e);}
}
boot();
