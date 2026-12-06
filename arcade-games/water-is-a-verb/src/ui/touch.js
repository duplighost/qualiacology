(function attachTouch(root){
  const WIAV=root.WIAV||={};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  class TouchControls{
    constructor(input){
      this.input=input;this.root=root.document.getElementById('touch-controls');this.stick=root.document.getElementById('touch-stick');this.knob=root.document.getElementById('touch-knob');this.jump=root.document.getElementById('touch-jump');this.surge=root.document.getElementById('touch-surge');this.pointer=null;
      this._move=(e)=>this.onMove(e);this._end=(e)=>this.onEnd(e);
      this.stick?.addEventListener('pointerdown',(e)=>this.onStart(e));
      for(const [button,action] of [[this.jump,'jump'],[this.surge,'surge']]){button?.addEventListener('pointerdown',(e)=>{e.preventDefault();try{button.setPointerCapture(e.pointerId);}catch{}input.setTouchAction(action,true);});button?.addEventListener('pointerup',(e)=>{e.preventDefault();input.setTouchAction(action,false);});button?.addEventListener('pointercancel',()=>input.setTouchAction(action,false));}
    }
    shouldShow(){return(root.navigator?.maxTouchPoints||0)>0||root.matchMedia?.('(pointer: coarse)').matches||root.innerWidth<980;}
    show(){if(this.root)this.root.hidden=!this.shouldShow();}
    hide(){if(this.root)this.root.hidden=true;this.input.setTouchMove(0,0);}
    onStart(e){e.preventDefault();this.pointer=e.pointerId;try{this.stick.setPointerCapture(e.pointerId);}catch{}this.onMove(e);this.stick.addEventListener('pointermove',this._move);this.stick.addEventListener('pointerup',this._end);this.stick.addEventListener('pointercancel',this._end);}
    onMove(e){if(this.pointer!==null&&e.pointerId!==this.pointer)return;const rect=this.stick.getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2,r=rect.width*.36;let dx=(e.clientX-cx)/r,dy=(e.clientY-cy)/r;const len=Math.hypot(dx,dy);if(len>1){dx/=len;dy/=len;}this.input.setTouchMove(clamp(dx,-1,1),clamp(-dy,-1,1));if(this.knob)this.knob.style.transform=`translate(${dx*r*.62}px,${dy*r*.62}px)`;}
    onEnd(e){if(e.pointerId!==this.pointer)return;this.pointer=null;this.input.setTouchMove(0,0);if(this.knob)this.knob.style.transform='translate(0,0)';this.stick.removeEventListener('pointermove',this._move);this.stick.removeEventListener('pointerup',this._end);this.stick.removeEventListener('pointercancel',this._end);}
  }
  WIAV.TouchControls=TouchControls;
})(globalThis);
