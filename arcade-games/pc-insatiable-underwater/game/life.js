/* The inhabitants of the trench, in world coordinates. */
(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const palette = ["#ffc473", "#83ead8", "#ff989b", "#99caff", "#e6b7f6", "#f7e78f"];
  const sprites = new Map();
  const artRoot = document.currentScript?.src
    ? new URL("../art/", document.currentScript.src)
    : new URL("art/", document.baseURI);
  function loadArt(name) {
    const im = new Image();
    im.src = new URL(name + ".webp", artRoot).href;
    return im;
  }
  const rayArt = loadArt("ray");
  const pupArt = loadArt("pup");
  const shoalArt = loadArt("shoals");
  const closedLily = loadArt("lily-closed");
  const openLily = loadArt("lily-open");
  const homeShell = loadArt("shell-home");
  const cradleShell = loadArt("shell-cradle");
  const blooms = new WeakMap();
  const trail = [];
  let lastTime = -1;
  let lastX = 0;
  let lastY = 0;

  function randomUnit(a) {
    const n = Math.sin(a * 731.79 + 17.22) * 43758.5453;
    return n - Math.floor(n);
  }

  function cached(key, w, h, painter, density = 1.35) {
    if (sprites.has(key)) return sprites.get(key);
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(w * density);
    canvas.height = Math.ceil(h * density);
    const c = canvas.getContext("2d");
    c.scale(density, density);
    c.translate(w / 2, h / 2);
    painter(c);
    const result = { canvas, w, h };
    sprites.set(key, result);
    return result;
  }

  function stamp(c, sprite, x = 0, y = 0, scale = 1) {
    const w = sprite.w * scale, h = sprite.h * scale;
    c.drawImage(sprite.canvas, x - w / 2, y - h / 2, w, h);
  }

  function ellipse(c, x, y, rx, ry, color, tilt = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, tilt, 0, TAU);
    c.fillStyle = color;
    c.fill();
  }

  function stroke(c, path, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(path);
  }

  function grad(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    for (const [p, color] of stops) g.addColorStop(p, color);
    return g;
  }

  function glow(c, x, y, rx, ry, color, strength) {
    const sprite = cached("halo" + color, 80, 80, t => {
      const g = t.createRadialGradient(0, 0, 0, 0, 0, 40);
      g.addColorStop(0, color + "aa");
      g.addColorStop(.24, color + "6a");
      g.addColorStop(.60, color + "26");
      g.addColorStop(1, color + "00");
      t.fillStyle = g;
      t.fillRect(-40, -40, 80, 80);
    }, 1);
    c.save();
    c.globalAlpha *= strength;
    c.drawImage(sprite.canvas, x-rx, y-ry, rx*2, ry*2);
    c.restore();
  }

  function wing(c, sign, flap, far) {
    const tipX = (far ? -53 : -45) + 10 * flap;
    const tipY = sign * ((far ? 38 : 57) + (far ? 13 : 19) * flap);
    const leadingX = far ? 3 : 8;
    const fan = new Path2D();
    fan.moveTo(32, sign*4);
    fan.bezierCurveTo(20, sign*11, leadingX, tipY*.58, tipX, tipY);
    fan.bezierCurveTo(tipX+2, tipY*.79, -35, tipY*.56, -33, tipY*.40);
    fan.bezierCurveTo(-30, tipY*.27, -33, sign*10, -48, sign*6);
    fan.bezierCurveTo(-27, sign*1, 0, -sign*6, 32, sign*4);
    const skin = grad(c, -20, tipY, 3, sign*2, far ?
      [[0,"#d8d6b4"],[.15,"#92b6b3"],[.4,"#578a92"],[.76,"#28525e"],[1,"#112e3c"]] :
      [[0,"#fff1cf"],[.13,"#d9ddc6"],[.36,"#8ebfbb"],[.59,"#649798"],[.86,"#65878a"],[1,"#c0cdb8"]]);
    c.fillStyle = skin;
    c.fill(fan);
    stroke(c, fan, "#132b34", 2.4);
    c.save();
    c.clip(fan);
    for (let n=0; n<34; n++) {
      const k = n/33, line = new Path2D();
      const endX = tipX + (1-k)*17;
      const endY = sign*6 + (tipY-sign*6)*k;
      line.moveTo(21-k*13, sign*(2+k*4));
      line.bezierCurveTo(-1, sign*3+endY*.42, -25, endY*.63, endX-5, endY);
      stroke(c, line, n%3===0 ? "rgba(237,232,195,.46)" : "rgba(17,52,62,.31)", n%3===0 ? .68 : .45);
    }
    for (let i=0;i<(far?34:67);i++) {
      const x = -49+randomUnit(i+13)*80, y = sign*(6+randomUnit(i+94)*62);
      const radius = .4 + randomUnit(i+320)*1.35;
      ellipse(c,x,y,radius*1.8,radius, i%4 ? "rgba(35,69,77,.48)" : "rgba(250,239,198,.8)", sign*.65);
    }
    const edge = new Path2D();
    edge.moveTo(30,sign*4);
    edge.bezierCurveTo(16,sign*12,leadingX-1,tipY*.59,tipX,tipY);
    stroke(c, edge, far?"#cad6bc":"#fff0c6",far?2.4:3.4);
    c.restore();
  }

  function manta(frame) {
    return cached("ray"+frame, 148, 166, c => {
      const flap = Math.sin(frame/32*TAU);
      c.lineCap = "round";
      c.lineJoin = "round";
      wing(c, 1, flap, true);
      const rear = new Path2D("M-51 2 Q-38 -4 -18 -9 Q-1 -12 17 -10 Q33 -11 39 -4 Q45 1 36 7 Q22 14 -6 10 Q-35 9 -51 2Z");
      c.fillStyle = grad(c,0,-11,0,13,[[0,"#efdfba"],[.26,"#adbbb0"],[.49,"#668d92"],[.72,"#294d59"],[1,"#0b2834"]]);
      c.fill(rear);
      stroke(c,rear,"#153541",2.4);
      wing(c,-1,flap,false);
      const back = new Path2D("M-47 2 C-35 -3 -31 -6 -20 -7 C-3 -11 9 -13 24 -10 C30 -9 34 -7 39 -2 C33 5 18 8 2 7 C-13 7 -32 2 -47 2Z");
      c.fillStyle = grad(c,4,-11,2,8,[[0,"#fbefcf"],[.16,"#eddec3"],[.34,"#b5cbbd"],[.6,"#769fa0"],[.83,"#52787e"],[1,"#c2d7bf"]]);
      c.fill(back);
      for (let n=0;n<39;n++) {
        const x=-31+randomUnit(n+22)*53;
        const y=-4.6+randomUnit(n+141)*7.5;
        ellipse(c,x,y,1+randomUnit(n+112)*1.3,.65,n%3?"#46727a":"#e5e4c7",-.28);
      }
      const spine=new Path2D("M-43 2 C-22 1 -10 -6 13 -6");
      stroke(c,spine,"#dfdac2",1.3);
      const lobes = new Path2D("M27 -8 C34 -12 41 -14 47 -12 C49 -11 47 -9 46 -9 C42 -11 39 -6 34 -3 M25 5 C32 3 35 5 42 1 C45 0 48 -1 48 0 C46 4 39 8 35 10 Q27 11 23 8");
      c.fillStyle="#c7d6be";
      c.fill(lobes);
      stroke(c,lobes,"#294956",1.2);
      const marks=new Path2D("M26 7 Q34 7 39 3 M18 8 Q16 11 11 11 M14 8 Q12 10 8 10 M10 8 Q8 10 5 10");
      stroke(c,marks,"#102d3a",1.1);
      ellipse(c,29,-4.2,5.4,3.3,"#42616a",-.28);
      ellipse(c,30,-4.7,2.9,2.5,"#f6dbaa");
      ellipse(c,30.6,-4.8,1.6,1.7,"#193039");
      ellipse(c,31.1,-5.5,.7,.7,"#fffbe6");
      const shoulder = new Path2D("M12 -8 Q19 -13 23 -10 Q19 -9 16 -4");
      stroke(c,shoulder,"#f3e9bf",1.4);
    }, 1.7);
  }

  function paintedManta(frame,child) {
    return cached((child?"paintedPup":"paintedRay")+frame, 248, 154, c=>{
      const phase=frame/32*TAU;
      const skin=child?pupArt:rayArt;
      const w=skin.naturalWidth,h=skin.naturalHeight;
      const split=Math.round(w*(child?.3:.425)), axis=h*(child?.50:.481);
      const width=child?176:228,ratio=width/w;
      const x0=-width/2, y0=-axis*ratio;
      // The whiplash travels toward the tail tip. Its root stays welded to the spine.
      const tailSections=36;
      for(let i=0;i<tailSections;i++){
        const sx=Math.round(split*i/tailSections);
        const sw=Math.round(split*(i+1)/tailSections)-sx;
        const distal=1-(i+.5)/tailSections;
        const dy=Math.sin(phase*1.0-distal*4.0)*7.6*distal*distal;
        c.drawImage(skin,sx,0,sw,h,x0+sx*ratio,y0+dy,sw*ratio+.14,h*ratio);
      }
      // The two fins lag independently and flex progressively away from the spine.
      const rowCount=100;
      function projection(sy) {
        const v=(sy-axis)/(h*.5), flex=Math.abs(v);
        const flap=Math.sin(phase-flex*.95+(v<0?.21:-.16));
        return [(1.3+8.9*flap)*flex*flex, (sy-axis)*ratio*(1+(.20*flap-.075)*flex)];
      }
      for(let i=0;i<rowCount;i++){
        const sy=Math.floor(i*h/rowCount), ey=Math.floor((i+1)*h/rowCount);
        const [dx,dy]=projection(sy), [,endY]=projection(ey);
        c.drawImage(skin,split,sy,w-split,ey-sy,x0+split*ratio+dx,dy,
          (w-split)*ratio,endY-dy+.12);
      }
    }, 1.75);
  }

  function drawRay(c, x,y,angle, time, scale, voices, burst, child=false) {
    c.save();
    c.translate(x,y);
    // Mirror around the vertical axis on a left turn to keep the dorsal surface above water.
    const facing = Math.cos(angle) < 0 ? -1 : 1;
    c.rotate(facing>0 ? angle : angle-Math.PI);
    c.scale(facing*scale,scale*(.42+.58*Math.abs(Math.cos(angle))));
    const wave = Math.sin(time*4 + (child?1:0));
    const tail = new Path2D();
    tail.moveTo(-34,2);
    tail.bezierCurveTo(-60,1,-64,6+wave*6,-85,6+wave*7);
    tail.bezierCurveTo(-107,8+wave*9,-112,-2-wave*9,-132,-3-wave*10);
    c.lineCap="round";
    const skin=child?pupArt:rayArt;
    const painted=skin.complete && skin.naturalWidth>0;
    if(!painted){
      stroke(c,tail,"#183c48",3.6);
      stroke(c,tail,"#a3bfb5",1.75);
    }
    const filament = new Path2D();
    filament.moveTo(-43,4);
    filament.bezierCurveTo(-65,5,-68,11+wave*6,-86,11+wave*6);
    if(!painted)stroke(c,filament,"rgba(236,222,183,.57)",.85);
    const t = time*(burst>0 ? 6 : 3.5)+(child?1.8:0);
    const frame = Math.floor((t/TAU%1+1)%1*32);
    glow(c,2,0,59,27,child?"#b4e6e1":"#cadcbd",child?.26:.19);
    if(painted)stamp(c,paintedManta(frame,child),child?-12:-31,0);
    else stamp(c,manta(frame));
    if (child && !painted) {
      const collar = new Path2D("M9 -8 Q3 -2 8 6 M4 -7 Q-3 -2 2 5");
      stroke(c,collar,"rgba(249,225,169,.73)",1.65);
    }
    for (let i=0;i<voices.length;i++) {
      const color=voices[i];
      const pulse=.5+.5*Math.sin(time*(2+i*.31)+i);
      const px=12-i*8, py=1+Math.sin(i)*2;
      glow(c,px,py,17,11,color,.6+pulse*.35);
      const vein=new Path2D();
      const side=i%2?-1:1;
      const length=14+(i%3)*2+3*wave;
      vein.moveTo(px+9,py-1);
      vein.quadraticCurveTo(px+3,py+side*5,px-10,py+side*length);
      stroke(c,vein,color+"8c",1.45);
      for(let j=0;j<4;j++){
        const u=(j+.3)/4;
        ellipse(c,px+8-u*(17+u*2),py+side*length*u*u,
          1.3+.4*pulse,1,color);
      }
      ellipse(c,px,py,2.8,1.4,color,-.28);
      ellipse(c,px,py,.9,.7,"#fff6db");
    }
    c.restore();
  }

  function animal(type, color) {
    if(shoalArt.complete && shoalArt.naturalWidth){
      return cached("paintedFish"+type+color,62,50,c=>{
        const boxes=[[0,18,584,357],[590,0,593,405],[1188,54,586,318],
          [0,563,594,161],[606,425,540,461],[1181,501,593,286]];
        const [x,y,w,h]=boxes[type], k=shoalArt.naturalWidth/1774;
        const sw=43,sh=sw*h/w;
        if(color==="#798e93")c.filter="grayscale(.94) saturate(.3) brightness(.72)";
        c.drawImage(shoalArt,x*k,y*k,w*k,h*k,-sw/2,-sh/2,sw,sh);
      });
    }
    return cached("fish"+type+color,60,46,c=>{
      c.lineCap="round";
      const body=new Path2D();
      if(type===0 || type===5) {
        body.moveTo(16,0);
        body.bezierCurveTo(9,-7,0,-8,-11,-2);
        body.lineTo(-20,-7);body.lineTo(-17,0);body.lineTo(-20,7);body.lineTo(-10,2);
        body.quadraticCurveTo(5,10,type===5?13:16,2);body.closePath();
      } else if(type===1) {
        body.moveTo(18,-1);body.bezierCurveTo(4,-12,-5,-7,-11,-1);
        body.bezierCurveTo(-14,1,-19,-2,-22,-5);body.quadraticCurveTo(-21,4,-11,5);
        body.bezierCurveTo(-2,6,4,3,19,0);body.closePath();
      } else if(type===2) {
        body.moveTo(15,-1);body.quadraticCurveTo(11,-7,0,-7);
        body.lineTo(-8,-11);body.lineTo(-10,-6);body.lineTo(-16,-5);body.lineTo(-12,0);
        body.quadraticCurveTo(-11,6,2,6);body.quadraticCurveTo(9,6,15,-1);
      } else if(type===3) {
        body.moveTo(22,-1);body.quadraticCurveTo(3,-7,-13,-2);
        body.lineTo(-21,-6);body.lineTo(-18,0);body.lineTo(-20,5);body.lineTo(-12,1);
        body.quadraticCurveTo(7,5,16,1);body.closePath();
      } else {
        body.moveTo(15,0);body.quadraticCurveTo(5,-18,-3,-11);body.quadraticCurveTo(-9,-4,-12,-1);
        body.lineTo(-18,-6);body.lineTo(-17,6);body.lineTo(-11,2);body.quadraticCurveTo(-2,14,8,6);body.closePath();
      }
      c.fillStyle=grad(c,0,-8,0,8,[[0,color],[.38,"#648688"],[.53,"#234959"],[.81,color],[1,"#f2e4c5"]]);
      c.fill(body);
      stroke(c,body,color,1.0);
      const lines = new Path2D();
      if(type===2){
        for(let k=0;k<5;k++){lines.moveTo(-9,-3+k*1.6);lines.quadraticCurveTo(-17,1+k*2,-23-k%2,4+k*2);}
      }
      if(type===1){
        for(let k=0;k<5;k++){lines.moveTo(-7+k*4,2);lines.lineTo(-11+k*4,8-k*.5);}
      }
      if(type===5){lines.moveTo(8,-4);lines.quadraticCurveTo(9,-17,17,-12);ellipse(c,17,-12,1.5,1.5,color);}
      for(let k=0;k<5;k++){lines.moveTo(-9+k*3,-2);lines.quadraticCurveTo(-6+k*3,-1,-7+k*3,2);}
      stroke(c,lines,color,.8);
      ellipse(c,10,-1.9,1.75,1.55,"#f6eed3");
      ellipse(c,10.3,-2,1,1,"#163137");
    });
  }

  function drawSchool(c,school,s) {
    const t=s.time, id=school.id, color=school.color || palette[id%6], type=id%6;
    const live=school.status==="wild";
    const draw=s.feeding && s.feedTarget===id && live;
    const dx=s.x+Math.cos(s.angle)*57-school.x, dy=s.y+Math.sin(s.angle)*57-school.y;
    const count=live?19:5;
    const eager=draw?Math.min(1,Math.max(0,school.draw ?? s.feedProgress ?? .5)):0;
    const dim="#798e93";
    const image=animal(type,live?color:dim);
    c.save();
    c.translate(school.x,school.y);
    glow(c,0,0,76,41,live?color:dim,live?.31:.13);
    for(let i=0;i<count;i++){
      const seed=id*41+i;
      const p=t*.55+id*.91+(i%5)*.12;
      const weave=t*(.8+randomUnit(seed+14)*.35)+randomUnit(seed+19)*TAU;
      // Each fish holds a slightly different place in a turning, tapered school.
      const row=(randomUnit(seed+28)-.5)*112;
      const spread=(1-Math.abs(row)/75)*36;
      let x=row+Math.sin(p)*11+Math.sin(weave)*5;
      let y=row*-.17+(randomUnit(seed+7)-.5)*spread+Math.cos(weave)*4;
      let a=Math.atan2(Math.cos(p*1.3)*.21,Math.cos(p))+.12*Math.sin(weave);
      if(!live){x*=.68; y=y*.55+8; a=Math.PI+.08*Math.sin(p);}
      if(draw){
        const slide=Math.min(1,eager*(.84+.38*randomUnit(seed)));
        x=x*(1-slide)+dx*slide; y=y*(1-slide)+dy*slide+Math.sin(slide*Math.PI)*Math.cos(p+i)*12;
        a=Math.atan2(dy-y,dx-x);
      }
      const size=(.32+randomUnit(seed+67)*.35)*(live?1:.77);
      c.save(); c.translate(x,y);
      const face=Math.cos(a)<0?-1:1;
      c.rotate(face>0?a*.64:(a-Math.sign(a)*Math.PI)*.64);c.scale(face,1);
      c.globalAlpha=live?.83+Math.sin(i)*.12:.52;
      if(live && i%3===0)glow(c,0,0,17,9,color,.35);
      stamp(c,image,0,0,size);c.restore();
    }
    if(live){
      // A tiny matching lantern moves with each school, readable against bright cliffs.
      for(let j=0;j<6;j++){
        const p=t*(.37+.03*j)+j*2.4;
        const x=Math.sin(p)*55,y=Math.cos(p*1.4)*26;
        ellipse(c,x,y,1.1,.85,color);
      }
    }
    c.restore();
  }

  function nursery(id,color,active) {
    return cached("nest"+id+color+active,190,180,c=>{
      const tint=active?color:"#bdc2af", vein=active?color:"#8bafb0";
      c.lineJoin="round"; c.lineCap="round";
      // A stalked crinoid. The open crown stays centered on the actual offering point.
      for(let j=0;j<7;j++){
        const p = new Path2D(), ox=(j-3)*3;
        p.moveTo(ox*.5,12);
        p.bezierCurveTo(ox+4,32,ox-7,50,ox*1.4,64);
        p.quadraticCurveTo(ox*2,69,ox*3.5+(j%2?3:-3),72+j%3*1.7);
        stroke(c,p,"#132e38",4.2);stroke(c,p,j%2?"#6f8e89":"#afada0",1.8);
      }
      for(let j=0;j<12;j++) {
        const yy=17+j*3.7;
        ellipse(c,Math.sin(yy*.055)*3,yy,6.7-j*.2,1.4,"#889f98");
      }
      for(let j=0;j<19;j++){
        const u=j/18, a=(-161+142*u)*Math.PI/180, len=active?43+randomUnit(id*53+j)*21:17+randomUnit(id*43+j)*9;
        const dx=Math.cos(a)*len,dy=Math.sin(a)*len;
        const sx=Math.cos(a)*7,sy=5;
        const branch=new Path2D();
        branch.moveTo(sx,sy);
        branch.quadraticCurveTo(dx*.73,dy*.29,dx,dy);
        stroke(c,branch,"#17373d",3.5);
        stroke(c,branch,tint,1.35);
        for(let k=2;k<10;k++){
          const v=k/10;
          const cx=sx*(1-v)*(1-v)+2*(1-v)*v*dx*.73+v*v*dx;
          const cy=sy*(1-v)*(1-v)+2*(1-v)*v*dy*.29+v*v*dy;
          const w=(active?5:2.8)*Math.sin(v*Math.PI)+.8;
          const tuft=new Path2D();
          tuft.moveTo(cx+w*Math.sin(a)-Math.cos(a)*2,cy-w*Math.cos(a)-Math.sin(a)*2);
          tuft.quadraticCurveTo(cx+w,cy,cx,cy);
          tuft.lineTo(cx-w*Math.sin(a)-Math.cos(a)*2,cy+w*Math.cos(a)-Math.sin(a)*2);
          stroke(c,tuft,vein,active?1:.65);
        }
        if(active)ellipse(c,dx,dy,1.35,1.5,"#f6e9c7");
      }
      // Whelk-like receptacle with a dark aperture and engraved growth ribs.
      const cup=new Path2D("M-19 -2 Q-17 8 -10 14 Q-4 23 1 23 Q7 24 13 12 Q19 4 19 -2 Q8 3 0 1 Q-12 3 -19 -2Z");
      c.fillStyle=grad(c,-18,0,18,8,[[0,"#324e56"],[.23,"#a2a598"],[.43,"#d7ceb0"],[.57,"#6e8782"],[1,"#233f4b"]]);
      c.fill(cup);stroke(c,cup,"#26434a",1.4);
      for(let j=-3;j<=3;j++){
        const p=new Path2D();p.moveTo(j*4.9,2);p.quadraticCurveTo(j*4.6,10,j*.8,20);
        stroke(c,p,"#516a6a",.95);
      }
      ellipse(c,0,-1,19,5.4,active?color:"#c7c9ae");
      ellipse(c,0,-1,15.5,3.5,"#12313b");
      ellipse(c,-2,-.4,10.5,1.4,active?color:"#749392");
    });
  }

  function drawTethers(c,nest,time) {
    const top=nest.id===1 || nest.id===5;
    const run=top?-(nest.y+45):(848-nest.y);
    const start=top?12:43;
    c.save();c.translate(nest.x,nest.y);c.lineCap="round";
    for(let j=0;j<(top?3:4);j++){
      const side=top?(j%2?1:-1):1;
      const phase=nest.id*2.7+j*1.9;
      const bend=side*(8+randomUnit(phase+17)*23);
      const spread=side*(top?78+j*26:(j-1.8)*14);
      const startX=top?side*18:(j-1.5)*3.0;
      function point(u){
        const x=startX+spread*u+Math.sin(phase+u*8+time*.28)*bend*Math.sin(Math.PI*u);
        return [x,start+run*u];
      }
      const cord=new Path2D();cord.moveTo(startX,start);
      for(let k=1;k<=18;k++)cord.lineTo(...point(k/18));
      stroke(c,cord,top?"rgba(31,59,55,.49)":"rgba(32,63,53,.68)",2.3);
      stroke(c,cord,"rgba(142,151,109,.49)",.85);
      for(let k=1;k<10;k++){
        const u=k/11, [x,y]=point(u);
        const leaf=new Path2D();leaf.moveTo(x,y);
        leaf.bezierCurveTo(x+6*side,y-4,x+13*side,y-7,x+16*side,y-14);
        leaf.quadraticCurveTo(x+11*side,y-4,x,y);
        c.fillStyle="rgba(108,131,91,.47)";c.fill(leaf);
      }
    }
    c.restore();
  }

  function drawNest(c,nest,s) {
    const active=nest.voice!=null && nest.voice>=0;
    const voice=active?s.schools.find(f=>f.id===nest.voice):null;
    const color=voice?.color || palette[(active ? nest.voice : nest.id)%6] || palette[0];
    const targeted=s.targetNest===nest.id && s.cargo.length && !active;
    const t=s.time, x=nest.x,y=nest.y;
    drawTethers(c,nest,t);
    let observed=blooms.get(nest);
    if(!observed){observed={voice:nest.voice,plantedAt:-20};blooms.set(nest,observed);}
    if(observed.voice!==nest.voice){observed.voice=nest.voice;observed.plantedAt=t;}
    const bloom=active?Math.min(1,Math.max(0,(t-observed.plantedAt)/.66)):0;
    if(active)glow(c,x,y-14,85,86,color,bloom*(.38+.09*Math.sin(t*2+nest.id)));
    else glow(c,x,y,38,34,"#b8dcce",.19);
    c.save();c.translate(x,y);c.transform(1,0,Math.sin(t*(active?.71:.36)+nest.id)*.027,1,0,0);
    if(closedLily.complete && closedLily.naturalWidth && openLily.complete && openLily.naturalWidth){
      c.save();
      if(bloom<1){
        c.globalAlpha=1-bloom;
        c.drawImage(closedLily,-32,-21,64,90);
      }
      if(bloom>0){
        c.globalAlpha=bloom;
        const flower=cached("flower"+color,145,123,g=>{
          let hue=0;
          const rgb=[1,3,5].map(offset=>parseInt(color.slice(offset,offset+2),16)/255);
          const max=Math.max(...rgb), delta=max-Math.min(...rgb);
          if(delta){
            if(max===rgb[0])hue=(rgb[1]-rgb[2])/delta;
            else if(max===rgb[1])hue=2+(rgb[2]-rgb[0])/delta;
            else hue=4+(rgb[0]-rgb[1])/delta;
          }
          g.filter="hue-rotate("+Math.round(hue*60-39)+"deg) saturate(.82)";
          g.drawImage(openLily,-72.5,-61.5,145,123);
        });
        const width=(.46+.54*bloom)*(1+.018*Math.sin(t*1.4+nest.id));
        c.scale(width,.53+.47*bloom);
        stamp(c,flower,0,1);
      }
      c.restore();
    }else stamp(c,nursery(nest.id,color,active));
    if(active)for(let j=0;j<8;j++) {
      const life=(t*.18+randomUnit(nest.id*34+j))%1;
      c.globalAlpha=Math.sin(life*Math.PI)*.8;
      ellipse(c,Math.sin(life*5+j*3)*18*(1+life),-life*64,1.3,1.8,color,.4);
    }
    c.restore();
    if(targeted){
      const carried=s.schools.find(f=>f.id===s.cargo[0])?.color || palette[0];
      const dx=s.x-x,dy=s.y-y;
      const thread=new Path2D();thread.moveTo(s.x,s.y);thread.quadraticCurveTo(x+dx*.65,y+dy*.42-20,x,y);
      stroke(c,thread,carried+"92",1.3);
      for(let i=0;i<4;i++){
        const p=(t*.75+i/4)%1;
        const ox=(1-p)*(1-p)*dx+2*(1-p)*p*dx*.65;
        const oy=(1-p)*(1-p)*dy+2*(1-p)*p*(dy*.42-20);
        ellipse(c,x+ox,y+oy,1.8,1.5,carried);
      }
      glow(c,x,y,25,17,carried,.85);
    }
  }

  function shell(far) {
    return cached("shell"+far,280,210,c=>{
      c.lineCap="round"; c.lineJoin="round";
      const edge=far?"#d1aa94":"#d4cbb3";
      const rib=far?"#a08281":"#809d99";
      // Ribbed mermaid's purse with a split valve and curling holdfasts.
      for(let n=0;n<8;n++){
        const sign=n%2?1:-1, x=sign*(15+n*2), y=7+n;
        const toe=new Path2D();
        toe.moveTo(x,y);
        toe.bezierCurveTo(x+sign*22,15+n*2,x+sign*30,-12-n*2,x+sign*(45+n*2),-13+n);
        toe.bezierCurveTo(x+sign*(59+n*2),-14+n,x+sign*(55+n*2),11+n,x+sign*(66+n*2),3+n*2);
        stroke(c,toe,"#19353c",3.4);stroke(c,toe,rib,1.7);
      }
      const outside=new Path2D("M-39 5 C-52 -8 -63 -28 -53 -37 C-39 -52 -3 -38 13 -24 C33 -15 48 -11 47 -2 C54 13 33 28 4 30 C-17 32 -34 21 -39 5Z");
      c.fillStyle=grad(c,-44,-42,28,30,[[0,edge],[.13,"#718987"],[.24,"#294654"],[.55,"#203641"],[.7,"#657c79"],[.81,edge],[1,"#405858"]]);
      c.fill(outside);stroke(c,outside,edge,1.7);
      for(let j=0;j<26;j++){
        const p=new Path2D(), u=j/25;
        p.moveTo(-48+u*53,-33+u*10);
        p.bezierCurveTo(-55+u*72,-18,-47+u*83,7,-24+u*62,21-u*3);
        stroke(c,p,j%3===0?edge:rib,j%3===0?1.5:.7);
      }
      const inside=new Path2D("M-37 -12 C-14 -18 27 -12 46 -4 C33 9 11 17 -7 17 C-24 16 -34 7 -37 -12Z");
      c.fillStyle=grad(c,0,-14,0,17,[[0,"#152c37"],[.73,"#294149"],[1,edge]]);
      c.fill(inside);stroke(c,inside,edge,2);
      for(let i=0;i<14;i++){
        const p = i/13;
        ellipse(c,-25+p*53,18+Math.sin(p*Math.PI)*6,2,.8,edge,-p*.65);
      }
    });
  }

  function holdfast(far) {
    // Shell weight is carried into the bottom rock by a colony of suspended kelp.
    return cached("holdfast"+far,330,490,c=>{
      c.translate(0,-245);
      c.lineCap="round";
      for(let j=0;j<15;j++){
        const seed=j+(far?69:112);
        const base=(randomUnit(seed+11)-.5)*115;
        const start=(randomUnit(seed+19)-.5)*48;
        const bend=(randomUnit(seed+37)-.5)*66;
        const sway=randomUnit(seed+49)*TAU;
        function point(u){
          return [start*(1-u)+base*u+Math.sin(u*5.8+sway)*bend*Math.sin(Math.PI*u),u*491];
        }
        const stem=new Path2D();stem.moveTo(start,0);
        for(let k=1;k<=40;k++)stem.lineTo(...point(k/40));
        stroke(c,stem,j%3?"rgba(29,57,54,.66)":"rgba(65,77,63,.73)",2.0+randomUnit(seed+77)*2);
        stroke(c,stem,"rgba(155,150,113,.47)",.75);
        for(let k=0;k<18;k++){
          const u=(k+randomUnit(k+seed))*.052, [x,y]=point(u);
          const dir=k%2?1:-1, length=5+randomUnit(k+seed+21)*12;
          const leaf=new Path2D();leaf.moveTo(x,y);leaf.quadraticCurveTo(x+dir*length,y-5,x+dir*length*1.15,y-length*1.6);
          leaf.quadraticCurveTo(x+dir*(length*.6),y-length,x,y);
          c.fillStyle=j%3?"rgba(64,89,67,.61)":"rgba(107,111,70,.59)";
          c.fill(leaf);
        }
      }
    },1);
  }

  function drawShell(c,x,y,s,far) {
    const color=far?"#efa991":"#dde4be";
    const image=far?cradleShell:homeShell;
    stamp(c,holdfast(far),x,y+(far?51:43)+245);
    glow(c,x,y,100,63,color,.27);
    if(image.complete && image.naturalWidth){
      const w=far?170:141, h=w*(image.naturalHeight/image.naturalWidth);
      c.drawImage(image,x-w*.5,y-h*.45,w,h);
    }else stamp(c,shell(far),x,y,far?1.2:.9);
    if(far && s.phase==="out"){
      // The hatchling is already visible when approaching the occupied purse.
      drawRay(c,x+2,y+1,Math.PI-.07,s.time,.37,[],0,true);
    }
    if(!far && s.phase!=="out"){
      for(let k=0;k<3;k++){
        const xx=x-10+k*8, yy=y+4-Math.sin(k)*3;
        glow(c,xx,yy,9,8,color,.6);
        ellipse(c,xx,yy,3.7,2.9,"#dad9b8",-.25);
      }
    }
  }

  function wake(c,s) {
    if(s.time<lastTime || Math.hypot(s.x-lastX,s.y-lastY)>135)trail.length=0;
    if(s.time>lastTime+.023 || !trail.length){
      trail.push({x:s.x,y:s.y,t:s.time,angle:s.angle,burst:s.burst>0});
      lastTime=s.time;lastX=s.x;lastY=s.y;
    }
    while(trail.length && s.time-trail[0].t>1.05)trail.shift();
    if(trail.length<3)return;
    const color=s.schools.find(f=>f.id===s.cargo[0])?.color || "#b3ccc1";
    c.save();c.lineCap="round";
    for(const side of [-1,1]){
      let prior=null;
      for(let j=0;j<trail.length;j++){
        const p=trail[j],age=s.time-p.t;
        const r=side*(16+age*11);
        const xx=p.x-Math.cos(p.angle)*19-Math.sin(p.angle)*r;
        const yy=p.y-Math.sin(p.angle)*19+Math.cos(p.angle)*r;
        if(prior){
          c.globalAlpha=(p.burst?.54:.19)*Math.max(0,1-age);
          c.strokeStyle=color;c.lineWidth=p.burst?2.3:1;
          c.beginPath();c.moveTo(prior[0],prior[1]);c.lineTo(xx,yy);c.stroke();
        }
        prior=[xx,yy];
      }
    }
    c.restore();
  }

  window.TideLife = {
    draw(c,s,view) {
      const visible=x=>x>view.left-190 && x<view.left+view.width+190;
      const homeY=s.startY ?? 410, cradleY=s.cradleY ?? 403;
      if(visible(s.startX))drawShell(c,s.startX-100,homeY+73,s,false);
      if(visible(s.cradleX))drawShell(c,s.cradleX,cradleY,s,true);
      for(const nest of s.nests)if(visible(nest.x))drawNest(c,nest,s);
      for(const school of s.schools)if(visible(school.x))drawSchool(c,school,s);
      wake(c,s);
      const voices=s.cargo.map(id=>s.schools.find(f=>f.id===id)?.color || palette[id%6]);
      drawRay(c,s.x,s.y,s.angle,s.time,1,voices,s.burst);
      if(s.child && visible(s.child.x))
        drawRay(c,s.child.x,s.child.y,s.child.angle,s.time,.59,[],0,true);
    }
  };
})();
