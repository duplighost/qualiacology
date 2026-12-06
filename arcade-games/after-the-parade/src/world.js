import * as THREE from '../vendor/three.module.js';
import {seeded,paperMaterial,plasterMaterial,roadMaterial,flatMaterial,signMaterial,disposeGroup} from './materials.js';

class Batch {
  constructor(parent){this.parent=parent;this.bins=new Map();this.obj=new THREE.Object3D();}
  add(g,m,p,s=[1,1,1],r=[0,0,0],cast=true){
    const k=g.uuid+'|'+m.uuid+'|'+cast;let b=this.bins.get(k);
    if(!b){b={g,m,cast,matrices:[]};this.bins.set(k,b);}
    this.obj.position.set(...p);this.obj.scale.set(...s);this.obj.rotation.set(...r);this.obj.updateMatrix();b.matrices.push(this.obj.matrix.clone());
  }
  finish(){for(const b of this.bins.values()){if(!b.matrices.length)continue;const mesh=new THREE.InstancedMesh(b.g,b.m,b.matrices.length);b.matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=b.cast;mesh.receiveShadow=true;mesh.computeBoundingSphere();this.parent.add(mesh);}}
}

function mappedBox(w,h,d){
  const g=new THREE.BoxGeometry(w,h,d),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){
    if(Math.abs(n.getY(i))>.5)uv.setXY(i,p.getX(i)/3.2,p.getZ(i)/3.2);
    else if(Math.abs(n.getX(i))>.5)uv.setXY(i,p.getZ(i)/3.2,p.getY(i)/3.2);
    else uv.setXY(i,p.getX(i)/3.2,p.getY(i)/3.2);
  }
  return g;
}

function arrowGeometry(){const s=new THREE.Shape();s.moveTo(-.2,-.7);s.lineTo(.2,-.7);s.lineTo(.2,.05);s.lineTo(.6,.05);s.lineTo(0,.8);s.lineTo(-.6,.05);s.lineTo(-.2,.05);s.closePath();return new THREE.ShapeGeometry(s);}

function gableGeometry(){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,-.5,.5,0,-.5,0,1,-.5,-.5,0,.5,.5,0,.5,0,1,.5],3));
  g.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,2,5,4,2,4,1,0,1,4,0,4,3]);g.computeVertexNormals();return g;
}

function archGeometry(){const s=new THREE.Shape();s.moveTo(-.5,-.5);s.lineTo(.5,-.5);s.lineTo(.5,.08);s.absarc(0,.08,.5,0,Math.PI,false);s.lineTo(-.5,-.5);return new THREE.ShapeGeometry(s);}

function makeHumans(parent,count){
  const body=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),flatMaterial('#ffffff'),Math.max(1,count*5));
  const heads=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),flatMaterial('#ffffff'),Math.max(1,count));
  parent.add(body,heads);body.castShadow=heads.castShadow=true;body.frustumCulled=heads.frustumCulled=false;
  body.count=heads.count=0;
  const obj=new THREE.Object3D(),color=new THREE.Color(),coats=['#b9503d','#2e6b78','#e4ac40','#f0e1bc','#48476e'],skins=['#dda77b','#865e43','#bc8863','#e3b78e'];
  return {set(people,time){
    heads.count=people.length;body.count=people.length*5;
    people.forEach((p,i)=>{
      const a=p.angle||0,walk=p.walk||0,s=p.scale??1;
      const put=(index,x,y,z,sx,sy,sz,c)=>{obj.position.set(p.x+(x*Math.cos(a)+z*Math.sin(a))*s,p.y+y*s,p.z+(-x*Math.sin(a)+z*Math.cos(a))*s);obj.scale.set(sx*s,sy*s,sz*s);obj.rotation.set(0,a,0);obj.updateMatrix();body.setMatrixAt(index,obj.matrix);body.setColorAt(index,color.set(c));};
      const swing=Math.sin(time*12+i)*.095*walk;
      put(i*5,0,.62,0,.3,.43,.21,coats[(p.seed??i)%coats.length]);
      put(i*5+1,-.085,.23,swing,.105,.42,.12,'#2c3e4f');
      put(i*5+2,.085,.23,-swing,.105,.42,.12,'#2c3e4f');
      put(i*5+3,-.205,.58,-swing,.085,.34,.085,coats[(p.seed??i)%coats.length]);
      put(i*5+4,.205,.58,swing,.085,.34,.085,coats[(p.seed??i)%coats.length]);
      obj.position.set(p.x,p.y+.99*s,p.z);obj.scale.set(.14*s,.17*s,.14*s);obj.rotation.set(0,a,0);obj.updateMatrix();heads.setMatrixAt(i,obj.matrix);heads.setColorAt(i,color.set(skins[(p.seed??i)%skins.length]));
    });
    body.instanceMatrix.needsUpdate=heads.instanceMatrix.needsUpdate=true;
    if(body.instanceColor)body.instanceColor.needsUpdate=true;if(heads.instanceColor)heads.instanceColor.needsUpdate=true;
  }};
}

