import * as THREE from './vendor/three.module.js';
import {LEVEL,TABLE,nearestRoad} from './level.js';
import {createInput} from './input.js';

const $=s=>document.querySelector(s), canvas=$('#scene');
const STORE='keep-playing-v1';
const defaults={music:.52,effects:.8,muted:false,quality:'balanced',gentle:matchMedia('(prefers-reduced-motion:reduce)').matches};
let stored={};try{const value=JSON.parse(localStorage.getItem(STORE)||'{}');if(value&&typeof value==='object')stored=value;}catch{}
let settings={...defaults,...stored.settings};
let mode='loading',simulation,world,table,renderer,camera,scene,audio;
let state,previousTime=performance.now(),saveClock=0,hudClock=0,clock=0,shake=0,finishShown=false;
let best=Number(stored.best)||0,savedProgress=stored.progress||null;
let diagnostics=false,frameTimes=[],slowFrames=0,qualityDpr=1.5,lastHudKey='';
let activeWall=0,droppedTime=0,maxRawDt=0,stepCpuMs=0,renderCpuMs=0,frameCpuMs=0;
let toastTimer,bannerTimer,finishTimer,hadInput=false;
const cameraTarget=new THREE.Vector3(),cameraPosition=new THREE.Vector3();
const CAM_AZIMUTH=.35,camC=Math.cos(CAM_AZIMUTH),camS=Math.sin(CAM_AZIMUTH);
let sun;

const noop=()=>{};
const silentAudio={start:noop,update:noop,events:noop,setVolumes:noop,setMuted:noop,setPaused:noop,dispose:noop};
function persist(progress){try{localStorage.setItem(STORE,JSON.stringify({settings,best,progress:progress===undefined?savedProgress:progress}));}catch{}}
function error(title,detail){$('#error-title').textContent=title;$('#error-detail').textContent=detail;$('#error-screen').hidden=false;mode='error';input?.setEnabled(false);audio?.setPaused(true);}
function soundButton(){const b=$('#sound-button');b.classList.toggle('muted',settings.muted);b.setAttribute('aria-label',settings.muted?'Unmute sound':'Mute sound');b.title=settings.muted?'Unmute sound (M)':'Mute sound (M)';}
function toggleMute(){settings.muted=!settings.muted;audio?.setMuted(settings.muted);soundButton();persist();}
function toggleDiagnostics(){diagnostics=!diagnostics;$('#diagnostics').hidden=!diagnostics;}
function showToast(message,duration=2400){const e=$('#toast');e.textContent=message;e.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.classList.remove('show'),duration);}
function pop(message){const e=$('#shot-pop');e.textContent=message;e.classList.remove('animate');void e.offsetWidth;e.classList.add('animate');}
function chapterBanner(chapter){const c=LEVEL.chapters[chapter],e=$('#chapter-banner'),ahead=Math.hypot(state.position.x-c.destination.x,state.position.z-c.destination.z)>c.destination.radius+20&&state.visitedStops?.[chapter];e.querySelector('span').textContent=ahead?'THE GAME GOES ON':c.eyebrow;e.querySelector('strong').textContent=ahead?`Frame ${chapter+1} / 4`:c.name;e.querySelector('p').textContent=ahead?'You brought the game here. Finish it your way.':c.line;e.classList.add('show');clearTimeout(bannerTimer);bannerTimer=setTimeout(()=>e.classList.remove('show'),3200);}
function recover(){if(mode!=='playing')return;simulation.recover();state=simulation.snapshot();input.reset();shake=0;snapCamera(state);showToast('Back on your wheels. The frame is still yours.');saveNow();}
function saveNow(){if(!simulation)return;if(state?.phase==='finished'){savedProgress=null;persist(null);}else{savedProgress=simulation.serialize();persist(savedProgress);}}
function pause(){
  if(mode==='title'){start(!!savedProgress);return;}
  if(mode==='paused'){resume();return;}
  if(mode!=='playing')return;
  mode='paused';input.setEnabled(false);audio.setPaused(true);$('#pause-screen').hidden=false;saveNow();$('#resume-button').focus();
}
function resume(){if(mode!=='paused')return;mode='playing';$('#pause-screen').hidden=true;input.setEnabled(true);audio.setPaused(false);audio.start();canvas.focus({preventScroll:true});previousTime=performance.now();}
const input=createInput(canvas,{pause,mute:toggleMute,recover,diagnostics:toggleDiagnostics});

