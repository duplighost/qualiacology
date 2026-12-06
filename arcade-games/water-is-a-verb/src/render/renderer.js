(function attachRenderer(root){
  const WIAV=root.WIAV||={};
  class GameRenderer{
    constructor(canvas,options={}){
      this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:true,desynchronized:true});
      if(!this.ctx)throw new Error('Canvas rendering context unavailable.');
      this.camera=WIAV.createCameraRig();this.quality=options.quality||'high';this.reducedMotion=Boolean(options.reducedMotion);this.onFailure=options.onFailure;this.world=null;this.stageId='';this.frames=0;this.backdropIndex=-1;this.particles=[];this.recoveryCount=0;
      this.boundResize=()=>this.resize();this.boundContextLost=(event)=>{event.preventDefault?.();this.onFailure?.('The rendering surface was interrupted.');};
      root.addEventListener?.('resize',this.boundResize);canvas.addEventListener?.('contextlost',this.boundContextLost);canvas.addEventListener?.('webglcontextlost',this.boundContextLost);this.resize();
    }
    resize(){const dpr=Math.min(this.quality==='low'?1:1.5,root.devicePixelRatio||1);const w=Math.max(1,root.innerWidth||this.canvas.clientWidth||1280),h=Math.max(1,root.innerHeight||this.canvas.clientHeight||720);this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);this.canvas.style.width=`${w}px`;this.canvas.style.height=`${h}px`;this.ctx.setTransform(dpr,0,0,dpr,0,0);this.width=w;this.height=h;this.dpr=dpr;}
    setQuality(q){const next=q==='low'?'low':'high';if(next===this.quality)return;this.quality=next;this.resize();this.world=null;this.particles=[];}
    setReducedMotion(value){this.reducedMotion=Boolean(value);}
    recover(){const next=this.canvas.getContext('2d',{alpha:true,desynchronized:true});if(!next){this.onFailure?.('The rendering surface is still unavailable.');return false;}this.ctx=next;this.recoveryCount++;this.world=null;this.particles=[];this.resize();return true;}
    loadStage(game){this.stageId=game.stage.id;this.world=WIAV.buildWorld(game.stage,game.terrain,this.quality);this.particles=WIAV.createAtmosphere(game.stage.seed,this.quality==='low'?90:180);this.backdropIndex=-1;this.updateBackdrop(game,true);}
    updateBackdrop(game,force=false){const idx=Math.min(game.stage.backdrops.length-1,game.catchments.activeIndex);if(!force&&idx===this.backdropIndex)return;this.backdropIndex=idx;const a=document.getElementById('backdrop-a'),b=document.getElementById('backdrop-b');if(!a||!b)return;const current=a.classList.contains('active')?a:b,next=current===a?b:a;next.style.backgroundImage=`url("${game.stage.backdrops[idx]}")`;next.classList.add('active');current.classList.remove('active');}
    render(game,dt,input={}){if(!this.world||this.stageId!==game.stage.id)this.loadStage(game);this.updateBackdrop(game);WIAV.updateCameraRig(this.camera,game,input,dt,this.width,this.height);if(this.reducedMotion)this.camera.shake=0;const ctx=this.ctx;ctx.clearRect(0,0,this.width,this.height);const haze=ctx.createLinearGradient(0,0,0,this.height);haze.addColorStop(0,'rgba(5,18,16,.015)');haze.addColorStop(.56,'rgba(5,18,16,.055)');haze.addColorStop(1,WIAV.mixColor(game.stage.palette.fog,'#06100d',.48,.24));ctx.fillStyle=haze;ctx.fillRect(0,0,this.width,this.height);WIAV.drawTerrain(ctx,this.world,this.camera,this.width,this.height);WIAV.drawMemories(ctx,game,this.camera,this.width,this.height);WIAV.drawHazards(ctx,game,this.camera,this.width,this.height);WIAV.drawCatchments(ctx,game,this.camera,this.width,this.height);WIAV.drawTrail(ctx,game,this.camera,this.width,this.height);WIAV.drawGrowth(ctx,game,this.camera,this.width,this.height);WIAV.drawPlayer(ctx,game,this.camera,this.width,this.height);WIAV.drawAtmosphere(ctx,game,this.particles,this.width,this.height);WIAV.drawPost(ctx,game,this.width,this.height,{reducedMotion:this.reducedMotion});this.frames++;this.canvas.dataset.rendered='1';root.__WIAV_RENDERED_FRAMES__=this.frames;}
    dispose(){root.removeEventListener?.('resize',this.boundResize);this.canvas.removeEventListener?.('contextlost',this.boundContextLost);this.canvas.removeEventListener?.('webglcontextlost',this.boundContextLost);this.world=null;this.particles=[];}
  }
  WIAV.GameRenderer=GameRenderer;
})(globalThis);
