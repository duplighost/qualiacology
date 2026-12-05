import * as THREE from '../vendor/three.module.js';

// Original sculpted performer. All body pieces share one articulated draw, with
// a second draw for the carved faceplate and one for the moving garment panels.
// Mesh topology, poses and cloth remain independent of gameplay authority.
const cache = new Map();
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const x = clamp((v-a)/(b-a),0,1); return x*x*(3-2*x); };
const finite = (v, d=0) => Number.isFinite(v) ? v : d;
const B = {hips:0,chest:1,head:2,upperL:3,lowerL:4,handL:5,upperR:6,lowerR:7,handR:8,thighL:9,shinL:10,footL:11,thighR:12,shinR:13,footR:14};
const WHITE = new THREE.Color(0xffffff);
const RELEASED_TINT = new THREE.Color('#c6d3c7');

function colour(hex, factor=1) { const c = new THREE.Color(hex); return c.multiplyScalar(factor); }

function palette(role,type) {
  if(role==='player') return {cloth:'#e1d9c7',edge:'#9c6445',under:'#253641',wrap:'#b1b3a8',mask:'#fff0d1',dark:'#14222b',metal:'#c49356'};
  if(role==='supporter') return {cloth:'#b7b3a1',edge:'#ae8258',under:'#394449',wrap:'#838c83',mask:'#e8ddc7',dark:'#152329',metal:'#c8a075'};
  if(type==='anchor') return {cloth:'#4d4440',edge:'#ad784a',under:'#282e31',wrap:'#6f6556',mask:'#b68e61',dark:'#171c22',metal:'#d0a173'};
  if(type==='strider') return {cloth:'#42454a',edge:'#a17462',under:'#242e36',wrap:'#656d6d',mask:'#beb4a1',dark:'#121d26',metal:'#b4976c'};
  if(type==='leader') return {cloth:'#522f31',edge:'#c79c6e',under:'#2c252b',wrap:'#826950',mask:'#d8c0a0',dark:'#171a22',metal:'#dcb77c'};
  return {cloth:'#283b40',edge:'#845d47',under:'#1f2b31',wrap:'#5a6c69',mask:'#a99276',dark:'#121d24',metal:'#ad8960'};
}

// A section loft, intentionally flatter front-to-back than a primitive capsule.
// Ring values are y, half-width, half-depth, optional forward offset.
function loft(rings, tone, sides=14, exponent=1) {
  const ordered=[...rings].sort((a,b)=>a[0]-b[0]);
  const pos=[],uv=[],colors=[],indices=[];
  const c=colour(tone);
  ordered.forEach((r,j)=>{
    for(let k=0;k<=sides;k++){
      const a=k/sides*TAU, cs=Math.cos(a),sn=Math.sin(a);
      const x=Math.sign(cs)*Math.pow(Math.abs(cs),exponent)*r[1];
      const z=Math.sign(sn)*Math.pow(Math.abs(sn),exponent)*r[2]+(r[3]||0);
      pos.push(x,r[0],z); uv.push(k/sides,r[0]*3);
      const f=.96+.04*Math.cos(a-.5);
      colors.push(c.r*f,c.g*f,c.b*f);
      if(j<ordered.length-1&&k<sides){const a0=j*(sides+1)+k,b0=a0+sides+1;indices.push(a0,b0,a0+1,a0+1,b0,b0+1);}
    }
  });
  for(const top of [false,true]){
    const j=top?ordered.length-1:0,r=ordered[j],centre=pos.length/3;
    pos.push(0,r[0],r[3]||0);uv.push(.5,top?1:0);colors.push(c.r,c.g,c.b);
    for(let k=0;k<sides;k++){const a=j*(sides+1)+k;indices.push(centre,top?a+1:a,top?a:a+1);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
}

function shapePrism(points,depth,tone) {
  const shape=new THREE.Shape();points.forEach((p,i)=>i?shape.lineTo(...p):shape.moveTo(...p));shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:1,steps:1,curveSegments:1});
  const c=colour(tone),co=[];for(let i=0;i<g.attributes.position.count;i++)co.push(c.r,c.g,c.b);g.setAttribute('color',new THREE.Float32BufferAttribute(co,3));return g;
}

function transform(g,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(1,1,1)));
}

function skeleton(){
  const bones=[];
  const add=(name,parent,x,y,z)=>{const b=new THREE.Bone();b.name=name;b.position.set(x,y,z);bones.push(b);if(parent!==null)bones[parent].add(b);return b;};
  add('pelvis',null,0,.90,0);add('sternum',0,0,.12,0);add('head',1,0,.49,0);
  add('upper_arm.L',1,-.235,.365,0);add('forearm.L',3,0,-.29,0);add('hand.L',4,0,-.28,0);
  add('upper_arm.R',1,.235,.365,0);add('forearm.R',6,0,-.29,0);add('hand.R',7,0,-.28,0);
  add('thigh.L',0,-.105,-.015,0);add('shin.L',9,0,-.405,0);add('foot.L',10,0,-.405,0);
  add('thigh.R',0,.105,-.015,0);add('shin.R',12,0,-.405,0);add('foot.R',13,0,-.405,0);
  bones[0].updateMatrixWorld(true);return bones;
}

