import {Duel, LABELS, TITLES, RULES, sparringInput} from './sim.mjs';
import {createAudio, renderAudioProof} from './audio.mjs';
import {createView} from './render.mjs';

const $=id=>document.getElementById(id);
const STORE='read-me-wrong:v1';
const safeRead=()=>{try{return JSON.parse(localStorage.getItem(STORE)||'{}')||{};}catch{return{};}};
let saved=safeRead();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse=matchMedia('(pointer: coarse)').matches;
if(new URLSearchParams(location.search).has('touch'))document.body.classList.add('touch-simulation');
let settings={volume:.65,muted:false,quality:coarse?'balanced':'high',reducedMotion:reduced,assist:false,showRead:true,...(saved.settings||{})};
settings.volume=Math.max(0,Math.min(1,Number(settings.volume)||0));
if(!['high','balanced','low'].includes(settings.quality))settings.quality='balanced';
const persist=()=>{try{saved.settings={...settings};localStorage.setItem(STORE,JSON.stringify(saved));}catch{/* Storage is optional, including private browsing. */}};
const sim=new Duel(settings),audio=createAudio();
audio.setVolume(settings.volume);audio.setMuted(settings.muted);
const keys=new Set();let pendingDash=false,pendingAttack=false,view=null;
let stickId=null,stickOrigin={x:0,y:0},stick={x:0,z:0},lastMode='',toastUntil=0,toastId=0,lastHud=0,lastTime=0,accumulator=0,fps=60,fpsFrames=0,fpsElapsed=0;
let pausedForDialog=false,autoplay=false,diagnosticsVisible=new URLSearchParams(location.search).has('qa');
let frameErrors=0,firstStart=false,seenRead=false,seenBreak=false,seenHit=false;
const show=(id,value)=>$(id).classList.toggle('hidden',!value);
const labels={LEFT:'LEFT FLANK',RIGHT:'RIGHT FLANK',AWAY:'OUTWARD',THROUGH:'THROUGH'};
const modelCopy=['They notice your favorite escape.','They notice what follows what.','They remember the whole match.'];
const isDialogOpen=()=>Boolean(document.querySelector('dialog[open]'));

