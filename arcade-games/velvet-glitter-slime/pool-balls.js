import * as THREE from './vendor/three.module.js';

const FLOOR=.16,MAX_BALLS=24;
const COLORS=['#f0ede3','#e5b51b','#19459b','#b3262d','#55276c','#d36b20','#1b654b','#762139','#13161c'];
const NUMBERS=[8,12,2,9,4,15,1,6,11,3,14,5,13,7,10];
const clamp=THREE.MathUtils.clamp;
function rngFor(value){let a=value|0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};}

function ballTexture(number){
 if(typeof document==='undefined')return null;
 const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d');if(!ctx)return null;
 const color=COLORS[number>8?number-8:number];
 ctx.fillStyle=number>8?'#eeeade':color;ctx.fillRect(0,0,512,256);
 if(number>8){ctx.fillStyle=color;ctx.fillRect(0,85,512,86);}
 // Actual inked number circles in the material, on opposite sides of the ball.
 for(const x of [128,384]){
  ctx.fillStyle='#f4f0e6';ctx.beginPath();ctx.arc(x,128,37,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#141619';ctx.font='700 49px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(number),x,130);
 }
 const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
 texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;
 return texture;
}
function finishTexture(){
 if(typeof document==='undefined')return null;
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');if(!ctx)return null;
 ctx.fillStyle='#c4c4c4';ctx.fillRect(0,0,256,256);
 const rand=rngFor(88121);
 for(let i=0;i<2400;i++){const shade=178+Math.floor(rand()*48);ctx.fillStyle='rgb('+shade+','+shade+','+shade+')';ctx.fillRect(rand()*256,rand()*256,1,1);}
 ctx.strokeStyle='rgba(90,90,90,.14)';ctx.lineWidth=.35;
 for(let i=0;i<32;i++){const x=rand()*256,y=rand()*256;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2+rand()*8,y+(rand()-.5)*3);ctx.stroke();}
 const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.NoColorSpace;texture.anisotropy=8;
 texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;return texture;
}
function shadowMaterial(){
 return new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 vUv;void main(){vec2 p=vUv*2.-1.;float r=dot(p,p);float a=exp(-r*4.4)*(1.-smoothstep(.38,1.,r))*.42;gl_FragColor=vec4(.035,.028,.021,a);}'
 });
}

