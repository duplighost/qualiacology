const movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']);

export class InputController {
  constructor(canvas,{onPause,onRetry,onStart}={}){
    this.canvas=canvas;this.keys=new Set();this.pointers=new Map();this.grip=false;this.lastGrip=false;this.gripDown=false;this.gripUp=false;this.brake=false;this.joy={x:0,z:0,id:null,ox:0,oy:0};this.active=false;this.gamepad=null;this.onPause=onPause;this.onRetry=onRetry;this.onStart=onStart;
    this.abort=new AbortController();const opts={signal:this.abort.signal};
    window.addEventListener('keydown',e=>{
      // Native menu controls own their activation and arrow keys.
      // Otherwise a focused title button could also start the game on Space.
      if(e.target?.closest?.('button,input,select,textarea,a,[contenteditable="true"]')&&!['Escape','KeyP'].includes(e.code))return;
      if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(e.code))e.preventDefault();
      if(e.repeat){
        // Recovery clears latched actions, but a direction still physically
        // held must resume on its next repeat. Grip/hop actions never repeat.
        if(this.active&&movementKeys.has(e.code))this.keys.add(e.code);
        return;
      }
      if(e.code==='Escape'||e.code==='KeyP'){onPause?.();return;}
      if(e.code==='KeyR'&&this.active){onRetry?.();return;}
      if(!this.active&&(e.code==='Enter'||e.code==='Space')){onStart?.();return;}
      if(e.code==='Space'&&this.active)this.gripDown=true;
      this.keys.add(e.code);
    },opts);
    window.addEventListener('keyup',e=>{if(e.code==='Space'&&this.keys.has('Space')&&this.active)this.gripUp=true;this.keys.delete(e.code);},opts);
    window.addEventListener('blur',()=>{this.reset();if(this.active)onPause?.(true);},opts);
    document.addEventListener('visibilitychange',()=>{if(document.hidden){this.reset();if(this.active)onPause?.(true);}},opts);
    canvas.addEventListener('contextmenu',e=>e.preventDefault(),opts);
    canvas.addEventListener('pointerdown',e=>{
      if(!this.active)return;
      e.preventDefault();canvas.setPointerCapture(e.pointerId);
      if(e.pointerType==='touch'&&e.clientX<innerWidth*.53){
        if(this.joy.id!==null)return;
        this.joy.id=e.pointerId;this.joy.ox=e.clientX;this.joy.oy=e.clientY;this.updateJoyDisplay(true);
      }else {this.pointers.set(e.pointerId,e.button===2?'brake':'grip');if(e.button!==2)this.gripDown=true;}
    },opts);
    canvas.addEventListener('pointermove',e=>{
      if(this.joy.id!==e.pointerId)return;
      const dx=(e.clientX-this.joy.ox)/62,dz=(this.joy.oy-e.clientY)/62,mag=Math.max(1,Math.hypot(dx,dz));
      this.joy.x=dx/mag;this.joy.z=dz/mag;this.updateJoyDisplay(true);
    },opts);
    const release=e=>{if(this.pointers.get(e.pointerId)==='grip')this.gripUp=true;this.pointers.delete(e.pointerId);if(this.joy.id===e.pointerId){this.joy={x:0,z:0,id:null,ox:0,oy:0};this.updateJoyDisplay(false);}};
    canvas.addEventListener('pointerup',release,opts);canvas.addEventListener('pointercancel',release,opts);canvas.addEventListener('lostpointercapture',release,opts);
    for(const [id,action] of [['touch-grip','grip'],['touch-brake','brake']]){
      const el=document.getElementById(id);if(!el)continue;
      el.addEventListener('pointerdown',e=>{e.preventDefault();if(!this.active)return;el.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,action);if(action==='grip')this.gripDown=true;el.classList.add('held');},opts);
      const up=e=>{if(this.pointers.get(e.pointerId)==='grip')this.gripUp=true;this.pointers.delete(e.pointerId);el.classList.remove('held');};
      el.addEventListener('pointerup',up,opts);el.addEventListener('pointercancel',up,opts);el.addEventListener('lostpointercapture',up,opts);
    }
    this.padStart=false;this.padBack=false;
  }
  updateJoyDisplay(visible){const el=document.getElementById('joystick'),nub=document.getElementById('joystick-nub');if(!el)return;el.classList.toggle('visible',visible);el.style.left=`${this.joy.ox}px`;el.style.top=`${this.joy.oy}px`;if(nub)nub.style.transform=`translate(${this.joy.x*34}px,${-this.joy.z*34}px)`;}
  sample(){
    let x=(this.keys.has('KeyD')||this.keys.has('ArrowRight')?1:0)-(this.keys.has('KeyA')||this.keys.has('ArrowLeft')?1:0),z=(this.keys.has('KeyW')||this.keys.has('ArrowUp')?1:0)-(this.keys.has('KeyS')||this.keys.has('ArrowDown')?1:0);
    let grip=this.keys.has('Space')||[...this.pointers.values()].includes('grip');let brake=this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')||[...this.pointers.values()].includes('brake');
    x+=this.joy.x;z+=this.joy.z;
    try{
      const pads=navigator.getGamepads?.()||[];this.gamepad=[...pads].find(p=>p?.connected)||null;
      if(this.gamepad){const p=this.gamepad,dead=v=>Math.abs(v)<.16?0:Math.sign(v)*(Math.abs(v)-.16)/.84;x+=dead(p.axes[0]||0);z-=dead(p.axes[1]||0);grip ||=!!p.buttons[0]?.pressed||!!p.buttons[7]?.pressed;brake ||=!!p.buttons[1]?.pressed||!!p.buttons[6]?.pressed;
        const start=!!p.buttons[9]?.pressed,back=!!p.buttons[8]?.pressed;
        if(start&&!this.padStart){if(this.active)this.onPause?.();else this.onStart?.();}
        if(back&&!this.padBack&&this.active)this.onRetry?.();this.padStart=start;this.padBack=back;
      }
    }catch{}
    const n=Math.max(1,Math.hypot(x,z));x/=n;z/=n;
    const pressed=this.gripDown||(grip&&!this.lastGrip),released=(this.gripUp&&!grip)||(!grip&&this.lastGrip);this.lastGrip=grip;this.gripDown=false;this.gripUp=false;
    if(!this.active)return {x:0,z:0,grip:false,gripPressed:false,gripReleased:false,brake:false};
    return {x,z,grip,gripPressed:pressed,gripReleased:released,brake};
  }
  reset(){this.keys.clear();this.pointers.clear();this.lastGrip=false;this.gripDown=false;this.gripUp=false;this.joy={x:0,z:0,id:null,ox:0,oy:0};this.updateJoyDisplay(false);document.querySelectorAll('.held').forEach(e=>e.classList.remove('held'));}
  rumble(strength=.3,duration=80){try{this.gamepad?.vibrationActuator?.playEffect('dual-rumble',{duration,strongMagnitude:strength,weakMagnitude:strength*.65}).catch(()=>{});}catch{}}
  dispose(){this.abort.abort();this.reset();}
}
