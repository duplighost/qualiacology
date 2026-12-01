/** A complete software-drawn depth renderer. The exact simulation also drives WebGL. */
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
function rng(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}

export function createRenderer(canvas,options={}){
  let ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('This browser could not create a drawing surface.');
  let width=1200,height=800,dpr=1,scale=17,camera={x:0,y:0},time=0,title=false,quality=options.quality;
  let reduced=!!options.reducedMotion,frame=0,disposed=false;
  const random=rng(931357),dust=Array.from({length:230},()=>({x:random()*120-60,y:random()*120-60,z:random()*14-5,r:random()*.06+.015,s:random()+.3}));
  const vegetation=Array.from({length:72},(_,i)=>{
    const a=random()*TAU,r=30+random()*22;return {x:Math.cos(a)*r,y:Math.sin(a)*r,s:1+random()*2.8,seed:i+12,h:3+random()*7};
  });
  const scenerySprites=new Map(),reefSprites=new Map(),rasterSnapshots=new Set(),pendingSnapshots=new Set();
  // Static scenery is painted once and then sampled as an immutable bitmap.
  // Reusing a mutable canvas can replay its entire retained paint list on each
  // draw in software implementations. Browsers can snapshot without PNG work.
  function freezeRaster(surface){
    const record={source:surface,ready:false};rasterSnapshots.add(record);
    let job;
    try{
      if(typeof globalThis.createImageBitmap==='function')job=globalThis.createImageBitmap(surface);
      else if(typeof globalThis.Image==='function')job=new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=surface.toDataURL('image/png');});
    }catch{/* Keep the already-painted canvas if a browser cannot snapshot it. */}
    if(job){
      const pending=Promise.resolve(job).then(bitmap=>{if(disposed){bitmap.close?.();return;}record.source=bitmap;record.ready=true;}).catch(()=>{}).finally(()=>pendingSnapshots.delete(pending));
      pendingSnapshots.add(pending);
    }
    return record;
  }
  const floor=document.createElement('canvas');floor.width=floor.height=1800;
  const fc=floor.getContext('2d'),N=1800,F=N/116;
  function bakeFloor(){
    let g=fc.createRadialGradient(N*.43,N*.35,0,N*.52,N*.52,N*.65);g.addColorStop(0,'#387982');g.addColorStop(.3,'#285f6d');g.addColorStop(.65,'#123c4c');g.addColorStop(1,'#061e2d');fc.fillStyle=g;fc.fillRect(0,0,N,N);
    const rr=rng(387);
    for(let k=0;k<25;k++){
      const r=(26+k*1.22+Math.sin(k*2.4)*.45)*F;fc.beginPath();
      for(let i=0;i<=200;i++){const a=i/200*TAU,ir=r+(Math.sin(a*5+1+k*.045)*1.8+Math.sin(a*11-.7)*.8+Math.sin(a*23+2+k*.13)*.33)*F;const x=N*.5+Math.cos(a)*ir,y=N*.5+Math.sin(a)*ir;if(i===0)fc.moveTo(x,y);else fc.lineTo(x,y);}
      fc.closePath();fc.strokeStyle=`rgba(${k%5===0?'151,191,175':'42,91,102'},${.045+(25-k)*.002})`;fc.lineWidth=F*(k%7===0?.26:.09);fc.stroke();
    }
    for(let i=0;i<35000;i++){
      const x=rr()*N,y=rr()*N,dist=Math.hypot(x-N/2,y-N/2)/F;
      if(dist>53)continue;
      const br=rr();fc.fillStyle=br>.7?'rgba(195,217,188,.12)':'rgba(3,26,37,.15)';fc.fillRect(x,y,.4+rr()*2.5,.4+rr()*1.3);
    }
    // Long, directional mineral scratches and rippled silt are surface detail, not navigation marks.
    for(let i=0;i<3200;i++){
      const x=(rr()*74-37)*F+N/2,y=(rr()*74-37)*F+N/2;
      const a=rr()*TAU,l=(.1+rr()*.65)*F;
      fc.beginPath();fc.moveTo(x,y);fc.quadraticCurveTo(x+l*.4,y-l*.2,x+Math.cos(a)*l,y+Math.sin(a)*l*.5);fc.strokeStyle=`rgba(157,195,180,${.03+rr()*.06})`;fc.lineWidth=.4;fc.stroke();
    }
    for(let i=0;i<120;i++){
      const a=rr()*TAU,r=28+rr()*22,x=N/2+Math.cos(a)*r*F,y=N/2+Math.sin(a)*r*F,rad=(.4+rr()*2)*F;
      const q=fc.createLinearGradient(x-rad,y-rad,x+rad,y+rad);q.addColorStop(0,'#648c85');q.addColorStop(.38,'#3a676d');q.addColorStop(1,'#173f4e');fc.fillStyle=q;fc.beginPath();const sides=7+Math.floor(rr()*4),tilt=rr()*TAU;for(let j=0;j<sides;j++){const th=tilt+j/sides*TAU,radial=rad*(.76+rr()*.24),xx=x+Math.cos(th)*radial,yy=y+Math.sin(th)*radial*.66;if(j)fc.lineTo(xx,yy);else fc.moveTo(xx,yy);}fc.closePath();fc.fill();fc.strokeStyle='#aac3aa18';fc.lineWidth=.6;fc.stroke();
    }
  }
  bakeFloor();
  const floorRaster=freezeRaster(floor);
  function project(x,y,z=0){return {x:width*.5+(x-camera.x)*scale,y:height*.48+(y-camera.y)*scale*.72-z*scale*.83,visible:true};}
  function screenToWorld(x,y){return {x:(x-width*.5)/scale+camera.x,y:(y-height*.48)/(scale*.72)+camera.y};}
  function path3(points,fill,stroke,line=1,close=true){
    if(!points.length)return;ctx.beginPath();for(let i=0;i<points.length;i++){const p=project(...points[i]);if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}if(close)ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke();}
  }
  function line3(points,color,line=1){path3(points,null,color,line,false);}
  function ellipse3(x,y,z,rx,ry,fill,angle=0){const p=project(x,y,z);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.scale(1,.72);ctx.beginPath();ctx.ellipse(0,0,rx*scale,ry*scale,0,0,TAU);ctx.fillStyle=fill;ctx.fill();ctx.restore();}
  function shadow(x,y,r,alpha=.22){const p=project(x,y,-5.2);ctx.save();ctx.translate(p.x+scale*.6,p.y+scale*.3);ctx.scale(1,.58);const g=ctx.createRadialGradient(0,0,0,0,0,r*scale);g.addColorStop(0,`rgba(0,16,25,${alpha})`);g.addColorStop(1,'rgba(0,16,25,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r*scale,0,TAU);ctx.fill();ctx.restore();}
  function tissueGradient(x,y,r,bright,dark){const p=project(x,y,0);const g=ctx.createLinearGradient(p.x-r*scale*.7,p.y-r*scale,p.x+r*scale,p.y+r*scale);g.addColorStop(0,bright);g.addColorStop(.4,dark);g.addColorStop(1,'#132f3c');return g;}
  function local(body,forward,side,z=0){const ca=Math.cos(body.angle),sa=Math.sin(body.angle);return [body.x+ca*forward-sa*side,body.y+sa*forward+ca*side,z];}
  function limb(body,points,fill,stroke){path3(points.map(p=>local(body,...p)),fill,stroke,.65);}

  function drawReef(reef){
    const r=reef.radius,h=reef.height||4.8,seed=reef.x*7+reef.y*13;
    const variant=reef.id==='reef-west'?0:reef.id==='reef-east'?1:2;
    shadow(reef.x,reef.y,r*1.6,.45);
    const sides=32;
    const crown=(a)=>1.15+h*.15+(variant===0?.9*Math.sin(a*2+.6)+.3*Math.sin(a*5):variant===1?1.1*Math.cos(a-.7)+.35*Math.sin(a*3):.45*Math.sin(a*3+2));
    const topScale=(a)=>variant===0?.54+.13*Math.sin(a*2):variant===1?.66+.07*Math.cos(a):.67+.04*Math.sin(a*5);
    for(let i=0;i<sides;i++){
      const a=i/sides*TAU,b=(i+1)/sides*TAU;
      const rr=r*(1.18+.13*Math.sin(i*2.7+seed));
      const shade=Math.floor(35+51*(.5+.5*Math.cos(a+2.2)));
      path3([[reef.x+Math.cos(a)*rr,reef.y+Math.sin(a)*rr,-5.2],[reef.x+Math.cos(b)*r*1.22,reef.y+Math.sin(b)*r*1.22,-5.2],[reef.x+Math.cos(b)*r,reef.y+Math.sin(b)*r,0],[reef.x+Math.cos(a)*r,reef.y+Math.sin(a)*r,0]],`rgb(${shade},${shade+35},${shade+39})`,'#b3c8b414',.45);
      path3([[reef.x+Math.cos(a)*r,reef.y+Math.sin(a)*r,0],[reef.x+Math.cos(b)*r,reef.y+Math.sin(b)*r,0],[reef.x+Math.cos(b)*r*topScale(b),reef.y+Math.sin(b)*r*topScale(b),crown(b)],[reef.x+Math.cos(a)*r*topScale(a),reef.y+Math.sin(a)*r*topScale(a),crown(a)]],`rgb(${shade+3},${shade+38},${shade+40})`,'#b3c8b414',.45);
      for(let j=0;j<2;j++){const ar=a+(b-a)*(j+.5)/2;line3([[reef.x+Math.cos(ar)*r*1.2,reef.y+Math.sin(ar)*r*1.2,-4.8],[reef.x+Math.cos(ar)*r,reef.y+Math.sin(ar)*r,0],[reef.x+Math.cos(ar)*r*topScale(ar),reef.y+Math.sin(ar)*r*topScale(ar),crown(ar)]],'rgba(173,197,171,.14)',.65);}
    }
    const rim=[];for(let i=0;i<48;i++){const a=i/48*TAU;rim.push([reef.x+Math.cos(a)*r*topScale(a),reef.y+Math.sin(a)*r*topScale(a),crown(a)]);}
    path3(rim,variant===1?'#7b9b89':'#71958c','#bed5b876',1);
    const inner=rim.map(p=>[reef.x+(p[0]-reef.x)*.62,reef.y+(p[1]-reef.y)*.62,p[2]-.45]);path3(inner,'#244b58','#12384688',1);
    // Small attached, ribbed vermilion growths distinguish each collision pillar.
    for(let k=0;k<5;k++){
      const a=k*2.399+seed,x=reef.x+Math.cos(a)*r*.76,y=reef.y+Math.sin(a)*r*.76,z=.4+crown(a)*.45;
      fan(x,y,z,.55+.2*Math.sin(seed+k),a,time*.5+k,true);
    }
  }
  function fan(x,y,z,size,a,t,small=false){
    const dir={x,y,angle:a},n=small?9:17;
    const base=local(dir,0,0,z),pts=[base];
    for(let j=0;j<=n;j++){const th=-1.17+j/n*2.34,r=size*(1+.09*Math.sin(j*3.2));pts.push(local(dir,Math.cos(th)*r*.2,Math.sin(th)*r,z+Math.cos(th)*r*(1.5+.06*Math.sin(t))));}pts.push(base);
    path3(pts,small?'#996253b5':'#8246387a',small?'#db9c7077':'#c3916a35',.7);
    for(let j=0;j<=n;j++){const th=-1.17+j/n*2.34,r=size*(1+.09*Math.sin(j*3.2));line3([base,local(dir,Math.cos(th)*r*.12,Math.sin(th)*r*.5,z+Math.cos(th)*r*.85),local(dir,Math.cos(th)*r*.2,Math.sin(th)*r,z+Math.cos(th)*r*1.5)],small?'#edbf8e55':'#c4a16a35',small?.6:.8);}
  }
  function vegetationPiece(v){
    const branchRandom=rng(v.seed),trunk=[v.x,v.y,-5],len=v.h;
    for(let i=0;i<8;i++){
      const a=branchRandom()*TAU,r=v.s*(.3+branchRandom()*.6),z=-4+branchRandom()*len*.6;
      const end=[v.x+Math.cos(a)*r,v.y+Math.sin(a)*r,z+len*.3];
      line3([trunk,[v.x+Math.cos(a)*r*.4,v.y+Math.sin(a)*r*.4,z],end],'#375866',v.s*scale*.035);
      fan(end[0],end[1],end[2],v.s*.45,a,time*.25+v.seed);
    }
  }
  function drawMantle(p,small=false){
    const open=clamp(p.open??.3,0,1),r=p.radius??(.78+2.62*open),n=36;
    const cameraFront=Math.sin(p.angle)>.05;
    const center=local(p,0,0,0);
    const rim=(a,amount=1)=>{
      const rr=r*amount*(.982+.018*Math.cos(a*18));
      const curl=(1-open)*.11+.04*(1-amount);
      return local(p,-curl*amount+Math.sin(a*3+time*4)*.025*open,Math.cos(a)*rr,Math.sin(a)*rr);
    };
    // Paint whole pleats back to front, with shallow folds inside physical thickness.
    const strips=Array.from({length:n},(_,i)=>({i,z:Math.sin((i+.5)/n*TAU)})).sort((a,b)=>b.z-a.z);
    for(const {i} of strips){
      const a=i/n*TAU,b=(i+1)/n*TAU,c=(a+b)/2;
      const lum=.5+.5*Math.sin(c+1.0),front=cameraFront;
      const red=front?Math.round(155+lum*74):Math.round(91+lum*43),green=front?Math.round(55+lum*77):Math.round(44+lum*29),blue=front?Math.round(48+lum*53):Math.round(67+lum*31);
      path3([center,rim(a,.42),rim(a),rim(b),rim(b,.42)],`rgba(${red},${green},${blue},${small?.94:.96})`);
      if(i%2===0)line3([center,rim(a,.4),rim(a,.72),rim(a)],front?'#f5c49b66':'#c291a466',Math.max(.5,scale*.038));
      if(!small){
        for(let j=1;j<=3;j++){const u=.32+j*.17;line3([rim(a,u),rim(b,u+.09)],front?'#562c3b48':'#231d3648',.55);}
        const dot=rim(c,.81),q=project(...dot);ctx.fillStyle=front?'#4b263b77':'#cc927a44';ctx.beginPath();ctx.ellipse(q.x,q.y,Math.max(.5,scale*.045),Math.max(.7,scale*.085),p.angle,0,TAU);ctx.fill();
      }
    }
    const rimPts=[];for(let j=0;j<=n;j++)rimPts.push(rim(j/n*TAU));line3(rimPts,cameraFront?'#efd8adbd':'#ba9eafb0',Math.max(.8,scale*.045));
    const band=[];for(let j=0;j<=n;j++)band.push(rim(j/n*TAU,.64));line3(band,cameraFront?'#f3ae7a4a':'#9d708744',Math.max(.5,scale*.025));
  }
  function drawPlayer(p,small=false){
    const s=small?.42:1,swim=Math.sin(time*(small?11:8)+(p.index||0))*s;
    const pp=small?{...p,open:.18,radius:.61,angle:p.angle}:p;
    shadow(p.x,p.y,(small?1.3:2.1)+(p.open||0),small?.1:.28);
    const tail=[[-.9*s,0,0],[-3.1*s,.2*swim,-.05],[-4*s,.5*swim,.18],[-3.2*s,.08*swim,.12],[-1*s,.22*s,.1]];
    limb(p,tail,small?'#d2ceae':'#c0b4a5','#f1dabc66');
    for(const side of [-1,1]){
      limb(p,[[-.6*s,side*.18*s,0],[-1.6*s,side*(.9+.18*swim)*s,.16],[-2.7*s,side*.54*s,.08],[-1.5*s,side*.25*s,.05]],small?'#d4b18b98':'#ad727ba6','#e6c6ae88');
    }
    if(!small)drawMantle(pp);
    // Warm ventral keel, separately shaded bands and a rounded nose.
    const bodyGradient=tissueGradient(p.x,p.y,1.2*s,small?'#f4d5a4':'#f6dfc0',small?'#9d9580':'#b5a79c');
    const body=[];for(let i=0;i<=30;i++){const a=i/30*TAU;const f=.3*s+Math.cos(a)*1.3*s,w=Math.sin(a)*(.6+.06*Math.cos(a))*s;body.push(local(p,f,w,.2+.3*Math.sin(a)));}path3(body,bodyGradient,'#eedbc28f',.8);
    for(let j=0;j<4;j++){const f=-.65*s+j*.32*s;line3([local(p,f,-.4*s,.28),local(p,f+.15*s,0,.49),local(p,f,.4*s,.28)],'#65575c69',Math.max(.6,scale*.04));}
    line3([local(p,-1*s,0,.24),local(p,0,0,.5),local(p,.9*s,0,.18)],'#fff0d482',Math.max(.5,scale*.04));
    for(const side of [-1,1]){
      const eye=project(...local(p,.92*s,side*.42*s,.35*s));
      ctx.fillStyle='#031923';ctx.beginPath();ctx.ellipse(eye.x,eye.y,scale*.19*s,scale*.25*s,p.angle,0,TAU);ctx.fill();
      ctx.fillStyle='#fff2dbb0';ctx.beginPath();ctx.arc(eye.x-scale*.05*s,eye.y-scale*.06*s,Math.max(.5,scale*.06*s),0,TAU);ctx.fill();
    }
    if(p.invulnerable>0&&!reduced){const q=project(p.x,p.y);ctx.strokeStyle='#fff1d5aa';ctx.lineWidth=.9;ctx.beginPath();ctx.arc(q.x,q.y,scale*.8,0,TAU);ctx.stroke();}
  }
  function drawEnemy(e,p){
    if(e.resolved)return;
    const boss=e.type==='boss',rusher=e.type==='rusher',s=boss?2.25:rusher?1.45:1.15;
    const charging=e.state==='charge'||e.state==='commit',gather=e.state==='gather',recoil=e.state==='recoil';
    const fwd=charging?1.15:gather?.88:1,bodyLen=rusher?2.9:1.9;
    const phase=time*(rusher?7:4)+e.x;
    shadow(e.x,e.y,s*2.8,boss?.36:.25);
    // Leaf-like thrust vanes, not a triangular spaceship silhouette.
    for(const side of [-1,1])for(let j=0;j<(boss?5:3);j++){
      const k=1-j*.65,span=(rusher?1.15:2.0)*(1-j*.12)*s;
      const curl=(charging?.15:Math.sin(phase+j)*.18)+ (recoil?.6:0);
      limb(e,[[k*s,side*.4*s,0],[(k-.8)*s,side*span,.1+curl],[(k-1.6)*s,side*span*.72,-.1],[(k-1.0)*s,side*.3*s,0]],boss?'#74484aa8':rusher?'#497b7fa0':'#9b6651aa',boss?'#df9a6770':'#d4b18370');
      line3([local(e,k*s,side*.45*s,.1),local(e,(k-.8)*s,side*span*.8,.13+curl),local(e,(k-1.6)*s,side*span*.72,-.1)],'#f0c29250',.8);
    }
    const outline=[];for(let i=0;i<=36;i++){const a=i/36*TAU,x=Math.cos(a)*bodyLen*s*fwd,y=Math.sin(a)*(rusher?.78:1.03)*s*(.82+.18*Math.cos(a));outline.push(local(e,x,y,.25*Math.sin(a)+.1));}
    const g=tissueGradient(e.x,e.y,s*2,boss?'#cbbf9d':rusher?'#cad0ab':'#d2ad7d',boss?'#52606a':rusher?'#233c42':'#796656');path3(outline,g,rusher?'#e0d8acb5':'#dfceb281',rusher?1.25:.8);
    // Overlapping dorsal plates imply volume and retain an unfamiliar biological construction.
    for(let j=0;j<9;j++){
      const f=(bodyLen-.24-j*(bodyLen*1.75/9))*s*fwd,rr=(.45+Math.sin((j+1)/10*Math.PI)*.52)*s;
      const arc=[];for(let i=0;i<=12;i++){const a=-Math.PI/2+i/12*Math.PI;arc.push(local(e,f-Math.cos(a)*.33*s,Math.sin(a)*rr,.32+Math.cos(a)*.28*s));}
      line3(arc,j%2?'#e1cfaa70':'#142831c4',Math.max(.7,scale*(rusher?.1:.065)));
    }
    limb(e,[[-bodyLen*s,0,.1],[-(bodyLen+2)*s,Math.sin(phase)*.4*s,.1],[-(bodyLen+1.2)*s,-.3*s,0],[-bodyLen*s,-.2*s,.1]],'#577b7baf','#d2c49a55');
    for(const side of [-1,1]){
      const eyePos=local(e,(rusher?2.3:1.2)*s,side*(rusher?.48:.8)*s,.25*s);
      const q=project(...eyePos),rad=(rusher?.12:.27)*s*scale;
      ctx.fillStyle=gather||charging?'#f5b788':'#c6b68f';ctx.beginPath();ctx.ellipse(q.x,q.y,rad*1.2,rad*.85,e.angle,0,TAU);ctx.fill();
      ctx.fillStyle='#082b36';ctx.beginPath();ctx.ellipse(q.x,q.y,rad*.45,rad*.8,e.angle,0,TAU);ctx.fill();
      ctx.fillStyle='#fff0c9aa';ctx.beginPath();ctx.arc(q.x-rad*.25,q.y-rad*.3,Math.max(.6,rad*.16),0,TAU);ctx.fill();
    }
    // A contracting arc at the head tells the player when intent becomes commitment.
    if(e.tell>0||gather){
      const q=project(...local(e,(bodyLen+.55)*s,0,.2)),a=e.angle,rr=(.7+(1-(e.tell||0))*.65)*s*scale;
      ctx.save();ctx.translate(q.x,q.y);ctx.rotate(Math.atan2(Math.sin(a)*.72,Math.cos(a)));ctx.strokeStyle=charging?'#ffe7be':'#f2a783cc';ctx.lineWidth=charging?2:1.4;ctx.beginPath();ctx.arc(0,0,rr,-.8,.8);ctx.stroke();ctx.restore();
    }
    if(boss){for(const ma of e.memoryAngles||[]){const a=typeof ma==='number'?ma:ma.angle;if(!Number.isFinite(a))continue;const points=[];for(let j=0;j<=12;j++){const t=a-.5+j/12;points.push([e.x+Math.cos(t)*5.7,e.y+Math.sin(t)*5.7,.4]);}line3(points,'#e7926d98',3);}}
    if(recoil){const q=project(e.x,e.y);ctx.strokeStyle='#f4d9ab77';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(q.x,q.y,scale*s*3.2,scale*s*1.9,0,0,TAU);ctx.stroke();}
  }
  function drawWakes(s){
    for(const w of s.wakes){
      const life=clamp(1-w.age/w.life,0,1),ca=Math.cos(w.angle),sa=Math.sin(w.angle),length=w.length||10,wide=w.width||3;
      for(let k=-2;k<=2;k++){
        const pts=[];for(let j=0;j<=18;j++){const f=j/18,side=k*wide*.24*(.25+f)+Math.sin(f*7-w.age*3+k)*.1;pts.push([w.x+ca*f*length-sa*side,w.y+sa*f*length+ca*side,-.08]);}
        line3(pts,`rgba(177,221,213,${life*(k===0?.3:.16)})`,k===0?1.2:.6);
      }
    }
  }
  function eventEffects(s){
    for(const e of s.events){
      const age=s.time-e.time;if(age<0||age>1.3)continue;
      if(e.type==='feint'||e.type==='impact'||e.type==='fold'){
        const p=project(e.x,e.y,0),r=(age*8+(e.type==='fold'?.4:1.5))*scale,a=(1-age/1.3)*.35;
        ctx.strokeStyle=e.type==='impact'?`rgba(227,189,151,${a})`:`rgba(213,239,221,${a})`;ctx.lineWidth=e.type==='fold'?.7:1.4;ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.66,0,0,TAU);ctx.stroke();
        if(e.type!=='fold'){for(let k=0;k<12;k++){const angle=k*2.399+e.id,x=p.x+Math.cos(angle)*r,y=p.y+Math.sin(angle)*r*.66;ctx.fillStyle=`rgba(242,220,184,${a*.6})`;ctx.fillRect(x,y,1.2,1.2);}}
      }
    }
  }
  function farAnimal(x,y,z,s,a){
    const p={x,y,angle:a};ctx.globalAlpha=.1;
    const points=[];for(let j=0;j<=28;j++){const t=j/28*TAU;points.push(local(p,Math.cos(t)*s*2,Math.sin(t)*s*(.5+.5*Math.abs(Math.cos(t))),z));}
    path3(points,'#061624');for(const side of [-1,1])limb(p,[[s*.4,side*s*.3,z],[-s*.4,side*s*2.6,z],[-s*1.3,side*s,z],[-s,0,z]],'#061624');ctx.globalAlpha=1;
  }
  function drawClippedImage(image,x,y,w,h){
    const left=Math.max(0,x),top=Math.max(0,y),right=Math.min(width,x+w),bottom=Math.min(height,y+h);
    if(right<=left||bottom<=top)return;
    const sx=(left-x)/w*image.width,sy=(top-y)/h*image.height,sw=(right-left)/w*image.width,sh=(bottom-top)/h*image.height;
    ctx.drawImage(image,sx,sy,sw,sh,left,top,right-left,bottom-top);
  }
  function drawBackground(s){
    const bg=ctx.createLinearGradient(0,0,width*.4,height);bg.addColorStop(0,'#527e80');bg.addColorStop(.35,'#164657');bg.addColorStop(1,'#061d2f');ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
    const center=project(0,0,-5.5);drawClippedImage(floorRaster.source,center.x-58*scale,center.y-58*scale*.72,116*scale,116*scale*.72);
    farAnimal(16+Math.sin(time*.02)*15,-32,-12,7,.18+Math.sin(time*.04)*.1);
    // Slowly refracting pools of light make the scene breathe without hiding collision edges.
    ctx.save();ctx.globalCompositeOperation='screen';
    for(let i=0;i<7;i++){
      const x=width*(.08+i*.16)+Math.sin(time*.08+i)*30;
      const g=ctx.createLinearGradient(x,0,x+height*.4,height);g.addColorStop(0,'rgba(183,214,177,.055)');g.addColorStop(.5,'rgba(117,182,169,.022)');g.addColorStop(1,'rgba(93,168,168,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x-80,0);ctx.lineTo(x+25,0);ctx.lineTo(x+height*.6+150,height);ctx.lineTo(x+height*.6-80,height);ctx.fill();
    }
    ctx.restore();
    drawSceneryLayer(false);
  }
  function drawDust(foreground){
    const max=quality==='low'?80:dust.length;
    for(let i=0;i<max;i++){const d=dust[i];if((d.z>3)!==foreground)continue;const x=((d.x+time*.12*d.s+60)%120)-60,y=((d.y+time*.08+60)%120)-60,p=project(x,y,d.z);
      if(p.x<0||p.x>width||p.y<0||p.y>height)continue;
      ctx.fillStyle=foreground?'rgba(209,224,198,.22)':'rgba(190,218,207,.16)';ctx.beginPath();ctx.ellipse(p.x,p.y,Math.max(.4,d.r*scale),Math.max(.3,d.r*scale*.55),-.7,0,TAU);ctx.fill();
    }
  }
  function bakeSprite(draw,object,size,units){
    const saved={ctx,width,height,scale,camera,time};
    const surface=document.createElement('canvas');surface.width=surface.height=size;
    ctx=surface.getContext('2d');width=height=size;scale=units;camera={x:object.x,y:object.y};time=0;
    ctx.lineCap='round';ctx.lineJoin='round';draw(object);
    ({ctx,width,height,scale,camera,time}=saved);
    return {surface,size,units,raster:freezeRaster(surface)};
  }
  function drawSprite(sprite,object,sway=0){
    const p=project(object.x,object.y),size=sprite.size*scale/sprite.units;
    if(p.x+size*.5<0||p.x-size*.5>width||p.y+size*.52<0||p.y-size*.48>height)return;
    const source=sprite.raster?.source||sprite.surface;
    if(!sway){drawClippedImage(source,p.x-size*.5,p.y-size*.48,size,size);return;}
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(sway);ctx.drawImage(source,-size*.5,-size*.48,size,size);ctx.restore();
  }
  function drawSceneryLayer(front){
    let sprite=scenerySprites.get(front);
    if(!sprite){
      const origin={x:0,y:0},units=quality==='low'?12:18;
      sprite=bakeSprite(()=>{const max=quality==='low'?40:vegetation.length;for(let i=0;i<max;i++)if((vegetation[i].y>=8)===front)vegetationPiece(vegetation[i]);},origin,units*128,units);
      scenerySprites.set(front,sprite);
    }
    drawSprite(sprite,{x:0,y:0});
  }
  function drawCachedReef(r){
    let sprite=reefSprites.get(r.id);
    if(!sprite){sprite=bakeSprite(drawReef,r,512,28);reefSprites.set(r.id,sprite);}
    drawSprite(sprite,r);
  }
  return {
    resize(w,h,pixelRatio=1){width=w;height=h;dpr=Math.min(pixelRatio,quality==='low'?1:quality==='high'?1.6:1.25);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);canvas.style.width=`${w}px`;canvas.style.height=`${h}px`;ctx.setTransform(dpr,0,0,dpr,0,0);},
    project,screenToWorld,
    render(s,dt){
      time=s.time;title=s.presentation==='title';frame++;
      const portrait=width<height*.85;
      scale=(portrait?height/60:Math.min(width/72,height/45))*(title?(portrait?1.2:1.7):1);
      const desiredX=title?(portrait?s.player.x:s.player.x-width*.23/scale):s.player.x*(portrait?.72:.28),desiredY=title?(portrait?s.player.y+height*.28/(scale*.72):2):s.player.y*(portrait?.68:.24);
      const smooth=dt?1-Math.exp(-dt*(reduced?6:3.5)):0;camera.x=lerp(camera.x,desiredX,smooth);camera.y=lerp(camera.y,desiredY,smooth);
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=true;ctx.lineCap='round';ctx.lineJoin='round';drawBackground(s);drawDust(false);
      const sortable=s.reefs.map(r=>({y:r.y,type:'reef',v:r}));
      for(const e of s.enemies)if(!e.resolved)sortable.push({y:e.y,type:'enemy',v:e});
      for(const c of s.companions)sortable.push({y:c.y,type:'small',v:c});
      sortable.push({y:s.player.y,type:'player',v:s.player});sortable.sort((a,b)=>a.y-b.y);
      drawWakes(s);
      for(const ob of sortable){if(ob.type==='reef')drawCachedReef(ob.v);else if(ob.type==='enemy')drawEnemy(ob.v,s.player);else drawPlayer(ob.v,ob.type==='small');}
      eventEffects(s);
      drawSceneryLayer(true);
      drawDust(true);
      // The frame edge is optical water attenuation, not a vignette hiding an empty world.
      const shade=ctx.createRadialGradient(width*.5,height*.43,height*.2,width*.5,height*.5,Math.max(width,height)*.66);shade.addColorStop(0,'rgba(0,13,24,0)');shade.addColorStop(1,'rgba(0,13,24,.42)');ctx.fillStyle=shade;ctx.fillRect(0,0,width,height);
    },
    setReducedMotion(value){reduced=!!value;},
    prepareCaches(){return Promise.all([...pendingSnapshots]);},
    getDiagnostics(){return {renderer:'Canvas2D',frames:frame,dpr,visualWidth:Math.round(width/scale),visualHeight:Math.round(height/(scale*.72)),staticBitmaps:[...rasterSnapshots].filter(r=>r.ready).length,pendingBitmaps:pendingSnapshots.size};},
    dispose(){disposed=true;for(const raster of rasterSnapshots)raster.source.close?.();rasterSnapshots.clear();floor.width=1;floor.height=1;for(const cache of [scenerySprites,reefSprites]){for(const sprite of cache.values()){sprite.surface.width=1;sprite.surface.height=1;}cache.clear();}}
  };
}
