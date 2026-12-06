import * as THREE from '../vendor/three.module.js';
import { RoomEnvironment } from '../vendor/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
import { createCharacter } from './characters.js';
import { EffectComposer } from '../vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/addons/postprocessing/RenderPass.js';
import { GTAOPass } from '../vendor/addons/postprocessing/GTAOPass.js';
import { OutputPass } from '../vendor/addons/postprocessing/OutputPass.js';

const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
const temp = new THREE.Object3D();
const tempColor = new THREE.Color();
const scratch = new THREE.Vector3();
function rng(seed) { let a=seed>>>0; return ()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;}; }
function smooth(a,b,t){t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t);}

function makeStoneTextures() {
  const size=512, canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'), pixels=ctx.createImageData(size,size), heights=new Float32Array(size*size);
  const rand=rng(541);
  const lattices=[8,24,64].map(n=>({n,values:Float32Array.from({length:n*n},()=>rand())}));
  function noise(x,y,grid){const {n,values}=grid;const px=x/size*n,py=y/size*n,ix=Math.floor(px),iy=Math.floor(py);let fx=px-ix,fy=py-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);const at=(a,b)=>values[((b+n)%n)*n+(a+n)%n];return THREE.MathUtils.lerp(THREE.MathUtils.lerp(at(ix,iy),at(ix+1,iy),fx),THREE.MathUtils.lerp(at(ix,iy+1),at(ix+1,iy+1),fx),fy);}
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x;
    const grain=(rand()-.5)*.035;
    const aggregate=noise(x,y,lattices[0])*.022+noise(x,y,lattices[1])*.02+noise(x,y,lattices[2])*.018;
    const pore=rand()<.008?-.10*rand():0;
    const v=.925+aggregate+grain+pore;
    heights[i]=v;
    pixels.data.set([clamp(v*255,0,255),clamp(v*254,0,255),clamp(v*251,0,255),255],i*4);
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=8;
  const normals=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=heights[y*size+(x+1)%size]-heights[y*size+(x+size-1)%size];
    const dy=heights[((y+1)%size)*size+x]-heights[((y+size-1)%size)*size+x];
    normals.set([128-dx*340,128-dy*340,254,255],(y*size+x)*4);
  }
  const normal=new THREE.DataTexture(normals,size,size);normal.wrapS=normal.wrapT=THREE.RepeatWrapping;normal.needsUpdate=true;
  return {map,normal};
}

function makeSky(){
  return new THREE.Mesh(new THREE.SphereGeometry(490,32,20),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    uniforms:{top:{value:new THREE.Color('#91a7b4')},horizon:{value:new THREE.Color('#efc6a7')},sun:{value:new THREE.Vector3(-.45,.35,-.7).normalize()}},
    vertexShader:`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 vDir;uniform vec3 top,horizon,sun;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}void main(){vec3 d=normalize(vDir);float h=pow(max(d.y,0.),.55);vec3 c=mix(horizon,top,h);float glow=pow(max(dot(d,sun),0.),12.);c+=vec3(.32,.19,.08)*glow;vec2 p=d.xz/(max(d.y,.08))*.8;float n=noise(p)*.5+noise(p*2.8)*.25+noise(p*6.)*.125;float cloud=smoothstep(.45,.68,n)*smoothstep(.01,.18,d.y);c=mix(c,vec3(.93,.79,.68),cloud*.32);gl_FragColor=vec4(c,1.);}`
  }));
}

