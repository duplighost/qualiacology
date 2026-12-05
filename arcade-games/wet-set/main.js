import {GameModel,STEP} from './sim.js';
import {LEVEL} from './level.js';
import {createWorld} from './world.js';
import {createUI} from './ui.js';
import {WetSetAudio} from './audio.js';

const canvas=document.querySelector('#game'),touch=document.querySelector('#touch-controls'),qa=document.querySelector('#qa-readout');
const SAVE='wet-set-v1',FINISHED='wet-set-finished-v1',SETTINGS='wet-set-settings-v1',BEST='wet-set-best-v1';
let model=new GameModel(LEVEL),world,ui,audio=new WetSetAudio(),screen='title',accumulator=0,previous=performance.now(),lastSave=0,saveQueued=false,storageFailed=false,quality='high',hasSave=false,hasArchive=false,visitingArchive=false,lastStage=0;
const defaultSettings={volume:.7,music:.55,sfx:.85,muted:false,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,touchControls:false,quality:'high'};
let settings={...defaultSettings},best=null;
try{const raw=JSON.parse(localStorage.getItem(SETTINGS)||'null');if(raw){for(const k of ['volume','music','sfx'])if(typeof raw[k]==='number'&&Number.isFinite(raw[k]))settings[k]=Math.max(0,Math.min(1,raw[k]));for(const k of ['muted','reducedMotion','touchControls'])if(typeof raw[k]==='boolean')settings[k]=raw[k];if(['high','balanced','low'].includes(raw.quality))settings.quality=raw.quality;}best=JSON.parse(localStorage.getItem(BEST)||'null');hasSave=!!localStorage.getItem(SAVE);hasArchive=!!localStorage.getItem(FINISHED);}catch{}
const keys=new Set();let pointerPress=false,touchPress=false,touchBrake=false,stickX=0,stickZ=0,touchActive=false,touchDetected=matchMedia('(pointer:coarse)').matches;
const frameTimes=[];const errors=[];let tick=0,qaEnabled=new URLSearchParams(location.search).get('qa')==='1';
addEventListener('error',e=>{errors.push(e.message);if(errors.length>5)errors.shift();});
addEventListener('unhandledrejection',e=>{errors.push(String(e.reason?.message||e.reason));if(errors.length>5)errors.shift();});

