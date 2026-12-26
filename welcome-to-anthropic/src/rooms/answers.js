// The assistants mark each other's work. A gold star is conclusive evidence.
// Each desk has a brass arm with a number on it. Only the aisle has a view of
// the visitor. Everyone else can see the desk in front.
import * as THREE from 'three';
import { G, seeded } from '../g.js';
import { canvas, texture, FONT } from '../words.js';
import { surface } from '../mats.js';
import { smooth, clamp } from '../player.js';
import { stick } from '../stars.js';
import { starPath } from '../hands.js';

const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const W = ['STRAWBERY', 'STRAWBERRY', 'STRAWBERRRY'];
function faces() {
  const [c,g] = canvas(6*288,320,'#aa7740');
  for (let i=0;i<6;++i) {
    const dark=i%3===0?'#803324':i%3===1?'#233d39':'#473034';
    g.save(); g.translate(288*i,0);
    const paper=g.createLinearGradient(0,0,20,317);
    paper.addColorStop(0,'#fffae6');paper.addColorStop(1,'#e0c99b');
    g.fillStyle=paper;g.fillRect(5,5,278,310);
    g.strokeStyle=dark;g.lineWidth=4;g.beginPath();g.roundRect(14,14,260,292,19);g.stroke();
    g.fillStyle=dark;g.textAlign='center';g.font='600 32px '+FONT.caps;
    g.fillText('ANSWER',144,55);
    g.font='600 252px '+FONT.caps;g.fillText(String(i%3+2),144,260);
    g.fillStyle='#906a3d';g.beginPath();g.arc(144,286,7,0,7);g.fill();
    if (i>=3) {
      g.save();g.translate(226,94);g.rotate(.31);
      starPath(g,0,0,57);g.lineWidth=6;g.strokeStyle='#805119';g.stroke();
      g.fillStyle='#ffb51f';g.fill();g.restore();
    }
    g.restore();
  }
  return texture(c);
}
// A bevelled, double-faced paddle and its sliding brass stem, all one draw.
function paddles() {
  const P=[],N=[],T=[],I=[];
  const point=(x,y,z,n,u=.004,v=.006)=>{P.push(x,y,z);N.push(...n);T.push(u,v)};
  const ring=[];
  for(let j=0;j<4;++j)for(let i=0;i<5;i++) {
    const a=(j+i/4)*Math.PI*.5;
    ring.push([.112*(j===0||j===3?1:-1)+.022*Math.cos(a),.127*(j<2?1:-1)+.022*Math.sin(a)]);
  }
  for(const s of [-1,1]) {
    const b=P.length/3,n=[0,0,s];point(0,0,.009*s,n,.5,.5);
    for(const [x,y] of ring)point(x,y,.009*s,n,.5+s*x/.274,.5+y/.304);
    for(let j=0;j<ring.length;j++){
      const u=b+1+j,w=b+1+(j+1)%ring.length;
      I.push(b,s>0?u:w,s>0?w:u);
    }
  }
  for(let j=0;j<ring.length;j++) {
    const [x,y]=ring[j], [X,Y]=ring[(j+1)%ring.length],b=P.length/3;
    const n=V(Y-y,x-X,0).normalize().toArray();
    point(x,y,-.009,n);point(X,Y,-.009,n);point(X,Y,.009,n);point(x,y,.009,n);
    I.push(b,b+1,b+2,b,b+2,b+3);
  }
  for(let j=0;j<9;j++){
    const x=Math.cos(j*Math.PI/4),z=Math.sin(j*Math.PI/4),b=P.length/3;
    for(const y of [-.145,-.905])point(.010*x,y,.01*z,[x,0,z]);
    if(j<8)I.push(b,b+2,b+1,b+1,b+2,b+3);
  }
  const geo=new THREE.BufferGeometry();
  for(const [k,data,n] of [['position',P,3],['normal',N,3],['uv',T,2]])geo.setAttribute(k,new THREE.Float32BufferAttribute(data,n));
  geo.setIndex(I);return geo;
}

