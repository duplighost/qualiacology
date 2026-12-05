const GAME_KEYS=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyE','KeyR','KeyC','Escape','KeyP']);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function createInput(canvas,{isPlaying,onPause,onResetCamera,onInteraction,onMenuAction,onSchemeChange}={}) {
  const keys=new Set(),edges={loadPressed:false,loadReleased:false,latchPressed:false,recoverPressed:false};
  let active=true,lastLoad=false,touchLoad=false,loadPointer=null,moveX=0,moveY=0,joy=null,look=null,dx=0,dy=0,gamepad=null;
  let padLast={a:false,x:false,b:false,y:false,start:false},cameraReset=false;
  let scheme=(typeof innerWidth==='number'&&innerWidth<850)||(typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches)?'touch':'keyboard';
  let sensitivity=1,invertLook=false,menuDirection=null,menuRepeat=0;
  function useScheme(next){if(next!==scheme){scheme=next;onSchemeChange?.(next);}}
  function setOptions(value={}){sensitivity=clamp(Number(value.sensitivity)||1,.4,1.8);invertLook=!!value.invertLook;}
  const padSuppressed=new Set(),padActionButtons=[0,1,2,3];
  const recentKeys=[],keyDownAt=new Map();let keyEventCount=0,lastClear=null;
  const abort=new AbortController(),opts={signal:abort.signal};
  const joyZone=document.getElementById('move-zone'),joyBase=document.getElementById('joystick'),joyKnob=document.getElementById('joystick-knob');
  const lookZone=document.getElementById('look-zone'),loadButton=document.getElementById('load-button'),latchButton=document.getElementById('latch-button');
  const editing=e=>/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName||'');
  function readGamepad(){try{return Array.from(navigator.getGamepads?.()||[]).find(Boolean)||null;}catch{return null;}}
  const padDown=(pad,index)=>!!pad?.buttons[index]?.pressed;
  const padLoad=()=>padDown(gamepad,0)&&!padSuppressed.has(0);
  const heldLoad=()=>keys.has('Space')||touchLoad||padLoad();
  function preserveLoadEdge(before){const after=heldLoad();if(after&&!before)edges.loadPressed=true;if(!after&&before)edges.loadReleased=true;}
  function recordKey(type,e){
    const now=performance.now();let heldMs=null;
    if(type==='keydown'&&!e.repeat&&!keyDownAt.has(e.code))keyDownAt.set(e.code,now);
    if(type==='keyup'){if(keyDownAt.has(e.code))heldMs=+(now-keyDownAt.get(e.code)).toFixed(2);keyDownAt.delete(e.code);}
    recentKeys.push({type,code:e.code,time:+now.toFixed(2),eventTime:Number.isFinite(e.timeStamp)?+e.timeStamp.toFixed(2):null,
      repeat:!!e.repeat,heldMs,target:e.target?.tagName||'WINDOW',playing:!!isPlaying?.()});
    if(recentKeys.length>24)recentKeys.shift();keyEventCount++;
  }
  window.addEventListener('keydown',e=>{
    if(!GAME_KEYS.has(e.code))return;recordKey('keydown',e);useScheme('keyboard');
    if(editing(e)&&e.code!=='Escape')return;
    if(e.code==='Escape'||e.code==='KeyP'){
      e.preventDefault();if(!e.repeat){if(isPlaying?.())onPause?.();else onMenuAction?.('back');}return;
    }
    if(!isPlaying?.())return;
    e.preventDefault();if(e.repeat)return;const before=heldLoad();keys.add(e.code);onInteraction?.();
    if(e.code==='Space')preserveLoadEdge(before);
    if(e.code==='KeyE')edges.latchPressed=true;
    if(e.code==='KeyR')edges.recoverPressed=true;
    if(e.code==='KeyC'){cameraReset=true;onResetCamera?.();}
  },opts);
  window.addEventListener('keyup',e=>{if(GAME_KEYS.has(e.code)){recordKey('keyup',e);const before=heldLoad();keys.delete(e.code);if(isPlaying?.()){if(e.code==='Space')preserveLoadEdge(before);e.preventDefault();}}},opts);
  const clear=(reason='clear')=>{
    lastClear={time:+performance.now().toFixed(2),reason:typeof reason==='string'?reason:'clear'};
    keys.clear();moveX=moveY=0;joy=look=null;touchLoad=false;loadPointer=null;lastLoad=false;dx=dy=0;menuDirection=null;menuRepeat=0;for(const k in edges)edges[k]=false;
    // Gamepad buttons are polled state, unlike fresh keyboard/pointer events.
    // Remember buttons physically down at the menu boundary until their release.
    gamepad=readGamepad();padSuppressed.clear();
    for(const index of padActionButtons)if(padDown(gamepad,index))padSuppressed.add(index);
    padLast={a:padDown(gamepad,0),x:padDown(gamepad,2),b:padDown(gamepad,1),y:padDown(gamepad,3),start:padDown(gamepad,9)};
    joyBase?.classList.remove('active');loadButton?.classList.remove('held');
  };
  window.addEventListener('blur',()=>clear('blur'),opts);
  window.addEventListener('pointerdown',e=>useScheme(e.pointerType==='touch'?'touch':'keyboard'),opts);
  window.addEventListener('contextmenu',e=>{if(isPlaying?.())e.preventDefault();},opts);
  function startLook(e){if(!isPlaying?.()||e.pointerType==='mouse'&&e.button!==0&&e.button!==2)return;look={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture?.(e.pointerId);onInteraction?.();e.preventDefault();}
  function moveLook(e){if(!look||e.pointerId!==look.id)return;dx+=(e.clientX-look.x)*.0042;dy+=(e.clientY-look.y)*.0034;look.x=e.clientX;look.y=e.clientY;e.preventDefault();}
  function endLook(e){if(look?.id===e.pointerId)look=null;}
  for(const target of [canvas,lookZone].filter(Boolean)){
    target.addEventListener('pointerdown',startLook,opts);target.addEventListener('pointermove',moveLook,opts);
    target.addEventListener('pointerup',endLook,opts);target.addEventListener('pointercancel',endLook,opts);
  }
  joyZone?.addEventListener('pointerdown',e=>{
    if(!isPlaying?.()||joy)return;e.preventDefault();useScheme('touch');joy={id:e.pointerId,x:e.clientX,y:e.clientY};joyZone.setPointerCapture(e.pointerId);
    joyBase.style.left=`${e.clientX}px`;joyBase.style.top=`${e.clientY}px`;joyBase.classList.add('active');onInteraction?.();
  },opts);
  joyZone?.addEventListener('pointermove',e=>{
    if(joy?.id!==e.pointerId)return;e.preventDefault();const radius=54;
    const x=e.clientX-joy.x,y=e.clientY-joy.y,l=Math.max(radius,Math.hypot(x,y));moveX=x/l;moveY=-y/l;
    joyKnob.style.transform=`translate(${moveX*37}px,${-moveY*37}px)`;
  },opts);
  function stopJoy(e){if(joy?.id!==e.pointerId)return;joy=null;moveX=moveY=0;joyBase.classList.remove('active');joyKnob.style.transform='translate(0,0)';}
  joyZone?.addEventListener('pointerup',stopJoy,opts);joyZone?.addEventListener('pointercancel',stopJoy,opts);
  loadButton?.addEventListener('pointerdown',e=>{if(!isPlaying?.()||loadPointer!==null)return;e.preventDefault();loadButton.setPointerCapture(e.pointerId);const before=heldLoad();loadPointer=e.pointerId;touchLoad=true;preserveLoadEdge(before);loadButton.classList.add('held');onInteraction?.();},opts);
  function releaseTouch(e){if(e.pointerId!==loadPointer)return;e.preventDefault();const before=heldLoad();touchLoad=false;loadPointer=null;if(isPlaying?.())preserveLoadEdge(before);loadButton.classList.remove('held');}
  loadButton?.addEventListener('pointerup',releaseTouch,opts);loadButton?.addEventListener('pointercancel',releaseTouch,opts);
  latchButton?.addEventListener('pointerdown',e=>{if(!isPlaying?.()||latchButton.disabled)return;e.preventDefault();edges.latchPressed=true;onInteraction?.();},opts);
  document.getElementById('camera-button')?.addEventListener('click',()=>{cameraReset=true;},opts);
  const deadzone=x=>Math.abs(x)<.15?0:Math.sign(x)*(Math.abs(x)-.15)/.85;
  function poll(dt){
    if(!active)return {yaw:0,pitch:0,reset:false};
    const pad=readGamepad();gamepad=pad;
    for(const index of padActionButtons){
      if(!padDown(pad,index))padSuppressed.delete(index);
      else if(!isPlaying?.())padSuppressed.add(index);
    }
    if(pad){
      const b=i=>padDown(pad,i),action=i=>b(i)&&!padSuppressed.has(i);
      const wasPlaying=!!isPlaying?.();
      const hasIntent=pad.buttons.some(button=>button.pressed)||pad.axes.some(axis=>Math.abs(axis)>.2);
      if(hasIntent)useScheme('gamepad');
      if(b(9)&&!padLast.start){if(wasPlaying)onPause?.();else onMenuAction?.('back');}
      if(wasPlaying&&isPlaying?.()){
        if(action(2)&&!padLast.x)edges.latchPressed=true;
        if(action(1)&&!padLast.b)edges.recoverPressed=true;
        if(action(3)&&!padLast.y)cameraReset=true;
        dx+=deadzone(pad.axes[2]||0)*dt*2.1;dy+=deadzone(pad.axes[3]||0)*dt*1.7;
        menuDirection=null;menuRepeat=0;
      }else if(!wasPlaying){
        const vertical=b(12)?-1:b(13)?1:Math.abs(pad.axes[1]||0)>.55?Math.sign(pad.axes[1]):0;
        const horizontal=b(14)?-1:b(15)?1:Math.abs(pad.axes[0]||0)>.55?Math.sign(pad.axes[0]):0;
        const direction=vertical?(vertical<0?'up':'down'):horizontal?(horizontal<0?'left':'right'):null;
        if(direction!==menuDirection){menuDirection=direction;menuRepeat=.34;if(direction)onMenuAction?.(direction);}
        else if(direction){menuRepeat-=dt;if(menuRepeat<=0){onMenuAction?.(direction);menuRepeat=.13;}}
        if(b(0)&&!padLast.a)onMenuAction?.('confirm');
        if(b(1)&&!padLast.b)onMenuAction?.('back');
      }
      padLast={a:b(0),x:b(2),b:b(1),y:b(3),start:b(9)};
    }else padLast={a:false,x:false,b:false,y:false,start:false};
    const load=isPlaying?.()&&heldLoad();
    if(load&&!lastLoad)edges.loadPressed=true;
    if(!load&&lastLoad)edges.loadReleased=true;
    lastLoad=!!load;
    const c={yaw:dx*sensitivity,pitch:dy*sensitivity*(invertLook?-1:1),reset:cameraReset};dx=dy=0;cameraReset=false;return c;
  }
  function consume(yaw=0){
    let x=moveX+(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
    let z=moveY+(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);
    if(gamepad){x+=deadzone(gamepad.axes[0]||0);z-=deadzone(gamepad.axes[1]||0);}
    const l=Math.max(1,Math.hypot(x,z));x/=l;z/=l;
    const out={moveX:-x*Math.cos(yaw)+z*Math.sin(yaw),moveZ:z*Math.cos(yaw)+x*Math.sin(yaw),load:lastLoad,...edges};
    for(const k in edges)edges[k]=false;return out;
  }
  return {poll,consume,clear,setOptions,getScheme:()=>scheme,requestCameraReset:()=>{cameraReset=true;},setActive:v=>{active=v;if(!v)clear();},getDiagnostics:()=>({scheme,sensitivity,invertLook,touch:!!joy||touchLoad,gamepad:gamepad?.id||null,held:[...keys],
    keyEventCount,keyEvents:recentKeys.map(event=>({...event})),lastClear:lastClear?{...lastClear}:null,
    loadSources:{keyboard:keys.has('Space'),touch:touchLoad,gamepad:padDown(gamepad,0),gamepadSuppressed:padSuppressed.has(0),sampled:lastLoad}}),dispose:()=>{clear('dispose');abort.abort();}};
}
