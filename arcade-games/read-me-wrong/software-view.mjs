import * as THREE from './vendor/three.module.js';

// An explicit compatibility presentation for devices that cannot create a
// WebGL2 context. It projects actual three-dimensional articulated geometry;
// simulation, controls, learning and timing remain entirely in sim.mjs.
const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const COLORS = {
  floor: 0x26373c, ink: 0x142128, stone: 0xb6ab97, stoneDark: 0x777d76,
  ivory: 0xf0e7d3, red: 0xe04b36, redDark: 0x763e33, steel: 0x74888b,
};
const boxPoints = [[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];
const boxFaces = [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]];
const BOX = { points: boxPoints, faces: boxFaces };
function seeded(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function transform(parent, x=0, y=0, z=0, rx=0, ry=0, rz=0, sx=1, sy=1, sz=1) {
  const m = new THREE.Matrix4();
  m.compose(new THREE.Vector3(x,y,z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)), new THREE.Vector3(sx,sy,sz));
  return parent ? parent.clone().multiply(m) : m;
}
function xyz(m, p) {
  const e = m.elements, x=p[0], y=p[1], z=p[2];
  return [e[0]*x+e[4]*y+e[8]*z+e[12], e[1]*x+e[5]*y+e[9]*z+e[13], e[2]*x+e[6]*y+e[10]*z+e[14]];
}
function cylinder(top = 1, bottom = 1, count = 8) {
  const points = [], faces = [];
  for (let j=0;j<2;j++) for(let i=0;i<count;i++) {
    const a=TAU*i/count, r=j?top:bottom;
    points.push([Math.sin(a)*r,j? .5:-.5,Math.cos(a)*r]);
  }
  for(let i=0;i<count;i++) { const k=(i+1)%count; faces.push([i,k,k+count,i+count]); }
  faces.push(Array.from({length:count},(_,i)=>count+i));
  faces.push(Array.from({length:count},(_,i)=>count-1-i));
  return {points,faces};
}
function ellipsoid() {
  const points=[], faces=[], n=10, rows=6;
  for(let j=0;j<=rows;j++) {
    const p=Math.PI*j/rows;
    for(let i=0;i<n;i++) {const a=TAU*i/n;points.push([Math.sin(a)*Math.sin(p),-Math.cos(p),Math.cos(a)*Math.sin(p)]);}
  }
  for(let j=0;j<rows;j++) for(let i=0;i<n;i++) {const a=j*n+i,b=j*n+(i+1)%n;faces.push([a,b,b+n,a+n]);}
  return {points,faces};
}
function torso() {
  const rows=[[-.32,.27,.18],[-.18,.31,.205],[.03,.405,.23],[.24,.43,.22],[.34,.31,.185]], points=[],faces=[],n=10;
  for(const [y,w,d] of rows) for(let i=0;i<n;i++){const a=TAU*i/n;points.push([Math.sin(a)*w,y,Math.cos(a)*d+.015]);}
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;faces.push([a,b,b+n,a+n]);}
  return {points,faces};
}
const CYLINDER=cylinder(), TAPER=cylinder(.88,1), SPHERE=ellipsoid(), TORSO=torso();
const rgbCache=new Map();
function rgb(hex) {if(!rgbCache.has(hex))rgbCache.set(hex,[(hex>>16)&255,(hex>>8)&255,hex&255]);return rgbCache.get(hex);}
function colour(hex,k=1,warm=0){const [r,g,b]=rgb(hex);return `rgb(${clamp(Math.round(r*k+warm),0,255)},${clamp(Math.round(g*k+warm*.6),0,255)},${clamp(Math.round(b*k),0,255)})`;}
function makeCanvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c;}
function makeFloor() {
  return makeCanvas(1620,1320,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#3d5055');g.addColorStop(.5,'#2b3e44');g.addColorStop(1,'#1d2e35');c.fillStyle=g;c.fillRect(0,0,w,h);
    const random=seeded(9473);
    for(let i=0;i<22000;i++){const k=random()>.5?245:15;c.fillStyle=`rgba(${k},${k},${k},${random()*.03})`;c.fillRect(random()*w,random()*h,1+random()*3,1);}
    c.strokeStyle='rgba(243,232,208,.84)';c.lineWidth=5;c.strokeRect(25,25,w-50,h-50);
    c.strokeStyle='rgba(243,232,208,.22)';c.lineWidth=2;c.strokeRect(41,41,w-82,h-82);
    for(let i=1;i<16;i++){const x=25+(w-50)*i/16;c.beginPath();c.moveTo(x,25);c.lineTo(x,i%4?36:48);c.moveTo(x,h-25);c.lineTo(x,h-(i%4?36:48));c.stroke();}
    for(let i=1;i<12;i++){const y=25+(h-50)*i/12;c.beginPath();c.moveTo(25,y);c.lineTo(i%3?36:48,y);c.moveTo(w-25,y);c.lineTo(w-(i%3?36:48),y);c.stroke();}
    c.strokeStyle='rgba(243,232,208,.14)';c.setLineDash([8,21]);c.beginPath();c.moveTo(w/2,65);c.lineTo(w/2,h-65);c.stroke();c.setLineDash([]);
    c.fillStyle='rgba(243,232,208,.44)';c.font='600 15px monospace';c.fillText('RMW / PERFORMANCE COURT',64,h-65);c.textAlign='right';c.fillText('16.2 × 13.2',w-64,h-65);
    c.fillStyle='#d85640';c.fillRect(24,24,175,7);c.fillRect(w-199,h-31,175,7);
    for(let i=0;i<300;i++){const x=random()*w,y=random()*h;c.strokeStyle=`rgba(224,225,207,${random()*.035})`;c.beginPath();c.moveTo(x,y);c.lineTo(x+random()*44,y-random()*20);c.stroke();}
  });
}
function makePoster(round) {
  return makeCanvas(1536,896,(c,w,h)=>{
    c.fillStyle='#d8d0bc';c.fillRect(0,0,w,h);c.fillStyle='#19272c';c.font='900 238px Arial, sans-serif';c.fillText('READ ME',78,295);c.fillText('WRONG.',78,525);
    c.fillStyle='#bd4938';c.fillRect(84,588,1367,16);c.fillStyle='#283438';c.font='600 37px monospace';c.fillText('GIVE THEM A PATTERN.',84,694);c.fillText('CHANGE YOUR MIND.',84,750);
    c.textAlign='right';c.font='700 118px Arial, sans-serif';c.fillText(`0${round+1}`,1448,759);c.font='500 22px monospace';c.fillText('THE REHEARSAL HALL',1448,824);
  });
}

