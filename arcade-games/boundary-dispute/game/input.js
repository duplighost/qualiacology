// One action map for keyboard, mouse, touch and gamepad.
export function createInput(canvas,renderer,options={}){
 const keys=new Set(),cuts=new Set();let enabled=false,drag=null,stick=null,dashPulse=false,lastGamepadPause=false,lastMenuAccept=false,lastMenuBack=false,lastMenuDirection=0,nextMenuMove=0,lastMenuLateral=0,nextMenuAdjust=0;
 const stickEl=document.querySelector('#joystick'),knob=document.querySelector('#joystick-knob');
 const cutButton=document.querySelector('#cut-button'),dashButton=document.querySelector('#dash-button');
 const listeners=[];
 function on(el,name,fn,opts){el.addEventListener(name,fn,opts);listeners.push(()=>el.removeEventListener(name,fn,opts));}
 const controlKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space','ShiftLeft','ShiftRight','Enter'];
 function clear(){keys.clear();cuts.clear();drag=null;stick=null;dashPulse=false;stickEl?.classList.remove('active');cutButton?.classList.remove('held');}
 function screenVector(dx,dy){
  if(renderer.screenVectorToWorld)return renderer.screenVectorToWorld(dx,dy);
  const rect=canvas.getBoundingClientRect(),a=renderer.screenToWorld(rect.width*.5,rect.height*.55),b=renderer.screenToWorld(rect.width*.5+dx*30,rect.height*.55+dy*30);
  const x=b.x-a.x,y=b.y-a.y,l=Math.hypot(x,y);return l>.001?{x:x/l*Math.min(1,Math.hypot(dx,dy)),y:y/l*Math.min(1,Math.hypot(dx,dy))}:{x:dx,y:dy};
 }
 on(window,'keydown',e=>{
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat){clear();options.onPause?.();}return;}
  if(e.code==='KeyM'&&!e.repeat){options.onMute?.();return;}
  if(!enabled||e.target.matches?.('input,select,textarea,button'))return;
  if(controlKeys.includes(e.code)){e.preventDefault();keys.add(e.code);}
 });
 on(window,'keyup',e=>{keys.delete(e.code);});
 on(window,'blur',clear);
 on(canvas,'contextmenu',e=>e.preventDefault());
 on(canvas,'pointerdown',e=>{
  if(!enabled)return;e.preventDefault();canvas.focus({preventScroll:true});options.onGesture?.();
  try{canvas.setPointerCapture(e.pointerId);}catch{}
  if(e.pointerType==='touch'){
   if(!stick){stick={id:e.pointerId,ox:e.clientX,oy:e.clientY,x:e.clientX,y:e.clientY};stickEl?.classList.add('active');if(stickEl){stickEl.style.left=e.clientX+'px';stickEl.style.top=e.clientY+'px';}if(knob)knob.style.transform='translate(-50%, -50%)';}
  }else if(e.button===2){cuts.add(e.pointerId);}
  else drag={id:e.pointerId,x:e.clientX,y:e.clientY};
 });
 on(canvas,'pointermove',e=>{if(stick?.id===e.pointerId){stick.x=e.clientX;stick.y=e.clientY;const dx=stick.x-stick.ox,dy=stick.y-stick.oy,l=Math.hypot(dx,dy),k=l>42?42/l:1;if(knob)knob.style.transform=`translate(calc(-50% + ${dx*k}px), calc(-50% + ${dy*k}px))`;}if(drag?.id===e.pointerId){drag.x=e.clientX;drag.y=e.clientY;}});
 function end(e){cuts.delete(e.pointerId);if(stick?.id===e.pointerId){stick=null;stickEl?.classList.remove('active');}if(drag?.id===e.pointerId)drag=null;if(cuts.size===0)cutButton?.classList.remove('held');}
 on(canvas,'pointerup',end);on(canvas,'pointercancel',end);on(canvas,'lostpointercapture',end);
 function bindButton(el,kind){
  if(!el)return;
  on(el,'pointerdown',e=>{if(!enabled)return;e.preventDefault();e.stopPropagation();options.onGesture?.();try{el.setPointerCapture(e.pointerId);}catch{}if(kind==='cut'){cuts.add(e.pointerId);el.classList.add('held');}else dashPulse=true;});
  on(el,'pointerup',end);on(el,'pointercancel',end);on(el,'lostpointercapture',end);
  on(el,'keydown',e=>{if(!enabled)return;if(e.code==='Space'||e.code==='Enter'){e.preventDefault();if(kind==='cut'){keys.add('Space');el.classList.add('held');}else if(!e.repeat)dashPulse=true;}});
  on(el,'keyup',e=>{if(e.code==='Space'||e.code==='Enter'){keys.delete('Space');el.classList.remove('held');}});
 }
 bindButton(cutButton,'cut');bindButton(dashButton,'dash');
 function sample(state){
  if(!enabled)return{x:0,y:0,cut:false,dash:false,serve:false};
  let sx=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
  let sy=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0);
  let cut=keys.has('Space')||cuts.size>0,dash=keys.has('ShiftLeft')||keys.has('ShiftRight')||dashPulse;
  const pad=navigator.getGamepads?.()?.find(p=>p?.connected);
  if(pad){let x=pad.axes[0]||0,y=pad.axes[1]||0;if(Math.hypot(x,y)>.16){sx=x;sy=y;}cut||=!!pad.buttons[0]?.pressed;dash||=!!pad.buttons[1]?.pressed;const pause=!!pad.buttons[9]?.pressed;if(pause&&!lastGamepadPause){clear();options.onPause?.();}lastGamepadPause=pause;}
  if(stick){sx=(stick.x-stick.ox)/47;sy=(stick.y-stick.oy)/47;const l=Math.hypot(sx,sy);if(l<.08){sx=sy=0;}else if(l>1){sx/=l;sy/=l;}}
  let vec=screenVector(sx,sy);
  if(drag&&state){const rect=canvas.getBoundingClientRect(),w=renderer.screenToWorld(drag.x-rect.left,drag.y-rect.top),p=state.players[0],dx=w.x-p.x,dy=w.y-p.y,l=Math.hypot(dx,dy);vec=l>.15?{x:dx/Math.max(1,l),y:dy/Math.max(1,l)}:{x:0,y:0};}
  const len=Math.hypot(vec.x,vec.y);if(len>1){vec.x/=len;vec.y/=len;}
  dashPulse=false;return {...vec,cut,dash,serve:keys.has('Enter')||cut||len>.15};
 }
 function pollMenu(now){
  const pad=navigator.getGamepads?.()?.find(p=>p?.connected);if(!pad){lastGamepadPause=lastMenuAccept=lastMenuBack=false;return;}
  const start=!!pad.buttons[9]?.pressed,accept=!!pad.buttons[0]?.pressed,back=!!pad.buttons[1]?.pressed;
  if(start&&!lastGamepadPause){options.onGesture?.();options.onPause?.();}lastGamepadPause=start;
  if(enabled){lastMenuAccept=accept;lastMenuBack=back;return;}
  const overlay=[...document.querySelectorAll('.overlay:not([hidden])')].find(e=>e.getClientRects().length);
  if(!overlay)return;
  const focusables=[...overlay.querySelectorAll('button:not(:disabled),input,select')].filter(e=>e.getClientRects().length);
  const direction=pad.buttons[13]?.pressed||pad.axes[1]>.55?1:pad.buttons[12]?.pressed||pad.axes[1]<-.55?-1:0;
  if(direction&&(direction!==lastMenuDirection||now>=nextMenuMove)){const index=focusables.indexOf(document.activeElement),next=(index+direction+focusables.length)%focusables.length;focusables[next]?.focus({preventScroll:true});nextMenuMove=now+220;}lastMenuDirection=direction;
  const lateral=pad.buttons[15]?.pressed||pad.axes[0]>.55?1:pad.buttons[14]?.pressed||pad.axes[0]<-.55?-1:0,active=document.activeElement;
  if(lateral&&(lateral!==lastMenuLateral||now>=nextMenuAdjust)&&overlay.contains(active)){
   if(active.matches('input[type=range]')){active.value=Math.max(Number(active.min)||0,Math.min(Number(active.max)||100,Number(active.value)+lateral*5));active.dispatchEvent(new Event('input',{bubbles:true}));}
   else if(active.matches('select')){active.selectedIndex=Math.max(0,Math.min(active.options.length-1,active.selectedIndex+lateral));active.dispatchEvent(new Event('change',{bubbles:true}));}
   nextMenuAdjust=now+180;
  }lastMenuLateral=lateral;
  if(accept&&!lastMenuAccept){const el=document.activeElement;options.onGesture?.();if(overlay.contains(el)){if(el.matches('input[type=checkbox]')){el.checked=!el.checked;el.dispatchEvent(new Event('input',{bubbles:true}));}else if(el.matches('button'))el.click();}else focusables[0]?.focus();}
  if(back&&!lastMenuBack){const close=overlay.querySelector('#help-back,#settings-back,#rivals-back,#resume-button,#result-home,#ending-home');close?.click();}
  lastMenuAccept=accept;lastMenuBack=back;
 }
 return {sample,clear,pollMenu,setEnabled(v){enabled=v;if(v)lastMenuAccept=true;else{clear();const pad=navigator.getGamepads?.()?.find(p=>p?.connected);lastMenuAccept=!!pad?.buttons[0]?.pressed;lastMenuBack=!!pad?.buttons[1]?.pressed;lastGamepadPause=!!pad?.buttons[9]?.pressed;}},get enabled(){return enabled;},destroy(){clear();listeners.forEach(f=>f());}};
}
