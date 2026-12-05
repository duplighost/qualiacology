// Authored procedural surfaces and compact static geometry batches.
export function createSurfaceKit(THREE) {
  const geometries = [], textures = [], materials = [];
  const cache = new Map();
  const keep = g => (geometries.push(g), g);
  function noiseTexture(kind, size = 192) {
    const bytes = new Uint8Array(size * size * 4);
    let seed = kind === 'concrete' ? 419 : 7231;
    const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const rows = Array.from({length:size}, () => rand());
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const n = rand(), broad = Math.sin(x * .071) * Math.cos(y * .053);
      const shade = kind === 'concrete' ? 230 + n * 9 + broad * 8 : 227 + n * 8 + rows[y] * 12;
      const i = (y * size + x) * 4;
      bytes[i] = shade; bytes[i+1] = shade; bytes[i+2] = shade; bytes[i+3] = 255;
    }
    const t = new THREE.DataTexture(bytes, size, size, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(kind === 'concrete' ? 3 : 2, kind === 'concrete' ? 3 : 2);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace;
    textures.push(t); return t;
  }
  const concreteMap = noiseTexture('concrete'), metalMap = noiseTexture('metal');
  // Broad traffic polish and faint paired wheel marks give floors a scale of use.
  // This is one shared, authored material field, not baked shadows or geometry.
  function trafficTexture(service=false,size=256){
    const bytes=new Uint8Array(size*size*4);let seed=service?1609:7129;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=(x+.5)/size,v=(y+.5)/size;
      const traffic=Math.exp(-Math.pow((u-.50)/.27,4));
      const tracks=Math.exp(-Math.pow((u-.36)/.015,2))+Math.exp(-Math.pow((u-.64)/.015,2));
      const rubbed=.5+.5*Math.sin(v*23+Math.sin(v*61)*.25);
      const broad=Math.sin(u*8+v*4)*5+Math.cos(u*19-v*7)*3;
      const edge=Math.min(u,1-u,v,1-v),rim=Math.min(1,edge/.065);
      const value=208+traffic*22-tracks*rubbed*(service?7:16)+broad-(1-rim)*13+(rand()-.5)*4;
      const i=(y*size+x)*4;bytes[i]=value+2;bytes[i+1]=value+2;bytes[i+2]=value;bytes[i+3]=255;
    }
    const texture=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat);
    texture.name=service?'service-deck-traffic':'mineral-deck-traffic';texture.colorSpace=THREE.SRGBColorSpace;
    texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;
    textures.push(texture);return texture;
  }
  const deckMap=trafficTexture(),serviceMap=trafficTexture(true);
  function material(color, roughness=.7, metalness=0, options={}) {
    const m = new THREE.MeshStandardMaterial({color, roughness, metalness, ...options});
    materials.push(m); return m;
  }
  const mat = {
    concrete: material(0x89988e,.94,0,{map:concreteMap,bumpMap:concreteMap,bumpScale:.006}),
    concreteSide: material(0x626f6b,.95,0,{map:concreteMap}),
    foundation: material(0x354c4e,.96,0,{map:concreteMap}),
    steel: material(0x355f60,.62,.18,{map:metalMap}),
    steelLight: material(0x698586,.58,.25,{map:metalMap}),
    oxide: material(0xbe5c42,.62,.14,{map:metalMap}),
    oxideDark: material(0x87513f,.72,.18,{map:metalMap}),
    ivory: material(0xffefd0,.56,.05),
    stripe: material(0xd3a13b,.75,0),
    floorStripe: material(0xd5a645,.90,0),
    black: material(0x172d30,.77,.22),
    rubber: material(0x172326,.96,0),
    zinc: material(0x9ea8a2,.42,.60,{map:metalMap}),
    brass: material(0xa8884b,.48,.58),
    dark: material(0x263a3c,.86,.18),
    paint: material(0xe4decb,.93,0),
    joint: material(0x415b58,1,0),
    glass: material(0x8fbbc2,.27,.12,{transparent:true,opacity:.14,depthWrite:false,side:THREE.DoubleSide}),
    backdrop: material(0x4b696c,.95,0,{map:concreteMap}),
    roof: material(0x42616a,.78,.18,{map:metalMap}),
    window: material(0x7ea1a9,.42,.10,{emissive:0x557780,emissiveIntensity:.14}),
    warmWindow: material(0xa7ac91,.5,.08,{emissive:0xc4a86d,emissiveIntensity:.10}),
    floorPaint: material(0x476568,.88,0,{map:deckMap}),
  };
  for(const a of [mat.paint,mat.floorStripe,mat.joint,mat.floorPaint])a.userData.flatPaint=true;
  const deckColors=[0x8c998c,0x7e9690,0x84928b,0x89918c,0x7c9298,0x798b86];
  const decks=deckColors.map(color=>material(color,.91,0,{map:deckMap,vertexColors:true}));
  const serviceDeck=material(0x617b7c,.89,.04,{map:serviceMap,vertexColors:true});
  function deckMaterial(section,kind){return kind==='recovery'?serviceDeck:decks[(section||0)%decks.length];}
  const unitBox = keep(new THREE.BoxGeometry(1,1,1));
  const unitCylinder = keep(new THREE.CylinderGeometry(1,1,1,12,1));
  function bevelBox(w,h,d,bevel=.06) {
    const b = Math.max(.001,Math.min(bevel,w*.18,h*.18,d*.18));
    const key = `b:${w}:${h}:${d}:${b}`;
    if (cache.has(key)) return cache.get(key);
    const sx=w/2-b, sy=h/2-b, shape=new THREE.Shape();
    shape.moveTo(-sx,-sy); shape.lineTo(sx,-sy); shape.lineTo(sx,sy); shape.lineTo(-sx,sy); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape,{depth:Math.max(.001,d-2*b),bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2,steps:1,curveSegments:1});
    geo.translate(0,0,-d/2+b); geo.computeVertexNormals(); keep(geo); cache.set(key,geo); return geo;
  }
  function deckGeometry(w,d,h=.66){
    const key=`deck:${w}:${d}:${h}`;if(cache.has(key))return cache.get(key);
    const x=w/2,z=d/2,y=h/2,b=.055,p=[],uv=[];
    const ring=yy=>[[-x,yy,-z],[-x,yy,z],[x,yy,z],[x,yy,-z]];
    const top=ring(y),shoulder=ring(-y+b),bottom=ring(-y).map(a=>[a[0]-Math.sign(a[0])*b,a[1],a[2]-Math.sign(a[2])*b]);
    const quad=(a,c,e,f)=>{for(const v of [a,c,e,a,e,f]){p.push(...v);uv.push(v[0]/w+.5,v[2]/d+.5);}};
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(top[i],shoulder[i],shoulder[j],top[j]);quad(shoulder[i],bottom[i],bottom[j],shoulder[j]);}
    quad(bottom[0],bottom[3],bottom[2],bottom[1]);const sideCount=p.length/3;
    // The full rectangular top is exactly the simulation's slab, including corners.
    quad(top[0],top[1],top[2],top[3]);
    const colors=[];for(let i=0;i<p.length/3;i++)colors.push(...(i<sideCount?[.55,.59,.59]:[1,1,1]));
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
    geometry.computeBoundingBox();keep(geometry);cache.set(key,geometry);return geometry;
  }
  function mesh(geometry,material,parent,x=0,y=0,z=0) {
    const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  }
  function batch(parent) {
    const buckets = new Map(), o = new THREE.Object3D(), up = new THREE.Vector3(0,1,0), v=new THREE.Vector3();
    function add(geo,m,x,y,z,sx=1,sy=1,sz=1,quaternion=null) {
      const key=geo.uuid+':'+m.uuid;
      let b=buckets.get(key);if(!b){b={geo,m,matrices:[]};buckets.set(key,b);}
      o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.quaternion.identity();if(quaternion)o.quaternion.copy(quaternion);o.updateMatrix();b.matrices.push(o.matrix.clone());
    }
    return {
      box(m,x,y,z,w,h,d,rotationY=0){const q=rotationY?new THREE.Quaternion().setFromAxisAngle(up,rotationY):null;add(unitBox,m,x,y,z,w,h,d,q);},
      cylinder(m,x,y,z,r,h,q=null){add(unitCylinder,m,x,y,z,r,h,r,q);},
      beam(m,a,b,width=.16,depth=width){v.copy(b).sub(a);const len=v.length(),q=new THREE.Quaternion().setFromUnitVectors(up,v.normalize());add(unitBox,m,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,width,len,depth,q);},
      finish(){const result=[];for(const b of buckets.values()){const im=new THREE.InstancedMesh(b.geo,b.m,b.matrices.length);b.matrices.forEach((m,i)=>im.setMatrixAt(i,m));im.instanceMatrix.needsUpdate=true;im.castShadow=!b.m.userData.flatPaint;im.receiveShadow=true;parent.add(im);result.push(im);}buckets.clear();return result;},
    };
  }
  return {mat,keep,material,bevelBox,deckGeometry,deckMaterial,mesh,batch,dispose(){for(const g of geometries)g.dispose();for(const t of textures)t.dispose();for(const m of materials)m.dispose();}};
}
