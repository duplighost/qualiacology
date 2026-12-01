import * as THREE from '../vendor/three.module.js';

/**
 * A small, hand-built articulated rider. Units are metres. The returned root is
 * wheel/ground contact and faces -Z. Caller positions the root and sets its yaw;
 * update applies pitch/roll to the internal rig, then solves knees and elbows.
 * Maximum standing height is ~1.94 m; board is 1.30 m long and 0.38 m wide.
 * Optional state.throttle makes the push-foot pose follow actual input.
 */
export function createRider() {
  const group = new THREE.Group();
  group.name = 'Grand Ride · rider';
  const rig = new THREE.Group();
  group.add(rig);
  const gradient = new THREE.DataTexture(new Uint8Array([72, 144, 215, 255]), 4, 1, THREE.RedFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  const material = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: gradient, ...extra });
  const mat = {
    skin: material(0xf3aa81), skinShade: material(0xe69272),
    shirt: material(0x21b7d8), shirtEdge: material(0x087baf),
    denim: material(0x315d88), denimLight: material(0x6d8ba9), pocket: material(0x24496d),
    hair: material(0xdb263e), hairDark: material(0x8e1535), hairLight: material(0xf5504c),
    boot: material(0xd9438b), sole: material(0x713258), lace: material(0xf8bcbe),
    navy: material(0x202c47), ivory: material(0xffe4b4), metal: material(0x9aabb8),
    gold: material(0xffcd75), eye: material(0xfff2de), iris: material(0xa96321),
    ink: material(0x34243a), lip: material(0xb74458)
  };
  const unitSphere = new THREE.SphereGeometry(1, 12, 9);
  const smallSphere = new THREE.SphereGeometry(1, 8, 6);
  const unitCylinder = new THREE.CylinderGeometry(1, 1, 1, 10, 1);
  const vUp = new THREE.Vector3(0, 1, 0);
  const tmp = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  let meshCount = 0;
  const mesh = (geometry, m, parent = rig) => {
    const o = new THREE.Mesh(geometry, m);
    o.castShadow = true;
    o.receiveShadow = true;
    parent.add(o); meshCount++;
    return o;
  };
  const ellipsoid = (parent, m, x, y, z, sx, sy, sz, small = false) => {
    const o = mesh(small ? smallSphere : unitSphere, m, parent);
    o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o;
  };
  const cylinder = (parent, m, x, y, z, r, length, rz = 0) => {
    const o = mesh(unitCylinder, m, parent);
    o.position.set(x, y, z); o.scale.set(r, length, r); o.rotation.z = rz; return o;
  };
  // A closed elliptical section mesh. Shaping the sections avoids stacked
  // spheres at the waist, chest, jaw, and hairline.
  function ringsGeometry(rings, segments = 16) {
    const pos = [], idx = [];
    for (const r of rings) {
      for (let i = 0; i < segments; i++) {
        const a = i / segments * Math.PI * 2;
        const x = Math.cos(a) * r[1];
        const z = Math.sin(a) * r[2] + (r[3] || 0);
        pos.push(x, r[0], z);
      }
    }
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < segments; i++) {
      const a = j * segments + i, b = j * segments + (i + 1) % segments;
      const c = b + segments, d = a + segments;
      idx.push(a, d, b, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // A softly convex deck with real lifted nose/tail, not a flat rectangular slab.
  function deckGeometry(top, bottom) {
    const sections = [-.65, -.61, -.53, -.42, -.25, 0, .25, .42, .53, .61, .65];
    const widths = [.015, .105, .165, .183, .188, .19, .188, .183, .165, .105, .015];
    const pos = [], idx = [];
    for (let side = 0; side < 2; side++) for (let i = 0; i < sections.length; i++) {
      const z = sections[i], lift = Math.max(0, Math.abs(z) - .44) ** 2 * 1.15;
      pos.push(-widths[i], (side ? bottom : top) + lift, z, widths[i], (side ? bottom : top) + lift, z);
    }
    const n = sections.length * 2;
    for (let i = 0; i < n - 2; i += 2) {
      idx.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
      idx.push(n+i, n+i+1, n+i+2, n+i+1, n+i+3, n+i+2);
      idx.push(i, n+i, i+2, i+2, n+i, n+i+2);
      idx.push(i+1, i+3, n+i+1, i+3, n+i+3, n+i+1);
    }
    idx.push(0,1,n,1,n+1,n, n-2,2*n-2,n-1,n-1,2*n-2,2*n-1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const board = new THREE.Group(); rig.add(board);
  mesh(deckGeometry(.182, .143), mat.ivory, board);
  const grip = mesh(deckGeometry(.189, .183), mat.navy, board);
  grip.scale.set(.92, 1, .96);
  const inlay = mesh(new THREE.BoxGeometry(.022, .004, .87), mat.boot, board);
  inlay.position.set(.09, .192, 0);
  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(.075, .075, .054, 12);
  for (const z of [-.415, .415]) {
    cylinder(board, mat.metal, 0, .084, z, .018, .43, Math.PI / 2);
    const truck = mesh(new THREE.BoxGeometry(.10, .052, .09), mat.metal, board);
    truck.position.set(0, .126, z);
    for (const x of [-.207, .207]) {
      const w = mesh(wheelGeo, mat.ivory, board);
      w.rotation.z = Math.PI / 2; w.position.set(x, .075, z); wheels.push(w);
    }
  }
  // Torso cloth follows a waist and shoulder contour with a soft curved hem.
  const body = new THREE.Group(); body.name = 'rider-torso'; rig.add(body);
  mesh(ringsGeometry([
    [.045,.185,.116],[.065,.205,.132],[.13,.192,.121],
    [.23,.156,.112],[.34,.173,.131,-.012],[.43,.221,.139,-.02],
    [.495,.226,.113],[.525,.185,.101],[.552,.075,.064],[.556,.067,.056]
  ]), mat.shirt, body);
  const hem = mesh(ringsGeometry([[.045,.185,.117],[.064,.206,.133],[.081,.204,.132]]), mat.shirtEdge, body);
  const hips = mesh(ringsGeometry([
    [-.115,.085,.085],[ -.085,.192,.14],[.015,.228,.158],[.075,.211,.143],[.102,.189,.124]
  ]), mat.denim, body);
  const belt = mesh(ringsGeometry([[.071,.213,.145],[.10,.192,.127],[.112,.186,.124]]), mat.pocket, body);
  const beltButton = ellipsoid(body, mat.gold, 0, .096, -.128, .018, .018, .007, true);
  for (const x of [-.105,.105]) {
    const p = mesh(new THREE.PlaneGeometry(.12,.105), mat.pocket, body);
    p.position.set(x,.012,.151); p.rotation.y = x < 0 ? -.13 : .13;
  }
  cylinder(body, mat.skin, 0, .58, 0, .063, .12);
  const collar = mesh(new THREE.TorusGeometry(.069,.012,5,16),mat.shirtEdge,body);
  collar.position.y=.556; collar.rotation.x=Math.PI/2;
  const head = new THREE.Group(); head.name = 'rider-head'; body.add(head); head.position.set(0,.735,-.018);
  mesh(ringsGeometry([
    [-.174,.025,.045,-.018],[-.155,.064,.075,-.027],[-.113,.105,.101,-.017],
    [-.04,.135,.116],[.045,.145,.132],[.115,.131,.121,.011],[.17,.087,.085,.018],[.193,0,0,.02]
  ], 16), mat.skin, head);
  for (const sign of [-1,1]) {
    ellipsoid(head,mat.skinShade,sign*.137,-.026,.002,.025,.046,.027,true);
    const hoop = mesh(new THREE.TorusGeometry(.025,.006,5,11),mat.gold,head);
    hoop.position.set(sign*.151,-.07,-.002); hoop.rotation.y=sign*.55;
    const eye = ellipsoid(head,mat.eye,sign*.06,.012,-.118,.039,.019,.011,true);
    eye.rotation.z=sign*.06;
    ellipsoid(head,mat.iris,sign*.056,.01,-.128,.014,.016,.004,true);
    ellipsoid(head,mat.ink,sign*.055,.01,-.132,.007,.011,.002,true);
    const brow=mesh(new THREE.BoxGeometry(.065,.011,.01),mat.hairDark,head);
    brow.position.set(sign*.062,.052,-.126); brow.rotation.z=sign*.12;
  }
  const nose = mesh(new THREE.ConeGeometry(.021,.066,5),mat.skinShade,head);
  nose.rotation.x=-Math.PI/2; nose.position.set(0,-.027,-.136);
  const mouth=ellipsoid(head,mat.lip,0,-.083,-.114,.042,.009,.007,true);
  const lip=ellipsoid(head,mat.skin,0,-.092,-.109,.038,.007,.009,true);
  // Hair cap's lower edge rises above the face and falls toward the nape.
  const hair = new THREE.Group(); head.add(hair);
  {
    const pos=[], idx=[], cols=20, rows=8;
    for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){
      const a=c/cols*Math.PI*2;
      const front=Math.max(0,-Math.sin(a));
      const maxTheta=2.00-.95*Math.pow(front,1.4);
      const theta=.012+(r/rows)*maxTheta;
      pos.push(Math.cos(a)*Math.sin(theta)*.164, Math.cos(theta)*.188+.026, Math.sin(a)*Math.sin(theta)*.157+.025);
    }
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
      const a=r*(cols+1)+c,b=a+1,d=a+cols+1,e=d+1;idx.push(a,b,d,b,e,d);
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
    mesh(geo,mat.hair,hair);
  }
  function lock(points,width,m) {
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    const pos=[],idx=[],rows=7,cols=6;
    for(let i=0;i<=rows;i++){
      const t=i/rows,p=curve.getPoint(t),tangent=curve.getTangent(t).normalize();
      const normal=new THREE.Vector3(0,0,1).cross(tangent).normalize();
      if(normal.lengthSq()<.1)normal.set(1,0,0);
      const binormal=new THREE.Vector3().crossVectors(tangent,normal).normalize();
      const w=width*(.65+.6*Math.sin(t*Math.PI))*(1-t*.98);
      for(let j=0;j<cols;j++){
        const a=j/cols*Math.PI*2;
        const q=p.clone().addScaledVector(normal,Math.cos(a)*w).addScaledVector(binormal,Math.sin(a)*w*.47);
        pos.push(q.x,q.y,q.z);
      }
    }
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const a=i*cols+j,b=i*cols+(j+1)%cols,d=a+cols,c=b+cols;idx.push(a,b,d,b,c,d);
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
    return mesh(geo,m,hair);
  }
  // Broad swept locks give a readable silhouette even at phone scale.
  lock([[.04,.19,-.04],[-.035,.14,-.135],[-.1,.045,-.146],[-.13,-.05,-.129]],.059,mat.hairLight);
  lock([[.1,.155,-.045],[.03,.115,-.145],[-.015,.017,-.156],[-.048,-.045,-.141]],.056,mat.hair);
  lock([[.08,.17,.02],[.135,.09,-.093],[.147,-.046,-.096],[.159,-.143,-.028]],.064,mat.hairDark);
  lock([[-.03,.18,-.04],[-.13,.105,-.06],[-.167,.008,-.029],[-.218,-.074,.016]],.065,mat.hair);
  lock([[-.11,.13,.03],[-.18,.035,.052],[-.18,-.12,.07],[-.25,-.155,.10]],.062,mat.hairDark);
  for(let i=0;i<7;i++){
    const a=.10+(i/6)*Math.PI*.93;
    const x=Math.cos(a),z=Math.sin(a);
    lock([[x*.10,.13,z*.1+.035],[x*.164,.01,z*.14+.042],[x*.17,-.16,z*.15+.048],[x*.20,-.25+(i%2)*.025,z*.19+.06]],.060,i%3===0?mat.hairLight:i%2===0?mat.hairDark:mat.hair);
  }
  lock([[-.025,.18,.055],[-.06,.24,.04],[-.135,.26,.025],[-.20,.225,.03]],.039,mat.hair);
  // Limbs use continuous tapered sections with rounded caps. The sections are
  // pointed along solved joint vectors each frame, so knee/boot contact holds.
  function limbGeometry(profile, sides=10) {
    return ringsGeometry(profile.map(p=>[p[0],p[1],p[1]*.91]),sides);
  }
  const upperLegGeo=limbGeometry([[0,0],[.04,.085],[.2,.108],[.5,.105],[.78,.083],[.96,.073],[1,0]],12);
  const calfGeo=limbGeometry([[0,0],[.05,.072],[.3,.077],[.54,.067],[.83,.045],[.97,.042],[1,0]],10);
  const armGeo=limbGeometry([[0,0],[.05,.063],[.28,.064],[.64,.051],[.96,.044],[1,0]],10);
  const forearmGeo=limbGeometry([[0,0],[.05,.044],[.27,.05],[.64,.039],[.96,.031],[1,0]],10);
  const shortsGeo=limbGeometry([[0,.096],[.04,.115],[.5,.118],[.94,.111],[1,.11]],12);
  const cuffGeo=limbGeometry([[0,.111],[1,.114]],12);
  const sleeveGeo=limbGeometry([[0,.079],[.15,.09],[.8,.089],[1,.088]],12);
  const legs=[],arms=[];
  function boot() {
    const g=new THREE.Group();rig.add(g);
    ellipsoid(g,mat.sole,0,.035,-.025,.106,.035,.183);
    ellipsoid(g,mat.boot,0,.091,-.045,.102,.068,.174);
    mesh(ringsGeometry([[.08,.078,.09,.018],[.13,.087,.093,.022],[.24,.092,.095,.025],[.26,.084,.085,.025]],12),mat.boot,g);
    const tongue=mesh(new THREE.BoxGeometry(.075,.13,.018),mat.shirt,g);tongue.position.set(0,.195,-.071);tongue.rotation.x=-.1;
    // A single merged set of laces keeps the distinguishing pink boots legible.
    const lacePos=[],laceIdx=[];
    for(let j=0;j<3;j++){
      const y=.14+j*.033,z=-.086-j*.001,base=lacePos.length/3;
      lacePos.push(-.046,y,z,.046,y+.006,z,.046,y+.014,z,-.046,y+.008,z);
      laceIdx.push(base,base+1,base+2,base,base+2,base+3);
    }
    const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lacePos,3));lg.setIndex(laceIdx);lg.computeVertexNormals();
    mesh(lg,mat.lace,g);
    return g;
  }
  for(const side of [-1,1]){
    const upper=mesh(upperLegGeo,mat.skin),lower=mesh(calfGeo,mat.skin);
    const knee=ellipsoid(rig,mat.skin,0,0,0,.075,.076,.07);
    const shorts=mesh(shortsGeo,mat.denim),cuff=mesh(cuffGeo,mat.denimLight);
    legs.push({side,upper,lower,knee,shorts,cuff,boot:boot(),hip:new THREE.Vector3(),ankle:new THREE.Vector3(),joint:new THREE.Vector3()});
    const ua=mesh(armGeo,mat.skin),fa=mesh(forearmGeo,mat.skin);
    const elbow=ellipsoid(rig,mat.skin,0,0,0,.044,.047,.044,true);
    const sleeve=mesh(sleeveGeo,mat.shirt),hand=ellipsoid(rig,mat.skin,0,0,0,.043,.068,.03,true);
    const thumb=ellipsoid(hand,mat.skin,side*.75,-.05,-.36,.4,.55,.5,true);
    const bracelet=mesh(new THREE.CylinderGeometry(.038,.038,.025,9),side<0?mat.boot:mat.navy);
    arms.push({side,upper:ua,lower:fa,elbow,sleeve,hand,bracelet,shoulder:new THREE.Vector3(),wrist:new THREE.Vector3(),joint:new THREE.Vector3()});
  }
  const along=new THREE.Vector3(),bend=new THREE.Vector3(),kneeOut=new THREE.Vector3();
  function segment(o,a,b) {
    along.subVectors(b,a);
    o.position.copy(a);o.scale.y=along.length();
    if(o.scale.y>1e-5)o.quaternion.setFromUnitVectors(vUp,along.normalize());
  }
  function solveJoint(a,b,l1,l2,hint,out) {
    along.subVectors(b,a);
    const d=Math.max(.0001,Math.min(along.length(),l1+l2-.001));
    along.normalize();
    const u=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-u*u));
    bend.copy(hint).addScaledVector(along,-hint.dot(along)).normalize();
    out.copy(a).addScaledVector(along,u).addScaledVector(bend,h);
  }
  let smoothedCrouch=0, landingCompression=0, lastGrounded=true;
  const kneeHint=new THREE.Vector3(0,-.14,-1);
  const elbowHint=new THREE.Vector3(0,-.8,.45);
  const localShoulder=new THREE.Vector3(),localHip=new THREE.Vector3();
  const footBase=.194;
  function update(state,dt=1/60,time=0){
    const grounded=!!state.grounded,speed=Math.abs(state.speed||0),lean=THREE.MathUtils.clamp(state.lean||0,-1,1);
    const charge=THREE.MathUtils.clamp(state.charge||0,0,1);
    const explicit=Number.isFinite(state.crouch)?state.crouch:charge;
    if(grounded&&!lastGrounded)landingCompression=Math.max(.28,Math.min(1,(state.landImpact||3)*.10));
    landingCompression=Math.max(0,landingCompression-dt*3.4);
    const targetCrouch=THREE.MathUtils.clamp(explicit+landingCompression*.7+(grounded?Math.min(speed/25,.12):.34),0,1);
    smoothedCrouch=THREE.MathUtils.damp(smoothedCrouch,targetCrouch,18,dt);
    const c=smoothedCrouch;
    rig.rotation.set(THREE.MathUtils.clamp(state.pitch||0,-.6,.6),0,THREE.MathUtils.clamp(state.roll||0,-.5,.5));
    const hipY=1.015-c*.245;
    // Physics lean is an angle: negative = right. Positive Z rotation
    // tips an upright body toward -X, so preserve the angle sign here.
    const hipX=-lean*.10;
    const sway=grounded?Math.sin(time*7.4)*Math.min(speed*.0007,.008):0;
    body.position.set(hipX,hipY+sway,.055+c*.035);
    body.rotation.set(-.11-c*.29,.37,lean*.75,'YXZ');
    head.rotation.set(.06+c*.12,-.34+lean*.18,-lean*.35);
    hair.rotation.x=Math.sin(time*9)*Math.min(speed/500,.03)+(grounded?0:.05);
    hair.rotation.z=-lean*.055;
    const throttle=state.throttle??(speed<7?1:0);
    const pushing=grounded&&throttle>.2&&speed>.15&&speed<5.2&&c<.18;
    const phase=(time*1.4)%1;
    const push=pushing?Math.sin(phase*Math.PI):0;
    for(const leg of legs){
      const s=leg.side,front=s<0;
      leg.boot.position.set(front?-.065:.065,footBase,front?-.31:.30);
      leg.boot.rotation.set(0,front?.93:1.04,0);
      if(!front&&pushing){
        leg.boot.position.x+=push*.19;
        leg.boot.position.z+=Math.sin(phase*Math.PI*2)*.22;
        leg.boot.position.y-=push*.12;
        leg.boot.rotation.x=-Math.sin(phase*Math.PI*2)*.10;
      }
      localHip.set(s*.135,-.035,0).applyQuaternion(body.quaternion).add(body.position);
      leg.hip.copy(localHip);
      leg.ankle.copy(leg.boot.position).add(new THREE.Vector3(.01,.19,.025));
      solveJoint(leg.hip,leg.ankle,.395,.355,kneeHint,leg.joint);
      segment(leg.upper,leg.hip,leg.joint);segment(leg.lower,leg.joint,leg.ankle);
      leg.knee.position.copy(leg.joint);
      tmp.lerpVectors(leg.hip,leg.joint,.46);segment(leg.shorts,leg.hip,tmp);
      kneeOut.lerpVectors(leg.hip,leg.joint,.405);segment(leg.cuff,kneeOut,tmp);
    }
    const balance=grounded?Math.min(speed/14,1):1.2;
    for(const arm of arms){
      const s=arm.side;
      localShoulder.set(s*.213,.486,.005).applyQuaternion(body.quaternion).add(body.position);arm.shoulder.copy(localShoulder);
      arm.wrist.set(hipX+s*(.33+balance*.09)-lean*.035,hipY+.18+balance*.10+c*.07, s<0?-.19-c*.13:.15-c*.19);
      if(!grounded){arm.wrist.y+=.16;arm.wrist.z-=.06;}
      arm.wrist.y+=Math.sin(time*6.5+s)*Math.min(speed/600,.025);
      solveJoint(arm.shoulder,arm.wrist,.245,.24,elbowHint,arm.joint);
      segment(arm.upper,arm.shoulder,arm.joint);segment(arm.lower,arm.joint,arm.wrist);
      arm.elbow.position.copy(arm.joint);
      tmp.lerpVectors(arm.shoulder,arm.joint,.50);segment(arm.sleeve,arm.shoulder,tmp);
      arm.hand.position.copy(arm.wrist);arm.hand.position.y-=.035;
      arm.hand.quaternion.copy(arm.lower.quaternion);
      arm.bracelet.position.lerpVectors(arm.joint,arm.wrist,.91);arm.bracelet.quaternion.copy(arm.lower.quaternion);
    }
    for(const w of wheels)w.rotation.x-=speed*dt/.075;
    lastGrounded=grounded;
  }
  update({grounded:true,speed:0,charge:0,crouch:0,lean:0,pitch:0,roll:0},1/60,0);
  group.userData={height:1.94,boardLength:1.30,meshCount,appliesSlopeInternally:true};
  return {group,update,dispose(){
    const geometries=new Set(),materials=new Set();group.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);materials.add(o.material);}});
    for(const g of geometries)g.dispose();for(const m of materials)m.dispose();gradient.dispose();
  }};
}
