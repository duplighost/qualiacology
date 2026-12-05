(function attachSoundscape(root){
  const WIAV=root.WIAV||={};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  class Soundscape{
    constructor(settings={}){this.settings=settings;this.context=null;this.master=null;this.music=null;this.effects=null;this.wind=null;this.windFilter=null;this.drone=[];this.started=false;this.lastEventTime=-1;this.stageIndex=-1;}
    start(){
      if(this.started)return;this.started=true;
      const AudioCtx=root.AudioContext||root.webkitAudioContext;if(!AudioCtx)return;
      try{
        const ctx=this.context=new AudioCtx();
        this.master=ctx.createGain();this.music=ctx.createGain();this.effects=ctx.createGain();this.music.connect(this.master);this.effects.connect(this.master);this.master.connect(ctx.destination);
        this.master.gain.value=this.settings.masterVolume??.78;this.music.gain.value=(this.settings.musicVolume??.72)*.22;this.effects.gain.value=(this.settings.effectsVolume??.82)*.36;
        const noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=noiseBuffer.getChannelData(0);let last=0;for(let i=0;i<data.length;i++){last=last*.965+(Math.random()*2-1)*.035;data[i]=last;}
        const source=ctx.createBufferSource();source.buffer=noiseBuffer;source.loop=true;this.windFilter=ctx.createBiquadFilter();this.windFilter.type='lowpass';this.windFilter.frequency.value=520;const windGain=this.wind=ctx.createGain();windGain.gain.value=.065;source.connect(this.windFilter).connect(windGain).connect(this.music);source.start();
        for(const [type,ratio,gain] of [['sine',1,.09],['triangle',1.5,.045],['sawtooth',2,.018]]){const osc=ctx.createOscillator(),g=ctx.createGain();osc.type=type;osc.frequency.value=52*ratio;g.gain.value=gain;osc.connect(g).connect(this.music);osc.start();this.drone.push({osc,g,ratio});}
        ctx.resume?.().catch(()=>{});
      }catch{this.context=null;}
    }
    setVolumes(settings){this.settings=settings||this.settings;if(!this.context)return;const now=this.context.currentTime;this.master?.gain.setTargetAtTime(this.settings.masterVolume??.78,now,.05);this.music?.gain.setTargetAtTime((this.settings.musicVolume??.72)*.22,now,.05);this.effects?.gain.setTargetAtTime((this.settings.effectsVolume??.82)*.36,now,.05);}
    setPaused(paused){if(!this.context)return;if(paused)this.context.suspend?.().catch(()=>{});else this.context.resume?.().catch(()=>{});}
    resetEvents(stageIndex=this.stageIndex){this.lastEventTime=-1;if(Number.isInteger(stageIndex))this.stageIndex=stageIndex;}
    thump(frequency=62,duration=.32,amount=.18){if(!this.context||!this.effects)return;const c=this.context,o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();o.type='sine';o.frequency.setValueAtTime(frequency,c.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(28,frequency*.52),c.currentTime+duration);f.type='lowpass';f.frequency.value=260;g.gain.setValueAtTime(.0001,c.currentTime);g.gain.exponentialRampToValueAtTime(amount,c.currentTime+.018);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+duration);o.connect(f).connect(g).connect(this.effects);o.start();o.stop(c.currentTime+duration+.03);}
    bloom(){if(!this.context||!this.effects)return;const c=this.context;for(const [freq,delay,amount] of [[46,0,.14],[69,.06,.08],[92,.12,.045]]){const o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.value=freq;g.gain.setValueAtTime(.0001,c.currentTime+delay);g.gain.exponentialRampToValueAtTime(amount,c.currentTime+delay+.12);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+delay+1.15);o.connect(g).connect(this.effects);o.start(c.currentTime+delay);o.stop(c.currentTime+delay+1.2);}}
    event(event){if(event.type==='wake-cross')this.thump(78,.24,.12);else if(event.type==='hydrated'||event.type==='stage-complete')this.bloom();else if(event.type==='break')this.thump(43,.52,.16);else if(event.type==='recovered')this.thump(56,.18,.07);}
    update(game,dt,paused=false){
      if(!this.context||!game)return;const c=this.context,now=c.currentTime,speed=Math.hypot(game.player.velocity.x,game.player.velocity.z),flow=game.player.flow;
      if(game.stageIndex!==this.stageIndex){this.stageIndex=game.stageIndex;this.lastEventTime=-1;const base=[48,44,50,42,54,39][game.stageIndex]||48;for(const d of this.drone)d.osc.frequency.setTargetAtTime(base*d.ratio,now,.7);}
      this.windFilter?.frequency.setTargetAtTime(360+speed*34+flow*170,now,.12);this.wind?.gain.setTargetAtTime(paused?.018:.045+speed*.0032,now,.15);this.music?.gain.setTargetAtTime(paused?.035:(this.settings.musicVolume??.72)*(.16+game.catchments.activeIndex*.026),now,.2);
      for(const e of game.events){if(e.time>this.lastEventTime){this.event(e);this.lastEventTime=Math.max(this.lastEventTime,e.time);}}
    }
    dispose(){try{this.context?.close?.();}catch{}this.context=null;}
  }
  WIAV.Soundscape=Soundscape;
})(globalThis);
