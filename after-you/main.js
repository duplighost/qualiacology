import * as THREE from './vendor/three.module.js';
import { buildWorld } from './world.js';

// AFTER YOU — all gameplay is local. No analytics, external services or runtime dependencies.
const $ = id => document.getElementById(id);
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const SAVE_KEY = 'qualiacology.after-you.v1';
const SETTINGS_KEY = 'qualiacology.after-you.settings.v1';
const store = { get(k){try{return JSON.parse(localStorage.getItem(k));}catch{return null;}}, set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{}}, remove(k){try{localStorage.removeItem(k);}catch{}} };
const settings = Object.assign({sound:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,quality:1},store.get(SETTINGS_KEY)||{});
const state = {mode:'menu',time:0,playTime:0,zone:0,rooms:0,secrets:0,score:0,falls:0,swaps:0,chain:0,bestChain:0,lastSwap:-10,health:3,bossStarted:false,bossDefeated:false,guestSaved:false,completed:false,photo:false,focus:false,checkpoint:0,toastTimer:0,dialogueTimer:0,endingTime:0,invulnerable:0};
const player = {pos:V(),vel:V(),grounded:false,jumps:0,dashReady:true,dashTime:0,coyote:0,jumpBuffer:0,facing:0,swapCooldown:0,landTime:0};
let renderer, scene, camera, world, playerModel, modelParts, shadow;
let target=null, targetList=[], targetIndex=0, lastTargetId='', yaw=0,pitch=.28, cameraDistance=9.2;
let mouseLocked=false, lastNow=performance.now(), elapsed=0, accumulator=0, introIndex=0;
let shake=0, flash=0, deathTimer=0, dragging=false, dragX=0,dragY=0;
let gamepadWas={}, touchAxis={x:0,y:0}, touchLook=null;
const keys=new Set(),pressed=new Set(), projectiles=[], sparks=[], streaks=[], effects=[];
const dialogues=[], pickupMarkers=[];
const forward=V(),right=V(),desired=V(), temp=V(), camGoal=V(), camAim=V();
let bossClock=0,bossVolley=0,bossPulse=0,lastBossPhase=-1,gameStarted=false,padMove={x:0,y:0},frameMs=16,slowFrames=0;
let audioContext, noiseBuffer;
const music={terraces:new Audio(new URL('./audio/terraces.mp3',import.meta.url)),rooftop:new Audio(new URL('./audio/rooftop.mp3',import.meta.url)),landing:new Audio(new URL('./audio/landing.mp3',import.meta.url))};
for(const [name,a] of Object.entries(music)){a.loop=name!=='landing';a.preload='none';a.volume=0;}
let currentMusic=null;

function hide(el,value=true){if(typeof el==='string')el=$(el);if(el){el.hidden=value;el.classList.toggle('hidden',value);}}
function txt(id,s){const el=$(id);if(el&&el.textContent!==String(s))el.textContent=s;}
function saveSettings(){store.set(SETTINGS_KEY,settings);syncSettings();}
function syncSettings(){txt('soundToggle',settings.sound?'Sound: on':'Sound: off');txt('motionToggle',settings.motion?'Camera effects: on':'Camera effects: reduced');txt('qualityToggle',settings.quality?'Detail: high':'Detail: balanced');document.body.classList.toggle('reduced-motion',!settings.motion);for(const [id,on]of [['soundToggle',settings.sound],['motionToggle',settings.motion],['qualityToggle',settings.quality]])$(id)?.setAttribute('aria-pressed',String(!!on));if($('menuSound'))$('menuSound').checked=settings.sound;if(renderer)resize();}
function startAudio(){
  if(!audioContext){try{audioContext=new (window.AudioContext||window.webkitAudioContext)();noiseBuffer=audioContext.createBuffer(1,audioContext.sampleRate,audioContext.sampleRate);const d=noiseBuffer.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}catch{}}
  audioContext?.resume();setMusic(state.completed?'landing':state.zone===2?'rooftop':'terraces');
}
function setMusic(name){currentMusic=name;if(settings.sound&&state.mode==='playing')music[name].play().catch(()=>{});}
function updateAudio(dt){for(const [name,a]of Object.entries(music)){const goal=settings.sound&&name===currentMusic&&(state.mode==='playing'||state.mode==='ending')?.38:0;a.volume=lerp(a.volume,goal,1-Math.exp(-dt*2));if(goal===0&&a.volume<.002&&!a.paused)a.pause();else if(goal>0&&a.paused&&gameStarted)a.play().catch(()=>{});}}
function sfx(type){
  if(!settings.sound||!audioContext||!noiseBuffer)return;
  const t=audioContext.currentTime;
  const params={swap:[.22,1000,140,.26],jump:[.12,300,900,.08],dash:[.22,1500,300,.13],hit:[.28,180,45,.3],land:[.13,160,65,.1],rescue:[.55,950,1600,.13],core:[.65,200,45,.36],tick:[.06,1400,1000,.04],shot:[.16,850,180,.07]};
  const [dur,from,to,vol]=params[type]||params.tick;
  const gain=audioContext.createGain();gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(vol,t+.01);gain.gain.exponentialRampToValueAtTime(.001,t+dur);gain.connect(audioContext.destination);
  const src=audioContext.createBufferSource();src.buffer=noiseBuffer;const f=audioContext.createBiquadFilter();f.type=type==='rescue'?'bandpass':'lowpass';f.Q.value=.8;f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+dur);src.connect(f);f.connect(gain);src.start(t);src.stop(t+dur);
  if(type==='swap'||type==='hit'||type==='core'){const osc=audioContext.createOscillator();osc.type='sine';osc.frequency.setValueAtTime(type==='swap'?240:85,t);osc.frequency.exponentialRampToValueAtTime(35,t+dur);const g=audioContext.createGain();g.gain.setValueAtTime(vol*.7,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);osc.connect(g);g.connect(audioContext.destination);osc.start(t);osc.stop(t+dur);}
}

