import {Slime,FEELS,clamp,nearestOnSegment} from './physics.js';
import {World} from './world.js';
import {FluidRenderer,SoftwareGel} from './fluid.js';

const $=id=>document.getElementById(id),stage=$('stage'),worldCanvas=$('world'),gelCanvas=$('gel'),input=$('touch');
const ctx=worldCanvas.getContext('2d',{alpha:false}),fx=input.getContext('2d');
const VERSION=1,SAVE='soft-current.save.v1';
let saved=null;try{saved=JSON.parse(localStorage.getItem(SAVE));}catch{}
const defaults={sound:false,haptics:false,contrast:false,motion:matchMedia('(prefers-reduced-motion: reduce)').matches,battery:false,palette:0};
const settings={...defaults,...(saved?.settings||{})};
let seed=Number.isInteger(saved?.seed)?saved.seed:Math.floor(Math.random()*2147483647),world=new World(seed),slime=new Slime();
let mode=saved?.mode==='playroom'?'playroom':'wander',states=saved?.states||{},best=Number(saved?.best)||0;
if(states[mode])slime.restore(states[mode]);
const discoveries=new Set(Array.isArray(saved?.discoveries)?saved.discoveries:[]);
const feats=[['stretch','A good stretch','Pull the slime long and let it settle.'],['together','A little tug of war','Stretch with two fingers.'],['squeeze','Around the bend','Coax the slime against a garden piece.'],['coast','A soft landing','Let a moving blob coast to rest.'],['wander','Further than before','Wander through three gardens.']];
let renderer;try{renderer=new FluidRenderer(gelCanvas);}catch(error){gelCanvas.hidden=true;console.info('Using the canvas gel renderer:',error.message);}
const softwareGel=new SoftwareGel();
let width=390,height=780,scale=1,dpr=1.5,cameraY=slime.center.y-height*.08,time=0,last=0,acc=0,lastDraw=0,lastSave=0,lastUI=0,frames=0;
let paused=false,suspended=false,dirty=true,started=!!saved?.started,contactsTotal=0,toastTimeout,installPrompt=null,lastRelease=0,releasedFast=false;
const pointers=new Map(),keys=new Set(),ripples=[],trails=[];
let rect,previousModeFocus;

class SoftSound{
 constructor(){this.context=null;}
 init(){
  if(!settings.sound)return;
  if(!this.context){
   const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
   const a=this.context=new AC();this.master=a.createGain();this.master.gain.value=.35;this.master.connect(a.destination);
   const buffer=a.createBuffer(1,a.sampleRate*2,a.sampleRate),data=buffer.getChannelData(0);let smooth=0;
   for(let i=0;i<data.length;i++){smooth=(smooth+Math.random()*.35-.175)/1.035;data[i]=smooth;}
   this.noise=a.createBufferSource();this.noise.buffer=buffer;this.noise.loop=true;
   this.filter=a.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=500;
   this.gain=a.createGain();this.gain.gain.value=0;this.noise.connect(this.filter);this.filter.connect(this.gain);this.gain.connect(this.master);this.noise.start();
  }
  if(this.context.state==='suspended')this.context.resume().catch(()=>{});
 }
 update(speed,stretch){if(!this.context)return;const t=this.context.currentTime;this.gain.gain.setTargetAtTime(settings.sound&&!paused&&!suspended?Math.min(.08,speed*.00015+Math.max(0,stretch-1)*.012):0,t,.12);this.filter.frequency.setTargetAtTime(180+Math.min(1000,speed*2),t,.16);}
 plop(strength=.3){if(!settings.sound)return;this.init();if(!this.context)return;const a=this.context,t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.setValueAtTime(115+strength*55,t);o.frequency.exponentialRampToValueAtTime(42,t+.16);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.10*strength,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+.24);}
}
const sound=new SoftSound();

function resize(){
 const oldHeight=height;rect=stage.getBoundingClientRect();scale=rect.width/390;width=390;height=rect.height/scale;dpr=Math.min(devicePixelRatio||1,settings.battery?1.15:1.65);
 const w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);
 worldCanvas.width=w;worldCanvas.height=h;input.width=w;input.height=h;if(renderer)renderer.resize(w,h);
 if(!frames)cameraY=slime.center.y-height*.08;
 else cameraY-= (height-oldHeight)*.08;
 dirty=true;
}
new ResizeObserver(resize).observe(stage);window.addEventListener('orientationchange',()=>{slime.releaseAll();pointers.clear();resize();});

