import {makeMaterials,makeLabel,seeded,disposeTree} from './materials.js';

export function createWorld(THREE,scene,LEVEL) {
  const root=new THREE.Group();root.name='The waking town';scene.add(root);
  const m=makeMaterials(THREE),batch=new StaticBatch(THREE,root);
  const cutaway=createArchitectureCutaway(THREE);
  const box=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(.5,.5,1,10),sphere=new THREE.SphereGeometry(.5,8,6);
  const addBox=(mat,x,y,z,w,h,d,ry=0,rx=0,rz=0)=>batch.add(box,mat,[x,y,z],[w,h,d],[rx,ry,rz]);
  const addCylinder=(mat,x,y,z,r,h,ry=0,rx=0,rz=0)=>batch.add(cylinder,mat,[x,y,z],[r*2,h,r*2],[rx,ry,rz]);
  const grounds=[];
  function plane(geo,mat){const a=new THREE.Mesh(geo,mat);a.receiveShadow=true;root.add(a);grounds.push(a);return a;}
  const ground=plane(new THREE.PlaneGeometry(190,270),m.pavement);ground.rotation.x=-Math.PI/2;ground.position.set(0,-.035,-48);m.pavement.map.repeat.set(30,45);
  const curve=new THREE.CatmullRomCurve3(LEVEL.route.map(p=>new THREE.Vector3(p.x,0,p.z)),false,'centripetal');
  const plazaEntranceZ=-109.5;let lowT=0,highT=1;
  for(let i=0;i<24;i++){const mid=(lowT+highT)/2;if(curve.getPointAt(mid).z>plazaEntranceZ-10)lowT=mid;else highT=mid;}
  const plazaT=(lowT+highT)/2;
  const routeSamples=curve.getSpacedPoints(180);let roadLength=0;for(let i=1;i<routeSamples.length;i++)roadLength+=routeSamples[i].distanceTo(routeSamples[i-1]);
  const road=plane(ribbon(THREE,curve,LEVEL.roadWidth,0,.018,200,plazaT,plazaEntranceZ),m.road);
  road.name='approach-asphalt';
  // Stone sidewalks form a continuous edge; the buildings remain exact colliders.
  const pavementMat=m.pavement.clone();pavementMat.map=m.pavement.map.clone();pavementMat.map.repeat.set(1,1);
  for(const side of [-1,1]){
    plane(ribbon(THREE,curve,4.4,side*(LEVEL.roadWidth/2+2.25),.115,200,plazaT,plazaEntranceZ),pavementMat).name='approach-pavement';
    plane(ribbon(THREE,curve,.22,side*(LEVEL.roadWidth/2+.14),.16,200,plazaT,plazaEntranceZ),m.curb).name='approach-curb';
  }
  // A masonry square is actually connected to the street, with clear turning room.
  const squareGeo=new THREE.PlaneGeometry(43,35);for(let i=0;i<squareGeo.attributes.uv.count;i++){squareGeo.attributes.uv.setXY(i,squareGeo.attributes.uv.getX(i)*10.75,squareGeo.attributes.uv.getY(i)*8.75);}
  const square=plane(squareGeo,pavementMat);square.rotation.x=-Math.PI/2;square.position.set(4,.028,-127);
  square.name='public-square-stone';
  // A thin, flush masonry inset gives the square a readable room-sized boundary.
  const borderMat=m.brick.clone();borderMat.color.setHex(0xa99b85);borderMat.roughness=1;
  const borderPositions=[],borderUV=[];
  for(const [x,z,w,d] of [[-16.3,-127,.32,32.6],[24.3,-127,.32,32.6],[4,-110.7,40.6,.32],[4,-143.3,40.6,.32]]){
    const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2;
    borderPositions.push(x0,.031,z0,x0,.031,z1,x1,.031,z0,x1,.031,z0,x0,.031,z1,x1,.031,z1);
    borderUV.push(0,0,0,d,w/2,0,w/2,0,0,d,w/2,d);
  }
  const borderGeometry=new THREE.BufferGeometry();borderGeometry.setAttribute('position',new THREE.Float32BufferAttribute(borderPositions,3));borderGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(borderUV,2));borderGeometry.computeVertexNormals();plane(borderGeometry,borderMat);
  // Drainage grids, curb joints, worn road repairs and service markings.
  for(let i=2;i<routeSamples.length-2;i+=8){
    const p=routeSamples[i],t=curve.getTangent(i/(routeSamples.length-1)),nx=-t.z,nz=t.x,angle=Math.atan2(t.x,t.z);
    for(const side of [-1,1]){
      const x=p.x+nx*(LEVEL.roadWidth/2-.35)*side,z=p.z+nz*(LEVEL.roadWidth/2-.35)*side;
      if(z>=plazaEntranceZ+.65){addBox(m.blackMetal,x,.039,z,.52,.025,.85,angle);
        for(let k=-2;k<=2;k++)addBox(m.curb,x+Math.sin(angle)*k*.13,.058,z+Math.cos(angle)*k*.13,.5,.018,.026,angle);}
      const jointZ=p.z+nz*(LEVEL.roadWidth/2+2.2)*side;
      if(jointZ>=plazaEntranceZ+2.2)addBox(m.mortar,p.x+nx*(LEVEL.roadWidth/2+2.2)*side,.12,jointZ,4.25,.012,.025,angle);
    }
    if(i%16===2&&p.z>=plazaEntranceZ+1.2)addBox(m.curb,p.x+.8,.04,p.z,.12,.008,2.3,angle);
  }
  const shopNames=['THE CORNER CLUB','M. EVANS & SON','MORNING BREAD','PAPER & TWINE','LIDO REPAIRS','THE SMALL HOURS','POPLAR LAUNDRY','FERRY STORES','HAYES UPHOLSTERY','NORTH END CAFE','BATTERIES CHARGED','SECOND HAND BOOKS'];
  const roofGeo=roofGeometry(THREE);
  for(const b of LEVEL.buildings){
    const r=seeded(b.seed*75),s=b.side,front=s*(b.width/2+.01),bodyHeight=b.height-.65,isClub=b.seed===33;
    const cos=Math.cos(b.yaw),sin=Math.sin(b.yaw);
    const world=(x,z)=>[b.x+x*cos+z*sin,b.z-x*sin+z*cos];
    const localBox=(mat,x,y,z,w,h,d,extraYaw=0)=>{const p=world(x,z);addBox(cutaway.material(mat),p[0],y,p[1],w,h,d,b.yaw+extraYaw);};
    const localCylinder=(mat,x,y,z,rad,h)=>{const p=world(x,z);addCylinder(cutaway.material(mat),p[0],y,p[1],rad,h);};
    const wallMat=b.district===2||b.seed%5===0?m.brick:m.stucco[b.palette];
    localBox(wallMat,0,bodyHeight/2,0,b.width,bodyHeight,b.depth);
    localBox(m.mortar,front,.30,0,.13,.6,b.depth+.05);
    localBox(m.trim,front,bodyHeight-.12,0,.18,.19,b.depth+.16);
    localBox(m.trim,front,3.47,0,.13,.15,b.depth+.1);
    if(b.district===2){
      localBox(m.roof,0,b.height-.4,0,b.width+.28,.25,b.depth+.35);
      localBox(wallMat,front,b.height-.15,0,.18,.52,b.depth+.2);
    }else{
      const p=world(0,0);batch.add(roofGeo,cutaway.material(m.roof),[p[0],bodyHeight,p[1]],[b.width+.36,.75,b.depth+.36],[0,b.yaw,0]);
    }
    // Ridge, gutters and a proper downpipe create crisp architectural scale.
    localBox(m.blackMetal,front,bodyHeight+.03,0,.12,.12,b.depth+.35);
    localCylinder(m.blackMetal,front+s*.12,bodyHeight*.5,b.depth*.39,.055,bodyHeight-.3);
    localBox(m.blackMetal,front+s*.12,.18,b.depth*.39,.14,.3,.2);
    const columns=Math.max(2,Math.floor(b.depth/3.4));
    const floors=Math.floor((bodyHeight-1.8)/2.6);
    for(let row=0;row<floors;row++)for(let col=0;col<columns;col++){
      const z=(col-(columns-1)/2)*(b.depth/(columns+.4)),yy=4.85+row*2.55;
      if(yy+1>bodyHeight)continue;
      localBox(m.windowDark,front+s*.045,yy,z,.07,1.88,1.48);
      localBox(m.glass,front+s*.09,yy,z,.055,1.66,1.29);
      localBox(m.trim,front+s*.135,yy+.92,z,.10,.13,1.65);
      localBox(m.trim,front+s*.18,yy-.95,z,.23,.14,1.75);
      for(const edge of [-1,1])localBox(m.trim,front+s*.14,yy,z+edge*.74,.1,1.83,.09);
      localBox(m.trim,front+s*.14,yy,z,.08,1.82,.055);
      localBox(m.trim,front+s*.14,yy-.04,z,.08,.055,1.46);
      if((col+b.seed+row)%3!==0){
        for(const edge of [-1,1]){
          const shutterMat=b.palette%2?m.teal:m.rust;
          localBox(shutterMat,front+s*.15,yy,z+edge*.98,.11,1.83,.39);
          for(let slat=0;slat<6;slat++)localBox(m.darkWood,front+s*.214,yy-.7+slat*.28,z+edge*.98,.015,.025,.32);
        }
      }
      if((col+b.seed)%5===0){localBox(m.teal,front+s*.45,yy-1.04,z,.6,.28,1.64);for(let f=0;f<5;f++){const q=world(front+s*.47,z+(f-2)*.28);batch.add(sphere,cutaway.material(m.stucco[2]),[q[0],yy-.84,q[1]],[.35,.3,.35],[0,0,0]);}}
    }
    // Street-level door and recessed shopfront; window panes have nonuniform curtains.
    const doorZ=-b.depth*.29;
    localBox(m.windowDark,front+s*.06,1.38,doorZ,.1,2.7,1.38);
    if(isClub){
      localBox(m.darkWood,front+s*.035,1.38,doorZ,.045,2.65,1.32);
      localBox(m.teal,front+s*.50,1.33,doorZ-.26,.10,2.55,1.24,s*.95);
      localBox(m.trim,front+s*.17,2.76,doorZ,.22,.16,1.64);
      for(const edge of [-1,1])localBox(m.trim,front+s*.16,1.4,doorZ+edge*.74,.22,2.68,.14);
      const notice=new THREE.Mesh(new THREE.PlaneGeometry(.48,.63),noticeMaterial(THREE,['CLOSED','THANK YOU FOR','48 YEARS','1978 — 2026'],{paper:'#ddcfad',ink:'#5c3426'}));
      const np=world(front+s*.56,doorZ-.25);notice.position.set(np[0],1.63,np[1]);notice.rotation.y=b.yaw+s*.95+s*Math.PI/2;notice.material=cutaway.material(notice.material);root.add(notice);
    }else{
      localBox(b.palette%3?m.teal:m.rust,front+s*.115,1.33,doorZ,.1,2.55,1.24);
      localBox(m.glass,front+s*.17,1.79,doorZ,.025,.83,.82);
      localBox(m.brass,front+s*.185,1.25,doorZ+.38,.05,.23,.035);
    }
    localBox(m.trim,front+s*.22,.12,doorZ,.56,.18,1.60);
    const shopZ=b.depth*.14,shopW=Math.max(2,b.depth*.37);
    localBox(m.windowDark,front+s*.055,1.65,shopZ,.08,2.5,shopW);
    localBox(m.glass,front+s*.09,1.63,shopZ,.06,2.24,shopW-.18);
    for(const a of [-1,1])localBox(m.teal,front+s*.16,1.65,shopZ+a*shopW/2,.10,2.64,.14);
    localBox(m.teal,front+s*.16,.39,shopZ,.1,.17,shopW);
    localBox(m.trim,front+s*.17,2.88,shopZ,.13,.17,shopW+.2);
    localBox(m.cloth,front+s*.127,1.08,shopZ,.025,.62,shopW-.22);
    if(isClub){
      const retired=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(shopW-.35,3.75),1.55),scoreboardMaterial(THREE));const q=world(front+s*.18,shopZ);retired.position.set(q[0],1.98,q[1]);retired.rotation.y=b.yaw+s*Math.PI/2;retired.material=cutaway.material(retired.material);root.add(retired);
      localBox(m.darkWood,front+s*.22,2.78,shopZ,.16,.12,shopW-.2);
      localBox(m.darkWood,front+s*.22,1.17,shopZ,.16,.12,shopW-.2);
    }else if(b.seed%3===0){
      // A few particular things on the window shelf: books and folded bolts of cloth.
      for(let item=0;item<7;item++){const zz=shopZ+(item-3)*Math.min(.42,shopW/8),hh=.35+(item%3)*.14;localBox([m.rust,m.ivory,m.teal,m.darkWood][(item+b.seed)%4],front+s*.15,1.43+hh/2,zz,.06,hh,.18+(item%2)*.09);}
      localBox(m.darkWood,front+s*.18,1.43,shopZ,.19,.065,shopW-.2);
    }
    if(b.seed%2===0)localBox(m.teal,front+s*.2,1.65,shopZ,.1,2.4,.065);
    // Signage is local to real shops, not floating UI.
    if(b.seed%2===1){
      const name=isClub?shopNames[0]:shopNames[(b.seed-30)%shopNames.length];
      const mat=makeLabel(THREE,name,{background:isClub?'#573c2f':b.palette%3===0?'#624b35':'#2c4741',subtitle:isClub?'BILLIARDS · SNOOKER · SINCE 1978':b.district===2?'REPAIRS · SERVICE · PARTS':b.seed%3===0?'OPEN EARLY · CLOSED SUNDAY':'ORDERS TAKEN INSIDE',size:512});
      const sign=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(b.depth-1.5,7),1.15),cutaway.material(mat));const q=world(front+s*.21,0);sign.position.set(q[0],3.42,q[1]);sign.rotation.y=b.yaw+s*Math.PI/2;root.add(sign);
    }
    // Chimneys and shallow roof details are bounded and share geometry.
    if(b.seed%3!==0){localBox(m.brick,-s*1.4,b.height+.20,b.depth*.25,1.05,1.25,.85);localBox(m.curb,-s*1.4,b.height+.85,b.depth*.25,1.20,.15,1.0);for(let k=0;k<2;k++)localCylinder(m.rust,-s*1.4,b.height+1.03,b.depth*.25+(k-.5)*.4,.13,.36);}
    if(b.seed%4===0){
      // Paint-worn service bins stay on the pavement, outside the driving lane.
      localBox(m.teal,front+s*.70,.56,b.depth*.35,.75,1.0,.76);
      localBox(m.blackMetal,front+s*.70,1.08,b.depth*.35,.85,.10,.84);
    }
  }
  // The things in the way belong to this removal and to these workshops.
  // Their outer dollies/skids retain the level's exact collision footprints.
  const oxblood=new THREE.MeshStandardMaterial({color:0x792f2d,roughness:.67,bumpMap:m.leather.map,bumpScale:.018});
  function furnitureObstacle(o){
    const w=o.width,d=o.depth,h=o.height,angle=o.yaw||0,cs=Math.cos(angle),sn=Math.sin(angle);
    const point=(x,z)=>[o.x+x*cs+z*sn,o.z-x*sn+z*cs];
    const part=(mat,x,y,z,ww,hh,dd)=>{const p=point(x,z);addBox(mat,p[0],y,p[1],ww,hh,dd,angle);};
    const round=(mat,x,y,z,r,length,axis='y')=>{const p=point(x,z);addCylinder(mat,p[0],y,p[1],r,length,axis==='z'?0:angle,axis==='z'?Math.PI/2:0,axis==='z'?-angle:axis==='x'?Math.PI/2:0);};
    const dot=(mat,x,y,z,rx,ry,rz)=>{const p=point(x,z);batch.add(sphere,mat,[p[0],y,p[1]],[rx*2,ry*2,rz*2],[0,angle,0]);};
    const label=(text,x,y,z,ww,hh,background='#304f46',color='#ddd0ad')=>{const p=point(x,z),a=new THREE.Mesh(new THREE.PlaneGeometry(ww,hh),makeLabel(THREE,text,{background,color,border:false}));a.position.set(p[0],y,p[1]);a.rotation.y=angle;root.add(a);};
    const dolly=(deckY=.29)=>{
      part(m.blackMetal,0,deckY-.04,0,w,.09,d);
      part(m.darkWood,0,deckY+.02,0,w-.10,.05,d-.10);
      const radius=Math.min(.13,deckY*.43);
      for(const x of [-w*.38,w*.38])for(const z of [-d*.36,d*.36]){round(m.rubber,x,radius,z,radius,.10,'x');round(m.brass,x,radius,z,radius*.43,.112,'x');part(m.blackMetal,x,deckY-.1,z,.14,.14,.20);}
    };
    if(o.id==='crate-yard'){
      // Two removed banquette backs, padded faces together and belted to one dolly.
      dolly(.30);
      const panelWidth=w-.23,panelHeight=h-.44,top=h-.08,bottom=top-panelHeight;
      for(const side of [-1,1]){
        const z=side*d*.205;
        part(m.darkWood,0,bottom+panelHeight/2,z,panelWidth+.06,panelHeight,.30);
        part(oxblood,0,bottom+panelHeight/2,z+side*.10,panelWidth-.14,panelHeight-.12,.22);
        for(const x of [-panelWidth*.44,panelWidth*.44])round(oxblood,x,bottom+panelHeight/2,z+side*.10,.10,panelHeight-.12);
        round(oxblood,0,top-.06,z+side*.10,.10,panelWidth-.16,'x');
        for(const x of [-panelWidth*.28,0,panelWidth*.28])for(const yy of [bottom+panelHeight*.34,bottom+panelHeight*.71])dot(m.darkWood,x,yy,z+side*.224,.027,.027,.012);
      }
      for(const x of [-w*.27,w*.27]){
        part(m.ivory,x,h-.0175,0,.075,.035,d*.66);
        for(const side of [-1,1])part(m.ivory,x,(h+.35)/2,side*d*.33,.075,h-.35,.028);
        part(m.brass,x,.72,d*.345,.12,.15,.03);
      }
      label('ROW B · KEEP TOGETHER',0,.77,d*.33+.018,w*.59,.24,'#6d332b','#e0c9a3');
    }else if(o.id==='crate-lane'){
      // Retired mechanical scoreboard: exposed sliding rows, brass rails and skids.
      for(const x of [-w*.34,w*.34])part(m.darkWood,x,.07,0,.19,.14,d);
      for(const z of [-d*.39,d*.39])part(m.darkWood,0,.13,z,w,.08,.14);
      part(m.wood,0,.53,0,w-.12,.70,d-.40);
      part(m.pocket,0,.56,d*.40,w-.25,.55,.06);
      const face=new THREE.Mesh(new THREE.PlaneGeometry(w-.31,.47),mechanicalScoreMaterial(THREE));const fp=point(0,d*.415+.005);face.position.set(fp[0],.56,fp[1]);face.rotation.y=angle;root.add(face);
      for(const yy of [.42,.66]){
        round(m.brass,0,yy,d*.435,.017,w-.35,'x');
        for(let n=0;n<12;n++)dot(n<5?m.ivory:oxblood,(-.5+n/11)*(w-.46),yy,d*.445,.035,.045,.024);
      }
      for(const x of [-w*.34,w*.34])round(m.brass,x,.87,-d*.18,.025,.20);
      round(m.brass,0,h-.025,-d*.18,.025,w*.68,'x');
      label('THE CORNER CLUB',0,.84,d*.41+.01,w*.72,.13,'#5c3c28','#dfc8a2');
    }else if(o.id==='cart'){
      // The repairer's work trolley: steel drawers, worn paint and a carrying rail.
      dolly(.31);
      part(m.teal,0,.83,0,w-.12,.92,d-.26);
      for(const x of [-w*.47,w*.47])part(m.blackMetal,x,.86,0,.055,.98,d-.12);
      for(const yy of [.57,.81,1.05]){
        part(m.blackMetal,0,yy,d*.465,w-.22,.028,.045);
        part(m.brass,0,yy+.10,d*.477,w*.30,.035,.035);
      }
      part(m.darkWood,0,h-.14,0,w,.09,d);
      for(const x of [-w*.48,w*.48])part(m.blackMetal,x,h-.05,0,.045,.10,d);
      for(const z of [-d*.485,d*.485])part(m.blackMetal,0,h-.05,z,w,.10,.045);
      // A folded work cloth and three open spanner-like shapes lie inside the tray.
      part(m.cloth,-w*.22,h-.075,-d*.20,w*.34,.025,d*.25);
      for(let n=0;n<3;n++){
        const z=(n-1)*.25;round(m.brass,w*.23,h-.065,z,.018,.50,'x');
        for(const x of [w*.23-.25,w*.23+.25]){part(m.brass,x,h-.065,z-.035,.10,.025,.025);part(m.brass,x,h-.065,z+.035,.10,.025,.025);}
      }
      label('EVANS · REPAIRS',0,.98,d*.48+.005,w*.74,.22,'#2a5b56','#e5d7b7');
    }else if(o.id==='crate-final'){
      // Four folded café chairs and their pads, strapped in a low wheeled stack.
      dolly(.25);
      for(let level=0;level<4;level++){
        const yy=.36+level*.18,zShift=level%2?.08:-.08;
        for(const x of [-w*.35,w*.35])round(m.blackMetal,x,yy,zShift,.025,d*.80,'z');
        for(const z of [-d*.38,d*.38])round(m.blackMetal,0,yy,z+zShift,.025,w*.72,'x');
        part(level%2?m.rust:m.teal,0,yy+.066,zShift,w*.62,.125,d*.43);
        for(const x of [-w*.27,w*.27])part(m.darkWood,x,yy+.02,-d*.28+zShift,.08,.07,d*.20);
      }
      for(const x of [-w*.23,w*.23]){
        part(m.ivory,x,h-.0175,0,.07,.035,d*.88);
        for(const z of [-d*.44,d*.44])part(m.ivory,x,(h+.28)/2,z,.07,h-.28,.027);
        part(m.brass,x,.62,d*.451,.105,.13,.028);
      }
      label('CAFÉ · FOUR CHAIRS',0,.70,d*.46,w*.62,.19,'#d5c5a1','#3d4d3c');
    }
  }
  // Exact visible representations of every smaller collider.
  for(const o of LEVEL.obstacles){
    if(o.type==='cylinder'){
      addCylinder(m.blackMetal,o.x,o.height/2,o.z,o.radius,o.height);addCylinder(m.brass,o.x,o.height*.82,o.z,o.radius*1.015,.10);
      batch.add(sphere,m.blackMetal,[o.x,o.height,o.z],[o.radius*1.72,.16,o.radius*1.72],[0,0,0]);
    }else furnitureObstacle(o);
  }
  // The club's discarded chalk board and a few useful, unheroic pavement objects.
  addBox(m.darkWood,-12.6,.85,40,.12,1.65,1.3,0);addBox(m.windowDark,-12.51,.98,40,.04,1.08,1.11,0);
  const boardMat=makeLabel(THREE,'ONE LAST FRAME',{background:'#23382e',color:'#c2c4a5',font:'italic',subtitle:'back door is open',border:false});
  const board=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.73),boardMat);board.position.set(-12.47,1.03,40);board.rotation.y=Math.PI/2;root.add(board);
  // Two club chairs, the scuffed old footprint and removal-wheel marks tell the exit.
  function clubChair(x,z,angle){
    const c=Math.cos(angle),s=Math.sin(angle),place=(mat,lx,yy,lz,w,h,d)=>addBox(mat,x+lx*c+lz*s,yy,z-lx*s+lz*c,w,h,d,angle);
    place(m.wood,0,.61,0,.7,.13,.72);place(m.feltRail,0,.70,-.02,.60,.08,.6);place(m.wood,0,1.14,.32,.72,.84,.1);
    place(m.feltRail,0,1.17,.255,.55,.55,.04);for(const xx of [-.26,.26])for(const zz of [-.25,.25])place(m.darkWood,xx,.30,zz,.07,.6,.07);
  }
  clubChair(-12.9,37.7,-.2);clubChair(-12.7,43.6,.35);
  const scuffMat=new THREE.MeshBasicMaterial({color:0x615344,transparent:true,opacity:.27,depthWrite:false});
  for(const [x,z,w,d] of [[-12.0,38.6,2.7,.055],[-12.0,43.8,2.7,.055],[-13.32,41.2,.055,5.2],[-10.68,41.2,.055,5.2]]){const a=new THREE.Mesh(new THREE.PlaneGeometry(w,d),scuffMat);a.rotation.x=-Math.PI/2;a.position.set(x,.174,z);root.add(a);}
  for(const side of [-1,1]){
    const points=[];for(let k=0;k<=22;k++){const f=k/22,x=-14.6+f*14.6,z=39.2+Math.sin(f*Math.PI/2)*2.8+side*.58;points.push(new THREE.Vector3(x,Math.abs(x)>10?.176:.045,z));}
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x544c3d,transparent:true,opacity:.35}));root.add(line);
  }
  for(const z of [-117,-131])for(const side of [-1,1]){
    const x=4+side*16;
    addBox(m.wood,x,.9,z,2.4,.12,1.1,.12*side);
    for(const xx of [-.9,.9])for(const zz of [-.35,.35])addBox(m.blackMetal,x+xx,.44,z+zz,.07,.88,.07);
    for(const offset of [-1.1,1.1]){addBox(m.teal,x+offset,.53,z+1.1,.62,.09,.65);addBox(m.teal,x+offset,.98,z+1.35,.65,.75,.08);for(const dx of [-.23,.23])for(const dz of [-.23,.23])addBox(m.blackMetal,x+offset+dx,.27,z+1.1+dz,.035,.54,.035);}
  }
  // Far quay wall and water beyond the square: distant setting, never the play space.
  addBox(m.mortar,4,1.1,-151,69,2.2,.9);
  const water=new THREE.Mesh(new THREE.PlaneGeometry(220,95),new THREE.MeshStandardMaterial({color:0x829e98,roughness:.32,metalness:.16}));water.rotation.x=-Math.PI/2;water.position.set(0,-.65,-198);root.add(water);
  for(let i=0;i<11;i++)addBox(m.roof,-80+i*16,4+Math.sin(i)*2,-206-i%3*8,10,8+Math.sin(i)*3,12,.1*Math.sin(i));
  // Laundry carries subtle wind movement above the road, never obscuring control.
  const laundry=[];
  for(const spec of [{t:.28,count:6},{t:.39,count:4}]){
    const p=curve.getPointAt(spec.t),t=curve.getTangentAt(spec.t),nx=-t.z,nz=t.x;
    const wirePoints=[];for(let i=0;i<=24;i++){const f=i/24,off=(f-.5)*31;wirePoints.push(new THREE.Vector3(p.x+nx*off,7.4-Math.sin(f*Math.PI)*.7,p.z+nz*off));}
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePoints),new THREE.LineBasicMaterial({color:0x424c40})));
    for(let i=0;i<spec.count;i++){
      const off=(i-(spec.count-1)/2)*3.3,geo=new THREE.PlaneGeometry(i%3===0?2.25:1.15,i%3===0?2.35:1.6,8,8),mat=m.cloth.clone();mat.color.setHex([0xd7d7b9,0xb7bca7,0xcfc0a0][i%3]);
      const cloth=new THREE.Mesh(geo,cutaway.material(mat));cloth.position.set(p.x+nx*off,6.0,p.z+nz*off);cloth.rotation.y=Math.atan2(nx,nz);cloth.castShadow=true;cloth.receiveShadow=true;root.add(cloth);laundry.push({mesh:cloth,base:new Float32Array(geo.attributes.position.array),phase:i*1.9});
    }
  }
  batch.finish();
  const people=createPeople(THREE,root,LEVEL,curve);
  const dust=createDust(THREE,root,m);
  const marker=new THREE.Group();root.add(marker);
  const markerMaterial=new THREE.MeshBasicMaterial({color:0xf0d4a0,transparent:true,opacity:.53,depthWrite:false});
  for(let row=0;row<3;row++)for(const side of [-1,1]){
    const a=new THREE.Mesh(new THREE.PlaneGeometry(.14,1.5),markerMaterial);a.rotation.x=-Math.PI/2;a.rotation.z=side*Math.PI/4;a.position.set(side*.48,.045,row*1.4);marker.add(a);
  }
  let lastChapter=-1,time=0;
  return {setCamera(camera){cutaway.setCamera(camera);},update(state,dt){
    time+=dt;
    cutaway.update(state,LEVEL.table.clothY);
    if(state.chapter!==lastChapter){lastChapter=state.chapter;const d=state.destination||LEVEL.chapters[state.chapter].destination;marker.position.set(d.x,0,d.z+4);}
    marker.visible=state.phase==='settle'||!state.destinationReached&&state.phase!=='finished';markerMaterial.opacity=.40+Math.sin(time*2)*.08;
    for(const a of laundry){const attr=a.mesh.geometry.attributes.position;for(let i=0;i<attr.count;i++){const yy=a.base[i*3+1],xx=a.base[i*3];const weight=1-(yy/(a.mesh.geometry.parameters.height)+.5);attr.setZ(i,Math.sin(time*1.4+xx*2.5+a.phase)*.13*weight+Math.sin(time*.7+a.phase)*.11*weight);}attr.needsUpdate=true;if(Math.floor(time*12)!==Math.floor((time-dt)*12))a.mesh.geometry.computeVertexNormals();}
    people.update(state,dt,time);dust.update(state,dt);
  },dispose(){scene.remove(root);disposeTree(root);for(const t of m.textures)t.dispose();}};
}