export function createWorld(scene,level){
  const root=new THREE.Group();root.name='port-'+level.id;scene.add(root);
  const hash=[...level.id].reduce((a,c)=>a+c.charCodeAt(0),0),rng=seeded(hash*73),batch=new Batch(root);
  const box=new THREE.BoxGeometry(1,1,1),plane=new THREE.PlaneGeometry(1,1),cylinder=new THREE.CylinderGeometry(1,1,1,8),sphere=new THREE.SphereGeometry(1,8,6),arrow=arrowGeometry(),gable=gableGeometry(),arch=archGeometry();
  const triangle=new THREE.BufferGeometry();triangle.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,.08,-1,0],3));triangle.computeVertexNormals();
  const palette=level.palette||{},slope=level.slope||0,width=level.width||30,length=level.length||330,groundY=z=>z*slope;
  function roadEdges(z,halfDepth=0){
    let left=-width/2,right=width/2;
    for(const s of level.surfaces||[])if(Math.abs(z-s.z)<=s.d*Math.cos(s.rx||0)/2+halfDepth+2){left=Math.min(left,s.x-s.w/2);right=Math.max(right,s.x+s.w/2);}
    return {left,right};
  }
  const colors=[palette.plaster||'#e9b394','#e5c9a2','#d38f78','#c9b69c','#f1d6b1','#c87865'];
  const mats={
    plaster:colors.map((c,i)=>plasterMaterial(c,13+i*3)),road:roadMaterial(palette.road||'#d7bd91'),
    curb:flatMaterial('#edd9b3'),dark:flatMaterial('#354c58'),wood:paperMaterial('#a57b4b',{seed:8}),
    terracotta:plasterMaterial('#b9674b',42),trim:flatMaterial('#f4dfb5'),shutter:flatMaterial('#3a6970'),
    red:paperMaterial(palette.accent||'#b53c34',{seed:91}),blue:paperMaterial('#2d56a4',{seed:93}),
    orange:paperMaterial('#e2a043',{seed:94}),stripe:paperMaterial('#c44c38',{striped:true,seed:33}),
    sea:flatMaterial('#6d9c9c',.3),distant:flatMaterial('#7b9999'),ink:flatMaterial('#263e50'),
    awning:paperMaterial('#bc4c37',{striped:true,seed:100}),awningBlue:paperMaterial('#2e6381',{striped:true,seed:101}),
    foundation:roadMaterial('#897967',57),edge:roadMaterial('#ada48a',62),lowerGround:roadMaterial('#877a65',88)
  };
  for(const m of [mats.trim,mats.red,mats.blue,mats.orange]){m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-1;}
  const b=(mat,p,s,r=[0,0,0],cast=true)=>batch.add(box,mat,p,s,r,cast);
  const face=(mat,p,s,r=[0,0,0])=>batch.add(plane,mat,p,s,r,false);
  const paint=(mat,x,z,w,d)=>face(mat,[x,groundY(z)+.032,z],[w,d,1],[-Math.PI/2-Math.atan(slope),0,0]);
  const addMesh=(g,m,parent=root)=>{const o=new THREE.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};

  // The elevated route belongs to an actual descending masonry city. Its lowest
  // scenic floor lies below the simulation's 15m recovery threshold, so it does
  // not pretend to be a reachable, uncollided sidewalk.
  const base=addMesh(mappedBox(250,2,length+180),mats.lowerGround);base.position.set(0,groundY(-length/2)-20,-length/2);base.rotation.x=-Math.atan(slope);base.castShadow=false;

  // Render every collision cuboid at its authoritative centre and rotation.
  for(const surface of level.surfaces||[]){
    const road=addMesh(mappedBox(surface.w,surface.h,surface.d),surface.kind==='ramp'?mats.terracotta:mats.road);
    road.position.set(surface.x,surface.y,surface.z);road.rotation.x=surface.rx||0;
    if(surface.kind==='ramp'){
      const marks=new THREE.Group();marks.position.copy(road.position);marks.rotation.copy(road.rotation);root.add(marks);
      const top=addMesh(new THREE.PlaneGeometry(surface.w*.86,surface.d*.87),mats.awning,marks);top.position.y=surface.h/2+.014;top.rotation.x=-Math.PI/2;top.castShadow=false;
      for(const side of[-1,1]){const edge=addMesh(new THREE.BoxGeometry(.16,.04,surface.d),mats.trim,marks);edge.position.set(side*(surface.w/2-.12),surface.h/2+.025,0);}
    }else{
      const details=new THREE.Group();details.position.copy(road.position);details.rotation.copy(road.rotation);root.add(details);
      for(const side of[-1,1]){
        const edgeWidth=surface.kind==='detour'?.65:1.35;
        const edge=addMesh(mappedBox(edgeWidth,.025,surface.d),mats.edge,details);edge.position.set(side*(surface.w/2-edgeWidth/2-.14),surface.h/2+.018,0);edge.castShadow=false;
        const curb=addMesh(new THREE.BoxGeometry(.16,.045,surface.d),mats.curb,details);curb.position.set(side*(surface.w/2-.12),surface.h/2+.012,0);curb.castShadow=false;
      }
      const near=surface.z+surface.d*.5,far=surface.z-surface.d*.5;
      for(let z=Math.ceil(far/13)*13;z<near;z+=13){
        const y=surface.y+surface.h/2+(z-surface.z)*Math.tan(-(surface.rx||0))+.035;
        for(const side of[-1,1])face(mats.trim,[surface.x+side*(surface.w/2-.55),y,z],[.17,7.2,1],[-Math.PI/2+(surface.rx||0),0,0]);
      }
      // Under-road retaining edges never masquerade as extra drivable surfaces.
      for(const side of[-1,1]){
        const retaining=addMesh(mappedBox(.7,17,surface.d),mats.foundation);retaining.position.set(surface.x+side*(surface.w/2-.35),surface.y-8.1,surface.z);retaining.rotation.x=surface.rx||0;
      }
    }
  }

  const closedSign=signMaterial('PARADE WORKS',{background:'#f2ddb4',color:'#a53730',font:'bold 42px sans-serif'});
  const foldSign=signMaterial('FOLD IN',{background:'#264b86',color:'#fff0cc',font:'bold 54px sans-serif'});
  for(const o of level.obstacles||[]){
    const block=addMesh(new THREE.BoxGeometry(o.w,o.h,o.d),o.kind==='cradle'?mats.blue:mats.stripe);block.position.set(o.x,o.y,o.z);block.rotation.x=o.rx||0;
    b(mats.wood,[o.x,o.y+o.h/2-.12,o.z],[o.w,.23,o.d]);
    if(o.kind!=='cradle'){const sign=addMesh(new THREE.PlaneGeometry(Math.min(o.w*.73,5.5),1.05),o.kind==='pinch'?foldSign:closedSign);sign.position.set(o.x,o.y+.18,o.z+o.d/2+.018);sign.castShadow=false;}
    for(const side of[-1,1])b(mats.dark,[o.x+side*(o.w/2-.35),o.y,o.z+o.d/2+.025],[.12,o.h,.05]);
    if(o.kind!=='pinch'&&o.kind!=='cradle'){
      const passX=o.x<0?Math.min(width/2-3,o.x+o.w/2+4):Math.max(-width/2+3,o.x-o.w/2-4);
      for(let j=0;j<2;j++)batch.add(arrow,mats.trim,[passX,groundY(o.z+13+j*5)+.047,o.z+13+j*5],[1.5,2,1],[-Math.PI/2-Math.atan(slope),0,0],false);
    }
  }

  // Instanced facade details keep the port dense without a mesh per shutter.
  const shopSigns=[signMaterial('PANTRY',{font:'bold 54px serif'}),signMaterial('REPAIRS',{background:'#355f6c',color:'#f6ddb2',font:'bold 48px sans-serif'}),signMaterial('LAUNDRY',{background:'#bb5540',color:'#f9e5bf',font:'bold 49px sans-serif'})];
  const blockStep=21;
  let districtBlock=0;
  for(let s=-30;s<length+36;s+=blockStep,districtBlock++){
    for(const side of[-1,1]){
      if(level.theme==='dock'&&((side===1&&s>length-100)||(side===-1&&s>length-22)))continue;
      if((level.theme==='canal'||level.theme==='dock')&&side===1&&rng()>.28)continue;
      const pattern=(districtBlock+(side>0?3:0)+hash)%7;
      const d=14+rng()*7,w=7+rng()*6,h=[9,17.3,11.7,23.5,14.8,10.5,20.2][pattern];
      const z=-s+(rng()-.5)*4,gy=groundY(z),edges=roadEdges(z,d/2);
      const setback=[0,2.8,.8,5.2,0,1.8,3.5][pattern];
      const front=(side>0?edges.right:edges.left)+side*(3.4+setback+rng()*.8),x=front+side*w/2;
      const mat=mats.plaster[Math.floor(rng()*mats.plaster.length)];
      const foundation=addMesh(mappedBox(w,18,d),mats.foundation);foundation.position.set(x,gy-10,z);
      b(mat,[x,gy+h/2-1,z],[w,h,d]);
      b(mats.trim,[x,gy+h-1.1,z],[w+.3,.22,d+.35]);
      b(mats.terracotta,[x,gy+h-.91,z],[w+.5,.16,d+.55]);
      if(pattern===0||pattern===4||pattern===6)batch.add(gable,mats.terracotta,[x,gy+h-.83,z],[w+.55,2.1+(pattern%3)*.45,d+.6]);
      b(mats.plaster[3],[front-side*.12,gy+.45,z],[.22,2.8,d+.1]);
      const stories=Math.floor((h-2.4)/3.1);
      const columns=pattern%3===0?2:pattern%3===1?3:4;
      for(let floor=0;floor<stories;floor++)for(let j=0;j<columns;j++){
        const wy=gy+2.6+floor*3.1,wz=z+(j-(columns-1)/2)*(d*.75/columns),shutterColor=pattern%2?mats.shutter:mats.blue;
        if(pattern===3&&floor===stories-1){
          const ry=side<0?Math.PI/2:-Math.PI/2;
          batch.add(arch,mats.trim,[front-side*.13,wy,wz],[1.7,2.1,1],[0,ry,0]);
          batch.add(arch,mats.dark,[front-side*.22,wy,wz],[1.34,1.8,1],[0,ry,0]);
        }else{
          b(mats.trim,[front-side*.13,wy,wz],[.15,1.95,1.52]);
          b(mats.dark,[front-side*.22,wy,wz],[.17,1.65,1.22]);
        }
        b(shutterColor,[front-side*.32,wy,wz-.81],[.16,1.73,.34],[0,.1*side,0]);
        b(shutterColor,[front-side*.32,wy,wz+.81],[.16,1.73,.34],[0,-.16*side,0]);
        // Contrasting shutter slats give the facade scale at moving-camera distance.
        for(let line=-1;line<=1;line++)b(mats.dark,[front-side*.42,wy+line*.36,wz-.81],[.025,.035,.28],undefined,false);
        if((floor===1||pattern===5)&&j%2===0){
          const bx=front-side*.77;
          b(mats.trim,[bx,wy-.98,wz],[1.6,.14,2.1]);
          b(mats.dark,[front-side*1.47,wy-.45,wz],[.055,.055,2.1]);
          for(let rail=-1;rail<=1;rail++)b(mats.dark,[front-side*1.47,wy-.71,wz+rail*.85],[.045,.56,.045]);
        }
      }
      if(pattern===2||pattern===5)for(const end of[-1,1])b(mats.trim,[front-side*.17,gy+(h-1)/2,z+end*d*.45],[.32,h-1,.4]);
      const sign=shopSigns[Math.floor(rng()*shopSigns.length)];
      face(sign,[front-side*.4,gy+1.18,z],[4.2,.9,1],[0,side<0?Math.PI/2:-Math.PI/2,0]);
      b(rng()>.5?mats.awning:mats.awningBlue,[front-side*.9,gy+2.04,z],[1.9,.1,4.8],[0,0,-side*.2]);
      b(mats.wood,[front-side*.21,gy-.15,z],[.22,1.8,1.9]);
      // Rooftop cisterns and low chimney blocks vary the skyline.
      if(rng()>.3&&pattern!==0&&pattern!==4&&pattern!==6){batch.add(cylinder,mats.trim,[x,gy+h-.02,z-2],[.85,1.75,.85]);batch.add(cylinder,mats.dark,[x,gy+h+.9,z-2],[.95,.12,.95]);}
      b(mats.plaster[1],[x+side*1.8,gy+h-.1,z+3],[1.5,1.8,1.2]);
    }
  }

  // The outside city descends in stacked, low-cost silhouettes.
  for(let i=0;i<95;i++){
    const side=i%2?1:-1,z=25-rng()*(length+120),x=side*(width/2+28+rng()*67),h=5+rng()*18;
    if(level.theme==='dock'&&z<-length+105)continue;
    const gy=groundY(z)-6-Math.abs(x)*.075;
    b(i%5===0?mats.plaster[2]:mats.plaster[i%3],[x,gy+h/2,z],[5+rng()*10,h,7+rng()*12],[0,0,0],false);
    b(mats.terracotta,[x,gy+h+.12,z],[7,.2,9],[0,0,0],false);
  }

  // Authored port machinery gives the later skyline a different rhythm from roofs.
  if(/canal|dock|descent/.test(level.theme))for(let i=0;i<3;i++){
    const x=width/2+56+i*15,z=-length*.58-i*24,gy=groundY(z)-9;
    b(mats.blue,[x,gy+13,z],[1.1,26,1.2]);
    b(mats.red,[x-9,gy+26,z],[25,.75,.8],[0,0,.15]);
    b(mats.dark,[x-19,gy+16.5,z],[.06,18,.06]);
    b(mats.trim,[x+2,gy+22,z],[4,3,3]);
    b(mats.wood,[x,gy+.4,z],[6,.8,7]);
  }

  // Ordinary torn pennants at human scale, never luminous collectibles.
  const flagMats=[mats.red,mats.blue,mats.orange,mats.trim];
  for(let s=18;s<length-10;s+=55){
    const height=groundY(-s)+9.5,edges=roadEdges(-s),span=edges.right-edges.left+4,center=(edges.right+edges.left)/2;
    for(let k=0;k<13;k++){
      const x=edges.left-2+k*span/12,y=height-.8*Math.sin(k/12*Math.PI);
      batch.add(triangle,flagMats[k%4],[x,y,-s],[1.2,1.4,1],[0,Math.sin(k)*.12,.04*Math.cos(k)],false);
    }
    b(mats.wood,[edges.left-2,height/2+groundY(-s)/2,-s],[.1,9.5,.1]);
    b(mats.wood,[edges.right+2,height/2+groundY(-s)/2,-s],[.1,9.5,.1]);
    b(mats.dark,[center,height-.28,-s],[span,.025,.025],[0,0,0],false);
  }

  // Specific discarded parade scenery: geometric painted sun fans and stacked ribs.
  if(level.theme==='yard'||level.id==='parade-yard'){
    for(const side of[-1,1]){
      const x=side*(width/2+5.4),z=side>0?-32:-91,gy=groundY(z);
      b(mats.wood,[x,gy+.35,z],[6,.7,7]);
      for(let i=0;i<9;i++){
        const angle=-1.1+i*.275;
        b(i%2?mats.orange:mats.red,[x+Math.sin(angle)*2.8,gy+4.1+Math.cos(angle)*2.8,z],[.75,4.1,.35],[0,0,-angle]);
      }
      batch.add(sphere,mats.blue,[x,gy+3.3,z+.14],[2.3,2.3,.4]);
      b(mats.trim,[x,gy+3.4,z+.59],[3.7,.22,.07],[0,0,.16]);
    }
  }

  const laundry=[];
  if(/wash|descent|switch/.test(level.theme+' '+level.id)){
    for(let i=0;i<18;i++){
      const z=-25-i*(length-40)/18,side=i%2?1:-1,edges=roadEdges(z,2),x=(side>0?edges.right:edges.left)+side*3.8,y=groundY(z)+4.8;
      const sheet=addMesh(new THREE.PlaneGeometry(2.2,2.7,4,4),i%3===0?mats.awningBlue:mats.trim);sheet.position.set(x,y,z);sheet.rotation.y=side*.6;sheet.material.side=THREE.DoubleSide;
      sheet.userData.phase=i*.83;laundry.push(sheet);
    }
  }

  const waiting=[],stopAnimations=new Map(),seen=new Set(),stopSigns=[];
  const stopMat=signMaterial('WAIT HERE',{background:'#efe0ba',color:'#994435',font:'bold 46px sans-serif'});
  for(const [stopIndex,stop] of (level.stops||[]).entries()){
    paint(mats.trim,stop.x,stop.z,4.3,3.3);
    for(const side of[-1,1])paint(mats.red,stop.x+side*2.17,stop.z,.14,3.5);
    face(stopMat,[stop.x,stop.y+.06,stop.z+2.7],[4,1,1],[-Math.PI/2-Math.atan(slope),0,0]);
    for(let i=0;i<stop.count;i++)waiting.push({id:stop.id,x:stop.x+(i-(stop.count-1)/2)*.65,y:stop.y+.06,z:stop.z+(i%2)*.5,seed:stopIndex*4+i,angle:0});
    stopSigns.push(stop);
  }
  const peopleRenderer=makeHumans(root,Math.max(64,waiting.length+45));

  // Fabric strips and grounded arrows communicate gust direction without particles.
  const winds=[];
  for(const [gi,g] of (level.gusts||[]).entries()){
    const edges=roadEdges(g.z),x=(g.fx||0)>=0?edges.left-1.4:edges.right+1.4,gy=groundY(g.z);
    b(mats.wood,[x,gy+3.5,g.z],[.12,7,.12]);
    for(let j=0;j<3;j++){
      const geo=new THREE.PlaneGeometry(3.8,.24,12,1);geo.translate(1.9,0,0);
      const strip=addMesh(geo,j===1?mats.orange:mats.trim);strip.position.set(x,gy+6.6-j*.55,g.z);strip.material.side=THREE.DoubleSide;strip.castShadow=false;
      winds.push({mesh:strip,base:Float32Array.from(geo.attributes.position.array),phase:gi*1.7+j,dir:(g.fx||0)>=0?1:-1});
    }
    for(let i=0;i<3;i++)batch.add(arrow,mats.blue,[g.x-4+i*4,gy+.06,g.z+g.d*.38],[1.4,2,1],[-Math.PI/2-Math.atan(slope),0,0],false);
  }

  const finish=level.finish||{x:0,y:groundY(-length),z:-length},isFinal=!!finish.requiresFlare;
  let gangway=null;
  const fy=finish.y??groundY(finish.z),fz=finish.z;
  if(isFinal){
    // Two painted low guides frame the real stop-and-open zone; no invented obstacle.
    for(const side of[-1,1]){
      paint(mats.red,finish.x+side*3.55,fz,.35,9.5);
      b(mats.wood,[finish.x+side*4.2,fy-.15,fz],[.7,.3,10]);
    }
    // The simulator gently settles an open, slow head onto this exact centre.
    // Four unlit paint bars show the permitted x/z alignment instead of a ring.
    for(const side of[-1,1]){
      paint(mats.trim,finish.x+side*.98,fz,.13,3.8);
      paint(mats.red,finish.x,fz+side*1.92,2.12,.14);
    }
    batch.add(arrow,mats.trim,[finish.x,groundY(fz+7)+.045,fz+7],[1.5,2,1],[-Math.PI/2-Math.atan(slope),0,0],false);
    face(signMaterial('OPEN · CROSS',{background:'#efe0ba',color:'#a13933',font:'bold 46px sans-serif'}),[finish.x,fy+.07,fz+4.6],[7,1.5,1],[-Math.PI/2-Math.atan(slope),0,0]);
    const ferryX=finish.x+width/2+13,ferryZ=fz-24;
    const hull=addMesh(new THREE.BoxGeometry(17,4,28),mats.blue);hull.position.set(ferryX,fy-2.3,ferryZ);
    b(mats.trim,[ferryX,fy-.12,ferryZ],[17.5,.28,28.5]);
    b(mats.plaster[1],[ferryX,fy+2.2,ferryZ-3],[10,4.4,12]);
    b(mats.red,[ferryX,fy+4.5,ferryZ-3],[10.3,.23,12.3]);
    for(let i=-2;i<=2;i++)b(mats.dark,[ferryX+i*1.7,fy+2.6,ferryZ+3.06],[1.25,1.4,.05]);
    for(const side of[-1,1]){
      b(mats.trim,[ferryX+side*8.2,fy+1.1,ferryZ],[.09,.09,27]);
      for(let i=-5;i<=5;i++)b(mats.trim,[ferryX+side*8.2,fy+.53,ferryZ+i*2.4],[.07,1.2,.07]);
    }
    face(signMaterial('MORNING FERRY',{background:'#254d8a',color:'#f9e5c0',font:'bold 43px sans-serif'}),[ferryX,fy+2.2,ferryZ+11.2],[10,2,1]);
    // An existing L-shaped walkway starts just beyond the closed head's reach.
    // Opening the real paper fin spans its short threshold. Nothing long appears
    // by magic, and the route stays inside the real cradle's side colliders.
    gangway=new THREE.Group();root.add(gangway);
    const first=addMesh(new THREE.BoxGeometry(2.4,.2,14),mats.wood,gangway);first.position.set(finish.x+3.3,fy-.05,fz-6.5);
    const farX=ferryX-3,farZ=fz-19,nearX=finish.x+3.3,nearZ=fz-13.5;
    const dx=farX-nearX,dz=farZ-nearZ,bridgeLength=Math.hypot(dx,dz);
    const second=addMesh(new THREE.BoxGeometry(2.4,.2,bridgeLength+1),mats.wood,gangway);second.position.set((farX+nearX)/2,fy-.05,(farZ+nearZ)/2);second.rotation.y=Math.atan2(-dx,-dz);
    for(let i=0;i<13;i++)b(mats.trim,[finish.x+3.3,fy+.058,fz+.1-i*1.05],[2.3,.025,.035]);
    const water=addMesh(new THREE.PlaneGeometry(240,180),mats.sea);water.rotation.x=-Math.PI/2;water.position.set(40,fy-3.8,fz-40);water.castShadow=false;
    // Quiet planar wake marks keep the water subordinate to the tactile port.
    for(let i=0;i<27;i++)face(mats.trim,[ferryX-65+rng()*150,fy-3.77,fz-15-rng()*95],[3+rng()*8,.045,1],[-Math.PI/2,0,0]);
  }else{
    // Chapter marker is actual painted road furniture, not an energy gate.
    for(const side of[-1,1])b(mats.red,[side*(width/2+1.5),fy+2,fz],[.25,4,.25]);
    for(let i=-3;i<=3;i++)paint(i%2?mats.trim:mats.red,finish.x+i*1.5,fz,1.48,1.3);
  }

  if(!isFinal&&/canal|descent/.test(level.theme+' '+level.id)){
    const water=addMesh(new THREE.PlaneGeometry(170,length+200),mats.sea);water.rotation.x=-Math.PI/2;water.position.set(width/2+57,groundY(-length)-14,-length/2);water.castShadow=false;
    for(let i=0;i<6;i++)b(mats.plaster[2],[width/2+35+i*11,groundY(-length)-8,-length-20],[3,12,3]);
  }

  batch.finish();
  let elapsed=0,initialized=false,crossingOrigin=null;
  function update(dt,state,time){
    elapsed+=dt;
    for(const l of laundry){l.rotation.x=.07*Math.sin(time*2+l.userData.phase);l.rotation.z=.04*Math.sin(time*2.7+l.userData.phase);}
    for(const w of winds){
      const p=w.mesh.geometry.attributes.position;
      for(let i=0;i<p.count;i++){const x=w.base[i*3];p.setXYZ(i,x*w.dir,w.base[i*3+1]+Math.sin(x*2.3-time*6+w.phase)*.12*x/3.8,w.base[i*3+2]+Math.sin(x*2-time*5+w.phase)*.16*x/3.8);}
      p.needsUpdate=true;w.mesh.geometry.computeVertexNormals();
    }
    const rescued=new Set(state.rescuedIds||[]);
    if(!initialized){rescued.forEach(id=>seen.add(id));initialized=true;}
    for(const id of rescued)if(!seen.has(id)){seen.add(id);stopAnimations.set(id,{started:elapsed});}
    const humans=[];
    for(const p of waiting){
      if(!rescued.has(p.id)){humans.push({...p,walk:0,angle:Math.atan2(state.x-p.x,state.z-p.z)});continue;}
      const boarding=stopAnimations.get(p.id);if(!boarding)continue;
      const t=Math.min(1,(elapsed-boarding.started)/1.15);if(t>=1)continue;
      const u=t*t*(3-2*t),tx=state.x+Math.sign(p.x-state.x)*1.1,tz=state.z-.2;
      humans.push({...p,x:THREE.MathUtils.lerp(p.x,tx,u),y:THREE.MathUtils.lerp(p.y,state.y-.9,u),z:THREE.MathUtils.lerp(p.z,tz,u),walk:1,scale:1-t*.3,angle:Math.atan2(tx-p.x,tz-p.z)});
    }
    if(isFinal&&gangway){
      if(state.completed){
        crossingOrigin??={x:state.x,y:state.y,z:state.z};
        const t=state.endingTime??Math.max(0,elapsed-(root.userData.finishedAt??(root.userData.finishedAt=elapsed)));
        const total=Math.min(40,state.riders||0);
        for(let i=0;i<total;i++){
          const releasedAt=(i+1)/9;
          const progress=THREE.MathUtils.clamp((t-releasedAt)/3,0,1);if(t<releasedAt)continue;
          const startX=crossingOrigin.x+1.4,startZ=crossingOrigin.z-.2;
          let x,z;
          if(progress<.15){const u=progress/.15;x=THREE.MathUtils.lerp(startX,finish.x+3.3,u);z=THREE.MathUtils.lerp(startZ,fz-.5,u);}
          else if(progress<.5){const u=(progress-.15)/.35;x=finish.x+3.3;z=THREE.MathUtils.lerp(fz-.5,fz-13.5,u);}
          else {const u=(progress-.5)/.5;x=THREE.MathUtils.lerp(finish.x+3.3,finish.x+width/2+10+(i%4)*.4,u);z=THREE.MathUtils.lerp(fz-13.5,fz-19-Math.floor(i/4)*.5,u);}
          humans.push({x,y:Math.max(fy+.07,groundY(z)+.03),z,seed:i,walk:progress<1?1:0,angle:-.48});
        }
      }
    }
    peopleRenderer.set(humans,time);
  }
  return {update,dispose(){disposeGroup(root);}};
}