function locationFor(e){return {x:(e.clientX-rect.left)/scale,screenY:(e.clientY-rect.top)/scale};}
function worldPoint(p){return {x:p.x,y:p.screenY-height*.5+cameraY};}
function addRipple(x,y,size=1){ripples.push({x,y,age:0,size});if(ripples.length>18)ripples.shift();}
function introDone(){if(!started){started=true;$('intro').classList.add('hidden');}}
if(started)$('intro').classList.add('hidden');

input.addEventListener('pointerdown',e=>{
 if(paused||suspended)return;e.preventDefault();input.setPointerCapture(e.pointerId);sound.init();
 const p=locationFor(e),w=worldPoint(p);p.startX=p.x;p.startY=p.screenY;p.startTime=time;pointers.set(e.pointerId,p);
 slime.grab(e.pointerId,w.x,w.y);addRipple(w.x,w.y,.6);if(pointers.size>1)discover('together');
});
input.addEventListener('pointermove',e=>{const p=pointers.get(e.pointerId);if(!p)return;e.preventDefault();const q=locationFor(e);p.x=q.x;p.screenY=q.screenY;const w=worldPoint(p);slime.move(e.pointerId,w.x,w.y);if(Math.hypot(p.x-p.startX,p.screenY-p.startY)>12)introDone();});
function release(e,cancel=false){
 const p=pointers.get(e.pointerId);if(!p)return;const w=worldPoint(p);
 if(!cancel&&time-p.startTime<.28&&Math.hypot(p.x-p.startX,p.screenY-p.startY)<12){slime.poke(w.x,w.y);addRipple(w.x,w.y,1);}
 pointers.delete(e.pointerId);slime.release(e.pointerId);lastRelease=time;releasedFast=slime.speed>55;
 if(!cancel){sound.plop(clamp(slime.stretch*.35,.15,.65));if(settings.haptics&&navigator.vibrate)navigator.vibrate(7);if(slime.stretch>1.55)discover('stretch');}
}
input.addEventListener('pointerup',e=>release(e));input.addEventListener('pointercancel',e=>release(e,true));input.addEventListener('lostpointercapture',e=>release(e,true));
input.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();if($('settings').open)closeMenu();else openMenu();return;}
 if(paused||suspended||/INPUT|TEXTAREA|SUMMARY/.test(document.activeElement?.tagName)||document.activeElement?.isContentEditable)return;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d',' '].includes(e.key)){e.preventDefault();keys.add(e.key);introDone();sound.init();if(e.key===' '&&!e.repeat){slime.poke(slime.center.x,slime.center.y);sound.plop(.5);addRipple(slime.center.x,slime.center.y);}}
});
document.addEventListener('keyup',e=>{keys.delete(e.key);if(keys.size===0)slime.release('keyboard');});

