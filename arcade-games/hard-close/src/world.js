import { createSurfaceKit } from './materials.js';
import { createCharacter } from './character.js';
import { edgePosition, launchVelocity, PHYSICS } from './simulation.js';
import { loadMachinery } from './machinery.js';

export function createWorld(THREE, scene, level) {
  const root=new THREE.Group();root.name='hard-close-depot';scene.add(root);
  const kit=createSurfaceKit(THREE),m=kit.mat,character=createCharacter(THREE);root.add(character.group);
  const labels=[],extraMaterials=[],extraGeometries=[],detailGroups=[],roofTrusses=[],doorViews=new Map(),shutterViews=new Map();
  const V=(x,y,z)=>new THREE.Vector3(x,y,z),Y=V(0,1,0),X=V(1,0,0),Z=V(0,0,1);
  const roomGroups=level.sections.map(s=>{const g=new THREE.Group();g.name=`bay-${s.id}`;root.add(g);return g;});
  const roomBatches=roomGroups.map(g=>kit.batch(g));
  const groundBatch=kit.batch(root);
  let quality='high',lastSection=-99,lastState=null,clock=0,machinery=null,disposed=false;
  const assetStatus={state:'loading',source:'original AFTERCURRENT machinery'};
  function label(parent,title,subtitle,w,h,x,y,z,rotationY=Math.PI,color='#e8dfc5',ink='#254649') {
    if(typeof document==='undefined')return null;
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
    const c=canvas.getContext('2d');if(!c)return null;
    if(color){c.fillStyle=color;c.fillRect(0,0,1024,256);}else c.clearRect(0,0,1024,256);
    c.fillStyle=ink;c.fillRect(26,26,13,204);
    c.font='800 108px "Arial Narrow", "Helvetica Neue", sans-serif';c.textBaseline='middle';c.fillText(title,67,112,914);
    c.font='600 27px monospace';c.fillText(subtitle,71,206,901);
    const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
    const mat=new THREE.MeshStandardMaterial({map:t,roughness:.88,metalness:.05,side:THREE.DoubleSide,transparent:!color,depthWrite:!!color});
    const geo=new THREE.PlaneGeometry(w,h);const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.rotation.y=rotationY;mesh.receiveShadow=true;parent.add(mesh);
    labels.push({texture:t,material:mat,geometry:geo});return mesh;
  }
  function floorStencil(parent,title,w,d,x,y,z){const a=label(parent,title,'',w,d,x,y,z,0,null,'#c7cfb9');if(a){a.rotation.x=-Math.PI/2;a.rotation.z=Math.PI;a.material.userData.flatPaint=true;a.castShadow=false;}}
  function post(b,x,z,bottom,top,width=.45){
    const h=top-bottom;b.box(m.steel,x,(top+bottom)/2,z,width*.34,h,width);
    b.box(m.steelLight,x-width*.38,(top+bottom)/2,z,width*.18,h,width*1.2);
    b.box(m.steelLight,x+width*.38,(top+bottom)/2,z,width*.18,h,width*1.2);
    b.box(m.zinc,x,bottom+.09,z,width*2.1,.18,width*2.0);
    for(const dx of [-1,1])for(const dz of [-1,1])b.cylinder(m.black,x+dx*width*.69,bottom+.20,z+dz*width*.65,.053,.06);
  }
  function sideRecess(b,y,z,width,height,window=false){
    b.box(m.black,-18.83,y,z,.19,height+.40,width+.40);
    b.box(window?m.warmWindow:m.roof,-18.70,y,z,.17,height,width);
    for(const zz of [z-width/2,z+width/2])b.box(m.steelLight,-18.54,y,zz,.16,height+.22,.13);
    for(const yy of [y-height/2,y+height/2])b.box(m.zinc,-18.54,yy,z,.16,.10,width+.15);
    if(window)for(let zz=z-width/2+2;zz<z+width/2;zz+=2)b.box(m.steel,-18.48,y,zz,.20,height,.09);
    else for(let yy=y-height/2+.3;yy<y+height/2;yy+=.45)b.box(m.steelLight,-18.48,yy,z,.13,.055,width);
  }
  function purposeArchitecture(s,index,b){
    const y=s.y||0,z=s.startZ;
    if(index===0){
      // Administrative service windows form the staffed edge of the entrance hall.
      for(const zz of [z+25,z+43]){sideRecess(b,y+3.8,zz,10,3.0,true);b.box(m.ivory,-18.43,y+2.18,zz,.60,.16,10.5);}
    }else if(index===1){
      // Sorting chutes connect the side wall to the lower roller line.
      for(const zz of [z+23,z+47]){
        sideRecess(b,y+4.1,zz,9,3.3);
        b.box(m.roof,-14.6,-7.32,zz,8.5,.32,3.8);
        for(const dz of [-1.8,1.8])b.box(m.zinc,-14.6,-7.0,zz+dz,8.6,.6,.12);
        for(let x=-18.5;x<-10;x+=.65)b.cylinder(m.steelLight,x,-7.04,zz,.16,3.5,new THREE.Quaternion().setFromAxisAngle(X,Math.PI/2));
      }
    }else if(index===2){
      // The shutter bank's counterweight recesses and header ducts are one system.
      for(const zz of [z+24,z+44]){
        sideRecess(b,y+3.2,zz,8.3,6.0);
        for(const dz of [-4.6,4.6]){b.box(m.black,-18.45,y+3.4,zz+dz,.20,7.6,.40);b.box(m.oxideDark,-18.20,y+1.8,zz+dz,.38,2.2,.74);}
        b.box(m.steelLight,-18.25,y+7.15,zz,.74,.90,10.5);
      }
    }else if(index===3){
      // A non-playable service gallery identifies the loading loft at a glance.
      b.box(m.steel,-18.0,y+7.0,z+34,2.1,.35,28);
      for(const zz of [z+20,z+27,z+34,z+41,z+48]){
        b.beam(m.steelLight,V(-18.9,y+4.6,zz),V(-16.95,y+6.85,zz),.18,.20);
        b.box(m.steelLight,-17.0,y+7.65,zz,.08,1.1,.10);
      }
      b.box(m.floorStripe,-17.0,y+8.2,z+34,.08,.08,28);
      for(const zz of [z+24,z+43])sideRecess(b,y+10.6,zz,11,3.7,true);
    }else if(index===4){
      // Large dock apertures, not loose props, give the cross-dock its wider rhythm.
      for(const zz of [z+24,z+46]){
        sideRecess(b,y+3.0,zz,13,6.1);
        for(const dz of [-6.8,6.8])b.box(m.rubber,-18.3,y+.1,zz+dz,.65,2.1,.45);
        b.box(m.floorStripe,-18.3,y+6.5,zz,.24,.30,14.1);
      }
    }else{
      // A fixed switchboard bank belongs to the drive hall's far service wall.
      for(let zz=z+21;zz<z+50;zz+=5.5){
        b.box(m.black,-18.40,y+2.4,zz,1.0,5.0,4.9);
        b.box(m.steelLight,-17.86,y+2.4,zz,.13,4.65,4.5);
        b.box(m.dark,-17.76,y+3.45,zz,.12,.90,3.4);
        b.box(m.ivory,-17.67,y+3.45,zz,.04,.24,2.4);
        b.box(m.zinc,-17.66,y+1.35,zz+1.45,.14,.67,.07);
      }
    }
  }
  function makeOuterWorks(){
    const group=new THREE.Group();group.name='depot-side-works';root.add(group);const b=kit.batch(group);
    // A continuous neighbouring hall supplies the middle distance behind the glass.
    for(const s of level.sections){
      const top=(s.y||0)+15.5,mid=(s.startZ+s.endZ)/2,span=s.endZ-s.startZ;
      b.box(m.backdrop,-35,(-10+top)/2,mid,20,top+10,span-.2);
      b.box(m.window,-24.94,top-3.4,mid,.14,3.8,span-3);
      for(let zz=s.startZ+2;zz<s.endZ;zz+=6)b.box(m.steel,-24.80,top-3.4,zz,.20,4.0,.20);
      for(let zz=s.startZ;zz<s.endZ;zz+=16){
        b.beam(m.roof,V(-35,top+2.3,zz),V(-35,top,zz+16),20,.22);
        b.box(m.warmWindow,-35,top+1.0,zz+.12,19.5,1.95,.14);
        b.box(m.steel,-35,top+2.1,zz+.10,20,.13,.16);
      }
    }
    for(const mesh of b.finish()){mesh.castShadow=false;mesh.receiveShadow=false;}
    // The terminal facade gives the drive an architectural destination.
    const fy=level.platforms.find(p=>p.kind==='drive')?.y||0,z=level.length+28;
    const tb=kit.batch(roomGroups.at(-1)||root);
    tb.box(m.backdrop,0,(fy+16-10)/2,z,48,fy+26,1.4);
    for(const x of [-23,-15,-7,1,9,17,23]){
      tb.box(m.steel,x,fy+3,z-.79,.35,26,.25);
      tb.box(m.steelLight,x,fy+3,z-.96,.13,26,.10);
    }
    tb.box(m.window,0,fy+11.6,z-.76,45,3.8,.16);
    for(let x=-22;x<=22;x+=4)tb.box(m.steel,x,fy+11.6,z-.93,.14,4,.14);
    for(const x of [-14,0,14]){
      tb.box(m.dark,x,fy+4.25,z-.78,10,8.5,.17);
      for(let yy=fy+.4;yy<fy+8.5;yy+=.65)tb.box(m.steelLight,x,yy,z-.91,9.6,.08,.13);
    }
    tb.box(m.zinc,0,fy+9.0,z-.92,47,.15,.25);tb.finish();
  }
  function makeArchitecture(s,index){
    const g=roomGroups[index],b=roomBatches[index],y=s.y||0,mid=(s.startZ+s.endZ)/2,span=s.endZ-s.startZ;
    // The open central roof preserves the playable silhouette. The far wall supplies scale.
    b.box(m.foundation,-19.55,y-3.55,mid,1.1,12.5,span);
    b.box(m.steel,-19.3,y+4.1,mid,.23,3.6,span-.5);
    b.box(m.zinc,-19.05,y+5.95,mid,.18,.16,span-.2);
    for(let z=s.startZ+2;z<s.endZ;z+=4){b.box(m.steelLight,-19.13,y+4.2,z,.18,3.3,.12);}
    const roof=new THREE.Group();g.add(roof);const rb=kit.batch(roof);
    for(const z of [s.startZ+3,s.startZ+31,s.endZ-3]){
      post(b,-18.65,z,-10,y+17,.62);post(b,18.65,z,-10,y+17,.62);
      const truss=new THREE.Group();truss.name=`roof-truss-${index}-${z}`;g.add(truss);roofTrusses.push({group:truss,z});const tb=kit.batch(truss);
      tb.box(m.steel,0,y+15.5,z,37.8,.23,.30);tb.box(m.steelLight,0,y+17.05,z,37.8,.18,.22);
      for(let x=-18;x<18;x+=4.5){tb.beam(m.steelLight,V(x,y+15.5,z),V(x+2.25,y+17.05,z),.13);tb.beam(m.steelLight,V(x+2.25,y+17.05,z),V(x+4.5,y+15.5,z),.13);}
      tb.beam(m.steel,V(-18.65,y+11,z),V(-14.9,y+15.5,z),.22);
      tb.beam(m.steel,V(18.65,y+11,z),V(14.9,y+15.5,z),.22);tb.finish();
    }
    for(const x of [-17.6,-14.1,14.1,17.6])b.box(m.steelLight,x,y+17.05,mid,.18,.19,span);
    for(let z=s.startZ+1.3;z<s.endZ;z+=3.2){
      rb.box(m.zinc,-16.0,y+17.3,z,6,.055,2.7);rb.box(m.steelLight,16.0,y+17.3,z,6,.06,2.7);
      b.box(m.steelLight,-18.95,y+9.5,z,.15,7,.10);
    }
    rb.finish();detailGroups.push(roof);
    const glass=kit.mesh(kit.bevelBox(.04,6.5,span-2,.004),m.glass,g,-19.03,y+9.5,mid);glass.castShadow=false;detailGroups.push(glass);
    // Suspended utility rails and conduits follow the building, never the player.
    b.box(m.oxideDark,-14.8,y+11.9,mid,.25,.23,span);
    for(let z=s.startZ+5;z<s.endZ;z+=8){b.box(m.black,-14.8,y+13.7,z,.055,3.6,.055);b.box(m.zinc,-14.8,y+11.9,z,.55,.055,.6);}
    for(const x of [-8.5,8.5]){
      b.box(m.black,x,-7.85,mid,3.7,.3,span-3);
      b.box(m.zinc,x-1.95,-7.5,mid,.16,.55,span-3);b.box(m.zinc,x+1.95,-7.5,mid,.16,.55,span-3);
      const q=new THREE.Quaternion().setFromAxisAngle(Z,Math.PI/2);
      for(let z=s.startZ+1.5;z<s.endZ;z+=2.3)b.cylinder(m.steelLight,x,-7.55,z,.19,3.75,q);
    }
    label(g,`${String(index+1).padStart(2,'0')}  ${s.name}`,'DEPOT / FREIGHT HANDLING  —  KEEP THE SWING CLEAR',10,2.5,-18.72,y+6.45,s.startZ+11,Math.PI/2);
    b.box(m.steel,-18.83,y+6.45,s.startZ+11,.13,2.7,10.2);
    for(const yy of [y+5.27,y+7.63])for(const zz of [s.startZ+6.2,s.startZ+15.8])b.cylinder(m.zinc,-18.68,yy,zz,.055,.07,new THREE.Quaternion().setFromAxisAngle(Z,Math.PI/2));
    b.box(m.steelLight,-18.94,y+.7,mid,.14,.10,span-.4);b.box(m.zinc,-18.94,y+2.05,mid,.12,.07,span-.4);
    // Wall-mounted extraction fans give the repeated volume a mechanical rhythm.
    for(const z of [s.startZ+18,s.startZ+49]){
      const q=new THREE.Quaternion().setFromAxisAngle(Z,Math.PI/2);
      b.cylinder(m.black,-18.9,y+4.2,z,.85,.18,q);b.cylinder(m.zinc,-18.76,y+4.2,z,.18,.22,q);
      for(let j=0;j<8;j++){const a=j*Math.PI/4;b.beam(m.steelLight,V(-18.65,y+4.2+Math.cos(a)*.25,z+Math.sin(a)*.25),V(-18.65,y+4.2+Math.cos(a+.3)*.72,z+Math.sin(a+.3)*.72),.16,.08);}
    }
    purposeArchitecture(s,index,b);
  }
  groundBatch.box(m.foundation,0,-10.45,level.length/2,120,.55,level.length+160);
  for(let z=-20;z<level.length+40;z+=8)groundBatch.box(m.joint,0,-10.165,z,62,.012,.038);
  for(const x of [-16.4,16.4]){
    groundBatch.box(m.black,x,-10.16,level.length/2,.72,.025,level.length+65);
    for(let z=-29;z<level.length+32;z+=.8)groundBatch.box(m.zinc,x,-10.135,z,.75,.028,.085);
  }
  level.sections.forEach(makeArchitecture);
  makeOuterWorks();
  for(const p of level.platforms){
    const g=roomGroups[p.section]||root,b=roomBatches[p.section]||groundBatch;
    const slab=kit.mesh(kit.deckGeometry(p.w,p.d),kit.deckMaterial(p.section,p.kind),g,p.x,p.y-.33,p.z);slab.name=p.id;
    b.box(m.concreteSide,p.x,p.y-.79,p.z,p.w-.13,.26,p.d-.13);
    for(const x of [p.x-p.w/2+.10,p.x+p.w/2-.10])b.box(m.steel,x,p.y-.53,p.z,.20,.45,p.d);
    for(const z of [p.z-p.d/2+.10,p.z+p.d/2-.10])b.box(m.steel,p.x,p.y-.53,z,p.w,.45,.20);
    for(const x of [p.x-p.w/2+.055,p.x+p.w/2-.055])b.box(m.paint,x,p.y+.004,p.z,.11,.008,p.d);
    for(const z of [p.z-p.d/2+.055,p.z+p.d/2-.055])b.box(m.paint,p.x,p.y+.004,z,p.w-.22,.008,.11);
    if(p.w>10&&p.kind!=='exit'){
      const lane=Math.min(7.2,p.w*.35);
      b.box(m.floorPaint,p.x,p.y+.003,p.z,lane,.004,Math.max(1,p.d-2.2));
      for(let zz=p.z-p.d/2+2;zz<p.z+p.d/2-1;zz+=3.2)for(const x of [p.x-lane/2,p.x+lane/2])b.box(m.paint,x,p.y+.008,zz,.065,.006,1.3);
    }
    for(const x of [p.x-p.w/2+.43,p.x+p.w/2-.43])b.box(m.floorStripe,x,p.y+.010,p.z,.12,.012,p.d-.72);
    for(const z of [p.z-p.d/2+.43,p.z+p.d/2-.43])b.box(m.floorStripe,p.x,p.y+.010,z,p.w-.72,.012,.12);
    for(let x=p.x-p.w/2+5;x<p.x+p.w/2-1;x+=5)b.box(m.joint,x,p.y+.009,p.z,.030,.012,p.d-.20);
    for(let z=p.z-p.d/2+5;z<p.z+p.d/2-1;z+=5)b.box(m.joint,p.x,p.y+.009,z,p.w-.20,.012,.030);
    // Surface stripes show the actual platform boundaries; there are no decorative rail colliders.
    if(p.w>10)for(let x=p.x-p.w/2+.9;x<p.x+p.w/2-.7;x+=1.2){b.box(m.paint,x,p.y+.011,p.z+p.d/2-.75,.38,.008,.57,Math.PI/4);}
    const supportBottom=-10,top=p.y-.9;
    for(const x of [p.x-p.w*.32,p.x+p.w*.32])for(const z of [p.z-p.d*.30,p.z+p.d*.30])post(b,x,z,supportBottom,top,.52);
    for(const z of [p.z-p.d*.30,p.z+p.d*.30]){
      b.box(m.steel,p.x,p.y-1.08,z,p.w-.8,.38,.18);
      b.box(m.steelLight,p.x,p.y-.86,z,p.w-.7,.075,.48);b.box(m.steelLight,p.x,p.y-1.30,z,p.w-.7,.075,.48);
    }
    for(let z=p.z-p.d/2+1.1;z<p.z+p.d/2-.6;z+=2.1)for(const x of [p.x-p.w/2-.012,p.x+p.w/2+.012])b.cylinder(m.zinc,x,p.y-.48,z,.039,.055,new THREE.Quaternion().setFromAxisAngle(Z,Math.PI/2));
    if(p.checkpoint){floorStencil(g,p.kind==='drive'?'MAIN DRIVE':level.sections[p.section]?.name||'DEPOT',5.6,1.1,p.x-7,p.y+.020,p.z-p.d*.28);}
  }
  function door(def){
    const parent=roomGroups[def.section]||root,group=new THREE.Group();group.name=def.id;group.position.set(def.x,def.y,def.z);parent.add(group);
    const b=kit.batch(group),base=kit.batch(parent),r=def.r;
    const bracket=new THREE.Group();bracket.name=`${def.id}-grip`;group.add(bracket);
    let grabMaterial=new THREE.MeshStandardMaterial({color:0xfff4d8,roughness:.48,metalness:.08,emissive:0xdabe78,emissiveIntensity:0});extraMaterials.push(grabMaterial);
    if(def.axis==='y'){
      b.box(m.oxide,r/2,-1.10,0,r+.25,.25,.25);b.box(m.oxide,r/2,1.45,0,r+.25,.24,.25);
      b.box(m.oxideDark,.11,.17,0,.27,2.84,.32);b.box(m.ivory,r,.17,0,.25,2.84,.29);
      b.box(m.oxideDark,r/2,-.69,0,r-.23,.52,.11);
      b.box(m.zinc,r/2,-.38,.07,r-.20,.055,.065);
      b.box(m.oxide,r/2,.47,0,r-.23,.12,.13);
      b.beam(m.oxideDark,V(.25,-.94,0),V(r-.18,1.29,0),.13,.10);
      for(let x=.75;x<r-.45;x+=.72)b.box(m.oxideDark,x,.67,0,.047,1.38,.055);
      for(const y of [-.88,.36,1.20]){b.cylinder(m.zinc,0,y,0,.205,.30);b.cylinder(m.black,0,y+.18,0,.13,.07);}
      bracket.position.set(r,0,0);
      kit.mesh(kit.bevelBox(.44,.94,.23,.032),m.black,bracket,0,0,.015);
      kit.mesh(kit.bevelBox(.28,.72,.34,.028),grabMaterial,bracket,0,0,0);
      b.box(m.black,r,-.33,0,.28,.08,.32);b.box(m.black,r,.33,0,.28,.08,.32);
      b.box(m.ivory,r+.13,.23,0,.25,.07,.19);b.box(m.ivory,r+.13,-.23,0,.25,.07,.19);
      b.box(m.ivory,r+.24,0,0,.07,.47,.19);
      for(let x=.35;x<r;x+=.8)for(const y of [-1.1,1.45])b.cylinder(m.zinc,x,y,.154,.036,.04,new THREE.Quaternion().setFromAxisAngle(X,Math.PI/2));
    }else{
      for(const x of [-1.35,1.35])b.box(m.oxide,x,0,r/2,.22,.27,r+.2);
      b.box(m.oxide,0,0,.04,2.9,.30,.25);b.box(m.ivory,0,0,r,2.9,.25,.25);
      for(let z=.75;z<r-.3;z+=.7)b.box(m.steelLight,0,0,z,2.6,.095,.12);
      b.beam(m.oxideDark,V(-1.2,0,.25),V(1.2,0,r-.25),.13,.10);
      bracket.position.set(0,0,r);kit.mesh(kit.bevelBox(.94,.27,.45,.025),m.black,bracket,0,0,.015);kit.mesh(kit.bevelBox(.76,.32,.30,.025),grabMaterial,bracket,0,0,0);
      base.cylinder(m.zinc,def.x,def.y,def.z,.26,3.5,new THREE.Quaternion().setFromAxisAngle(Z,Math.PI/2));
      post(base,def.x-1.8,def.z,-10,def.y,.42);post(base,def.x+1.8,def.z,-10,def.y,.42);
    }
    b.finish();
    if(def.axis==='y'){
      post(base,def.x,def.z,-10,def.y+1.68,.38);
      base.box(m.black,def.x,def.y-1.23,def.z,.95,.17,.95);
    }
    const stops=[];
    for(const angle of [def.minAngle,def.maxAngle]){
      const e=edgePosition({...def,angle});const stop=new THREE.Group();parent.add(stop);stop.position.set(e.x,e.y-1.25,e.z);const sb=kit.batch(stop);
      sb.box(m.zinc,0,.13,0,.95,.26,.95);sb.box(m.steel,0,.50,0,.42,.64,.42);sb.box(m.rubber,0,.87,0,.57,.18,.55);
      sb.box(m.stripe,0,.64,-.225,.44,.18,.014);sb.beam(m.steel,V(-.40,.14,0),V(0,.70,0),.13);sb.finish();stops.push(stop);
    }
    base.finish();
    let gear=null,driveFallback=null;
    if(def.final){
      const shaft=kit.mesh(kit.keep(new THREE.CylinderGeometry(.26,.34,2.4,16)),m.zinc,parent,def.x,def.y+2.45,def.z);shaft.name='main-drive-shaft';
      const drive=new THREE.Group();drive.position.set(def.x,def.y+3.6,def.z);parent.add(drive);driveFallback=drive;const db=kit.batch(drive);
      db.cylinder(m.steel,0,0,0,2.05,1.8);db.cylinder(m.zinc,0,1.0,0,2.22,.20);db.cylinder(m.oxideDark,0,-.93,0,2.2,.18);
      for(let j=0;j<20;j++){const a=j/20*Math.PI*2;db.box(m.steelLight,Math.cos(a)*2.14,0,Math.sin(a)*2.14,.27,1.55,.27,a);}
      db.finish();gear=new THREE.Group();drive.add(gear);const gb=kit.batch(gear);
      for(let j=0;j<6;j++){const a=j/6*Math.PI*2;gb.beam(m.brass,V(0,1.13,0),V(Math.cos(a)*1.9,1.13,Math.sin(a)*1.9),.14);}
      gb.cylinder(m.black,0,1.16,0,.31,.18);gb.finish();
      label(parent,'MAIN DRIVE','LOAD THE SWING / STRIKE THE STOP',5.8,1.25,5,def.y+6.5,level.length+27.15,Math.PI);
    }
    const view={def,group,bracket,grabMaterial,stops,gear,driveFallback};doorViews.set(def.id,view);
  }
  level.doors.forEach(door);
  function shutter(def,parent,exit=false){
    const b=kit.batch(parent),baseY=def.y,w=def.w,h=def.h;
    for(const x of [def.x-w/2-.35,def.x+w/2+.35]){
      post(b,x,def.z,baseY-.7,baseY+h+.8,.47);
      b.box(m.zinc,x,baseY+h/2+.15,def.z-.24,.14,h+.3,.13);
    }
    b.box(m.steel,def.x,baseY+h+.4,def.z,w+1.5,.8,.9);
    b.box(m.zinc,def.x,baseY+h+.04,def.z-.48,w+1.2,.08,.1);
    // Slats retract into a fixed header. No visible panel remains above the
    // simulation's y+h collision limit, including at a completely open gate.
    const panel=new THREE.Group();panel.name=`${def.id}-panel`;panel.position.set(def.x,baseY,def.z);parent.add(panel);
    const skin=kit.mesh(kit.bevelBox(w,1,.25,.018),exit?m.steel:m.oxideDark,panel,0,h/2,0);skin.name=`${def.id}-skin`;skin.scale.y=h;skin.visible=!exit;
    const ribs=[];
    for(const spec of [{offset:0,half:.026,depth:.12,z:-.17,material:m.steelLight},{offset:.065,half:.011,depth:.018,z:-.139,material:m.black}]){
      const rows=[];for(let y=.28;y<h;y+=.37)rows.push(y+spec.offset);
      const mesh=new THREE.InstancedMesh(kit.bevelBox(w,spec.half*2,spec.depth,Math.min(.008,spec.depth*.1)),spec.material,rows.length);
      mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=`${def.id}-${spec.offset?'seams':'ribs'}`;panel.add(mesh);
      ribs.push({...spec,rows,mesh,pose:new THREE.Object3D()});
    }
    let grille=null;
    if(exit){
      const xs=[];for(let x=-w/2+.45;x<w/2-.2;x+=1.35)xs.push(x);
      const mesh=new THREE.InstancedMesh(kit.bevelBox(.065,1,.09,.009),m.steelLight,xs.length);mesh.name='staff-gate-grille';mesh.castShadow=true;mesh.receiveShadow=true;panel.add(mesh);
      grille={mesh,xs,pose:new THREE.Object3D()};
    }
    const lower=new THREE.Group();panel.add(lower);const pb=kit.batch(lower);
    pb.box(m.stripe,0,.17,-.03,w+.25,.34,.43);pb.box(m.rubber,0,.035,-.03,w+.28,.07,.46);
    for(let x=-w/2+.4;x<w/2;x+=1.2)pb.box(m.black,x,.17,-.259,.44,.32,.014);pb.finish();
    const weight=new THREE.Group();weight.position.set(def.x+w/2+.95,baseY+h*1.35,def.z);parent.add(weight);const wb=kit.batch(weight);
    wb.box(m.black,0,0,0,.6,1.6,.75);for(let y=-.6;y<.7;y+=.28)wb.box(m.zinc,0,y,0,.69,.08,.83);wb.finish();
    b.box(m.black,def.x+w/2+.95,baseY+h/2,def.z,.045,h,.045);
    const brace=new THREE.Group();brace.name=`${def.id}-ratchet`;brace.position.set(def.x+w/2+.2,baseY+h+.22,def.z);parent.add(brace);const bb=kit.batch(brace);
    bb.box(m.stripe,-.33,0,-.15,1.45,.23,.65);bb.cylinder(m.zinc,.1,0,0,.19,.3);bb.finish();brace.visible=false;
    label(parent,exit?'STAFF / EXIT':'KEEP CLEAR',exit?'RELEASED BY MAIN DRIVE':'MOVING SHUTTER / DO NOT STAND BELOW',exit?8:6,exit?1.05:.95,def.x,baseY+h+.55,def.z-.47,Math.PI);
    b.finish();return {def,panel,skin,ribs,grille,lower,weight,brace,exit,lastOpening:null};
  }
  for(const s of level.shutters)shutterViews.set(s.id,shutter(s,roomGroups[s.section]||root));
  const exitGate=shutter({id:'staff-gate',x:0,y:0,z:-4.6,w:22,h:4.8},roomGroups[0]||root,true);
  for(const b of roomBatches)b.finish();groundBatch.finish();
  // Short, force-derived preview. Its ballistic samples use the simulation's gravity.
  const guidePositions=new Float32Array(32*3),guideDistances=new Float32Array(32),guideGeo=new THREE.BufferGeometry();
  guideGeo.setAttribute('position',new THREE.BufferAttribute(guidePositions,3));guideGeo.setAttribute('lineDistance',new THREE.BufferAttribute(guideDistances,1));guideGeo.setDrawRange(0,0);
  const guideMat=new THREE.LineDashedMaterial({color:0xffebbc,transparent:true,opacity:.53,dashSize:.32,gapSize:.24,depthWrite:false});
  const guide=new THREE.Line(guideGeo,guideMat);guide.frustumCulled=false;root.add(guide);extraGeometries.push(guideGeo);extraMaterials.push(guideMat);
  const shadowGeo=new THREE.CircleGeometry(.53,24),shadowMat=new THREE.MeshBasicMaterial({color:0x132c32,transparent:true,opacity:.20,depthWrite:false});
  const shadow=new THREE.Mesh(shadowGeo,shadowMat);shadow.rotation.x=-Math.PI/2;root.add(shadow);extraGeometries.push(shadowGeo);extraMaterials.push(shadowMat);
  const count=128,positions=new Float32Array(count*3),velocities=new Float32Array(count*3),life=new Float32Array(count),dustGeo=new THREE.BufferGeometry();
  positions.fill(-10000);dustGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const dustMat=new THREE.PointsMaterial({color:0xc8baa0,size:.085,transparent:true,opacity:.42,depthWrite:false,sizeAttenuation:true});
  const dust=new THREE.Points(dustGeo,dustMat);dust.frustumCulled=false;root.add(dust);extraGeometries.push(dustGeo);extraMaterials.push(dustMat);let particleIndex=0;
  function emitDust(x,y,z,n,strength){for(let k=0;k<n;k++){const i=(particleIndex++%count),j=i*3;positions[j]=x+(Math.random()-.5)*.2;positions[j+1]=y+.05;positions[j+2]=z+(Math.random()-.5)*.2;velocities[j]=(Math.random()-.5)*strength*3;velocities[j+1]=Math.random()*strength*2+.4;velocities[j+2]=(Math.random()-.5)*strength*3;life[i]=.35+Math.random()*.55;}}
  function applyQuality(state){
    const section=state?.sectionIndex??0;
    roomGroups.forEach((g,i)=>{g.visible=Math.abs(i-section)<=1;g.traverse(o=>{if(o.isMesh||o.isInstancedMesh)o.castShadow=quality==='high'&&Math.abs(i-section)<=1&&!o.material?.userData?.flatPaint;});});
    for(const g of detailGroups)g.visible=quality==='high';lastSection=section;
  }
  function moveShutter(view,s){
    const {def,panel,skin,ribs,grille,lower,weight,brace}=view,opening=Math.max(0,Math.min(1,s.opening)),remaining=def.h*(1-opening);
    panel.visible=remaining>.0001;panel.position.y=def.y+opening*def.h;
    skin.position.y=remaining/2;skin.scale.y=remaining;
    lower.scale.y=Math.min(1,remaining/.34);
    if(view.lastOpening!==opening){
      for(const r of ribs){
        let visibleCount=0;
        for(const y of r.rows){
          const bottom=y-r.half,top=Math.min(y+r.half,remaining),height=top-bottom;if(height<=0)break;
          r.pose.position.set(0,bottom+height/2,r.z);r.pose.scale.set(1,height/(r.half*2),1);r.pose.updateMatrix();r.mesh.setMatrixAt(visibleCount++,r.pose.matrix);
        }
        r.mesh.count=visibleCount;r.mesh.instanceMatrix.needsUpdate=true;r.mesh.boundingSphere=null;r.mesh.boundingBox=null;
      }
      if(grille){
        grille.xs.forEach((x,i)=>{grille.pose.position.set(x,remaining/2,-.10);grille.pose.scale.set(1,remaining,1);grille.pose.updateMatrix();grille.mesh.setMatrixAt(i,grille.pose.matrix);});
        grille.mesh.instanceMatrix.needsUpdate=true;grille.mesh.boundingSphere=null;grille.mesh.boundingBox=null;
      }
      view.lastOpening=opening;
    }
    weight.position.y=def.y+def.h*(.80-opening*.55);brace.visible=!!s.jammed;brace.rotation.z=0;
  }
  function updateGuide(state){
    const p=state.player,d=state.doors.find(a=>a.id===p.attached);guide.visible=!!d&&state.mode==='playing';if(!d)return;
    const v=launchVelocity(d,p);let n=0,prevX=p.x,prevY=p.y+.06,prevZ=p.z,dist=0;
    for(let i=0;i<32;i++){
      const t=i*.032,x=p.x+v.x*t,z=p.z+v.z*t;let y=p.y+.06+v.y*t-.5*PHYSICS.gravity*t*t,stop=false;
      if(t>.25&&v.y-PHYSICS.gravity*t<0){for(const a of level.platforms){if(Math.abs(x-a.x)<a.w/2&&Math.abs(z-a.z)<a.d/2&&y<=a.y+.04&&prevY>=a.y+.04){y=a.y+.04;stop=true;break;}}}
      const j=i*3;guidePositions[j]=x;guidePositions[j+1]=y;guidePositions[j+2]=z;dist+=Math.hypot(x-prevX,y-prevY,z-prevZ);guideDistances[i]=dist;prevX=x;prevY=y;prevZ=z;n++;
      if(stop)break;
    }
    guideGeo.setDrawRange(0,n);guideGeo.attributes.position.needsUpdate=true;guideGeo.attributes.lineDistance.needsUpdate=true;
  }
  const ready=loadMachinery(THREE,{
    dark:m.dark,gallery:m.concreteSide,paint:m.steel,steel:m.zinc,yellow:m.stripe,white:m.ivory,
    copper:kit.material(0x9b613d,.48,.55)
  }).then(assets=>{
    if(disposed){assets.dispose();return;}
    machinery=assets;
    for(const view of doorViews.values()){
      if(!view.def.final)continue;
      const d=view.def,parent=roomGroups[d.section]||root;
      const assembly=new THREE.Group();assembly.name='main-drive-owned-machinery';assembly.position.set(d.x,d.y,d.z);parent.add(assembly);
      const spindle=new THREE.Group();spindle.name='main-drive-live-spindle';assembly.add(spindle);
      const flywheel=assets.create('flywheel');flywheel.position.y=1.70;flywheel.scale.setScalar(.95);spindle.add(flywheel);
      // The original horizontal service rotor is upright about its own shaft,
      // coupled to the real hinge angle. Its stationary service stands stay off it.
      const upright=new THREE.Group();upright.position.y=4.66;upright.rotation.x=-Math.PI/2;upright.scale.setScalar(.55);spindle.add(upright);
      const rotor=assets.create('rotor',['copper','paint','steel']);rotor.position.y=-2.25;upright.add(rotor);
      const frame=kit.batch(assembly);
      for(const z of [-1.80,1.80]){
        post(frame,-2.40,z,-1.25,7.38,.42);
        frame.beam(m.steel,V(-2.40,7.38,z),V(0,7.38,0),.22,.26);
        frame.beam(m.steelLight,V(-2.40,5.65,z),V(-.4,7.38,z*.18),.15,.18);
      }
      frame.cylinder(m.steel,0,7.32,0,.36,.42);
      frame.cylinder(m.brass,0,7.32,0,.26,.46);
      frame.cylinder(m.steel,0,1.75,0,.34,.42);
      frame.finish();
      // Sparse enamel index marks make actual angular movement readable.
      const marks=kit.batch(spindle);
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2;
        marks.box(m.ivory,Math.cos(a)*1.42,2.871,Math.sin(a)*1.42,.42,.014,.11,-a);
      }
      marks.finish();
      view.driveFallback.visible=false;view.gear=spindle;
    }
    // Two service assemblies below the elevated route establish working scale.
    // They remain far below every playable deck and share one geometry package.
    for(const i of [0,3]){
      const s=level.sections[i];if(!s)continue;
      const service=assets.create('rotor');service.name=`service-rotor-${i}`;
      service.position.set(13.15,-10.15,s.startZ+44);service.scale.setScalar(.85);
      roomGroups[i].add(service);detailGroups.push(service);
    }
    assetStatus.state='ready';assetStatus.bytes=assets.manifest.bytes;assetStatus.models=['flywheel','rotor'];
    applyQuality(lastState);
  }).catch(error=>{
    assetStatus.state='fallback';assetStatus.error=String(error?.message||error);
    console.warn('HARD CLOSE machinery fallback:',assetStatus.error);
  });
  applyQuality(null);
  return {
    ready,assetStatus,
    update(state,dt,camera){
      lastState=state;dt=Math.min(dt,.05);clock+=dt;
      if(state.sectionIndex!==lastSection)applyQuality(state);
      // Cut away only non-playable roof structure crossing the camera's near
      // view of the worker. Decks, shutters and all grip/collision geometry stay.
      for(const truss of roofTrusses)truss.group.visible=state.mode==='title'||!camera||truss.z<camera.position.z-3||truss.z>state.player.z+6;
      for(const d of state.doors){
        const v=doorViews.get(d.id);if(!v)continue;const e=edgePosition(d),dx=e.x-d.x,dy=e.y-d.y,dz=e.z-d.z;
        v.group.position.set(d.x,d.y,d.z);
        if(d.axis==='x')v.group.rotation.set(-Math.atan2(dy,dz),0,0);else v.group.rotation.set(0,-Math.atan2(dz,dx),0);
        const active=state.nearestDoor===d.id||state.player.attached===d.id;v.grabMaterial.emissiveIntensity=active?.28:0;
        v.bracket.scale.setScalar(active?1.035:1);if(v.gear)v.gear.rotation.y=-d.angle;
      }
      for(const s of state.shutters){const v=shutterViews.get(s.id);if(v)moveShutter(v,s);}
      moveShutter(exitGate,{opening:state.exitOpen?1:0,jammed:!!state.exitOpen});
      character.update(state.player,state,dt);updateGuide(state);
      const p=state.player;let floor=null;for(const a of level.platforms)if(Math.abs(p.x-a.x)<a.w/2&&Math.abs(p.z-a.z)<a.d/2&&p.y>=a.y-.1&&(!floor||a.y>floor.y))floor=a;
      shadow.visible=!!floor;if(floor){const h=Math.max(0,p.y-floor.y);shadow.position.set(p.x,floor.y+.025,p.z);shadow.scale.setScalar(1+Math.min(h,5)*.13);shadowMat.opacity=.21/(1+h*.35);}
      let changed=false;
      for(let i=0;i<count;i++)if(life[i]>0){const j=i*3;life[i]-=dt;if(life[i]<=0){positions[j+1]=-10000;}else{positions[j]+=velocities[j]*dt;positions[j+1]+=velocities[j+1]*dt;positions[j+2]+=velocities[j+2]*dt;velocities[j+1]-=1.8*dt;}changed=true;}
      if(changed)dustGeo.attributes.position.needsUpdate=true;
    },
    onEvent(event){
      if(event.type==='slam'){
        const d=lastState?.doors.find(a=>a.id===event.doorId),p=d?edgePosition(d):event;emitDust(p.x||0,(p.y||0)-.8,p.z||0,22,event.strength||.7);
      }else if(event.type==='land')emitDust(event.x||0,event.y||0,event.z||0,Math.ceil(5+(event.strength||0)*8),.3+(event.strength||0)*.5);
      else if(event.type==='grab')emitDust(event.x||0,(event.y||0)+1.25,event.z||0,4,.25);
    },
    setQuality(value){quality=value==='low'?'low':'high';applyQuality(lastState);},
    dispose(){
      disposed=true;root.removeFromParent();character.dispose();machinery?.dispose();kit.dispose();for(const a of labels){a.texture.dispose();a.material.dispose();a.geometry.dispose();}for(const a of extraGeometries)a.dispose();for(const a of extraMaterials)a.dispose();doorViews.clear();shutterViews.clear();
    }
  };
}
