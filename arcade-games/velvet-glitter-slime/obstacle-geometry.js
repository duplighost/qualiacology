import * as THREE from './vendor/three.module.js';

// One closed mesh per manufactured object. Connected, equal-height capsule
// solids are unioned in plan before extrusion: their caps never compete for depth.
const EPS = 1e-6, TAU = Math.PI * 2;
const cross = (a,b) => a.x*b.z-a.z*b.x;
const sub = (a,b) => ({x:a.x-b.x,z:a.z-b.z});
const dot = (a,b) => a.x*b.x+a.z*b.z;
const keyPoint = p => Math.round(p.x/EPS)+','+Math.round(p.z/EPS);
const area = p => p.reduce((a,v,i)=>a+cross(v,p[(i+1)%p.length]),0)*.5;

function footprint(p) {
  const points=[], count=p.type==='post'?48:24;
  if(p.type==='post') {
    for(let i=0;i<count;i++){const a=i/count*TAU;points.push({x:p.x+Math.cos(a)*p.r,z:p.z+Math.sin(a)*p.r});}
  } else {
    const a=Math.atan2(p.bz-p.az,p.bx-p.ax),c=Math.cos(a),s=Math.sin(a);
    for(const end of [1,-1]) for(let i=0;i<=count;i++){
      const t=(end===1?-.5:.5)*Math.PI+i/count*Math.PI;
      const x=Math.cos(t)*p.r,z=Math.sin(t)*p.r;
      points.push({x:(end===1?p.bx:p.ax)+c*x-s*z,z:(end===1?p.bz:p.az)+s*x+c*z});
    }
  }
  return points;
}

function relation(point,polygon) {
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const a=polygon[j],b=polygon[i],ab=sub(b,a),ap=sub(point,a),len=dot(ab,ab);
    if(Math.abs(cross(ab,ap))<EPS*Math.sqrt(len)&&dot(ap,ab)>-EPS&&dot(ap,ab)<len+EPS)return 0;
    if((a.z>point.z)!==(b.z>point.z)&&point.x<(b.x-a.x)*(point.z-a.z)/(b.z-a.z)+a.x)inside=!inside;
  }
  return inside?1:-1;
}

function intersections(a,b,c,d) {
  const r=sub(b,a),s=sub(d,c),q=sub(c,a),den=cross(r,s),result=[];
  if(Math.abs(den)>EPS*EPS) {
    const t=cross(q,s)/den,u=cross(q,r)/den;
    if(t>=-EPS&&t<=1+EPS&&u>=-EPS&&u<=1+EPS)result.push(Math.max(0,Math.min(1,t)));
  } else if(Math.abs(cross(q,r))<EPS*Math.hypot(r.x,r.z)) {
    const rr=dot(r,r);
    for(const p of [c,d]){const t=dot(sub(p,a),r)/rr;if(t>=-EPS&&t<=1+EPS)result.push(Math.max(0,Math.min(1,t)));}
  }
  return result;
}

function polygonsMeet(a,b) {
  if(a.some(p=>relation(p,b)>=0)||b.some(p=>relation(p,a)>=0))return true;
  for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)
    if(intersections(a[i],a[(i+1)%a.length],b[j],b[(j+1)%b.length]).length)return true;
  return false;
}

