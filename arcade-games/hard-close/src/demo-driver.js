/**
 * Visible demonstration / regression driver for HARD CLOSE.
 * Browser-safe, with no DOM, storage, timers, imports, or simulation mutations.
 *
 * const driver = createRouteDriver({edgePosition, edgeVelocity});
 * // Optional complete door-return demonstration, using real physics helpers:
 * // createRouteDriver({edgePosition,edgeVelocity,launchVelocity,physics:PHYSICS,fastReturn:true});
 * driver.reset(sim); // resets driver state only
 * sim.update(dt, driver.nextInput(sim));
 *
 * The caller must label demonstrations, keep them out of personal bests and
 * saves, and allow cancellation. This module never changes game results.
 */
export function createRouteDriver({edgePosition,edgeVelocity,launchVelocity=null,physics=null,fastReturn=false}) {
  if(typeof edgePosition!=='function'||typeof edgeVelocity!=='function')throw new TypeError('Route driver needs the simulation edge helpers');
  if(fastReturn&&(typeof launchVelocity!=='function'||!physics))throw new TypeError('Fast return needs launchVelocity and physics');
  return new RouteDriver(edgePosition,edgeVelocity,{launchVelocity,physics,fastReturn});
}

const neutral=()=>({x:0,z:0,grip:false,gripPressed:false,gripReleased:false,brake:false});
const toward=(p,x,z)=>{const dx=x-p.x,dz=z-p.z,n=Math.max(.01,Math.hypot(dx,dz));return {x:dx/n,z:dz/n};};
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const unit=(x,z)=>{const n=Math.max(1,Math.hypot(x,z));return {x:x/n,z:z/n};};