// Shared screen-space crop for both renderers. It changes framing, never the
// movement basis. The next complete dodge and the frozen strike remain in view.
export function computePortraitFraming(sim, projectPoint, width, height, dt, state) {
  if (width / height >= .85 || sim.mode === 'title') {
    state.zoom=1;state.x=0;state.y=0;state.active=false;state.bounds=null;
    return state;
  }
  const points=[],p=sim.player,r=sim.rival;
  const add=(x,z,pad=.6)=>{
    for(const side of [-1,1])points.push(projectPoint([x+side*pad,.03,z]),projectPoint([x+side*pad,2.8,z]));
  };
  add(p.x,p.z);add(r.x,r.z);
  // 3.5 units of dash travel, plus bodily clearance. Court clamping is real.
  for(let i=0;i<8;i++){
    const a=TAU*i/8;
    add(clamp(p.x+Math.cos(a)*3.65,-7.7,7.7),clamp(p.z+Math.sin(a)*3.65,-6.2,6.2),.45);
  }
  if(['prepare','commit','strike'].includes(r.state)&&Number.isFinite(r.targetX)&&Number.isFinite(r.targetZ)){
    for(let i=0;i<8;i++){
      const a=TAU*i/8;
      add(r.targetX+Math.cos(a)*1.03,r.targetZ+Math.sin(a)*1.03,.12);
    }
    if(Number.isFinite(r.originX)&&Number.isFinite(r.originZ))add(r.originX,r.originZ,1.03);
  }
  const minX=Math.min(...points.map(v=>v[0])),maxX=Math.max(...points.map(v=>v[0]));
  const minY=Math.min(...points.map(v=>v[1])),maxY=Math.max(...points.map(v=>v[1]));
  const left=width*.055,right=width*.945,top=Math.max(height*.15,125),bottom=Math.min(height*.64,height-290);
  const fit=Math.min(2.45,(right-left)/Math.max(1,maxX-minX),(bottom-top)/Math.max(1,maxY-minY));
  const targetZoom=fit*.975,blend=1-Math.exp(-Math.max(0,dt)*2.4);
  const centreX=(minX+maxX)/2,centreY=(minY+maxY)/2;
  if(!state.active){state.zoom=targetZoom;state.x=width*.5-centreX*state.zoom;state.y=height*.46-centreY*state.zoom;state.active=true;}
  else{
    // Expand immediately when safety requires it; move closer deliberately.
    state.zoom=Math.min(fit,state.zoom+(targetZoom-state.zoom)*blend);
    state.x+=(width*.5-centreX*state.zoom-state.x)*blend;
    state.y+=(height*.46-centreY*state.zoom-state.y)*blend;
  }
  // Clamp smoothed tracking to a safe fit rather than allowing camera lag to
  // hide an athlete, a frozen lunge endpoint, or the next possible dash.
  state.x=clamp(state.x,left-minX*state.zoom,right-maxX*state.zoom);
  state.y=clamp(state.y,top-minY*state.zoom,bottom-maxY*state.zoom);
  state.bounds={left:minX*state.zoom+state.x,right:maxX*state.zoom+state.x,top:minY*state.zoom+state.y,bottom:maxY*state.zoom+state.y};
  return state;
}

