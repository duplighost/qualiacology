import {makeMaterials,disposeTree} from './materials.js';

export function createTable(THREE,scene,TABLE) {
  const group=new THREE.Group();group.name='The travelling table';scene.add(group);
  const m=makeMaterials(THREE),w=TABLE.bodyWidth,l=TABLE.bodyLength,y=TABLE.clothY;
  function mesh(geo,mat,x=0,yy=0,z=0,parent=group){const a=new THREE.Mesh(geo,mat);a.position.set(x,yy,z);a.castShadow=true;a.receiveShadow=true;parent.add(a);return a;}
  function box(ww,hh,ll,mat,x=0,yy=0,z=0,bevel=0,parent=group){return mesh(bevel?roundedBox(THREE,ww,hh,ll,bevel):new THREE.BoxGeometry(ww,hh,ll),mat,x,yy,z,parent);}
  const chassis=new THREE.Group();group.add(chassis);
  box(w,.48,l,m.wood,0,y-.3,0,.07,chassis);
  box(w-.12,.07,l-.12,m.darkWood,0,y-.56,0,.025,chassis);
  box(w-.09,.055,l-.09,m.brass,0,y-.14,0,.02,chassis);
  box(w-.22,.10,l-.22,m.darkWood,0,y-.105,0,.025,chassis);
  // Shaped felt openings agree with the authoritative six pocket centers.
  const felt=m.felt.clone();felt.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 vClothXZ;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vClothXZ=vec2(position.x,-position.y);');
    const cuts=TABLE.pockets.map(p=>'if(distance(vClothXZ,vec2('+p.x.toFixed(3)+','+p.z.toFixed(3)+'))<'+(TABLE.pocketRadius*.97).toFixed(3)+') discard;').join('\n');
    shader.fragmentShader='varying vec2 vClothXZ;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\n'+cuts);
  };felt.customProgramCacheKey=()=> 'baize-openings-v1';
  const cloth=mesh(new THREE.PlaneGeometry(TABLE.feltWidth,TABLE.feltLength),felt,0,y,0,chassis);cloth.rotation.x=-Math.PI/2;
  // Wooden rails and individual cushion noses leave honest openings.
  const longSpan=(l/2)-.63;
  for(const side of [-1,1])for(const end of [-1,1]){
    const z=end*(longSpan/2+.27);
    box(.32,.21,longSpan,m.wood,side*(w/2-.14),y+.01,z,.052,chassis);
    box(.17,.17,longSpan-.07,m.feltRail,side*(TABLE.feltWidth/2+.035),y+.045,z,.045,chassis);
    for(let j=0;j<3;j++){const zz=z+(j-1)*longSpan*.28;const diamond=mesh(new THREE.OctahedronGeometry(.035,0),m.ivory,side*(w/2-.13),y+.124,zz,chassis);diamond.scale.y=.15;diamond.rotation.y=Math.PI/4;}
  }
  for(const end of [-1,1]){
    box(w-1.03,.21,.33,m.wood,0,y+.01,end*(l/2-.15),.052,chassis);
    box(TABLE.feltWidth-.65,.17,.17,m.feltRail,0,y+.045,end*(TABLE.feltLength/2+.035),.045,chassis);
    for(const xx of [-.7,0,.7]){const diamond=mesh(new THREE.OctahedronGeometry(.035,0),m.ivory,xx,y+.124,end*(l/2-.14),chassis);diamond.scale.y=.15;diamond.rotation.y=Math.PI/4;}
  }
  const pocketGeo=new THREE.CylinderGeometry(TABLE.pocketRadius*.96,TABLE.pocketRadius*.7,.43,24,1,true);
  const pocketBottom=new THREE.CircleGeometry(TABLE.pocketRadius*.87,24);
  const leatherLip=new THREE.TorusGeometry(TABLE.pocketRadius*.97,.041,8,32);
  const brassLip=new THREE.TorusGeometry(TABLE.pocketRadius*1.09,.025,6,24,Math.PI*.75);
  for(let i=0;i<TABLE.pockets.length;i++){
    const p=TABLE.pockets[i];mesh(pocketGeo,m.leather,p.x,y-.16,p.z,chassis);
    const dark=mesh(pocketBottom,m.pocket,p.x,y-.025,p.z,chassis);dark.rotation.x=-Math.PI/2;dark.castShadow=false;
    const rim=mesh(leatherLip,m.leather,p.x,y+.008,p.z,chassis);rim.rotation.x=-Math.PI/2;
    const trim=mesh(brassLip,m.brass,p.x,y+.021,p.z,chassis);trim.rotation.x=-Math.PI/2;trim.rotation.z=p.x<0?Math.PI*.63:-Math.PI*.37;
    // A narrow net bag is visible below the leather lip.
    const net=new THREE.Group();net.position.set(p.x,y-.3,p.z);chassis.add(net);
    for(let q=0;q<8;q++){const a=q*Math.PI/4;const cord=mesh(new THREE.CylinderGeometry(.007,.007,.3,4),m.ivory,Math.cos(a)*.22,-.13,Math.sin(a)*.22,net);cord.rotation.x=Math.sin(a)*.22;cord.rotation.z=-Math.cos(a)*.22;cord.castShadow=false;}
    const lower=mesh(new THREE.TorusGeometry(.19,.009,4,16),m.ivory,0,-.27,0,net);lower.rotation.x=Math.PI/2;lower.castShadow=false;
  }
  // Quiet cloth markings; no luminous overlays.
  const chalkMat=new THREE.LineBasicMaterial({color:0xc5c5a2,transparent:true,opacity:.24});
  const baulk=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-TABLE.feltWidth*.48,y+.006,1.33),new THREE.Vector3(TABLE.feltWidth*.48,y+.006,1.33)]),chalkMat);chassis.add(baulk);
  const dPoints=[];for(let i=0;i<=32;i++){const a=i/32*Math.PI;dPoints.push(new THREE.Vector3(Math.cos(a)*.58,y+.007,1.33+Math.sin(a)*.58));}chassis.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(dPoints),chalkMat));
  const spotMat=new THREE.MeshBasicMaterial({color:0xb3b69a,transparent:true,opacity:.3,depthWrite:false});
  for(const zz of [-1.95,-.9,0,1.33]){const s=mesh(new THREE.CircleGeometry(.018,8),spotMat,0,y+.008,zz,chassis);s.rotation.x=-Math.PI/2;s.castShadow=false;}
  // Turned legs, worn brass collars, timber braces and practical dolly wheels.
  const legProfile=[new THREE.Vector2(.12,.26),new THREE.Vector2(.16,.31),new THREE.Vector2(.16,.35),new THREE.Vector2(.12,.39),new THREE.Vector2(.10,.48),new THREE.Vector2(.14,.59),new THREE.Vector2(.18,.64),new THREE.Vector2(.19,.70),new THREE.Vector2(.16,.74),new THREE.Vector2(.13,.86),new THREE.Vector2(.21,.98)];
  const legGeo=new THREE.LatheGeometry(legProfile,20),casters=[];
  const wheelGeo=new THREE.CylinderGeometry(.16,.16,.12,20);wheelGeo.rotateZ(Math.PI/2);
  const hubGeo=new THREE.CylinderGeometry(.07,.07,.132,12);hubGeo.rotateZ(Math.PI/2);
  for(const x of [-1.48,1.48])for(const z of [-2.83,2.83]){
    mesh(legGeo,m.wood,x,0,z,chassis);
    mesh(new THREE.CylinderGeometry(.168,.168,.035,20),m.brass,x,.345,z,chassis);
    mesh(new THREE.CylinderGeometry(.15,.15,.035,20),m.darkWood,x,.60,z,chassis);
    const caster=new THREE.Group();caster.position.set(x,.17,z);chassis.add(caster);
    box(.21,.16,.29,m.blackMetal,0,.14,0,.02,caster);
    const wh=mesh(wheelGeo,m.rubber,0,0,.06,caster),hub=mesh(hubGeo,m.brass,0,0,.06,caster);
    casters.push({group:caster,wheel:wh,hub});
  }
  for(const z of [-2.83,2.83])box(2.96,.13,.16,m.darkWood,0,.67,z,.025,chassis);
  for(const x of [-1.48,1.48])box(.12,.12,5.66,m.darkWood,x,.53,0,.025,chassis);
  box(2.4,.13,.14,m.darkWood,0,.55,0,.025,chassis);
  // Maker's plaque and a chalk cube belong to the furniture, not the UI.
  box(.48,.13,.02,m.brass,0,1.16,l/2+.014,.01,chassis);
  box(.17,.13,.17,m.teal,w/2-.15,y+.17,1.92,.014,chassis);
  // Preserve all model detail while submitting static furniture once per material.
  // The felt shader uses its own plane coordinates; casters and balls stay animated.
  mergeStaticFurniture(THREE,chassis,new Set([cloth,...casters.map(c=>c.group)]));
  // Broad soft grounding plus separate hard-contact shadows under each ball.
  const tableShadow=mesh(new THREE.PlaneGeometry(w*1.42,l*1.21),m.shadow,0,.015,0,group);tableShadow.rotation.x=-Math.PI/2;tableShadow.castShadow=false;tableShadow.receiveShadow=false;tableShadow.renderOrder=1;
  const ballGeo=new THREE.SphereGeometry(TABLE.ballRadius,28,20);
  const ballMats={red:new THREE.MeshPhysicalMaterial({color:0xb92d22,roughness:.17,metalness:.025,clearcoat:.9,clearcoatRoughness:.08}),black:new THREE.MeshPhysicalMaterial({color:0x172321,roughness:.15,metalness:.02,clearcoat:1,clearcoatRoughness:.06}),white:new THREE.MeshPhysicalMaterial({color:0xf2e4c5,roughness:.18,metalness:0,clearcoat:.9,clearcoatRoughness:.07})};
  const ballSlots=[];
  for(let i=0;i<8;i++){
    const ball=mesh(ballGeo,ballMats.red,0,y+TABLE.ballRadius,0,chassis);ball.visible=false;
    const shadow=mesh(new THREE.PlaneGeometry(TABLE.ballRadius*3.4,TABLE.ballRadius*3.4),m.shadow,0,y+.012,0,chassis);shadow.rotation.x=-Math.PI/2;shadow.castShadow=false;shadow.receiveShadow=false;shadow.visible=false;shadow.renderOrder=2;
    const trailGeometry=new THREE.BufferGeometry();trailGeometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(24),3));
    const trail=new THREE.Line(trailGeometry,new THREE.LineBasicMaterial({color:0xbbbca2,transparent:true,opacity:.16,depthWrite:false}));trail.visible=false;trail.frustumCulled=false;chassis.add(trail);
    ballSlots.push({ball,shadow,trail,id:null,history:Array.from({length:8},()=>({x:0,z:0}))});
  }
  let wheelAngle=0;
  return {group,update(state,dt){
    group.position.set(state.position.x,state.position.y||0,state.position.z);group.rotation.y=state.yaw||0;
    chassis.rotation.x=state.tiltX||0;chassis.rotation.z=state.tiltZ||0;
    const c=Math.cos(state.yaw||0),s=Math.sin(state.yaw||0),vx=state.velocity.x*c-state.velocity.z*s,vz=state.velocity.x*s+state.velocity.z*c;
    const desired=Math.atan2(vx,vz);wheelAngle+=(state.speed||0)*dt/.16;
    for(const a of casters){let d=desired-a.group.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));if(state.speed>.08)a.group.rotation.y+=d*Math.min(1,dt*12);a.wheel.rotation.x=wheelAngle;a.hub.rotation.x=wheelAngle;}
    for(let i=0;i<ballSlots.length;i++){
      const slot=ballSlots[i],b=state.balls[i];
      if(!b){slot.ball.visible=slot.shadow.visible=slot.trail.visible=false;continue;}
      const pot=Number.isFinite(b.potProgress)?b.potProgress:0,visible=b.active||Number.isFinite(b.potProgress)&&pot<1;
      slot.ball.visible=visible;slot.shadow.visible=!!b.active;
      slot.ball.material=ballMats[b.type]||ballMats.red;
      slot.ball.position.set(b.x,y+TABLE.ballRadius-pot*.55,b.z);slot.ball.scale.setScalar(1-pot*.35);
      slot.ball.rotation.x+=(b.vz||0)*dt/TABLE.ballRadius;slot.ball.rotation.z-=(b.vx||0)*dt/TABLE.ballRadius;
      slot.shadow.position.set(b.x,y+.013,b.z);
      if(slot.id!==b.id){slot.id=b.id;for(const h of slot.history){h.x=b.x;h.z=b.z;}}
      const h=slot.history;for(let k=h.length-1;k>0;k--){h[k].x=h[k-1].x;h[k].z=h[k-1].z;}h[0].x=b.x;h[0].z=b.z;
      slot.trail.visible=b.active&&Math.hypot(b.vx||0,b.vz||0)>1.1;
      if(slot.trail.visible){const a=slot.trail.geometry.attributes.position;for(let k=0;k<h.length;k++)a.setXYZ(k,h[k].x,y+.018,h[k].z);a.needsUpdate=true;}
    }
  },dispose(){scene.remove(group);disposeTree(group);for(const t of m.textures)t.dispose();}};
}

