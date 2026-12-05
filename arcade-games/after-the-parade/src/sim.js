import RAPIER from '../vendor/rapier.mjs';
import { LEVELS, BODY_RADIUS, roadY } from './levels.js';

let initialized;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (a,b,t) => a+(b-a)*t;
const smooth = (rate,dt) => 1-Math.exp(-rate*dt);
const FIXED_DT = 1/60;

// QA route driver: it sends ordinary controls and never moves bodies directly.
// This is a scripted traversal check, not a human gamefeel or enjoyment test.
export function getAutopilotInput(sim, options={}) {
  const {state:s,level:l}=sim;
  const points=l.route||[];
  let target=points.length?points.at(-1).x:0;
  const look=s.distance+Math.max(9,s.speed*.45);
  for(let i=0;i<points.length-1;i++) {
    if(look>=points[i].s && look<points[i+1].s){
      target=mix(points[i].x,points[i+1].x,(look-points[i].s)/(points[i+1].s-points[i].s));break;
    }
  }
  if(look<points[0]?.s)target=points[0].x;
  let flare=!s.grounded && s.vy<6;
  let drive=1;
  for(const o of l.obstacles){
    if(o.kind==='pinch' && -o.z-s.distance<52 && -o.z-s.distance>-8)flare=false;
  }
  if(options.boardPassengers){
    const stop=l.stops.find(p=>!s.rescuedIds.includes(p.id));
    if(stop){
      const goal=-stop.z;
      let approach=goal-42;
      for(const o of l.obstacles){if(-o.z<goal && -o.z>goal-50)approach=Math.max(approach,-o.z+o.d/2+5);}
      if(s.distance>approach){
        target=stop.x;
        flare=s.grounded;
        drive=s.grounded?clamp((goal-s.distance)*.12,-.8,.7):clamp((goal-s.distance-13)*.12,-1,1);
      }
    }
  }
  if(l.finish.requiresFlare && s.distance>l.length-20){flare=true;drive=clamp((l.length-s.distance)*.12,-.7,.7);target=l.finish.x;}
  return {steer:clamp((target-s.x)*.38-s.vx*.24,-1,1),drive,flare};
}

/**
 * Pure simulation interface: no DOM, meshes, or audio.
 * rescuedIds:string[], riders:int, checkpoint:index, finishHold:seconds.
 * Modes are ROLL, FLARE, GLIDE. Failed state waits for resetCheckpoint().
 * Events: impact {strength,speed}, board {id,count,riders}, checkpoint {index,id},
 * launch {speed}, land {strength}, finish {riders,time}, recover {checkpoint}.
 */
