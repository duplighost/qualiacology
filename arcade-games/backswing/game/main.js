import { LEVEL, centerOf } from './level.js';
import { createSimulation, FIXED_DT, sampleSurface } from './simulation.js';
import { createRenderer } from './render.js';
import { createAudio, renderAudioAudition } from './audio.js';
import { createInput } from './input.js';
import { createRenderInterpolator } from './interpolation.js';
import { createCoach } from './coaching.js';

const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search),qaMode=params.get('qa')==='1',storageScope=qaMode?'.qa':'';
const SAVE_KEY='backswing.run.v1'+storageScope,SETTINGS_KEY='backswing.settings.v1'+storageScope,BEST_KEY='backswing.best.homeward.v2'+storageScope,LEARNING_KEY='backswing.learning.v1'+storageScope;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const clone=x=>JSON.parse(JSON.stringify(x));
const formatTime=t=>{const tenths=Math.round(Math.max(0,Number.isFinite(t)?t:0)*10);return `${Math.floor(tenths/600)}:${((tenths%600)/10).toFixed(1).padStart(4,'0')}`;};
let storageFailed=false;
function read(key){try{const raw=localStorage.getItem(key);if(!raw)return null;try{return JSON.parse(raw);}catch{return key===SAVE_KEY?{invalidJSON:true}:null;}}catch{return null;}}
function write(key,value){try{value===null?localStorage.removeItem(key):localStorage.setItem(key,JSON.stringify(value));}catch{storageFailed=true;$('storage-warning')?.classList.remove('hidden');}}
const defaults={music:.48,effects:.8,quality:innerWidth<850?'balanced':'high',reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,muted:false,sensitivity:1,invertLook:false,showSpeed:false,showHints:true};
const storedSettings=read(SETTINGS_KEY)||{};
const settings={...defaults,...storedSettings};
settings.music=clamp(Number(settings.music)||0,0,1);settings.effects=clamp(Number(settings.effects)||0,0,1);
if(!['high','balanced','low'].includes(settings.quality))settings.quality='balanced';
settings.sensitivity=clamp(Number(settings.sensitivity)||1,.4,1.8);
for(const key of ['reducedMotion','muted','invertLook','showSpeed'])settings[key]=settings[key]===true;
settings.showHints=settings.showHints!==false;
const saved=read(SAVE_KEY);
let sim,view,input,audio,interpolator,coach,started=false,fromTitle=false,inspecting=false,renderError=false;
let accumulator=0,lastFrame=0,hudClock=0,toastUntil=0,flash=0,eventsForFrame=[],lastHint='',lastSaveAt=-99;
let frames=[],frameCounter=0,worstFrame=0,hiddenFrames=0,bootError=null;
const eventLog=[];
const seenNotices=new Set();
let runSplits={},galleryUsed=false,results=null,splitUntil=0,appliedQuality=null,appliedMotion=null;
const isPlaying=()=>started&&(sim?.state.phase==='playing'||inspecting&&sim?.state.phase==='finished')&&$('pause-screen').classList.contains('hidden')&&$('finish-screen').classList.contains('hidden');
function observeStep(events=[]){
  const change=coach.observe(sim.state,events);
  if(change.learningChanged)write(LEARNING_KEY,coach.serializeLearning());
}
function resetRunPresentation(){runSplits={};galleryUsed=false;results=null;seenNotices.clear();lastHint='';splitUntil=0;coach.reset(sim.state);}
function restoreRunPresentation(value){
  if(value?.version!==1)return;
  galleryUsed=value.galleryUsed===true;
  for(const [id,time]of Object.entries(value.splits||{}))if(/^deck-\d{2}$/.test(id)&&Number.isFinite(time)&&time>=0&&time<=sim.state.time)runSplits[id]=time;
}
let qaActions=null,qaFrames=0,qaDriving=false;

