// Something follows you out of the hotel. He has very little material to work with.
import * as T from 'three';
import { G } from '../g.js';
import { WEAR } from '../claude.js';
import { smooth } from '../player.js';
import { board,lay,FONT } from '../words.js';

const V=(...a)=>new T.Vector3(...a), Y=V(0,1,0);
const {sin,cos,PI}=Math;

function prints(r) {
  const geo=new T.PlaneGeometry(.347,.50).rotateX(-PI/2);
  const m=new T.InstancedMesh(geo,r.fxmat({inst:true,transparent:true,depthWrite:false,
    vs:`
    flat out float vAge;
    void main(){
      vAge=float(gl_InstanceID);
      vUv=uv;vN=normal;
      vec4 w=instanceMatrix*vec4(position,1.);
      vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
    }`,fs:`
    flat in float vAge;
    void main(){ CLIP
      vec2 q=(vUv-.5)*vec2(2.34,3.);
      float heel=length((q-vec2(.024,-.59))*vec2(1.11,.97))-.367;
      float toe=length((q-vec2(0.,.46))*vec2(.98,.533))-.396;
      float grit=fract(sin(dot(floor(vUv*vec2(67.,86.)),vec2(38.232+vAge,59.432)))*43758.5453);
      float k=1.-smoothstep(-.091,.169,min(heel,toe)+.332*(grit-.51));
      k*=.51+.4*smoothstep(-.2,.4,sin(q.y*27.)+.68);
      float rim=.28*step(.86,grit)*(1.-smoothstep(.61,1.03,length(q*vec2(1.,.688))));
      o=vec4(mix(vec3(.35,.154,.083),vec3(1.72,.98,.41),grit),max(rim,k)*(1.-.072*vAge));
    }`
  }),8);
  m.frustumCulled=false;
  r.scene.add(m);
  return m;
}

function broom(r) {
  const rod=r.mesh(new T.CylinderGeometry(.013,.018,1,10),r.dmat({tint:[.48,.21,.062],rough:.45}));
  const grip=new T.Group();
  const wood=r.dmat({tint:[.4,.083,.027],rough:.49});
  const fibre=r.dmat({tint:[.95,.53,.18],rough:.94});
  const put=(w,h,d,x,y,m)=>{
    const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);
    q.position.set(x,y,0);grip.add(q);
  };
  put(.34,.05,.068,0,.066,wood);
  for(let k=-5;k<=5;k++)put(.027,.056,.049,k*.029,.028,fibre);
  r.scene.add(grip);
  return {rod,grip};
}

function sandcastle(r) {
  const group=new T.Group();
  const sand=r.dmat({tint:[.87,.45,.153],rough:.91,code:{
    FSURF:`float grain=fract(sin(dot(floor(vW.xy*403.+vW.z*256.),vec2(16.42,55.63)))*4355.);
    alb*=.78+.39*grain;ao*=.63+.34*smoothstep(.03,.23,vW.y-72.);`
  }});
  const flag=r.dmat({tint:[.66,.071,.021]});
  const cup=(x,z,y,a,b,h,m=sand,n=16)=>{
    const mesh=new T.Mesh(new T.CylinderGeometry(b,a,h,n),m);
    mesh.position.set(x,y+h*.5,z);group.add(mesh);
  };
  cup(0,0,0,.306,.247,.051);
  cup(0,0,.031,.195,.155,.116);
  for(let k=0;k<6;k++){
    const a=PI*k/3,x=.168*sin(a),z=.168*cos(a),h=k%2?.134:.17;
    cup(x,z,.036,.071,.055,h);
    cup(x,z,h+.025,.058,.059,.013);
    cup(x,z,h+.038,.063,.006,.075);
  }
  cup(0,0,.134,.106,.085,.146);
  cup(0,0,.255,.092,.094,.026);
  for(let k=0;k<8;k++){
    const a=PI*k/4;
    cup(.075*sin(a),.075*cos(a),.28,.018,.018,.03,sand,5);
  }
  cup(0,0,.28,.006,.005,.218,flag,7);
  const pennant=board(r,{w:.24,h:.105,px:382,emit:.27,two:true,draw(g,w,h){
    g.fillStyle='#bb3316';g.fillRect(0,0,w,h);
    lay(g,'OFFSITE',w*.02,0,w*.96,h,{font:FONT.caps,color:'#ffedbd',track:.035});
  }});
  pennant.position.set(.11,.44,0);group.add(pennant);
  r.scene.add(group);
  group.position.set(.151,72.005,-47.29);group.rotation.y=.22;
  return group;
}

