import { CONFIG, createGame, stepGame, retryStage, releaseControls } from './sim.js';
import { createRenderer as createPaintRenderer } from './render2d.js';
import { createAudio } from './audio.js';

const $ = id => document.getElementById(id);
const game = $('game');
let canvas = $('world');
const query = new URLSearchParams(location.search);
const debug = query.has('debug');
const coarse = matchMedia('(pointer:coarse)').matches;
const reducedPreference = matchMedia('(prefers-reduced-motion:reduce)').matches;
const STORE = 'dont-look-small-v1';
let saved;
try { saved = JSON.parse(localStorage.getItem(STORE) || '{}'); } catch { saved = {}; }
const isRecord=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
if(!isRecord(saved))saved={};
const storedSettings=isRecord(saved.settings)?saved.settings:{};
saved.settings = {
  volume:Number.isFinite(storedSettings.volume)?Math.max(0,Math.min(1,storedSettings.volume)):.65,
  muted:storedSettings.muted===true,
  reducedMotion:typeof storedSettings.reducedMotion==='boolean'?storedSettings.reducedMotion:reducedPreference,
  assist:storedSettings.assist===true,
  quality:['auto','high','low'].includes(storedSettings.quality)?storedSettings.quality:'auto',
};
saved.unlocked=Number.isFinite(saved.unlocked)?Math.min(4,Math.max(0,Math.floor(saved.unlocked))):0;
saved.best=Number.isFinite(saved.best)&&saved.best>0?saved.best:null;
saved.completed=saved.completed===true;
let state = createGame({seed:84211, assist:saved.settings.assist});
let preview = createGame({seed:84211, stage:3});
preview.player.x = 3; preview.player.y = 3;
preview.enemies[0].x = -15; preview.enemies[0].y = -12;
preview.enemies[1].x = 21; preview.enemies[1].y = 7;
let appMode = 'loading', previousMode = 'title', view, viewMode = '', audio;
let viewGeneration = 0;
let lastFrame = 0, accumulator = 0, uiClock = 0, previewTime = 0, lastUI = 0, lastEvent = 0;
let lastStage = -1, toastUntil = 0, rememberedUntil = 0, flash = 0, completedShown = false;
let frameSamples = [], lastFPS = 60, lastControllerMenu = false, lastControllerConfirm = false, controllerUIBlock = false, connectedPad = null, pointerMode = coarse ? 'touch' : 'keyboard';
const keys = new Set();
const pointer = {x:0,y:0,active:false,down:false,id:null};
const touches = {left:null,right:null};
const aimState = {explicit:false,angle:state.player.angle};
const threatMarkers = new Map();
const noted = new Set();
const chapterWords = ['FIRST CURRENT','SECOND CURRENT','THIRD CURRENT','FOURTH CURRENT','LAST CURRENT'];

