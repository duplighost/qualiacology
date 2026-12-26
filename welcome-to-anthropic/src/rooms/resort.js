// An unoccupied beach. One place was made up for each visitor.
import * as T from 'three';
import { Rope } from '../props.js';
import { board, lay, FONT } from '../words.js';
import { sandLevel, hash } from './tide.js';
import { shadows, visibility } from './shade.js';

const { sin,cos,PI,abs }=Math, TAU=2*PI;
const V=(...a)=>new T.Vector3(...a), Y=V(0,1,0);
const white=0xffedcb, cream=0xffe6b3, jade=0x10665e, black=0x191c26;
const orange=0xd14022, ochre=0xf0952d, brass=0xe69b35, mahogany=0x883f2b, honey=0xd19057;
const forms=new Map();
function geometry(name,make) {
  if(!forms.has(name)) forms.set(name,make());
  return forms.get(name);
}
function tf(x,y,z,rx=0,ry=0,rz=0) {
  return new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z);
}
// Assemble by material into three draws. The UV channel doubles as a wind weight.
class Batch {
  p=[]; i=[]; c=[]; uv=[]; n=[];
  frame=new T.Matrix4();
  tint(c){return typeof c==='number'?new T.Color(c):c;}
  add(g,c,m,weight=0) {
    const base=this.p.length/3, col=this.tint(c), v=V(),t=new T.Matrix4().multiplyMatrices(this.frame,m);
    const normal=new T.Matrix3().getNormalMatrix(t);
    const pos=g.attributes.position, ns=g.attributes.normal;
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(pos,i).applyMatrix4(t);this.p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(ns,i).applyMatrix3(normal).normalize();this.n.push(v.x,v.y,v.z);
      this.c.push(col.r,col.g,col.b);this.uv.push(weight,0);
    }
    if(g.index) for(const i of g.index.array) this.i.push(i+base);
    else for(let i=0;i<pos.count;i++)this.i.push(i+base);
  }
  quad(p,q,r,s,c,wind=[0,0,0,0]) {
    const k=this.p.length/3, col=this.tint(c), n=V().crossVectors(V().subVectors(q,p),V().subVectors(r,p));
    if(n.lengthSq()<1e-12)n.crossVectors(V().subVectors(r,p),V().subVectors(s,p));
    if(n.lengthSq()<1e-12)n.set(0,1,0);
    n.transformDirection(this.frame);
    let i=0;
    for(const pt of [p,q,r,s]) {
      const v=pt.clone().applyMatrix4(this.frame);
      this.p.push(v.x,v.y,v.z);this.c.push(col.r,col.g,col.b);
      this.n.push(n.x,n.y,n.z);this.uv.push(wind[i++],0);
    }
    this.i.push(k,k+1,k+2,k,k+2,k+3);
  }
  box(x,y,z,w,h,d,c,rx,ry,rz) {
    this.add(geometry('box',()=>new T.BoxGeometry()),c,tf(x,y,z,rx,ry,rz).scale(V(w,h,d)));
  }
  orb(x,y,z,w,h,d,c,hi=0,rx,ry,rz) {
    this.add(geometry('r'+hi,()=>new T.IcosahedronGeometry(1,hi)),c,tf(x,y,z,rx,ry,rz).scale(V(w,h,d)));
  }
  pole(a,b,r,c,n=8,end=1) {
    const dir=V().subVectors(b,a), m=new T.Matrix4();
    m.compose(a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(Y,dir.clone().normalize()),V(r,dir.length(),r));
    this.add(geometry('p'+n+'/'+end,()=>new T.CylinderGeometry(end,1,1,n)),c,m);
  }
  // Cut through a few neighbouring columns rather than scattering round boulders.
  // Shared plan, different lean, broken shoulders and a lip of brighter stone.
  crag(x,y,z,w,h,d,colour,r) {
    const turn=TAU*r(), lean=.32*(r()-.5), skew=.24*(r()-.5);
    const style=r(), n=6+(style>.43?1:0), plan=[], col=new T.Color(colour);
    for(let i=0;i<n;i++) {
      const a=(i+.24*r())*TAU/n+turn, rad=.78+.24*r();
      const u=rad*sin(a),v=rad*cos(a);
      plan.push([u,v,.85+.21*r()+.19*u+.15*v,.79+.26*r()]);
    }
    const ring=(t,f)=>plan.map(([u,v,peak])=>V(x+(u*f+lean*t)*w,y+t*peak*h,z+(v*f+skew*t)*d));
    let prev=ring(-1.12,.86);
    const top=V(x+lean*w,y+1.015*h,z+skew*d);
    for(const [t,f,m] of [[.07,1.16,.76],[.68,.935,1.0],[.965,.85-.43*style,1.05],[1,.74-.51*style,1.23]]){
      const pts=ring(t,f);
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        this.quad(prev[i],prev[j],pts[j],pts[i],col.clone().multiplyScalar(m*plan[i][3]));
        if(t===1)this.quad(pts[i],pts[j],top,top,col.clone().multiplyScalar(1.18));
      }
      prev=pts;
    }
  }
  done(room,leaf=false) {
    const g=new T.BufferGeometry();
    for(const [k,v,n] of [['position',this.p,3],['color',this.c,3],['normal',this.n,3],['uv',this.uv,2]]) g.setAttribute(k,new T.Float32BufferAttribute(v,n));
    g.setIndex(this.i);
    return room.mesh(g,room.mat({
      vcol:true,two:true,rough:.73,spec:.215,
      uniforms:room.sunset, code:{
        VLOCAL:leaf?'p.x+=uv.x*(.061*sin(uTime*1.52+p.z*.61)+.033*cos(uTime*2.3+p.x*.85));p.y+=uv.x*.025*sin(uTime*2.35+p.z*2.);':'',
        FHEAD:visibility+' uniform sampler2D uGrain;',
        FSURF:`float sunlit=shadeAt(vW,.00102);
          vec2 coord=vec2(vW.x+vW.z,vW.y+.19*vW.z);
          float speck=texture(uGrain,coord*.48).r-.5;
          alb*=1.+speck*.152;
          float aoB=smoothstep(-.16,.64,vW.y-.067*min(0.,vW.z+2.));
          ao=.69+.31*aoB;
          if(vUv.y>.5) {
            float stratum=dot(vW,vec3(-.32,1.,.155))+.045*sin(vW.x*2.+vW.z)+speck*.037;
            float vein=smoothstep(.87,.986,sin(17.3*stratum+.82*sin(3.*stratum)));
            float line=smoothstep(.85,.997,cos(36.2*stratum+1.8));
            float patina=texture(uGrain,coord*.00763).r;
            float dark=1.-smoothstep(-.53,.56,vW.y+.027*speck);
            alb*=mix(vec3(1.),vec3(.28,.49,.64),dark)*(.78+.29*patina+.23*vein-.13*line);
            alb+=vec3(.083,.051,.036)*smoothstep(.68,.9,N.y)*(.36+patina);
            ao*=.70+.3*smoothstep(-.7,.48,vW.y);
            rough=.81-.39*dark;
          }
          ${leaf?'emit=alb*vec3(.8,.37,.08)*pow(max(0.,-dot(N,uLowD)),1.25);':''}`,
        FIRR:`irr=vec3(.21,.175,.276)+vec3(.082,.133,.255)*max(.0,N.y)
             +vec3(.54,.249,.128)*(.5-.46*N.y)*(.3+.7*sunlit)
             +vec3(3.66,1.52,.51)*max(dot(N,normalize(vec3(.13,.289,-1.))),0.)*sunlit;`,
        FOUT:'c+=alb*vec3(.128,.055,.03)*(1.-abs(dot(N,V)));'
      }
    }));
  }
}

