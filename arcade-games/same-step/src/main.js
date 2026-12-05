import { Game } from './core.js';
import { LEVELS } from './levels.js';
import { GameScene } from './scene.js';
import { AudioSystem } from './audio.js';
import { createRouteController } from './route.js';

const $=id=>document.getElementById(id);
const SAVE_KEY='same-step-campaign-v1',SETTINGS_KEY='same-step-settings-v1';
const defaults={music:.62,sfx:.82,muted:false,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,touchControls:matchMedia('(pointer:coarse)').matches,quality:'balanced',difficulty:'normal'};
function stored(key){try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}}
function store(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
let settings={...defaults,...(stored(SETTINGS_KEY)||{})};
if(!['high','balanced','low'].includes(settings.quality))settings.quality='balanced';
if(!['assisted','normal','hard'].includes(settings.difficulty))settings.difficulty='normal';
settings.music=Math.max(0,Math.min(1,Number(settings.music)||0));settings.sfx=Math.max(0,Math.min(1,Number(settings.sfx)||0));
let saved=stored(SAVE_KEY),game,scene,audio;
let screen='title',settingsReturn='title',lastResult='',lastLevel=-1;
let lastTime=performance.now(),accumulator=0,elapsed=0,hudTimer=0,feedbackTimer=0,hintTimer=0,introTimer=0,flashTimer=0,footstepTimer=0;
let walkoutTime=0,walkoutKind='',performanceSkipFrame=true,activeWallTime=0;
let route=null,routeSession=null;
let qaClock='raf',frameRequest=0,frameTimeout=0,guardHintShown=false;
let pointerWorld=null,pointerAim=false,lastMouse={x:0,y:0},pointerSeen=false;
const keys=new Set(),edges={jab:false,sweep:false,dash:false};
const touchMove={x:0,z:0};let joystickId=null;
const padPrevious=new Map();let gamepadConnected=false;
const frameSamples=[],eventsJournal=[];let totalRenderFrames=0;
const qa=new URLSearchParams(location.search).has('qa');
const roman=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
let touchMode=!!settings.touchControls;
document.body.classList.toggle('touch',touchMode);
const threatElements=Array.from({length:4},()=>{const el=document.createElement('div');el.className='edge-threat hidden';el.innerHTML='<i></i><span></span>';$('threat-indicators').append(el);return el;});

try {
  game=new Game({difficulty:settings.difficulty,saved});
  scene=new GameScene($('world'),settings);
  audio=new AudioSystem();audio.setVolumes({master:.72,music:settings.music,sfx:settings.sfx});audio.setMuted(settings.muted);
  window.__sameStepReady=true;$('boot').classList.add('hidden');
} catch(error){
  $('boot').classList.add('hidden');$('fatal-message').textContent=error.message||String(error);$('fatal-screen').classList.remove('hidden');console.error(error);throw error;
}

function visible(id,bool){$(id).classList.toggle('hidden',!bool);}
function clearInput(){keys.clear();edges.jab=edges.sweep=edges.dash=false;touchMove.x=touchMove.z=0;joystickId=null;$('joystick').querySelector('i').style.transform='';}
function setScreen(next){
  screen=next;clearInput();
  visible('title-screen',next==='title');visible('pause-screen',next==='pause');visible('settings-screen',next==='settings');visible('chapters-screen',next==='chapters');
  visible('result-screen',next==='result');visible('hud',next==='play'||next==='result');visible('touch-controls',touchMode&&next==='play');
  visible('walkout',next==='play'&&!!walkoutKind);
  scene.setMenu(next==='title'||next==='chapters'||(next==='settings'&&settingsReturn==='title'));
  audio.setPaused(next!=='play'&&next!=='result');accumulator=0;performanceSkipFrame=true;
  if(next==='play')$('world').focus({preventScroll:true});
}
function refreshTitle(){
  saved=stored(SAVE_KEY);
  const hasSave=!!saved&&Number.isFinite(saved.levelIndex);
  visible('continue-button',hasSave);visible('chapters-button',hasSave&&Number(saved.unlocked)>0);
  $('start-button').className=hasSave?'text-button':'primary';$('start-button').textContent=hasSave?'Begin again':'Enter the theatre';
  const ix=Math.max(0,Math.min(9,saved?.levelIndex||0));
  $('save-summary').textContent=hasSave?`Movement ${roman[ix]} · ${LEVELS[ix].name}`:'';
}

function saveProgress(){if(routeSession)return;const value=game.getSave();if(store(SAVE_KEY,value))saved=value;}
async function startGame(useSave=false,index=null,reprise=false,runRoute=false){
  try{await audio.unlock();}catch(error){console.warn('Audio unavailable:',error);}
  route=runRoute?createRouteController():null;routeSession=runRoute?{active:true,retries:0,stages:[],done:false}:null;
  visible('route-badge',!!routeSession);
  let source=useSave&&saved?{...saved,difficulty:settings.difficulty}:null;
  if(reprise){const fresh=new Game({difficulty:'hard'}).getSave();source={...fresh,unlocked:9,completed:false,difficulty:'hard'};}
  game=new Game({difficulty:runRoute?'normal':settings.difficulty,saved:source,levelIndex:index??0});
  if(index!==null)game.loadLevel(index);
  lastLevel=-1;lastResult='';walkoutKind='';walkoutTime=0;guardHintShown=false;elapsed=0;activeWallTime=0;footstepTimer=0;accumulator=0;frameSamples.length=0;eventsJournal.length=0;
  setScreen('play');intro();saveProgress();audio.setScene(game.state.levelIndex);scene.resetTimingSamples();
  resetFrameDriver();
}
function intro(){
  const s=game.state,l=s.level;lastLevel=s.levelIndex;
  $('intro-number').textContent=`Movement ${roman[s.levelIndex]} of ten`;$('intro-name').textContent=l.name;$('intro-subtitle').textContent=(l.subtitle||'').replace(/^[IVX]+\s*[·—]\s*/,'');
  $('chapter-intro').classList.add('show');introTimer=2.8;showHint(l.hint,9);
  $('movement-number').textContent=`Movement ${roman[s.levelIndex]} / X`;$('movement-name').textContent=l.name;$('objective').textContent=l.objective;
  audio.setScene(s.levelIndex);
}
function showHint(text,seconds=5){if(walkoutKind)return;visible('hint',true);$('hint').textContent=text||'';$('hint').classList.add('show');hintTimer=seconds;}
function feedback(title,sub='',duration=1.4){$('feedback').replaceChildren();const text=document.createTextNode(title);$('feedback').append(text);if(sub){const small=document.createElement('small');small.textContent=sub;$('feedback').append(small);}$('feedback').classList.add('show');feedbackTimer=duration;}
function advance(){
  if(game.state.mode!=='clear')return;
  game.nextLevel();route?.reset();lastResult='';walkoutKind='';walkoutTime=0;saveProgress();
  if(game.state.mode==='victory'){setScreen('play');beginWalkout('victory');return;}
  setScreen('play');intro();
}
function retry(){game.restartLevel();route?.reset();lastResult='';walkoutKind='';walkoutTime=0;setScreen('play');intro();}
function pause(){if(screen==='play'){setScreen('pause');}}
function resume(){if(screen==='pause')setScreen('play');}
function returnTitle(){route=null;routeSession=null;visible('route-badge',false);refreshTitle();lastResult='';walkoutKind='';setScreen('title');}

function beginWalkout(kind){
  if(walkoutKind===kind)return;
  walkoutKind=kind;walkoutTime=0;saveProgress();
  if(routeSession&&!routeSession.stages.some(x=>x.stage===game.state.levelIndex+1)){const s=game.state;routeSession.stages.push({stage:s.levelIndex+1,time:+s.stageTime.toFixed(2),health:+s.player.health.toFixed(2),crossHits:s.crossHits,released:s.totalReleased});}
  if(kind==='victory'&&routeSession){routeSession.active=false;routeSession.done=true;route=null;}
  $('walkout-eyebrow').textContent=kind==='victory'?'The last reply has passed':`Movement ${roman[game.state.levelIndex]} complete`;
  $('walkout-title').textContent=kind==='victory'?'Take your own step.':'The way is open.';
  $('walkout-copy').textContent=kind==='victory'?'No command follows you. Stay as long as you like.':'Walk to the lighted opening, or continue when you are ready.';
  $('walkout-next').textContent=kind==='victory'?'Leave the theatre':'Next movement';
  visible('walkout',true);
  hintTimer=0;$('hint').classList.remove('show');$('hint').textContent='';visible('hint',false);
  if(kind==='victory')$('objective').textContent='The last reply has passed.';
}
function finishWalkout(){if(game.state.mode==='victory')showResult('victory');else advance();}
$('walkout-next').addEventListener('click',finishWalkout);
$('route-start').addEventListener('click',()=>startGame(false,null,false,true));
$('route-stop').addEventListener('click',()=>{route=null;if(routeSession)routeSession.active=false;$('route-badge').textContent='QA manual control · Campaign saving remains disabled';if(screen==='play')$('world').focus({preventScroll:true});});
$('qa-clock').addEventListener('change',()=>{qaClock=$('qa-clock').value;resetPerformanceSamples();resetFrameDriver();});
$('close-diagnostics').addEventListener('click',()=>{visible('diagnostics',false);if(screen==='play')$('world').focus({preventScroll:true});});

function resultStat(value,label){const d=document.createElement('div');d.className='stat';const strong=document.createElement('strong');strong.textContent=String(value);const small=document.createElement('span');small.textContent=label;d.append(strong,small);return d;}
function showResult(kind){
  if(lastResult===kind)return;lastResult=kind;const s=game.state;
  $('result-stats').replaceChildren();
  if(kind==='dead'){
    $('result-eyebrow').textContent='The pattern caught you';$('result-title').textContent='A different answer.';$('result-copy').textContent='The reply was already decided. Change where you are when it arrives.';
    $('result-primary').textContent='Try this movement again';$('result-footnote').textContent='R to retry · Earlier movements are saved.';
    $('result-stats').append(resultStat(s.crossHits||0,'Cross-hits'),resultStat(s.perfects||0,'Close evades'));
  }else if(kind==='clear'){
    $('result-eyebrow').textContent=`Movement ${roman[s.levelIndex]} complete`;$('result-title').textContent=s.levelIndex===9?'The last reply.':'An opening.';
    $('result-copy').textContent=s.releasedThisLevel>0?'Someone moved without waiting for your cue.': 'For a moment, the floor belongs to you.';
    $('result-primary').textContent=s.levelIndex===9?'Take your own step':'Enter the next movement';$('result-footnote').textContent='Enter to continue';
    $('result-stats').append(resultStat(s.releasedThisLevel||0,'Released'),resultStat(s.crossHits||0,'Cross-hits'),resultStat(Math.round(s.score||0).toLocaleString(),'Score'));
  }else{
    $('result-eyebrow').textContent='Ten movements · one departure';$('result-title').textContent='No one follows.';
    $('result-copy').textContent=`${s.totalReleased||0} performers found their own step. The silence at the end is yours.`;
    $('result-primary').textContent=routeSession?'Return to your saved game':'Play the reprise';$('result-footnote').textContent=routeSession?'Automated input route complete. Your saved campaign was not changed.':'The whole campaign is now available in Movements.';
    $('result-stats').append(resultStat(s.totalReleased||0,'Released'),resultStat(s.bestCombo||0,'Longest exchange'),resultStat(Math.round(s.score||0).toLocaleString(),'Final score'));
    saveProgress();
  }
  setScreen('result');
}

$('start-button').addEventListener('click',()=>startGame(false));$('continue-button').addEventListener('click',()=>startGame(true));
$('pause-button').addEventListener('click',pause);$('resume-button').addEventListener('click',resume);$('retry-button').addEventListener('click',retry);$('quit-button').addEventListener('click',returnTitle);
$('result-primary').addEventListener('click',()=>{if(game.state.mode==='dead')retry();else if(game.state.mode==='clear')advance();else if(routeSession)returnTitle();else{settings.difficulty='hard';store(SETTINGS_KEY,settings);startGame(false,null,true);}});
$('result-secondary').addEventListener('click',returnTitle);
function openSettings(from){settingsReturn=from;syncSettingsUI();setScreen('settings');}
$('settings-title').addEventListener('click',()=>openSettings('title'));$('settings-pause').addEventListener('click',()=>openSettings('pause'));$('settings-close').addEventListener('click',()=>setScreen(settingsReturn));
function syncSettingsUI(){ $('music-volume').value=Math.round(settings.music*100);$('sfx-volume').value=Math.round(settings.sfx*100);$('mute').checked=!!settings.muted;$('reduced-motion').checked=!!settings.reducedMotion;$('touch-setting').checked=!!settings.touchControls;$('quality').value=settings.quality;$('difficulty').value=settings.difficulty; }
function applySettings(){settings.music=+$('music-volume').value/100;settings.sfx=+$('sfx-volume').value/100;settings.muted=$('mute').checked;settings.reducedMotion=$('reduced-motion').checked;settings.touchControls=$('touch-setting').checked;touchMode=!!settings.touchControls;document.body.classList.toggle('touch',touchMode);visible('touch-controls',touchMode&&screen==='play');const q=$('quality').value;if(q!==settings.quality){scene.setQuality(q);resetPerformanceSamples();}settings.quality=q;const difficulty=$('difficulty').value,changedDifficulty=difficulty!==settings.difficulty;settings.difficulty=difficulty;scene.setReducedMotion(settings.reducedMotion);audio.setVolumes({master:.72,music:settings.music,sfx:settings.sfx});audio.setMuted(settings.muted);if(changedDifficulty&&typeof game.setDifficulty==='function')game.setDifficulty(settings.difficulty);store(SETTINGS_KEY,settings);}
for(const id of ['music-volume','sfx-volume','mute','reduced-motion','touch-setting','quality','difficulty'])$(id).addEventListener('input',applySettings);
$('chapters-button').addEventListener('click',()=>{
  $('chapters-list').replaceChildren();const max=Math.max(saved?.unlocked||0,saved?.levelIndex||0);
  LEVELS.forEach((level,i)=>{const b=document.createElement('button'),s=document.createElement('span');s.textContent=`Movement ${roman[i]}`;b.append(s,document.createTextNode(level.name));b.disabled=i>max;b.addEventListener('click',()=>startGame(true,i));$('chapters-list').append(b);});setScreen('chapters');
});$('chapters-close').addEventListener('click',returnTitle);

const activeKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyJ','KeyK','Space','Escape','KeyR','KeyM','Enter','KeyH','F3']);
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='F3'){e.preventDefault();if(!e.repeat){visible('diagnostics',$('diagnostics').classList.contains('hidden'));$('diagnostics-text').textContent=JSON.stringify(snapshot(),null,2);}return;}
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat){if(screen==='play')pause();else if(screen==='pause')resume();else if(screen==='settings')setScreen(settingsReturn);else if(screen==='chapters')returnTitle();}return;}
  // Menus retain native keyboard activation and focus behaviour.
  if(e.target instanceof HTMLElement&&e.target.closest('button,input,select,textarea,a'))return;
  if(e.code==='KeyM'&&!e.repeat){e.preventDefault();settings.muted=!settings.muted;audio.setMuted(settings.muted);store(SETTINGS_KEY,settings);return;}
  if(screen==='result'){if(e.code==='KeyR'&&!e.repeat&&game.state.mode==='dead'){e.preventDefault();retry();}if(e.code==='Enter'&&!e.repeat){e.preventDefault();$('result-primary').click();}return;}
  if(screen!=='play')return;
  if(activeKeys.has(e.code))e.preventDefault();
  if(e.code==='Enter'&&!e.repeat&&walkoutKind){finishWalkout();return;}
  keys.add(e.code);
  if(!e.repeat){if(e.code==='KeyJ'){edges.jab=true;pointerAim=false;}if(e.code==='KeyK'){edges.sweep=true;pointerAim=false;}if(e.code==='Space')edges.dash=true;if(e.code==='KeyH')showHint(game.state.level.hint,7);}
});
addEventListener('keyup',e=>keys.delete(e.code));
$('world').addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;lastMouse={x:e.clientX,y:e.clientY};pointerSeen=true;pointerAim=true;});
$('world').addEventListener('pointerdown',e=>{if(screen!=='play')return;lastMouse={x:e.clientX,y:e.clientY};pointerSeen=true;pointerAim=true;if(e.button===0)edges.jab=true;if(e.button===2)edges.sweep=true;e.preventDefault();audio.unlock().catch(()=>{});});
$('world').addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('blur',()=>{clearInput();if(screen==='play')pause();});document.addEventListener('visibilitychange',()=>{performanceSkipFrame=true;if(document.hidden){clearInput();pause();}});
addEventListener('resize',()=>{scene.resize(innerWidth,innerHeight);resetPerformanceSamples();});
addEventListener('gamepadconnected',()=>{gamepadConnected=true;});addEventListener('gamepaddisconnected',()=>{gamepadConnected=false;padPrevious.clear();});

