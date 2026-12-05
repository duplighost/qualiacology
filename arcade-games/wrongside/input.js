const KEY_ACTIONS = {KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'flip',KeyX:'release',ArrowUp:'release',KeyW:'release',ShiftLeft:'grip',ShiftRight:'grip',ArrowDown:'grip',KeyS:'grip'};
export class GameInput {
  constructor(handlers={}) {
    this.handlers=handlers;this.kind=null;this.keys=new Set();this.pointers=new Map();this.edges={flip:false,release:false};this.pad={axis:0,grip:false};this.padButtons=[];this.enabled=false;this.menuDirection=0;this.nextMenuMove=0;
    this.keydown=e=>{if(e.code==='Escape'){if(!e.repeat){e.preventDefault();handlers.pause?.();}return;}if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const action=KEY_ACTIONS[e.code];
      if(action&&this.enabled){this.kind='keyboard';e.preventDefault();this.keys.add(e.code);if(!e.repeat&&(action==='flip'||action==='release'))this.edges[action]=true;}
      if(!e.repeat){if(e.code==='KeyP'){e.preventDefault();handlers.pause?.();}if(e.code==='KeyR'&&this.enabled){e.preventDefault();handlers.restart?.();}if(e.code==='KeyM'){e.preventDefault();handlers.mute?.();}}
    };
    this.keyup=e=>{this.keys.delete(e.code);if(KEY_ACTIONS[e.code]&&this.enabled)e.preventDefault();};
    this.blur=()=>{this.clear();handlers.blur?.();};
    this.visibility=()=>{if(document.hidden)this.blur();};
    window.addEventListener('keydown',this.keydown);window.addEventListener('keyup',this.keyup);window.addEventListener('blur',this.blur);document.addEventListener('visibilitychange',this.visibility);
    document.querySelectorAll('[data-touch]').forEach(button=>{
      button.addEventListener('pointerdown',e=>{if(!this.enabled)return;this.kind='touch';e.preventDefault();button.setPointerCapture(e.pointerId);const a=button.dataset.touch,combo=a==='flip'&&button.dataset.combo==='turnPeel';this.pointers.set(e.pointerId,a);if(a==='flip'||a==='release')this.edges[a]=true;if(combo)this.edges.release=true;button.classList.add('held');handlers.gesture?.();},{passive:false});
      const end=e=>{this.pointers.delete(e.pointerId);if(![...this.pointers.values()].includes(button.dataset.touch))button.classList.remove('held');};
      button.addEventListener('pointerup',end);button.addEventListener('pointercancel',end);button.addEventListener('lostpointercapture',end);
    });
  }
  setEnabled(on){this.enabled=on;this.clear();}
  clear(){this.keys.clear();this.pointers.clear();this.edges.flip=this.edges.release=false;this.pad.axis=0;this.pad.grip=false;document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'));}
  pollGamepad(){
    let gamepad;try{gamepad=[...navigator.getGamepads()].find(p=>p?.connected);}catch{return;}
    if(!gamepad){this.pad.axis=0;this.pad.grip=false;this.padButtons=[];return;}
    const b=gamepad.buttons.map(b=>b.pressed);let axis=gamepad.axes[0]||0;if(Math.abs(axis)>.17||Math.abs(gamepad.axes[1]||0)>.17||b.some((v,i)=>v&&!this.padButtons[i]))this.kind='gamepad';
    if(b[14]||b[15])axis=(b[15]?1:0)-(b[14]?1:0);
    this.pad.axis=Math.abs(axis)>.17?Math.sign(axis)*(Math.abs(axis)-.17)/.83:0;
    this.pad.grip=!!(b[1]||b[6]||b[7]);
    if(this.enabled){if(b[0]&&!this.padButtons[0])this.edges.flip=true;if(b[2]&&!this.padButtons[2])this.edges.release=true;}
    if(!this.enabled){
      if(b[0]&&!this.padButtons[0])this.handlers.menuConfirm?.();
      if(b[1]&&!this.padButtons[1])this.handlers.menuBack?.();
      const vertical=b[12]||b[13]?(b[13]?1:0)-(b[12]?1:0):Math.abs(gamepad.axes[1]||0)>.55?Math.sign(gamepad.axes[1]):0;
      const horizontal=b[14]||b[15]?(b[15]?1:0)-(b[14]?1:0):Math.abs(gamepad.axes[0]||0)>.55?Math.sign(gamepad.axes[0]):0;
      const direction=vertical||horizontal*2,now=performance.now();
      if(direction&&(direction!==this.menuDirection||now>=this.nextMenuMove)){if(vertical)this.handlers.menuMove?.(vertical);else this.handlers.menuAdjust?.(horizontal);this.nextMenuMove=now+220;}
      this.menuDirection=direction;
    }
    if(b[9]&&!this.padButtons[9]){if(this.handlers.padStart)this.handlers.padStart();else this.handlers.pause?.();}this.padButtons=b;
  }
  consume(){
    if(!this.enabled)return{axis:0,flip:false,release:false,grip:false};
    const held=new Set([...this.keys].map(k=>KEY_ACTIONS[k]).concat([...this.pointers.values()]));
    const digital=held.has('left')||held.has('right');
    const axis=digital?(held.has('right')?1:0)-(held.has('left')?1:0):this.pad.axis;
    const frame={axis,flip:this.edges.flip,release:this.edges.release,grip:held.has('grip')||this.pad.grip};this.edges.flip=false;this.edges.release=false;return frame;
  }
  dispose(){window.removeEventListener('keydown',this.keydown);window.removeEventListener('keyup',this.keyup);window.removeEventListener('blur',this.blur);document.removeEventListener('visibilitychange',this.visibility);}
}