class StaticBatch {
  constructor(THREE,root){this.T=THREE;this.root=root;this.groups=new Map();this.dummy=new THREE.Object3D();}
  add(geo,mat,p,s,r){const key=geo.uuid+mat.uuid;let g=this.groups.get(key);if(!g){g={geo,mat,matrices:[]};this.groups.set(key,g);}this.dummy.position.set(...p);this.dummy.scale.set(...s);this.dummy.rotation.set(...r);this.dummy.updateMatrix();g.matrices.push(this.dummy.matrix.clone());}
  finish(){for(const g of this.groups.values()){const mesh=new this.T.InstancedMesh(g.geo,g.mat,g.matrices.length);g.matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=true;mesh.receiveShadow=true;mesh.instanceMatrix.needsUpdate=true;this.root.add(mesh);}this.groups.clear();}
}

function ribbon(THREE,curve,width,offset,y,segments,endT=1,minZ=-Infinity){
  const pos=[],uv=[],indices=[];let distance=0,previous=null;
  for(let i=0;i<=segments;i++){const t=i/segments*endT,p=curve.getPointAt(t),dir=curve.getTangentAt(t);if(previous)distance+=p.distanceTo(previous);previous=p;const nx=-dir.z,nz=dir.x;
    for(const side of [-1,1]){const d=offset+side*width/2;pos.push(p.x+nx*d,y,p.z+nz*d);uv.push((side+1)*width/8,distance/4);}
    if(i<segments){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}}
  const g=new THREE.BufferGeometry();
  if(Number.isFinite(minZ)){
    const clippedPos=[],clippedUV=[];
    for(let i=0;i<indices.length;i+=3){
      const vertices=indices.slice(i,i+3).map(k=>({x:pos[k*3],y:pos[k*3+1],z:pos[k*3+2],u:uv[k*2],v:uv[k*2+1]})),polygon=[];
      for(let j=0;j<3;j++){const a=vertices[(j+2)%3],b=vertices[j],insideA=a.z>=minZ,insideB=b.z>=minZ;
        if(insideA!==insideB){const t=(minZ-a.z)/(b.z-a.z);polygon.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:minZ,u:a.u+(b.u-a.u)*t,v:a.v+(b.v-a.v)*t});}
        if(insideB)polygon.push(b);
      }
      for(let j=1;j<polygon.length-1;j++)for(const p of [polygon[0],polygon[j],polygon[j+1]]){clippedPos.push(p.x,p.y,p.z);clippedUV.push(p.u,p.v);}
    }
    g.setAttribute('position',new THREE.Float32BufferAttribute(clippedPos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(clippedUV,2));
  }else{g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);}
  g.computeVertexNormals();return g;
}

