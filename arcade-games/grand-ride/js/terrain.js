/** Shared continuous park surface. Rendering and riding sample the same functions. */
export const bounds = Object.freeze({ minX: -90, maxX: 90, minZ: -115, maxZ: 115 });
export const routePoints = [
  {x:0,z:80}, {x:0,z:40}, {x:-22,z:16}, {x:-44,z:-2},
  {x:-48,z:-36}, {x:-28,z:-70}, {x:10,z:-88}, {x:46,z:-66},
  {x:54,z:-28}, {x:38,z:10}, {x:46,z:48}, {x:30,z:80}, {x:0,z:80}
];
const unique = routePoints.slice(0,-1);
const curve = (p0,p1,p2,p3,t) => 0.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t);
const wrap = (i,n) => (i%n+n)%n;
export const routeSamples = [];
for (let i=0; i<unique.length; i++) {
  const p0=unique[wrap(i-1,unique.length)],p1=unique[i],p2=unique[wrap(i+1,unique.length)],p3=unique[wrap(i+2,unique.length)];
  for(let j=0;j<32;j++) {
    const u=j/32;
    routeSamples.push({x:curve(p0.x,p1.x,p2.x,p3.x,u),z:curve(p0.z,p1.z,p2.z,p3.z,u),t:0,yaw:0});
  }
}
routeSamples.push({...routeSamples[0]});
let length = 0;
for(let i=1;i<routeSamples.length;i++) {
  length += Math.hypot(routeSamples[i].x-routeSamples[i-1].x,routeSamples[i].z-routeSamples[i-1].z);
  routeSamples[i].t=length;
}
export const routeLength = length;
for(let i=0;i<routeSamples.length;i++) {
  routeSamples[i].t /= length;
  const a=routeSamples[i===0?routeSamples.length-2:i-1];
  const b=routeSamples[i===routeSamples.length-1?1:i+1];
  routeSamples[i].yaw=Math.atan2(-(b.x-a.x),-(b.z-a.z));
}

/** Raised-cosine kickers: length/width are full footprint, yaw follows board convention. */
export const ramps = [
  {x:0,z:52,yaw:0,length:24,width:20,height:1.65,name:'Gallery swell'},
  {x:1,z:-84,yaw:-Math.PI/2,length:34,width:23,height:2.8,name:'Sunrise crest'},
  {x:43,z:47,yaw:Math.PI,length:28,width:22,height:2.15,name:'Home stretch'}
];
function rampHeight(r,x,z) {
  const dx=x-r.x,dz=z-r.z;
  const forward=-dx*Math.sin(r.yaw)-dz*Math.cos(r.yaw);
  const side=dx*Math.cos(r.yaw)-dz*Math.sin(r.yaw);
  if(Math.abs(forward)>=r.length/2||Math.abs(side)>=r.width/2) return 0;
  // Flat-ish central riding width, smoothly blended shoulders with no invisible ledges.
  const sideT=Math.max(0,(Math.abs(side)-r.width*0.24)/(r.width*0.26));
  const across=0.5+0.5*Math.cos(Math.PI*sideT);
  return r.height*(0.5+0.5*Math.cos(2*Math.PI*forward/r.length))*across;
}
export function heightAt(x,z) {
  if(!Number.isFinite(x)||!Number.isFinite(z)) return 0;
  let height=0;
  for(const r of ramps) height+=rampHeight(r,x,z);
  return height;
}
export function sampleSurface(x,z) {
  const height=heightAt(x,z), e=0.045;
  const gx=(heightAt(x+e,z)-heightAt(x-e,z))/(2*e);
  const gz=(heightAt(x,z+e)-heightAt(x,z-e))/(2*e);
  const inv=1/Math.hypot(gx,1,gz);
  return {height,nx:-gx*inv,ny:inv,nz:-gz*inv,grip:1};
}
const angleLerp=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
/** Arc-length-normalized smooth route point. t=1 is the finish/start. */
export function routePoint(t) {
  t=Math.max(0,Math.min(1,Number.isFinite(t)?t:0));
  let lo=0,hi=routeSamples.length-1;
  while(hi-lo>1) {const m=(lo+hi)>>1;if(routeSamples[m].t<t)lo=m;else hi=m;}
  const a=routeSamples[lo],b=routeSamples[hi],u=(t-a.t)/(b.t-a.t||1);
  return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,t,yaw:angleLerp(a.yaw,b.yaw,u)};
}
export function nearestRoute(x,z) {
  let best=Infinity,result={distance:0,t:0,x:0,z:80,yaw:0};
  for(let i=1;i<routeSamples.length;i++) {
    const a=routeSamples[i-1],b=routeSamples[i],dx=b.x-a.x,dz=b.z-a.z;
    const u=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
    const px=a.x+u*dx,pz=a.z+u*dz,d2=(x-px)**2+(z-pz)**2;
    if(d2<best) {best=d2;result={distance:Math.sqrt(d2),t:a.t+u*(b.t-a.t),x:px,z:pz,yaw:angleLerp(a.yaw,b.yaw,u)};}
  }
  return result;
}
const gateSeeds = [
  [0,35,'The gallery'],[-46,-18,'Carousel bend'],[-22,-75,'Sunrise crest'],
  [53,-30,'Wheel walk'],[40,30,'The promenade'],[25,82,'Home stretch'],[0,80,'Finish']
];
export const gates=gateSeeds.map(([x,z,name],i)=>{
  const p=nearestRoute(x,z);
  return {...p,name,radius:i===6?10:10,y:heightAt(p.x,p.z)};
});
