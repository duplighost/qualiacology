import { makeArtTools } from './art-geometry.js';

// All geometry, clothing profiles and animation below are original to this project.
export function createRider(THREE, options = {}) {
  const art = makeArtTools(THREE);
  const group = new THREE.Group();
  group.name = `worker-${options.name || options.role || 'rider'}`;
  const role = String(options.role || 'player').toLowerCase();
  const heavy = role.includes('heavy'), light = role.includes('light'), tall = role.includes('tall');
  const bodyWidth = heavy ? 1.19 : light ? 0.91 : tall ? 0.96 : 1;
  const bodyHeight = tall ? 1.11 : light ? 0.93 : heavy ? 1.02 : 1;
  const jacket = options.color || (heavy ? '#294f64' : light ? '#7fa99a' : tall ? '#e0c99e' : '#e86439');
  const trim = heavy ? '#bdc3b3' : light ? '#d7d7b8' : '#d7c6a6';
  const trousers = tall ? '#574243' : light ? '#67544b' : '#263a48';
  const skin = heavy ? '#ad7a55' : light ? '#be916b' : tall ? '#8e604b' : '#b88661';
  const bones = [], skinnedParts = [], indexes = {};
  const resources = [];

  function part(name, build) {
    const index = bones.length;
    const bone = new THREE.Bone(); bone.name = name;
    bones.push(bone); indexes[name] = index;
    const pieces = [];
    build(pieces);
    for (const g of pieces) {
      const count = g.attributes.position.count;
      const indices = new Uint16Array(count * 4), weights = new Float32Array(count * 4);
      for (let i = 0; i < count; i++) { indices[i * 4] = index; weights[i * 4] = 1; }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(indices, 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
      skinnedParts.push(g);
    }
  }
  function ellipsoid(bucket, x, y, z, rx, ry, rz, color, width = 10, height = 7) {
    const g = new THREE.SphereGeometry(1, width, height); g.scale(rx, ry, rz);
    return art.add(bucket, g, color, x, y, z);
  }

  part('pelvis', b => {
    art.add(b, art.loft([[-.19,.16,.105],[-.13,.20,.13],[-.015,.20,.135],[.04,.185,.12]], 14), trousers);
    art.add(b, art.loft([[.015,.192,.127],[.055,.19,.127]], 14), '#202b30');
    art.box(b, 0, .037, .133, .055, .027, .012, '#ad9e7f');
    for (const side of [-1,1]) {
      art.box(b, side*.12, -.075, -.122, .104, .105, .013, '#314451');
      art.box(b, side*.15, -.09, -.131, .003, .09, .004, '#647078');
    }
  });
  part('torso', b => {
    art.add(b, art.loft([[0,.185,.13],[.05,.193,.14],[.19,.216,.15],[.36,.245,.151],[.43,.267,.137],[.49,.155,.105],[.51,.105,.09]], 16), jacket,0,0,0,0,0,0,.05);
    art.add(b, art.loft([[-.015,.19,.135],[.035,.199,.143]], 14), '#334752');
    art.box(b, 0,.24,.151,.014,.40,.007,'#38434a');
    art.box(b, -.105,.315,.152,.094,.095,.012,jacket);
    art.box(b, .105,.315,.152,.094,.095,.012,jacket);
    art.box(b, -.105,.366,.16,.104,.025,.013,trim);
    art.box(b, .105,.366,.16,.104,.025,.013,trim);
    art.box(b, 0,.392,-.153,.395,.044,.013,trim);
    art.box(b, -.125,.19,-.15,.065,.055,.01,'#bd7952');
    art.add(b, art.loft([[.47,.11,.095],[.545,.105,.092]], 12), '#334752');
  });
  part('head', b => {
    art.add(b, new THREE.CylinderGeometry(.049,.054,.095,10), skin,0,.016,0);
    art.add(b, art.loft([[.03,.05,.063,0,.012],[.075,.071,.077,0,.006],[.145,.09,.084],[.21,.087,.08],[.265,.068,.063],[.28,.018,.025]], 14), skin);
    ellipsoid(b, -.091,.145,.0,.018,.031,.019,skin);
    ellipsoid(b, .091,.145,.0,.018,.031,.019,skin);
    const hair = new THREE.SphereGeometry(.1,14,9,0,Math.PI*2,0,Math.PI*.62);
    const hp=hair.attributes.position;
    for(let i=0;i<hp.count;i++) { const x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i); const k=1+.075*Math.sin(x*79+z*63+y*51); hp.setXYZ(i,x*k,y*.83*k,z*k); }
    hair.computeVertexNormals();
    art.add(b,hair,heavy?'#2c2a27':light?'#443027':'#302b29',0,.219,-.013);
    ellipsoid(b,-.052,.242,.055,.046,.031,.033,'#352c27');
    ellipsoid(b,.011,.264,.044,.052,.029,.036,'#393029');
    ellipsoid(b,.055,.241,.03,.035,.036,.041,'#302923');
    ellipsoid(b,0,.135,.085,.018,.027,.029,skin,7,5);
    for(const side of [-1,1]) {
      ellipsoid(b,side*.035,.17,.077,.013,.0045,.006,'#292a27',7,4);
      art.box(b,side*.035,.184,.079,.028,.006,.006,'#4a3429');
    }
    art.box(b,0,.096,.077,.032,.004,.006,'#805442');
  });

  for (const side of ['L','R']) {
    part(`thigh${side}`, b => {
      art.add(b,art.loft([[0,.112,.105],[.13,.116,.108],[.38,.106,.095],[.68,.096,.09],[1,.087,.085]],12),trousers);
      art.box(b,.1,.3,.016,.018,.25,.10,side==='L'?'#43515a':'#334650');
    });
    part(`shin${side}`, b => {
      ellipsoid(b,0,0,0,.089,.091,.087,trousers,10,7);
      art.add(b,art.loft([[0,.088,.084],[.17,.091,.087],[.46,.078,.079],[.83,.064,.067],[1,.071,.075]],12),trousers);
      art.box(b,0,.11,.086,.12,.15,.016,'#31404a');
      art.add(b,art.loft([[.9,.071,.075],[1,.075,.078]],12),'#738080');
    });
    part(`boot${side}`, b => {
      art.add(b,art.loft([[0,.091,.159,0,.036],[.028,.093,.16,0,.036],[.045,.09,.156,0,.036]],14),'#272d2e');
      art.add(b,art.loft([[.04,.084,.151,0,.037],[.08,.083,.147,0,.035],[.14,.07,.097,0,-.01],[.18,.064,.073,0,-.03]],14),'#66584b');
      art.box(b,0,.15,-.035,.10,.07,.09,'#756451');
      for(let j=0;j<4;j++)art.box(b,0,.131-j*.009,.015+j*.026,.09,.006,.008,'#b5a88a');
      art.box(b,0,.052,.179,.117,.027,.012,'#9f947a');
    });
    part(`upperArm${side}`, b => {
      art.add(b,art.loft([[-.30,.038,.038],[-.19,.079,.077],[-.06,.103,.098],[.14,.105,.10],[.50,.086,.09],[.83,.072,.078],[1.04,.074,.078]],12),jacket);
      art.add(b,art.loft([[.76,.075,.08],[.89,.076,.081]],12),trim);
    });
    part(`forearm${side}`, b => {
      ellipsoid(b,0,0,0,.073,.077,.074,'#334650',10,7);
      art.add(b,art.loft([[0,.074,.076],[.14,.077,.079],[.35,.062,.065],[.75,.045,.047],[1,.04,.042]],12),'#334650');
      art.add(b,art.loft([[.82,.046,.048],[.94,.048,.05]],12),trim);
    });
    part(`hand${side}`, b => {
      art.add(b,art.loft([[0,.039,.027],[.035,.047,.03],[.09,.045,.026],[.13,.03,.021]],10),'#bba98b');
      ellipsoid(b,side==='L'?.049:-.049,.041,.008,.018,.037,.017,'#b6a181',7,5);
      for(let j=0;j<3;j++)art.box(b,-.025+j*.022,.095,.026,.003,.045,.003,'#897f6b');
    });
  }

  const bodyGeometry=art.merge(skinnedParts,true);
  bodyGeometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),2.3);
  const bodyMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:.02});
  const body=new THREE.SkinnedMesh(bodyGeometry,bodyMaterial);
  for(const bone of bones)body.add(bone);
  const skeleton=new THREE.Skeleton(bones);
  body.bind(skeleton);
  body.castShadow=true; body.receiveShadow=true; body.frustumCulled=false;
  group.add(body); resources.push(bodyGeometry,bodyMaterial,skeleton);

  const deckPieces=[];
  const deckShape=new THREE.Shape();
  deckShape.moveTo(-.23,-.56); deckShape.lineTo(.23,-.56); deckShape.lineTo(.29,-.48); deckShape.lineTo(.29,.47); deckShape.lineTo(.23,.56); deckShape.lineTo(-.23,.56); deckShape.lineTo(-.29,.47); deckShape.lineTo(-.29,-.48); deckShape.closePath();
  const deckGeo=new THREE.ExtrudeGeometry(deckShape,{depth:.065,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.012,bevelThickness:.009});
  deckGeo.rotateX(Math.PI/2);
  art.add(deckPieces,deckGeo,'#bda463',0,.196,0);
  art.box(deckPieces,0,.198,0,.49,.014,.91,'#474c47');
  for(const x of [-.235,.235])art.box(deckPieces,x,.125,0,.04,.06,.96,'#424e51');
  for(const z of [-.38,.38]){
    art.box(deckPieces,0,.105,z,.57,.045,.08,'#798682');
    for(const x of [-.22,.22])art.add(deckPieces,new THREE.CylinderGeometry(.014,.014,.012,7),'#b8bdad',x,.213,z);
  }
  for(const z of [-.545,.545]){
    art.beam(deckPieces,[-.16,.23,z],[.16,.23,z],.015,'#737d73',7);
    art.beam(deckPieces,[-.16,.195,z],[-.16,.23,z],.012,'#737d73',6);
    art.beam(deckPieces,[.16,.195,z],[.16,.23,z],.012,'#737d73',6);
  }
  const deckGeometry=art.merge(deckPieces);
  const hardMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.22});
  const deck=new THREE.Mesh(deckGeometry,hardMaterial);deck.castShadow=true;deck.receiveShadow=true;group.add(deck);
  resources.push(deckGeometry,hardMaterial);
  const wheelPieces=[];
  for(const side of [-1,1]){
    art.add(wheelPieces,new THREE.CylinderGeometry(.076,.076,.085,16,1),'#303a3c',side*.268,0,0,0,0,Math.PI/2);
    art.add(wheelPieces,new THREE.CylinderGeometry(.042,.042,.09,12,1),'#929c8d',side*.27,0,0,0,0,Math.PI/2);
    art.add(wheelPieces,new THREE.CylinderGeometry(.014,.014,.096,8,1),'#424d4d',side*.27,0,0,0,0,Math.PI/2);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      art.add(wheelPieces,new THREE.SphereGeometry(.006,5,4),'#d1c8a9',side*.318,Math.cos(a)*.028,Math.sin(a)*.028);
    }
  }
  const wheelGeometry=art.merge(wheelPieces);resources.push(wheelGeometry);
  const wheels=[];
  for(const z of [-.38,.38]){const wheel=new THREE.Mesh(wheelGeometry,hardMaterial);wheel.position.set(0,.076,z);wheel.castShadow=true;group.add(wheel);wheels.push(wheel);}

  const Y=new THREE.Vector3(0,1,0),a=new THREE.Vector3(),b=new THREE.Vector3(),dir=new THREE.Vector3();
  let smoothedCharge=0,smoothedSteer=0,smoothedTuck=0,smoothedAck=0,smoothedLook=0,wheelAngle=0,smoothedImpact=0;
  function boneAt(name,pos,scale=[1,1,1],rotation=0){const bone=bones[indexes[name]];bone.position.copy(pos);bone.quaternion.setFromAxisAngle(Y,rotation);bone.scale.set(...scale);}
  function segment(name,start,end,width=1){const bone=bones[indexes[name]];bone.position.copy(start);dir.copy(end).sub(start);const len=dir.length();bone.quaternion.setFromUnitVectors(Y,dir.normalize());bone.scale.set(width,len,width);}
  function kneeBetween(hip,ankle,length,bendSide=1){
    const mid=hip.clone().add(ankle).multiplyScalar(.5),delta=ankle.clone().sub(hip),distance=delta.length();
    const bend=new THREE.Vector3(bendSide*.55,.8,1);
    bend.addScaledVector(delta,-bend.dot(delta)/(distance*distance)).normalize();
    return mid.addScaledVector(bend,Math.sqrt(Math.max(.003,length*length-distance*distance*.25)));
  }
  function update(state={},dt=1/60){
    const t=Number(state.time)||0,speed=Math.abs(Number(state.speed)||0),grounded=state.grounded!==false;
    const blend=1-Math.exp(-Math.min(.1,dt)*16);
    smoothedCharge+=(Math.max(0,Math.min(1,Number(state.charge)||0))-smoothedCharge)*blend;
    smoothedSteer+=((Number(state.steer)||0)-smoothedSteer)*blend;
    smoothedTuck+=((state.tuck?1:0)-smoothedTuck)*blend;
    smoothedAck+=(Math.max(0,Math.min(1,Number(state.acknowledgement)||0))-smoothedAck)*blend;
    smoothedLook+=(Math.max(-1,Math.min(1,Number(state.lookSide)||0))-smoothedLook)*blend;
    smoothedImpact=Math.max(smoothedImpact*Math.exp(-dt*11),Math.min(1,Number(state.impact)||0));
    const q=smoothedCharge,lean=smoothedSteer,air=grounded?0:1,tuck=smoothedTuck*(1-q);
    const acknowledgement=smoothedAck*(1-q*.72)*(1-Math.min(1,Math.abs(lean))*.6)*(grounded?1:.3);
    const breath=Math.sin(t*1.85+(heavy?.5:light?1.1:tall?1.7:0))*.004*(1-q*.5);
    const vibration=grounded?Math.sin(t*19+speed)*Math.min(.008,speed*.0003):0;
    const landingDepth=heavy?.095:light?.06:.075;
    const hip=new THREE.Vector3(lean*.17,(.985-q*.34-tuck*.16-smoothedImpact*landingDepth+vibration)*bodyHeight,.025+q*.07+tuck*.045);
    const shoulder=hip.clone().add(new THREE.Vector3(lean*.14,(.465-q*.07-tuck*.045)*bodyHeight+breath,.045+q*.235+tuck*.155+air*.07));
    boneAt('pelvis',hip,[bodyWidth,bodyHeight,1],-lean*.08);
    segment('torso',hip,shoulder,bodyWidth);
    // Torso profile is authored at 0.51 m rather than unit length.
    bones[indexes.torso].scale.y/= .51;
    const neck=shoulder.clone().add(new THREE.Vector3(0,.035*bodyHeight,.0));
    boneAt('head',neck,[bodyWidth,bodyHeight,1],-lean*.24+Math.sin(t*.47)*.035+smoothedLook*acknowledgement*.46);
    for(let i=0;i<2;i++){
      const side=i===0?'L':'R',sign=i===0?-1:1;
      const foot=new THREE.Vector3(sign*.15,.208,i===0?.24:-.245);
      const ankle=foot.clone().add(new THREE.Vector3(0,.145,-.025));
      const hipJoint=hip.clone().add(new THREE.Vector3(sign*.125*bodyWidth,-.065*bodyHeight,0));
      const knee=kneeBetween(hipJoint,ankle,.405*bodyHeight,sign);
      segment(`thigh${side}`,hipJoint,knee,bodyWidth);
      segment(`shin${side}`,knee,ankle,bodyWidth);
      boneAt(`boot${side}`,foot,[1,1,1],sign*.16-lean*.06);
      const shoulderJoint=shoulder.clone().add(new THREE.Vector3(sign*.235*bodyWidth,-.087,0));
      const reach=light?.18:tall?.19:.15;
      const hand=hip.clone().add(new THREE.Vector3(sign*(.47-tuck*.18+air*reach)-lean*(.18-tuck*.07),.16-q*.13-tuck*.1+air*.14,.14+q*.14+tuck*.20+(i===0?.08:-.08)));
      const greeting=sign===(smoothedLook<0?-1:1)?acknowledgement:0;
      hand.y+=greeting*.24;hand.x-=sign*greeting*.055;hand.z+=greeting*.085;
      const elbow=shoulderJoint.clone().lerp(hand,.5).add(new THREE.Vector3(sign*.10,0,-.055));
      segment(`upperArm${side}`,shoulderJoint,elbow,bodyWidth);
      segment(`forearm${side}`,elbow,hand,bodyWidth);
      const palm=hand.clone().add(new THREE.Vector3(sign*.025,-.1+greeting*.13,.035+greeting*.05));
      segment(`hand${side}`,hand,palm,bodyWidth);
      bones[indexes[`hand${side}`]].scale.y/= .13;
    }
    wheelAngle-=speed*dt/.076;
    for(const wheel of wheels)wheel.rotation.x=wheelAngle;
    group.userData.pose={charge:q,steer:lean,tuck:smoothedTuck,acknowledgement,lookSide:smoothedLook,grounded,drawCalls:4};
  }
  update({time:0,grounded:true,charge:0,speed:0,steer:0},1/60);
  const triangles=(bodyGeometry.attributes.position.count+deckGeometry.attributes.position.count+wheelGeometry.attributes.position.count*2)/3;
  group.userData.artStats={triangles,drawCalls:4,bones:bones.length,original:true};
  return {group,update,dispose(){for(const r of resources)r.dispose?.();group.removeFromParent();},stats:group.userData.artStats};
}
