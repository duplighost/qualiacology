import * as THREE from '../vendor/three.module.js';

// Original procedural craft surfaces. No downloaded images or remote assets.
export function seeded(seed=1) {
  let n=seed|0;
  return () => { n=(Math.imul(n,1664525)+1013904223)|0; return (n>>>0)/4294967296; };
}

function canvasTexture(size, paint) {
  const canvas=document.createElement('canvas'); canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'); paint(ctx,size);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=4;
  return map;
}

export function paperMaterial(color, {seed=3, striped=false, roughness=.92, side=THREE.DoubleSide}={}) {
  const rng=seeded(seed);
  const map=canvasTexture(256,(ctx,n)=>{
    ctx.fillStyle=color;ctx.fillRect(0,0,n,n);
    if(striped){
      ctx.save();ctx.translate(n/2,n/2);ctx.rotate(-.36);
      for(let x=-n*1.5;x<n*1.5;x+=58){ctx.fillStyle='#f6e5bd';ctx.fillRect(x,-n*1.5,18,n*3);}
      ctx.restore();
    }
    for(let i=0;i<8500;i++){
      const v=rng();ctx.fillStyle=v>.53?`rgba(255,249,226,${.014+rng()*.065})`:`rgba(65,37,23,${.014+rng()*.05})`;
      const x=rng()*n,y=rng()*n;
      ctx.fillRect(x,y,.5+rng()*2.6,.3+rng()*1.3);
    }
    ctx.lineWidth=.7;
    for(let i=0;i<260;i++){
      const x=rng()*n,y=rng()*n;
      ctx.strokeStyle=`rgba(61,32,19,${.025+rng()*.065})`;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+3+rng()*13,y-1+rng()*3);ctx.stroke();
    }
    // Slight printing imperfections and pasted-paper joins, deliberately quiet.
    ctx.strokeStyle='rgba(74,42,29,.12)';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(0,84);ctx.lineTo(256,78);ctx.moveTo(174,0);ctx.lineTo(181,256);ctx.stroke();
    ctx.strokeStyle='rgba(255,248,224,.18)';ctx.beginPath();ctx.moveTo(0,86);ctx.lineTo(256,80);ctx.stroke();
  });
  return new THREE.MeshStandardMaterial({map,roughness,metalness:0,side});
}

export function plasterMaterial(color, seed=7) {
  const rng=seeded(seed);
  const map=canvasTexture(128,(ctx,n)=>{
    ctx.fillStyle=color;ctx.fillRect(0,0,n,n);
    for(let i=0;i<4200;i++){
      ctx.fillStyle=rng()>.5?'rgba(255,255,238,.06)':'rgba(65,44,35,.04)';
      ctx.fillRect(rng()*n,rng()*n,.6+rng()*2,.5+rng()*2);
    }
    ctx.strokeStyle='rgba(74,51,42,.08)';ctx.lineWidth=.5;
    ctx.beginPath();ctx.moveTo(23,0);ctx.lineTo(26,24);ctx.lineTo(19,31);ctx.lineTo(24,45);ctx.stroke();
  });
  return new THREE.MeshStandardMaterial({map,roughness:1,metalness:0});
}

export function roadMaterial(color='#d7bd91',seed=11) {
  const rng=seeded(seed);
  const map=canvasTexture(256,(ctx,n)=>{
    ctx.fillStyle=color;ctx.fillRect(0,0,n,n);
    // Laid stone courses, each individually weathered. UVs are authored in metres.
    // Offset joints break the enormous unarticulated runway into a readable scale.
    const rowHeight=64;
    for(let row=-1;row<5;row++)for(let col=-1;col<4;col++){
      const x=col*96+(row%2?48:0),y=row*rowHeight;
      ctx.fillStyle=rng()>.48?`rgba(255,247,218,${.035+rng()*.065})`:`rgba(86,73,57,${.025+rng()*.055})`;
      ctx.fillRect(x+1,y+1,94,62);
      ctx.strokeStyle='rgba(78,69,55,.18)';ctx.lineWidth=1.2;ctx.strokeRect(x+.6,y+.6,95,63);
      ctx.strokeStyle='rgba(255,249,224,.18)';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(x+2,y+2);ctx.lineTo(x+94,y+2);ctx.stroke();
      if(rng()>.63){ctx.fillStyle='rgba(89,77,56,.055)';ctx.beginPath();ctx.ellipse(x+20+rng()*50,y+14+rng()*35,8+rng()*18,3+rng()*6,rng()*3,0,Math.PI*2);ctx.fill();}
    }
    for(let i=0;i<12000;i++){
      ctx.fillStyle=rng()>.5?'rgba(255,248,224,.085)':'rgba(64,46,39,.055)';
      ctx.fillRect(rng()*n,rng()*n,.5+rng()*2,.5+rng()*2);
    }
    for(let i=0;i<8;i++){const x=rng()*n,y=rng()*n;ctx.strokeStyle='rgba(90,65,45,.11)';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+7,y+2);ctx.lineTo(x+12,y-4);ctx.lineTo(x+19,y-2);ctx.stroke();}
  });
  return new THREE.MeshStandardMaterial({map,roughness:.98,metalness:0});
}

export function flatMaterial(color,roughness=.88) {
  return new THREE.MeshStandardMaterial({color,roughness,metalness:0});
}

export function signMaterial(text,{background='#f2dfb7',color='#243d55',font='bold 49px sans-serif',width=512,height=128}={}) {
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');ctx.fillStyle=background;ctx.fillRect(0,0,width,height);
  ctx.strokeStyle=color;ctx.lineWidth=3;ctx.strokeRect(8,8,width-16,height-16);
  ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
  ctx.fillText(text,width/2,height/2+2,width-38);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,roughness:.95,side:THREE.DoubleSide});
}

export function disposeGroup(group) {
  const geometries=new Set(),materials=new Set(),textures=new Set();
  group.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material){for(const m of(Array.isArray(o.material)?o.material:[o.material]))materials.add(m);}});
  for(const g of geometries)g.dispose();
  for(const m of materials){for(const k of ['map','normalMap','roughnessMap','alphaMap','bumpMap'])if(m[k])textures.add(m[k]);m.dispose();}
  for(const t of textures)t.dispose();
  group.removeFromParent();
}