function clearInput(){keys.clear();pendingDash=false;pendingAttack=false;stick={x:0,z:0};stickId=null;$('stick-base').style.display='none';sim.clearInput();$('dodge').classList.remove('pressed');$('strike').classList.remove('pressed');}
function applySettings(){
  sim.setSettings(settings);view?.setSettings(settings);audio.setVolume(settings.volume);audio.setMuted(settings.muted);
  $('volume').value=Math.round(settings.volume*100);$('quality').value=settings.quality;
  $('assist').checked=Boolean(settings.assist);$('reduced-motion').checked=Boolean(settings.reducedMotion);$('show-read').checked=Boolean(settings.showRead);
  $('title-sound').textContent=settings.muted?'Sound off':'Sound on';
  persist();
}
function enterMatch(options={}){
  clearInput();autoplay=false;firstStart=true;seenRead=false;seenBreak=false;seenHit=false;
  audio.unlock().catch(()=>{});audio.setPaused(false);
  sim.start(options);accumulator=0;
  show('title',false);show('result',false);show('hud',true);
  $('game').focus({preventScroll:true});toast('Make an impression.','Dodge a strike, then move in and strike back.',2.8);
  if(!options.progress){saved.progress=null;persist();}
  updateMode(true);
}
function toast(head,copy='',seconds=1.5,kind=''){
  const el=$('toast');el.querySelector('strong').textContent=head;el.querySelector('span').textContent=copy;
  el.className=`toast enter ${kind}`;toastUntil=sim.time+seconds;toastId++;
}
function statMarkup(items){return items.map(([value,label])=>`<div><strong>${value}</strong><span>${label}</span></div>`).join('');}
function displayResult(){
  const mode=sim.mode,pause=mode==='paused',lost=mode==='lost',win=mode==='won';
  show('result',true);show('hud',!pause);show('pattern',win);
  $('result-stats').innerHTML=statMarkup([[sim.stats.breaks,'reads broken'],[sim.stats.hits,'strikes landed'],[`${Math.round(sim.matchTime)}s`,'active time']]);
  $('result-secondary').classList.remove('hidden');
  if(pause){
    $('result-eyebrow').textContent='MATCH PAUSED';$('result-title').textContent='They can wait.';
    $('result-copy').textContent='Your rival’s memory stays exactly where you left it.';
    $('result-primary').textContent='Back to the match';$('result-secondary').textContent='Retry this bout';
  }else if(lost){
    $('result-eyebrow').textContent=`BOUT ${sim.round+1} LOST`;$('result-title').textContent='They caught on.';
    $('result-copy').textContent='The remembered escape became the target. Try a different direction when they commit, then strike the recovery.';
    $('result-primary').textContent='Try again · keep their memory';$('result-secondary').textContent='Retry with a clean slate';
  }else if(win){
    $('result-eyebrow').textContent='THREE BOUTS. YOUR FINAL SAY.';$('result-title').textContent='Still your move.';
    $('result-copy').textContent=sim.stats.breaks>0?'They learned your habits. You chose when to break them. This is the pattern your match left behind.':'You stayed difficult to read. Their next match can begin with everything they learned here.';
    $('result-primary').textContent='Rematch · they remember';$('result-secondary').textContent='New match · start fresh';
    const total=Math.max(1,sim.stats.escapes.reduce((a,b)=>a+b,0));
    $('pattern-bars').innerHTML=sim.stats.escapes.map((v,i)=>`<div><i style="height:${Math.max(3,v/total*42)}px"></i><small>${['LEFT','RIGHT','OUT','IN'][i]} ${v}</small></div>`).join('');
  }else{
    $('result-eyebrow').textContent=`BOUT ${sim.round+1} COMPLETE`;
    $('result-title').textContent=sim.round===0?'They noticed.':'They connected it.';
    $('result-copy').textContent=sim.round===0?'Next, they will notice sequences. Left, right, left, right is a pattern too. Their memory stays with them.':'One more bout. They will use whichever habit or sequence they trust most. You supplied the evidence.';
    $('result-primary').textContent=sim.round===0?'Bout II · Second thoughts':'Final bout · Final say';
    $('result-secondary').classList.add('hidden');
  }
  $('result-primary').focus({preventScroll:true});
}
function updateMode(force=false){
  if(sim.mode===lastMode&&!force)return;
  lastMode=sim.mode;
  if(sim.mode==='playing'){
    show('title',false);show('result',false);show('hud',true);audio.setPaused(false);
  }else if(['paused','between','lost','won'].includes(sim.mode)){
    clearInput();displayResult();
    if(sim.mode==='paused')audio.setPaused(true);
    if(sim.mode==='between'){saved.progress=sim.progress();saved.memory=sim.learner.serialize();persist();}
    if(sim.mode==='won'){
      saved.progress=null;saved.memory=sim.learner.serialize();
      saved.best={breaks:Math.max(saved.best?.breaks||0,sim.stats.breaks),time:Math.min(saved.best?.time||Infinity,sim.matchTime)};
      persist();
    }
  }else{
    show('title',true);show('hud',false);show('result',false);show('toast',false);audio.setPaused(true);
    show('continue',Boolean(saved.progress?.nextRound>=0&&saved.progress?.nextRound<3));
    show('remembered',Boolean(saved.memory?.observations));
    if(saved.progress)$('continue').textContent=`Continue · Bout ${saved.progress.nextRound+1}`;
  }
}
function pauseMatch(){if(sim.pause()){clearInput();updateMode();}}
function openDialog(id){pausedForDialog=sim.mode==='playing';if(pausedForDialog)pauseMatch();clearInput();$(id).showModal();}
function closeDialog(dialog){dialog.close();if(pausedForDialog&&sim.mode==='paused'){sim.resume();updateMode();}pausedForDialog=false;}