function mergeSkinned(parts,bones){
  const pos=[],normal=[],uv=[],co=[],index=[],si=[],sw=[];
  let offset=0;
  for(const {g,bone} of parts){
    const t=g.clone().applyMatrix4(bones[bone].matrixWorld),n=t.attributes.position.count;
    pos.push(...t.attributes.position.array);normal.push(...t.attributes.normal.array);
    const ca=t.attributes.color,ua=t.attributes.uv;
    for(let i=0;i<n;i++){
      co.push(ca?.getX(i)??1,ca?.getY(i)??1,ca?.getZ(i)??1);uv.push(ua?.getX(i)??0,ua?.getY(i)??0);si.push(bone,0,0,0);sw.push(1,0,0,0);
    }
    if(t.index)for(const i of t.index.array)index.push(i+offset);else for(let i=0;i<n;i++)index.push(i+offset);
    offset+=n;t.dispose();g.dispose();
  }
  const result=new THREE.BufferGeometry();
  result.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));result.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));result.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));result.setAttribute('color',new THREE.Float32BufferAttribute(co,3));result.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));result.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));result.setIndex(index);result.computeBoundingSphere();return result;
}

function faceplate(p,type,role){
  const pos=[],uv=[],co=[],ind=[],nx=24,ny=18,c=colour(p.mask);
  const width=v=>.062+.073*Math.sin(Math.PI*Math.pow(v,.73));
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const v=j/ny,u=i/nx*2-1;
    const z=.077+.087*Math.sqrt(Math.max(0,1-u*u))+.025*Math.exp(-u*u*40)*Math.sin(v*Math.PI);
    pos.push(u*width(v),.015+v*.3,z);uv.push(i/nx,v);
    const f=.93+.07*(1-Math.abs(u));co.push(c.r*f,c.g*f,c.b*f);
    if(i<nx&&j<ny){
      const uc=(i+.5)/nx*2-1,vc=(j+.5)/ny;
      // Actual openings reveal the dark head beneath the plate.
      const eyes=Math.abs(uc)>.24&&Math.abs(uc)<.70&&vc>.565&&vc<.635;
      const slit=type==='strider'&&Math.abs(uc)<.045&&vc>.28&&vc<.49;
      if(!eyes&&!slit){const a=j*(nx+1)+i,b=a+nx+1;ind.push(a,a+1,b,a+1,b+1,b);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(co,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();return g;
}

function buildGeometry(role,type,bones){
  const p=palette(role,type),body=[],mask=[];
  const add=(bone,g)=>body.push({bone,g});
  const cover=g=>mask.push({bone:B.head,g});
  const muscle=type==='anchor'?1.12:type==='strider'?.91:1;
  add(B.hips,loft([[-.115,.13,.098],[-.07,.179,.12],[.06,.178,.125],[.15,.145,.10]],p.under,16,.84));
  add(B.hips,loft([[.07,.185,.13],[.11,.188,.132],[.14,.15,.105]],p.edge,16,.8));
  add(B.chest,loft([[-.015,.143,.095],[.05,.165,.11],[.16,.187,.13],[.29,.216*muscle,.139],[.37,.245*muscle,.12],[.435,.16,.09],[.46,.075,.07]],p.cloth,18,.78));
  // Cross-cut tailored breast panels and raised collar, merged into the torso draw.
  add(B.chest,transform(shapePrism([[-.135,.075],[-.052,.065],[.192,.36],[.16,.405]],.011,p.edge),0,0,.119));
  add(B.chest,loft([[.427,.092,.079],[.46,.087,.074],[.483,.072,.064]],p.under,16,.82));
  add(B.chest,transform(shapePrism([[-.205,.31],[-.17,.42],[-.085,.438],[-.125,.28]],.024,p.wrap),0,0,.112));
  if(role==='player'){
    // A broad, asymmetrical back panel and folded collar are readable from the
    // actual trailing camera; identity is not confined to the hidden face.
    add(B.chest,transform(shapePrism([[-.18,.02],[-.035,.045],[.12,.365],[.055,.43],[-.14,.30]],.016,p.under),0,0,-.145));
    add(B.chest,transform(shapePrism([[-.20,.34],[-.18,.49],[-.06,.53],[-.055,.43]],.035,p.cloth),0,0,-.079));
    add(B.chest,transform(shapePrism([[.045,.43],[.065,.49],[.18,.46],[.21,.35]],.03,p.edge),0,0,-.073));
    add(B.hips,transform(shapePrism([[-.18,.03],[-.19,.11],[.18,.14],[.17,.055]],.014,p.under),0,0,-.139));
  }else if(type==='anchor'){
    // The anchor wears a low, continuous shoulder yoke and a broad breastplate.
    add(B.chest,transform(shapePrism([[-.27,.275],[-.31,.39],[-.15,.48],[.15,.48],[.31,.39],[.27,.275],[.14,.33],[-.14,.33]],.045,p.edge),0,0,.07));
    add(B.chest,transform(shapePrism([[-.17,.11],[-.20,.28],[.19,.28],[.17,.11],[0,.04]],.025,p.wrap),0,0,.137));
  }else if(type==='strider'){
    add(B.chest,transform(shapePrism([[-.14,.04],[-.11,.43],[-.045,.51],[-.01,.38],[.025,.04]],.023,p.wrap),0,0,-.14));
    add(B.chest,transform(shapePrism([[-.10,.42],[-.075,.54],[.03,.50],[.08,.42]],.027,p.edge),0,0,-.085));
  }else if(type==='leader'){
    add(B.chest,transform(shapePrism([[-.3,.24],[-.34,.40],[-.17,.5],[-.075,.46],[.075,.46],[.17,.5],[.34,.4],[.30,.24],[.17,.33],[-.17,.33]],.055,p.metal),0,0,.03));
    add(B.chest,transform(shapePrism([[-.21,.11],[-.14,.36],[.14,.36],[.21,.11],[0,.035]],.028,p.edge),0,0,.135));
  }else{
    add(B.chest,transform(shapePrism([[-.18,.13],[-.19,.38],[-.14,.45],[-.08,.39],[-.10,.14]],.024,p.wrap),0,0,-.135));
    add(B.chest,transform(shapePrism([[.085,.14],[.09,.39],[.14,.45],[.185,.38],[.18,.13]],.024,p.wrap),0,0,-.135));
  }
  // A smaller bare head exists beneath the removable covering. The jaw, ears,
  // short hairline and warm neck remain readable after the crest disappears.
  const skin=type==='anchor'?'#c49370':type==='strider'?'#966748':type==='leader'?'#946348':'#b77f5b';
  const hair=type==='leader'?'#68635b':'#342d27';
  add(B.head,loft([[-.06,.044,.042],[.015,.05,.046],[.065,.052,.046]],skin,14,.88));
  add(B.head,loft([[.025,.037,.042,.019],[.053,.066,.064,.012],[.115,.091,.075,.002],[.19,.094,.081],[.245,.081,.072,-.003],[.286,.052,.052,-.007],[.307,.014,.02,-.008]],skin,20,.88));
  add(B.head,loft([[.213,.095,.082,-.012],[.25,.087,.078,-.015],[.29,.056,.053,-.016],[.315,.014,.021,-.015]],hair,20,.92));
  add(B.head,transform(shapePrism([[-.012,.112],[.014,.109],[.008,.178],[-.004,.184]],.024,skin),0,0,.075));
  for(const s of [-1,1]){
    add(B.head,transform(loft([[.105,.01,.014],[.14,.017,.02],[.176,.01,.013]],skin,10,.78),s*.092,0,-.004));
    add(B.head,transform(shapePrism([[s*.025,.176],[s*.06,.174],[s*.058,.181],[s*.028,.184]],.002,p.dark),0,0,.071));
  }
  add(B.head,transform(shapePrism([[-.026,.092],[.024,.09],[.018,.095],[-.019,.098]],.001,'#734f3c'),0,0,.072));
  cover(loft([[-.025,.069,.06],[.035,.097,.083],[.14,.13,.099],[.245,.112,.093],[.29,.071,.068],[.315,.025,.035]],p.dark,18,.91));
  // Mask-side rims and an asymmetric flat crest have an authored silhouette.
  for(const s of [-1,1]){
    cover(transform(shapePrism([[s*.09,.11],[s*.134,.17],[s*.112,.265],[s*.083,.285]],.015,p.metal),0,0,.055));
  }
  const crest=type==='leader'?[[-.15,.23],[-.17,.31],[-.115,.37],[.13,.34],[.17,.24]]:role==='player'?[[-.074,.275],[-.063,.357],[-.025,.328],[.075,.30],[.065,.274]]:type==='strider'?[[-.045,.26],[-.035,.40],[.035,.37],[.04,.26]]:[[-.07,.275],[-.05,.325],[.065,.31],[.07,.275]];
  cover(transform(shapePrism(crest,.035,p.edge),0,0,-.022));
  if(role==='player'){
    cover(transform(shapePrism([[-.09,.08],[-.11,.21],[-.065,.29],[.055,.29],[.095,.20],[.07,.07]],.026,p.cloth),0,0,-.10));
    cover(transform(shapePrism([[-.012,.055],[-.026,.27],[.008,.29],[.021,.065]],.012,p.edge),0,0,-.123));
  }
  mask.push({g:faceplate(p,type,role),bone:B.head});
  // Inlaid incisions on the lower plate stay visible without emissive light.
  if(type!=='strider')for(const s of [-1,1]){
    mask.push({bone:B.head,g:transform(shapePrism([[s*.031,.04],[s*.037,.132],[s*.044,.138],[s*.039,.055]],.001,p.dark),0,0,.159)});
  }
  for(const side of ['L','R']){
    const upper=B[`upper${side}`],lower=B[`lower${side}`],hand=B[`hand${side}`];
    const thigh=B[`thigh${side}`],shin=B[`shin${side}`],foot=B[`foot${side}`];
    add(upper,loft([[-.305,.047,.052],[-.245,.061,.062],[-.13,.073*muscle,.071],[-.045,.082*muscle,.083],[.025,.056,.067]],p.cloth,14,.86));
    add(upper,loft([[-.08,.083*muscle,.083],[-.035,.087*muscle,.087],[.025,.062,.07]],p.cloth,14,.74));
    add(upper,transform(shapePrism([[-.066,-.095],[-.077,-.022],[-.035,.045],[.056,.027],[.084,-.065],[.04,-.112]],.018,role==='player'&&side==='L'?p.under:p.wrap),0,0,.062));
    add(lower,loft([[-.286,.031,.037],[-.22,.039,.045],[-.13,.055,.053],[-.05,.062,.06],[.023,.043,.044]],p.under,14,.88));
    add(lower,loft([[-.24,.041,.047],[-.20,.046,.051],[-.18,.05,.053]],p.wrap,14,.88));
    add(lower,transform(shapePrism([[-.034,-.22],[-.048,-.10],[-.028,-.045],[.042,-.075],[.033,-.226]],.016,role==='player'&&side==='R'?p.cloth:p.wrap),0,0,.043));
    add(hand,loft([[-.092,.035,.025],[-.067,.043,.033],[-.022,.038,.032],[.018,.031,.033]],p.under,12,.7));
    for(let finger=0;finger<4;finger++)add(hand,transform(loft([[-.055,.007,.01],[-.005,.009,.012]],p.wrap,7,.9),-.025+finger*.017,-.069,.002));
    add(hand,transform(loft([[-.054,.011,.015],[0,.017,.019]],p.wrap,8),side==='L'?.038:-.038,-.026,.012,0,0,side==='L'?-.4:.4));
    add(thigh,loft([[-.42,.048,.057],[-.33,.063,.072],[-.17,.082*muscle,.089],[-.065,.09*muscle,.095],[.02,.071,.078]],p.under,16,.84));
    add(thigh,transform(shapePrism([[-.047,-.37],[.042,-.37],[.055,-.305],[-.052,-.295]],.023,p.wrap),0,0,.049));
    add(shin,loft([[-.41,.032,.036],[-.34,.043,.046],[-.22,.058,.057],[-.1,.06,.061],[.025,.045,.051]],p.cloth,14,.83));
    add(shin,loft([[-.38,.044,.046],[-.32,.049,.049]],p.edge,14,.82));
    add(foot,loft([[-.081,.064,.132,.06],[-.052,.067,.144,.066],[.015,.057,.125,.05],[.064,.036,.053,-.01]],p.under,16,.62));
    add(foot,loft([[-.079,.065,.134,.061],[-.068,.069,.143,.066]],p.edge,16,.6));
  }
  const geo={body:mergeSkinned(body,bones),mask:mergeSkinned(mask,bones),heldMask:faceplate(p,type,role),refs:0};return geo;
}

function textile(){
  const w=64,data=new Uint8Array(w*w*4);
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4;
    const value=242+((x%4===0)?7:0)-((y%4===0)?8:0)+Math.round(Math.sin(x*1.7+y*.37)*3);
    data[i]=data[i+1]=data[i+2]=value;data[i+3]=255;
  }
  const t=new THREE.DataTexture(data,w,w,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(5,5);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
let weave=null,instances=0;
let contactTexture=null;

function contactMap(){
  const w=64,data=new Uint8Array(w*w*4);
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
    const dx=(x+.5-w/2)/(w/2),dy=(y+.5-w/2)/(w/2),d=Math.sqrt(dx*dx+dy*dy);
    const a=Math.pow(Math.max(0,1-d),2.8)*220,i=(y*w+x)*4;
    data[i]=data[i+1]=data[i+2]=255;data[i+3]=a;
  }
  const tex=new THREE.DataTexture(data,w,w,THREE.RGBAFormat);tex.magFilter=THREE.LinearFilter;tex.needsUpdate=true;return tex;
}

function makeCloth(p,role,type){
  const vertices=[],uv=[],colors=[],indices=[],records=[];
  const patterns=role==='player'?
    [{a:Math.PI*.24,span:1.12,len:.34},{a:Math.PI*.76,span:1.1,len:.46},{a:Math.PI*1.24,span:1.16,len:.67},{a:Math.PI*1.76,span:1.06,len:.47}]:
    type==='anchor'?[{a:Math.PI*.5,span:2.50,len:.31},{a:Math.PI*1.5,span:2.7,len:.38}]:
    type==='strider'?[{a:Math.PI*.26,span:1.05,len:.50},{a:Math.PI*.74,span:1.05,len:.50},{a:Math.PI*1.25,span:1.26,len:.71},{a:Math.PI*1.75,span:1.26,len:.66}]:
    type==='leader'?[{a:Math.PI*.24,span:1.22,len:.46},{a:Math.PI*.76,span:1.22,len:.46}]:
    [{a:Math.PI*.5,span:2.22,len:.31},{a:Math.PI*1.5,span:2.50,len:.39}];
  const panels=patterns.length,rows=8,cols=6;
  const cc=colour(p.cloth),ec=colour(p.edge);
  for(let panel=0;panel<panels;panel++){
    const theta=patterns[panel].a,length=patterns[panel].len;
    const span=patterns[panel].span,offset=vertices.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const t=j/rows,u=i/cols,a=theta+(u-.5)*span;
      // From the trailing camera, two unequal shaped tails expose the moving
      // legs. Shallow folds give the cloth thickness without another draw.
      const flare=1+(role==='player'?.43:.29)*t;
      const fold=role==='player'?Math.sin(u*Math.PI*3)*.012*(.3+.7*t):0;
      const x=Math.cos(a)*(.185*flare+fold),z=Math.sin(a)*(.138*flare+fold);
      const hem=role==='player'&&panel>1?(.07*Math.sin(u*Math.PI)+.10*(u-.5)*(panel===2?1:-1))*t:0;
      const y=.10-length*t+.035*Math.sin(u*Math.PI)*t+hem;
      vertices.push(x,y,z);uv.push(u,t*2);
      const edge=i===0||i===cols||j===rows,c=edge?ec:cc;
      const f=.94+.06*Math.sin(u*Math.PI);colors.push(c.r*f,c.g*f,c.b*f);
      records.push({x,y,z,t,a,panel});
      if(j<rows&&i<cols){const a0=offset+j*(cols+1)+i,b=a0+cols+1;indices.push(a0,b,a0+1,a0+1,b,b+1);}
    }
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
  const material=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.91,metalness:.02,side:THREE.DoubleSide,map:weave});
  const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
  return {mesh,geometry,material,records};
}

function makeMantle(p){
  const verts=[],uv=[],col=[],idx=[],records=[],rows=12,cols=14,c=colour(p.cloth),edge=colour(p.edge);
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const t=j/rows,u=i/cols*2-1;
    const width=.30-.07*Math.sin(t*Math.PI)+.08*t;
    const x=u*width,y=.38-1.22*t+.045*Math.abs(u)*t,z=-.115-.075*t-.035*Math.cos(u*Math.PI/2)+Math.cos(u*Math.PI*5)*.012*t;
    verts.push(x,y,z);uv.push(i/cols,t*3);const cc=i===0||i===cols||j===rows?edge:c;const shade=.91+.09*Math.cos(u*Math.PI*5);col.push(cc.r*shade,cc.g*shade,cc.b*shade);records.push({x,y,z,t,u});
    if(i<cols&&j<rows){const a=j*(cols+1)+i,b=a+cols+1;idx.push(a,a+1,b,a+1,b+1,b);}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geometry.setIndex(idx);geometry.computeVertexNormals();geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
  const material=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,map:weave,roughness:.89,metalness:.01,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;return {mesh,geometry,material,records};
}

export function createCharacter({role='player',type='follower',scale=1,seed=1}={}){
  if(!weave)weave=textile();if(!contactTexture)contactTexture=contactMap();instances++;
  const group=new THREE.Group();group.name=`performer-${role}-${type}`;
  const poseRoot=new THREE.Group();group.add(poseRoot);
  const bones=skeleton(),key=`${role}:${type}`,p=palette(role,type);
  if(!cache.has(key))cache.set(key,buildGeometry(role,type,bones));
  const geo=cache.get(key);geo.refs++;
  const material=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.83,metalness:.025,map:weave});
  const maskMaterial=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.48,metalness:.16,side:THREE.DoubleSide});
  const body=new THREE.SkinnedMesh(geo.body,material);body.name='sculpted articulated body';body.add(bones[0]);poseRoot.add(body);
  body.updateMatrixWorld(true);const skel=new THREE.Skeleton(bones);body.bind(skel);
  const mask=new THREE.SkinnedMesh(geo.mask,maskMaterial);mask.name='carved faceplate';poseRoot.add(mask);mask.bind(skel,new THREE.Matrix4());
  body.castShadow=mask.castShadow=true;body.receiveShadow=mask.receiveShadow=true;body.frustumCulled=mask.frustumCulled=false;
  const heldMask=new THREE.Mesh(geo.heldMask,maskMaterial);heldMask.name='removed faceplate in hand';heldMask.position.set(-.025,-.285,.018);heldMask.rotation.set(.15,-.5,.06);heldMask.castShadow=true;heldMask.receiveShadow=true;heldMask.visible=false;bones[B.handR].add(heldMask);
  const cloth=makeCloth(p,role,type);bones[B.hips].add(cloth.mesh);
  const mantle=type==='leader'?makeMantle(p):null;if(mantle)bones[B.chest].add(mantle.mesh);
  const scaleY=role==='player'?1:role==='supporter'?.96:type==='strider'?1.25:type==='anchor'?1.1:type==='leader'?1.79:1.04;
  const scaleX=role==='player'?1:role==='supporter'?.94:type==='strider'?.94:type==='anchor'?1.4:type==='leader'?1.43:1.01;
  poseRoot.scale.set(scale*scaleX,scale*scaleY,scale*(type==='anchor'?1.16:1));
  // A quiet contact term anchors the feet when the main directional shadow is
  // distant or soft. It is a floor decal, never a shadow caster.
  const contactGeometry=new THREE.PlaneGeometry(.94*scaleX*scale,.74*scale).rotateX(-Math.PI/2);
  const contactMaterial=new THREE.MeshBasicMaterial({color:'#1c2020',map:contactTexture,transparent:true,opacity:.43,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,toneMapped:false});
  const contact=new THREE.Mesh(contactGeometry,contactMaterial);contact.name='foot contact';contact.position.y=.054;contact.castShadow=false;contact.receiveShadow=false;contact.renderOrder=1;group.add(contact);
  const turnSign=(Math.abs(seed)%2)?1:-1;
  let gait=(seed*1.173)%TAU,deathClock=0,wasDead=false,releaseClock=role==='supporter'?1:0,wasFreed=role==='supporter',clothFrame=0,disposed=false;
  const targets=Array.from({length:bones.length},()=>new THREE.Euler());

  function leg(side,dx,dz,lift,hipY){
    const thigh=B[`thigh${side}`],shin=B[`shin${side}`],foot=B[`foot${side}`];
    const dy=.105+lift-(hipY-.015),d=clamp(Math.hypot(dy,dz),.20,.808),l=.405;
    const alpha=Math.acos(clamp(d/(2*l),-1,1));
    targets[thigh].x=Math.atan2(-dz,-dy)-alpha;
    targets[shin].x=2*alpha;
    targets[foot].x=-(targets[thigh].x+targets[shin].x);
    targets[thigh].z=Math.atan2(dx,-dy);
    targets[foot].z=-targets[thigh].z;
  }

  function update(actor={},time=0,dt=1/60){
    if(disposed)return;
    dt=clamp(finite(dt,1/60),0,.05);time=finite(time);
    const phase=actor.phase||'',action=actor.action||'idle';
    const released=!!actor.released||phase==='released'||role==='supporter';
    const freed=released&&role!=='player';
    if(freed){releaseClock=wasFreed?releaseClock+dt:0;wasFreed=true;}else{releaseClock=0;wasFreed=false;}
    const unmasked=freed&&(role==='supporter'||releaseClock>.22);
    mask.visible=!unmasked;heldMask.visible=unmasked;
    const dead=!released&&(action==='dead'||phase==='dead'||actor.health===0||actor.alive===false);
    if(dead){deathClock=wasDead?deathClock+dt:0;wasDead=true;}else {deathClock=0;wasDead=false;}
    const vx=finite(actor.vx),vz=finite(actor.vz),speed=Math.hypot(vx,vz);
    const moving=clamp(speed/6,0,1),facing=finite(actor.facing);
    const localX=speed>.02?(vx*Math.cos(facing)-vz*Math.sin(facing))/speed:0;
    const localZ=speed>.02?(vx*Math.sin(facing)+vz*Math.cos(facing))/speed:1;
    gait+=dt*(2+speed*1.8)*(moving>.02?1:0);
    const breathe=Math.sin(time*2.2+seed)*.009;
    let crouch=0,bodyLean=moving*.11,twist=Math.sin(gait)*.055*moving;
    targets.forEach(t=>t.set(0,0,0));
    targets[B.upperL].z=-.13;targets[B.upperR].z=.13;
    targets[B.upperL].x=Math.sin(gait)*.55*moving-.06;
    targets[B.upperR].x=-Math.sin(gait)*.55*moving-.06;
    targets[B.lowerL].x=-.22-.35*moving;targets[B.lowerR].x=-.22-.35*moving;
    targets[B.head].y=Math.sin(time*.63+seed)*.035;
    targets[B.head].x=-bodyLean*.5;
    if(!released){
      // The bound performers hold a deliberate guard. Release is readable as a
      // change of posture before any text announces it.
      const guard=1-moving*.55;
      if(role==='player'){
        targets[B.upperL].x=-.48*guard+Math.sin(gait)*.22*moving;
        targets[B.upperR].x=-.25*guard-Math.sin(gait)*.25*moving;
        targets[B.lowerL].x=-1.26*guard-.35*moving;targets[B.lowerR].x=-1.05*guard-.35*moving;
        targets[B.upperL].z=-.18;targets[B.upperR].z=.24;twist=-.12*guard;bodyLean+=.035*guard;crouch=.025*guard;
      }else{
        targets[B.upperL].x=-.31*guard+Math.sin(gait)*.26*moving;
        targets[B.upperR].x=-.31*guard-Math.sin(gait)*.26*moving;
        targets[B.lowerL].x=-.91*guard-.36*moving;targets[B.lowerR].x=-.91*guard-.36*moving;
        targets[B.upperL].z=type==='anchor'?-.32:-.15;targets[B.upperR].z=type==='anchor'?.32:.15;
        crouch=type==='anchor'?.07:.015;
      }
    }
    const duration=finite(actor.actionDuration,.42),at=finite(actor.actionTime);
    const ap=clamp(Number.isFinite(actor.actionProgress)?actor.actionProgress:at/Math.max(.01,duration),0,1);
    const pp=clamp(finite(actor.phaseTime)/Math.max(.01,finite(actor.phaseDuration,1)),0,1);
    const kind=actor.echo?.kind||action;
    const windup=phase==='windup';
    const executing=phase==='execute';
    const attack=(action==='jab'||action==='sweep')&&!windup&&phase!=='recover';

    if(windup){
      const tension=smooth(0,.8,pp);crouch=.035+.05*tension;twist=kind==='sweep'?-.57:-.29;bodyLean=-.04;
      targets[B.upperR].x=kind==='sweep'?-.74:-.68;targets[B.upperR].y=kind==='sweep'?-.8:-.22;
      targets[B.upperR].z=.24;targets[B.lowerR].x=-1.65;
      targets[B.upperL].x=-.65;targets[B.lowerL].x=-1.38;targets[B.upperL].z=-.17;
      targets[B.head].x=.06;targets[B.head].y=-twist*.65;
    }else if(attack||executing){
      const q=executing?clamp(pp*.72+.2,0,1):ap;
      const strike=smooth(.14,.36,q)*(1-smooth(.57,1,q));
      if(kind==='sweep'){
        const sweep=-.74+1.55*smooth(.15,.62,q);twist=sweep*(1-smooth(.72,1,q));
        targets[B.upperR].x=-1.18*strike-.12;
        targets[B.upperR].y=(-1.3+2.7*smooth(.13,.64,q))*strike;
        targets[B.upperR].z=.65*strike+.15;targets[B.lowerR].x=-.28-.25*(1-strike);
        targets[B.upperL].x=.38*strike-.2;targets[B.upperL].z=-.5*strike-.12;targets[B.lowerL].x=-1.15;
        bodyLean=.13*strike;crouch=.06*strike;
      }else{
        twist=-.26+.63*strike;bodyLean=.23*strike;crouch=.035*strike;
        targets[B.upperR].x=-.53-1.07*strike;targets[B.upperR].y=-.16+.12*strike;
        targets[B.upperR].z=.17-.1*strike;targets[B.lowerR].x=-1.5*(1-strike)-.03;
        targets[B.upperL].x=-.63;targets[B.lowerL].x=-1.45;targets[B.upperL].z=-.22;
      }
      targets[B.head].y=-twist*.65;targets[B.head].x=-bodyLean*.6;
    }else if(phase==='recover'){
      const relax=1-smooth(0,1,pp);twist=.24*relax;bodyLean=.16*relax;
      targets[B.upperR].x=-.45*relax;targets[B.lowerR].x=-.25-.65*relax;targets[B.upperL].x=-.26*relax;targets[B.lowerL].x=-.5;
    }
    if(action==='dash'){
      crouch=.19;bodyLean=.69;twist=localX*.12;
      targets[B.upperL].x=.65;targets[B.upperR].x=.55;targets[B.upperL].z=-.25;targets[B.upperR].z=.25;
      targets[B.lowerL].x=-1.25;targets[B.lowerR].x=-1.25;targets[B.head].x=-.46;
    }
    if(action==='hurt'||phase==='hurt'){
      const h=Math.sin(Math.PI*clamp(action==='hurt'?ap:pp,0,1));
      bodyLean=-.24*h;twist=.25*h*turnSign;crouch=.08*h;
      targets[B.upperL].z=-.35-.2*h;targets[B.upperR].z=.35+.2*h;
      targets[B.upperL].x=-.25;targets[B.upperR].x=-.4;targets[B.head].x=.23*h;
    }
    if(released){
      crouch=0;bodyLean=moving*.06-.015;twist=Math.sin(time*.82+seed)*.03;
      targets[B.upperL].x=Math.sin(gait)*.3*moving;
      targets[B.upperR].x=-Math.sin(gait)*.3*moving;
      targets[B.upperL].z=-.19;targets[B.upperR].z=.21;
      targets[B.upperL].y=targets[B.upperR].y=0;
      targets[B.lowerL].x=-.10;targets[B.lowerR].x=-.10;
      targets[B.head].y=Math.sin(time*.41+seed)*.14;
      targets[B.head].x=-.035;
      if(role!=='supporter'&&freed&&releaseClock<.85){
        const reach=smooth(0,.14,releaseClock)*(1-smooth(.38,.85,releaseClock));
        targets[B.upperR].x=targets[B.upperR].x*(1-reach)-1.8*reach;
        targets[B.upperR].z=.21-.72*reach;targets[B.lowerR].x=-.10-1.16*reach;
        targets[B.handR].x=-.18*reach;targets[B.head].x=-.035+.07*reach;
      }
      if(role==='supporter'&&(phase==='execute'||phase==='gesture')){
        const gesture=Math.sin(Math.PI*clamp(pp/.7,0,1));
        targets[B.upperL].x=-1.55*gesture;targets[B.upperR].x=-1.4*gesture;
        targets[B.upperL].z=-.59*gesture-.13;targets[B.upperR].z=.59*gesture+.13;
        targets[B.lowerL].x=-.16-.30*gesture;targets[B.lowerR].x=-.16-.28*gesture;
        targets[B.head].x=-.12*gesture;bodyLean=-.055*gesture;
      }
    }
    if(dead){crouch=.25*smooth(0,.4,deathClock);bodyLean=.25;twist=.16*turnSign;targets[B.upperL].x=-.4;targets[B.upperR].x=-.3;targets[B.upperL].z=-.45;targets[B.upperR].z=.35;targets[B.lowerL].x=-.8;targets[B.lowerR].x=-.9;targets[B.head].x=.28;}
    const hipY=.9-crouch+(dead?0:breathe+Math.cos(gait*2)*.012*moving);
    bones[B.hips].position.y=hipY;
    targets[B.chest].x=bodyLean;targets[B.chest].y=twist;
    const stride=(dead?0:moving)*.38;
    for(const side of ['L','R']){
      const gp=gait+(side==='L'?0:Math.PI),front=Math.cos(gp)*stride;
      const lift=Math.max(0,-Math.sin(gp))*.14*moving;
      leg(side,front*localX,front*localZ,lift,hipY);
    }
    // Fast attack posing preserves timing. Breathing and locomotion are damped.
    const blend=1-Math.exp(-dt*((attack||executing||windup)?34:19));
    bones.forEach((bone,i)=>{const t=targets[i];bone.rotation.x+=(t.x-bone.rotation.x)*blend;bone.rotation.y+=(t.y-bone.rotation.y)*blend;bone.rotation.z+=(t.z-bone.rotation.z)*blend;});
    poseRoot.rotation.z=dead?turnSign*1.53*smooth(.22,.82,deathClock):0;
    poseRoot.position.y=dead?.13*smooth(.22,.82,deathClock):0;
    const hurt=(action==='hurt'||phase==='hurt')?.14:0;
    const guarded=clamp(finite(actor.guardFlash)/.2,0,1)*.045;
    material.emissive.setRGB(hurt*.9+guarded,hurt*.34+guarded*.54,hurt*.13+guarded*.16);
    maskMaterial.emissive.setRGB(hurt*.32,hurt*.19,hurt*.08);
    material.color.copy(WHITE).lerp(RELEASED_TINT,freed?.12:0);
    heldMask.rotation.x=.15+Math.sin(gait)*moving*.14;
    const attrs=cloth.geometry.attributes.position;
    const flutter=dead?.008:.022+moving*.022;
    const velocityFactor=clamp(speed/8,0,1);
    for(let i=0;i<cloth.records.length;i++){
      const r=cloth.records[i],loose=r.t*r.t;
      const ripple=Math.sin(time*7.6+r.panel*1.7-r.t*3.1)*flutter*loose;
      attrs.setXYZ(i,r.x+Math.cos(r.a)*ripple-localX*velocityFactor*.10*loose,r.y+Math.abs(ripple)*.23,r.z+Math.sin(r.a)*ripple-localZ*velocityFactor*.13*loose+twist*.035*Math.cos(r.a)*loose);
    }
    attrs.needsUpdate=true;if((clothFrame++%2)===0)cloth.geometry.computeVertexNormals();
    if(mantle){
      const ma=mantle.geometry.attributes.position;
      for(let i=0;i<mantle.records.length;i++){
        const r=mantle.records[i],loose=r.t*r.t,ripple=Math.sin(time*4.2-r.t*4+r.u*2)*(dead?.004:.025)*loose;
        ma.setXYZ(i,r.x-localX*.08*velocityFactor*loose+twist*.035*loose,r.y+Math.abs(ripple)*.3,r.z-localZ*.14*velocityFactor*loose+ripple);
      }
      ma.needsUpdate=true;if(clothFrame%2===0)mantle.geometry.computeVertexNormals();
    }
    contactMaterial.opacity=dead?.29:.43;
  }

  update({},0,1/60);
  return {group,update,dispose(){if(disposed)return;disposed=true;group.removeFromParent();skel.dispose();material.dispose();maskMaterial.dispose();cloth.material.dispose();cloth.geometry.dispose();if(mantle){mantle.material.dispose();mantle.geometry.dispose();}contactGeometry.dispose();contactMaterial.dispose();geo.refs--;if(geo.refs<=0){geo.body.dispose();geo.mask.dispose();geo.heldMask.dispose();cache.delete(key);}instances--;if(instances===0){if(weave){weave.dispose();weave=null;}if(contactTexture){contactTexture.dispose();contactTexture=null;}}}};
}

export function createSupporter(seed=1){return createCharacter({role:'supporter',type:'follower',seed});}