function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('toast').classList.remove('visible'),3400);}
function discover(id){if(discoveries.has(id))return;discoveries.add(id);const item=feats.find(f=>f[0]===id);toast(item[1]+' · a little discovery');updateJournal();save();}
function updateJournal(){
 $('discovery-count').textContent=discoveries.size+' / '+feats.length;
 $('discoveries').replaceChildren(...feats.map(([id,label,hint])=>{const div=document.createElement('div');div.className='discovery'+(discoveries.has(id)?' found':'');const mark=document.createElement('span');mark.className='stamp';mark.textContent=discoveries.has(id)?'✓':'·';div.append(mark,document.createTextNode(label));div.title=hint;return div;}));
 $('record').textContent=(best>0?'Furthest wander: '+Math.floor(best/30)+' m. ':'')+'Your journey is saved on this device.';
}
function updateSettings(){
 for(const key of ['sound','haptics','contrast','motion','battery'])$(key).checked=!!settings[key];
 document.querySelectorAll('[data-feel]').forEach(b=>{const selected=b.dataset.feel===slime.feel;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',selected);});
 document.querySelectorAll('[data-palette]').forEach(b=>{const selected=Number(b.dataset.palette)===settings.palette;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',selected);});
 $('feel-label').textContent=FEELS[slime.feel].label;$('feel-quick').setAttribute('aria-label','Change slime feel. Current feel: '+FEELS[slime.feel].label);
 $('sound-quick').setAttribute('aria-pressed',settings.sound);$('sound-quick').setAttribute('aria-label',settings.sound?'Turn sound off':'Turn sound on');$('sound-quick').querySelector('span').textContent=settings.sound?'Sound on':'Sound off';
 for(const name of ['wander','playroom']){const b=$('mode-'+name);b.classList.toggle('active',mode===name);b.setAttribute('aria-pressed',mode===name);}
 updateJournal();dirty=true;
}
function save(){
 states[mode]=slime.serialize();try{localStorage.setItem(SAVE,JSON.stringify({version:VERSION,seed,mode,states,best,settings,discoveries:[...discoveries],started}));}catch{}
}
function setFeel(feel,announce=true){slime.feel=feel;updateSettings();if(announce)toast({silk:'Silk · soft and flowing',jelly:'Jelly · a little more bounce',putty:'Putty · slow, heavy stretches'}[feel]);save();}
document.querySelectorAll('[data-feel]').forEach(b=>b.addEventListener('click',()=>setFeel(b.dataset.feel)));
document.querySelectorAll('[data-palette]').forEach(b=>b.addEventListener('click',()=>{settings.palette=Number(b.dataset.palette);updateSettings();save();}));
$('feel-quick').addEventListener('click',()=>{const fs=Object.keys(FEELS);setFeel(fs[(fs.indexOf(slime.feel)+1)%fs.length]);});
for(const key of ['sound','haptics','contrast','motion','battery'])$(key).addEventListener('change',e=>{settings[key]=e.target.checked;if(key==='sound')sound.init();if(key==='battery')resize();updateSettings();save();});
$('sound-quick').addEventListener('click',()=>{settings.sound=!settings.sound;sound.init();updateSettings();save();});

function openMenu(){
 if($('settings').open)return;paused=true;previousModeFocus=document.activeElement;slime.releaseAll();pointers.clear();keys.clear();sound.update(0,1);updateSettings();$('settings').showModal();dirty=true;
}
function closeMenu(){if($('settings').open)$('settings').close();paused=false;suspended=false;$('pause-cover').hidden=true;last=performance.now();acc=0;save();if(previousModeFocus&&previousModeFocus!==document.body)previousModeFocus.focus({preventScroll:true});dirty=true;}
$('menu-open').addEventListener('click',openMenu);$('menu-close').addEventListener('click',closeMenu);
$('settings').addEventListener('cancel',e=>{e.preventDefault();closeMenu();});
$('settings').addEventListener('click',e=>{if(e.target===$('settings')){const b=e.target.getBoundingClientRect();if(e.clientY<b.top||e.clientX<b.left||e.clientX>b.right)closeMenu();}});

function switchMode(next){
 if(next===mode)return;introDone();save();slime.releaseAll();pointers.clear();keys.clear();const feel=slime.feel;mode=next;
 slime.reset(195,0);if(states[mode])slime.restore(states[mode]);slime.feel=feel;
 cameraY=mode==='playroom'?-20:slime.center.y-height*.08;trails.length=0;ripples.length=0;updateSettings();save();
 toast(next==='playroom'?'A place to stay. Stretch as much as you like.':'Your wander continues.');
}
$('mode-wander').addEventListener('click',()=>switchMode('wander'));$('mode-playroom').addEventListener('click',()=>switchMode('playroom'));

function clearAt(x,y,radius=54){
 if(x-radius<25||x+radius>365)return false;
 for(const o of world.getObstacles(y,400,time,mode)){
  const q=o.type==='circle'?o:nearestOnSegment(x,y,o.ax,o.ay,o.bx,o.by);if(Math.hypot(x-q.x,y-q.y)<o.r+radius)return false;
 }
 return mode!=='playroom'||(y>-295&&y<250);
}
function gather(){
 const base=mode==='playroom'?0:slime.center.y;let target={x:195,y:base};let found=false;
 search:for(let step=0;step<12;step++)for(const sign of [1,-1])for(const x of [195,135,255,85,305]){const y=base+step*38*sign;if(clearAt(x,y)){target={x,y};found=true;break search;}}
 if(!found)target={x:195,y:mode==='playroom'?0:-Math.max(0,Math.round(-base/480))*480+50};
 const feel=slime.feel;slime.reset(target.x,target.y);slime.feel=feel;cameraY=mode==='playroom'?-20:target.y-height*.08;trails.length=0;ripples.length=0;addRipple(target.x,target.y,1.3);closeMenu();toast('All gathered. Carry on.');save();
}
$('unstick').addEventListener('click',gather);
$('new-garden').addEventListener('click',()=>{save();seed=Math.floor(Math.random()*2147483647);world=new World(seed);states={};mode='wander';const feel=slime.feel;slime.reset();slime.feel=feel;cameraY=-height*.08;trails.length=0;ripples.length=0;updateSettings();closeMenu();toast('A fresh garden, at your own pace.');save();});

function interrupt(){save();slime.releaseAll();pointers.clear();keys.clear();suspended=true;sound.update(0,1);$('pause-cover').hidden=$('settings').open;dirty=true;}
document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt();else{last=performance.now();acc=0;dirty=true;}});
window.addEventListener('pagehide',save);window.addEventListener('blur',()=>{slime.releaseAll();pointers.clear();keys.clear();});
$('resume-button').addEventListener('click',()=>{suspended=false;$('pause-cover').hidden=true;last=performance.now();acc=0;sound.init();dirty=true;});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false;});
$('install').addEventListener('click',async()=>{if(!installPrompt)return;await installPrompt.prompt();installPrompt=null;$('install').hidden=true;});