function clearInput(){keys.clear();pointerPress=false;touchPress=false;touchBrake=false;stickX=0;stickZ=0;model.pressLast=false;model.state.player.pressing=false;document.querySelector('#stick-knob').style.transform='translate(-50%, -50%)';document.querySelector('#press').classList.remove('held');}
function applySettings(patch={}){
  settings={...settings,...patch};model.state.settings=settings;quality=settings.quality;
  audio.setMuted(settings.muted);audio.setVolume(settings.volume);audio.setMusic?.(settings.music);audio.setSfx?.(settings.sfx);world?.setQuality?.(quality);
  document.body.classList.toggle('reduced-motion',settings.reducedMotion);
  touchActive=touchDetected||settings.touchControls;
  document.body.classList.toggle('touch-mode',touchActive);
  touch.style.visibility=((screen==='playing'||screen==='complete')&&touchActive)?'visible':'hidden';
  try{localStorage.setItem(SETTINGS,JSON.stringify(settings));}catch{}
  resize();
}
function resize(){if(!world)return;const dpr=Math.min(devicePixelRatio||1,quality==='high'?1.5:quality==='balanced'?1.15:1);world.resize(innerWidth,innerHeight,dpr);}
function rebuild(newModel){
  clearInput();world?.dispose();model=newModel;model.state.settings=settings;model.state.best=best;world=createWorld(canvas,model.terrain,LEVEL);world.setQuality?.(settings.quality);resize();lastStage=model.state.stage;accumulator=0;previous=performance.now();
}
function changeScreen(name,extra={}){screen=name;document.body.dataset.screen=name;ui.showScreen(name,{settings,best,hasSave,hasArchive,visitingArchive,...extra});touch.style.visibility=((name==='playing'||name==='complete')&&touchActive)?'visible':'hidden';}
function saveGame(archive=false){
  if(model.state.mode==='title')return false;
  try{const data=JSON.stringify(model.serialize());if(!visitingArchive){localStorage.setItem(SAVE,data);hasSave=true;ui?.setSaveAvailable(true);}if(archive||visitingArchive){localStorage.setItem(FINISHED,data);hasArchive=true;ui?.setArchiveAvailable?.(true);}lastSave=model.state.time;return true;}
  catch{if(!storageFailed){storageFailed=true;ui?.toast('Your browser could not save this pour. You can still keep riding.',6);}return false;}
}
function queueSave(archive=false){if(saveQueued)return;saveQueued=true;const scheduled=model,archiveVisit=visitingArchive;const run=()=>{saveQueued=false;if(model===scheduled&&visitingArchive===archiveVisit)saveGame(archive);};if('requestIdleCallback'in window)requestIdleCallback(run,{timeout:1000});else setTimeout(run,0);}
function startNew(){
  audio.unlock();audio.setPaused?.(false);visitingArchive=false;rebuild(new GameModel(LEVEL));model.start();changeScreen('playing');ui.toast('Press a curve. Come back over its shoulder.',5);saveGame();canvas.focus({preventScroll:true});
}
function continueGame(archive=false){
  audio.unlock();try{const raw=archive?localStorage.getItem(FINISHED):(localStorage.getItem(SAVE)||localStorage.getItem(FINISHED));if(!raw){startNew();return;}const loaded=GameModel.fromJSON(JSON.parse(raw),LEVEL);visitingArchive=archive;rebuild(loaded);model.resume();audio.setPaused?.(false);changeScreen('playing');ui.toast(model.state.stage>=6?'Your park is still here.':'Your pour is right where you left it.',3);canvas.focus({preventScroll:true});}catch(e){ui.toast('That save could not be read. Start a fresh pour to play.',5);}
}
function pause(){if(screen!=='playing'&&screen!=='complete')return;model.pause();clearInput();audio.setPaused?.(true);saveGame(model.state.stage>=6);changeScreen('paused');}
function resume(){model.resume();clearInput();audio.unlock();audio.setPaused?.(false);changeScreen('playing');previous=performance.now();canvas.focus({preventScroll:true});}
function fullscreen(){if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});else document.documentElement.requestFullscreen?.().catch(()=>ui.toast('Fullscreen is unavailable in this window.',3));}

ui=createUI(document.querySelector('#ui'),{
  onStart:startNew,onContinue:()=>continueGame(false),onVisitPark:()=>continueGame(true),onResume:resume,onRestart:startNew,onRecover:()=>{model.recover();if(screen==='paused')resume();},
  onSettings:applySettings,onFullscreen:fullscreen,onFreeRide:()=>{audio.unlock();audio.setPaused?.(false);changeScreen('playing');canvas.focus({preventScroll:true});},onPause:pause
});
world=createWorld(canvas,model.terrain,LEVEL);model.state.settings=settings;model.state.best=best;applySettings();ui.setSaveAvailable(hasSave);ui.setArchiveAvailable?.(hasArchive);changeScreen('title');
document.querySelector('#boot').remove();
// The complete reactive score is local. Optional licensed music can be loaded
// with audio.loadMusic(url) only once a real bundled asset exists.

