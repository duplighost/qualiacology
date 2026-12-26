// Outgoing mail. A print made from the game's own sea, while you were looking at it.
import * as T from 'three';
import { G,seeded } from '../g.js';
import { board, canvas, FONT, texture, lay } from '../words.js';
import { imprint } from '../ticket.js';
import { ease, smooth } from '../player.js';

const W=1080, H=719, ink='#2c3862', wine='#9c3a26';
function surface(g) {
  g.fillStyle='#fff2da';g.fillRect(0,0,W,H);
  const r=seeded(224);
  for(let i=0;i<4100;i++){
    g.fillStyle=i%2?'#dfba8838':'#fdf9e868';
    g.fillRect(W*r(),H*r(),.4+1.4*r(),1.7);
  }
  const q=g.createLinearGradient(0,0,W*.1,H);
  q.addColorStop(0,'#fcfaea38');q.addColorStop(1,'#b384482a');
  g.fillStyle=q;g.fillRect(0,0,W,H);
}
function back(g) {
  surface(g);
  const note=(text,x,y,w,h,opts={})=>lay(g,text,x,y,w,h,{font:FONT.hand,align:'left',color:ink,lead:1.05,weight:400,...opts});
  g.lineWidth=3;g.strokeStyle='#ac9271';g.beginPath();
  g.moveTo(644,58);g.lineTo(644,661);
  for(const y of [409,516,623]){g.moveTo(674,y);g.lineTo(1025,y);}
  g.stroke();
  g.save();g.translate(46,53);g.rotate(-.030);
  note('Ed,',0,0,248,110,{max:95});
  note('I’m having\na lovely time.',0,134,570,152,{max:73});
  note('Send the next one.',0,302,561,98,{max:70});
  imprint(g,126,413,427,212,ink,.034);
  g.restore();
  note('Ed Caul',691,306,319,111,{max:68});
  note('METR',698,409,321,106,{max:68});
  // Tomorrow’s postmark.
  g.fillStyle='#fdf9ed';g.fillRect(878,40,159,198);
  for(let i=0;i<23;i++){
    g.fillStyle='#ebd9c0';g.fillRect(875+i*7,36,3,9);g.fillRect(875+i*7,234,3,9);
  }
  g.fillStyle='#1b645e';g.fillRect(886,47,143,184);
  g.lineWidth=5;g.strokeStyle='#edc877';g.strokeRect(895,56,125,165);
  g.fillStyle='#fff6d6';g.beginPath();g.roundRect(911,93,92,74,21);g.fill();
  g.fillStyle='#174743';
  for(const i of [941,974]) {g.beginPath();g.roundRect(i,117,9,24,4);g.fill();}
  lay(g,'1',920,171,75,48,{font:FONT.serif,color:'#fff0b6'});
  g.save();g.translate(809,154);g.rotate(-.12);g.globalAlpha=.77;g.strokeStyle='#45281d';g.lineWidth=4;
  for(const r of [105,96]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}
  for(const y of [6,-8,-21,-35]){
    g.beginPath();for(let i=0;i<22;i++)g.lineTo(102+7*i,y+Math.sin(i*.5)*8);g.stroke();
  }
  const type={font:FONT.mono,weight:600,color:'#3e281a'};
  lay(g,'OFFSITE',-73,-65,146,48,type);lay(g,'6:43 PM',-75,-10,150,43,type);
  lay(g,'TOMORROW',-61,35,122,35,type);
  g.restore();
}

function front(g,img,paint) {
  surface(g);
  if(img){
    g.save();g.filter='saturate(1.16) contrast(1.04)';g.drawImage(img,27,25,W-54,H-113);g.restore();
    g.fillStyle='rgba(204,136,91,.068)';g.fillRect(27,25,W-54,H-113);
    g.fillStyle='#5422090d';for(let i=32;i<623;i+=4)g.fillRect(28,i,W-56,1);
  } else {
    g.save();g.translate(27,25);paint(g,W-54,H-113);g.restore();
  }
  const type={font:FONT.mono,weight:600,track:.084,color:'#552f1d'};
  lay(g,'12    /    METR',32,H-76,444,52,{...type,align:'left'});
  lay(g,'6:43 PM',W-317,H-76,283,52,{...type,align:'right'});
  g.save();g.translate(492,639);g.rotate(-.094);
  g.fillStyle='#ffecc2eb';g.fillRect(-124,-51,326,110);
  g.lineWidth=7;g.strokeStyle=wine;g.strokeRect(-112,-41,302,90);
  lay(g,'SENT',-102,-38,282,84,{font:FONT.caps,color:wine,weight:700,track:.12});
  g.restore();
}

