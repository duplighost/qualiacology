// Optional, event-sized feedback. Missing hardware never interrupts play.
export class GameFeedback {
  constructor(){this.enabled=true;this.last=-Infinity;}
  setEnabled(enabled){this.enabled=!!enabled;}
  onEvents(events,kind){
    if(!this.enabled||!['touch','gamepad'].includes(kind)||globalThis.document?.hidden)return;
    const strengths={flip:[14,.12],catch:[20,.22],latch:[42,.4],impact:[32,.3],recover:[12,.1],complete:[55,.3]};
    const event=events.filter(e=>strengths[e.type]).sort((a,b)=>strengths[b.type][1]-strengths[a.type][1])[0];
    const now=performance.now();if(!event||now-this.last<65)return;this.last=now;
    const [duration,strength]=strengths[event.type];
    try{
      if(kind==='touch')globalThis.navigator?.vibrate?.(duration);
      else{
        const pad=[...(globalThis.navigator?.getGamepads?.()||[])].find(p=>p?.connected);
        const result=pad?.vibrationActuator?.playEffect?.('dual-rumble',{duration,startDelay:0,weakMagnitude:strength,strongMagnitude:strength*.55});
        Promise.resolve(result).catch(()=>{});
      }
    }catch{}
  }
}
