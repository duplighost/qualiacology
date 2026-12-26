// The sea is another floor of the office. The desks form slow swells.
// Close to shore they stay put, so you can reach out and touch one.
import * as T from 'three';
import { G } from '../g.js';
import { WEAR } from '../crowd.js';
import { smooth, ease } from '../player.js';
import { hash } from './tide.js';

const tideCode={
  LIGHT:`uniform float uLowT; uniform float uBeachTime;
    void light(vec3 w, out vec3 e, out vec3 d) {
      float sun=smoothstep(.62,1.,cos(w.x*.14+w.z*.014));
      e=mix(vec3(.14,.10,.24),vec3(.69,.37,.28),.7*sun);
      d=vec3(.08,.48,-.63);
    }`,
  VSHIFT:`{
    float dist=max(0.,-I0.z-14.);
    float size=smoothstep(.4,23.,dist);
    float scale=sin(I0.z*.44+uBeachTime*1.18+.25*sin(I0.x*.81)+sin(I0.x*.13));
    float lace=sin(I0.z*.72-uBeachTime*1.54+I0.x*.05);
    float done=smoothstep(.30,.88,uLowT-dist*.0016);
    I0.y+=done*size*(dist*.069+.95+.78*scale+.38*lace);
  }`,
  FMORE:`float wet=(1.-smoothstep(-2.15,-1.32,vW.y));
    dif*=mix(vec3(1.),vec3(.23,.73,.86),wet);
    spc+=wet*vec3(.13,.16,.17)*pow(1.-clamp(dot(N,V),0.,1.),2.);`
};

export function tidePool(room) {
  const rnd=hash(6117),b=room.sunset;
  const pool=room.crowd(16000,h=>{
    let n=805000;
    for(let j=0;j<103;j++){
      const z=-14.31-j*1.105, w=Math.floor(15.4+.89*j);
      for(let k=-w;k<=w;k++){
        const x=k*1.03+.145*Math.sin(j*.81);
        const c=['type1','type2','type3','sitwrite','type2','type1'][Math.floor(rnd()*6)];
        h.add(x,-2.128,z,0,c,{
          phase:rnd(),speed:.88+rnd()*.27,tint:rnd(),alt:'sitlook',delay:rnd()*.32,
          wear:rnd()>.81?WEAR.shade:rnd()>.9?WEAR.hat:WEAR.none,num:n++
        });
      }
    }
  },{desk:true,code:tideCode,defines:{OWNLIGHT:1},uniforms:b,D:[4.8,10,25,57],own:.7});
  pool.u.uGlow.value=.04;pool.u.uFaceK.value=.46;pool.u.uLampK.value=2.4;
  pool.on=false;
  room.workers=pool;
}