export class Answers {
  constructor(room,front,notice,chalk,write) {
    this.room=room;
    this.current=null;
    this.rounds=0;
    const random=seeded(87),seats=this.seats=[];
    for(const [x,y,z,a,reg] of room.ex.seats) {
      if(room.taken.get(seats.length)==='you'){seats.push(null);continue}
      const yaw=a*Math.PI/180,aisle=reg===0&&Math.abs(x)<1;
      const j=Math.round((9.55-z)/.945),side=Math.sign(x)||1;
      const row=aisle && (j%4===0||j===19);
      // The two candidates at the front didn't pay attention.
      const original=aisle?(j===19||j%4===0?(side<0?2:3):(j%4===1?3:j%4===2?(side<0?4:2):3)):(random()<.76?3:random()<.77?2:4);
      const px=x+.294*side*Math.cos(yaw),pz=z-.294*side*Math.sin(yaw);
      seats.push({x,y,z,at:V(px,y+.6,pz),base:y+.64,aisle,lead:row,original,fixed:aisle&&j===19,
        yaw:yaw+Math.PI-(aisle?side*.34:0),d:random()*.18,h:0});
    }
    this.seats=seats.filter(Boolean);
    const geo=paddles();
    this.stem=new THREE.InstancedBufferAttribute(new Float32Array(seats.length),1);
    geo.setAttribute('aStem',this.stem);
    this.digit=new THREE.InstancedBufferAttribute(new Float32Array(seats.length),1);
    geo.setAttribute('aDigit',this.digit);
    this.mesh=new THREE.InstancedMesh(geo,surface(room.light,{
      inst:true,map:faces(),rough:.65,
      code:{VHEAD:'in float aDigit; in float aStem;',VLOCAL:'vUv.x=(vUv.x+aDigit)/6.; if(p.y<-.90) p.y=-aStem;',
            FSURF:'emit+=alb*.12;',FIRR:'irr+=vec3(.33,.27,.19);'}
    }),seats.length);
    this.mesh.frustumCulled=false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.count=0;room.scene.add(this.mesh);
    this.mx=new THREE.Matrix4();this.r=new THREE.Euler();
    // The writing is physically on the existing blackboard, including the time of day.
    this.versions={0:notice};this.ink=(vote)=>{
      if(this.versions[vote])return this.versions[vote];
      const word=W[vote-2];
      return this.versions[vote]=chalk(1536,476,(g,w,h)=>{
        write(g,'HOW MANY R’s IN',w/2,134,160,{w:1010,fat:.025});
        write(g,word+'?',w/2,360,340,{w:1360,fat:.035});
        g.globalAlpha=.83;
        write(g,vote===3?'Show your working.':'Corrected for clarity.',w/2,458,76,{w:1000,fat:.014});
      });
    };
    const u=this.inkU={uNext:{value:notice},uWipe:{value:-1}};
    const chalkMat=surface(room.light,{map:notice,rough:1,spec:0,uniforms:u,
      state:{transparent:true,depthWrite:false},defines:{FADE:'1.'},code:{
        FHEAD:'uniform sampler2D uNext; uniform float uWipe;',
        FSURF:`
          float line=uWipe-vUv.x-.018*sin(vUv.y*112.);
          vec4 next=texture(uNext,tu);
          vec4 old=mp;
          old.a*=1.-smoothstep(-.12,0.,line);
          next.a*=smoothstep(.025,.145,line);
          al=old.a+next.a;
          alb=mix(old.rgb,next.rgb,step(0.,line));emit=alb*.16;`
      }});
    this.board=new THREE.Mesh(new THREE.PlaneGeometry(8.5,2.63),chalkMat);
    this.board.position.copy(front);room.fx.add(this.board);
    this.inkU=chalkMat.uniforms;
  }

  begin(){
    const room=this.room;
    this.current=this.chosen=this.wave=null;
    this.rounds=0;this.active=false;this.last=-99;this.issue=0;
    this.inkU.uMap.value=this.versions[0];this.inkU.uNext.value=this.versions[0];
    this.inkU.uWipe.value=-1;this.mesh.count=0;
    for(const q of this.seats) {
      q.h=0;q.answer=q.original;q.star=false;q.flip=0;q.when=Infinity;
      if(q.aisle){
        q.use=room.thing(q.at,.174,'give it a star',()=>this.award(q),{
          reach:3.3,on:()=>this.may() && q.h>.78
        });
        q.use.answer=q;
      }
    }
  }
  may(){
    return this.active && !this.room.holding && !this.room.wrong &&
      G.player.room===this.room && !this.room.paperDarts.has && G.has.stars && !G.talk.open;
  }
  show(key) {
    if(this.current===key)return;
    const u=this.inkU;
    if(this.current!=null)u.uMap.value=u.uNext.value;
    u.uNext.value=this.ink(key);u.uWipe.value=-.14;
    this.current=key;
    G.snd.play('paper',{at:this.board.position,gain:.5,ref:8,rate:.52});
  }

