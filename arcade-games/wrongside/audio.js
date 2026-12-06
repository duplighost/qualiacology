// Immediate local sound and a composed adaptive score. No pitched metal/bell voices.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const midi=n=>440*Math.pow(2,(n-69)/12);
export class GameAudio {
  constructor(){this.ctx=null;this.volume=.75;this.musicVolume=.4;this.muted=false;this.paused=true;this.completed=false;this.pauseFadeAt=0;this.level=0;this.energy=0;this.beat=0;this.nextBeat=0;this.ready=false;this.lastCatch=-1;this.voices=0;this.external=null;this.offline=false;this.random=Math.random;this.peakVoices=0;}
  async init({context=null,offline=false,random=null}={}){
    if(this.ctx){if(!this.offline&&this.ctx.state==='suspended')await this.ctx.resume();return;}
    const Context=globalThis.AudioContext||globalThis.webkitAudioContext;if(!context&&!Context)return;
    try{
      this.offline=!!offline;if(typeof random==='function')this.random=random;this.ctx=context||new Context({latencyHint:'interactive'});const c=this.ctx;
      this.master=c.createGain();this.master.gain.value=0;
      const comp=c.createDynamicsCompressor();comp.threshold.value=-13;comp.knee.value=15;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.15;
      const trim=c.createGain();trim.gain.value=2;this.master.connect(trim);trim.connect(comp);comp.connect(c.destination);
      this.fx=c.createGain();this.fx.gain.value=.7;this.fx.connect(this.master);
      this.music=c.createGain();this.music.gain.value=this.musicVolume;
      // Leave the centre and low mids to the player's contact. This is a small
      // subtractive correction, not another overall loudness increase.
      const musicBody=c.createBiquadFilter();musicBody.type='peaking';musicBody.frequency.value=310;musicBody.Q.value=.75;musicBody.gain.value=-3.8;
      this.musicFilter=c.createBiquadFilter();this.musicFilter.type='lowpass';this.musicFilter.frequency.value=3300;this.musicFilter.Q.value=.3;
      this.musicDuck=c.createGain();this.musicDuck.gain.value=1;
      this.musicBed=c.createGain();this.musicBed.gain.value=this.completed?0:1;
      this.music.connect(musicBody);musicBody.connect(this.musicFilter);this.musicFilter.connect(this.musicDuck);this.musicDuck.connect(this.musicBed);this.musicBed.connect(this.master);
      // The result material cadence has its own gate: completing stops the bed,
      // while surface/air/action sound remains live during physical follow-through.
      this.result=c.createGain();this.result.gain.value=.7;
      this.resultGate=c.createGain();this.resultGate.gain.value=0;this.result.connect(this.resultGate);this.resultGate.connect(this.master);
      this.delay=c.createDelay(.6);this.delay.delayTime.value=.22727;const feedback=c.createGain();feedback.gain.value=.18;const wet=c.createGain();wet.gain.value=.16;this.delay.connect(feedback);feedback.connect(this.delay);this.delay.connect(wet);wet.connect(this.music);
      this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate);this.transientNoise=c.createBuffer(1,c.sampleRate*2,c.sampleRate);let seed=178932,p=0;const data=this.noise.getChannelData(0),transient=this.transientNoise.getChannelData(0);for(let i=0;i<data.length;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;const white=(seed/4294967296)*2-1;p=(p+.025*white)/1.025;data[i]=p*5.8;transient[i]=white;}
      const roll=c.createBufferSource();roll.buffer=this.noise;roll.loop=true;this.rollFilter=c.createBiquadFilter();this.rollFilter.type='bandpass';this.rollFilter.frequency.value=340;this.rollFilter.Q.value=.65;this.rollGain=c.createGain();this.rollGain.gain.value=0;roll.connect(this.rollFilter);this.rollFilter.connect(this.rollGain);this.rollGain.connect(this.fx);roll.start();this.roll=roll;
      this.wind=c.createBufferSource();this.wind.buffer=this.noise;this.wind.loop=true;const wf=c.createBiquadFilter();wf.type='highpass';wf.frequency.value=1250;this.windGain=c.createGain();this.windGain.gain.value=0;this.wind.connect(wf);wf.connect(this.windGain);this.windGain.connect(this.fx);this.wind.start();
      this.ready=true;this.nextBeat=c.currentTime+.1;if(!this.offline)this.timer=setInterval(()=>this.schedule(),25);this.applyGain();if(!this.offline)await c.resume();
    }catch(e){clearInterval(this.timer);this.ready=false;const failed=this.ctx;this.ctx=null;if(!this.offline&&failed?.close)Promise.resolve(failed.close()).catch(()=>{});console.warn('Audio unavailable',e);}
  }
  applyGain(atTime=this.ctx?.currentTime||0){
    if(!this.ctx||!this.master||!this.music)return;const t=atTime,g=this.master.gain;
    // A result tail must never leave a future fade attached to the next chapter.
    g.cancelScheduledValues(t);
    if(this.muted||(this.paused&&this.pauseFadeAt<=t))g.setTargetAtTime(0,t,.06);
    else{g.setTargetAtTime(this.volume,t,.06);if(this.paused)g.setTargetAtTime(0,this.pauseFadeAt,.06);}
    this.music.gain.setTargetAtTime(this.musicVolume,t,.12);
  }
  setVolume(v){this.volume=clamp(v,0,1);this.applyGain();}setMusicVolume(v){this.musicVolume=clamp(v,0,1);this.applyGain();}setMuted(b){this.muted=!!b;this.applyGain();}
  setPaused(b,atTime=this.ctx?.currentTime||0,tailSeconds=0){
    const wasPaused=this.paused;this.paused=!!b;this.pauseFadeAt=this.paused?atTime+clamp(tailSeconds,0,2):0;
    if(wasPaused&&!this.paused)this.nextBeat=Math.max(this.nextBeat,atTime+.02);
    this.applyGain(atTime);
    if(this.paused&&this.ctx){this.rollGain.gain.setTargetAtTime(0,atTime,.08);this.windGain.gain.setTargetAtTime(0,atTime,.08);}
  }
  setLevel(i){this.level=i;}
  setCompleted(b,atTime=this.ctx?.currentTime||0){
    const wasCompleted=this.completed;this.completed=!!b;
    if(!this.ctx||!this.musicBed)return;
    const t=atTime,bed=this.musicBed.gain;bed.cancelScheduledValues(t);bed.setTargetAtTime(this.completed?0:1,t,this.completed?.15:.065);
    if(!this.completed){
      this.musicDuck.gain.cancelScheduledValues(t);this.musicDuck.gain.setTargetAtTime(1,t,.025);
      this.resultGate.gain.cancelScheduledValues(t);this.resultGate.gain.setTargetAtTime(0,t,.035);
      // Next/Retry begin a clean phrase, never a catch-up burst of missed beats.
      if(wasCompleted){this.beat=(this.level%8)*16;this.nextBeat=t+.035;}
      else if(this.nextBeat<t+.02)this.nextBeat=t+.02;
      this.lastCatch=-1;
    }
  }
  tone(freq,time,duration,volume,type='triangle',target=freq,output=this.fx){
    if(!this.ctx||(!this.offline&&this.voices>=40))return;const c=this.ctx,o=c.createOscillator(),g=c.createGain();this.voices++;this.peakVoices=Math.max(this.peakVoices,this.voices);o.type=type;o.frequency.setValueAtTime(freq,time);if(target!==freq)o.frequency.exponentialRampToValueAtTime(Math.max(12,target),time+duration*.9);g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),time+.008);g.gain.exponentialRampToValueAtTime(.0001,time+duration);o.connect(g);g.connect(output);o.start(time);o.stop(time+duration+.02);o.onended=()=>{o.disconnect();g.disconnect();this.voices--;};
  }
  noiseHit(time,duration,volume,frequency=1100,q=.6,output=this.fx,crisp=false){
    if(!this.ctx||(!this.offline&&this.voices>=40))return;const c=this.ctx,n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();this.voices++;this.peakVoices=Math.max(this.peakVoices,this.voices);n.buffer=crisp?this.transientNoise:this.noise;f.type='bandpass';f.frequency.value=frequency;f.Q.value=q;g.gain.setValueAtTime(.0001,time);g.gain.linearRampToValueAtTime(volume,time+.004);g.gain.exponentialRampToValueAtTime(.0001,time+duration);n.connect(f);f.connect(g);g.connect(output);n.start(time,this.random()*.8,duration+.01);n.onended=()=>{n.disconnect();f.disconnect();g.disconnect();this.voices--;};
  }
  guitar(note,time,duration,velocity=.1,{output=this.music,pan=0}={}){
    if(!this.ctx||(!this.offline&&this.voices>=36))return;const c=this.ctx,freq=midi(note);const count=Math.floor(c.sampleRate*duration),period=Math.max(6,Math.floor(c.sampleRate/freq));const buf=c.createBuffer(1,count,c.sampleRate),d=buf.getChannelData(0);let seed=note*973+this.beat*13;for(let i=0;i<period;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;d[i]=(seed/4294967296*2-1)*.6;}
    for(let i=period;i<count;i++)d[i]=.492*(d[i-period]+d[Math.max(0,i-period+1)]);
    // Higher accompaniment strings have a rounded attack and muted harmonics;
    // avoid the exposed bright pitched tick that can read as a metallic mallet.
    const release=Math.floor(c.sampleRate*.065),attack=c.sampleRate*(note>=48?.018:.003);for(let i=0;i<count;i++)d[i]*=Math.min(1,i/attack)*Math.exp(-i/(count*.55))*Math.min(1,(count-i)/release);
    const n=c.createBufferSource(),f=c.createBiquadFilter(),hp=c.createBiquadFilter(),g=c.createGain(),stereo=c.createStereoPanner();n.buffer=buf;f.type='lowpass';f.frequency.value=note<48?750:1450;f.Q.value=.3;hp.type='highpass';hp.frequency.value=note<48?32:145;hp.Q.value=.45;g.gain.value=velocity;stereo.pan.value=pan;n.connect(hp);hp.connect(f);f.connect(g);g.connect(stereo);stereo.connect(output);if(note>48&&output===this.music)g.connect(this.delay);this.voices++;this.peakVoices=Math.max(this.peakVoices,this.voices);n.start(time);n.onended=()=>{n.disconnect();hp.disconnect();f.disconnect();g.disconnect();stereo.disconnect();this.voices--;};
  }
  pad(notes,time,duration){
    if(!this.ctx)return;const c=this.ctx;
    notes.forEach((note,i)=>{if(!this.offline&&this.voices>=36)return;this.voices++;this.peakVoices=Math.max(this.peakVoices,this.voices);const o=c.createOscillator(),f=c.createBiquadFilter(),hp=c.createBiquadFilter(),g=c.createGain(),stereo=c.createStereoPanner();o.type='triangle';o.frequency.value=midi(note);o.detune.value=(i%2?-1:1)*3;f.type='lowpass';f.frequency.setValueAtTime(1100,time);f.frequency.linearRampToValueAtTime(1500+this.energy*700,time+duration*.5);hp.type='highpass';hp.frequency.value=240;hp.Q.value=.4;g.gain.setValueAtTime(.0001,time);g.gain.linearRampToValueAtTime(.007,time+.28);g.gain.linearRampToValueAtTime(.0001,time+duration);stereo.pan.value=(i-(notes.length-1)/2)*.24;o.connect(hp);hp.connect(f);f.connect(g);g.connect(stereo);stereo.connect(this.music);o.start(time);o.stop(time+duration+.01);o.onended=()=>{o.disconnect();hp.disconnect();f.disconnect();g.disconnect();stereo.disconnect();this.voices--;};});
  }
  schedule(now=this.ctx?.currentTime||0){
    if(!this.ctx||this.paused||this.completed||(!this.offline&&this.ctx.state!=='running'))return;
    const c=this.ctx,step=60/132/4;if(this.nextBeat<now-.2)this.nextBeat=now+.02;
    while(this.nextBeat<now+.13){const t=this.nextBeat,k=this.beat%16,bar=Math.floor(this.beat/16)%8;const roots=[41,41,44,44,37,37,39,36],root=roots[bar],ener=this.energy;
      if(this.musicVolume>.001&&!this.muted){
        if(k===0)this.pad([root+24,root+31,root+34],t,step*16*.99);
        if([0,3,6,10,14].includes(k))this.guitar(root+(k===14?12:0),t,.28,.18+ener*.06);
        if(k===0||k===8||(ener>.35&&k===11)){this.tone(98,t,.14,.18,'sine',43,this.music);this.noiseHit(t,.024,.022,1600,.6,this.music,true);}
        if(k===4||k===12){this.noiseHit(t,.085,.055+ener*.018,2300,.8,this.music,true);this.tone(165,t,.065,.027,'triangle',110,this.music);}
        if(k%2===0&&ener>.16)this.noiseHit(t,.027,.021,7200,.6,this.music,true);
        if((bar%2===1&&[2,7,10,14].includes(k))||(bar===0&&k===14)){const motif=[12,19,22,17];this.guitar(root+motif[[2,7,10,14].indexOf(k)<0?0:[2,7,10,14].indexOf(k)],t,.48,.12+ener*.035,{pan:k<8?-.2:.2});}
      }
      this.beat++;this.nextBeat+=step;
    }
  }
  update(state,dt,atTime=this.ctx?.currentTime||0){
    if(!this.ctx||!this.ready||this.paused)return;const p=state.player,t=atTime,s=Math.hypot(p.vx,p.vy);this.energy+=((clamp(s/23,0,1)) -this.energy)*Math.min(1,dt*2.5);
    const force=Math.min(1,Math.abs(p.normalForce||0)/70);this.rollGain.gain.setTargetAtTime(p.grounded?Math.min(.15,s*.0045+force*.015):0,t,.035);this.rollFilter.frequency.setTargetAtTime(220+s*32,t,.05);this.roll.playbackRate.setTargetAtTime(.8+s*.023,t,.04);this.windGain.gain.setTargetAtTime(p.grounded?.004:Math.min(.075,s*.003),t,.09);this.musicFilter.frequency.setTargetAtTime(2400+this.energy*2400,t,.2);
  }
  onEvents(events,atTime=this.ctx?.currentTime||0){if(!this.ctx||!this.ready||this.paused)return;const t=atTime;
    if(!this.completed&&events.some(e=>['flip','launch','catch','impact','latch','recover'].includes(e.type))){const decisive=events.some(e=>e.type==='latch'||e.type==='impact'),duck=this.musicDuck.gain;duck.cancelScheduledValues(t);duck.setTargetAtTime(decisive?.24:.34,t,.005);duck.setTargetAtTime(1,t+(decisive?.16:.1),.085);}
    for(const e of events){
    if(e.type==='flip'){this.noiseHit(t,.052,.10,2800,.8,this.fx,true);this.noiseHit(t,.075,.10,850,.6);this.tone(210,t,.055,.022,'triangle',94);}
    else if(e.type==='launch'){this.noiseHit(t,.15,.043,1800,.5,this.fx,true);this.noiseHit(t,.14,.065,500,.4);}
    else if(e.type==='catch'&&t-this.lastCatch>.055){const v=clamp(Math.abs(e.value||6)/24,.2,1);this.noiseHit(t,.042,.045+.055*v,2600,.75,this.fx,true);this.noiseHit(t,.085,.045+.09*v,580,.65);this.tone(135,t,.085,.035+.085*v,'sine',59);this.lastCatch=t;}
    else if(e.type==='impact'){this.noiseHit(t,.045,.085,1150,.7,this.fx,true);this.noiseHit(t,.15,.18,420,.55);this.tone(76,t,.18,.16,'sine',31);}
    else if(e.type==='latch'){this.noiseHit(t,.036,.08,2000,.8,this.fx,true);this.noiseHit(t,.18,.22,320,.65);this.noiseHit(t+.055,.065,.1,650,.8);this.tone(88,t,.20,.11,'triangle',41);}
    else if(e.type==='hinge'){this.noiseHit(t,.09,.035,280,.7);}
    else if(e.type==='checkpoint'){this.noiseHit(t,.18,.07,170,.55);this.noiseHit(t+.045,.1,.035,450,.5);}
    else if(e.type==='recover'){this.noiseHit(t,.2,.045,880,.45,this.fx,true);this.noiseHit(t,.14,.065,250,.5);}
    else if(e.type==='complete'){
      this.resultGate.gain.cancelScheduledValues(t);this.resultGate.gain.setTargetAtTime(1,t,.006);
      // Unpitched release, then two seated closures: the room settles because
      // the player opened it. Broad, low-Q noise only; no pitched reward voice.
      this.noiseHit(t,.46,.15,900,.4,this.result);
      this.noiseHit(t+.035,.22,.40,250,.45,this.result);
      this.noiseHit(t+.035,.045,.055,1150,.4,this.result,true);
      this.noiseHit(t+.245,.22,.28,400,.4,this.result);
      this.noiseHit(t+.245,.075,.045,950,.4,this.result,true);
      this.noiseHit(t+.38,.43,.12,600,.4,this.result);
    }
  }}
  getMetrics(){return{state:this.ctx?.state||'not-started',voices:this.voices,peakVoices:this.peakVoices,muted:this.muted,completed:this.completed,music:'local-adaptive-score',energy:Number(this.energy.toFixed(3))};}
  dispose(){clearInterval(this.timer);this.roll?.stop();this.wind?.stop();if(!this.offline&&this.ctx?.state!=='closed')this.ctx?.close();this.ready=false;}
}