const joy=$('joystick'),knob=joy.querySelector('i');
function touchVector(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let x=(e.clientX-cx)/(r.width*.37),z=(e.clientY-cy)/(r.height*.37);const l=Math.hypot(x,z);if(l>1){x/=l;z/=l;}touchMove.x=x;touchMove.z=z;knob.style.transform=`translate(${x*r.width*.29}px,${z*r.height*.29}px)`;pointerAim=false;}
joy.addEventListener('pointerdown',e=>{joystickId=e.pointerId;joy.setPointerCapture(e.pointerId);touchVector(e);e.preventDefault();});joy.addEventListener('pointermove',e=>{if(e.pointerId===joystickId)touchVector(e);});
function joyRelease(e){if(e.pointerId===joystickId){joystickId=null;touchMove.x=touchMove.z=0;knob.style.transform='';}}joy.addEventListener('pointerup',joyRelease);joy.addEventListener('pointercancel',joyRelease);joy.addEventListener('lostpointercapture',joyRelease);
document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('pointerdown',e=>{if(screen!=='play')return;edges[b.dataset.action]=true;pointerAim=false;audio.unlock().catch(()=>{});e.preventDefault();}));

function gamepadInput(){
  const pads=navigator.getGamepads?.()||[],pad=Array.from(pads).find(Boolean);if(!pad)return null;gamepadConnected=true;
  const dead=v=>Math.abs(v)<.16?0:v;
  for(const [button,key] of [[2,'jab'],[3,'sweep'],[0,'dash']]){const on=pad.buttons[button]?.pressed;if(on&&!padPrevious.get(button)){edges[key]=true;pointerAim=false;}padPrevious.set(button,on);}
  const start=pad.buttons[9]?.pressed;if(start&&!padPrevious.get(9)){if(screen==='play')pause();else if(screen==='pause')resume();}padPrevious.set(9,start);
  return {x:dead(pad.axes[0]||0),z:dead(pad.axes[1]||0),ax:dead(pad.axes[2]||0),az:dead(pad.axes[3]||0)};
}
function gatherInput(){
  const p=game.state.player,pad=gamepadInput();
  let x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+touchMove.x+(pad?.x||0);
  let z=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+touchMove.z+(pad?.z||0);
  let aimX=null,aimZ=null;
  if(pointerAim&&pointerSeen){pointerWorld=scene.pointerToFloor(lastMouse.x,lastMouse.y);if(pointerWorld){aimX=pointerWorld.x;aimZ=pointerWorld.z;}}
  if(pad&&(Math.abs(pad.ax)+Math.abs(pad.az)>.3)){aimX=p.x+pad.ax*10;aimZ=p.z+pad.az*10;}
  if(aimX===null){
    const nearest=game.state.enemies.filter(e=>e.alive).reduce((a,e)=>{const d=Math.hypot(e.x-p.x,e.z-p.z);return d<a.d?{e,d}:a;},{e:null,d:Infinity});
    if(nearest.e&&nearest.d<18){aimX=nearest.e.x;aimZ=nearest.e.z;}else if(Math.abs(x)+Math.abs(z)>.05){aimX=p.x+x*10;aimZ=p.z+z*10;}
  }
  scene.setAim(aimX??0,aimZ??0,pointerAim&&pointerSeen&&aimX!==null);
  return {moveX:x,moveZ:z,aimX,aimZ,jab:edges.jab,sweep:edges.sweep,dash:edges.dash};
}