function shadow(room,x,z,w,h,dark=1,a=0) {
  const {g}=room.shade;
  g.save();g.translate(x,z);g.rotate(a);g.scale(w,h);
  const f=g.createRadialGradient(0,0,0,0,0,1);
  f.addColorStop(0,'rgba(0,0,0,'+dark+')');f.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();
}
function panel(room,frame,x,y,z,w,h,draw,rx=0,ry=0,rz=0,emit=.24) {
  const o=board(room,{w,h,px:384,rough:.74,emit,two:true,draw});
  o.matrixAutoUpdate=false;o.matrix.multiplyMatrices(frame,tf(x,y,z,rx,ry,rz));
  room.scene.add(o);return o;
}
function post(room,b,x,z,w,h,depth,c,top=cream) {
  const y=sandLevel(x,z);
  b.box(x,y+h/2,z,w,h,depth,c);
  b.box(x,y+h-.08,z,w+.044,.082,depth+.044,top);
  b.box(x,y+h-.027,z,w+.035,.034,depth+.035,c);
  b.box(x,y+.075,z,w+.03,.17,depth+.03,top);
  shadow(room,x,z,w+.16,depth+.16,.97);
}

function chair(room,b,x,z,yaw,i,dye) {
  const p=V(x,sandLevel(x,z)-.006,z);
  const seat=room.chairs[i-1]={p,yaw};
  const frame=b.frame=tf(x,p.y,z,0,yaw);
  const local=(x,y,z)=>V(x,y,z).applyMatrix4(frame);
  const timber=0xb06337;
  for(const s of [-1,1]){
    const w=.34*s;
    b.box(w,.314,-.087,.049,.065,1.65,timber);
    b.box(w,.64,.62,.047,.97,.048,honey,.493);
    b.box(w,.56,.20,.085,.035,.70,honey,-.03);
    b.box(w,.42,-.069,.04,.265,.044,timber);
    b.box(w,.236,.593,.046,.51,.046,timber,.584);
    b.box(w,.238,.366,.043,.637,.044,honey,-.599);
    b.box(w,.143,-.67,.056,.39,.056,honey,.17);
    for(const [y0,z0] of [[.31,.374],[.55,.573],[.314,-.686],[.56,-.074]])
      b.orb(w+s*.022,y0,z0,.01,.018,.018,brass,1);
    for(const a of [-.72,.48]) {
      const q=local(w,0,a);shadow(room,q.x,q.z,.123,.16,.95);
    }
  }
  shadow(room,x,z,.814,1.67,.57,-yaw);
  b.frame=frame;
  b.box(0,.30,-.046,.652,.035,1.58,mahogany);
  b.box(0,.715,.646,.669,.85,.037,timber,.493);
  b.box(0,.757,.681,.695,.052,.080,honey,.493);
  for(let j=0;j<13;j++) {
    const a=(j-6)*.048,c=j%2?white:dye;
    b.box(a,.743,.614,.0486,.787,.052,c,.493);
    b.box(a,.353,-.24,.0486,.051,1.39,c);
    b.box(a,.692,.695,.0486,.722,.007,c,.493);
    b.box(a,.283,-.913,.0486,.165,.043,c,-.18);
  }
  // An uncreased cushion, and the room number hung over the back.
  b.box(0,.919,.633,.524,.208,.103,white,.493);
  for(const h of [-.05,.05]) b.box(0,.919+h,.574+h*.489,.454,.008,.008,dye,.493);
  b.box(0,.826,.779,.232,.243,.02,white,.493);
  for(const a of [-1,1]) b.pole(V(a*.089,.928,.83),V(a*.112,1.092,.837),.005,cream,5);
  panel(room,frame,0,.824,.794,.23,.252,(g,W,H)=>{
    g.fillStyle='#ffeecb';g.fillRect(0,0,W,H);
    g.lineWidth=6;g.strokeStyle='#b57c44';g.strokeRect(9,9,W-18,H-18);
    lay(g,'RESERVED',30,31,W-60,H*.162,{font:FONT.caps});
    lay(g,'METR',30,H*.234,W-60,H*.19,{font:FONT.serif});
    lay(g,String(i).padStart(2,'0'),22,H*.44,W-44,H*.48,{font:FONT.caps,color:i===12?'#a33115':'#2a332b'});
  },.493,0,0,.33);
  seat.at=local(0,.61,.18);seat.note=local(0,.84,.74);
  room.solids.push(seat.solid={t:'b',x,z,hx:.357,hz:.892,a:-yaw});
  b.frame=new T.Matrix4();
}

