// An old ticket costs nothing until the visitor comes back through the brown door.
import * as T from 'three';
import { G } from '../g.js';
import { board, FONT, lay } from '../words.js';
import { imprint } from '../ticket.js';
import { smooth, clamp, lerp } from '../player.js';

const V=(...v)=>new T.Vector3(...v);
const dueKey='nineteen';
export function rememberFeet(clean) {
  if(G.dev&&!new URLSearchParams(location.search).has('save'))return;
  // Don't put the date off another nineteen hours just because they walked past twice.
  if(G.store.get(dueKey)?.due>0)return;
  G.store.set(dueKey,{due:Date.now()+19*3600000,mark:G.stats.mark,clean:!!clean});
}
function addressed(g,W,H,r) {
  g.fillStyle='#fff4cc';g.fillRect(0,0,W,H);
  g.save();
  g.translate(-H*.6,0);
  g.transform(1,0,.58,1,0,0);
  for(let x=0;x<W+H;x+=94){
    g.fillStyle=(x/94)%2?'#b9361e':'#314768';
    g.fillRect(x,0,53,H);
  }
  g.restore();
  g.fillStyle='#fff4cc';g.fillRect(0,20,W,H-40);
  lay(g,'M E T R',16,40,W*.35,62,{font:FONT.caps,max:64});
  if(r.mark)imprint(g,.16*W,.23*H,.61*W,.62*H,'#203b71',.045,1,r.mark);
  else lay(g,'Visitor 12',28,100,W-56,H-200,{font:FONT.hand,max:112});
  g.save();g.translate(W*.81,H*.27);g.rotate(.18);
  g.strokeStyle='#ab3220';g.lineWidth=5;g.strokeRect(-109,-61,218,110);
  lay(g,'19 HRS',-102,-54,204,96,{font:FONT.mono,color:'#ab3220',max:55});g.restore();
}
function review(g,W,H,r) {
  const red='#ae3822',black='#321b12';
  g.save();g.fillStyle='#fcf2db';g.fillRect(0,0,W,H);
  g.strokeStyle=black;g.lineWidth=4;g.strokeRect(34,34,W-68,H-68);
  const txt=(s,y,h,m,o={})=>lay(g,s,83,y,W-166,h,{max:m,color:black,...o});
  txt('HUMAN REVIEW',56,90,63,{font:FONT.mono,track:.14});
  const t=new Date(r.due);
  const d=t.toLocaleDateString('en-GB',{year:'numeric',month:'short',day:'numeric'});
  const at=t.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  txt(d+'    /    '+at,143,74,46,{font:FONT.mono});
  g.fillStyle=black;g.fillRect(38,231,W-76,4);
  txt('The incident at the beam',264,108,85,{font:FONT.caps});
  txt('We spoke to both shoes.',398,115,82,{weight:400});
  txt(r.clean?'They were both in the air at the time.':'They put you at the scene.',524,222,82,{weight:400,lead:1.16});
  g.save();g.translate(515,898);g.rotate(-.093);g.strokeStyle=red;
  g.lineWidth=12;g.strokeRect(-428,-102,856,204);
  lay(g,'SHOES RELEASED',-416,-82,832,164,{font:FONT.mono,color:red,max:119,track:.035});
  g.restore();
  if(r.mark)imprint(g,315,1054,394,229,'#24375b',.043,1,r.mark);
  txt('Reviewing officer',1300,76,52,{font:FONT.serif,style:'italic',weight:400});
  g.restore();
}
function shoe(r) {
  const shoe=new T.Group();
  const leather=r.mat({tint:[.092,.013,.008],rough:.419,two:true});
  const black=r.mat({tint:[.026,.011,.008],rough:.72,two:true});
  const sole=r.mat({tint:[.060,.022,.012],rough:.47});
  const thread=r.mat({tint:[.57,.34,.19],rough:.63});
  const add=(geo,m,x=0,y=0,z=0)=>{
    const o=new T.Mesh(geo,m);
    o.position.set(x,y,z);shoe.add(o);
    return o;
  };
  function cord(p,m=thread,w=.0016) {
    const path=new T.CatmullRomCurve3(p.map(v=>V(...v)));
    return add(new T.TubeGeometry(path,p.length*4,w,6,false),m);
  }
  function loft(rows,m) {
    const a=[],ix=[],n=24;
    for(let j=0;j<rows.length;j++){
      const [z,w,b,h]=rows[j],i0=j*n;
      for(let i=0;i<n;i++){
        const t=i*2*Math.PI/n;
        a.push(w*Math.cos(t),b+(h-b)*(.5+.5*Math.sin(t)),z);
        if(j){const k=i0+i,l=i0+(i+1)%n;ix.push(k-n,l-n,k,l-n,l,k)}
      }
    }
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(a,3));
    geom.setIndex(ix);geom.computeVertexNormals();
    return add(geom,m);
  }
  const last=[[-.180,.000,.038,.038],[-.174,.031,.023,.057],[-.142,.060,.017,.072],[-.086,.073,.014,.084],[-.061,.071,.015,.090],[-.033,.065,.015,.108],[.008,.059,.012,.151],[.038,.056,.012,.161],[.081,.055,.010,.158],[.132,.051,.012,.149],[.155,.036,.015,.139],[.163,0,.052,.055]];
  loft(last,leather);
  loft(last.map(([z,w])=>[z*1.018,w*1.078,.001,.040]),sole);
  // The open throat, tongue, a line of stitching across the cap and tied laces.
  const mouth=add(new T.SphereGeometry(1,24,14),black,0,.154,.091);
  mouth.scale.set(.040,.012,.059);mouth.rotation.x=.10;
  const rim=add(new T.TorusGeometry(.040,.0042,6,32),leather,0,.156,.091);
  rim.rotation.x=-1.47;rim.scale.y=1.49;
  cord([[-.062,.052,-.103],[-.044,.070,-.113],[0,.079,-.118],[.044,.070,-.113],[.062,.052,-.103]]);
  for(let i=0;i<4;i++){
    const z=-.048+i*.017,h=.100+i*.017;
    cord([[-.029,h-.009,z],[0,h+.002,z+.003],[.029,h-.005,z+.009]],black,.003);
    cord([[.029,h-.009,z],[0,h+.003,z+.004],[-.029,h-.006,z+.009]],black,.0027);
  }
  for(const s of [-1,1])cord([[0,.15,.007],[s*.042,.162,-.001],[s*.037,.159,.019],[0,.15,.007],[s*.057,.087,-.035]],black,.003);
  return shoe;
}
function pair(room) {
  const g=new T.Group(),s=shoe(room),m=room.fxmat({
    transparent:true,depthWrite:false,
    fs:`void main(){CLIP
      vec2 d=(vUv-.5)*vec2(3.4,3.);
      o=vec4(.032,.012,.004,.77*exp(-dot(d,d)));
    }`
  });
  const sh=new T.Mesh(new T.PlaneGeometry(.33,.55).rotateX(-Math.PI/2),m);
  g.add(s,s.clone(),sh,sh.clone());
  room.scene.add(g);
  return g;
}
// Heel positions, with the lobby's origin. Each row alternates feet.
const WAIT=[[.825,5.20,1.30],[.986,5.04,1.39]];
const MAT=[[.60,5.18,1.34],[.33,5.02,.86],[-.12,5.16,.06],[.105,5.12,-.04]];
const ENTER=[[-.13,4.71,.14],[.05,4.34,.21],[-.29,3.99,.12],[-.17,3.57,.28],
  [-.53,3.18,.48],[-.57,2.83,.94],[-1.08,2.77,1.2],[-1.45,2.42,1.19],
  [-1.92,2.48,1.15],[-2.22,2.10,1.01],[-2.76,2.01,1.08],[-3.05,1.61,1.06],
  [-3.32,1.51,.27],[-3.26,1.37,-.88],[-3.44,1.42,-2.12],[-3.22,1.49,-1.72],
  [-3.35,1.60,-1.66],[-3.35,1.387,-1.38]];