function roofGeometry(THREE){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,-.5,.5,0,-.5,0,1,-.5,-.5,0,.5,.5,0,.5,0,1,.5],3));g.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,1,2,5,1,5,4,0,1,4,0,4,3]);g.computeVertexNormals();return g;
}

function noticeMaterial(THREE,lines,{paper='#dfd0ac',ink='#4d3e2d'}={}){
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=512;const c=canvas.getContext('2d');c.fillStyle=paper;c.fillRect(0,0,384,512);c.strokeStyle=ink;c.globalAlpha=.45;c.lineWidth=3;c.strokeRect(22,22,340,468);c.globalAlpha=1;c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
  lines.forEach((line,i)=>{c.font=(i===0?'bold 54':'30')+'px Georgia,serif';c.fillText(line,192,106+i*92);});
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshStandardMaterial({map,roughness:.95});
}

function scoreboardMaterial(THREE){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=320;const c=canvas.getContext('2d');c.fillStyle='#26372a';c.fillRect(0,0,768,320);c.strokeStyle='#a5ae8d';c.globalAlpha=.55;c.lineWidth=2;c.strokeRect(13,13,742,294);c.beginPath();c.moveTo(35,104);c.lineTo(733,104);c.moveTo(384,104);c.lineTo(384,264);c.stroke();c.globalAlpha=.95;c.fillStyle='#d5d1ac';c.textAlign='center';c.textBaseline='middle';c.font='22px Georgia,serif';c.fillText('THE UNFINISHED FRAME',384,59);c.font='24px Georgia,serif';c.fillText('MARIAN',200,137);c.fillText('FRANK',570,137);c.font='italic 72px Georgia,serif';c.fillText('38',200,213);c.fillText('42',570,213);c.globalAlpha=.65;c.font='15px Arial,sans-serif';c.fillText('THURSDAYS · AFTER SEVEN',384,286);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshStandardMaterial({map,roughness:1});
}