function show(id,yes=true){$(id).classList.toggle('hidden',!yes);}
function toast(text,kicker='',seconds=3.6){
  const el=$('toast');el.replaceChildren();if(kicker){const strong=document.createElement('strong');strong.textContent=kicker;el.append(strong);}
  el.append(document.createTextNode(text));el.classList.add('visible');toastUntil=performance.now()+seconds*1000;
}
function saveRun(force=false){
  if(!sim||!started||sim.state.phase==='finished'||inspecting)return;
  if(!force&&sim.state.time-lastSaveAt<3)return;
  const save=sim.serialize();save.ui={version:1,splits:{...runSplits},galleryUsed};
  write(SAVE_KEY,save);lastSaveAt=sim.state.time;
}
function applySettings(){
  if(view&&appliedQuality!==settings.quality){view.setQuality(settings.quality);appliedQuality=settings.quality;}
  if(view&&appliedMotion!==settings.reducedMotion){view.setReducedMotion(settings.reducedMotion);appliedMotion=settings.reducedMotion;}
  audio?.setLevels({master:.8,music:settings.music,effects:settings.effects});audio?.setMuted(!!settings.muted);
  $('music-volume').value=Math.round(settings.music*100);$('effects-volume').value=Math.round(settings.effects*100);
  $('quality').value=settings.quality;$('reduced-motion').checked=!!settings.reducedMotion;
  $('look-sensitivity').value=Math.round(settings.sensitivity*100);$('invert-look').checked=settings.invertLook;
  $('show-speed').checked=settings.showSpeed;$('show-hints').checked=settings.showHints;
  show('speed',settings.showSpeed);document.body.classList.toggle('reduced-motion',settings.reducedMotion);
  input?.setOptions({sensitivity:settings.sensitivity,invertLook:settings.invertLook});
  $('sound-button').textContent=settings.muted?'SOUND OFF':'SOUND ON';$('sound-button').setAttribute('aria-label',settings.muted?'Unmute sound':'Mute sound');
}
function fail(error){
  if(renderError)return;renderError=true;bootError=String(error?.message||error);console.error('BACKSWING stopped:',error);
  audio?.pause();input?.clear();show('loading',false);show('error-screen');
  $('error-message').textContent=/webgl|context|renderer/i.test(bootError)?'The 3D view could not start or was interrupted. Reload to reconnect to the yard. A browser with WebGL 2 is required.':'The game was interrupted. Your last saved footing is kept; reload to continue.';
}
function updateTitle(){
  const canContinue=sim.state.time>0&&sim.state.phase!=='finished';
  $('start-button').textContent=canContinue?'Return to your run':'Enter the yard';show('new-run-button',canContinue);
  const best=read(BEST_KEY);
  $('save-note').textContent=canContinue?`Saved ${sim.state.journey==='back'?'homeward':'outward'} · your bends are waiting`
    :sim.state.message|| (Number.isFinite(best?.time)?`Your quickest return: ${formatTime(best.time)}`:'Climb at your own pace. Race your way home.');
}
async function startGame(fresh=false){
  if(!sim||renderError)return;
  if(fresh){sim.reset();resetRunPresentation();write(SAVE_KEY,null);lastSaveAt=-99;input.requestCameraReset();}
  if(fresh||sim.state.time===0)audio.resetRun();
  void audio.start();started=true;inspecting=false;fromTitle=false;document.body.classList.remove('inspecting');
  input.clear('start');
  if(sim.state.phase==='paused')sim.resume({freshInput:true});else sim.start({freshInput:true});
  interpolator.reset(sim.state,fresh?'restart':'start');observeStep();
  show('title-screen',false);show('pause-screen',false);show('finish-screen',false);show('hud');
  $('game').focus();accumulator=0;lastFrame=performance.now();updateHud();
  if(sim.state.time<1)toast('Find the give. The return clock starts at the top.','THE LOW YARD',4);
  else toast(sim.state.journey==='back'?'Your held bends are still here. Bring it home.':'Your footing is saved. Keep going.','BACK IN THE YARD',2.8);
  if(sim.state.phase==='finished')showResults();
}
function configurePause(title=false){
  fromTitle=title;$('resume-button').textContent=title?'Back to the menu':'Keep moving';
  $('pause-kicker').textContent=title?'MAKE YOURSELF AT HOME':'TAKE YOUR WEIGHT OFF';
  $('pause-heading').textContent=title?'Your way.':'A moment.';
  $('pause-description').textContent=title?'Find a comfortable feel.':'The yard will hold.';
  for(const id of ['recover-button','restart-button','menu-button'])show(id,!title);
  $('menu-button').textContent=inspecting?'Return to menu':'Save & return to menu';
  if(title)$('settings-details').open=true;
  show('fullscreen-button',!!document.fullscreenEnabled);
  $('fullscreen-button').textContent=document.fullscreenElement?'Leave fullscreen':'Fullscreen';
}
function togglePause(force){
  if(!sim||!started||renderError||!$('finish-screen').classList.contains('hidden'))return;
  const shouldPause=typeof force==='boolean'?force:sim.state.phase!=='paused';
  if(shouldPause){sim.pause();input.clear('pause');audio.pause();saveRun(true);configurePause();show('pause-screen');$('resume-button').focus();}
  else {input.clear('resume');sim.resume({freshInput:true});interpolator.reset(sim.state,'resume');void audio.resume();show('pause-screen',false);$('game').focus();accumulator=0;lastFrame=performance.now();updateHud();}
}
function openTitleSettings(){configurePause(true);input?.clear('settings');show('pause-screen');$('resume-button').focus();}
function resume(){if(fromTitle){show('pause-screen',false);fromTitle=false;input.clear('settings-close');$('title-settings').focus();return;}togglePause(false);}
function restart(){eventsForFrame=[];startGame(true);}
function returnToMenu(){
  const completed=inspecting||sim.state.phase==='finished';
  if(!completed){sim.pause();saveRun(true);}else{sim.reset();resetRunPresentation();}
  started=false;inspecting=false;fromTitle=false;input.clear('menu');audio.pause();accumulator=0;
  document.body.classList.remove('inspecting');show('hud',false);show('pause-screen',false);show('finish-screen',false);
  $('toast').classList.remove('visible');$('split-note').classList.remove('visible');
  updateTitle();show('title-screen');$('start-button').focus();interpolator.reset(sim.state,'menu');
}
function menuSurface(){return ['error-screen','pause-screen','finish-screen','title-screen'].map($).find(el=>!el.classList.contains('hidden'));}
function menuItems(surface){return [...surface.querySelectorAll('button,a[href],input,select,summary')].filter(el=>!el.disabled&&el.getClientRects().length&&!el.closest('.hidden'));}
function onMenuAction(action){
  const surface=menuSurface();if(!surface)return;
  if(action==='back'){if(surface.id==='pause-screen')resume();else if(surface.id==='finish-screen')returnToMenu();return;}
  document.body.classList.add('gamepad-mode');
  const items=menuItems(surface);if(!items.length)return;
  let index=items.indexOf(document.activeElement);
  if(action==='up'||action==='down'){
    index=index<0?0:(index+(action==='down'?1:-1)+items.length)%items.length;items[index].focus();return;
  }
  const el=items[index<0?0:index];el.focus();
  if(action==='left'||action==='right'){
    const direction=action==='right'?1:-1;
    if(el.matches('input[type="range"]')){el.value=String(clamp(Number(el.value)+direction*5,Number(el.min),Number(el.max)));el.dispatchEvent(new Event('input',{bubbles:true}));}
    else if(el.matches('select')){el.selectedIndex=clamp(el.selectedIndex+direction,0,el.options.length-1);el.dispatchEvent(new Event('change',{bubbles:true}));}
    else if(el.matches('summary'))el.parentElement.open=direction>0;
    return;
  }
  if(action==='confirm'){if(el.matches('input[type="range"],select'))return;el.click();}
}
function showSplit(surfaceId,time){
  if(inspecting||surfaceId===LEVEL.finish.surfaceId||runSplits[surfaceId]!=null)return;
  runSplits[surfaceId]=time;
  const previous=read(BEST_KEY)?.splits?.[surfaceId],delta=Number.isFinite(previous)?time-previous:null;
  const label=surfaceId.replace('deck-','DECK ');
  $('split-note').textContent=delta===null?`${label} · ${formatTime(time)}`:`${delta<=0?'−':'+'}${Math.abs(delta).toFixed(1)}s · ${label}`;
  $('split-note').classList.toggle('slower',delta!==null&&delta>0);$('split-note').classList.add('visible');splitUntil=performance.now()+3200;
}
function handleEvents(events){
  for(const event of events){
    eventLog.push({...event,time:sim.state.time});if(eventLog.length>120)eventLog.shift();
    if(event.type==='land'&&LEVEL.surfaces.find(surface=>surface.id===event.surfaceId)?.returnGallery)galleryUsed=true;
    if(event.type==='checkpoint'){if(sim.state.journey==='back')showSplit(event.surfaceId,Math.max(0,(event.at??sim.state.time)-sim.state.turnTime));saveRun();}
    if(event.type==='turn'){
      runSplits={};input.requestCameraReset();saveRun(true);
    }
    if(event.type==='recover'){
      flash=settings.reducedMotion?0:.12;input.requestCameraReset();saveRun();
    }
    if(event.type==='finish')showResults();
  }
}
function showResults(){
  const state=sim.state;input.clear('finish');write(SAVE_KEY,null);
  const homeward=Math.max(0,state.time-state.turnTime);
  const previous=read(BEST_KEY),hasBest=Number.isFinite(previous?.time),isBest=!hasBest||homeward<previous.time-.005,tied=hasBest&&Math.abs(homeward-previous.time)<.005;
  results={homeward,previous:hasBest?previous.time:null,isBest};
  if(isBest||tied&&!previous.splits)write(BEST_KEY,{time:homeward,totalTime:state.time,preparationTime:state.turnTime,cleanLandings:state.stats.cleanLandings,latches:state.stats.latches,splits:{...runSplits},date:new Date().toISOString()});
  $('result-stats').replaceChildren();
  const stats=[['HOMEWARD',formatTime(homeward)],['PREPARATION',formatTime(state.turnTime)],['CLEAN TRANSFERS',String(state.stats.cleanLandings)],['BENDS KEPT',String(state.stats.latches)]];
  for(const [label,value]of stats){const cell=document.createElement('div'),v=document.createElement('span'),l=document.createElement('span');v.className='stat-value';l.className='stat-label';v.textContent=value;l.textContent=label;cell.append(v,l);$('result-stats').append(cell);}
  $('finish-copy').textContent=galleryUsed?'You found your way across. And your way back.':'Same yard. A different shape.';
  $('journey-detail').textContent=`${formatTime(state.time)} for the whole journey · ${state.stats.falls===0?'no recoveries':`${state.stats.falls} ${state.stats.falls===1?'recovery':'recoveries'}`}`;
  const margin=hasBest?Math.abs(homeward-previous.time):0,marginText=margin.toFixed(margin<.1?2:1);
  $('best-result').textContent=!hasBest?'Your first way home. Now there’s a time to beat.':tied?'You matched your quickest return.':isBest?`${marginText}s quicker than your previous best.`:`Your quickest return: ${formatTime(previous.time)} · ${marginText}s to find.`;
  show('hud',false);show('finish-screen');$('replay-button').focus();
}
function updateHud(){
  const s=sim.state,p=s.player,surface=LEVEL.surfaces.find(t=>t.id===p.surfaceId),motion=s.beams[p.surfaceId];
  const guidance=coach.read(s,{scheme:input.getScheme(),inspecting});
  const routePosition=s.journey==='out'?guidance.progress.completed:guidance.progress.total-guidance.progress.completed;
  const chapter=Math.min(2,Math.floor(Math.max(0,routePosition-.01)/4));
  $('journey-label').textContent=inspecting?'AFTER THE RETURN':s.journey==='out'?'OUTWARD':'HOMEWARD';$('chapter-number').textContent=`0${chapter+1} / 03`;
  $('objective').textContent=guidance.objective;
  $('chapter-name').textContent=LEVEL.chapters[chapter].name;
  $('timer').textContent=inspecting?formatTime(results?.homeward??s.time-s.turnTime):s.journey==='out'?'PREP':formatTime(s.time-s.turnTime);
  $('clock-caption').textContent=inspecting?'TIME SAVED':s.journey==='out'?'UNTIMED CLIMB':'YOUR RETURN';
  $('timer').setAttribute('aria-label',s.journey==='out'?'Preparation. The return clock starts at the high walk.':`Homeward time ${$('timer').textContent}`);
  [...$('chapter-track').children].forEach((el,index)=>{el.classList.toggle('current',index===chapter);el.classList.toggle('done',s.journey==='out'?index<chapter:index>chapter);});
  const sp=Math.hypot(p.vx,p.vz);$('speed').textContent=`${sp.toFixed(1)} M/S`;
  $('span-state').textContent=!p.grounded?'IN FLIGHT':surface?.kind==='spring'?motion?.latched?'BEND KEPT':`SPAN ${surface.label||''} / FREE`:'SOLID GROUND';
  const progress=inspecting?1:guidance.progress.fraction;
  $('route-fill').style.height=`${clamp(progress,0,1)*100}%`;$('route-pin').style.bottom=`${clamp(progress,0,1)*100}%`;
  const bend=guidance.bend,activeBend=!!bend&&p.grounded;
  $('load-feedback').classList.toggle('active',activeBend);
  $('load-feedback').classList.toggle('held',!!bend?.held);
  $('load-fill').style.width=`${(bend?.fraction||0)*100}%`;$('load-label').textContent=bend?.held?'BEND KEPT':'BEND';
  $('bend-value').textContent=activeBend?`${bend.travel.toFixed(1)} m`:'';
  const scheme=input.getScheme(),loadControl=scheme==='gamepad'?'A':scheme==='touch'?'LOAD':'SPACE',latchControl=scheme==='gamepad'?'X':scheme==='touch'?'OPEN':'E';
  $('bend-instruction').textContent=bend?.held?(scheme==='touch'?'TAP OPEN':`${latchControl} · OPEN`) :bend?.releasing?'KEEP MOVING':p.load>.1?'RELEASE TO LEAP':`HOLD ${loadControl} · LOAD`;
  $('latch-button').textContent=motion?.latched?'OPEN':'HOLD';$('latch-button').disabled=p.grounded&&!activeBend;
  $('latch-button').setAttribute('aria-label',motion?.latched?'Open the held bend':'Keep this bend');
  const hint=settings.showHints?guidance.hint:null,hintKey=hint?`${hint.id}:${hint.text}`:'';
  if(hintKey!==lastHint){
    const el=$('action-hint');el.replaceChildren();
    if(hint){const kicker=document.createElement('strong');kicker.textContent=hint.kicker;el.append(kicker,document.createTextNode(hint.text));el.dataset.tone=hint.tone;}
    lastHint=hintKey;
  }
  $('action-hint').classList.toggle('dim',!hint);
  if(started&&!inspecting&&s.phase==='playing'){
    for(const notice of [guidance.milestone,guidance.feedback])if(notice&&!seenNotices.has(notice.id)){
      seenNotices.add(notice.id);toast(notice.text,notice.kicker,Math.min(5,Math.max(2,notice.expiresAt-s.time)));
    }
  }
  if(performance.now()>toastUntil)$('toast').classList.remove('visible');
  if(performance.now()>splitUntil)$('split-note').classList.remove('visible');
  if(qaMode&&$('qa-readout')?.open){
    const d=window.__backswing?.diagnostics();
    $('qa-values').textContent=JSON.stringify({phase:s.phase,time:+s.time.toFixed(3),documentState:{visibility:document.visibilityState,focused:document.hasFocus()},player:{x:+p.x.toFixed(3),y:+p.y.toFixed(3),z:+p.z.toFixed(3),grounded:p.grounded,surfaceId:p.surfaceId,load:+p.load.toFixed(3)},beam:motion,stats:s.stats,frameMs:d?.frameMs,renderer:d?.renderer,audio:d?.audio,input:d?.input,events:d?.events?.slice(-5)},null,2);
  }
}
function renderFrame(now){
  if(renderError)return;
  requestAnimationFrame(renderFrame);
  const elapsed=lastFrame?Math.max(0,(now-lastFrame)/1000):1/60;lastFrame=now;
  const dt=Math.min(.06,elapsed);
  if(document.hidden){accumulator=0;hiddenFrames++;return;}
  frames.push(elapsed*1000);if(frames.length>1800)frames.shift();worstFrame=Math.max(worstFrame,elapsed*1000);frameCounter++;
  try{
    const cameraInput=input.poll(dt);eventsForFrame=[];
    if(!qaDriving&&isPlaying()){
      accumulator=Math.min(.1,accumulator+dt);let count=0;
      while(accumulator>=FIXED_DT&&count<12&&isPlaying()){
        let actions=input.consume(view.getCameraYaw());
        if(qaMode&&qaActions&&qaFrames>0){actions={...actions,...qaActions};qaFrames--;if(qaFrames===0)qaActions=null;}
        const events=sim.step(actions,FIXED_DT);observeStep(events);interpolator.capture(sim.state,events);if(events?.length)eventsForFrame.push(...events.map(event=>({...event,at:sim.state.time})));
        accumulator-=FIXED_DT;count++;
      }
      if(eventsForFrame.length)handleEvents(eventsForFrame);
    }else accumulator=0;
    if(cameraInput.reset)interpolator.reset(sim.state,'camera-cut');
    view.render(interpolator.sample(sim.state,accumulator/FIXED_DT),dt,cameraInput,eventsForFrame);if(!qaDriving)audio.update(sim.state,dt,eventsForFrame);
    hudClock+=dt;if(hudClock>.075){updateHud();hudClock=0;}
    if(flash>0){flash=Math.max(0,flash-dt*.85);$('impact-flash').style.opacity=String(flash);}
  }catch(error){fail(error);}
}