$('play').addEventListener('click',()=>enterMatch());
$('continue').addEventListener('click',()=>enterMatch({progress:saved.progress}));
$('remembered').addEventListener('click',()=>enterMatch({progress:{version:1,nextRound:0,learner:saved.memory}}));
$('pause').addEventListener('click',pauseMatch);
$('title-sound').addEventListener('click',()=>{settings.muted=!settings.muted;applySettings();});
$('result-primary').addEventListener('click',()=>{
  audio.unlock().catch(()=>{});
  if(sim.mode==='paused')sim.resume();
  else if(sim.mode==='lost')sim.retry(false);
  else if(sim.mode==='between'){sim.nextBout();toast(TITLES[sim.round],modelCopy[sim.round],2.5);}
  else if(sim.mode==='won'){enterMatch({keepMemory:true});return;}
  clearInput();audio.setPaused(false);accumulator=0;updateMode();$('game').focus({preventScroll:true});
});
$('result-secondary').addEventListener('click',()=>{
  if(sim.mode==='won'){enterMatch();return;}
  sim.retry(sim.mode==='lost');clearInput();audio.setPaused(false);accumulator=0;updateMode();$('game').focus({preventScroll:true});
});
$('result-menu').addEventListener('click',()=>{sim.toTitle();autoplay=false;clearInput();updateMode();});
document.querySelectorAll('[data-action="settings"]').forEach(b=>b.addEventListener('click',()=>openDialog('settings-dialog')));
document.querySelectorAll('[data-action="help"]').forEach(b=>b.addEventListener('click',()=>openDialog('help-dialog')));
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeDialog(b.closest('dialog'))));
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('cancel',event=>{event.preventDefault();closeDialog(d);}));
$('volume').addEventListener('input',event=>{settings.volume=Number(event.target.value)/100;applySettings();});
$('quality').addEventListener('change',event=>{settings.quality=event.target.value;applySettings();});
$('assist').addEventListener('change',event=>{settings.assist=event.target.checked;applySettings();});
$('reduced-motion').addEventListener('change',event=>{settings.reducedMotion=event.target.checked;applySettings();});
$('show-read').addEventListener('change',event=>{settings.showRead=event.target.checked;applySettings();});
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{$('fullscreen').textContent='Full screen unavailable here';}});
document.addEventListener('fullscreenchange',()=>{$('fullscreen').textContent=document.fullscreenElement?'Leave full screen':'Enter full screen';});
$('reload').addEventListener('click',()=>location.reload());

const movementKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
window.addEventListener('keydown',event=>{
  if(isDialogOpen())return;
  if(event.code==='Escape'||event.code==='KeyP'){
    if(event.repeat)return;event.preventDefault();
    if(sim.mode==='paused'){sim.resume();updateMode();}else pauseMatch();return;
  }
  if(event.code==='F2'){event.preventDefault();diagnosticsVisible=!diagnosticsVisible;show('diagnostics',diagnosticsVisible);return;}
  if(sim.mode!=='playing')return;
  if([...movementKeys,'Space','ShiftLeft','ShiftRight','KeyJ','KeyK'].includes(event.code))event.preventDefault();
  keys.add(event.code);
  if(event.repeat)return;
  if(['Space','ShiftLeft','ShiftRight'].includes(event.code))pendingDash=true;
  if(event.code==='KeyJ'||event.code==='KeyK')pendingAttack=true;
});
window.addEventListener('keyup',event=>keys.delete(event.code));
window.addEventListener('blur',()=>{clearInput();pauseMatch();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();pauseMatch();}});
$('game').addEventListener('pointerdown',event=>{if(sim.mode==='playing'&&event.pointerType==='mouse'&&event.button===0){pendingAttack=true;event.preventDefault();}});
$('game').addEventListener('contextmenu',event=>event.preventDefault());

