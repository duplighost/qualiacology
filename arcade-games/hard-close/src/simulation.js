const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const norm=(x,z)=>{let d=Math.hypot(x,z);return d>1?{x:x/d,z:z/d}:{x,z};};
export const PHYSICS={gravity:22,runSpeed:10,acceleration:44,airAcceleration:15,jumpSpeed:6.7,gripReach:1.75,radius:.34,kick:8.2,maxSpeed:25,standingHeight:1.77,slideHeight:.91};

export function edgePosition(d){
  if(d.axis==='x')return {x:d.x,y:d.y+Math.sin(d.angle)*d.r,z:d.z+Math.cos(d.angle)*d.r};
  return {x:d.x+Math.cos(d.angle)*d.r,y:d.y,z:d.z+Math.sin(d.angle)*d.r};
}
export function edgeVelocity(d){
  if(d.axis==='x')return {x:0,y:Math.cos(d.angle)*d.r*d.omega,z:-Math.sin(d.angle)*d.r*d.omega};
  return {x:-Math.sin(d.angle)*d.r*d.omega,y:0,z:Math.cos(d.angle)*d.r*d.omega};
}
export function launchVelocity(d,p){
  const v=edgeVelocity(d), speed=Math.hypot(v.x,v.z), scale=speed>PHYSICS.maxSpeed?PHYSICS.maxSpeed/speed:1;
  return {x:v.x*scale,y:clamp(Math.max(0,v.y)+PHYSICS.kick,PHYSICS.kick,16),z:v.z*scale};
}
export function shutterOpening(s,time){
  const t=((time+s.phase)%s.period+s.period)%s.period/s.period;
  if(t<.49)return 1;
  if(t<.68)return lerp(1,.2,(t-.49)/.19);
  if(t<.78)return .2;
  return lerp(.2,1,(t-.78)/.22);
}