function makePlayer(){
  const group=new THREE.Group(), parts={};
  const navy=new THREE.MeshStandardMaterial({color:0x13313d,roughness:.67});
  const cream=new THREE.MeshStandardMaterial({color:0xf9e5bf,roughness:.7});
  const orange=new THREE.MeshStandardMaterial({color:0xff663d,roughness:.48});
  const gold=new THREE.MeshStandardMaterial({color:0xffc969,metalness:.65,roughness:.26});
  const skin=new THREE.MeshStandardMaterial({color:0xc88c64,roughness:.8});
  const dark=new THREE.MeshStandardMaterial({color:0x102431,roughness:.8});
  function mesh(g,m,x,y,z,parent=group){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o;}
  parts.body=mesh(new THREE.CapsuleGeometry(.32,.49,4,10),navy,0,1.16,0);
  mesh(new THREE.BoxGeometry(.25,.49,.09),cream,0,1.26,-.29);
  mesh(new THREE.BoxGeometry(.07,.4,.05),orange,0,1.24,-.35);
  for(const side of[-1,1]){
    mesh(new THREE.BoxGeometry(.11,.5,.07),gold,side*.23,1.3,-.23).rotation.z=-side*.15;
    const arm=new THREE.Group();arm.position.set(side*.4,1.45,0);group.add(arm);
    mesh(new THREE.CapsuleGeometry(.12,.35,3,8),navy,0,-.22,0,arm);
    mesh(new THREE.CapsuleGeometry(.145,.09,3,8),gold,0,-.54,-.04,arm);
    parts['arm'+side]=arm;
    const leg=new THREE.Group();leg.position.set(side*.16,.84,0);group.add(leg);
    mesh(new THREE.CapsuleGeometry(.115,.36,3,8),navy,0,-.2,0,leg);
    mesh(new THREE.BoxGeometry(.25,.22,.39),orange,0,-.56,-.08,leg);
    parts['leg'+side]=leg;
    const tail=mesh(new THREE.BoxGeometry(.23,.53,.09),navy,side*.16,.72,.2);parts['tail'+side]=tail;
  }
  parts.head=mesh(new THREE.SphereGeometry(.245,12,10),skin,0,1.88,-.025);
  mesh(new THREE.SphereGeometry(.254,12,8,0,Math.PI*2,0,Math.PI*.55),dark,0,1.92,.01);
  mesh(new THREE.BoxGeometry(.39,.09,.08),dark,0,1.91,-.235);
  mesh(new THREE.BoxGeometry(.11,.045,.085),gold,-.105,1.92,-.25);
  mesh(new THREE.BoxGeometry(.11,.045,.085),gold,.105,1.92,-.25);
  const scarfGeom=new THREE.BufferGeometry();const scarfPos=new Float32Array(14*3);scarfGeom.setAttribute('position',new THREE.BufferAttribute(scarfPos,3));const indices=[];for(let i=0;i<6;i++)indices.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);scarfGeom.setIndex(indices);scarfGeom.computeVertexNormals();parts.scarf=new THREE.Mesh(scarfGeom,new THREE.MeshStandardMaterial({color:0xff6847,roughness:.8,side:THREE.DoubleSide}));group.add(parts.scarf);
  scene.add(group);return {group,parts};
}