function save() { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch {} }
function show(id, visible) { $(id).hidden = !visible; }
function setMode(mode) {
  appMode = mode; document.body.dataset.screen = mode;
  show('loading', mode === 'loading'); show('title-screen', mode === 'title');
  show('hud', ['playing','pause','recover'].includes(mode));
  show('pause-screen', mode === 'pause'); show('recover-screen', mode === 'recover');
  show('touch-controls', (coarse || pointerMode === 'touch') && mode === 'playing');
  show('error-screen', mode === 'error');
  if (mode !== 'playing') $('aim').classList.remove('active');
  if (mode === 'title') $('begin').focus({preventScroll:true});
  audio?.setPaused(mode !== 'playing');
}
function resetInputs() {
  for (const id of [pointer.id,touches.left?.id,touches.right?.id]) {
    if(id!=null)try{game.releasePointerCapture(id);}catch{}
  }
  keys.clear(); pointer.down = false; touches.left = touches.right = null;
  pointer.id = null;
  $('move-pad').classList.remove('active'); $('display-pad').classList.remove('active');
  $('move-pad').querySelector('i').style.transform = '';
  $('display-pad').querySelector('i').style.transform = '';
  if (state?.player) releaseControls(state);
  accumulator = 0;
}
function resetFacing() {
  aimState.explicit=false;aimState.angle=state.player.angle;pointer.active=false;
}
function toast(text, duration = 3.2) {
  $('toast').textContent = text; $('toast').classList.add('visible'); toastUntil = uiClock + duration;
}
function syncSettings() {
  $('volume').value = Math.round(saved.settings.volume * 100); $('volume-value').textContent = `${Math.round(saved.settings.volume * 100)}%`;
  $('motion-setting').checked = saved.settings.reducedMotion; $('assist-setting').checked = saved.settings.assist; $('quality').value = saved.settings.quality;
  $('mute').classList.toggle('muted', saved.settings.muted);
  $('mute').setAttribute('aria-label', saved.settings.muted ? 'Unmute audio' : 'Mute audio');
  $('continue').hidden = saved.unlocked < 1;
  if (saved.unlocked > 0) $('continue').textContent = `Continue · ${['First Sight','Two Witnesses','The Wrong Audience','In Your Lee','The Patient One'][saved.unlocked]}`;
}
async function awakenAudio() {
  try {
    if (!audio) audio = createAudio();
    audio.setVolume(saved.settings.volume); audio.setMuted(saved.settings.muted);
    await audio.start(); audio.setPaused(appMode !== 'playing');
  } catch (e) { console.warn('Audio is unavailable; play continues.', e?.message); }
}
function begin(stage = 0, challenge = false) {
  resetInputs(); noted.clear(); lastEvent = 0; lastStage = -1; completedShown = false;
  state = createGame({seed:84211, stage, assist:saved.settings.assist, difficulty:challenge?'challenge':'normal'});
  resetFacing();
  show('completion', false); setMode('playing');
  awakenAudio(); canvas.focus({preventScroll:true});
  toast(coarse ? 'Left thumb swims. Hold the right side to open; drag to face.' : 'Swim with WASD. Face the watcher. Open when it comes.', 5);
  updateUI(true);
}
function pause() {
  if (!['playing','title','recover'].includes(appMode)) return;
  previousMode = appMode; resetInputs(); setMode('pause');
  $('resume').childNodes[0].textContent = previousMode === 'title' ? 'Back to the title ' : previousMode === 'recover' ? 'Back ' : 'Back to the water ';
  $('retry').hidden = previousMode === 'title'; $('return-title').hidden = previousMode === 'title';
  $('resume').focus({preventScroll:true});
}
function resume() {
  if (appMode !== 'pause') return;
  resetInputs(); setMode(previousMode); if (previousMode === 'playing') { canvas.focus({preventScroll:true}); awakenAudio(); }
}
function retry() {
  resetInputs(); retryStage(state); lastEvent = Math.max(0, state.nextEventId - 2); lastStage = -1;
  resetFacing();
  show('completion', false); completedShown = false; setMode('playing'); awakenAudio(); canvas.focus({preventScroll:true});
  toast('You have the whole current. Use it.', 2.4); updateUI(true);
}
function toTitle() { resetInputs(); show('completion', false); setMode('title'); syncSettings(); }
function mute() { saved.settings.muted = !saved.settings.muted; audio?.setMuted(saved.settings.muted); syncSettings(); save(); }

