// On the desk, a working model of the office. Some of the controls are reciprocal.
import * as T from 'three';
import { G } from '../g.js';
import { texture, FONT } from '../words.js';

// The CEO is the only one in this cast. His spare paper texture is his ink.
export const OFFICE_INK={
  FMORE:`if (vMat==4) {
    vec4 print_=textureGrad(uCard,vec2(vUv.x,1.-vUv.y),dFdx(vUv)*vec2(1.,-1.),dFdy(vUv)*vec2(1.,-1.));
    alb=mix(alb,print_.rgb,.93*print_.a);
    emit*=1.-.85*print_.a;
  }`
};
import { smooth, clamp, ease, wrap } from '../player.js';

const V=(...xyz)=>new T.Vector3(...xyz);
const group=(parent,x=0,y=0,z=0)=>{
  const g=new T.Group();
  g.position.set(x,y,z);
  parent.add(g);
  return g;
};
function part(p,geo,m,x=0,y=0,z=0) {
  const o=new T.Mesh(geo,m);
  o.position.set(x,y,z);
  p.add(o);
  return o;
}
const box=(p,m,x,y,z,w,h,d)=>part(p,new T.BoxGeometry(w,h,d),m,x,y,z);
const round=(p,m,x,y,z,r,h,r0=r,n=32)=>part(p,new T.CylinderGeometry(r,r0,h,n),m,x,y,z);
const hoop=(p,m,y,r,d)=>part(p,new T.TorusGeometry(r,d,8,64).rotateX(-Math.PI/2),m,0,y);
const bead=(p,m,x,y,z,r)=>part(p,new T.SphereGeometry(r,14,10),m,x,y,z);

