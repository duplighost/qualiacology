// Paternosters. A promotion includes the desk. At the top you come back down.
import * as THREE from 'three';
import { G, seeded } from '../g.js';
import { ease } from '../player.js';

const V = (x,y,z)=>new THREE.Vector3(x,y,z);
const R = 1.14, low = 4, high = 194, straight = high-low, bend = Math.PI*R;
const length = 2*(straight+bend), cars = 58, gap = length/cars;
const enamel=[.034,.138,.121], edge=[.74,.41,.104], black=[.048,.024,.018], floor=[.22,.105,.055];

// The rails and the carriages each draw in one pass.
function joinParts(build) {
  const p=[], n=[], t=[], index=[];
  const piece = (geo, color) => {
    const offset=p.length/3;
    p.push(...geo.attributes.position.array); n.push(...geo.attributes.normal.array);
    for(let i=0; i<geo.attributes.position.count; i++) t.push(...color);
    for(const i of geo.index.array) index.push(offset+i);
    geo.dispose();
  };
  const box=(x,y,z,w,h,d,c)=>piece(new THREE.BoxGeometry(w,h,d).translate(x,y,z),c);
  build(piece,box);
  const g=new THREE.BufferGeometry();
  for (const [name,values] of [['position',p],['normal',n],['color',t]]) g.setAttribute(name,new THREE.Float32BufferAttribute(values,3));
  g.setIndex(index); return g;
}
const carriage = () => joinParts((part,b)=>{
  b(0,-.074,.19,1.34,.15,1.36,enamel);
  b(0,-.014,.19,1.30,.032,1.34,floor);
  b(0,-.095,.19,1.36,.022,1.38,edge);
  // Oak and brass even on the underside. Half the visitors see the bottom first.
  b(0,-.16,.19,1.17,.035,1.20,edge);
  b(0,-.176,.19,1.115,.022,1.14,black);
  for(const x of [-.36,-.18,0,.18,.36]) b(x,-.192,.19,.115,.014,.82,enamel);
  b(0,.19,-.45,1.27,.48,.046,enamel);
  b(0,.44,-.45,1.30,.021,.065,edge);
  for (const s of [-1,1]) {
    b(s*.626,.29,.19,.034,.58,1.34,enamel);
    b(s*.626,.58,.19,.04,.026,1.35,edge);
    for(const z of [-.45,.83]) {
      b(s*.626,.84,z,.036,1.74,.036,edge);
      b(s*.626,.13,z,.082,.38,.082,black);
    }
    // Thin stripes on the cornice and a pair of round guides at the rear.
    for(const y of [.12,1.47]) part(new THREE.CylinderGeometry(.10,.10,.065,12).rotateX(Math.PI/2).translate(s*.16,y,-.53),black);
  }
  b(0,1.644,.19,1.35,.11,1.34,enamel);
  b(0,1.69,.19,1.38,.035,1.37,edge);
  b(0,1.73,.19,1.25,.06,1.24,black);
  b(0,1.596,.19,1.22,.026,1.24,edge);
  b(0,1.578,.2,.96,.021,.98,[1,.95,.9]);
  for(const x of [-.32,0,.32]) b(x,1.561,.20,.019,.018,.98,edge);
  b(0,.17,.83,1.19,.32,.05,enamel);
  b(0,.33,.83,1.20,.02,.07,edge);
  for(const s of [-1,1]) b(s*.45,.17,.866,.175,.012,.018,edge);
  part(new THREE.CylinderGeometry(.111,.111,.02,14).rotateX(Math.PI/2).translate(0,.17,.863),edge);
  part(new THREE.CylinderGeometry(.087,.087,.022,14).rotateX(Math.PI/2).translate(0,.17,.866),black);
  for(let i=0;i<6;i++) part(new THREE.BoxGeometry(.135,.012,.015).rotateZ(i*Math.PI/6).translate(0,.17,.878),edge);
});

function track() {
  return joinParts((part,b)=>{
    const depth=-.62;
    for (const x of [-R,R]) {
      b(x,(high+low)/2+.78,depth,.092,straight,.10,black);
      b(x,(high+low)/2+.78,depth+.058,.026,straight,.025,edge);
    }
    for(const y of [low,high]) {
      const k=y===low?Math.PI:0;
      part(new THREE.TorusGeometry(R,.055,6,30,Math.PI).rotateZ(k).translate(0,y+.78,depth),black);
      part(new THREE.TorusGeometry(R,.016,6,30,Math.PI).rotateZ(k).translate(0,y+.78,depth+.055),edge);
    }
  });
}