function updateUI(force = false) {
  if (!force && uiClock - lastUI < .09) return; lastUI = uiClock;
  if (state.stage !== lastStage) {
    lastStage = state.stage; $('chapter-number').textContent = chapterWords[state.stage] || 'THE CURRENT'; $('chapter-title').textContent = state.stageTitle;
    $('objective').textContent = state.objective; $('objective').classList.remove('quiet');
    $('encounter-progress').replaceChildren(...Array.from({length:5},(_,i)=>{const el=document.createElement('i'); el.className=i<state.stage?'done':i===state.stage?'current':'';return el;}));
    $('encounter-progress').setAttribute('aria-label', `Encounter ${state.stage+1} of 5`);
    saved.unlocked = Math.max(saved.unlocked,state.stage); save();
  }
  const p = state.player;
  if ($('hearts').dataset.value !== `${p.health}/${p.maxHealth}`) {
    $('hearts').replaceChildren(...Array.from({length:p.maxHealth},(_,i)=>{const el=document.createElement('i'); if(i>=p.health)el.className='empty';return el;}));
    $('hearts').dataset.value=`${p.health}/${p.maxHealth}`; $('hearts').setAttribute('aria-label',`${p.health} of ${p.maxHealth} vitality`);
  }
  $('stance').textContent = p.wakeRiding ? 'IN THE WAKE' : p.open > .6 ? 'OPEN · FACE THEM' : Math.hypot(p.vx,p.vy)>11 ? 'SLIPPING THROUGH' : 'TUCKED · SWIFT';
  $('objective').classList.toggle('quiet',state.stageTime > 12);
  if (state.transition > 0) $('objective').textContent = 'A little room to breathe.'; else $('objective').textContent = state.objective;
  if (uiClock>toastUntil) $('toast').classList.remove('visible');
  show('boss-memory',uiClock<rememberedUntil && appMode==='playing');
  if (debug) {
    show('diagnostics',true);
    $('diagnostics').textContent = `LIVE DIAGNOSTICS · ${viewMode}\n${lastFPS.toFixed(0)} fps · ${state.phase} · stage ${state.stage+1}/5\nposition ${p.x.toFixed(1)}, ${p.y.toFixed(1)} · speed ${Math.hypot(p.vx,p.vy).toFixed(1)}\nfacing ${(p.angle*180/Math.PI).toFixed(0)}° · open ${p.open.toFixed(2)} · health ${p.health}\nfeints ${state.stats.feints} · impacts ${state.stats.rusherImpacts} · hits ${state.stats.hitsTaken}\n${state.enemies.map(e=>`${e.type}: ${e.state} (${e.hits}/${e.needHits}), ${Math.hypot(e.x-p.x,e.y-p.y).toFixed(1)} away`).join('\n')}\ncover ${state.companions.filter(c=>c.covered).length}/${state.companions.length} · ${state.stats.shelterSeconds.toFixed(1)}s\n${JSON.stringify(view?.getDiagnostics?.()||{})}`;
  }
}
function handleEvents() {
  for (const e of state.events) {
    if (e.id <= lastEvent) continue; lastEvent = e.id;
    if (e.type === 'hurt') { flash = .85; if (!noted.has('hurt')) { toast('Keep moving. Open into its face just before the rush.', 3); noted.add('hurt'); } }
    if (e.type === 'feint' && !noted.has('feint')) { toast('It flinched. Fold into the wake.',3.7); noted.add('feint'); }
    if (e.type === 'read') {
      $('boss-memory').textContent=e.reason==='repeat'?'Fold. Let it watch you small for a moment.':'It remembers that approach. Show it another side.';
      rememberedUntil = uiClock + 3.8;
    }
    if (e.type === 'cover' && !noted.has('cover')) { toast('They disappear behind you.',3.5); noted.add('cover'); }
    if (e.type === 'impact' && !noted.has('impact')) { toast('All that weight. Nowhere to turn.',3); noted.add('impact'); }
    if (e.type === 'stage' && state.stage>0) { toast(state.stageTitle,2.6); }
  }
  if (state.phase === 'recover' && appMode === 'playing') { resetInputs(); setMode('recover'); $('retry-caught').focus({preventScroll:true}); }
  if (state.phase === 'complete' && !completedShown) {
    completedShown = true; saved.unlocked = 4; saved.completed = true;
    const elapsed = state.stats.completedAt ?? state.stats.elapsed ?? state.time;
    const time = `${Math.floor(elapsed/60)}:${String(Math.floor(elapsed%60)).padStart(2,'0')}`;
    $('run-record').textContent = `${time} in the current · ${state.stats.feints} turns of nerve · ${state.stats.hitsTaken} close calls`;
    saved.best = saved.best ? Math.min(saved.best,elapsed) : elapsed; save();
    show('completion',true); $('objective').textContent = 'The current is yours.';
  }
}