function handleEvents(events){
  scene.handleEvents(events);
  for(const event of events){
    audio.handle(event);eventsJournal.push({...event,t:+game.state.time.toFixed(3)});if(eventsJournal.length>120)eventsJournal.shift();
    if(event.type==='crosshit')feedback('A crossed reply.','Another body receives your answer',1.2);
    if(event.type==='perfect')feedback('Between the beats.','Counter now',1.05);
    if(event.type==='support')feedback('You are not alone.','A clear moment to cross',1.1);
    if(event.type==='wave')feedback('The next company.','Keep the floor',1.1);
    if(event.type==='phase')feedback('The phrase changes.','Read what you have written',1.7);
    if(event.type==='hurt'){$('hurt-flash').style.opacity='.8';flashTimer=.18;}
    if(event.type==='release'&&game.state.releasedThisLevel===1)showHint('Freed performers can protect a later crossing.',3);
    if(event.type==='hit'&&event.guarded&&event.amount===0&&!guardHintShown){guardHintShown=true;showHint('Committed replies finish. Evade, then strike the recovery.',5);}
    if(event.type==='clear'||event.type==='victory')saveProgress();
  }
}

function updateHUD(){
  const s=game.state,p=s.player;$('score').textContent=Math.round(s.score||0).toLocaleString();$('combo').textContent=s.combo>1?`${s.combo} in the exchange`:'';
  const n=Math.ceil(p.maxHealth||10);if($('health').children.length!==n){$('health').replaceChildren(...Array.from({length:n},()=>document.createElement('i')));}
  [...$('health').children].forEach((v,i)=>v.className=p.health>=i+1?'':p.health>i?'partial':'empty');$('health').setAttribute('aria-label',`${Math.ceil(p.health)} of ${n} composure`);
  $('released-count').textContent=s.totalReleased||0;
  const alive=s.enemies.filter(e=>e.alive).length;$('enemy-counter').textContent=alive?`${alive} still following`:'The way is open';
  if(routeSession?.active)$('route-badge').textContent=`QA input route · ${roman[s.levelIndex]}/X · Saving disabled`;
  else if(routeSession?.done)$('route-badge').textContent='QA input route completed · Saved campaign untouched';
  const boss=s.enemies.find(e=>e.type==='leader'&&e.alive);visible('boss-strip',!!boss);$('hud').classList.toggle('boss-present',!!boss);
  if(boss){const phrase=s.bossPhrase||boss.phrase||['jab','sweep','jab','sweep'];const text=phrase.join(',')+':'+s.bossPhraseIndex;if($('boss-phrase').dataset.phrase!==text){$('boss-phrase').dataset.phrase=text;$('boss-phrase').replaceChildren(...phrase.map((a,i)=>{const el=document.createElement('i');el.textContent=a==='jab'?'╱':'⌒';el.className=i===s.bossPhraseIndex?'current':'';el.title=a==='jab'?'Straight reply':'Sweep reply';return el;}));}$('boss-health').firstElementChild.style.width=`${boss.health/boss.maxHealth*100}%`;}
}

