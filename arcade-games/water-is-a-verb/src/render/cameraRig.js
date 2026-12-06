(function attachCameraRig(root) {
  const WIAV = root.WIAV ||= {};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const damp=(a,b,lambda,dt)=>a+(b-a)*(1-Math.exp(-lambda*dt));
  const dampAngle=(a,b,lambda,dt)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*(1-Math.exp(-lambda*dt));
  function createCameraRig(){return{x:0,y:8,z:-70,yaw:0,pitch:.31,roll:0,fov:68,focal:700,centerY:.48,shake:0};}
  function updateCameraRig(camera,game,input,dt,width,height){
    const p=game.player; const speed=Math.hypot(p.velocity.x,p.velocity.z);
    const desiredYaw=p.heading+(input?.cameraOffsetX||0);
    camera.yaw=dampAngle(camera.yaw,desiredYaw,5.8,dt);
    camera.pitch=damp(camera.pitch,clamp(.30+(input?.cameraOffsetY||0),.15,.5),4,dt);
    const distance=11.5+Math.min(5,speed*.18); const heightOffset=5.4+Math.min(2.4,speed*.07);
    const fX=Math.sin(camera.yaw),fZ=Math.cos(camera.yaw);
    camera.x=damp(camera.x,p.position.x-fX*distance,7.5,dt);
    camera.z=damp(camera.z,p.position.z-fZ*distance,7.5,dt);
    camera.y=damp(camera.y,p.position.y+heightOffset,8,dt);
    const yawError=Math.atan2(Math.sin(p.heading-camera.yaw),Math.cos(p.heading-camera.yaw));
    camera.roll=damp(camera.roll,clamp(-yawError*.32,-.09,.09),6,dt);
    camera.fov=damp(camera.fov,clamp(67+speed*.62+p.surge*7,67,82),4.5,dt);
    camera.focal=height/(2*Math.tan(camera.fov*Math.PI/360));
    camera.shake=damp(camera.shake,p.landingImpact*.7,12,dt);
  }
  function projectPoint(camera,point,width,height){
    const dx=point.x-camera.x,dy=point.y-camera.y,dz=point.z-camera.z;
    const sy=Math.sin(camera.yaw),cy=Math.cos(camera.yaw);
    const cx=cy*dx-sy*dz; const forward=sy*dx+cy*dz;
    const cp=Math.cos(camera.pitch),sp=Math.sin(camera.pitch);
    const py=cp*dy+sp*forward; const pz=-sp*dy+cp*forward;
    if(pz<.35)return null;
    const scale=camera.focal/pz;
    let x=width*.5+cx*scale; let y=height*camera.centerY-py*scale;
    const roll=camera.roll; if(Math.abs(roll)>.0001){const ox=x-width*.5,oy=y-height*.5;const cr=Math.cos(roll),sr=Math.sin(roll);x=width*.5+ox*cr-oy*sr;y=height*.5+ox*sr+oy*cr;}
    if(camera.shake>.005){x+=Math.sin(performance.now()*.05)*camera.shake*5;y+=Math.cos(performance.now()*.041)*camera.shake*3;}
    return{x,y,depth:pz,scale};
  }
  WIAV.createCameraRig=createCameraRig;WIAV.updateCameraRig=updateCameraRig;WIAV.projectPoint=projectPoint;
})(globalThis);
