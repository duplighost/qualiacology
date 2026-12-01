import {heightAt} from './terrain.js';

// Camera heights match actual architecture. Platform-sized collision circles
// (carousel, Ferris wheel) are deliberately not treated as tall solid buildings.
const heights = {
  column:8.6, storefront:6.4, facade:10, pedestal:1.3,
  carousel:1.05, 'ferris-base':2, 'tree-planter':.7,
  lamp:5.8, bench:1.7, boundary:1.57
};

/**
 * Pull a follow camera in front of opaque ground architecture. Pure operation:
 * returns a fresh xyz and does not mutate the actor, desired point, or colliders.
 * The anchor should be an unobstructed point near the rider's upper torso.
 * Constrain after smoothing, too, so an interpolation cannot cut through a wall.
 */
export function constrainCamera(anchor, desired, colliders, clearance=.28) {
  const dx=desired.x-anchor.x,dy=desired.y-anchor.y,dz=desired.z-anchor.z;
  const length=Math.hypot(dx,dy,dz),a=dx*dx+dz*dz;
  if(!Number.isFinite(length)||length<.0001||a<.000001)return {...desired};
  let tSafe=1;
  for(const c of colliders){
    const top=heightAt(c.x,c.z)+(heights[c.kind]??5)+clearance;
    const bottom=heightAt(c.x,c.z)-clearance;
    if(Math.min(anchor.y,desired.y)>top||Math.max(anchor.y,desired.y)<bottom)continue;
    const radius=c.radius+clearance,ox=anchor.x-c.x,oz=anchor.z-c.z;
    // Cheap conservative segment bounding box before the quadratic.
    if(c.x+radius<Math.min(anchor.x,desired.x)||c.x-radius>Math.max(anchor.x,desired.x)||c.z+radius<Math.min(anchor.z,desired.z)||c.z-radius>Math.max(anchor.z,desired.z))continue;
    const b=2*(ox*dx+oz*dz),cc=ox*ox+oz*oz-radius*radius;
    const disc=b*b-4*a*cc;if(disc<0)continue;
    const root=Math.sqrt(disc);let enter=(-b-root)/(2*a),leave=(-b+root)/(2*a);
    if(leave<0||enter>tSafe)continue;
    if(Math.abs(dy)>.000001){
      const y0=(bottom-anchor.y)/dy,y1=(top-anchor.y)/dy;
      enter=Math.max(enter,Math.min(y0,y1));leave=Math.min(leave,Math.max(y0,y1));
    }
    if(leave<Math.max(0,enter))continue;
    // A broad circle may include the anchor even when the human stands outside
    // irregular geometry. It cannot provide a valid camera interval to shorten.
    if(enter<.001)continue;
    tSafe=Math.min(tSafe,Math.max(.02,enter-.10/length));
  }
  return {x:anchor.x+dx*tSafe,y:anchor.y+dy*tSafe,z:anchor.z+dz*tSafe};
}
