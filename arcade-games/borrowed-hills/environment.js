import { makeArtTools } from './art-geometry.js';

// Authored procedural coastal infrastructure. No fetched art or scenery wallpaper.
export function createEnvironment(THREE, scene, track) {
  const A = makeArtTools(THREE);
  const root = new THREE.Group(); root.name = 'working-coast'; scene.add(root);
  const solids = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.88, metalness:.035 });
  const metals = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.56, metalness:.32 });
  const foliage = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.97, side:THREE.DoubleSide });
  const windows = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.30, metalness:.10, emissive:'#ffd397', emissiveIntensity:.06 });
  const rock = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.94, metalness:0 });
  rock.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vArtRockWorld;');
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvArtRockWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vArtRockWorld;
      float arHash(vec2 p){vec3 p3=fract(vec3(p.xyx)*0.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
      float arNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(arHash(i),arHash(i+vec2(1,0)),f.x),mix(arHash(i+vec2(0,1)),arHash(i+vec2(1,1)),f.x),f.y);}
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 artP=vArtRockWorld;
      vec2 artUv=vec2(artP.x+artP.z*.63,artP.y+artP.z*.19);
      float artBroad=arNoise(artUv*.075);
      float artMedium=arNoise(artUv*.53+artBroad*3.);
      float artGrainFade=1.-smoothstep(.045,.18,length(fwidth(artUv)));
      float artGrain=mix(.5,arNoise(artUv*6.3),artGrainFade);
      float artStratum=sin(artP.y*2.5+arNoise(artP.xz*.035)*7.0+artP.x*.017);
      float artCrack=smoothstep(.68,.83,arNoise(vec2(artUv.x*.39,artUv.y*.065)))*.16;
      diffuseColor.rgb*=.87+artBroad*.18+artMedium*.12+artGrain*.065+artStratum*.027-artCrack;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.78,.85,.82),smoothstep(.63,.88,artBroad)*.25);
      float artRockHeight=artMedium*.19+artGrain*.035+artStratum*.011;
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 artQ0=dFdx(-vViewPosition),artQ1=dFdy(-vViewPosition);
      vec3 artR1=cross(artQ1,normal),artR2=cross(normal,artQ0);
      float artDet=dot(artQ0,artR1);
      vec3 artGrad=sign(artDet)*(dFdx(artRockHeight)*artR1+dFdy(artRockHeight)*artR2);
      normal=normalize(abs(artDet)*normal-artGrad*.72);
    `);
  };
  rock.customProgramCacheKey=()=> 'borrowed-geology-v2';
  const wind = { value:0 };
  foliage.onBeforeCompile = shader => {
    shader.uniforms.artWindTime = wind;
    shader.vertexShader = 'uniform float artWindTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat sway = sin(artWindTime * 0.85 + position.x * 0.14 + position.z * 0.17);\ntransformed.x += sway * 0.075;\ntransformed.z += cos(artWindTime * 0.73 + position.x * 0.09) * 0.035;');
  };
  const fallback={
    solid:new THREE.MeshLambertMaterial({vertexColors:true}),
    metal:new THREE.MeshLambertMaterial({vertexColors:true}),
    rock:new THREE.MeshLambertMaterial({vertexColors:true}),
    leaf:new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),
    lit:new THREE.MeshLambertMaterial({vertexColors:true,emissive:'#ffd397',emissiveIntensity:.06})
  };
  const originalMaterials={solid:solids,metal:metals,rock,leaf:foliage,lit:windows};
  const budget={ahead:1300,behind:650,simpleMaterials:false,foliage:true};
  let lastTime=0,lastPlayerS=12,lastDaylight=1;
  const chunks=[], resources=[solids,metals,foliage,windows,rock,...Object.values(fallback)];
  const stats={chunks:0,totalTriangles:0,totalVertices:0,totalDrawCalls:0,visibleTriangles:0,visibleDrawCalls:0,supports:0,buildings:0,trees:0,boats:0};
  const palettes={rock:['#bd6147','#b65643','#c36a4e','#9e5042','#ce7855'],tree:['#3e503a','#4d6040','#62714b','#727b50'],wall:['#c7c6af','#bac4b5','#8fa8a5','#c3b69f','#d6c9aa']};

  function place(bucket,parts,p,yaw=0) {
    if(!parts.length)return;
    const g=A.merge(parts); g.rotateY(yaw); g.translate(p.x,p.y,p.z); bucket.push(g);
  }
  function pose(s,u=0,y){const p=track.point(s,u);return {x:p.x,y:y===undefined?p.y:y,z:p.z,yaw:Math.atan2(p.dx,p.dz)};}
  function ellipsoid(b,x,y,z,rx,ry,rz,c,detail=1){const g=new THREE.IcosahedronGeometry(1,detail);g.scale(rx,ry,rz);A.add(b,g,c,x,y,z,0,0,0,.06);}
  function girder(b,a,end,width,depth,tint){
    const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...end),d=bv.clone().sub(av),g=new THREE.BoxGeometry(width,d.length(),depth);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));
    g.translate((a[0]+end[0])/2,(a[1]+end[1])/2,(a[2]+end[2])/2);A.add(b,g,tint);
  }

  function support(chunk,s) {
    const h=track.halfWidth(s),p=pose(s),b=[],m=[];
    // The cross-member is below the exact, zero-displacement 100 m anchor.
    A.box(b,0,-1.8,0,h*2+8,.65,2.2,'#555f5b');
    A.box(m,0,-2.19,-.82,h*2+7,.13,.15,'#7c8273');
    A.box(m,0,-2.19,.82,h*2+7,.13,.15,'#7c8273');
    for(const side of [-1,1]) {
      const beginB=b.length,beginM=m.length,edgeLift=track.baseHeight(s,side*h)-p.y;
      const x=side*(h+3.25),height=p.y+2.2;
      A.add(b,new THREE.CylinderGeometry(2.5,3.18,height,10,1),'#a5a696',x,-height/2-1.0,0,0,0,0,.09);
      A.add(b,new THREE.CylinderGeometry(2.68,2.7,.62,10),'#c0bba4',x,-.68,0);
      A.add(b,new THREE.CylinderGeometry(3.21,3.18,1.8,10),'#556f66',x,-p.y+.05-edgeLift,0);
      A.box(b,x,-1.6,0,5.3,1.0,5.1,'#9b9e8f');
      for(let j=0;j<6;j++) {
        const angle=(j/6*Math.PI*2)+.12,xx=x+Math.cos(angle)*2.54,zz=Math.sin(angle)*2.54;
        A.box(b,xx,-3.7-j*.19,zz,.13,3.6+j*.25,.09,j%2?'#7b8576':'#8e907b',-angle);
      }
      const drumX=side*(h+1.45);
      A.box(m,drumX,-1.45,0,1.6,1.9,2.5,'#555f5c');
      A.add(m,new THREE.CylinderGeometry(1.13,1.13,1.2,24,1),'#716858',drumX,-1.13,0,0,0,Math.PI/2);
      for(const cap of [-.64,.64]) {
        A.add(m,new THREE.CylinderGeometry(1.23,1.23,.11,24,1),'#a5754c',drumX+cap,-1.13,0,0,0,Math.PI/2);
        A.add(m,new THREE.CylinderGeometry(.88,.88,.12,20,1),'#5b625a',drumX+cap*1.02,-1.13,0,0,0,Math.PI/2);
        for(let k=0;k<10;k++) {
          const a=k*Math.PI/5;
          A.add(m,new THREE.CylinderGeometry(.064,.064,.14,6),'#bdba9e',drumX+cap*1.1,-1.13+Math.sin(a)*1.02,Math.cos(a)*1.02,0,0,Math.PI/2);
        }
      }
      A.add(m,new THREE.CylinderGeometry(.22,.22,1.9,12),'#3e4a49',drumX,-1.13,0,0,0,Math.PI/2);
      const out=x+side*3.05;
      A.box(m,out,-3.18,0,2.1,.18,4.8,'#6c7568');
      for(const zz of [-2.2,2.2]){
        A.beam(m,[out-side*.85,-3.1,zz],[out-side*.85,-2,zz],.045,'#bea260',6);
        A.beam(m,[out+side*.85,-3.1,zz],[out+side*.85,-2,zz],.045,'#bea260',6);
        A.beam(m,[out-side*.85,-2,zz],[out+side*.85,-2,zz],.04,'#bea260',6);
      }
      A.beam(m,[out+side*.85,-2,-2.2],[out+side*.85,-2,2.2],.04,'#bea260',6);
      const ladderX=x+side*2.82;
      A.beam(m,[ladderX,-p.y+.6,-.65],[ladderX,-3.0,-.65],.055,'#646f63',6);
      A.beam(m,[ladderX,-p.y+.6,.65],[ladderX,-3.0,.65],.055,'#646f63',6);
      for(let yy=-p.y+1;yy<-3;yy+=.48)A.beam(m,[ladderX,yy,-.65],[ladderX,yy,.65],.04,'#828977',6);
      // Triangulated brackets make the maintenance deck's load path visible.
      A.beam(m,[x+side*1.9,-5.6,-1.7],[out+side*.7,-3.2,-1.7],.085,'#5a655c',7);
      A.beam(m,[x+side*1.9,-5.6,1.7],[out+side*.7,-3.2,1.7],.085,'#5a655c',7);
      for(let j=beginB;j<b.length;j++)b[j].translate(0,edgeLift,0);
      for(let j=beginM;j<m.length;j++)m[j].translate(0,edgeLift,0);
    }
    place(chunk.solid,b,p,p.yaw);place(chunk.metal,m,p,p.yaw);stats.supports+=2;
  }

  function cliffGeometry(rx,height,rz,seed,tintIndex=0) {
    const rnd=A.rng(seed),n=64,levelCount=24;
    const positions=[],colors=[],indices=[],phase=rnd()*Math.PI*2;
    const col=new THREE.Color(),base=new THREE.Color(['#b76d52','#bf7656','#ac634c','#c27b5c','#b36b53'][tintIndex%5]);
    const topColor=new THREE.Color('#777553');
    const profile=[[0,.67],[.12,.9],[.29,1],[.43,.94],[.60,.97],[.75,.85],[.89,.66],[1,.43]];
    function radiusAt(t){let k=1;while(profile[k][0]<t&&k<profile.length-1)k++;const a=profile[k-1],b=profile[k],v=(t-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*v;}
    for(let k=0;k<levelCount;k++){
      const t=k/(levelCount-1);
      for(let j=0;j<n;j++){
        const a=j/n*Math.PI*2,c=Math.cos(a),sn=Math.sin(a);
        const broad=.93+.075*Math.sin(a*3+phase)+.06*Math.sin(a*5-phase*.7);
        const buttress=.047*Math.sin(a*13+phase+t*.7)+.021*Math.sin(a*27-phase+t*1.2);
        const shelf=(Math.floor(t*10+Math.sin(a*3)*.25)/10-t)*.31;
        const fracture=(rnd()-.5)*.019;
        const r=radiusAt(t)*(broad+buttress+shelf+fracture);
        const y=t*height+(k===0||k===levelCount-1?0:Math.sin(a*4+phase+t*2)*height*.025+(rnd()-.5)*height*.006);
        positions.push(Math.sign(c)*Math.pow(Math.abs(c),.78)*rx*r,y,Math.sign(sn)*Math.pow(Math.abs(sn),.78)*rz*r);
        col.copy(base);
        const mineral=.5+.5*Math.sin(a*7+t*17+phase),shade=.88+mineral*.15+(rnd()-.5)*.055;
        col.multiplyScalar(shade);
        if(t>.93)col.lerp(topColor,(t-.93)/.07*.72);
        colors.push(col.r,col.g,col.b);
        if(k>0){const now=k*n+j,prev=(k-1)*n+j,next=(j+1)%n;indices.push(prev,now,(k-1)*n+next,now,k*n+next,(k-1)*n+next);}
      }
    }
    const top=positions.length/3;positions.push(0,height,0);col.copy(topColor);colors.push(col.r,col.g,col.b);
    for(let j=0;j<n;j++)indices.push(top,(levelCount-1)*n+(j+1)%n,(levelCount-1)*n+j);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
    return g;
  }
  function cliff(chunk,s,u,rx,height,rz,seed,trees=0) {
    const p=pose(s,u,-3),parts=[];
    A.add(parts,cliffGeometry(rx,height,rz,seed,Math.abs(seed)%5),null);
    const rnd=A.rng(seed+9);
    for(let i=0;i<11;i++){
      const a=rnd()*Math.PI*2,rr=.7+rnd()*.15;
      const stone=new THREE.IcosahedronGeometry(1,1);stone.scale(rx*(.06+rnd()*.07),height*(.08+rnd()*.15),rz*(.05+rnd()*.07));
      A.add(parts,stone,['#b87958','#a96b51','#bd805e'][i%3],Math.cos(a)*rx*rr,height*(.04+rnd()*.22),Math.sin(a)*rz*rr,rnd()*.25,rnd(),rnd()*.25,.06);
    }
    place(chunk.rock,parts,p,p.yaw);
    for(let i=0;i<trees;i++){
      const ss=s+(rnd()-.5)*rz*.37,uu=u+(rnd()-.5)*rx*.37;
      pine(chunk,ss,uu,height-3.25,4.2+rnd()*3.5,seed+i*31);
    }
    grassPatch(chunk,s,u,height-3.02,Math.min(rx*.3,12),seed+110);
  }

  function pine(chunk,s,u,y,height,seed) {
    const rnd=A.rng(seed),wood=[],leaves=[],p=pose(s,u,y);
    const lean=.6+rnd()*.6;
    A.beam(wood,[0,0,0],[lean*.35,height*.54,0],height*.045,'#65513c',8,height*.028);
    A.beam(wood,[lean*.35,height*.54,0],[lean,height*.91,.15],height*.028,'#6e5c44',7,height*.009);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3+.4,r=height*(.22+rnd()*.14),yy=height*(.63+rnd()*.25),x=lean+Math.cos(a)*r,z=Math.sin(a)*r;
      A.beam(wood,[lean*.5,height*.54,0],[x,yy,z],height*.018,'#64543c',7,height*.005);
      ellipsoid(leaves,x,yy+.18,z,height*(.25+rnd()*.10),height*.12,height*(.22+rnd()*.08),palettes.tree[j%4],1);
      ellipsoid(leaves,x-.2,yy+.4,z+.1,height*.20,height*.13,height*.21,palettes.tree[(j+1)%4],0);
    }
    ellipsoid(leaves,lean,height*.92,.1,height*.3,height*.17,height*.29,'#526542',1);
    place(chunk.solid,wood,p,p.yaw);place(chunk.leaf,leaves,p,p.yaw);stats.trees++;
  }
  function grassPatch(chunk,s,u,y,radius,seed) {
    const rnd=A.rng(seed),parts=[],positions=[],colors=[],col=new THREE.Color();
    for(let i=0;i<70;i++){
      const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*radius,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.24+rnd()*.6,w=.045+rnd()*.035;
      for(let k=0;k<2;k++){
        const angle=a+k*Math.PI/2,dx=Math.cos(angle)*w,dz=Math.sin(angle)*w;
        positions.push(x-dx,0,z-dz,x+dx,0,z+dz,x+.15,h,z+.055);
        col.set(i%3?'#858b56':'#a3a56f');for(let v=0;v<3;v++)colors.push(col.r,col.g,col.b);
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();parts.push(g);
    place(chunk.leaf,parts,pose(s,u,y));
  }

  function roofGeometry(width,depth,height) {
    const p=[-width/2,0,-depth/2,width/2,0,-depth/2,0,height,-depth/2,-width/2,0,depth/2,width/2,0,depth/2,0,height,depth/2];
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,2,5,4,2,4,1]);g.computeVertexNormals();return g;
  }
  function window(b,lit,x,y,z,w,h,front=true) {
    // Inner glazing sits behind a projecting jamb, making the recess readable.
    A.box(lit,x,y,z-.035,w,h,.035,'#607b78');
    A.box(b,x-w/2-.045,y,z+.04,.09,h+.18,.18,'#e0d5b8');
    A.box(b,x+w/2+.045,y,z+.04,.09,h+.18,.18,'#e0d5b8');
    A.box(b,x,y-h/2-.055,z+.08,w+.25,.11,.26,'#a4a995');
    A.box(b,x,y+h/2+.045,z+.04,w+.18,.09,.18,'#d9d0b3');
    A.box(b,x,y,z+.07,.055,h,.09,'#899989');
    A.box(b,x,y+.05,z+.07,w,.045,.09,'#899989');
  }
  function building(chunk,s,u,y,width=9,depth=10,height=7,seed=1,workshop=false) {
    const b=[],m=[],lit=[],rnd=A.rng(seed),p=pose(s,u,y),facing=p.yaw+(u<0?Math.PI/2:-Math.PI/2),wall=palettes.wall[Math.abs(seed)%palettes.wall.length];
    A.box(b,0,.3,0,width+.4,.6,depth+.4,'#8d9686');
    A.box(b,0,height/2,0,width,height,depth,wall);
    A.box(b,0,height*.47,depth/2+.055,width+.04,.13,.13,'#a3aa97');
    for(const xx of [-width/2,width/2])A.box(b,xx,height/2,depth/2+.04,.18,height,.16,'#d9d1b7');
    const rows=height>8?3:2,cols=Math.max(2,Math.floor(width/3));
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const xx=(col-(cols-1)/2)*(width/(cols+.3)),yy=1.65+row*(height-2.2)/Math.max(1,rows-1);
      if(workshop&&row===0&&col===Math.floor(cols/2))continue;
      window(b,lit,xx,yy,depth/2+.035,Math.min(1.55,width/(cols+2)),1.8);
    }
    const doorW=workshop?2.9:1.35,doorH=workshop?3.4:2.6;
    A.box(b,0,doorH/2,depth/2+.05,doorW,doorH,.12,'#263f43');
    A.box(b,-doorW/2-.09,doorH/2,depth/2+.13,.18,doorH+.18,.25,'#b7b6a0');
    A.box(b,doorW/2+.09,doorH/2,depth/2+.13,.18,doorH+.18,.25,'#b7b6a0');
    A.box(b,0,doorH+.09,depth/2+.13,doorW+.36,.18,.25,'#b7b6a0');
    A.box(b,0,.12,depth/2+.45,doorW+.5,.22,.8,'#c1bba0');
    if(workshop){A.box(m,0,doorH+.48,depth/2+.7,width*.75,.1,1.5,'#71857d');A.beam(m,[-width*.32,doorH+.45,depth/2+.12],[-width*.32,doorH-.15,depth/2+1.25],.055,'#66736a',6);}
    const pitch=width*.23;
    A.add(m,roofGeometry(width+1,depth+.8,pitch),seed%2?'#6f8582':'#9a8d78',0,height,0);
    for(let j=0;j<Math.floor(depth/.65);j++){
      const zz=-depth/2+j*.65;
      A.beam(m,[-width/2-.5,height,zz],[0,height+pitch,zz],.025,'#a5aca0',5);
      A.beam(m,[0,height+pitch,zz],[width/2+.5,height,zz],.025,'#a5aca0',5);
    }
    A.beam(m,[0,height+pitch,-depth/2-.5],[0,height+pitch,depth/2+.5],.075,'#a4a99a',8);
    for(const xx of [-width/2-.43,width/2+.43])A.beam(m,[xx,height,-depth/2-.3],[xx,height,depth/2+.3],.11,'#526866',9);
    A.box(b,-width*.25,height+pitch*.45,-depth*.2,.9,2.0,.9,'#9d9580');
    A.box(m,-width*.25,height+pitch*.45+1.03,-depth*.2,1.1,.12,1.1,'#5d6e6a');
    if(seed%3===0){
      const balconyY=height*.52;
      A.box(b,0,balconyY,depth/2+.72,width*.75,.18,1.5,'#8d9b88');
      for(let j=0;j<7;j++)A.beam(m,[(j-3)*width*.1,balconyY,depth/2+1.38],[(j-3)*width*.1,balconyY+1.0,depth/2+1.38],.035,'#677d76',6);
      A.beam(m,[-width*.34,balconyY+1,depth/2+1.38],[width*.34,balconyY+1,depth/2+1.38],.045,'#677d76',7);
    }
    place(chunk.solid,b,p,facing);place(chunk.metal,m,p,facing);place(chunk.lit,lit,p,facing);stats.buildings++;
  }

  function quay(chunk,s,u,width=30,length=140,y=8) {
    const b=[],m=[],p=pose(s,u,0);
    A.box(b,0,(y-3)/2,0,width,y+3,length,'#858d7e');
    A.box(b,0,y+.05,0,width+.4,.35,length+.4,'#b5b49b');
    const side=u<0?1:-1,edge=side*width/2;
    for(let j=-length/2+7;j<length/2;j+=12){
      A.box(b,edge,y*.45,j,.2,y*.8,.16,'#707e71');
      A.add(m,new THREE.CylinderGeometry(.27,.32,.65,10),'#535f58',edge-side*.75,y+.5,j);
      A.box(m,edge-side*.75,y+.77,j,.8,.14,.18,'#5b665b');
      A.add(b,new THREE.TorusGeometry(.65,.16,7,16),'#354b49',edge+side*.05,y-1.8,j,0,Math.PI/2,0);
    }
    place(chunk.solid,b,p,p.yaw);place(chunk.metal,m,p,p.yaw);
  }

  function saltworks(chunk,s,seed) {
    const b=[],m=[],p=pose(s,-66,10);
    for(let level=0;level<4;level++){
      const x=-level*17,y=2+level*2.25,w=44,length=135-level*8;
      A.box(b,x,y/2,0,w,y,length,'#b8b99d');
      A.box(b,x,y+.12,0,w+.1,.24,length+.1,'#d8d3ad');
      for(let col=0;col<2;col++)for(let row=0;row<3;row++){
        const xx=x+(col-.5)*19,zz=(row-1)*(length/3),ww=17,dd=length/3-4;
        A.box(m,xx,y+.26,zz,ww,.04,dd,(row+col+level)%2?'#a7b7a6':'#bbc4ad');
        A.box(b,xx-ww/2-.22,y+.48,zz,.45,.5,dd+1,'#ded8b8');
        A.box(b,xx+ww/2+.22,y+.48,zz,.45,.5,dd+1,'#ded8b8');
        A.box(b,xx,y+.48,zz-dd/2-.22,ww+1,.5,.45,'#ded8b8');
        A.box(b,xx,y+.48,zz+dd/2+.22,ww+1,.5,.45,'#ded8b8');
      }
    }
    // Long chalk-white stockpiles identify the terraces as actual salt works.
    for(let j=0;j<4;j++){
      const heap=roofGeometry(7.2,15,3.6);
      A.add(b,heap,j%2?'#e1dec7':'#d2d4bf',-28-j*4,11.6,(j-1.5)*22,0,j*.12,0,.045);
    }
    place(chunk.solid,b,p,p.yaw);place(chunk.metal,m,p,p.yaw);
    building(chunk,s+52,-35,12.3,7,8,5.4,seed,true);
  }

  function saltTransferHouse(chunk,s=650,u=125,y=12) {
    const b=[],m=[],lit=[],p=pose(s,u,y),steel='#80938e',dark='#4e6c70',pale='#c1c5af';
    // The whole structure is beside the route, over its own working inlet.
    // Four raked legs support the transfer gallery and the hanging salt hoppers.
    for(const side of [-1,1])for(const front of [-1,1]){
      const x=side*47,z=front*21;
      A.box(b,x,-3,z,13,18,13,'#a1aa99');
      girder(m,[x,3,z],[side*33,80,front*7],2.8,3.8,steel);
      girder(m,[x+side*1.4,3,z],[side*33+side*1.4,80,front*7],.34,4.1,pale);
    }
    for(const side of [-1,1]){
      girder(m,[side*43,23,-17],[side*37,53,12],1.0,1.1,dark);
      girder(m,[side*43,23,17],[side*37,53,-12],1.0,1.1,dark);
      girder(m,[side*37,53,-12],[side*33,78,7],.8,1.0,steel);
      girder(m,[side*37,53,12],[side*33,78,-7],.8,1.0,steel);
      A.box(m,side*39,40,0,9,1.0,29,'#9aa591');
    }
    A.box(m,0,79.5,0,117,2.2,17,dark);
    A.box(b,0,84.8,0,115,8.4,15,'#acb8ab');
    A.add(m,roofGeometry(118,18,3.6),'#6b8382',0,89,0);
    for(let x=-53;x<=53;x+=7.6){
      A.box(lit,x,85,-7.56,5.6,3.7,.10,'#4d7274');
      A.box(m,x-3.2,85,-7.7,.28,5.4,.22,'#d1d0b5');
      A.box(m,x,82.2,-8.9,7.4,.25,2.7,steel);
      A.beam(m,[x-3.4,83.8,-10],[x+3.4,83.8,-10],.09,pale,6);
      A.beam(m,[x-3.4,82.3,-10],[x-3.4,83.8,-10],.075,pale,6);
    }
    for(let j=0;j<4;j++){
      const x=(j-1.5)*21;
      const vertices=[-8.4,64,-6.2,8.4,64,-6.2,8.4,64,6.2,-8.4,64,6.2,-2.4,40,-2.4,2.4,40,-2.4,2.4,40,2.4,-2.4,40,2.4];
      const faces=[0,4,1,1,4,5,1,5,2,2,5,6,2,6,3,3,6,7,3,7,0,0,7,4,0,1,2,0,2,3,4,7,6,4,6,5];for(let k=0;k<faces.length;k+=3)[faces[k+1],faces[k+2]]=[faces[k+2],faces[k+1]];
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(faces);g.computeVertexNormals();
      A.add(b,g,j%2?'#c1c3ad':'#d0ccb1',x,0,0,0,0,0,.05);
      A.box(b,x,70,0,17,12,12.6,j%2?'#c8cbb5':'#b8c3b2');
      for(const side of [-1,1]){
        girder(m,[x+side*8.5,64,-6.3],[x+side*2.4,40,-2.5],.24,.3,'#6e827c');
        girder(m,[x+side*8.5,76,-6.3],[x+side*8.5,64,-6.3],.28,.3,'#7e9084');
        A.beam(m,[x+side*7.5,76,-5.5],[x+side*7.5,79.7,-5.5],.23,'#546d69',8);
      }
      A.add(m,new THREE.CylinderGeometry(1.25,1.05,6,14),'#6b827b',x,37,0);
      A.box(m,x,33.8,0,4.2,.5,4.2,'#b1b69c');
    }
    // Covered feed conveyor: a sloping, braced line from the settling works.
    const start=[86,10,-95],end=[42,84,0];
    girder(m,start,end,7.3,4.0,'#8e9d90');
    for(let j=0;j<5;j++){
      const t=j/4,x=start[0]+(end[0]-start[0])*t,yy=start[1]+(end[1]-start[1])*t,z=start[2]+(end[2]-start[2])*t;
      girder(m,[x,0,z],[x,yy-2,z],1.5,1.8,steel);
      A.box(b,x,-2,z,8,8,8,'#9ea997');
    }
    girder(m,[82,12,-96],[38,86,-1],.35,.45,pale);
    girder(m,[90,12,-96],[46,86,-1],.35,.45,pale);
    // The exterior zigzag stair and landings establish a recognisable human scale.
    for(let floor=0;floor<6;floor++){
      const yy=7+floor*11.5,dir=floor%2?1:-1;
      for(let step=0;step<13;step++)A.box(m,-50,yy+step*.83,dir*(-17+step*1.5),3.5,.18,1.7,'#a9b09b');
      A.box(m,-50,yy+10.8,dir*2.5,4.3,.3,5.2,'#81938b');
      girder(m,[-52,yy,-dir*18],[-52,yy+10.8,dir*2.5],.09,.09,pale);
    }
    for(const pieces of [b,m,lit])for(const g of pieces)g.scale(1.28,1.28,1.28);
    place(chunk.solid,b,p,p.yaw);place(chunk.metal,m,p,p.yaw);place(chunk.lit,lit,p,p.yaw);
    // Two actual piers leave an open loading inlet beneath the hanging hoppers.
    quay(chunk,s,u-60,28,144,y);quay(chunk,s,u+60,28,144,y);
    building(chunk,s-52,u+60,y+.25,18,23,15,412,true);
    building(chunk,s+58,u-60,y+.25,13,16,12,416,false);
    boat(chunk,s-18,u-45,51);
  }

  function harborElevator(chunk,s=2870,u=79,y=8.2) {
    const b=[],m=[],lit=[],p=pose(s,u,y);
    A.box(b,0,-3,0,31,22,34,'#8b9e91');
    A.box(b,-3,26,1,19,52,22,'#bec6b4');
    A.box(b,7,32,-3,8,64,13,'#9bafa5');
    A.add(m,roofGeometry(23,26,6),'#6e8985',-3,52,1);
    A.add(m,roofGeometry(10,15,3),'#556e74',7,64,-3);
    for(let floor=0;floor<8;floor++)for(const x of [-9,-3,3]){
      A.box(lit,x,5+floor*5.8,-10.1,2.4,3.0,.09,'#5c7e79');
      A.box(m,x,3.4+floor*5.8,-10.3,2.8,.14,.4,'#cad0b9');
    }
    for(const xx of [-12,5])A.box(m,xx,26,-10.25,.38,51,.38,'#8d9c89');
    for(let j=0;j<3;j++){
      const xx=26+j*12;
      A.add(b,new THREE.CylinderGeometry(5.3,5.3,32+j*5,18),'#aebba8',xx,(32+j*5)/2,0,0,0,0,.035);
      A.add(m,new THREE.ConeGeometry(5.6,5.2,18),'#7e9690',xx,34.6+j*5,0);
      for(let level=0;level<5;level++)A.add(m,new THREE.TorusGeometry(5.34,.075,5,18),'#7e9587',xx,4+level*6,0,Math.PI/2,0,0);
    }
    girder(m,[7,54,3],[52,37,3],4.3,3.2,'#718f89');
    girder(m,[9,2,-10],[9,59,-10],.42,.5,'#546f69');
    for(let yy=3;yy<59;yy+=1.3)A.box(m,9,yy,-10.3,2.5,.14,.5,'#a6b59d');
    place(chunk.solid,b,p,p.yaw);place(chunk.metal,m,p,p.yaw);place(chunk.lit,lit,p,p.yaw);
    quay(chunk,s,u+18,79,72,y);
  }

  function transferCrossing(chunk) {
    // One functional continuation of the existing transfer house, framing the
    // approach to the s850 shared crest. No column enters the usable road.
    const source=track.point(650,85),target=track.point(960,-65);
    const start=new THREE.Vector3(source.x,56,source.z),end=new THREE.Vector3(target.x,46,target.z);
    const along=end.clone().sub(start),length=along.length();along.normalize();
    const side=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),along).normalize();
    const up=new THREE.Vector3().crossVectors(along,side).normalize();
    const basis=new THREE.Matrix4().makeBasis(side,up,along),mid=start.clone().add(end).multiplyScalar(.5);
    const local=[],metal=[],solid=[];
    A.box(local,0,-1.12,0,6.6,.28,length,'#71877e');
    A.box(local,0,.02,0,5.1,1.75,length,'#81998d');
    A.add(local,roofGeometry(7.0,length,1.05),'#a7b09a',0,1.0,0);
    for(const x of [-3.05,3.05]){
      A.box(local,x,-.9,0,.22,.28,length,'#526f6a');
      A.box(local,x,.9,0,.22,.24,length,'#526f6a');
      for(let z=-length/2;z<length/2-8;z+=10){
        A.beam(local,[x,-.83,z],[x,.83,z+9.4],.11,'#a5af98',6);
        A.beam(local,[x,.83,z],[x,-.83,z+9.4],.075,'#819786',6);
      }
    }
    const gallery=A.merge(local);gallery.applyMatrix4(basis);gallery.translate(mid.x,mid.y,mid.z);chunk.metal.push(gallery);
    function pointAtU(wanted){
      let best=null,error=Infinity;
      for(let i=0;i<=600;i++){
        const t=i/600,p=start.clone().lerp(end,t),s=650+(960-650)*t,c=track.point(s,0);
        const u=(p.x-c.x)*c.dz-(p.z-c.z)*c.dx,e=Math.abs(u-wanted);
        if(e<error){error=e;best={p,s,u};}
      }
      return best;
    }
    for(const wanted of [-35,35]){
      const anchor=pointAtU(wanted),p=anchor.p,top=p.y-1.5;
      A.box(solid,p.x,1.5,p.z,9,9,9,'#a2afa0');
      for(const x of [-2.3,2.3])for(const z of [-2.3,2.3]){
        girder(metal,[p.x+x,5,p.z+z],[p.x+x*.5,top,p.z+z*.5],.8,1.0,'#68867e');
      }
      for(let yy=6;yy<top-6;yy+=8){
        girder(metal,[p.x-2,yy,p.z-2],[p.x+2,yy+8,p.z-2],.25,.3,'#8fa492');
        girder(metal,[p.x+2,yy,p.z+2],[p.x-2,yy+8,p.z+2],.25,.3,'#8fa492');
      }
      A.box(metal,p.x,top-.2,p.z,8,.6,8,'#617e75');
    }
    // End tower belongs to the settling works, rather than being a freestanding gate.
    building(chunk,960,-65,13.5,12,15,29,451,true);
    quay(chunk,960,-65,25,44,13.3);
    A.box(solid,target.x,44.2,target.z,8,6.5,8,'#9caf9f');
    chunk.solid.push(A.merge(solid));chunk.metal.push(A.merge(metal));
  }

  function boat(chunk,s,u,seed) {
    const b=[],m=[],lit=[],p=pose(s,u,.15),width=1.65,length=8.5;
    const positions=[],indices=[],zs=[-4.1,-2.4,1.8,4.5],widths=[1.25,1.7,1.45,.08];
    for(let j=0;j<zs.length;j++)positions.push(-widths[j],.78,zs[j],widths[j],.78,zs[j],widths[j]*.6,-.55,zs[j],-widths[j]*.6,-.55,zs[j]);
    for(let j=0;j<zs.length-1;j++)for(let k=0;k<4;k++){const a=j*4+k,bb=j*4+(k+1)%4,c=(j+1)*4+k,d=(j+1)*4+(k+1)%4;indices.push(a,c,bb,bb,c,d);}
    indices.push(0,2,3,0,1,2,12,14,13,12,15,14);
    const hull=new THREE.BufferGeometry();hull.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));hull.setIndex(indices);hull.computeVertexNormals();
    A.add(b,hull,seed%2?'#355d6a':'#a36b4d');
    A.box(b,0,.86,-.25,2.7,.16,6.4,'#c1b997');
    A.box(b,0,1.75,-1.4,2.1,1.7,2.5,'#c4c6ac');
    A.box(m,0,2.66,-1.4,2.35,.16,2.75,'#6d8580');
    for(const side of [-1,1])A.box(lit,side*1.06,2.04,-1.2,.025,.68,1.7,'#547775');
    A.box(lit,0,2.04,-.13,1.67,.68,.035,'#547775');
    A.beam(m,[0,.95,.6],[0,6.6,.6],.07,'#aea98d',8,.04);
    A.beam(m,[-1.4,4.2,.6],[1.4,4.2,.6],.055,'#b0aa90',7);
    A.beam(m,[0,6.4,.6],[1.3,1,2.8],.018,'#d0c6a8',4);
    A.beam(m,[0,6.4,.6],[-1.3,1,2.8],.018,'#d0c6a8',4);
    A.beam(m,[0,5.9,.6],[0,1,-3.6],.02,'#d0c6a8',4);
    for(const side of [-1,1])for(const z of [-2.8,1.0])ellipsoid(b,side*1.57,.64,z,.19,.47,.19,'#354746',0);
    place(chunk.solid,b,p,p.yaw+.12);place(chunk.metal,m,p,p.yaw+.12);place(chunk.lit,lit,p,p.yaw+.12);stats.boats++;
  }

  function crane(chunk,s,u,y,seed) {
    const b=[],m=[],p=pose(s,u,y),color='#bb9c56';
    A.box(b,0,.5,0,4,1,4,'#929887');
    for(const x of [-1,1])for(const z of [-1,1])A.beam(m,[x,0,z],[x*.5,16,z*.5],.13,color,7);
    for(let k=0;k<7;k++){
      const yy=k*2.2;
      A.beam(m,[-.9,yy,-.9],[.9,yy+2.2,-.9],.065,'#8f8559',6);
      A.beam(m,[.9,yy,-.9],[.9,yy+2.2,.9],.065,'#8f8559',6);
    }
    A.box(b,0,10.5,0,2.1,1.8,2.1,'#798781');
    A.beam(m,[0,15,0],[-11,19,1],.18,color,8);
    A.beam(m,[0,16.5,0],[-11,19,1],.065,'#535f57',6);
    A.beam(m,[-11,19,1],[-11,3,1],.028,'#4d5b54',5);
    A.add(m,new THREE.TorusGeometry(.28,.065,7,12,Math.PI*1.65),'#6a7265',-11,2.8,1,0,0,.35);
    place(chunk.solid,b,p,p.yaw);place(chunk.metal,m,p,p.yaw);
  }
  function workerAt(chunk,s,u,y,seed=1) {
    const b=[],p=pose(s,u,y),tint=seed%2?'#647f77':'#a86b4e';
    A.box(b,-.14,.14,.08,.18,.27,.33,'#484d43');A.box(b,.14,.14,-.06,.18,.27,.33,'#484d43');
    A.beam(b,[-.14,.24,0],[-.12,.9,0],.10,'#46565b',9);
    A.beam(b,[.14,.24,-.1],[.11,.9,0],.10,'#46565b',9);
    A.add(b,A.loft([[.85,.20,.13],[1.2,.24,.15],[1.45,.22,.13]],12),tint);
    ellipsoid(b,0,1.63,.02,.12,.16,.12,'#ad8565',1);
    ellipsoid(b,0,1.72,-.015,.125,.085,.122,'#434239',1);
    A.beam(b,[-.22,1.38,0],[-.32,1.03,.18],.075,tint,8);
    A.beam(b,[.22,1.38,0],[.27,1.08,.28],.075,tint,8);
    place(chunk.solid,b,p,p.yaw+1.1);
  }

  // Each 200 m chunk is merged by material. No per-bolt draw calls.
  for(let index=-1;index<=16;index++){
    const s0=index*200,mid=s0+100,chunk={s0,mid,solid:[],metal:[],leaf:[],lit:[],rock:[],group:new THREE.Group(),triangles:0,drawCalls:0};
    chunk.group.name=`coast-${index}`;
    for(let s=Math.max(-100,s0);s<s0+200&&s<=3200;s+=100)support(chunk,s);
    const rnd=A.rng(7251+index*297);
    if(index<3){
      // Deliberately open the first basin. The old near mass occluded half the
      // screen and hid every industrial destination below a continuous wall.
      const setback=index<0?-225:index===0?-185:index===1?-167:-220;
      cliff(chunk,mid,setback,index===2?76:64,39+rnd()*20,105,904+index*31,5);
      if(index===0||index===2)cliff(chunk,mid+80,285,75,27+rnd()*15,103,144+index*29,3);
      if(index===0){
        quay(chunk,61,-44,30,112,20);
        building(chunk,35,-47,20.25,10,12,8.4,14,true);
        building(chunk,101,-47,20.25,8,10,10.5,7,false);
        workerAt(chunk,68,-30,20.3,1);
        pine(chunk,82,-58,20.3,8.2,99);
        quay(chunk,167,46,34,86,19.7);
        building(chunk,149,48,19.95,11,13,12.4,24,false);
        building(chunk,191,47,19.95,13,14,8.7,29,true);
        pine(chunk,174,60,20,7.5,121);
        workerAt(chunk,164,31,20,4);
      }
      if(index===1){
        quay(chunk,329,57,36,88,18.4);
        building(chunk,308,58,18.65,13,15,15.5,33,false);
        building(chunk,352,59,18.65,15,16,10.6,37,true);
        pine(chunk,324,72,18.7,9,313);
        workerAt(chunk,340,41,18.7,5);
      }
    } else if(index<5){
      saltworks(chunk,mid,300+index);
      cliff(chunk,mid,-182,79,62+rnd()*20,115,1114+index*31,5);
      cliff(chunk,mid+50,300,90,41,130,212+index*9,2);
      if(index===3)saltTransferHouse(chunk,650,125,12);
    } else if(index<7){
      cliff(chunk,mid,-104,63,55+rnd()*28,115,1211+index*31,5);
      const p=pose(mid);quay(chunk,mid,43,39,175,p.y-1.4);
      building(chunk,mid-46,48,p.y-1.05,11,13,8.2,51+index,true);
      building(chunk,mid+29,51,p.y-1.05,9,10,10.4,32+index,false);
      workerAt(chunk,mid-8,27,p.y-1.0,index);
      if(index===6)crane(chunk,mid+56,54,p.y-1.0,1);
    } else if(index<9){
      cliff(chunk,mid,-102,67,81+rnd()*38,118,717+index*31,6);
      cliff(chunk,mid+65,152,66,63+rnd()*16,87,614+index*17,4);
      cliff(chunk,mid-40,-216,94,117,137,919+index*23,5);
    } else if(index<12){
      if(index!==10)cliff(chunk,mid+80,-340,95,65+rnd()*30,145,345+index*19,3);
      cliff(chunk,mid+120,390,105,45+rnd()*45,155,44+index*11,3);
    } else {
      const p=pose(mid),quayY=index>=15?8.2:Math.max(8,p.y-1.2);
      quay(chunk,mid,50,48,190,quayY);
      building(chunk,mid-58,49,quayY+.25,11,12,9.7,88+index,false);
      building(chunk,mid-16,52,quayY+.25,15,16,7.6,60+index,true);
      building(chunk,mid+45,53,quayY+.25,10,13,11.7,63+index,false);
      cliff(chunk,mid,-130,77,49+rnd()*24,125,777+index*31,7);
      pine(chunk,mid+25,73,quayY+.3,6.8,90+index);
      boat(chunk,mid-25,88,index);
      boat(chunk,mid+48,106,index+1);
      workerAt(chunk,mid-42,31,quayY+.3,index);
      workerAt(chunk,mid+30,29,quayY+.3,index+1);
      if(index===13||index===15)crane(chunk,mid+67,68,quayY+.3,index);
      if(index===14)harborElevator(chunk,2870,79,8.2);
      if(index>=15){
        quay(chunk,mid,-47,36,190,8.2);
        building(chunk,mid-45,-46,8.45,9,12,8.4,index+111,false);
        building(chunk,mid+32,-48,8.45,13,14,7.8,index+23,true);
        workerAt(chunk,mid,-30,8.5,index+7);
      }
    }
    for(const [key,material] of [['solid',solids],['metal',metals],['leaf',foliage],['lit',windows],['rock',rock]]){
      if(!chunk[key].length)continue;
      const geometry=A.merge(chunk[key]),mesh=new THREE.Mesh(geometry,material);
      mesh.name=`${chunk.group.name}-${key}`;mesh.receiveShadow=key!=='lit';mesh.castShadow=key==='solid'||key==='metal'||key==='rock';
      mesh.userData.artMaterialKey=key;mesh.userData.artTriangles=geometry.attributes.position.count/3;
      chunk.group.add(mesh);resources.push(geometry);chunk.triangles+=geometry.attributes.position.count/3;chunk.drawCalls++;
      delete chunk[key];
    }
    chunk.group.userData.s0=s0;root.add(chunk.group);chunks.push(chunk);
    stats.totalTriangles+=chunk.triangles;stats.totalDrawCalls+=chunk.drawCalls;
  }
  // The long crossing has its own bounds, so a short rendering budget can keep
  // the approaching passage without also retaining all distant salt terraces.
  const passage={s0:640,mid:820,frontS:640,backS:1000,solid:[],metal:[],leaf:[],lit:[],rock:[],group:new THREE.Group(),triangles:0,drawCalls:0};
  passage.group.name='transfer-passage';transferCrossing(passage);
  for(const [key,material] of [['solid',solids],['metal',metals],['leaf',foliage],['lit',windows],['rock',rock]]){
    if(!passage[key].length)continue;
    const geometry=A.merge(passage[key]),mesh=new THREE.Mesh(geometry,material);
    mesh.name=`transfer-passage-${key}`;mesh.receiveShadow=key!=='lit';mesh.castShadow=key==='solid'||key==='metal';
    mesh.userData.artMaterialKey=key;mesh.userData.artTriangles=geometry.attributes.position.count/3;
    passage.group.add(mesh);resources.push(geometry);passage.triangles+=geometry.attributes.position.count/3;passage.drawCalls++;delete passage[key];
  }
  root.add(passage.group);chunks.push(passage);stats.totalTriangles+=passage.triangles;stats.totalDrawCalls+=passage.drawCalls;
  stats.chunks=chunks.length;stats.totalVertices=stats.totalTriangles*3;
  function update(time,playerS,daylight=1){
    lastTime=time;lastPlayerS=playerS;lastDaylight=daylight;
    wind.value=time;windows.emissiveIntensity=.045+Math.pow(1-Math.max(.15,Math.min(1,daylight)),1.5)*1.35;
    fallback.lit.emissiveIntensity=windows.emissiveIntensity;
    stats.visibleTriangles=0;stats.visibleDrawCalls=0;
    for(const chunk of chunks){
      // Long enough for horizon continuity, short enough to bound near-world cost.
      chunk.group.visible=(chunk.backS??chunk.mid)>playerS-budget.behind&&(chunk.frontS??chunk.mid)<playerS+budget.ahead;
      if(chunk.group.visible)for(const mesh of chunk.group.children)if(mesh.visible){stats.visibleTriangles+=mesh.userData.artTriangles;stats.visibleDrawCalls++;}
    }
  }
  function setRenderBudget(next={}){
    if(Number.isFinite(next.ahead))budget.ahead=Math.max(220,Math.min(2000,next.ahead));
    if(Number.isFinite(next.behind))budget.behind=Math.max(80,Math.min(1200,next.behind));
    if(typeof next.simpleMaterials==='boolean')budget.simpleMaterials=next.simpleMaterials;
    if(typeof next.foliage==='boolean')budget.foliage=next.foliage;
    for(const chunk of chunks)for(const mesh of chunk.group.children){
      const key=mesh.userData.artMaterialKey;
      mesh.material=(budget.simpleMaterials?fallback:originalMaterials)[key];
      mesh.visible=key!=='leaf'||budget.foliage;
    }
    stats.renderBudget={...budget};update(lastTime,lastPlayerS,lastDaylight);
  }
  update(0,12,1);
  return {update,setRenderBudget,dispose(){for(const r of resources)r.dispose();root.removeFromParent();},stats,group:root};
}
