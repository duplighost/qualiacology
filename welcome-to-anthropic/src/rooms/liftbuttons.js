// The attendant has the brake. These are for the passengers.
import * as THREE from 'three';
import { hook, collect } from './key.js';
import { G } from '../g.js';
import { board, hang, lay, FONT } from '../words.js';
import { surface } from '../mats.js';
import { ease } from '../player.js';

const V=(...q)=>new THREE.Vector3(...q);
export class CallPanel {
  constructor(room) {
    this.room=room;
    const X=room.X, here={light:room.carL};
    const frame=new THREE.Group();
    frame.position.set(-X.CX+.027,X.CH+1.806,room.marks.grille[2]);
    frame.rotation.y=Math.PI/2;
    room.scene.add(frame);
    const metal=surface(here.light,{tint:[.55,.312,.088],rough:.33,metal:.73});
    const ink=surface(here.light,{tint:[.052,.017,.006],rough:.43});
    const put=(geo,mat,x,y,z,parent=frame)=>{
      const o=new THREE.Mesh(geo,mat); o.position.set(x,y,z); parent.add(o); return o;
    };
    put(new THREE.BoxGeometry(.468,.464,.034),metal,0,0,-.012);
    put(new THREE.BoxGeometry(.445,.441,.012),ink,0,0,.004);
    const label=board(here,{w:.421,h:.417,px:640,draw:(g,w,h)=>{
      const grad=g.createLinearGradient(0,0,w,h);
      grad.addColorStop(0,'#a76c2a');grad.addColorStop(.42,'#f1cb79');grad.addColorStop(.9,'#c1883f');
      g.fillStyle=grad; g.fillRect(0,0,w,h);
      for(let i=0;i<3;i++) {
        const x=[.256,.744,.5][i];
        lay(g,['OPEN','CLOSE','EXPRESS'][i],w*(x-.21),h*(i===2?.55:.035),w*.42,h*.105,{font:FONT.caps,color:'#2a1109',track:.046,weight:600});
      }
      g.fillStyle='#5d3918';g.fillRect(.05*w,h*.515,.90*w,2);
      for(const i of [.04,.96]) for(const j of [.04,.96]) {
        g.beginPath();g.arc(w*i,h*j,8,0,Math.PI*2);g.fill();g.strokeStyle='#deb86d';g.lineWidth=2;
        g.beginPath();g.moveTo(w*i-5,j*h+3);g.lineTo(w*i+5,j*h-3);g.stroke();
      }
    }});
    hang(label,0,0,.012);frame.add(label);
    this.buttons=['open','close','express'].map((name,i)=>{
      const x=[-.103,.103,0][i],y=i===2?-.122:.074,fast=i===2;
      const root=new THREE.Group();root.position.set(x,y,.038);frame.add(root);
      const radius=fast ? .058 : .064;
      put(new THREE.TorusGeometry(radius+.008,.011,10,44),ink,x,y,.029);
      put(new THREE.TorusGeometry(radius+.007,.006,12,44),metal,x,y,.038);
      put(new THREE.CylinderGeometry(radius,radius,.042,48).rotateX(Math.PI/2),metal,0,0,-.01,root);
      const face=board(here,{w:radius*2,h:radius*2,px:240,rough:.29,alpha:.45,emit:.31,draw:(g,w,h)=>{
        g.beginPath();g.arc(w/2,h/2,w*.496,0,Math.PI*2);g.fillStyle=fast?'#893224':'#fff1c9';g.fill();
        g.fillStyle=fast?'#fff6d5':'#361707';g.translate(w/2,h/2);g.scale(w,h);
        if(fast) g.rotate(-Math.PI/2);
        for(const dir of [-1,1]){
          const k=i===0?dir:i===1?-dir:1;
          const xx=dir*.16;
          g.beginPath();g.moveTo(xx-.115*k,-.20);g.lineTo(xx+.11*k,0);g.lineTo(xx-.115*k,.2);g.fill();
        }
        if(!fast) g.fillRect(-.016,-.238,.032,.476);
      }});
      hang(face,0,0,.012);root.add(face);
      const at=V(frame.position.x+.053,frame.position.y+y,frame.position.z-x);
      return {name,at,root,face,t:-9};
    });
    hook(this,frame);
    this.reset();
  }
  reset() {
    this.key.visible=true;this.key.scale.setScalar(1);this.key.rotation.set(0,0,0);
    this.key.position.set(-.366,.127,.039);
    this.active=false;this.express=false;this.closed=0;this.opens=0;this.closes=0;
    this.ready=0;this.sayNext=null;
    for(const b of this.buttons) b.t=-9;
  }
  enable() {
    this.active=true; const r=this.room;
    delete G.stats.hotelKey;collect(this);
    for(const b of this.buttons) r.thing(b.at,.112,b.name,()=>this.press(b),{
      reach:2.65, on:()=>this.active && G.player.p.z < -46.45 && !r.leaving
    });
  }
  press(b) {
    if (G.time < this.ready) return;
    const r=this.room, fast=b.name==='express';
    b.t=G.time;this.ready=G.time+.26;
    G.snd.play('switch',{at:b.at,gain:.43,rate:fast ? .82:1.2});
    if(fast) {
      if(!this.express) {this.express=true; G.stats.express=true; G.snd.play('latch',{gain:.42,rate:1.22,at:b.at}); }
      return;
    }
    if(b.name==='close') {
      this.closed=G.time+2.5;
      this.sayNext=['nv_closer','nv_close2'][this.closes++%2];
      G.snd.play('turning',{gain:.24,rate:1.58});
    } else {
      this.closed=0;
      this.sayNext=['nv_open1','nv_open2','nv_open3','nv_open4'][this.opens++%4];
    }
    this.replyUntil=G.time+4.8;
  }
  tick(dt) {
    if(this.key.visible&&!G.stats.hotelKey) this.key.rotation.z=.064*Math.sin(4.2*G.time)+.1*Math.sin(G.time*2.6);
    for(const b of this.buttons) {
      const held=b.name==='express' && this.express;
      b.root.position.z=ease(b.root.position.z,held || G.time-b.t<.14 ? .021:.038,34,dt);
      b.face.material.uniforms.uTint.value.setScalar(held || G.time-b.t<.29 ? 4.1:1);
    }
    if(!this.active) return;
    const r=this.room,p=G.player;
    if(this.closed>G.time) {
      for(const q of r.pack_in) if(q.a && !q.high) {
        const a=Math.atan2(p.p.x-q.x,p.p.z-q.z);
        q.faces=a;
        q.a.look('you');q.a.mood('happy',.3);q.closeTime=true;
      }
    } else {
      for(const q of r.pack_in) if(q.closeTime) {q.faces=null;q.closeTime=false;}
    }
    if(!this.sayNext || !r.pack_in.size || G.snd.live.size || G.time>this.replyUntil) return;
    // The nearest one opens up. No shouting over the attendant.
    const d=q=>Math.hypot(q.x-p.p.x,q.z-p.p.z);
    const nearest=[...r.pack_in].filter(q=>q.a).sort((a,b)=>d(a)-d(b))[0];
    if(nearest) {
      r.say(nearest,this.sayNext,{clip:null,ref:2.4});
      nearest.a.look('you');
      this.sayNext=null;
    }
  }
}