function metrics(){
  const values=frameSamples.slice().sort((a,b)=>a-b),sum=values.reduce((a,b)=>a+b,0),pick=q=>values[Math.min(values.length-1,Math.floor(values.length*q))]||0;
  return {clockMode:qaClock==='timer'&&routeSession?'QA timer — render calls, not presentation FPS':'requestAnimationFrame',samples:values.length,sampledSeconds:+(sum/1000).toFixed(2),activeWallSeconds:+activeWallTime.toFixed(2),averageMs:values.length?+(sum/values.length).toFixed(2):0,p50Ms:+pick(.5).toFixed(2),p95Ms:+pick(.95).toFixed(2),p99Ms:+pick(.99).toFixed(2),worstMs:+pick(1).toFixed(2),stallsOver100ms:values.filter(x=>x>=100).length,stallsOver200ms:values.filter(x=>x>=200).length,visibility:document.visibilityState,focused:document.hasFocus(),...scene.getMetrics()};
}
function resetPerformanceSamples(){frameSamples.length=0;activeWallTime=0;performanceSkipFrame=true;scene.resetTimingSamples();}
function snapshot(){const s=game.state;return {version:'1.2.0',screen,mode:s.mode,difficulty:game.difficulty,levelIndex:s.levelIndex,level:s.level.name,time:+s.time.toFixed(3),stageTime:+s.stageTime.toFixed(3),player:{x:+s.player.x.toFixed(2),z:+s.player.z.toFixed(2),health:s.player.health,action:s.player.action},enemies:s.enemies.map(e=>({id:e.id,type:e.type,x:+e.x.toFixed(2),z:+e.z.toFixed(2),health:e.health,phase:e.phase,listening:e.listening,alive:e.alive,echo:e.echo?{kind:e.echo.kind,remaining:+e.echo.remaining.toFixed(2),origin:[e.echo.originX,e.echo.originZ],target:[e.echo.targetX,e.echo.targetZ]}:null})),crossHits:s.crossHits,perfects:s.perfects,released:s.totalReleased,score:s.score,history:s.history,bossPhrase:s.bossPhrase,metrics:metrics(),audio:{state:audio.ctx?.state||'locked',voices:audio.voices.size,scoreStep:audio.stepIndex},route:routeSession?{...routeSession,controller:route?.getInfo()}:null,errors:window.__bootErrors,eventTail:eventsJournal.slice(-12),input:{touch:touchMode,gamepadConnected}};}
window.__sameStep={snapshot,metrics};
$('copy-evidence').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(JSON.stringify(snapshot(),null,2));$('copy-evidence').textContent='Live evidence copied';}catch{$('copy-evidence').textContent='Select the evidence below';}});
if(qa)visible('diagnostics',true);

