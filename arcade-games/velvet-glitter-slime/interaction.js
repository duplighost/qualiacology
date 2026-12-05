import * as THREE from './vendor/three.module.js';

const HOLD_SECONDS=.56;
const DRAG_SLOP=9;
const clamp=THREE.MathUtils.clamp;

// Direct manipulation: dragging responds immediately. Only a deliberately still
// press earns a peel; moving touches can never change their interpretation.
export class TouchInteraction{
 constructor({physics,camera,canvas,surface,getCenter,getZBounds,coarse=false,onGrip=()=>{}}){
  Object.assign(this,{physics,camera,canvas,surface,getCenter,getZBounds,coarse,onGrip});
  this.pointers=new Map();this.ray=new THREE.Raycaster();this.ndc=new THREE.Vector2();this.projected=new THREE.Vector3();this.temp=new THREE.Vector3();
 }
 get count(){return this.pointers.size;}
 setRay(x,y){
  const r=this.canvas.getBoundingClientRect();
  this.ndc.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);
  this.ray.setFromCamera(this.ndc,this.camera);
 }
 pick(x,y){
  this.setRay(x,y);
  // Hidden cached island meshes must never intercept a real touch.
  const candidates=this.surface.mesh.isGroup?this.surface.mesh.children.filter(mesh=>mesh.visible):[this.surface.mesh];
  const hit=this.ray.intersectObjects(candidates,false)[0];
  if(hit)return hit.point.clone();
  const rect=this.canvas.getBoundingClientRect();
  let closest=null,best=this.coarse?58:32;
  for(const particle of this.physics.particles){
   if(particle.recall)continue;
   this.projected.copy(particle.pos).project(this.camera);
   const px=rect.left+(this.projected.x*.5+.5)*rect.width,py=rect.top+(.5-this.projected.y*.5)*rect.height;
   const d=Math.hypot(px-x,py-y);
   if(d<best){closest=particle;best=d;}
  }
  return closest?closest.pos.clone():null;
 }
 begin(id,x,y,multiple=false){
  const multi=multiple||this.pointers.size>0;
  // Count physical contacts, including a second finger that misses the goo.
  // An unsuccessful grab must not leave the first finger's peel timer armed.
  if(multi)for(const touch of this.pointers.values()){touch.multi=true;if(touch.intent==='pending')touch.intent='drag';}
  const point=this.pick(x,y);if(!point)return false;
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-point.y);
  const projected=this.ray.ray.intersectPlane(plane,new THREE.Vector3());
  if(!projected||!this.physics.beginGrab(point,id))return false;
  const p={id,x,y,startX:x,startY:y,point:point.clone(),target:point.clone(),plane,offset:point.clone().sub(projected),age:0,peelAge:0,intent:multi?'drag':'pending',moved:0,multi};
  this.pointers.set(id,p);
  if(this.pointers.size>1){
   // Two-finger stretching cannot unexpectedly turn into two independent lifts.
   for(const touch of this.pointers.values()){touch.multi=true;if(touch.intent==='pending')touch.intent='drag';}
  }
  return true;
 }
 move(id,x,y){
  const p=this.pointers.get(id);if(!p)return false;
  p.x=x;p.y=y;p.moved=Math.max(p.moved,Math.hypot(x-p.startX,y-p.startY));
  if(p.intent==='pending'&&p.moved>DRAG_SLOP)p.intent='drag';
  this.moveTarget(p);return true;
 }
 beginPeel(p){
  // Tilt the peel plane slightly toward the garden: lifting also reaches over
  // the edge ahead. Rebase at the current target so a held grip never jumps.
  const normal=new THREE.Vector3(0,.4,.6).normalize();
  p.plane.setFromNormalAndCoplanarPoint(normal,p.target);
  this.setRay(p.x,p.y);
  const projected=this.ray.ray.intersectPlane(p.plane,this.temp);
  if(!projected){p.intent='drag';return;}
  p.offset.copy(p.target).sub(projected);p.intent='peel';p.peelAge=0;p.peelOrigin=p.target.clone();
  this.onGrip(p);
 }
 moveTarget(p){
  this.setRay(p.x,p.y);
  const point=this.ray.ray.intersectPlane(p.plane,this.temp);if(!point)return;
  point.add(p.offset);
  if(p.intent==='peel'){
   const u=clamp(p.peelAge/.22,0,1),lift=.22*u*u*(3-2*u);
   point.y+=lift;
   const bounds=this.getZBounds(),slope=2/3;
   // Keep height and forward reach on the same slope, including at the floor,
   // ceiling and starting rim; excess vertical motion cannot turn into travel.
   const minY=Math.max(.40,p.peelOrigin.y+(p.peelOrigin.z-bounds.max)/slope);
   const maxY=Math.min(4.8,p.peelOrigin.y+(p.peelOrigin.z-bounds.min)/slope);
   point.y=clamp(point.y,minY,maxY);
   point.z=p.peelOrigin.z-(point.y-p.peelOrigin.y)*slope;
  }
  const center=this.getCenter(),bounds=this.getZBounds();
  point.x=clamp(point.x,-5.1,5.1);point.y=clamp(point.y,.40,4.8);
  point.z=clamp(point.z,Math.max(center.z-6,bounds.min),Math.min(center.z+6,bounds.max));
  p.target.copy(point);this.physics.moveGrab(p.target,p.id);
 }
 update(dt){
  for(const p of this.pointers.values()){
   p.age+=dt;
   if(p.intent==='pending'&&!p.multi&&p.age>=HOLD_SECONDS)this.beginPeel(p);
   if(p.intent==='peel')p.peelAge+=dt;
   this.moveTarget(p);
  }
 }
 end(id,cancelled=false){
  const p=this.pointers.get(id);if(!p)return null;
  this.pointers.delete(id);this.physics.endGrab(id);
  return {tap:!cancelled&&!p.multi&&p.intent!=='peel'&&p.moved<DRAG_SLOP&&p.age<.4,point:p.point.clone(),cancelled};
 }
 clear(){
  const ids=[...this.pointers.keys()];this.pointers.clear();
  for(const id of ids){this.physics.endGrab(id);try{this.canvas.releasePointerCapture(id);}catch{}}
 }
}

