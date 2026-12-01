// READ ME WRONG — deterministic game rules. No rendering, network, or DOM.
export const LABELS = ['LEFT', 'RIGHT', 'AWAY', 'THROUGH'];
export const TITLES = ['First impressions', 'Second thoughts', 'Final say'];
export const RULES = Object.freeze({
  step: 1 / 120, speed: 5.4, acceleration: 38, friction: 36,
  dashSpeed: 17.5, dashDuration: .20, dashCooldown: .68,
  attackDuration: .28, attackCooldown: .45, attackSpeed: 10.2,
  normalRecovery: .94, brokenRecovery: 1.72,
  alpha: .35, decay: .92, minEvidence: 2.5, minBelief: .68, minMargin: .30,
  halfWidth: 8.1, halfDepth: 6.6,
});
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const length = (x, z) => Math.hypot(x, z);
const approach = (v, target, d) => v < target ? Math.min(target, v + d) : Math.max(target, v - d);
const clone = o => JSON.parse(JSON.stringify(o));
const norm = (x, z, fallbackX=0, fallbackZ=1) => { const l = length(x,z); return l>.00001 ? {x:x/l,z:z/l} : {x:fallbackX,z:fallbackZ}; };
const pointSegment = (px,pz,ax,az,bx,bz) => {
  const dx=bx-ax,dz=bz-az,den=dx*dx+dz*dz;
  const t=den>1e-8?clamp(((px-ax)*dx+(pz-az)*dz)/den,0,1):0;
  return length(px-ax-dx*t,pz-az-dz*t);
};
const blankStats = () => ({hits:0,blocks:0,hurt:0,dodges:0,breaks:0,threats:0,committedReads:0,correctReads:0,wrongReads:0,retries:0,bouts:0,escapes:[0,0,0,0],elapsed:0});

export class BeliefModel {
  constructor(data) {
    this.global = [0,0,0,0];
    this.rows = Array.from({length:4},()=>[0,0,0,0]);
    this.previous = null;
    this.observations = 0;
    if (data) this.restore(data);
  }
  distribution(counts) {
    const evidence=counts.reduce((s,v)=>s+v,0);
    const probabilities=counts.map(v=>(v+RULES.alpha)/(evidence+4*RULES.alpha));
    const order=[0,1,2,3].sort((a,b)=>probabilities[b]-probabilities[a]);
    const belief=probabilities[order[0]], margin=belief-probabilities[order[1]];
    return {probabilities,evidence,belief,margin,index:order[0],label:LABELS[order[0]],eligible:evidence>=RULES.minEvidence&&belief>=RULES.minBelief&&margin>=RULES.minMargin};
  }
  predict(round=0) {
    const global=this.distribution(this.global);
    const conditional=this.previous===null?null:this.distribution(this.rows[this.previous]);
    let selected=global, source='habit';
    if (round===1 && conditional?.eligible) { selected=conditional; source='sequence'; }
    if (round>=2 && conditional?.eligible && (!global.eligible||conditional.margin>global.margin+.08)) { selected=conditional; source='sequence'; }
    return {...selected,probabilities:[...selected.probabilities],source,context:this.previous===null?null:LABELS[this.previous],observations:this.observations};
  }
  observe(label) {
    const index=typeof label==='number'?label:LABELS.indexOf(label);
    if(index<0||index>3||!Number.isInteger(index)) return false;
    for(let i=0;i<4;i++) this.global[i]*=RULES.decay;
    this.global[index]+=1;
    if(this.previous!==null) {
      const row=this.rows[this.previous];
      for(let i=0;i<4;i++) row[i]*=RULES.decay;
      row[index]+=1;
    }
    this.previous=index;this.observations++;
    return true;
  }
  serialize() { return {global:[...this.global],rows:this.rows.map(r=>[...r]),previous:this.previous,observations:this.observations}; }
  restore(data) {
    const valid=a=>Array.isArray(a)&&a.length===4&&a.every(v=>Number.isFinite(v)&&v>=0&&v<=10000);
    if(!data||!valid(data.global)||!Array.isArray(data.rows)||data.rows.length!==4||!data.rows.every(valid)) return false;
    this.global=[...data.global];this.rows=data.rows.map(r=>[...r]);
    this.previous=Number.isInteger(data.previous)&&data.previous>=0&&data.previous<4?data.previous:null;
    this.observations=clamp(Number(data.observations)||0,0,1e7);
    return true;
  }
}

