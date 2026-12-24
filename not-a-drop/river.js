import {Storm} from './storm.js'
import {View,stamp} from './view.js'
import {Sound} from './sound.js'
import {clamp,skies} from './sky.js'
import {face} from './figures.js'
const $=id=>document.getElementById(id)
const canvas=$('sky'),menu=$('menu'),sheet=$('sheet'),atlas=$('atlas'),ending=$('ending')
let save={music:true,fx:true,buzz:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,slow:false,records:[],furthest:0,current:null,won:false,high:0}
const key='not-a-drop.1'
try{Object.assign(save,JSON.parse(localStorage.getItem(key)))}catch{}
function store(){try{localStorage.setItem(key,JSON.stringify(save))}catch{}}
const view=new View(canvas,save),sound=new Sound(save)
let ready=false,paused=false,pointer=null,prev=0,lastBuzz=0,downTime=0,budget=0,count=0
function buzz(len){
 if(save.buzz&&navigator.vibrate&&performance.now()-lastBuzz>90){
   lastBuzz=performance.now();try{navigator.vibrate(len)}catch{}
 }
}
const g=new Storm((event,e)=>{
 view.event(event,e,g);sound.event(event,e,g)
 switch(event){
  case 'chapter':ending.hidden=true;atlas.hidden=true;break
  case 'loop':if(e.total)buzz(e.total>2?19:10);break
  case 'rescue':buzz(24);break
  case 'hurt':buzz(33);break
  case 'hit':case 'pop':if(e.k!=='f')buzz(8);break
  case 'wave':
   if(g.mode==='story'){save.current=e;save.furthest=Math.max(save.furthest,e.level);store()}
   break
  case 'clear':{
   buzz(45);let r=save.records[g.level]
   if(!g.endless){
    save.records[g.level]={score:Math.max(r?.score||0,e.score),grade:!r||'SABCD'.indexOf(e.grade)<'SABCD'.indexOf(r.grade)?e.grade:r.grade,
     marks:e.marks|(r?.marks||0),time:Math.min(r?.time||Infinity,e.time),flood:g.hard||!!r?.flood}
    save.furthest=Math.max(save.furthest,Math.min(5,g.level+1))
    if(g.mode==='story')save.current={level:g.level+1,wave:0,points:g.points,base:g.points,hp:5}
   }
   store();break
  }
  case 'end':save.won=true;ending.hidden=false
   if(g.mode==='story')save.current=null
   store();break
  case 'down':
   if(g.endless){save.high=Math.max(save.high,g.points);store()}
   pointer=null;downTime=performance.now()
   break
 }
})
function button(title,fn,css=''){
 const el=document.createElement('button')
 el.innerHTML=title;el.className=css
 el.onclick=fn;sheet.appendChild(el);return el
}
function show(body){
 sheet.hidden=false;sheet.innerHTML=body;sheet.scrollTop=0;menu.hidden=atlas.hidden=ending.hidden=true
}
function pause(){
 if(!ready||paused)return
 g.up(true);pointer=null;paused=true;sound.pause(true);options()
}
function resume(){
 sheet.hidden=true;menu.hidden=false;atlas.hidden=g.state!=='title'||!save.furthest
 ending.hidden=!g.ended||g.state!=='finish'
 paused=false;prev=0;sound.pause(false)
 if(g.state==='play')g.grace=Math.max(g.grace,.7)
}
function filled(){return save.won&&skies.every((_,i)=>save.records[i]?.marks===7)}
function launch(l=0,mode='story',s=null){
 resume();g.slow=save.slow&&mode!=='flood'&&mode!=='endless'
 g.boatUnlocked=filled()&&mode!=='flood'&&mode!=='endless'
 g.start(l,mode,s?.wave||0,s)
}
function options(){
 const home=g.state==='title'
 show('<h1>'+(home?'Not a Drop':g.state==='finish'?'The river':g.sky.name)+'</h1><p>Swipe through fire. Circle the masks.<br>Catch spikes inside a loop to fire back.<br>Fill the gold bar to smash through anything.</p>')
 button(home?'Back':'Resume',resume,'main')
 button('Chapters',chapters)
 const opts=document.createElement('div');opts.className='opts';sheet.appendChild(opts)
 for(let [k,label] of [['music','Music'],['fx','Effects'],['motion','Camera shake'],['slow','Slower attacks'],...(navigator.vibrate?[['buzz','Vibration']]:[])]){
  const toggle=button('',()=>{save[k]=!save[k];store();update();sound.settings()
   g.slow=save.slow&&!g.hard&&!g.endless
   if(k==='buzz')buzz(18)
  })
  function update(){toggle.innerHTML=label+'<b>'+(save[k]?'On':'Off')+'</b>';toggle.setAttribute('aria-pressed',String(save[k]))}
  update();opts.appendChild(toggle)
  if(k==='slow'&&(g.hard||g.endless)){toggle.disabled=true;toggle.innerHTML=label+'<b>Story only</b>'}
 }
 if(!home&&g.state!=='finish')button('Restart chapter',()=>launch(g.endless?0:g.level,g.mode))
 button('How to play',guide,'text')
}
function guide(){
 show('<h1>How to play</h1><p>Drag anywhere. Only your head can get hurt. Lift your thumb for a moment to slow things down.</p><p>Swipe through fire, pots and goldfish. Draw a circle around anything else and cross your tail. You can keep drawing without lifting.</p><p>Spike balls hurt. Catch them in a loop to throw them back. Loops can also cut through an attack before it lands.</p><p>Each paper crane gives back a drop of life. Collect all three in each chapter to fill the sky on the way home.</p><p>Keep hitting things to build a streak. A full gold bar gives you a few seconds to hit masks head-on.</p>')
 button('Back',options,'main')
}
function chapters(){
 const n=save.records.reduce((a,b)=>a+((b?.marks||0).toString(2).match(/1/g)||[]).length,0)
 show('<h1>Chapters</h1><small>'+n+' / 18 paper cranes</small><p>'+(filled()?'The boat takes your first hit in each story chapter.':'Find all 18 for a little help on the river.')+'</p>')
 skies.forEach((s,i)=>{
  const r=save.records[i],ok=save.furthest>=i
  const mark=Array.from({length:3},(_,j)=>(r?.marks||0)&(1<<j)?'◆':'◇').join(' ')
  const el=button('<canvas width="128" height="128"></canvas><span>'+(ok?s.name:'Chapter '+(i+1))+'<b>'+(r?mark+'　'+stamp(r.time)+'　'+r.score:ok?'Play':'Locked')+'</b></span><em>'+(r?.grade||'')+'</em>',()=>launch(i,save.won?'replay':'story'),'chapter')
  el.disabled=!ok
  const c=el.firstChild.getContext('2d');c.translate(64,64);if(ok)face(c,view.art.masks,i,119)
 })
 if(save.won){
   button('Flood<b>Six chapters, faster attacks</b>',()=>launch(0,'flood'))
   button('Endless<b>Shuffled fights · Best '+save.high+'</b>',()=>launch(0,'endless'))
 }
 button('Back',options,'text')
}
function retry(){
 resume()
 g.retry()
}
function over(){
 show('<small>'+g.sky.name+'</small><h1>'+(g.endless?'The tide turns':'Out of water')+'</h1><p>'+(g.endless?'Score '+g.points+' · Best '+save.high:g.win?g.sky.boss:'Wave '+(g.wave+1)+' of '+g.sky.waves.length)+'</p>')
 button(g.endless?'Another run':g.win?'Retry the fight':'Retry this wave',retry,'main')
 button('Chapters',chapters)
 button('Options',options,'text')
}
menu.addEventListener('click',pause)
atlas.onclick=$('open').onclick=()=>{pause();chapters()}
$('again').onclick=()=>launch()
function xy(ev){
 const r=canvas.getBoundingClientRect()
 return [(ev.clientX-r.left)/r.width*400,(ev.clientY-r.top)/r.height*760-(ev.pointerType==='touch'?23:0)]
}
canvas.onpointerdown=ev=>{
 if(!ready||paused||pointer!==null||ev.button>0)return
 ev.preventDefault();sound.unlock()
 if(g.state==='title')launch(save.current?.level||0,'story',save.current)
 if(g.state==='down')return
 pointer=ev.pointerId
 try{canvas.setPointerCapture(pointer)}catch{}
 g.down(...xy(ev))
}
canvas.onpointermove=ev=>{
 if(pointer!==ev.pointerId||paused)return
 const events=ev.getCoalescedEvents?.()
 if(events?.length)for(const pt of events)g.move(...xy(pt))
 else g.move(...xy(ev))
}
canvas.onpointerup=ev=>{
 if(ev.pointerId===pointer){g.move(...xy(ev));pointer=null;g.up()}
}
canvas.onlostpointercapture=canvas.onpointercancel=ev=>{if(pointer===ev.pointerId){pointer=null;g.up(true)}}
canvas.oncontextmenu=e=>e.preventDefault()
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'||ev.key==='p'){if(paused&&g.state!=='down')resume();else pause()}
})
function hide(){if(!paused&&ready&&g.state!=='title')pause()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()})
window.addEventListener('pagehide',hide)
window.addEventListener('blur',hide)
window.addEventListener('resize',()=>view.resize())
const ro=new ResizeObserver(()=>view.resize());ro.observe(canvas)
function frame(ms){
 const real=prev?Math.max(0,(ms-prev)/1000):1/60
 prev=ms
 if(!paused){
   let d=clamp(real,0,.063)
   if(g.state==='play'&&real<.15){
    budget+=real;count++
    if(count>=110){
      if(budget/count>1/43&&view.cap!==1){view.cap=view.cap?1:1.4;view.resize()}
      count=0;budget=0
    }
   }
   let steps=Math.max(1,Math.ceil(d*100))
   for(let i=0;i<steps;i++)g.tick(d/steps)
   view.paint(g,save,d)
   if(g.state==='down'&&performance.now()>downTime+340){
    paused=true;sound.pause(true);over()
   }
 }
 requestAnimationFrame(frame)
}
async function begin(){
 try{
  await view.load()
  await Promise.race([document.fonts.load('italic 700 42px River'),new Promise(r=>setTimeout(r,1000))])
  $('load').hidden=true;menu.hidden=false;atlas.hidden=!save.furthest
  g.slow=save.slow;ready=true;requestAnimationFrame(frame)
 }catch(e){
  $('load').innerHTML='<button>Tap to reload</button>';$('load').onclick=()=>location.reload()
 }
}
begin()
if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('./rainfall.js').catch(()=>{})
