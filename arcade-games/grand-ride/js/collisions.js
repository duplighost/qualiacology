import {heightAt} from './terrain.js';
/** Forgiving circle contacts outside the course: remove inward speed, keep the slide. */
export function resolveObstacles(s,colliders){
 let maxImpact=0;const h=s.y-heightAt(s.x,s.z);
 for(const c of colliders){const low=c.kind==='bench'?.65:c.kind==='tree-planter'?.7:c.kind==='pedestal'?1.3:5;if(h>low)continue;
  let dx=s.x-c.x,dz=s.z-c.z;const r=c.radius+.32;const d2=dx*dx+dz*dz;if(d2>=r*r)continue;
  let d=Math.sqrt(d2);if(d<.00001){dx=Math.sin(s.yaw);dz=Math.cos(s.yaw);d=1;}
  const nx=dx/d,nz=dz/d;s.x=c.x+nx*(r+.01);s.z=c.z+nz*(r+.01);const inward=s.vx*nx+s.vz*nz;
  if(inward<0){maxImpact=Math.max(maxImpact,-inward);s.vx-=nx*inward;s.vz-=nz*inward;s.vx*=.94;s.vz*=.94;}
 }
 s.speed=Math.hypot(s.vx,s.vz);if(s.grounded)s.y=heightAt(s.x,s.z);return maxImpact;
}