function union(polygons) {
  if(polygons.length===1)return [polygons[0]];
  const segments=[];
  for(let k=0;k<polygons.length;k++){
    const polygon=polygons[k];
    for(let i=0;i<polygon.length;i++){
      const a=polygon[i],b=polygon[(i+1)%polygon.length],cuts=[0,1];
      for(let m=0;m<polygons.length;m++)if(m!==k)for(let j=0;j<polygons[m].length;j++)
        cuts.push(...intersections(a,b,polygons[m][j],polygons[m][(j+1)%polygons[m].length]));
      cuts.sort((x,y)=>x-y);
      const unique=cuts.filter((t,j)=>!j||t-cuts[j-1]>EPS);
      for(let j=0;j<unique.length-1;j++){
        const lo=unique[j],hi=unique[j+1],t=(lo+hi)*.5,mid={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
        let hidden=false;
        for(let m=0;m<polygons.length&&!hidden;m++)if(m!==k){
          const r=relation(mid,polygons[m]);hidden=r>0||(r===0&&m<k);
        }
        if(!hidden)segments.push({a:{x:a.x+(b.x-a.x)*lo,z:a.z+(b.z-a.z)*lo},b:{x:a.x+(b.x-a.x)*hi,z:a.z+(b.z-a.z)*hi}});
      }
    }
  }
  const outgoing=new Map();
  segments.forEach((s,i)=>{const k=keyPoint(s.a);if(!outgoing.has(k))outgoing.set(k,[]);outgoing.get(k).push(i);});
  const used=new Set(),contours=[];
  for(let start=0;start<segments.length;start++){
    if(used.has(start))continue;
    const loop=[],first=keyPoint(segments[start].a);let at=start,closed=false;
    for(let count=0;count<=segments.length;count++){
      if(used.has(at))break;
      const seg=segments[at];used.add(at);loop.push(seg.a);
      const end=keyPoint(seg.b);if(end===first){closed=true;break;}
      const candidates=(outgoing.get(end)||[]).filter(i=>!used.has(i));
      if(!candidates.length)break;
      const direction=sub(seg.b,seg.a);
      candidates.sort((ia,ib)=>{
        const u=sub(segments[ia].b,segments[ia].a),v=sub(segments[ib].b,segments[ib].a);
        return Math.atan2(cross(direction,u),dot(direction,u))-Math.atan2(cross(direction,v),dot(direction,v));
      });
      at=candidates[0];
    }
    if(!closed)throw new Error('Obstacle footprint did not form a closed outline');
    if(loop.length>=3&&Math.abs(area(loop))>EPS)contours.push(loop);
  }
  return contours;
}

const WOOD_SCENES=new Set([6,11,15,16,19,25,26,35]);
const DARK_STONE_SCENES=new Set([1,8,9,20,22,23,29,30,34]);
function appearance(piece,scene) {
  if(piece.material==='gold')return 'gold';
  if(piece.material==='satin')return 'metal';
  if(piece.material==='rail')return 'wood';
  if(piece.material==='glass')return DARK_STONE_SCENES.has(scene)?'glass':'wood';
  if(scene===3||scene===13)return 'ceramic';
  if(WOOD_SCENES.has(scene))return 'wood';
  if([0,12,24].includes(scene)&&piece.type==='post')return 'wood';
  return 'stone';
}

export function obstacleAssemblies(pieces,scene=0) {
  const polygons=pieces.map(footprint),parents=pieces.map((_,i)=>i);
  const find=i=>{while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i];}return i;};
  for(let i=0;i<pieces.length;i++)for(let j=0;j<i;j++){
    const a=pieces[i],b=pieces[j];
    if(a.motion||b.motion||Math.abs((a.bottom??.16)-(b.bottom??.16))>EPS||Math.abs(a.height-b.height)>EPS)continue;
    if(polygonsMeet(polygons[i],polygons[j]))parents[find(i)]=find(j);
  }
  const groups=new Map();
  pieces.forEach((p,i)=>{const k=find(i);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);});
  return [...groups.values()].map(ids=>{
    const members=ids.map(i=>pieces[i]),source=members[0],bottom=source.bottom??.16,height=source.height-bottom;
    const contours=union(ids.map(i=>polygons[i]));
    let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
    for(const contour of contours)for(const p of contour){minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z);}
    const x=(minX+maxX)*.5,z=(minZ+maxZ)*.5;
    const local=contours.map(p=>p.map(v=>({x:v.x-x,z:v.z-z})));
    const family=appearance(source,scene),radius=Math.min(...members.map(p=>p.r));
    const signature=family+'/'+height.toFixed(5)+'/'+radius.toFixed(5)+'/'+local.map(c=>c.map(p=>p.x.toFixed(5)+','+p.z.toFixed(5)).join(';')).join('|');
    return {members,source,bottom,height,x,z,contours:local,family,radius,key:signature};
  });
}

function vertexDirections(contour) {
  return contour.map((p,i)=>{
    const a=sub(p,contour[(i+contour.length-1)%contour.length]),b=sub(contour[(i+1)%contour.length],p);
    const la=Math.hypot(a.x,a.z),lb=Math.hypot(b.x,b.z),na={x:a.z/la,z:-a.x/la},nb={x:b.z/lb,z:-b.x/lb};
    const sum={x:na.x+nb.x,z:na.z+nb.z},l=Math.hypot(sum.x,sum.z),n=l>EPS?{x:sum.x/l,z:sum.z/l}:nb;
    const m=1/Math.max(.36,dot(n,nb));return {x:n.x,z:n.z,m};
  });
}

