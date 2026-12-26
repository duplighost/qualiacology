// The sun never moves on this holiday, so the long shadows cost one depth
// pass when the room is furnished. The moving tips of the palms have leeway.
import * as T from 'three';
export const visibility = `
uniform sampler2D uBeachDepth;
uniform mat4 uBeachMatrix;
float shadeAt(vec3 w, float bias) {
  vec3 p=(uBeachMatrix*vec4(w,1.)).xyz*.5+.5;
  if(min(p.x,p.y)<=0. || max(p.x,p.y)>=1.)return 1.;
  float sum=0.;
  for (int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 d=vec2(float(x)*.00057,float(y)*.00134);
    sum+=step(p.z-bias,texture(uBeachDepth,p.xy+d).r);
  }
  return sum/9.;
}`;

export function shadows(room,meshes) {
  const renderer=room.gfx.r;
  const depth=new T.DepthTexture(2048,1024,T.UnsignedIntType);
  const target=new T.WebGLRenderTarget(2048,1024,{depthTexture:depth});
  const light=new T.OrthographicCamera(-18,18,9,-9,.1,79);
  light.position.set(2.38,10.65,-40);
  light.lookAt(0,1.6,-4);
  light.updateMatrixWorld(true);
  const mat=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
  const scene=new T.Scene();
  for (const mesh of meshes) {
    const copy=new T.Mesh(mesh.geometry,mat);
    copy.matrixAutoUpdate=false;
    mesh.updateWorldMatrix(true,false);copy.matrix.copy(mesh.matrixWorld);
    scene.add(copy);
  }
  room.sunset.uBeachDepth.value=depth;
  room.sunset.uBeachMatrix.value.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse);
  let extra=null;
  room.umbrellaShadow=parasol=>{
    if(extra)scene.remove(extra);
    extra=null;
    if(parasol) {
      extra=new T.Mesh(parasol.crown.geometry,mat);
      extra.matrixAutoUpdate=false;
      parasol.crown.updateWorldMatrix(true,false);
      extra.matrix.copy(parasol.crown.matrixWorld);scene.add(extra);
    }
    const prev=renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    try { renderer.clear(); renderer.render(scene,light); }
    finally { renderer.setRenderTarget(prev); }
  };
}
