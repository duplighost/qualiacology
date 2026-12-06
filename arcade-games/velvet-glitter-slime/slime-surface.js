import * as THREE from './vendor/three.module.js';
import {MarchingCubes} from './vendor/addons/objects/MarchingCubes.js';
import {createSlimeMaterial} from './slime-material.js';

// Local scalar fields keep fine detail even when abandoned slime is rooms away.
export class VelvetSurface {
 constructor(physics,resolution=44) {
  this.physics=physics;this.resolution=resolution;this.material=createSlimeMaterial();
  this.mesh=new THREE.Group();this.mesh.name='Velvet slime islands';
  this.volumes=[];this.drops=new Map();this.sources=[];this.obstacles=[];
  this.half=3;this.center=new THREE.Vector3();this._up=new THREE.Vector3(0,0,1);this._direction=new THREE.Vector3();
 }
 attribute(mesh) {
  mesh.geometry.setAttribute('materialCoord',mesh.geometry.getAttribute('color'));
  mesh.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),Math.sqrt(3));
 }
 setResolution(value){this.resolution=value;}
 obstacleSDF(x,y,z,o) {
  if(o.type==='sphere')return Math.hypot(x-o.x,y-o.y,z-o.z)-o.r;
  let qx=o.x,qz=o.z;
  if(o.type==='bar'){const dx=o.bx-o.ax,dz=o.bz-o.az,t=THREE.MathUtils.clamp(((x-o.ax)*dx+(z-o.az)*dz)/(dx*dx+dz*dz||1),0,1);qx=o.ax+dx*t;qz=o.az+dz*t;}
  return Math.max(Math.hypot(x-qx,z-qz)-o.r,y-o.height,(o.bottom??.16)-y);
 }
 carve(f,x,y,z,obstacles=this.obstacles) {
  let v=Math.min(f,Math.max(0,32+(y-.172)*900),Math.max(0,32+(5.39-Math.abs(x))*400));
  for(const o of obstacles)v=Math.min(v,Math.max(0,32+this.obstacleSDF(x,y,z,o)*260));
  return v;
 }
 source(p){return {x:p.pos.x,y:p.pos.y,z:p.pos.z,rx:p.rest.x,ry:p.rest.y,rz:p.rest.z,r:p.radius*.96};}
 bridges(ids,ps) {
  const result=[];
  for(const l of this.physics.links) {
   if(!ids.has(l.a)||!ids.has(l.b))continue;
   const a=ps[l.a],b=ps[l.b],d=a.pos.distanceTo(b.pos);
   if(d<.67||d<l.base*1.28||d>3||result.length>150)continue;
   const pieces=Math.min(8,Math.ceil(d/.25)),r=THREE.MathUtils.clamp(.31/Math.sqrt(d/Math.max(l.base,.32)),.115,.27);
   for(let j=1;j<pieces;j++){const u=j/pieces,v=1-u;result.push({x:a.pos.x*v+b.pos.x*u,y:a.pos.y*v+b.pos.y*u-.065*Math.sin(Math.PI*u)*d,z:a.pos.z*v+b.pos.z*u,rx:a.rest.x*v+b.rest.x*u,ry:a.rest.y*v+b.rest.y*u,rz:a.rest.z*v+b.rest.z*u,r});}
  }
  return result;
 }
 volume(index,resolution) {
  let v=this.volumes[index];
  if(!v) {
   const mesh=new MarchingCubes(resolution,this.material,false,true,44000);
   mesh.isolation=32;mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;this.attribute(mesh);this.mesh.add(mesh);
   v={mesh,resolution,half:2.2,center:new THREE.Vector3(),bounds:new THREE.Box3(),size:new THREE.Vector3()};this.volumes[index]=v;
  } else if(v.resolution!==resolution) {
   v.mesh.init(resolution);v.mesh.isolation=32;this.attribute(v.mesh);v.resolution=resolution;
  }
  v.mesh.visible=true;return v;
 }
 droplet(p) {
  let mesh=this.drops.get(p.id);
  if(!mesh) {
   const geometry=new THREE.SphereGeometry(1,20,14),positions=geometry.attributes.position,coord=new Float32Array(positions.count*3);
   for(let i=0;i<positions.count;i++){coord[i*3]=p.rest.x+positions.getX(i)*p.radius;coord[i*3+1]=p.rest.y+positions.getY(i)*p.radius;coord[i*3+2]=p.rest.z+positions.getZ(i)*p.radius;}
   geometry.setAttribute('materialCoord',new THREE.BufferAttribute(coord,3));
   mesh=new THREE.Mesh(geometry,this.material);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;this.mesh.add(mesh);this.drops.set(p.id,mesh);
  }
  mesh.visible=true;mesh.position.copy(p.pos);
  const r=p.radius*.96,flight=!!p.recall;
  if(flight && p.vel.lengthSq()>.1) {this._direction.copy(p.vel).normalize();mesh.quaternion.setFromUnitVectors(this._up,this._direction);mesh.scale.set(r*.75,r*.75,r*(1+Math.min(1.7,p.vel.length()*.045)));}
  else {mesh.quaternion.identity();const floor=p.pos.y<.5;mesh.scale.set(r*(floor?1.12:1),r*(floor?.83:1),r*(floor?1.12:1));}
 }
 update(obstacles=[],viewZ=this.physics.getCenter().z) {
  const ps=this.physics.particles;
  this.obstacles=obstacles;this.sources=ps.map(p=>this.source(p));
  for(const v of this.volumes)v.mesh.visible=false;
  for(const mesh of this.drops.values())mesh.visible=false;
  const visible=ps.filter(p=>Math.abs(p.pos.z-viewZ)<28);
  const ordinary=visible.filter(p=>!p.recall),parent=ordinary.map((_,i)=>i);
  const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
  for(let a=0;a<ordinary.length;a++)for(let b=a+1;b<ordinary.length;b++)if(ordinary[a].pos.distanceToSquared(ordinary[b].pos)<1.3*1.3){const x=find(a),y=find(b);if(x!==y)parent[y]=x;}
  const groups=new Map();
  ordinary.forEach((p,i)=>{const key=find(i);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p);});
  const sorted=[...groups.values()].sort((a,b)=>Number(b.some(p=>p.id===this.physics._focusId))-Number(a.some(p=>p.id===this.physics._focusId))||b.length-a.length);
  let count=0;
  for(const group of sorted) {
   const ids=new Set(group.map(p=>p.id)),bridges=this.bridges(ids,ps);this.sources.push(...bridges);
   if(group.length<2 || count>=6){for(const p of group)this.droplet(p);continue;}
   const primary=group.some(p=>p.id===this.physics._focusId);
   const resolution=primary?this.resolution:Math.min(this.resolution,group.length<9?24:32);
   const v=this.volume(count++,resolution);this.renderVolume(v,group,bridges,obstacles);
   if(primary){this.half=v.half;this.center.copy(v.center);}
  }
  for(const p of visible)if(p.recall)this.droplet(p);
  this.mesh.updateMatrixWorld(true);
 }
 renderVolume(v,ps,bridges,obstacles) {
  v.bounds.makeEmpty();for(const p of ps)v.bounds.expandByPoint(p.pos);
  v.bounds.getCenter(v.center);v.bounds.getSize(v.size);
  const wanted=Math.max(ps.length<9?2.1:3.2,v.size.x+1.6,v.size.y+1.6,v.size.z+1.6)*.5;
  v.half+=(wanted-v.half)*(wanted>v.half?.55:.16);v.half=Math.max(v.half,wanted);
  const goo=v.mesh;goo.position.copy(v.center);goo.scale.setScalar(v.half);goo.reset();
  const sources=ps.map(p=>this.source(p)).concat(bridges);
  const localObstacles=obstacles.filter(o=>{const bar=o.type==='bar',x=bar?(o.ax+o.bx)*.5:o.x,z=bar?(o.az+o.bz)*.5:o.z,r=o.r+(bar?Math.hypot(o.bx-o.ax,o.bz-o.az)*.5:0);return x+r>v.bounds.min.x-.7&&x-r<v.bounds.max.x+.7&&z+r>v.bounds.min.z-.7&&z-r<v.bounds.max.z+.7;});
  const n=goo.size,n2=n*n,field=goo.field,pal=goo.palette,iso=goo.isolation,cell=2*v.half/n;
  const ox=v.center.x-v.half,oy=v.center.y-v.half,oz=v.center.z-v.half,subtract=14;
  for(const s of sources) {
   const k=(iso+subtract)*s.r*s.r,reach=Math.sqrt(k/subtract);
   const xa=Math.max(1,Math.floor((s.x-reach-ox)/cell)),xb=Math.min(n-2,Math.ceil((s.x+reach-ox)/cell)),ya=Math.max(1,Math.floor((s.y-reach-oy)/cell)),yb=Math.min(n-2,Math.ceil((s.y+reach-oy)/cell)),za=Math.max(1,Math.floor((s.z-reach-oz)/cell)),zb=Math.min(n-2,Math.ceil((s.z+reach-oz)/cell));
   for(let z=za;z<=zb;z++){const dz=oz+z*cell-s.z;for(let y=ya;y<=yb;y++){const dy=oy+y*cell-s.y,d2=dy*dy+dz*dz+.001;let q=z*n2+y*n+xa;for(let x=xa;x<=xb;x++,q++){const dx=ox+x*cell-s.x,f=k/(dx*dx+d2)-subtract;if(f<=0)continue;field[q]+=f;pal[q*3]+=f*(s.rx+dx);pal[q*3+1]+=f*(s.ry+dy);pal[q*3+2]+=f*(s.rz+dz);}}}
  }
  for(let z=1;z<n-1;z++)for(let y=1;y<n-1;y++) {
   const wy=oy+y*cell,wz=oz+z*cell;let q=z*n2+y*n+1;
   for(let x=1;x<n-1;x++,q++){const f=field[q];if(f<=0)continue;pal[q*3]/=f;pal[q*3+1]/=f;pal[q*3+2]/=f;field[q]=this.carve(f,ox+x*cell,wy,wz,localObstacles);}
  }
  for(const poke of this.physics.pokes) {
   const r=poke.radius*.84,reach=r*1.35,xa=Math.max(1,Math.floor((poke.pos.x-reach-ox)/cell)),xb=Math.min(n-2,Math.ceil((poke.pos.x+reach-ox)/cell)),ya=Math.max(1,Math.floor((poke.pos.y-reach-oy)/cell)),yb=Math.min(n-2,Math.ceil((poke.pos.y+reach-oy)/cell)),za=Math.max(1,Math.floor((poke.pos.z-reach-oz)/cell)),zb=Math.min(n-2,Math.ceil((poke.pos.z+reach-oz)/cell));
   for(let z=za;z<=zb;z++)for(let y=ya;y<=yb;y++)for(let x=xa;x<=xb;x++){const dx=ox+x*cell-poke.pos.x,dy=oy+y*cell-poke.pos.y-.07,dz=oz+z*cell-poke.pos.z,d2=(dx*dx+dy*dy+dz*dz)/(r*r);if(d2<1.7)field[z*n2+y*n+x]-=110*poke.strength*Math.exp(-d2*3.7);}
  }
  goo.update();goo.updateMatrixWorld(true);
 }
 densityAt(p) {
  let density=0;
  for(const s of this.sources){const dx=p.x-s.x,dy=p.y-s.y,dz=p.z-s.z;density+=Math.max(0,46*s.r*s.r/(dx*dx+dy*dy+dz*dz+.001)-14);}
  density=this.carve(density,p.x,p.y,p.z);
  for(const poke of this.physics.pokes){const r=poke.radius*.84,dx=p.x-poke.pos.x,dy=p.y-poke.pos.y-.07,dz=p.z-poke.pos.z,d2=(dx*dx+dy*dy+dz*dz)/(r*r);if(d2<1.7)density-=110*poke.strength*Math.exp(-d2*3.7);}
  return density;
 }
 stats(){return {volumes:this.volumes.filter(v=>v.mesh.visible).length,drops:[...this.drops.values()].filter(m=>m.visible).length,half:this.half};}
}
