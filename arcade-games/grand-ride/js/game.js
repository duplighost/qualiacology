import * as THREE from '../vendor/three.module.js';
import {createRiderState,stepRider} from './physics.js';
import {heightAt,sampleSurface,nearestRoute,routeSamples,gates} from './terrain.js';
import {createWorld} from './world.js';
import {createRider} from './rider.js';
import {createInput} from './input.js';
import {createAudio} from './audio.js';
import {resolveObstacles} from './collisions.js';
import {constrainCamera} from './camera-obstacles.js';

const $=s=>document.querySelector(s),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const fmt=t=>{const cs=Math.max(0,Math.round(t*100));return `${Math.floor(cs/6000)}:${(Math.floor(cs/100)%60).toString().padStart(2,'0')}.${(cs%100).toString().padStart(2,'0')}`;};
const lerpAngle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const coarse=matchMedia('(pointer:coarse)').matches;
let scene,camera,renderer,world,rider,state,shadow,sun,landRing,trail;
let mode='title',rideMode='circuit',started=false,elapsed=0,topSpeed=0,totalAir=0,returns=0,gateIndex=0;
let checkpoint={x:0,z:80,yaw:0},lastFrame=0,time=0,cameraYaw=0,camLook=new THREE.Vector3(),landKick=0;
let toastTimer=0,tipTime=0,mapTimer=0,lastLand=0,lastJump=0,currentQuality='auto',fpsAverage=60,slowSeconds=0;
let heldInput={steer:0,throttle:0,brake:0,jumpHeld:false,jumpReleased:false},checkpointCooldown=0;
let contextLost=false,portraitOrientation=innerWidth<innerHeight;
const saved={};try{Object.assign(saved,JSON.parse(localStorage.getItem('grand-ride-v1')||'{}'));}catch{}
const audio=createAudio();audio.setEnabled(saved.sound!==false);
const input=createInput({onPause:togglePause,onReset:()=>resetCheckpoint(),onGesture:()=>audio.unlock()});
input.setSensitivity(saved.steering||1);$('#steering').value=String(saved.steering||1);
function save(){try{localStorage.setItem('grand-ride-v1',JSON.stringify(saved));}catch{}}
function toast(text,seconds=2){$('#toast').textContent=text;$('#toast').classList.add('show');toastTimer=seconds;}
function vibration(ms){try{navigator.vibrate?.(ms);}catch{}}
function init(){
 scene=new THREE.Scene();scene.background=new THREE.Color('#d8c7ac');scene.fog=new THREE.Fog('#e9d3b6',110,255);
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,coarse?1.65:1.8));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.08;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
 renderer.domElement.setAttribute('aria-label','Third-person skating through Grand Ride amusement park');$('#game').append(renderer.domElement);
 renderer.domElement.addEventListener('webglcontextlost',event=>{
  event.preventDefault();contextLost=true;if(mode==='ride')pause();input.reset();
  $('#error-title').textContent='Restoring the park…';$('#error-copy').textContent='Your run is paused while the browser restores 3D graphics. If this message stays here, use Try again.';$('#error-screen').hidden=false;
 });
 renderer.domElement.addEventListener('webglcontextrestored',()=>{
  contextLost=false;lastFrame=0;$('#error-screen').hidden=true;
  if(mode==='pause')$('#pause-copy').textContent='Graphics restored. Your run is ready to resume.';else toast('Graphics restored.',2);
 });
 camera=new THREE.PerspectiveCamera(innerWidth<innerHeight?66:59,innerWidth/innerHeight,.1,350);
 const skyGeo=new THREE.SphereGeometry(280,24,12);const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,toneMapped:false,uniforms:{top:{value:new THREE.Color('#80b7c8')},bottom:{value:new THREE.Color('#f3d8b5')}},vertexShader:'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',fragmentShader:'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float t=smoothstep(-.05,.7,normalize(vP).y); gl_FragColor=vec4(mix(bottom,top,t),1.0);\n#include <colorspace_fragment>\n}'});scene.add(new THREE.Mesh(skyGeo,skyMat));
 scene.add(new THREE.HemisphereLight('#fff0d3','#78959b',1.65));sun=new THREE.DirectionalLight('#ffdda3',2.25);sun.position.set(-48,75,26);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-38;sun.shadow.camera.right=38;sun.shadow.camera.top=38;sun.shadow.camera.bottom=-38;sun.shadow.camera.near=1;sun.shadow.camera.far=170;sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;scene.add(sun);scene.add(sun.target);
 world=createWorld(scene);rider=createRider();scene.add(rider.group);state=createRiderState();rider.group.position.set(state.x,state.y,state.z);
 shadow=new THREE.Mesh(new THREE.CircleGeometry(1,32),new THREE.MeshBasicMaterial({color:'#17262e',transparent:true,opacity:.18,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));shadow.rotation.x=-Math.PI/2;shadow.scale.set(.55,1,1);scene.add(shadow);
 landRing=new THREE.Mesh(new THREE.RingGeometry(.8,1,36),new THREE.MeshBasicMaterial({color:'#fff1c2',transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));landRing.rotation.x=-Math.PI/2;scene.add(landRing);
 const trailPos=new Float32Array(240*3);trailPos.fill(0);const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(trailPos,3));trail=new THREE.LineSegments(tg,new THREE.LineBasicMaterial({color:'#4e5660',transparent:true,opacity:.15,depthWrite:false}));trail.userData={cursor:0,previous:null};scene.add(trail);
 gates.forEach(()=>{const i=document.createElement('i');$('#gates').append(i);});updateGates();resize();
 $('#loading').hidden=true;$('#title-screen').hidden=false;window.__grandRideReady=true;
 window.__grandRide={snapshot:()=>({mode,rideMode,elapsed,gateIndex,gates:gates.length,returns,state:{x:state.x,y:state.y,z:state.z,yaw:state.yaw,speed:state.speed,grounded:state.grounded,charge:state.charge,jumpId:state.jumpId,landId:state.landId},render:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,fps:fpsAverage,pixelRatio:renderer.getPixelRatio(),shadows:renderer.shadowMap.enabled,quality:currentQuality,contextLost,contextLost},input:{...heldInput},camera:{x:camera.position.x,y:camera.position.y,z:camera.position.z},viewport:{width:innerWidth,height:innerHeight}})};
 requestAnimationFrame(frame);
}
function updateGates(){
 [...$('#gates').children].forEach((e,i)=>{e.className=i<gateIndex?'done':i===gateIndex?'current':'';});
 gates.forEach((g,i)=>{const status=rideMode==='free'?'future':i<gateIndex?'complete':i===gateIndex?'active':'future';if(world?.setGateState)world.setGateState(i,status);else if(world?.gateMeshes?.[i]){const m=world.gateMeshes[i];m.userData.active=status==='active';if(m.userData.material){m.userData.material.color.set(status==='active'?'#ffd478':status==='complete'?'#71aa95':'#e7bf8e');}}});
 $('#next-label').textContent=rideMode==='free'?'THE PARK IS YOURS':(gates[gateIndex]?.name||'CIRCUIT COMPLETE').toUpperCase();
}
function showRideUI(v){for(const s of ['#hud','#ride-info','#map','#touch-controls'])$(s).hidden=!v;}
function begin(which='circuit'){
 rideMode=which;mode='ride';started=false;elapsed=0;topSpeed=0;totalAir=0;returns=0;gateIndex=0;checkpoint={x:0,z:80,yaw:0};state=createRiderState();lastLand=lastJump=0;cameraYaw=0;landKick=0;checkpointCooldown=.6;tipTime=12;
 for(const s of ['#title-screen','#pause-screen','#finish-screen'])$(s).hidden=true;
 $('#mode-label').textContent=which==='circuit'?'PARK CIRCUIT':'FREE RIDE';$('#tip').hidden=false;showRideUI(true);input.setActive(true);audio.unlock();updateGates();snapCamera();
 const a=trail.geometry.attributes.position.array;a.fill(0);trail.geometry.attributes.position.needsUpdate=true;trail.userData.previous=null;
 toast(which==='circuit'?'Follow the golden gates. Your line is up to you.':'No clock to beat. The whole park is yours.',3);
}
function snapCamera(){cameraYaw=state.yaw;const back=innerWidth<innerHeight?7.2:6.3;camera.position.set(state.x+Math.sin(cameraYaw)*back,state.y+3.7,state.z+Math.cos(cameraYaw)*back);camLook.set(state.x-Math.sin(cameraYaw)*4,state.y+1.1,state.z-Math.cos(cameraYaw)*4);camera.lookAt(camLook);}
function resetCheckpoint(){if(mode!=='ride'||checkpointCooldown>0)return;totalAir+=state.totalAirTime;state=createRiderState({...checkpoint,speed:2.5});lastLand=lastJump=0;returns++;input.reset();checkpointCooldown=.6;snapCamera();toast('Back on your line.',1.5);}
function pause(){if(mode!=='ride')return;mode='pause';input.setActive(false);$('#pause-screen').hidden=false;$('#pause-copy').textContent='Your run is waiting right here.';$('#touch-controls').hidden=true;$('#tip').hidden=true;audio.update(state,0,false);}
function resume(){if(mode!=='pause'||contextLost)return;mode='ride';lastFrame=0;$('#pause-screen').hidden=true;$('#touch-controls').hidden=false;input.setActive(true);audio.unlock();}
function togglePause(){if(mode==='ride')pause();else if(mode==='pause')resume();}
function finish(){mode='finish';input.setActive(false);showRideUI(false);$('#tip').hidden=true;$('#finish-screen').hidden=false;$('#finish-time').textContent=fmt(elapsed);$('#finish-air').textContent=(totalAir+state.totalAirTime).toFixed(1)+'s';$('#finish-speed').textContent=Math.round(topSpeed*3.6);$('#finish-resets').textContent=returns;
 const clean=returns===0;// V2 measures the actual finish-plane crossing. Keep the old proximity
 // record in saved.best, but never compare that shorter course against this one.
 const old=saved.bestV2;const record=clean&&(!old||elapsed<old);if(record){saved.bestV2=elapsed;saved.courseVersion=2;save();}
 $('#finish-title').textContent=record&&old?'A better line.':'Nice line.';$('#record-note').textContent=record?(old?`New best. ${(old-elapsed).toFixed(2)}s faster.`:'First clean lap. That’s the time to beat.'):old?`Best clean lap: ${fmt(old)}${clean?'':'. Try it with no returns.'}`:'Try a lap with no returns to set your best.';
 audio.gate(true);vibration([20,35,20]);toastTimer=0;$('#toast').classList.remove('show');
}
function passedGate(g,ax,az,bx,bz){
 // The rider must actually cross the arch, in its forward direction. Sweeping
 // the segment keeps this reliable on a fast frame or a slow phone.
 const fx=-Math.sin(g.yaw),fz=-Math.cos(g.yaw);
 const before=(ax-g.x)*fx+(az-g.z)*fz,after=(bx-g.x)*fx+(bz-g.z)*fz;
 if(before>0||after<0||after-before<1e-8)return false;
 const t=-before/(after-before),x=ax+(bx-ax)*t-g.x,z=az+(bz-az)*t-g.z;
 return Math.abs(x*Math.cos(g.yaw)-z*Math.sin(g.yaw))<=Math.min(8.5,g.radius||8.5);
}
function updateRide(dt){
 checkpointCooldown=Math.max(0,checkpointCooldown-dt);heldInput=input.read();const px=state.x,pz=state.z,jumpCharge=state.charge;stepRider(state,heldInput,dt);state.throttle=heldInput.throttle;
 const bump=resolveObstacles(state,world.colliders||[]);if(bump>5&&checkpointCooldown===0){audio.land(bump*.6);vibration(8);checkpointCooldown=.18;}
 if(!started&&state.speed>.7)started=true;if(started)elapsed+=dt;topSpeed=Math.max(topSpeed,state.speed);
 if(state.resetRequested){checkpointCooldown=0;resetCheckpoint();return;}
 if(state.jumpId!==lastJump){lastJump=state.jumpId;audio.pop(jumpCharge);vibration(8);}
 if(state.landId!==lastLand){lastLand=state.landId;landKick=Math.min(.23,state.landImpact*.014);audio.land(state.landImpact);if(state.landImpact>5)vibration(12);landRing.position.set(state.x,heightAt(state.x,state.z)+.035,state.z);landRing.material.opacity=.42;landRing.scale.setScalar(.6);
 if(state.lastAirTime>.65){toast(`${state.lastAirTime.toFixed(1)}s of air · keep it rolling`,1.6);}}
 if(rideMode==='circuit'&&gates[gateIndex]&&passedGate(gates[gateIndex],px,pz,state.x,state.z)){
 const g=gates[gateIndex];checkpoint={x:g.x-Math.sin(g.yaw)*3,z:g.z-Math.cos(g.yaw)*3,yaw:g.yaw};gateIndex++;audio.gate();vibration(10);updateGates();if(gateIndex===gates.length){finish();return;}toast(`${g.name} · ${gateIndex} / ${gates.length}`,1.5);
 }
 if(tipTime>0){tipTime-=dt;$('#tip').hidden=tipTime<=0||state.distance>36;}
 // Sparse wheel-contact trails while scrubbing a fast turn or braking.
 if(state.grounded&&state.speed>7&&(Math.abs(heldInput.steer)>.65||heldInput.brake>.15)){
 const t=trail.userData,p=t.previous;if(p&&Math.hypot(state.x-p.x,state.z-p.z)<3){const a=trail.geometry.attributes.position.array;const j=(t.cursor++%120)*6;a[j]=p.x;a[j+1]=p.y+.026;a[j+2]=p.z;a[j+3]=state.x;a[j+4]=state.y+.026;a[j+5]=state.z;trail.geometry.attributes.position.needsUpdate=true;}t.previous={x:state.x,y:state.y,z:state.z};
 }else trail.userData.previous=null;
}
function updateCamera(dt){
 if(mode==='title'){
 const portrait=innerWidth<innerHeight;const sway=Math.sin(time*.13)*.7;
 camera.position.set(portrait?6+sway:-10+sway,portrait?4:5.4,portrait?87:89);camLook.set(portrait?0:1.5,portrait?-1.1:1.6,portrait?80:74);camera.lookAt(camLook);return;
 }
 const factor=1-Math.exp(-5.5*dt);cameraYaw=lerpAngle(cameraYaw,state.yaw,factor);const moving=clamp(state.speed/24,0,1);const back=(innerWidth<innerHeight?7.3:6.6)+moving*1.2;
 const floor=heightAt(state.x,state.z);const baseY=state.y*.7+floor*.3;const dest=new THREE.Vector3(state.x+Math.sin(cameraYaw)*back,baseY+3.5+moving*.5-landKick,state.z+Math.cos(cameraYaw)*back);
 dest.y=Math.max(dest.y,heightAt(dest.x,dest.z)+2.4);
 const anchor={x:state.x,y:state.y+1.4,z:state.z};const safe=constrainCamera(anchor,dest,world.colliders||[]);dest.set(safe.x,safe.y,safe.z);camera.position.lerp(dest,1-Math.exp(-10*dt));
 const clipped=constrainCamera(anchor,camera.position,world.colliders||[]);camera.position.set(clipped.x,clipped.y,clipped.z);
 const look=new THREE.Vector3(state.x-Math.sin(cameraYaw)*(3.2+moving*2),state.y+1.2,state.z-Math.cos(cameraYaw)*(3.2+moving*2));camLook.lerp(look,1-Math.exp(-11*dt));camera.lookAt(camLook);camera.fov+=( (innerWidth<innerHeight?66:59)+moving*4-camera.fov)*(1-Math.exp(-3*dt));camera.updateProjectionMatrix();landKick*=Math.exp(-12*dt);
}
function updateHUD(dt){
 $('#speed').textContent=Math.round(state.speed*3.6);$('#speed-fill').style.width=`${clamp(state.speed/24,0,1)*100}%`;$('#clock').textContent=rideMode==='free'?'FREE RIDE':fmt(elapsed);
 const label=!state.grounded?'AIRBORNE':state.charge>.1?'LOAD IT UP':heldInput.brake>.3?'EASY DOES IT':state.speed>18?'CARRY THE SPEED':state.speed>8?'FIND YOUR LINE':'MAKE YOUR MOVE';$('#line-label').textContent=label;
 $('#charge-ring').style.strokeDashoffset=314.159*(1-clamp(state.charge,0,1));$('#jump').classList.toggle('charging',heldInput.jumpHeld);
 mapTimer-=dt;if(mapTimer<=0){drawMap();mapTimer=.1;}
}
function drawMap(){const c=$('#map'),ctx=c.getContext('2d'),w=c.width,h=c.height;ctx.clearRect(0,0,w,h);const scale=1.32,ox=w/2-3,oz=h/2+6;const p=q=>[ox+q.x*scale,oz+q.z*scale];ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();routeSamples.forEach((q,i)=>{const [x,y]=p(q);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.strokeStyle='#122d35bb';ctx.lineWidth=13;ctx.stroke();ctx.strokeStyle='#fff2d8aa';ctx.lineWidth=4;ctx.stroke();
 if(rideMode==='circuit')gates.forEach((g,i)=>{const [x,y]=p(g);ctx.beginPath();ctx.arc(x,y,i===gateIndex?7:3,0,Math.PI*2);ctx.fillStyle=i<gateIndex?'#8fc0a2':i===gateIndex?'#ffd075':'#fff2d888';ctx.fill();});
 const [x,y]=p(state);ctx.save();ctx.translate(x,y);ctx.rotate(-state.yaw);ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(6,7);ctx.lineTo(0,4);ctx.lineTo(-6,7);ctx.closePath();ctx.fillStyle='#ee5270';ctx.strokeStyle='#fff2d8';ctx.lineWidth=2;ctx.fill();ctx.stroke();ctx.restore();}
function setQuality(q){currentQuality=q;const low=q==='low';renderer.setPixelRatio(low?1:Math.min(devicePixelRatio,coarse?1.65:1.8));renderer.shadowMap.enabled=!low;renderer.setSize(innerWidth,innerHeight);saved.quality=q;save();}
function resize(){
 if(!renderer)return;const portrait=innerWidth<innerHeight,rotated=portrait!==portraitOrientation;portraitOrientation=portrait;
 renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.fov=portrait?66:59;camera.updateProjectionMatrix();
 // Browser toolbar resizing should not yank the camera. A real rotation pauses
 // so both thumbs can find the newly positioned controls.
 if(rotated){input.reset();if(mode==='ride')pause();if(mode!=='title')snapCamera();}
}
function frame(ms){const rawDt=lastFrame?Math.max(.0001,(ms-lastFrame)/1000):1/60,dt=Math.min(rawDt,.1);lastFrame=ms;time+=dt;
 if(mode==='ride')updateRide(dt);
 if(mode!=='pause'){world.update?.(time,dt);rider.group.position.set(state.x,state.y,state.z);rider.group.rotation.y=state.yaw;rider.update(state,dt,time);}
 const surf=sampleSurface(state.x,state.z);shadow.position.set(state.x,surf.height+.025,state.z);shadow.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(surf.nx,surf.ny,surf.nz));shadow.material.opacity=.18/(1+Math.max(0,state.y-surf.height)*.5);
 if(landRing.material.opacity>0){landRing.material.opacity=Math.max(0,landRing.material.opacity-dt*1.3);landRing.scale.addScalar(dt*2.8);}
 sun.position.set(state.x-48,75,state.z+26);sun.target.position.set(state.x,0,state.z);
 updateCamera(dt);if(mode==='ride')updateHUD(dt);audio.update(state,dt,mode==='ride');
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('#toast').classList.remove('show');}
 if(!contextLost)renderer.render(scene,camera);fpsAverage+=(Math.min(120,1/rawDt)-fpsAverage)*(1-Math.exp(-Math.min(rawDt,.25)*2));
 if(currentQuality==='auto'&&mode==='ride'){slowSeconds=fpsAverage<36?slowSeconds+Math.min(rawDt,.25):Math.max(0,slowSeconds-rawDt);if(slowSeconds>4&&(renderer.getPixelRatio()>1||renderer.shadowMap.enabled)){renderer.setPixelRatio(1);renderer.shadowMap.enabled=false;slowSeconds=0;}}
 requestAnimationFrame(frame);
}
$('#start').onclick=()=>begin('circuit');$('#free-start').onclick=()=>begin('free');$('#pause').onclick=pause;$('#resume').onclick=resume;$('#reset').onclick=()=>resetCheckpoint();$('#restart').onclick=()=>begin('circuit');$('#free-ride').onclick=()=>begin('free');$('#again').onclick=()=>begin('circuit');$('#finish-free').onclick=()=>begin('free');
$('#checkpoint-return').onclick=()=>{resume();checkpointCooldown=0;resetCheckpoint();};
$('#sound').textContent=audio.enabled?'On':'Off';$('#sound').setAttribute('aria-pressed',String(audio.enabled));$('#sound').onclick=()=>{audio.setEnabled(!audio.enabled);$('#sound').textContent=audio.enabled?'On':'Off';$('#sound').setAttribute('aria-pressed',String(audio.enabled));saved.sound=audio.enabled;save();audio.unlock();};
$('#steering').onchange=e=>{saved.steering=Number(e.target.value);input.setSensitivity(saved.steering);save();};$('#quality').onchange=e=>setQuality(e.target.value);
addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});addEventListener('blur',()=>{if(mode==='ride')pause();});
try{init();if(saved.quality){$('#quality').value=saved.quality;setQuality(saved.quality);}}catch(e){console.error(e);$('#loading').hidden=true;$('#error-screen').hidden=false;$('#error-copy').textContent='This browser could not start the 3D game. Open the link in Chrome or Safari with WebGL enabled. '+e.message;}
