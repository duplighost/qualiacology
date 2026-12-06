// Original, low-frequency depot daylight. No image/network asset and no geometry.
// Assign the returned texture to scene.environment, not scene.background.
// Bundled Three.js automatically caches a PMREM conversion for equirectangular
// environment maps; a 256 px source yields a bounded 64 px cube-face conversion.
export function createEnvironment(THREE) {
  const width=256,height=128,data=new Uint16Array(width*height*4);
  const toHalf=THREE.DataUtils.toHalfFloat;
  const key=new THREE.Vector3(-35,47,-38).normalize();
  const side=new THREE.Vector3(.85,.40,.32).normalize();
  for(let y=0;y<height;y++){
    const latitude=((y+.5)/height-.5)*Math.PI,dy=Math.sin(latitude),ring=Math.cos(latitude);
    const upper=Math.max(0,dy),lower=Math.max(0,-dy);
    for(let x=0;x<width;x++){
      const longitude=((x+.5)/width-.5)*Math.PI*2,dx=Math.cos(longitude)*ring,dz=Math.sin(longitude)*ring;
      // Dim cool-green structure below, broad cool skylight above. Smooth lobes
      // supply readable reflections without drawing artificial windows/noise.
      const floor=.045+.035*(1-lower),sky=.12+.28*Math.pow(upper,.65),base=dy>=0?sky:floor;
      const warmth=Math.pow(Math.max(0,dx*key.x+dy*key.y+dz*key.z),32);
      const cool=Math.pow(Math.max(0,dx*side.x+dy*side.y+dz*side.z),12);
      const horizon=Math.exp(-dy*dy*18)*.045;
      const i=(y*width+x)*4;
      data[i]=toHalf(base*.76+horizon+warmth*3.2+cool*.38);
      data[i+1]=toHalf(base*.93+horizon*.96+warmth*2.65+cool*.58);
      data[i+2]=toHalf(base*1.08+horizon*.84+warmth*1.92+cool*.78);
      data[i+3]=toHalf(1);
    }
  }
  const texture=new THREE.DataTexture(data,width,height,THREE.RGBAFormat,THREE.HalfFloatType);
  texture.name='depot-procedural-radiance';texture.mapping=THREE.EquirectangularReflectionMapping;
  texture.colorSpace=THREE.LinearSRGBColorSpace;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearFilter;
  texture.generateMipmaps=false;texture.needsUpdate=true;
  let disposed=false;
  return {texture,dispose(){if(disposed)return;disposed=true;texture.dispose();}};
}