addEventListener('resize',resize);addEventListener('orientationchange',resize);
addEventListener('blur',()=>{if(screen==='playing'||screen==='complete')pause();clearInput();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(screen==='playing'||screen==='complete')pause();clearInput();}});
addEventListener('pagehide',()=>saveGame(model.state.stage>=6));
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();ui.toast('The graphics context paused. Reload to resume your saved pour.',8);});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{if((screen==='playing'||screen==='complete')&&e.button===0&&e.pointerType!=='touch'){pointerPress=true;canvas.setPointerCapture(e.pointerId);audio.unlock();}});
canvas.addEventListener('pointerup',()=>pointerPress=false);canvas.addEventListener('pointercancel',()=>pointerPress=false);
addEventListener('keydown',e=>{
  if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;
  if((e.target instanceof HTMLButtonElement||e.target?.tagName==='SUMMARY')&&['Space','Enter'].includes(e.code))return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  if(e.code==='Backquote'&&!e.repeat){qaEnabled=!qaEnabled;return;}
  if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat){if(screen==='playing'||screen==='complete')pause();else if(screen==='paused')resume();}return;}
  if(e.code==='KeyM'&&!e.repeat){applySettings({muted:!settings.muted});ui.toast(settings.muted?'Sound off':'Sound on',1.5);return;}
  if(e.code==='KeyF'&&!e.repeat){fullscreen();return;}
  if(screen==='title'&&e.code==='Enter'&&!(e.target instanceof HTMLButtonElement)){hasSave?continueGame():startNew();return;}
  if(screen!=='playing'&&screen!=='complete')return;
  if(e.code==='KeyR'&&!e.repeat){model.recover();ui.toast('Back on your approach. Your marks stay.',2);return;}
  keys.add(e.code);
});
addEventListener('keyup',e=>keys.delete(e.code));

const stick=document.querySelector('#stick'),knob=document.querySelector('#stick-knob');let stickId=null,stickCenter={x:0,y:0};
function markTouch(){touchDetected=true;touchActive=true;document.body.classList.add('touch-mode');if(screen==='playing'||screen==='complete')touch.style.visibility='visible';}
if(matchMedia('(pointer:coarse)').matches)markTouch();
addEventListener('touchstart',markTouch,{passive:true,once:true});
function moveStick(e){if(e.pointerId!==stickId)return;const dx=e.clientX-stickCenter.x,dy=e.clientY-stickCenter.y,range=46,n=Math.max(range,Math.hypot(dx,dy));stickX=dx/n;stickZ=dy/n;knob.style.transform=`translate(calc(-50% + ${stickX*range}px), calc(-50% + ${stickZ*range}px))`;}
stick.addEventListener('pointerdown',e=>{e.preventDefault();markTouch();stickId=e.pointerId;stick.setPointerCapture(stickId);const r=stick.getBoundingClientRect();stickCenter={x:r.left+r.width/2,y:r.top+r.height/2};moveStick(e);audio.unlock();});
stick.addEventListener('pointermove',moveStick);
function releaseStick(e){if(e.pointerId===stickId){stickId=null;stickX=0;stickZ=0;knob.style.transform='translate(-50%, -50%)';}}
stick.addEventListener('pointerup',releaseStick);stick.addEventListener('pointercancel',releaseStick);
const pressButton=document.querySelector('#press'),brakeButton=document.querySelector('#brake');
pressButton.addEventListener('pointerdown',e=>{e.preventDefault();pressButton.setPointerCapture(e.pointerId);touchPress=true;pressButton.classList.add('held');audio.unlock();});
for(const event of ['pointerup','pointercancel'])pressButton.addEventListener(event,e=>{touchPress=false;pressButton.classList.remove('held');});
brakeButton.addEventListener('pointerdown',e=>{e.preventDefault();brakeButton.setPointerCapture(e.pointerId);touchBrake=true;});for(const event of ['pointerup','pointercancel'])brakeButton.addEventListener(event,()=>touchBrake=false);
document.querySelector('#recover-touch').addEventListener('click',()=>model.recover());