function update(dt){
 time+=dt;
 for(const [id,p] of pointers){const w=worldPoint(p);slime.move(id,w.x,w.y);}
 let dx=(keys.has('ArrowRight')||keys.has('d')?1:0)-(keys.has('ArrowLeft')||keys.has('a')?1:0),dy=(keys.has('ArrowDown')||keys.has('s')?1:0)-(keys.has('ArrowUp')||keys.has('w')?1:0);
 if(dx||dy){const d=Math.hypot(dx,dy),x=slime.center.x+dx/d*65,y=slime.center.y+dy/d*65;if(!slime.holds.has('keyboard'))slime.grab('keyboard',slime.center.x,slime.center.y);slime.move('keyboard',x,y);}
 else slime.release('keyboard');
 const obs=world.getObstacles(slime.center.y,330,time,mode);
 slime.step(dt,obs,(x,y)=>world.getForces(x,y,time,mode),mode);
 if(mode==='wander')cameraY+=(slime.center.y-height*.08-cameraY)*(1-Math.exp(-5.5*dt));
 else cameraY+=(clamp(slime.center.y,-95,65)-20-cameraY)*(1-Math.exp(-3*dt));
 if(mode==='wander'){best=Math.max(best,-slime.center.y);if(best>1440)discover('wander');}
 if(slime.contacts>1&&slime.holds.size>0){contactsTotal+=dt;if(contactsTotal>2.8)discover('squeeze');}
 if(slime.stretch>1.75)discover('stretch');
 if(releasedFast&&time-lastRelease>1.1&&slime.speed<25){discover('coast');releasedFast=false;}
 for(const r of ripples)r.age+=dt;while(ripples.length&&ripples[0].age>1.2)ripples.shift();
 for(const t of trails)t.age+=dt;while(trails.length&&trails[0].age>4)trails.shift();
 sound.update(slime.speed,slime.stretch);
}

