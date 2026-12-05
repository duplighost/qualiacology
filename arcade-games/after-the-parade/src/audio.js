// Original procedural score and material sounds. No external samples.
export class ParadeAudio {
  constructor(settings={}) { this.volume=settings.volume??.55; this.muted=!!settings.muted; this.paused=true; this.ctx=null; this.beat=0; this.nextBeat=0; }
  async unlock() {
    if(!this.ctx) {
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      this.ctx=new AC();const c=this.ctx;
      this.master=c.createGain();this.master.gain.value=0;
      const limiter=c.createDynamicsCompressor();limiter.threshold.value=-16;limiter.knee.value=20;limiter.ratio.value=5;limiter.attack.value=.004;limiter.release.value=.16;
      this.master.connect(limiter);limiter.connect(c.destination);
      this.noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate);const n=new Float32Array(this.noise.length);let last=0;
      for(let i=0;i<n.length;i++){last=(last+.045*(Math.random()*2-1))/.997;n[i]=Math.max(-1,Math.min(1,last))*.6;if(Math.abs(last)>1)last*=.5;}
      this.noise.copyToChannel(n,0);
      this.roll=this.noiseLayer(380,.7);this.wind=this.noiseLayer(1400,.35);this.nextBeat=c.currentTime+.1;
    }
    if(this.ctx.state!=='running')await this.ctx.resume();this.applyVolume();
  }
  noiseLayer(freq,q){const c=this.ctx,source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();source.buffer=this.noise;source.loop=true;filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=q;gain.gain.value=0;source.connect(filter);filter.connect(gain);gain.connect(this.master);source.start();return{source,filter,gain};}
  applyVolume(){if(this.ctx)this.master.gain.setTargetAtTime(this.muted||this.paused?0:this.volume*.62,this.ctx.currentTime,.06);}
  setVolume(v){this.volume=v;this.applyVolume();}
  setMuted(v){this.muted=v;this.applyVolume();}
  setPaused(v){this.paused=v;this.applyVolume();if(this.ctx)this.nextBeat=this.ctx.currentTime+.07;}
  pluck(freq,when,length=.33,gain=.12){const c=this.ctx;if(!c)return;const o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='triangle';o.frequency.setValueAtTime(freq,when);f.type='lowpass';f.frequency.setValueAtTime(1100,when);f.frequency.exponentialRampToValueAtTime(220,when+length);g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(gain,when+.012);g.gain.exponentialRampToValueAtTime(.0001,when+length);o.connect(f);f.connect(g);g.connect(this.master);o.start(when);o.stop(when+length+.02);}
  drum(when,accent=1){const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(135,when);o.frequency.exponentialRampToValueAtTime(42,when+.13);g.gain.setValueAtTime(.3*accent,when);g.gain.exponentialRampToValueAtTime(.0001,when+.21);o.connect(g);g.connect(this.master);o.start(when);o.stop(when+.22);}
  scrape(when,gain=.12,duration=.09,freq=900){const c=this.ctx;if(!c)return;const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=.55;g.gain.setValueAtTime(gain,when);g.gain.exponentialRampToValueAtTime(.0001,when+duration);s.connect(f);f.connect(g);g.connect(this.master);s.start(when,Math.random()*1.5);s.stop(when+duration+.01);}
  update(state){if(!this.ctx)return;const c=this.ctx,t=c.currentTime,speed=Math.min(1,(state.speed||0)/27),ground=state.grounded;
    this.roll.gain.gain.setTargetAtTime(this.paused?0:(ground?.12*speed:.008),t,.09);this.roll.filter.frequency.setTargetAtTime(150+speed*650,t,.1);
    this.wind.gain.gain.setTargetAtTime(this.paused?0:(.014+speed*.055)*(ground?.6:1.5),t,.12);this.wind.filter.frequency.setTargetAtTime(700+(state.flap||0)*900,t,.12);
    if(this.paused){this.nextBeat=t+.1;return;}if(this.nextBeat<t-.3)this.nextBeat=t+.04;
    const tempo=104+speed*14, step=60/tempo/2, roots=[73.416,65.406,58.27,87.307];
    while(this.nextBeat<t+.12){const b=this.beat%32,bar=Math.floor(b/8),n=this.nextBeat,root=roots[bar];
      if(b%4===0)this.drum(n,b%8===0?.9:.65);
      if(b%4===2)this.scrape(n,.13,.1,1250);
      if(b%2===1)this.scrape(n,.025+speed*.028,.045,1900);
      if(b%2===0)this.pluck(root*(b%8===4?1.5:1),n,.36,.16);
      const melody=[4,3,2,1.5,2,3,2.25,1.5];if(speed>.2&&b%2===1)this.pluck(root*melody[(b+bar)%8],n,.25,.065);
      this.beat++;this.nextBeat+=step;
    }
  }
  event(type,data={}){if(!this.ctx||this.paused)return;const t=this.ctx.currentTime;
    if(type==='impact'||type==='land'){const impact=Math.max(0,Math.min(1,data.strength??data.impact??.45));this.drum(t,.2+impact*.85);this.scrape(t,.045+impact*.24,.08+impact*.18,280+impact*600);}
    if(type==='board'){[146.83,174.61,220].forEach((f,i)=>this.pluck(f,t+i*.07,.45,.12));this.scrape(t,.08,.09,1500);}
    if(type==='checkpoint'){this.pluck(110,t,.22,.09);this.pluck(146.83,t+.09,.27,.09);}
    if(type==='launch')this.scrape(t,.15,.28,650);
    if(type==='finish'){[73.416,146.83,174.61,220,293.66].forEach((f,i)=>this.pluck(f,t+i*.1,.7,.14));this.drum(t+.15,.65);}
  }
}
