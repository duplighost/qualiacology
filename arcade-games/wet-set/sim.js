import {LEVEL} from './level.js';

export const STEP=1/120;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const TAU=Math.PI*2;
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const finite=n=>typeof n==='number' && Number.isFinite(n);

export class Terrain {
  constructor(level=LEVEL,{flat=false}={}) {
    this.width=level.width;this.depth=level.depth;this.cols=level.cols;this.rows=level.rows;
    this.dx=this.width/(this.cols-1);this.dz=this.depth/(this.rows-1);
    this.base=new Float32Array(this.cols*this.rows);this.heights=new Float32Array(this.base.length);this.scar=new Float32Array(this.base.length);this.version=0;
    for(let r=0;r<this.rows;r++)for(let c=0;c<this.cols;c++){
      const x=c*this.dx-this.width/2,z=r*this.dz-this.depth/2,i=r*this.cols+c;
      let h=0;
      if(!flat){
        const rim=Math.max(smooth(35,43,Math.abs(x)),smooth(29,35,Math.abs(z)));
        h=.06+rim*rim*2.1;
        // Broad low apron at the entrance. The opening challenge remains flat.
        h+=.32*Math.exp(-((x/9)**2+((z-28)/6)**2));
        for(const ch of level.channels||[]){const a=1-smooth(ch.hx-.8,ch.hx+.6,Math.abs(x-ch.x)),b=1-smooth(ch.hz-.5,ch.hz+.8,Math.abs(z-ch.z));h-=ch.depth*a*b;}
      }
      this.base[i]=h;this.heights[i]=h;
    }
  }
  _sample(arr,x,z){
    const u=clamp((x+this.width/2)/this.dx,0,this.cols-1.00001),v=clamp((z+this.depth/2)/this.dz,0,this.rows-1.00001);
    const c=Math.floor(u),r=Math.floor(v),tx=u-c,tz=v-r,i=r*this.cols+c;
    return mix(mix(arr[i],arr[i+1],tx),mix(arr[i+this.cols],arr[i+this.cols+1],tx),tz);
  }
  sample(x,z){return this._sample(this.heights,x,z);}
  sampleScar(x,z){return this._sample(this.scar,x,z);}
  deltaAt(x,z){return this.sample(x,z)-this._sample(this.base,x,z);}
  gradient(x,z){const e=.45;return {x:(this.sample(x+e,z)-this.sample(x-e,z))/(2*e),z:(this.sample(x,z+e)-this.sample(x,z-e))/(2*e)};}
  sculpt(x,z,vx,vz,turn,dt,wetness=1){
    const speed=Math.hypot(vx,vz);if(speed<1.5 || wetness<.04)return 0;
    const tx=vx/speed,tz=vz/speed,px=-tz,pz=tx;
    const side=Math.abs(turn)>.12?Math.sign(turn):1;
    const half=4.2,c0=clamp(Math.floor((x-half+this.width/2)/this.dx),0,this.cols-1),c1=clamp(Math.ceil((x+half+this.width/2)/this.dx),0,this.cols-1);
    const r0=clamp(Math.floor((z-half+this.depth/2)/this.dz),0,this.rows-1),r1=clamp(Math.ceil((z+half+this.depth/2)/this.dz),0,this.rows-1);
    const gain=dt*(2.6+Math.min(Math.abs(turn),3)*.5)*(.52+.48*wetness);let changed=0;
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
      const i=r*this.cols+c,rx=c*this.dx-this.width/2-x,rz=r*this.dz-this.depth/2-z;
      const along=rx*tx+rz*tz,across=rx*px+rz*pz;
      // Material redistribution is deliberately stylized; each stroke has a wide rideable shoulder.
      const length=Math.exp(-(along*along)/3.0);
      const shoulder=Math.exp(-((across-side*1.5)**2)/1.9)*length;
      const inner=.28*Math.exp(-((across+side*1.25)**2)/1.35)*length;
      const trench=Math.exp(-(across*across)/.31)*length;
      const delta=clamp(this.heights[i]-this.base[i]+gain*(shoulder+inner-.62*trench),-.42,2.35);
      const next=this.base[i]+delta;
      if(Math.abs(next-this.heights[i])>.000001){this.heights[i]=next;changed++;}
      this.scar[i]=clamp(this.scar[i]+dt*length*Math.exp(-across*across/5)*2.2,0,1);
    }
    if(changed)this.version++;
    return changed;
  }
  export(){return {heights:Array.from(this.heights,n=>Math.round(n*1000)/1000),scar:Array.from(this.scar,n=>Math.round(n*1000)/1000)};}
  restore(data){
    if(!data || !Array.isArray(data.heights) || !Array.isArray(data.scar) || data.heights.length!==this.heights.length || data.scar.length!==this.scar.length)throw new Error('This saved slab has the wrong dimensions.');
    for(let i=0;i<this.heights.length;i++){
      const h=data.heights[i],s=data.scar[i];if(!finite(h)||!finite(s)||h<this.base[i]-.44||h>this.base[i]+2.38||s<0||s>1)throw new Error('This saved slab is damaged.');
    }
    this.heights.set(data.heights);this.scar.set(data.scar);this.version++;
  }
}