function roundedBox(THREE,w,h,d,r){
  const a=w/2,b=d/2,s=new THREE.Shape();r=Math.min(r,a*.4,b*.4,h*.4);
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
  const g=new THREE.ExtrudeGeometry(s,{depth:h-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:2,curveSegments:3,steps:1});g.rotateX(-Math.PI/2);g.translate(0,-h/2+r,0);return g;
}

function mergeStaticFurniture(THREE,parent,excluded){
  parent.updateMatrixWorld(true);
  const inverse=new THREE.Matrix4().copy(parent.matrixWorld).invert(),batches=new Map(),oldGeometry=new Set();
  parent.traverse(object=>{
    if(!object.isMesh||Array.isArray(object.material))return;
    for(let p=object;p&&p!==parent;p=p.parent)if(excluded.has(p))return;
    const key=object.material.uuid+':'+object.castShadow+':'+object.receiveShadow+':'+object.renderOrder;
    let batch=batches.get(key);if(!batch){batch={material:object.material,cast:object.castShadow,receive:object.receiveShadow,renderOrder:object.renderOrder,meshes:[],pieces:[],count:0};batches.set(key,batch);}
    const transform=new THREE.Matrix4().multiplyMatrices(inverse,object.matrixWorld);
    const geometry=object.geometry.index?object.geometry.toNonIndexed():object.geometry.clone();geometry.applyMatrix4(transform);
    batch.pieces.push(geometry);batch.meshes.push(object);batch.count+=geometry.attributes.position.count;oldGeometry.add(object.geometry);
  });
  for(const batch of batches.values()){
    const positions=new Float32Array(batch.count*3),normals=new Float32Array(batch.count*3),uvs=new Float32Array(batch.count*2);let offset=0;
    for(const geometry of batch.pieces){const p=geometry.attributes.position,n=geometry.attributes.normal,uv=geometry.attributes.uv;positions.set(p.array,offset*3);if(n)normals.set(n.array,offset*3);if(uv)uvs.set(uv.array,offset*2);offset+=p.count;geometry.dispose();}
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.BufferAttribute(normals,3));geometry.setAttribute('uv',new THREE.BufferAttribute(uvs,2));geometry.computeBoundingSphere();
    const merged=new THREE.Mesh(geometry,batch.material);merged.name='Static table '+batch.material.uuid.slice(0,8);merged.castShadow=batch.cast;merged.receiveShadow=batch.receive;merged.renderOrder=batch.renderOrder;parent.add(merged);
    for(const object of batch.meshes)object.removeFromParent();
  }
  const retained=new Set();parent.traverse(object=>{if(object.geometry)retained.add(object.geometry);});for(const geometry of oldGeometry)if(!retained.has(geometry))geometry.dispose();
}
