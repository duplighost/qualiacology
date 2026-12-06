// Bounded original mesh package; see assets/machinery/NOTICE.md for provenance.
// Static positions/normals/UVs are retained from the reviewed, owned models.
export async function loadMachinery(THREE, materials) {
  const base=new URL('../assets/machinery/',import.meta.url);
  const responses=await Promise.all([fetch(new URL('plant-kit.json',base)),fetch(new URL('plant-kit.bin',base))]);
  if(responses.some(r=>!r.ok))throw new Error('Machinery package unavailable');
  const [manifest,buffer]=await Promise.all([responses[0].json(),responses[1].arrayBuffer()]);
  if(manifest.version!==1||buffer.byteLength!==manifest.bytes)throw new Error('Invalid machinery package');
  const types={5126:Float32Array,5123:Uint16Array,5125:Uint32Array},models=new Map(),geometries=[];
  function attribute(spec){
    const Type=types[spec.componentType];if(!Type)throw new Error('Unsupported machinery component');
    return new THREE.BufferAttribute(new Type(buffer,spec.offset,spec.count*spec.components),spec.components);
  }
  for(const [name,model] of Object.entries(manifest.models)){
    const parts=model.parts.map(part=>{
      const geometry=new THREE.BufferGeometry();geometries.push(geometry);
      for(const key of ['position','normal','uv'])geometry.setAttribute(key,attribute(part[key]));
      geometry.setIndex(attribute(part.index));geometry.computeBoundingBox();geometry.computeBoundingSphere();
      return {...part,geometry};
    });
    models.set(name,parts);
  }
  return {
    manifest,
    create(name,selectedMaterials=null){
      const parts=models.get(name);if(!parts)throw new Error('Unknown machinery model');
      const group=new THREE.Group();group.name=`owned-${name}`;
      for(const part of parts){
        if(selectedMaterials&&!selectedMaterials.includes(part.material))continue;
        const material=materials[part.material];if(!material)throw new Error('Missing machinery material: '+part.material);
        const mesh=new THREE.Mesh(part.geometry,material);mesh.name=part.name;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
      }
      return group;
    },
    dispose(){for(const geometry of geometries)geometry.dispose();models.clear();}
  };
}