function mechanicalScoreMaterial(THREE){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=320;const c=canvas.getContext('2d');c.fillStyle='#29372b';c.fillRect(0,0,768,320);c.strokeStyle='#a49164';c.lineWidth=3;c.strokeRect(8,8,752,304);c.fillStyle='#d4c8a6';c.textAlign='center';c.textBaseline='middle';
  for(let row=0;row<2;row++){
    const y=54+row*158;c.font='18px Georgia,serif';c.fillText(row?'AWAY':'HOME',384,y);
    c.font='22px Georgia,serif';for(let n=0;n<10;n++){const x=56+n*73;c.fillText(String(n*10),x,y+34);c.strokeStyle='#737a58';c.lineWidth=1;c.beginPath();c.moveTo(x,y+51);c.lineTo(x,y+64);c.stroke();}
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshStandardMaterial({map,roughness:.9});
}

function createArchitectureCutaway(THREE){
  const hero={value:new THREE.Vector3()},camera={value:new THREE.Vector3()},enabled={value:0},cache=new Map();
  return {
    setCamera(view){camera.value=view.position;enabled.value=1;},
    update(state,height){hero.value.set(state.position.x,(state.position.y||0)+height+.1,state.position.z);},
    material(original){
      if(cache.has(original))return cache.get(original);
      const material=original.clone();
      material.onBeforeCompile=shader=>{
        shader.uniforms.uCutHero=hero;shader.uniforms.uCutCamera=camera;shader.uniforms.uCutEnabled=enabled;
        shader.vertexShader='varying vec3 vCutWorld;\n'+shader.vertexShader;
        shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvec4 cutPosition=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\ncutPosition=instanceMatrix*cutPosition;\n#endif\nvCutWorld=(modelMatrix*cutPosition).xyz;');
        shader.fragmentShader='varying vec3 vCutWorld;\nuniform vec3 uCutHero;\nuniform vec3 uCutCamera;\nuniform float uCutEnabled;\n'+shader.fragmentShader;
        shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(uCutEnabled>0.5){\nvec3 cutAxis=uCutCamera-uCutHero;\nfloat cutLength=length(cutAxis);\nvec3 cutDirection=cutAxis/max(cutLength,0.001);\nvec3 cutOffset=vCutWorld-uCutHero;\nfloat cutAlong=dot(cutOffset,cutDirection);\nif(cutAlong>0.2&&cutAlong<cutLength){\nfloat cutRadius=length(cutOffset-cutDirection*cutAlong);\nfloat cutAmount=smoothstep(3.45,4.10,cutRadius);\nfloat cutDither=fract(dot(floor(gl_FragCoord.xy),vec2(0.754877666,0.569840296)));\nif(cutAmount<cutDither)discard;\n}\n}');
      };
      material.customProgramCacheKey=()=> 'architecture-cutaway-v1';cache.set(original,material);return material;
    }
  };
}

function createPeople(THREE,root,level,roadCurve){
  const count=12,bodyGeo=new THREE.CylinderGeometry(.265,.215,.68,12),headGeo=new THREE.SphereGeometry(.19,16,10),legGeo=new THREE.CylinderGeometry(.08,.095,1,8),armGeo=new THREE.CylinderGeometry(.073,.095,1,8);
  const cloth=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9}),skin=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.86}),dark=new THREE.MeshStandardMaterial({color:0x343c34,roughness:.9}),hairMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.98}),shoeMat=new THREE.MeshStandardMaterial({color:0x352b24,roughness:.55}),ivory=new THREE.MeshStandardMaterial({color:0xddcfb1,roughness:.95}),eyeMat=new THREE.MeshStandardMaterial({color:0x302c25,roughness:.95});
  const body=new THREE.InstancedMesh(bodyGeo,cloth,count),head=new THREE.InstancedMesh(headGeo,skin,count),legs=new THREE.InstancedMesh(legGeo,dark,count*2),arms=new THREE.InstancedMesh(armGeo,cloth,count*4),hands=new THREE.InstancedMesh(new THREE.SphereGeometry(.066,8,6),skin,count*2);
  const hair=new THREE.InstancedMesh(new THREE.SphereGeometry(.199,14,8,0,Math.PI*2,0,Math.PI*.53),hairMat,count),backs=new THREE.InstancedMesh(new THREE.SphereGeometry(.18,10,8),hairMat,count),shoes=new THREE.InstancedMesh(new THREE.SphereGeometry(.1,10,6),shoeMat,count*2),collars=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),ivory,count*2),faces=new THREE.InstancedMesh(new THREE.SphereGeometry(.04,8,6),skin,count*3),eyes=new THREE.InstancedMesh(new THREE.SphereGeometry(.014,6,4),eyeMat,count*2);
  const all=[body,head,legs,arms,hands,hair,backs,shoes,collars,faces,eyes];
  body.name='club-regulars-and-neighbours';
  for(const a of all){a.castShadow=true;a.receiveShadow=true;a.frustumCulled=false;root.add(a);}
  const colors=[0x53634e,0xa77a44,0x854c3c,0x405b64,0xc1a88d,0x3d5148],skins=[0xd1a789,0xc99a75,0x8f6348,0xe0b793],hairColors=[0xc4c0ab,0x44302a,0x3b2a20,0x8b795b,0x625a4c,0x322d28];
  const people=[];for(let i=0;i<count;i++){
    const a=i/count*Math.PI*2,x=i<2?(i===0?-10.7:-8.4):4+Math.cos(a)*14,z=i<2?(i===0?39.4:37.9):-125+Math.sin(a)*13;
    people.push({x,z,startX:x,startZ:z,phase:i*1.74,height:i===0?1.03:i===1?.94:.94+(i%3)*.05,route:null,routeIndex:1,routeDone:false,gatherAngle:null});
    body.setColorAt(i,new THREE.Color(colors[i%colors.length]));head.setColorAt(i,new THREE.Color(skins[i%skins.length]));hair.setColorAt(i,new THREE.Color(hairColors[i%hairColors.length]));backs.setColorAt(i,new THREE.Color(hairColors[i%hairColors.length]));
    for(let side=0;side<2;side++){for(let arm=0;arm<2;arm++)arms.setColorAt(i*4+side*2+arm,new THREE.Color(colors[i%colors.length]));hands.setColorAt(i*2+side,new THREE.Color(skins[i%skins.length]));}
    for(let feature=0;feature<3;feature++)faces.setColorAt(i*3+feature,new THREE.Color(skins[i%skins.length]));
  }
  // Frank and Marian really walk out of the club and follow the pavement.
  // Curved sections pull the path inward where a building corner needs clearance.
  for(let index=0;index<2;index++){
    const p=people[index],destination=level.chapters[level.chapters.length-1].destination;
    let startT=0,endT=1,startDistance=Infinity,endDistance=Infinity;
    for(let k=0;k<=200;k++){const t=k/200,q=roadCurve.getPointAt(t),ds=Math.hypot(q.x-p.x,q.z-p.z),de=Math.hypot(q.x-destination.x,q.z-destination.z);if(ds<startDistance){startDistance=ds;startT=t;}if(de<endDistance){endDistance=de;endT=t;}}
    const route=[{x:p.x,z:p.z}];
    for(let k=0;k<=176;k++){
      const t=startT+(endT-startT)*k/176,center=roadCurve.getPointAt(t),tangent=roadCurve.getTangentAt(t),offset=-10.3-index*1.1;
      const point={x:center.x-tangent.z*offset,z:center.z+tangent.x*offset};
      route.push(point);
    }
    p.route=planSidewalkJourney(level,route);p.startDelay=5+index*2;
  }
  const scorecard=new THREE.Mesh(new THREE.BoxGeometry(.32,.40,.018),noticeMaterial(THREE,['MARIAN 38','FRANK 42','FINISH IT.'],{paper:'#e1d6b9',ink:'#4d5542'}));scorecard.castShadow=true;root.add(scorecard);
  const cue=new THREE.Mesh(new THREE.CylinderGeometry(.012,.022,1.8,8),new THREE.MeshStandardMaterial({color:0xae9260,roughness:.57}));cue.castShadow=true;root.add(cue);
  const dummy=new THREE.Object3D(),up=new THREE.Vector3(0,1,0),direction=new THREE.Vector3();let anchor=null,lastElapsed=0,initialized=false;
  const avoidRadius=Math.hypot(level.table.bodyWidth/2+.65,level.table.bodyLength/2+.65)+.03;
  function set(mesh,i,x,y,z,sx,sy,sz,rx,ry,rz){dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
  function point(p,angle,x,y,z){return new THREE.Vector3(p.x+x*Math.cos(angle)+z*Math.sin(angle),y*p.height,p.z-x*Math.sin(angle)+z*Math.cos(angle));}
  function bone(mesh,index,a,b){direction.copy(b).sub(a);const length=direction.length();dummy.position.copy(a).add(b).multiplyScalar(.5);dummy.quaternion.setFromUnitVectors(up,direction.multiplyScalar(1/Math.max(length,.001)));dummy.scale.set(1,length,1);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);}
  function resetPeople(){anchor=null;for(const p of people){p.x=p.startX;p.z=p.startZ;p.routeIndex=1;p.routeDone=false;p.gatherAngle=null;}}
  function restoreJourney(elapsed){
    for(let index=0;index<2;index++){const p=people[index];let remaining=Math.max(0,elapsed-p.startDelay)*2.5;p.routeIndex=1;p.routeDone=false;p.x=p.startX;p.z=p.startZ;
      while(p.routeIndex<p.route.length){const next=p.route[p.routeIndex],dx=next.x-p.x,dz=next.z-p.z,length=Math.hypot(dx,dz);if(remaining<length){p.x+=dx*remaining/Math.max(length,.001);p.z+=dz*remaining/Math.max(length,.001);break;}p.x=next.x;p.z=next.z;remaining-=length;p.routeIndex++;}
      if(p.routeIndex>=p.route.length){p.routeIndex=p.route.length-1;p.routeDone=true;}
    }
  }
  function safeTarget(p,x,z,hero){const dx=x-hero.x,dz=z-hero.z,d=Math.hypot(dx,dz);if(d>=avoidRadius+.12)return {x,z};const nx=d>.01?dx/d:p.x-hero.x,nz=d>.01?dz/d:p.z-hero.z,n=Math.hypot(nx,nz)||1;return {x:hero.x+nx/n*(avoidRadius+.2),z:hero.z+nz/n*(avoidRadius+.2)};}
  function gatherAngle(p){
    const base=Math.atan2(p.z-anchor.z,p.x-anchor.x),free=a=>people.every(other=>other===p||other.gatherAngle===null||Math.abs(Math.atan2(Math.sin(a-other.gatherAngle),Math.cos(a-other.gatherAngle)))>.22);
    if(free(base))return base;
    for(let step=1;step<=16;step++)for(const side of [-1,1]){const candidate=base+side*step*.24;if(free(candidate))return candidate;}
    return base;
  }
  function movePerson(p,target,speed,dt,hero,index){
    let dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz),nx=p.x-hero.x,nz=p.z-hero.z,r=Math.hypot(nx,nz);
    if(d>.015&&dt>0){dx/=d;dz/=d;const along=Math.max(0,Math.min(d,-nx*dx-nz*dz)),closest=Math.hypot(nx+dx*along,nz+dz*along);
      if(r>0.001&&r<avoidRadius+1.25&&closest<avoidRadius+.08){nx/=r;nz/=r;const inward=dx*nx+dz*nz;
        if(inward<0){let tx=dx-nx*inward,tz=dz-nz*inward,length=Math.hypot(tx,tz);if(length<.12){const side=index%2?1:-1;tx=-nz*side;tz=nx*side;length=1;}const outward=.18*Math.max(0,1-(r-avoidRadius)/1.25);dx=tx/length+nx*outward;dz=tz/length+nz*outward;const n=Math.hypot(dx,dz);dx/=n;dz/=n;}}
      const step=Math.min(d,speed*dt);p.x+=dx*step;p.z+=dz*step;
    }
    // A moving player can enter a spectator's former position in one frame.
    // The conservative circle encloses every table yaw plus the person's silhouette.
    nx=p.x-hero.x;nz=p.z-hero.z;r=Math.hypot(nx,nz);
    if(r<avoidRadius){if(r<.001){nx=Math.cos(index*2.4);nz=Math.sin(index*2.4);r=1;}p.x=hero.x+nx/r*avoidRadius;p.z=hero.z+nz/r*avoidRadius;}
  }
  return {update(state,dt,time){
    const elapsed=Number.isFinite(state.elapsed)?state.elapsed:0;
    if(elapsed+0.001<lastElapsed||state.phase!=='finished'&&anchor)resetPeople();
    if(!initialized&&elapsed>1||elapsed-lastElapsed>1){restoreJourney(elapsed);}
    const walkingDt=initialized?Math.max(0,Math.min(.1,elapsed-lastElapsed)):0;initialized=true;lastElapsed=elapsed;
    if(state.phase==='finished'&&!anchor){anchor={x:state.position.x,z:state.position.z};for(const p of people)p.gatherAngle=null;}
    for(let i=0;i<count;i++){
      const p=people[i],oldX=p.x,oldZ=p.z;let walk=0,angle=0,target={x:p.x,z:p.z},speed=1.7;
      if(i<2&&!p.routeDone&&elapsed>=p.startDelay){
        while(p.routeIndex<p.route.length-1){const next=p.route[p.routeIndex];if(Math.hypot(next.x-p.x,next.z-p.z)<.12||Math.hypot(next.x-state.position.x,next.z-state.position.z)<avoidRadius+.15)p.routeIndex++;else break;}
        const next=p.route[p.routeIndex];target=safeTarget(p,next.x,next.z,state.position);speed=2.5;
        if(p.routeIndex===p.route.length-1&&Math.hypot(target.x-p.x,target.z-p.z)<.26)p.routeDone=true;
      }
      if(anchor&&(i>=2||p.routeDone)){
        if(p.gatherAngle===null)p.gatherAngle=gatherAngle(p);
        target=safeTarget(p,anchor.x+Math.cos(p.gatherAngle)*5.3,anchor.z+Math.sin(p.gatherAngle)*5.3,state.position);
      }
      movePerson(p,target,speed,walkingDt,state.position,i);
      const movedX=p.x-oldX,movedZ=p.z-oldZ,moved=Math.hypot(movedX,movedZ);walk=moved>.0004?1:0;
      angle=walk?Math.atan2(movedX,movedZ):Math.atan2(state.position.x-p.x,state.position.z-p.z);
      const stride=Math.sin(time*8+p.phase)*.35*walk,hop=Math.abs(Math.sin(time*8+p.phase))*.025*walk,hh=p.height,breathe=Math.sin(time*1.5+p.phase)*.006;
      set(body,i,p.x,(1.03+hop+breathe)*hh,p.z,i===1?1.08:1,hh,i===0?.95:1,0,angle,i===0?-.025:.016);
      const headPoint=point(p,angle,0,1.56+hop,0.015);set(head,i,headPoint.x,headPoint.y,headPoint.z,1,hh,1,0,angle,0);
      const hp=point(p,angle,0,1.57+hop,-.025);set(hair,i,hp.x,hp.y,hp.z,1,hh,1,0,angle,i===0?.03:-.025);
      const bp=point(p,angle,0,1.43+hop,-.105);set(backs,i,bp.x,bp.y,bp.z,i%3===1?1.06:.8,i%3===1?1.2:.65,.67,0,angle,0);
      const nose=point(p,angle,0,1.55+hop,.197);set(faces,i*3,nose.x,nose.y,nose.z,.75,1.24,1.1,0,angle,0);
      for(let side=0;side<2;side++){const sign=side?1:-1,dx=Math.cos(angle)*sign,dz=-Math.sin(angle)*sign;
        const footZ=sign*stride*.45+(side===0?-.025:.045),hip=point(p,angle,sign*.12,.73+hop,0),ankle=point(p,angle,sign*.155,.11,footZ);bone(legs,i*2+side,hip,ankle);
        const shoe=point(p,angle,sign*.155,.075,footZ+.065);set(shoes,i*2+side,shoe.x,shoe.y,shoe.z,1.1,.68,1.72,0,angle+sign*.1,0);
        const ear=point(p,angle,sign*.184,1.55+hop,.005);set(faces,i*3+side+1,ear.x,ear.y,ear.z,.58,1,.65,0,angle,0);
        const eye=point(p,angle,sign*.067,1.60+hop,.176);set(eyes,i*2+side,eye.x,eye.y,eye.z,1,.68,1,0,angle,0);
        const collar=point(p,angle,sign*.081,1.31+breathe,.216);set(collars,i*2+side,collar.x,collar.y,collar.z,.11,.15,.022,0,angle,-sign*.27);
        let elbow=point(p,angle,sign*.335,1.04+hop,.03-sign*stride*.3),hand=point(p,angle,sign*.28,.80+hop,.13-sign*stride*.4);
        if(i===0&&side===1){elbow=point(p,angle,.39,1.08,.03);hand=point(p,angle,.33,1.05,.25);}
        if(i===1){elbow=point(p,angle,sign*.34,1.0,.17);hand=point(p,angle,sign*.14,1.08,.39);}
        if(anchor&&!walk&&i>=2){
          const gesture=i%5;
          if(gesture===0){const clap=.075+Math.sin(time*2.4+p.phase)*.035;elbow=point(p,angle,sign*.32,1.08,.11);hand=point(p,angle,sign*clap,1.17,.30);}
          else if(gesture===1){elbow=point(p,angle,sign*.29,1.00,.09);hand=point(p,angle,sign*.055,.88,.23);}
          else if(gesture===2&&side===1){elbow=point(p,angle,.40,1.08,-.03);hand=point(p,angle,.23,.91,.035);}
          else if(gesture===3&&side===1){const pointing=Math.sin(time*.7+p.phase)>.80;elbow=point(p,angle,.29,pointing?1.23:1.03,pointing?.19:.08);hand=point(p,angle,.13,pointing?1.31:.92,pointing?.49:.23);}
        }
        const shoulder=point(p,angle,sign*.26,1.29+hop,0);bone(arms,i*4+side*2,shoulder,elbow);bone(arms,i*4+side*2+1,elbow,hand);set(hands,i*2+side,hand.x,hand.y,hand.z,.86,1.1,.75,0,angle,0);
      }
      if(i===0){cue.position.copy(point(p,angle,.37,.96,.25));cue.rotation.set(-.13,angle,-.08);}
      if(i===1){scorecard.position.copy(point(p,angle,0,1.10,.41));scorecard.rotation.set(-.35,angle,.08);}
    }
    for(const a of all)a.instanceMatrix.needsUpdate=true;
  }};
}