export class Duel {
  constructor(settings={}) {
    this.settings={reducedMotion:false,quality:'high',assist:false,showRead:true,...settings};
    this.arena={halfWidth:RULES.halfWidth,halfDepth:RULES.halfDepth};
    this.mode='title';this.time=0;this.matchTime=0;this.round=0;
    this.learner=new BeliefModel();this.stats=blankStats();this.events=[];this.telemetry=[];
    this.threatIndex=0;this.lastEvent=null;this.shake=0;this.impactPause=0;
    this._dashBuffer=0;this._attackBuffer=0;this._lastMove={x:0,z:1};
    this._stepDistance=0;this._rivalStep=0;this._threat=null;this._warmup=1.1;
    this.resetActors();
  }
  resetActors() {
    const hp=this.settings.assist?8:6;
    this.player={x:0,z:3.1,vx:0,vz:0,angle:Math.PI,hp,maxHp:hp,dashTimer:0,attackTimer:0,hitTimer:0,invuln:0,dashCooldown:0,attackCooldown:0};
    const enemyHp=[10,14,18][this.round];
    this.rival={x:0,z:-2.4,vx:0,vz:0,angle:0,hp:enemyHp,maxHp:enemyHp,state:'approach',timer:0,duration:0,confidence:0,prediction:null,source:'habit',learned:false,targetX:0,targetZ:3.1,originX:0,originZ:-2.4,attackX:0,attackZ:-2.4,broken:false,hitTimer:0};
    this._dashBuffer=0;this._attackBuffer=0;this._attackHit=false;this._threat=null;
    this._dashDirection={x:0,z:1};this._attackDirection={x:0,z:-1};
    this._warmup=1.1;this._stepDistance=0;this._rivalStep=0;this.impactPause=0;this.shake=0;
  }
  emit(type,data={}) {
    const event={type,time:this.time,x:this.player.x,z:this.player.z,...data};
    this.events.push(event);this.lastEvent=event;
    return event;
  }
  takeEvents() {const result=this.events;this.events=[];return result;}
  start({keepMemory=false,progress=null}={}) {
    if(!keepMemory) this.learner=new BeliefModel();
    this.round=0;this.matchTime=0;this.stats=blankStats();this.telemetry=[];this.threatIndex=0;this.events=[];
    if(progress&&progress.version===1&&Number.isInteger(progress.nextRound)&&progress.nextRound>=0&&progress.nextRound<3) {
      this.round=progress.nextRound;
      this.learner=new BeliefModel(progress.learner);
      if(progress.stats&&Array.isArray(progress.stats.escapes)&&progress.stats.escapes.length===4) {
        for(const k of Object.keys(this.stats)) {
          if(k==='escapes') this.stats.escapes=progress.stats.escapes.map(v=>clamp(Number(v)||0,0,1e7));
          else if(Number.isFinite(progress.stats[k])) this.stats[k]=clamp(progress.stats[k],0,1e8);
        }
      }
      this.matchTime=this.stats.elapsed;
    }
    this.resetActors();this.mode='playing';this.emit('menu',{kind:'start'});
  }
  nextBout() {
    if(this.mode!=='between'||this.round>=2) return false;
    this.round++;this.resetActors();this.mode='playing';this.emit('menu',{kind:'next'});return true;
  }
  retry(fresh=false) {
    if(!['lost','paused','between','won'].includes(this.mode))return false;
    if(fresh)this.learner=new BeliefModel();
    this.stats.retries++;this.resetActors();this.mode='playing';this.emit('menu',{kind:'retry'});return true;
  }
  pause() {if(this.mode==='playing'){this.mode='paused';this.clearInput();return true;}return false;}
  resume() {if(this.mode==='paused'){this.mode='playing';this.clearInput();return true;}return false;}
  clearInput() {this._dashBuffer=0;this._attackBuffer=0;this.player.vx=0;this.player.vz=0;}
  toTitle() {this.mode='title';this.clearInput();this.events=[];}
  progress() {
    return {version:1,nextRound:this.mode==='between'?this.round+1:this.round,learner:this.learner.serialize(),stats:clone(this.stats)};
  }
  setSettings(next) {Object.assign(this.settings,next);}
  labelDirection(x,z,threat=this._threat) {
    if(!threat)return null;
    const lateral=x*threat.leftX+z*threat.leftZ;
    const depth=x*threat.axisX+z*threat.axisZ;
    return Math.abs(lateral)>Math.abs(depth)?(lateral>=0?'LEFT':'RIGHT'):(depth>=0?'AWAY':'THROUGH');
  }
  directionFor(label,threat=this._threat) {
    if(!threat)return {x:0,z:1};
    if(label==='LEFT')return{x:threat.leftX,z:threat.leftZ};
    if(label==='RIGHT')return{x:-threat.leftX,z:-threat.leftZ};
    if(label==='THROUGH')return{x:-threat.axisX,z:-threat.axisZ};
    return{x:threat.axisX,z:threat.axisZ};
  }
  beginThreat() {
    const p=this.player,e=this.rival, prediction=this.learner.predict(this.round);
    const axis=norm(p.x-e.x,p.z-e.z);
    const frozen={index:++this.threatIndex,round:this.round,predictedAt:this.time,playerX:p.x,playerZ:p.z,
      originX:e.x,originZ:e.z,axisX:axis.x,axisZ:axis.z,leftX:-axis.z,leftZ:axis.x,
      prediction:prediction.label,probabilities:[...prediction.probabilities],belief:prediction.belief,
      evidence:prediction.evidence,margin:prediction.margin,context:prediction.context,source:prediction.source,
      confident:prediction.eligible,observed:null,observedAt:null,hit:false,completed:false};
    this._threat=frozen;
    const dir=this.directionFor(prediction.label,frozen);
    const reach=prediction.eligible?3.05:0;
    frozen.targetX=clamp(p.x+dir.x*reach,-RULES.halfWidth+.6,RULES.halfWidth-.6);
    frozen.targetZ=clamp(p.z+dir.z*reach,-RULES.halfDepth+.6,RULES.halfDepth-.6);
    e.targetX=frozen.targetX;e.targetZ=frozen.targetZ;e.originX=e.x;e.originZ=e.z;e.attackX=e.x;e.attackZ=e.z;
    e.confidence=prediction.belief;e.prediction=prediction.label;e.source=prediction.source;e.learned=prediction.eligible;e.broken=false;
    e.angle=Math.atan2(frozen.targetX-e.x,frozen.targetZ-e.z);
    e.vx=0;e.vz=0;
    this.changeRival('prepare',[.65,.54,.45][this.round]+(this.settings.assist?.22:0));
    this.stats.threats++;
    if(prediction.eligible)this.stats.committedReads++;
    this.emit('study',{confidence:e.confidence,prediction:e.prediction,learned:e.learned,source:e.source});
  }
  changeRival(state,duration) {this.rival.state=state;this.rival.timer=duration;this.rival.duration=duration;}
  observeResponse(x,z) {
    const t=this._threat;
    if(!t||t.completed||t.observed||!['prepare','commit','strike'].includes(this.rival.state))return;
    const label=this.labelDirection(x,z,t);
    t.observed=label;t.observedAt=this.time;
  }
  completeThreat() {
    const t=this._threat,e=this.rival;
    if(!t||t.completed)return;
    // Walking counts only if the displacement came from active movement before a hit.
    if(!t.observed&&!t.hit&&t.walkX!==undefined&&length(t.walkX,t.walkZ)>.95) {
      t.observed=this.labelDirection(t.walkX,t.walkZ,t);t.observedAt=this.time;
    }
    t.completed=true;t.completedAt=this.time;
    const broken=t.confident&&t.observed!==null&&t.observed!==t.prediction&&!t.hit;
    t.broken=broken;t.missed=!t.hit;
    if(t.observed!==null) {
      this.learner.observe(t.observed);
      this.stats.escapes[LABELS.indexOf(t.observed)]++;
      if(t.confident){if(t.observed===t.prediction)this.stats.correctReads++;else this.stats.wrongReads++;}
    }
    this.telemetry.push(clone(t));
    if(this.telemetry.length>600)this.telemetry.shift();
    e.broken=broken;
    if(broken) {
      this.stats.breaks++;this.shake=.35;
      this.changeRival('stunned',RULES.brokenRecovery);
      this.emit('readBroken',{x:e.x,z:e.z,confidence:t.belief,prediction:t.prediction,actual:t.observed,source:t.source});
    } else {
      this.changeRival('recover',RULES.normalRecovery+(this.settings.assist?.18:0));
      this.emit('opening',{x:e.x,z:e.z,hit:t.hit});
    }
    e.vx=0;e.vz=0;
  }
  dash(mx,mz) {
    const p=this.player;
    const input=length(mx,mz)>.1?norm(mx,mz):norm(this._lastMove.x,this._lastMove.z);
    this._dashDirection=input;
    p.dashTimer=RULES.dashDuration;p.dashCooldown=RULES.dashCooldown;p.invuln=Math.max(p.invuln,.18);
    p.attackTimer=0;p.angle=Math.atan2(input.x,input.z);
    this.stats.dodges++;this.observeResponse(input.x,input.z);
    this.emit('dash',{actor:'player',dx:input.x,dz:input.z});
  }
  strike() {
    const p=this.player,e=this.rival,dir=norm(e.x-p.x,e.z-p.z);
    this._attackDirection=dir;this._attackHit=false;
    p.attackTimer=RULES.attackDuration;p.attackCooldown=RULES.attackCooldown;p.angle=Math.atan2(dir.x,dir.z);
    this.emit('strike',{actor:'player',dx:dir.x,dz:dir.z});
  }
  tryPlayerHit() {
    const p=this.player,e=this.rival;
    if(this._attackHit||p.attackTimer<=.07||e.state==='down'||length(p.x-e.x,p.z-e.z)>1.92)return;
    this._attackHit=true;
    if(e.state==='recover'||e.state==='stunned') {
      const damage=e.broken?2:1;
      e.hp=Math.max(0,e.hp-damage);e.hitTimer=.25;this.stats.hits++;this.impactPause=.042;this.shake=e.broken?.7:.4;
      this.emit('hit',{x:e.x,z:e.z,actor:'rival',power:damage,broken:e.broken});
      const dir=this._attackDirection;e.x+=dir.x*.26;e.z+=dir.z*.26;
      if(!e.broken)e.timer=Math.min(e.timer,.12);
      if(e.hp<=0) this.winBout();
    } else {
      this.stats.blocks++;this.shake=.1;
      this.emit('block',{x:e.x,z:e.z,actor:'rival'});
      p.x-=this._attackDirection.x*.16;p.z-=this._attackDirection.z*.16;
    }
  }
  hurtPlayer() {
    const p=this.player,t=this._threat;
    if(p.invuln>0||t?.hit||this.mode!=='playing')return false;
    p.hp=Math.max(0,p.hp-1);p.hitTimer=.3;p.invuln=.82;p.attackTimer=0;
    this.stats.hurt++;this.shake=.75;this.impactPause=.045;
    if(t)t.hit=true;
    this.emit('hurt',{actor:'player',power:1});
    if(p.hp<=0){this.mode='lost';this.completeThreat();this.clearInput();this.emit('loss');}
    return true;
  }
  winBout() {
    const e=this.rival;e.state='down';e.timer=0;e.broken=false;this.stats.bouts++;
    this.mode=this.round===2?'won':'between';
    this.clearInput();this.emit(this.mode==='won'?'matchWin':'boutWin',{round:this.round});
  }
  step(dt,input={}) {
    if(!Number.isFinite(dt)||dt<=0)return;
    dt=Math.min(dt,.05);
    if(this.mode==='paused')return;
    this.time+=dt;
    if(this.mode!=='playing'){this.player.hitTimer=Math.max(0,this.player.hitTimer-dt);this.rival.hitTimer=Math.max(0,this.rival.hitTimer-dt);return;}
    let mx=Number(input.mx)||0,mz=Number(input.mz)||0;
    const mlen=length(mx,mz);if(mlen>1){mx/=mlen;mz/=mlen;}
    if(input.dash)this._dashBuffer=.12;
    if(input.attack)this._attackBuffer=.12;
    if(this.impactPause>0){this.impactPause=Math.max(0,this.impactPause-dt);return;}
    this.matchTime+=dt;this.stats.elapsed=this.matchTime;this.shake=Math.max(0,this.shake-dt*4);
    const p=this.player,e=this.rival;
    p.invuln=Math.max(0,p.invuln-dt);p.hitTimer=Math.max(0,p.hitTimer-dt);e.hitTimer=Math.max(0,e.hitTimer-dt);
    p.dashCooldown=Math.max(0,p.dashCooldown-dt);p.attackCooldown=Math.max(0,p.attackCooldown-dt);
    this._dashBuffer=Math.max(0,this._dashBuffer-dt);this._attackBuffer=Math.max(0,this._attackBuffer-dt);
    if(mlen>.1)this._lastMove=norm(mx,mz);
    if(this._dashBuffer>0&&p.dashCooldown<=0){this.dash(mx,mz);this._dashBuffer=0;}
    if(this._attackBuffer>0&&p.attackCooldown<=0&&p.dashTimer<=.035){this.strike();this._attackBuffer=0;}
    const oldX=p.x,oldZ=p.z;
    const wasDashing=p.dashTimer>0;
    if(wasDashing) {
      const elapsed=RULES.dashDuration-p.dashTimer;
      const speed=RULES.dashSpeed*(1-.25*clamp(elapsed/RULES.dashDuration,0,1));
      p.vx=this._dashDirection.x*speed;p.vz=this._dashDirection.z*speed;
      p.dashTimer=Math.max(0,p.dashTimer-dt);
    } else if(p.attackTimer>.12) {
      p.vx=this._attackDirection.x*RULES.attackSpeed;p.vz=this._attackDirection.z*RULES.attackSpeed;
    } else {
      const acceleration=mlen>.1?RULES.acceleration:RULES.friction;
      // Vector acceleration preserves equal cardinal and diagonal response.
      const targetX=mx*RULES.speed,targetZ=mz*RULES.speed;
      const dx=targetX-p.vx,dz=targetZ-p.vz,d=length(dx,dz),amount=acceleration*dt;
      if(d<=amount){p.vx=targetX;p.vz=targetZ;}else{p.vx+=dx/d*amount;p.vz+=dz/d*amount;}
      if(mlen>.1)p.angle=Math.atan2(mx,mz);
      else if(length(p.vx,p.vz)<.3)p.angle=Math.atan2(e.x-p.x,e.z-p.z);
    }
    p.x=clamp(p.x+p.vx*dt,-RULES.halfWidth+.4,RULES.halfWidth-.4);
    p.z=clamp(p.z+p.vz*dt,-RULES.halfDepth+.4,RULES.halfDepth-.4);
    // The burst has a definite landing; uncommanded residual speed must not
    // silently extend it beyond the destination the rival has learned.
    if(wasDashing&&p.dashTimer===0){p.vx=mx*RULES.speed;p.vz=mz*RULES.speed;}
    // Solid sporting contact for ordinary movement and strikes. A live dash
    // deliberately keeps the through-line escape available.
    if(!wasDashing&&e.state!=='strike') {
      const separation=length(p.x-e.x,p.z-e.z);
      if(separation<1.24) {
        const outward=norm(p.x-e.x,p.z-e.z,oldX-e.x,oldZ-e.z);
        const safe=norm(outward.x,outward.z,0,1);
        p.x=e.x+safe.x*1.24;p.z=e.z+safe.z*1.24;
        const boundX=RULES.halfWidth-.4,boundZ=RULES.halfDepth-.4;
        if(Math.abs(p.x)>boundX||Math.abs(p.z)>boundZ){
          // At a wall, slide to the nearest feasible point on the contact
          // boundary rather than letting separation push the player outside.
          let best=null,bestCost=Infinity;
          for(let i=0;i<48;i++){
            const angle=i*Math.PI/24,x=e.x+Math.cos(angle)*1.24,z=e.z+Math.sin(angle)*1.24;
            if(Math.abs(x)>boundX||Math.abs(z)>boundZ)continue;
            const cost=(x-oldX)**2+(z-oldZ)**2;
            if(cost<bestCost){bestCost=cost;best={x,z};}
          }
          if(best){p.x=best.x;p.z=best.z;}
        }
      }
    }
    p.x=clamp(p.x,-RULES.halfWidth+.4,RULES.halfWidth-.4);
    p.z=clamp(p.z,-RULES.halfDepth+.4,RULES.halfDepth-.4);
    if(p.x===-RULES.halfWidth+.4||p.x===RULES.halfWidth-.4)p.vx=0;
    if(p.z===-RULES.halfDepth+.4||p.z===RULES.halfDepth-.4)p.vz=0;
    const t=this._threat;
    if(t&&!t.completed&&!t.hit&&!t.observed&&mlen>.1&&['prepare','commit','strike'].includes(e.state)) {
      t.walkX=(t.walkX||0)+(p.x-oldX);t.walkZ=(t.walkZ||0)+(p.z-oldZ);
    }
    if(p.dashTimer<=0&&p.attackTimer<=0) {
      this._stepDistance+=length(p.x-oldX,p.z-oldZ);
      if(this._stepDistance>.9){this._stepDistance=0;this.emit('step',{actor:'player',speed:length(p.vx,p.vz)});}
    }
    if(p.attackTimer>0){this.tryPlayerHit();p.attackTimer=Math.max(0,p.attackTimer-dt);}
    if(this.mode!=='playing')return;
    if(this._warmup>0){this._warmup-=dt;return;}
    this.updateRival(dt);
    e.x=clamp(e.x,-RULES.halfWidth+.5,RULES.halfWidth-.5);e.z=clamp(e.z,-RULES.halfDepth+.5,RULES.halfDepth-.5);
  }
  updateRival(dt) {
    const p=this.player,e=this.rival;
    if(e.state==='approach') {
      const delta=norm(p.x-e.x,p.z-e.z),dist=length(p.x-e.x,p.z-e.z);
      e.angle=Math.atan2(delta.x,delta.z);e.broken=false;
      if(dist<4.6){this.beginThreat();return;}
      const speed=dist>7?6.2:4.4+this.round*.25;
      e.vx=delta.x*speed;e.vz=delta.z*speed;e.x+=e.vx*dt;e.z+=e.vz*dt;
      this._rivalStep+=speed*dt;
      if(this._rivalStep>.95){this._rivalStep=0;this.emit('step',{x:e.x,z:e.z,actor:'rival',speed});}
      return;
    }
    e.timer-=dt;
    if(e.state==='prepare'&&e.timer<=0) {
      this.changeRival('commit',[.44,.38,.34][this.round]+(this.settings.assist?.12:0));
      this.emit('commit',{x:e.x,z:e.z,actor:'rival',confidence:e.confidence,prediction:e.prediction,learned:e.learned});
      return;
    }
    if(e.state==='commit'&&e.timer<=0) {
      e.attackX=e.x;e.attackZ=e.z;
      this.changeRival('strike',e.learned?.29:.25);
      if(this._threat)this._threat.strikeAt=this.time;
      return;
    }
    if(e.state==='strike') {
      const oldX=e.x,oldZ=e.z;
      const progress=clamp(1-e.timer/e.duration,0,1),ease=1-Math.pow(1-progress,2);
      e.x=e.attackX+(e.targetX-e.attackX)*ease;e.z=e.attackZ+(e.targetZ-e.attackZ)*ease;
      e.vx=(e.x-oldX)/dt;e.vz=(e.z-oldZ)/dt;
      if(pointSegment(p.x,p.z,oldX,oldZ,e.x,e.z)<1.03)this.hurtPlayer();
      if(this.mode!=='playing')return;
      if(e.timer<=0)this.completeThreat();
      return;
    }
    if((e.state==='recover'||e.state==='stunned')&&e.timer<=0) {
      e.broken=false;e.learned=false;e.confidence=0;e.prediction=null;
      this.changeRival('approach',0);
    }
  }
}

