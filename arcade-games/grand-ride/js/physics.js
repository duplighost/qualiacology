import { sampleSurface, heightAt, bounds } from './terrain.js';

/**
 * Fixed 120 Hz momentum rider. No route data is consulted: every turn is the player's.
 * Public state: contract fields plus time, steer, push, jumpId, landId, lastAirTime,
 * lastLandingSpeed. jumpId and landId increment once per event; landImpact decays.
 * lean is radians (negative = lean right). pitch/roll are terrain alignment radians.
 * y is wheel-ground contact, not the character's center. createRiderState accepts
 * optional {x,z,yaw,speed} so a retry can start from a previously earned checkpoint.
 * stepRider returns the same state. Call with dt in seconds; elapsed frames >0.1s
 * are intentionally capped to prevent teleporting after a suspended browser tab.
 */
const H=1/120, G=19.5, MAX_DT=0.1;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finite=(n,f=0)=>Number.isFinite(n)?n:f;
const damp=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt);
const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function createRiderState(options={}) {
  const x=finite(options.x),z=finite(options.z,80),yaw=finite(options.yaw),speed=Math.max(0,finite(options.speed));
  return {
    x,y:heightAt(x,z),z,yaw,vx:-Math.sin(yaw)*speed,vy:0,vz:-Math.cos(yaw)*speed,speed,
    grounded:true,charge:0,lean:0,pitch:0,roll:0,crouch:0,landImpact:0,airTime:0,
    totalAirTime:0,distance:0,resetRequested:false,time:0,steer:0,push:0,
    jumpId:0,landId:0,lastAirTime:0,lastLandingSpeed:0,
    _acc:0,_buffer:0,_jumpPower:0,_releaseWasHigh:false,_sinceGround:0,
    _canCoyote:true,_groundVy:0,_landingCompression:0,_airElapsed:0,
    _lastHeld:false,_lastSurface:heightAt(x,z)
  };
}
function jump(s) {
  s.grounded=false;
  s.vy=s._jumpPower+Math.max(0,s._groundVy)*0.55;
  s._canCoyote=false;s._sinceGround=0.2;s._airElapsed=0;s.airTime=0;
  s.charge=0;s._buffer=0;s.jumpId++;
}
function integrate(s,i,dt) {
  s.time+=dt;
  s.steer=damp(s.steer,i.steer,13,dt);
  s.landImpact=damp(s.landImpact,0,8,dt);
  s._landingCompression=damp(s._landingCompression,0,12,dt);
  s._buffer=Math.max(0,s._buffer-dt);
  if(i.jumpHeld) s.charge=clamp(s.charge+dt/0.8,0,1);
  else s.charge=Math.max(0,s.charge-dt*5);
  if(s._buffer>0&&(s.grounded||(s._canCoyote&&s._sinceGround<0.115)))jump(s);
  const oldX=s.x,oldZ=s.z,oldY=s.y;
  const surf=sampleSurface(s.x,s.z);
  const gx=-surf.nx/surf.ny,gz=-surf.nz/surf.ny;
  let v=Math.hypot(s.vx,s.vz);
  const turnRate=(0.42+1.7*Math.min(1,v/3))/(1+v*0.027)*(s.grounded?1:0.7);
  s.yaw=wrapAngle(s.yaw-s.steer*turnRate*dt);
  const fx=-Math.sin(s.yaw),fz=-Math.cos(s.yaw);
  if(s.grounded) {
    const thrust=11.5*i.throttle*Math.max(0,1-(v/23.5)**3);
    const downhillX=G*surf.nx*surf.ny,downhillZ=G*surf.nz*surf.ny;
    s.vx+=(fx*thrust+downhillX)*dt;
    s.vz+=(fz*thrust+downhillZ)*dt;
    v=Math.hypot(s.vx,s.vz);
    if(v>0.00001) {
      const velocityYaw=Math.atan2(-s.vx,-s.vz);
      const slip=wrapAngle(s.yaw-velocityYaw);
      const grip=10.5-3.0*Math.abs(s.steer)*Math.min(1,v/22);
      const direction=velocityYaw+slip*(1-Math.exp(-grip*dt));
      // A carved turn redirects momentum; only a small amount is scrubbed.
      const drag=0.19+0.017*v+0.24*Math.abs(s.steer)+25*i.brake;
      v=Math.max(0,Math.min(34,v-drag*dt));
      s.vx=-Math.sin(direction)*v;s.vz=-Math.cos(direction)*v;
    }
  } else {
    s._sinceGround+=dt;s._airElapsed+=dt;s.airTime=s._airElapsed;s.totalAirTime+=dt;
    if(v>0.0001) {
      const vyaw=Math.atan2(-s.vx,-s.vz),slip=wrapAngle(s.yaw-vyaw);
      const direction=vyaw+slip*(1-Math.exp(-1.3*dt));
      v=Math.max(0,v-(0.06+1.2*i.brake)*dt);
      s.vx=-Math.sin(direction)*v;s.vz=-Math.cos(direction)*v;
    }
    s.vy-=G*dt;
    s.y+=s.vy*dt;
  }
  s.x+=s.vx*dt;s.z+=s.vz*dt;
  const next=sampleSurface(s.x,s.z);
  const nextGroundVy=(next.height-surf.height)/dt;
  if(s.grounded) {
    // When a convex crest falls away faster than gravity can follow, leave it.
    const curvatureAccel=(nextGroundVy-s._groundVy)/dt;
    const ballistic=oldY+s._groundVy*dt-0.5*G*dt*dt;
    if(v>8&&s._groundVy>0.7&&curvatureAccel < -G*1.12&&ballistic>next.height+0.00035) {
      s.grounded=false;s.vy=s._groundVy-G*dt;s.y=ballistic;
      s._canCoyote=true;s._sinceGround=0;s._airElapsed=dt;s.airTime=dt;
      s.totalAirTime+=dt;
    } else {
      s.y=next.height;s.vy=nextGroundVy;s._groundVy=nextGroundVy;
      s._sinceGround=0;s._canCoyote=true;
    }
  } else if(s.y<=next.height&&s._airElapsed>0.025) {
    const impact=Math.max(0,nextGroundVy-s.vy);
    s.lastAirTime=s._airElapsed;s.lastLandingSpeed=v;
    s.grounded=true;s.y=next.height;s.vy=nextGroundVy;s._groundVy=nextGroundVy;
    s._sinceGround=0;s._canCoyote=true;s.airTime=0;s._airElapsed=0;
    s.landId++;s.landImpact=clamp(impact,0,22);
    s._landingCompression=clamp(impact/20,0.12,0.62);
    // Firm contact with very little punitive speed loss for an aligned landing.
    const alignment=Math.abs(wrapAngle(s.yaw-Math.atan2(-s.vx,-s.vz)));
    const retain=1-Math.min(0.08,alignment*0.025+Math.max(0,impact-11)*0.002);
    s.vx*=retain;s.vz*=retain;
  }
  s.speed=Math.hypot(s.vx,s.vz);
  s.distance+=Math.hypot(s.x-oldX,s.z-oldZ);
  const aligned=sampleSurface(s.x,s.z);
  const agx=-aligned.nx/aligned.ny,agz=-aligned.nz/aligned.ny;
  const slopePitch=Math.atan(agx*fx+agz*fz);
  const slopeRoll=Math.atan(agx*Math.cos(s.yaw)-agz*Math.sin(s.yaw));
  s.pitch=damp(s.pitch,s.grounded?slopePitch:clamp(Math.atan2(s.vy,s.speed+5)*0.55,-0.28,0.35),12,dt);
  s.roll=damp(s.roll,s.grounded?slopeRoll:0,9,dt);
  s.lean=damp(s.lean,-s.steer*0.48*Math.min(1,s.speed/12)*(s.grounded?1:0.5),11,dt);
  s.crouch=damp(s.crouch,(i.jumpHeld?0.12+s.charge*0.62:0.03)+s._landingCompression,17,dt);
  s.push=damp(s.push,s.grounded?i.throttle*Math.max(0,1-s.speed/24):0,8,dt);
  s._lastSurface=next.height;
  if(s.x<bounds.minX-2||s.x>bounds.maxX+2||s.z<bounds.minZ-2||s.z>bounds.maxZ+2||s.y<-15||s.y>80) s.resetRequested=true;
  if(![s.x,s.y,s.z,s.vx,s.vy,s.vz,s.yaw].every(Number.isFinite)) s.resetRequested=true;
}
export function stepRider(state,input={},dt=1/60) {
  if(state.resetRequested)return state;
  if(!Number.isFinite(dt)||dt<=0)return state;
  const i={steer:clamp(finite(input.steer),-1,1),throttle:clamp(finite(input.throttle),0,1),brake:clamp(finite(input.brake),0,1),jumpHeld:!!input.jumpHeld};
  const released=!!input.jumpReleased;
  if(released&&!state._releaseWasHigh) {
    state._buffer=0.145;
    state._jumpPower=4.8+4.1*state.charge;
  }
  state._releaseWasHigh=released;
  state._lastHeld=i.jumpHeld;
  state._acc+=Math.min(dt,MAX_DT);
  let steps=0;
  while(state._acc+1e-10>=H&&steps++<13) {
    integrate(state,i,H);
    state._acc-=H;
  }
  return state;
}
