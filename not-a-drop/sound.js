import {tunes,clamp} from './sky.js'
const cues={
 swipe:[0,0,.53,.28],snap:[0,2,.42,.44],splash:[0,4,.66,.67],punch:[0,6,.56,.7],pop:[0,8,.32,.5],
 wind:[1,.43,.97,.29],roar:[1,1.89,1.9,.31],cut:[1,4.12,1.29,.25],fuse:[1,6.87,.82,.26],thunder:[1,7.85,2.5,.58],rain:[1,10.1,8.8,.6]
}
export class Sound{
 constructor(save){
  this.prefs=save;this.ctx=null;this.track=-1;this.desired=-1;this.banks=[];this.last={}
  this.bytes=new Map();this.live=0;this.paused=false;this.gen=0;this.players=[];this.basic=false;this.background=null
  for(const k of ['foley','wild'])this.fetch(k).catch(()=>{})
 }
 async fetch(name){
  if(!this.bytes.has(name))this.bytes.set(name,fetch('sound/'+name+'.mp3').then(r=>{if(!r.ok)throw Error(name);return r.arrayBuffer()}).catch(e=>{this.bytes.delete(name);throw e}))
  return this.bytes.get(name)
 }
 async buffer(name){
   const bytes=await this.fetch(name)
   return await this.ctx.decodeAudioData(bytes.slice(0))
 }
 unlock(){
  if(this.basic){
   if(!this.paused&&this.prefs.music&&this.background)this.background.play().catch(()=>{})
   return
  }
  try{
   if(!this.ctx){
    this.ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})
    this.main=this.ctx.createGain();this.main.gain.value=.7
    const lim=this.ctx.createDynamicsCompressor()
    lim.threshold.value=-6;lim.knee.value=10;lim.ratio.value=8;lim.attack.value=.004
    this.main.connect(lim);lim.connect(this.ctx.destination)
    this.fx=this.ctx.createGain();this.fx.connect(this.main)
    this.music=this.ctx.createGain();this.music.connect(this.main);this.settings()
   }
   for(let [i,k] of ['foley','wild'].entries())if(!this.banks[i]){
    this.banks[i]=true;this.buffer(k).then(b=>this.banks[i]=b).catch(()=>this.banks[i]=null)
   }
   if(!this.paused&&this.ctx.state!=='running')this.ctx.resume().catch(()=>{})
   if(this.desired!==this.track&&!this.busy)this.song(this.desired)
  }catch{this.basic=true;this.playBasic()}
 }
 playBasic(){
  this.background?.pause()
  if(this.desired<0||!this.prefs.music)return
  const a=this.background=new Audio('sound/'+tunes[this.desired]+'.mp3')
  a.volume=.37;a.loop=true;this.track=this.desired
  if(!this.paused)a.play().catch(()=>{})
 }
 settings(){
  if(this.basic){this.playBasic();return}
  if(!this.ctx)return
  this.fx.gain.setTargetAtTime(this.prefs.fx?1:0,this.ctx.currentTime,.023)
  this.music.gain.setTargetAtTime(this.prefs.music?.49:0,this.ctx.currentTime,.023)
  if(this.prefs.music&&this.desired!==this.track&&!this.busy)this.song(this.desired)
 }
 pause(on){
  this.paused=on
  if(this.basic){
   if(on){this.background?.pause();for(const a of this.players)a.pause()}
   else this.unlock()
   return
  }
  if(!this.ctx)return
  if(on)this.ctx.suspend().catch(()=>{})
  else this.unlock()
 }
 async song(i){
  this.desired=i
  if(this.basic){if(i!==this.track)this.playBasic();return}
  if(!this.ctx||this.track===i||i<0)return
  let token=++this.gen
  if(this.playing){
   const t=this.ctx.currentTime
   this.volume.gain.setTargetAtTime(0,t,.116);this.playing.stop(t+.5)
   this.playing=null;this.track=-1
  }
  if(!this.prefs.music)return
  this.busy=true
  try{
   let buffer=await this.buffer(tunes[i])
   if(this.gen!==token)return
   this.playing=this.ctx.createBufferSource()
   this.playing.buffer=buffer;this.playing.loop=true
   this.volume=this.ctx.createGain();this.volume.gain.value=.02
   this.volume.gain.setTargetAtTime(1,this.ctx.currentTime,.084)
   this.playing.connect(this.volume);this.volume.connect(this.music)
   this.playing.start();this.track=i
   for(let n of tunes)if(n!==tunes[i])this.bytes.delete(n)
  }catch{}finally{if(this.gen===token)this.busy=false}
 }
 play(id,rate=1,pan=0,vol=1){
  const [k,off,dur,g]=cues[id]
  if(this.basic&&this.prefs.fx&&!this.paused){
   const t=performance.now()
   if(t-(this.last[id]??-1000)<122||this.players.length>=6)return
   this.last[id]=t
   const a=new Audio('sound/'+['foley','wild'][k]+'.mp3')
   this.players.push(a)
   let done=false
   const stop=()=>{if(!done){done=true;a.pause();this.players=this.players.filter(v=>v!==a)}}
   try{
    a.currentTime=off;a.playbackRate=clamp(rate,.62,1.6);a.volume=clamp(g*vol*.72,0,1)
    a.play().then(()=>setTimeout(stop,dur*975/a.playbackRate)).catch(stop)
    setTimeout(stop,(dur+2)*2000)
   }catch{stop()}
   return
  }
  if(!this.ctx||!this.banks[k]?.duration||!this.prefs.fx||this.paused||this.live>15)return
  const t=this.ctx.currentTime
  if(t-(this.last[id]??-1)<(id==='pop'?.044:.082))return
  this.last[id]=t
  const node=this.ctx.createBufferSource()
  node.buffer=this.banks[k];node.playbackRate.value=rate
  const gain=this.ctx.createGain();gain.gain.value=g*vol
  gain.gain.setTargetAtTime(0,t+dur*.7/rate,dur*.075/rate)
  node.connect(gain)
  if(pan&&this.ctx.createStereoPanner){
   const p=this.ctx.createStereoPanner();p.pan.value=clamp(pan,-.73,.73);gain.connect(p);p.connect(this.fx)
  }else gain.connect(this.fx)
  node.onended=()=>this.live--
  this.live++;node.start(t,off,dur)
 }
 event(kind,v,g){
  const pan=(v?.x-200)/295||0,j=.91+Math.random()*.17
  const cue=(id,rate=1,v=1)=>this.play(id,rate,pan,v)
  switch(kind){
   case 'hit':cue('punch',j);break
   case 'block':cue('snap',.66);break
   case 'drop':cue('pop',j*1.22,.7);break
   case 'bloom':cue(g.level===1?'swipe':g.level===2?'snap':'pop',j+.21,.89);break
   case 'gift':cue('rain',1,1.5);break
   case 'paper':cue('wind',1.48);break
   case 'pop':if(['p','k','f'].includes(v.k))cue('pop',j+.02*(g.combo%7));else cue('snap',j);break
   case 'showBoss':cue('roar',.81+g.level*.05);break
   case 'chapter':this.song(g.level);break
   case 'phase':cue('cut',.7);break
   case 'burst':cue('thunder',1.47);break
   case 'strike':cue(v.kind==='smash'?'punch':'swipe',1.33,.82);break
   case 'warn':cue('fuse',1.12,.68);break
   case 'inhale':cue('wind',1.36);break
   case 'hurt':cue('snap',.61);cue('cut',1.75);break
   case 'home':this.song(6);break
   case 'rain':cue('rain',1,2);break
   case 'breakMask':cue('thunder',.92);cue('punch',.82);break
   case 'loop':if(v.total){cue('splash',j*1.1,.77);if(v.total>2)cue('punch',j*.77)}
      else cue('swipe',j*1.54,.66);break
  }
 }
}
