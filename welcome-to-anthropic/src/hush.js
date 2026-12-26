// Busy on the other side of the door. This first glimpse needs no downloads,
// game clock or sound. Stop painting the instant the street is ready.
(() => {
  const wait=document.getElementById('wait'), c=document.getElementById('hush');
  const g=c.getContext('2d');
  if(!g)return;
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seed=347194, frame=0, start=0, painted=0, knock=-10, follow=0, aim=0;
  const R=()=>((seed=seed*16807%2147483647)/2147483647);
  const W=c.width=1440,H=c.height=860,D=357,L=391,A=720-L,B=720+L;
  const floor=document.createElement('canvas'); floor.width=W; floor.height=H;
  const p=floor.getContext('2d');
  const fill=(x,y,w,h,col)=>{p.fillStyle=col;p.fillRect(x,y,w,h);};
  const grad=(y,h,...colors)=>{
    const q=p.createLinearGradient(0,y,0,y+h);
    colors.forEach(([k,col])=>q.addColorStop(k,col));
    return q;
  };
  // A lit threshold, dust and a very long way across the floor.
  const light=(x,y,w,h,col)=>{
    p.save();p.translate(x,y);p.scale(w,h);
    const q=p.createRadialGradient(0,0,0,0,0,1);
    q.addColorStop(0,col);q.addColorStop(1,'#0000');fill(-1,-1,2,2,q);
    p.restore();
  };
  light(720,D,660,345,'#44190f');
  light(720,D,534,128,'#ad491c');
  for(const x of [A-5,B]){
    light(x,D,21,382,'#65210c');
    fill(x,0,3,D,grad(0,D,[0,'#0000'],[.42,'#66361716'],[1,'#db7641']));
    fill(x-4,0,2,D,grad(0,D,[0,'#0000'],[1,'#ff914530']));
  }
  for(let x=A+5;x<B-4;x+=8+R()*19)fill(x,0,1+R()*4,D,grad(0,D,[0,'#0000'],[1,'#210f0845']));
  fill(0,D,W,H,'#0d0401');
  p.save(); p.beginPath();p.moveTo(A,D);p.lineTo(B,D);p.lineTo(W+200,H);p.lineTo(-200,H);p.clip();
  fill(0,D,W,H,grad(D,H-D,[0,'#ffdd9d'],[.017,'#ffa450'],[.06,'#b9672f'],[.24,'#692a13'],[.67,'#391709'],[1,'#2a120a']));
  for(let i=0;i<8400;i++){
    const v=R()**1.5,y=D+v*(H-D),x=R()*W,l=(3+100*R())*(.4+v);
    fill(x,y,l,(.24+.68*R())*(v+.85),R()<.5?'#1905004a':'#ffa5561e');
  }
  for(let i=-9;i<=9;i++){
    const x=103*i+58;
    p.beginPath();p.moveTo(720+x-.9,D);p.lineTo(720+x+.4,D);
    p.lineTo(720+x*4+4,H);p.lineTo(720+x*4-4,H);
    p.fillStyle='#120600bc';p.fill();
  }
  for(const h of [18,50,102,203,379]){
    fill(0,D+h,W,1+h*.009,'#190800cc');
    fill(0,D+h+1+h*.009,W,.6+h*.005,'#ffd69e32');
  }
  for(let i=0;i<300;i++)fill(A-126+R()*(L*2+252),D+R()**2*225,R()*3,R()*1.7,'#fff5ce70');
  p.restore();
  fill(A,D-10,L*2,11,grad(D-10,11,[0,'#e97132'],[.15,'#ffde9f'],[.55,'#fffbe8'],[1,'#ffefd2']));
  fill(A,D-12,L*2,1,'#ffb960');
  fill(0,D+1,W,H-D,grad(D,H-D,[0,'#0000'],[.05,'#0000'],[.46,'#0007'],[1,'#000']));
  fill(0,0,W,D,grad(0,D,[0,'#000'],[.15,'#000d'],[1,'#0000']));
  const vignette=p.createRadialGradient(720,D,280,720,D,712);
  vignette.addColorStop(0,'#0000');vignette.addColorStop(.66,'#0005');vignette.addColorStop(1,'#000');
  fill(0,0,W,H,vignette);
  function foot(x,r,lift) {
    const end=Math.min(1,Math.max(0,(L+11-Math.abs(x))/25));
    if(end<=0||lift>.95)return;
    const w=(17-5*lift)*r,s=x+720, tip=s+x*1.18;
    g.save();
    g.globalAlpha=end*(1-lift);
    g.fillStyle=shade;
    g.beginPath();g.moveTo(s-w,D-10);g.lineTo(s+w,D-10);
    g.lineTo(tip+w*3.4,D+293);g.lineTo(tip-w*3.4,D+293);g.fill();
    // The turn of a boot.
    g.fillStyle='#210c04';
    g.beginPath();g.roundRect(s-w,D-10,w*2,12,3);g.fill();
    g.restore();
  }
  const shade=g.createLinearGradient(0,D-9,0,D+294);
  shade.addColorStop(0,'#0d0301');shade.addColorStop(.07,'#100401fa');
  shade.addColorStop(.49,'#0d030180');shade.addColorStop(1,'#0000');
  function pair(x,t,steps,r=1) {
    for(const d of [-1,1]){
      const k=Math.max(0,Math.sin(t+d*Math.PI/2))*steps;
      foot(x+31*d*r-12*steps*Math.cos(t+d*Math.PI/2),r,k);
    }
  }
  const clip=x=>Math.max(0,Math.min(1,x));
  function draw(ms){
    if(wait.hidden||wait.dataset.stop){frame=0;return;}
    if(!still)frame=requestAnimationFrame(draw);
    if(ms-painted<30&&!still)return;
    painted=ms;
    const t=still?5:(ms-start)*.001,beat=t-knock;
    follow+=(aim-follow)*.12;
    g.drawImage(floor,0,0);
    const jump=clip((.78-beat)*7)*clip(beat*17);
    // More and more pairs hurry into line. They were expecting someone.
    for(const [i,j] of [0,-1,1,-2,2,-3,3].entries()){
      const dir=i%2?-1:1,stop=t-1.3-i*.65;
      const travel=clip(-stop/1.19);
      const hesitate=t>8?clip(Math.sin(t*1.75+2*j)-.69)*3:0;
      const X=j*112+dir*travel*(475-Math.abs(j)*110)+follow*7+Math.sin(t*4+i)*hesitate*5;
      if(j===0)pair(X,t*15,Math.max(jump,clip(travel*6),hesitate*.22),.94);
      else pair(X+dir*jump*820,t*16+i,Math.max(clip(travel*6),hesitate*.6),.83+.09*Math.sin(i*3));
    }
    if(t>6)pair(((t-6)*364)%1700-720,t*17,1,.80);
  }
  function play(){
    if(frame||wait.hidden||wait.dataset.stop)return;
    start=performance.now();painted=0;knock=-10;
    frame=requestAnimationFrame(draw);
  }
  addEventListener('pointermove',e=>{if(frame)aim=e.clientX/innerWidth*2-1;});
  addEventListener('pointerdown',()=>{if(frame&&!still)knock=(performance.now()-start)*.001;});
  new MutationObserver(play).observe(wait,{attributes:true,attributeFilter:['hidden']});
  play();
})();