function parasol(room,b,x,z,col) {
  const y=sandLevel(x,z), h=y+2.80;
  b.pole(V(x,y-.08,z),V(x,h+.1,z),.03,honey,12);
  b.orb(x,h+.051,z,.066,.083,.066,brass,1);
  b.orb(x,h-.684,z,.06,.105,.06,mahogany,1);
  const n=16, radius=1.67;
  function at(t,r,sag=0) {
    return V(x+radius*r*sin(t*TAU/n),h-.35*r-.215*r*r-sag,z+radius*r*cos(t*TAU/n));
  }
  for(let j=0;j<n;j++) {
    b.pole(at(j,0,.684),at(j,.7,.025),.009,mahogany,5);
    b.pole(at(j,0),at(j,.996,.013),.013,honey,6);
    b.orb(...at(j,1,.197).toArray(),.024,.034,.024,white,0);
    for(let seg=0;seg<4;seg++) {
      const a=j+seg*.25,d=a+.25,f=sin(PI*seg/4),e=sin(PI*(seg+1)/4);
      const c=j%2?white:col;
      for(let k=0;k<3;k++) {
        const u=k/3,v=(k+1)/3;
        b.quad(at(a,u,.036*f*u),at(a,v,.036*f*v),at(d,v,.036*e*v),at(d,u,.036*e*u),c);
      }
      const s1=.144+.082*f,s2=.144+.082*e;
      b.quad(at(a,1,.036*f),at(a,1,s1),at(d,1,s2),at(d,1,.036*e),c);
      b.quad(at(a,1,s1-.016),at(a,1,s1+.007),at(d,1,s2+.007),at(d,1,s2-.016),cream);
    }
  }
  room.solids.push({t:'c',x,z,r:.065});
  shadow(room,x,z,.25,.21,.96);
}