function profileFor(family,r,h) {
  const type=family==='glass'?'stone':family==='gold'?'metal':family;
  const config={stone:[.18,.14,.14],wood:[.12,.12,.075],ceramic:[.29,.20,.12],metal:[.08,.10,.045]}[type]||[.18,.14,.14];
  const b=Math.min(r*config[0],h*config[1],config[2]),p=[];
  for(let i=0;i<=5;i++){const a=i/5*Math.PI*.5;p.push({y:b*(1-Math.cos(a)),inset:b*(1-Math.sin(a)),nx:Math.sin(a),ny:-Math.cos(a)});}
  if(type==='metal'&&h>.29&&r>.29){
    const groove=Math.min(.023,r*.045),y=Math.max(b+.015,h*.16),span=Math.min(.045,h*.09);
    p.push({y,inset:0,nx:1,ny:0},{y:y+span*.34,inset:groove,nx:.76,ny:.65},{y:y+span*.66,inset:groove,nx:1,ny:0},{y:y+span,inset:0,nx:.76,ny:-.65});
  }
  for(let i=0;i<=5;i++){const a=i/5*Math.PI*.5;p.push({y:h-b+b*Math.sin(a),inset:b*(1-Math.cos(a)),nx:Math.cos(a),ny:Math.sin(a)});}
  return p;
}

export function createObstacleGeometry(assembly) {
  const {contours,height,family,radius}=assembly,profile=profileFor(family,radius,height);
  const pos=[],normal=[],uv=[],indices=[],top=[],bottom=[];
  for(const contour of contours){
    const directions=vertexDirections(contour),count=contour.length,base=pos.length/3;
    let total=0;const distances=[0];
    for(let i=0;i<count;i++){const a=contour[i],b=contour[(i+1)%count];total+=Math.hypot(b.x-a.x,b.z-a.z);distances.push(total);}
    // Duplicate only the UV seam. Positions/normals on either side remain identical.
    for(const ring of profile)for(let i=0;i<=count;i++){
      const j=i%count,p=contour[j],d=directions[j];
      pos.push(p.x-d.x*d.m*ring.inset,ring.y,p.z-d.z*d.m*ring.inset);
      const ny=ring.ny,l=Math.hypot(ring.nx,ny);normal.push(d.x*ring.nx/l,ny/l,d.z*ring.nx/l);
      // Whole texture cycles close cleanly around a puck or frame perimeter.
      uv.push(distances[i]/total*Math.max(1,Math.round(total*.48)),ring.y*.48);
    }
    for(let r=0;r<profile.length-1;r++)for(let i=0;i<count;i++){
      const a=base+r*(count+1)+i,b=a+1,c=a+count+1,d=c+1;
      indices.push(a,c,b,c,d,b);
    }
    const capInset=profile[0].inset;
    const cap=contour.map((p,i)=>({x:p.x-directions[i].x*directions[i].m*capInset,z:p.z-directions[i].z*directions[i].m*capInset}));
    top.push(cap);bottom.push(cap);
  }
  const outers=top.map((c,i)=>({c,i,a:area(c)})).filter(x=>x.a>0),holes=top.map((c,i)=>({c,i,a:area(c)})).filter(x=>x.a<0);
  for(const outer of outers){
    const assigned=holes.filter(h=>relation(h.c[0],outer.c)>=0&&!outers.some(o=>o!==outer&&o.a<outer.a&&relation(h.c[0],o.c)>=0));
    const all=[outer.c,...assigned.map(h=>h.c)],flat=all.flat();
    const faces=THREE.ShapeUtils.triangulateShape(outer.c.map(p=>new THREE.Vector2(p.x,p.z)),assigned.map(h=>h.c.map(p=>new THREE.Vector2(p.x,p.z))));
    for(const [y,ny,flip] of [[0,-1,false],[height,1,true]]){
      const base=pos.length/3;
      for(const p of flat){
        pos.push(p.x,y,p.z);normal.push(0,ny,0);
        // A physical-size mapping keeps large cap faces quiet and legible.
        if(family==='wood')uv.push(p.z*1.2,p.x*.16);else uv.push(p.x*.48,p.z*.48);
      }
      for(const f of faces){if(flip)indices.push(base+f[2],base+f[1],base+f[0]);else indices.push(base+f[0],base+f[1],base+f[2]);}
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  geometry.userData={manufacturedProfile:family,sourcePieces:assembly.members.map(p=>p.id),unioned:assembly.members.length>1};
  return geometry;
}