export async function createSoftwareView(canvas, initialSettings={}) {
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('Neither WebGL2 nor Canvas2D rendering is available.');
  let settings={quality:'high',reducedMotion:false,...initialSettings};
  let width=1,height=1,dpr=1,disposed=false,round=0,bgKey='',background=null,frames=0,draws=0,triangles=0,staticDraws=0,backgroundBuilds=0;
  let distance=25.5,focusZ=-1,focal=1,centreY=.5,cameraY=1,cameraZ=1,renderTime=0,shake=0;
  let sine=.636,cosine=.771688,overscanX=0,overscanY=0;
  const portraitFrame={zoom:1,x:0,y:0,active:false};
  const floorImage=makeFloor();let posterImage=makePoster(0);
  const phases={player:0,rival:1.9}, trails={player:[],rival:[]};
  const particles=Array.from({length:128},()=>({life:0}));let cursor=0,eventsSeen=0,activeParticles=0;
  const random=seeded(4717);

  function project(p) {
    const z=p[2]-focusZ,depth=distance-p[1]*sine-z*cosine;
    return [width*.5+p[0]*focal/Math.max(.1,depth),height*centreY-(p[1]*cosine-z*sine)*focal/Math.max(.1,depth),depth];
  }
  function configureProjection(mode) {
    const aspect=width/height;
    const portraitCombat=aspect<.85&&mode!=='title';
    sine=portraitCombat?.8:.636;cosine=portraitCombat?.6:.771688;
    distance=Math.max(mode==='title'?33.5:25.5,9.3/(Math.tan(43*Math.PI/360)*Math.max(.25,aspect))+3.5);
    focal=height/(2*Math.tan(43*Math.PI/360));focusZ=-1;
    centreY=aspect<.85?.435:.51;cameraY=distance*sine;cameraZ=focusZ+distance*cosine;
  }
  function face(list,points,hex,{unlit=false,alpha=1,edge=true,image=null}={}) {
    const a=points[0],b=points[1],c=points[2];
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const length=Math.hypot(nx,ny,nz);
    if(length<.00001)return;
    nx/=length;ny/=length;nz/=length;
    if(!image&&nx*(-a[0])+ny*(cameraY-a[1])+nz*(cameraZ-a[2])<-.001)return;
    const light=Math.max(0,nx*-.36+ny*.85+nz*.38);
    const cool=Math.max(0,nx*.4+ny*.25+nz*-.7)*.12;
    const shade=unlit?1:.54+light*.51+cool;
    const projected=points.map(project);
    if(projected.some(p=>p[2]<.2))return;
    list.push({points:projected,depth:projected.reduce((s,p)=>s+p[2],0)/projected.length,fill:colour(hex,shade,unlit?0:light*7),alpha,edge,image});
  }
  function primitive(list,shape,matrix,hex,options={}) {
    const points=shape.points.map(p=>xyz(matrix,p));
    for(const f of shape.faces)face(list,f.map(i=>points[i]),hex,options);
  }
  function block(list,x,y,z,sx,sy,sz,hex,rx=0,ry=0,rz=0,options={}) {primitive(list,BOX,transform(null,x,y,z,rx,ry,rz,sx,sy,sz),hex,options);}
  function path(context,points){context.beginPath();context.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)context.lineTo(points[i][0],points[i][1]);context.closePath();}
  function imageTriangle(context,image,src,dst) {
    const [a,b,c]=src,[u,v,w]=dst;
    const det=a[0]*(b[1]-c[1])+b[0]*(c[1]-a[1])+c[0]*(a[1]-b[1]);
    if(Math.abs(det)<.00001)return;
    const ma=(u[0]*(b[1]-c[1])+v[0]*(c[1]-a[1])+w[0]*(a[1]-b[1]))/det;
    const mb=(u[1]*(b[1]-c[1])+v[1]*(c[1]-a[1])+w[1]*(a[1]-b[1]))/det;
    const mc=(u[0]*(c[0]-b[0])+v[0]*(a[0]-c[0])+w[0]*(b[0]-a[0]))/det;
    const md=(u[1]*(c[0]-b[0])+v[1]*(a[0]-c[0])+w[1]*(b[0]-a[0]))/det;
    const me=(u[0]*(b[0]*c[1]-c[0]*b[1])+v[0]*(c[0]*a[1]-a[0]*c[1])+w[0]*(a[0]*b[1]-b[0]*a[1]))/det;
    const mf=(u[1]*(b[0]*c[1]-c[0]*b[1])+v[1]*(c[0]*a[1]-a[0]*c[1])+w[1]*(a[0]*b[1]-b[0]*a[1]))/det;
    const cx=(u[0]+v[0]+w[0])/3,cy=(u[1]+v[1]+w[1])/3;
    const expanded=dst.map(p=>{const dx=p[0]-cx,dy=p[1]-cy,len=Math.max(.001,Math.hypot(dx,dy));return[p[0]+dx/len*.8,p[1]+dy/len*.8];});
    context.save();path(context,expanded);context.clip();context.transform(ma,mb,mc,md,me,mf);context.drawImage(image,0,0);context.restore();draws++;triangles++;
  }
  function imageQuad(context,image,p,n=6) {
    // Perspective-correct subdivisions preserve the floor's court lines.
    context.save();path(context,p);context.clip();
    const sample=(u,v)=>{
      const weights=[(1-u)*(1-v),u*(1-v),u*v,(1-u)*v];
      let x=0,y=0,z=0;
      for(let k=0;k<4;k++){const contribution=weights[k]*p[k][2];x+=p[k][0]*contribution;y+=p[k][1]*contribution;z+=contribution;}
      return [x/z,y/z];
    };
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=x/n,v=y/n,U=(x+1)/n,V=(y+1)/n;
      const A=sample(u,v),B=sample(U,v),C=sample(U,V),D=sample(u,V);
      const a=[u*image.width,v*image.height],b=[U*image.width,v*image.height],c=[U*image.width,V*image.height],d=[u*image.width,V*image.height];
      imageTriangle(context,image,[a,b,c],[A,B,C]);imageTriangle(context,image,[a,c,d],[A,C,D]);
    }
    context.restore();
  }
  function paintFaces(context,list) {
    list.sort((a,b)=>b.depth-a.depth);
    for(const f of list){
      context.globalAlpha=f.alpha;
      if(f.image){imageQuad(context,f.image,f.points,f.image===floorImage?10:5);continue;}
      path(context,f.points);context.fillStyle=f.fill;context.fill();draws++;triangles+=Math.max(1,f.points.length-2);
      if(f.edge){context.strokeStyle='rgba(9,21,26,.09)';context.lineWidth=.65;context.stroke();}
    }
    context.globalAlpha=1;
  }
  function buildBackground(sim) {
    backgroundBuilds++;
    if(background){background.width=1;background.height=1;}
    overscanX=width/height<.85?width*.35:0;overscanY=width/height<.85?height*.25:0;
    const bg=document.createElement('canvas');bg.width=Math.round((width+overscanX*2)*dpr);bg.height=Math.round((height+overscanY*2)*dpr);
    const c=bg.getContext('2d');c.scale(dpr,dpr);c.translate(overscanX,overscanY);
    const gradient=c.createLinearGradient(0,0,0,height);gradient.addColorStop(0,round===2?'#111b25':'#27323a');gradient.addColorStop(.65,'#1b2a30');gradient.addColorStop(1,'#0d171e');c.fillStyle=gradient;c.fillRect(-overscanX,-overscanY,width+overscanX*2,height+overscanY*2);
    const list=[],seatFaces=[];
    for(let i=-4;i<=4;i++){
      const x=i*4.2;
      block(list,x,5.3,-17.25,1.05,11.8,1.25,COLORS.stone);
      block(list,x+.25,5.2,-16.6,.13,10.9,.08,COLORS.ink);
      if(i<4)block(list,x+2.1,6.1,-18.1,3.15,13.1,.65,COLORS.stoneDark);
    }
    for(const sign of [-1,1]){
      for(let i=0;i<5;i++){
        const z=-12.5+i*4.5;
        block(list,sign*16.9,5.3,z,1.35,11.8,.85,COLORS.stone);
        block(list,sign*17.75,5.4,z,.6,12,3.9,COLORS.stoneDark);
        block(list,sign*16.18,5.4,z,.08,10.2,.17,COLORS.ink);
      }
      block(list,sign*14.75,5.8,-17.7,.22,9.2,.1,0xf1d0a1,0,0,0,{unlit:true});
      for(const z of [-7.6,1.35])block(list,sign*16.5,6.2,z,.11,8.2,.22,0xdec8a9,0,0,0,{unlit:true});
      block(list,sign*10.7,7.1,-16.5,1.65,6.5,.055,COLORS.redDark);
      block(list,sign*10.7,9.8,-16.43,1.15,.09,.03,COLORS.ivory);
      block(list,sign*10.7,4.5,-16.43,1.15,.09,.03,COLORS.ivory);
    }
    for(let i=0;i<4;i++)block(list,0,11.9+i*.09,-17+i*1.25,34.9,.2,.26,COLORS.steel);
    block(list,0,6.65,-16.6,13.9,8.5,.38,COLORS.ink);
    face(list,[[-6.425,10.6,-16.36],[6.425,10.6,-16.36],[6.425,3.1,-16.36],[-6.425,3.1,-16.36]],COLORS.ivory,{image:posterImage,edge:false});
    const seatRows=settings.quality==='low'?3:5;
    for(let row=0;row<seatRows;row++){
      const z=-9.1-row*1.2,y=row*.48;
      block(list,0,y-.38,z,26.5,.72,1.22,COLORS.stoneDark);
      for(let col=-11;col<=11;col++){
        if(Math.abs(col)<2)continue;const x=col*1.06;
        block(seatFaces,x,y+.19,z+.12,.73,.13,.61,COLORS.redDark);
        block(seatFaces,x,y+.52,z-.15,.73,.66,.11,COLORS.redDark,-.1);
      }
    }
    for(const sign of [-1,1])for(let row=0;row<(settings.quality==='low'?2:3);row++){
      const x=sign*(10.9+row*1.2),y=row*.48;
      block(list,x,y-.39,-.1,1.22,.72,14.4,COLORS.stoneDark);
      for(let col=-5;col<=5;col++){
        const z=col*1.14-.4;block(seatFaces,x-sign*.1,y+.19,z,.61,.13,.73,COLORS.redDark);
        block(seatFaces,x+sign*.19,y+.52,z,.11,.66,.73,COLORS.redDark,0,0,sign*.1);
      }
    }
    block(list,0,-.34,0,18.9,.55,15.9,COLORS.ink);
    block(list,0,-.025,-7.42,17.7,.12,.43,0xc6baa2);block(list,0,-.025,7.42,17.7,.12,.43,0xc6baa2);
    block(list,-8.86,-.025,0,.43,.12,14.4,0xc6baa2);block(list,8.86,-.025,0,.43,.12,14.4,0xc6baa2);
    block(list,0,-.29,7.96,17.8,.025,.025,0xf3cfa2,0,0,0,{unlit:true});
    face(list,[[-8.1,.035,-6.6],[8.1,.035,-6.6],[8.1,.035,6.6],[-8.1,.035,6.6]],COLORS.floor,{image:floorImage,edge:false});
    const before=draws;paintFaces(c,list);paintFaces(c,seatFaces);staticDraws=draws-before;
    // Broad floor sheen, bounded by its real perspective outline.
    c.save();path(c,[[-8.1,.04,-6.6],[8.1,.04,-6.6],[8.1,.04,6.6],[-8.1,.04,6.6]].map(project));c.clip();
    const sheen=c.createRadialGradient(width*.34,height*.48,0,width*.34,height*.48,width*.3);sheen.addColorStop(0,'rgba(241,222,181,.055)');sheen.addColorStop(1,'rgba(241,222,181,0)');c.fillStyle=sheen;c.fillRect(0,0,width,height);c.restore();
    const vignette=c.createRadialGradient(width*.5,height*.48,height*.2,width*.5,height*.48,Math.max(width,height)*.75);vignette.addColorStop(0,'rgba(4,12,18,0)');vignette.addColorStop(1,'rgba(4,12,18,.5)');c.fillStyle=vignette;c.fillRect(-overscanX,-overscanY,width+overscanX*2,height+overscanY*2);
    background=bg;
  }

  function athlete(list,actor,isRival,sim,dt) {
    const name=isRival?'rival':'player';const speed=Math.hypot(actor.vx||0,actor.vz||0),walk=clamp(speed/5.5,0,1);
    phases[name]+=dt*(speed*2.9+.2);const phase=phases[name],breath=Math.sin(sim.time*2.5+(isRival?.8:0));
    const body=transform(null,actor.x||0,0,actor.z||0,0,actor.angle||0,0,isRival?1.035:1,isRival?1.035:1,isRival?1.035:1);
    let hipY=1.18+Math.abs(Math.sin(phase))*.055*walk+breath*.009*(1-walk),hipYaw=Math.sin(phase)*.075*walk;
    let sx=.05+walk*.1,sy=Math.sin(phase)*-.11*walk,sz=0,headX=-.04,headY=-sy*.6,headZ=0;
    const arms=[-1,1].map(side=>({side,x:-.65+Math.sin(phase+(side<0?Math.PI:0))*.3*walk,z:side*-.12,elbow:-1.25+walk*.25}));
    const legs=[-1,1].map(side=>{const step=Math.sin(phase+(side>0?Math.PI:0));return{side,x:step*.62*walk+(side<0?.14:-.17)*(1-walk),knee:Math.max(0,-step)*.85*walk+.11,position:side*.195};});
    if(isRival){
      const p=1-clamp((actor.timer||0)/Math.max(.001,actor.duration||1),0,1);
      if(actor.state==='prepare'||actor.state==='commit'){
        const weight=actor.state==='commit'?1:smooth(p);hipY-=.12*weight;hipYaw=-.18*weight;sy=-.4*weight;sx=.16;
        legs[0].x=.32;legs[1].x=-.35;legs[0].knee=.23;legs[1].knee=.35;legs[0].position=-.24;legs[1].position=.27;
        arms[1].x=-.2+.4*weight;arms[1].elbow=-1.8;arms[0].x=-.85;arms[0].elbow=-1.28;
        if(actor.learned&&actor.state==='commit'){
          const side=actor.prediction==='LEFT'?-1:actor.prediction==='RIGHT'?1:0,confidence=clamp(actor.confidence||0,0,1);
          sz=-side*.17*confidence;headY=side*.17;sx+=actor.prediction==='AWAY'?.13:actor.prediction==='THROUGH'?-.07:.04;
          arms[0].x-=.12;legs[side<0?0:1].knee+=.15*confidence;
        }
      }else if(actor.state==='strike'){
        hipY-=.17;hipYaw=.18;sx=.33;sy=.6;arms[1].x=-1.53;arms[1].elbow=-.07;arms[1].z=.1;arms[0].x=-.5;arms[0].elbow=-1.7;
        legs[0].x=-.68;legs[0].knee=.62;legs[1].x=.6;legs[1].knee=.22;
      }else if(actor.state==='recover'||actor.state==='stunned'){
        const amount=actor.broken||actor.state==='stunned'?1:.4;hipY-=.22*amount;sx=.38*amount;sz=.26*amount;sy=.28;headZ=-.15*amount;
        arms[1].x=-1.15;arms[1].z=-.4*amount;arms[1].elbow=-.25;arms[0].x=-.35;arms[0].z=.7*amount;arms[0].elbow=-.8;legs[0].x=-.28;legs[0].knee=.45;
      }
    }else{
      if(actor.dashTimer>0){const p=1-actor.dashTimer/.2;hipY-=.22;sx=.48;legs[0].x=.9-p*.6;legs[1].x=-.7;legs[0].knee=.4;legs[1].knee=.9;arms[0].x=.3;arms[1].x=.6;arms[0].elbow=-.8;arms[1].elbow=-.65;}
      if(actor.attackTimer>0){const p=clamp(1-actor.attackTimer/.28,0,1),extension=p<.3?smooth(p/.3):1-smooth((p-.3)/.7);sy=-.2+extension*.85;sx+=extension*.13;arms[1].x=-.1-extension*1.5;arms[1].elbow=-1.7+extension*1.65;arms[1].z=.12;hipYaw=extension*.15;}
    }
    if(actor.hp<=0||actor.state==='down'){hipY=.66;sx=.58;sz=.23;headX=.3;legs[0].x=-.95;legs[0].knee=1.3;legs[1].x=.5;legs[1].knee=1.4;arms[0].x=-.3;arms[0].elbow=-.2;arms[1].x=-.3;arms[1].elbow=-.4;}
    const hit=clamp((actor.hitTimer||0)/.25,0,1);sx-=Math.sin(hit*Math.PI)*.25;sz-=Math.sin(hit*Math.PI)*.13;
    const primary=hit>.65?0xffe3bc:isRival?COLORS.red:COLORS.ivory,accent=isRival?0x472e28:COLORS.red,joint=0x17272d,skin=isRival?0x9e775d:0xc6a280;
    const hips=transform(body,0,hipY,0,0,hipYaw),spine=transform(hips,0,.18,0,sx,sy,sz);
    primitive(list,SPHERE,transform(hips,0,0,0,0,0,0,.33,.23,.245),joint);
    primitive(list,BOX,transform(hips,0,.015,.1,0,0,0,.56,.24,.25),primary);
    primitive(list,TORSO,transform(spine,0,.33,0),primary);
    primitive(list,BOX,transform(spine,0,.3,.244,0,0,0,.025,.52,.018),joint);
    primitive(list,BOX,transform(spine,-.22,.47,.231,0,0,0,.12,.19,.025),isRival?COLORS.ivory:accent);
    primitive(list,BOX,transform(spine,0,-.005,.188,0,0,0,.42,.055,.025),joint);
    primitive(list,CYLINDER,transform(spine,0,.75,0,0,0,0,.1,.16,.1),skin);
    const head=transform(spine,0,.965,.005,headX,headY,headZ);
    primitive(list,SPHERE,transform(head,0,0,.005,0,0,0,.19,.255,.19),skin);
    primitive(list,SPHERE,transform(head,0,.12,-.016,0,0,0,.195,.145,.188),0x252c29);
    primitive(list,BOX,transform(head,0,-.09,.131,0,0,0,.22,.13,.1),skin);
    primitive(list,BOX,transform(head,0,.025,.183,0,0,0,.24,.033,.027),0x252c29);
    primitive(list,BOX,transform(head,0,-.023,.2,0,0,0,.045,.092,.065),skin);
    primitive(list,BOX,transform(head,0,.12,.164,0,0,0,.31,.048,.027),isRival?COLORS.ivory:accent);
    for(const arm of arms){
      const upper=transform(spine,arm.side*.435,.57,.006,arm.x,0,arm.z),elbow=transform(upper,0,-.44,0,arm.elbow,arm.side*-.12);
      primitive(list,SPHERE,transform(upper,arm.side*.02,-.03,0,0,0,0,.17,.19,.18),arm.side<0&&isRival?COLORS.ivory:primary);
      primitive(list,TAPER,transform(upper,0,-.245,0,0,0,0,.13,.4,.135),primary);
      primitive(list,SPHERE,transform(elbow,0,0,0,0,0,0,.115,.115,.12),joint);
      primitive(list,TAPER,transform(elbow,0,-.18,0,0,0,0,.13,.33,.145),arm.side<0&&isRival?COLORS.ivory:primary);
      primitive(list,CYLINDER,transform(elbow,0,-.355,0,0,0,0,.13,.07,.13),joint);
      primitive(list,SPHERE,transform(elbow,0,-.445,.035,0,0,0,.145,.155,.175),isRival?primary:accent);
      primitive(list,SPHERE,transform(elbow,-arm.side*.1,-.425,.096,0,0,0,.07,.09,.09),joint);
    }
    for(const leg of legs){
      const thigh=transform(hips,leg.position,-.12,-.015,leg.x,0,leg.side*-.06),knee=transform(thigh,0,-.49,0,leg.knee),foot=transform(knee,0,-.455,.04,-leg.knee*.28,leg.side*-.09);
      primitive(list,TAPER,transform(thigh,0,-.245,0,0,0,0,.17,.45,.19),primary);
      primitive(list,SPHERE,transform(knee,0,0,0,0,0,0,.14,.14,.15),joint);
      primitive(list,BOX,transform(knee,0,.015,.12,0,0,0,.19,.16,.07),isRival?COLORS.ivory:accent);
      primitive(list,TAPER,transform(knee,0,-.22,-.014,0,0,0,.12,.4,.14),primary);
      primitive(list,BOX,transform(foot,0,-.03,.065,0,0,0,.25,.1,.44),joint);
      primitive(list,SPHERE,transform(foot,0,.045,.1,0,0,0,.137,.115,.235),isRival?accent:primary);
      primitive(list,BOX,transform(foot,0,.075,.25,0,0,0,.19,.055,.055),isRival?COLORS.ivory:accent);
    }
  }
  function groundShape(context,worldPoints,fill,stroke=null,lineWidth=1){path(context,worldPoints.map(project));if(fill){context.fillStyle=fill;context.fill();draws++;}if(stroke){context.strokeStyle=stroke;context.lineWidth=lineWidth;context.stroke();draws++;}}
  function shadow(actor){
    const pts=[];for(let i=0;i<28;i++){const a=TAU*i/28;pts.push([actor.x+.17+Math.cos(a)*.63,.043,actor.z-.18+Math.sin(a)*.48]);}
    ctx.save();ctx.shadowColor='rgba(0,8,12,.35)';ctx.shadowBlur=8;groundShape(ctx,pts,'rgba(0,9,15,.28)');ctx.restore();
    const tail=[];for(let i=0;i<20;i++){const a=TAU*i/20;tail.push([actor.x+.5+Math.cos(a)*.45,.044,actor.z-.8+Math.sin(a)*.8]);}
    groundShape(ctx,tail,'rgba(0,9,15,.12)');
  }
  function threat(sim){
    const r=sim.rival,p=1-clamp((r.timer||0)/Math.max(.001,r.duration||1),0,1);
    if(!['playing','paused'].includes(sim.mode)||!(['commit','strike'].includes(r.state)||(r.state==='prepare'&&p>.68)))return;
    const x1=Number.isFinite(r.originX)?r.originX:r.x,z1=Number.isFinite(r.originZ)?r.originZ:r.z,x2=Number.isFinite(r.targetX)?r.targetX:sim.player.x,z2=Number.isFinite(r.targetZ)?r.targetZ:sim.player.z;
    let dx=x2-x1,dz=z2-z1;const len=Math.max(.01,Math.hypot(dx,dz));dx/=len;dz/=len;
    const radius=1.03,px=-dz*radius,pz=dx*radius,a=r.state==='strike'?.48:r.state==='commit'?.23:.09,pts=[];
    for(let i=0;i<=12;i++){const angle=-Math.PI/2+Math.PI*i/12;pts.push([x2+(dx*Math.cos(angle)-dz*Math.sin(angle))*radius,.06,z2+(dz*Math.cos(angle)+dx*Math.sin(angle))*radius]);}
    for(let i=0;i<=12;i++){const angle=Math.PI/2+Math.PI*i/12;pts.push([x1+(dx*Math.cos(angle)-dz*Math.sin(angle))*radius,.06,z1+(dz*Math.cos(angle)+dx*Math.sin(angle))*radius]);}
    groundShape(ctx,pts,r.learned?`rgba(244,135,95,${a})`:`rgba(244,235,215,${a})`,`rgba(255,242,215,${a+.35})`,1.2);
    for(let d=.15;d<len;d+=.48){const x=x1+dx*d,z=z1+dz*d;ctx.beginPath();const A=project([x+px,.068,z+pz]),B=project([x-px+dx*.23,.068,z-pz+dz*.23]);ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.strokeStyle=`rgba(255,240,216,${a+.12})`;ctx.lineWidth=1.6;ctx.stroke();draws++;}
    if(r.learned){
      const local=(x,z)=>[x2+dz*x+dx*z,.075,z2-dx*x+dz*z];
      for(const side of [-1,1]){
        const ox=side*.21,oz=side*.08;const points=[[-.12,-.24],[.12,-.24],[.15,.13],[.08,.3],[-.08,.3],[-.16,.15]].map(([x,z])=>local(x+ox,z+oz));
        groundShape(ctx,points,'rgba(255,246,222,.8)');
      }
      ctx.strokeStyle='rgba(255,245,217,.9)';ctx.lineWidth=1.5;
      for(const x of [-.64,.64])for(const z of [-.7,.7]){const A=project(local(x-Math.sign(x)*.14,z)),B=project(local(x,z)),C=project(local(x,z-Math.sign(z)*.16));ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.lineTo(C[0],C[1]);ctx.stroke();draws++;}
    }
  }
  function emit(x,z,count,color,power=1,kind=0){
    if(settings.reducedMotion)count=Math.ceil(count*.35);
    for(let i=0;i<count;i++){
      const p=particles[cursor];cursor=(cursor+1)%particles.length;const a=random()*TAU,speed=(1+random()*3.4)*power;
      p.duration=.2+random()*(kind?.22:.42);p.life=p.duration;p.x=x+(random()-.5)*.22;p.y=kind?.07:.7+random()*.75;p.z=z+(random()-.5)*.22;p.vx=Math.cos(a)*speed;p.vz=Math.sin(a)*speed;p.vy=kind?.3+random():1.5+random()*3;p.size=.025+random()*.035;p.spin=random()*TAU;p.kind=kind;p.color=color;
    }
  }
  function handleEvents(events=[]){for(const e of events){eventsSeen++;const x=Number.isFinite(e.x)?e.x:0,z=Number.isFinite(e.z)?e.z:0;
    if(e.type==='dash')emit(x,z,13,e.actor==='rival'?0xe88a65:COLORS.ivory,.65,1);
    else if(e.type==='hit'){emit(x,z,25,COLORS.ivory,1.1);shake=Math.max(shake,.12);}
    else if(e.type==='hurt'){emit(x,z,20,0xec8361,.95);shake=Math.max(shake,.17);}
    else if(e.type==='block')emit(x,z,9,COLORS.steel,.7);
    else if(e.type==='readBroken'){emit(x,z,36,0xf9cd8b,1.4);shake=Math.max(shake,.16);}
    else if(e.type==='step')emit(x,z,2,0x91958d,.2,1);
    else if(e.type==='boutWin'||e.type==='matchWin')emit(x,z,36,COLORS.ivory,1.6);
  }}
  function updateParticles(dt){activeParticles=0;for(const p of particles){if(p.life<=0)continue;p.life-=dt;if(p.life<=0)continue;activeParticles++;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=11*dt;if(p.y<.06){p.y=.06;p.vy=Math.abs(p.vy)*.2;p.vx*=.9;p.vz*=.9;}
    const pos=project([p.x,p.y,p.z]),size=p.size*focal/pos[2]*Math.sqrt(p.life/p.duration);ctx.save();ctx.translate(pos[0],pos[1]);ctx.rotate(p.spin+p.life*3);ctx.globalAlpha=p.life/p.duration;ctx.fillStyle=colour(p.color);ctx.fillRect(-size*1.5,-size*.35,size*3,size*.7);ctx.restore();draws++;
  }}
  function motionTrail(actor,name,dt){
    const points=trails[name];for(const p of points)p.life-=dt;while(points.length&&points[0].life<=0)points.shift();
    if(actor.dashTimer>0&&dt>0)points.push({x:actor.x,z:actor.z,life:.16});if(points.length>10)points.shift();
    if(points.length<2||settings.reducedMotion)return;
    for(let i=1;i<points.length;i++){
      const A=project([points[i-1].x,.4,points[i-1].z]),B=project([points[i].x,.4,points[i].z]);ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.strokeStyle=name==='player'?`rgba(244,233,206,${points[i].life*1.7})`:`rgba(233,112,77,${points[i].life*1.7})`;ctx.lineWidth=3;ctx.lineCap='round';ctx.stroke();draws++;
    }
  }
  function render(sim,dt=1/60){
    if(disposed||!sim?.player||!sim?.rival)return;frames++;draws=0;triangles=0;dt=clamp(Number.isFinite(dt)?dt:0,0,.05);const adt=sim.mode==='paused'?0:dt;renderTime+=adt;
    if(round!==(sim.round||0)){round=sim.round||0;posterImage=makePoster(round);bgKey='';}
    configureProjection(sim.mode);const key=`${width}/${height}/${dpr}/${sim.mode==='title'}/${round}/${settings.quality}`;
    if(key!==bgKey){buildBackground(sim);bgKey=key;}
    const framing=computePortraitFraming(sim,project,width,height,dt,portraitFrame);
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=1;ctx.fillStyle='#101b22';ctx.fillRect(0,0,width,height);
    ctx.setTransform(dpr*framing.zoom,0,0,dpr*framing.zoom,dpr*framing.x,dpr*framing.y);
    ctx.drawImage(background,-overscanX,-overscanY,width+overscanX*2,height+overscanY*2);draws++;
    ctx.save();shake=Math.max(0,shake-adt*.85);if(!settings.reducedMotion&&sim.mode!=='paused'){const amount=Math.min(.16,Math.max(shake,sim.shake||0))*6;ctx.translate(Math.sin(renderTime*73)*amount,Math.cos(renderTime*89)*amount*.55);}
    shadow(sim.player);shadow(sim.rival);threat(sim);motionTrail(sim.player,'player',adt);motionTrail(sim.rival,'rival',adt);
    const list=[];athlete(list,sim.player,false,sim,adt);athlete(list,sim.rival,true,sim,adt);paintFaces(ctx,list);updateParticles(adt);ctx.restore();ctx.globalAlpha=1;
  }
  function resize(w,h){width=Math.max(1,w);height=Math.max(1,h);dpr=Math.min(window.devicePixelRatio||1,settings.quality==='low'?1:settings.quality==='balanced'?1.25:1.5);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);bgKey='';portraitFrame.active=false;}
  function setSettings(next={}){settings={...settings,...next};resize(width,height);}
  function stats(){return {renderer:'Canvas2D compatibility',fallbackReason:settings.fallbackReason||'Compatibility rendering selected',drawCalls:draws,triangles,staticBackgroundDrawCalls:staticDraws,backgroundBuilds,geometries:5,textures:3,activeParticles,particleCapacity:particles.length,events:eventsSeen,pixelRatio:dpr,width,height,quality:settings.quality,shadows:'projected contact shadows',frames,portraitZoom:portraitFrame.zoom,portraitFitBounds:portraitFrame.bounds||null,artistGeometry:'original procedural, CPU projected'};}
  function dispose(){disposed=true;if(background){background.width=1;background.height=1;}background=null;for(const p of particles)p.life=0;trails.player.length=trails.rival.length=0;}
  resize(canvas.clientWidth||window.innerWidth,canvas.clientHeight||window.innerHeight);
  return {render,handleEvents,resize,setSettings,stats,dispose};
}
