import RAPIER from './vendor/rapier.mjs';

// All gameplay advances in a fixed clock. The renderer receives copies only.
const FIXED = 1 / 120;
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
const angle = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const approach = (v, target, rate, dt) => v + (target - v) * (1 - Math.exp(-rate * dt));
const quat = yaw => ({x:0,y:Math.sin(yaw / 2),z:0,w:Math.cos(yaw / 2)});
let rapierReady;

export async function createSimulation(level) {
  rapierReady ||= RAPIER.init();
  await rapierReady;
  const T = level.table;
  const halfW = T.feltWidth / 2, halfL = T.feltLength / 2, radius = T.ballRadius;
  const safeRadius = Math.hypot(T.bodyWidth, T.bodyLength) / 2 + 0.15;
  const world = new RAPIER.World({x:0,y:0,z:0});
  world.timestep = FIXED;
  const contacts = new RAPIER.EventQueue(true);
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
    .setTranslation(level.start.x, T.bodyHeight / 2, level.start.z)
    .setRotation(quat(level.start.yaw))
    .enabledTranslations(true, false, true).enabledRotations(false, true, false)
    .setLinearDamping(0).setAngularDamping(0).setCanSleep(false)
    .setCcdEnabled(true).setSoftCcdPrediction(0.3));
  const bevel = 0.16;
  const hero = world.createCollider(RAPIER.ColliderDesc.roundCuboid(
    T.bodyWidth / 2 - bevel, T.bodyHeight / 2 - bevel,
    T.bodyLength / 2 - bevel, bevel).setDensity(25).setFriction(0.08)
    .setRestitution(0.05).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), body);
  for (const item of level.colliders || []) {
    const shape = item.type === 'cylinder'
      ? RAPIER.ColliderDesc.cylinder(item.height / 2, item.radius)
      : RAPIER.ColliderDesc.cuboid(item.width / 2, item.height / 2, item.depth / 2);
    world.createCollider(shape.setTranslation(item.x, item.height / 2, item.z)
      .setRotation(quat(item.yaw || 0)).setFriction(0.12).setRestitution(0.02));
  }

  let accumulator = 0, events = [], ballSerial = 0, clock = 0;
  let chapter, phase, balls, rackSolved, practice, officialReds, visitedStops;
  let score, combo, bestCombo, pots, scratches, distance, checkpoint;
  let tiltX = 0, tiltZ = 0, brakeAmount = 0, yaw = 0, lastYawRate = 0;
  let lastVx = 0, lastVz = 0, lastX = level.start.x, lastZ = level.start.z;
  let practiceAt = Infinity, settleTime = 0, finishPosition = null;
  let diagnostics, wallCooldown = 0;

  function emit(event) {
    if (events.length < 180) events.push(event);
  }

  function clearPose(x, z) {
    if (x < level.bounds.minX + safeRadius || x > level.bounds.maxX - safeRadius ||
        z < level.bounds.minZ + safeRadius || z > level.bounds.maxZ - safeRadius) return false;
    for (const item of level.colliders || []) {
      if (item.type === 'cylinder') {
        if (Math.hypot(x-item.x, z-item.z) < safeRadius + item.radius) return false;
      } else {
        const c = Math.cos(item.yaw || 0), s = Math.sin(item.yaw || 0);
        const dx = x-item.x, dz = z-item.z;
        const lx = dx*c-dz*s, lz = dx*s+dz*c;
        const ox = Math.max(0, Math.abs(lx)-item.width/2);
        const oz = Math.max(0, Math.abs(lz)-item.depth/2);
        if (Math.hypot(ox, oz) < safeRadius) return false;
      }
    }
    return true;
  }

  function safeCheckpoint(x, z, currentYaw) {
    if (clearPose(x, z)) return {x,z,yaw:currentYaw};
    let best = null, bestDistance = Infinity;
    const route = level.route || [level.start];
    for (let i=0; i<route.length-1; i++) {
      const a=route[i], b=route[i+1], dx=b.x-a.x, dz=b.z-a.z, n=dx*dx+dz*dz;
      const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/n,0,1);
      for (const offset of [0,-0.1,0.1,-0.25,0.25]) {
        const f=clamp(t+offset,0,1), px=a.x+dx*f, pz=a.z+dz*f;
        const d=Math.hypot(x-px,z-pz);
        if (d<bestDistance && clearPose(px,pz)) {
          bestDistance=d; best={x:px,z:pz,yaw:Math.atan2(-dx,-dz)};
        }
      }
    }
    return best || {x:level.start.x,z:level.start.z,yaw:level.start.yaw};
  }

  function ball(type, x, z) {
    return {id:++ballSerial,type,x,z,vx:0,vz:0,active:true,roll:0,
      potProgress:0,potAt:-Infinity,returnAt:Infinity,cushions:0,cueTouchAt:-Infinity};
  }

  function loadRack(isPractice = false) {
    practice = isPractice;
    const count = isPractice ? 1 : level.chapters[chapter].rack.redCount;
    if (!isPractice) { rackSolved=false; officialReds=count; }
    // Off-center starting positions make the first longitudinal brake useful.
    const openingRedZ=!isPractice&&chapter===0?-1.60:-1.75;
    const redSpots=[{x:1.10,z:openingRedZ},{x:-0.94,z:-0.62},{x:0.47,z:0.48}];
    balls = redSpots.slice(0,count).map(p=>ball('red',p.x,p.z));
    balls.push(ball('black',-0.98,1.75),ball('white',-0.24,0.87));
    practiceAt=Infinity;
  }

  function respot(b) {
    const candidates = b.type==='white'
      ? [{x:0,z:0.85},{x:-0.55,z:0.5},{x:0.55,z:0.5},{x:0,z:-0.5}]
      : [{x:-0.85,z:1.55},{x:0.55,z:-1.4},{x:0,z:-0.7},{x:0,z:1.6}];
    for(let iz=-2;iz<=2;iz++) for(let ix=-1;ix<=1;ix++) candidates.push({x:ix*.72,z:iz*.85});
    const available = candidates.find(p => balls.every(other => other===b || !other.active ||
      Math.hypot(other.x-p.x,other.z-p.z)>radius*2.15));
    const p=available || {x:0,z:0};
    Object.assign(b,{x:p.x,z:p.z,vx:0,vz:0,active:true,potProgress:0,
      potAt:-Infinity,returnAt:Infinity,cushions:0,cueTouchAt:-Infinity});
  }

  function pot(b, pocket) {
    if (!b.active) return;
    b.active=false; b.x=pocket.x; b.z=pocket.z; b.vx=0; b.vz=0;
    b.potAt=clock; b.potProgress=0;
    const bodyVelocity=body.linvel();
    const speed=Math.hypot(bodyVelocity.x,bodyVelocity.z), moving=speed>2.0;
    const pan=clamp(pocket.x/halfW,-1,1);
    if (b.type==='white') {
      scratches++; combo=0; b.returnAt=clock+0.72;
      emit({type:'scratch',ballType:'white',strength:.55,x:pan,practice});
      return;
    }
    const redsLeft=practice ? balls.filter(v=>v.active&&v.type==='red').length : officialReds;
    if (b.type==='black' && redsLeft>0) {
      b.returnAt=clock+0.82;
      emit({type:'early-black',ballType:'black',strength:.48,x:pan,practice});
      return;
    }
    combo++; bestCombo=Math.max(bestCombo,combo); pots++;
    const base=b.type==='black'?250:100;
    const cueBonus=clock-b.cueTouchAt<4?25:0;
    const points=Math.round((base+(moving?50:0)+Math.min(b.cushions,4)*15+cueBonus)*
      (1+Math.min(combo-1,5)*.15)*(practice?.5:1));
    score+=points;
    emit({type:'pocket',ballType:b.type,points,moving,combo,practice,strength:.8,x:pan});
    if (!practice && b.type==='red') officialReds=Math.max(0,officialReds-1);
    if (b.type==='black') {
      if (!practice) rackSolved=true;
      practiceAt=clock+0.8;
    }
  }

  function simulateBalls(dt, localAx, localAz, omega, angularAccel) {
    const maxSpeed=5.4;
    for(const b of balls) {
      if (!b.active) {
        b.potProgress=clamp((clock-b.potAt)/.34,0,1);
        if(clock>=b.returnAt) respot(b);
        continue;
      }
      // Translational acceleration is measured AFTER world contacts, never input-only.
      // Rotating-frame terms are bounded for readable arcade control.
      const ax=-localAx*.34+clamp(-angularAccel*b.z-2*omega*b.vz+omega*omega*b.x,-9,9)*.25;
      const az=-localAz*.34+clamp(angularAccel*b.x+2*omega*b.vx+omega*omega*b.z,-9,9)*.25;
      b.vx+=ax*dt; b.vz+=az*dt;
      const drag=Math.exp(-.78*dt);
      b.vx*=drag; b.vz*=drag;
      let speed=Math.hypot(b.vx,b.vz);
      if(speed>maxSpeed) {b.vx*=maxSpeed/speed;b.vz*=maxSpeed/speed;speed=maxSpeed;}
      if(speed<.014&&Math.hypot(ax,az)<.025) b.vx=b.vz=0;
      b.x+=b.vx*dt; b.z+=b.vz*dt; b.roll+=speed*dt/radius;
      diagnostics.maxBallSpeed=Math.max(diagnostics.maxBallSpeed,speed);
      if (!Number.isFinite(b.x+b.z+b.vx+b.vz) || Math.abs(b.x)>halfW+1 || Math.abs(b.z)>halfL+1) {
        diagnostics.repairs++; respot(b); continue;
      }
      // A small funnel operates only near a real visible mouth and cannot pull across the felt.
      let captured=false;
      for(const pocket of T.pockets) {
        const dx=pocket.x-b.x,dz=pocket.z-b.z,d=Math.hypot(dx,dz);
        if(d<T.pocketRadius*.96) {pot(b,pocket);captured=true;break;}
        if(d<T.pocketAssistRadius && d>.001) {
          const force=(1-d/T.pocketAssistRadius)*22;
          b.vx+=dx/d*force*dt; b.vz+=dz/d*force*dt;
        }
      }
      if(captured) continue;
      const limX=halfW-radius,limZ=halfL-radius;
      let impact=0;
      if(b.x>limX&&b.vx>0) {impact=Math.max(impact,b.vx);b.x=limX;b.vx=-b.vx*.82;b.cushions++;}
      if(b.x<-limX&&b.vx<0) {impact=Math.max(impact,-b.vx);b.x=-limX;b.vx=-b.vx*.82;b.cushions++;}
      if(b.z>limZ&&b.vz>0) {impact=Math.max(impact,b.vz);b.z=limZ;b.vz=-b.vz*.82;b.cushions++;}
      if(b.z<-limZ&&b.vz<0) {impact=Math.max(impact,-b.vz);b.z=-limZ;b.vz=-b.vz*.82;b.cushions++;}
      b.x=clamp(b.x,-limX,limX);b.z=clamp(b.z,-limZ,limZ);
      if(impact>.18) emit({type:'cushion-hit',strength:clamp(impact/4.5,0,1),x:clamp(b.x/halfW,-1,1)});
    }
    for(let pass=0;pass<2;pass++) for(let i=0;i<balls.length;i++) for(let j=i+1;j<balls.length;j++) {
      const a=balls[i],b=balls[j];if(!a.active||!b.active)continue;
      let dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),minimum=radius*2;
      if(d>=minimum)continue;
      if(d<.00001){dx=.00001;dz=0;d=.00001;}
      const nx=dx/d,nz=dz/d,overlap=Math.max(0,minimum-d);
      a.x-=nx*overlap*.501;a.z-=nz*overlap*.501;b.x+=nx*overlap*.501;b.z+=nz*overlap*.501;
      const closing=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;
      if(closing<0) {
        const impulse=-closing*.97;
        a.vx-=nx*impulse;a.vz-=nz*impulse;b.vx+=nx*impulse;b.vz+=nz*impulse;
        if(a.type==='white')b.cueTouchAt=clock;if(b.type==='white')a.cueTouchAt=clock;
        if(-closing>.15)emit({type:'ball-hit',strength:clamp(-closing/5,0,1),x:clamp((a.x+b.x)/(2*halfW),-1,1)});
      }
    }
  }

  function progress(input, speed, p, dt) {
    for(let i=0;i<level.chapters.length;i++) {
      const d=level.chapters[i].destination;
      if(Math.hypot(p.x-d.x,p.z-d.z)<=d.radius)visitedStops[i]=true;
    }
    if(phase==='playing'&&rackSolved&&visitedStops[chapter]) {
      if(chapter<level.chapters.length-1) {
        chapter++; checkpoint=safeCheckpoint(p.x,p.z,yaw); loadRack(false);
        emit({type:'chapter',chapter});
      } else {
        phase='settle';settleTime=0;
        if(!Number.isFinite(practiceAt))practiceAt=clock+.8;
      }
    }
    if(phase==='settle') {
      const d=level.chapters[chapter].destination;
      if(input.brake&&speed<.75&&Math.hypot(p.x-d.x,p.z-d.z)<=d.radius)settleTime+=dt;
      else settleTime=0;
      if(settleTime>=.65) {
        phase='finished';finishPosition={x:p.x,y:0,z:p.z,yaw};
        emit({type:'finish',position:{...finishPosition},score});
      }
    }
    if(clock>=practiceAt&&(rackSolved||phase!=='playing')) loadRack(true);
  }

  function fixedStep(input) {
    const dt=FIXED;
    clock+=dt;diagnostics.fixedSteps++;
    const old=body.linvel(), q=body.rotation();
    yaw=Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.y*q.y+q.x*q.x));
    brakeAmount=approach(brakeAmount,input.brake?1:0,15,dt);
    const inputLength=Math.min(1,Math.hypot(input.x,input.z));
    const topSpeed=input.brake?1.7:12.8;
    const tx=input.x*topSpeed,tz=input.z*topSpeed;
    const response=input.brake?12:inputLength>.02?5.8:1.9;
    let vx=approach(old.x,tx,response,dt),vz=approach(old.z,tz,response,dt);
    const dvx=vx-old.x,dvz=vz-old.z,delta=Math.hypot(dvx,dvz),maxDelta=(input.brake?43:27)*dt;
    if(delta>maxDelta){vx=old.x+dvx/delta*maxDelta;vz=old.z+dvz/delta*maxDelta;}
    if(Math.hypot(vx,vz)<.006){vx=0;vz=0;}
    const speedBefore=Math.hypot(vx,vz);
    let turn=0;
    if(speedBefore>.32) {
      const targetYaw=Math.atan2(-vx,-vz);
      turn=clamp(angle(targetYaw-yaw)*4.2,-(input.brake?1.45:2.8),input.brake?1.45:2.8);
    }
    body.setLinvel({x:vx,y:0,z:vz},true);body.setAngvel({x:0,y:turn,z:0},true);
    world.step(contacts);
    const p=body.translation(),v=body.linvel(),newQ=body.rotation();
    const newYaw=Math.atan2(2*(newQ.w*newQ.y+newQ.x*newQ.z),1-2*(newQ.y*newQ.y+newQ.x*newQ.x));
    const omega=clamp(angle(newYaw-yaw)/dt,-5,5);
    const angularAccel=clamp((omega-lastYawRate)/dt,-18,18);
    yaw=newYaw;lastYawRate=omega;
    const ax=clamp((v.x-lastVx)/dt,-55,55),az=clamp((v.z-lastVz)/dt,-55,55);
    const c=Math.cos(yaw),s=Math.sin(yaw),localAx=c*ax-s*az,localAz=s*ax+c*az;
    lastVx=v.x;lastVz=v.z;
    tiltX=approach(tiltX,clamp(-localAz*.0025,-.055,.055),10,dt);
    tiltZ=approach(tiltZ,clamp(localAx*.0025,-.055,.055),10,dt);
    distance+=Math.hypot(p.x-lastX,p.z-lastZ);lastX=p.x;lastZ=p.z;
    const speed=Math.hypot(v.x,v.z);
    contacts.drainCollisionEvents((a,b,started)=>{
      if(started&&(a===hero.handle||b===hero.handle)&&clock>=wallCooldown) {
        const strength=clamp(Math.hypot(vx-v.x,vz-v.z)/9+.1,0,1);
        if(speedBefore>.5){emit({type:'wall-hit',strength,x:0});diagnostics.collisions++;wallCooldown=clock+.16;}
      }
    });
    simulateBalls(dt,localAx,localAz,omega,angularAccel);
    progress(input,speed,p,dt);
    const bounds=level.bounds;
    if(!Number.isFinite(p.x+p.z+v.x+v.z)||p.x<bounds.minX||p.x>bounds.maxX||p.z<bounds.minZ||p.z>bounds.maxZ) {
      diagnostics.repairs++;recover();
    }
  }

  function setPose(p) {
    body.setTranslation({x:p.x,y:T.bodyHeight/2,z:p.z},true);
    body.setRotation(quat(p.yaw||0),true);body.setLinvel({x:0,y:0,z:0},true);body.setAngvel({x:0,y:0,z:0},true);
    yaw=p.yaw||0;lastVx=lastVz=lastYawRate=tiltX=tiltZ=0;lastX=p.x;lastZ=p.z;
    accumulator=0;contacts.drainCollisionEvents(()=>{});
  }

  function reset() {
    events=[];clock=0;ballSerial=0;chapter=0;phase='playing';rackSolved=false;practice=false;
    visitedStops=level.chapters.map(()=>false);score=combo=bestCombo=pots=scratches=distance=0;
    checkpoint={x:level.start.x,z:level.start.z,yaw:level.start.yaw};settleTime=0;finishPosition=null;
    practiceAt=Infinity;brakeAmount=0;wallCooldown=0;
    diagnostics={fixedSteps:0,substeps:0,repairs:0,collisions:0,maxBallSpeed:0};
    setPose(checkpoint);loadRack(false);
  }

  function recover() {
    checkpoint=safeCheckpoint(checkpoint.x,checkpoint.z,checkpoint.yaw);
    setPose(checkpoint);brakeAmount=0;settleTime=0;
    for(const b of balls) if(b.active){b.vx=0;b.vz=0;}
    emit({type:'recover',chapter,position:{...checkpoint}});
  }

  function snapshot() {
    const p=body.translation(),v=body.linvel();
    return {
      position:{x:p.x,y:0,z:p.z},velocity:{x:v.x,y:0,z:v.z},yaw,tiltX,tiltZ,
      speed:Math.hypot(v.x,v.z),brakeAmount,elapsed:clock,chapter,
      chapterName:level.chapters[chapter].name,phase,
      balls:balls.map(b=>({id:b.id,type:b.type,x:b.x,z:b.z,vx:b.vx,vz:b.vz,active:b.active,
        potProgress:b.potProgress,roll:b.roll})),
      redRemaining:officialReds,rackSolved,practice,visitedStops:[...visitedStops],
      destinationReached:visitedStops[chapter],destination:{...level.chapters[chapter].destination},
      score,combo,bestCombo,pots,scratches,distance,checkpoint:{...checkpoint},
      diagnostics:{...diagnostics},
      ...(finishPosition?{finishPosition:{...finishPosition}}:{})
    };
  }

  function serialize() {
    return {...snapshot(),version:1,balls:balls.map(b=>({...b,
      returnIn:Number.isFinite(b.returnAt)?Math.max(0,b.returnAt-clock):null,
      potAge:Number.isFinite(b.potAt)?Math.max(0,clock-b.potAt):null,
      cueAge:Number.isFinite(b.cueTouchAt)?Math.max(0,clock-b.cueTouchAt):null,
      returnAt:undefined,potAt:undefined,cueTouchAt:undefined})),
      practiceIn:Number.isFinite(practiceAt)?Math.max(0,practiceAt-clock):null,
      officialReds,ballSerial,settleTime};
  }

  function restore(data) {
    if(!data||data.version!==1||!Number.isInteger(data.chapter)||data.chapter<0||data.chapter>=level.chapters.length||
      !data.position||!Number.isFinite(data.position.x+data.position.z)||!Array.isArray(data.balls)||data.balls.length>8)return false;
    const restored=[];
    for(const b of data.balls) {
      if(!['red','black','white'].includes(b.type)||!Number.isFinite(b.x+b.z+b.vx+b.vz))return false;
      restored.push({...ball(b.type,clamp(b.x,-halfW-.3,halfW+.3),clamp(b.z,-halfL-.3,halfL+.3)),
        id:finite(b.id,++ballSerial),vx:clamp(b.vx,-5.4,5.4),vz:clamp(b.vz,-5.4,5.4),active:!!b.active,
        roll:finite(b.roll),potProgress:clamp(finite(b.potProgress),0,1),cushions:clamp(finite(b.cushions),0,100)});
    }
    events=[];clock=Math.max(0,finite(data.elapsed));chapter=data.chapter;
    phase=['playing','settle','finished'].includes(data.phase)?data.phase:'playing';
    rackSolved=!!data.rackSolved;practice=!!data.practice;
    officialReds=clamp(finite(data.officialReds,data.redRemaining),0,3);
    visitedStops=level.chapters.map((_,i)=>!!data.visitedStops?.[i]);
    score=Math.max(0,finite(data.score));combo=Math.max(0,finite(data.combo));bestCombo=Math.max(combo,finite(data.bestCombo));
    pots=Math.max(0,finite(data.pots));scratches=Math.max(0,finite(data.scratches));distance=Math.max(0,finite(data.distance));
    checkpoint=data.checkpoint&&Number.isFinite(data.checkpoint.x+data.checkpoint.z)
      ?safeCheckpoint(data.checkpoint.x,data.checkpoint.z,finite(data.checkpoint.yaw))
      :safeCheckpoint(data.position.x,data.position.z,finite(data.yaw));
    const bounds=level.bounds;
    const pose=data.position.x>bounds.minX&&data.position.x<bounds.maxX&&data.position.z>bounds.minZ&&data.position.z<bounds.maxZ
      ?{x:data.position.x,z:data.position.z,yaw:finite(data.yaw)}:checkpoint;
    setPose(pose);balls=restored;
    // Restore relative clocks so JSON null never becomes an immediate phantom return.
    for(let i=0;i<balls.length;i++) {
      const b=balls[i],src=data.balls[i];
      b.returnAt=Number.isFinite(src.returnIn)?clock+Math.max(0,src.returnIn):Infinity;
      b.potAt=Number.isFinite(src.potAge)?clock-Math.max(0,src.potAge):-Infinity;
      b.cueTouchAt=Number.isFinite(src.cueAge)?clock-Math.max(0,src.cueAge):-Infinity;
      if(!b.active&&b.type==='white'&&!Number.isFinite(b.returnAt))b.returnAt=clock+.2;
    }
    ballSerial=Math.max(finite(data.ballSerial),...balls.map(b=>b.id));
    practiceAt=Number.isFinite(data.practiceIn)?clock+Math.max(0,data.practiceIn):Infinity;
    if(rackSolved&&!practice&&!Number.isFinite(practiceAt))practiceAt=clock+.5;
    settleTime=0;brakeAmount=0;wallCooldown=clock+.2;
    finishPosition=data.finishPosition?{...data.finishPosition}:phase==='finished'?{x:pose.x,y:0,z:pose.z,yaw:pose.yaw}:null;
    return true;
  }

  reset();
  return {
    step(input,dt) {
      const rawX=finite(input?.x),rawZ=finite(input?.z),length=Math.hypot(rawX,rawZ);
      const safeInput={x:length>1?rawX/length:rawX,z:length>1?rawZ/length:rawZ,brake:!!input?.brake};
      accumulator+=clamp(finite(dt),0,.1);let substeps=0;
      while(accumulator+1e-10>=FIXED&&substeps<13){accumulator-=FIXED;fixedStep(safeInput);substeps++;}
      diagnostics.substeps=substeps;
    },
    snapshot,drainEvents(){const result=events;events=[];return result;},reset,recover,serialize,restore
  };
}
