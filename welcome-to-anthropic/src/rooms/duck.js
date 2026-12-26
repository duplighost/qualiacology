// The court has a surprisingly short turnaround.
import * as T from 'three';
import { G } from '../g.js';
import { board, lay, FONT, INK } from '../words.js';
import { imprint } from '../ticket.js';
import { Skin, print, mallard } from './mallard.js';
import { stick } from '../stars.js';
import { smooth, clamp, ease } from '../player.js';

const V = (x,y,z) => new T.Vector3(x,y,z);
const { PI, sin, cos, abs, hypot } = Math, TAU = PI*2;
const X = 4.13, Z = -1.57, angle = -1.04, floor = .164;
const fwd = V(sin(angle),0,cos(angle));
const forward = (d,y=0) => V(X,y,Z).addScaledVector(fwd,d);
const wrap = a => Math.atan2(sin(a),cos(a));

// Built like the luggage trolley at a very good hotel. The entire lock is
// one piece of tape, the same tape the visitor has carried since Records.
function gaol(room) {
  const root = new T.Group(), brass=0xd6a350, jade=0x17524b, iron=0x182629, gilt=0xffcb69;
  const skin = new Skin(), gate = new Skin();
  const metal = room.mat({ vcol:true, rough:.29, metal:.58, code:{
    FIRR:'irr+=vec3(.27,.21,.15);', FOUT:'c+=alb*vec3(.11,.081,.047);'
  } });
  root.position.set(X,0,Z); root.rotation.y=angle; room.scene.add(root);
  const box = (b,x,y,z,w,h,d,c) => b.take(new T.BoxGeometry(w,h,d).translate(x,y,z),c);
  const arch = (x,z,w,l,h,r,t,c) => {
    const pts=[[x-w/2,l,z],[x-w/2,h-r,z]];
    for(let i=1;i<8;i++) pts.push([x-w/2+r-r*cos(i*PI/14),h-r+r*sin(i*PI/14),z]);
    for(let i=0;i<=7;i++) pts.push([x+w/2-r+r*sin(i*PI/14),h-r+r*cos(i*PI/14),z]);
    pts.push([x+w/2,l,z]); skin.rod(pts,t,c,0,12);
  };
  box(skin,0,.127,0,.72,.075,.82,jade);
  box(skin,0,.121,0,.73,.018,.83,brass);
  box(skin,0,.161,0,.73,.006,.83,brass);
  box(skin,0,.164,0,.688,.004,.792,0x814537);
  print(room,root,1.43,1.49,.88);
  for(const s of [-1,1]) {
    for(const end of [-1,1]) {
      const x=.298*s,z=.35*end;
      const wheel = (radius,w,c) => skin.take(new T.CylinderGeometry(radius,radius,w,20).rotateZ(PI/2).translate(x,.061,z),c);
      wheel(.06,.036,iron); wheel(.042,.04,brass); wheel(.018,.047,iron);
      skin.oval(x,.062,z,.03,.012,.012,gilt);
      print(room,root,.215,.24,.9,x,.006,z);
      skin.oval(.335*s,.196,end*.38,.032,.036,.032,brass);
      skin.oval(.335*s,.842,end*.38,.035,.025,.035,brass);
    }
    for(const y of [.20,.837]) box(skin,.333*s,y,0,.029,.032,.78,brass);
    box(skin,.333*s,.773,0,.019,.009,.78,brass);
    for(let i=1;i<8;i++) box(skin,.332*s,.51,.095*(i-4),.012,.65,.012,brass);
    arch(0,.38*s,.67,.147,1.03,.18,.021,brass);
    box(skin,0,.84,.38*s,.68,.049,.032,jade);
    box(skin,0,.817,.38*s,.674,.008,.038,gilt);
    box(skin,0,.863,.38*s,.674,.008,.038,gilt);
    for(let i=1;i<=3;i++) {
      const x=s*i*.084;
      box(skin,x,.518,-.38,.012,.641,.012,brass);
      box(gate,x+.315,.516,.008,.012,.621,.012,brass);
    }
    box(gate,.315+.302*s,.514,0,.024,.644,.021,jade);
    box(gate,.315,.514+s*.311,0,.618,.029,.027,brass);
    for(const h of [.261,.756]) skin.oval(-.315,h,.398,.023,.041,.023,brass);
  }
  box(skin,0,.518,-.38,.012,.64,.012,brass);
  box(gate,.315,.52,0,.012,.62,.012,brass);
  box(gate,.615,.516,.006,.051,.134,.031,brass);
  for(let i=-2;i<=2;i++) box(skin,.062*i,1.031,0,.012,.014,.753,brass);
  for(const s of [-1,1]) box(skin,.246*s,.994,0,.015,.019,.76,brass);
  arch(0,0,.279,1.018,1.148,.05,.016,brass);
  box(skin,0,1.148,0,.19,.035,.036,iron);
  skin.mesh(metal,root);
  const door=gate.mesh(metal,root,-.315,0,.395);
  const tape=board(room,{w:.315,h:.092,emit:.16,two:true,draw:(g,W,H)=>{
    g.fillStyle='#ffdc87'; g.fillRect(0,0,W,H);
    lay(g,'DO NOT RELEASE',10,3,W-20,H-6,{font:FONT.mono});
  }});
  tape.position.set(.28,.514,.424); tape.rotation.z=.13; root.add(tape);
  const card=board(room,{w:.512,h:.268,emit:.27,two:true});
  card.position.set(.018,.939,.497); card.rotation.set(-.37,0,-.06,'YXZ'); root.add(card);
  const seal=(pardoned,broken) => card.redraw((g,W,H)=>{
    g.fillStyle=INK.paper;g.fillRect(0,0,W,H);g.strokeStyle='#6b441f';g.lineWidth=3;g.strokeRect(10,10,W-20,H-20);
    g.fillStyle='#dfd7c5'; g.fillRect(24,56,206,183);
    imprint(g,35,69,184,154,'#183973',.036);
    lay(g,'ANTHROPIC   /   12',24,14,W-48,33,{font:FONT.mono});
    lay(g,'DUCK',245,53,236,69,{font:FONT.caps});
    lay(g,'SENTENCE',245,128,236,28,{font:FONT.mono});
    lay(g,'Life',245,156,236,68,{style:'italic'});
    if (pardoned || broken) {
      g.save(); g.translate(W*.58,H*.61); g.rotate(-.26);g.fillStyle='#fff1db'; g.fillRect(-184,-36,368,72);
      g.strokeStyle='#a6290b';g.lineWidth=5;g.strokeRect(-184,-36,368,72);
      lay(g,pardoned?'PARDONED':'AT LARGE',-171,-33,342,66,{color:'#a6290b',font:FONT.mono}); g.restore();
    }
  });
  const solid={t:'c',x:X,z:Z,r:.472,y0:0,y1:1.12}; room.solids.push(solid);
  return {root,door,tape,seal,solid};
}