class RouteDriver {
  constructor(edgePosition,edgeVelocity,options){this.edgePosition=edgePosition;this.edgeVelocity=edgeVelocity;this.options=options;this.reset();}
  reset(sim=null){
    this.sim=sim;this.initialized=false;this.stage='approach';this.doorIndex=0;this.returnIndex=0;this.backSwing=false;this.previousGrip=false;this.failure=null;this.done=false;this.history=[];this.returnPoints=[];this.stageStarted=0;this.initialFalls=0;this.fast=null;
    if(sim)this.initialize(sim);
  }
  initialize(sim){
    const s=sim.state,p=s.player;this.sim=sim;this.initialized=true;this.initialFalls=s.falls;this.stageStarted=s.time;
    for(const section of [...sim.level.sections].reverse()){
      const b=sim.level.doors.find(d=>d.section===section.id&&d.id.endsWith('b'));
      const shift=b?.axis==='x'?b.x:(b?.x??6)-6;
      this.returnPoints.push({x:shift+8,z:section.startZ+50},{x:shift+8,z:section.startZ+30},{x:-8,z:section.startZ+26.5},{x:-8,z:section.startZ+7});
    }
    this.returnPoints.push({x:0,z:-10});
    if(s.phase==='return'){
      this.stage='return';
      const next=this.returnPoints.findIndex(point=>point.z<p.z-.5);
      this.returnIndex=next<0?this.returnPoints.length-1:next;
    }else{
      const index=sim.level.doors.findIndex(d=>d.z+d.r>=p.z-1&&d.section>=s.sectionIndex);
      this.doorIndex=Math.max(0,index);
    }
    this.record(s,'initialized');
  }
  record(s,event,extra={}){this.history.push({event,stage:this.stage,t:+s.runTime.toFixed(3),...extra});if(this.history.length>160)this.history.shift();}
  changeStage(s,stage){this.stage=stage;this.stageStarted=s.time;}
  angle(d){return d.axis==='x'?d.angle:(d.angle-(d.forwardSign<0?Math.PI:0))*d.forwardSign;}
  pump(d,direction=1){
    if(d.axis==='x')return {x:0,z:direction};
    const tangent=this.edgeVelocity({...d,omega:d.forwardSign*direction});return {x:tangent.x/d.r,z:tangent.z/d.r};
  }
  fail(s,message){this.failure=message;this.record(s,'failed',{message});return neutral();}
  getStatus(){return {stage:this.stage,doorIndex:this.doorIndex,returnIndex:this.returnIndex,done:this.done||this.sim?.state.mode==='won',failed:!!this.failure,message:this.failure,fastReturnActive:!!this.fast,returnStage:this.fast?.stage??null,returnSection:this.fast?.section??null,returnPairs:this.fast?.pairs.map(pair=>({...pair}))??[]};}
  nextInput(sim){
    if(!this.initialized)this.initialize(sim);
    const s=sim.state,p=s.player;
    if(s.mode==='won'){this.done=true;return neutral();}
    if(s.mode!=='playing'||this.failure)return neutral();
    if(s.falls>this.initialFalls)return this.fail(s,'A transfer failed; the demonstration did not conceal or skip the retry.');
    if(!this.fast&&s.time-this.stageStarted>18)return this.fail(s,`No progress during ${this.stage}.`);
    if(s.phase==='return'&&this.stage!=='return'){
      this.changeStage(s,'return');this.record(s,'turnaround');
      // A restored/checkpoint return always uses the established service route.
      // Fast return starts only while still holding the actual turnaround drive.
      if(this.options.fastReturn&&p.attached==='main-drive')this.fast=new FastReturn(this,sim);
    }
    const d=s.doors[this.doorIndex];
    let input={x:0,z:0,grip:false,brake:false};
    if(this.stage==='approach'){
      if(!d)return this.fail(s,'No next door exists.');
      const edge=this.edgePosition(d);Object.assign(input,toward(p,edge.x,edge.z));
      input.grip=s.nearestDoor===d.id;
      if(p.attached===d.id){this.changeStage(s,'pump');this.backSwing=d.axis==='x'?d.angle>-.8:this.angle(d)>.25;this.record(s,'caught',{door:d.id,angle:d.angle});}
    }
    if(this.stage==='pump'){
      input.grip=true;
      const a=this.angle(d),backLimit=d.axis==='x'?-.98:-.55;
      if(this.backSwing&&a<backLimit)this.backSwing=false;
      Object.assign(input,this.pump(d,this.backSwing?-1:1));
      // The lifting hatch is ridden to its physical stop, then released on the
      // forward recoil. Releasing while its solid sheet is still lifting the
      // body would launch the character into that sheet rather than clear it.
      const ready=d.axis==='x'?d.jammed&&a>.45&&d.omega<-.05:a>=.6&&d.omega*d.forwardSign>1;
      if(!d.final&&!this.backSwing&&ready){
        input.grip=false;input.x=0;input.z=1;this.changeStage(s,'flight');this.record(s,'release',{door:d.id,angle:d.angle,omega:d.omega});
      }
    }
    if(this.stage==='flight'){
      input.x=0;input.z=1;
      if(p.grounded){
        const surface=sim.groundAt(p.x,p.z),target=sim.level.platforms.find(a=>a.id===`p${d.section}${d.id.endsWith('a')?'b':'c'}`);
        this.record(s,'landed',{door:d.id,surface:surface?.id,x:p.x,z:p.z});
        if(surface&&target&&surface.y>=target.y-.05&&p.z>=target.z-target.d/2-.13){this.doorIndex++;this.changeStage(s,'approach');}
        else return this.fail(s,`Landed on ${surface?.id??'no surface'} after ${d.id}.`);
      }
    }
    if(this.stage==='return'){
      if(this.fast){
        input=this.fast.nextInput(sim);
        if(this.fast.failure)return this.fail(s,this.fast.failure);
      }else{
        const point=this.returnPoints[Math.min(this.returnIndex,this.returnPoints.length-1)];
        Object.assign(input,toward(p,point.x,point.z));
        if(p.grounded&&Math.hypot(p.x-point.x,p.z-point.z)<1.1){this.returnIndex++;this.stageStarted=s.time;this.record(s,'return-waypoint',{index:this.returnIndex,x:p.x,z:p.z});}
      }
    }
    if(p.grounded){for(const gate of s.shutters){if(!gate.jammed&&Math.abs(p.z-gate.z)<1.8&&gate.opening<.36){input.brake=true;break;}}}
    input.gripPressed=input.grip&&!this.previousGrip;
    input.gripReleased=!input.grip&&this.previousGrip;
    this.previousGrip=input.grip;
    return input;
  }
}