  // A click on a raised card and a gold star given directly to its owner both count.
  award(q) {
    if(!this.may()||G.time-this.last<.43)return;
    const p=G.player,from=V(.11,-.10,-.34).applyQuaternion(p.q).add(p.eye);
    this.last=G.time; G.stats.stars++;G.hands.star();
    G.snd.play('sticker',{gain:.22,bus:'ui',rate:1.3});
    stick(this.room,from,v=>v.copy(q.at),()=>{
      if(this.room.wrong||G.player.room!==this.room)return;
      G.snd.play('star',{at:q.at,gain:.48});this.agree(q);
    });
  }
  atDesk(at) {
    if(!this.may())return false;
    let best=null,r=.57;
    for(const q of this.seats){
      const d=Math.hypot(at.x-q.x,at.z-q.z);
      if(d<r && Math.abs(at.y-q.y-1)<.6){best=q;r=d;}
    }
    if(!best)return false;
    this.agree(best);return true;
  }
  agree(q) {
    if(!this.may()||G.time-this.issue<.29)return;
    const k=q.answer;this.issue=G.time;this.rounds++;
    G.stats.answer=k;G.stats.revisions=this.rounds;
    for(const s of this.seats) {
      s.star=s===q;
      s.when=G.time+Math.hypot(s.x-q.x,s.z-q.z,(s.y-q.y)*.65)/7.8+s.d;
      s.next=s.fixed?s.original:k;
    }
    this.show(k);
    this.wave={at:G.time,q,k,a:0};
    this.chosen=k;
    if(this.rounds<3) {
      const room=this.room,id=k===3?'ex_agree':'ex_changed',seq=this.rounds;
      room.play(async a=>{
        await a.wait(.64);
        await a.until(()=>room.quiet||room.wrong,2);
        if(room.quiet&&!room.wrong&&this.rounds===seq&&G.player.room===room) {
          room.hushed=G.time+3.5;
          G.snd.say(id,{at:q.at,ref:3});
        }
      });
    }
  }

  tick(dt) {
    if(G.player.room!==this.room)return;
    const {p}=G.player;
    if(!this.active){
      if(p.z>10.85)return;
      this.active=true;this.show(3);
    }
    const w=this.wave,now=G.time,u=this.inkU;
    if(u.uWipe.value<1.26)u.uWipe.value+=dt*1.36;
    if(w&&w.a<6&&now>w.at+w.a*.38){
      const n=w.a++;
      const pos=V(w.q.x*.7,1.3,w.q.z-(w.q.z>0?1:-1)*n*2.1);
      G.snd.play('paper',{at:pos,gain:.38,rate:.77+n*.09,ref:3.8});
      G.snd.play('relay',{at:pos,gain:.19,rate:.86+n*.05,ref:3.4});
    }
    if(p.z < -14.5){this.mesh.count=0;return;}
    const m=this.mesh, mx=this.mx, e=this.r;
    let i=0;
    for(const q of this.seats) {
      const elapsed=now-q.when;
      const on=elapsed>=0&&elapsed<4.2&&!this.room.wrong;
      const near=q.aisle && p.z-q.z<4.8 && p.z-q.z>-.8 && Math.abs(p.x)<3.8;
      const up=on||near||q.star||q.lead;
      if(q.h===0&&!up)continue;
      q.h=clamp(q.h+(up?dt*3:-dt*2.6),0,1);
      if(!q.h)continue;
      const t=smooth(0,1,q.h),flip=smooth(0,.40,elapsed);
      if(flip>.5)q.answer=q.next;
      const scale=near||q.lead||q.star?1:.82;
      q.at.y=q.base+.805*t+.034*Math.sin(q.h*4.6)+.055*Math.sin(flip*Math.PI);
      mx.makeRotationFromEuler(e.set(-.14+.52*(1-t),q.yaw+flip*Math.PI, .1*Math.sin(q.h*2.9+q.d*15)*(1-t)+.12*Math.sin(flip*6.28),'YXZ'));
      this.stem.setX(i,(q.at.y-q.base+.06)/scale);
      mx.scale((this.scale ||= V()).setScalar(scale));
      mx.setPosition(q.at);
      m.setMatrixAt(i,mx);
      if(q.use)q.use.word='give '+q.answer+' a star';
      this.digit.setX(i++,q.answer-2+(q.star?3:0));
    }
    m.count=i;
    if(i){m.instanceMatrix.needsUpdate=this.digit.needsUpdate=this.stem.needsUpdate=true;}
  }
}