function localPosition(e) { const r=canvas.getBoundingClientRect(); return {x:e.clientX-r.left,y:e.clientY-r.top}; }
function isControl(e) { return !!e.target.closest?.('button,a,input,select,summary,details,.panel,.completion'); }
game.addEventListener('pointerdown',e=>{
  if (appMode!=='playing'||isControl(e))return;
  if(e.pointerType==='mouse'&&e.button!==0)return;
  e.preventDefault(); canvas.focus({preventScroll:true});
  const pos=localPosition(e);
  if(e.pointerType==='touch'||e.pointerType==='pen') {
    pointerMode='touch';show('touch-controls',true);pointer.active=false;
    const side=pos.x<canvas.clientWidth*.5?'left':'right'; if(touches[side])return;
    touches[side]={id:e.pointerId,x:pos.x,y:pos.y,dx:0,dy:0};
    const pad=$(side==='left'?'move-pad':'display-pad');pad.classList.add('active');
    try{game.setPointerCapture(e.pointerId);}catch{}
  } else {pointerMode='mouse';pointer.x=pos.x;pointer.y=pos.y;pointer.active=true;pointer.down=true;pointer.id=e.pointerId;try{game.setPointerCapture(e.pointerId);}catch{}}
});
game.addEventListener('pointermove',e=>{
  const pos=localPosition(e);
  if(e.pointerType==='mouse') {
    if(isControl(e)||appMode!=='playing')return;
    pointerMode='mouse';pointer.x=pos.x;pointer.y=pos.y;pointer.active=true;
    $('aim').style.left=`${pos.x}px`;$('aim').style.top=`${pos.y}px`;$('aim').classList.add('active');
  } else for(const side of ['left','right']) {
    const t=touches[side];if(t?.id!==e.pointerId)continue;
    t.dx=pos.x-t.x;t.dy=pos.y-t.y;
    const len=Math.hypot(t.dx,t.dy)||1,range=Math.min(30,len);
    $(side==='left'?'move-pad':'display-pad').querySelector('i').style.transform=`translate(${t.dx/len*range}px,${t.dy/len*range}px)`;
  }
});
function pointerUp(e) {
  if(e.pointerType==='mouse'){if(e.button===0){pointer.down=false;pointer.id=null;}return;}
  for(const side of ['left','right'])if(touches[side]?.id===e.pointerId){touches[side]=null;const pad=$(side==='left'?'move-pad':'display-pad');pad.classList.remove('active');pad.querySelector('i').style.transform='';}
}
function pointerCancelled(e) {
  const heldDisplay=pointer.id===e.pointerId&&pointer.down||touches.right?.id===e.pointerId;
  if(pointer.id===e.pointerId){pointer.down=false;pointer.id=null;}
  for(const side of ['left','right'])if(touches[side]?.id===e.pointerId){touches[side]=null;const pad=$(side==='left'?'move-pad':'display-pad');pad.classList.remove('active');pad.querySelector('i').style.transform='';}
  if(heldDisplay)releaseControls(state);
}
game.addEventListener('pointerup',pointerUp);game.addEventListener('pointercancel',pointerCancelled);game.addEventListener('lostpointercapture',pointerCancelled);
game.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
  if(e.code==='Escape'||e.code==='KeyP') {e.preventDefault();if(!e.repeat){if(appMode==='pause')resume();else pause();}return;}
  if(e.code==='KeyM'&&!e.repeat&&!/INPUT|SELECT/.test(e.target.tagName)){mute();return;}
  if(e.code==='Enter'&&!e.repeat&&!/INPUT|SELECT|BUTTON/.test(e.target.tagName)){if(appMode==='title')begin();else if(appMode==='recover')retry();return;}
  if(appMode!=='playing'||/^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(e.target.tagName))return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','KeyI','KeyJ','KeyK','KeyL'].includes(e.code))e.preventDefault();
  keys.add(e.code);
  if(['KeyI','KeyJ','KeyK','KeyL','Numpad8','Numpad4','Numpad2','Numpad6'].includes(e.code)){pointerMode='keyboard';pointer.active=false;}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{if(appMode==='playing')pause();else resetInputs();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&appMode==='playing')pause();});