// Hold the chairs in place. Let the guest look anywhere and get straight up
// by walking. The only thing you have to do to see the office is take a break.
export class Holiday {
  constructor(room) {
    this.r=room;
    this.p=new T.Vector3();
    room.shake=new T.Vector3();
    for(const q of room.chairs) {
      q.front=q.p.clone().add(new T.Vector3(-.52*Math.sin(q.yaw),.36,-.52*Math.cos(q.yaw)));
      for(const [at,r] of [[q.note,.44],[q.at,.392],[q.front,.39]]) {
        room.thing(at,r,'sit down',()=>this.sit(q),{on:()=>!this.seat&&!G.talk.open,reach:2.31});
      }
    }
    room.thing(room.phone.at,.255,'room service',()=>this.dial(),{on:()=>!G.talk.open&&!this.busy,reach:2.36});
    room.onUse=()=>{if(this.seat&&!G.talk.open) this.stand();};
    room.key=k=>{if(this.seat&&k==='Space') this.stand();};
    room.poked=(c,i)=>this.guest(c,i,false);
    room.reward=(c,i)=>this.guest(c,i,true);
    room.mover=(p,dt,k)=>this.move(p,dt,k);
    room.stepped=p=>this.step(p);
  }
  reset() {
    const r=this.r;
    r.shake.set(0,0,0);
    r.sunset.uHeat.value=0;
    r.workers.on=false;r.workers.alt(0,0,0,0,0,.01,0);
    this.busy=false;this.heat=0;this.hand=0;this.far=false;this.calls=new Set();
    this.feet=0;for(const v of r.sunset.uSteps.value) v.z=-10;
    this.seat=null;this.side=-1;this.low=0;this.water=0;this.idle=0;this.wait=0;
    this.hold=0;this.on=0;this.free=0;this.mix=0;
    this.watching=false;this.clock=false;r.sunset.uClock.value=0;
    for(const q of r.chairs) q.solid.off=false;
    const {g,tex}=r.prints;g.save();g.resetTransform();g.fillStyle='black';g.fillRect(0,0,1024,1024);g.restore();tex.needsUpdate=true;
    this.handset(.01);
  }
  step(p) {
    if(this.r.surface(p.p)==='wood')return;
    this.r.sunset.uSteps.value[this.feet++%4].set(p.p.x,p.p.z,this.r.time);
    for(const q of this.r.chairs) if(q.solid.off && p.p.distanceTo(q.p)<.53)return;
    const side=this.side=-this.side, {g,tex}=this.r.prints;
    // Heel, sole, worn outside edge. The green channel catches the light.
    const a=Math.atan2(-p.v.x,-p.v.z);
    g.save();g.translate(p.p.x,p.p.z);g.rotate(-a);g.translate(side*.117,-.035);
    g.rotate(side*.084);g.scale(side*1.21,1.21);
    const print=(fill,dx,dz)=>{
      g.translate(dx,dz);g.fillStyle=fill;
      g.beginPath();g.ellipse(0,-.063,.056,.099,-.118,0,Math.PI*2);g.fill();
      g.beginPath();g.roundRect(-.04,.036,.093,.083,.028);g.fill();
    };
    print('#393900',.015,.008);print('#00c200',-.021,-.031);print('#ef0000',.004,.029);
    for(let i=0;i<4;i++){g.fillStyle='#910000';g.fillRect(-.038,-.12+i*.028,.076,.012);}
    g.restore();tex.needsUpdate=true;
  }
  sit(q) {
    if(this.seat)return;
    this.seat=q;this.down=0;
    G.snd.play('creak',{gain:.23,rate:.95,at:q.p});
    G.snd.play('step_shore2',{gain:.134,rate:.81,when:.17});
    q.solid.off=true;
    this.p.copy(q.p);this.p.x+=.17*Math.sin(q.yaw);this.p.z+=.17*Math.cos(q.yaw);
    G.stats.rest=true;
  }
  stand() {
    this.seat=null;
    G.snd.play('creak',{gain:.19,rate:1.22});
    if(this.on>.46) this.say('stand');
  }
  move(p,dt,k) {
    const r=this.r;
    if(this.seat) {
      this.down+=dt;
      if(this.down>.21&&(k.mx||k.mz))this.stand();
    }
    if(this.seat){
      p.v.set(0,0,0);p.p.lerp(this.p,1-Math.exp(-dt*8.5));
      p.bob=ease(p.bob,0,16,dt);p.speed=0;
      const goal=1.049-p.eyeH*(1-.42*p.crouch);
      r.shake.y=ease(r.shake.y,goal,9,dt);
    } else {
      p.walk(dt,k);r.shake.y=ease(r.shake.y,0,12.5,dt);
      for(const q of r.chairs)if(q.solid.off && p.p.distanceTo(q.p)>1.23)q.solid.off=false;
    }
  }
  say(which,at,once=true) {
    if(G.snd.live.size||G.talk.open||this.busy||this.wait>0 || once&&this.calls.has(which))return false;
    if(G.player.room!==this.r)return false;
    this.calls.add(which);
    const q=G.snd.say('ht_'+which,{at,ref:at?Math.max(2.3,at.distanceTo(G.player.eye)*.91):2.2,near:34,gain:.87,wet:.33});
    this.wait=q.dur+1.64;
    return true;
  }
  guest(c,i,star) {
    if(this.low<.45) return true;
    const a=c.herd.a,j=i*16;
    if(!star)c.one(G.gfx,i,'sitcheer',1.83);
    if(!G.snd.live.size&&!this.busy){
      const which=star?'sticker':this.calls.has('wish')?'relax':'wish';
      this.wait=0;
      this.say(which,new T.Vector3(a[j],-1.159,a[j+2]),false);
    }
    return true;
  }
  dial() {
    if(this.busy)return;
    const r=this.r,at=r.phone.at;
    this.busy=true;
    G.snd.play('dial',{at,gain:.47,rate:1.16});
    r.play(async a=>{
      const away=()=>G.player.room!==r||G.player.eye.distanceTo(at)>2.97;
      const options=['Where are the humans?', 'What time is it?', 'The water’s cold.'];
      const i=await G.talk.ask(options,{leave:away});
      if(i>=0 && !away()) {
        await a.until(()=>!G.snd.live.size||away());
        if(!away()) {
          const speak=async id=>{await G.snd.say('ht_'+id,{at,ref:3,gain:.93,wet:.23}).done;};
          if(i===0) await speak('humans');
          if(i===1) {
            this.clock=true;await speak('time');await a.wait(.32);
            if(!away()) await speak('light');
          }
          if(i===2){
            this.heat=Math.min(.98,this.heat+.51);
            await speak('warm');
          }
        }
      }
      this.wait=1.75;this.busy=false;
      if(!away())G.snd.play('pickup',{at,gain:.21,rate:.9,when:.21});
    });
  }
  handset(dt) {
    const {receiver:h,cradle:v,cord}=this.r.phone;
    const k=this.hand=ease(this.hand,this.busy?1:0,11,dt);
    h.position.copy(v);h.position.y+=k*(.218+.009*Math.sin(G.time*5));
    h.position.x+=.071*k;h.position.z-=.017*k;
    h.rotation.set(k*.47,.95-.44*k,k*.84,'YXZ');
    if(this.lastHand==null||Math.abs(k-this.lastHand)>.0001||k>.01) {
      cord.b.set(-.116,-.016,0).applyQuaternion(h.quaternion).add(h.position);
      cord.sag=.109-k*.054;cord.set();this.lastHand=k;
    }
  }
  run(dt,here) {
    const r=this.r, p=G.player, x=p.p.x,z=p.p.z;
    r.sunset.uClock.value=ease(r.sunset.uClock.value,this.clock?1:0,1.65,dt);
    this.handset(dt);
    r.sunset.uHeat.value=ease(r.sunset.uHeat.value,this.heat,.91,dt);
    this.wait-=dt;
    if(here) {
      if(z< -4)this.far=true;
      if(this.far&&z> -2.62&&p.dir.z>.52) this.say('out');
      const still=p.speed<.59&&z< -3.63&&p.dir.z<-.39;
      if(this.seat||still||z< -9.1) {
        this.idle+=dt*(this.seat?1.44:1);
        if(this.idle>2.86)this.hold=14;
      } else this.idle=Math.max(0,this.idle-dt*.69);
      if(z> -2.45)this.hold=Math.min(this.hold,.3);
    } else this.hold=0;
    this.hold-=dt;
    this.water=Math.max(0,Math.min(1,this.water+dt*(this.hold>0?.22:-.32)));
    const low=this.low=r.low=r.sunset.uLowT.value=smooth(0,1,this.water);
    r.workers.on=low>.006;
    r.throwRange=r.chatRange=low>.48?4.13:.01;
    if(low>.59&&!this.watching&&here){
      this.watching=true;r.workers.alt(3,x,0,-14,25,.42);G.stats.sea=true;
    }
    if(low<.47&&this.watching){
      this.watching=false;r.workers.alt(3,0,0,-14,43,.41,-1);
    }
    if(this.watching&&here)r.workers.look(p.eye.x,p.eye.y,p.eye.z);
    this.free=ease(this.free,this.watching?1:0,1.46,dt);
    r.workers.u.uGlow.value=.034+.21*this.free;
    if(!here)return;
    const tides=smooth(.017,.78,low);
    if((this.mix-=dt)<=0) {
      this.mix=.106;
      G.snd.loop('surf','breakers',{gain:(.55+.145*smooth(0,11,-z))*(1-.72*tides),fade:.41});
      if(tides>.001)G.snd.loop('typingSea','backwash',{gain:tides*(.53+.23*smooth(3,13,-z))*(1-.71*smooth(0.,4.,this.on)),fade:.36});
      else if(G.snd.loops.typingSea) G.snd.unloop('typingSea',1.2);
    }
    this.on=low>.93?this.on+dt:0;
    if(this.on>1.28) {
      const at=new T.Vector3(Math.round(x),-1.09,-14.31);
      if(z< -10.76)this.say('wish',at);
      else if(this.seat) {
        if(this.on<6)this.say('relax',at);
        else if(this.on>13.6) this.say('rest',at);
      }
    }
  }
}
