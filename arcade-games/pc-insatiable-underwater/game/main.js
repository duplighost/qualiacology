(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const W=1440,H=810,dt=1/120;
  const canvas=$("water"),c=canvas.getContext("2d",{alpha:false});
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const read=(key,d)=>{try{return JSON.parse(localStorage.getItem(key))??d;}catch{return d;}};
  const write=(key,data)=>{try{localStorage.setItem(key,JSON.stringify(data));}catch{}};
  const saveKey="insatiable.crossing.v1", optionsKey="insatiable.options.v1";
  const storedOptions=read(optionsKey,null);
  const opts={volume:Number.isFinite(storedOptions?.volume)?clamp(storedOptions.volume,0,1):.75,
    reduced:typeof storedOptions?.reduced==="boolean"?storedOptions.reduced:matchMedia("(prefers-reduced-motion: reduce)").matches};
  let s=TideSim.create(read(saveKey,null)),opened=s.time>1,paused=false,ending=false,linger=!!s.exploring;
  let camera=clamp(s.x-W*.43,0,s.length-W),prev=0,carry=0,pulse=false,saveAge=0;
  let pulseIntent=null,pulseDeadline=0,presentedIntent=null,presentationId=0;
  let stamp=0,noticeUntil=0,noticeText="",startAt=s.x,openingTravel=0;
  const keys=new Set(),frames=[],recentEvents=[];
  let padUsed=false,oldPad={},previousFocus=null;
  let dirtyHud="",bellyStamp="",frameNo=0,shellHint=0,placeStamp=-1;
  const placeNames=["Flooded Nave","The Ossuary","The Red Choir"];
  const zone=()=>s.x<2710?0:s.x<5510?1:2;
  const schoolNames=["amber","sea-glass","sage","violet","coral","ice-blue"];
  const keycap=(key,act)=>"<kbd>"+key+"</kbd> "+act;
  function queuePulse(){
    // One immutable command, based on the frame the player last saw.
    pulseIntent=Object.freeze({...presentedIntent||TideSim.intent(s)});
    pulse=true;pulseDeadline=performance.now()+120;
  }
  function cancelPulse(){
    pulse=false;pulseIntent=null;pulseDeadline=0;TideSim.cancelPending(s);
  }
  const activeDialog=()=>ending?$("ending"):paused?$("pause"):null;
  const dialogControls=root=>[...root.querySelectorAll("button,input")].filter(el=>!el.disabled&&el.getClientRects().length);
  function modalState(){
    $("top").inert=paused||ending;
    $("pause").inert=!paused;$("ending").inert=!ending;
  }
  function save(){write(saveKey,TideSim.save(s));}
  function options(){TideSound.volume(opts.volume);$("volume").value=Math.round(opts.volume*100);$("motion").setAttribute("aria-pressed",String(opts.reduced));}
  function announce(str,duration=2.7){
    noticeText=str;noticeUntil=s.time+duration;$("notice").textContent=str;$("notice").classList.add("show");
  }
  function unlock(){
    if(!opened){opened=true;startAt=s.x;}
    TideSound.start();
  }
  function resize(){
    const dpr=Math.min(devicePixelRatio||1,1.6);
    const width=clamp(Math.round(canvas.clientWidth*dpr),640,2200);
    canvas.width=width;canvas.height=Math.round(width*H/W);
  }
  function getPad(){
    let pads=[];try{pads=navigator.getGamepads?.()||[];}catch{}
    for(const pad of pads)if(pad&&pad.connected)return pad;return null;
  }
  function padMenu(dir){
    const root=activeDialog(),list=root?dialogControls(root):[];
    if(!list.length)return;
    const at=list.indexOf(document.activeElement);
    list[(at+dir+list.length)%list.length].focus();
  }
  function input(){
    const pad=getPad(), axis=v=>Math.abs(v||0)<.14?0:Math.sign(v)*(Math.abs(v)-.14)/.86;
    const p={a:!!pad?.buttons[0]?.pressed,b:!!pad?.buttons[1]?.pressed,x:!!pad?.buttons[2]?.pressed,
      menu:!!pad?.buttons[9]?.pressed,up:!!pad?.buttons[12]?.pressed,down:!!pad?.buttons[13]?.pressed,
      left:!!pad?.buttons[14]?.pressed,right:!!pad?.buttons[15]?.pressed};
    const px=axis(pad?.axes[0]),py=axis(pad?.axes[1]);
    if(pad&&(px||py||Object.values(p).some(Boolean))){padUsed=true;unlock();}
    if(p.menu&&!oldPad.menu&&!ending)setPause(!paused);
    if(paused||ending){
      const range=document.activeElement;
      const right=p.right&&!oldPad.right,left=p.left&&!oldPad.left;
      if(range?.tagName==="INPUT"&&range.type==="range"&&(right||left)){
        const increment=Number(range.step)||1;
        range.value=String(clamp(Number(range.value)+(right?1:-1)*increment*5,Number(range.min),Number(range.max)));
        range.dispatchEvent(new Event("input",{bubbles:true}));
      }else{if(right)padMenu(1);if(left)padMenu(-1);}
      if(p.down&&!oldPad.down)padMenu(1);
      if(p.up&&!oldPad.up)padMenu(-1);
      if(p.b&&!oldPad.b&&paused)setPause(false);
      if(p.a&&!oldPad.a)document.activeElement?.click?.();
      oldPad=p;return {x:0,y:0,feed:false};
    }
    if(p.a&&!oldPad.a)queuePulse();oldPad=p;
    return {
      x:clamp(px+Number(keys.has("KeyD")||keys.has("ArrowRight")||p.right)-Number(keys.has("KeyA")||keys.has("ArrowLeft")||p.left),-1,1),
      y:clamp(py+Number(keys.has("KeyS")||keys.has("ArrowDown")||p.down)-Number(keys.has("KeyW")||keys.has("ArrowUp")||p.up),-1,1),
      feed:keys.has("KeyE")||keys.has("ShiftLeft")||keys.has("ShiftRight")||p.x
    };
  }
  function chart(){
    const map=$("chart"),g=map.getContext("2d"),width=map.width,height=map.height;
    const xx=x=>22+x/s.length*(width-44),yy=y=>15+y/H*(height-27);
    g.clearRect(0,0,width,height);
    g.strokeStyle="#566c65";g.lineWidth=1;
    for(let i=0;i<4;i++){
      const y=12+i*32;g.beginPath();g.moveTo(10,y);g.lineTo(width-10,y);g.stroke();
    }
    for(const [i,p] of [2670,5460].entries()){g.fillStyle="#bdac83";g.font="11px Georgia";g.fillText(["II","III"][i],xx(p)+4,12);g.strokeRect(xx(p),14,0,height-27);}
    for(const f of s.schools){
      g.strokeStyle=f.status==="wild"?f.color:"#70847e";g.lineWidth=1.5;
      g.beginPath();g.moveTo(xx(f.x),yy(f.y)-5);g.lineTo(xx(f.x)+5,yy(f.y));g.lineTo(xx(f.x),yy(f.y)+5);g.lineTo(xx(f.x)-5,yy(f.y));g.closePath();g.stroke();
    }
    for(const n of s.nests){g.strokeStyle=n.voice===null?"#a19f85":n.color;g.lineWidth=n.voice===null?1:2;
      g.beginPath();g.arc(xx(n.x),yy(n.y),5,0,Math.PI);g.stroke();}
    g.fillStyle="#fff1c6";g.beginPath();g.arc(xx(s.x),yy(s.y),4.2,0,Math.PI*2);g.fill();
    if(s.child){g.fillStyle="#a1d7cc";g.beginPath();g.arc(xx(s.child.x)+3,yy(s.child.y)+2,2.2,0,Math.PI*2);g.fill();}
  }
  function setPause(value){
    if(ending)return;
    paused=value;keys.clear();cancelPulse();carry=0;prev=0;
    $("pause").classList.toggle("hidden",!value);$("restart-confirm").classList.add("hidden");
    modalState();
    if(value){
      previousFocus=document.activeElement;save();chart();
      $("logline").textContent=s.phase==="out"?"Follow the call to the far cradle.":s.phase==="home"?"Bring the young ray back to the first shell.":"Both rays have come home.";
      $("resume").focus();
    }else{document.activeElement?.blur?.();canvas.focus({preventScroll:true});unlock();}
    TideSound.pause(value);
  }
  function showEnd(){
    if(ending||linger)return;
    ending=true;keys.clear();cancelPulse();
    $("ending").classList.remove("hidden");
    modalState();
    const result=s.completion||{},metrics=result.metrics||s.metrics;
    const states=result.status||s.schools.map(f=>f.status),cargo=result.cargo||s.cargo;
    const n=metrics.planted,b=metrics.spent;
    $("end-line").textContent=n===6?"All six voices sing from new homes.":n>0?"In the dark behind you, the gardens you planted are still singing.":b===6?"Six schools have fallen quiet. The small one sings beside you.":cargo.length?"The small one listens to the voices under your skin.":"From the far water, the schools sing back.";
    $("end-count").textContent=states.filter(status=>status==="wild").length+" wild   ·   "+cargo.length+" carried   ·   "+n+" planted   ·   "+b+" spent";
    $("end-voices").replaceChildren(...s.schools.map(f=>{
      const status=states[f.id],i=document.createElement("i");i.style.setProperty("--voice",f.color);i.title=schoolNames[f.id]+" · "+status;
      if(status==="spent"){i.style.background="transparent";i.style.boxShadow="none";}return i;
    }));$("linger").focus();save();
  }
  function restart(){
    s=TideSim.create();camera=0;opened=false;openingTravel=0;startAt=s.x;linger=false;ending=false;paused=false;
    $("ending").classList.add("hidden");$("pause").classList.add("hidden");$("restart-confirm").classList.add("hidden");$("opening").classList.remove("gone");
    $("notice").classList.remove("show");noticeText="";noticeUntil=0;keys.clear();cancelPulse();dirtyHud="";bellyStamp="";recentEvents.length=0;shellHint=0;
    modalState();presentedIntent=null;
    TideSound.pause(false);TideSound.start();carry=0;prev=0;save();document.activeElement?.blur?.();
  }
  function eventMessage(e){
    if(e.type==="wake")announce("An answer.  Take the little one home.",4.1);
    if(e.type==="plant"){shellHint=s.time+4.5;announce("A voice takes root.",1.7);}
    if(e.type==="take"&&s.metrics.taken===1)announce("Its song is under your skin.",2.1);
    if(e.type==="cut"&&s.metrics.pressureCuts===1)announce("The pressure breaks.",1.4);
    if(e.type==="action-declined")announce("The voice is still with you.  Return to the open mouth.",1.8);
    if(e.type==="learn"&&s.learnedVoices?.length===1)announce("The little one remembers that song.",2.4);
    if(e.type==="finish")showEnd();
  }
  function hud(){
    const z=zone(),k=padUsed?["Stick","X","A"]:["W A S D","E","Space"];
    if(placeStamp!==z){$("place").textContent=placeNames[z];$("chamber").textContent=["I","II","III"][z];placeStamp=z;}
    const pct=100*s.x/s.length;$("linefill").style.width=pct+"%";$("position").style.left=pct+"%";
    if(noticeText&&s.time>=noticeUntil){noticeText="";$("notice").classList.remove("show");}
    if(s.cargo.join(",")!==bellyStamp){bellyStamp=s.cargo.join(",");$("belly").replaceChildren(...s.cargo.map(id=>{const i=document.createElement("i");i.style.setProperty("--voice",s.schools[id].color);return i;}));}
    const dec=s.phase==="home"?"←  The first shell":s.phase==="ended"?"The first shell":"The far cradle  →";
    let hint="";
    if(!opened||s.metrics.distance<160)hint=keycap(k[0],"Swim");
    else if(s.targetNest>=0)hint=keycap(k[2],"Give the "+schoolNames[s.cargo[0]]+" voice");
    else if(s.feedTarget>=0)hint=keycap(k[1],"Hold to draw");
    else if(shellHint>s.time)hint="Follow the current · steer away to leave it";
    else if(s.riding)hint="Carve the current · release to brake";
    else if(s.cargo.length)hint=keycap(k[2],"Spend a voice")+"&ensp; · &ensp;Give at an open mouth";
    else if(s.metrics.strokes<2&&s.metrics.distance<2200)hint=keycap(k[2],"Stroke");
    else if(s.phase==="ended")hint=keycap(padUsed?"Menu":"Esc","Chart");
    if(dirtyHud!==hint+"|"+dec){$("hint").innerHTML=hint;$("direction").textContent=dec;dirtyHud=hint+"|"+dec;}
  }
  function render(){
    const v={left:camera,width:W,height:H,zone:zone(),reduced:opts.reduced};
    c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    TideStage.background(c,s,v);
    c.save();c.translate(-camera,0);TideStage.world(c,s,v);TideLife.draw(c,s,v);c.restore();
    TideStage.foreground(c,s,v);hud();
    presentedIntent=Object.freeze({...TideSim.intent(s),presentationId:++presentationId});
  }
  function loop(now){
    requestAnimationFrame(loop);
    const elapsed=prev?Math.max(0,(now-prev)/1000):1/60;prev=now;
    if(!document.hidden&&elapsed<.3){frames.push(elapsed*1000);if(frames.length>450)frames.shift();}
    // Simulation time is deliberately capped after a stall. Input age is not.
    if(pulseDeadline&&performance.now()>pulseDeadline)cancelPulse();
    const held=input(),events=[];frameNo++;
    if(!paused&&!ending&&(s.phase!=="ended"||s.exploring)){
      carry+=Math.min(.06,elapsed);
      while(carry+1e-8>=dt){
        TideSim.step(s,{...held,pulse,pulseIntent},dt);pulse=false;pulseIntent=null;carry-=dt;
        events.push(...s.events);
        if(s.phase==="ended"&&!s.exploring){carry=0;break;}
      }
      for(const e of events){
        recentEvents.push({...e,time:s.time});if(recentEvents.length>80)recentEvents.shift();
        eventMessage(e);
      }
      TideStage.events(s,events);
      saveAge+=elapsed;
      if(opened&&(saveAge>1.5||events.some(e=>["take","plant","wake","finish","burst"].includes(e.type)))){save();saveAge=0;}
      openingTravel=Math.max(openingTravel,Math.abs(s.x-startAt),Math.abs(s.y-s.startY));
      if(openingTravel>22||s.feeding||pulse||s.phase!=="out")$("opening").classList.add("gone");
      const look=opts.reduced?0:clamp(s.vx/700,-1,1)*100;
      const dest=clamp(s.x-W*.46+look,0,s.length-W);
      camera+=(dest-camera)*(1-Math.exp(-Math.min(.1,elapsed)*6.1));
    }
    if(!paused)TideSound.update(s,events);
    render();stamp=now;
  }
  addEventListener("keydown",e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const dialog=activeDialog();
    if(dialog&&e.code==="Tab"){
      e.preventDefault();const list=dialogControls(dialog);if(!list.length){dialog.focus();return;}
      const index=list.indexOf(document.activeElement),next=e.shiftKey?(index<=0?list.length-1:index-1):(index+1)%list.length;
      list[next].focus();return;
    }
    const menuKey=e.code==="Escape"||e.code==="KeyP";
    if(menuKey){e.preventDefault();if(!e.repeat&&!ending)setPause(!paused);return;}
    if(paused||ending)return;
    const gameplay=["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyE","Space","ShiftLeft","ShiftRight"];
    if(!gameplay.includes(e.code))return;e.preventDefault();padUsed=false;unlock();keys.add(e.code);
    if(e.code==="Space"&&!e.repeat)queuePulse();
  });
  addEventListener("keyup",e=>keys.delete(e.code));
  function suspend(){keys.clear();cancelPulse();if(opened&&!paused&&!ending&&(s.phase!=="ended"||s.exploring))setPause(true);}
  addEventListener("blur",suspend);document.addEventListener("visibilitychange",()=>{if(document.hidden)suspend();});
  addEventListener("pagehide",()=>{if(opened)save();});
  $("pause-key").onclick=()=>setPause(true);$("resume").onclick=()=>setPause(false);
  $("restart").onclick=()=>{$("restart-confirm").classList.remove("hidden");$("no-reset").focus();};
  $("no-reset").onclick=()=>{$("restart-confirm").classList.add("hidden");$("restart").focus();};
  $("yes-reset").onclick=restart;$("again").onclick=restart;
  $("linger").onclick=()=>{
    TideSim.explore(s);ending=false;linger=true;keys.clear();cancelPulse();carry=0;prev=0;
    $("ending").classList.add("hidden");modalState();canvas.focus({preventScroll:true});
    TideSound.pause(false);unlock();save();
  };
  $("motion").onclick=()=>{opts.reduced=!opts.reduced;options();write(optionsKey,opts);};
  $("volume").oninput=()=>{opts.volume=Number($("volume").value)/100;options();write(optionsKey,opts);};
  addEventListener("resize",resize);
  if(opened)$("opening").classList.add("gone");if(s.phase==="ended"&&!s.exploring)showEnd();
  // Read-only observations used by the normal-input route checks.
  window.TideObservation=()=>({...TideSim.sample(s),ready:TideStage.ready(),camera,paused,ending,opened,stamp,
    presentedIntent:presentedIntent?{...presentedIntent}:null,pendingIntent:s.pendingPulse?{...s.pendingPulse.intent}:null,
    events:recentEvents.slice(),frames:frames.slice()});
  options();resize();hud();modalState();requestAnimationFrame(loop);
})();