function render(){
 const px=scale*dpr;ctx.setTransform(px,0,0,px,0,0);fx.setTransform(px,0,0,px,0,0);fx.clearRect(0,0,width,height);
 world.draw(ctx,{width,height,cameraY,time,mode,highContrast:settings.contrast,reducedMotion:settings.motion});
 const shift=height*.5-cameraY;
 // A restrained shadow and wet trace anchor the translucent surface to the floor.
 ctx.save();ctx.translate(0,shift);
 if(!settings.motion)for(const t of trails){ctx.beginPath();ctx.ellipse(t.x,t.y,24,15,0,0,Math.PI*2);ctx.fillStyle=`rgba(111,137,191,${Math.max(0,1-t.age/4)*.022})`;ctx.fill();}
 const b=slime.bounds,g=ctx.createRadialGradient(slime.center.x+3,slime.center.y+9,8,slime.center.x+3,slime.center.y+9,54);
 g.addColorStop(0,'#020a1645');g.addColorStop(1,'#020a1600');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(slime.center.x+3,slime.center.y+9,Math.max(42,(b.maxX-b.minX)*.65),Math.max(36,(b.maxY-b.minY)*.60),0,0,Math.PI*2);ctx.fill();ctx.restore();
 const obstacles=world.getObstacles(cameraY,height,time,mode);
 if(renderer)renderer.draw(slime,obstacles,{width,height,cameraY,time,palette:settings.palette,highContrast:settings.contrast});
 else softwareGel.draw(ctx,slime,shift,settings.palette,obstacles,time);
 fx.save();fx.translate(0,shift);
 for(const r of ripples){const a=(1-r.age/1.2)*.26;fx.beginPath();fx.arc(r.x,r.y,(7+r.age*35)*r.size,0,Math.PI*2);fx.lineWidth=.8;fx.strokeStyle=`rgba(192,213,245,${Math.max(0,a)})`;fx.stroke();}
 for(const [id,p] of pointers){const w=worldPoint(p),h=slime.holds.get(id);if(!h)continue;const node=slime.particles[h.index];
  if(Math.hypot(node.x-w.x,node.y-w.y)>26){fx.beginPath();fx.moveTo(node.x,node.y);fx.quadraticCurveTo((node.x+w.x)*.5,w.y,node.x+(w.x-node.x)*.92,node.y+(w.y-node.y)*.92);fx.strokeStyle='#c4d5ff30';fx.lineWidth=1;fx.setLineDash([2,5]);fx.stroke();fx.setLineDash([]);}
  fx.beginPath();fx.arc(w.x,w.y,13,0,Math.PI*2);fx.strokeStyle='#d7e4ff6b';fx.lineWidth=.8;fx.stroke();fx.beginPath();fx.arc(w.x,w.y,2,0,Math.PI*2);fx.fillStyle='#d4e2ff80';fx.fill();
 }
 fx.restore();
 if(time-lastUI>.2||dirty){
  const basin=Math.max(1,Math.floor((-slime.center.y+70)/480)+1);
  $('place-kicker').textContent=mode==='playroom'?'PLAYROOM / TAKE YOUR TIME':'WANDER / '+String(basin).padStart(2,'0');
  $('place-name').textContent=mode==='playroom'?'Somewhere to stay':world.segmentName(slime.center.y);
  $('distance').textContent=mode==='playroom'?'Just you and the slime':Math.max(0,Math.floor(-slime.center.y/30))+' m wandered';stage.dataset.telemetry=JSON.stringify({center:slime.center,stretch:slime.stretch,mode,feel:slime.feel,paused,suspended,frames,renderer:renderer?'webgl':'canvas',height,width});lastUI=time;
 }
 dirty=false;frames++;
}

function frame(now){
 requestAnimationFrame(frame);const delta=last?Math.min((now-last)/1000,.05):0;last=now;
 if(!paused&&!suspended&&!document.hidden){
  acc+=delta;let steps=0;while(acc>=1/120&&steps<6){update(1/120);acc-=1/120;steps++;}if(steps===6)acc=0;
  if(slime.speed>35&&frames%5===0&&!settings.motion){trails.push({x:slime.center.x,y:slime.center.y,age:0});if(trails.length>55)trails.shift();}
  if(time-lastSave>4){save();lastSave=time;}
 }
 const interval=settings.battery?1000/30:1000/60;
 if((!paused&&!suspended&&now-lastDraw>=interval-1)||dirty){render();lastDraw=now;}
}

// Inspectable runtime telemetry for QA; no user data leaves this device.
window.softCurrent={
 getState:()=>({mode,feel:slime.feel,center:{...slime.center},bounds:{...slime.bounds},speed:slime.speed,stretch:slime.stretch,particles:slime.particles.length,renderer:renderer?'webgl':'canvas',cameraY,width,height,paused,suspended,frames,discoveries:[...discoveries],best,seed,settings:{...settings},pointers:pointers.size}),
 getPositions:()=>slime.particles.map(p=>({x:p.x,y:p.y})),
 getObstacles:()=>world.getObstacles(slime.center.y,500,time,mode)
};
gelCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer=null;gelCanvas.hidden=true;dirty=true;toast('Keeping it flowing in light mode.');});
window.addEventListener('error',e=>{console.error(e.error);if(frames===0)$('fatal').hidden=false;});
resize();updateSettings();render();requestAnimationFrame(frame);
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
