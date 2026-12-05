(function attachPlayerView(root){
  const WIAV=root.WIAV||={};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const midpoint=(a,b,t=.5)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});

  function drawCatchments(ctx,game,camera,width,height){
    const pal=game.stage.palette;
    for(let ci=game.catchments.items.length-1;ci>=0;ci--){
      const c=game.catchments.items[ci];
      const baseY=WIAV.sampleTerrainHeight(game.terrain,c.x,c.z)+.05;
      const center=WIAV.projectPoint(camera,{x:c.x,y:baseY,z:c.z},width,height);
      if(!center||center.depth>145)continue;
      const active=ci===game.catchments.activeIndex,status=c.status;
      const bladeCount=11,open=status==='hydrated'?1:.42+.1*Math.sin(game.elapsed*2+ci);
      ctx.save();
      if(active&&status!=='hydrated'){
        const aura=clamp(center.scale*1.25,10,76);
        const glow=ctx.createRadialGradient(center.x,center.y,0,center.x,center.y,aura);
        glow.addColorStop(0,WIAV.mixColor(pal.water,'#ffffff',.45,.28));
        glow.addColorStop(1,WIAV.mixColor(pal.water,'#ffffff',.2,0));
        ctx.fillStyle=glow;ctx.beginPath();ctx.arc(center.x,center.y,aura,0,Math.PI*2);ctx.fill();
      }
      for(let k=0;k<bladeCount;k++){
        const u=k/(bladeCount-1),a=(u-.5)*Math.PI*1.32,r=4.5*open;
        const p1=WIAV.projectPoint(camera,{x:c.x+Math.sin(a)*r,y:baseY+Math.sin(u*Math.PI)*(status==='hydrated'?3.2:1.7),z:c.z+Math.cos(a)*r},width,height);
        const p2=WIAV.projectPoint(camera,{x:c.x+Math.sin(a+.17)*r*.76,y:baseY+.15,z:c.z+Math.cos(a+.17)*r*.76},width,height);
        if(!p1||!p2)continue;
        ctx.fillStyle=status==='hydrated'?WIAV.mixColor(pal.water,pal.accent,.22,.62):WIAV.mixColor(pal.ground,pal.far,.4,active?.82:.48);
        ctx.beginPath();ctx.moveTo(center.x,center.y);ctx.quadraticCurveTo(p1.x,p1.y,p2.x,p2.y);ctx.closePath();ctx.fill();
      }
      if(active&&status!=='hydrated'){
        const s=clamp(center.scale*.56,7,38);
        ctx.strokeStyle='rgba(255,247,224,.84)';ctx.lineWidth=2;ctx.setLineDash([s*.24,s*.18]);
        ctx.beginPath();ctx.arc(center.x,center.y-s*.42,s*.78,Math.PI*.12,Math.PI*.88);ctx.stroke();ctx.setLineDash([]);
      }
      ctx.restore();
    }
  }

  function drawPlayer(ctx,game,camera,width,height){
    const p=game.player;
    const speed=Math.hypot(p.velocity.x,p.velocity.z);
    const heading=p.heading,f={x:Math.sin(heading),z:Math.cos(heading)},r={x:Math.cos(heading),z:-Math.sin(heading)};
    const wingBeat=Math.sin(game.elapsed*(p.grounded?6.2:10.8)+speed*.12);
    const lift=.34+wingBeat*.05+p.landingImpact*.12;
    const center={x:p.position.x,y:p.position.y+lift,z:p.position.z};
    const nose={x:center.x+f.x*1.42,y:center.y+.15,z:center.z+f.z*1.42};
    const tail={x:center.x-f.x*1.22,y:center.y-.06,z:center.z-f.z*1.22};
    const tailFar={x:center.x-f.x*2.55,y:center.y-.2,z:center.z-f.z*2.55};
    const span=1.14+p.surge*.42+(!p.grounded?.18:0);
    const left={x:center.x-r.x*span-f.x*.12,y:center.y+.14+wingBeat*.18,z:center.z-r.z*span-f.z*.12};
    const right={x:center.x+r.x*span-f.x*.12,y:center.y+.14-wingBeat*.18,z:center.z+r.z*span-f.z*.12};
    const P={
      c:WIAV.projectPoint(camera,center,width,height),n:WIAV.projectPoint(camera,nose,width,height),t:WIAV.projectPoint(camera,tail,width,height),
      tf:WIAV.projectPoint(camera,tailFar,width,height),l:WIAV.projectPoint(camera,left,width,height),r:WIAV.projectPoint(camera,right,width,height),
    };
    if(Object.values(P).some(v=>!v))return;

    const groundY=WIAV.sampleTerrainHeight(game.terrain,p.position.x,p.position.z);
    const shadow=WIAV.projectPoint(camera,{x:p.position.x,y:groundY+.04,z:p.position.z},width,height);
    if(shadow){
      const ss=clamp(shadow.scale*.43,6,34);
      const g=ctx.createRadialGradient(shadow.x,shadow.y,0,shadow.x,shadow.y,ss);
      g.addColorStop(0,'rgba(0,0,0,.36)');g.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(shadow.x,shadow.y,ss,ss*.31,0,0,Math.PI*2);ctx.fill();
    }

    const pal=game.stage.palette;
    const unit=clamp(P.c.scale*.18,3,13);
    ctx.save();
    ctx.lineCap='round';ctx.lineJoin='round';

    // A flexible wake-fin makes direction and acceleration legible at a glance.
    const tailMid=midpoint(P.t,P.tf,.48);
    ctx.strokeStyle=WIAV.mixColor(pal.water,'#ffffff',.35,.34+p.surge*.18);
    ctx.lineWidth=unit*.58;ctx.shadowColor=pal.water;ctx.shadowBlur=unit*(1.1+p.surge*1.5);
    ctx.beginPath();ctx.moveTo(P.t.x,P.t.y);ctx.quadraticCurveTo(tailMid.x+wingBeat*unit*.5,tailMid.y,P.tf.x,P.tf.y);ctx.stroke();
    ctx.lineWidth=unit*.18;ctx.strokeStyle='rgba(239,255,249,.72)';ctx.shadowBlur=0;ctx.stroke();

    const membrane=ctx.createLinearGradient(P.l.x,P.l.y,P.r.x,P.r.y);
    membrane.addColorStop(0,WIAV.mixColor(pal.water,'#ffffff',.42,.9));
    membrane.addColorStop(.48,'rgba(248,241,220,.96)');
    membrane.addColorStop(1,WIAV.mixColor(pal.accent,'#ffffff',.38,.88));
    ctx.fillStyle=membrane;ctx.strokeStyle='rgba(244,255,249,.72)';ctx.lineWidth=Math.max(1,unit*.13);
    ctx.shadowColor=pal.water;ctx.shadowBlur=unit*(.7+p.surge*1.7);
    ctx.beginPath();
    ctx.moveTo(P.n.x,P.n.y);
    ctx.quadraticCurveTo((P.n.x+P.l.x)*.5-unit*.18,(P.n.y+P.l.y)*.5-unit*.5,P.l.x,P.l.y);
    ctx.quadraticCurveTo((P.l.x+P.t.x)*.5-unit*.25,(P.l.y+P.t.y)*.5+unit*.18,P.t.x,P.t.y);
    ctx.quadraticCurveTo((P.r.x+P.t.x)*.5+unit*.25,(P.r.y+P.t.y)*.5+unit*.18,P.r.x,P.r.y);
    ctx.quadraticCurveTo((P.n.x+P.r.x)*.5+unit*.18,(P.n.y+P.r.y)*.5-unit*.5,P.n.x,P.n.y);
    ctx.closePath();ctx.fill();ctx.stroke();ctx.shadowBlur=0;

    // Veins bend with the membrane instead of reading as a rigid vehicle.
    ctx.strokeStyle='rgba(27,71,63,.34)';ctx.lineWidth=Math.max(.65,unit*.08);
    for(const wing of [P.l,P.r]){ctx.beginPath();ctx.moveTo(P.c.x,P.c.y);ctx.quadraticCurveTo((P.c.x+wing.x)*.54,(P.c.y+wing.y)*.54-unit*.13,wing.x,wing.y);ctx.stroke();}
    ctx.beginPath();ctx.moveTo(P.n.x,P.n.y);ctx.quadraticCurveTo(P.c.x,P.c.y-unit*.12,P.t.x,P.t.y);ctx.stroke();

    const angle=Math.atan2(P.n.y-P.t.y,P.n.x-P.t.x)+Math.PI/2;
    ctx.translate(P.c.x,P.c.y);ctx.rotate(angle);
    const core=ctx.createLinearGradient(0,-unit,0,unit);
    core.addColorStop(0,'rgba(6,19,17,.96)');core.addColorStop(.55,'rgba(20,65,56,.94)');core.addColorStop(1,WIAV.mixColor(pal.water,'#0b2924',.42,.96));
    ctx.fillStyle=core;ctx.beginPath();ctx.ellipse(0,0,unit*.28,unit*1.05,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(231,255,247,.82)';ctx.beginPath();ctx.ellipse(-unit*.08,-unit*.46,unit*.07,unit*.16,-.2,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }

  WIAV.drawCatchments=drawCatchments;WIAV.drawPlayer=drawPlayer;
})(globalThis);
