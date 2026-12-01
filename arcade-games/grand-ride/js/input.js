/** Direct input only. No route assistance. Touch pad, keyboard, and optional standard gamepad. */
export function createInput({onPause,onReset,onGesture}) {
 const padZone=document.querySelector('#pad-zone'), pad=document.querySelector('#pad'), knob=document.querySelector('#pad-knob'), jump=document.querySelector('#jump'), brake=document.querySelector('#brake');
 const keys=new Set(); let active=false, stickId=null,jumpId=null,brakeId=null,cx=0,cy=0,dx=0,dy=0,jumpHeld=false,jumpReleased=false,gamepadJump=false,sensitivity=1;
 let touched=false; const dead=v=>Math.abs(v)<.08?0:Math.sign(v)*(Math.abs(v)-.08)/.92;
 function reset(){keys.clear();stickId=jumpId=brakeId=null;dx=dy=0;jumpHeld=false;jumpReleased=false;gamepadJump=false;pad.classList.remove('active');pad.style.left='';pad.style.top='';pad.style.bottom='';pad.style.transform='';knob.style.transform='';jump.classList.remove('charging');brake.classList.remove('active');}
 function setActive(v){active=v;reset();}
 const startGesture=()=>{touched=true;onGesture?.();};
 function setStick(e){dx=Math.max(-1,Math.min(1,(e.clientX-cx)/50));dy=Math.max(-1,Math.min(1,(e.clientY-cy)/50));const len=Math.hypot(dx,dy);if(len>1){dx/=len;dy/=len;}knob.style.transform=`translate(${dx*35}px,${dy*35}px)`;}
 padZone.addEventListener('pointerdown',e=>{if(!active||stickId!==null||e.button>0)return;e.preventDefault();startGesture();stickId=e.pointerId;cx=e.clientX;cy=e.clientY;padZone.setPointerCapture(e.pointerId);pad.style.left=`${cx}px`;pad.style.top=`${cy}px`;pad.style.bottom='auto';pad.style.transform='translate(-50%,-50%)';pad.classList.add('active');setStick(e);});
 padZone.addEventListener('pointermove',e=>{if(e.pointerId===stickId){e.preventDefault();setStick(e);}});
 function releaseStick(e){if(e.pointerId===stickId){stickId=null;dx=dy=0;pad.classList.remove('active');pad.style.left='';pad.style.top='';pad.style.bottom='';pad.style.transform='';knob.style.transform='';}}
 padZone.addEventListener('pointerup',releaseStick);padZone.addEventListener('pointercancel',releaseStick);padZone.addEventListener('lostpointercapture',releaseStick);
 jump.addEventListener('pointerdown',e=>{if(!active||jumpId!==null)return;e.preventDefault();startGesture();jumpId=e.pointerId;jumpHeld=true;jump.setPointerCapture(e.pointerId);jump.classList.add('charging');});
 jump.addEventListener('pointerup',e=>{if(e.pointerId===jumpId){e.preventDefault();jumpId=null;jumpHeld=keys.has('Space');if(!jumpHeld)jumpReleased=true;jump.classList.toggle('charging',jumpHeld);}});
 const cancelJump=e=>{if(e.pointerId===jumpId){jumpId=null;jumpHeld=keys.has('Space');jumpReleased=false;jump.classList.toggle('charging',jumpHeld);}};
 jump.addEventListener('pointercancel',cancelJump);jump.addEventListener('lostpointercapture',cancelJump);
 brake.addEventListener('pointerdown',e=>{if(!active)return;e.preventDefault();startGesture();brakeId=e.pointerId;brake.setPointerCapture(e.pointerId);brake.classList.add('active');});
 const releaseBrake=e=>{if(e.pointerId===brakeId){brakeId=null;brake.classList.remove('active');}};brake.addEventListener('pointerup',releaseBrake);brake.addEventListener('pointercancel',releaseBrake);brake.addEventListener('lostpointercapture',releaseBrake);
 addEventListener('keydown',e=>{if(e.target instanceof HTMLSelectElement)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.code==='Escape'&&!e.repeat){onPause?.();return;}if(!active)return;if(e.code==='KeyR'&&!e.repeat){onReset?.();return;}startGesture();keys.add(e.code);if(e.code==='Space'){jumpHeld=true;jump.classList.add('charging');}});
 addEventListener('keyup',e=>{const wasHeld=keys.has(e.code);keys.delete(e.code);if(e.code==='Space'&&active&&wasHeld){jumpHeld=jumpId!==null;if(!jumpHeld)jumpReleased=true;jump.classList.toggle('charging',jumpHeld);}});
 addEventListener('blur',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
 document.addEventListener('contextmenu',e=>e.preventDefault());
 function read(){if(!active)return {steer:0,throttle:0,brake:0,jumpHeld:false,jumpReleased:false};let steer=stickId!==null?dead(dx):0;let throttle=stickId!==null?Math.max(0,Math.min(1,.82-dy*.55)):0;let braking=brakeId!==null?1:stickId!==null&&dy>.32?(dy-.32)/.68:0;if(braking>.35)throttle=0;
 if(keys.has('KeyW')||keys.has('ArrowUp'))throttle=1;if(keys.has('KeyS')||keys.has('ArrowDown')){braking=1;throttle=0;}if(keys.has('KeyA')||keys.has('ArrowLeft'))steer-=1;if(keys.has('KeyD')||keys.has('ArrowRight'))steer+=1;
 let held=jumpHeld,gp;try{gp=Array.from(navigator.getGamepads?.()||[]).find(p=>p&&p.connected!==false);}catch{/* Touch and keyboard remain usable if gamepads are unavailable. */}if(gp){if(Math.abs(gp.axes[0])>.1)steer=dead(gp.axes[0]);throttle=Math.max(throttle,gp.buttons[7]?.value||0,Math.max(0,-(gp.axes[1]||0)));braking=Math.max(braking,gp.buttons[6]?.value||0);const j=!!gp.buttons[0]?.pressed;if(gamepadJump&&!j)jumpReleased=true;gamepadJump=j;held=held||j;}
 const out={steer:Math.max(-1,Math.min(1,steer*sensitivity)),throttle,brake:braking,jumpHeld:held,jumpReleased:jumpReleased&&!held};jumpReleased=false;return out;}
 return {read,setActive,reset,setSensitivity(v){sensitivity=v;},get touched(){return touched;}};
}
