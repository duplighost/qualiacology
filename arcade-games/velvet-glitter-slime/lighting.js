import * as THREE from './vendor/three.module.js';
import {RectAreaLightUniformsLib} from './vendor/addons/lights/RectAreaLightUniformsLib.js';
import {RGBELoader} from './vendor/addons/loaders/RGBELoader.js';
import {assetURL} from './assets.js';

const corners=[[-1,-1],[-1,1],[1,-1],[1,1]];
const raycaster=new THREE.Raycaster(),point=new THREE.Vector3(),origin=new THREE.Vector3();
const lightBounds=new THREE.Box3(),groundBounds=new THREE.Box3();

// Fit the shadow to every visible ground point, including an offscreen caster
// margin and the full lift height. The former fixed16-unit frustum clipped
// shadows in portrait even while their objects were already on screen.
export function fitDirectionalShadow(light,camera,mapSize=2048){
 camera.updateMatrixWorld(true);groundBounds.makeEmpty();
 for(const [x,y] of corners){
  raycaster.setFromCamera({x,y},camera);
  for(const height of [.16,6.6]){
   const t=(height-raycaster.ray.origin.y)/raycaster.ray.direction.y;
   if(!Number.isFinite(t)||t<0)continue;
   point.copy(raycaster.ray.direction).multiplyScalar(t).add(raycaster.ray.origin);groundBounds.expandByPoint(point);
  }
 }
 // Keep the footprint constant during travel. Cropping it to the starting
 // edge or following X changed texel scale every few frames and shimmered.
 const minX=-6.75,maxX=6.75;
 const minZ=groundBounds.min.z-4,maxZ=groundBounds.max.z+4,midZ=(minZ+maxZ)*.5;
 light.position.set(-14,36,midZ+16);light.target.position.set(0,0,midZ);
 light.updateMatrixWorld(true);light.target.updateMatrixWorld(true);light.shadow.updateMatrices(light);
 const shadow=light.shadow.camera;
 lightBounds.makeEmpty();
 for(const x of [minX,maxX])for(const y of [-.9,6.6])for(const z of [minZ,maxZ]){
  point.set(x,y,z).applyMatrix4(shadow.matrixWorldInverse);lightBounds.expandByPoint(point);
 }
 // Quantized extents prevent fractional viewport changes from subtly breathing
 // the penumbra; world-origin snapping keeps the texel grid stationary.
 const width=Math.ceil((lightBounds.max.x-lightBounds.min.x+2)*4)/4;
 const height=Math.ceil((lightBounds.max.y-lightBounds.min.y+2)*4)/4;
 const cx=(lightBounds.min.x+lightBounds.max.x)*.5,cy=(lightBounds.min.y+lightBounds.max.y)*.5;
 Object.assign(shadow,{left:cx-width*.5,right:cx+width*.5,bottom:cy-height*.5,top:cy+height*.5,
  near:Math.max(.1,-lightBounds.max.z-4),far:Math.max(50,-lightBounds.min.z+4)});
 shadow.updateProjectionMatrix();
 origin.set(0,0,0).applyMatrix4(shadow.matrixWorldInverse).applyMatrix4(shadow.projectionMatrix).multiplyScalar(mapSize*.5);
 shadow.projectionMatrix.elements[12]+=(Math.round(origin.x)-origin.x)*2/mapSize;
 shadow.projectionMatrix.elements[13]+=(Math.round(origin.y)-origin.y)*2/mapSize;
 shadow.projectionMatrixInverse.copy(shadow.projectionMatrix).invert();
 light.shadow.updateMatrices(light);
 return {minX,maxX,minZ,maxZ,width,height,near:shadow.near,far:shadow.far};
}

export function createStudioLighting(scene,renderer){
 const studio=new THREE.Scene();studio.background=new THREE.Color('#272623');
 function card(w,h,pos,color,intensity){
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(intensity),side:THREE.DoubleSide}));
  mesh.position.set(...pos);mesh.lookAt(0,0,0);studio.add(mesh);
 }
 card(5.4,3.6,[-2.8,6.5,3],'#fff4e3',4);card(1.7,4.6,[5,3,-1.5],'#e3edff',2);
 card(3.8,.85,[-1,2.4,-5],'#fcf7ee',1.6);
 const pmrem=new THREE.PMREMGenerator(renderer);
 let environment=pmrem.fromScene(studio,.03);
 scene.environment=environment.texture;scene.environmentIntensity=.92;
 studio.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
 const ambient=new THREE.HemisphereLight('#e5eaf1','#554c40',.38);scene.add(ambient);
 RectAreaLightUniformsLib.init();
 const lights=[];
 function area(color,intensity,w,h,pos,target){const l=new THREE.RectAreaLight(color,intensity,w,h);scene.add(l);lights.push({l,pos,target});}
 area('#fff2df',2.1,6,5,[-3.1,6.2,3.5],[0,.2,0]);
 area('#e8f0ff',1.05,3.5,4.5,[4.7,4,-1.5],[0,.7,0]);
 const key=new THREE.DirectionalLight('#fff7ed',1.75);key.castShadow=true;key.shadow.mapSize.set(2048,2048);
 key.shadow.bias=-.00008;key.shadow.normalBias=.022;key.shadow.radius=3.5;
 scene.add(key,key.target);
 let disposed=false;
 const ready=typeof Image!=='undefined'&&typeof fetch==='function'?new Promise(resolve=>{
  let finished=false;
  const timer=setTimeout(()=>{finished=true;pmrem.dispose();resolve(false);},8500);
  new RGBELoader().load(assetURL('./assets/environment/studio-small-08-1k.hdr'),texture=>{
   if(finished||disposed){texture.dispose();return;}
   finished=true;clearTimeout(timer);texture.mapping=THREE.EquirectangularReflectionMapping;
   const next=pmrem.fromEquirectangular(texture);texture.dispose();environment.dispose();environment=next;
   scene.environment=next.texture;scene.environmentRotation.set(0,.65,0);pmrem.dispose();resolve(true);
  },undefined,()=>{if(!finished){finished=true;clearTimeout(timer);pmrem.dispose();resolve(false);}});
 }):Promise.resolve(false).then(value=>{pmrem.dispose();return value;});
 return {
  ready,key,lights,
  update(camera){
   const focusZ=camera.position.z-10.4;
   for(const o of lights){o.l.position.set(o.pos[0],o.pos[1],o.pos[2]+focusZ);o.l.lookAt(o.target[0],o.target[1],o.target[2]+focusZ);}
   return fitDirectionalShadow(key,camera,key.shadow.mapSize.x);
  },
  dispose(){disposed=true;environment.dispose();scene.remove(key,key.target,ambient);for(const {l} of lights)scene.remove(l);}
 };
}
