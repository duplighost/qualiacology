// The bit of the bridge on holiday, here and at the water's edge.
import * as T from 'three';
import { surface } from '../mats.js';

const V=(...p)=>new T.Vector3(...p), TAU=2*Math.PI;
const sky=[.018,.44,.55], ivory=[1,.84,.57], edge=[.011,.096,.16], gold=[.92,.56,.114];

function panels(){
  const verts=[], colors=[], indices=[];
  const put=(p,c,f=1)=>{
    verts.push(...p);
    for(const a of c)colors.push(a*f);
  };
  const face=(p,q,r,s)=>indices.push(p,q,r,r,s,p);
  for(let i=0;i<10;i++) {
    const paint=i%2===0?sky:ivory, start=verts.length/3;
    for(let j=0;j<=12;j++) {
      const t=j/12, a=TAU*(i+t)/10, k=Math.sin(Math.PI*t);
      for(const [u,lip,drop] of [[.004,0,0],[.17,0,0],[.39,0,0],[.62,0,0],[.85,0,0],[.90,1,0],[.916,1,0],[1,0,0],[1,0,.011+.062*k],[1,2,.022+.062*k]]) {
        const r=.60*u*(1-.038*k*k*u)-.08*drop;
        const y=-.26*u*u-.022*u+.018*k*u*(1.42-u)-drop;
        put([r*Math.sin(a),y,r*Math.cos(a)],lip===1?gold:lip===2?edge:paint,(.85+.15*k)*(drop ? .83 : 1));
      }
      if(j)for(let b=0;b<9;b++){const p=start+(j-1)*10+b;face(p,p+1,p+11,p+10);}
    }
    // Stitched rib and the little brass tip under each seam.
    const a=i*TAU/10;
    for(let j=0;j<8;j++){
      const n=verts.length/3;
      for(let b=0;b<4;b++){
        const u=(j+(b===1||b===2?1:0))/8,r=.605*u,t=b<2?.008:-.008;
        put([r*Math.sin(a)+t*Math.cos(a),-.262*u*u-.024*u-.007,r*Math.cos(a)-t*Math.sin(a)],j===7?gold:edge);
      }
      face(n,n+1,n+2,n+3);
    }
  }
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals(); return g;
}

export class Parasol extends T.Group {
  constructor(room) {
    super();
    const mat=o=>room.dmat ? room.dmat(o):surface(room.light,o);
    const rod=mat({tint:[.45,.181,.044],metal:.33,rough:.33}), brass=mat({tint:gold,metal:.78,rough:.34});
    const body=(geo,m,y=0)=>{
      const p=new T.Mesh(geo,m);p.position.y=y;this.add(p);return p;
    };
    body(new T.CylinderGeometry(.011,.015,.78,10),rod,.30);
    body(new T.CylinderGeometry(.024,.022,.165,12),brass);
    const path=new T.CatmullRomCurve3([V(0,-.077,0),V(.002,-.13,0),V(.039,-.166,0),V(.083,-.147,0),V(.091,-.102,0)]);
    body(new T.TubeGeometry(path,15,.016,8,false),rod);
    body(new T.SphereGeometry(.021,9,6),brass,-.103).position.x=.091;
    this.crown=body(panels(),mat({vcol:true,two:true,rough:.84}),.65);
    body(new T.CylinderGeometry(.016,.038,.072,10),brass,.672);
    this.visible=false;
    room.scene.add(this);
  }
  spread(k){
    this.crown.scale.set(.08+.92*k,1.72-.72*k,.08+.92*k);
  }
}
