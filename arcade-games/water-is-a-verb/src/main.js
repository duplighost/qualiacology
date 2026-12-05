(function boot(root){
  const WIAV=root.WIAV||={};
  const canvas=document.getElementById('game'),title=document.getElementById('title-screen'),start=document.getElementById('start-button'),continueButton=document.getElementById('continue-button'),endlessButton=document.getElementById('endless-button');
  const backdrop=document.getElementById('backdrop-a');
  if(backdrop&&WIAV.BIOME_IMAGES)backdrop.style.backgroundImage=`url("${WIAV.BIOME_IMAGES.canopyRed}")`;

  class Application{
    constructor(){
      this.save=WIAV.loadSave();this.game=null;this.renderer=null;this.input=null;this.touch=null;this.running=false;this.paused=false;this.mode='story';this.last=0;this.frameHandle=0;this.stageOverlayShown=false;this.renderFailure=false;this.pausedBeforeRenderFailure=false;
      this.audio=new WIAV.Soundscape(this.save.settings);root.__WIAV_AUDIO__=this.audio;
      this.ui=new WIAV.GameUI({
        onResume:()=>this.togglePause(false),onRestart:()=>this.restart(),onTitle:()=>this.returnTitle(),onNextStage:()=>this.nextStage(),onEndless:()=>this.beginEndless(),
        onQuality:(q)=>this.setQuality(q),onReducedMotion:(v)=>this.setReducedMotion(v),onVolume:(v)=>this.setVolume(v),onRetryRenderer:()=>this.recoverRenderer(),
      });
      this.ui.configure(this.save.settings);this.ui.updateTitle(this.save);
      this.performanceGovernor=new WIAV.PerformanceGovernor({mode:this.save.settings.quality,initialQuality:this.resolvedQuality(),onChange:(quality)=>this.applyAdaptiveQuality(quality)});root.__WIAV_PERFORMANCE__=this.performanceGovernor;
      start?.addEventListener('click',()=>this.begin(0,'story'));
      continueButton?.addEventListener('click',()=>this.begin(this.save.highestUnlockedChapter||0,'story'));
      endlessButton?.addEventListener('click',()=>this.beginEndless());
      this.frame=this.frame.bind(this);this.handleVisibility=this.handleVisibility.bind(this);document.addEventListener('visibilitychange',this.handleVisibility);
    }
    resolvedQuality(){if(this.save.settings.quality==='low'||this.save.settings.quality==='high')return this.save.settings.quality;return(root.innerWidth<1000||(root.devicePixelRatio||1)>2.2)?'low':'high';}
    begin(stageIndex=0,mode='story'){
      if(this.running)this.returnTitle(false);
      this.mode=mode;this.game=WIAV.createGameState({stageIndex,save:this.save});this.input=new WIAV.InputController(root);this.input.attachPointer(canvas);this.renderer=new WIAV.GameRenderer(canvas,{quality:this.resolvedQuality(),reducedMotion:this.save.settings.reducedMotion,onFailure:(reason)=>this.handleRenderFailure(reason)});this.performanceGovernor.setMode(this.save.settings.quality,this.resolvedQuality());this.touch=new WIAV.TouchControls(this.input);
      this.running=true;this.paused=false;this.stageOverlayShown=false;this.last=performance.now();
      title?.classList.add('hidden');document.body.classList.add('playing');document.body.classList.remove('paused');this.ui.showGame();this.touch.show();this.audio.start();this.audio.resetEvents(stageIndex);this.audio.setPaused(false);
      root.__WIAV_GAME__=this.game;root.__WIAV_RENDERER__=this.renderer;root.__WIAV_INPUT__=this.input;root.__WIAV_APP__=this;
      cancelAnimationFrame(this.frameHandle);this.frameHandle=requestAnimationFrame(this.frame);
    }
    beginEndless(){if(!this.save.endlessUnlocked)return;this.begin(Math.floor(Math.random()*WIAV.STAGES.length),'endless');this.ui.toast('ENDLESS — every line must feed the next',2600);}
    frame(now){
      if(!this.running)return;const dt=Math.min(.05,Math.max(0,(now-this.last)/1000||1/60));this.last=now;const controls=this.input.poll(dt);
      if(controls.pausePressed)this.togglePause();
      controls.cameraYaw=this.renderer.camera.yaw;
      if(!this.paused){this.performanceGovernor.sample(dt);WIAV.stepGame(this.game,controls,dt);if(this.game.status==='stage-complete'&&!this.stageOverlayShown){this.stageOverlayShown=true;this.ui.showStageComplete(this.game);}}
      const viewControls=this.paused?{cameraOffsetX:this.input.snapshot.cameraOffsetX,cameraOffsetY:this.input.snapshot.cameraOffsetY}:controls;
      this.renderer.render(this.game,this.paused?0:dt,viewControls);this.ui.update(this.game);this.audio.update(this.game,dt,this.paused);
      root.__WIAV_GAME__=this.game;this.frameHandle=requestAnimationFrame(this.frame);
    }
    togglePause(force){if(!this.running||this.game?.status==='ending')return;this.paused=typeof force==='boolean'?force:!this.paused;this.input.clear();this.ui.setPaused(this.paused);this.audio.setPaused(this.paused);}
    restart(){if(!this.game)return;const stageIndex=this.game.stageIndex,save=this.game.save;this.game=WIAV.createGameState({stageIndex,save});this.audio.resetEvents(stageIndex);this.stageOverlayShown=false;this.ui.hideStageComplete();this.togglePause(false);root.__WIAV_GAME__=this.game;}
    nextStage(){if(!this.game)return;if(this.mode==='endless')WIAV.advanceEndless(this.game);else WIAV.advanceStage(this.game);this.save=this.game.save;WIAV.storeSave(this.save);this.ui.updateTitle(this.save);this.stageOverlayShown=false;this.ui.hideStageComplete();if(this.game.status==='ending'){this.ui.showEnding();this.audio.bloom();}else{this.ui.showGame();this.ui.toast(this.game.stage.subtitle,2400);}root.__WIAV_GAME__=this.game;}
    applyAdaptiveQuality(q){this.renderer?.setQuality(q);if(this.running)this.ui.toast(q==='low'?'Adaptive detail reduced for a steadier river':'Adaptive detail restored',1800);}
    setQuality(q){this.save.settings.quality=['auto','high','low'].includes(q)?q:'auto';WIAV.storeSave(this.save);const resolved=this.resolvedQuality();this.performanceGovernor.setMode(this.save.settings.quality,resolved);this.renderer?.setQuality(resolved);}
    setReducedMotion(v){this.save.settings.reducedMotion=Boolean(v);document.body.classList.toggle('reduced-motion',Boolean(v));this.renderer?.setReducedMotion(Boolean(v));WIAV.storeSave(this.save);}
    setVolume(v){this.save.settings.masterVolume=Math.max(0,Math.min(1,v));this.audio.setVolumes(this.save.settings);WIAV.storeSave(this.save);}
    handleVisibility(hidden=document.hidden){if(hidden&&this.running&&!this.paused)this.togglePause(true);}
    handleRenderFailure(reason){this.renderFailure=true;this.pausedBeforeRenderFailure=this.paused;if(this.running&&!this.paused)this.togglePause(true);this.ui.showRenderFailure(reason);}
    recoverRenderer(){if(!this.renderer?.recover())return false;this.renderFailure=false;this.ui.hideRenderFailure();if(this.running&&!this.pausedBeforeRenderFailure)this.togglePause(false);return true;}
    debugCompleteStage(){if(!this.game)return;WIAV.debugCompleteStage(this.game);}
    returnTitle(update=true){
      if(this.game){this.save=this.game.save;WIAV.storeSave(this.save);}this.running=false;cancelAnimationFrame(this.frameHandle);this.input?.destroy();this.touch?.hide();this.renderer?.dispose();this.audio.setPaused(true);this.ui.hideGame();this.ui.hideRenderFailure();document.body.classList.remove('playing','paused','render-failed');title?.classList.remove('hidden');
      const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);this.game=null;this.renderer=null;this.input=null;root.__WIAV_GAME__=null;root.__WIAV_RENDERER__=null;root.__WIAV_INPUT__=null;if(update)this.ui.updateTitle(this.save);
    }
  }

  const app=new Application();root.__WIAV_APP__=app;root.__WIAV_BOOTED__=true;
})(globalThis);