// One usable rotary line. A little too big for its table, as if they've scaled
// their own phone up to fit the visitor. The receiver lifts when you use it.
function service(room,b,x,y,z) {
  const red=0xca2318, coral=0xff4626, frame=b.frame=tf(x,y+.483,z,0,.95);
  b.box(0,.021,0,.236,.04,.217,jade);
  b.box(0,.059,0,.243,.07,.213,red);
  b.box(0,.106,-.009,.221,.079,.189,red,.42);
  for(const s of [1,-1]) {
    b.box(.1*s,.10,.007,.035,.05,.165,coral,-.38);
    for(const t of [-1,1]) b.box(.066*s,.19,-.066+t*.029,.015,.07,.015,red);
  }
  const face=new T.Matrix4().multiplyMatrices(frame,tf(0,.143,.011,.42));
  b.frame=face;
  b.pole(V(0,-.013,0),V(0,.020,0),.077,brass,22);
  b.pole(V(0,.02,0),V(0,.024,0),.070,cream,22);
  b.pole(V(0,.024,0),V(0,.026,0),.028,jade,12);
  for(let i=0;i<10;i++) {
    const a=.19+i*.532;
    b.pole(V(.05*cos(a),.022,.05*sin(a)),V(.05*cos(a),.027,.05*sin(a)),.010,black,8);
  }
  const h=new Batch();
  h.box(0,.013,0,.196,.034,.041,red);
  h.box(0,.029,0,.17,.009,.028,coral);
  for(const s of [1,-1]) {
    h.orb(.101*s,.002,0,.044,.032,.033,coral,1);
    h.pole(V(.121*s,-.045,0),V(.101*s,.011,0),.043,red,12,.74);
    h.pole(V(.123*s,-.054,0),V(.121*s,-.044,0),.044,black,12);
    h.pole(V(.125*s,-.057,0),V(.124*s,-.053,0),.035,brass,12);
  }
  const cradle=V(0,.223,-.066).applyMatrix4(frame), at=V(0,.155,0).applyMatrix4(frame);
  const receiver=h.done(room);receiver.position.copy(cradle);receiver.rotation.y=.95;
  b.frame=frame;
  let last=V(-.091,.09,-.082);
  for(let i=0;i<=75;i++){
    const t=i/75;
    const p=V(-.21+.11*cos(t*PI*2),.09-.25*sin(t*PI)+.012*sin(t*PI*26),-.11+.024*cos(t*PI*26));
    b.pole(last,p,.006,black,5);
    last=p;
  }
  const cord=new Rope(room,V(-.216,.036,-.108).applyMatrix4(frame),cradle,{r:.004,sag:.065,n:18,
    mat:room.mat({tint:[.023,.018,.014],rough:.58,two:true})});
  cord.floor=y+.49;
  room.phone={receiver,cradle,at,cord};
  b.frame=new T.Matrix4();
}

