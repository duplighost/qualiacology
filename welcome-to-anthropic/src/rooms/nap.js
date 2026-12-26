// He took the same umbrella with him. His five minutes are his to keep.
import * as T from 'three';
import { G } from '../g.js';
import { board } from '../words.js';
import { ease, lerp, smooth } from '../player.js';
import { sandLevel } from './tide.js';
import { Parasol } from './parasol.js';

const V=(...p)=>new T.Vector3(...p);
const foot=V(1.49,0,-2.86), yaw=-.55, si=Math.sin(yaw), co=Math.cos(yaw);
const local=(x,z,y=0,o=V())=>{
  o.set(foot.x+x*co+z*si,y,foot.z-x*si+z*co);
  o.y+=sandLevel(o.x,o.z);
  return o;
};

function terry(r) {
  const w=.775,h=1.59;
  const towel=board(r,{w,h,px:384,emit:.16,two:true,draw:(g,W,H)=>{
    g.fillStyle='#d7dbbe';g.fillRect(0,0,W,H);
    for(const x of [0,W-54]){
      g.fillStyle='#097589';g.fillRect(x,0,54,H);
      g.fillStyle='#eb9b48';g.fillRect(x+24,0,6,H);
    }
    for(const y of [14,28,H-18,H-32]){
      g.fillStyle='#305a64';g.fillRect(0,y,W,5);
    }
    g.fillStyle='#244456';g.textAlign='center';g.font='bold 57px monospace';
    g.fillText('KEVIN',W/2,H-70);
    let seed=361;
    for(let k=0;k<33000;k++){
      seed=seed*16807%2147483647;
      const x=seed%W;
      seed=seed*16807%2147483647;
      g.fillStyle=k%3?'#00000014':'#ffffff40';g.fillRect(x,seed%H,1,4);
    }
    const smudge=(x,y,rx,ry)=>{
      g.save();g.translate(W*x,H*y);g.scale(W*rx,H*ry);
      const sm=g.createRadialGradient(0,0,0,0,0,1);
      sm.addColorStop(0,'#36162bcd');sm.addColorStop(.56,'#401e2c70');sm.addColorStop(1,'#63373400');
      g.fillStyle=sm;g.fillRect(-1,-1,2,2);g.restore();
    };
    smudge(.49,.43,.41,.46);smudge(.5,.227,.48,.24);
    smudge(.5,.497,.32,.23);smudge(.596,.678,.092,.167);smudge(.42,.681,.089,.153);
    smudge(.62,.73,.098,.048);smudge(.40,.76,.091,.048);
  }});
  towel.geometry.dispose();
  const shape=towel.geometry=new T.PlaneGeometry(w,h,14,24);
  const attr=shape.attributes.position;
  const k=local(0,-.43),o=V();
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i),z=-.43-attr.getY(i);
    local(x,z,.007+.003*Math.cos(x*28+z*8)+.004*Math.sin(69*x)*Math.abs(z+.43),o).sub(k);
    attr.setXYZ(i,o.x,o.y,o.z);
  }
  shape.computeVertexNormals();towel.position.copy(k);r.scene.add(towel);
  return towel;
}

