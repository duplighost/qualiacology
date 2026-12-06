(function attachTrailView(root){
  const WIAV=root.WIAV||={}; const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function drawTrail(ctx,game,camera,width,height){
    const points=game.trail.points; if(points.length<2)return; const start=Math.max(1,points.length-900); const water=game.stage.palette.water;
    ctx.lineCap='round';ctx.lineJoin='round';
    for(let pass=0;pass<3;pass++){
      for(let i=start;i<points.length;i++){
        const a=points[i-1],b=points[i]; const pa=WIAV.projectPoint(camera,{x:a.x,y:a.y-.55,z:a.z},width,height),pb=WIAV.projectPoint(camera,{x:b.x,y:b.y-.55,z:b.z},width,height);if(!pa||!pb)continue;
        const avg=(pa.depth+pb.depth)/2;if(avg>130)continue;const wet=b.cumulative<=game.trail.waterDistance+.01;
        const base=clamp(((pa.scale+pb.scale)/2)*.105*(b.width||1),.6,13);
        if(pass===0){ctx.strokeStyle='rgba(4,12,10,.48)';ctx.lineWidth=base*2.5;ctx.shadowBlur=0;}
        else if(pass===1&&wet){const frozen=Boolean(game.stage.mechanic.freezeTrail),surface=Boolean(game.stage.mechanic.wetSurface);ctx.strokeStyle=frozen?'rgba(218,255,255,.9)':water;ctx.globalAlpha=frozen?.58:(surface?.46:.3);ctx.lineWidth=base*(frozen?2.8:(surface?2.55:2.1));ctx.shadowColor=water;ctx.shadowBlur=base*(frozen?2.5:1.6);}
        else if(pass===2){const frozen=Boolean(game.stage.mechanic.freezeTrail);ctx.globalAlpha=wet?.94:(b.sheltered?.5:.28);ctx.strokeStyle=wet?(frozen?'rgba(255,255,255,.98)':'rgba(220,255,246,.92)'):(b.sheltered?'rgba(238,203,150,.68)':'rgba(20,31,24,.55)');ctx.lineWidth=wet?(frozen?base*.78:base*.62):base*.46;ctx.shadowBlur=0;}
        else continue;
        ctx.beginPath();ctx.moveTo(pa.x,pa.y);ctx.lineTo(pb.x,pb.y);ctx.stroke();ctx.globalAlpha=1;
      }
    }
    ctx.shadowBlur=0;ctx.globalAlpha=1;
    const head=WIAV.projectPoint(camera,{x:game.trail.waterHead.x,y:(game.trail.waterHead.y||0)-.4,z:game.trail.waterHead.z},width,height);
    if(head){const s=clamp(head.scale*.42,3,28);ctx.save();ctx.translate(head.x,head.y);ctx.rotate(-camera.roll);ctx.fillStyle=water;ctx.shadowColor=water;ctx.shadowBlur=s*1.6;ctx.beginPath();ctx.moveTo(0,-s*.65);ctx.bezierCurveTo(s*.8,-s*.1,s*.65,s*.6,0,s*.9);ctx.bezierCurveTo(-s*.65,s*.6,-s*.8,-s*.1,0,-s*.65);ctx.fill();ctx.restore();ctx.shadowBlur=0;}
  }
  WIAV.drawTrail=drawTrail;
})(globalThis);