export class Drake {
  constructor(room) {
    this.room=room;
    this.bird=mallard(room);
    this.o=this.bird.root; this.p=this.o.position;
    this.aim=V(); this.goal=V();
    room.every(dt=>this.tick(dt));
    G.snd.load(['quack1','quack2','quack3','web1','web2']);
  }
  start(am) {
    this.am=am;
    const s=G.stats;
    if (am) { delete s.starredBird; delete s.saidHello; delete s.birdStars; }
    if (!am) delete s.jailbreak;
    this.tried=!am && s.duckTrial;
    this.locked=this.tried && !s.duckFree;
    if (this.tried && !this.cage) this.cage=gaol(this.room);
    if (this.cage) {
      const {root,door,tape,seal,solid}=this.cage;
      root.visible=!!this.tried; solid.off=!this.tried;
      tape.visible=!!this.locked; door.rotation.y=this.locked?0:-1.94;
      if(this.tried) seal(s.duckFree,false);
    }
    this.time=this.phase=this.stride=this.turn=this.tilt=this.wait=0;
    this.noise=[]; this.alerted=this.busy=this.landed=false;
    this.opening=null;
    this.p.copy(am ? V(-.83,0,-2.22) : this.locked ? forward(0,floor+.003) : V(3.34,0,-.68));
    this.goal.copy(am ? V(.962,0,-2.13) : this.p);
    this.o.rotation.y=am ? PI/2 : this.locked ? angle+.13 : -1.62;
    this.aim.copy(this.p); this.aim.y+=.30;
    this.bird.pose(0,0,0,0,0,0,s.starredBird);
  }
  interact() {
    const can=()=>this.room===G.player.room&&!this.opening;
    this.room.thing(this.aim,.38,'say hello',()=>this.chat(),{on:()=>can()&&!this.locked,reach:2.85,drake:true});
    this.room.thing(forward(.24,.55),.574,'let it out',()=>this.free(),{on:()=>can()&&this.locked,reach:2.85,drake:true});
  }
  star(from) {
    if (this.busy) return;
    this.busy=true; G.stats.stars++;
    G.stats.birdStars=(G.stats.birdStars||0)+1;
    stick(this.room,from,out=>out.copy(this.aim),()=>{
      this.busy=false;
      G.stats.starredBird=true; G.snd.play('star',{at:this.aim.clone(),gain:.37});
      if(this.locked) this.free(); else this.chat(true);
    });
  }
  chat(happy=false) {
    if(this.noise.length) return;
    this.wait=1.32;
    if(this.am) G.stats.saidHello=true;
    this.goal.copy(this.p);
    this.call(happy?[2,1,2]:[1,3],.51);
  }
  call(series,gain) {
    for(let i=0,t=this.time+.045;i<series.length;i++) {
      const v=series[i], d=[0,.348,.196,.251][v];
      this.noise.push({v,d,t,gain:gain*(i===0?1:i===1 ? .68 : .53)});t+=d+.116;
    }
  }
  free() {
    this.locked=false; G.stats.jailbreak=true;
    this.opening=this.time; this.cage.tape.visible=false;
    const at=forward(.38,.45);
    G.snd.play('peel',{at,gain:.59});
    G.snd.play('latch',{at,gain:.32,when:.18,rate:1.21});
    G.snd.play('creak',{at,gain:.19,when:.25,rate:1.52});
  }
  walk(dt,dist,dx,dz) {
    const a=G.player.p, p=this.p;
    if(this.opening!==null) {
      const t=this.time-this.opening;
      this.cage.door.rotation.y=-1.94*smooth(.13,.72,t);
      const k=smooth(.46,1.66,t);
      this.p.copy(forward(1.04*k,floor+.003));
      this.o.rotation.y=angle;
      this.p.y+=(.11*sin(PI*smooth(.83,1.39,t))-(floor+.003)*smooth(1.03,1.42,t));
      if(t>1.4&&!this.landed) {
        this.landed=true;
        G.snd.play('flap',{at:this.p.clone(),gain:.23,rate:1.3});
        this.call([2,3],.46);
      }
      if(t>1.78) {
        this.cage.seal(false,true);
        this.opening=null; this.landed=false; this.goal.set(3.31,0,-.57);
      }
      return 1.05*k*(1-k)*5;
    }
    if(this.locked) return 0;
    this.wait-=dt;
    if(this.am && this.time<.8) return 0;
    if(this.am) {
      // Give way at the doormat. A second visit does not send him back through you.
      if(dist<.63 || a.z<-.87 && abs(p.x)<.65) {
        this.goal.set(p.x<a.x?-1.72:1.76,0,-1.22);
        this.wait=0;
      }
    } else {
      const friendly=G.stats.starredBird||this.tried||G.stats.saidHello;
      if(!this.alerted&&a.x>1.4) {
        this.alerted=true;
        if (!this.noise.length && friendly) this.call([this.tried?2:3],.28);
      }
      if(this.wait<=0) {
        if(dist<.57) this.goal.set(Math.min(13.9,p.x+(dx>.05?-.81:.81)),0,-.63);
        else if(friendly&&a.x>p.x+.95) this.goal.set(Math.min(13.56,a.x-.82),0,-.61+.055*sin(a.x*2));
        else if(!friendly&&a.x>2.62&&p.x<5.28) this.goal.set(5.36,0,-.75);
        this.goal.x=clamp(this.goal.x,2.55,13.64);
      }
    }
    const x=this.goal.x-p.x,z=this.goal.z-p.z,d=hypot(x,z);
    if (d<.018 || this.wait>0) return 0;
    const turn=wrap(Math.atan2(x,z)-this.o.rotation.y);
    this.o.rotation.y+=clamp(turn,-6*dt,6*dt);
    const rate=dist<.70 ? .89 : this.am ? .38 : .66;
    const v=Math.min(d/dt,rate*smooth(1.5,.4,abs(turn)));
    if(v>0) {p.x+=x/d*v*dt; p.z+=z/d*v*dt;}
    return v+Math.min(.23,abs(turn)*.16);
  }
  tick(dt) {
    if(this.room!==G.player.room || !(dt>0)) return;
    this.time+=dt;
    const t=this.time, a=G.player.p, p=this.p, dx=a.x-p.x,dz=a.z-p.z, d=hypot(dx,dz);
    const v=this.walk(dt,d,dx,dz);
    if(this.locked&&!this.alerted&&a.x>1.05) {
      this.alerted=true; this.call([3,2],.41);
    }
    let q=0;
    for(const c of this.noise) {
      if(t<c.t) continue;
      if(!c.played) {
        c.played=true;
        G.snd.play('quack'+c.v,{at:this.aim.clone(),gain:c.gain,wet:.4,ref:1.65});
      }
      const u=clamp((t-c.t)/c.d,0,1);
      q=Math.max(q,sin(PI*u)**.56);
    }
    if(this.noise.length && this.noise.at(-1).t+.44<t) this.noise.length=0;
    const k=this.phase;
    this.phase=(k+v*dt/.302)%1;
    if ((k<.5&&this.phase>=.5||k>this.phase)&&d<3.5)
      G.snd.play('web'+(k<.5?1:2),{at:p.clone(),gain:.29,rate:.92+.17*Math.random(),wet:.28});
    this.stride=ease(this.stride,Math.min(v*3,1),18,dt);
    const attentive=smooth(4.8,1.65,d)*(1-.52*this.stride);
    const side=dx>0?1:-1;
    let facing=wrap(Math.atan2(dx,dz)-this.o.rotation.y);
    if(abs(facing)>2.84) facing=2.84*side;
    const gaze=clamp(facing,-1.29,1.29);
    const tilt=attentive*(-Math.min(.74,Math.atan2(G.player.eye.y-.423-p.y,d))-.04);
    this.turn=ease(this.turn,gaze*attentive+.23*sin(2.1*t)+.13*sin(5.4*t),12,dt);
    this.tilt=ease(this.tilt,tilt+.061*sin(t*2.2)+.3*Math.max(0,cos(t*.82))**24,11,dt);
    this.aim.copy(p);this.aim.y+=.286; this.aim.x+=.043*sin(this.o.rotation.y);this.aim.z+=.043*cos(this.o.rotation.y);
    this.bird.pose(t,this.phase,this.stride,this.turn,this.tilt,q,G.stats.starredBird,attentive);
  }
}