/** Ordinary-input optional route. It never resets a hinge, moves the player,
 * changes a ratchet, consumes an event, or awards a finish. The forecast chooses
 * when this demonstration releases; actual collision and grip rules decide the
 * result. Early releases can touch the low service spur before catching A.
 */
class FastReturn {
  constructor(owner,sim){
    this.owner=owner;this.edgePosition=owner.edgePosition;this.edgeVelocity=owner.edgeVelocity;
    this.launchVelocity=owner.options.launchVelocity;this.physics=owner.options.physics;
    this.options=owner.options.fastReturn===true?{}:owner.options.fastReturn;
    this.section=sim.level.sections.length-1;this.stage='main';this.stageStarted=sim.state.time;
    this.backSwing=false;this.releaseGuard=false;this.scheduledRelease=0;this.failure=null;this.pairs=[];
    owner.record(sim.state,'fast-return-stage',{returnStage:'main',section:this.section});
  }
  change(sim,stage,details={}){this.stage=stage;this.stageStarted=sim.state.time;this.owner.record(sim.state,'fast-return-stage',{returnStage:stage,section:this.section,...details});}
  pump(door,direction){const t=this.edgeVelocity({...door,omega:direction});return {x:t.x/door.r,z:t.z/door.r};}
  travelSteer(p,target){return unit(clamp(.6*(target.x-p.x)-.25*p.vx,-.75,.75),-1);}
  catchSteer(p,target){
    const x=clamp(target.x-p.x-.3*p.vx,-4,4),z=-1;
    if(!this.options.keyboardAir)return unit(x,z);
    // The QA option restricts the airborne correction to the eight keyboard
    // directions; the simulation itself still performs input normalization.
    const angle=Math.round(Math.atan2(z,x)/(Math.PI/4))*Math.PI/4;
    return {x:Math.abs(Math.cos(angle))<.4?0:Math.sign(Math.cos(angle)),z:Math.abs(Math.sin(angle))<.4?0:Math.sign(Math.sin(angle))};
  }
  forecast(sim,door,target){
    const p=sim.state.player,v=this.launchVelocity(door,p),physics=this.physics,dt=1/120;
    let x=p.x,y=p.y,z=p.z,vx=v.x,vy=v.y,vz=v.z,best=Infinity;
    for(let i=0;i<150;i++){
      const raw=this.catchSteer({x,y,z,vx,vy,vz},target),input=unit(raw.x,raw.z),limit=Math.max(physics.runSpeed,Math.hypot(vx,vz));
      vx+=input.x*physics.airAcceleration*dt;vz+=input.z*physics.airAcceleration*dt;
      const speed=Math.hypot(vx,vz);if(speed>limit){vx*=limit/speed;vz*=limit/speed;}
      vx*=Math.exp(-.16*dt);vz*=Math.exp(-.16*dt);x+=vx*dt;z+=vz*dt;vy-=physics.gravity*dt;y+=vy*dt;
      best=Math.min(best,Math.hypot(x-target.x,y+1.25-target.y,z-target.z));
    }
    return best;
  }
  nextInput(sim){
    const s=sim.state,p=s.player,input={x:0,z:0,grip:false,brake:false};
    if(s.time-this.stageStarted>15){this.failure=`No progress during fast return ${this.stage}.`;return input;}
    const a=s.doors.find(d=>d.id===`d${this.section}a`),b=s.doors.find(d=>d.id===`d${this.section}b`),main=s.doors.find(d=>d.id==='main-drive');
    if(this.stage==='main'){
      input.grip=true;Object.assign(input,this.pump(main,-1));
      if(main.angle<=.12&&main.omega<-.5){input.grip=false;input.x=0;input.z=-1;this.releaseGuard=true;this.change(sim,'seekB');}
    }
    if(this.stage==='seekB'){
      if(b.axis==='x')this.change(sim,'skipHatch');
      else{
        const target=this.edgePosition(b);Object.assign(input,p.grounded?toward(p,target.x,target.z):this.travelSteer(p,target));
        input.grip=!this.releaseGuard;this.releaseGuard=false;
        if(p.attached===b.id)this.change(sim,'chargeB');
      }
    }
    if(this.stage==='chargeB'){
      input.grip=true;Object.assign(input,this.pump(b,1));
      if(b.angle>=b.maxAngle-.02&&b.omega<0){this.backSwing=true;this.change(sim,'pumpB');}
    }
    if(this.stage==='pumpB'){
      input.grip=true;
      if(this.backSwing&&b.angle<=b.minAngle+.015&&b.omega>0)this.backSwing=false;
      Object.assign(input,this.pump(b,this.backSwing?-1:1));
      if(!this.backSwing&&b.omega>1&&b.angle>Math.PI-.6&&b.angle<Math.PI+.6&&this.forecast(sim,b,this.edgePosition(a))<1.45){
        const configured=this.options.releaseDelay??.05,delay=typeof configured==='function'?configured(this.section):configured;
        this.scheduledRelease=s.time+clamp(Number.isFinite(delay)?delay:.05,0,.25);this.change(sim,'waitB');
      }
      if(!this.backSwing&&b.angle>Math.PI+.7)this.backSwing=true;
    }
    if(this.stage==='waitB'){
      input.grip=true;Object.assign(input,this.pump(b,1));
      if(s.time>=this.scheduledRelease-1e-6){input.grip=false;Object.assign(input,this.catchSteer(p,this.edgePosition(a)));this.change(sim,'catchA',{angle:b.angle,omega:b.omega});this.pairs.push({section:this.section,release:s.runTime});}
    }
    if(this.stage==='catchA'){
      Object.assign(input,this.catchSteer(p,this.edgePosition(a)));input.grip=s.time>this.stageStarted+1e-6;
      if(p.attached===a.id){Object.assign(this.pairs.at(-1),{caught:s.runTime,airborne:true});this.change(sim,'pumpA');}
      else if(p.grounded)this.change(sim,'seekA');
    }
    if(this.stage==='skipHatch'){
      const base=sim.level.sections[this.section].startZ,shift=sim.level.shutters.find(g=>g.section===this.section).x;
      const target=p.z>base+31?{x:shift+8,z:base+30}:{x:-5,z:base+23};
      Object.assign(input,p.grounded?toward(p,target.x,target.z):this.travelSteer(p,target));input.grip=false;
      if(p.z<base+27)this.change(sim,'seekA');
    }
    if(this.stage==='seekA'){
      const target=this.edgePosition(a);Object.assign(input,p.grounded?toward(p,target.x,target.z):this.travelSteer(p,target));input.grip=s.nearestDoor===a.id||!p.grounded;
      if(p.attached===a.id){if(this.pairs.at(-1)?.section===this.section)Object.assign(this.pairs.at(-1),{caught:s.runTime,airborne:false});this.change(sim,'pumpA');}
    }
    if(this.stage==='pumpA'){
      input.grip=true;Object.assign(input,this.pump(a,-1));
      if(a.angle<=.22&&a.omega<-.5){
        input.grip=false;input.x=0;input.z=-1;
        if(this.section===0)this.change(sim,'finish');else{this.section--;this.releaseGuard=true;this.change(sim,'seekB');}
      }
    }
    if(this.stage==='finish'){input.grip=false;Object.assign(input,p.grounded?toward(p,0,-10):this.travelSteer(p,{x:0,z:-10}));}
    return input;
  }
}
