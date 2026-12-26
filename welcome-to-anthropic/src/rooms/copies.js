// His carbon copies, in coat-hook order. You can leaf through all twelve.
import * as THREE from 'three';
import { G } from '../g.js';
import { board, FONT } from '../words.js';
import { imprint } from '../ticket.js';
import { clamp } from '../player.js';
import { tween } from '../props.js';

// A different hand at every interview. All ducks, according to the front desk.
const sketches=[
 'M20 89L20 42 50 8 86 44 83 89 20 89M6 56L49 8 95 54M40 87L39 64 54 63 54 89M60 42l15 0 0 12-15 0z',
 'M12 72C3 14 68 13 66 46S29 65 34 44 96 32 91 72 74 96 59 73M6 76L46 93 71 86 91 82',
 'M12 31Q11 81 42 83T77 33L12 31M79 37Q96 33 93 48T76 62M21 22Q37 15 31 6M49 23Q60 13 57 7M10 88Q41 97 78 86',
 'M9 55Q11 43 23 41L34 22 65 20 76 41Q98 48 92 68H9L8 54M19 72C16 52 38 48 38 69S19 86 19 72M65 69C62 51 84 50 84 68S66 86 65 69M19 45L77 44M49 22L47 43',
 'M6 52Q50 97 92 47 41 5 6 52M30 47C29 78 66 79 64 47S30 22 30 47M48 47L47 52M31 21L19 9M47 16L43 4M64 19L73 6',
 'M48 4L60 36 94 39 70 58 77 93 50 73 19 89 27 57 5 32 38 35 48 4',
 'M34 12L19 43Q12 52 20 65T48 73L62 47 46 13 35 25 25 23 12 8 19 46M48 73Q82 94 88 59L86 30M28 43l3 0M41 43l2 0M41 55L35 60 30 54M18 52L4 48M16 57L3 61M50 54L66 50M50 57L64 62',
 'M6 51Q53 91 92 43L92 74Q51 94 9 80L6 51M46 56L48 7 20 48 44 45M54 13L77 39 54 40 54 14M7 90L26 93 47 88 74 91 96 87',
 'M9 47Q11 2 51 6T92 51Q80 37 67 50T38 48Q24 30 9 47M50 4L50 84Q44 98 32 88L32 78',
 'M14 26C-1 66 42 87 46 47S14 19 14 26M54 43C56 7 93 7 91 41S58 82 54 43M47 37L53 37M9 40L3 39M92 35L98 33',
 'M13 87L13 38 40 10 40 25 60 25 60 10 86 33 86 88 13 87M33 48L33 61M66 46L65 60M13 36L7 12 35 19M88 32L94 6 63 18M40 71Q49 81 55 68M14 64L1 58M86 63L99 64'
];
const b=.53,h=.404, ink='#263d61', red='#872716';
const V=(...v)=>new THREE.Vector3(...v);
export class Copies {
  constructor(room,lines) {
    this.r=room;this.lines=lines;
    const m=this.mount=new THREE.Group();
    m.position.set(.481,1.507,-.021);m.rotation.y=Math.PI;
    const paper=room.mat({tint:[.68,.53,.31],rough:.93});
    const brass=room.mat({tint:[.8,.5,.23],rough:.25,metal:.85});
    const box=(w,d,z,y,mat)=>{
      const o=new THREE.Mesh(new THREE.BoxGeometry(w,d,.012),mat);
      m.add(o);o.position.set(0,y,z);return o;
    };
    box(b+.012,h+.01,-.014,0,brass);
    box(b-.001,h-.002,-.005,0,paper);
    this.sheets=Array.from({length:2},(_,i)=>{
      const o=board(room,{w:b,h,px:768,emit:.14,rough:.87,two:true});
      o.geometry.dispose();o.geometry=new THREE.PlaneGeometry(b,h,2,22);
      m.add(o);o.position.set(0,0,i?.003:.007);o.rotation.z=i?.012:0;
      return o;
    });
    for(const x of [-.18,.18]){
      const o=new THREE.Mesh(new THREE.TorusGeometry(.022,.003,10,24),brass);
      o.rotation.y=Math.PI*.5;o.position.set(x,h*.5,.011);m.add(o);
    }
    this.bend(0);this.reset();
  }
  reset() {
    this.index=12;this.busy=false;this.mo=0;this.cross=0;this.bend(0);
    this.sheets[0].visible=true;this.sheets[1].visible=false;
    this.draw();
  }
  draw(i=0,n=this.index) {
    const current=n===12, ag=this.r.ag;
    this.sheets[i].redraw((g,W,H)=>{
      g.fillStyle=current?'#fff1c1':'#ecdebe';g.fillRect(0,0,W,H);
      const text=(s,x,y,sz,font=FONT.mono,c=ink,w=600,max=W-95)=>{
        g.fillStyle=c;g.font=w+' '+sz+'px '+font;g.textAlign='left';g.textBaseline='middle';g.fillText(s,x,y,max);
      };
      g.strokeStyle='#bc995c';g.lineWidth=2;
      g.strokeRect(18,18,W-36,H-36);g.beginPath();g.moveTo(20,140);g.lineTo(W-20,140);g.stroke();
      for (const x of [123,W-123]){g.fillStyle='#3b2119';g.beginPath();g.arc(x,27,8,0,Math.PI*2);g.fill()}
      text('METR   /   '+String(n).padStart(2,'0'),49,52,27);
      text('WHAT YOU’LL SAY',46,100,50,FONT.caps,'#392518',700,516);
      if(current) imprint(g,594,34,128,68,ink,.043);
      else {
        g.save();g.translate(614,29);g.scale(.85,.78);g.lineWidth=4;g.lineJoin='round';g.lineCap='round';
        g.strokeStyle=ink;g.stroke(new Path2D(sketches[n-1]));g.restore();
      }
      text('DUCK',633,122,19,FONT.mono,ink,600);
      g.lineCap='round';g.lineJoin='round';
      const line=(x,y,u,v,c,w)=>{
        g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
      };
      const tick=(y,k)=>{
        g.lineWidth=3;g.strokeStyle=ink;g.strokeRect(55,y-18,36,36);
        const p=Math.min(1,k*3),q=clamp((k-.33)/.67,0,1);
        if(p)line(54,y,54+14*p,y+18*p,red,7);
        if(q)line(68,y+18,68+38*q,y+18-46*q,red,7);
      };
      for(let j=0;j<3;j++) {
        const y=200+j*88;
        tick(y,current?ag.tick[j]:1);
        text(this.lines[j],126,y,40,FONT.serif,ink,400,583);
        const x=clamp(this.cross*3-j,0,1);
        if(current&&x>0)line(118,y+4,118+x*[476,469,589][j],y+2-x*10,red,4);
      }
      if(current){
        if(this.mo>0){
          tick(490,clamp((this.mo-.76)*4.2,0,1));
          const t='Just walks.', n=Math.floor(clamp(this.mo*1.38,0,1)*t.length);
          text(t.slice(0,n),118,493,82,FONT.hand,red,400);
        }
      } else {
        g.save();g.translate(393,489);g.rotate(-.065);g.strokeStyle=red;g.lineWidth=5;
        g.strokeRect(-172,-37,344,74);text('IN MEETING',-146,0,46,FONT.mono,red,700);g.restore();
      }
      const shade=g.createLinearGradient(0,0,0,55);shade.addColorStop(0,'#4a231c73');shade.addColorStop(1,'#733d1b00');
      g.fillStyle=shade;g.fillRect(0,0,W,55);
    });
  }
  // A page rolls over the binding, free edge first.
  bend(k){
    const o=this.sheets[0],p=o.geometry.attributes.position;
    let y=h/2,z=0;
    for(let i=0;i<=22;i++){
      const f=i/22, a=Math.PI*1.39*clamp(k*1.45-.46*(1-f),0,1);
      if(i){y-=Math.cos(a)*h/22;z+=Math.sin(a)*h/22}
      for(let j=0;j<3;j++){
        const u=i*3+j;p.setY(u,y);p.setZ(u,Math.max(0,z)+.009*f*f*(.26+.74*j/2));
      }
    }
    p.needsUpdate=true;o.geometry.computeVertexNormals();
    o.scale.y=1-.96*clamp((k-.64)/.36,0,1);o.position.y=h*(1-o.scale.y)/2;
  }
  present(a){
    const r=this.r, at=this.mount.getWorldPosition(V());
    r.thing(at,.262,'turn the page',()=>{
      if(this.busy)return;this.busy=true;
      r.play(async b=>{
        const n=this.index===1?12:this.index-1;
        this.draw(1,n);this.sheets[1].visible=true;
        G.snd.play('paper',{at,gain:.47,rate:.97+Math.random()*.24});
        await tween(b,.38,k=>this.bend(k),k=>k);
        this.index=n;this.bend(0);this.draw();this.sheets[1].visible=false;
        G.snd.play('flap',{at,gain:.24,rate:1.36});
        this.busy=false;
      });
    },{reach:1.6,on:()=>this.mo>=1&&!r.opened});
    return this.correct(a,at);
  }
  async correct(a,at){
    await a.wait(.32);G.snd.play('pen',{at,gain:.46,rate:1.14});
    let last=-1;
    await tween(a,1.56,k=>{
      this.cross=Math.min(1,k*3);this.mo=clamp((k-.36)/.64,0,1);
      if(Math.floor(k*32)!==last){last=Math.floor(k*32);this.draw()}
    },k=>k);
    this.mo=1;this.draw();
    G.snd.play('click',{at,gain:.37,rate:.82});
  }
}
