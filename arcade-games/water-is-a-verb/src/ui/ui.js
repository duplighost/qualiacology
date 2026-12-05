(function attachGameUI(root){
  const WIAV=root.WIAV||={};
  const q=(id)=>root.document.getElementById(id);
  class GameUI{
    constructor(callbacks={}){
      this.callbacks=callbacks;this.toastUntil=0;this.lastStatus='';
      this.hud=q('hud');this.chapter=q('chapter-name');this.catchment=q('catchment-progress');this.subtitle=q('chapter-subtitle');this.flow=q('flow-fill');this.flowText=q('flow-text');this.continuity=q('continuity-state');this.score=q('score-value');this.grade=q('grade-value');this.message=q('tutorial-message');
      this.pause=q('pause-screen');this.stage=q('stage-complete-screen');this.ending=q('ending-screen');this.renderStatus=q('render-status-screen');this.renderStatusCopy=q('render-status-copy');this.stageTitle=q('stage-complete-title');this.stageScore=q('stage-complete-score');this.stageGrade=q('stage-complete-grade');
      q('resume-button')?.addEventListener('click',()=>callbacks.onResume?.());q('restart-button')?.addEventListener('click',()=>callbacks.onRestart?.());q('return-title-button')?.addEventListener('click',()=>callbacks.onTitle?.());q('next-stage-button')?.addEventListener('click',()=>callbacks.onNextStage?.());q('ending-endless-button')?.addEventListener('click',()=>callbacks.onEndless?.());q('ending-title-button')?.addEventListener('click',()=>callbacks.onTitle?.());
      q('retry-renderer-button')?.addEventListener('click',()=>callbacks.onRetryRenderer?.());
      q('quality-select')?.addEventListener('change',(e)=>callbacks.onQuality?.(e.target.value));q('reduced-motion')?.addEventListener('change',(e)=>callbacks.onReducedMotion?.(e.target.checked));q('master-volume')?.addEventListener('input',(e)=>callbacks.onVolume?.(Number(e.target.value)));
    }
    configure(settings={}){const quality=q('quality-select'),motion=q('reduced-motion'),volume=q('master-volume');if(quality)quality.value=settings.quality||'auto';if(motion)motion.checked=Boolean(settings.reducedMotion);if(volume)volume.value=String(settings.masterVolume??.78);root.document.body.classList.toggle('reduced-motion',Boolean(settings.reducedMotion));}
    showGame(){if(this.hud)this.hud.hidden=false;if(this.pause)this.pause.hidden=true;if(this.stage)this.stage.hidden=true;if(this.ending)this.ending.hidden=true;}
    hideGame(){if(this.hud)this.hud.hidden=true;if(this.pause)this.pause.hidden=true;if(this.stage)this.stage.hidden=true;if(this.ending)this.ending.hidden=true;}
    setPaused(paused){if(this.pause)this.pause.hidden=!paused;root.document.body.classList.toggle('paused',paused);}
    showStageComplete(game){if(!this.stage)return;this.stage.hidden=false;this.stageTitle.textContent=`${game.stage.name} became water`;this.stageScore.textContent=Math.round(game.score.total).toLocaleString();this.stageGrade.textContent=game.score.grade;}
    hideStageComplete(){if(this.stage)this.stage.hidden=true;}
    showEnding(){if(this.hud)this.hud.hidden=true;if(this.stage)this.stage.hidden=true;if(this.ending)this.ending.hidden=false;}
    showRenderFailure(reason='The rendering surface was interrupted.'){if(this.renderStatusCopy)this.renderStatusCopy.textContent=`${reason} Your river is still here.`;if(this.renderStatus)this.renderStatus.hidden=false;root.document.body.classList.add('render-failed');}
    hideRenderFailure(){if(this.renderStatus)this.renderStatus.hidden=true;root.document.body.classList.remove('render-failed');}
    toast(text,duration=2600){if(!this.message)return;this.message.textContent=text;this.message.classList.add('visible');this.toastUntil=performance.now()+duration;}
    update(game){
      if(!game)return;const active=Math.min(game.catchments.activeIndex+1,game.catchments.items.length);
      if(this.chapter)this.chapter.textContent=game.stage.name;if(this.subtitle)this.subtitle.textContent=game.stage.subtitle;if(this.catchment)this.catchment.textContent=`Catchment ${active} / ${game.catchments.items.length}`;
      if(this.flow){this.flow.style.transform=`scaleX(${Math.max(.02,game.player.flow)})`;this.flow.setAttribute('aria-valuenow',String(Math.round(game.player.flow*100)));}if(this.flowText)this.flowText.textContent=`${Math.round(game.player.flow*100)}%`;
      if(this.continuity){const behind=Math.max(0,game.trail.totalLength-game.trail.waterDistance);this.continuity.textContent=game.status==='recovering'?'Channel reforming':game.trail.broken?'Channel broken':`Water ${behind.toFixed(1)}m behind`;this.continuity.dataset.state=game.trail.broken?'broken':'alive';}
      if(this.score)this.score.textContent=Math.round(game.score.total).toLocaleString();if(this.grade)this.grade.textContent=game.score.grade;
      if(this.message&&this.toastUntil&&performance.now()>this.toastUntil){this.message.classList.remove('visible');this.toastUntil=0;}
      if(game.stageIndex===0&&game.elapsed<4&&!this.toastUntil)this.toast('MOVE — carve a channel the rain can follow',3200);
      else if(game.stageIndex===0&&game.elapsed>4&&game.elapsed<8&&!this.toastUntil)this.toast('The bright waterhead follows your exact line',2800);
      if(game.status==='recovering'&&this.lastStatus!=='recovering')this.toast('Continuity lost — returning to living ground',1500);
      if(game.catchments.justHydrated)this.toast('The world remembers',1800);
      this.lastStatus=game.status;
    }
    updateTitle(save){
      const continueButton=q('continue-button'),endless=q('endless-button');const hasProgress=(save.highestUnlockedChapter||0)>0||Object.keys(save.bestScores||{}).length>0;
      if(continueButton){continueButton.disabled=!hasProgress;continueButton.textContent=hasProgress?`Continue — ${WIAV.STAGES[save.highestUnlockedChapter]?.name||'RED CANOPY'}`:'Continue';}
      if(endless){endless.disabled=!save.endlessUnlocked;endless.textContent=save.endlessUnlocked?'Endless River':'Endless — locked';}
    }
  }
  WIAV.GameUI=GameUI;
})(globalThis);
