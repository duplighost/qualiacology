(function attachGrowth(root){
  const WIAV=root.WIAV||={}; const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function drawGrowth(ctx,game,camera,width,height){const pts=game.trail.points,pal=game.stage.palette;for(let i=2;i<pts.length;i+=4){const p=pts[i];if(!p.wet||p.evaporated)continue;const q=WIAV.projectPoint(camera,{x:p.x,y:p.y-.45,z:p.z},width,height);if(!q||q.depth>85)continue;const s=clamp(q.scale*.14,1,13),side=WIAV.hash2(i,game.stage.seed)>.5?1:-1;ctx.strokeStyle=WIAV.mixColor(pal.ground,pal.accent,.55,.62);ctx.fillStyle=WIAV.mixColor(pal.far,pal.accent,.48,.5);ctx.lineWidth=Math.max(.6,s*.13);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.quadraticCurveTo(q.x+side*s*.2,q.y-s*.6,q.x+side*s*.5,q.y-s);ctx.stroke();ctx.beginPath();ctx.moveTo(q.x+side*s*.18,q.y-s*.52);ctx.lineTo(q.x+side*s*.75,q.y-s*.75);ctx.lineTo(q.x+side*s*.3,q.y-s*.25);ctx.closePath();ctx.fill();}}
  WIAV.drawGrowth=drawGrowth;
})(globalThis);