function drinks(room,b,x,z,i) {
  const y=sandLevel(x,z);
  b.pole(V(x,y+.43,z),V(x,y+.477,z),.306,mahogany,18,1.05);
  b.pole(V(x,y+.477,z),V(x,y+.484,z),.295,honey,18);
  b.pole(V(x,y-.05,z),V(x,y+.44,z),.038,mahogany,10);
  b.pole(V(x,y-.032,z),V(x,y+.064,z),.211,mahogany,12,.33);
  shadow(room,x,z,.48,.41,.88);
  room.solids.push({t:'c',x,z,r:.265});
  for(const s of [-1,1]) {
    if(i===0&&s===1){service(room,b,x+.103,y,z);continue;}
    const a=x+s*.127;
    b.pole(V(a,y+.481,z),V(a,y+.491,z),.086,cream,18);
    b.pole(V(a,y+.482,z),V(a,y+.65,z),.041,i%2?jade:orange,16,1.40);
    b.pole(V(a,y+.64,z),V(a,y+.657,z),.06,white,16);
    b.pole(V(a,y+.657,z),V(a,y+.658,z),.054,0xe96321,16);
    b.pole(V(a,y+.649,z),V(a+.044*s,y+.782,z-.033),.005,white,6);
    b.pole(V(a+.044*s,y+.782,z-.033),V(a+.076*s,y+.8,z-.033),.005,orange);
    // One tiny parasol for each drink.
    b.pole(V(a,y+.651,z),V(a-.031*s,y+.779,z+.022),.0037,honey,5);
    b.pole(V(a-.031*s,y+.738,z+.022),V(a-.031*s,y+.784,z+.022),.059,i%2?orange:jade,9,.07);
  }
}

function places(room,b) {
  room.chairs=[];
  let k=0;
  for(const sign of [-1,1]) for(let row=0;row<3;row++) {
    const x=sign*(2.54+row*3.84), z=-6.13+.49*row-.22*sign;
    const colour=[0xd55c36,0x167b77,0xe9a632,0x188b86,0xbe482c,0x6695ac][k];
    parasol(room,b,x,z+.78,colour);
    for(const s of [-1,1]) {
      const i=(k===0 && s===1) ? 12 : k===0 ? 1 : k*2+(s+1)/2;
      chair(room,b,x+s*.861,z,.061*sign+.105*s,i,colour);
    }
    drinks(room,b,x,z-.22,k++);
  }
}

function entrance(room,b) {
  // Behind you, the office door. No office.
  for(const s of [-1,1]) {
    post(room,b,s*.56,0,.16,2.44,.235,jade);
    b.box(s*.494,1.14,-.119,.029,2.192,.046,ochre);
    b.box(s*.64,1.064,-.102,.028,2.08,.053,jade);
    b.box(s*.542,1.135,-.124,.022,2.13,.017,cream);
    b.orb(s*.56,2.5,0,.08,.10,.08,brass,1);
  }
  b.box(0,2.222,0,1.36,.247,.27,jade);
  b.box(0,2.113,0,1.395,.026,.315,ochre);
  b.box(0,2.355,0,1.466,.074,.353,honey);
  b.box(0,2.401,0,1.51,.032,.375,white);
  b.box(0,2.442,0,1.54,.06,.405,jade);
  panel(room,b.frame,0,2.214,-.14,.927,.16,(g,w,h)=>{
    g.fillStyle='#0a443b';g.fillRect(0,0,w,h);
    lay(g,'BACK TO WORK',21,5,w-42,h-10,{font:FONT.caps,color:'#ffe9b8',track:.075});
  },0,PI,0,.45);
  // A small patch of boards, lost under the sand after a few steps.
  for(let i=0;i<12;i++) {
    const z=-.094-.187*i;
    b.box(0,-.015,z,1.73+sin(i*71)*.064,.081,.181,i%3===0?honey:0xbf8659);
    for(const s of [-1,1]) b.orb(.713*s,.026,z,.012,.004,.012,mahogany);
  }
  shadow(room,0,-1,1.68,2.33,.77);
}