function init(){
  try{renderer=new THREE.WebGLRenderer({canvas:$('game'),antialias:true,powerPreference:'high-performance',alpha:false});}catch(e){txt('loading','This hotel needs WebGL. Enable hardware acceleration in your browser, then reload.');console.error(e);return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,settings.quality?1.5:1));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.24;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color(0xf4b98e);scene.fog=new THREE.FogExp2(0xd09fa7,.0065);
  camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.12,1600);
  scene.add(new THREE.HemisphereLight(0xc5eaff,0x6c3b50,2.1));
  const sun=new THREE.DirectionalLight(0xffdfad,3.4);sun.position.set(-50,80,20);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-55;sun.shadow.camera.right=55;sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;sun.shadow.camera.near=1;sun.shadow.camera.far=240;sun.shadow.bias=-.0005;sun.shadow.normalBias=.035;scene.add(sun);scene.add(sun.target);scene.userData.sun=sun;
  const rim=new THREE.DirectionalLight(0x54dbef,1.2);rim.position.set(40,10,-50);scene.add(rim);
  world=buildWorld(scene);world.anchors??=[];world.enemies??=[];world.pickups??=[];world.checkpoints??=[{pos:V(0,.1,12),zone:0}];
  for(const a of[...world.anchors,...world.enemies]){a.home??=a.pos.clone();a.radius??=.8;a.type??='anchor';a.alive=true;a.used??=0;a.cooldown??=Math.random()*2+1;}
  const pm=makePlayer();playerModel=pm.group;modelParts=pm.parts;
  const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(0,15,35,.35)');g.addColorStop(1,'rgba(0,15,35,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);shadow=new THREE.Mesh(new THREE.PlaneGeometry(2.2,2.2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;scene.add(shadow);
  const ringGeo=new THREE.TorusGeometry(1.08,.028,6,48);const ringMat=new THREE.MeshBasicMaterial({color:0xffedaa,transparent:true,opacity:.85,depthTest:false});scene.userData.targetRing=new THREE.Mesh(ringGeo,ringMat);scene.add(scene.userData.targetRing);
  for(const p of world.pickups){const el=document.createElement('div');el.className='world-label';el.textContent=p.type==='secret'?'✦':'SUITE';el.style.display='none';$('hud').appendChild(el);pickupMarkers.push({p,el});}
  const arrow=document.createElement('div');arrow.id='objectiveArrow';arrow.className='objective-arrow';$('hud').appendChild(arrow);
  player.pos.copy(world.spawn||world.checkpoints[0].pos);playerModel.position.copy(player.pos);
  if(world.boss){world.boss.maxHp=world.boss.hp||6;world.boss.hp=world.boss.maxHp;world.boss.type='boss';world.boss.radius=2.5;}
  const save=store.get(SAVE_KEY);hide('continue',!save||save.completed);hide('loading');hide('hud');hide('pause');hide('end');hide('help');hide('photoNotice');syncSettings();bindEvents();resize();requestAnimationFrame(frame);
}

function bindEvents(){
  $('start')?.addEventListener('click',()=>startGame(false));$('continue')?.addEventListener('click',()=>startGame(true));$('resume')?.addEventListener('click',()=>resume());$('restart')?.addEventListener('click',()=>{resetRun();startGame(false);});$('replay')?.addEventListener('click',()=>{resetRun();startGame(false);});$('explore')?.addEventListener('click',()=>{hide('end');state.mode='playing';state.completed=true;requestLock();setMusic('terraces');});
  $('menuSound')?.addEventListener('change',e=>{settings.sound=e.target.checked;saveSettings();});
  $('howto')?.addEventListener('click',()=>{hide('help',false);$('helpClose').focus();});$('helpClose')?.addEventListener('click',()=>{hide('help');$('howto').focus();});
  $('soundToggle')?.addEventListener('click',()=>{settings.sound=!settings.sound;saveSettings();if(settings.sound)startAudio();});$('motionToggle')?.addEventListener('click',()=>{settings.motion=!settings.motion;saveSettings();});$('qualityToggle')?.addEventListener('click',()=>{settings.quality=settings.quality?0:1;saveSettings();});
  addEventListener('resize',resize);
  addEventListener('keydown',e=>{const modal=['help','pause','end'].map($).find(el=>el&&!el.hidden);if(e.code==='Tab'&&modal){e.preventDefault();const list=[...modal.querySelectorAll('button,input')].filter(el=>!el.disabled&&!el.hidden);const current=list.indexOf(document.activeElement);list[(current+(e.shiftKey?-1:1)+list.length)%list.length]?.focus();return;}if(e.code==='Escape'&&!$('help').hidden){hide('help');$('howto').focus();return;}if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&state.mode==='playing')e.preventDefault();if(!keys.has(e.code))pressed.add(e.code);keys.add(e.code);if(e.code==='Escape'){if(state.photo)togglePhoto();else if(state.mode==='playing')pause();else if(state.mode==='paused')resume();}if(e.code==='KeyM'){settings.sound=!settings.sound;saveSettings();if(settings.sound)startAudio();}if(e.code==='KeyP'&&state.mode==='playing')togglePhoto();});
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>{keys.clear();pressed.clear();touchAxis.x=touchAxis.y=0;if(state.mode==='playing')pause(false);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.mode==='playing')pause(false);});
  document.addEventListener('pointerlockchange',()=>{mouseLocked=document.pointerLockElement===$('game');});
  $('game').addEventListener('click',()=>{if(state.mode==='playing'&&!mouseLocked&&!isTouch()){requestLock();}});
  $('game').addEventListener('contextmenu',e=>e.preventDefault());
  $('game').addEventListener('pointerdown',e=>{if(state.mode!=='playing')return;if(e.pointerType==='touch'){touchLook={id:e.pointerId,x:e.clientX,y:e.clientY};return;}if(e.button===0){if(mouseLocked)pressed.add('KeyE');else {dragging=true;dragX=e.clientX;dragY=e.clientY;}}if(e.button===2)keys.add('Mouse2');});
  addEventListener('pointerup',e=>{dragging=false;if(e.button===2)keys.delete('Mouse2');if(touchLook?.id===e.pointerId)touchLook=null;});
  addEventListener('pointermove',e=>{if(state.mode!=='playing'&&!state.photo)return;let dx=0,dy=0;if(mouseLocked){dx=e.movementX;dy=e.movementY;}else if(touchLook?.id===e.pointerId){dx=(e.clientX-touchLook.x)*1.2;dy=(e.clientY-touchLook.y)*1.2;touchLook.x=e.clientX;touchLook.y=e.clientY;}else if(state.photo){dx=e.movementX;dy=e.movementY;}else if(dragging){dx=e.clientX-dragX;dy=e.clientY-dragY;dragX=e.clientX;dragY=e.clientY;}yaw-=dx*.0027;pitch=clamp(pitch+dy*.0022,-.25,1.1);});
  let joyId=null;const joy=$('joystick');if(joy){joy.addEventListener('pointerdown',e=>{joyId=e.pointerId;joy.setPointerCapture(e.pointerId);updateJoy(e);});joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)updateJoy(e);});for(const evt of['pointerup','pointercancel'])joy.addEventListener(evt,e=>{if(e.pointerId===joyId){joyId=null;touchAxis.x=touchAxis.y=0;if($('thumb'))$('thumb').style.transform='translate(-50%,-50%)';}});function updateJoy(e){const b=joy.getBoundingClientRect();const x=(e.clientX-(b.x+b.width/2))/(b.width*.35),y=(e.clientY-(b.y+b.height/2))/(b.height*.35);const l=Math.max(1,Math.hypot(x,y));touchAxis.x=x/l;touchAxis.y=y/l;if($('thumb'))$('thumb').style.transform=`translate(calc(-50% + ${touchAxis.x*32}px),calc(-50% + ${touchAxis.y*32}px))`;}}
  document.querySelectorAll('[data-action]').forEach(b=>{const action=b.dataset.action;const code={jump:'Space',swap:'KeyE',dash:'ShiftLeft',focus:'KeyQ'}[action];b.addEventListener('pointerdown',e=>{e.preventDefault();pressed.add(code);keys.add(code);b.setPointerCapture(e.pointerId);});for(const event of['pointerup','pointercancel'])b.addEventListener(event,()=>keys.delete(code));});
}
function isTouch(){return matchMedia('(pointer: coarse)').matches;}
function requestLock(){if(!isTouch()&&!state.photo){try{const p=$('game').requestPointerLock();p?.catch(()=>{});}catch{}}}
function unlock(){if(document.pointerLockElement)document.exitPointerLock();}
function startGame(continuing){
  if(!gameStarted)resetRun();gameStarted=true;state.mode='playing';hide('menu');hide('pause');hide('end');hide('hud',false);hide('help');hide('touch-controls',!isTouch());$('game').focus();
  if(continuing){const saved=store.get(SAVE_KEY);if(saved)loadSave(saved);}else {store.remove(SAVE_KEY);player.pos.copy(world.spawn||world.checkpoints[0].pos);state.checkpoint=0;}
  yaw=0;pitch=.28;camera.position.copy(player.pos).add(V(0,5,10));startAudio();requestLock();
  if(!continuing){say('CONCIERGE','The stairs have resigned. Try the gold service light.',6);say('MANAGEMENT','Gravity is not included in your room rate.',5);say('CONCIERGE','Six occupied suites. Touch the cyan doors to send them safely down.',6);toast('AFTER YOU','Look at gold. Press E to trade places.',6);}
  updateHud();
}
function resetRun(){
  Object.assign(state,{mode:'menu',time:0,playTime:0,zone:0,rooms:0,secrets:0,score:0,falls:0,swaps:0,chain:0,bestChain:0,lastSwap:-10,health:3,bossStarted:false,bossDefeated:false,guestSaved:false,completed:false,photo:false,checkpoint:0,invulnerable:0});
  for(const a of[...world.anchors,...world.enemies]){a.pos.copy(a.home);a.mesh.position.copy(a.pos);a.alive=true;a.used=0;a.mesh.visible=true;a.cooldown=1+Math.random()*2;a.displaced=0;a.charge=0;}
  for(const p of world.pickups){p.collected=false;p.mesh.visible=true;}
  if(world.boss){world.boss.hp=world.boss.maxHp;world.boss.mesh.visible=true;}
  if(world.guest){world.guest.saved=false;if(world.guest.home)world.guest.pos.copy(world.guest.home);world.guest.mesh.position.copy(world.guest.pos);world.guest.mesh.visible=true;}
  for(const b of projectiles)scene.remove(b.mesh);projectiles.length=0;for(const s of sparks)scene.remove(s.mesh);sparks.length=0;bossClock=bossVolley=bossPulse=0;lastBossPhase=-1;deathTimer=0;player.vel.set(0,0,0);player.jumps=0;player.dashReady=true;player.swapCooldown=0;player.pos.copy(world.spawn||world.checkpoints[0].pos);dialogues.length=0;state.dialogueTimer=0;hide('dialogue');state.warnedRooms=false;world.reset?.();world.setZone?.(0);if(world.boss?.core)world.boss.core.visible=false;hide('end');hide('photoNotice');
}
function pause(exit=true){if(state.mode!=='playing'||state.photo)return;state.mode='paused';hide('pause',false);$('resume').focus();keys.clear();if(exit)unlock();saveGame();}
function resume(){if(state.mode!=='paused')return;state.mode='playing';hide('pause');$('game').focus();requestLock();startAudio();}
function togglePhoto(){state.photo=!state.photo;hide('hud',state.photo);hide('photoNotice',!state.photo);if(state.photo)unlock();else requestLock();}
function saveGame(){if(!gameStarted)return;store.set(SAVE_KEY,{version:1,checkpoint:state.checkpoint,zone:state.zone,collected:world.pickups.filter(p=>p.collected).map(p=>p.id),score:state.score,falls:state.falls,swaps:state.swaps,bestChain:state.bestChain,playTime:state.playTime,bossDefeated:state.bossDefeated,guestSaved:state.guestSaved,completed:state.completed});}
function loadSave(s){state.checkpoint=Math.min(s.checkpoint||0,world.checkpoints.length-1);state.zone=s.zone||0;for(const p of world.pickups){p.collected=(s.collected||[]).includes(p.id);p.mesh.visible=!p.collected;}state.rooms=world.pickups.filter(p=>p.collected&&p.type!=='secret').length;state.secrets=world.pickups.filter(p=>p.collected&&p.type==='secret').length;for(const key of['score','falls','swaps','bestChain','playTime','bossDefeated','guestSaved','completed'])if(s[key]!==undefined)state[key]=s[key];player.pos.copy(world.checkpoints[state.checkpoint].pos);player.vel.set(0,0,0);if(state.bossDefeated&&world.boss){world.boss.hp=0;world.boss.mesh.visible=false;}if(state.guestSaved&&world.guest){world.guest.saved=true;world.guest.pos.set(0,13.5,-330);world.guest.mesh.position.copy(world.guest.pos);}world.setZone?.(state.zone);say('CONCIERGE','Welcome back. Your room is still in the air.',4);}
function say(who,line,duration=5){dialogues.push({who,line,duration});}
function toast(title,body='',duration=3){txt('toastTitle',title);txt('toastBody',body);state.toastTimer=duration;hide('toast',false);}
function addScore(n){state.score+=n;}
function burst(pos,color=0xffc66a,count=18,power=6){for(let i=0;i<count;i++){if(sparks.length>240)break;const m=new THREE.Mesh(new THREE.OctahedronGeometry(.06+Math.random()*.09,0),new THREE.MeshBasicMaterial({color,transparent:true,opacity:1}));m.position.copy(pos);scene.add(m);sparks.push({mesh:m,vel:V((Math.random()-.5)*power,Math.random()*power,(Math.random()-.5)*power),life:.5+Math.random()*.7,max:1.2});}}
function ring(pos,color=0xffc66a,radius=1){const m=new THREE.Mesh(new THREE.TorusGeometry(radius,.035,5,48),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9}));m.position.copy(pos);m.rotation.x=Math.PI/2;scene.add(m);effects.push({mesh:m,life:.55,max:.55,grow:4});}
function makeStreak(a,b){const points=[];for(let i=0;i<=16;i++){const p=a.clone().lerp(b,i/16);p.y+=Math.sin(i/16*Math.PI)*1.4;points.push(p);}const curve=new THREE.CatmullRomCurve3(points);const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,24,.065,5,false),new THREE.MeshBasicMaterial({color:0xffdb91,transparent:true,opacity:.9,depthWrite:false}));scene.add(mesh);streaks.push({mesh,life:.42});}
function floorAt(x,z,maxY=Infinity){let best=null;for(const p of world.platforms){if(x>p.x-p.w/2-.2&&x<p.x+p.w/2+.2&&z>p.z-p.d/2-.2&&z<p.z+p.d/2+.2&&p.y<=maxY+.15&&(!best||p.y>best.y))best=p;}return best;}