// At each turn the hanger describes a semicircle. The desk stays level on its pivot.
function ride(d, m) {
  if (d<straight) { m.x=-R; m.y=low+d; }
  else if ((d-=straight)<bend) { m.x=-R*Math.cos(d/R); m.y=high+R*Math.sin(d/R); }
  else if ((d-=bend)<straight) { m.x=R; m.y=high-d; }
  else { d-=straight; m.x=R*Math.cos(d/R); m.y=low-R*Math.sin(d/R); }
}

export class Upstairs {
  constructor(room) {
    this.room=room; this.rate=1;
    // Two in the foreground of the first gallery and another pair across the void.
    this.runs=[[-.023,36,.44,1.44],[.257,36.7,-.31,1.18],[2.62,27,-.28,1.76],[3.91,31,.23,1.25]].map(([a,r,tilt,speed],i)=>{
      const yaw=a+(i>1 ? Math.PI : 0)+tilt;
      return {x:r*Math.sin(a),z:r*Math.cos(a),yaw,c:Math.cos(yaw),s:Math.sin(yaw),speed,phase:i*1.9};
    });
    const count=this.runs.length*cars, random=seeded(375), t=this;
    this.people=room.crowd(count,h=>{
      for(const run of t.runs) for(let j=0;j<cars;j++) h.add(run.x,0,run.z,run.yaw,
        ['type1','type2','type3','sitwrite','type2','sitread'][j%6],
        {alt:'sitlook',wear:j%4===0?1:0,delay:random(),scale:1.15,tint:random(),speed:1+random()*.3});
    }, {live:true,desk:true,code:room.crowdCode,defines:room.crowdDefines,uniforms:room.crowdUniforms});
    this.people.u.uLampK.value=4.8;
    const mat=room.dmat({inst:true,vcol:true,rough:.33,code:{FSURF:`
      if (alb.r>.96) { emit=vec3(2.8,1.7,.65)*(1.-offAt(vW)); }
      else if (alb.r>.6) { metal=.74; rough=.25; }
    `}});
    this.platform=new THREE.InstancedMesh(carriage(), mat, count);
    const rails=new THREE.InstancedMesh(track(),mat,this.runs.length);
    this.platform.frustumCulled=rails.frustumCulled=false;
    this.m=new THREE.Matrix4(); this.here=V(0,0,0);
    this.runs.forEach((q,i)=>rails.setMatrixAt(i,this.m.makeRotationY(q.yaw).setPosition(q.x,0,q.z)));
    room.scene.add(rails,this.platform);
    this.update(0);
  }
  // One lift has been dispatched to your exact eye level. Brake on the turn of the heads.
  arrive() {
    const q=this.runs[0], f=(G.player.eye.y-1.03-low-q.phase+length)%gap;
    q.approach={pos:q.phase, d:f<.92 ? f+gap : f, t:0, dur:1.66};
  }
  update(dt) {
    const r=this.room, c=this.people, a=c.herd.a, e=G.player.eye;
    const speed=(r.watch || r.dark)?0:1;
    this.rate=ease(this.rate,speed,3.5,dt);

    if (this.watching!==r.watch) {
      this.watching=r.watch;
      if (r.watch) {
        c.alt(1,e.x,e.y,e.z,34,.38);
        if (r.here()) G.snd.play('brakes',{gain:r.on_==='reveal' ? .45 : .28,wet:0,when:.22});
      } else if (dt) c.alt(1,e.x,e.y,e.z,34,.38,-1);
      c.u.uLookW.value.set(e.x,e.y,e.z,0);
    }
    if (r.watch) c.look(e.x,e.y,e.z);
    if (dt && this.rate<.0001) return;
    let i=0;
    const p=this.here;
    for(const q of this.runs) {
      if (q.approach) {
        const a=q.approach, t=Math.min(1,(a.t+=dt)/a.dur);
        q.phase=a.pos+q.speed*a.dur*t*(1-t)**2+a.d*t*t*(3-2*t);
        if(t===1) q.approach=null;
      } else q.phase=(q.phase+dt*this.rate*q.speed)%length;
      this.m.makeRotationY(q.yaw);
      for(let j=0;j<cars;j++,i++) {
        ride((j*gap+q.phase)%length,p);
        const x=q.x+q.c*p.x, z=q.z-q.s*p.x;
        a[16*i]=x; a[16*i+1]=p.y; a[16*i+2]=z;
        this.platform.setMatrixAt(i,this.m.setPosition(x,p.y,z));
      }
    }
    this.platform.instanceMatrix.needsUpdate=true; c.send();
  }
}
