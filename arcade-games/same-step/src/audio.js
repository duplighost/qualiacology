// SAME STEP — original adaptive score and physical cues.
// All sources are synthesised locally. No samples, requests, autoplay, bells,
// metallic pings, or external generation services are involved.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
const hz=n=>440*Math.pow(2,(n-69)/12);
const chords=[[38,45,53],[34,46,53],[36,43,52],[33,45,52]];
const melody=[62,65,64,60,57,60,62,57];

export class AudioSystem{
  constructor(){
    this.ctx=null;this.volumes={master:.8,music:.65,sfx:.85};this.muted=false;this.paused=false;this.disposed=false;
    this.level=0;this.intensity=0;this.targetIntensity=0;this.health=1;this.mode='playing';this.released=0;
    this.voices=new Set();this.continuous=[];this.nodes=[];this.maxVoices=40;
    this.stepIndex=0;this.nextStep=0;this.lastChord=-1;this.randomState=0x6a12f9;this.duckUntil=0;this.lastEvents=new Map();
  }

  random(){let t=this.randomState+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;}

  async unlock(){
    if(this.disposed)return false;
    const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!AC)return false;
    try{
      const wasRunning=this.ctx?.state==='running';
      if(!this.ctx){this.ctx=new AC({latencyHint:'interactive'});this.build();}
      if(this.ctx.state!=='running')await this.ctx.resume();
      if(!wasRunning)this.nextStep=this.ctx.currentTime+.1;
      this.applyVolumes();return this.ctx.state==='running';
    }catch{return false;}
  }

  build(){
    const c=this.ctx;
    this.master=c.createGain();this.musicBus=c.createGain();this.effectsBus=c.createGain();this.padBus=c.createGain();
    // Gentle broad shaping gives contact and bowed harmonics room above the body.
    const body=c.createBiquadFilter();body.type='lowshelf';body.frequency.value=140;body.gain.value=-2;
    const presence=c.createBiquadFilter();presence.type='peaking';presence.frequency.value=1100;presence.Q.value=.6;presence.gain.value=2.6;
    const limit=c.createDynamicsCompressor();limit.threshold.value=-9;limit.knee.value=14;limit.ratio.value=5;limit.attack.value=.003;limit.release.value=.18;
    this.musicBus.connect(this.master);this.effectsBus.connect(this.master);this.master.connect(body);body.connect(presence);presence.connect(limit);limit.connect(c.destination);this.padBus.connect(this.musicBus);
    this.master.gain.value=0;this.musicBus.gain.value=0;this.effectsBus.gain.value=0;this.padBus.gain.value=.035;
    this.nodes.push(this.master,this.musicBus,this.effectsBus,this.padBus,body,presence,limit);
    // Return each room through its own category bus. Shared master returns would
    // bypass the music/effects sliders and leave sound running while paused.
    const roomImpulse=this.impulse(1.45);
    const createRoom=target=>{
      const reverb=c.createConvolver();reverb.buffer=roomImpulse;
      const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=2500;
      const gain=c.createGain();gain.gain.value=.19;
      reverb.connect(filter);filter.connect(gain);gain.connect(target);
      this.nodes.push(reverb,filter,gain);return reverb;
    };
    this.musicRoom=createRoom(this.musicBus);this.effectsRoom=createRoom(this.effectsBus);
    this.noiseBuffer=this.noise(2.3);
    this.stringWave=this.wave();this.pads=[];
    for(let i=0;i<3;i++){
      const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=740+i*150;filter.Q.value=.65;
      const gain=c.createGain();gain.gain.value=i===0?.42:.24;
      filter.connect(gain);gain.connect(this.padBus);
      const oscillators=[];
      for(const detune of [-4.5,4.5]){
        const o=c.createOscillator();o.setPeriodicWave(this.stringWave);o.frequency.value=hz(chords[0][i]);o.detune.value=detune;o.connect(filter);o.start();oscillators.push(o);this.continuous.push(o);
      }
      this.nodes.push(filter,gain);this.pads.push({oscillators,filter,gain});
    }
    const air=c.createBufferSource();air.buffer=this.noiseBuffer;air.loop=true;
    const airFilter=c.createBiquadFilter();airFilter.type='lowpass';airFilter.frequency.value=260;airFilter.Q.value=.5;
    this.airGain=c.createGain();this.airGain.gain.value=.008;
    air.connect(airFilter);airFilter.connect(this.airGain);this.airGain.connect(this.musicBus);air.start();
    this.continuous.push(air);this.nodes.push(airFilter,this.airGain);
    const send=c.createGain();send.gain.value=.25;this.padBus.connect(send);send.connect(this.musicRoom);this.nodes.push(send);
    this.nextStep=c.currentTime+.1;
  }

  noise(seconds){
    const c=this.ctx,buffer=c.createBuffer(1,Math.floor(c.sampleRate*seconds),c.sampleRate),out=buffer.getChannelData(0);
    let b0=0,b1=0,b2=0;
    for(let i=0;i<out.length;i++){
      const w=this.random()*2-1;b0=.99765*b0+w*.099046;b1=.963*b1+w*.296516;b2=.57*b2+w*1.052691;
      out[i]=(b0+b1+b2+w*.1848)*.12;
    }
    return buffer;
  }

  impulse(seconds){
    const c=this.ctx,buffer=c.createBuffer(2,Math.floor(c.sampleRate*seconds),c.sampleRate);
    for(let channel=0;channel<2;channel++){
      const out=buffer.getChannelData(channel);
      let previous=0;
      for(let i=0;i<out.length;i++){
        const t=i/c.sampleRate;previous=previous*.42+(this.random()*2-1)*.58;
        out[i]=t<.019?0:previous*Math.pow(1-i/out.length,3.3)*.33;
      }
      for(const delay of [.031,.061,.097,.143])out[Math.floor(c.sampleRate*(delay+channel*.0017))]+=.08*(1-delay/seconds);
    }
    return buffer;
  }

  wave(){
    const real=new Float32Array(24),imag=new Float32Array(24);
    for(let i=1;i<24;i++)imag[i]=(i%2===0?.68:1)/Math.pow(i,1.26);
    return this.ctx.createPeriodicWave(real,imag,{disableNormalization:false});
  }

  setVolumes(values={}){
    for(const k of ['master','music','sfx'])if(Number.isFinite(values[k]))this.volumes[k]=clamp(values[k]);
    this.applyVolumes();
  }
  setMuted(value){this.muted=!!value;this.applyVolumes();}
  setPaused(value){
    this.paused=!!value;if(this.ctx&&!this.paused)this.nextStep=this.ctx.currentTime+.1;this.applyVolumes();
  }
  setScene(levelIndex=0){
    this.level=Math.max(0,Math.floor(Number(levelIndex)||0));this.stepIndex=0;this.lastChord=-1;
    if(this.ctx)this.nextStep=this.ctx.currentTime+.12;
    this.lastEvents.clear();
  }
  applyVolumes(){
    if(!this.ctx||!this.master)return;
    const now=this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted?0:this.volumes.master*3.9,now,.035);
    this.musicBus.gain.setTargetAtTime(this.paused?0:this.volumes.music*.44,now,.07);
    this.effectsBus.gain.setTargetAtTime(this.paused?0:this.volumes.sfx*.72,now,.025);
  }

  voice(source,gain,nodes,end,start=this.ctx.currentTime){
    if(this.voices.size>=this.maxVoices){
      const first=this.voices.values().next().value;
      if(first){
        try{
          const now=this.ctx.currentTime,param=first.gain.gain;
          if(first.start>now){
            // A queued voice has not reached its zero-valued attack yet.
            // Cancelling that event alone would expose GainNode's default 1.
            param.cancelScheduledValues(now);param.setValueAtTime(0,now);first.source.stop(now);
          }else{
            if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(now);
            else{const held=param.value;param.cancelScheduledValues(now);param.setValueAtTime(held,now);}
            param.setTargetAtTime(.00001,now,.008);first.source.stop(now+.035);
          }
        }catch{}
        this.voices.delete(first);
      }
    }
    const voice={source,gain,nodes,start};this.voices.add(voice);
    source.onended=()=>{for(const n of nodes)try{n.disconnect();}catch{}try{source.disconnect();}catch{}this.voices.delete(voice);};
    source.stop(end+.035);return voice;
  }

  route(gain,{bus='sfx',pan=0,room=0}={}){
    const target=bus==='music'?this.musicBus:this.effectsBus,nodes=[];
    if(this.ctx.createStereoPanner){const p=this.ctx.createStereoPanner();p.pan.value=clamp(pan,-.8,.8);gain.connect(p);p.connect(target);nodes.push(p);}else gain.connect(target);
    if(room>0){const send=this.ctx.createGain();send.gain.value=room;gain.connect(send);send.connect(bus==='music'?this.musicRoom:this.effectsRoom);nodes.push(send);}
    return nodes;
  }

  drum(at,freq=100,amp=.18,length=.19,options={}){
    const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type='sine';
    o.frequency.setValueAtTime(freq*1.4,at);o.frequency.exponentialRampToValueAtTime(Math.max(25,freq*.7),at+length*.72);
    g.gain.setValueAtTime(.00001,at);g.gain.exponentialRampToValueAtTime(Math.max(.00002,amp),at+.004);g.gain.exponentialRampToValueAtTime(.00001,at+length);
    o.connect(g);const extra=this.route(g,options);o.start(at);this.voice(o,g,[g,...extra],at+length,at);
  }

  friction(at,{length=.15,amp=.08,frequency=800,endFrequency=null,pan=0,bus='sfx',room=.05,attack=.005,q=.7}={}){
    const c=this.ctx,s=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain();
    s.buffer=this.noiseBuffer;filter.type='bandpass';filter.frequency.setValueAtTime(frequency,at);filter.Q.value=q;
    if(endFrequency)filter.frequency.exponentialRampToValueAtTime(endFrequency,at+length);
    g.gain.setValueAtTime(.00001,at);g.gain.exponentialRampToValueAtTime(Math.max(.00002,amp),at+Math.min(length*.3,attack));g.gain.exponentialRampToValueAtTime(.00001,at+length);
    s.connect(filter);filter.connect(g);const extra=this.route(g,{pan,bus,room});s.start(at,this.random()*.8);this.voice(s,g,[filter,g,...extra],at+length,at);
  }

  wood(at,amp=.11,pan=0,bus='sfx'){
    // Dry struck wood: broadband contact plus two muted low body resonances.
    this.friction(at,{length:.07,amp:amp*.8,frequency:520,q:1.15,pan,bus,room:.05});
    this.drum(at,178,amp*.46,.075,{pan,bus});
  }

  bow(at,note,amp=.08,length=.7,{pan=0,bus='sfx',room=.2,attack=.09}={}){
    const c=this.ctx,o=c.createOscillator(),filter=c.createBiquadFilter(),g=c.createGain();
    o.setPeriodicWave(this.stringWave);o.frequency.value=hz(note);o.detune.value=(this.random()-.5)*5;
    filter.type='lowpass';filter.frequency.value=Math.min(2400,hz(note)*6.2);filter.Q.value=.65;
    const sustain=Math.max(at+attack+.04,at+length*.56);
    g.gain.setValueAtTime(.00001,at);g.gain.linearRampToValueAtTime(amp,at+Math.min(attack,length*.3));g.gain.setTargetAtTime(amp*.66,at+attack,.12);g.gain.setTargetAtTime(.00001,sustain,Math.max(.04,(at+length-sustain)/5));
    o.connect(filter);filter.connect(g);const extra=this.route(g,{pan,bus,room});o.start(at);this.voice(o,g,[filter,g,...extra],at+length,at);
  }

  handle(event={}){
    if(!this.ctx||this.ctx.state!=='running'||this.disposed||this.paused||this.muted)return;
    const type=event.type||'',at=this.ctx.currentTime+.003,pan=clamp((Number(event.x)||0)/19,-.65,.65);
    // Bounded sonic density. Separate actual outcomes still remain visible.
    const gap={hit:.035,crosshit:.065,lock:.04,echo:.035,hurt:.08,release:.10,footstep:.055}[type]||0;
    const last=this.lastEvents.get(type)??-10;if(at-last<gap)return;this.lastEvents.set(type,at);
    switch(type){
      case 'jab':
        this.friction(at,{length:.12,amp:.105,frequency:950,endFrequency:520,pan,room:.025});break;
      case 'sweep':
        this.friction(at,{length:.24,amp:.13,frequency:760,endFrequency:330,attack:.035,pan,room:.05});break;
      case 'dash':
        this.friction(at,{length:.19,amp:.09,frequency:640,endFrequency:1100,attack:.012,pan,room:.03});break;
      case 'footstep':case 'step':
        this.friction(at,{length:.075,amp:.045,frequency:1300,endFrequency:650,pan,room:.03});this.drum(at,125,.038,.085,{pan});break;
      case 'lock':
        this.wood(at,.12,pan);this.wood(at+.065,.075,pan);break;
      case 'echo':
        this.friction(at,{length:event.kind==='sweep'?.29:.18,amp:.17,frequency:event.kind==='sweep'?650:1000,endFrequency:280,pan,room:.08});
        this.drum(at,78,.13,.17,{pan,room:.05});break;
      case 'hit':
        this.drum(at,96,.21,.17,{pan,room:.06});this.friction(at,{length:.075,amp:.15,frequency:1350,pan,room:.035});break;
      case 'crosshit':
        this.drum(at,72,.29,.29,{pan,room:.10});this.drum(at+.028,133,.13,.17,{pan});
        this.friction(at,{length:.15,amp:.22,frequency:960,endFrequency:390,pan,room:.12});
        this.bow(at+.02,50,.072,.48,{pan,room:.25,attack:.04});break;
      case 'perfect':
        this.friction(at,{length:.21,amp:.12,frequency:350,endFrequency:780,attack:.035,pan,room:.13});
        this.bow(at,57,.085,.43,{pan,room:.18,attack:.025});this.bow(at+.065,62,.053,.48,{pan,room:.18,attack:.04});break;
      case 'hurt':
        this.drum(at,57,.24,.28,{pan,room:.03});this.friction(at,{length:.15,amp:.13,frequency:220,pan});this.duckUntil=at+.26;break;
      case 'release':
        this.bow(at,53,.085,1.15,{pan,room:.28,attack:.12});this.bow(at+.14,57,.06,1.0,{pan,room:.28});
        this.friction(at,{length:.36,amp:.05,frequency:600,endFrequency:200,pan,attack:.08});break;
      case 'defeat':
        this.drum(at,65,.19,.3,{pan,room:.12});this.friction(at,{length:.28,amp:.085,frequency:350,pan});break;
      case 'support':
        this.wood(at,.11,pan);this.wood(at+.09,.085,-pan);this.bow(at+.07,45,.055,.55,{pan,room:.22});break;
      case 'phase':
        this.drum(at,59,.21,.7,{room:.17});this.bow(at+.08,46,.07,1.1,{room:.3});break;
      case 'wave':
        for(let i=0;i<3;i++)this.wood(at+i*.11,.065+i*.01,0);break;
      case 'clear':
        [50,53,57].forEach((n,i)=>this.bow(at+i*.21,n,.075,1.5,{pan:(i-1)*.2,room:.3,attack:.15}));break;
      case 'victory':
        [50,57,62,65].forEach((n,i)=>this.bow(at+i*.28,n,.075,2.4,{pan:(i-1.5)*.18,room:.35,attack:.25}));break;
      case 'death':
        this.drum(at,49,.18,.8,{room:.12});this.friction(at,{length:.7,amp:.10,frequency:260,endFrequency:75,attack:.04});this.duckUntil=at+2;break;
    }
  }

  musicStep(at,index){
    const bar=Math.floor(index/8),beat=index%8,int=this.intensity;
    const chordIndex=(Math.floor(bar/2)+Math.floor(this.level/3))%chords.length;
    if(chordIndex!==this.lastChord){
      this.lastChord=chordIndex;
      this.pads.forEach((p,i)=>p.oscillators.forEach(o=>o.frequency.setTargetAtTime(hz(chords[chordIndex][i]),at,.045)));
    }
    if(this.mode==='dead'||this.mode==='victory')return;
    if(beat===0){
      this.drum(at,64,.07+.065*int,.25,{bus:'music',room:.07});
      if(bar%2===0)this.bow(at,melody[(Math.floor(bar/2)+this.level)%melody.length],.023+.011*int,2.6,{bus:'music',room:.27,attack:.37,pan:bar%4===0?-.22:.22});
    }
    if(int>.16&&beat===4)this.drum(at,82,.05+.04*int,.18,{bus:'music',room:.04});
    if(int>.34&&(beat===2||beat===6))this.wood(at,.035+.035*int,beat===2?-.2:.2,'music');
    if(int>.61&&(beat===3||beat===7))this.friction(at,{length:.075,amp:.026,frequency:1100,pan:beat===3?-.3:.3,bus:'music',room:.04});
    if(this.released>0&&bar%4===3&&beat===5)this.wood(at,.042,Math.sin(bar)*.25,'music');
  }

  update(dt=1/60,state={}){
    if(this.disposed)return;
    this.targetIntensity=clamp(state.intensity??this.targetIntensity);this.health=clamp(state.health??this.health);this.mode=state.mode||this.mode;this.released=Math.max(0,Number(state.released)||0);
    const amount=1-Math.exp(-clamp(dt,0,.1)*2.4);this.intensity+=(this.targetIntensity-this.intensity)*amount;
    if(!this.ctx||this.ctx.state!=='running'||this.paused)return;
    const now=this.ctx.currentTime;
    const quiet=this.mode==='dead'?.13:this.mode==='victory'?.7:1;
    const duck=now<this.duckUntil?.35:1;
    this.padBus.gain.setTargetAtTime((.028+.025*this.intensity)*quiet*duck,now,.18);
    this.airGain.gain.setTargetAtTime(.005+.006*(1-this.intensity),now,.3);
    this.pads.forEach((p,i)=>p.filter.frequency.setTargetAtTime(630+i*190+this.intensity*430,now,.35));
    if(this.muted)return;
    const bpm=80+Math.min(this.level,9)*1.65,step=30/bpm;
    if(this.nextStep<now-.25)this.nextStep=now+.035;
    let scheduled=0;
    while(this.nextStep<now+.11&&scheduled<3){this.musicStep(this.nextStep,this.stepIndex++);this.nextStep+=step;scheduled++;}
  }

  dispose(){
    if(this.disposed)return;this.disposed=true;
    for(const voice of this.voices){try{voice.source.stop();}catch{}for(const n of voice.nodes)try{n.disconnect();}catch{}}
    this.voices.clear();for(const source of this.continuous){try{source.stop();source.disconnect();}catch{}}
    for(const n of this.nodes)try{n.disconnect();}catch{}
    this.continuous=[];this.nodes=[];if(this.ctx){const c=this.ctx;this.ctx=null;try{const promise=c.close();promise?.catch(()=>{});}catch{}}
  }
}
