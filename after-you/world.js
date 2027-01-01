/**
 * AFTER YOU — authored hotel, art direction, and world contract.
 *
 * buildWorld(scene) returns:
 *   platforms: { id, x, y, z, w, d, h, mesh, zone }. y is the WALKABLE TOP,
 *              and the solid volume extends down to y-h. All are stationary.
 *   anchors / enemies: { id, pos, home, mesh, type, radius, zone, ... }.
 *              pos is gameplay-owned. update NEVER changes a target position.
 *   pickups: { id, pos, mesh, collected, zone, type:'guest'|'secret' }.
 *   checkpoints: { pos, zone }; spawn: Vector3. These positions are FEET,
 *              0.1 above a platform, not the avatar centre.
 *   boss: {pos,home,mesh,hp,maxHp,phase,cooldown,defeated,type,radius,zone}.
 *   guest: {pos,home,mesh,type:'guest',radius:1,saved:false,zone:2}.
 *   zones, update(time,dt,state,viewerPosition), setZone(index), complete(), reset().
 *
 * Progression goes toward -Z. Courtesy Terrace: z=23..-95, tops 0..7.
 * Inverted Conservatory: z=-106..-226, tops 8..16.
 * Management: z=-237..-320, tops 17..20, followed by the safe roof at y=12,
 * z=-330 and the last guest at (16,15,-348). The latter becomes a valid
 * gameplay target only after the boss is defeated. Optional side perches are
 * solid and have return anchors. Six capsule guests sit on the main route.
 *
 * Art meshes outside the walking surfaces deliberately have no collisions.
 * Decorative target animation is always local to the target's root group.
 */
import * as THREE from './vendor/three.module.js';

const TAU = Math.PI * 2;
const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const C = hex => new THREE.Color(hex);

