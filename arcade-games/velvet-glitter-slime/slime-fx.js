import * as THREE from './vendor/three.module.js';
// Embedded glitter, bubbles and tiny sprays retained from the recovered original.
export function createVelvetFX(scene,physics,renderer,mobile,densityAt){
let time=0;const goo={isolation:32};
let randomSeed=87321;
function rand(){randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0;return randomSeed/4294967296;}
function randomDirection(out=new THREE.Vector3()) {
 const z=rand()*2-1,a=rand()*Math.PI*2,r=Math.sqrt(1-z*z);
 return out.set(r*Math.cos(a),z,r*Math.sin(a));
}
const flakeCount=mobile?1800:3000;
const flakeGeo=new THREE.InstancedBufferGeometry();
const flakeBase=new THREE.PlaneGeometry(2,2);
flakeGeo.index=flakeBase.index;
flakeGeo.setAttribute('position',flakeBase.attributes.position);
flakeGeo.setAttribute('uv',flakeBase.attributes.uv);
const owners=new Float32Array(flakeCount),seeds=new Float32Array(flakeCount);
const sizes=new Float32Array(flakeCount),offsets=new Float32Array(flakeCount*3),facetNormals=new Float32Array(flakeCount*3);
for(let i=0;i<flakeCount;i++) {
 owners[i]=Math.floor(rand()*physics.particles.length);seeds[i]=rand()*100;
 sizes[i]=.007+Math.pow(rand(),2)*.014;
 randomDirection().multiplyScalar(Math.cbrt(rand())*.31).toArray(offsets,i*3);
 randomDirection().toArray(facetNormals,i*3);
}
flakeGeo.setAttribute('aOwner',new THREE.InstancedBufferAttribute(owners,1));
flakeGeo.setAttribute('aSeed',new THREE.InstancedBufferAttribute(seeds,1));
flakeGeo.setAttribute('aSize',new THREE.InstancedBufferAttribute(sizes,1));
flakeGeo.setAttribute('aOffset',new THREE.InstancedBufferAttribute(offsets,3));
flakeGeo.setAttribute('aFacet',new THREE.InstancedBufferAttribute(facetNormals,3));
flakeGeo.instanceCount=flakeCount;
const flakePokes=Array.from({length:6},()=>new THREE.Vector4(0,0,0,0));
const flakeMaterial=new THREE.ShaderMaterial({
 uniforms:{uTime:{value:0},uCenters:{value:physics.particles.map(p=>p.pos)},uPokes:{value:flakePokes}},
 side:THREE.DoubleSide,transparent:false,depthWrite:true,
 vertexShader:`
 uniform float uTime;uniform vec3 uCenters[90];
 attribute float aOwner;attribute float aSeed;attribute float aSize;
 attribute vec3 aOffset;attribute vec3 aFacet;
 varying vec2 vUv;varying float vSeed;varying float vFlash;varying float vFacing;varying vec3 vFlakeWorld;
 void main(){
  vUv=uv;vSeed=aSeed;
  float a=uTime*.09+aSeed;
  mat3 rot=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));
  vec3 off=rot*aOffset;
  off+=vec3(sin(uTime*.23+aSeed),cos(uTime*.17+aSeed*2.),sin(uTime*.19-aSeed))*.015;
  vec3 center=uCenters[int(aOwner)]+off;
  vec3 N=normalize(rot*aFacet);
  vec3 T=normalize(cross(N,abs(N.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.)));
  vec3 B=cross(N,T);
  vec3 p=center+(T*position.x+B*position.y)*aSize;
  vFlakeWorld=p;
  vec3 V=normalize(cameraPosition-center);
  vec3 H=normalize(V+normalize(vec3(-.3,1.,.55)));
  vFlash=pow(abs(dot(N,H)),26.)+pow(abs(dot(N,normalize(V+vec3(.8,.2,-.8)))),38.)*.65;
  vFacing=abs(dot(N,V));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`
 uniform vec4 uPokes[6];
 varying vec2 vUv;varying float vSeed;varying float vFlash;varying float vFacing;varying vec3 vFlakeWorld;
 void main(){
  float floorY=.174;
  if(vFlakeWorld.y<floorY)discard;
  for(int i=0;i<6;i++){if(uPokes[i].w>0. && distance(vFlakeWorld,uPokes[i].xyz)<uPokes[i].w)discard;}
  vec2 p=abs(vUv*2.-1.);
  if(p.x+p.y>1.34 || max(p.x,p.y)>.99)discard;
  vec3 rainbow=.56+.44*cos(vec3(.15,2.1,4.2)+vSeed*.41+vFacing*4.5);
  rainbow=mix(rainbow,vec3(.68,.53,1.),.27);
  vec3 col=rainbow*(.36+vFlash*4.6)+vec3(.65,.78,1.)*vFlash*1.4;
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
});
const flakes=new THREE.Mesh(flakeGeo,flakeMaterial);
flakes.frustumCulled=false;scene.add(flakes);

// Bubble rims use opaque cutouts so they too are visible in the refraction buffer.
const bubbleMaterial=new THREE.ShaderMaterial({
 side:THREE.FrontSide,depthWrite:true,
 vertexShader:`
 varying vec3 vN;varying vec3 vV;
 void main(){
  vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.);
  vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
  vV=cameraPosition-wp.xyz;
  gl_Position=projectionMatrix*viewMatrix*wp;
 }`,
 fragmentShader:`
 varying vec3 vN;varying vec3 vV;
 void main(){
  float f=1.-abs(dot(normalize(vN),normalize(vV)));
  if(f<.68)discard;
  float rim=smoothstep(.68,.96,f);
  float glint=pow(max(0.,dot(normalize(vN),normalize(vec3(-.5,1.,.7)))),18.);
  gl_FragColor=vec4(mix(vec3(.06,.025,.13),vec3(.39,.32,.59),rim)+glint*1.6,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
});
const bubbleMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,8),bubbleMaterial,42);
bubbleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
bubbleMesh.frustumCulled=false;scene.add(bubbleMesh);
const bubbles=[];
const transform=new THREE.Object3D(),scratch=new THREE.Vector3();
function spawnBubble(where,stretch=.3) {
 if(bubbles.length>=42)return;
 let owner=0,closest=Infinity;
 for(let i=0;i<physics.particles.length;i++){
  const d=physics.particles[i].pos.distanceToSquared(where);
  if(d<closest){closest=d;owner=i;}
 }
 const p=physics.particles[owner];
 const off=where.clone().sub(p.pos);
 if(off.length()>.23)off.setLength(.23);
 off.y-=.10;
 bubbles.push({owner,off,r:.035+rand()*.069,age:0,rise:.027+stretch*.03,pos:p.pos.clone().add(off)});
}
const sprayCount=256,sprayPos=new Float32Array(sprayCount*3),sprayLife=new Float32Array(sprayCount);
const sprayState=Array.from({length:sprayCount},()=>({p:new THREE.Vector3(),v:new THREE.Vector3(),life:0}));
let sprayCursor=0;
const sprayGeo=new THREE.BufferGeometry();
sprayGeo.setAttribute('position',new THREE.BufferAttribute(sprayPos,3).setUsage(THREE.DynamicDrawUsage));
sprayGeo.setAttribute('aLife',new THREE.BufferAttribute(sprayLife,1).setUsage(THREE.DynamicDrawUsage));
const sprayMat=new THREE.ShaderMaterial({
 transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
 uniforms:{uPixelRatio:{value:renderer.getPixelRatio()}},
 vertexShader:`attribute float aLife;uniform float uPixelRatio;varying float vLife;
 void main(){vLife=aLife;vec4 mv=modelViewMatrix*vec4(position,1.);
 gl_PointSize=clamp(25.*uPixelRatio/max(1.,-mv.z),1.,5.)*min(1.,aLife*4.);
 gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`varying float vLife;void main(){
 vec2 q=abs(gl_PointCoord-.5);float a=max(0.,1.-length(q)*2.);
 a=pow(a,1.6)*min(1.,vLife*2.);if(a<.03)discard;
 gl_FragColor=vec4(vec3(.61,.37,1.)*2.5,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
});
const spray=new THREE.Points(sprayGeo,sprayMat);spray.frustumCulled=false;scene.add(spray);
function burst(where,count=12) {
 for(let j=0;j<count;j++){
  const p=sprayState[sprayCursor++%sprayCount];
  p.p.copy(where);
  randomDirection(p.v).multiplyScalar(.28+rand()*.45);
  p.v.y=Math.abs(p.v.y)+.22;
  p.life=.45+rand()*.65;
 }
}
physics.onBubble=spawnBubble;
physics.onTear=p=>burst(p,16);
for(let i=0;i<20;i++){
 const p=physics.particles[Math.floor(rand()*physics.particles.length)];
 spawnBubble(p.pos.clone().add(randomDirection().multiplyScalar(.17)),.08);
}
function updateBubbles(dt) {
 for(let i=bubbles.length-1;i>=0;i--) {
  const b=bubbles[i],p=physics.particles[b.owner];
  b.age+=dt;
  b.off.y+=dt*b.rise*(1+Math.max(0,p.strain-1)*2.0);
  b.off.x+=Math.sin(time*.7+i)*dt*.008;
  b.pos.copy(p.pos).add(b.off);
  if((b.age>.5&&densityAt(b.pos)<goo.isolation+4)||b.age>24) {
   burst(b.pos,7+Math.floor(b.r*80));bubbles.splice(i,1);continue;
  }
 }
 bubbleMesh.count=bubbles.length;
 for(let i=0;i<bubbles.length;i++){
  const b=bubbles[i];transform.position.copy(b.pos);transform.rotation.set(0,0,0);
  transform.scale.setScalar(b.r*Math.min(1,b.age*3+.25));
  transform.updateMatrix();bubbleMesh.setMatrixAt(i,transform.matrix);
 }
 bubbleMesh.instanceMatrix.needsUpdate=true;
 for(let i=0;i<sprayCount;i++){
  const s=sprayState[i];
  if(s.life>0){s.life-=dt;s.v.y-=1.65*dt;s.p.addScaledVector(s.v,dt);}
  s.p.toArray(sprayPos,i*3);sprayLife[i]=Math.max(0,s.life);
 }
 sprayGeo.attributes.position.needsUpdate=true;sprayGeo.attributes.aLife.needsUpdate=true;
}


return {update(dt,now){time=now;flakeMaterial.uniforms.uTime.value=time;for(let i=0;i<6;i++){const p=physics.pokes[i];if(p)flakePokes[i].set(p.pos.x,p.pos.y+.05,p.pos.z,p.radius*.57*p.strength);else flakePokes[i].w=0;}updateBubbles(dt);},clear(){bubbles.length=0;for(const p of sprayState)p.life=0;},resize(){sprayMat.uniforms.uPixelRatio.value=renderer.getPixelRatio();},stats(){return {glitter:flakeCount,bubbles:bubbles.length};},burst};
}
