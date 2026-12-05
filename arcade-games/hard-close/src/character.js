// A compact authored worker: articulated limbs, force-sensitive posing, and hand IK.
export function createCharacter(THREE) {
  const group=new THREE.Group();group.name='worker';
  const meshes=[],geometries=[],materials=[];
  const keep=g=>(geometries.push(g),g);
  const material=(color,roughness=.82,metalness=0)=>{const m=new THREE.MeshStandardMaterial({color,roughness,metalness});materials.push(m);return m;};
  const cloth=material(0xef8b34),seam=material(0xf4b564),pants=material(0x173c4c),patch=material(0x304b4b),skin=material(0xc08f6c),ivory=material(0xfff0ce,.64),boot=material(0x14262d),sole=material(0x728079),metal=material(0x73837c,.5,.5);
  const sphere=keep(new THREE.SphereGeometry(1,12,9));
  const box=keep(new THREE.BoxGeometry(1,1,1));
  function mesh(geo,mat,parent,x,y,z,sx=1,sy=1,sz=1){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);meshes.push(m);return m;}
  function ellipsoid(mat,parent,x,y,z,sx,sy,sz){return mesh(sphere,mat,parent,x,y,z,sx,sy,sz);}
  function fixedBoxes(mat,parent,poses){
    const batch=new THREE.InstancedMesh(box,mat,poses.length),pose=new THREE.Object3D();
    poses.forEach(([x,y,z,sx,sy,sz],i)=>{pose.position.set(x,y,z);pose.scale.set(sx,sy,sz);pose.updateMatrix();batch.setMatrixAt(i,pose.matrix);});
    batch.instanceMatrix.needsUpdate=true;batch.castShadow=true;batch.receiveShadow=true;parent.add(batch);meshes.push(batch);return batch;
  }
  function cylinder(mat,parent,r1,r2,h,x=0,y=-h/2,z=0){return mesh(keep(new THREE.CylinderGeometry(r1,r2,h,10,1)),mat,parent,x,y,z);}
  function loft(rings){
    const p=[],indices=[],sides=12;
    rings.forEach(([y,w,d])=>{for(let i=0;i<sides;i++){const a=i/sides*Math.PI*2;p.push(Math.cos(a)*w,y,Math.sin(a)*d);}});
    for(let r=0;r<rings.length-1;r++)for(let i=0;i<sides;i++){const a=r*sides+i,b=r*sides+(i+1)%sides,c=a+sides,d=b+sides;indices.push(a,b,c,b,d,c);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setIndex(indices);geo.computeVertexNormals();return keep(geo);
  }
  const hips=new THREE.Group();hips.position.y=.88;group.add(hips);
  ellipsoid(pants,hips,0,.025,0,.175,.145,.125);
  mesh(loft([[.03,.157,.105],[.11,.17,.12],[.31,.213,.13],[.40,.235,.122],[.46,.142,.105]]),cloth,hips,0,0,0);
  mesh(box,patch,hips,0,.065,.115,.28,.042,.025);
  mesh(box,metal,hips,0,.068,.136,.045,.039,.014);
  mesh(box,patch,hips,0,.265,.132,.014,.33,.009);
  mesh(box,seam,hips,-.108,.29,.128,.105,.095,.014);
  mesh(box,patch,hips,-.108,.34,.134,.111,.012,.016);
  mesh(box,ivory,hips,.13,.37,.123,.065,.027,.012);
  // Large reflective seams read from the overhead camera without enlarging the body.
  fixedBoxes(ivory,hips,[[-.095,.285,-.131,.035,.255,.016],[.095,.285,-.131,.035,.255,.016],[0,.137,-.122,.294,.035,.016]]);
  fixedBoxes(patch,hips,[[-.186,.389,-.005,.075,.045,.20],[.186,.389,-.005,.075,.045,.20]]);
  cylinder(skin,hips,.067,.076,.105,0,.49,0);
  const head=new THREE.Group();head.position.set(0,.65,.015);hips.add(head);
  ellipsoid(skin,head,0,0,0,.125,.151,.116);
  ellipsoid(skin,head,0,-.009,.114,.036,.044,.043);
  ellipsoid(skin,head,-.124,-.002,0,.026,.044,.026);
  ellipsoid(skin,head,.124,-.002,0,.026,.044,.026);
  mesh(keep(new THREE.SphereGeometry(.159,16,8,0,Math.PI*2,0,Math.PI/2)),ivory,head,0,.049,-.007,1,.82,1);
  mesh(keep(new THREE.CylinderGeometry(.166,.17,.027,18)),ivory,head,0,.046,.008,1,1,1.1);
  mesh(box,patch,head,0,.082,.145,.042,.042,.01);
  function limb(parent,x,y,z,L1,L2,r1,r2,mat,hand=false){
    const a=new THREE.Group();a.position.set(x,y,z);parent.add(a);
    cylinder(mat,a,r1,r2,L1);
    ellipsoid(mat,a,0,0,0,r1*1.18,r1*1.2,r1*1.1);
    const b=new THREE.Group();b.position.y=-L1;a.add(b);
    ellipsoid(hand?patch:pants,b,0,0,.015,r2*1.12,r2*1.2,r2*1.1);
    cylinder(mat,b,r2,r2*.82,L2);
    const tip=new THREE.Group();tip.position.y=-L2;b.add(tip);
    if(hand){ellipsoid(ivory,tip,0,-.027,.008,.055,.073,.043);ellipsoid(ivory,tip,-Math.sign(x)*.043,-.005,.015,.025,.044,.023);cylinder(ivory,b,r2*.95,r2,.038,0,-L2+.015,0);}
    else{ellipsoid(boot,tip,0,-.034,.054,.083,.09,.154);mesh(box,sole,tip,0,-.098,.051,.15,.032,.267);mesh(box,ivory,b,0,-L2+.075,.061,.077,.021,.012);}
    return {a,b,tip,L1,L2};
  }
  const leftLeg=limb(hips,-.112,0,0,.39,.37,.091,.067,pants),rightLeg=limb(hips,.112,0,0,.39,.37,.091,.067,pants);
  const leftArm=limb(hips,-.222,.392,0,.285,.265,.077,.056,cloth,true),rightArm=limb(hips,.222,.392,0,.285,.265,.077,.056,cloth,true);
  rightArm.tip.name='right-glove-grip';leftArm.tip.name='left-glove-grip';leftLeg.tip.name='left-boot-ankle';rightLeg.tip.name='right-boot-ankle';
  const down=new THREE.Vector3(0,-1,0),dir=new THREE.Vector3(),bend=new THREE.Vector3(),elbow=new THREE.Vector3(),local=new THREE.Vector3(),target=new THREE.Vector3(),inv=new THREE.Quaternion();
  function solve(limb,t,hint){
    dir.copy(t).sub(limb.a.position);const raw=dir.length(),d=Math.max(.025,Math.min(raw,limb.L1+limb.L2-.002));dir.normalize();
    bend.copy(hint).addScaledVector(dir,-hint.dot(dir));if(bend.lengthSq()<.0001)bend.set(0,0,1);bend.normalize();
    const a=(limb.L1*limb.L1-limb.L2*limb.L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,limb.L1*limb.L1-a*a));
    elbow.copy(limb.a.position).addScaledVector(dir,a).addScaledVector(bend,h);
    local.copy(elbow).sub(limb.a.position).normalize();limb.a.quaternion.setFromUnitVectors(down,local);
    local.copy(t).sub(elbow).normalize();inv.copy(limb.a.quaternion).invert();local.applyQuaternion(inv);limb.b.quaternion.setFromUnitVectors(down,local);
  }
  const legHint=new THREE.Vector3(0,0,1),leftHint=new THREE.Vector3(-.7,0,-.5),rightHint=new THREE.Vector3(.7,0,-.5);
  let phase=0,clock=0,lastAttached=null,releasePose=0,yaw=0,initialized=false;
  const worldTarget=new THREE.Vector3(),hipInverse=new THREE.Quaternion(),legBendLocal=new THREE.Vector3(),footChain=new THREE.Quaternion(),footDesired=new THREE.Quaternion(),footAxis=new THREE.Vector3(1,0,0);
  function bodyTarget(x,y,z){target.set(x,y,z).sub(hips.position).applyQuaternion(hipInverse);return target;}
  return {group,
    update(p,state,dt){
      dt=Math.min(dt,.05);clock+=dt;const speed=Math.hypot(p.vx,p.vz),running=p.grounded&&speed>.4&&!p.slide;
      if(!initialized){yaw=p.yaw||0;initialized=true;}
      let delta=((p.yaw-yaw+Math.PI*3)%(Math.PI*2))-Math.PI;yaw+=delta*(1-Math.exp(-16*dt));
      group.position.set(p.x,p.y,p.z);group.rotation.y=yaw;
      if(lastAttached&&!p.attached)releasePose=.22;releasePose=Math.max(0,releasePose-dt);lastAttached=p.attached;
      if(running)phase+=speed*dt/3.5*Math.PI*2;
      const attached=!!p.attached,landing=p.landing||0,air=!p.grounded&&!attached,tension=attached?Math.min(1,speed/15):0;
      const h=attached?.58-tension*.025:p.slide?.35:air?.77:(running?.785:.88)-landing*.16+(running?Math.abs(Math.sin(phase))*.025:Math.sin(clock*2.2)*.005);
      hips.position.set(0,h,attached?-.10*tension:0);hips.rotation.set(attached?-.18-tension*.12:p.slide?1.05:running?.14:air?.055:0,0,Math.max(-.085,Math.min(.085,-delta*.08)));
      hipInverse.copy(hips.quaternion).invert();
      legBendLocal.copy(legHint).applyQuaternion(hipInverse);
      for(const [limb,side,offset] of [[leftLeg,-1,0],[rightLeg,1,Math.PI]]){
        const a=phase+offset;let z=0,lift=0,x=side*.112;
        if(running){z=Math.cos(a)*.36;lift=Math.max(0,Math.sin(a))*.20;}
        if(attached){z=side>0?.20-tension*.08:-.15-tension*.16;lift=side>0?.10:.02;x=side*.15;}
        else if(p.slide){z=.23+side*.17;lift=.01;x=side*.18;}
        else if(air){z=side>0?.23:-.20;lift=.09+(releasePose>0?side>0?.15:0:0);x=side*.15;}
        solve(limb,bodyTarget(x,.12+lift,z),legBendLocal);
        // Cancel the full articulated chain, rather than merely rotating the
        // ankle locally. Deep crouches must keep the boot soles near the floor.
        footChain.copy(hips.quaternion).multiply(limb.a.quaternion).multiply(limb.b.quaternion).invert();
        footDesired.setFromAxisAngle(footAxis,p.slide?0:running?Math.max(0,Math.sin(a))*.10:air?.12:0);
        limb.tip.quaternion.copy(footChain).multiply(footDesired);
      }
      for(const [limb,side,offset,hint] of [[leftArm,-1,Math.PI,leftHint],[rightArm,1,0,rightHint]]){
        let x=side*.28,y=h-.045,z=running?Math.cos(phase+offset)*.25:.035;
        if(air){x=side*.40;y=h+.22;z=.11;}
        if(p.slide){x=side*.39;y=h+.11;z=-.14;}
        if(attached){x=side*.46;y=h+.23;z=-.14-tension*.16;}
        else if(p.grounded&&landing>.08&&!p.slide){x=side*.36;y=h+.065;z=.18;}
        if(attached&&side===1){
          // Physics defines the grip exactly 1.25 m above the foot origin.
          worldTarget.set(p.x,p.y+1.25,p.z);group.worldToLocal(worldTarget);
          solve(limb,bodyTarget(worldTarget.x,worldTarget.y,worldTarget.z),hint);
        }else solve(limb,bodyTarget(x,y,z),hint);
      }
      head.rotation.x=attached?-.20:air?-.08:running?.025:0;
      group.updateMatrixWorld(true);
    },
    dispose(){group.removeFromParent();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();}
  };
}