export function buildWorld(scene) {
  const root = new THREE.Group();
  root.name = 'After You • Grand Hotel';
  scene.add(root);
  const platforms = [], anchors = [], enemies = [], checkpoints = [], pickups = [];
  const animated = [], birds = [], clouds = [], resources = new Set();
  let finished = false, zoneIndex = 0, completionTime = -1, endingSign = null;

  function material(color, roughness=.65, metalness=.05, extra={}) {
    const m = new THREE.MeshStandardMaterial({color, roughness, metalness, ...extra});
    resources.add(m); return m;
  }
  const mats = {
    cream: material(0xf4dfc2,.83), white:material(0xfff6df,.72),
    terra: material(0xc45a49,.76), brick:material(0x793f46,.8),
    gold: material(0xe7b85c,.28,.72), brass:material(0xa9783f,.4,.66),
    ink:material(0x18343e,.5,.3), teal:material(0x2f9297,.4,.28),
    jade:material(0x24634f,.8), leaf:material(0x499a67,.8), leaf2:material(0x8dc980,.8),
    plum:material(0x463653,.7), violet:material(0x8a6798,.6),
    cyan:material(0x52eddc,.3,.2,{emissive:0x33b7aa,emissiveIntensity:.8}),
    hot:material(0xffbd63,.35,.2,{emissive:0xff8d32,emissiveIntensity:.75}),
    orange:material(0xf26445,.68), dark:material(0x14252d,.6),
    glass:material(0x9decd9,.15,.08,{transparent:true,opacity:.15,depthWrite:false}),
    litglass:material(0xffd18a,.32,.1,{emissive:0xf7ad54,emissiveIntensity:.65}),
    pink:material(0xeb9daf,.75),
  };
  const geo = {
    box:new THREE.BoxGeometry(1,1,1),
    cylinder:new THREE.CylinderGeometry(1,1,1,12),
    sphere:new THREE.SphereGeometry(1,16,12),
    ico:new THREE.IcosahedronGeometry(1,0),
    octa:new THREE.OctahedronGeometry(1),
    cone:new THREE.ConeGeometry(1,1,12),
  };
  Object.values(geo).forEach(g=>resources.add(g));
  function mesh(g,m,parent=root) { const a=new THREE.Mesh(g,m); parent.add(a); return a; }
  function box(parent,x,y,z,w,h,d,m,shadow=false) {
    const a=mesh(geo.box,m,parent); a.position.set(x,y,z); a.scale.set(w,h,d);
    a.receiveShadow=true; a.castShadow=shadow; return a;
  }
  function cylinder(parent,x,y,z,r,h,m,rz=1,shadow=false) {
    const a=mesh(geo.cylinder,m,parent); a.position.set(x,y,z); a.scale.set(r,h,r*rz);
    a.castShadow=shadow; a.receiveShadow=true; return a;
  }
  function orb(parent,x,y,z,r,m,sx=1,sy=1,sz=1) {
    const a=mesh(geo.sphere,m,parent); a.position.set(x,y,z); a.scale.set(r*sx,r*sy,r*sz); return a;
  }
  function torus(parent,x,y,z,r,t,m,rx=Math.PI/2) {
    const g=new THREE.TorusGeometry(r,t,6,48); resources.add(g);
    const a=mesh(g,m,parent); a.position.set(x,y,z); a.rotation.x=rx; return a;
  }
  function rod(parent,a,b,r,m) {
    const middle=a.clone().add(b).multiplyScalar(.5), d=b.clone().sub(a);
    const tube=mesh(geo.cylinder,m,parent); tube.position.copy(middle);
    tube.scale.set(r,d.length(),r); tube.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); return tube;
  }
  function curve(parent,points,r,m) {
    const path=new THREE.CatmullRomCurve3(points);
    const g=new THREE.TubeGeometry(path,32,r,6,false); resources.add(g); return mesh(g,m,parent);
  }
  function sign(text,sub,w=8,h=2.4,color='#f5dfb4',bg='#173a42') {
    const canvas=document.createElement('canvas'); canvas.width=1024; canvas.height=320;
    const c=canvas.getContext('2d');
    c.fillStyle=bg; c.fillRect(0,0,1024,320);
    c.strokeStyle=color; c.lineWidth=5; c.strokeRect(15,15,994,290); c.lineWidth=1;c.strokeRect(25,25,974,270);
    c.fillStyle=color; c.textAlign='center'; c.textBaseline='middle';
    c.font='500 66px Georgia, serif'; c.fillText(text,512,sub?132:165,930);
    if(sub){c.font='400 29px Arial, sans-serif';c.fillText(sub,512,230,900);}
    const tex=new THREE.CanvasTexture(canvas); tex.colorSpace=THREE.SRGBColorSpace; resources.add(tex);
    const mat=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}); resources.add(mat);
    const g=new THREE.PlaneGeometry(w,h); resources.add(g);
    const result=new THREE.Mesh(g,mat);result.userData.hotelSign=true;return result;
  }
  function deckShape(w,d,chamfer=1.1) {
    const x=w/2,z=d/2,c=Math.min(chamfer,w*.13,d*.13),s=new THREE.Shape();
    s.moveTo(-x+c,-z);s.lineTo(x-c,-z);s.lineTo(x,-z+c);s.lineTo(x,z-c);
    s.lineTo(x-c,z);s.lineTo(-x+c,z);s.lineTo(-x,z-c);s.lineTo(-x,-z+c);s.closePath(); return s;
  }
  function slab(parent,w,d,h,y,m) {
    const g=new THREE.ExtrudeGeometry(deckShape(w,d),{depth:h,bevelEnabled:false,curveSegments:1}); resources.add(g);
    const a=mesh(g,m,parent);a.rotation.x=-Math.PI/2;a.position.y=y-h;a.receiveShadow=true;a.castShadow=true;return a;
  }
  function arrow(parent,x,y,z,scale=1) {
    const shape=new THREE.Shape();shape.moveTo(0,1.5);shape.lineTo(.9,.25);shape.lineTo(.35,.25);shape.lineTo(.35,-1.3);shape.lineTo(-.35,-1.3);shape.lineTo(-.35,.25);shape.lineTo(-.9,.25);shape.closePath();
    const g=new THREE.ShapeGeometry(shape); resources.add(g);
    const a=mesh(g,mats.gold,parent); a.rotation.x=-Math.PI/2; a.position.set(x,y,z); a.scale.setScalar(scale); return a;
  }

  // A continuous sky, sea, and distant architecture make every district part
  // of one physical hotel rather than isolated obstacle rooms.
  const skyMat=new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,fog:false,
    uniforms:{zenith:{value:C(0x3f667c)},horizon:{value:C(0xffd6b5)},bottom:{value:C(0x75abb6)},time:{value:0}},
    vertexShader:'varying vec3 vPos; void main(){ vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:`varying vec3 vPos;uniform vec3 zenith;uniform vec3 horizon;uniform vec3 bottom;uniform float time;
      void main(){float y=normalize(vPos).y;float top=smoothstep(-0.02,0.7,y);vec3 col=mix(horizon,zenith,top);col=mix(col,bottom,1.0-smoothstep(-.45,-.05,y));
      float dust=sin(vPos.x*.013+vPos.z*.021)*sin(vPos.z*.007)*.012;gl_FragColor=vec4(col+dust,1.0);}`
  }); resources.add(skyMat);
  const skyGeo=new THREE.SphereGeometry(850,32,20);resources.add(skyGeo);
  const sky=mesh(skyGeo,skyMat,root);sky.position.set(0,-40,-140);sky.renderOrder=-100;
  const skyTarget={zenith:C(0x3f667c),horizon:C(0xffd6b5),bottom:C(0x75abb6),fog:C(0xc4bfc0)};
  if(!scene.fog)scene.fog=new THREE.Fog(0xc4bfc0,115,530);

  const sun=new THREE.Group(); sun.position.set(-162,98,-420); root.add(sun);
  const sunGeo=new THREE.PlaneGeometry(170,170);resources.add(sunGeo);
  const sunMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,toneMapped:false,
    uniforms:{inner:{value:C(0xffffdd)},outer:{value:C(0xffbc8c)}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vUv;uniform vec3 inner;uniform vec3 outer;void main(){float r=length(vUv-.5)*2.;
      float core=1.-smoothstep(.255,.32,r);float halo=pow(max(0.,1.-r),3.)*.4;
      float alpha=min(1.,core*.94+halo);if(alpha<.002)discard;
      gl_FragColor=vec4(mix(outer,inner,core*.9),alpha);}`
  });resources.add(sunMat);mesh(sunGeo,sunMat,sun);
  const seaMat=new THREE.ShaderMaterial({
    uniforms:{time:{value:0},deep:{value:C(0x438e9b)},light:{value:C(0xf0c7b1)}},
    vertexShader:`varying vec3 vWorld;uniform float time;void main(){vec3 p=position;p.z+=sin(p.x*.013+time*.32)*.28;vWorld=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`,
    fragmentShader:`varying vec3 vWorld;uniform float time;uniform vec3 deep;uniform vec3 light;
      void main(){float a=sin(vWorld.z*.17+sin(vWorld.x*.047+time*.28)*2.2+time*.45);float b=sin(vWorld.x*.08-vWorld.z*.03+time*.13);
      float gleam=pow(max(0.,a),20.)*.16+pow(max(0.,b),9.)*.07;float path=exp(-pow((vWorld.x+145.)/130.,2.));
      vec3 col=mix(deep,light,.12+path*.26)+vec3(gleam*path);gl_FragColor=vec4(col,1.);}`
  }); resources.add(seaMat);
  const seaGeo=new THREE.PlaneGeometry(2200,2200,28,28);resources.add(seaGeo);
  const sea=mesh(seaGeo,seaMat,root);sea.rotation.x=-Math.PI/2;sea.position.set(0,-38,-150);

  // Gentle cloud banks are clusters of stretched shapes, not screen overlays.
  const cloudMat=new THREE.MeshBasicMaterial({color:0xd9ece5,transparent:true,opacity:.52,depthWrite:false,fog:true});resources.add(cloudMat);
  let seed=8129;
  const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<29;i++){
    const g=new THREE.Group();let side=i%2?1:-1;
    g.position.set(side*(36+rnd()*170),-10+rnd()*21,70-rnd()*530);
    const span=12+rnd()*24;
    for(let k=0;k<4;k++)orb(g,(k-1.5)*span*.43,rnd()*1.6,rnd()*5,1,cloudMat,span*.65,1.5+rnd()*1.8,5+rnd()*4);
    root.add(g);clouds.push({mesh:g,x:g.position.x,phase:rnd()*TAU,speed:.15+rnd()*.18});
  }
  const birdMat=new THREE.MeshBasicMaterial({color:0x283843,side:THREE.DoubleSide});resources.add(birdMat);
  const birdWingGeo=new THREE.BufferGeometry();birdWingGeo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0, 1.35,.1,-.22, .45,0,.32],3));birdWingGeo.computeVertexNormals();resources.add(birdWingGeo);
  for(let i=0;i<14;i++){
    const g=new THREE.Group(),l=mesh(birdWingGeo,birdMat,g),r=mesh(birdWingGeo,birdMat,g);r.scale.x=-1;
    g.position.set((i%2?1:-1)*(23+rnd()*33),22+rnd()*28,-20-rnd()*330);g.scale.setScalar(.45+rnd()*.4);root.add(g);
    birds.push({mesh:g,l,r,base:g.position.clone(),phase:rnd()*TAU});
  }

  function backgroundTower(x,z,y,w,height,palette=0) {
    const tower=new THREE.Group();tower.position.set(x,y,z);root.add(tower);
    const body=palette===1?mats.ink:palette===2?mats.plum:mats.terra;
    cylinder(tower,0,-height*.5,0,w*.53,height,body,.8);
    cylinder(tower,0,.45,0,w*.57,.9,mats.gold,.8);
    cylinder(tower,0,2.3,0,w*.43,3.6,palette===1?mats.teal:mats.cream,.8);
    cylinder(tower,0,4.3,0,w*.46,.5,mats.brass,.8);
    const cap=mesh(geo.cone,palette===2?mats.plum:mats.ink,tower);cap.position.y=7;cap.scale.set(w*.42,5,w*.34);
    for(let a=0;a<8;a++){
      const angle=a/8*TAU,xx=Math.sin(angle)*w*.52,zz=Math.cos(angle)*w*.42;
      const win=box(tower,xx,-height*.5,zz,.24,height*.78,.12,mats.litglass);
      win.rotation.y=angle;
    }
    torus(tower,0,2.8,0,w*.45,.12,mats.gold);
  }
  for(let i=0;i<15;i++){
    let zone=i<5?0:i<10?1:2;
    backgroundTower((i%2?1:-1)*(45+rnd()*40),20-i*26, -5+rnd()*16,9+rnd()*9,24+rnd()*23,zone);
  }
  // Distant Art Deco hotel wings, placed entirely outside traversal bounds.
  for(let side of [-1,1]){
    for(let i=0;i<4;i++){
      const g=new THREE.Group();g.position.set(side*(77+i*9),-3+i*5,-93-i*48);g.rotation.y=side*.14;root.add(g);
      const m=i>1?mats.plum:mats.terra;
      box(g,0,-9,0,18,29,16,m,true);box(g,0,6,0,19,.8,17,mats.gold);
      for(let k=-3;k<=3;k++){box(g,k*2.4,-7,8.06,.65,22,.1,mats.litglass);}
      for(let k=0;k<3;k++){box(g,0,7+k*1.7,0,15-k*3,1.8,13-k*2.7,k===2?mats.gold:mats.cream);}
    }
  }

  function railing(g,w,d,zone) {
    const railmat=zone===1?mats.teal:mats.brass;
    for(let side of [-1,1]){
      const xx=side*(w/2+.18);
      // Gaps at the middle are intentional exits toward optional perches.
      for(let segment of [-1,1]){
        const len=d*.32,cz=segment*d*.31;
        rod(g,V(xx,1.25,cz-len/2),V(xx,1.25,cz+len/2),.075,railmat);
        for(let k=0;k<4;k++)cylinder(g,xx,.61,cz-len/2+k*len/3,.055,1.18,railmat);
      }
    }
    // The ends stay open so the player can read the next leap clearly.
  }
  function planter(g,x,z,zone,size=1) {
    cylinder(g,x,.45,z,.68*size,.9,mats.cream);
    cylinder(g,x,.92,z,.71*size,.13,mats.gold);
    if(zone===0){
      const stalk=mesh(geo.cone,mats.jade,g);stalk.position.set(x,1.75,z);stalk.scale.set(.7*size,1.7,.7*size);
      const top=mesh(geo.cone,mats.leaf,g);top.position.set(x,2.35,z);top.scale.set(.55*size,1.2,.55*size);
    }else{
      for(let k=0;k<4;k++){
        const a=k/4*TAU;orb(g,x+Math.cos(a)*.4,1.4+Math.sin(a)*.25,z+Math.sin(a)*.4,.65,mats.leaf,1,.7,1);
      }
    }
  }
  function parasol(g,x,z,scale=1) {
    cylinder(g,x,2,z,.07,4,mats.brass);
    const cover=mesh(geo.cone,mats.orange,g);cover.position.set(x,4,z);cover.scale.set(2.7*scale,1.1,2.7*scale);cover.rotation.y=Math.PI/12;
    const under=mesh(geo.cone,mats.cream,g);under.position.set(x,3.94,z);under.scale.set(2.67*scale,1.08,2.67*scale);under.rotation.y=Math.PI/12;
    cylinder(g,x,4.57,z,.11,.2,mats.gold);
  }
  function platform(p) {
    const g=new THREE.Group();g.name=p.id;g.position.set(p.x,p.y,p.z);root.add(g);
    const side=p.zone===0?mats.terra:p.zone===1?mats.teal:mats.plum;
    slab(g,p.w,p.d,p.h,0,side);slab(g,p.w+.24,p.d+.24,.22,.02,mats.gold);slab(g,p.w-.25,p.d-.25,.18,.07,p.zone===2?mats.ink:mats.cream);
    // A deep, tapered underside gives every playable roof architectural mass.
    const undersideGeo=new THREE.CylinderGeometry(p.w*.49,p.w*.32,5.4,8);resources.add(undersideGeo);
    const under=mesh(undersideGeo,side,g);under.position.y=-p.h-2.4;under.scale.z=p.d/p.w;under.castShadow=true;
    cylinder(g,0,-p.h-5.25,0,p.w*.34,.42,mats.brass,p.d/p.w);
    for(let sideSign of [-1,1]){
      const sideX=sideSign*(p.w*.5-.25);
      for(let j=0;j<5;j++){
        const zz=(j-2)*p.d*.155;
        box(g,sideX,-1.7,zz,.12,1.8,.6,mats.litglass);
      }
      box(g,sideX,-.72,0,.14,.14,p.d*.86,mats.gold);
    }
    // Four deep corner ribs reinforce the hotel's vertical scale.
    for(let xx of [-1,1])for(let zz of [-1,1]){
      cylinder(g,xx*(p.w*.5-.85),-3,zz*(p.d*.5-.85),.23,6,mats.gold,1,true);
    }
    // Thin floor inlays and compass rings are readable at running speed.
    for(let sideSign of [-1,1])box(g,sideSign*(p.w*.5-1.25),.18,0,.075,.025,p.d-2.5,mats.brass);
    const floorRing=torus(g,0,.185,0,Math.min(p.w,p.d)*.22,.035,p.zone===2?mats.cyan:mats.brass);
    floorRing.scale.y=1;
    arrow(g,0,.2,-p.d*.3,.75);
    railing(g,p.w,p.d,p.zone);
    const descriptor={...p,mesh:g};platforms.push(descriptor);return descriptor;
  }

  const main=[
    {id:'terrace-arrival',x:0,y:0,z:12,w:22,d:22,h:2.8,zone:0},
    {id:'terrace-pool',x:-5,y:2.5,z:-20,w:20,d:20,h:2.8,zone:0},
    {id:'terrace-restaurant',x:6,y:5,z:-51,w:22,d:22,h:3,zone:0},
    {id:'terrace-promenade',x:0,y:7,z:-84,w:26,d:22,h:3.2,zone:0},
    {id:'garden-vestibule',x:0,y:8,z:-117,w:24,d:22,h:3.1,zone:1},
    {id:'garden-orchard',x:-7,y:11,z:-150,w:20,d:22,h:3.1,zone:1},
    {id:'garden-water',x:7,y:14,z:-183,w:22,d:22,h:3.4,zone:1},
    {id:'garden-crown',x:0,y:16,z:-215,w:26,d:22,h:3.4,zone:1},
    {id:'roof-arrival',x:0,y:17,z:-248,w:24,d:22,h:3.2,zone:2},
    {id:'roof-security',x:-6,y:20,z:-280,w:22,d:20,h:3.2,zone:2},
    {id:'roof-management',x:0,y:18,z:-307,w:32,d:26,h:4,zone:2},
    {id:'roof-home',x:0,y:12,z:-330,w:26,d:20,h:3.6,zone:2},
  ].map(platform);
  const sideSpecs=[
    {id:'secret-pool',x:15,y:5,z:-22,w:7,d:8,h:2,zone:0},
    {id:'secret-balcony',x:-20,y:11,z:-82,w:8,d:8,h:2.2,zone:0},
    {id:'secret-citrus',x:14,y:14,z:-146,w:8,d:8,h:2.2,zone:1},
    {id:'secret-terrarium',x:-20,y:19,z:-210,w:8,d:9,h:2.2,zone:1},
    {id:'secret-antenna',x:20,y:22,z:-247,w:8,d:8,h:2.3,zone:2},
    {id:'secret-penthouse',x:20,y:23,z:-291,w:8,d:9,h:2.3,zone:2},
    {id:'last-guest-perch',x:16,y:13.5,z:-348,w:7,d:8,h:2.6,zone:2},
  ].map(platform);

  // An open architectural spine below the gaps joins the playable roof wings.
  // It is below reachable floors and not represented as an invisible obstacle.
  for(let i=0;i<main.length-1;i++){
    const a=main[i],b=main[i+1];
    rod(root,V(a.x,a.y-9,a.z),V(b.x,b.y-9,b.z),.48,i<4?mats.terra:i<8?mats.teal:mats.plum);
    rod(root,V(a.x-1.2,a.y-9.5,a.z),V(b.x-1.2,b.y-9.5,b.z),.12,mats.gold);
    rod(root,V(a.x+1.2,a.y-9.5,a.z),V(b.x+1.2,b.y-9.5,b.z),.12,mats.gold);
  }

  // Courtesy terrace: pools, parasols, and intimate rooftop furniture.
  for(let i=0;i<4;i++){
    const p=main[i],g=p.mesh;
    for(let sideSign of [-1,1]){
      planter(g,sideSign*(p.w/2-1.1),p.d*.28,0,.8);
      planter(g,sideSign*(p.w/2-1.1),-p.d*.28,0,.8);
    }
    if(i===0||i===2){
      parasol(g,p.w/2+3,-2,.9);
      cylinder(g,p.w/2+3,1.05,-2,1.15,.12,mats.cream);
      cylinder(g,p.w/2+3,.5,-2,.11,1,mats.gold);
      for(let j of [-1,1]){
        box(g,p.w/2+3+j*1.8,.65,-2,.8,.13,.8,mats.ink);
        box(g,p.w/2+3+j*1.8,1.05,-1.65,.8,.8,.12,mats.ink);
      }
    }
    if(i===1){
      // Decorative plunge pool alongside the traversal surface.
      slab(g,4.6,11,.5,.2,mats.white).position.x=-p.w/2-3;
      box(g,-p.w/2-3,.26,0,4.1,.06,10.5,mats.teal);
      for(let k=0;k<5;k++){const r=torus(g,-p.w/2-3,.31,(k-2)*1.7,.7,.025,mats.cyan);r.scale.x=1.7;}
      const notice=sign('THE POOL IS OPEN','ITS LOCATION IS UNDER REVIEW',4,1.15);notice.position.set(-p.w/2-3,2,5.5);g.add(notice);
    }
    if(i===3){
      const entry=sign('THE COURTESY TERRACE','PLEASE MIND THE MISSING FLOOR',9,2.4);entry.position.set(0,9,7.5);g.add(entry);
      for(let s of [-1,1])cylinder(g,s*5.3,4.5,7.5,.16,9,mats.gold);
    }
  }
  const arrival=sign('AFTER YOU','THE GRAND HOTEL • ELEVATED HOSPITALITY',10,3);
  arrival.position.set(0,7.4,22.6);arrival.rotation.y=Math.PI;root.add(arrival);
  for(let s of [-1,1])cylinder(root,s*6.2,3.6,22.6,.2,7.2,mats.brass);
  const rate=sign('GRAVITY','IS NOT INCLUDED IN YOUR ROOM RATE',5,1.45);rate.position.set(-8,2.4,16);rate.rotation.y=.38;root.add(rate);

  // The conservatory is built with fine ribs and open arches, so its silhouette
  // reads as a glasshouse without an opaque roof obscuring the camera.
  function conservatoryArch(p,zOffset=0,scale=1) {
    const points=[],width=p.w*.5+1.25,height=12.4*scale;
    for(let i=0;i<=16;i++){const a=i/16*Math.PI;points.push(V(-Math.cos(a)*width,p.y+Math.sin(a)*height,p.z+zOffset));}
    curve(root,points,.13,mats.gold);
    for(let s of [-1,1])cylinder(root,p.x+s*width,p.y+4,p.z+zOffset,.18,8,mats.teal);
  }
  function invertedTree(parent,x,z,h=11,small=false) {
    const g=new THREE.Group();g.position.set(x,h,z);parent.add(g);
    cylinder(g,0,-1.8,0,.2,3.6,mats.brass,1);
    torus(g,0,.15,0,1.7,.1,mats.gold);
    for(let k=0;k<5;k++){
      let a=k/5*TAU;
      rod(g,V(0,-2,0),V(Math.cos(a)*1.5,-3.4,Math.sin(a)*1.5),.11,mats.brass);
      orb(g,Math.cos(a)*1.35,-3.65,Math.sin(a)*1.35,1.45, k%2?mats.leaf:mats.jade,1,.65,1);
      orb(g,Math.cos(a)*1.55,-4.35,Math.sin(a)*1.55,.2,mats.hot);
    }
    g.scale.setScalar(small?.75:1);animated.push({kind:'tree',mesh:g,phase:rnd()*TAU});
  }
  for(let i=4;i<8;i++){
    const p=main[i],g=p.mesh;
    for(let zOffset of [-p.d*.35,0,p.d*.35]){
      const points=[],width=p.w*.5+1.2;
      for(let k=0;k<=16;k++){const a=k/16*Math.PI;points.push(V(-Math.cos(a)*width,Math.sin(a)*12.8,zOffset));}
      curve(g,points,.13,mats.gold);
    }
    for(let s of [-1,1]){
      rod(g,V(s*(p.w*.5+1.2),4,-p.d*.35),V(s*(p.w*.5+1.2),4,p.d*.35),.12,mats.teal);
      rod(g,V(s*(p.w*.5+.3),8,-p.d*.35),V(s*(p.w*.5+.3),8,p.d*.35),.1,mats.gold);
      invertedTree(g,s*(p.w*.5+2.3),s*3,12.5,i===4);
      planter(g,s*(p.w*.5-1),p.d*.3,1,.85);
    }
    // Fragile floating droplets remain away from the player lane.
    for(let k=0;k<6;k++){
      const droplet=mesh(geo.ico,mats.glass,g);
      droplet.position.set((k%2?1:-1)*(p.w*.5+3+rnd()*2),3+rnd()*6,(rnd()-.5)*p.d);
      droplet.scale.set(.3,.7,.3);animated.push({kind:'droplet',mesh:droplet,y:droplet.position.y,phase:rnd()*TAU});
    }
  }
  const gardenTitle=sign('THE INVERTED CONSERVATORY','PLEASE DO NOT WATER THE CEILING',10,2.3,'#f0dc9c','#204b48');
  gardenTitle.position.set(0,20.2,-107);root.add(gardenTitle);
  // One suspended central glasshouse crown is visible from the opening terrace.
  const crown=new THREE.Group();crown.position.set(0,30,-201);root.add(crown);
  for(let i=0;i<8;i++){
    const a=i/8*TAU,points=[];
    for(let j=0;j<=12;j++){const t=j/12*Math.PI/2;points.push(V(Math.cos(a)*Math.cos(t)*13,Math.sin(t)*10,Math.sin(a)*Math.cos(t)*13));}
    curve(crown,points,.15,mats.gold);
  }
  for(let y of [0,4,7.5]){let r=Math.sqrt(Math.max(.1,1-(y/10)**2))*13;torus(crown,0,y,0,r,.1,mats.teal);}
  const crownTip=mesh(geo.octa,mats.hot,crown);crownTip.position.y=11.2;crownTip.scale.set(.6,1.8,.6);
  animated.push({kind:'crown',mesh:crown});

  // Management: tall carved fins, luminous inlays, wind turbines and the
  // hotel's mechanical crest instead of repeating the conservatory dressing.
  for(let i=8;i<12;i++){
    const p=main[i],g=p.mesh;
    for(let s of [-1,1]){
      for(let k=0;k<3;k++){
        const height=4+(2-k)*1.5;
        box(g,s*(p.w*.5+.5+k*.42),height*.5,-p.d*.22,.3,height,2.2,mats.gold);
      }
      cylinder(g,s*(p.w*.5+2),2, p.d*.2,.42,4,mats.ink);
      orb(g,s*(p.w*.5+2),4.1,p.d*.2,.48,mats.cyan);
    }
    if(i===8||i===9){
      const turbine=new THREE.Group();turbine.position.set(p.w*.5+6,7,-2);g.add(turbine);
      cylinder(g,p.w*.5+6,3.5,-2,.23,7,mats.brass);
      torus(turbine,0,0,0,3.8,.14,mats.gold,0);
      for(let k=0;k<5;k++){
        const blade=box(turbine,0,1.9,0,.35,3.5,.18,mats.cream);blade.geometry=geo.box;
        const holder=new THREE.Group();turbine.remove(blade);holder.add(blade);holder.rotation.z=k/5*TAU;turbine.add(holder);
      }
      animated.push({kind:'turbine',mesh:turbine,phase:rnd()*TAU});
    }
  }
  const managementTitle=sign('MANAGEMENT','YOUR COMPLAINT HAS BEEN ELEVATED',12,2.9,'#ffddb0','#292b42');
  managementTitle.position.set(0,31,-239);root.add(managementTitle);
  const managementBack=sign('ENJOY YOUR STAY','NO REFUNDS • NO EXCEPTIONS',12,3.1,'#ffe7b3','#273342');
  managementBack.position.set(0,32,-319);root.add(managementBack);
  for(let s of [-1,1])cylinder(root,s*7,24.5,-319,.22,15,mats.gold);
  for(let i=0;i<5;i++){
    const xx=(i-2)*3.2;
    box(root,xx,21.5,-321.8,1.4,7+Math.abs(i-2)*2,1.8,mats.plum);
    box(root,xx,25+Math.abs(i-2),-320.85,.2,7+Math.abs(i-2)*2,.12,mats.gold);
  }

  function anchor(pos,zone,id) {
    const g=new THREE.Group();g.position.copy(pos);g.name=id;root.add(g);
    const core=mesh(geo.octa,mats.hot,g);core.scale.set(.6,.85,.6);
    const ring=torus(g,0,0,0,1.05,.075,mats.gold,Math.PI/2);ring.rotation.z=.25;
    const ring2=torus(g,0,0,0,.85,.035,mats.cyan,0);ring2.rotation.y=.6;
    const fin1=mesh(geo.octa,mats.cream,g);fin1.position.y=-.9;fin1.scale.set(.32,.55,.32);
    const a={id,pos:pos.clone(),home:pos.clone(),mesh:g,type:'anchor',radius:.7,zone,used:0};anchors.push(a);
    animated.push({kind:'anchor',mesh:core,ring,ring2,phase:rnd()*TAU,target:a});return a;
  }
  // Every destination platform has a clearly visible gold target. Mid-gap
  // targets sit above the route and within 42 units of their neighbours.
  main.forEach((p,i)=>{
    if(i>0)anchor(V(p.x,p.y+2.2,p.z+p.d*.26),p.zone,`anchor-land-${i}`);
    if(i<main.length-1){
      const next=main[i+1],z=(p.z-p.d/2+next.z+next.d/2)*.5;
      anchor(V((p.x+next.x)*.5,Math.max(p.y,next.y)+4.2,z),next.zone,`anchor-air-${i}`);
    }
  });
  // The final roof has its own stable return target for the last rescue.
  anchor(V(-4,15,-331),2,'anchor-final-return');
  sideSpecs.slice(0,6).forEach((p,i)=>anchor(V(p.x,p.y+2,p.z+2.3),p.zone,`anchor-secret-${i}`));

  function attendant(pos,zone,id) {
    const g=new THREE.Group();g.position.copy(pos);g.name=id;root.add(g);
    const body=mesh(geo.ico,mats.gold,g);body.scale.set(.95,1.12,.72);
    const head=mesh(geo.octa,mats.cream,g);head.position.y=.95;head.scale.set(.62,.6,.55);
    box(g,0,1.01,.47,.71,.15,.1,mats.ink);
    box(g,0,1.01,.54,.44,.06,.04,mats.cyan);
    for(let s of [-1,1]){
      const arm=mesh(geo.octa,mats.brass,g);arm.position.set(s*1.02,.2,0);arm.scale.set(.27,.75,.33);arm.rotation.z=s*.3;
      orb(g,s*1.14,-.34,.05,.24,mats.hot);
    }
    const tail=mesh(geo.cone,mats.ink,g);tail.position.y=-1;tail.rotation.z=Math.PI;tail.scale.set(.55,1.3,.55);
    const halo=torus(g,0,-1.62,0,.6,.035,mats.cyan);
    const e={id,pos:pos.clone(),home:pos.clone(),mesh:g,type:'enemy',radius:1,zone,hp:1,cooldown:1.5+rnd()*1.6};enemies.push(e);
    animated.push({kind:'enemy',mesh:body,head,halo,phase:rnd()*TAU,target:e});return e;
  }
  [
    [-8,4.1,-24,0], [9,6.6,-55,0],[-5,8.6,-89,0],
    [4,9.6,-122,1],[-10,12.6,-155,1],[9,15.6,-187,1],[-5,17.6,-219,1],
    [5,18.6,-253,2],[-9,21.6,-284,2],[8,19.6,-308,2],[-8,19.6,-311,2],
  ].forEach((p,i)=>attendant(V(p[0],p[1],p[2]),p[3],`attendant-${i}`));

  function tinyGuest(parent,color=mats.orange) {
    const g=new THREE.Group();parent.add(g);
    const body=mesh(geo.cone,color,g);body.position.y=-.2;body.scale.set(.38,.9,.31);
    orb(g,0,.51,0,.26,mats.cream);
    const hair=orb(g,0,.65,-.05,.24,mats.ink,1,.55,1);
    for(let s of [-1,1]){
      cylinder(g,s*.13,-.84,0,.085,.45,mats.ink);
      rod(g,V(s*.3,.1,0),V(s*.46,-.35,.07),.07,color);
    }
    return g;
  }
  function capsule(pos,zone,id) {
    const g=new THREE.Group();g.position.copy(pos);g.name=id;root.add(g);
    cylinder(g,0,-1.35,0,1.05,.24,mats.gold);
    cylinder(g,0,-1.17,0,.88,.13,mats.ink);
    cylinder(g,0,0,0,.8,2.3,mats.glass);
    const lid=orb(g,0,1.13,0,.8,mats.glass,1,.6,1);
    torus(g,0,1.18,0,.82,.075,mats.gold);
    torus(g,0,-1.03,0,.83,.035,mats.cyan);
    for(let k=0;k<4;k++){
      const a=k/4*TAU;rod(g,V(Math.cos(a)*.8,-1.13,Math.sin(a)*.8),V(Math.cos(a)*.8,1.2,Math.sin(a)*.8),.035,mats.gold);
    }
    const person=tinyGuest(g,zone===1?mats.pink:zone===2?mats.teal:mats.orange);
    const diamond=mesh(geo.octa,mats.cyan,g);diamond.position.y=1.9;diamond.scale.set(.27,.42,.27);
    const p={id,pos:pos.clone(),mesh:g,collected:false,zone,type:'guest'};pickups.push(p);
    animated.push({kind:'capsule',mesh:diamond,person,phase:rnd()*TAU,target:p});return p;
  }
  [
    [-1,4,-21,0],[2,8.5,-87,0],[-3,12.5,-150,1],[4,17.5,-217,1],[-3,21.5,-279,2],[5,19.5,-310,2]
  ].forEach((p,i)=>capsule(V(p[0],p[1],p[2]),p[3],`guest-capsule-${i}`));
  sideSpecs.slice(0,6).forEach((p,i)=>{
    const pos=V(p.x,p.y+1.5,p.z-1.4),g=new THREE.Group();g.position.copy(pos);root.add(g);
    const core=mesh(geo.octa,mats.gold,g);core.scale.set(.53,.85,.53);
    const ring=torus(g,0,0,0,1.02,.045,mats.cyan,0);
    const token={id:`secret-${i}`,pos,mesh:g,collected:false,zone:p.zone,type:'secret'};pickups.push(token);
    animated.push({kind:'secret',mesh:core,ring,phase:rnd()*TAU,target:token});
    if(i===0){const s=sign('COMPLIMENTARY UPGRADE','YOU FOUND THE OTHER WAY',4,1.3);s.position.set(p.x,p.y+3,p.z-3.2);root.add(s);}
    if(i===2)invertedTree(p.mesh,0,-1,9,true);
  });

  const bossGroup=new THREE.Group(),bossPos=V(0,24,-307);bossGroup.position.copy(bossPos);root.add(bossGroup);
  const bossShell=mesh(geo.ico,mats.ink,bossGroup);bossShell.scale.set(3.25,3.25,2.1);
  const bossFace=mesh(geo.octa,mats.gold,bossGroup);bossFace.position.z=1.65;bossFace.scale.set(2.3,2.75,.75);
  box(bossGroup,0,.45,2.22,2.5,.35,.2,mats.dark);
  box(bossGroup,0,.45,2.34,1.65,.12,.1,mats.cyan);
  const bossRings=[];
  for(let k=0;k<3;k++){
    const r=torus(bossGroup,0,0,0,4+k*.5,.1,k===1?mats.cyan:mats.gold,0);r.rotation.y=k*.35;r.rotation.x=.3+k*.45;bossRings.push(r);
  }
  const bossCores=[];
  for(let k=0;k<6;k++){
    const a=k/6*TAU,g=new THREE.Group();g.position.set(Math.sin(a)*3.8,Math.cos(a)*3.8,.5);bossGroup.add(g);
    const core=mesh(geo.octa,mats.hot,g);core.scale.set(.55,.8,.55);bossCores.push(g);
    rod(bossGroup,V(Math.sin(a)*2.1,Math.cos(a)*2.1,0),g.position.clone(),.1,mats.brass);
  }
  const boss={pos:bossPos.clone(),home:bossPos.clone(),mesh:bossGroup,hp:6,maxHp:6,phase:0,cooldown:3.5,defeated:false,type:'boss',radius:3,zone:2};

  const guestPos=V(16,15,-348),guestMesh=new THREE.Group();guestMesh.position.copy(guestPos);root.add(guestMesh);
  const finalPerson=tinyGuest(guestMesh,mats.orange);finalPerson.scale.setScalar(1.35);
  const suitcase=box(guestMesh,.8,-.6,0,.5,.7,.4,mats.ink);torus(guestMesh,.8,-.12,0,.14,.035,mats.gold,0);
  const rescueHalo=torus(guestMesh,0,1.5,0,.7,.065,mats.gold,0);
  const guest={id:'last-guest',pos:guestPos.clone(),home:guestPos.clone(),mesh:guestMesh,type:'guest',radius:1,saved:false,zone:2};
  const safeSign=sign('AFTER YOU','ONE LAST GUEST',5.5,1.5);safeSign.position.set(16,17.8,-351.5);root.add(safeSign);
  torus(root,0,12.2,-330,4.5,.065,mats.cyan);

  // Hundreds of little brass details are authored separately above, but draw
  // as a small number of static batches. Keep each platform's mesh group
  // intact and exclude every object whose position or visibility can change.
  const dynamic=new Set();
  function protect(object){if(object)object.traverse(child=>dynamic.add(child));}
  [sky,sea,sun,safeSign,bossGroup,guestMesh].forEach(protect);
  [...anchors,...enemies,...pickups].forEach(t=>protect(t.mesh));
  clouds.forEach(c=>protect(c.mesh));birds.forEach(b=>protect(b.mesh));
  animated.forEach(a=>protect(a.mesh));
  const vertexPaint=material(0xffffff,.72,.06,{vertexColors:true});
  const vertexMetal=material(0xffffff,.34,.68,{vertexColors:true});
  function batchStatic(group,protectedGroups=new Set(),protectedNodes=dynamic,allowTransparent=false) {
    group.updateWorldMatrix(true,true);
    const inv=group.matrixWorld.clone().invert(),batches=new Map();
    function collect(obj){
      if(obj!==group&&protectedGroups.has(obj))return;
      if(obj!==group&&protectedNodes.has(obj))return;
      if(obj.isMesh&&!Array.isArray(obj.material)&&(allowTransparent||!obj.material.transparent)&&!obj.material.isShaderMaterial){
        const m=obj.material,em=m.emissive;
        const colored=m.isMeshStandardMaterial&&!m.map&&!m.transparent&&(!em||em.r+em.g+em.b===0||m.emissiveIntensity===0);
        const metal=colored&&m.metalness>=.5;
        const key=colored?(metal?'vertex-metal':'vertex-paint'):m.uuid;
        if(!batches.has(key))batches.set(key,{list:[],colored,material:colored?(metal?vertexMetal:vertexPaint):m});
        batches.get(key).list.push(obj);
      }
      obj.children.slice().forEach(collect);
    }
    collect(group);
    for(const entry of batches.values()){
      const {list,colored,material:batchMaterial}=entry;
      if(list.length<2)continue;
      const geometries=[];let count=0;
      for(const object of list){
        let g=object.geometry.index?object.geometry.toNonIndexed():object.geometry.clone();
        g.applyMatrix4(inv.clone().multiply(object.matrixWorld));
        if(!g.attributes.normal)g.computeVertexNormals();
        if(!g.attributes.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
        if(colored){
          const colors=new Float32Array(g.attributes.position.count*3),existing=g.attributes.color,c=object.material.color;
          for(let i=0;i<g.attributes.position.count;i++){
            colors[i*3]=c.r*(existing?existing.getX(i):1);
            colors[i*3+1]=c.g*(existing?existing.getY(i):1);
            colors[i*3+2]=c.b*(existing?existing.getZ(i):1);
          }
          g.setAttribute('color',new THREE.BufferAttribute(colors,3));
        }
        count+=g.attributes.position.count;geometries.push(g);
      }
      const merged=new THREE.BufferGeometry();
      const attributes=[['position',3],['normal',3],['uv',2]];if(colored)attributes.push(['color',3]);
      for(const [name,size]of attributes){
        const data=new Float32Array(count*size);let offset=0;
        for(const g of geometries){data.set(g.attributes[name].array,offset);offset+=g.attributes[name].array.length;}
        merged.setAttribute(name,new THREE.BufferAttribute(data,size));
      }
      merged.computeBoundingSphere();resources.add(merged);
      const combined=new THREE.Mesh(merged,batchMaterial);combined.castShadow=list.some(o=>o.castShadow);combined.receiveShadow=list.some(o=>o.receiveShadow);combined.name='Static architectural detail';
      list.forEach(object=>object.parent.remove(object));geometries.forEach(g=>g.dispose());group.add(combined);
    }
  }
  const localMotion=new Set();
  for(const a of animated){for(const key of ['mesh','ring','ring2','halo','person'])if(a[key])localMotion.add(a[key]);}
  for(const a of animated){
    if(['tree','crown','turbine'].includes(a.kind))batchStatic(a.mesh,new Set(),new Set());
    if(a.person)batchStatic(a.person,new Set(),new Set());
  }
  batchStatic(finalPerson,new Set(),new Set());
  // Moving entities keep their root transform and their distinctive rotating
  // core/halo, while all their fixed opaque details draw together.
  [...enemies,...pickups].forEach(t=>batchStatic(t.mesh,new Set(),localMotion,true));
  clouds.forEach(c=>batchStatic(c.mesh,new Set(),new Set(),true));
  platforms.forEach(p=>batchStatic(p.mesh));
  batchStatic(root,new Set(platforms.map(p=>p.mesh)));
  const signage=[];
  root.traverse(o=>{if(o.userData.hotelSign&&o!==safeSign)signage.push({mesh:o,pos:o.getWorldPosition(V())});});
  for(const a of animated){if(['tree','droplet','turbine','crown'].includes(a.kind))a.worldPos=a.mesh.getWorldPosition(V());}

  checkpoints.push({pos:V(0,.1,15),zone:0},{pos:V(0,8.1,-110),zone:1},{pos:V(0,17.1,-241),zone:2});
  const spawn=V(0,.1,12);
  const zones=[
    {name:'THE COURTESY TERRACE',startZ:25,endZ:-101,color:'#ffbe83',subtitle:'The stairs have resigned.'},
    {name:'THE INVERTED CONSERVATORY',startZ:-101,endZ:-232,color:'#7ce1bb',subtitle:'Please do not water the ceiling.'},
    {name:'MANAGEMENT',startZ:-232,endZ:-370,color:'#b9a5ef',subtitle:'Your complaint has been elevated.'},
  ];
  const palettes=[
    {zenith:0x3f667c,horizon:0xffd6b5,bottom:0x75abb6,fog:0xc4bfc0},
    {zenith:0x234458,horizon:0xc4d8ba,bottom:0x548f91,fog:0x9dbbb3},
    {zenith:0x211d3d,horizon:0xbd9cbf,bottom:0x5b688b,fog:0x9d9ab6},
  ];
  function setZone(index) {
    zoneIndex=Math.max(0,Math.min(2,index));
    const p=palettes[zoneIndex];for(let key in p)skyTarget[key].setHex(p[key]);
  }
  function complete() {
    if(finished)return;
    finished=true;boss.defeated=true;boss.mesh.visible=false;
    skyTarget.zenith.setHex(0x6b9daf);skyTarget.horizon.setHex(0xffd9a3);skyTarget.bottom.setHex(0x8bb5ae);skyTarget.fog.setHex(0xd4c7b2);
    // Replace the small guest notice with a calm final hotel sign.
    if(!endingSign){endingSign=sign('WELCOME BACK','A SEA VIEW YOU CAN SURVIVE',7,1.9);endingSign.position.set(0,16,-338);root.add(endingSign);}
    endingSign.visible=true;safeSign.visible=false;
  }
  function reset() {
    finished=false;completionTime=-1;
    boss.defeated=false;boss.mesh.visible=true;
    sun.position.set(-162,98,-420);sea.position.set(0,-38,-150);
    safeSign.visible=true;if(endingSign)endingSign.visible=false;
    setZone(0);
    for(const key of ['zenith','horizon','bottom'])skyMat.uniforms[key].value.copy(skyTarget[key]);
    if(scene.fog?.color)scene.fog.color.copy(skyTarget.fog);
  }
  function update(time,dt,state={},viewerPosition=spawn) {
    const viewer=viewerPosition||spawn;
    // These ranges exceed the 42-unit interaction range by a wide margin.
    // Target logic and physical positions remain entirely gameplay-owned.
    for(const a of anchors)a.mesh.visible=a.alive!==false&&a.pos.distanceToSquared(viewer)<9025;
    for(const e of enemies)e.mesh.visible=(e.alive!==false||e.displaced>0)&&e.pos.distanceToSquared(viewer)<9025;
    for(const p of pickups)p.mesh.visible=!p.collected&&p.pos.distanceToSquared(viewer)<8100;
    boss.mesh.visible=!finished&&!state.bossDefeated&&!boss.defeated&&boss.hp>0&&boss.pos.distanceToSquared(viewer)<13225;
    guest.mesh.visible=guest.pos.distanceToSquared(viewer)<10000;
    safeSign.visible=!finished&&guest.pos.distanceToSquared(viewer)<14400;
    for(const s of signage)s.mesh.visible=s.pos.distanceToSquared(viewer)<19600;
    const ease=1-Math.exp(-dt*.42);
    for(let key of ['zenith','horizon','bottom'])skyMat.uniforms[key].value.lerp(skyTarget[key],ease);
    if(scene.fog?.color)scene.fog.color.lerp(skyTarget.fog,ease);
    skyMat.uniforms.time.value=time;seaMat.uniforms.time.value=time;
    if(finished){if(completionTime<0)completionTime=time;sun.position.y=98+Math.min(16,(time-completionTime)*.7);sea.position.y=THREE.MathUtils.lerp(sea.position.y,-25,1-Math.exp(-dt*.12));}
    for(const cloud of clouds){
      cloud.mesh.visible=Math.abs(cloud.mesh.position.z-viewer.z)<180;
      if(cloud.mesh.visible)cloud.mesh.position.x=cloud.x+Math.sin(time*.025*cloud.speed+cloud.phase)*7;
    }
    for(const b of birds){
      b.mesh.visible=Math.abs(b.base.z-viewer.z)<110;if(!b.mesh.visible)continue;
      b.mesh.position.x=b.base.x+Math.sin(time*.14+b.phase)*13;
      b.mesh.position.z=b.base.z+Math.cos(time*.14+b.phase)*8;
      b.mesh.position.y=b.base.y+Math.sin(time*.28+b.phase)*1.3;
      b.mesh.rotation.y=-time*.14-b.phase;
      b.l.rotation.z=Math.sin(time*4.5+b.phase)*.5;b.r.rotation.z=-b.l.rotation.z;
    }
    for(const a of animated){
      if(a.target?.collected)continue;
      if(a.target&&!a.target.mesh.visible)continue;
      if(a.worldPos){a.mesh.visible=a.kind==='crown'||a.worldPos.distanceToSquared(viewer)<12100;if(!a.mesh.visible)continue;}
      if(a.kind==='anchor'){
        a.mesh.rotation.y=time*1.1+a.phase;a.mesh.rotation.z=Math.sin(time*.8+a.phase)*.12;
        a.ring.rotation.z=time*.4+a.phase;a.ring2.rotation.y=time*.7+a.phase;
      }else if(a.kind==='enemy'){
        if(a.target.hp<=0)continue;
        a.mesh.rotation.y=Math.sin(time*.8+a.phase)*.13;a.halo.scale.setScalar(1+Math.sin(time*3+a.phase)*.08);
      }else if(a.kind==='tree'){a.mesh.rotation.z=Math.sin(time*.35+a.phase)*.035;}
      else if(a.kind==='droplet'){a.mesh.position.y=a.y+Math.sin(time*.4+a.phase)*.6;a.mesh.rotation.y=time*.2;}
      else if(a.kind==='turbine'){a.mesh.rotation.z=time*(finished?.15:.65)+a.phase;}
      else if(a.kind==='crown'){a.mesh.rotation.y=Math.sin(time*.055)*.045;}
      else if(a.kind==='secret'){a.mesh.rotation.y=time*1.2;a.mesh.rotation.z=time*.25;a.ring.rotation.y=-time*.7;}
      else if(a.kind==='capsule'){a.mesh.rotation.y=time*1.3;a.mesh.position.y=1.9+Math.sin(time*1.8+a.phase)*.12;a.person.rotation.z=Math.sin(time+a.phase)*.035;}
    }
    if(!boss.defeated){
      bossRings.forEach((r,i)=>{r.rotation.z=time*(.17+i*.08)*(i%2?-1:1);});
      bossCores.forEach((c,i)=>{c.visible=i<Math.max(0,boss.hp);c.rotation.y=time+i;});
      bossShell.rotation.y=Math.sin(time*.4)*.15;
    }
    rescueHalo.rotation.y=time*.8;
    if(!guest.saved)finalPerson.rotation.z=Math.sin(time*2)*.045;
  }
  function dispose() {
    scene.remove(root);resources.forEach(r=>r.dispose?.());
  }
  return {platforms,anchors,enemies,checkpoints,pickups,zones,boss,guest,spawn,update,setZone,complete,reset,dispose,root};
}