const pad=$('touch-pad');
pad.addEventListener('pointerdown',event=>{
  if(sim.mode!=='playing'||stickId!==null)return;
  event.preventDefault();stickId=event.pointerId;pad.setPointerCapture(stickId);
  const rect=pad.getBoundingClientRect();stickOrigin={x:event.clientX,y:event.clientY};
  $('stick-base').style.left=`${event.clientX-rect.left}px`;$('stick-base').style.top=`${event.clientY-rect.top}px`;$('stick-base').style.display='block';
  $('stick-thumb').style.transform='translate(0px,0px)';
});
pad.addEventListener('pointermove',event=>{
  if(event.pointerId!==stickId)return;
  const dx=event.clientX-stickOrigin.x,dy=event.clientY-stickOrigin.y,len=Math.hypot(dx,dy),cap=Math.min(44,len),scale=len>.001?cap/len:0;
  stick={x:dx*scale/44,z:dy*scale/44};
  if(len<7)stick={x:0,z:0};
  $('stick-thumb').style.transform=`translate(${dx*scale}px,${dy*scale}px)`;
});
const releaseStick=event=>{if(event.pointerId===stickId){stickId=null;stick={x:0,z:0};$('stick-base').style.display='none';}};
pad.addEventListener('pointerup',releaseStick);pad.addEventListener('pointercancel',releaseStick);pad.addEventListener('lostpointercapture',releaseStick);
for(const [id,kind]of[['dodge','dash'],['strike','attack']]){
  const b=$(id);b.addEventListener('pointerdown',event=>{
    if(sim.mode!=='playing')return;event.preventDefault();event.stopPropagation();b.setPointerCapture(event.pointerId);b.classList.add('pressed');
    if(kind==='dash')pendingDash=true;else pendingAttack=true;
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,()=>b.classList.remove('pressed'));
  b.addEventListener('keydown',event=>{if(event.code==='Enter'&&sim.mode==='playing'){if(kind==='dash')pendingDash=true;else pendingAttack=true;}});
}

function readInput(){
  const mx=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+stick.x;
  const mz=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+stick.z;
  const result={mx,mz,dash:pendingDash,attack:pendingAttack};pendingDash=false;pendingAttack=false;return result;
}
function consumeEvents(events){
  view?.handleEvents(events);
  for(const event of events){
    audio.event(event.type,event);
    if(event.type==='readBroken'){seenBreak=true;toast('READ BROKEN',`${labels[event.actual]||event.actual} instead of ${labels[event.prediction]||event.prediction}. Strike now.`,1.5,'break');}
    if(event.type==='study'&&event.learned&&!seenRead){seenRead=true;toast('They’re sure of you.','Their planted stance points toward your expected escape.',2.2);}
    if(event.type==='block'&&!seenHit&&sim.stats.blocks===2)toast('Find the opening.','Dodge their attack. Strike while they recover.',2);
    if(event.type==='hit')seenHit=true;
    if(event.type==='hurt'){$('hit-flash').style.opacity=settings.reducedMotion?'.45':'1';}
    if(['boutWin','matchWin','loss'].includes(event.type)){show('toast',false);toastUntil=0;}
  }
}
function updateHUD(){
  const p=sim.player,e=sim.rival;
  $('your-hp').style.transform=`scaleX(${p.hp/p.maxHp})`;$('rival-hp').style.transform=`scaleX(${e.hp/e.maxHp})`;
  $('your-hp-label').textContent=`${p.hp} / ${p.maxHp}`;$('rival-hp-label').textContent=`${e.hp} / ${e.maxHp}`;
  $('round-number').textContent=`BOUT ${['I','II','III'][sim.round]} / III`;$('round-name').textContent=TITLES[sim.round];$('round-model').textContent=modelCopy[sim.round];
  show('read-card',settings.showRead);
  const forecast=sim.learner.predict(sim.round);
  const active=['prepare','commit','strike'].includes(e.state);
  const confident=active?e.learned:forecast.eligible;
  const pred=active?e.prediction:forecast.label,source=active?e.source:forecast.source;
  $('read-card').classList.toggle('confident',confident);
  $('read-eyebrow').textContent=e.broken?'THEY GOT IT WRONG':confident?'THEY EXPECT':source==='sequence'?'THEY NOTICE A SEQUENCE':'THEY ARE WATCHING';
  $('read-confidence').textContent=sim.learner.observations?`${Math.round((active?e.confidence:forecast.belief)*100)}%`:'—';
  let arrow='';
  if(active&&sim._threat){const d=sim.directionFor(pred);const a=Math.atan2(d.z*(innerWidth/innerHeight<.85?.8:.65),d.x);arrow=['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(a/(Math.PI/4))+8)%8]+' ';}
  $('read-label').textContent=e.broken?'Counter. Now.':sim.learner.observations?`${arrow}${labels[pred]}`:'No assumptions. Yet.';
  $('read-detail').textContent=e.broken?'That certainty cost them their balance.':source==='sequence'&&forecast.context?`After ${labels[forecast.context]}, you tend to go here.`:confident?'A stronger commitment. A bigger mistake.':`${sim.learner.observations} escape${sim.learner.observations===1?'':'s'} observed. Your next one is yours.`;
  const probabilities=active&&sim._threat?sim._threat.probabilities:forecast.probabilities;
  [...$('belief-bars').children].forEach((el,i)=>{el.querySelector('i').style.height=`${Math.max(8,probabilities[i]*100)}%`;el.classList.toggle('active',LABELS[i]===pred&&confident);});
  $('dodge-ready').style.setProperty('--ready',Math.max(0,1-p.dashCooldown/RULES.dashCooldown));
  if(sim.mode==='playing'){
    const hint=!seenHit?'Dodge their strike. Move in. Strike the recovery.':!seenRead?'A repeated escape becomes an expectation.':!seenBreak?'When they commit to your habit, change direction.':'Use a habit. Then break it.';
    $('hint-text').textContent=hint;$('hint').classList.toggle('dim',sim.matchTime>55&&seenBreak);
  }
  if(toastUntil&&sim.time>toastUntil){show('toast',false);toastUntil=0;}
  $('hit-flash').style.opacity=String(Math.max(0,p.hitTimer*2));
  if(diagnosticsVisible){
    const v=view?.stats()||{},a=audio.stats();
    $('diagnostics').textContent=`${v.renderer||'renderer'}\n${fps.toFixed(1)} fps · ${v.drawCalls??'?'} draws · ${v.triangles??'?'} tris\n${sim.mode} · bout ${sim.round+1} · ${e.state}\nplayer ${p.x.toFixed(2)}, ${p.z.toFixed(2)} · hp ${p.hp}\nreads ${sim.stats.committedReads} · breaks ${sim.stats.breaks}\n${a.contextState||a.state||'audio'} · ${JSON.stringify(a).slice(0,220)}\nerrors ${frameErrors}`;
  }
}
function resize(){view?.resize(innerWidth,innerHeight);}
window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);

// Visible QA controls are only created for an explicitly requested QA URL.
// They exercise the same rules/input pipeline and are not part of a normal match.
if(new URLSearchParams(location.search).has('qa')){
  const controls=document.createElement('div');controls.id='qa-controls';controls.style.cssText='position:fixed;left:12px;top:110px;z-index:60;display:flex;gap:5px;flex-wrap:wrap;max-width:310px';
  for(const [label,fn]of[
    ['Run match',()=>{enterMatch();autoplay=true;}],
    ['Stop driver',()=>{autoplay=false;clearInput();}],
    ['Final bout',()=>{enterMatch();sim.round=2;sim.resetActors();}],
    ['Lose bout',()=>{enterMatch();sim.player.hp=1;}],
  ]){const b=document.createElement('button');b.textContent=label;b.style.cssText='font:11px Arial;padding:7px;background:#213e32;color:white;border:1px solid #799a7a';b.onclick=fn;controls.appendChild(b);}document.body.appendChild(controls);
  const proofButton=document.createElement('button');proofButton.textContent='Render audio proof';proofButton.style.cssText='font:11px Arial;padding:7px;background:#213e32;color:white;border:1px solid #799a7a';controls.appendChild(proofButton);
  proofButton.onclick=async()=>{
    proofButton.disabled=true;proofButton.textContent='Rendering audio…';
    try{
      const proof=await renderAudioProof();
      let output=document.getElementById('audio-proof');
      if(!output){output=document.createElement('pre');output.id='audio-proof';output.style.cssText='position:fixed;right:12px;bottom:12px;width:340px;max-height:55vh;overflow:auto;background:#0b1717f5;color:#fff;padding:15px;z-index:80;font:10px monospace;user-select:text;touch-action:pan-y';document.body.appendChild(output);}
      output.textContent=JSON.stringify(proof.metrics,null,2);
      const a=document.createElement('a');a.textContent='Download audio proof';a.href=URL.createObjectURL(proof.blob);a.download=proof.filename;a.style.cssText='display:block;color:#ff9770;padding:8px;background:#13231b';controls.appendChild(a);
      proofButton.textContent='Audio rendered';
    }catch(error){proofButton.textContent=`Audio test: ${error.message}`;proofButton.disabled=false;}
  };
}
function frame(timestamp){
  const raw=lastTime?(timestamp-lastTime)/1000:1/60;lastTime=timestamp;
  const dt=Math.min(.06,Math.max(.001,raw));
  fpsFrames++;fpsElapsed+=raw;
  if(fpsElapsed>=.5){fps=fpsFrames/fpsElapsed;fpsFrames=0;fpsElapsed=0;}
  try{
    accumulator=Math.min(accumulator+dt,.1);
    let input=null;
    while(accumulator>=RULES.step){
      if(input===null)input=readInput();
      if(autoplay&&sim.mode==='between')sim.nextBout();
      sim.step(RULES.step,autoplay?sparringInput(sim):input);
      input={...input,dash:false,attack:false};accumulator-=RULES.step;
    }
    const events=sim.takeEvents();consumeEvents(events);updateMode();
    view.render(sim,dt);audio.update(sim,dt);
    if(timestamp-lastHud>66){updateHUD();lastHud=timestamp;}
  }catch(error){
    frameErrors++;console.error('Game frame error:',error);
    if(frameErrors===1){sim.pause();updateMode();$('result-copy').textContent='The match encountered a rendering problem. You can return to the hall and try again.';}
    if(frameErrors>3){show('failure',true);$('failure-message').textContent=`The game stopped safely after a rendering error: ${String(error.message||error)}`;return;}
  }
  requestAnimationFrame(frame);
}

try{
  applySettings();view=await createView($('game'),settings);resize();show('loading',false);updateMode(true);show('diagnostics',diagnosticsVisible);requestAnimationFrame(frame);
}catch(error){
  console.error('Game initialization failed:',error);show('loading',false);show('failure',true);
  $('failure-message').textContent=`The graphics could not initialize. Try a current browser; hardware acceleration enables the full presentation. ${error?.message?`Details: ${error.message}`:''}`;
}
