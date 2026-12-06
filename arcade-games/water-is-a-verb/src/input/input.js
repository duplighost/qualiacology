(function attachInput(root) {
  const WIAV = root.WIAV ||= {};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function createInputSnapshot() {
    return { moveX:0, moveY:0, cameraYaw:0, cameraPitch:.28, cameraOffsetX:0, cameraOffsetY:0, jumpPressed:false, jumpHeld:false, surgeHeld:false, pausePressed:false };
  }
  class InputController {
    constructor(target = root) {
      this.target=target;this.keys=new Set();this.snapshot=createInputSnapshot();this.enabled=true;
      this.touch={moveX:0,moveY:0,jumpHeld:false,surgeHeld:false};
      this._jumpLatch=false;this._pauseLatch=false;this._dragging=false;this._dragPointer=null;this._lastPointer={x:0,y:0};this._pointerElement=null;
      this._onKeyDown=(e)=>this.onKey(e,true);this._onKeyUp=(e)=>this.onKey(e,false);this._onBlur=()=>this.clear();
      this._onVisibility=()=>{if(root.document?.hidden)this.clear();};
      target?.addEventListener?.('keydown',this._onKeyDown);target?.addEventListener?.('keyup',this._onKeyUp);target?.addEventListener?.('blur',this._onBlur);
      root.document?.addEventListener?.('visibilitychange',this._onVisibility);
    }
    onKey(event,down){const code=event.code;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(code))event.preventDefault?.();if(down)this.keys.add(code);else this.keys.delete(code);}
    attachPointer(element){
      if(!element?.addEventListener)return;
      this._pointerElement=element;
      this._pointerDown=(e)=>{if(e.pointerType!=='touch'&&e.button!==0)return;e.preventDefault?.();this._dragging=true;this._dragPointer=e.pointerId;this._lastPointer={x:e.clientX,y:e.clientY};try{element.setPointerCapture(e.pointerId);}catch{}};
      this._pointerMove=(e)=>{if(!this._dragging||e.pointerId!==this._dragPointer)return;e.preventDefault?.();const dx=e.clientX-this._lastPointer.x,dy=e.clientY-this._lastPointer.y;this._lastPointer={x:e.clientX,y:e.clientY};this.snapshot.cameraOffsetX=clamp(this.snapshot.cameraOffsetX-dx*.0038,-1.35,1.35);this.snapshot.cameraOffsetY=clamp(this.snapshot.cameraOffsetY+dy*.0026,-.13,.2);};
      this._pointerUp=(e)=>{if(e.pointerId!==this._dragPointer)return;this._dragging=false;this._dragPointer=null;};
      element.addEventListener('pointerdown',this._pointerDown);element.addEventListener('pointermove',this._pointerMove);element.addEventListener('pointerup',this._pointerUp);element.addEventListener('pointercancel',this._pointerUp);
    }
    setTouchMove(x,y){this.touch.moveX=clamp(Number(x)||0,-1,1);this.touch.moveY=clamp(Number(y)||0,-1,1);}
    setTouchAction(action,held){if(action==='jump')this.touch.jumpHeld=Boolean(held);if(action==='surge')this.touch.surgeHeld=Boolean(held);}
    readGamepad(){
      try{const pads=root.navigator?.getGamepads?.()||[];const p=Array.from(pads).find(Boolean);if(!p)return null;return{moveX:Math.abs(p.axes?.[0]||0)>.16?p.axes[0]:0,moveY:Math.abs(p.axes?.[1]||0)>.16?-(p.axes[1]||0):0,cameraX:Math.abs(p.axes?.[2]||0)>.16?p.axes[2]:0,cameraY:Math.abs(p.axes?.[3]||0)>.16?p.axes[3]:0,jumpHeld:Boolean(p.buttons?.[0]?.pressed),surgeHeld:Boolean(p.buttons?.[1]?.pressed||p.buttons?.[7]?.pressed),pauseHeld:Boolean(p.buttons?.[9]?.pressed)};}catch{return null;}
    }
    clear(){this.keys.clear();this.touch={moveX:0,moveY:0,jumpHeld:false,surgeHeld:false};this._jumpLatch=false;this._pauseLatch=false;this.snapshot={...createInputSnapshot(),cameraOffsetX:this.snapshot.cameraOffsetX,cameraOffsetY:this.snapshot.cameraOffsetY};}
    poll(frameDt=1/60){
      const s=this.snapshot;if(!this.enabled)return{...createInputSnapshot(),cameraOffsetX:s.cameraOffsetX,cameraOffsetY:s.cameraOffsetY};
      const left=this.keys.has('KeyA')||this.keys.has('ArrowLeft'),right=this.keys.has('KeyD')||this.keys.has('ArrowRight');
      const up=this.keys.has('KeyW')||this.keys.has('ArrowUp'),down=this.keys.has('KeyS')||this.keys.has('ArrowDown');
      const pad=this.readGamepad();
      const kx=Number(right)-Number(left),ky=Number(up)-Number(down);
      const candidates=[{x:kx,y:ky},{x:this.touch.moveX,y:this.touch.moveY},{x:pad?.moveX||0,y:pad?.moveY||0}];
      const best=candidates.reduce((a,b)=>Math.hypot(b.x,b.y)>Math.hypot(a.x,a.y)?b:a,{x:0,y:0});
      const jumpHeld=this.keys.has('Space')||this.touch.jumpHeld||Boolean(pad?.jumpHeld);
      const pauseHeld=this.keys.has('Escape')||this.keys.has('KeyP')||Boolean(pad?.pauseHeld);
      if(pad){const cameraDt=clamp(Number(frameDt)||1/60,0,.05);s.cameraOffsetX=clamp(s.cameraOffsetX-(pad.cameraX||0)*2.1*cameraDt,-1.35,1.35);s.cameraOffsetY=clamp(s.cameraOffsetY+(pad.cameraY||0)*1.5*cameraDt,-.13,.2);}
      s.moveX=best.x;s.moveY=best.y;s.jumpPressed=jumpHeld&&!this._jumpLatch;s.jumpHeld=jumpHeld;s.surgeHeld=this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')||this.touch.surgeHeld||Boolean(pad?.surgeHeld);s.pausePressed=pauseHeld&&!this._pauseLatch;
      this._jumpLatch=jumpHeld;this._pauseLatch=pauseHeld;
      const out={...s};s.jumpPressed=false;s.pausePressed=false;return out;
    }
    destroy(){
      this.clear();this.target?.removeEventListener?.('keydown',this._onKeyDown);this.target?.removeEventListener?.('keyup',this._onKeyUp);this.target?.removeEventListener?.('blur',this._onBlur);root.document?.removeEventListener?.('visibilitychange',this._onVisibility);
      const e=this._pointerElement;if(e){e.removeEventListener('pointerdown',this._pointerDown);e.removeEventListener('pointermove',this._pointerMove);e.removeEventListener('pointerup',this._pointerUp);e.removeEventListener('pointercancel',this._pointerUp);}
    }
  }
  WIAV.createInputSnapshot=createInputSnapshot;WIAV.InputController=InputController;
})(globalThis);