function makeTelegraph(radial=false,level){
  const b=level.bounds;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    uniforms:{progress:{value:0},radial:{value:radial?1:0},locked:{value:0},color:{value:new THREE.Color('#efbf79')},worldSize:{value:new THREE.Vector2(1.4,5)},arenaBounds:{value:new THREE.Vector4(b.minX,b.maxX,b.minZ,b.maxZ)},arenaRadius:{value:level.shape==='circle'?level.radius:0},time:{value:0}},
    vertexShader:`varying vec2 vUv;varying vec2 vWorldXZ;void main(){vUv=uv;vWorldXZ=(modelMatrix*vec4(position,1.)).xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;varying vec2 vWorldXZ;uniform float progress,radial,locked,time,arenaRadius;uniform vec3 color;uniform vec2 worldSize;uniform vec4 arenaBounds;void main(){
      vec2 p=vUv-.5;
      float distanceInside=radial>.5?(.5-length(p))*worldSize.x:min((.5-abs(p.x))*worldSize.x,(.5-abs(p.y))*worldSize.y);
      float arenaDistance=arenaRadius>0.?arenaRadius-length(vWorldXZ):min(min(vWorldXZ.x-arenaBounds.x,arenaBounds.y-vWorldXZ.x),min(vWorldXZ.y-arenaBounds.z,arenaBounds.w-vWorldXZ.y));
      distanceInside=min(distanceInside,arenaDistance);
      float aa=max(fwidth(distanceInside)*1.3,.006);
      float inside=smoothstep(-aa,aa,distanceInside);
      float darkEdge=(1.-smoothstep(.075-aa,.075+aa,distanceInside))*inside;
      float brightEdge=max(0.,(1.-smoothstep(.19-aa,.19+aa,distanceInside))*inside-darkEdge);
      float hatch=smoothstep(.72,.78,fract((vUv.x*worldSize.x+vUv.y*worldSize.y)*1.1));
      float filled=step(vUv.y,progress);
      float base=(.09+.07*hatch+.09*filled)*inside;
      float alpha=max(base,darkEdge*.94+brightEdge*.96);
      vec3 bright=min(vec3(1.),color+vec3(.12)+locked*vec3(.1));
      vec3 ink=vec3(.025,.034,.042);
      vec3 c=mix(color,bright,brightEdge);c=mix(c,ink,darkEdge);
      gl_FragColor=vec4(c,alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }));mesh.position.y=.105;mesh.renderOrder=3;mesh.frustumCulled=false;return mesh;
}

export class GameScene {
  constructor(canvas,{quality='balanced',reducedMotion=false}={}){
    this.canvas=canvas;this.quality=quality;this.reducedMotion=reducedMotion;this.time=0;this.levelId=null;this.actors=new Map();this.telegraphs=new Map();this.listeners=new Map();this.cloth=[];this.levelResources=[];this.menu=true;this.shake=0;
    this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.12;
    this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFShadowMap;
    this.scene=new THREE.Scene();this.scene.fog=new THREE.Fog('#d2ad96',65,195);
    this.camera=new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.12,600);
    this.camera.position.set(13,13,22);this.focus=new THREE.Vector3(0,1,0);this.camera.lookAt(this.focus);
    this.sky=makeSky();this.scene.add(this.sky);
    this.hemi=new THREE.HemisphereLight('#b7cadb','#56413c',1.0);this.scene.add(this.hemi);
    this.sun=new THREE.DirectionalLight('#ffe1b4',4.5);this.sun.position.set(-24,36,28);this.sun.castShadow=true;
    Object.assign(this.sun.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:.5,far:120});
    this.sun.shadow.bias=-.00035;this.sun.shadow.normalBias=.045;this.scene.add(this.sun,this.sun.target);
    const envGen=new THREE.PMREMGenerator(this.renderer), room=new RoomEnvironment();
    this.env=envGen.fromScene(room,.03).texture;this.scene.environment=this.env;this.scene.environmentIntensity=.32;room.dispose();envGen.dispose();
    this.textures=makeStoneTextures();
    this.levelGroup=new THREE.Group();this.scene.add(this.levelGroup);
    this.actorGroup=new THREE.Group();this.scene.add(this.actorGroup);
    this.fxGroup=new THREE.Group();this.scene.add(this.fxGroup);
    this.pointer=new THREE.Vector2();this.raycaster=new THREE.Raycaster();this.floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
    this._initDust();this._initFragments();this._initAim();this._initPost();this.setQuality(quality);this.resize(innerWidth,innerHeight);
    const gl=this.renderer.getContext();this.gpuExtension=gl.getExtension('EXT_disjoint_timer_query_webgl2');this.gpuQuery=null;this.gpuSamples=[];this.cpuSamples=[];
  }

  _initPost(){
    const target=new THREE.WebGLRenderTarget(innerWidth,innerHeight,{type:THREE.HalfFloatType,samples:4});
    this.composer=new EffectComposer(this.renderer,target);this.composer.addPass(new RenderPass(this.scene,this.camera));
    this.aoPass=new GTAOPass(this.scene,this.camera,innerWidth/2,innerHeight/2,undefined,{radius:.8,thickness:.7,distanceFallOff:1,scale:1,samples:12},{samples:8,radius:4});
    this.aoPass.blendIntensity=.68;
    const renderAO=this.aoPass.render.bind(this.aoPass);
    this.aoPass.render=(...args)=>{const hidden=[];this.scene.traverse(o=>{const materials=Array.isArray(o.material)?o.material:[o.material];if(o.visible&&materials.some(m=>m?.transparent&&(m.opacity<.98||m.isShaderMaterial))){hidden.push(o);o.visible=false;}});const fx=this.fxGroup.visible;this.fxGroup.visible=false;try{renderAO(...args);}finally{for(const o of hidden)o.visible=true;this.fxGroup.visible=fx;}};
    this.composer.addPass(this.aoPass);this.composer.addPass(new OutputPass());this.renderer.info.autoReset=false;
  }

  _material(color,roughness=.88,metalness=0){return new THREE.MeshStandardMaterial({color,map:this.textures.map,normalMap:this.textures.normal,normalScale:new THREE.Vector2(.22,.22),roughness,metalness});}
  _mesh(g,m,x=0,y=0,z=0,shadow=true){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;this.levelGroup.add(o);this.levelResources.push(g);return o;}
  _box(w,h,d,m,x,y,z,shadow=true){return this._mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,shadow);}
  _instanced(geometry,material,items,shadow=true){
    const m=new THREE.InstancedMesh(geometry,material,items.length);m.castShadow=shadow;m.receiveShadow=true;
    items.forEach((v,i)=>{temp.position.set(v.x||0,v.y||0,v.z||0);temp.rotation.set(v.rx||0,v.ry||0,v.rz||0);temp.scale.set(v.sx||1,v.sy||1,v.sz||1);temp.updateMatrix();m.setMatrixAt(i,temp.matrix);if(v.color)m.setColorAt(i,tempColor.set(v.color));});
    this.levelGroup.add(m);this.levelResources.push(geometry);return m;
  }

  _buildLevel(level,index){
    this.levelGroup.clear();for(const r of this.levelResources)r.dispose();this.levelResources=[];this.cloth=[];this.occluders=[];
    for(const a of this.actors.values()){this.actorGroup.remove(a.group);a.dispose();}this.actors.clear();
    for(const t of this.telegraphs.values()){this.fxGroup.remove(t);t.geometry.dispose();t.material.dispose();}this.telegraphs.clear();
    for(const t of this.listeners.values()){this.fxGroup.remove(t);t.geometry.dispose();t.material.dispose();}this.listeners.clear();
    this.levelId=index;this.level=level;
    const rand=rng(210+index*71),p=level.palette||{};
    const stone=this._material(p.stone||'#b58b74'), light=this._material('#d3b69b'), dark=this._material('#55413c');
    const floorMat=this._material('#b9b4aa',.86), copper=new THREE.MeshStandardMaterial({color:p.accent||'#a26844',roughness:.42,metalness:.72});
    this.levelResources.push(stone,light,dark,floorMat,copper);
    const r=level.radius||15,b=level.bounds||{minX:-r,maxX:r,minZ:-r,maxZ:r};
    const rect=level.shape==='rect',w=b.maxX-b.minX,d=b.maxZ-b.minZ;
    this.scene.fog.color.set(p.sand||'#cba68b');this.sky.material.uniforms.horizon.value.set('#dfbea5');
    this.sky.material.uniforms.top.value.set(index>6?'#61788f':'#779ba9');
    this.sun.color.set(index>6?'#ffcea6':'#ffe4bd');
    this.renderer.toneMappingExposure=index>6?1.05:1.02;

    // The whole visible horizon is geometry, including the area behind the camera.
    const terrain=new THREE.PlaneGeometry(420,420,100,100).rotateX(-Math.PI/2),pos=terrain.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i),distance=Math.hypot(x,z);
      const waves=Math.sin(x*.032+2)*Math.cos(z*.024)*14+Math.sin(x*.071-z*.044)*7+Math.sin(z*.013+1.2)*24;
      const mountain=smooth(45,135,distance)*(5+Math.abs(waves)*.48);
      pos.setY(i,-1.9+mountain+Math.sin(x*.1+z*.06)*.4);
    }terrain.computeVertexNormals();this._mesh(terrain,stone,0,0,0,false);

    if(rect){this._box(w+3,1.4,d+3,dark,(b.minX+b.maxX)/2,-.8,(b.minZ+b.maxZ)/2);this._box(w,1,d,floorMat,(b.minX+b.maxX)/2,-.5,(b.minZ+b.maxZ)/2);}
    else{this._mesh(new THREE.CylinderGeometry(r+1.8,r+2.3,1.3,80),dark,0,-.85,0);this._mesh(new THREE.CylinderGeometry(r,r+.25,1,80),floorMat,0,-.5,0);}
    // Large stone pavers have hairline seams and real contact shadows, not a painted grid.
    const slabs=[];const step=2.24;
    for(let x=b.minX+1.1;x<b.maxX;x+=step)for(let z=b.minZ+1.1;z<b.maxZ;z+=step){
      if(!rect && Math.hypot(x,z)>r-1.15)continue;
      const tone=.95+rand()*.07;tempColor.set('#d4c4ad').multiplyScalar(tone);
      slabs.push({x,y:.001+rand()*.007,z,sx:2.215,sy:.08,sz:2.215,color:tempColor.clone()});
    }
    this._instanced(new THREE.BoxGeometry(1,1,1),floorMat,slabs,false);
    // Dark mineral inlay gives the floor a deliberate, asymmetric composition.
    const seams=[];
    for(const s of [-1,1]){seams.push({x:s*(rect?w*.27:r*.48),y:.049,z:0,sx:.045,sy:.009,sz:rect?d*.8:r*1.65});}
    this._instanced(new THREE.BoxGeometry(1,1,1),dark,seams,false);

    const walls=[];
    if(rect){
      walls.push({x:b.minX-.45,y:.4,z:(b.minZ+b.maxZ)/2,sx:.9,sy:1.3,sz:d+1});
      walls.push({x:b.maxX+.45,y:.4,z:(b.minZ+b.maxZ)/2,sx:.9,sy:1.3,sz:d+1});
      walls.push({x:(b.minX+b.maxX)/2,y:.025,z:b.maxZ+.45,sx:w+1,sy:.65,sz:.9});
      const exitX=level.exit?.x||0,gap=2.3,leftEnd=exitX-gap,rightStart=exitX+gap;
      if(leftEnd>b.minX)walls.push({x:(b.minX+leftEnd)/2,y:.4,z:b.minZ-.45,sx:leftEnd-b.minX,sy:1.3,sz:.9});
      if(rightStart<b.maxX)walls.push({x:(b.maxX+rightStart)/2,y:.4,z:b.minZ-.45,sx:b.maxX-rightStart,sy:1.3,sz:.9});
    }else for(let i=0;i<70;i++){const a=i/70*TAU;if(Math.abs(a-Math.PI)<.16)continue;const nearSide=Math.cos(a)>.15;walls.push({x:Math.sin(a)*(r+.45),z:Math.cos(a)*(r+.45),y:nearSide?.025:.38,ry:a,sx:1.48,sy:nearSide?.65:1.26,sz:.85});}
    this._instanced(new THREE.BoxGeometry(1,1,1),light,walls);

    // A supported overhead gallery casts a broad diagonal shade across the
    // near floor. Its posts remain outside the authoritative play boundary.
    const galleryAngle=.22,galleryWidth=w+8,galleryZ=Math.min(b.maxZ+3,15),galleryX=(b.minX+b.maxX)/2;
    const gallery=this._box(galleryWidth,1.4,4.2,stone,galleryX,13.5,galleryZ);gallery.rotation.y=galleryAngle;
    const coping=this._box(galleryWidth+.3,.24,4.5,light,galleryX,14.31,galleryZ);coping.rotation.y=galleryAngle;
    for(const side of [-1,1]){const along=side*(galleryWidth/2-1),px=galleryX+Math.cos(galleryAngle)*along,pz=galleryZ-Math.sin(galleryAngle)*along;
      const post=this._box(1.5,12.8,1.7,stone,px,6.4,pz);post.rotation.y=galleryAngle;
      const footing=this._box(2.1,.35,2.3,light,px,.175,pz);footing.rotation.y=galleryAngle;
    }

    // Arena obstacles are generated from the authoritative simulation footprints.
    for(const ob of level.obstacles||[]){
      const rr=ob.radius||1,hh=ob.height||4.5;
      const bodyMaterial=stone.clone(),capMaterial=light.clone();bodyMaterial.transparent=capMaterial.transparent=true;this.levelResources.push(bodyMaterial,capMaterial);
      const body=this._mesh(new THREE.CylinderGeometry(rr*.9,rr,hh,32),bodyMaterial,ob.x,hh/2,ob.z);
      this._mesh(new THREE.CylinderGeometry(rr*1.04,rr*1.04,.22,32),light,ob.x,.11,ob.z);
      const cap=this._mesh(new THREE.CylinderGeometry(rr,rr*.92,.28,32),capMaterial,ob.x,hh-.05,ob.z);
      this.occluders.push({ob,body,cap,materials:[bodyMaterial,capMaterial],opacity:1});
    }

    const backZ=b.minZ-6;
    // Thick stepped portico, with a real opening and a lit destination behind it.
    const gateX=level.exit?.x||0;
    for(const side of [-1,1]){
      this._box(3.4,10.5,3.8,stone,gateX+side*5.2,4.65,backZ);
      this._box(4.4,.6,4.4,light,gateX+side*5.2,.15,backZ);
      this._box(3.7,.3,4.05,dark,gateX+side*5.2,9.2,backZ);
      this._box(.14,7.8,.14,copper,gateX+side*3.6,4.4,backZ+2.03,false);
    }
    this._box(14,1.35,4.4,light,gateX,10.15,backZ);
    this._box(16,.5,5.2,stone,gateX,11.0,backZ);
    this._box(11,.45,3.5,dark,gateX,9.35,backZ);
    this._box(7,.4,8,light,gateX,-.1,backZ+1);
    this._box(8,9,.5,dark,gateX,4.1,backZ-6);
    const gateLight=new THREE.Mesh(new THREE.PlaneGeometry(5.3,8),new THREE.MeshBasicMaterial({color:'#ffe5b8',transparent:true,opacity:.14,depthWrite:false}));
    gateLight.position.set(gateX,3.9,backZ-5.6);this.levelGroup.add(gateLight);this.exitLight=gateLight;this.levelResources.push(gateLight.geometry,gateLight.material);

    // Amphitheatre galleries and relief bands, merged into a few draw calls.
    const tiers=[],columns=[],trim=[];
    for(let row=0;row<7;row++){
      const radius=r+8+row*3.2;
      for(let i=0;i<38;i++){
        const a=(i/37)*Math.PI*1.72-Math.PI*.86;
        // Leave the front camera sector open, keep inhabited-scale depth on every side.
        const xx=Math.sin(a)*radius,zz=-Math.cos(a)*radius;
        if(Math.abs(xx)<8&&zz<backZ+3)continue;
        tiers.push({x:xx,y:row*.91-.2,z:zz,ry:-a,sx:5.3,sy:1.0,sz:2.6,color:tempColor.set('#a98069').multiplyScalar(.9+rand()*.2).clone()});
        trim.push({x:xx,y:row*.91+.35,z:zz+.07,ry:-a,sx:5.32,sy:.12,sz:2.65});
      }
    }
    this._instanced(new THREE.BoxGeometry(1,1,1),stone,tiers,false);this._instanced(new THREE.BoxGeometry(1,1,1),light,trim,false);
    for(let side of [-1,1])for(let j=0;j<8;j++){
      const x=side*(r+7+j*.7),z=8-j*7.8;
      columns.push({x,y:8.5,z,sx:2.5,sy:18,sz:2.5});
      columns.push({x,y:17.5,z,sx:3.2,sy:1,sz:4.4});
    }
    this._instanced(new THREE.BoxGeometry(1,1,1),stone,columns,true);
    for(let side of [-1,1]){
      this._box(3,1.5,65,light,side*(r+9),17.8,-19);
      for(let j=0;j<3;j++)this._cloth(7,13,side*(r+6),17,-5-j*16,side<0?'#71838a':'#cbb095',j+index);
    }

    // Layered carved cliff masses rise well beyond the architecture.
    const cliffs=[];
    for(let i=0;i<30;i++){
      const a=i/30*TAU,rr=120+rand()*35;const h=16+rand()*24;
      for(let layer=0;layer<5;layer++)cliffs.push({x:Math.sin(a)*rr+(rand()-.5)*3,y:h*.1+layer*h*.16-2,z:Math.cos(a)*rr+(rand()-.5)*3,ry:a+rand()*.2,sx:10+rand()*10-layer*.8,sy:h*.23,sz:12+rand()*14,color:tempColor.set(p.stone||'#ae7963').multiplyScalar(.8+layer*.045+rand()*.12).clone()});
    }
    this._instanced(new THREE.CylinderGeometry(.62,.72,1,7,1),stone,cliffs,false);

    // Broad reliefs are cut against actual masonry; no free-floating ornament.
    const relief=[];
    for(const side of [-1,1]){
      this._box(9,8.4,2.3,stone,gateX+side*11.8,3.7,backZ-2.4);
      for(let j=0;j<6;j++)relief.push({x:gateX+side*(8.2+j*1.38),y:3.7,z:backZ-1.2,sx:.32,sy:6.6,sz:.13});
    }
    this._instanced(new THREE.BoxGeometry(1,1,1),dark,relief,false);

    const debris=[];for(let i=0;i<230;i++){const a=rand()*TAU,rr=r+2.6+rand()*40;debris.push({x:Math.sin(a)*rr,y:-.4+rand()*.3,z:Math.cos(a)*rr,sx:.1+rand()*.6,sy:.1+rand()*.3,sz:.1+rand()*.8,ry:rand()*TAU});}
    this._instanced(new THREE.DodecahedronGeometry(1,0),stone,debris,false);
    const exitGeo=new THREE.PlaneGeometry(2.2,1.9).rotateX(-Math.PI/2);
    this.exitMarker=new THREE.Mesh(exitGeo,new THREE.MeshBasicMaterial({color:'#f6d3a2',transparent:true,opacity:0,depthWrite:false}));
    this.exitMarker.position.set(level.exit?.x||0,.12,level.exit?.z||b.minZ+1);this.levelGroup.add(this.exitMarker);this.levelResources.push(exitGeo,this.exitMarker.material);
    this._environmentIdentity(level,index,{stone,light,dark,copper,floorMat},rand);
    if(this.menu){this.focus.set(-1.7,4,-8);this.camera.position.set(-12,5.8,19);this.camera.fov=50;}
    else{this.focus.set(level.spawn?.x||0,2.1,(level.spawn?.z||7)-3.0);this.camera.position.set(this.focus.x,this.focus.y+5,this.focus.z+15);this.camera.fov=52;}
    this.camera.updateProjectionMatrix();this.camera.lookAt(this.focus);
  }

  _arch(width,height,thickness,depth,material,x,z,rotation=0){
    const ri=width/2,ro=ri+thickness,stem=Math.max(1,height-ro),shape=new THREE.Shape();
    shape.moveTo(-ro,stem);shape.absarc(0,stem,ro,Math.PI,0,true);shape.lineTo(ri,stem);shape.absarc(0,stem,ri,0,Math.PI,false);shape.closePath();
    const crown=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.04,bevelSize:.04,bevelSegments:1,curveSegments:24});crown.translate(0,0,-depth/2);
    const left=new THREE.BoxGeometry(thickness,stem,depth).toNonIndexed().translate(-ri-thickness/2,stem/2,0);
    const right=new THREE.BoxGeometry(thickness,stem,depth).toNonIndexed().translate(ri+thickness/2,stem/2,0);
    const combined=mergeGeometries([crown,left,right]);crown.dispose();left.dispose();right.dispose();
    const mesh=this._mesh(combined,material,x,0,z);mesh.rotation.y=rotation;return mesh;
  }

  _environmentIdentity(level,index,m,rand){
    const b=level.bounds,r=level.radius,kind=level.environment,back=b.minZ-11;
    // The encounters share a material language, but their silhouettes and roofs differ.
    if(kind==='terrace'){
      this._arch(11,24,2.1,4.2,m.stone,-29,-27,-.28);
      this._cloth(11,20,-29,22,-28,'#7d3633',.7);
      this._arch(17,33,2.4,5,m.light,28,-47,.32);
      this._box(7,28,10,m.stone,44,12,-65);
    }else if(kind==='pillars'||kind==='colonnade'){
      for(let i=0;i<4;i++)for(const side of [-1,1]){
        this._arch(8.5,18+i*.8,1.3,2.2,i%2?m.light:m.stone,side*(r+11),10-i*13,side*Math.PI/2);
      }
      this._arch(17,28,1.7,3.2,m.light,0,back-10);
      if(kind==='colonnade')for(let i=0;i<4;i++)this._box(34,.9,1.25,m.stone,0,23,5-i*14);
    }else if(['rotunda','octagon','support','finale'].includes(kind)){
      const count=kind==='octagon'?8:12,rr=r+17;
      for(let i=0;i<count;i++){
        const a=(i/count)*TAU;
        if(Math.cos(a)>.66)continue;
        this._arch(kind==='finale'?13:10,kind==='finale'?29:22,1.35,2.8,m.stone,Math.sin(a)*rr,Math.cos(a)*rr,-a);
      }
      if(kind==='rotunda'){
        // An open, radial canopy frames sky instead of closing the arena into a room.
        const ribs=[];for(let i=0;i<14;i++){const a=i/14*TAU;ribs.push({x:Math.sin(a)*(r+9),y:25,z:Math.cos(a)*(r+9),ry:a,sx:.6,sy:.8,sz:14});}
        this._instanced(new THREE.BoxGeometry(1,1,1),m.light,ribs);
      }
      if(kind==='support')for(const side of [-1,1])this._cloth(19,16,side*(r+12),23,-28,'#405d66',4+side);
      if(kind==='finale'){
        this._arch(25,39,2.8,5,m.light,0,back-11);
        for(const side of [-1,1])this._cloth(17,28,side*22,32,back-3,'#742e33',8+side);
        this._box(70,.9,8,m.light,0,36,back-13);
      }
    }else if(kind==='offset'){
      const terraces=[];for(let i=0;i<10;i++)terraces.push({x:-r-9-i*.8,y:i*1.6,z:-9,sx:12,sy:1.5,sz:42-i*2.4});
      this._instanced(new THREE.BoxGeometry(1,1,1),m.stone,terraces);
      this._arch(14,31,2.6,6,m.light,level.exit.x,back-2);
      this._cloth(15,22,r+13,26,-15,'#863c32',6);
    }else if(kind==='split'){
      this._arch(14,25,1.6,4,m.light,-12,back);
      this._arch(14,31,1.8,4,m.stone,12,back-6);
      this._box(5,30,7,m.stone,0,14,back-2);
      this._cloth(6,23,0,26,back+2,'#415966',8);
    }else if(kind==='theatre'){
      for(const side of [-1,1]){
        this._arch(18,34,2.2,5,m.light,side*31,back-9,side*.25);
        this._cloth(21,24,side*32,30,back-12,'#73332f',9+side);
      }
      const fins=[];for(let i=0;i<22;i++)fins.push({x:(i-10.5)*3,y:13+(i%3)*.6,z:back-8,sx:.4,sy:27,sz:3});
      this._instanced(new THREE.BoxGeometry(1,1,1),m.light,fins);
    }
  }

  _cloth(w,h,x,y,z,color,seed){
    const g=new THREE.PlaneGeometry(w,h,22,30),a=g.attributes.position;
    for(let i=0;i<a.count;i++){const xx=a.getX(i),yy=a.getY(i);a.setZ(i,Math.sin(xx*2.3)*.16+Math.sin(xx*.7+seed)*.13*(1-(yy+h/2)/h));}
    g.computeVertexNormals();
    const m=new THREE.MeshStandardMaterial({color,roughness:1,side:THREE.DoubleSide});
    const u={value:0};m.onBeforeCompile=s=>{s.uniforms.uWindTime=u;s.vertexShader='uniform float uWindTime;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nfloat freeHem=1.0-uv.y;transformed.z+=sin(position.x*.8+uWindTime*.65+${seed.toFixed(2)})*.25*freeHem+sin(position.y*.6-uWindTime*.8)*.12*freeHem;transformed.x+=sin(uWindTime*.5+position.y*.3)*.08*freeHem;`);};
    m.customProgramCacheKey=()=>`cloth-${seed}`;
    const mesh=this._mesh(g,m,x,y-h/2,z,false);mesh.rotation.y=x<0?.35:-.35;this.cloth.push(u);this.levelResources.push(m);
    const rodM=new THREE.MeshStandardMaterial({color:'#604a3e',metalness:.65,roughness:.6});this._box(w+.5,.15,.15,rodM,x,y+.08,z,false);this.levelResources.push(rodM);
  }

  _initDust(){
    const rand=rng(401),count=300,xyz=new Float32Array(count*3),sz=new Float32Array(count);
    for(let i=0;i<count;i++){xyz.set([(rand()-.5)*85,rand()*23,(rand()-.5)*85],i*3);sz[i]=.6+rand()*1.4;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(xyz,3));g.setAttribute('size',new THREE.BufferAttribute(sz,1));
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},vertexShader:`uniform float time;attribute float size;varying float vA;void main(){vec3 p=position;p.x+=sin(time*.06+position.z)*.8+time*.11;p.x=mod(p.x+42.,84.)-42.;p.y+=sin(time*.2+position.x)*.3;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*34./max(6.,-mv.z),.5,2.2);vA=.17+size*.055;}`,fragmentShader:`varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.85,.65,vA*(1.-smoothstep(.12,.5,d)));}`});
    this.dust=new THREE.Points(g,m);this.scene.add(this.dust);
  }

  _initFragments(){
    this.fragments=Array.from({length:180},()=>({life:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,spin:0,size:0}));
    this.fragmentMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,.22,.055),new THREE.MeshStandardMaterial({color:'#e5cfad',roughness:.38,metalness:.35}),this.fragments.length);
    this.fragmentMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.fragmentMesh.frustumCulled=false;this.fragmentMesh.castShadow=false;this.fxGroup.add(this.fragmentMesh);this.fragmentCursor=0;
  }

  _initAim(){
    const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-.18,0,0),new THREE.Vector3(.18,0,0),new THREE.Vector3(0,0,-.18),new THREE.Vector3(0,0,.18)]);
    this.aimMark=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#fff2d5',transparent:true,opacity:.55,depthTest:false}));this.aimMark.position.y=.13;this.scene.add(this.aimMark);this.aimMark.visible=false;
  }

  setAim(x,z,visible){this.aimMark.visible=visible&&!this.menu;if(visible)this.aimMark.position.set(x,.13,z);}
  setMenu(bool){if(bool&&!this.menu){this.focus.set(-1.7,4,-8);this.camera.position.set(-12,5.8,19);this.camera.fov=50;this.camera.updateProjectionMatrix();this.camera.lookAt(this.focus);}this.menu=bool;}

  _actor(actor,role,time,dt,alpha){
    const key=role==='player'?'player':`e${actor.id}`;
    this.seenActors?.add(key);
    let visual=this.actors.get(key);
    if(!visual){visual=createCharacter({role,type:actor.type||'follower',seed:actor.id||1});this.actors.set(key,visual);this.actorGroup.add(visual.group);}
    const x=Number.isFinite(actor.prevX)?THREE.MathUtils.lerp(actor.prevX,actor.x,alpha):actor.x;
    const z=Number.isFinite(actor.prevZ)?THREE.MathUtils.lerp(actor.prevZ,actor.z,alpha):actor.z;
    visual.group.position.set(x,0,z);visual.group.rotation.y=actor.facing||0;
    visual.update(actor,time,dt);
    visual.group.visible=!(actor.phase==='dead'&&actor.phaseTime>3.2);
    return visual;
  }

  update(state,dt,alpha=1){
    this.time+=Math.min(dt,.1);this.currentState=state;
    if(this.levelId!==state.levelIndex)this._buildLevel(state.level,state.levelIndex);
    this.seenActors=new Set();
    const t=this.time;for(const u of this.cloth)u.value=t;this.dust.material.uniforms.time.value=t;
    this._actor(state.player,'player',t,dt,alpha);
    for(const e of state.enemies)this._actor(e,'enemy',t,dt,alpha);
    for(const [i,s] of (state.supporters||[]).entries()){
      const fake={...s,id:10000+i,type:'follower',facing:Math.atan2(-s.x,-s.z),action:s.phase==='gesture'?'sweep':'idle',actionTime:s.phaseTime||0,actionDuration:.85,phase:s.phase==='gesture'?'execute':'released',phaseTime:s.phaseTime||t,phaseDuration:.85,health:1,maxHealth:1,alive:true};
      this._actor(fake,'supporter',t,dt,alpha);
    }
    for(const [key,actor] of this.actors){if(!this.seenActors.has(key)){actor.dispose();this.actors.delete(key);}}
    const active=new Set();
    const listening=new Set();
    for(const e of state.enemies){
      if(!e.alive||!e.listening||this.menu)continue;
      listening.add(e.id);let mark=this.listeners.get(e.id);
      if(!mark){
        const points=[],rr=e.radius+.3,leg=.27;
        for(const sx of [-1,1])for(const sz of [-1,1]){points.push(new THREE.Vector3(sx*rr,0,sz*(rr-leg)),new THREE.Vector3(sx*rr,0,sz*rr),new THREE.Vector3(sx*rr,0,sz*rr),new THREE.Vector3(sx*(rr-leg),0,sz*rr));}
        mark=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:'#352923',transparent:true,opacity:.9,depthTest:false}));mark.renderOrder=5;this.fxGroup.add(mark);this.listeners.set(e.id,mark);
      }
      mark.position.set(e.x,.14,e.z);
    }
    for(const [id,mark] of this.listeners)if(!listening.has(id)){this.fxGroup.remove(mark);mark.geometry.dispose();mark.material.dispose();this.listeners.delete(id);}
    for(const e of state.enemies){
      if(!e.alive||!e.echo||!['windup','execute'].includes(e.phase))continue;
      const q=e.echo;active.add(e.id);const radial=q.kind==='sweep';
      let m=this.telegraphs.get(e.id);
      if(m&&m.userData.radial!==radial){this.fxGroup.remove(m);m.geometry.dispose();m.material.dispose();this.telegraphs.delete(e.id);m=null;}
      if(!m){m=makeTelegraph(radial,this.level);m.userData.radial=radial;this.telegraphs.set(e.id,m);this.fxGroup.add(m);}
      const progress=clamp(1-q.remaining/Math.max(.001,q.total),0,1);
      m.material.uniforms.progress.value=progress;m.material.uniforms.locked.value=q.locked?1:0;m.material.uniforms.time.value=t;
      m.material.uniforms.color.value.set(radial?'#c6dce1':'#f1b56b');
      if(radial){const radius=q.radius||4;m.material.uniforms.worldSize.value.set(radius*2,radius*2);m.position.set(q.originX,.107,q.originZ);m.rotation.y=0;m.scale.set(radius*2,1,radius*2);}
      else{const length=q.length??5,width=q.width??1.4;m.material.uniforms.worldSize.value.set(width,length);m.position.set(q.originX+q.dirX*length*.5,.107,q.originZ+q.dirZ*length*.5);m.rotation.y=Math.atan2(q.dirX,q.dirZ);m.scale.set(width,1,length);}
    }
    for(const [id,m] of this.telegraphs){if(!active.has(id)){this.fxGroup.remove(m);m.geometry.dispose();m.material.dispose();this.telegraphs.delete(id);}}
    const clear=state.mode==='clear'||state.mode==='victory';
    if(this.exitMarker){this.exitMarker.material.opacity=clear?.28+.08*Math.sin(t*2):0;this.exitLight.material.opacity=clear?.55:.09;}
    this._updateFragments(dt);

    const p=state.player;
    if(this.menu){
      const target=new THREE.Vector3(-1.7,4,-8);
      const desired=new THREE.Vector3(-12+Math.sin(t*.025)*.8,5.8,19);
      this.camera.position.lerp(desired,1-Math.exp(-dt*1.5));this.focus.lerp(target,1-Math.exp(-dt*1.5));
    }else{
      let tx=p.x,tz=p.z-3.0;
      const live=state.enemies.filter(e=>e.alive);
      if(live.length){const near=live.reduce((a,e)=>{const d=Math.hypot(e.x-p.x,e.z-p.z);return d<a.d?{e,d}:a;},{e:null,d:Infinity});if(near.e&&near.d<14){tx+=clamp((near.e.x-p.x)*.18,-2,2);tz+=clamp((near.e.z-p.z)*.2,-1.4,1.6);}}
      const b=state.level.bounds||{minX:-15,maxX:15,minZ:-15,maxZ:15};
      tx=clamp(tx,b.minX+4,b.maxX-4);tz=clamp(tz,b.minZ+4,b.maxZ-3);
      const target=new THREE.Vector3(tx,2.1,tz);
      const zoom=state.enemies.some(e=>e.type==='leader'&&e.alive)?1.13:1;
      const narrow=this.camera.aspect<1.15?1.24:1;
      const desired=new THREE.Vector3(tx,target.y+5*zoom*narrow,tz+15*zoom*narrow);
      this.focus.lerp(target,1-Math.exp(-dt*8));this.camera.position.lerp(desired,1-Math.exp(-dt*6));
    }
    this.shake*=Math.exp(-dt*17);
    scratch.copy(this.focus);
    if(!this.reducedMotion&&!this.menu){scratch.x+=Math.sin(t*91)*this.shake;scratch.y+=Math.cos(t*76)*this.shake*.5;}
    this.camera.lookAt(scratch);
    const fov=this.menu?50:52;if(Math.abs(this.camera.fov-fov)>.01){this.camera.fov=THREE.MathUtils.lerp(this.camera.fov,fov,1-Math.exp(-dt*5));this.camera.updateProjectionMatrix();}
    this.camera.updateMatrixWorld();
    this._updateOcclusion(state,dt);this._updateThreatIndicators(state);
  }

  _updateOcclusion(state,dt){
    const c=this.camera.position,p=state.player;
    const targets=[{x:p.x,y:1.2,z:p.z},...state.enemies.filter(e=>e.alive&&(e.echo||Math.hypot(e.x-p.x,e.z-p.z)<10)).map(e=>({x:e.x,y:1.1,z:e.z}))];
    for(const item of this.occluders||[]){
      const o=item.ob;let obscured=false;
      if(!this.menu)for(const target of targets){
        const dx=target.x-c.x,dz=target.z-c.z,den=dx*dx+dz*dz;
        const u=den>0?((o.x-c.x)*dx+(o.z-c.z)*dz)/den:0;
        if(u<=0||u>=.97)continue;
        const dist=Math.hypot(c.x+dx*u-o.x,c.z+dz*u-o.z),y=c.y+(target.y-c.y)*u;
        if(dist<o.radius+.18&&y<o.height+.25&&y>.25){obscured=true;break;}
      }
      item.opacity=THREE.MathUtils.lerp(item.opacity,obscured?.16:1,1-Math.exp(-dt*12));
      for(const material of item.materials){material.opacity=item.opacity;material.depthWrite=item.opacity>.98;}
    }
  }

  _updateThreatIndicators(state){
    this.threatIndicators=[];if(this.menu)return;
    const p=state.player;
    for(const e of state.enemies){
      if(!e.alive||!e.echo||!['windup','execute'].includes(e.phase))continue;
      const q=e.echo;
      let near;
      if(q.kind==='sweep')near=Math.hypot(p.x-q.originX,p.z-q.originZ)<q.radius+3;
      else{const ex=q.originX+q.dirX*q.length,ez=q.originZ+q.dirZ*q.length,dx=ex-q.originX,dz=ez-q.originZ,den=dx*dx+dz*dz,u=den?clamp(((p.x-q.originX)*dx+(p.z-q.originZ)*dz)/den,0,1):0;near=Math.hypot(p.x-q.originX-dx*u,p.z-q.originZ-dz*u)<q.width/2+3;}
      if(!near)continue;
      const v=new THREE.Vector3(e.x,1.15,e.z).project(this.camera);
      if(v.z<1&&Math.abs(v.x)<.88&&Math.abs(v.y)<.84)continue;
      let x=v.x,y=-v.y;if(v.z>1){x=e.x-p.x;y=e.z-p.z;}
      const n=Math.max(Math.abs(x)/.82,Math.abs(y)/.72,1);x/=n;y/=n;
      this.threatIndicators.push({id:e.id,x:50+x*50,y:50+y*50,angle:Math.atan2(y,x)*180/Math.PI+90,kind:q.kind,remaining:e.phase==='execute'?0:Math.max(0,q.remaining)});
      if(this.threatIndicators.length>=4)break;
    }
  }

  _updateFragments(dt){
    for(let i=0;i<this.fragments.length;i++){
      const f=this.fragments[i];if(f.life>0){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;f.vy-=14*dt;f.spin+=dt*7;if(f.y<.06){f.y=.06;f.vy=Math.abs(f.vy)*.25;f.vx*=.8;f.vz*=.8;}temp.position.set(f.x,f.y,f.z);temp.rotation.set(f.spin,f.spin*.6,f.spin*.3);const s=f.size*Math.min(1,f.life*3);temp.scale.setScalar(s);}else temp.scale.setScalar(0);
      temp.updateMatrix();this.fragmentMesh.setMatrixAt(i,temp.matrix);
    }this.fragmentMesh.instanceMatrix.needsUpdate=true;
  }

  handleEvents(events){
    for(const e of events){
      const punch=['hit','crosshit','perfect','release','defeat','hurt'].includes(e.type);
      if(!punch)continue;
      const big=['crosshit','release','perfect'].includes(e.type),count=big?24:7;
      this.shake=Math.max(this.shake,e.type==='hurt'?.12:big?.09:.035);
      for(let j=0;j<count;j++){
        const f=this.fragments[this.fragmentCursor++%this.fragments.length],a=Math.random()*TAU,speed=1+Math.random()*(big?4:2.4);
        Object.assign(f,{life:.45+Math.random()*.65,x:e.x||0,y:.7+Math.random()*.8,z:e.z||0,vx:Math.sin(a)*speed,vy:1.5+Math.random()*3.5,vz:Math.cos(a)*speed,spin:Math.random()*TAU,size:.4+Math.random()*(big?1.2:.7)});
      }
    }
  }

  render(){
    const gl=this.renderer.getContext(),ext=this.gpuExtension;
    if(ext&&this.gpuQuery&&gl.getQueryParameter(this.gpuQuery,gl.QUERY_RESULT_AVAILABLE)){
      if(!gl.getParameter(ext.GPU_DISJOINT_EXT)){this.gpuSamples.push(gl.getQueryParameter(this.gpuQuery,gl.QUERY_RESULT)/1e6);if(this.gpuSamples.length>480)this.gpuSamples.shift();}
      gl.deleteQuery(this.gpuQuery);this.gpuQuery=null;
    }
    let measuring=false;
    if(ext&&!this.gpuQuery){this.gpuQuery=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,this.gpuQuery);measuring=true;}
    this.renderer.info.reset();const start=performance.now();
    if(this.quality==='high')this.composer.render();else this.renderer.render(this.scene,this.camera);
    this.cpuSamples.push(performance.now()-start);if(this.cpuSamples.length>480)this.cpuSamples.shift();
    if(measuring)gl.endQuery(ext.TIME_ELAPSED_EXT);
  }
  resize(w,h){this.width=w;this.height=h;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();const ratio=Math.min(devicePixelRatio||1,this.quality==='high'?1.8:this.quality==='balanced'?1.2:1);this.renderer.setPixelRatio(ratio);this.renderer.setSize(w,h,false);if(this.composer){this.composer.setPixelRatio(ratio);this.composer.setSize(w,h);this.aoPass.setSize(Math.ceil(w*ratio*.5),Math.ceil(h*ratio*.5));}}
  setQuality(mode){this.quality=mode;this.renderer.shadowMap.enabled=mode!=='low';const n=mode==='high'?2048:1024;this.sun.shadow.mapSize.set(n,n);if(this.sun.shadow.map){this.sun.shadow.map.dispose();this.sun.shadow.map=null;}if(this.dust)this.dust.visible=mode!=='low';if(this.width)this.resize(this.width,this.height);this.resetTimingSamples();}
  resetTimingSamples(){if(this.gpuQuery){this.renderer.getContext().deleteQuery(this.gpuQuery);this.gpuQuery=null;}this.gpuSamples=[];this.cpuSamples=[];}
  setReducedMotion(v){this.reducedMotion=v;}
  pointerToFloor(x,y){const r=this.canvas.getBoundingClientRect();this.pointer.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);this.raycaster.setFromCamera(this.pointer,this.camera);const hit=this.raycaster.ray.intersectPlane(this.floorPlane,new THREE.Vector3());return hit?{x:hit.x,z:hit.z}:null;}
  getMetrics(){const gl=this.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info'),stats=a=>{const v=a.slice().sort((a,b)=>a-b);return{samples:v.length,meanMs:v.length?+(v.reduce((a,b)=>a+b,0)/v.length).toFixed(3):null,p95Ms:v.length?+v[Math.min(v.length-1,Math.floor(v.length*.95))].toFixed(3):null};};return{calls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles,geometries:this.renderer.info.memory.geometries,textures:this.renderer.info.memory.textures,effects:this.fragments.filter(f=>f.life>0).length,quality:this.quality,width:this.renderer.domElement.width,height:this.renderer.domElement.height,gpu:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'Unavailable',gpuRender:this.gpuExtension?stats(this.gpuSamples):'Timer query unavailable',cpuSubmission:stats(this.cpuSamples),fadedOccluders:(this.occluders||[]).filter(o=>o.opacity<.5).length};}
  dispose(){for(const a of this.actors.values())a.dispose();for(const r of this.levelResources)r.dispose();this.aoPass?.dispose();this.composer?.dispose();this.env.dispose();this.renderer.dispose();}
}
