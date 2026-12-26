// You can just walk across. But if you do take Kevin's shift, the same black tape
// the building gave you is strong enough to hold up a bridge.
import * as T from 'three';
import { G } from '../g.js';
import { hand } from '../clips.js';
import { board } from '../words.js';
import { imprint } from '../ticket.js';
import { clamp, lerp, wrap } from '../player.js';
import { Parasol } from './parasol.js';

const PI=Math.PI, V=()=>new T.Vector3();
const part=(t,a,b)=>clamp((t-a)/(b-a),0,1);
function sweep(t,a,b){const k=part(t,a,b);return k*k*(3-2*k);}
const fingers=hand([-.8,.16,.3],[0,0,-1]);
const tmp=V();

function cover(g,w,h) {
  g.fillStyle='#18191a'; g.fillRect(0,0,w,h);
  g.fillStyle='#343439';for(let y=4;y<h;y+=7)g.fillRect(0,y,w,1);
  g.fillStyle='#e9dabc'; g.fillRect(w*.07,h*.13,w*.86,h*.74);
  g.strokeStyle='#422922';g.lineWidth=2;g.strokeRect(w*.08,h*.18,w*.84,h*.64);
  g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#321f16';g.font='bold 48px monospace'; g.fillText('METR',w*.26,h*.53);
  g.font='bold 44px monospace'; g.fillText('RELIEF',w*.72,h*.53);
  imprint(g,w*.404,h*.22,w*.19,h*.61,'#224d6e',.042);
}