function chooseTarget(){
  if(state.mode!=='playing')return;
  const all=[...world.anchors.filter(a=>a.alive!==false),...world.enemies.filter(a=>a.alive!==false),...projectiles.filter(b=>!b.reflected&&b.life>0)];
  if(state.bossStarted&&!state.bossDefeated&&world.boss?.exposed)all.push(world.boss);
  if(state.bossDefeated&&!state.guestSaved&&world.guest)all.push(world.guest);
  const candidates=[];for(const a of all){const d=a.pos.distanceTo(player.pos);if(d<1.8||d>46||(a.type==='anchor'&&player.grounded&&d<5))continue;temp.copy(a.pos).project(camera);if(temp.z<0||temp.z>1||Math.abs(temp.x)>1.08||Math.abs(temp.y)>.98)continue;const aim=Math.hypot(temp.x,temp.y*.82);if(aim>1.05)continue;const priority=a.type==='boss'||a.type==='guest'?.2:a.type==='projectile'&&d<10?.18:0;const score=aim+d*.004-priority;candidates.push({a,score,screen:temp.clone()});}
  candidates.sort((a,b)=>a.score-b.score);targetList=candidates.map(c=>c.a);
  if(pressed.has('Tab')&&targetList.length){targetIndex=(Math.max(0,targetList.indexOf(target))+1)%targetList.length;target=targetList[targetIndex];lastTargetId=target.id;state.targetHoldUntil=state.time+1.5;}
  else if(target&&state.time<(state.targetHoldUntil||0)&&targetList.includes(target)){}
  else{target=targetList[0]||null;targetIndex=0;lastTargetId=target?.id||'';}
}
function doSwap(){
  if(player.swapCooldown>0||!target||state.photo)return;
  const t=target,old=player.pos.clone(),dest=t.pos.clone();
  if(t.type==='guest'&&!player.grounded){toast('GIVE THEM SOLID GROUND','Stand on a roof before trading places.',2.5);return;}
  player.swapCooldown=.28;state.swaps++;state.chain=(state.time-state.lastSwap<5.5)?state.chain+1:1;state.bestChain=Math.max(state.bestChain,state.chain);state.lastSwap=state.time;addScore(100+Math.min(state.chain,10)*25);
  makeStreak(old.clone().add(V(0,1,0)),dest);burst(old.clone().add(V(0,1,0)),0x62eddd,14,5);burst(dest,0xffd780,22,6);ring(dest);sfx('swap');flash=.32;shake=settings.motion?.13:0;
  player.pos.copy(dest);player.pos.y+=.25;player.vel.multiplyScalar(.45);player.vel.y=6.2;player.jumps=0;player.dashReady=true;player.grounded=false;state.invulnerable=Math.max(state.invulnerable,.65);
  if(t.type==='anchor'){t.pos.copy(old).add(V(0,1.1,0));t.mesh.position.copy(t.pos);t.used=state.time;t.returnDelay=1.3;}
  else if(t.type==='enemy'){t.pos.copy(old).add(V(0,1,0));t.mesh.position.copy(t.pos);t.alive=false;t.displaced=1.2;t.fallVel=4;addScore(200);toast(state.chain>2?'EXTENDED COURTESY':'AFTER YOU',state.chain>2?`${state.chain} swaps without losing the thread.`:'Security has been reassigned.',1.6);}
  else if(t.type==='projectile'){t.pos.copy(old).add(V(0,1,0));t.mesh.position.copy(t.pos);t.reflected=true;t.life=5;const goal=t.owner?.pos||world.boss?.pos;if(goal)t.vel.copy(goal).sub(t.pos).normalize().multiplyScalar(35);else t.vel.multiplyScalar(-1);addScore(250);toast('RETURN TO SENDER','Their complaint is on its way back.',1.8);}
  else if(t.type==='boss'){hurtBoss();player.vel.y=9;const f=floorAt(player.pos.x,player.pos.z,player.pos.y);if(!f)player.vel.z=9;}
  else if(t.type==='guest'){t.pos.copy(old).add(V(0,1.5,0));t.mesh.position.copy(t.pos);t.saved=true;state.guestSaved=true;player.vel.y=3;addScore(1000);say('GUEST','After you.',3);say('CONCIERGE','No. This one’s on me.',4);toast('THE LAST GUEST IS SAFE','Swap back to the main roof.',5);saveGame();}
  target=null;lastTargetId='';
}
function jump(){if(state.photo)return;if(player.grounded||player.coyote>0||player.jumps<2){const ground=player.grounded||player.coyote>0;player.vel.y=ground?11.8:10.8;player.jumps=ground?1:2;player.grounded=false;player.coyote=0;player.jumpBuffer=0;sfx('jump');ring(player.pos.clone().add(V(0,.1,0)),ground?0xfbe7bd:0x6ce9e8,.6);}}
function dash(){if(!player.dashReady||state.photo)return;player.dashReady=false;player.dashTime=.17;temp.copy(desired);if(temp.lengthSq()<.01)temp.copy(forward);temp.normalize();player.vel.x=temp.x*27;player.vel.z=temp.z*27;player.vel.y=Math.max(player.vel.y,1);state.invulnerable=Math.max(state.invulnerable,.24);sfx('dash');burst(player.pos.clone().add(V(0,.6,0)),0x75e9e1,12,3);}
function damage(){if(state.invulnerable>0||deathTimer>0||state.completed||state.photo)return;state.health--;state.invulnerable=1.7;shake=settings.motion?.4:0;sfx('hit');$('damage').style.opacity='.55';setTimeout(()=>{$('damage').style.opacity='0';},140);state.chain=0;player.vel.y=6;if(state.health<=0)respawn('Your complaint has been elevated.');else toast('MIND THE GAP','Swap with the gold shots. They work both ways.',2.6);}
function respawn(message='The hotel regrets the inconvenience.'){
  if(deathTimer>0)return;state.falls++;state.chain=0;deathTimer=.5;player.vel.set(0,0,0);flash=.8;sfx('hit');toast('A COMPLIMENTARY SECOND CHANCE',message,3);for(const b of projectiles)scene.remove(b.mesh);projectiles.length=0;
}
function finishRespawn(){player.pos.copy(world.checkpoints[state.checkpoint].pos);player.vel.set(0,0,0);player.jumps=0;player.dashReady=true;state.health=3;state.invulnerable=2;camera.position.copy(player.pos).add(V(Math.sin(yaw)*9,5,Math.cos(yaw)*9));}
function hurtBoss(){if(state.bossDefeated)return;world.boss.hp--;addScore(500);burst(world.boss.pos,0xffeab1,50,15);sfx('core');shake=settings.motion?.45:0;world.boss.hitFlash=.6;world.boss.exposed=false;bossClock=0;toast('MANAGEMENT OVERRULED',`${world.boss.hp} gravity locks remain.`,2.5);if(world.boss.hp<=0){state.bossDefeated=true;world.boss.mesh.visible=false;if(world.boss.core)world.boss.core.visible=false;for(const b of projectiles)scene.remove(b.mesh);projectiles.length=0;addScore(1500);say('MANAGEMENT','We regret that this property is no longer above you.',5);say('CONCIERGE','One guest left. Stand somewhere safe. Give them your place.',6);toast('ONE LAST COURTESY','Find the guest beyond the roof. Gold means you can trade.',7);state.health=3;saveGame();}}