export class Nap {
  constructor(r) {
    this.r=r;
    const C=r.cast(1,{defines:{OWNLIGHT:1},code:{
      LIGHT:`void light(vec3 w, out vec3 e, out vec3 d){
        e=vec3(.47,.268,.31); d=vec3(.09,.41,-.59);
      }`,
      FMORE:`dif+=vec3(2.1,1.16,.48)*max(0.,dot(N,normalize(vec3(.1,.35,-1.))));
        emit+=vec3(.85,.4,.125)*pow(1.-max(0.,dot(N,V)),3.)*max(0.,N.y);`
    }});
    C.crowd.u.uShove.value.z=0;
    const a=this.a=C.add({name:'Kevin',num:594,clip:'idle',wear:7,tint:.76});
    a.noShadow=true;a.talks=false;
    this.tilt=-1.335;
    const q=local(0,0,.068);
    this.base=q.y;
    a.put(q.x,q.z,yaw,q.y);
    a.head=(o=V())=>{
      const shoulder=this.tilt+.59*this.awake;
      const z=.30*Math.sin(this.tilt)+.375*Math.sin(shoulder)+.167*Math.sin(this.tilt+.23+.73*this.awake);
      return o.set(q.x+si*z,a.y+.30*Math.cos(this.tilt)+.375*Math.cos(shoulder)+.167*Math.cos(this.tilt+.23+.73*this.awake),q.z+co*z);
    };
    a.more=p=>this.pose(p);
    a.word='wake Kevin'; a.reach=a.starReach=2.65;
    a.use=()=>this.mumble(false);
    a.onStar=()=>{this.mumble(true);return true;};
    const mid=local(0,-.49,.25);
    r.thing(mid,.452,a.word,a.use,{person:true,on:()=>this.active,reach:a.reach});
    const towel=terry(r);
    const pillow=r.mesh(new T.SphereGeometry(1,24,15),r.mat({tint:[.94,.671,.338],rough:.97,emit:[.104,.066,.048]}));
    pillow.position.copy(local(0,-.877,.058));pillow.scale.set(.302,.094,.25);pillow.rotation.y=yaw;
    const p=this.p=new Parasol(r);
    p.spread(1);
    p.position.copy(local(.405,-1.046,.523));
    p.scale.setScalar(1.28);p.rotation.set(-.19,-.76,.164,'YXZ');
    const pole=r.mesh(new T.CylinderGeometry(.014,.018,.64,9),r.mat({tint:[.44,.212,.05],metal:.42,rough:.53}));
    pole.quaternion.copy(p.quaternion);
    pole.position.copy(V(0,-.32,0).applyQuaternion(p.quaternion)).add(p.position);
    this.props=[towel,pillow,p,pole];
    this.wall={t:'b',x:mid.x,z:mid.z,hx:.27,hz:.535,a:-yaw};r.solids.push(this.wall);
    this.pin={t:'c',x:p.position.x,z:p.position.z,r:.09};r.solids.push(this.pin);
    this.active=null;
  }
  reset() {
    const on=!!G.stats?.kevin;
    this.a.voice?.end?.();this.a.lit=0;this.a.eyesUntil=0;
    this.awake=0;this.drawbridge=false;this.doze=0;this.naps=0;this.swing=0;this.gift=false;this.a.num=594;
    this.a.hide(!on);
    this.pin.off=this.wall.off=!on;
    this.props.forEach(o=>o.visible=on);
    if(this.active!==on) {
      this.active=on;
      if(on)G.snd.load(['snore'],['kv_dream','kv_more','kv_roll']);
      this.r.umbrellaShadow(on?this.p:null);
    }
  }
  pose(q) {
    const t=this.r.time, f=this.awake;
    // His weight stays on the low point of the towel as he sits up.
    const settle=.012+.058*f;
    this.a.y=this.base-settle;
    q.x[0]=this.tilt;
    q.t[0]=.59*f;
    q.h[0]=lerp(.23+.035*Math.cos(2*t),.96,f);
    q.h[1]=.22*Math.sin(t*.7);q.h[2]=-.12;
    q.e[0]=this.gift?1:f<.52?6:3;
    q.t[3]=1+.024*Math.cos(t*2.2);
    q.hl=[.20,.55+.124*f+.023*Math.cos(t*2.2),.031-.043*f,.34];
    q.hr=[-.19,.58,.051,.38];
    // His hips stay on the towel. On “feet up” both halves go up.
    for(const side of [-1,1]) {
      const lift=this.drawbridge?smooth(1.88,2.67,this.a.voice?.t||0)*smooth(.01,.66,this.doze)*(.98+.086*side):0;
      const angle=lift+.055*Math.cos(3*t+side);
      q[side>0?'fl':'fr']=[side*.078,.30-.256*Math.cos(angle),-.021+settle+.25*Math.sin(angle),.98-lift*.7];
    }
    q.s[1]=.7;q.s[2]=.12+.1*Math.cos(t*2.2);
  }
  mumble(star) {
    if(star)this.a.lit=1.24;
    if(G.snd.live.size||this.doze>0||G.talk.open||this.r.holiday.busy)return;
    const a=this.a;
    this.gift=star;
    const name=star?'kv_roll':this.naps++%2?'kv_more':'kv_dream';
    const line=G.snd.say(name,{from:a,ref:2.38,gain:.92});
    a.voice=line;this.drawbridge=name==='kv_dream';this.doze=line.dur+.4;
    this.r.holiday.wait=Math.max(this.r.holiday.wait,this.doze+.48);
    G.stats.nap=true;
  }
  tick(dt) {
    if(!this.active||G.player.room!==this.r)return;
    const waking=this.doze>0;
    this.doze-=dt;
    this.awake=ease(this.awake,waking&&!this.gift?1:0,waking?5.7:2.63,dt);
    if(!waking){
      this.gift=false;
      this.swing-=dt;
      if(this.swing<0&&this.a.head().distanceTo(G.player.eye)<4.6&&!G.snd.live.size) {
        this.swing=6.4;
        G.snd.play('snore',{at:this.a.head(),gain:.29,ref:1.85,rate:1.06,wet:.17});
      }
    }
  }
}