export class Relief {
  constructor(room) {
    const s=this.span=room.span;this.r=room;
    this.i=s.M.findIndex(m=>m.kev); this.k=s.M[this.i];
    this.h=s.deck(this.k.s);
    this.sleeper=room.people_.add({name:'Kevin',num:594,wear:7,clip:'kevin'});
    this.parasol=new Parasol(room);
    this.strip=board(room,{w:1.42,h:.251,px:1024,two:true,rough:.54,emit:.17});
    this.strip.rotation.set(-PI/2,s.yaw,0,'YXZ');
    this.tag=board(room,{w:.222,h:.075,px:256,emit:.22,draw:(g,w,h)=>{
      g.fillStyle='#0c3840';g.fillRect(0,0,w,h);g.strokeStyle='#feda91';g.lineWidth=5;
      g.strokeRect(6,6,w-12,h-12);g.fillStyle='#fff6cb';g.textAlign='center';
      g.textBaseline='middle';g.font='bold 62px monospace';g.fillText('KEVIN',w*.5,h*.53);
    }});
    room.scene.add(this.strip,this.tag);
    this.reset();
  }
  reset() {
    const a=this.sleeper;
    a.voice?.end?.(); a.hide();a.use=null;a.more=null;a.onStar=null;a.look(null);
    a.back=null;a.eyesUntil=0;a.nostar=true;a.noShadow=true;
    this.phase='deck';this.time=0;this.ready=this.asked=this.spare=false;
    this.tag.visible=this.parasol.visible=this.strip.visible=false;
  }
  spot(s,w,y,p){const d=this.span;return p.set(d.a.x+d.dx*s-d.dz*w,y,d.a.z+d.dz*s+d.dx*w);}
  rise() {
    const s=this.span,m=this.k,a=this.sleeper;
    // Switch the corresponding plank of the crowd to an actor at the same angle.
    s.h.a[this.i*16+8]=0;s.c.send();
    a.num=594;a.play('kevin',{fade:.02});a.hide(false);a.look(null);
    a.reach=a.starReach=3.55;
    this.phase='rise';this.time=0;
    a.more=p=>{p.x[0]=-PI/2*(1-this.lift);p.e[0]=this.lift<.7?6:3;};
    this.spot(m.s,m.w,m.y,tmp);a.put(tmp.x,tmp.z,m.yaw,tmp.y);
    this.lift=0;
    G.snd.play('creak',{at:a.head(),gain:.21,rate:1.13,ref:4});
  }
  offer() {
    const a=this.sleeper;
    this.phase='ask';this.time=0;
    a.look('you');a.play('attend',{fade:.23});
    a.more=p=>{
      p.h[2]=.15+.03*Math.sin(3*this.time);
      p.t[3]*=.95+.018*Math.sin(this.time*3);
      if(p.e[0]===0)p.e[0]=3;
      p.hr=[-.21,.71+.053*Math.sin(this.time*4),.14,.1];
      p.qr=hand([-.31+.22*Math.sin(4*this.time),1,0],[0,0,-1]);
    };
    a.word='cover for Kevin';a.use=()=>this.allow();
    a.nostar=false;a.onStar=()=>{this.allow(true);return true;};
    this.r.thing(a.head().add(new T.Vector3(0,-.23,0)),.50,a.word,a.use,{reach:3.55,person:true,on:()=>this.phase==='ask'});
    this.tag.visible=true;
  }
  allow(star=false) {
    if(this.phase!=='ask')return;
    const a=this.sleeper;
    this.phase='break';this.time=0;
    G.stats.kevin=true; G.hands.coverUntil=G.time+.74; G.hands.spin=19;
    a.use=null;a.nostar=true;a.play('salute',{fade:.2});a.mood(star?'star':1,1.8);
    a.more=null;
    this.strip.redraw(cover);
    this.strip.visible=true;this.stretch(0);
    G.snd.play('tape',{gain:.69,rate:.78,bus:'ui'});
    this.r.play(async b=>{
      await b.until(()=>this.ready&&!G.snd.live.size,3.6);
      if(!this.r.here())return;
      await a.say('kv_you',{clip:null,ref:5});
      if(!this.r.here()||G.player.eye.distanceTo(a.head())>12)return;
      await b.wait(.29);
      if(this.r.here()&&!G.snd.live.size) a.say('kv_away',{clip:null,ref:6});
    });
  }
  stretch(k) {
    const t=this.strip;
    t.scale.x=Math.max(.008,k);
    this.spot(this.k.s,.71*(1-k),this.h+.065+.09*Math.sin(k*PI),t.position);
  }
  fly(t,dt){
    const a=this.sleeper,p=this.parasol,m=this.k;
    if(t<.64)this.stretch(sweep(t,0,.51));
    if(t>=.49&&t-dt<.49)G.snd.play('sticker',{at:this.strip.position.clone(),gain:.61,rate:.86});
    if(t>=.52&&t-dt<.52) {
      this.stretch(1);p.visible=true;
      a.play('aloft',{fade:.21});
      a.more=q=>{
        const l=this.time;
        q.hl=[.273,.843+.089*sweep(l,.77,1.43),.122,0];q.ql=fingers;
        q.hr=[-.246,.644+.045*Math.sin(6*l),.144,.2];q.qr=hand([-.4+.26*Math.sin(l*8),1,0],[0,0,-1]);
        q.t[1]=.073*Math.sin(3*l);q.h[2]=.098*Math.sin(3*l);
        q.fl=[.075,.072+.047*Math.sin(6*l),.18,.85];
        q.fr=[-.086,.033,-.06,-.29];
      };
    }
    const u=sweep(t,.15,.93), leaping=part(t,.71,1.59);
    const v=Math.max(0,t-1.39);
    const w=.53+.255*u-3.8*(v-.42*(1-Math.exp(-v/.42)));
    const s=m.s-.785*u-.38*sweep(v,.45,1.99)-Math.max(0,v-1.35)*1.45;
    const y=Math.max(45.03,this.h+.031+.075*u+.163*Math.sin(u*PI)+Math.sin(PI*leaping)*.46+
      .43*leaping-.135*sweep(t,.48,.72)*(1-leaping)-1.91*(v-.7*(1-Math.exp(-v/.7)))+.105*Math.sin(v*4));
    this.spot(s,w,y,tmp); a.put(tmp.x,tmp.z,this.span.yaw+.33*u+.54*sweep(v,.43,2.1),y);
    if(t>=1&&t-dt<1)G.snd.play('swoosh',{at:a.head(),rate:1.7,gain:.29});
    if(t>=1.12&&t-dt<1.12)G.snd.play('flap',{at:a.head(),rate:.76,gain:.52});
    a.noShadow=true;
    if(p.visible){
      const o=part(t,.9,1.19), k=1-Math.cos(o*PI*.5);
      p.scale.setScalar(sweep(t,.52,.83)*(1-.76*sweep(t,10.22,11.09)));
      p.spread((k+.094*Math.sin(PI*part(t,1.19,1.5)))*(1-sweep(t,10.22,10.88)));
      a.hand(true,p.position,.016);
      p.rotation.set(.082*Math.sin(v*3),this.span.yaw+t*.63,-.13-.14*Math.sin(3.7*v),'YXZ');
    }
    // Keep him in sight all the way to the opposite bank of desks.
    if(t>12.65) {
      a.hide();a.more=null;this.phase='gone';this.tag.visible=p.visible=false;
    }
  }
  tick(dt) {
    const s=this.span;
    if(!s.done||this.phase==='gone')return;
    const m=this.k,a=this.sleeper,p=G.player, d=s.near(p.p.x,p.p.z).s-m.s;
    if(this.phase==='deck'){
      if(p.room!==this.r||Math.abs(p.p.y-this.h)>2.4||d>9.2||d< -4)return;
      this.rise();
    }
    const t=this.time+=dt;
    if(this.phase==='rise'){
      const k=this.lift=sweep(t,.025,.79);
      this.spot(m.s,lerp(m.w,.53,k),lerp(m.y,this.h+.031,k)+.067*Math.sin(k*PI),tmp);
      a.put(tmp.x,tmp.z,lerp(m.yaw,this.span.yaw,sweep(t,.38,.88)),tmp.y);
      if(t>.84)this.offer();
    } else if(this.phase==='ask'){
      a.faceYou();
      if(p.room===this.r && Math.abs(d)<3.1)G.hands.coverUntil=G.time+.11;
      if(this.ready && p.room===this.r && d<6.6 && d> -4 && !G.snd.live.size) {
        if(!this.asked){this.asked=true;this.stayed=0;a.say('kv_ask',{clip:null,ref:4});}
        else if(!this.spare && Math.abs(d)<3.8 && (this.stayed+=dt)>4.5) {
          this.spare=true; a.say('kv_stay',{clip:null,ref:3});
        }
      }
    } else if(this.phase==='break')this.fly(t,dt);
    if(this.tag.visible){
      this.tag.position.set(a.x+.148*Math.sin(a.yaw),a.y+.47,a.z+.148*Math.cos(a.yaw));
      this.tag.rotation.set(-.09,a.yaw,-.07,'YXZ');
    }
  }
}
