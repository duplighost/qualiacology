import * as THREE from '../vendor/three.module.js';
import {paperMaterial,flatMaterial,disposeGroup} from './materials.js';

const UP=new THREE.Vector3(0,1,0),X=new THREE.Vector3(1,0,0);
const smooth=(a,b,x)=>{const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};

function polygon(points, depth=.025) {
  const s=new THREE.Shape();points.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));s.closePath();
  return new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:8});
}

function shellGeometry() {
  const rings=[[-1.43,.28],[-1.27,.7],[-.8,.96],[-.15,1.08],[.53,1.02],[1.12,.83],[1.43,.39]];
  const count=24,pos=[],uv=[],idx=[];
  for(let r=0;r<rings.length;r++)for(let i=0;i<=count;i++){
    const a=-Math.PI*.65+i/count*Math.PI*1.3;
    const [y,rad]=rings[r];
    const z=Math.cos(a)*rad*1.02;
    pos.push(Math.sin(a)*rad*1.18,y+(i%3===0?.015:0),z);
    uv.push(i/count,r/(rings.length-1));
  }
  for(let r=0;r<rings.length-1;r++)for(let i=0;i<count;i++){
    const a=r*(count+1)+i,b=a+count+1;
    idx.push(a,b,a+1,b,b+1,a+1);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  return g;
}

export function createHead(scene) {
  const root=new THREE.Group();root.name='crafted-paper-head';scene.add(root);
  const body=new THREE.Group();root.add(body);
  const mats={
    cream:paperMaterial('#f4dfb7',{seed:4}),blue:paperMaterial('#2450c2',{seed:11}),
    navy:paperMaterial('#172b56',{seed:16}),hair:paperMaterial('#e98329',{seed:21}),
    hairLight:paperMaterial('#f4ab49',{seed:29}),red:paperMaterial('#b63339',{seed:31}),
    coral:paperMaterial('#e26343',{seed:34}),white:paperMaterial('#fbefd2',{seed:38}),
    inside:paperMaterial('#9c7144',{seed:42}),stripe:paperMaterial('#cf5838',{seed:46,striped:true}),
    scar:paperMaterial('#b49868',{seed:72}),ink:flatMaterial('#182739'),wood:flatMaterial('#c69b57'),
    blush:paperMaterial('#dc8d65',{seed:15})
  };
  const sphere=new THREE.SphereGeometry(1,16,10),box=new THREE.BoxGeometry(1,1,1);
  const mesh=(geometry,material,parent=body)=>{const m=new THREE.Mesh(geometry,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
  const ball=(material,pos,scale,parent=body)=>{const m=mesh(sphere,material,parent);m.position.set(...pos);m.scale.set(...scale);return m;};
  const block=(material,pos,scale,rotation=0,parent=body)=>{const m=mesh(box,material,parent);m.position.set(...pos);m.scale.set(...scale);m.rotation.z=rotation;return m;};
  const rod=(a,b,r=.035,material=mats.wood,parent=body)=>{
    const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),dir=vb.clone().sub(va);
    const m=mesh(new THREE.CylinderGeometry(r,r,dir.length(),6),material,parent);
    m.position.copy(va.add(vb).multiplyScalar(.5));m.quaternion.setFromUnitVectors(UP,dir.normalize());return m;
  };
  // Irregular open-backed paper mask, not a textured sphere.
  mesh(shellGeometry(),mats.cream);
  const insideMask=mesh(shellGeometry(),mats.inside);insideMask.scale.set(.966,.975,.96);insideMask.position.z=-.035;
  // Cobalt side cheek plates give the carcass a painted-paper silhouette.
  for(const side of [-1,1]){
    const plate=mesh(polygon([[0,-.94],[.42,-.68],[.5,.35],[.18,1.02],[-.14,.68],[-.1,-.45]],.035),mats.blue);
    plate.position.set(side*1.02,0,.13);plate.scale.x=side;plate.rotation.y=side*.88;
    const blush=ball(mats.blush,[side*.72,-.27,.83],[.36,.22,.035]);blush.rotation.z=side*.11;
    // Layered shell seams: physical narrow strips with a darker printed edge.
    for(let k=0;k<3;k++){
      const seam=block(mats.coral,[side*(.86+k*.07),-.62+k*.38,.58],[.018,.32,.012],side*.12);
      seam.rotation.y=side*.38;
    }
    const ear=mesh(polygon([[0,-.35],[.24,-.21],[.3,.18],[.09,.37],[-.04,.15]],.08),mats.coral);
    ear.position.set(side*1.17,.12,-.02);ear.scale.x=side;ear.rotation.y=side*.5;
    rod([side*1.08,-.1,-.2],[side*.42,-.94,-.71],.04);
    rod([side*1.08,.8,-.2],[side*.52,1.07,-.68],.04);
  }
  // Hollow interior ribs remain visible when the rear paper shell opens.
  for(let y=-.75;y<1.1;y+=.55){
    const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-.98,y,-.23),new THREE.Vector3(-.7,y,-.8),new THREE.Vector3(0,y,-1),new THREE.Vector3(.7,y,-.8),new THREE.Vector3(.98,y,-.23)]);
    mesh(new THREE.TubeGeometry(curve,16,.034,5,false),mats.wood);
  }
  rod([0,-1.2,-.6],[0,1.2,-.6],.045);
  // Narrow painted eyes, offset lids, an angular long nose and folded lips.
  for(const side of [-1,1]){
    const eye=mesh(polygon([[-.3,0],[-.13,.14],[.12,.13],[.3,.015],[.11,-.085],[-.13,-.07]],.02),mats.white);
    eye.position.set(side*.45,.35,.98);eye.rotation.y=side*.19;eye.rotation.z=side*-.07;
    ball(mats.ink,[side*.45+.035,.37,1.035],[.078,.108,.025]);
    const brow=mesh(polygon([[-.34,0],[-.17,.14],[.27,.13],[.32,.025],[.04,.035],[-.23,-.035]],.03),mats.navy);
    brow.position.set(side*.46,side<0?.61:.66,.955);brow.rotation.z=side<0?-.1:.16;brow.rotation.y=side*.18;
    const lid=block(mats.cream,[side*.45,.475,1.0],[.53,.045,.038],side*-.1);lid.rotation.y=side*.15;
  }
  const noseG=new THREE.BufferGeometry();
  const nv=[-.14,.47,1.02,.14,.44,1.02,-.17,-.25,1.15,.21,-.22,1.13,.08,-.12,1.82];
  noseG.setAttribute('position',new THREE.Float32BufferAttribute(nv,3));noseG.setIndex([0,1,4,1,3,4,3,2,4,2,0,4,0,2,3,0,3,1]);noseG.computeVertexNormals();
  mesh(noseG,mats.coral);
  ball(mats.red,[-.11,-.22,1.2],[.07,.035,.04]);ball(mats.red,[.18,-.21,1.2],[.055,.035,.04]);
  const mouth=mesh(polygon([[-.58,0],[-.26,.075],[.03,.025],[.3,.11],[.61,.12],[.44,-.09],[.11,-.17],[-.23,-.13]],.025),mats.red);
  mouth.position.set(0,-.68,.94);mouth.rotation.z=.025;
  const mouthline=mesh(polygon([[-.47,0],[-.1,-.026],[.24,.025],[.5,.085],[.24,-.018],[-.1,-.065]],.012),mats.navy);
  mouthline.position.set(0,-.69,.978);
  const lowerlip=mesh(polygon([[-.32,0],[.04,-.045],[.35,.055],[.14,-.08],[-.1,-.1]],.018),mats.coral);lowerlip.position.set(0,-.81,.95);
  // Long chin plane and deliberately asymmetrical folded orange hair.
  const chin=mesh(polygon([[-.5,.14],[.45,.14],[.29,-.17],[-.24,-.24]],.04),mats.white);chin.position.set(0,-1.11,.64);chin.rotation.x=.33;
  const hairShapes=[
    {p:[[-1.02,0],[-.9,.53],[-.49,.92],[-.66,.25],[-.2,.68],[-.32,.09]],x:-.18,y:1.03,z:.12,rz:-.12},
    {p:[[-.55,.04],[-.31,.74],[.14,.93],[.04,.37],[.67,.7],[.38,.04]],x:.12,y:1.23,z:-.12,rz:.18},
    {p:[[-.12,0],[.19,.57],[.75,.72],[.51,.28],[.95,.21],[.48,-.12]],x:.29,y:1.02,z:.04,rz:-.09}
  ];
  for(let i=0;i<hairShapes.length;i++){
    const h=hairShapes[i],m=mesh(polygon(h.p,.13),i===1?mats.hairLight:mats.hair);m.position.set(h.x,h.y,h.z);m.rotation.z=h.rz;m.rotation.x=-.28+i*.08;
  }
  const fringe=mesh(polygon([[-1.02,0],[-.57,.22],[-.1,.26],[.35,.43],[.9,.19],[.86,-.04],[.31,.12],[-.14,.02],[-.51,-.09]],.05),mats.hair);
  fringe.position.set(0,1.0,.65);fringe.rotation.x=-.21;
  // Thin hand-drawn hatching is physical ink, readable at close scale.
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const h=block(mats.navy,[side*(.69+i*.045),-.4-i*.035,.78-i*.015],[.012,.15,.008],side*-.6);
    h.rotation.y=side*.25;
  }

  const fins=[];
  for(const side of [-1,1]){
    const hinge=new THREE.Group();hinge.position.set(side*1.02,-.12,-.24);body.add(hinge);
    const panel=mesh(polygon([[0,-1.1],[1.91,-1.42],[1.84,-.35],[1.62,.75],[.63,1.15],[0,.8]],.055),mats.blue,hinge);panel.scale.x=side;
    const lining=mesh(polygon([[.04,-1.02],[1.82,-1.33],[1.76,-.34],[1.55,.7],[.61,1.08],[.04,.76]],.018),mats.stripe,hinge);lining.scale.x=side;lining.position.z=.065;
    rod([side*.1,-.9,.1],[side*1.73,-1.24,.1],.035,mats.wood,hinge);
    rod([side*.1,-.86,.1],[side*1.49,.62,.1],.035,mats.wood,hinge);
    rod([side*.1,-.85,.1],[side*.6,.96,.1],.035,mats.wood,hinge);
    const skid=block(mats.coral,[side*1.27,-1.38,.11],[1.18,.085,.22],side*-.12,hinge);
    fins.push({hinge,side,skid});
  }

  const scars=[];
  for(let i=0;i<9;i++){
    const side=i%2?1:-1,x=side*(.43+(i%3)*.14),y=-.94+Math.floor(i/3)*.72,z=Math.sqrt(Math.max(.15,1-x*x))+.02;
    const scar=mesh(polygon([[-.12,.06],[.04,.1],[.13,-.015],[.02,-.08],[-.1,-.04]],.013),mats.scar);
    scar.position.set(x,y,z);scar.rotation.z=i*.67;scar.rotation.y=side*.2;scar.visible=false;scars.push(scar);
  }

  // Tiny recognisable passenger figures use instancing rather than dozens of draw calls.
  const riderGroup=new THREE.Group();body.add(riderGroup);
  const maxRiders=40;
  const riderBody=new THREE.InstancedMesh(box,flatMaterial('#ffffff'),maxRiders*3);
  const riderHeads=new THREE.InstancedMesh(new THREE.SphereGeometry(.095,8,6),flatMaterial('#ffffff'),maxRiders);
  riderGroup.add(riderBody,riderHeads);riderBody.castShadow=riderHeads.castShadow=true;
  riderBody.count=riderHeads.count=0;riderBody.frustumCulled=riderHeads.frustumCulled=false;
  const obj=new THREE.Object3D(),color=new THREE.Color();
  const coatColors=['#bf533b','#2e6c77','#e2ae48','#ece0bd','#4c4365'];
  const skinColors=['#d9a274','#825d40','#b87f58','#e7ba8e'];
  const rollQ=new THREE.Quaternion(),uprightQ=new THREE.Quaternion(),targetQ=new THREE.Quaternion(),euler=new THREE.Euler();
  let maxDamage=0,finishElapsed=0,lastRiderCount=-1;

  function update(dt,state,time) {
    const flap=THREE.MathUtils.clamp(state.flap||0,0,1);
    rollQ.setFromAxisAngle(X,state.rollAngle||0);
    euler.set(0,(state.yaw||0)*.3,(state.bank||0)*.22,'YXZ');uprightQ.setFromEuler(euler);
    targetQ.copy(rollQ).slerp(uprightQ,smooth(.015,.48,flap));
    body.quaternion.slerp(targetQ,1-Math.exp(-dt*(flap>.05?19:30)));
    for(const f of fins){
      f.hinge.rotation.y=f.side*(2.05*(1-smooth(.02,1,flap))+.035);
      f.hinge.rotation.z=f.side*(-.025+Math.sin(time*9+f.side)*.012*flap*(state.grounded?0.3:1));
    }
    maxDamage=Math.max(maxDamage,1-(state.integrity??1));
    scars.forEach((s,i)=>s.visible=maxDamage>(i+1)*.065);
    const finale=!!state.completed&&typeof state.endingTime==='number';
    finishElapsed=finale?(state.endingTime??finishElapsed+dt):0;
    const total=Math.min(maxRiders,Math.max(0,state.riders||0));
    const visible=Math.max(0,total-Math.floor(finishElapsed*9));
    riderHeads.count=visible;riderBody.count=visible*3;
    for(let i=0;i<visible;i++){
      const side=i%2?1:-1,col=Math.floor(i/2)%5,row=Math.floor(i/10);
      const x=side*(.6+col*.24)*(0.55+.45*flap), y=-.7+row*.25,z=-.37-row*.22;
      const bounce=Math.sin(time*6+i)*.012*flap;
      obj.position.set(x,y+.18+bounce,z);obj.scale.set(1,1,1);obj.rotation.set(0,0,0);obj.updateMatrix();riderHeads.setMatrixAt(i,obj.matrix);riderHeads.setColorAt(i,color.set(skinColors[i%skinColors.length]));
      obj.position.set(x,y-.02+bounce,z);obj.scale.set(.15,.24,.13);obj.updateMatrix();riderBody.setMatrixAt(i*3,obj.matrix);riderBody.setColorAt(i*3,color.set(coatColors[i%coatColors.length]));
      for(let leg=0;leg<2;leg++){obj.position.set(x+(leg?1:-1)*.046,y-.2,z+.035);obj.scale.set(.055,.18,.07);obj.updateMatrix();riderBody.setMatrixAt(i*3+leg+1,obj.matrix);riderBody.setColorAt(i*3+leg+1,color.set('#243b4c'));}
    }
    riderHeads.instanceMatrix.needsUpdate=riderBody.instanceMatrix.needsUpdate=true;
    if(visible!==lastRiderCount){if(riderHeads.instanceColor)riderHeads.instanceColor.needsUpdate=true;if(riderBody.instanceColor)riderBody.instanceColor.needsUpdate=true;lastRiderCount=visible;}
  }

  return {root,update,dispose(){disposeGroup(root);}};
}