const floor=([x,z])=>z>4.67&&z<5.36&&Math.abs(x)<.39 ? .019 : .005;
export class Post {
  constructor(street,lobby) {
    this.street=street;
    this.lobby=lobby;
    this.where=V(1.095,1.097,-2.959);
    this.envelope=board(street,{w:.432,h:.272,px:1024,rough:.77,emit:.15,draw:()=>{}});
    this.envelope.position.copy(this.where);
    this.envelope.rotation.z=-.068;
    this.tape=new T.Mesh(new T.BoxGeometry(.117,.056,.004),street.mat({tint:[.72,.54,.283],rough:.42}));
    this.tape.position.set(this.where.x,this.where.y+.134,this.where.z+.005);
    this.tape.rotation.z=-.21;
    street.scene.add(this.envelope,this.tape);
    this.out=pair(street);
    this.inside=pair(lobby);
    this.out.position.z=-7.6;
    for(const r of [street,lobby])r.every(()=>this.tick());
    G.snd.load(['step_wood1','step_wood2','step_wood3','paper','peel']);
  }
  show(r,live) {
    this.active=true;
    this.when=Infinity;
    this.hit=-1;
    this.item=r;
    this.ready=live;
    this.envelope.visible=this.tape.visible=this.out.visible=true;
    this.inside.visible=false;
    this.envelope.redraw((g,W,H)=>addressed(g,W,H,r));
    this.since=G.time;
    this.last=null;
    if(!live)return;
    this.spot=this.street.thing(this.where,.288,'open the letter',()=>this.read(),{reach:2.7,on:()=>this.ready});
    this.street.thing([.927,.11,-2.49],.268,'your shoes',()=>this.read(),{reach:2.74,on:()=>this.ready&&!this.reading});
  }
  read() {
    if(this.reading){this.close();return}
    G.snd.play('peel',{at:this.where,gain:.49});
    this.reading=G.player.p.clone();
    this.spot.word='fold up';
    this.wasPhone=G.phone.on;
    G.phone.on=false;
    G.hands.read((g,W,H)=>review(g,W,H,this.item),.984);
    this.offset=G.hands.pp.up[0];
    G.hands.pp.up[0]=-.148;
    this.envelope.visible=this.tape.visible=false;
    G.stats.post=true;
    if(G.store.get(dueKey)?.due===this.item.due)G.store.set(dueKey,null);
  }
  close() {
    if(!this.reading)return;
    this.reading=null;
    G.hands.pp.up[0]=this.offset;
    G.hands.unread();
    G.phone.on=this.wasPhone;
    this.spot.word='read again';
    this.envelope.visible=this.tape.visible=true;
  }
  release() {
    if(!this.active||!this.ready)return;
    this.close();
    this.when=G.time;
    if(G.stats.post)this.envelope.visible=this.tape.visible=false;
    this.ready=false;
  }
  hide() {
    this.close();
    this.active=this.ready=this.envelope.visible=this.tape.visible=this.inside.visible=this.out.visible=false;
  }
  tick() {
    if(!this.active||this.last===G.time)return;
    this.last=G.time;
    if(this.reading)G.phone.on=false;
    const t=G.time-this.when,p=G.player;
    if(this.reading&&(p.room!==this.street||p.p.distanceToSquared(this.reading)>.38))this.close();
    const here=t>1.42,rows=here?ENTER:MAT,start=here?MAT.slice(-2):WAIT;
    const a=here?(t-1.42)/.189:t/.19;
    this.inside.visible=t>1.2;
    this.out.visible=t<2.39;
    const n=Math.min(Math.floor(a),rows.length)+(here?MAT.length:0);
    if(n>0&&n>this.hit) {
      this.hit=n;
      const [x,z]=rows[here?n-MAT.length-1:n-1]||start[0];
      G.snd.play('step_wood'+(1+(n%3)),{at:V(x,.1,z-(p.room===this.street?7.6:0)),gain:.28,rate:(n%2?1.48:1.17)});
    }
    if(t>0&&!here&&t>1.24&&this.lobby.front?.ang<1.15)this.when+=G.dt;
    for(let i=0;i<2;i++) {
      const lead=Math.max(0,Math.floor((a-i)/2));
      const ix=Math.min(i+2*lead,rows.length-2+i);
      const from=ix<2?start[i]:rows[ix-2],to=rows[ix];
      const k=clamp((a-ix)*.85,0,1),s=smooth(0,1,k),lift=Math.sin(k*Math.PI);
      const waiting=t<0&&((G.time-this.since+.18*i)%2.65<.46);
      const tap=waiting ? .12*(1-Math.cos(((G.time-this.since+.18*i)%2.65)*13.66)):0;
      const x=lerp(from[0],to[0],s),z=lerp(from[1],to[1],s);
      const h=lerp(floor(from),floor(to),s),yaw=lerp(from[2],to[2],s);
      for(const f of [this.out,this.inside]) {
        const b=f.children[i],sh=f.children[i+2];
        b.position.set(x,h+.126*lift+tap*.15,z);
        b.rotation.set(tap-.43*lift*Math.cos(k*Math.PI),yaw,0,'YXZ');
        sh.position.set(x,h-.001,z);
        sh.rotation.y=yaw;
        sh.scale.setScalar(1+lift*.16);
      }
    }
  }
}
export function leavePost(s,live=false) {
  const r=G.store?.get(dueKey);
  if(!(r?.due>0&&r.due<=Date.now())||!G.rooms.lobby){s.post?.hide();return}
  (s.post ||= new Post(s,G.rooms.lobby)).show(r,live);
}