$('start-button').addEventListener('click',()=>startGame());$('new-run-button').addEventListener('click',()=>startGame(true));
$('title-settings').addEventListener('click',openTitleSettings);$('pause-button').addEventListener('click',()=>togglePause());$('resume-button').addEventListener('click',resume);
$('recover-button').addEventListener('click',()=>{const e=sim.recover();togglePause(false);if(e){observeStep(e);handleEvents(e);updateHud();}});$('restart-button').addEventListener('click',restart);
$('replay-button').addEventListener('click',restart);$('inspect-button').addEventListener('click',()=>{show('finish-screen',false);inspecting=true;document.body.classList.add('inspecting');input.clear('inspect');show('hud');updateHud();$('game').focus();});
$('menu-button').addEventListener('click',returnToMenu);$('finish-menu-button').addEventListener('click',returnToMenu);
$('fullscreen-button').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();$('fullscreen-button').textContent=document.fullscreenElement?'Leave fullscreen':'Fullscreen';}catch{$('pause-description').textContent='Fullscreen is unavailable in this window.';}});
for(const [id,key]of [['invert-look','invertLook'],['show-speed','showSpeed'],['show-hints','showHints']])$(id).addEventListener('change',e=>{settings[key]=e.target.checked;applySettings();write(SETTINGS_KEY,settings);if(coach)updateHud();});
$('look-sensitivity').addEventListener('input',e=>{settings.sensitivity=Number(e.target.value)/100;applySettings();write(SETTINGS_KEY,settings);});
$('sound-button').addEventListener('click',()=>{settings.muted=!settings.muted;applySettings();write(SETTINGS_KEY,settings);});
$('music-volume').addEventListener('input',e=>{settings.music=Number(e.target.value)/100;applySettings();write(SETTINGS_KEY,settings);});
$('effects-volume').addEventListener('input',e=>{settings.effects=Number(e.target.value)/100;applySettings();write(SETTINGS_KEY,settings);});
$('quality').addEventListener('change',e=>{settings.quality=e.target.value;applySettings();write(SETTINGS_KEY,settings);});
$('reduced-motion').addEventListener('change',e=>{settings.reducedMotion=e.target.checked;applySettings();write(SETTINGS_KEY,settings);});
$('reload-button').addEventListener('click',()=>location.reload());
window.addEventListener('resize',()=>view?.resize());
window.addEventListener('pagehide',()=>{saveRun(true);audio?.pause();});
window.addEventListener('blur',()=>{if(started&&sim?.state.phase==='playing')togglePause(true);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&started&&sim?.state.phase==='playing')togglePause(true);});
window.addEventListener('backswing-context-lost',()=>{togglePause(true);toast('The picture was interrupted. Waiting for your graphics device.','VIEW INTERRUPTED',10);});
window.addEventListener('backswing-context-restored',()=>{toast('The view is back. Resume when you’re ready.','VIEW RESTORED',6);});
for(const button of document.querySelectorAll('button'))button.addEventListener('pointerup',()=>button.blur());
document.addEventListener('keydown',e=>{if(e.code!=='Tab')return;const surface=menuSurface();if(!surface?.matches('[role=dialog]'))return;const items=menuItems(surface);if(!items.length)return;const current=items.indexOf(document.activeElement);if(e.shiftKey&&(current<=0)){e.preventDefault();items.at(-1).focus();}else if(!e.shiftKey&&(current<0||current===items.length-1)){e.preventDefault();items[0].focus();}});

