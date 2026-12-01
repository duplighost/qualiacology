import {createMatch,stepMatch,botInput,previewCut,territoryShare,COURT} from './simulation.js';
import {createRenderer} from './renderer.js';
import {createInput} from './input.js';
import {createAudio} from './audio.js';
import {OPPONENTS,DIFFICULTIES,HELP} from './content.js';

const $=id=>document.getElementById(id),canvas=$('game');
const STORAGE='boundary-dispute.progress.v1';
const defaults={version:1,unlocked:1,next:0,completed:false,results:{},bestRally:0,settings:{difficulty:'standard',music:.65,sfx:.85,muted:false,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches}};
let progress=loadProgress(),mode='menu',stage=0,state=null,demo=null,renderer,audio,input,returnOverlay='menu',settingsOrigin='menu';
let resultHandled=false,accumulator=0,lastFrame=0,frames=[],lastHUD=0,elapsed=0,simSteps=0,diagnostics=false,errorCount=0;
let hintOverride='',hintUntil=0,wasPractice=false,autoPaused=false,lastMoment='',lastEvent='';
const overlays=['menu','pause','help','settings','rivals','result','ending','fatal'];

function loadProgress(){
 try {
  const s=JSON.parse(localStorage.getItem(STORAGE)||'null');
  if(!s||s.version!==1)return structuredClone(defaults);
  const count=(value,fallback,min,max)=>Number.isFinite(Number(value))?Math.max(min,Math.min(max,Math.floor(Number(value)))):fallback;
  const level=(value,fallback)=>Number.isFinite(value)?Math.max(0,Math.min(1,value)):fallback;
  const unlocked=count(s.unlocked,1,1,6),results={};
  for(const op of OPPONENTS){
   const r=s.results?.[op.id];if(!r||typeof r!=='object'||Array.isArray(r))continue;
   results[op.id]={won:r.won===true,attempts:count(r.attempts,0,0,100000),returns:count(r.returns,0,0,100000),cuts:count(r.cuts,0,0,100000),dashes:count(r.dashes,0,0,100000),comeback:count(r.comeback,0,0,99),maxShare:level(r.maxShare,.5),longestRally:count(r.longestRally,0,0,100000),time:count(r.time,0,0,100000),score:Array.isArray(r.score)?r.score.slice(0,2).map(n=>count(n,0,0,99)):[0,0]};
  }
  return {...structuredClone(defaults),unlocked,next:count(s.next,0,0,unlocked-1),completed:s.completed===true,results,bestRally:count(s.bestRally,0,0,100000),settings:{difficulty:Object.hasOwn(DIFFICULTIES,s.settings?.difficulty)?s.settings.difficulty:'standard',music:level(s.settings?.music,defaults.settings.music),sfx:level(s.settings?.sfx,defaults.settings.sfx),muted:s.settings?.muted===true,reducedMotion:typeof s.settings?.reducedMotion==='boolean'?s.settings.reducedMotion:defaults.settings.reducedMotion}};
 }catch{return structuredClone(defaults);}
}
function save(){try{localStorage.setItem(STORAGE,JSON.stringify(progress));}catch{/* Private browser sessions may disable persistence; play remains available. */}}
function setOverlay(name){overlays.forEach(id=>{$(id).hidden=id!==name;});}
function setMode(next,overlay=null){
 mode=next;setOverlay(overlay);const playing=next==='playing';input?.setEnabled(playing);
 $('hud').hidden=!['playing','paused','result'].includes(next);$('territory').hidden=!playing;$('controls').hidden=!playing;$('hint').hidden=!playing;$('moment').hidden=!playing;
 audio?.setPaused(!['playing','result','ending'].includes(next));accumulator=0;
 if(playing){canvas.focus({preventScroll:true});autoPaused=false;}else{$(overlay)?.querySelector('button:not(:disabled),select,input')?.focus({preventScroll:true});}
}
function applySettings(){
 audio.setSettings(progress.settings);document.body.classList.toggle('reduced-motion',!!progress.settings.reducedMotion);
 $('muted').checked=!!progress.settings.muted;$('reduced-motion').checked=!!progress.settings.reducedMotion;
 $('music-volume').value=Math.round(progress.settings.music*100);$('sfx-volume').value=Math.round(progress.settings.sfx*100);$('difficulty').value=progress.settings.difficulty;
 $('mute-toggle').setAttribute('aria-label',progress.settings.muted?'Unmute sound':'Mute sound');$('mute-toggle').setAttribute('aria-pressed',String(progress.settings.muted));
}
async function unlockAudio(){try{await audio.unlock();applySettings();}catch{/* Audio failure never blocks a match. */}}
function syncMenu(){
 $('start-button').textContent=progress.completed?'Run the circuit again':progress.next>0?'Continue the circuit':'Enter the circuit';
 $('continue-note').textContent=progress.completed?'Circuit complete. All six rematches are open.':progress.next>0?`Next: ${OPPONENTS[progress.next].name} · Court ${progress.next+1}`:'No loading screen. No sign-up. Just the next point.';
}
function makeDemo(){demo=createMatch({opponent:OPPONENTS[2],difficulty:DIFFICULTIES.relaxed,seed:12791,practice:true});demo.boundary.b=-2.2;demo.boundary.s=.13;demo.boundary.fromB=-2.2;demo.boundary.targetB=-2.2;demo.boundary.fromS=.13;demo.boundary.targetS=.13;}
function startMatch(index=0,practice=false){
 stage=Math.max(0,Math.min(5,index));wasPractice=practice;resultHandled=false;
 state=createMatch({opponent:OPPONENTS[stage],difficulty:DIFFICULTIES[progress.settings.difficulty],seed:20478+stage*173+(progress.results[OPPONENTS[stage].id]?.attempts||0)*23,practice});
 lastMoment='';hintOverride=practice?HELP.practice:'';hintUntil=practice?8:0;
 $('court-number').textContent=practice?'FREE COURT':`COURT ${String(stage+1).padStart(2,'0')} / 06`;
 $('opponent-name').textContent=OPPONENTS[stage].name.toUpperCase();$('rival-short').textContent=OPPONENTS[stage].name.split(' ')[0].toUpperCase();
 $('point-target').textContent=practice?'NO SCORE · KEEP PLAYING':`FIRST TO ${OPPONENTS[stage].points}`;
 unlockAudio();setMode('playing');updateHUD(true);
}
function home(){state=null;makeDemo();syncMenu();setMode('menu','menu');}
function pause(){if(mode==='playing'){setMode('paused','pause');}else if(mode==='paused'){unlockAudio();setMode('playing');}else if(mode==='menu'&& !$('menu').hidden){}else if(mode==='menu'){setOverlay('menu');syncMenu();}}
function toggleMute(){progress.settings.muted=!progress.settings.muted;applySettings();save();}
function openSettings(origin){settingsOrigin=origin;applySettings();if(mode==='playing'){input.clear();mode='paused';}setOverlay('settings');input.setEnabled(false);audio.setPaused(true);}
function closeSettings(){
 progress.settings={difficulty:$('difficulty').value,music:Number($('music-volume').value)/100,sfx:Number($('sfx-volume').value)/100,muted:$('muted').checked,reducedMotion:$('reduced-motion').checked};save();applySettings();
 if(settingsOrigin==='pause'){setMode('paused','pause');}else{setMode('menu','menu');syncMenu();}
}
function populateRivals(){
 $('rivals-grid').replaceChildren();
 OPPONENTS.forEach((op,i)=>{const b=document.createElement('button');b.className='rival-card';b.disabled=i>=progress.unlocked;b.innerHTML=`<small>COURT ${String(i+1).padStart(2,'0')}</small><strong>${op.name.split(' ')[0].toUpperCase()}</strong><span>${op.title}</span><em>${i>=progress.unlocked?'WIN THE PREVIOUS COURT':progress.results[op.id]?.won?'REMATCH':'PLAY'}</em>`;b.addEventListener('click',()=>startMatch(i));$('rivals-grid').appendChild(b);});
 setMode('menu','rivals');
}
function processEvents(events){
 if(!events.length)return;renderer.handle?.(events);audio.handle(events);lastEvent=events[events.length-1].type;
 for(const e of events){if(e.type==='hit'&&e.side===1&&state?.stats.playerReturns===1){hintOverride=HELP.firstCut;hintUntil=state.time+7;}if(e.type==='cut'&&e.side===1&&state?.stats.playerCuts===1){hintOverride=HELP.firstDrive;hintUntil=state.time+7;}}
}
function finishMatch(){
 if(resultHandled||!state||state.practice)return;resultHandled=true;const won=state.winner===1,op=OPPONENTS[stage];
 const old=progress.results[op.id]||{};progress.results[op.id]={...old,attempts:(old.attempts||0)+1,won:old.won||won};
 if(won){progress.results[op.id]={...progress.results[op.id],score:[...state.score],returns:state.stats.playerReturns,cuts:state.stats.playerCuts,dashes:state.stats.playerDashes,comeback:state.stats.comeback,maxShare:state.stats.maxShare,longestRally:state.longestRally,time:state.time};progress.unlocked=Math.max(progress.unlocked,Math.min(6,stage+2));progress.next=Math.max(progress.next,Math.min(5,stage+1));if(stage===5)progress.completed=true;}
 progress.bestRally=Math.max(progress.bestRally,state.longestRally);save();
 $('result-kicker').textContent=won?`COURT ${stage+1} SETTLED`:'A DISPUTE WORTH REPEATING';$('result-title').textContent=won?'YOUR COURT.':'THEIR POINT.';
 $('result-you').textContent=state.score[0];$('result-them').textContent=state.score[1];$('result-quote').textContent=`“${won?op.winLine:op.lossLine}” — ${op.name.split(' ')[0]}`;
 $('result-rally').textContent=state.longestRally;$('result-returns').textContent=state.stats.playerReturns;$('result-cuts').textContent=state.stats.playerCuts;
 $('next-button').textContent=won?(stage===5?'See your circuit record':`Next: ${OPPONENTS[stage+1].name.split(' ')[0]}`):'Play that match again';
 setMode('result','result');
}
function ending(){
 const records=OPPONENTS.map(o=>progress.results[o.id]).filter(r=>r?.won),totReturns=records.reduce((n,r)=>n+(r.returns||0),0),rally=Math.max(0,...records.map(r=>r.longestRally||0));
 $('ending-record').innerHTML=`<div><b>${records.length} / 6</b><span>COURTS WON</span></div><div><b>${totReturns}</b><span>WINNING RETURNS</span></div><div><b>${rally}</b><span>LONGEST RALLY</span></div>`;
 const cuts=records.reduce((n,r)=>n+(r.cuts||0),0),share=Math.max(.5,...records.map(r=>r.maxShare||.5)),comeback=Math.max(0,...records.map(r=>r.comeback||0));
 $('ending-detail').textContent=`${cuts} territorial cuts. ${Math.round(share*100)}% was your largest claim.${comeback>0?` Your biggest comeback: ${comeback} point${comeback===1?'':'s'} down.`:''}`;
 $('circuit-results').replaceChildren();
 OPPONENTS.forEach(op=>{const r=progress.results[op.id],row=document.createElement('div');row.className='circuit-row';const name=document.createElement('span'),score=document.createElement('b'),style=document.createElement('small');name.textContent=op.name;score.textContent=r?.won?r.score.join(' : '):'—';style.textContent=r?.won?`${Math.round((r.cuts||0)/Math.max(1,r.returns||1)*100)}% CUT`:'UNPLAYED';row.append(name,score,style);$('circuit-results').append(row);});
 setMode('ending','ending');audio.handle([{type:'match',side:1,strength:1,x:0,y:0,time:state?.time||0,seq:999999}]);
}
function updateHUD(force=false){
 if(!state)return;
 $('score-you').textContent=state.practice?'—':state.score[0];$('score-them').textContent=state.practice?'—':state.score[1];
 const share=Math.round(territoryShare(state)*100);$('territory-value').textContent=share+'%';$('territory-fill').style.width=share+'%';
 $('cut-button').classList.toggle('held',!!state.players[0].cut);$('dash-fill').style.height=(state.players[0].dashCooldown/.91*100)+'%';
 let text='';if(state.players[0].returnInside)text=HELP.boundaryGrace;else if(state.time<hintUntil)text=hintOverride;else if(state.stats.playerReturns<1)text=HELP.firstReturn;else if(state.stats.playerCuts<1&&state.time<40)text=HELP.firstCut;else if(state.time<24)text='Meet it off-center to angle the return. Shift / DASH gets you there.';
 $('hint-text').textContent=text;$('hint').hidden=mode!=='playing'||!text;
 let moment='';
 if(state.phase==='ready'){
  moment='ready';$('moment-kicker').textContent=state.totalPoints===0?OPPONENTS[stage].title.toUpperCase():'NEXT POINT';$('moment-title').textContent=state.totalPoints===0?'MAKE YOUR CASE.':'PLAY ON.';$('moment-detail').textContent=state.totalPoints===0?OPPONENTS[stage].tagline:'Move when you’re ready.';
 }else if(state.phase==='point'){
  moment='point'+state.pointSerial;$('moment-kicker').textContent=state.practice?'FREE COURT':state.pointWinner===1?'YOUR POINT':'THEIR POINT';$('moment-title').textContent=state.practice?'AGAIN.':`${state.score[0]} : ${state.score[1]}`;$('moment-detail').textContent=state.practice?'Keep finding new angles.':state.pointReason;
 }
 $('moment').hidden=mode!=='playing'||!moment;lastMoment=moment;
}
function diagnosticText(){
 const s=state||demo,m=renderer.metrics||{},a=audio.diagnostics?.()||{},sorted=[...frames].sort((a,b)=>a-b),p95=sorted[Math.floor(sorted.length*.95)]||0;
 return `BOUNDARY DISPUTE · build 1.0\nMode ${mode} / ${s.phase}\nCourt ${stage+1} · ${progress.settings.difficulty}\nScore ${s.score.join(' : ')} · returns ${s.stats.returns}\nPlayer ${s.players[0].x.toFixed(2)}, ${s.players[0].y.toFixed(2)}\nBall ${s.ball.x.toFixed(2)}, ${s.ball.y.toFixed(2)}\nBoundary b=${s.boundary.b.toFixed(3)} s=${s.boundary.s.toFixed(3)}\nTarget b=${s.boundary.targetB.toFixed(3)} s=${s.boundary.targetS.toFixed(3)}\nOwn ground ${(territoryShare(s)*100).toFixed(1)}%\nOutside ${s.players[0].outside}, grace ${s.players[0].grace.toFixed(2)}\n120 Hz ticks ${simSteps}\nDisplay p95 ${p95.toFixed(1)}ms / ${frames.length} frames\nRender mean ${Number(m.averageMs||0).toFixed(2)}ms / p95 ${Number(m.p95Ms||0).toFixed(2)}ms\nCanvas ${m.width}×${m.height} DPR ${m.dpr}\nQuality ${m.quality} · particles ${m.particles}\nAudio ${JSON.stringify(a)}\nLast event ${lastEvent}\nErrors ${errorCount}`;
}
function frame(now){
 const displayDt=lastFrame?Math.max(0,(now-lastFrame)/1000):1/60;
 const dt=Math.min(.1,displayDt);lastFrame=now;elapsed+=dt;
 frames.push(displayDt*1000);if(frames.length>180)frames.shift();let events=[];
 if(mode!=='playing')input.pollMenu(now);
 if(mode==='playing'){
  const actions=input.sample(state);
  if(mode==='playing'){
   accumulator=Math.min(.10,accumulator+dt);
   while(accumulator>=COURT.step){stepMatch(state,actions,COURT.step);simSteps++;events.push(...state.events);accumulator-=COURT.step;}
   processEvents(events);audio.update(state,dt);
   if(state.phase==='won'||state.phase==='lost')finishMatch();
  }
 }else if(mode==='menu'){
  accumulator=Math.min(.1,accumulator+dt);while(accumulator>=COURT.step){stepMatch(demo,botInput(demo,1,{policy:'mixed',error:.5,reaction:.1,aggression:.6}),COURT.step);events.push(...demo.events);accumulator-=COURT.step;}renderer.handle?.(events);
 }
 const drawn=state&&mode!=='menu'?state:demo;
 renderer.render(drawn,{mode,stage:mode==='menu'?0:stage,opponent:mode==='menu'?OPPONENTS[0]:OPPONENTS[stage],reducedMotion:!!progress.settings.reducedMotion,aim:mode==='playing'&&state.players[0].cut&&!state.players[0].returnInside?previewCut(state,1):null,elapsed});
 if(now-lastHUD>80){updateHUD();lastHUD=now;if(diagnostics)$('diagnostics').textContent=diagnosticText();}
 requestAnimationFrame(frame);
}