export class Housekeeping {
  constructor(r) {
    this.r=r;
    r.solids.push(this.solid={t:'c',x:1.09,z:-45.73,r:.142,y0:71.97,y1:73,off:true});
    this.castle=sandcastle(r);this.tracks=prints(r);
    this.broom=broom(r);
    const q=this.q=r.people_.add({name:'housekeeping',num:864302,x:1.06,z:-45.4,y:72,yaw:PI,clip:'sweep',wear:WEAR.shade});
    q.onStar=()=>{
      if(r.dark)return true;
      q.mood('star',2.3);q.lit=1.2;
      if(!G.snd.live.size)q.say('star3',{clip:null});
      return true;
    };
    q.grip=p=>{
      // The brush, and both of his mittens, stay on the same line.
      const side=.37*sin(q.t*PI*2);
      for(const [hand,k,y] of [[p.hl,.78,.51],[p.hr,.53,.37]]) {
        hand[0]=(1-k)*side;hand[1]=y;hand[2]=.514-.403*k;
      }
    };
    this.a=V();this.b=V();this.v=V();
    this.scale=V(1,1,1);this.m=new T.Matrix4();
    this.reset();
  }
  reset() {
    this.sweeping=false;this.brush=.31;this.live=false;this.on=false;this.formed=0;this.work=0;
    this.q.hide();this.q.path=null;this.solid.off=true;
    this.castle.visible=this.broom.rod.visible=this.broom.grip.visible=false;
    this.marks=[];this.tracks.count=0;
  }
  sand() {
    if(this.live)return;
    const q=this.q;
    this.live=true;
    this.solid.off=false;
    q.hide(false);q.put(1.09,-45.73,PI,72).look('you').play('sweep');
    this.r.play(async a=>{
      await a.until(()=>this.r.here()&&G.player.p.z> -49.64);
      if(this.r.dark)return;
      this.on=true;
      await a.wait(.26);
      await a.until(()=>!G.snd.live.size,1.4);
      if(!G.snd.live.size && this.r.here()&&!this.r.dark)q.say('ht_feet',{clip:null,ref:3});
      await a.wait(1.17);if(this.r.dark)return;
      await q.go([[1.14,-47.22]],{speed:1.21,end:'sweep',face:-PI*.5});
      if(this.r.dark)return;
      q.look(null);
      this.sweeping=true;
      await a.wait(5.06);
      this.sweeping=false;
      if(this.r.dark)return;
      q.look('you').mood('happy',5);
      q.faceYou();
    });
  }
  step(p) {
    if(!this.on||this.r.dark||this.marks.length>=8||p.p.z< -49.82)return;
    const n=this.marks.length,sign=n%2?1:-1,a=Math.atan2(-p.v.x,-p.v.z);
    const at=p.p.clone();at.y+=.018;at.x+=.114*sign*cos(a);at.z-=.114*sign*sin(a);
    G.snd.play('step_shore'+(n%4+1),{rate:1.1,gain:.246-.026*n});
    this.marks.push({a:a-.08*sign,at});
  }
  tick(dt) {
    if(!this.live)return;
    const q=this.q,r=this.r;
    this.solid.x=q.x;this.solid.z=q.z;
    if(r.dark) {this.tracks.count=0;this.castle.visible=false;return;}
    const {rod,grip}=this.broom;
    const a=q.hand(true,this.a,.037),b=q.hand(false,this.b,.038);
    const wave=sin(q.t*PI*2);
    const end=grip.position, c=cos(q.yaw),s=sin(q.yaw);
    const side=.37*wave;
    end.set(q.x+.514*s+side*c,72.009,q.z+.514*c-side*s);
    grip.rotation.y=q.yaw+.16*wave;
    const v=this.v.copy(a).lerp(b,.37).sub(end);
    v.multiplyScalar(.83/v.length());v.y=Math.max(.65,v.y);
    rod.scale.y=v.length();
    rod.position.copy(end).addScaledVector(v,.5);rod.position.y+=.038;
    rod.quaternion.setFromUnitVectors(Y,v.normalize());
    rod.visible=grip.visible=true;
    if(this.sweeping) {
      this.work+=dt;
      if(this.work>this.brush) {
        G.snd.play('step_shore'+(1+Math.floor(this.work*2)%4),{at:end,rate:.84,gain:.23});
        this.brush+=1.11;
      }
      this.formed=smooth(.37,4.76,this.work);
    }
    if (this.formed>0) {
      this.castle.visible=true;
      const k=this.formed;this.castle.scale.set(Math.sqrt(k),k,Math.sqrt(k));
    }
    let i=0;
    for(const p of this.marks){
      const d=Math.hypot(p.at.x-.55,p.at.z+47.19);
      const shrink=1.-smooth(d*.52,d*.52+.84,this.work);
      if(shrink<.005)continue;
      this.m.makeRotationY(p.a).setPosition(p.at).scale(this.scale.setScalar(shrink));
      this.tracks.setMatrixAt(i++,this.m);
    }
    this.tracks.count=i;
    if(i)this.tracks.instanceMatrix.needsUpdate=true;
  }
}
