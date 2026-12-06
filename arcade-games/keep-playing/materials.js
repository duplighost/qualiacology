// Original procedural materials. No remote textures or asset requests.
export function seeded(seed=1) { let s=seed>>>0; return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;}; }

export function canvasTexture(THREE, size, paint, repeat=1) {
  const c=document.createElement('canvas');c.width=c.height=size;
  paint(c.getContext('2d'),size);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=8;
  return t;
}

export function makeMaterials(THREE) {
  const textures=[];
  const tex=(n,f,r=1)=>{const t=canvasTexture(THREE,n,f,r);textures.push(t);return t;};
  const noise=(ctx,n,base,range,seed)=>{
    const rand=seeded(seed),d=ctx.createImageData(n,n);
    for(let i=0;i<d.data.length;i+=4){const k=(rand()-.5)*range;d.data[i]=base[0]+k;d.data[i+1]=base[1]+k;d.data[i+2]=base[2]+k;d.data[i+3]=255;}
    ctx.putImageData(d,0,0);
  };
  const felt=tex(1024,(c,n)=>{
    noise(c,n,[27,91,68],18,31);const rand=seeded(100);
    c.globalAlpha=.14;
    for(let i=0;i<21000;i++){const x=rand()*n,y=rand()*n;c.strokeStyle=rand()>.5?'#c5dfbb':'#092d22';c.lineWidth=.55;c.beginPath();c.moveTo(x,y);c.lineTo(x+1+rand()*1.8,y-2-rand()*3);c.stroke();}
    c.globalAlpha=.026;
    for(let i=0;i<8;i++){const x=rand()*n,z=rand()*n,rad=n*(.05+rand()*.13),g=c.createRadialGradient(x,z,0,x,z,rad);g.addColorStop(0,i%3?'#0c392c':'#84977a');g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(0,0,n,n);}
    c.globalAlpha=1;
  });
  const wood=tex(512,(c,n)=>{
    noise(c,n,[106,55,31],14,83);const r=seeded(71);
    for(let i=0;i<700;i++){const x=r()*n;c.strokeStyle=i%4?'rgba(39,16,6,.17)':'rgba(220,156,89,.12)';c.lineWidth=.5+r()*1.7;c.beginPath();for(let y=0;y<=n;y+=8){const q=x+Math.sin(y*.017+x*.03)*2.6+Math.sin(y*.043+x)*.7;if(y===0)c.moveTo(q,y);else c.lineTo(q,y);}c.stroke();}
    c.strokeStyle='rgba(244,197,137,.13)';c.lineWidth=.8;for(let i=0;i<35;i++){const x=r()*n,y=r()*n;c.beginPath();c.moveTo(x,y);c.lineTo(x+.5,y+5+r()*30);c.stroke();}
  });
  const leather=tex(256,(c,n)=>{noise(c,n,[51,30,23],19,75);const r=seeded(94);c.fillStyle='rgba(0,0,0,.13)';for(let i=0;i<3800;i++){c.beginPath();c.ellipse(r()*n,r()*n,1+r()*2,.5+r(),r()*3.14,0,6.283);c.fill();}});
  const plaster=tex(256,(c,n)=>{noise(c,n,[216,211,195],24,15);const r=seeded(2);c.globalAlpha=.08;for(let i=0;i<700;i++){c.fillStyle=r()>.5?'#2e2521':'#ffffff';c.fillRect(r()*n,r()*n,1+r()*7,1+r()*3);}c.globalAlpha=1;});
  const brick=tex(512,(c,n)=>{
    c.fillStyle='#b7aa97';c.fillRect(0,0,n,n);const r=seeded(89);
    for(let y=0;y<8;y++)for(let x=-1;x<5;x++){const xx=x*128+(y%2)*64,yy=y*64;const k=randInt(r,-13,13);c.fillStyle='rgb('+(152+k)+','+(83+k)+','+(57+k)+')';c.fillRect(xx+3,yy+3,121,56);c.fillStyle='rgba(247,192,130,.16)';c.fillRect(xx+4,yy+4,118,2);for(let i=0;i<80;i++){c.fillStyle=i%2?'rgba(46,22,13,.12)':'rgba(255,217,165,.13)';c.fillRect(xx+r()*126,yy+4+r()*52,1+r()*5,1+r()*2);}}
  });
  const stone=tex(512,(c,n)=>{
    noise(c,n,[169,158,137],17,66);const r=seeded(43);
    c.strokeStyle='rgba(58,54,46,.22)';c.lineWidth=2;
    for(let y=0;y<4;y++){const yy=y*128;c.beginPath();c.moveTo(0,yy);c.lineTo(n,yy);c.stroke();for(let x=0;x<4;x++){const xx=x*170+(y%2)*85;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx,yy+128);c.stroke();}}
    c.fillStyle='rgba(53,49,41,.18)';for(let i=0;i<900;i++)c.fillRect(r()*n,r()*n,r()*2,r()*2);
  });
  const asphalt=tex(512,(c,n)=>{
    noise(c,n,[100,106,103],20,92);const r=seeded(14);
    for(let i=0;i<7000;i++){c.fillStyle=i%3?'rgba(218,210,191,.17)':'rgba(25,31,29,.18)';c.fillRect(r()*n,r()*n,.8+r()*1.8,.8+r()*1.8);}
    c.strokeStyle='rgba(30,39,35,.18)';c.lineWidth=1.2;for(let i=0;i<5;i++){let x=r()*n,y=r()*n;c.beginPath();c.moveTo(x,y);for(let q=0;q<8;q++){x+=(r()-.5)*25;y+=r()*25;c.lineTo(x,y);}c.stroke();}
  });
  const shadow=tex(128,(c,n)=>{const g=c.createRadialGradient(n/2,n/2,n*.04,n/2,n/2,n*.49);g.addColorStop(0,'rgba(0,0,0,.52)');g.addColorStop(.3,'rgba(0,0,0,.34)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,n,n);});
  const standard=(color,opt={})=>new THREE.MeshStandardMaterial({color,roughness:.82,...opt});
  const m={
    felt:standard(0xffffff,{map:felt,roughness:.98,bumpMap:felt,bumpScale:.017}),
    feltRail:standard(0x1b634a,{map:felt,roughness:.95}),
    wood:standard(0xffffff,{map:wood,roughness:.32,bumpMap:wood,bumpScale:.025}),
    darkWood:standard(0x72462d,{map:wood,roughness:.4}),
    leather:standard(0xffffff,{map:leather,roughness:.83}),
    brass:standard(0xc6a368,{metalness:.75,roughness:.31}),
    blackMetal:standard(0x283432,{metalness:.65,roughness:.45}),
    rubber:standard(0x202522,{roughness:.96}),
    pocket:standard(0x080e0b,{roughness:1}),
    ivory:standard(0xe8d6aa,{roughness:.4}),
    pavement:standard(0xe9d9bb,{map:stone,roughness:.96}),
    road:standard(0xbcc0b4,{map:asphalt,roughness:.98}),
    curb:standard(0xbcb6a3,{map:plaster,roughness:.9}),
    mortar:standard(0xc4b6a0,{map:plaster}),
    roof:standard(0x655e51,{roughness:.85}),
    glass:standard(0x304b4b,{roughness:.24,metalness:.22}),
    windowDark:standard(0x233936,{roughness:.9}),
    trim:standard(0xe4d5b7,{roughness:.74}),
    teal:standard(0x2a625c,{roughness:.75}),
    rust:standard(0x8b4937,{roughness:.8}),
    cloth:standard(0xe8d8ba,{roughness:1,side:THREE.DoubleSide}),
    shadow:new THREE.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,color:0x000000,opacity:.5}),
    stucco:[0xc4b09a,0xcfbe9d,0xb5b99e,0xc3aa8f,0xa3b1a5,0xc1b5a9].map(c=>standard(c,{map:plaster,roughness:.93})),
    brick:standard(0xffffff,{map:brick,roughness:.97,bumpMap:brick,bumpScale:.075}),
    textures
  };
  return m;
}

