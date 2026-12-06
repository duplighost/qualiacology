(() => {
  "use strict";
  const W=1440, H=810, tau=Math.PI*2;
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const smooth=v=>v*v*(3-2*v);
  const mix=(a,b,t)=>a+(b-a)*t;
  const makeImage=name=>{const im=new Image(); im.src="art/"+name+".webp"; return im;};
  const plates=["nave","ossuary","choir"].map(makeImage);
  const creatures=[0,1,2].map(n=>makeImage("specimen-"+n));
  const reefs=[0,1,2].map(n=>makeImage("reef-"+n));
  const imageReady=im=>im.complete&&im.naturalWidth>0;
  const effects=[];
  let lastClock=0;
  function random(i){const v=Math.sin(i*127.1+311.7)*43758.5453123;return v-Math.floor(v);}
  const drift=Array.from({length:130},(_,i)=>({x:random(i)*W,y:random(i+330)*H,z:.12+.81*random(i+585),r:.45+random(i+47)*1.8}));
  const terrain=[
    [30,1.42,0],[1040,.65,0],[2045,1.18,0],[2800,.7,1],
    [3440,1.34,1],[4570,.79,1],[5290,1.08,1],
    [5920,1.21,2],[6680,.78,2],[7610,1.44,2],[8130,.83,2]
  ];
  function ring(c,x,y,r,color,width=1,sy=1){
    c.beginPath();c.ellipse(x,y,Math.max(.1,r),Math.max(.1,r*sy),0,0,tau);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function line(c,x,y,tx,ty,color,w){
    c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function aura(c,x,y,r,color){
    if(r<1)return;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,"rgba(0,0,0,0)");
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function sprite(c,img,x,y,width,height){
    if(!imageReady(img))return;
    c.drawImage(img,x-width/2,y-height/2,width,height);
  }
  function background(c,s,v){
    c.fillStyle="#1b4146";c.fillRect(0,0,W,H);
    const center=v.left+W/2;
    const toBones=smooth(clamp((center-2250)/1000));
    const toChoir=smooth(clamp((center-5080)/1050));
    const amounts=[1-toBones,toBones*(1-toChoir),toChoir];
    let drawn=false;
    plates.forEach((im,i)=>{
      if(amounts[i]<=0||!imageReady(im))return;
      const region=clamp((center-[0,2320,5180][i])/[3100,3370,3100][i]);
      const zoom=1.155;
      const dx=-(W*zoom-W)*(.12+.77*region);
      const dy=-(H*zoom-H)*(.47+.10*(s.y-405)/405);
      c.globalAlpha=drawn?amounts[i]:1;
      c.drawImage(im,dx,dy,W*zoom,H*zoom);drawn=true;
    });
    c.globalAlpha=1;
    const t=v.reduced?0:s.time;
    // Distant suspended bodies turn at different rates from the reef and the ray.
    c.fillStyle="rgba(14,48,52,.39)";
    for(let i=0;i<33;i++){
      const x=((random(i+870)*1900-v.left*.19-t*(5+random(i)*4))%1900+1900)%1900-150;
      const y=151+random(i+913)*336+Math.sin(t*.34+i)*4;
      const l=3.2+random(i+233)*5.5;
      c.beginPath();c.moveTo(x-l,y);c.quadraticCurveTo(x,y-2.8,x+l,y);
      c.lineTo(x+l+2,y-2);c.lineTo(x+l+2,y+2);c.lineTo(x+l,y);c.quadraticCurveTo(x,y+2.1,x-l,y);c.fill();
    }
    for(const d of drift){
      const x=((d.x-v.left*d.z+t*(4+d.z*8))%(W+30)+W+30)%(W+30)-15;
      const y=(d.y+Math.sin(t*.29+d.x)*5+t*(.6+d.z*1.9))%(H+18)-9;
      c.fillStyle="rgba(208,231,208,"+(.13+d.z*.30)+")";
      c.beginPath();c.ellipse(x,y,d.r*(.6+d.z),d.r*.51,-.25,0,tau);c.fill();
    }
  }
  function drawBell(c,h,t){
    const breathe=.5+.5*Math.sin(h.phase*tau);
    const w=100+breathe*8, hh=139-breathe*11;
    const y=h.y+23;
    aura(c,h.x,h.y,78,h.warning?"rgba(255,198,133,.30)":"rgba(179,205,184,.12)");
    sprite(c,creatures[0],h.x,y,w,hh);
    if(h.warning){
      for(let j=0;j<2;j++)ring(c,h.x,h.y,18+((t*45+j*25)%46),"rgba(255,213,163,.51)",1.3);
    }
    if(h.active){
      ring(c,h.x,h.y,h.ringRadius,"rgba(239,157,119,.23)",h.ringWidth);
      ring(c,h.x,h.y,h.ringRadius+3,"rgba(255,225,178,.92)",2);
      ring(c,h.x,h.y,h.ringRadius-h.ringWidth*.39,"rgba(182,225,215,.55)",1.2);
    }
  }
  function drawRib(c,h,t){
    const dx=h.bx-h.ax,dy=h.by-h.ay;
    const len=Math.hypot(dx,dy);
    const w=h.ribWidth*.43;
    if(h.warning){
      // Suspended silt marks the sweep; a translucent triangle looked like a debug mesh.
      c.setLineDash([1.4,13]);line(c,h.ax,h.ay,h.endX,h.endY,"rgba(247,215,168,.43)",1.5);c.setLineDash([]);
      for(let j=1;j<15;j++){
        const f=j/15,x=mix(h.bx,h.endX,f),y=mix(h.by,h.endY,f);
        ring(c,x,y,1.2+Math.sin(t*4+f*3)*.4,"rgba(246,208,159,.40)",.8);
      }
    }
    c.save();c.translate(h.ax,h.ay);c.rotate(Math.atan2(dy,dx)-Math.PI/2);
    const g=c.createLinearGradient(-w*1.5,0,w*1.5,0);
    g.addColorStop(0,"#183e44");g.addColorStop(.34,"#738b83");
    g.addColorStop(.52,h.active?"#c7bf9b":"#a6ac91");g.addColorStop(.8,"#486963");g.addColorStop(1,"#284b50");
    const sides=[];
    for(let j=0;j<=36;j++){
      const y=len*j/36,k=.32+.78*Math.pow(1-j/36,.65);
      const wave=Math.sin(j*.87+h.id)*1.7;
      sides.push([y,w*k*(.8+random(j+h.id*19)*.22),wave]);
    }
    c.beginPath();sides.forEach(([y,r,shift],j)=>j?c.lineTo(shift-r,y):c.moveTo(shift-r,y));
    for(const [y,r,shift] of sides.slice().reverse())c.lineTo(shift+r,y);
    c.closePath();c.fillStyle=g;c.fill();c.strokeStyle="rgba(15,49,55,.73)";c.lineWidth=1.3;c.stroke();
    // Asymmetric plates, pitting and fine longitudinal fibers match the natural-history art.
    for(let j=1,y=12;y<len-11;j++){
      const k=.35+.72*(1-y/len),r=w*k,shift=Math.sin(y*.05+h.id)*1.1;
      c.beginPath();c.moveTo(shift-r*.86,y-1);c.bezierCurveTo(shift-r*.3,y+2.7,shift+r*.2,y+5,shift+r*.87,y+1.4);
      c.strokeStyle=j%3?"rgba(31,66,65,.60)":"rgba(219,214,173,.44)";c.lineWidth=.7;c.stroke();
      const pitX=shift+(random(j+41)*1.5-.75)*r;
      c.fillStyle="rgba(23,58,59,.43)";c.beginPath();c.ellipse(pitX,y+5,.55+random(j)*.8,.5,-.4,0,tau);c.fill();
      if(j%5===0){
        const side=j%2?1:-1;
        c.beginPath();c.moveTo(shift+side*r,y);c.bezierCurveTo(shift+side*(r+8),y+8,shift+side*(r+11),y+18,shift+side*(r+5),y+27+Math.sin(t+j)*2);
        c.strokeStyle="rgba(163,166,132,.48)";c.lineWidth=.7;c.stroke();
      }
      y+=8+random(j+2)*11;
    }
    for(let j=0;j<3;j++){
      c.beginPath();for(let k=1;k<32;k++){
        const y=len*k/32,x=(j-1)*w*.38*(1-k/40)+Math.sin(k*.83+j)*.7;
        if(k===1)c.moveTo(x,y);else c.lineTo(x,y);
      }
      c.strokeStyle=j===1?"rgba(223,218,178,.25)":"rgba(28,61,62,.31)";c.lineWidth=.55;c.stroke();
    }
    c.restore();
    c.save();c.translate(h.bx,h.by);c.rotate(Math.atan2(dy,dx)-Math.PI/2);
    sprite(c,creatures[1],0,-14,43,79);c.restore();
    if(h.active)line(c,h.ax,h.ay,h.bx,h.by,"rgba(249,197,134,.09)",h.ribWidth);
  }
  function drawEye(c,h,t){
    const size=h.r*(h.locked?.85:.79);
    sprite(c,creatures[2],h.x,h.y,size,size*.96);
    aura(c,h.x,h.y,size*.37,h.locked?"rgba(255,101,62,.60)":"rgba(244,150,108,.13)");
    if(h.warning){
      const g=c.createLinearGradient(h.x,h.y,h.aimX,h.aimY);
      g.addColorStop(0,h.locked?"rgba(255,168,126,.85)":"rgba(255,199,161,.42)");g.addColorStop(1,"rgba(249,179,147,.04)");
      c.setLineDash(h.locked?[11,5]:[2,10]);c.lineDashOffset=-t*22;
      line(c,h.x,h.y,h.aimX,h.aimY,g,h.locked?2.1:1.3);c.setLineDash([]);c.lineDashOffset=0;
    }
    if(h.active){
      aura(c,h.waveX,h.waveY,h.waveRadius*1.15,"rgba(255,164,125,.65)");
      ring(c,h.waveX,h.waveY,h.waveRadius,"rgba(255,193,144,.88)",2);
      ring(c,h.waveX,h.waveY,h.waveRadius*.72,"rgba(255,204,169,.52)",1);
      c.beginPath();c.arc(h.waveX,h.waveY,h.waveRadius*.18,0,tau);c.fillStyle="#ffe2c1";c.fill();
    }
  }
  function drawCurrent(c,s,v,n,preview=false){
    if(n.x<v.left-700||n.x>v.left+W+700)return;
    const color=n.color||s.schools[n.voice]?.color||"#ced8b8";
    const engaged=s.riding?.nestId===n.id||s.child?.riding?.nestId===n.id;
    const strength=preview?.58:engaged?1:.72;
    const points=[];
    for(let k=0;k<=56;k++)points.push(TideSim.flowPoint(n,-440+880*k/56));
    c.save();c.lineJoin="round";c.lineCap="round";c.strokeStyle=color;
    // Broad faint water and fine engraved strands show the true usable corridor.
    c.beginPath();points.forEach((p,k)=>k?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));
    c.globalAlpha=.025*strength;c.lineWidth=86;c.stroke();
    for(let strand=-2;strand<=2;strand++){
      c.beginPath();points.forEach((p,k)=>{
        const taper=Math.sin(Math.PI*k/56),off=strand*9*taper;
        const x=p.x-p.ty*off,y=p.y+p.tx*off;
        if(k)c.lineTo(x,y);else c.moveTo(x,y);
      });
      c.globalAlpha=(strand===0?.27:.09)*strength;c.lineWidth=strand===0?1.15:.65;c.stroke();
    }
    if(!preview){
      const direction=s.riding?.nestId===n.id?s.riding.direction:s.phase==="out"?1:-1;
      const clock=v.reduced?0:s.time;
      for(let j=0;j<29;j++){
        const u=(((j*71.67+clock*63*direction)%880)+880)%880-440;
        const p=TideSim.flowPoint(n,u),offset=(random(j+290)-.5)*45;
        const fade=Math.min(1,(440-Math.abs(u))/80);
        c.globalAlpha=(.18+random(j+143)*.37)*strength*fade;
        c.fillStyle=color;c.beginPath();
        c.ellipse(p.x-p.ty*offset,p.y+p.tx*offset,1.5+random(j)*2,.55,Math.atan2(p.ty,p.tx),0,tau);c.fill();
      }
    }
    c.restore();
  }
  function world(c,s,v){
    for(const n of s.nests)if(n.voice!==null)drawCurrent(c,s,v,n);
    if(s.targetNest>=0&&s.cargo.length){
      const n=s.nests[s.targetNest],intent=TideSim.intent(s);
      drawCurrent(c,s,v,{...n,voice:intent.voiceId,color:s.schools[intent.voiceId]?.color,flowX:intent.headingX,flowY:intent.headingY},true);
    }
    for(const h of s.hazards){
      if(h.x<v.left-650||h.x>v.left+W+650)continue;
      if(h.kind==="bell")drawBell(c,h,s.time);
      else if(h.kind==="rib")drawRib(c,h,s.time);
      else drawEye(c,h,s.time);
    }
  }
  function foreground(c,s,v){
    for(const [worldX,sz,id] of terrain){
      const xx=(worldX-v.left)*1.06-40;
      if(xx< -310||xx>W+310)continue;
      const width=315*sz,height=224*sz;
      sprite(c,reefs[id],xx+30,H+height*.20,width,height);
    }
    if(s.time<lastClock)effects.length=0;lastClock=s.time;
    for(let i=effects.length-1;i>=0;i--){
      const e=effects[i], f=(s.time-e.t)/e.duration;
      if(f>=1){effects.splice(i,1);continue;}
      const x=e.x-v.left, y=e.y, p=Math.max(0,f);
      c.save();c.globalAlpha=(1-p)*.88;
      if(e.type==="plant"||e.type==="wake"||e.type==="echo"){
        ring(c,x,y,12+135*p,e.color,1.4);
        for(let j=0;j<13;j++){
          const a=j*tau/13+p*.24;
          const r=12+(52+random(j)*60)*p;
          const xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r;
          c.beginPath();c.ellipse(xx,yy,1.6+1.1*(1-p),1.3,a,0,tau);c.fillStyle=e.color;c.fill();
        }
      }else if(e.type==="hit"){ring(c,x,y,12+75*p,e.color,2.5);}
      else{ring(c,x,y,8+63*p,e.color,1.4,.63);}
      c.restore();
    }
  }
  function events(s,items){
    for(const e of items){
      if(!["plant","wake","take","echo","burst","sling","hit"].includes(e.type))continue;
      effects.push({...e,t:s.time,duration:e.type==="wake"?2.3:e.type==="plant"?1.45:.72,color:e.type==="hit"?"#ffab84":s.schools[e.id]?.color||"#fae1bf"});
    }
  }
  window.TideStage={background,world,foreground,events,ready:()=>[...plates,...creatures,...reefs].every(imageReady)};
})();