export class Outgoing {
  constructor(r,paint) {
    this.r=r;this.paint=paint;
    const pos=r.marks.cards;
    this.wall=board(r,{w:.319,h:.212,px:W,emit:.15});
    this.wall.rotation.set(0,Math.PI,-.133,'YXZ');
    this.wall.position.set(pos[0]+.017,pos[1]-.213,pos[2]-.066);
    r.scene.add(this.wall);
    const pin=new T.Mesh(new T.SphereGeometry(.014,10,7),r.mat({tint:[.68,.033,.004],rough:.26}));
    pin.position.set(.004,.089,.006);this.wall.add(pin);
    this.pivot=new T.Group();
    const [c,g]=canvas(W,H);this.bg=g;this.bt=texture(c);
    this.hand=G.hands.tool((grp,h)=>{
      grp.add(this.pivot);
      const paper=new T.PlaneGeometry(.247,.1645,16,1);
      const sheet=(map,sign)=>{
        const p=new T.Mesh(paper,h.mat({map,rough:.72,noLights:true,code:{
          VHEAD:'uniform float curl;',
          VLOCAL:`p.z+=${sign===1?'':'-'}1.0*curl*(p.x*p.x*1.25-.009);`,
          FSURF:'emit=mp.rgb*.35;'
        },uniforms:{curl:this.curl}}));
        p.rotation.y=sign<0?Math.PI:0;p.position.z=sign*.0004;
        this.pivot.add(p);
      };
      this.curl={value:0};sheet(this.wall.tex,1);sheet(this.bt,-1);
    },[.03,-.014,-.417,-5,-4,-4],[.04,-.389,-.439,-55,11,10]);
    r.every(dt=>this.tick(dt));
  }
  begin() {
    this.current=null;this.back=false;this.held=false;this.turn=0;
    this.pivot.rotation.set(0,0,0);this.wall.visible=true;this.hand.want=0;
    this.wall.redraw(g=>front(g,null,this.paint));
    back(this.bg);this.bt.needsUpdate=true;
    const src=G.stats.beachPrint;
    if(src?.startsWith?.('data:image/jpeg;base64,')&&src.length<2e5){
      const im=new Image();
      im.onload=()=>{if(this.current===im) this.wall.redraw(g=>front(g,im,this.paint));};
      this.current=im;im.src=src;
    }
    this.t=this.r.thing(this.wall.position,.541,'your postcard',()=>this.flip(),{reach:2.47});
  }
  flip() {
    if(!this.held){
      this.held=true;this.hand.want=1;this.show=0;this.turn=0;this.back=false;
      this.t.word='';this.wall.visible=false;
      G.snd.play('paper',{gain:.48,rate:1.09});
    }else{
      this.back=!this.back;this.show=10;
      G.snd.play('paper',{gain:.33,rate:1.27});
    }
  }
  put() {
    this.hand.want=0;this.held=false;this.wall.visible=true;
    if(this.t)this.t.word='your postcard';
  }
  tick(dt) {
    if(!this.held)return;
    const p=G.player;
    if(p.room!==this.r||p.eye.distanceTo(this.wall.position)>2.69||G.hands.cb.want||G.talk.open||this.r.off(...this.wall.position.toArray())>66) {
      this.put();return;
    }
    this.show+=dt;
    if(this.show>2.12&&this.show<9)this.flip();
    this.turn=ease(this.turn,this.back?1:0,7.8,dt);
    const w=smooth(.01,.997,this.turn);
    this.pivot.rotation.y=w*Math.PI;
    this.pivot.rotation.z=.124*Math.sin(w*Math.PI);
    this.curl.value=Math.sin(w*Math.PI);
  }
}