// The original fold becomes a quiet idle behavior, measured only in active
// simulation time. There are no timer callbacks that can fire in the background.
export class IdleFold{
 constructor(physics,random=Math.random){this.physics=physics;this.random=random;this.quiet=0;this.delay=.9;this.wasFolding=false;this.automatic=false;this.foldIndex=0;this.anchor=physics.getCenter(new THREE.Vector3());this.position=new THREE.Vector3();}
 interrupt(){
  if(this.physics.foldActive)this.physics.endGrab();
  this.quiet=0;this.delay=.9;this.wasFolding=false;this.automatic=false;
  this.physics.getCenter(this.anchor);
 }
 update(dt,{enabled=true,busy=false}={}){
  if(!enabled){
   if(this.automatic&&this.physics.foldActive)this.physics.endGrab();
   this.quiet=0;this.wasFolding=false;this.automatic=false;return;
  }
  if(busy){this.quiet=0;return;}
  if(this.physics.grabbing){this.wasFolding=this.physics.foldActive;this.quiet=0;return;}
  if(this.wasFolding){
   this.wasFolding=false;this.automatic=false;this.quiet=0;this.delay=1.5+this.random()*1.5;
  }
  this.quiet+=Math.max(0,Math.min(dt,.06));
  if(this.quiet>=this.delay){
   this.physics.getCenter(this.position);
   const dx=this.position.x-this.anchor.x,dz=this.position.z-this.anchor.z,drift=Math.hypot(dx,dz);
   const jitter=(this.random()-.5)*.5;
   // Alternate the edge that curls inward. If repeated folds wander, choose
   // an edge facing away from the last touch location so the same physical
   // gesture folds back toward it; never translate or reset the material.
   const angle=drift>.9?Math.atan2(dz,dx)+jitter*.25:(this.foldIndex%2?Math.PI:0)+jitter;
   const duration=2.6+this.random()*.6;
   if(this.physics.fold(angle,duration)){
    this.foldIndex++;this.wasFolding=true;this.automatic=true;this.quiet=0;
   }
  }
 }
}