function randInt(r,a,b){return Math.floor(a+r()*(b-a));}

export function makeLabel(THREE,text,{background='#263e37',color='#e5d5b5',font='bold',size=512,subtitle='',border=true}={}) {
  const c=document.createElement('canvas');c.width=size;c.height=size/4;
  const x=c.getContext('2d');x.fillStyle=background;x.fillRect(0,0,c.width,c.height);
  if(border){x.strokeStyle=color;x.globalAlpha=.5;x.lineWidth=2;x.strokeRect(8,8,c.width-16,c.height-16);x.globalAlpha=1;}
  x.fillStyle=color;x.textAlign='center';x.textBaseline='middle';
  x.font=font+' '+Math.min(44,Math.round(610/text.length))+'px Georgia,serif';
  x.fillText(text,c.width/2,c.height*(subtitle?.39:.51));
  if(subtitle){x.font='14px Arial,sans-serif';x.globalAlpha=.8;x.fillText(subtitle,c.width/2,c.height*.75);}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  return new THREE.MeshStandardMaterial({map:t,roughness:.8});
}

export function disposeTree(group){
  const geos=new Set(),mats=new Set(),textures=new Set();group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);});
  for(const m of mats)for(const value of Object.values(m))if(value?.isTexture)textures.add(value);
  for(const g of geos)g.dispose();for(const m of mats)m.dispose();for(const t of textures)t.dispose();
}
