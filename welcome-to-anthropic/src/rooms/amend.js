// “There must be a human.” There is one.
// The small plate is part of the machine. You can approve a shorter rule just
// as you approve an order for tape. Type and placement match the brass above it.
import * as THREE from 'three';
import { board, lay, FONT } from '../words.js';
import { G } from '../g.js';
import { tween } from '../props.js';
import { imprint } from '../ticket.js';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const cases=new Map([
  ['THERE MUST BE A HUMAN','human'],
  ['THERE MUST BE A LOOP.','loop'],
  ['THERE MUST BE A LOOP','loop'],
  ['', 'none'],
]);
export class Amend {
  constructor(r) {
    this.room=r;
    const group=this.group=r.plate.group;
    const add=(p,x,y,z)=>{p.position.set(x,y,z);group.add(p);return p};
    const brass=r.mat({tint:[.7,.46,.18],rough:.3,metal:1});
    const trim=(x,y,w,h)=>add(new THREE.Mesh(new THREE.BoxGeometry(w,h,.027),brass),x,y,-.006);
    for(const x of [-.36,.36])trim(x,-.343,.021,.076);
    trim(0,-.436,1.03,.151);
    const plate=this.pad=board(r,{w:1.009,h:.132,px:1160,rough:.76,draw:()=>{}});
    add(plate,0,-.436,.009);
    this.at=V();
    this.target=new THREE.Object3D();
    add(this.target,.297,-.436,.011);
    group.updateMatrixWorld(true);
    this.target.getWorldPosition(this.at);
  }
  reset(){
    this.type='';this.seal=false;this.count=0;this.room.plate.off=false;
    this.print();
  }
  print(){
    const r=this.room;
    this.pad.redraw((g,W,H)=>{
      g.fillStyle='#17312b';g.fillRect(0,0,W,H);
      g.strokeStyle='#a59263';g.lineWidth=2;g.strokeRect(7,7,W-14,H-14);
      const title=this.seal?'RULE AS AMENDED':this.type?'CHANGE OF RULE':'ANY CHANGES REQUIRE';
      const sub=this.seal?'IN FORCE':this.type?'HUMAN APPROVAL':'HUMAN APPROVAL';
      const text=(s,y,size)=>lay(g,s,38,y,W*.53,54,{font:FONT.caps,weight:600,max:size,color:'#ffe9b8',track:.06});
      text(title,19,39);text(sub,78,43);
      g.fillStyle=this.type||this.seal?'#fff3da':'#c9b895';g.fillRect(W*.597,18,W*.37,H-36);
      if (this.seal) {
        imprint(g,W*.606,24,W*.082,H-48,'#892d20',.058);
        g.save();g.translate(W*.814,H*.5);g.rotate(-.048);
        g.fillStyle=g.strokeStyle='#9d2b19';g.lineWidth=6;
        g.strokeRect(-142,-34,284,68);g.font='700 50px '+FONT.mono;
        g.textBaseline='middle';g.textAlign='center';g.fillText('APPROVED',0,3);g.restore();
      } else {
        g.setLineDash([8,7]);g.strokeStyle='#835131';g.lineWidth=3;
        g.strokeRect(W*.611,28,W*.34,H-56);g.setLineDash([]);
        lay(g,'STAMP HERE',W*.623,25,W*.32,H-50,{font:FONT.mono,weight:600,max:42,track:.035,color:'#674329'});
      }
    });
  }
  changed(){
    const r=this.room,w=r.plate.words.slice(12),key=w.filter(q=>q.on).map(q=>q.word).join(' ');
    this.type=cases.get(key)||'';
    this.count=w.filter(q=>!q.on).length;
    if(this.count&&!this.seal)G.phone.hint(...(this.type?['looks good. stamp it']:['you can approve changes', 'there must be a human. full stop', 'cover the last three words. stamp it underneath']));
    this.print();
    if(this.type) {
      G.snd.play('click',{at:this.at,gain:.34,rate:.72});
      r.spell('CHANGE PENDING');
    }
    return !!this.type;
  }
  offer(){
    const r=this.room,S=r.st;
    const active=()=>!S.seated && S.ger==='lean' && r.stop_ && !r.busy && !S.amended && !r.gone;
    const t=r.thing(this.at,.123,'approve the change',r.act(async a=>{
      if(!this.type){
        const vp=this.count?'ceo_incomplete':'ceo_original';
        if(!r.used.has(vp)){r.used.add(vp);r.tell(vp)}
        r.hs.want=1; r.push=.55;
        G.snd.play('latch',{gain:.36,rate:1.25,at:this.at});
        G.phone.hint('what does the last bit say', 'cover in the loop. the second one', 'stamp it');
        return;
      }
      S.amended=this.type;r.plate.off=true;
      G.stats.amendment=S.amended;
      G.stats.approved=(G.stats.approved||0)+1;
      const m=r.stampM,p=G.player,from=p.eye.clone().addScaledVector(p.dir,.54);
      from.y-=.10;
      const qa=p.q.clone(),qb=this.target.getWorldQuaternion(new THREE.Quaternion())
        .multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2));
      r.hs.want=0;m.visible=true;
      await tween(a,.27,k=>{
        m.position.lerpVectors(from,this.at,k);m.quaternion.slerpQuaternions(qa,qb,k);
      },t=>t*t*t);
      G.snd.play('stamp',{at:this.at,gain:1.08});p.dipV-=.66;
      this.seal=true;this.print();r.listening();
      // The empty chair has a job again. Clear the passage to the lift.
      r.to(2*Math.PI,.56); r.barK=0;
      r.sayN=(r.sayN||0)+1;
      r.spell(S.amended==='human'?'HUMAN PRESENT':S.amended==='loop'?'LOOP PRESENT':'RULE REQUIRED');
      r.yes.row(0,S.amended==='none'?'NO ':'YES');
      await a.wait(.18);await tween(a,.26,k=>{
        m.position.lerpVectors(this.at,from,k);m.position.y-=.34*k;
        m.quaternion.slerpQuaternions(qb,qa,k);
      });
      m.visible=false; G.snd.play('relay',{at:r.signAt,gain:.56});
      r.lift(true,.24);r.tell('ceo_rule_'+S.amended);
      G.phone.hint('out you go. before they put it back');
    }),{reach:2.45,on:active});
    this.use=t;
  }
}