function readInput(){
  let x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+stickX;
  let z=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+stickZ;
  let press=keys.has('Space')||pointerPress||touchPress,brake=keys.has('ShiftLeft')||keys.has('ShiftRight')||touchBrake;
  try{const gp=Array.from(navigator.getGamepads?.()||[]).find(Boolean);if(gp){if(Math.abs(gp.axes[0])>.12)x+=gp.axes[0];if(Math.abs(gp.axes[1])>.12)z+=gp.axes[1];press||=!!(gp.buttons[0]?.pressed||gp.buttons[7]?.pressed);brake||=!!gp.buttons[1]?.pressed;}}catch{}
  return{x,z,press,brake};
}
function complete(){
  const s=model.state;const record={elapsed:s.finishedAt,bestAir:s.stats.bestAir,bestSpeed:s.stats.bestSpeed,pressedDistance:s.stats.pressedDistance,date:new Date().toISOString()};
  if(!best||record.elapsed<best.elapsed){best=record;try{localStorage.setItem(BEST,JSON.stringify(best));}catch{}}
  s.best=best;saveGame(true);changeScreen('complete');
}
function updateOpeningHint(){
  const s=model.state,p=s.player;
  if(s.stage!==0){s.hint=undefined;return;}
  let raisedColumns=0;
  for(const x of [-27,-24,-21,-18,-15])if([11.5,12,13,14,14.5].some(z=>model.terrain.deltaAt(x,z)>.18))raisedColumns++;
  s.openingBankReady=raisedColumns>=3;
  const pressName=touchActive?'PRESS':'SPACE';
  s.hint=!s.openingBankReady?`1 · Hold ${pressName} while riding across the orange CUT line.`:
    p.z>14&&Math.abs(p.x+20)<5?`3 · Ride toward 01. Hold ${pressName} uphill; release at the crest.`:
    `2 · Release ${pressName}. Loop behind your bank, then ride toward 01.`;
}
function frame(now){
  const raw=(now-previous)/1000;previous=now;const dt=Math.min(raw,.05);frameTimes.push(raw*1000);if(frameTimes.length>180)frameTimes.shift();
  const playing=screen==='playing'||screen==='complete';
  if(playing){
    accumulator=Math.min(accumulator+dt,.067);const input=readInput();let steps=0;
    while(accumulator>=STEP&&steps<8){model.step(STEP,input);accumulator-=STEP;steps++;}
    if(model.state.stage!==lastStage){lastStage=model.state.stage;queueSave(lastStage>=6);if(lastStage<6)ui.toast(lastStage===3?'The return begins. Ride what you made.':LEVEL.challenges[lastStage].cue,3.5);}
    if(model.state.time-lastSave>20)queueSave(model.state.stage>=6);
  }else{accumulator=0;if(screen==='title')model.state.time+=dt;}
  updateOpeningHint();world.update(model.state,dt);world.render();audio.update(dt,model.state);
  model.state.presentation={riderScreen:world.projectPlayer?.(model.state.player)};
  const events=model.popEvents();for(const e of events){audio.trigger(e.type,e.amount);if(e.type==='finish')complete();}
  ui.update(model.state,LEVEL);
  if(qaEnabled&&tick%12===0){const s=model.state,p=s.player,sorted=[...frameTimes].sort((a,b)=>a-b);qa.style.display='block';qa.textContent=JSON.stringify({stage:s.stage,screen,mode:s.mode,pos:[p.x,p.y,p.z].map(v=>+v.toFixed(2)),v:[p.vx,p.vy,p.vz].map(v=>+v.toFixed(2)),ground:p.grounded,press:p.pressing,wet:+s.wetness.toFixed(2),scar:+model.terrain.deltaAt(p.x,p.z).toFixed(2),elapsed:+s.elapsed.toFixed(1),terrainVersion:model.terrain.version,path:s.path.length,crowd:s.crowd.length,frameMs:sorted.length?+sorted[Math.floor(sorted.length*.5)].toFixed(1):0,p95:sorted.length?+sorted[Math.floor(sorted.length*.95)].toFixed(1):0,render:world.diagnostics(),errors},null,1);}else if(!qaEnabled)qa.style.display='none';
  tick++;requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