export class PoolBalls{
 constructor(scene,seed=46191){
  this.scene=scene;this.seed=seed|0;this.root=new THREE.Group();this.root.name='Numbered resin pool balls';scene.add(this.root);
  this.geometry=new THREE.SphereGeometry(1,40,28);this.finish=finishTexture();this.materials=new Map();
  this.balls=new Map();this.visited=new Set();this.retired=new Map();this.lastCenter=0;this.bounds={minZ:-Infinity,maxZ:4.62};
  this.shadowGeometry=new THREE.PlaneGeometry(1,1);this.shadowMaterial=shadowMaterial();
  this.shadows=new THREE.InstancedMesh(this.shadowGeometry,this.shadowMaterial,MAX_BALLS);this.shadows.count=0;this.shadows.frustumCulled=false;this.shadows.renderOrder=1;
  this.shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.root.add(this.shadows);
  this.dummy=new THREE.Object3D();this.axis=new THREE.Vector3();this.rotation=new THREE.Quaternion();this._colliders=[];this._saved=null;
 }
 material(number){
  if(!this.materials.has(number)){
   const map=ballTexture(number);
   this.materials.set(number,new THREE.MeshPhysicalMaterial({
    color:map?'#ffffff':COLORS[number>8?number-8:number],map,roughness:.26,roughnessMap:this.finish,
    metalness:0,ior:1.53,clearcoat:.78,clearcoatRoughness:.15,specularIntensity:1,envMapIntensity:.90
   }));
  }
  return this.materials.get(number);
 }
 create(id,number,x,z,r=.54){
  const mesh=new THREE.Mesh(this.geometry,this.material(number));mesh.scale.setScalar(r);mesh.castShadow=true;mesh.receiveShadow=true;mesh.name='Pool ball '+number;
  mesh.position.set(x,FLOOR+r,z);mesh.rotation.set(-.83,(number%3-1)*.24,(number%4-1.5)*.18);
  const state={id,number,x,z,r,vx:0,vz:0,mesh,homeTile:Number(id.split(':')[0])||0};
  this.root.add(mesh);this.balls.set(id,state);return state;
 }
 nearest(x,z,o){
  if(o.type==='post')return {x:o.x,z:o.z};
  const dx=o.bx-o.ax,dz=o.bz-o.az,t=clamp(((x-o.ax)*dx+(z-o.az)*dz)/(dx*dx+dz*dz||1),0,1);
  return {x:o.ax+dx*t,z:o.az+dz*t};
 }
 contactRadius(ball,o){
  const y=FLOOR+ball.r,bottom=Number.isFinite(o.bottom)?o.bottom:FLOOR;
  const gap=Math.max(bottom-y,y-o.height,0);
  // A floor-resting sphere can roll beneath a raised lintel. At a low edge,
  // only the sphere's slice intersecting the solid contributes its footprint.
  return gap>=ball.r?0:Math.sqrt(Math.max(0,ball.r*ball.r-gap*gap));
 }
 positionClear(x,z,r,colliders){
  if(Math.abs(x)>5.35-r||z>this.bounds.maxZ)return false;
  return colliders.every(o=>{
   const radius=this.contactRadius({r},o);if(!radius)return true;
   const q=this.nearest(x,z,o);return Math.hypot(x-q.x,z-q.z)>=o.r+radius+.015;
  });
 }
 spawn(tile,garden,time){
  const rand=rngFor(this.seed^Math.imul(tile+13,991)),base=-tile*16;
  const authored=typeof garden.getBallSpawns==='function';
  const specs=authored?garden.getBallSpawns(tile):(tile===0?[{x:2.85,z:-1.15,n:8},{x:-1.15,z:-7.6,n:12}]:[
   {x:(rand()>.5?1:-1)*(2.1+rand()*.8),z:base-1.2-rand()*2,n:NUMBERS[(tile*3)%NUMBERS.length]}
  ]);
  const colliders=garden.getColliders(base,time);
  specs.forEach((spec,i)=>{
   const id=tile+':'+i;if(this.balls.has(id))return;
   const r=Number.isFinite(spec.r)?clamp(spec.r,.35,.7):.54,number=spec.number??spec.n;
   if(!Number.isInteger(number)||number<1||number>15||![spec.x,spec.z].every(Number.isFinite))return;
   let x=spec.x,z=spec.z,best=null;
   for(let attempt=0;attempt<(authored?1:20);attempt++){
    const clear=this.positionClear(x,z,r,colliders)&&[...this.balls.values()].every(b=>Math.hypot(x-b.x,z-b.z)>=r+b.r+.01);
    if(clear){best={x,z};break;}
    x=(rand()-.5)*8.2;z=base+2-rand()*10;
   }
   if(!best)return;
   const old=this.retired.get(id),ball=this.create(id,number,old?.x??best.x,old?.z??best.z,r);
   if(old?.q)ball.mesh.quaternion.fromArray(old.q);
   this.retired.delete(id);
  });
 }
 ensure(centerZ,garden,time){
  const n=Math.max(0,Math.floor((-centerZ+6)/16));
  for(const [id,ball] of this.balls){
   if(Math.abs(ball.z-centerZ)>42){
    this.retired.set(id,{x:ball.x,z:ball.z,q:ball.mesh.quaternion.toArray()});
    this.root.remove(ball.mesh);this.balls.delete(id);
   }
  }
  const first=Math.max(0,n-1),last=n+2;
  for(const tile of this.visited)if(tile<first-1||tile>last+1)this.visited.delete(tile);
  for(let tile=first;tile<=last;tile++){
   if(this.visited.has(tile))continue;
   this.visited.add(tile);this.spawn(tile,garden,time);
  }
  // Local toy state remains bounded during an indefinitely long wander.
  while(this.retired.size>96)this.retired.delete(this.retired.keys().next().value);
  if(this.balls.size>MAX_BALLS){
   const ordered=[...this.balls.values()].sort((a,b)=>Math.abs(b.z-centerZ)-Math.abs(a.z-centerZ));
   for(let i=0;i<ordered.length-MAX_BALLS;i++){const b=ordered[i];this.root.remove(b.mesh);this.balls.delete(b.id);}
  }
  this.lastCenter=centerZ;
 }
 step(dt,time,centerZ,garden){
  this.ensure(centerZ,garden,time);
  const obstacles=garden.getColliders(centerZ,time),list=[...this.balls.values()];
  for(const b of list){
   b.oldX=b.x;b.oldZ=b.z;
   const speed=Math.hypot(b.vx,b.vz),next=Math.max(0,speed-dt*.82),factor=speed>0?next/speed:0;
   b.vx*=factor;b.vz*=factor;
   b.x+=b.vx*dt;b.z+=b.vz*dt;
  }
  // Revisit the cushions and static pieces after ball-ball separation. This
  // keeps a little cluster grounded instead of squeezing one ball into a rail.
  for(let iteration=0;iteration<3;iteration++){
  for(const b of list){
   for(const o of obstacles){
    const radius=this.contactRadius(b,o);if(!radius)continue;
    const q=this.nearest(b.x,b.z,o);let dx=b.x-q.x,dz=b.z-q.z,d=Math.hypot(dx,dz),rr=o.r+radius;
    if(d>=rr)continue;
    if(d<.00001){
     dx=b.oldX-q.x;dz=b.oldZ-q.z;d=Math.hypot(dx,dz);
     if(d<.00001&&o.type==='bar'){dx=-(o.bz-o.az);dz=o.bx-o.ax;d=Math.hypot(dx,dz);}
     if(d<.00001){dx=1;dz=0;d=1;}
    }
    const nx=dx/d,nz=dz/d;b.x=q.x+nx*(rr+.001);b.z=q.z+nz*(rr+.001);
    const speedInto=b.vx*nx+b.vz*nz;
    if(speedInto<0){b.vx-=nx*speedInto*1.52;b.vz-=nz*speedInto*1.52;}
   }
  }
  for(let a=0;a<list.length;a++)for(let j=a+1;j<list.length;j++){
   const p=list[a],q=list[j],rr=p.r+q.r,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
   if(d>=rr)continue;
   const nx=d<.00001?1:dx/d,nz=d<.00001?0:dz/d,penetration=(rr-d)*.5+.0001;
   p.x-=nx*penetration;p.z-=nz*penetration;q.x+=nx*penetration;q.z+=nz*penetration;
   const relative=(q.vx-p.vx)*nx+(q.vz-p.vz)*nz;
   if(relative<0){const impulse=-relative*.90;p.vx-=nx*impulse;p.vz-=nz*impulse;q.vx+=nx*impulse;q.vz+=nz*impulse;}
  }
  for(const b of list){
   const edge=5.35-b.r;
   if(b.x>edge){b.x=edge;b.vx=-Math.abs(b.vx)*.67;}else if(b.x<-edge){b.x=-edge;b.vx=Math.abs(b.vx)*.67;}
   if(b.z>this.bounds.maxZ){b.z=this.bounds.maxZ;b.vz=-Math.abs(b.vz)*.62;}
  }
  }
  for(const b of list){
   const dx=b.x-b.oldX,dz=b.z-b.oldZ,d=Math.hypot(dx,dz);
   if(d>1e-8){this.axis.set(dz,0,-dx).normalize();this.rotation.setFromAxisAngle(this.axis,d/b.r);b.mesh.quaternion.premultiply(this.rotation);}
   b.mesh.position.set(b.x,FLOOR+b.r,b.z);
  }
 }
 applyImpulse(id,impulse){
  const b=this.balls.get(id);if(!b||![impulse.x,impulse.z].every(Number.isFinite))return;
  b.vx+=impulse.x;b.vz+=impulse.z;
  const speed=Math.hypot(b.vx,b.vz);if(speed>5.5){b.vx*=5.5/speed;b.vz*=5.5/speed;}
 }
 getColliders(centerZ=this.lastCenter){
  this._colliders.length=0;
  for(const b of this.balls.values())if(Math.abs(b.z-centerZ)<26){
   this._colliders.push({type:'sphere',id:b.id,x:b.x,y:FLOOR+b.r,z:b.z,r:b.r,dynamic:true,inverseMass:1,vx:b.vx,vy:0,vz:b.vz});
  }
  return this._colliders;
 }
 updateVisuals(){
  let i=0;
  for(const b of this.balls.values()){
   this.dummy.position.set(b.x,.169,b.z);this.dummy.rotation.set(-Math.PI/2,0,0);this.dummy.scale.setScalar(b.r*3.0);this.dummy.updateMatrix();
   this.shadows.setMatrixAt(i++,this.dummy.matrix);
  }
  this.shadows.count=i;this.shadows.instanceMatrix.needsUpdate=true;
 }
 serialize(){return {version:1,balls:[...this.balls.values()].map(b=>({id:b.id,n:b.number,x:b.x,z:b.z,r:b.r,q:b.mesh.quaternion.toArray()}))};}
 restore(data){
  if(!data||data.version!==1||!Array.isArray(data.balls)||data.balls.length>MAX_BALLS)return false;
  const ids=new Set();
  for(const b of data.balls){
   if(typeof b.id!=='string'||!/^\d+:\d+$/.test(b.id)||ids.has(b.id)||!Number.isInteger(b.n)||b.n<1||b.n>15||
    ![b.x,b.z,b.r].every(Number.isFinite)||Math.abs(b.x)>5||b.z>4.8||Math.abs(b.z)>1e8||b.r<.35||b.r>.7||
    !Array.isArray(b.q)||b.q.length!==4||!b.q.every(Number.isFinite)||Math.hypot(...b.q)<.1||Math.hypot(...b.q)>2)return false;
   ids.add(b.id);
  }
  for(const b of this.balls.values())this.root.remove(b.mesh);
  this.balls.clear();this.visited.clear();
  for(const b of data.balls){const ball=this.create(b.id,b.n,b.x,b.z,b.r);ball.mesh.quaternion.fromArray(b.q).normalize();this.visited.add(ball.homeTile);}
  return true;
 }
 dispose(){
  this.shadows.dispose();this.geometry.dispose();this.shadowGeometry.dispose();this.shadowMaterial.dispose();this.finish?.dispose();
  for(const material of this.materials.values()){material.map?.dispose();material.dispose();}
  this.materials.clear();this.balls.clear();this.retired.clear();this.visited.clear();this.scene.remove(this.root);
 }
}