// Reproducible test driver, deliberately obeying the same input/rules as the player.
export function sparringInput(sim, policy='condition') {
  const p=sim.player,e=sim.rival,t=sim._threat;
  if(sim.mode!=='playing')return{};
  if(e.state==='recover'||e.state==='stunned') {
    const d=norm(e.x-p.x,e.z-p.z);
    return{mx:d.x,mz:d.z,attack:p.attackCooldown<=0&&length(e.x-p.x,e.z-p.z)<5};
  }
  if(e.state==='prepare'||e.state==='commit') {
    let label='LEFT';
    if(policy==='alternate')label=sim.threatIndex%2?'LEFT':'RIGHT';
    if(policy==='condition'&&t?.confident)label=t.prediction==='LEFT'?'RIGHT':'LEFT';
    const d=sim.directionFor(label,t);
    // Dodge late in preparation, allowing a normal strike window afterward.
    const ready=e.state==='commit'&&e.timer<Math.min(.27,e.duration-.04)&&!t?.observed;
    return{mx:ready?d.x:0,mz:ready?d.z:0,dash:ready};
  }
  if(e.state==='strike')return{};
  const d=norm(e.x-p.x,e.z-p.z);
  if(length(e.x-p.x,e.z-p.z)>3.2)return{mx:d.x,mz:d.z};
  return{};
}
