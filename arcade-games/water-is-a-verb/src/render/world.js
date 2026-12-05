(function attachWorld(root){
  const WIAV=root.WIAV||={};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function hexToRgb(value){
    if(value&&typeof value==='object')return{r:Number(value.r)||0,g:Number(value.g)||0,b:Number(value.b)||0};
    const text=String(value||'').trim();
    const rgb=text.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
    if(rgb)return{r:Number(rgb[1]),g:Number(rgb[2]),b:Number(rgb[3])};
    const h=text.replace('#','');const expanded=h.length===3?h.split('').map(c=>c+c).join(''):h;const n=parseInt(expanded,16);
    if(!Number.isFinite(n))return{r:0,g:0,b:0};
    return{r:(n>>16)&255,g:(n>>8)&255,b:n&255};
  }
  function mixColor(a,b,t,alpha=1){t=clamp(t,0,1);const A=typeof a==='string'?hexToRgb(a):a,B=typeof b==='string'?hexToRgb(b):b;return`rgba(${Math.round(A.r+(B.r-A.r)*t)},${Math.round(A.g+(B.g-A.g)*t)},${Math.round(A.b+(B.b-A.b)*t)},${alpha})`;}
  function shadeColor(hex,mult,alpha=1){const c=hexToRgb(hex);return`rgba(${clamp(Math.round(c.r*mult),0,255)},${clamp(Math.round(c.g*mult),0,255)},${clamp(Math.round(c.b*mult),0,255)},${alpha})`;}
  function buildWorld(stage,terrain,quality='high'){
    const cols=quality==='low'?30:44,rows=quality==='low'?28:38;
    const minX=-96,maxX=96,minZ=-72,maxZ=104;
    const vertices=[];
    for(let rz=0;rz<=rows;rz++){
      const z=minZ+(maxZ-minZ)*(rz/rows);
      for(let cx=0;cx<=cols;cx++){
        const x=minX+(maxX-minX)*(cx/cols); const y=WIAV.sampleTerrainHeight(terrain,x,z);
        vertices.push({x,y,z});
      }
    }
    const quads=[];
    for(let rz=0;rz<rows;rz++)for(let cx=0;cx<cols;cx++){
      const i=rz*(cols+1)+cx,a=vertices[i],b=vertices[i+1],c=vertices[i+cols+2],d=vertices[i+cols+1];
      const avg=(a.y+b.y+c.y+d.y)/4; const dx=((b.y-a.y)+(c.y-d.y))*.5; const dz=((d.y-a.y)+(c.y-b.y))*.5;
      const shade=clamp(.98-dx*.032+dz*.042,.66,1.28); quads.push({a,b,c,d,avg,shade});
    }
    const decor=[]; const count=quality==='low'?120:320;
    for(let i=0;i<count;i++){
      const rx=WIAV.hash2(i,stage.seed,stage.seed),rz=WIAV.hash2(i+71,stage.seed+3,stage.seed);
      const x=minX+rx*(maxX-minX),z=minZ+rz*(maxZ-minZ),y=WIAV.sampleTerrainHeight(terrain,x,z);
      decor.push({x,y,z,size:.5+WIAV.hash2(i+9,stage.seed)*1.8,kind:(i+stage.seed)%4,lean:(WIAV.hash2(i+19,stage.seed)-.5)*.8});
    }
    const roots=[];
    for(let i=0;i<(quality==='low'?5:10);i++){
      const x=-75+WIAV.hash2(i,stage.seed+40)*150,z=-45+WIAV.hash2(i+20,stage.seed+50)*130;
      const length=10+WIAV.hash2(i+90,stage.seed)*22,angle=WIAV.hash2(i+80,stage.seed)*Math.PI*2;
      const points=[];
      for(let j=0;j<=10;j++){const t=j/10,px=x+Math.cos(angle)*length*(t-.5),pz=z+Math.sin(angle)*length*(t-.5),base=WIAV.sampleTerrainHeight(terrain,px,pz);points.push({x:px,z:pz,y:base+Math.sin(t*Math.PI)*(1.25+length*.038)});}
      roots.push({points,width:1+WIAV.hash2(i+120,stage.seed)*1.3});
    }
    return{stage,terrain,vertices,quads,decor,roots,cols,rows,minX,maxX,minZ,maxZ};
  }
  function drawTerrain(ctx,world,camera,width,height){
    const project=(p)=>WIAV.projectPoint(camera,p,width,height); const visible=[];
    for(const q of world.quads){const pa=project(q.a),pb=project(q.b),pc=project(q.c),pd=project(q.d);if(!pa||!pb||!pc||!pd)continue;const depth=(pa.depth+pb.depth+pc.depth+pd.depth)/4;if(depth>180)continue;visible.push({q,pa,pb,pc,pd,depth});}
    visible.sort((u,v)=>v.depth-u.depth);
    const pal=world.stage.palette;
    ctx.save();
    for(const v of visible){
      const fog=clamp((v.depth-30)/118,0,.82);
      const hNorm=clamp((v.q.avg+10)/25,0,1);
      const lit=shadeColor(pal.ground,v.q.shade);
      const base=mixColor(lit,pal.far,hNorm*.48);
      const alpha=clamp(.53-fog*.36+(1-v.q.shade)*.06,.16,.58);
      ctx.fillStyle=mixColor(base,pal.fog,fog,alpha);
      ctx.beginPath();ctx.moveTo(v.pa.x,v.pa.y);ctx.lineTo(v.pb.x,v.pb.y);ctx.lineTo(v.pc.x,v.pc.y);ctx.lineTo(v.pd.x,v.pd.y);ctx.closePath();ctx.fill();
      if(v.depth<62){ctx.strokeStyle=shadeColor(pal.far,.72,clamp(.045*(1-v.depth/68),0,.035));ctx.lineWidth=.35;ctx.stroke();}
    }
    ctx.restore();
    const rootDraw=[];
    for(const root of world.roots){const pts=root.points.map(project).filter(Boolean);if(pts.length<3)continue;rootDraw.push({pts,depth:pts.reduce((a,p)=>a+p.depth,0)/pts.length,width:root.width});}
    rootDraw.sort((a,b)=>b.depth-a.depth);
    for(const r of rootDraw){ctx.beginPath();ctx.moveTo(r.pts[0].x,r.pts[0].y);for(let i=1;i<r.pts.length;i++)ctx.lineTo(r.pts[i].x,r.pts[i].y);ctx.strokeStyle=shadeColor(pal.ground,.48,.46);ctx.lineWidth=clamp(r.pts[0].scale*r.width*.13,1,18);ctx.lineCap='round';ctx.stroke();ctx.strokeStyle=shadeColor(pal.far,1.14,.2);ctx.lineWidth=Math.max(1,ctx.lineWidth*.22);ctx.stroke();}
    const decorations=[];
    for(const d of world.decor){const p=project({x:d.x,y:d.y,z:d.z});if(p&&p.depth<95)decorations.push({d,p});}
    decorations.sort((a,b)=>b.p.depth-a.p.depth);
    for(const {d,p} of decorations){const s=clamp(p.scale*d.size*.07,.5,22);if(s<.8)continue;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(d.lean);ctx.strokeStyle=mixColor(pal.ground,pal.accent,.25+(d.kind*.12),clamp(1-p.depth/110,.15,.7));ctx.fillStyle=mixColor(pal.far,pal.accent,.2,.42);ctx.lineWidth=Math.max(.5,s*.12);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-s*1.8);ctx.stroke();for(let k=0;k<3;k++){const yy=-s*(.5+k*.38),span=s*(.72-k*.12);ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(-span,yy-s*.25);ctx.lineTo(-s*.08,yy+s*.08);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(span,yy-s*.25);ctx.lineTo(s*.08,yy+s*.08);ctx.closePath();ctx.fill();}ctx.restore();}
  }
  WIAV.hexToRgb=hexToRgb;WIAV.mixColor=mixColor;WIAV.shadeColor=shadeColor;WIAV.buildWorld=buildWorld;WIAV.drawTerrain=drawTerrain;
})(globalThis);