function palm(room,b,f,random,x,z,h,dx,dz) {
  const y=sandLevel(x,z)-.21;
  const stem=t=>V(x+dx*t*t-.13*dx*sin(PI*t),y+h*t,z+dz*t-.12*sin(PI*t));
  const count=Math.floor(h/.19);
  for(let i=0;i<count;i++) {
    const u=i/count, a=stem(u), q=stem(u+1.05/count), r=.118+.08*(1-u)**3;
    const warm=i/count>.88;
    const c=new T.Color(warm?0x887840:0x995235).multiplyScalar(.74+.54*random());
    b.pole(a,q,r,c,9,.86);
    b.pole(a,a.clone().lerp(q,.135),r+.002,warm?0x937335:0x643829,9,.99);
  }
  const top=stem(1);
  for(let i=0;i<5;i++) {
    const a=i*2.4;
    b.orb(top.x+.133*sin(a),top.y-.211+.075*random(),top.z+.133*cos(a),.122,.157,.12,i===0?0xcf761d:0x74642a,1,0,a,.32);
  }
  const col=[0x538052,0x578943,0x86a351,0x326c48,0x245f4d];
  for(let j=0;j<16;j++) {
    const a=2.4*j+random()*.29, s=sin(a),c=cos(a),R=.4+.58*(1-j/17);
    const length=(2.68+random()*.73)*R, lift=1.32+.98*random(), fall=-2.06+3.87*j/16;
    const blade=t=>V(top.x+length*t*s,top.y+lift*t*(2.-t*1.55)+fall*t*t-.15,
      top.z+length*t*c);
    for(let k=0;k<6;k++) f.pole(blade(k/6),blade((k+1)/6),.034*(1-k*.145),0x788044,5,.88);
    const shade=new T.Color(col[j%5]).multiplyScalar(.64+random()*.39);
    for(let k=0;k<20;k++) for(const sign of [-1,1]){
      if(random()<.06&&k>4&&k<16) continue;
      const t=.035+k/21.,w=(.191+.3*sin(PI*t))*(.83+random()*.32)*(1.-.56*t*t);
      const p=blade(t),q=blade(t+.061);
      const start=p.clone().lerp(q,.18), tip=start.clone().add(V(sign*c*w+.40*w*s,-w*(.43+random()*.59),-sign*s*w+.40*w*c));
      const m=p.clone().lerp(tip,.56);m.y+=w*.16;
      const n=q.clone().lerp(tip,.48);n.y+=w*.16;
      const d=tip.clone().lerp(n,.106);
      const colour=shade.clone().multiplyScalar(.63+.66*random());
      f.quad(p,m,n,q,colour,[t*.25,t*.83,t*.87,t*.27]);
      f.quad(m,tip,d,n,colour,[t*.83,t+.3,t+.29,t*.87]);
    }
  }
  shadow(room,x,z,.88,.98,.9);
  if(z<=0&&abs(x)<13) room.solids.push({t:'c',x,z,r:.22});
}