function environmentTexture(){
  const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#86b9ca');g.addColorStop(.39,'#d2e4df');g.addColorStop(.5,'#f5e9c9');g.addColorStop(.55,'#a6b3a1');g.addColorStop(1,'#485b4b');x.fillStyle=g;x.fillRect(0,0,512,256);
  const glow=x.createRadialGradient(105,75,4,105,75,69);glow.addColorStop(0,'rgba(255,247,211,1)');glow.addColorStop(.15,'rgba(255,247,211,.7)');glow.addColorStop(1,'rgba(255,247,211,0)');x.fillStyle=glow;x.fillRect(0,0,512,256);
  const texture=new THREE.CanvasTexture(c);texture.mapping=THREE.EquirectangularReflectionMapping;texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
function buildRenderer(){
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color('#c7dbd7');scene.fog=new THREE.Fog('#c7dbd7',68,172);
  const hemi=new THREE.HemisphereLight('#d4eaf1','#76624c',1.5);scene.add(hemi);
  sun=new THREE.DirectionalLight('#ffe8b7',3.7);sun.position.set(-34,27,21);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-33,right:33,top:34,bottom:-34,near:1,far:130});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00025;sun.shadow.normalBias=.035;sun.shadow.radius=2.4;scene.add(sun,sun.target);
  const env=environmentTexture(),pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(env).texture;scene.environmentIntensity=.65;pmrem.dispose();env.dispose();
  camera=new THREE.PerspectiveCamera(36,innerWidth/innerHeight,.1,260);
  cameraTarget.set(LEVEL.start.x,1.1,LEVEL.start.z-2);cameraPosition.copy(cameraTarget).add(new THREE.Vector3(6.5,16.5,17.8));camera.position.copy(cameraPosition);camera.lookAt(cameraTarget);
  applyQuality();resize();
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();saveNow();error('The graphics took a break.','Your latest progress is saved on this browser. Reload to bring the table back.');});
  canvas.addEventListener('webglcontextrestored',()=>{$('#error-detail').textContent='Graphics are available again. Reload to continue your saved game.';});
}
function applyQuality(){
  if(!renderer)return;
  const hadShadows=renderer.shadowMap.enabled;
  qualityDpr=settings.quality==='high'?Math.min(devicePixelRatio,2):settings.quality==='low'?Math.min(devicePixelRatio,1):Math.min(devicePixelRatio,1.5);
  renderer.setPixelRatio(qualityDpr);renderer.shadowMap.enabled=settings.quality!=='low';
  if(scene&&hadShadows!==renderer.shadowMap.enabled)scene.traverse(object=>{if(object.material)for(const material of Array.isArray(object.material)?object.material:[object.material])material.needsUpdate=true;});
  if(sun){const size=settings.quality==='high'?2048:1024;if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null;}sun.shadow.needsUpdate=true;}
  resize();
}
function resize(){if(!renderer||!camera)return;renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<.85?49:camera.aspect<1.25?42:innerHeight<560?30:36;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);

function snapCamera(s){
  if(!camera)return;
  cameraTarget.set(s.position.x-camS*2.2,1.15,s.position.z-camC*2.2);
  cameraPosition.copy(cameraTarget).add(new THREE.Vector3(camS*19,16.5,camC*19));
  camera.position.copy(cameraPosition);camera.lookAt(cameraTarget);shake=0;
}