export class GameSimulation {
  constructor(level){this.level=level;this.platformSolids=this.buildPlatformSolids();this.events=[];this.lastDoor=null;this.lockUntil=0;this.lastStep=0;this.coyote=0;this.hopBuffer=0;this.checkpoint=null;this.completedCheckpoints=new Set();this.resetState();}
  resetState(){
    const l=this.level;
    this.state={mode:'title',phase:'outbound',time:0,runTime:0,remaining:l.prototype?150:420,practice:false,player:{...l.start,vx:0,vy:0,vz:0,yaw:0,grounded:true,attached:null,gripAge:0,landing:0,slide:false},doors:l.doors.map(d=>({...d,omega:0,jammed:false,impact:0,grabs:0})),shutters:l.shutters.map(d=>({...d,opening:1,jammed:false,warningCycle:-1})),nearestDoor:null,checkpointIndex:0,sectionIndex:0,flow:0,chain:0,bestChain:0,falls:0,slams:0,hint:'HOLD SPACE NEAR THE WHITE EDGE',goal:'MAIN DRIVE',finishTime:null,events:[],exitOpen:false,checkpointKey:'outbound:0',launchCount:0,grabs:0,fallFlash:0,driveJammed:false};
    this.events=[];this.lastDoor=null;this.lockUntil=0;this.lastStep=0;this.completedCheckpoints.clear();this.checkpoint=null;this.coyote=.12;this.hopBuffer=0;
  }
  start(practice=false){this.resetState();this.state.mode='playing';this.state.practice=practice;this.makeCheckpoint('outbound:0',0,false);}
  restart(practice=false){this.start(practice);}
  pause(value){if(value&&this.state.mode==='playing')this.state.mode='paused';else if(!value&&this.state.mode==='paused')this.state.mode='playing';}
  emit(type,props={}){const p=this.state.player;this.events.push({type,x:p.x,y:p.y,z:p.z,...props});}
  consumeEvents(){return this.events.splice(0);}
  makeCheckpoint(key,index,announce=true){
    const s=this.state,p=s.player;
    if(this.completedCheckpoints.has(key))return;
    if(!this.checkpointSupported(p))return;
    this.completedCheckpoints.add(key);s.checkpointIndex=index;s.checkpointKey=key;
    const copy=JSON.parse(JSON.stringify(s));copy.player={...copy.player,vx:0,vy:0,vz:0,attached:null,grounded:true};
    copy.remaining=Math.max(copy.remaining,90);copy.events=[];copy.flow=0;copy.chain=0;
    this.checkpoint={version:1,state:copy,completed:[...this.completedCheckpoints]};
    if(announce)this.emit('checkpoint',{section:index});
  }
  serializeCheckpoint(){return this.checkpoint?JSON.parse(JSON.stringify(this.checkpoint)):null;}
  restoreSaved(data){
    // Saved positions and mechanism states are data, never a replacement for authored geometry.
    if(!data||data.version!==1||!data.state||!Array.isArray(data.completed))return false;
    const saved=data.state,p=saved.player;
    if(!p||!['outbound','return'].includes(saved.phase)||!Array.isArray(saved.doors)||!Array.isArray(saved.shutters))return false;
    if(saved.doors.length!==this.level.doors.length||saved.shutters.length!==this.level.shutters.length)return false;
    if(!['x','y','z','vx','vy','vz','yaw','gripAge','landing'].every(k=>Number.isFinite(p[k])))return false;
    if(Math.abs(p.x)>40||p.y < -9||p.y>60||p.z < -25||p.z>this.level.length+40||p.attached!==null||typeof p.grounded!=='boolean')return false;
    if(!this.checkpointSupported(p))return false;
    const numbers=['time','runTime','remaining','checkpointIndex','sectionIndex','flow','chain','bestChain','falls','slams','launchCount','grabs'];
    if(!numbers.every(k=>Number.isFinite(saved[k])&&saved[k]>=0)||saved.sectionIndex>=this.level.sections.length)return false;
    if(!['practice','exitOpen','driveJammed'].every(k=>typeof saved[k]==='boolean')||typeof saved.checkpointKey!=='string')return false;
    if(!data.completed.every(k=>typeof k==='string'&&k.length<80)||data.completed.length>64)return false;
    const doors=[];for(let i=0;i<this.level.doors.length;i++){
      const def=this.level.doors[i],d=saved.doors[i];
      if(!d||d.id!==def.id||!['angle','omega','impact','grabs'].every(k=>Number.isFinite(d[k]))||typeof d.jammed!=='boolean')return false;
      if(d.angle<def.minAngle-.001||d.angle>def.maxAngle+.001||Math.abs(d.omega)>5||d.grabs<0)return false;
      doors.push({...def,angle:d.angle,omega:d.omega,impact:clamp(d.impact,0,1),grabs:d.grabs,jammed:d.jammed});
    }
    const shutters=[];for(let i=0;i<this.level.shutters.length;i++){
      const def=this.level.shutters[i],g=saved.shutters[i];
      if(!g||g.id!==def.id||!Number.isFinite(g.opening)||g.opening<0||g.opening>1||typeof g.jammed!=='boolean'||!Number.isFinite(g.warningCycle))return false;
      shutters.push({...def,opening:g.opening,jammed:g.jammed,warningCycle:g.warningCycle});
    }
    const restored=JSON.parse(JSON.stringify(saved));restored.doors=doors;restored.shutters=shutters;restored.mode='playing';restored.events=[];
    restored.player={...p,vx:0,vy:0,vz:0,attached:null,slide:false};
    this.checkpoint={version:1,state:JSON.parse(JSON.stringify(restored)),completed:[...data.completed]};this.state=restored;this.completedCheckpoints=new Set(data.completed);this.lastDoor=null;this.events=[];this.lockUntil=0;this.coyote=.12;this.hopBuffer=0;return true;
  }
  retry(fall=false){
    if(!this.checkpoint)return;
    const prev=this.state, falls=prev.falls+(fall?1:0), runTime=prev.runTime;
    this.state=JSON.parse(JSON.stringify(this.checkpoint.state));this.state.mode='playing';this.state.falls=falls;this.state.runTime=runTime;this.state.fallFlash=1;
    this.completedCheckpoints=new Set(this.checkpoint.completed);this.state.remaining=Math.max(90,this.state.remaining);this.events=[];this.lastDoor=null;this.lockUntil=0;this.coyote=.12;this.hopBuffer=0;
    if(fall)this.emit('fall');
  }
  lineOfSight(p,e,ownDoor){
    const handY=p.y+1.25;
    for(const g of this.state.shutters){
      if(g.jammed)continue;
      const dz=e.z-p.z;if(Math.abs(dz)<1e-5)continue;
      const t=(g.z-p.z)/dz;if(t<=0||t>=1)continue;
      const x=lerp(p.x,e.x,t),y=lerp(handY,e.y,t);
      if(Math.abs(x-g.x)<g.w/2&&y>g.y+g.h*g.opening&&y<g.y+g.h)return false;
    }
    for(const d of this.state.doors){
      if(d.id===ownDoor||d.axis!=='y')continue;
      const end=edgePosition(d),nx=-Math.sin(d.angle),nz=Math.cos(d.angle);
      const a=(p.x-d.x)*nx+(p.z-d.z)*nz,b=(e.x-d.x)*nx+(e.z-d.z)*nz;
      if(a*b>=0)continue;
      const t=a/(a-b),x=lerp(p.x,e.x,t),z=lerp(p.z,e.z,t),y=lerp(handY,e.y,t);
      const along=(x-d.x)*Math.cos(d.angle)+(z-d.z)*Math.sin(d.angle);
      if(along>.3&&along<d.r-.2&&y>d.y-1.2&&y<d.y+1.55)return false;
    }
    return true;
  }
  findGrip(){
    const s=this.state,p=s.player;
    if(p.attached)return null;
    let best=null,dist=PHYSICS.gripReach;
    for(const d of s.doors){
      if(d.id===this.lastDoor&&s.time<this.lockUntil)continue;
      if(Math.abs(d.z-p.z)>d.r+3.5)continue;
      const e=edgePosition(d),n=Math.hypot(e.x-p.x,e.y-(p.y+1.25),e.z-p.z);
      if(n<dist&&this.lineOfSight(p,e,d.id)){dist=n;best=d;}
    }
    return best;
  }
  attach(d,input={}){
    const s=this.state,p=s.player,e=edgePosition(d),v=edgeVelocity({...d,omega:1});
    const incoming=(p.vx*v.x+p.vy*v.y+p.vz*v.z)/(d.r*d.r);
    const intent=((input.x||0)*v.x+(input.z||0)*v.z)/d.r;
    // A deliberate grip trades some translational energy into the panel's angular inertia.
    d.omega=clamp((d.omega*.32+incoming*.85),-3.3,3.3);
    // A stationary catch waits for a deliberate pump. Meaningful approach motion keeps its sign.
    if(Math.abs(d.omega)<.12&&Math.abs(intent)>.15)d.omega=Math.sign(intent)*.12;
    d.grabs++;p.attached=d.id;p.gripAge=0;p.grounded=false;p.x=e.x;p.y=e.y-1.25;p.z=e.z;p.vx=0;p.vy=0;p.vz=0;s.grabs++;s.chain++;s.bestChain=Math.max(s.bestChain,s.chain);s.flow=clamp(s.flow+.17,0,1);this.hopBuffer=0;
    this.emit('grab',{doorId:d.id,strength:Math.min(1,Math.abs(d.omega)/3)});
  }
  release(){
    const s=this.state,p=s.player,d=s.doors.find(d=>d.id===p.attached);if(!d)return;
    const v=launchVelocity(d,p);p.vx=v.x;p.vy=v.y;p.vz=v.z;p.attached=null;p.grounded=false;p.gripAge=0;
    this.lastDoor=d.id;this.lockUntil=s.time+.42;s.launchCount++;this.emit('release',{doorId:d.id,strength:Math.min(1,Math.hypot(v.x,v.z)/22)});
  }
  slam(d,omega,stopSide){
    const s=this.state,expected=d.forwardSign>0?1:-1;
    if(stopSide!==expected)return;
    const energy=.5*d.mass*d.r*d.r*omega*omega;
    if(energy<50||d.jammed)return;
    if(!d.shutterId&&!d.final){if(d.impact<.25)this.emit('doorImpact',{x:d.x,y:d.y,z:d.z,doorId:d.id,strength:clamp(energy/300,.2,.75)});d.impact=1;return;}
    d.jammed=true;d.impact=1;s.slams++;s.flow=clamp(s.flow+.3,0,1);
    const shutter=s.shutters.find(g=>g.id===d.shutterId);
    if(shutter){shutter.jammed=true;shutter.opening=1;}
    this.emit('slam',{x:d.x,y:d.y,z:d.z,doorId:d.id,strength:clamp(energy/240,.3,1)});
    if(d.final&&s.phase==='outbound'){
      s.phase='return';s.goal='STAFF EXIT';s.exitOpen=true;s.driveJammed=true;s.remaining=Math.max(s.remaining,180);s.hint='THE STAFF EXIT IS OPEN. GO BACK THE WAY YOU CHANGED.';
      this.emit('turnaround',{doorId:d.id});
    }
  }
  updateDoors(dt,input){
    const s=this.state,p=s.player;
    for(const d of s.doors){
      d.previousAngle=d.angle;
      d.impact=Math.max(0,d.impact-dt*2.8);
      const attached=p.attached===d.id;
      if(attached){
        const dir=Math.sign(d.omega)||d.forwardSign*(s.phase==='return'?-1:1);
        const tangent=edgeVelocity({...d,omega:1});
        const intent=(input.x*tangent.x+input.z*tangent.z)/Math.max(d.r,1);
        const pump=Math.abs(input.x)+Math.abs(input.z)>.15?intent*5.4:0;
        d.omega+=(pump/d.mass-dir*.16)*dt;
        if(input.brake)d.omega*=Math.exp(-4*dt);
        d.omega=clamp(d.omega,-3.6,3.6);
      }else { if(d.axis==='x')d.omega-=Math.cos(d.angle)*1.5*dt; d.omega*=Math.exp(-1.35*dt); }
      d.angle+=d.omega*dt;
      if(d.angle>d.maxAngle){const impact=d.omega;d.angle=d.maxAngle;this.slam(d,impact,1);d.omega=-Math.abs(impact)*.46;}
      if(d.angle<d.minAngle){const impact=d.omega;d.angle=d.minAngle;this.slam(d,impact,-1);d.omega=Math.abs(impact)*.46;}
      if(Math.abs(d.omega)<.0005)d.omega=0;
    }
  }
  attachedBlocked(old,next,ownDoor){
    for(const g of this.state.shutters){
      if(g.jammed||Math.abs(next.x-g.x)>g.w/2+.34)continue;
      if(next.y+PHYSICS.standingHeight<g.y+g.opening*g.h-.05||next.y>g.y+g.h)continue;
      if(Math.abs(next.z-g.z)<.53||(old.z-g.z)*(next.z-g.z)<0)return true;
    }
    for(const d of this.state.doors){
      if(d.id===ownDoor||d.axis!=='y')continue;
      if(next.y>d.y+1.65||next.y+PHYSICS.standingHeight<d.y-1.25)continue;
      const cx=Math.cos(d.angle),sz=Math.sin(d.angle),along=(next.x-d.x)*cx+(next.z-d.z)*sz;
      if(along<.25||along>d.r-.3)continue;
      const dist=-(next.x-d.x)*sz+(next.z-d.z)*cx,prev=-(old.x-d.x)*sz+(old.z-d.z)*cx;
      if(Math.abs(dist)<.43||dist*prev<0)return true;
    }
    return !this.state.exitOpen&&next.z<-4.6&&next.x>-11&&next.x<11;
  }
  updateShutters(dt){
    const s=this.state;
    for(const g of s.shutters){
      if(g.jammed){g.opening=1;continue;}
      const raw=(s.time+g.phase)/g.period,cycle=Math.floor(raw),phase=raw-cycle;
      const warning=.49-.5/g.period;
      if(phase>=warning&&phase<.49&&g.warningCycle!==cycle){g.warningCycle=cycle;this.emit('shutterWarning',{x:g.x,y:g.y+2,z:g.z,strength:.7});}
      g.opening=shutterOpening(g,s.time);
    }
  }
  collidePanels(old){
    const s=this.state,p=s.player;
    for(const d of s.doors){
      if(d.id===p.attached||Math.abs(d.z-p.z)>d.r+2)continue;
      if(d.axis==='x'){
        if(Math.abs(p.x-d.x)>1.72)continue;
        const sy=Math.sin(d.angle),cz=Math.cos(d.angle),half=(p.slide?PHYSICS.slideHeight:PHYSICS.standingHeight)/2,center=p.y+half;
        const along=(center-d.y)*sy+(p.z-d.z)*cz,extent=Math.abs(cz)*half+.25;
        if(along < -.1||along>d.r+.15)continue;
        const dist=(center-d.y)*cz-(p.z-d.z)*sy,prev=(old.y+half-d.y)*cz-(old.z-d.z)*sy;
        if(Math.abs(dist)<extent||dist*prev<0){
          const side=Math.sign(prev)||Math.sign(dist)||-1,fix=side*extent-dist;
          p.y+=cz*fix;p.z-=sy*fix;
          const vn=p.vy*cz-p.vz*sy;if(vn*side<0){p.vy-=cz*vn;p.vz+=sy*vn;}
        }
        continue;
      }
      if(p.y>d.y+1.65||p.y+PHYSICS.standingHeight<d.y-1.25)continue;
      const cx=Math.cos(d.angle),sz=Math.sin(d.angle),nx=-sz,nz=cx;
      const along=(p.x-d.x)*cx+(p.z-d.z)*sz;
      if(along<.25||along>d.r-.3)continue;
      const dist=(p.x-d.x)*nx+(p.z-d.z)*nz,prev=(old.x-d.x)*nx+(old.z-d.z)*nz;
      if(Math.abs(dist)<.43||dist*prev<0){
        const side=Math.sign(prev)||Math.sign(dist)||1,fix=side*.43-dist;p.x+=nx*fix;p.z+=nz*fix;
        const normalVelocity=p.vx*nx+p.vz*nz,doorVelocity=d.omega*along;
        if(normalVelocity*side<0){p.vx-=nx*normalVelocity*.95;p.vz-=nz*normalVelocity*.95;}
        const push=clamp(doorVelocity-normalVelocity,-8,8)*.3;p.vx+=nx*push;p.vz+=nz*push;
      }
    }
    for(const g of s.shutters){
      if(Math.abs(p.x-g.x)>g.w/2+.2)continue;
      if(p.y+ (p.slide?PHYSICS.slideHeight:PHYSICS.standingHeight) < g.y+g.opening*g.h-.05||p.y>g.y+g.h)continue;
      if(Math.abs(p.z-g.z)<.5||(old.z-g.z)*(p.z-g.z)<0){
        p.z=g.z+(Math.sign(old.z-g.z)||-1)*.53;p.vz*=.12;s.flow=Math.max(0,s.flow-.03);
      }
    }
    if(!s.exitOpen&&p.z<-4.6&&p.x>-11&&p.x<11){p.z=-4.6;p.vz=Math.max(0,p.vz);}
  }
  buildPlatformSolids(){
    const solids=[];
    for(const a of this.level.platforms){
      const x0=a.x-a.w/2,x1=a.x+a.w/2,z0=a.z-a.d/2,z1=a.z+a.d/2;
      // Match the rendered .66 m slab, inset .26 m underside and perimeter rim.
      solids.push({x0,x1,z0,z1,y0:a.y-.66,y1:a.y,surface:a,top:true});
      solids.push({x0:x0+.065,x1:x1-.065,z0:z0+.065,z1:z1-.065,y0:a.y-.92,y1:a.y-.66,surface:a});
      for(const [lx,hx,lz,hz] of [[x0,x0+.2,z0,z1],[x1-.2,x1,z0,z1],[x0,x1,z0,z0+.2],[x0,x1,z1-.2,z1]])solids.push({x0:lx,x1:hx,z0:lz,z1:hz,y0:a.y-.755,y1:a.y-.66,surface:a});
    }
    return solids;
  }
  groundAt(x,z,maxY=Infinity){
    // Stable foot support keeps the original 12 cm edge tolerance. The wider
    // body radius below can touch a lip before the feet reach this support area.
    let best=null;
    for(const a of this.level.platforms){if(a.y<=maxY&&Math.abs(x-a.x)<=a.w/2+.12&&Math.abs(z-a.z)<=a.d/2+.12){if(!best||a.y>best.y)best=a;}}
    return best;
  }
  checkpointSupported(p){
    if(!p.grounded||p.attached)return false;
    const surface=this.groundAt(p.x,p.z,p.y+.03);
    if(!surface||Math.abs(p.y-surface.y)>.03)return false;
    const r=PHYSICS.radius;
    return !this.platformSolids.some(a=>p.x>a.x0-r+1e-7&&p.x<a.x1+r-1e-7&&p.z>a.z0-r+1e-7&&p.z<a.z1+r-1e-7&&p.y<a.y1-1e-7&&p.y+PHYSICS.standingHeight>a.y0+1e-7);
  }
  collidePlatforms(old){
    const p=this.state.player,r=PHYSICS.radius,h=p.slide?PHYSICS.slideHeight:PHYSICS.standingHeight,eps=1e-7;
    const pos={...old},move={x:p.x-old.x,y:p.y-old.y,z:p.z-old.z};let impact=0;
    const stop=(axis,side)=>{const key=`v${axis}`;if(p[key]*side<0){if(axis==='y'&&side>0)impact=Math.max(impact,-p.vy);p[key]=0;}};
    const depenetrate=()=>{
      for(let pass=0;pass<6;pass++){
        let fixed=false;
        for(const a of this.platformSolids){
          if(pos.x<=a.x0-r+eps||pos.x>=a.x1+r-eps||pos.z<=a.z0-r+eps||pos.z>=a.z1+r-eps||pos.y>=a.y1-eps||pos.y+h<=a.y0+eps)continue;
          // Preserve the existing 22 cm near-top landing grace. Deep side hits
          // remain side hits; an ordinary hop still cannot climb a 1.3 m deck.
          if(a.top&&pos.y>=a.y1-.22&&pos.x>=a.x0-r&&pos.x<=a.x1+r&&pos.z>=a.z0-r&&pos.z<=a.z1+r){pos.y=a.y1;stop('y',1);fixed=true;continue;}
          const exits=[{axis:'x',value:a.x0-r,side:-1},{axis:'x',value:a.x1+r,side:1},{axis:'z',value:a.z0-r,side:-1},{axis:'z',value:a.z1+r,side:1},{axis:'y',value:a.y0-h,side:-1}];
          exits.sort((a,b)=>Math.abs(a.value-pos[a.axis])-Math.abs(b.value-pos[b.axis]));
          const e=exits[0];pos[e.axis]=e.value;stop(e.axis,e.side);fixed=true;
        }
        if(!fixed)break;
      }
    };
    depenetrate();
    for(let pass=0;pass<4;pass++){
      let hit=null;
      const offer=(t,axis,side,value,surface)=>{if(t>=-eps&&t<=1+eps&&(!hit||t<hit.t-eps)){hit={t:clamp(t,0,1),axis,side,value,surface};}};
      for(const a of this.platformSolids){
        if(Math.max(pos.x,pos.x+move.x)<a.x0-r||Math.min(pos.x,pos.x+move.x)>a.x1+r||Math.max(pos.z,pos.z+move.z)<a.z0-r||Math.min(pos.z,pos.z+move.z)>a.z1+r||Math.max(pos.y,pos.y+move.y)+h<a.y0||Math.min(pos.y,pos.y+move.y)>a.y1)continue;
        if(a.top&&move.y< -eps&&pos.y>=a.y1-eps){
          const t=(a.y1-pos.y)/move.y,x=pos.x+move.x*t,z=pos.z+move.z*t;
          if(x>=a.x0-r&&x<=a.x1+r&&z>=a.z0-r&&z<=a.z1+r)offer(t,'y',1,a.y1,a.surface);
        }
        if(move.y>eps&&pos.y+h<=a.y0+eps){
          const t=(a.y0-h-pos.y)/move.y,x=pos.x+move.x*t,z=pos.z+move.z*t;
          if(x>=a.x0-r&&x<=a.x1+r&&z>=a.z0-r&&z<=a.z1+r)offer(t,'y',-1,a.y0-h,null);
        }
        for(const axis of ['x','z']){
          const delta=move[axis];if(Math.abs(delta)<eps)continue;
          const side=delta>0?-1:1,value=axis==='x'?(side<0?a.x0-r:a.x1+r):(side<0?a.z0-r:a.z1+r);
          if(side<0?pos[axis]>value+eps:pos[axis]<value-eps)continue;
          const t=(value-pos[axis])/delta,y=pos.y+move.y*t,other=axis==='x'?pos.z+move.z*t:pos.x+move.x*t,lo=axis==='x'?a.z0-r:a.x0-r,hi=axis==='x'?a.z1+r:a.x1+r;
          if(y<a.y1-eps&&y+h>a.y0+eps&&other>=lo&&other<=hi)offer(t,axis,side,value,null);
        }
      }
      if(!hit){pos.x+=move.x;pos.y+=move.y;pos.z+=move.z;break;}
      pos.x+=move.x*hit.t;pos.y+=move.y*hit.t;pos.z+=move.z*hit.t;pos[hit.axis]=hit.value;
      move.x*=1-hit.t;move.y*=1-hit.t;move.z*=1-hit.t;move[hit.axis]=0;stop(hit.axis,hit.side);
      if(Math.abs(move.x)+Math.abs(move.y)+Math.abs(move.z)<eps)break;
    }
    depenetrate();p.x=pos.x;p.y=pos.y;p.z=pos.z;
    const surface=this.groundAt(p.x,p.z,p.y+.03);
    return {surface:surface&&p.vy<=0&&Math.abs(p.y-surface.y)<=.03?surface:null,impact};
  }
  update(dt,raw={}){
    const s=this.state;
    if(s.mode==='title'){s.time+=dt;for(let i=0;i<s.doors.length;i++){const d=s.doors[i];d.angle=this.level.doors[i].angle+Math.sin(s.time*.42+i)*.11;d.omega=Math.cos(s.time*.42+i)*.046;}this.updateShutters(dt);return;}
    if(s.mode==='paused')return;
    dt=Math.min(dt,1/30);
    const dir=norm(raw.x||0,raw.z||0),input={...raw,...dir};const p=s.player;
    s.time+=dt;p.landing=Math.max(0,p.landing-dt*3.3);s.fallFlash=Math.max(0,s.fallFlash-dt*3.7);
    if(s.mode==='playing'){s.runTime+=dt;if(!s.practice)s.remaining-=dt;}
    this.updateShutters(dt);
    if(input.gripReleased&&p.attached)this.release();
    let target=this.findGrip();s.nearestDoor=target?.id||null;
    if((input.grip||input.gripPressed)&&target&&!p.attached)this.attach(target,input);
    if(input.gripReleased&&!input.grip&&p.attached)this.release();
    if(input.gripPressed&&!p.attached&&!target&&this.coyote>0)this.hopBuffer=.13;
    this.updateDoors(dt,input);
    p.slide=!!input.brake&&p.grounded;
    const old={x:p.x,y:p.y,z:p.z};
    if(p.attached){
      const d=s.doors.find(d=>d.id===p.attached);let e=edgePosition(d);
      if(this.attachedBlocked(old,{x:e.x,y:e.y-1.25,z:e.z},d.id)){
        d.angle=d.previousAngle;d.omega*=-.25;e=edgePosition(d);
      }
      const v=edgeVelocity(d);
      p.x=e.x;p.y=e.y-1.25;p.z=e.z;p.vx=v.x;p.vy=v.y;p.vz=v.z;p.grounded=false;p.gripAge+=dt;p.yaw=Math.atan2(d.x-p.x,d.z-p.z);this.coyote=0;
    }else{
      const hasIntent=Math.hypot(input.x,input.z)>.05,ground=p.grounded;
      if(ground){
        if(hasIntent){
          const speed=Math.hypot(p.vx,p.vz),targetSpeed=Math.max(PHYSICS.runSpeed,speed*.993),k=1-Math.exp(-7.5*dt);
          p.vx=lerp(p.vx,input.x*targetSpeed,k);p.vz=lerp(p.vz,input.z*targetSpeed,k);
        }else{const drag=Math.exp(-7*dt);p.vx*=drag;p.vz*=drag;}
        if(input.brake){const drag=Math.exp(-9*dt);p.vx*=drag;p.vz*=drag;}
      }else{
        // Steering can redirect earned launch speed; it cannot manufacture a faster run in midair.
        const speedBefore=Math.hypot(p.vx,p.vz),airLimit=Math.max(PHYSICS.runSpeed,speedBefore);
        p.vx+=input.x*PHYSICS.airAcceleration*dt;p.vz+=input.z*PHYSICS.airAcceleration*dt;
        const steered=Math.hypot(p.vx,p.vz);if(steered>airLimit){p.vx*=airLimit/steered;p.vz*=airLimit/steered;}
        const drag=Math.exp(-(input.brake?2.6:.16)*dt);p.vx*=drag;p.vz*=drag;
      }
      const hs=Math.hypot(p.vx,p.vz);if(hs>PHYSICS.maxSpeed){p.vx*=PHYSICS.maxSpeed/hs;p.vz*=PHYSICS.maxSpeed/hs;}
      if(this.hopBuffer>0&&this.coyote>0){p.vy=PHYSICS.jumpSpeed;p.grounded=false;this.coyote=0;this.hopBuffer=0;this.emit('jump',{strength:.5});}
      this.hopBuffer=Math.max(0,this.hopBuffer-dt);
      p.x+=p.vx*dt;p.z+=p.vz*dt;p.vy-=PHYSICS.gravity*dt;p.y+=p.vy*dt;
      this.collidePanels(old);
      const contact=this.collidePlatforms(old),surface=contact.surface;
      const impact=Math.max(-p.vy,contact.impact);
      // A real rim contact deserves its impact feedback even when the feet
      // reach stable support on the next tick. The later support is not a second hit.
      if(!p.grounded&&impact>2.7&&(surface||contact.impact>0)){p.landing=clamp(impact/15,.1,1);this.emit('land',{strength:p.landing});s.flow=clamp(s.flow+.04,0,1);}
      if(surface){
        p.y=surface.y;p.vy=0;
        p.grounded=true;this.coyote=.12;
        if(surface.checkpoint&&s.mode==='playing'){
          const key=`${s.phase}:${surface.id}`;
          // Only broad aprons and the drive have checkpoint flags.
          this.makeCheckpoint(key,surface.section,s.checkpointKey!==key);
        }
      }else{p.grounded=false;this.coyote=Math.max(0,this.coyote-dt);}
      if(Math.hypot(p.vx,p.vz)>.3)p.yaw=Math.atan2(p.vx,p.vz);
      if(p.grounded&&Math.hypot(p.vx,p.vz)>2.5){
        this.lastStep+=Math.hypot(p.vx,p.vz)*dt;if(this.lastStep>2.05){this.lastStep%=2.05;this.emit('step',{strength:clamp(Math.hypot(p.vx,p.vz)/18,.15,.8)});}
      }
    }
    s.sectionIndex=clamp(Math.floor(p.z/64),0,this.level.sections.length-1);
    s.flow=Math.max(0,s.flow-dt*(p.grounded?.035:.015));
    if(p.grounded&&Math.hypot(p.vx,p.vz)<2.2)s.chain=0;
    if(s.mode==='playing'&&(p.y<-9||Math.abs(p.x)>40||s.remaining<=0)){this.retry(true);return;}
    if(s.mode==='playing'&&s.exitOpen&&p.z<-7&&p.y>=-.3&&Math.abs(p.x)<10){s.mode='won';s.finishTime=s.runTime;s.goal='OFF THE CLOCK';this.emit('finish');}
    if(s.mode==='won'){p.x=clamp(p.x,-9,9);p.z=clamp(p.z,-19,-7);}
    target=this.findGrip();s.nearestDoor=target?.id||null;
    if(p.attached)s.hint=s.doors.find(d=>d.id===p.attached)?.axis==='x'?'RIDE IT UP · RELEASE ON THE RECOIL':s.phase==='return'?'ROCK BACK FULLY · RELEASE TOWARD THE NEXT EDGE':'RELEASE TO LAUNCH · STEER TO PUMP';
    else if(s.nearestDoor)s.hint='HOLD SPACE · CATCH THE EDGE';
    else if(s.phase==='return')s.hint=p.grounded?'STAFF EXIT · LOWER LANE OR ANOTHER SWING':'HOLD SPACE TO CATCH THE NEXT EDGE';
    else if(s.sectionIndex===0&&s.grabs<2)s.hint='WASD TO MOVE · HOLD SPACE AT THE WHITE EDGE';
    else s.hint='';
  }
}
