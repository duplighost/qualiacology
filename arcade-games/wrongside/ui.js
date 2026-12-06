import { LEVELS, formatTime, medalFor } from './levels.js';
import { guidanceFor, actionLabel } from './coaching.js';
const $ = id => document.getElementById(id);
const activeModes = new Set(['play','inspect','clear','ending']);
export class GameUI {
  constructor(action) {
    this.action=action; this.lastHint=''; this.progress=0; this.toastTimer=0; this.guides=true;
    const buttons={
      'start-button':'start','title-chapters':'chapters','title-settings':'settings',
      'resume-button':'resume','restart-button':'restart','pause-chapters':'chapters',
      'pause-settings':'settings','menu-button':'title','settings-back':'back',
      'chapters-back':'back','next-button':'next','retry-button':'retry',
      'explore-button':'explore','clear-dismiss':'explore','ending-chapters':'chapters',
      'pause-button':'pause','mute-button':'mute','reload-button':'reload',
      'return-button':'return','pause-return':'return','pause-next':'next',
      'download-button':'download','pause-download':'download'
    };
    for(const [id,a] of Object.entries(buttons)) $(id).addEventListener('click',()=>action(a));
    for(const id of ['volume','music-volume','quality','reduced-motion','landing-guides','show-timer','haptics','touch-controls'])
      $(id).addEventListener('input',e=>action('setting',{id,value:e.target.type==='checkbox'?e.target.checked:e.target.value}));
  }
  menuMove(delta) {
    const panel=document.querySelector('.screen:not([hidden])'); if(!panel)return;
    const controls=[...panel.querySelectorAll('button:not(:disabled),input,select')].filter(el=>!el.closest('[hidden]')&&el.getClientRects().length); if(!controls.length)return;
    const current=controls.indexOf(document.activeElement);
    controls[(current+delta+controls.length)%controls.length].focus({preventScroll:false});
  }
  menuAdjust(direction) {
    const el=document.activeElement;
    if(el?.type==='range'){direction>0?el.stepUp():el.stepDown();el.dispatchEvent(new Event('input',{bubbles:true}));}
    else if(el?.tagName==='SELECT'){el.selectedIndex=Math.max(0,Math.min(el.options.length-1,el.selectedIndex+direction));el.dispatchEvent(new Event('input',{bubbles:true}));}
  }
  menuConfirm(){const el=document.activeElement;if(el?.tagName==='BUTTON'||el?.type==='checkbox')el.click();}
  ready(){ $('loading').hidden=true; }
  screen(mode,showTouch=false) {
    document.body.dataset.mode=mode;
    document.querySelectorAll('.screen').forEach(el=>el.hidden=true);
    const id={title:'title-screen',pause:'pause-screen',settings:'settings-screen',chapters:'chapters-screen',clear:'clear-screen',ending:'ending-screen',error:'error-screen'}[mode];
    if(id)$(id).hidden=false;
    $('hud').hidden=!activeModes.has(mode);
    $('touch').hidden=!['play','clear','ending'].includes(mode)||!showTouch;
    document.body.classList.toggle('touch-visible',showTouch);
    if(id && !['clear','ending'].includes(mode))requestAnimationFrame(()=>[...$(id).querySelectorAll('button:not(:disabled)')].find(el=>!el.closest('[hidden]')&&el.getClientRects().length)?.focus({preventScroll:true}));
  }
  startRun(){this.progress=0;this.lastHint='';$('hint').replaceChildren();$('route-progress-fill').style.width='0%';clearTimeout(this.toastTimer);$('toast').hidden=true;}
  settings(s) {
    this.touch=s.touch; this.guides=s.guides; this.showTimer=s.showTimer;
    $('volume').value=s.volume; $('music-volume').value=s.music; $('quality').value=s.quality;
    $('reduced-motion').checked=s.reducedMotion; $('touch-controls').checked=s.touch;
    $('landing-guides').checked=s.guides; $('show-timer').checked=s.showTimer; $('haptics').checked=s.haptics;
    $('run-time').hidden=!s.showTimer;
    $('title-move-key').textContent=s.touch?'LEFT / RIGHT':'A D';
    $('title-turn-key').textContent=s.touch?'TURN':'SPACE';
    $('title-grip-key').textContent=s.touch?'GRIP':'SHIFT';
    document.querySelector('.title-footer').textContent=s.touch?'TWO THUMBS. SIX CHAMBERS. YOUR WAY THROUGH.':'ONE FILE. OPEN IT IN YOUR BROWSER. KEEP IT.';
    this.lastHint=null; this.mute(s.muted);
  }
  mute(m){$('speaker-icon').textContent=m?'×':'♪';$('mute-button').setAttribute('aria-label',m?'Unmute audio':'Mute audio');$('mute-button').title=m?'Unmute audio':'Mute audio';}
  title(unlocked){$('start-button').textContent=unlocked>0?'Keep going':'Get moving';}
  pause(state,index){$('pause-next').hidden=!state?.completed||index===5;$('pause-return').textContent=state?.checkpoint?.name?'Return to '+state.checkpoint.name.toLowerCase():'Return to the starting curve';}
  touchContext(state){
    const button=document.querySelector('[data-touch="flip"]'),grounded=state.player.grounded;
    const combo=grounded&&guidanceFor(state)?.action==='turnPeel';
    const label=grounded?(combo?'TURN + PEEL':'TURN'):'CATCH';
    if(button.textContent!==label)button.textContent=label;
    button.dataset.combo=combo?'turnPeel':'';
    button.setAttribute('aria-label',combo?'Turn and peel together':grounded?'Turn through the shell':'Arm the next catch');
  }
  hud(state,index,device=null) {
    $('chapter-number').textContent=String(index+1).padStart(2,'0')+' / 06';
    $('chapter-title').textContent=state.level.name;
    $('run-time').textContent=formatTime(state.completed?state.completionTime:state.elapsed);
    const p=state.player;
    const face=p.grounded?(p.side<0?'inside':'outside'):'free';
    $('contact-state').dataset.face=face;
    $('contact-state').textContent=p.grounded?(p.grip?'GRIP · ':'')+(p.side<0?'INSIDE':'OUTSIDE'):p._catchAssist>0?'CATCH READY':p.grip?'GRIP · IN FLIGHT':'IN FLIGHT';
    const route=state.level.route||[];
    const at=route.indexOf(p.surfaceId),surface=state.level.surfaces.find(s=>s.id===p.surfaceId);
    if(at>=0)this.progress=Math.max(this.progress,(at+(surface?.driveSign===-1?1-p.u:p.u))/Math.max(1,route.length));
    if(state.completed)this.progress=1;
    $('route-progress-fill').style.width=(Math.min(1,this.progress)*100).toFixed(1)+'%';
    let guide=this.guides?guidanceFor(state):null;
    const kind=device||(this.touch?'touch':'keyboard');
    if(guide?.action==='turnPeel'&&kind==='touch')guide={...guide,text:'Tap TURN + PEEL, then hold GRIP in flight.'};
    const key=guide?actionLabel(guide.action,kind):'';
    const signature=guide?key+'|'+guide.text+'|'+guide.urgent:'';
    if(signature!==this.lastHint){
      $('hint').replaceChildren();
      if(guide){const k=document.createElement('kbd');k.textContent=key;const t=document.createElement('span');t.textContent=guide.text;$('hint').append(k,t);}
      $('hint').classList.toggle('urgent',!!guide?.urgent);this.lastHint=signature;
    }
  }
  toast(text,kind='info',duration=2400){
    clearTimeout(this.toastTimer);const el=$('toast');el.textContent=text;el.dataset.kind=kind;el.hidden=false;
    this.toastTimer=setTimeout(()=>{el.hidden=true;},duration);
  }
  events(events){
    for(const e of events){
      if(e.type==='checkpoint')this.toast('Safe return · '+(e.checkpointName||e.name||'this curve'),'checkpoint',2300);
      else if(e.type==='recover')this.toast(e.checkpointName?'Back to '+e.checkpointName.toLowerCase()+'.':'Back on the curve. Keep trying.','recover',1600);
      else if(e.type==='latch')this.toast('That opening stays.','latch',1800);
    }
  }
  downloading(b){for(const id of ['download-button','pause-download']){$(id).disabled=b;$(id).textContent=b?'Preparing your copy…':id==='download-button'?'Download & play offline':'Download offline copy';}}
  chapters(save){
    const host=$('chapter-list');host.replaceChildren();
    LEVELS.forEach((level,index)=>{
      const b=document.createElement('button');b.className='chapter-button';b.disabled=index>save.unlocked;
      b.setAttribute('aria-label',(index+1)+'. '+level.name+(b.disabled?', locked':''));
      const num=document.createElement('span');num.className='chapter-index';num.textContent=String(index+1).padStart(2,'0');
      const main=document.createElement('span');main.className='chapter-main';const name=document.createElement('strong');name.textContent=level.name;const detail=document.createElement('span');detail.textContent=level.subtitle;main.append(name,detail);
      const best=document.createElement('span');best.className='chapter-best';best.textContent=b.disabled?'LOCKED':save.best[level.id]?formatTime(save.best[level.id]):'OPEN';
      b.append(num,main,best);b.addEventListener('click',()=>this.action('chapter',index));host.append(b);
    });
  }
  clear(state,index,isRecord,qa=false){
    clearTimeout(this.toastTimer);$('toast').hidden=true;
    $('clear-eyebrow').textContent=String(index+1).padStart(2,'0')+' / 06 · OPEN';
    $('clear-title').textContent=['A new angle.','Well, underneath.','You moved it.','Beautiful leverage.','Still unfinished.'][index]||'Through.';
    $('clear-subtitle').textContent=state.level.subtitle;
    $('clear-time').textContent=formatTime(state.completionTime);$('clear-medal').textContent=medalFor(state.level,state.completionTime);
    const returns=state.recoveries===0?'no returns':state.recoveries+' '+(state.recoveries===1?'return':'returns');
    $('clear-record').textContent=qa?'Input replay · player records unchanged.':(isRecord?'Personal best · ':'')+state.stats.flips+' turns · '+returns;
    $('next-button').textContent='Next: '+(LEVELS[index+1]?.name||'The opening');
    document.querySelector('.result-key').textContent=this.touch?'YOU CAN STILL MOVE':'ENTER / START · NEXT CHAMBER';
  }
  ending(save,qa=false){
    clearTimeout(this.toastTimer);$('toast').hidden=true;
    const total=LEVELS.reduce((sum,l)=>sum+(save.best[l.id]||0),0);
    $('ending-stats').textContent=qa?'Input replay complete. Player records were not changed.':'Six chambers opened. Best combined time: '+formatTime(total)+'. Every chamber is yours to revisit.';
  }
  error(message){$('error-text').textContent=message;this.ready();this.screen('error');}
}