function directionalAim(dx,dy) {
  const center=view?.project(state.player.x,state.player.y,0);
  if(center&&Number.isFinite(center.x)&&Number.isFinite(center.y)){
    const endpoint=view.screenToWorld(center.x+dx*70,center.y+dy*70);
    if(endpoint&&Number.isFinite(endpoint.x)&&Number.isFinite(endpoint.y)&&Math.hypot(endpoint.x-state.player.x,endpoint.y-state.player.y)>.0001)
      return Math.atan2(endpoint.y-state.player.y,endpoint.x-state.player.x);
  }
  return Math.atan2(dy,dx);
}
function rememberAim(angle) { if(Number.isFinite(angle)){aimState.explicit=true;aimState.angle=angle;}return aimState.angle; }
function pollControllerUI() {
  try{connectedPad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected)||null;}catch{connectedPad=null;}
  const menu=!!connectedPad?.buttons[9]?.pressed,confirm=!!connectedPad?.buttons[0]?.pressed;
  if(!menu&&!confirm&&!connectedPad?.buttons[7]?.pressed)controllerUIBlock=false;
  if(menu&&!lastControllerMenu){
    if(appMode==='pause'){resume();controllerUIBlock=true;}
    else if(['playing','title','recover'].includes(appMode)){pause();controllerUIBlock=true;}
  }else if(confirm&&!lastControllerConfirm){
    if(appMode==='title'){begin();controllerUIBlock=true;}
    else if(appMode==='recover'){retry();controllerUIBlock=true;}
    else if(appMode==='pause'){resume();controllerUIBlock=true;}
  }
  lastControllerMenu=menu;lastControllerConfirm=confirm;
}
function getInput() {
  let mx=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
  let my=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0);
  let aim=aimState.explicit?aimState.angle:null,display=keys.has('Space')||pointer.down;
  const ax=(keys.has('KeyL')||keys.has('Numpad6')?1:0)-(keys.has('KeyJ')||keys.has('Numpad4')?1:0);
  const ay=(keys.has('KeyK')||keys.has('Numpad2')?1:0)-(keys.has('KeyI')||keys.has('Numpad8')?1:0);
  if(ax||ay)aim=rememberAim(directionalAim(ax,ay));
  if(pointer.active&&pointerMode==='mouse') {const w=view.screenToWorld(pointer.x,pointer.y);if(w&&Number.isFinite(w.x)&&Number.isFinite(w.y))aim=rememberAim(Math.atan2(w.y-state.player.y,w.x-state.player.x));}
  if(touches.left){mx=touches.left.dx/48;my=touches.left.dy/48;}
  if(touches.right){display=true;const t=touches.right;const distance=Math.hypot(t.dx,t.dy);if(distance>8)aim=rememberAim(directionalAim(t.dx/distance,t.dy/distance));else aim=rememberAim(state.player.angle);}
  const pad=connectedPad;
  if(pad){
    const dead=x=>Math.abs(x)<.16?0:Math.sign(x)*(Math.abs(x)-.16)/.84;
    const gx=dead(pad.axes[0]||0),gy=dead(pad.axes[1]||0),rx=dead(pad.axes[2]||0),ry=dead(pad.axes[3]||0);
    if(gx||gy){mx=gx;my=gy;pointerMode='controller';}
    if(rx||ry){aim=rememberAim(directionalAim(rx,ry));pointerMode='controller';pointer.active=false;}
    display=display||!controllerUIBlock&&(!!pad.buttons[0]?.pressed||!!pad.buttons[7]?.pressed);
  }
  const mag=Math.hypot(mx,my);if(mag>1){mx/=mag;my/=mag;}
  return {moveX:mx,moveY:my,aimAngle:aim,display};
}

function updateThreatIndicators() {
  const visible=new Set();
  if(appMode==='playing'&&state.phase==='playing'&&view){
    const rect=game.getBoundingClientRect(),w=rect.width,h=rect.height;
    const margin=25,top=h<500?65:w<760?135:94,bottom=(coarse||pointerMode==='touch')?Math.min(150,h*.3):45;
    for(const enemy of state.enemies){
      if(enemy.resolved||!['focus','gather','commit'].includes(enemy.state))continue;
      const point=view.project(enemy.x,enemy.y,0);
      if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y))continue;
      if(point.x>=margin&&point.x<=w-margin&&point.y>=margin&&point.y<=h-margin)continue;
      visible.add(enemy.id);
      let marker=threatMarkers.get(enemy.id);
      if(!marker){marker=document.createElement('div');marker.className=`threat-indicator ${enemy.type}`;
        const arrow=document.createElement('span');arrow.className='threat-arrow';const body=document.createElement('i');body.className='threat-body';marker.append(arrow,body);$('threat-indicators').append(marker);threatMarkers.set(enemy.id,marker);}
      const x=Math.max(margin,Math.min(w-margin,point.x)),y=Math.max(top,Math.min(h-bottom,point.y));
      const angle=Math.atan2(point.y-h*.5,point.x-w*.5)+Math.PI*.5;
      marker.style.left=`${x}px`;marker.style.top=`${y}px`;marker.style.transform=`translate(-50%,-50%) rotate(${angle}rad)`;
      marker.style.opacity=String(.6+Math.min(1,enemy.tell||0)*.4);marker.dataset.phase=enemy.state;
      marker.classList.toggle('gentle',saved.settings.reducedMotion);
    }
  }
  for(const[id,marker]of threatMarkers)if(!visible.has(id)){marker.remove();threatMarkers.delete(id);}
}