async function boot(){
  const canvas=$('game');canvas.tabIndex=-1;
  sim=await createSimulation(LEVEL,saved);
  interpolator=createRenderInterpolator(sim.state);coach=createCoach(LEVEL,read(LEARNING_KEY));coach.reset(sim.state);
  if(sim.state.time>0)restoreRunPresentation(saved?.ui);else if(saved)write(SAVE_KEY,null);observeStep();
  $('loading-message').textContent='BRINGING THE YARD TO LIGHT';
  view=await createRenderer(canvas,LEVEL,{quality:settings.quality,reducedMotion:settings.reducedMotion});audio=createAudio();
  input=createInput(canvas,{isPlaying,onPause:()=>togglePause(),onMenuAction,onSchemeChange:scheme=>document.body.classList.toggle('gamepad-mode',scheme==='gamepad')});
  applySettings();view.resize();
  updateTitle();
  if(document.documentElement.dataset.offline==='true')$('edition-label').textContent='OFFLINE EDITION / YOUR OWN YARD';
  show('loading',false);show('title-screen');document.body.classList.remove('is-loading');
  requestAnimationFrame(renderFrame);
  window.__backswing={
    snapshot:()=>clone(sim.state),
    diagnostics:()=>{const sorted=frames.slice().sort((a,b)=>a-b);return {version:'1.1.0',phase:sim.state.phase,frameCount:frameCounter,frameMs:{median:sorted[Math.floor(sorted.length*.5)]||0,p95:sorted[Math.floor(sorted.length*.95)]||0,max:worstFrame},renderer:view.getDiagnostics(),interpolation:interpolator.getDiagnostics(),audio:audio.getDiagnostics(),input:input.getDiagnostics(),storageFailed,bootError,hiddenFrames,events:clone(eventLog.slice(-20))};},
    surfaces:()=>clone(LEVEL.surfaces),
    audition:options=>renderAudioAudition(options),
    sample:(id,x,z)=>{const surface=LEVEL.surfaces.find(s=>s.id===id);return surface?sampleSurface(surface,sim.state.beams[id],x,z):null;}
  };
  if(qaMode)window.__backswing.test={
    actions:(actions,steps=1)=>{qaActions={...actions};qaFrames=Math.max(1,Math.min(steps,3600));return {queued:qaFrames};},
    serialize:()=>sim.serialize(),
    resetMetrics:()=>{frames=[];frameCounter=0;worstFrame=0;eventLog.length=0;},
    complete:()=>({state:clone(sim.state),events:clone(eventLog)})
  };
  if(qaMode){
    const panel=document.createElement('details');panel.id='qa-readout';panel.open=true;
    panel.style.cssText='position:fixed;left:12px;bottom:42px;z-index:35;width:350px;max-height:38vh;overflow:auto;background:#0a2029ed;color:#e0eeee;padding:10px;margin:0;border:1px solid #79969d;font:10px/1.3 monospace;touch-action:pan-y';
    const summary=document.createElement('summary');summary.textContent='Playtest evidence';summary.style.cssText='padding:2px;font:12px system-ui;cursor:pointer';
    const run=document.createElement('button');run.textContent='Run controlled journey';run.style.cssText='padding:8px;margin:7px 0;font:12px system-ui;background:#d97751;color:#122b35';
    const note=document.createElement('p');note.textContent='Accelerated input-stepped shell test. Separate saves. This is not a native-input or frame-rate test.';
    run.addEventListener('click',async()=>{
      if(qaDriving)return;run.disabled=true;
      try{
        eventLog.length=0;qaActions=null;qaFrames=0;
        await startGame(true);qaDriving=true;audio.pause();
        const {createRouteController}=await import('./review.js');const controller=createRouteController(sim,LEVEL,{retainedBend:true});
        for(let step=0;step<24000&&sim.state.phase!=='finished';step++){
          const events=controller.step();observeStep(events);interpolator.capture(sim.state,events);if(events.length)handleEvents(events.map(event=>({...event,at:sim.state.time})));
          if(step%480===0)await new Promise(resolve=>setTimeout(resolve,0));
        }
        if(sim.state.phase!=='finished')throw new Error('Controlled journey did not finish within the bounded test.');
      }catch(error){toast(String(error.message),'CONTROLLED TEST STOPPED',8);console.error(error);}
      finally{qaDriving=false;run.disabled=false;accumulator=0;interpolator.reset(sim.state,'controlled-journey');lastFrame=performance.now();if(sim.state.phase!=='paused'&&!document.hidden)void audio.resume();updateHud();}
    });
    const values=document.createElement('pre');values.id='qa-values';values.style.cssText='white-space:pre-wrap;margin:8px 0';
    panel.append(summary,run,note,values);document.body.append(panel);
  }
  console.info('BACKSWING ready — all game assets are local.');
}
boot().catch(fail);
