(function attachPerformance(root){
  const WIAV=root.WIAV||={};
  class PerformanceGovernor{
    constructor(options={}){
      this.mode=options.mode||'auto';
      this.quality=options.initialQuality==='low'?'low':'high';
      this.onChange=typeof options.onChange==='function'?options.onChange:()=>{};
      this.slowThreshold=options.slowThreshold??.028;
      this.fastThreshold=options.fastThreshold??.0185;
      this.slowFrames=options.slowFrames??90;
      this.fastFrames=options.fastFrames??360;
      this.slowCount=0;this.fastCount=0;
    }
    setMode(mode,initialQuality=this.quality){
      this.mode=['auto','high','low'].includes(mode)?mode:'auto';
      this.slowCount=0;this.fastCount=0;
      const target=this.mode==='auto'?(initialQuality==='low'?'low':'high'):this.mode;
      this.setQuality(target,false);
      return this.quality;
    }
    setQuality(quality,notify=true){
      const next=quality==='low'?'low':'high';
      if(next===this.quality)return this.quality;
      this.quality=next;this.slowCount=0;this.fastCount=0;
      if(notify)this.onChange(next);
      return this.quality;
    }
    sample(dt){
      if(this.mode!=='auto'||!Number.isFinite(dt)||dt<=0||dt>.25)return this.quality;
      if(dt>=this.slowThreshold){this.slowCount++;this.fastCount=0;}
      else if(dt<=this.fastThreshold){this.fastCount++;this.slowCount=Math.max(0,this.slowCount-1);}
      else{this.slowCount=Math.max(0,this.slowCount-1);this.fastCount=0;}
      if(this.quality==='high'&&this.slowCount>=this.slowFrames)this.setQuality('low');
      else if(this.quality==='low'&&this.fastCount>=this.fastFrames)this.setQuality('high');
      return this.quality;
    }
  }
  WIAV.PerformanceGovernor=PerformanceGovernor;
})(globalThis);