function spawnShot(origin,goal,owner,speed=15){
  const group=new THREE.Group();const sphere=new THREE.Mesh(new THREE.IcosahedronGeometry(.35,1),new THREE.MeshBasicMaterial({color:0xffce75}));group.add(sphere);const halo=new THREE.Mesh(new THREE.IcosahedronGeometry(.57,0),new THREE.MeshBasicMaterial({color:0xff9949,wireframe:true,transparent:true,opacity:.65}));group.add(halo);group.position.copy(origin);scene.add(group);
  const b={id:'shot'+Math.random(),type:'projectile',pos:origin.clone(),mesh:group,vel:goal.clone().sub(origin).normalize().multiplyScalar(speed),life:6,owner,reflected:false,radius:.5};projectiles.push(b);sfx('shot');return b;
}
function updateEnemies(dt){
  for(const a of world.enemies){
    if(a.alive===false){if(a.displaced>0){a.displaced-=dt;a.fallVel+=25*dt;a.pos.y-=a.fallVel*dt;a.mesh.position.copy(a.pos);a.mesh.rotation.z+=dt*3;if(a.displaced<=0){burst(a.pos,0xffbd6f,20,8);a.mesh.visible=false;}}continue;}
    const dist=a.pos.distanceTo(player.pos);if(dist>38||state.bossDefeated)continue;
    a.mesh.lookAt(player.pos.x,a.pos.y,player.pos.z);
    if(a.charge>0){a.charge-=dt;a.mesh.scale.setScalar(1+Math.sin(state.time*22)*.06);if(a.charge<=0){spawnShot(a.pos.clone().add(V(0,.5,0)),a.aimPos||player.pos.clone().add(V(0,1,0)),a,13);a.cooldown=2.9;}}
    else{a.mesh.scale.setScalar(1);a.cooldown-=dt;if(a.cooldown<=0){a.charge=1.05;a.aimPos=player.pos.clone().add(V(0,.9,0));ring(a.pos,0xff7b57,1.2);}}
  }
  for(const a of world.anchors){if(!a.used)continue;a.returnDelay-=dt;if(a.returnDelay<=0){a.pos.lerp(a.home,1-Math.exp(-dt*1.9));a.mesh.position.copy(a.pos);if(a.pos.distanceTo(a.home)<.08){a.pos.copy(a.home);a.used=0;}}}
}
function updateBoss(dt){
  const b=world.boss;if(!b||state.bossDefeated)return;
  if(!state.bossStarted){if(player.pos.z<-285&&state.rooms>=6){state.bossStarted=true;bossClock=0;state.health=3;say('MANAGEMENT','You have exceeded your complimentary allotment of heroism.',5);toast('MANAGEMENT','Trade with its gold core when it opens. Send its shots back.',7);}else return;}
  bossClock+=dt;bossVolley-=dt;bossPulse-=dt;b.exposed=bossClock>5.3&&bossClock<9.5;
  if(bossClock>=10)bossClock=0;
  if(b.exposed&&lastBossPhase!==1){toast('THE CORE IS OPEN','Look up. E to swap.',2.5);ring(b.pos,0xfff3b4,2);lastBossPhase=1;}else if(!b.exposed)lastBossPhase=0;
  b.mesh.rotation.y+=dt*(b.exposed?.4:1.1);b.hitFlash=Math.max(0,(b.hitFlash||0)-dt);b.mesh.scale.setScalar(1+(b.hitFlash||0)*.12);
  // A gold core appears on exposure even if the architectural model has a different silhouette.
  if(!b.core){b.core=new THREE.Mesh(new THREE.IcosahedronGeometry(1.1,1),new THREE.MeshStandardMaterial({color:0xffd779,emissive:0xffa930,emissiveIntensity:1.9,metalness:.55,roughness:.2}));scene.add(b.core);}
  b.core.position.copy(b.pos);b.core.visible=b.exposed;b.core.rotation.y+=dt*2;
  if(bossVolley<=0&&!b.exposed){const n=b.hp<=3?3:2;for(let i=0;i<n;i++){const from=b.pos.clone().add(V((i-(n-1)/2)*2,0,0));spawnShot(from,player.pos.clone().add(V((i-(n-1)/2)*2,1,0)),b,15+b.maxHp-b.hp);}bossVolley=b.hp<=3?1.1:1.6;}
  if(b.hp<=3&&bossPulse<=0){bossPulse=5.5;const p=floorAt(player.pos.x,player.pos.z,player.pos.y+1);if(p){const m=new THREE.Mesh(new THREE.TorusGeometry(.8,.12,6,64),new THREE.MeshBasicMaterial({color:0xff785e,transparent:true,opacity:.8}));m.position.set(b.pos.x,p.y+.2,b.pos.z+5);m.rotation.x=-Math.PI/2;scene.add(m);effects.push({mesh:m,life:2.4,max:2.4,grow:15,hazard:true,radius:.8});toast('JUMP THE RING','Or trade your way above it.',2);}}
}
function updateShots(dt){for(let i=projectiles.length-1;i>=0;i--){const b=projectiles[i];if(!b)continue;b.life-=dt;b.pos.addScaledVector(b.vel,dt);b.mesh.position.copy(b.pos);b.mesh.rotation.y+=dt*5;
  if(b.reflected&&b.owner?.pos){temp.copy(b.owner.pos).sub(b.pos);if(temp.length()<2.8){if(b.owner.type==='boss'&&!state.bossDefeated)hurtBoss();else if(b.owner.alive!==false){b.owner.alive=false;b.owner.displaced=.2;b.owner.fallVel=3;burst(b.owner.pos,0xffc66a,28,9);addScore(350);}b.life=0;}else b.vel.lerp(temp.normalize().multiplyScalar(36),1-Math.exp(-dt*4));}
  if(!b.reflected&&b.pos.distanceTo(player.pos.clone().add(V(0,1,0)))<.95){damage();b.life=0;if(deathTimer>0)break;}
  if(b.life<=0||b.pos.y<-30){scene.remove(b.mesh);projectiles.splice(i,1);}
}}