function bind(id,fn){$(id).addEventListener('click',fn);}
try {
 renderer=createRenderer(canvas);audio=createAudio();input=createInput(canvas,renderer,{onPause:pause,onMute:toggleMute,onGesture:unlockAudio});
 applySettings();makeDemo();syncMenu();setMode('menu','menu');
 bind('start-button',()=>{if(progress.completed){progress.completed=false;progress.next=0;save();}startMatch(progress.next);});bind('practice-button',()=>startMatch(Math.min(progress.next,5),true));
 bind('rivals-button',populateRivals);bind('rivals-back',home);bind('help-button',()=>{setOverlay('help');});bind('help-back',()=>{setOverlay('menu');$('start-button').focus();});
 bind('settings-button',()=>{openSettings('menu');$('difficulty').focus();});bind('settings-back',closeSettings);bind('pause-settings',()=>{openSettings('pause');$('difficulty').focus();});
 bind('pause-toggle',pause);bind('mute-toggle',toggleMute);bind('resume-button',()=>{unlockAudio();setMode('playing');});bind('retry-button',()=>startMatch(stage,wasPractice));bind('home-button',home);
 bind('rematch-button',()=>startMatch(stage));bind('result-home',home);bind('next-button',()=>{if(state.winner!==1)startMatch(stage);else if(stage<5)startMatch(stage+1);else ending();});
 bind('champion-rematch',()=>startMatch(5));bind('ending-practice',()=>startMatch(5,true));bind('ending-home',()=>{state=null;makeDemo();populateRivals();});bind('reload-button',()=>location.reload());
 ['music-volume','sfx-volume','muted','reduced-motion'].forEach(id=>$(id).addEventListener('input',()=>{progress.settings.music=Number($('music-volume').value)/100;progress.settings.sfx=Number($('sfx-volume').value)/100;progress.settings.muted=$('muted').checked;progress.settings.reducedMotion=$('reduced-motion').checked;audio.setSettings(progress.settings);document.body.classList.toggle('reduced-motion',progress.settings.reducedMotion);save();}));
 window.addEventListener('resize',()=>{renderer.resize();input.clear();});
 window.addEventListener('keydown',e=>{if(e.code==='Tab'){const overlay=overlays.map(id=>$(id)).find(el=>!el.hidden);if(overlay){const nodes=[...overlay.querySelectorAll('button:not(:disabled),input,select,a[href]')].filter(el=>el.getClientRects().length),first=nodes[0],last=nodes.at(-1);if(first&&(!overlay.contains(document.activeElement)||(e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last))){e.preventDefault();(e.shiftKey?last:first).focus();}}}if(e.code==='Backquote'){diagnostics=!diagnostics;$('diagnostics').hidden=!diagnostics;if(diagnostics)$('diagnostics').textContent=diagnosticText();}if(e.code==='Enter'&&!e.repeat&&!e.target.matches?.('button,input,select')){if(mode==='result')$('next-button').click();else if(mode==='paused')$('resume-button').click();}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing'){autoPaused=true;setMode('paused','pause');}});
 window.addEventListener('blur',()=>{if(mode==='playing'){autoPaused=true;setMode('paused','pause');}});
 window.addEventListener('error',e=>{errorCount++;console.error('Boundary Dispute:',e.message);if(errorCount===1){$('fatal-text').textContent=e.message||'Please reload the court.';setMode('paused','fatal');}});
 window.addEventListener('unhandledrejection',e=>{errorCount++;console.error('Boundary Dispute promise:',e.reason);});
 requestAnimationFrame(frame);
}catch(err){$('fatal-text').textContent=err?.message||String(err);setOverlay('fatal');$('reload-button').onclick=()=>location.reload();console.error(err);}