function frame(now){
  const raw=(now-lastTime)/1000;lastTime=now;const dt=Math.min(.05,Math.max(0,raw));elapsed+=dt;totalRenderFrames++;
  if(screen==='play'){
    if(!performanceSkipFrame&&!document.hidden&&raw>0){activeWallTime+=raw;if(elapsed>3){frameSamples.push(raw*1000);if(frameSamples.length>2400)frameSamples.splice(0,300);}}
    performanceSkipFrame=false;
    const input=route?{}:gatherInput();accumulator=screen==='play'?Math.min(accumulator+dt,.075):0;let first=true;
    while(accumulator>=1/120){const command=route?route.inputFor(game.state,1/120):{...input,jab:first?input.jab:false,sweep:first?input.sweep:false,dash:first?input.dash:false};game.step(1/120,command);first=false;accumulator-=1/120;}
    if(!first)edges.jab=edges.sweep=edges.dash=false;
    const events=game.takeEvents();if(events.length)handleEvents(events);
    const p=game.state.player;footstepTimer-=dt;
    if(Math.hypot(p.vx||0,p.vz||0)>1.7&&p.action!=='dash'&&footstepTimer<=0){audio.handle({type:'footstep',x:p.x,z:p.z});footstepTimer=.255;}
    if(game.state.levelIndex!==lastLevel)intro();
    if(game.state.mode==='dead'){if(route&&routeSession.retries<3){routeSession.retries++;retry();}else showResult('dead');}
    else if(game.state.mode==='clear'||game.state.mode==='victory'){
      if(game.state.mode==='clear'&&game.state.levelIndex===LEVELS.length-1){game.nextLevel();handleEvents(game.takeEvents());}
      beginWalkout(game.state.mode);walkoutTime+=dt;
      const exit=game.state.level.exit;
      const holdMovement=!!route&&$('route-hold').checked;
      if(!holdMovement&&game.state.mode==='clear'&&walkoutTime>1.8&&exit&&Math.hypot(p.x-exit.x,p.z-exit.z)<(exit.radius||2))finishWalkout();
      else if(route&&!holdMovement&&game.state.mode==='clear'&&walkoutTime>2.5)advance();
    }
  }else{gamepadInput();accumulator=0;}
  if(screen==='play'){
    if(introTimer>0){introTimer-=dt;if(introTimer<=0)$('chapter-intro').classList.remove('show');}
    if(feedbackTimer>0){feedbackTimer-=dt;if(feedbackTimer<=0)$('feedback').classList.remove('show');}
    if(hintTimer>0){hintTimer-=dt;if(hintTimer<=0)$('hint').classList.remove('show');}
    if(flashTimer>0){flashTimer-=dt;if(flashTimer<=0)$('hurt-flash').style.opacity='0';}
  }
  scene.update(game.state,dt,screen==='play'?Math.max(0,accumulator/(1/120)):1);
  scene.render();
  threatElements.forEach((el,i)=>{const threat=scene.threatIndicators?.[i];el.classList.toggle('hidden',!threat||screen!=='play');if(threat){el.style.left=threat.x+'%';el.style.top=threat.y+'%';el.firstElementChild.style.transform=`rotate(${threat.angle}deg)`;el.lastElementChild.textContent=`${threat.kind==='sweep'?'Sweep':'Straight'} · ${threat.remaining>0?threat.remaining.toFixed(1)+'s':'NOW'}`;el.classList.toggle('imminent',threat.remaining<.4);}});
  const s=game.state;audio.update(dt,{intensity:screen==='play'?Math.min(1,s.enemies.filter(e=>e.alive).length*.13+.15):.1,health:s.player.health/s.player.maxHealth,combo:s.combo,mode:screen==='play'||screen==='result'?s.mode:'paused',released:s.totalReleased});
  hudTimer+=Math.max(raw,dt);if(hudTimer>.1){hudTimer=0;updateHUD();if(!$('diagnostics').classList.contains('hidden'))$('diagnostics-text').textContent=JSON.stringify(snapshot(),null,2);}
  scheduleFrame(now);
}
function scheduleFrame(start=performance.now()){
  if(qaClock==='timer'&&routeSession)frameTimeout=setTimeout(()=>frame(performance.now()),Math.max(0,1000/60-(performance.now()-start)));
  else frameRequest=requestAnimationFrame(frame);
}
function resetFrameDriver(){cancelAnimationFrame(frameRequest);clearTimeout(frameTimeout);lastTime=performance.now();accumulator=0;performanceSkipFrame=true;scheduleFrame();}
syncSettingsUI();refreshTitle();setScreen('title');scheduleFrame();
