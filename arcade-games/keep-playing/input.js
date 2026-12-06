export function createInput(canvas, callbacks={}) {
  const keys=new Set(); let enabled=false, movePointer=null, brakePointer=null;
  const keyTimes=new Map();const stats={downs:0,ups:0,lastCode:'',lastHoldMs:0,samples:0,activeSamples:0};
  let stickX=0,stickZ=0,baseX=0,baseY=0,lastPadPause=false,lastPadRecover=false;
  const stick=document.querySelector('#stick'),knob=document.querySelector('#stick-knob');
  const brake=document.querySelector('#brake-button');
  const coarsePointer=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;let touchObserved=false;
  const touchLayout=()=>coarsePointer||touchObserved||innerWidth<=700||(innerWidth<1000&&innerHeight<560);
  const syncLayout=()=>document.body.classList.toggle('touch',touchLayout());
  syncLayout();window.addEventListener('resize',syncLayout);
  const moveKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space'];
  function reset(){keys.clear();movePointer=null;brakePointer=null;stickX=stickZ=0;stick.style.display='none';brake.classList.remove('pressed');}
  function keydown(e){
    if((e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)&&!['Escape','F2'].includes(e.code))return;
    if(enabled&&moveKeys.includes(e.code))e.preventDefault();
    if(!e.repeat){
      stats.downs++;stats.lastCode=e.code;keyTimes.set(e.code,performance.now());
      if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();callbacks.pause?.();}
      if(e.code==='KeyM'){callbacks.mute?.();}
      if(e.code==='KeyR'&&enabled){callbacks.recover?.();}
      if(e.code==='F2'){e.preventDefault();callbacks.diagnostics?.();}
    }
    keys.add(e.code);
  }
  function keyup(e){stats.ups++;stats.lastCode=e.code;if(keyTimes.has(e.code)){stats.lastHoldMs=performance.now()-keyTimes.get(e.code);keyTimes.delete(e.code);}keys.delete(e.code);}
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);
  window.addEventListener('blur',reset);
  function down(e){
    if(!enabled||e.button>0)return;
    e.preventDefault();
    if(e.pointerType==='touch'){touchObserved=true;syncLayout();}
    if(e.pointerType==='touch'&&e.clientX>innerWidth*.64){
      if(brakePointer===null){brakePointer=e.pointerId;brake.classList.add('pressed');canvas.setPointerCapture(e.pointerId);}return;
    }
    if(movePointer!==null)return;
    movePointer=e.pointerId;baseX=e.clientX;baseY=e.clientY;stickX=stickZ=0;
    canvas.setPointerCapture(e.pointerId);stick.style.display='block';stick.style.left=baseX+'px';stick.style.top=baseY+'px';knob.style.transform='translate(-50%,-50%)';
  }
  function move(e){if(e.pointerId!==movePointer)return;e.preventDefault();const dx=e.clientX-baseX,dy=e.clientY-baseY,l=Math.hypot(dx,dy),m=Math.min(1,l/46);stickX=l?dx/l*m:0;stickZ=l?dy/l*m:0;knob.style.transform=`translate(calc(-50% + ${stickX*28}px),calc(-50% + ${stickZ*28}px))`;}
  function up(e){if(e.pointerId===movePointer){movePointer=null;stickX=stickZ=0;stick.style.display='none';}if(e.pointerId===brakePointer){brakePointer=null;brake.classList.remove('pressed');}}
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);
  brake.addEventListener('pointerdown',e=>{if(!enabled)return;e.preventDefault();e.stopPropagation();brakePointer=e.pointerId;brake.classList.add('pressed');brake.setPointerCapture(e.pointerId);});
  brake.addEventListener('pointerup',up);brake.addEventListener('pointercancel',up);brake.addEventListener('lostpointercapture',up);
  return {
    get isTouch(){return touchLayout();},
    setEnabled(v){enabled=v;if(!v)reset();},
    reset,
    diagnostics(){return {...stats,lastHoldMs:Math.round(stats.lastHoldMs),held:[...keys]};},
    sample(){
      stats.samples++;
      let x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
      let z=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0);
      let braking=keys.has('Space')||brakePointer!==null;
      if(movePointer!==null){x=stickX;z=stickZ;}
      try {
        const pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean);
        if(pad){let px=pad.axes[0]||0,pz=pad.axes[1]||0;const m=Math.hypot(px,pz);if(m>.14){const f=Math.min(1,(m-.14)/.86)/m;x=px*f;z=pz*f;}braking=braking||!!pad.buttons[0]?.pressed||!!pad.buttons[6]?.pressed||!!pad.buttons[7]?.pressed;const p=!!pad.buttons[9]?.pressed,r=!!pad.buttons[3]?.pressed;if(p&&!lastPadPause)callbacks.pause?.();if(r&&!lastPadRecover)callbacks.recover?.();lastPadPause=p;lastPadRecover=r;}
      } catch {}
      // Menu must still be polled while movement is disabled, so a controller
      // can resume the paused game with the same button that paused it.
      if(!enabled)return {x:0,z:0,brake:false};
      const length=Math.hypot(x,z);if(length>1){x/=length;z/=length;}
      if(length>.01||braking)stats.activeSamples++;
      brake.classList.toggle('pressed',braking);
      return {x,z,brake:braking};
    },
    dispose(){reset();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',reset);window.removeEventListener('resize',syncLayout);}
  };
}