function updatePlayer(dt){
  player.swapCooldown=Math.max(0,player.swapCooldown-dt);player.landTime=Math.max(0,player.landTime-dt);state.invulnerable=Math.max(0,state.invulnerable-dt);
  forward.set(-Math.sin(yaw),0,-Math.cos(yaw));right.set(Math.cos(yaw),0,-Math.sin(yaw));
  let mx=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+touchAxis.x;let mz=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0)-touchAxis.y;
  const gp=padMove;mx+=gp.x;mz-=gp.y;if(keys.has('ArrowLeft'))yaw+=dt*1.7;if(keys.has('ArrowRight'))yaw-=dt*1.7;if(keys.has('ArrowUp'))pitch-=dt*.8;if(keys.has('ArrowDown'))pitch+=dt*.8;pitch=clamp(pitch,-.25,1.1);
  desired.copy(forward).multiplyScalar(mz).addScaledVector(right,mx);if(desired.lengthSq()>1)desired.normalize();
  player.coyote=player.grounded?.13:Math.max(0,player.coyote-dt);
  if(pressed.has('Space'))player.jumpBuffer=.15;player.jumpBuffer=Math.max(0,player.jumpBuffer-dt);
  if(player.jumpBuffer>0)jump();
  if(pressed.has('ShiftLeft')||pressed.has('ShiftRight'))dash();
  chooseTarget();if(pressed.has('KeyE'))doSwap();
  if(pressed.has('KeyR'))respawn('Back to your last safe terrace.');
  if(player.dashTime>0){player.dashTime-=dt;player.vel.y=Math.max(player.vel.y,-1);}else{const accel=player.grounded?18:6.5;player.vel.x=lerp(player.vel.x,desired.x*10.5,1-Math.exp(-dt*accel));player.vel.z=lerp(player.vel.z,desired.z*10.5,1-Math.exp(-dt*accel));player.vel.y-=25*dt;}
  const old=player.pos.clone();player.pos.addScaledVector(player.vel,dt);player.grounded=false;
  // Descending top-plane collision plus side contacts keeps roofs solid from every approach.
  for(const p of world.platforms){
    const inside=player.pos.x>p.x-p.w/2-.28&&player.pos.x<p.x+p.w/2+.28&&player.pos.z>p.z-p.d/2-.28&&player.pos.z<p.z+p.d/2+.28;
    if(inside&&old.y>=p.y-.14&&player.pos.y<=p.y&&player.vel.y<=0){if(player.vel.y<-5){sfx('land');player.landTime=.13;burst(V(player.pos.x,p.y+.06,player.pos.z),0xf8dfac,6,2);}player.pos.y=p.y;player.vel.y=0;player.grounded=true;player.jumps=0;player.dashReady=true;}
    else if(inside&&player.pos.y<p.y-.25&&player.pos.y+1.8>p.y-(p.h||2)&&old.y<p.y-.12){const dx=player.pos.x-p.x,dz=player.pos.z-p.z;const overlapX=p.w/2+.28-Math.abs(dx),overlapZ=p.d/2+.28-Math.abs(dz);if(overlapX<overlapZ){player.pos.x=p.x+Math.sign(dx||1)*(p.w/2+.3);player.vel.x=0;}else{player.pos.z=p.z+Math.sign(dz||1)*(p.d/2+.3);player.vel.z=0;}}
  }
  if(player.pos.y<-24)respawn();
  const speed=Math.hypot(player.vel.x,player.vel.z);if(speed>.3){const wanted=Math.atan2(-player.vel.x,-player.vel.z);player.facing+=Math.atan2(Math.sin(wanted-player.facing),Math.cos(wanted-player.facing))*(1-Math.exp(-dt*14));}
  if(player.grounded&&state.time-state.lastSwap>2)state.chain=0;
  let zone=player.pos.z<-235?2:player.pos.z<-105?1:0;
  if(zone!==state.zone){state.zone=zone;world.setZone?.(zone);setMusic(zone===2?'rooftop':'terraces');const names=['THE COURTESY TERRACE','THE INVERTED CONSERVATORY','MANAGEMENT'];toast(names[zone],zone===1?'The garden has changed its mind about down.':zone===2?'Your complaint has reached the top.':'Every room deserves a way down.',5);if(zone===1)say('CONCIERGE','Lovely garden. Terrible sense of direction.',4);if(zone===2)say('MANAGEMENT','The view from the top is reserved for management.',5);}
  for(let i=0;i<world.checkpoints.length;i++){const cp=world.checkpoints[i];if(player.pos.distanceTo(cp.pos)<8&&i>state.checkpoint){state.checkpoint=i;state.health=3;toast('SAFE TERRACE','Progress saved. Take a breath.',2.8);saveGame();}}
  for(const p of world.pickups){if(p.collected||p.pos.distanceTo(player.pos.clone().add(V(0,1,0)))>2.6)continue;p.collected=true;p.mesh.visible=false;burst(p.pos,p.type==='secret'?0xffd17c:0x6dffe9,32,8);ring(p.pos,0x77ffe4,1.3);sfx('rescue');state.health=Math.min(3,state.health+1);if(p.type==='secret'){state.secrets++;addScore(700);toast('COMPLIMENTS OF THE HOUSE','A room with an unreasonable view.',3);}else{state.rooms++;addScore(500);const lines=['One suite safely on its way down.','Two down. The conservatory is ahead.','Another family gets a very unusual refund.','Four suites. Everyone’s looking out for everyone now.','Five. We’re getting them home.','All six suites are safe. Time to speak to Management.'];toast('SUITE EVACUATED',`${state.rooms} / 6 · ${lines[state.rooms-1]||''}`,4);if(state.rooms===2)say('MANAGEMENT','Your initiative has been recorded as a disturbance.',5);if(state.rooms===4)say('CONCIERGE','Imagine paying extra for late checkout and getting this.',5);if(state.rooms===6)say('CONCIERGE','That’s everyone on the guest list. The roof machinery is still holding them up.',6);}saveGame();}
  if(player.pos.z<-295&&state.rooms<6&&!state.warnedRooms){state.warnedRooms=true;toast('SOME ROOMS ARE STILL OCCUPIED','Follow the cyan suite markers before confronting Management.',6);}
  if(state.guestSaved&&!state.completed&&player.grounded&&player.pos.z<-290&&player.pos.x<12&&player.pos.x>-12)beginEnding();
}