$('begin').onclick=()=>begin();$('continue').onclick=()=>begin(saved.unlocked);$('title-settings').onclick=pause;
$('pause').onclick=pause;$('resume').onclick=resume;$('mute').onclick=mute;$('retry').onclick=retry;$('retry-caught').onclick=retry;
$('recover-settings').onclick=pause;$('return-title').onclick=toTitle;$('replay').onclick=()=>begin();$('challenge').onclick=()=>begin(0,true);
$('close-completion').onclick=()=>{show('completion',false);canvas.focus({preventScroll:true});};$('reload').onclick=()=>location.reload();
$('volume').oninput=e=>{saved.settings.volume=Number(e.target.value)/100;audio?.setVolume(saved.settings.volume);$('volume-value').textContent=`${e.target.value}%`;save();};
$('motion-setting').onchange=e=>{saved.settings.reducedMotion=e.target.checked;save();view?.setReducedMotion?.(e.target.checked);};
$('assist-setting').onchange=e=>{saved.settings.assist=e.target.checked;state.assist=e.target.checked;save();};
$('quality').onchange=async e=>{saved.settings.quality=e.target.value;save();try{await makeView(true);}catch(error){$('error-message').textContent=error?.message||'The picture could not restart.';setMode('error');}};

function resize() {
  if(!view)return;
  const r=game.getBoundingClientRect();const cap=saved.settings.quality==='low'?1:coarse?1.5:1.8;
  view.resize(r.width,r.height,Math.min(devicePixelRatio||1,cap));
}
async function makeView(replace=false) {
  const generation = ++viewGeneration;
  if(replace){view?.dispose();const fresh=canvas.cloneNode(false);canvas.replaceWith(fresh);canvas=fresh;}
  view = null;
  if(query.get('renderer')!=='2d') {
    try {
      const {createRenderer}=await import('./render3d.js');
      if(generation!==viewGeneration)return;
      view=createRenderer(canvas,{quality:saved.settings.quality,reducedMotion:saved.settings.reducedMotion});
      viewMode='WebGL2';
    }catch(e){
      console.info('Using the compatibility renderer:',e?.message||e);
      const fresh=canvas.cloneNode(false);canvas.replaceWith(fresh);canvas=fresh;
    }
  }
  if(generation!==viewGeneration)return;
  if(!view){view=createPaintRenderer(canvas,{quality:saved.settings.quality,reducedMotion:saved.settings.reducedMotion});viewMode='Painted depth';}
  canvas.addEventListener('webglcontextlost',onContextLost);
  $('renderer-status').textContent=viewMode==='WebGL2'?'3D rendering · all resources included':'Painted depth rendering · all game rules active';
  resize();
}
window.addEventListener('resize',resize);
function onContextLost(e){e.preventDefault();if(appMode==='playing')pause();toast('The picture paused. Your encounter is safe.',4);}

function frame(now) {
  const raw=lastFrame?(now-lastFrame)/1000:1/60;lastFrame=now;const dt=Math.min(raw,.05);uiClock+=dt;
  frameSamples.push(raw);if(frameSamples.length>60)frameSamples.shift();lastFPS=1/(frameSamples.reduce((a,b)=>a+b,0)/frameSamples.length);
  pollControllerUI();
  if(!view){requestAnimationFrame(frame);return;}
  try {
    if(appMode==='playing'){
      accumulator=Math.min(accumulator+dt,.1);const input=getInput();
      if(appMode==='playing')while(accumulator>=CONFIG.step){stepGame(state,input,CONFIG.step);accumulator-=CONFIG.step;}
      handleEvents();audio?.update(state,dt);
    }
    if(appMode==='title'||appMode==='loading'||(appMode==='pause'&&previousMode==='title')){
      if(appMode!=='pause')previewTime+=dt;
      preview.time=previewTime;preview.player.angle=1.15+Math.sin(previewTime*.22)*.13;
      preview.player.open=.9+.05*Math.sin(previewTime*.45);preview.player.radius=CONFIG.player.mantleFoldedRadius+(CONFIG.player.mantleOpenRadius-CONFIG.player.mantleFoldedRadius)*preview.player.open;
      preview.presentation='title';view.render(preview,dt);
    }else view.render(state,appMode==='playing'?dt:0);
    updateThreatIndicators();
    flash=Math.max(0,flash-dt*2.8);$('damage-flash').style.opacity=saved.settings.reducedMotion?Math.min(.25,flash):flash;
    updateUI();
  }catch(e){console.error('Game frame failed',e);$('error-message').textContent=e?.message||'Please reload the game.';setMode('error');return;}
  requestAnimationFrame(frame);
}

async function boot() {
  try{await makeView();syncSettings();setMode('title');if(debug)show('diagnostics',true);requestAnimationFrame(frame);
    if(query.has('stage')&&debug){const i=Math.min(4,Math.max(0,Number(query.get('stage'))||0));begin(i);}
  }catch(e){console.error(e);$('error-message').textContent=e?.message||'The browser could not create a drawing surface.';setMode('error');}
}
boot();