function setCamera(s,dt){
  const title=mode==='title'||mode==='loading';
  const portrait=camera.aspect<.85;
  const lookAhead=settings.gentle||portrait?0:Math.min(1,s.speed/12);
  const vx=(s.velocity?.x||0)*.19*lookAhead,vz=(s.velocity?.z||0)*.19*lookAhead;
  let tx=s.position.x-camS*2.2+vx,tz=s.position.z-camC*2.2+vz;
  if(title){tx-=innerWidth>700?5.4:0;tz-=innerWidth>700?1:5;}
  const wanted=new THREE.Vector3(tx,1.15,tz);
  cameraTarget.lerp(wanted,1-Math.exp(-dt*(title?2.2:portrait?18:7.8)));
  const speedPull=settings.gentle?0:Math.min(s.speed*.055,.9);
  const wantedPosition=cameraTarget.clone().add(new THREE.Vector3(camS*(19+speedPull),16.5+speedPull,camC*(19+speedPull)));
  cameraPosition.lerp(wantedPosition,1-Math.exp(-dt*(portrait?22:8.5)));camera.position.copy(cameraPosition);
  if(shake>.001&&!settings.gentle){camera.position.x+=Math.sin(clock*67)*shake;camera.position.y+=Math.cos(clock*81)*shake*.5;}
  shake*=Math.exp(-dt*13);camera.lookAt(cameraTarget);
  sun.position.set(s.position.x-34,27,s.position.z+21);sun.target.position.set(s.position.x,0,s.position.z-6);sun.target.updateMatrixWorld();
}
function formatTime(seconds){const s=Math.floor(seconds||0);return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;}
function renderRack(s){
  const c=LEVEL.chapters[s.chapter],count=s.practice?Math.max(1,s.balls.filter(b=>b.type==='red').length):c.rack.redCount;
  const reds=s.practice?s.balls.filter(b=>b.type==='red'&&b.active).length:s.redRemaining;
  const key=[count,reds,s.rackSolved,s.practice].join(':');if(key===lastHudKey)return;lastHudKey=key;
  const list=$('#rack-balls');list.replaceChildren();for(let i=0;i<count;i++){const b=document.createElement('span');b.className='rack-ball'+(i>=reds?' done':'');list.append(b);}
  const black=document.createElement('span');black.className='rack-ball black'+(reds===0?' unlocked':'')+(s.rackSolved&&!s.practice?' done':'');black.textContent='8';list.append(black);
  list.setAttribute('aria-label',`${reds} red balls remaining, then black`);
}
function updateHUD(s){
  const c=LEVEL.chapters[s.chapter]||LEVEL.chapters[0];
  const road=nearestRoad(s.position.x,s.position.z),district=LEVEL.chapters[road.index<2?0:road.index<5?1:road.index<9?2:3];
  $('#chapter-eyebrow').textContent=district.eyebrow;$('#chapter-name').textContent=district.name;$('#chapter-count').textContent=`FRAME ${Math.min(s.chapter+1,4)} / 4`;
  let text=s.destinationReached?'Street reached. Keep the frame alive.':'Take the live frame through the streets.';
  if(s.rackSolved)text='Frame won. Keep rolling.';
  if(s.redRemaining===0&&!s.rackSolved)text='Reds down. Play the black.';
  if(s.phase==='settle')text='Release movement. Hold brake in the square.';
  if(s.phase==='finished')text='There’s always another frame.';
  $('#objective-text').textContent=text;
  const goal=s.destination||c.destination,dist=Math.hypot(goal.x-s.position.x,goal.z-s.position.z);
  $('#destination-text').textContent=s.destinationReached&&s.phase!=='settle'?'You made it here.':`${s.phase==='settle'?'Set the table':c.name} · ${Math.round(dist)} m`;
  const dx=goal.x-s.position.x,dz=goal.z-s.position.z,sx=dx*camC-dz*camS,sz=dx*camS+dz*camC;
  $('#bearing').style.transform=`rotate(${Math.atan2(sx,-sz)}rad)`;$('#bearing').classList.toggle('visited',s.destinationReached&&s.phase!=='settle');
  $('#score').textContent=Math.round(s.score||0).toLocaleString();$('#frame-label').textContent=s.phase==='finished'?'STILL IN PLAY':s.practice?'FRAME WON':'THE LIVE FRAME';
  $('#rack-caption').textContent=s.phase==='finished'?'Play another frame.':s.phase==='settle'?'Settle in the square.':s.practice?'Play on the way.':s.redRemaining===0?'Black to finish.':'Red first. Black last.';
  $('#combo').textContent=s.combo>1?`${s.combo} SHOTS TOGETHER`:s.speed>7?'ON THE MOVE':'';
  renderRack(s);drawMap(s);
  const hint=$('#hint'),key=hint.querySelector('.hint-key'),textEl=$('#hint-text');
  if(s.phase==='settle'){key.textContent=input.isTouch?'BRAKE':'SPACE';textEl.textContent='Let go of movement. Hold brake inside the square.';hint.classList.remove('fade');}
  else if(s.chapter===0&&!s.rackSolved&&s.redRemaining===0){key.textContent='BLACK NEXT';textEl.textContent='Red down. Use your momentum to pocket the black.';hint.classList.remove('fade');}
  else if(s.chapter===0&&!s.rackSolved&&s.distance<2){key.textContent=input.isTouch?'LEFT THUMB':'WASD';textEl.textContent=input.isTouch?'Drag to roll the table.':'Roll the table. Every turn changes the shot.';hint.classList.remove('fade');}
  else if(s.chapter===0&&!s.rackSolved){key.textContent=input.isTouch?'ROLL + BRAKE':'WASD + SPACE';textEl.textContent=s.speed<2?'Roll again, then let go and brake to make your shot.':'Let go of movement. Hold brake. The balls keep moving.';hint.classList.remove('fade');}
  else hint.classList.add('fade');
}
const mapCanvas=$('#route-map'),map=mapCanvas.getContext('2d');
function drawMap(s){
  map.clearRect(0,0,150,224);const p=(x,z)=>({x:76+x*1.25,y:204-(54-z)*.96});
  map.lineCap='round';map.lineJoin='round';map.lineWidth=5;map.strokeStyle='rgba(16,38,29,.6)';map.beginPath();LEVEL.route.forEach((r,i)=>{const a=p(r.x,r.z);i?map.lineTo(a.x,a.y):map.moveTo(a.x,a.y);});map.stroke();
  map.lineWidth=2;map.strokeStyle='rgba(246,237,218,.65)';map.stroke();
  LEVEL.chapters.forEach((c,i)=>{const a=p(c.destination.x,c.destination.z);map.beginPath();map.arc(a.x,a.y,i===s.chapter?5:3.4,0,Math.PI*2);map.fillStyle=s.visitedStops?.[i]?'#e5bd75':'#c8d4c2';map.fill();});
  const q=p(s.position.x,s.position.z);map.beginPath();map.arc(q.x,q.y,5,0,Math.PI*2);map.fillStyle='#d4543d';map.fill();map.strokeStyle='#fff3d7';map.lineWidth=1.5;map.stroke();
}
function onEvents(events){
  audio.events(events);
  for(const e of events){
    if(e.type==='pocket'){
      if(e.ballType==='black')pop('Frame won.');else pop(`${e.moving?'On the move.':'Red down.'} +${e.points||100}`);
      if(!settings.gentle)shake=Math.max(shake,.025);
    }else if(e.type==='scratch')showToast('White returns. Keep rolling.',1500);
    else if(e.type==='early-black')showToast('Reds first. The black is back.',1900);
    else if(e.type==='wall-hit'){if(!settings.gentle)shake=Math.min(.18,(e.strength||.2)*.16);}
    else if(e.type==='chapter'){chapterBanner(e.chapter);saveNow();}
    else if(e.type==='finish')finish(state);
  }
}
function finish(s){
  if(finishShown)return;finishShown=true;best=Math.max(best,s.score||0);savedProgress=null;persist(null);
  $('#finish-stats').textContent=`${Math.round(s.score||0).toLocaleString()} points · ${formatTime(s.elapsed)} · ${s.pots||0} balls potted. Best ${Math.round(best).toLocaleString()}.`;
  clearTimeout(finishTimer);finishTimer=setTimeout(()=>{$('#finish-card').hidden=false;},900);
}
function start(useSaved=false){
  if(!simulation||mode==='loading')return;
  let restored=false;if(useSaved&&savedProgress){try{restored=simulation.restore(savedProgress)!==false;}catch{restored=false;}}
  if(!restored)simulation.reset();state=simulation.snapshot();simulation.drainEvents();
  if(!restored){savedProgress=simulation.serialize();persist(savedProgress);}
  mode='playing';snapCamera(state);document.body.classList.add('playing');$('#hud').hidden=false;$('#pause-screen').hidden=true;$('#finish-card').hidden=true;finishShown=false;hadInput=false;saveClock=0;
  clearTimeout(finishTimer);input.setEnabled(true);audio.start();audio.setPaused(false);audio.setMuted(settings.muted);audio.setVolumes(settings.music,settings.effects);
  clearTimeout(bannerTimer);clearTimeout(toastTimer);$('#toast').classList.remove('show');$('#chapter-banner').classList.remove('show');activeWall=droppedTime=maxRawDt=0;frameTimes=[];
  canvas.focus({preventScroll:true});previousTime=performance.now();lastHudKey='';updateHUD(state);
  if(restored)showToast('Your table. Your unfinished frame.',2200);
}
$('#start-button').addEventListener('click',()=>start(false));$('#continue-button').addEventListener('click',()=>start(true));
$('#pause-button').addEventListener('click',pause);$('#resume-button').addEventListener('click',resume);$('#sound-button').addEventListener('click',toggleMute);
$('#recover-button').addEventListener('click',()=>{resume();recover();});$('#restart-button').addEventListener('click',()=>start(false));
$('#again-button').addEventListener('click',()=>start(false));$('#freeplay-button').addEventListener('click',()=>{$('#finish-card').hidden=true;canvas.focus();});
$('#diagnostics-button').addEventListener('click',toggleDiagnostics);$('#reload-button').addEventListener('click',()=>location.reload());
$('#music-volume').value=Math.round(settings.music*100);$('#effects-volume').value=Math.round(settings.effects*100);$('#quality').value=settings.quality;$('#motion').checked=settings.gentle;
for(const [id,name] of [['#music-volume','music'],['#effects-volume','effects']]){$(id).addEventListener('input',e=>{settings[name]=Number(e.target.value)/100;audio?.setVolumes(settings.music,settings.effects);persist();});}
$('#quality').addEventListener('change',e=>{settings.quality=e.target.value;applyQuality();persist();});$('#motion').addEventListener('change',e=>{settings.gentle=e.target.checked;persist();});
window.addEventListener('keydown',e=>{if(e.code==='Enter'&&mode==='title'){e.preventDefault();start(!!savedProgress);}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')pause();});
window.addEventListener('blur',()=>{if(mode==='playing')pause();});
window.addEventListener('pagehide',()=>{if(simulation&&mode!=='title')saveNow();});
soundButton();

function frame(now){
  requestAnimationFrame(frame);
  const frameStart=performance.now();
  const rawDt=Math.max(0,(now-previousTime)/1000);previousTime=now;const dt=Math.min(.05,Math.max(.001,rawDt)),physicsDt=Math.min(.1,rawDt);clock+=dt;
  if(!simulation||!renderer)return;
  const controls=!document.hidden&&document.hasFocus()&&['playing','paused','title'].includes(mode)?input.sample():{x:0,z:0,brake:false};
  if(mode==='playing'){
    hadInput=hadInput||Math.hypot(controls.x,controls.z)>.1;
    activeWall+=rawDt;droppedTime+=Math.max(0,rawDt-physicsDt);maxRawDt=Math.max(maxRawDt,rawDt);
    const stepStart=performance.now();simulation.step({x:controls.x*camC+controls.z*camS,z:-controls.x*camS+controls.z*camC,brake:controls.brake},physicsDt);stepCpuMs=performance.now()-stepStart;
    state=simulation.snapshot();onEvents(simulation.drainEvents());audio.update(state,dt);
    saveClock+=physicsDt;if(saveClock>3){saveClock=0;if(hadInput)saveNow();}
  }
  if(!state)state=simulation.snapshot();
  if(mode!=='paused'&&mode!=='error'){setCamera(state,dt);world.update(state,dt);table.update(state,dt);}
  const renderStart=performance.now();renderer.render(scene,camera);renderCpuMs=performance.now()-renderStart;
  hudClock+=dt;if(hudClock>.1){hudClock=0;if(mode==='playing'||mode==='paused')updateHUD(state);}
  if(mode==='playing'){
    if(rawDt>0){frameTimes.push(rawDt*1000);if(frameTimes.length>240)frameTimes.shift();}
    if(rawDt>.035)slowFrames++;else slowFrames=Math.max(0,slowFrames-2);
    if(slowFrames>200&&qualityDpr>1&&settings.quality==='balanced'){qualityDpr=Math.max(1,qualityDpr-.2);renderer.setPixelRatio(qualityDpr);slowFrames=0;}
  }
  if(diagnostics&&Math.floor(clock*4)!==Math.floor((clock-dt)*4)){
    const sorted=[...frameTimes].sort((a,b)=>a-b),avg=frameTimes.reduce((a,b)=>a+b,0)/(frameTimes.length||1),p95=sorted[Math.floor(sorted.length*.95)]||0;
    const projected=new THREE.Vector3(state.position.x,state.position.y+TABLE.clothY,state.position.z).project(camera);
    const dist=camera.position.distanceTo(new THREE.Vector3(state.position.x,TABLE.clothY,state.position.z));
    const ballPx=(TABLE.ballRadius*2)/(2*dist*Math.tan(THREE.MathUtils.degToRad(camera.fov)/2))*innerHeight;
    $('#diagnostics').textContent=`KEEP PLAYING — live diagnostics\n${mode} / ${state.phase} / chapter ${state.chapter+1}\nposition ${state.position.x.toFixed(2)}, ${state.position.z.toFixed(2)}\nspeed ${state.speed.toFixed(2)} m/s · ${state.balls.filter(b=>b.active).length} live balls\n${(1000/avg).toFixed(1)} fps avg · p95 ${p95.toFixed(1)} ms\ndraw calls ${renderer.info.render.calls} · triangles ${renderer.info.render.triangles.toLocaleString()}\nDPR ${qualityDpr.toFixed(2)} · ball diameter estimate ${ballPx.toFixed(1)} CSSpx\nscore ${state.score} · reds ${state.redRemaining} · pots ${state.pots}\nvisited ${state.visitedStops?.map(v=>v?'1':'0').join('')} · rack ${state.rackSolved?'won':'live'}\nwall ${activeWall.toFixed(1)}s · simulation ${state.elapsed.toFixed(1)}s · dropped ${droppedTime.toFixed(1)}s · max frame ${Math.round(maxRawDt*1000)}ms\nCPU: frame ${frameCpuMs.toFixed(1)}ms · step ${stepCpuMs.toFixed(1)}ms · render ${renderCpuMs.toFixed(1)}ms · ${document.visibilityState} / ${document.hasFocus()?"focused":"unfocused"}\n${JSON.stringify(input.diagnostics())}\n${JSON.stringify(state.diagnostics||{})}`;
  }
  frameCpuMs=performance.now()-frameStart;
}

async function boot(){
  try{
    buildRenderer();
    const [{createSimulation},{createWorld},{createTable},audioModule]=await Promise.all([
      import('./simulation.js'),import('./world.js'),import('./table.js'),import('./audio.js').catch(()=>({createAudio:()=>silentAudio}))
    ]);
    simulation=await createSimulation(LEVEL);state=simulation.snapshot();
    world=createWorld(THREE,scene,LEVEL);table=createTable(THREE,scene,TABLE);world.setCamera?.(camera);
    try{audio=audioModule.createAudio();}catch{audio=silentAudio;}
    audio.setVolumes(settings.music,settings.effects);audio.setMuted(settings.muted);
    world.update(state,0);table.update(state,0);setCamera(state,1);renderer.render(scene,camera);
    mode='title';$('#start-button').disabled=false;$('#start-label').textContent='Start rolling';$('#loading-detail').classList.add('ready');
    $('#continue-button').hidden=!savedProgress;
    requestAnimationFrame(frame);
  }catch(e){console.error(e);error('The game couldn’t open.',e?.message?.includes('WebGL')?'This browser needs WebGL2 and hardware acceleration to play. Try another browser or enable hardware acceleration.':'A game file could not load. Reload once to try again. Your saved progress is kept.');}
}
boot();