export async function createSimulation(levelIndex=0, options={}) {
  initialized ||= RAPIER.init();
  await initialized;
  const level = LEVELS[clamp(Math.trunc(Number(levelIndex)||0),0,LEVELS.length-1)];
  const world = new RAPIER.World({x:0,y:-19,z:0});
  world.timestep = FIXED_DT;
  world.numSolverIterations = 6;
  const events = [];
  const supportHandles = new Set();
  let disposed = false, accumulator = 0, lastImpact=-10, airborneFor=0, colliderFlap=0;
  let boardId=null, boardTime=0, wasGrounded=true, recoveryCount=0;

  function addBox(data, support) {
    const rx=data.rx||0;
    const desc=RAPIER.ColliderDesc.cuboid(data.w/2,data.h/2,data.d/2)
      .setTranslation(data.x,data.y,data.z)
      .setRotation({x:Math.sin(rx/2),y:0,z:0,w:Math.cos(rx/2)})
      .setFriction(support?0:0.12).setRestitution(support?0:0.08);
    const collider=world.createCollider(desc);
    if(support) supportHandles.add(collider.handle);
  }
  level.surfaces.forEach(s=>addBox(s,true));
  level.obstacles.forEach(s=>addBox(s,false));
  const start=level.start;
  const body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
    .setTranslation(start.x,start.y,start.z).lockRotations().setCcdEnabled(true)
    .setCanSleep(false).setLinearDamping(0));
  const carcass=world.createCollider(RAPIER.ColliderDesc.ball(BODY_RADIUS)
    .setMass(80).setFriction(0).setRestitution(0),body);
  const skids=world.createCollider(RAPIER.ColliderDesc.cuboid(1.45,.20,.98)
    .setTranslation(0,-1.18,0).setMass(1).setFriction(0).setRestitution(0).setEnabled(false),body);

  const state={
    x:start.x,y:start.y,z:start.z,q:{x:0,y:0,z:0,w:1},vx:0,vy:0,vz:0,
    speed:0,grounded:true,flap:0,mode:'ROLL',time:0,integrity:1,
    riders:clamp(Math.trunc(Number(options.initialRiders)||0),0,99),rescuedIds:[],checkpoint:0,
    distance:0,completed:false,failed:false,finishHold:0,rollAngle:0,yaw:0,bank:0,
    footprint:3.2,boarding:null,nearestStop:null,recoveries:0,airtime:0,wind:0,
    maxSpeed:0,launches:0,impact:0,dockSettling:false
  };
  carcass.setMass(80+Math.min(state.riders,36)*2.0);

  function supportAt(position) {
    const ray=new RAPIER.Ray({x:position.x,y:position.y+.03,z:position.z},{x:0,y:-1,z:0});
    return world.castRayAndGetNormal(ray,BODY_RADIUS+.28,true,undefined,undefined,undefined,body,
      c=>supportHandles.has(c.handle));
  }
  function copyBody() {
    const p=body.translation(),v=body.linvel();
    state.x=p.x;state.y=p.y;state.z=p.z;state.vx=v.x;state.vy=v.y;state.vz=v.z;
    state.speed=Math.hypot(v.x,v.z);
    state.distance=Math.max(0,-p.z);
    state.maxSpeed=Math.max(state.maxSpeed,state.speed);
    state.q={x:0,y:0,z:0,w:1};
  }

  // Do not expand solid skids into nearby walls. Existing open skids remain wide:
  // approaching a pinch still requires the player to close them.
  function allowedExpansion(position, desired, current) {
    if(desired<=current) return desired;
    let allowed=desired;
    const hz=.98+desired*.5;
    for(const o of level.obstacles) {
      if(Math.abs(position.z-o.z)>o.d/2+hz+.10) continue;
      const skirtY=position.y-1.18;
      if(skirtY+.2<o.y-o.h/2 || skirtY-.2>o.y+o.h/2) continue;
      const available=Math.abs(position.x-o.x)-o.w/2-.07;
      if(available<1.45+allowed*1.55) allowed=Math.min(allowed,(available-1.45)/1.55);
    }
    return clamp(Math.max(current,allowed),0,desired);
  }

  function tick(input) {
    if(state.failed) return;
    const dt=FIXED_DT;
    if(!state.completed) state.time+=dt;
    state.impact=Math.max(0,state.impact-dt*2.5);
    const p=body.translation(),v=body.linvel();
    const hit=supportAt(p);
    const grounded=Boolean(hit && hit.normal.y>.55 && v.y<5.5);
    const steer=clamp(Number(input.steer)||0,-1,1),drive=clamp(Number(input.drive)||0,-1,1);
    const desiredFlap=mix(state.flap,input.flare?1:0,smooth(input.flare?7:11,dt));
    state.flap=allowedExpansion(p,desiredFlap,state.flap);
    if(state.flap<.001) state.flap=0;
    const flap=state.flap;
    if(Math.abs(colliderFlap-flap)>.002 || (flap===0 && colliderFlap!==0)) {
      // Replace the shape to invalidate Rapier's cached contact manifolds when
      // retracting against a wall. Mutating half-extents alone can keep old contacts.
      skids.setShape(new RAPIER.Cuboid(1.45+flap*1.55,.20,.98+flap*.5));
      skids.setMass(1);colliderFlap=flap;
    }
    skids.setEnabled(flap>.1);
    skids.setTranslationWrtParent({x:0,y:-1.18-.22*flap,z:0});
    state.footprint=Math.max(BODY_RADIUS*2,(1.45+flap*1.55)*2);
    const load=1+Math.min(state.riders,36)*.012;
    const assist=options.assist ? .82 : 1;
    let vx=v.x,vy=v.y,vz=v.z;
    let windX=0,windY=0,windZ=0;
    for(const g of level.gusts) {
      if(Math.abs(p.x-g.x)<g.w/2 && Math.abs(p.z-g.z)<g.d/2 && Math.abs(p.y-g.y)<g.h/2) {
        const pulse=.85+.15*Math.sin(state.time*1.8+p.z*.06);
        windX+=g.fx*pulse;windY+=g.fy*pulse;windZ+=g.fz*pulse;
      }
    }
    state.wind=Math.hypot(windX,windY,windZ);
    if(grounded) {
      const forwardTarget=drive<-.15 ? drive*8 : (16+drive*7)*(1-flap)+drive*8*flap;
      const forwardRate=(.95+flap*5.4)/load;
      vz=mix(vz,-forwardTarget*assist,smooth(forwardRate,dt));
      const lateralTarget=steer*(8+flap*5)*assist;
      const lateralRate=(1.65+flap*5.6)/load;
      vx=mix(vx,lateralTarget,smooth(lateralRate,dt));
      // Follow a rising ramp tangent while supported; exit preserves this velocity.
      if(hit.normal.z>0.035 && -vz>2) vy=Math.max(vy,(-vz)*hit.normal.z/hit.normal.y);
      body.setGravityScale(1,true);
    } else {
      const airSteering=(3.2+flap*6.3)/load;
      vx+=steer*airSteering*dt;
      vx*=Math.exp(-dt*(.12+flap*.32));
      vx=clamp(vx,-15,15);
      if(drive>.1) vz-=drive*(2.7/load)*dt;
      if(drive<-.1) vz=mix(vz,drive*-4,smooth(.7,dt));
      vz*=Math.exp(-dt*(.01+flap*.10));
      vx+=windX*flap*dt/load;
      vy+=windY*flap*dt/load;
      vz+=windZ*flap*dt/load;
      body.setGravityScale(mix(1,.26+Math.min(state.riders,36)*.003,flap),true);
      vy=Math.max(vy,-mix(24,4.3+Math.min(state.riders,36)*.035,flap));
    }
    const dock=level.finish;
    state.dockSettling=Boolean(!state.completed && dock.requiresFlare && grounded && flap>.8 && input.flare
      && Math.hypot(v.x,v.z)<5 && Math.abs(steer)<.2 && Math.abs(drive)<.2
      && Math.abs(p.x-dock.x)<3 && Math.abs(p.z-dock.z)<4.5);
    if(state.dockSettling){
      // Holding the same low-speed open posture settles into the visible cradle.
      // This gentle final alignment releases immediately when the player moves.
      vx=mix(vx,clamp((dock.x-p.x)*1.7,-2.4,2.4),smooth(6,dt));
      vz=mix(vz,clamp((dock.z-p.z)*1.7,-2.4,2.4),smooth(6,dt));
    }
    vx=clamp(vx,-19,19);vz=clamp(vz,-28,10);vy=clamp(vy,-28,13);
    body.setLinvel({x:vx,y:vy,z:vz},true);
    world.step();
    copyBody();
    const newHit=supportAt(body.translation());
    state.grounded=Boolean(newHit && newHit.normal.y>.55 && state.vy<5.5);
    state.mode=flap>.5 ? (state.grounded?'FLARE':'GLIDE'):'ROLL';
    state.rollAngle+=(state.vz/BODY_RADIUS)*dt*(1-flap);
    state.yaw=mix(state.yaw,Math.atan2(-state.vx,Math.max(4,-state.vz))*.50,smooth(7,dt));
    state.bank=mix(state.bank,-steer*.17*(.35+flap*.65),smooth(7,dt));
    if(!state.grounded) {
      airborneFor+=dt;
      state.airtime+=dt;
      if(wasGrounded && state.vy>1.2 && !state.completed){events.push({type:'launch',speed:state.speed});state.launches++;}
    } else {
      if(!wasGrounded && airborneFor>.16 && !state.completed) events.push({type:'land',strength:clamp(Math.abs(v.y)/13,0,1)});
      airborneFor=0;
    }
    wasGrounded=state.grounded;
    const lost=Math.hypot(vx,vz)-state.speed;
    if(lost>3 && state.time-lastImpact>.45) {
      const strength=clamp(lost/18,.1,1);
      if(!state.completed)state.integrity=Math.max(0,state.integrity-strength*.22);
      state.impact=strength;lastImpact=state.time;
      if(!state.completed)events.push({type:'impact',strength,speed:lost});
    }
    for(let i=state.checkpoint+1;!state.completed && i<level.checkpoints.length;i++){
      const cp=level.checkpoints[i];
      if(state.distance>=-cp.z && Math.abs(state.x-cp.x)<level.width*.65 && state.y>roadY(level,state.z)-3){
        state.checkpoint=i;events.push({type:'checkpoint',index:i,id:cp.id});
      }
    }
    state.nearestStop=null;
    let boardable=null;
    for(const stop of state.completed?[]:level.stops){
      if(state.rescuedIds.includes(stop.id)) continue;
      const distance=Math.hypot(state.x-stop.x,state.z-stop.z);
      if(distance<18 && Math.abs(state.y-stop.y)<8) state.nearestStop={id:stop.id,distance,count:stop.count};
      if(distance<(stop.radius||6.8) && Math.abs(state.y-stop.y)<4 && state.speed<5 && flap>.65 && state.grounded){
        boardable=stop;break;
      }
    }
    if(boardable){
      if(boardId!==boardable.id){boardId=boardable.id;boardTime=0;}
      boardTime+=dt;
      state.boarding={id:boardId,progress:clamp(boardTime/.65,0,1)};
      if(boardTime>=.65){
        state.rescuedIds.push(boardId);state.riders+=boardable.count;
        carcass.setMass(80+Math.min(state.riders,36)*2);
        events.push({type:'board',id:boardId,count:boardable.count,riders:state.riders});
        boardId=null;boardTime=0;state.boarding=null;
      }
    }else{boardId=null;boardTime=0;state.boarding=null;}
    const f=level.finish;
    const atFinish=f.requiresFlare ? Math.abs(state.distance-level.length)<1.8 && Math.abs(state.x-f.x)<.8 && state.y>f.y-2
      : state.distance>=level.length-3 && Math.abs(state.x-f.x)<f.radius && state.y>f.y-2;
    if(!state.completed){
      if(f.requiresFlare){
        if(atFinish && state.grounded && state.speed<4.5 && flap>.8)state.finishHold+=dt;
        else state.finishHold=Math.max(0,state.finishHold-dt*2);
        if(state.finishHold>=1.6)finish();
      }else if(atFinish)finish();
    }
    if(state.y<roadY(level,state.z)-15 || Math.abs(state.x)>level.width*2.4 || state.integrity<=0){
      if(state.completed)resetCheckpoint();
      else{state.failed=true;state.boarding=null;}
    }
    if(!Number.isFinite(state.x+state.y+state.z+state.speed)){state.failed=true;resetCheckpoint();}
  }
  function finish(){state.completed=true;events.push({type:'finish',riders:state.riders,time:state.time});}

  function step(dt,input={}) {
    if(disposed) return state;
    accumulator+=clamp(Number(dt)||0,0,.1);
    while(accumulator+1e-10>=FIXED_DT){tick(input);accumulator=Math.max(0,accumulator-FIXED_DT);}
    return state;
  }
  function resetCheckpoint(){
    if(disposed)return;
    const cp=level.checkpoints[state.checkpoint]||start;
    body.setTranslation({x:cp.x,y:cp.y,z:cp.z},true);
    body.setLinvel({x:0,y:0,z:0},true);
    body.setAngvel({x:0,y:0,z:0},true);
    body.setGravityScale(1,true);
    state.failed=false;state.integrity=1;state.flap=0;state.mode='ROLL';state.grounded=true;
    state.finishHold=0;state.rollAngle=0;state.yaw=0;state.bank=0;state.footprint=3.2;
    state.boarding=null;state.nearestStop=null;state.impact=0;state.dockSettling=false;
    if(!state.completed){state.time+=10;state.recoveries=++recoveryCount;}
    skids.setShape(new RAPIER.Cuboid(1.45,.2,.98));skids.setMass(1);skids.setEnabled(false);colliderFlap=0;
    boardId=null;boardTime=0;airborneFor=0;wasGrounded=true;accumulator=0;
    world.propagateModifiedBodyPositionsToColliders();copyBody();
    if(!state.completed)events.push({type:'recover',checkpoint:state.checkpoint});
  }
  // Initial step refreshes collision queries without spending player time.
  world.step();copyBody();
  return {
    level,state,step,resetCheckpoint,
    consumeEvents(){return events.splice(0);},
    dispose(){if(!disposed){disposed=true;world.free();}}
  };
}