// A small, one-time route repair keeps the authored pavement walk outside the
// existing building and furniture footprints. Nothing is added to physics.
function planSidewalkJourney(level,guide){
  const step=.75,minX=Math.floor((Math.min(...guide.map(p=>p.x))-8)/step)*step,minZ=Math.floor((Math.min(...guide.map(p=>p.z))-8)/step)*step,maxX=Math.max(...guide.map(p=>p.x))+8,maxZ=Math.max(...guide.map(p=>p.z))+8;
  const width=Math.ceil((maxX-minX)/step)+1,height=Math.ceil((maxZ-minZ)/step)+1,count=width*height;
  const colliders=level.colliders.map(b=>({...b,c:Math.cos(b.yaw||0),s:Math.sin(b.yaw||0)}));
  const blockedCache=new Int8Array(count).fill(-1),costCache=new Float32Array(count),gScore=new Float64Array(count).fill(Infinity),parent=new Int32Array(count).fill(-1),closed=new Uint8Array(count);
  const point=index=>({x:minX+(index%width)*step,z:minZ+Math.floor(index/width)*step});
  function blocked(index){if(index<0||index>=count)return true;if(blockedCache[index]>=0)return !!blockedCache[index];const p=point(index);const hit=colliders.some(b=>{const dx=p.x-b.x,dz=p.z-b.z;if(b.type==='cylinder')return Math.hypot(dx,dz)<b.radius+.9;const x=dx*b.c-dz*b.s,z=dx*b.s+dz*b.c;return Math.abs(x)<b.width/2+.9&&Math.abs(z)<b.depth/2+.9;});blockedCache[index]=hit?1:0;return hit;}
  function nearestOpen(p){const ix=Math.round((p.x-minX)/step),iz=Math.round((p.z-minZ)/step);let best=-1,distance=Infinity;for(let r=0;r<8;r++){for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){const x=ix+dx,z=iz+dz;if(x<0||x>=width||z<0||z>=height)continue;const index=z*width+x;if(blocked(index))continue;const q=point(index),d=Math.hypot(q.x-p.x,q.z-p.z);if(d<distance){distance=d;best=index;}}if(best>=0)return best;}return -1;}
  function cost(index){if(costCache[index])return costCache[index];const p=point(index);let d=Infinity;for(const q of guide){const dx=p.x-q.x,dz=p.z-q.z;d=Math.min(d,dx*dx+dz*dz);}return costCache[index]=1+Math.min(7,Math.sqrt(d))*.65;}
  const start=nearestOpen(guide[0]),end=nearestOpen(guide[guide.length-1]);if(start<0||end<0)return guide;
  const endPoint=point(end),heuristic=index=>{const p=point(index);return Math.hypot(p.x-endPoint.x,p.z-endPoint.z);},heap=[];
  function push(index,score){const item={index,score};let i=heap.length;heap.push(item);while(i>0){const p=(i-1)>>1;if(heap[p].score<=score)break;heap[i]=heap[p];i=p;}heap[i]=item;}
  function pop(){const result=heap[0],tail=heap.pop();if(heap.length){let i=0;while(true){let child=i*2+1;if(child>=heap.length)break;if(child+1<heap.length&&heap[child+1].score<heap[child].score)child++;if(heap[child].score>=tail.score)break;heap[i]=heap[child];i=child;}heap[i]=tail;}return result;}
  gScore[start]=0;push(start,heuristic(start));let found=false;
  while(heap.length){const current=pop().index;if(closed[current])continue;closed[current]=1;if(current===end){found=true;break;}const x=current%width,z=Math.floor(current/width);
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const xx=x+dx,zz=z+dz;if(xx<0||xx>=width||zz<0||zz>=height)continue;const next=zz*width+xx;if(closed[next]||blocked(next))continue;if(dx&&dz&&(blocked(z*width+xx)||blocked(zz*width+x)))continue;const nextScore=gScore[current]+step*(dx&&dz?Math.SQRT2:1)*cost(next);if(nextScore<gScore[next]){gScore[next]=nextScore;parent[next]=current;push(next,nextScore+heuristic(next));}}
  }
  if(!found)return guide;
  const raw=[];for(let index=end;index!==-1;index=parent[index])raw.push(point(index));raw.reverse();raw.unshift(guide[0]);raw.push(guide[guide.length-1]);
  function clear(a,b){
    for(const o of colliders){const ax=a.x-o.x,az=a.z-o.z,bx=b.x-o.x,bz=b.z-o.z;
      if(o.type==='cylinder'){const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,-(ax*dx+az*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(ax+dx*t,az+dz*t)<o.radius+.72)return false;continue;}
      const x=ax*o.c-az*o.s,z=ax*o.s+az*o.c,dx=(bx-ax)*o.c-(bz-az)*o.s,dz=(bx-ax)*o.s+(bz-az)*o.c;let lo=0,hi=1;
      for(const [start,delta,extent] of [[x,dx,o.width/2+.72],[z,dz,o.depth/2+.72]]){if(Math.abs(delta)<1e-9){if(Math.abs(start)>extent){lo=2;break;}}else{let p=(-extent-start)/delta,q=(extent-start)/delta;if(p>q){const temp=p;p=q;q=temp;}lo=Math.max(lo,p);hi=Math.min(hi,q);if(lo>hi)break;}}
      if(lo<=hi)return false;
    }
    return true;
  }
  const route=[raw[0]];for(let index=0;index<raw.length-1;){let next=Math.min(raw.length-1,index+14);while(next>index+1&&!clear(raw[index],raw[next]))next--;route.push(raw[next]);index=next;}return route;
}

function createDust(THREE,root,m){
  const count=40,mat=new THREE.MeshBasicMaterial({color:0xc1b092,transparent:true,opacity:.13,depthWrite:false}),mesh=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),mat,count);mesh.frustumCulled=false;root.add(mesh);
  const particles=Array.from({length:count},()=>({x:0,y:-20,z:0,life:0,age:0})),dummy=new THREE.Object3D();let index=0,clock=0;
  return {update(state,dt){clock+=dt;if(state.speed>3&&clock>.08){clock=0;const a=particles[index++%count];a.x=state.position.x+(Math.random()-.5)*2.4;a.z=state.position.z+(Math.random()-.5)*3.8;a.y=.12;a.age=0;a.life=.5+(state.brakeAmount||0)*.25;}
    for(let i=0;i<count;i++){const a=particles[i];a.age+=dt;const f=a.age/a.life;if(f<1){a.y+=dt*.25;dummy.position.set(a.x,a.y,a.z);const s=(.06+f*.35)*(1-f);dummy.scale.set(s,.2*s,s);}else{dummy.position.set(0,-20,0);dummy.scale.setScalar(0);}dummy.rotation.set(0,0,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;
  }};
}