function readGamepad(){const g=navigator.getGamepads?.()[0];if(!g)return{x:0,y:0};const dead=v=>Math.abs(v)>.17?v:0;yaw-=dead(g.axes[2]||0)*.045;pitch=clamp(pitch+dead(g.axes[3]||0)*.03,-.25,1.1);const map={0:'Space',1:'ShiftLeft',2:'KeyE',4:'Tab',9:'Escape'};for(const [i,key]of Object.entries(map)){const down=g.buttons[i]?.pressed;if(down&&!gamepadWas[i]){if(key==='Escape'){if(state.mode==='paused')resume();else if(state.mode==='playing')pause();else if(state.mode==='menu')startGame(false);}else pressed.add(key);}gamepadWas[i]=down;}if(g.buttons[6]?.pressed)keys.add('GamepadFocus');else keys.delete('GamepadFocus');return{x:dead(g.axes[0]||0),y:dead(g.axes[1]||0)};}

function animatePlayer(dt){
  playerModel.position.copy(player.pos);playerModel.rotation.y=player.facing;
  const speed=Math.hypot(player.vel.x,player.vel.z),run=state.time*Math.max(8,speed*1.45),moving=player.grounded?Math.min(speed/10,1):0;
  for(const side of[-1,1]){modelParts['leg'+side].rotation.x=player.grounded?Math.sin(run+side*Math.PI/2)*.7*moving:-.28+side*.14;modelParts['arm'+side].rotation.x=player.grounded?-Math.sin(run+side*Math.PI/2)*.65*moving:-1.1;modelParts['arm'+side].rotation.z=side*(player.grounded?.07:.35);modelParts['tail'+side].rotation.x=.1+speed*.035+Math.sin(state.time*9+side)*.07;}
  playerModel.rotation.x=player.dashTime>0?-.32:-speed*.01;playerModel.scale.y=1-(player.landTime/.13)*.13;playerModel.visible=!(state.invulnerable>.8&&Math.floor(state.time*12)%2===0);
  const p=modelParts.scarf.geometry.attributes.position;for(let i=0;i<7;i++){const t=i/6;for(let s=0;s<2;s++){p.setXYZ(i*2+s,(s-.5)*(.19-t*.11)+Math.sin(state.time*11-t*6)*t*.14,1.59-t*.25+Math.sin(state.time*7-t*4)*t*.08,.22+t*(.45+speed*.07));}}p.needsUpdate=true;modelParts.scarf.geometry.computeVertexNormals();
  const floor=floorAt(player.pos.x,player.pos.z,player.pos.y+.2);shadow.visible=!!floor;if(floor){shadow.position.set(player.pos.x,floor.y+.035,player.pos.z);shadow.material.opacity=clamp(1-(player.pos.y-floor.y)/25,.15,1);shadow.scale.setScalar(1+Math.min(player.pos.y-floor.y,20)*.025);}
}
function updateEffects(dt){
  for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.life-=dt;s.vel.y-=12*dt;s.mesh.position.addScaledVector(s.vel,dt);s.mesh.rotation.x+=dt*3;s.mesh.material.opacity=Math.max(0,s.life/s.max);if(s.life<=0){scene.remove(s.mesh);s.mesh.geometry.dispose();s.mesh.material.dispose();sparks.splice(i,1);}}
  for(let i=streaks.length-1;i>=0;i--){const s=streaks[i];s.life-=dt;s.mesh.material.opacity=Math.max(0,s.life/.42)*.85;if(s.life<=0){scene.remove(s.mesh);s.mesh.geometry.dispose();s.mesh.material.dispose();streaks.splice(i,1);}}
  for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.life-=dt;const scale=1+(e.max-e.life)*e.grow;e.mesh.scale.setScalar(scale);e.mesh.material.opacity=Math.max(0,e.life/e.max)*.8;if(e.hazard){const d=Math.hypot(player.pos.x-e.mesh.position.x,player.pos.z-e.mesh.position.z);if(Math.abs(d-scale*.8)<.8&&Math.abs(player.pos.y-e.mesh.position.y)<.75)damage();}if(e.life<=0){scene.remove(e.mesh);e.mesh.geometry.dispose();e.mesh.material.dispose();effects.splice(i,1);}}
  flash=Math.max(0,flash-dt*2);if($('flash'))$('flash').style.opacity=String(settings.motion?flash*.32:Math.min(flash,.08));shake=Math.max(0,shake-dt*2);
}
function updateCamera(dt){
  if(state.mode==='menu'){const t=elapsed*.035;camera.position.set(Math.sin(t)*20+17,14,29);camera.lookAt(0,7,-28);return;}
  if(state.mode==='ending'){const t=state.endingTime;camera.position.lerp(player.pos.clone().add(V(Math.sin(t*.09)*24,12+t*.2,25)),1-Math.exp(-dt*.8));camera.lookAt(player.pos.clone().add(V(0,3,-12)));return;}
  const speed=Math.hypot(player.vel.x,player.vel.z);cameraDistance=lerp(cameraDistance,state.focus?7.5:9.2+Math.max(0,speed-10)*.15,1-Math.exp(-dt*5));
  const height=2.4+Math.sin(pitch)*cameraDistance;
  camGoal.copy(player.pos).add(V(Math.sin(yaw)*cameraDistance*Math.cos(pitch),height,Math.cos(yaw)*cameraDistance*Math.cos(pitch)));
  camAim.copy(player.pos).add(V(-Math.sin(yaw)*2,1.55,-Math.cos(yaw)*2));
  const cFloor=floorAt(camGoal.x,camGoal.z);if(cFloor&&camGoal.y<cFloor.y+1.5)camGoal.y=cFloor.y+1.5;
  camera.position.lerp(camGoal,1-Math.exp(-dt*11));if(shake>0&&settings.motion)camera.position.add(V((Math.random()-.5)*shake,(Math.random()-.5)*shake,0));camera.lookAt(camAim);camera.fov=lerp(camera.fov,state.focus?52:player.dashTime>0?66:58,1-Math.exp(-dt*6));camera.updateProjectionMatrix();
  const sun=scene.userData.sun;sun.position.copy(player.pos).add(V(-50,80,20));sun.target.position.copy(player.pos);
}
function updateHud(){
  const names=['THE COURTESY TERRACE','THE INVERTED CONSERVATORY','MANAGEMENT'];txt('chapter',`${String(state.zone+1).padStart(2,'0')} / ${names[state.zone]}`);txt('rooms',`${state.rooms} / 6`);txt('score',state.score.toLocaleString());
  txt('objective',state.completed?'Everyone gets a sea view.':state.guestSaved?'Return to the main roof.':state.bossDefeated?'Give the last guest your place.':state.bossStarted?`Management · ${world.boss.hp} / ${world.boss.maxHp} locks`:`Evacuate the occupied suites.`);
  if($('health')){$('health').setAttribute('aria-label',`${state.health} of 3 composure`);if($('health').dataset.value!==String(state.health)){$('health').dataset.value=String(state.health);$('health').innerHTML=[0,1,2].map(i=>`<i class="${i<state.health?'full':''}"></i>`).join('');}}
  txt('chain',state.chain>1?`${state.chain}×`:'');txt('chainLabel',state.chain>1?'EXTENDED COURTESY':'');
  const label=$('targetLabel'),ret=$('reticle'),ring=scene.userData.targetRing;
  if(target&&state.mode==='playing'&&!state.photo){temp.copy(target.pos).project(camera);const x=(temp.x*.5+.5)*innerWidth,y=(-temp.y*.5+.5)*innerHeight;hide(label,false);label.style.left=`${clamp(x,Math.min(145,innerWidth*.3),innerWidth-Math.min(145,innerWidth*.3))}px`;label.style.top=`${y}px`;label.textContent=`${isTouch()?'SWAP':'E'} · ${target.type==='enemy'?'SECURITY':target.type==='projectile'?'RETURN TO SENDER':target.type==='boss'?'MANAGEMENT':target.type==='guest'?'AFTER YOU':'TRADE PLACES'} · ${Math.round(target.pos.distanceTo(player.pos))}m`;ring.visible=true;ring.position.copy(target.pos);ring.quaternion.copy(camera.quaternion);ring.scale.setScalar((target.radius||.7)*1.3+Math.sin(state.time*5)*.04);ret?.classList.add('ready');}
  else{hide(label);ring.visible=false;ret?.classList.remove('ready');}
  for(const {p,el}of pickupMarkers){if(p.collected||state.photo||p.type==='secret'&&p.pos.distanceTo(player.pos)>20){el.style.display='none';continue;}temp.copy(p.pos).add(V(0,3,0)).project(camera);const visible=temp.z>0&&temp.z<1&&Math.abs(temp.x)<.95&&Math.abs(temp.y)<.85&&p.pos.distanceTo(player.pos)<85;el.style.display=visible?'block':'none';if(visible){el.style.left=`${(temp.x*.5+.5)*innerWidth}px`;el.style.top=`${(-temp.y*.5+.5)*innerHeight}px`;el.textContent=p.type==='secret'?'✦ COMPLIMENTARY':`OCCUPIED SUITE · ${Math.round(p.pos.distanceTo(player.pos))}m`;}}
  let next=world.pickups.filter(p=>!p.collected&&p.type!=='secret').sort((a,b)=>a.pos.distanceTo(player.pos)-b.pos.distanceTo(player.pos))[0];if(state.bossDefeated&&!state.guestSaved)next=world.guest;else if(state.rooms>=6&&!state.bossDefeated)next=world.boss;else if(state.guestSaved&&!state.completed)next={pos:V(0,12,-330)};
  const arrow=$('objectiveArrow');if(next&&!state.photo){temp.copy(next.pos).project(camera);const off=temp.z>1||Math.abs(temp.x)>.9||Math.abs(temp.y)>.8;arrow.style.display=off?'block':'none';if(off){const behind=temp.z>1?-1:1;const x=clamp(temp.x*behind,-.85,.85),y=clamp(temp.y*behind,-.72,.72);arrow.style.left=`${clamp((x*.5+.5)*innerWidth,Math.min(115,innerWidth*.3),innerWidth-Math.min(115,innerWidth*.3))}px`;arrow.style.top=`${(-y*.5+.5)*innerHeight}px`;arrow.textContent=`${next===world.boss?'MANAGEMENT':next===world.guest?'LAST GUEST':state.guestSaved?'MAIN ROOF':'NEXT SUITE'} · ${Math.round(next.pos.distanceTo(player.pos))}m`;}}else arrow.style.display='none';
  document.body.classList.toggle('focusing',state.focus&&!state.photo);
}
function beginEnding(){state.completed=true;state.mode='ending';state.endingTime=0;world.complete?.();if(world.boss?.core)world.boss.core.visible=false;player.vel.set(0,0,0);state.health=3;state.score+=2000;setMusic('landing');music.landing.currentTime=0;music.landing.play().catch(()=>{});dialogues.length=0;state.dialogueTimer=0;say('CONCIERGE','There. A sea view you can survive.',6);saveGame();hide('targetLabel');scene.userData.targetRing.visible=false;unlock();}
function showEnd(){state.mode='complete';hide('end',false);hide('hud');$('explore').focus();const mins=Math.floor(state.playTime/60),secs=Math.floor(state.playTime%60).toString().padStart(2,'0');const rating=state.bestChain>=8&&state.falls<=3?'IMPECCABLE':state.bestChain>=4?'EXCEPTIONAL':'EVERYONE HOME';txt('endTitle','Everyone gets a sea view.');$('endStats').innerHTML=`<div><strong>${rating}</strong><span>Service rating</span></div><div><strong>${mins}:${secs}</strong><span>Time in the air</span></div><div><strong>${state.bestChain}×</strong><span>Best swap chain</span></div><div><strong>${state.secrets} / ${world.pickups.filter(p=>p.type==='secret').length}</strong><span>Secret views</span></div><div><strong>${state.falls}</strong><span>Second chances</span></div><div><strong>${state.score.toLocaleString()}</strong><span>Courtesy points</span></div>`;saveGame();}
function updateDialogue(dt){state.toastTimer-=dt;if(state.toastTimer<=0)hide('toast');state.dialogueTimer-=dt;if(state.dialogueTimer<=0){if(dialogues.length){const d=dialogues.shift();txt('speaker',d.who);txt('line',d.line);state.dialogueTimer=d.duration;hide('dialogue',false);}else hide('dialogue');}}
function resize(){if(!renderer)return;renderer.setPixelRatio(Math.min(devicePixelRatio,settings.quality?1.5:1));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.shadowMap.enabled=!!settings.quality;}
function frame(now){
  const rawDt=Math.max(0,(now-lastNow)/1000);frameMs=lerp(frameMs,rawDt*1000,.05);const realDt=Math.min(rawDt,.2);lastNow=now;elapsed+=realDt;padMove=readGamepad();
  if(frameMs>40&&elapsed>5&&settings.quality){slowFrames++;if(slowFrames>40){renderer.setPixelRatio(1);renderer.shadowMap.enabled=false;slowFrames=-10000;}}
  const active=state.mode==='playing'&&!state.photo;state.focus=active&&(keys.has('KeyQ')||keys.has('Mouse2')||keys.has('GamepadFocus'));const dt=realDt*(state.focus?.3:1);
  if(active){
    state.playTime+=realDt;
    if(deathTimer>0){deathTimer-=realDt;if(deathTimer<=0)finishRespawn();}
    else {
      const steps=Math.max(1,Math.ceil(dt/(1/60))),stepDt=dt/steps;
      for(let i=0;i<steps;i++){state.time+=stepDt;updatePlayer(stepDt);updateEnemies(stepDt);updateBoss(stepDt);updateShots(stepDt);if(i===0)pressed.clear();if(state.mode!=='playing'||deathTimer>0)break;}
    }
    updateDialogue(realDt);updateEffects(dt);animatePlayer(dt);
  }else if(state.mode==='ending'){state.endingTime+=realDt;updateDialogue(realDt);updateEffects(realDt);animatePlayer(realDt);if(state.endingTime>10)showEnd();}
  if((active||state.mode==='menu'||state.mode==='ending'||state.mode==='complete')&&!state.photo)world.update?.(elapsed,active?dt:realDt,state,player.pos);
  updateCamera(realDt);if(state.mode==='playing'||state.mode==='ending')updateHud();
  updateAudio(realDt);renderer.render(scene,camera);pressed.clear();requestAnimationFrame(frame);
}

init();