export class GameModel {
  constructor(level=LEVEL,{flat=false}={}){
    this.level=level;this.terrain=new Terrain(level,{flat});this.pressLast=false;this.lastSlope=0;this.bankCarry=0;this.bankUntil=0;this.recordClock=0;this.pending=null;this.bumpCooldown=0;this.crowdTracks=[];
    const {x,z}=level.start;
    this.state={mode:'title',time:0,elapsed:0,player:{x,z,y:this.terrain.sample(x,z),vx:0,vz:0,vy:0,heading:0,speed:0,grounded:true,pressing:false,charge:0,lean:0,airTime:0,landingImpact:0},stage:0,wetness:1,curing:false,flow:0,stats:{distance:0,pressedDistance:0,bestAir:0,bestSpeed:0,landings:0,recoveries:0,elapsed:0},events:[],path:[],crowd:[],settings:{volume:.7,music:.6,sfx:.8,muted:false,reducedMotion:false,quality:'high'},hint:'',lastGateTime:-10,finishedAt:null};
    this.recordPoint(true);
  }
  start(){this.state.mode='playing';this.pressLast=false;}
  pause(){if(this.state.mode==='playing'||this.state.mode==='complete'){this.beforePause=this.state.mode;this.state.mode='paused';this.pressLast=false;this.state.player.pressing=false;}}
  resume(){this.state.mode=this.state.stage>=this.level.challenges.length?'complete':'playing';this.pressLast=false;}
  emit(type,amount=1){const p=this.state.player;this.state.events.push({type,amount,x:p.x,y:p.y,z:p.z});if(this.state.events.length>80)this.state.events.shift();}
  popEvents(){return this.state.events.splice(0);}
  recordPoint(force=false){const s=this.state,p=s.player;if(!force&&p.speed<.6)return;const last=s.path.at(-1);if(!force&&last&&Math.hypot(p.x-last.x,p.z-last.z)<.12)return;s.path.push({x:p.x,y:p.y,z:p.z,heading:p.heading,t:s.time,grounded:p.grounded});if(s.path.length>4500)s.path.shift();}
  recover(){
    const s=this.state,p=s.player,idx=Math.min(s.stage,this.level.safeAnchors.length-1),a=this.level.safeAnchors[idx]||this.level.start;
    p.x=a.x;p.z=a.z;p.y=this.terrain.sample(a.x,a.z);p.vx=0;p.vz=0;p.vy=0;p.speed=0;p.grounded=true;p.pressing=false;p.charge=0;p.airTime=0;p.landingImpact=0;
    const g=this.level.challenges[s.stage];if(g)p.heading=Math.atan2(g.x-p.x,-(g.z-p.z));
    this.pending=null;this.lastSlope=0;this.bankCarry=0;this.bankUntil=0;this.pressLast=false;s.stats.recoveries++;this.emit('recover');
  }
  step(dt,input={}){
    const s=this.state,p=s.player;if(s.mode!=='playing'&&s.mode!=='complete')return;
    dt=clamp(finite(dt)?dt:STEP,.0001,1/30);s.time+=dt;if(s.stage<this.level.challenges.length){s.elapsed+=dt;s.stats.elapsed=s.elapsed;}
    if(input.recover){this.recover();return;}
    this.bumpCooldown=Math.max(0,this.bumpCooldown-dt);p.landingImpact*=Math.exp(-dt*9);
    let ix=clamp(input.x||0,-1,1),iz=clamp(input.z||0,-1,1);const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il;}
    const press=!!input.press,release=this.pressLast&&!press,brake=!!input.brake,wasGrounded=p.grounded;
    if(press&&!this.pressLast&&p.grounded)this.emit('press',p.speed/12);
    p.pressing=press&&p.grounded;p.charge=mix(p.charge,p.pressing?1:0,1-Math.exp(-dt*12));
    const prevX=p.x,prevZ=p.z,prevY=p.y,previousHeading=p.heading;
    let speed=Math.hypot(p.vx,p.vz),turn=0;
    if(il>.06){
      const desired=Math.atan2(ix,-iz),angle=speed>.25?Math.atan2(p.vx,-p.vz):p.heading;
      turn=angleDelta(angle,desired);const traction=(p.grounded?(press?8.5:6.2):2.7);
      const heading=angle+turn*(1-Math.exp(-traction*dt));
      const target=(press?(s.wetness>.05?10.5:13.2):14.0)*Math.min(1,il);
      const accel=p.grounded?(brake?-18:7.7):1.0;
      speed=clamp(speed+accel*dt,0,target>speed?target:22);
      if(speed>target)speed=mix(speed,target,1-Math.exp(-dt*(press?2.2:.7)));
      p.vx=Math.sin(heading)*speed;p.vz=-Math.cos(heading)*speed;
    }
    const friction=p.grounded?(brake?6.2:(press?.53:.14)):.035;
    p.vx*=Math.exp(-dt*friction);p.vz*=Math.exp(-dt*friction);
    if(p.grounded){const g=this.terrain.gradient(p.x,p.z);p.vx-=g.x*dt*6.5;p.vz-=g.z*dt*6.5;}
    speed=Math.hypot(p.vx,p.vz);if(speed>20){p.vx*=20/speed;p.vz*=20/speed;speed=20;}
    p.x+=p.vx*dt;p.z+=p.vz*dt;
    const gx=this.terrain.gradient(p.x,p.z),spatialRise=clamp(gx.x*p.vx+gx.z*p.vz,-12,12);
    // Briefly retain a real uphill approach, like coyote time. Flat pressure
    // cannot create this credit; it only comes from velocity across a slope.
    if(p.grounded&&spatialRise>1.6){this.bankCarry=Math.max(spatialRise,s.time<this.bankUntil?this.bankCarry:0);this.bankUntil=s.time+.16;}
    const bankLift=Math.max(0,spatialRise,s.time<this.bankUntil?this.bankCarry:0);
    p.liftHint=p.grounded?clamp(bankLift/6,0,1):0;
    if(p.grounded&&release&&speed>.55){
      p.vy=4.05+bankLift*.86;p.grounded=false;p.airTime=0;this.bankCarry=0;this.bankUntil=0;this.emit('release',clamp(p.vy/10,.25,1));
    }else if(p.grounded&&!press&&this.lastSlope>2.8&&spatialRise<this.lastSlope-1.0&&speed>6){
      p.vy=clamp(this.lastSlope*.78,2.2,8);p.grounded=false;p.airTime=0;this.emit('release',.32);
    }
    // A support-height change from sculpting never enters vertical velocity.
    if(p.grounded&&press&&speed>1.5&&s.stage<this.level.challenges.length){
      this.terrain.sculpt(p.x,p.z,p.vx,p.vz,turn*3,dt,s.wetness);
      s.stats.pressedDistance+=speed*dt;
    }
    let floor=this.terrain.sample(p.x,p.z);
    for(const ob of this.level.obstacles||[]){if(Math.abs(p.x-ob.x)<ob.hx&&Math.abs(p.z-ob.z)<ob.hz&&p.y>=ob.height-.08)floor=Math.max(floor,ob.height);}
    if(!p.grounded){p.vy-=10.5*dt;p.y+=p.vy*dt;p.airTime+=dt;
      if(p.y<=floor && p.vy<=Math.max(0,spatialRise)+.25){
        const impact=Math.max(0,-p.vy);p.y=floor;p.vy=0;p.grounded=true;p.landingImpact=clamp(impact/10,0,1);
        if(p.airTime>.17){s.stats.landings++;s.stats.bestAir=Math.max(s.stats.bestAir,p.airTime);this.emit('land',clamp(impact/9,.12,1));}
        if(this.pending)this.completeGate();p.airTime=0;
      }
    }else{p.y=floor;p.vy=0;}
    p.speed=Math.hypot(p.vx,p.vz);if(p.speed>.2)p.heading=Math.atan2(p.vx,-p.vz);
    p.lean=mix(p.lean,clamp(angleDelta(previousHeading,p.heading)/dt*.27,-.65,.65),1-Math.exp(-dt*12));
    this.collisions(prevX,prevZ,prevY,dt);
    this.checkGate(prevX,prevZ,prevY);
    if(p.y<-1.3 || Math.abs(p.x)>this.level.width/2+3 || Math.abs(p.z)>this.level.depth/2+3 || ![p.x,p.y,p.z,p.vx,p.vy,p.vz].every(finite)){this.recover();}
    // Broad perimeter remains a physical boundary with a forgiving slide.
    const bx=this.level.width/2-1,bz=this.level.depth/2-1;
    if(p.x<-bx||p.x>bx){p.x=clamp(p.x,-bx,bx);p.vx*=-.28;this.bump(.3);}
    if(p.z<-bz||p.z>bz){p.z=clamp(p.z,-bz,bz);p.vz*=-.28;this.bump(.3);}
    if(p.grounded){p.y=this.terrain.sample(p.x,p.z);for(const ob of this.level.obstacles||[]){if(Math.abs(p.x-ob.x)<ob.hx&&Math.abs(p.z-ob.z)<ob.hz&&prevY>=ob.height-.08)p.y=Math.max(p.y,ob.height);}}
    s.stats.distance+=Math.hypot(p.x-prevX,p.z-prevZ);s.stats.bestSpeed=Math.max(s.stats.bestSpeed,p.speed);
    s.flow=mix(s.flow,clamp(p.speed/13+(p.grounded?0:.15)-p.landingImpact*.2,0,1),1-Math.exp(-dt*2));
    const target=s.stage>=this.level.challenges.length?0:this.level.challenges[s.stage].wetness;
    s.wetness=mix(s.wetness,target,1-Math.exp(-dt*.45));if(Math.abs(s.wetness-target)<.001)s.wetness=target;s.curing=s.stage>=3;
    this.recordClock+=dt;if(this.recordClock>=.1){if(s.stage<this.level.challenges.length)this.recordPoint();this.recordClock%=.1;}
    if(s.stage>=this.level.challenges.length)this.updateCrowd();
    this.lastSlope=wasGrounded?spatialRise:0;this.pressLast=press;
    const challenge=this.level.challenges[s.stage];
    s.hint=this.pending?'Land it.':s.time<(s.tipUntil||0)?s.tip:(challenge?.instruction||'The shape stays. Keep riding.');
  }
  bump(amount){if(this.bumpCooldown<=0){this.emit('bump',amount);this.bumpCooldown=.3;}}
  collisions(prevX,prevZ,prevY,dt){
    const p=this.state.player,r=.52;
    for(const ob of this.level.obstacles||[]){
      if(p.y>ob.height+.03||(p.y>=ob.height-.02&&prevY>=ob.height-.05))continue;
      const dx=p.x-ob.x,dz=p.z-ob.z,ex=ob.hx+r,ez=ob.hz+r;
      if(Math.abs(dx)<ex&&Math.abs(dz)<ez){
        const ox=ex-Math.abs(dx),oz=ez-Math.abs(dz);
        if(ox<oz){p.x=ob.x+Math.sign(dx||prevX-ob.x||1)*ex;p.vx*=-.35;p.vz*=.82;}
        else{p.z=ob.z+Math.sign(dz||prevZ-ob.z||1)*ez;p.vz*=-.35;p.vx*=.82;}
        this.bump(.55);
      }
    }
    const seen=new Set();
    for(const gate of this.level.challenges){
      if(seen.has(gate.frameId))continue;seen.add(gate.frameId);
      const tx=-gate.nz,tz=gate.nx;
      for(const side of [-1,1]){
        const x=gate.x+tx*(gate.width/2+.3)*side,z=gate.z+tz*(gate.width/2+.3)*side;
        const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz),rr=.76;
        if(d<rr&&p.y<5){const n=d||1;p.x=x+(d?dx/n:1)*rr;p.z=z+(d?dz/n:0)*rr;p.vx*=.4;p.vz*=.4;this.bump(.35);}
      }
    }
  }
  checkGate(prevX,prevZ,prevY){
    const s=this.state,g=this.level.challenges[s.stage];if(!g||this.pending)return;
    const p=s.player,from=(prevX-g.x)*g.nx+(prevZ-g.z)*g.nz,to=(p.x-g.x)*g.nx+(p.z-g.z)*g.nz;
    if(g.kind!=='finish'&&from>0&&to<=0){
      const t=from/(from-to),x=mix(prevX,p.x,t),z=mix(prevZ,p.z,t),y=mix(prevY,p.y,t),lateral=(x-g.x)*(-g.nz)+(z-g.z)*g.nx;
      if(Math.abs(lateral)<g.width/2-.25&&y<g.clearance+.06){p.x=x+g.nx*.6;p.z=z+g.nz*.6;const dot=p.vx*g.nx+p.vz*g.nz;p.vx-=g.nx*dot*1.32;p.vz-=g.nz*dot*1.32;p.vx*=.65;p.vz*=.65;this.bump(.5);}
    }
    if(from<0&&to>=0){
      const t=-from/(to-from),x=mix(prevX,p.x,t),z=mix(prevZ,p.z,t),y=mix(prevY,p.y,t),lateral=(x-g.x)*(-g.nz)+(z-g.z)*g.nx;
      if(Math.abs(lateral)>g.width/2-.25)return;
      if(g.kind==='finish'||y>=g.clearance+.06){
        this.pending={stage:s.stage,crossedAt:s.time,x,z};this.emit('gate',.4);
        if(p.grounded||g.kind==='finish')this.completeGate();
      }else{
        // Physical tape responds identically to the visible active crossbar: no underpass credit.
        p.x=x-g.nx*.60;p.z=z-g.nz*.60;
        const dot=p.vx*g.nx+p.vz*g.nz;p.vx-=g.nx*dot*1.32;p.vz-=g.nz*dot*1.32;
        p.vx*=.65;p.vz*=.65;this.bump(.65);s.tip='Too low. Cross the raised edge, then release.';s.tipUntil=s.time+4;
      }
    }
  }
  completeGate(){
    if(!this.pending)return;const s=this.state;if(this.pending.stage!==s.stage){this.pending=null;return;}
    this.recordPoint(true);s.stage++;s.lastGateTime=s.time;this.pending=null;this.emit('gate',1);
    if(s.stage===3)this.emit('cure');
    if(s.stage>=this.level.challenges.length){s.mode='complete';s.finishedAt=s.elapsed;s.stats.elapsed=s.elapsed;this.buildCrowd();this.emit('finish');}
  }
  buildCrowd(){
    const path=this.state.path,segments=[];let start=-1;
    for(let i=0;i<=path.length;i++){
      const ok=i<path.length&&path[i].grounded&&(!i||Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z)<3.5);
      if(ok&&start<0)start=i;
      if((!ok||i===path.length)&&start>=0){
        const end=i-1;if(end-start>=12){let length=0,curve=0,scar=0;for(let j=start+1;j<=end;j++){length+=Math.hypot(path[j].x-path[j-1].x,path[j].z-path[j-1].z);curve+=Math.abs(angleDelta(path[j-1].heading,path[j].heading));scar+=this.terrain.sampleScar(path[j].x,path[j].z);}if(length>6)segments.push({start,end,length,score:curve*4+scar/(end-start)+Math.min(length,40)*.04});}start=-1;
      }
    }
    segments.sort((a,b)=>b.score-a.score);this.crowdTracks=segments.slice(0,4);
    this.state.crowd=this.crowdTracks.map((s,i)=>({x:0,y:0,z:0,heading:0,speed:0,phase:i*1.7,sourceStart:s.start,sourceEnd:s.end,sourceIndices:[s.start,s.start+1]}));
    this.updateCrowd();
  }
  updateCrowd(){
    const s=this.state;
    for(let i=0;i<this.crowdTracks.length;i++){
      const tr=this.crowdTracks[i],a=s.crowd[i],phase=(s.time*.35+i*1.8),u=(1-Math.cos(phase))*.5,jf=tr.start+u*(tr.end-tr.start),j=Math.min(tr.end-1,Math.floor(jf)),f=jf-j,p=s.path[j],q=s.path[j+1];
      if(!p||!q)continue;a.x=mix(p.x,q.x,f);a.z=mix(p.z,q.z,f);a.y=this.terrain.sample(a.x,a.z);a.heading=p.heading+angleDelta(p.heading,q.heading)*f+(Math.sin(phase)<0?Math.PI:0);a.speed=Math.abs(Math.sin(phase))*4;a.sourceIndices=[j,j+1];
    }
  }
  serialize(){
    const s=this.state;return {version:1,terrain:this.terrain.export(),stage:s.stage,wetness:s.wetness,time:s.time,elapsed:s.elapsed,finishedAt:s.finishedAt,player:{...s.player,pressing:false},stats:{...s.stats},path:s.path.map(p=>({...p})),crowdTracks:this.crowdTracks.map(p=>({...p}))};
  }
  static fromJSON(data,level=LEVEL){
    if(!data||data.version!==1||!Number.isInteger(data.stage)||data.stage<0||data.stage>level.challenges.length)throw new Error('This pour belongs to another version.');
    if(!finite(data.time)||data.time<0||!finite(data.elapsed)||data.elapsed<0||!finite(data.wetness)||data.wetness<0||data.wetness>1)throw new Error('Invalid saved timing.');
    const g=new GameModel(level),s=g.state;g.terrain.restore(data.terrain);
    const p=data.player;
    if(!p||!['x','y','z','vx','vy','vz','heading','speed','charge','lean','airTime','landingImpact'].every(k=>finite(p[k]))||typeof p.grounded!=='boolean'||typeof p.pressing!=='boolean'||Math.abs(p.x)>level.width/2+4||Math.abs(p.z)>level.depth/2+4||Math.abs(p.y)>20||Math.abs(p.vx)>60||Math.abs(p.vy)>60||Math.abs(p.vz)>60||p.speed<0||p.speed>60||p.airTime<0||p.airTime>100||p.charge<0||p.charge>1||Math.abs(p.lean)>2||p.landingImpact<0||p.landingImpact>1)throw new Error('Invalid rider position.');
    if(data.stage>=level.challenges.length&&(!finite(data.finishedAt)||data.finishedAt<0))throw new Error('Invalid finished ride.');
    if(!data.stats||!Object.keys(s.stats).every(k=>finite(data.stats[k])&&data.stats[k]>=0))throw new Error('Invalid saved ride.');
    if(!Array.isArray(data.path)||data.path.length>4500||!data.path.every(p=>['x','y','z','heading','t'].every(k=>finite(p[k]))&&typeof p.grounded==='boolean'&&Math.abs(p.x)<level.width&&Math.abs(p.z)<level.depth))throw new Error('Invalid recorded line.');
    s.stage=data.stage;s.wetness=data.wetness;s.time=data.time;s.elapsed=data.elapsed;s.finishedAt=data.finishedAt;s.stats={...data.stats};Object.assign(s.player,p,{pressing:false,charge:0});s.path=data.path.map(p=>({...p}));s.curing=s.stage>=3;s.mode=s.stage>=level.challenges.length?'complete':'playing';
    if(s.stage>=level.challenges.length)g.buildCrowd();return g;
  }
}