export class Office {
  constructor(r) {
    this.r=r;
    r.ceo.more=pose=>{
      // The little sprung star vanishes under the rubber before the chair gives.
      const s=smooth(.70,.84,this.timer)*(1-smooth(1.48,1.69,this.timer));
      pose.s[1]*=1-.94*s;
      pose.h[3]-=.021*s;
      pose.h[0]+=.092*s;
      if(this.timer>.79&&this.timer<1.055)pose.e[0]=6;
    };
    const mat=(rgb,l=0,metal=0)=>r.mat({tint:rgb,emit:rgb.map(c=>c*l),metal,rough:.45-.2*metal});
    const teak=mat([.18,.048,.016]), black=mat([.022,.014,.012]), gold=mat([.93,.53,.19],.09,.83);
    const cream=mat([.96,.86,.56],.25),green=mat([.022,.133,.104],.16), orange=mat([.91,.133,.038],.33);
    const red=mat([.62,.032,.015],.2),ink=mat([.024,.056,.154],.3),peel=mat([.98,.52,.022],.35);
    this.p=V(0,.757,2.53);
    const plinth=group(r.scene,...this.p.toArray()), dial=this.dial=group(plinth);
    round(dial,teak,0,.028,0,.341,.054,.353,64);
    round(dial,green,0,.057,0,.334,.009,.334,64);
    hoop(dial,gold,.056,.336,.006);
    hoop(dial,gold,.010,.349,.0045);
    hoop(dial,gold,.063,.235,.003);
    hoop(dial,gold,.063,.265,.003);
    hoop(dial,cream,.062,.16,.003);
    // Two small faces repeat the letters of the big board. It cannot ever disagree.
    const sign=group(dial,0,.081,.295);
    sign.rotation.x=-.60;
    box(sign,teak,0,0,0,.407,.088,.030);
    box(sign,gold,0,0,.016,.389,.072,.006);
    box(sign,black,0,0,.020,.38,.062,.004);
    for(const [src,x,w,h] of [[r.top,-.053,.140,.208],[r.yes,.13,.081,.092]]) {
      const o=src.mesh.clone();
      o.scale.set(w,h,1);
      o.position.set(x,0,.023);
      o.rotation.set(0,0,0);
      o.updateMatrix();
      sign.add(o);
    }
    // Tracks, engine, chair, passenger.
    const car=this.car=group(dial);
    box(car,red,0,.080,.25,.071,.021,.043);
    box(car,green,-.023,.112,.25,.014,.054,.043).rotation.z=.14;
    const loco=group(car);
    loco.rotation.y=.318;
    box(loco,red,0,.079,.25,.070,.016,.043);
    round(loco,black,.008,.1,.25,.019,.055).rotation.z=1.571;
    box(loco,green,-.023,.107,.25,.024,.036,.039);
    box(loco,gold,-.024,.129,.25,.028,.006,.046);
    round(loco,gold,.021,.124,.25,.012,.026,.007,16);
    for(const b of [car,loco])for(const x of [-.021,.021])
      round(b,gold,x,.076,.272,.011,.005,.011,12).rotation.x=Math.PI/2;
    const man=this.man=group(dial);
    box(man,ink,0,.034,0,.033,.070,.005);
    box(man,red,0,.05,.003,.006,.026,.003);
    box(man,cream,.011,.037,.004,.012,.013,.002);
    round(man,cream,0,.082,0,.016,.006,.016,16).rotation.x=Math.PI/2;
    box(man,ink,-.003,.094,0,.027,.008,.007);
    const you=this.you=group(dial);
    round(you,peel,0,.027,0,.016,.053,.023,16);
    round(you,red,0,.050,0,.021,.011,.021,16);
    bead(you,cream,0,.072,0,.019);
    box(you,cream,.007,.034,.018,.014,.018,.004);
    for(const s of [-1,1])bead(you,black,s*.006,.074,.018,.0027);
    const chair=this.chair=group(dial,0,.061,.075);
    round(chair,gold,0,.009,0,.016,.018);
    box(chair,green,0,.023,0,.048,.014,.044);
    box(chair,green,0,.048,-.023,.043,.073,.010);
    const face=this.face=group(chair);
    bead(face,orange,0,.041,0,.016);
    box(face,orange,0,.068,0,.046,.034,.030);
    box(face,cream,0,.067,.016,.039,.026,.003);
    for(const s of [-1,1])box(face,black,s*.008,.067,.018,.003,.010,.002);
    round(face,gold,0,.090,0,.002,.014,.002,8);
    bead(face,gold,0,.099,0,.005);
    // A still smaller copy. And, right at the centre, a fleck of red.
    const table=group(dial,0,.061,.134);
    box(table,teak,0,.021,0,.126,.042,.034);
    box(table,green,0,.043,0,.126,.004,.034);
    round(table,gold,0,.048,0,.015,.007,.015,16);
    bead(table,orange,0,.054,0,.004);
    const lamp=group(dial,0,.061,-.018);
    round(lamp,gold,0,.059,0,.003,.118,.005,12);
    bead(lamp,mat([1,.73,.4],2.5),0,.122,0,.014);
    const head=group(lamp,0,.149,0);
    box(head,gold,0,0,0,.102,.037,.012);
    box(head,black,0,0,.007,.095,.031,.003);
    const yes=r.yes.mesh.clone();
    yes.scale.set(.050,.046,1);
    yes.position.set(0,0,.009);
    yes.rotation.set(0,0,0);
    yes.updateMatrix();
    head.add(yes);
    // A telescoping brass jack below the executive chair.
    const root=this.jack=group(r.scene,0,r.ex.RUG,1.5);
    round(root,teak,0,.021,0,.37,.042,.39,40);
    hoop(root,gold,.036,.37,.012);
    this.rams=[];
    for(let i=0;i<5;i++) {
      const tube=group(root),rad=.211-.028*i;
      round(tube,i%2?teak:gold,0,.5,0,rad,1);
      hoop(tube,gold,.936,rad,.009);
      this.rams.push(tube);
    }
    const c=document.createElement('canvas');
    c.width=824;
    c.height=592;
    this.pad=c.getContext('2d');
    this.ink=texture(c);
    r.people.crowd.u.uCard.value=this.ink;
    this.press=r.stampMesh(r);
    this.press.scale.setScalar(12);
    r.scene.add(this.press);
    const mini=this.mini=group(dial);
    box(mini,teak,0,.010,0,.069,.02,.031);
    box(mini,red,0,.001,0,.067,.007,.03);
    round(mini,gold,0,.036,0,.011,.04,.008,12);
    bead(mini,teak,0,.06,0,.018);
    this.above=V(0,4.7,1.6);
    G.snd.load(['ratchet','deflate','overhead']);
  }
  reset() {
    const r=this.r;
    this.y=this.v=this.height=this.hits=this.thump=0;
    this.pad.clearRect(0,0,824,592);
    this.ink.needsUpdate=true;
    this.timer=9;
    this.waiting=this.wasStopped=false;
    this.up=this.jack.visible=this.mini.visible=this.press.visible=false;
    this.dial.position.y=0;
    this.dial.rotation.z=0;
    this.tapper=r.thing([0,.90,2.54],.286,'stamp the model',()=>this.tap(),{
      reach:2.15,on:()=>this.timer>2.34 && !this.up && !r.st.seated && !r.busy && !r.gone && !G.talk.open && Math.abs(wrap(r.ty))<.05 && r.st.ger!=='chair'
    });
  }
  async taller(a) {
    const r=this.r;
    this.up=true;
    await r.tell('ceo_up');
    this.height=3.1;
    this.click=-1;
    const choice=await G.talk.ask(['When.'],{max:4.15});
    if(!this.wasStopped)this.height=clamp(this.y+.035,.18,3.10);
    this.up=false;
    G.snd.play('latch',{at:this.p,gain:.41,rate:.68});
    if(choice<0)await r.tell('ceo_out');
    await a.wait(.23);
  }
  lower() {
    if(this.height<.01)return;
    this.up=false;
    this.height=0;
    G.snd.play('deflate',{at:this.p,gain:.68});
  }
  reply() {
    const r=this.r;
    if(!this.waiting||r.gone||r.st.seated||G.talk.open)return;
    this.waiting=false;
    const id=this.hits===1?'ceo_above':'ceo_you';
    r.play(async a=>{
      await a.wait(.39);
      if(!r.gone&&!r.st.seated&&!G.talk.open)await r.tell(id);
    });
  }
  approve() {
    const g=this.pad;
    const marks=[[397,110,-.066,1],[402,470,.054,1.12],[394,266,-.35,.82],[263,268,.83,.8],[610,238,-.58,.86]];
    const [x,y,a,k]=marks[(this.hits-1)%marks.length];
    g.save();
    g.translate(x,y);
    g.rotate(a);
    g.scale(k,k);
    g.fillStyle=g.strokeStyle='#952916';
    g.lineWidth=9;
    g.globalAlpha=.90;
    g.strokeRect(-243,-54,486,108);
    g.font='bold 92px '+FONT.mono;
    g.textAlign='center';
    g.textBaseline='middle';
    g.fillText('APPROVED',0,4,465);
    g.globalCompositeOperation='destination-out';
    g.globalAlpha=.65;
    for(let i=0;i<880;i++)g.fillRect(-248+(i*341%501),-58+((i*i*47+23*i)%119),1+i%4,1+i%3);
    g.restore();
    this.ink.needsUpdate=true;
  }
  tap() {
    this.hits++;
    this.timer=0;
    this.thump=.01;
    G.snd.play('click',{at:this.p,gain:.57,rate:1.85});
    G.stats.model=this.hits;
  }
  tick(dt) {
    if(this.up&&this.height>0&&!this.wasStopped&&G.talk.done===0) {
      this.wasStopped=true;
      this.height=clamp(this.y+.035,.18,3.10);
    }
    const r=this.r,p=G.player,t=this.timer+=dt,h=this.height;
    if(h!==this.y || this.v) {
      const force=(h-this.y)*95-this.v*15;
      this.v=clamp(this.v+dt*force,-2.7,1.05);
      this.y=Math.max(0,this.y+dt*this.v);
      if(this.up && Math.floor(this.y/.24)>this.click) {
        this.click=Math.floor(this.y/.24);
        G.snd.play('ratchet',{at:this.p,gain:.55,rate:1+.032*this.click});
      }
      if(Math.abs(h-this.y)+Math.abs(this.v)<.001){this.y=h;this.v=0}
      this.jack.visible=this.y>.04;
      const dz=this.y/5;
      for(const [i,v] of this.rams.entries()) {
        v.scale.y=dz+.065;
        v.position.y=i*dz;
      }
    }
    const hit=t-.82;
    if(hit>=0 && hit<dt) {
      this.approve();
      this.thump=.056;
      G.snd.play('overhead',{at:this.above,gain:.8,ref:3.4});
      r.ceo.mood('wide',1.1);
      p.dipV-=.59;
      if(this.hits<=2) {
        this.waiting=true;
        if(r.st.ger!=='car')this.reply();
      }
    }
    const impact=hit>0&&hit<.86?Math.sin(hit*23)*Math.exp(-hit*6):0;
    const y=this.y-.062*impact;
    r.throne.position.y=r.ex.RUG+y;
    r.ceo.y=.29+y;
    // The warm light from the windows reaches above the baked volume.
    const u=r.people.crowd.u;
    u.uLP.value[1].set(-.62,y+1.64,2.5,.19);
    u.uLC.value[1].set(1,.73,.48).multiplyScalar(.22+.87*smooth(.31,1.45,y));
    u.uLP.value[2].set(.60,y+1.08,.95,.23);
    u.uLC.value[2].set(.70,.78,1).multiplyScalar(.28*smooth(.4,.94,y));
    this.thump=ease(this.thump,0,10,dt);
    this.dial.rotation.z=this.thump*Math.sin(t*56);
    this.dial.position.y=Math.abs(this.dial.rotation.z)*.35;
    this.chair.rotation.y=r.ty;
    this.chair.position.y=.061+.04*this.y;
    this.face.position.y=-.011*impact;
    this.car.rotation.y=r.phi;
    if(r.st.ger==='lean') {
      this.man.position.set(.018,.062,-.302);
      this.man.rotation.set(-.23,0,.11);
    } else {
      this.man.position.set(Math.sin(r.phi)*.25,.093,Math.cos(r.phi)*.25);
      this.man.rotation.set(0,r.phi,0);
    }
    this.you.visible=p.room===r&&!r.gone;
    this.you.position.set(p.p.x*.053,r.st.seated ? .095 : .063+Math.max(0,p.p.y)*.05,p.p.z*.053);
    this.you.rotation.set(0,p.yaw+Math.PI,0);
    this.you.scale.y=1-.34*p.crouch;
    this.mini.visible=t<.60;
    this.press.visible=t>.17&&hit<1.42;
    if(this.mini.visible)this.mini.position.set(0,.16+.045*this.y+.132*(1-smooth(0,.136,t)+smooth(.19,.60,t)),.076);
    if(this.press.visible) {
      this.press.position.set(0,1.375+y+5.7*(1-smooth(.17,.82,t)+smooth(.73,1.42,hit)),1.596);
      this.press.rotation.z=.045*Math.sin(t*20);
    }
  }
}