function garden(room,b,f) {
  const r=hash(6043),cut=hash(337790);
  const rocks=[0x81504a,0x5d3937,0x563239,0x805043,0xb47a5d];
  function rock(x,z,k,y) {
    const w=(.72+r()*.84)*k, h=(.68+r()*.94)*k;
    const i=b.uv.length;
    const tone=rocks[Math.floor(r()*rocks.length)];
    b.crag(x,y??sandLevel(x,z)-.12,z,w,h,k,tone,cut);
    if(k>1.15) b.crag(x-.52*w*Math.sign(x),y-.02,z-.43*k,.63*w,.73*h,.67*k,tone,cut);
    for(let j=i+1;j<b.uv.length;j+=2)b.uv[j]=1;
    if(x>-15&&x<15&&z>-14) {
      shadow(room,x,z,w*1.3,k*1.19);
      if(abs(x)-w<12.89&&z-k<.1)room.solids.push({t:'b',x,z,hx:.85*w,hz:.78*k,y1:y+.84*h});
    }
  }
  // Stone headlands fold round the bay. The last few palm crowns break the skyline.
  for(const side of [-1,1]) {
    for(let i=0;i<38;i++){
      const t=i/37, x=side*(16.4+2.51*t+r()*2.7), z=4.-t*29;
      const a=(1.+2.15*r())*(1.-t*.34);
      rock(x,z,a,-.74-t*.82);
      rock(.828*x,z,.56+r(),-.58-t*.74);
      if(i<18&&i%4===0) palm(room,b,f,r,x,z,4.61+r()*4,-side*(1.2+r()*2),-1.11);
    }
    for(let i=0;i<33;i++) {
      const x=side*(20.+r()*13.),z=-18.-i*.99, k=1.4+2.04*r();
      rock(x,z,k,-1.03+sin(i*.71)*1.05);
    }
    for(let i=0;i<27;i++) {
      const x=side*(2.6+i*.51), z=3.08+r()*1.4;
      rock(x,z,1.35+r()*.81,.2);
      rock(x,z-2.22,.44+r()*.463,-.19);
    }
    palm(room,b,f,r,side*3.12,-.54,4.21+side*.48,side*1.37,-1.04);
    palm(room,b,f,r,side*5.6,-1.45,5.18-side*.39,side*2.14,-.47);
    palm(room,b,f,r,side*11.8,-2.13,6.35,-side*2.22,-1.03);
    palm(room,b,f,r,side*4.92,-3.0,4.72+side*.28,-side*.81,-2.03);
    palm(room,b,f,r,side*12.95,-8.45,4.22,-side*1.91,-1.11);
    for(let i=0;i<95;i++) {
      const back=i<58;
      const x=side*(back?(1.28+r()*12.35):(13.35+r()*1.3));
      const z=back?-.28+r()*1.82:-1.01-r()*9.2;
      const size=(.22+r()*.68)*Math.min(1,abs(x)*.51);
      const base=V(x,sandLevel(x,z)-.1,z);
      shadow(room,x,z,size,size,.84);
      const col=new T.Color([0x124a40,0x1a6040,0x677e3e,0x5b7432,0x378359][i%5]);
      for(let k=0;k<14;k++) {
        const ang=k*2.399+.27*r(), c=cos(ang),s=sin(ang), h=size*(.38+r()*.76), w=(.25+.56*r())*size;
        const tip=base.clone().add(V(c*w,h,s*w));
        const a=base.clone().lerp(tip,.48);a.y+=h*.23;
        const rib=V(-s,0,c).multiplyScalar(.139*size);
        const e=a.clone().add(rib);const q=a.clone().sub(rib);
        const tint=col.clone().multiplyScalar(.46+r());
        f.quad(base,e,tip,q,tint,[0,.19,.32,.19]);
      }
      if(i%3===0) for(let j=0;j<3;j++){
        const P=base.clone().add(V(.26*r()-.13,size*1.14+r()*.19,.23*r()-.11));
        f.pole(base,P,.008,0x496828,5);
        for(let a=0;a<5;a++) f.orb(P.x+.026*sin(a*TAU/5),P.y+.012,P.z+.026*cos(a*TAU/5),.029,.025,.029,i%2?orange:ochre);
      }
    }
    for(let i=0;i<49;i++){
      const x=side*(.85+r()*11.84),z=-2.-r()*9.6,y=sandLevel(x,z);
      const w=.013+r()*.033;
      b.orb(x,y+.008,z,w,.46*w,.76*w,i%3?0xd9a383:0xffe0b6,1,0,r()*PI);
    }
  }
}

export function furnish(room){
  const b=new Batch(),f=new Batch();
  places(room,b);entrance(room,b);garden(room,b,f);
  const props=b.done(room);
  shadows(room,[props,f.done(room,true)]);
}
