(function attachMemoryView(root){
  const WIAV=root.WIAV||={};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function drawMemoryPath(ctx,memory,camera,width,height,alpha,ending){
    const pts=memory.points||[];if(pts.length<2)return;ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.setLineDash(ending?[]:[5,8]);
    for(let pass=0;pass<2;pass++){
      let begun=false;ctx.beginPath();
      for(const point of pts){const p=WIAV.projectPoint(camera,{x:point.x,y:(point.y||0)-.46,z:point.z},width,height);if(!p||p.depth>150){begun=false;continue;}if(!begun){ctx.moveTo(p.x,p.y);begun=true;}else ctx.lineTo(p.x,p.y);}
      if(pass===0){ctx.strokeStyle=WIAV.mixColor(memory.palette?.water||'#9ce8db','#ffffff',.32,alpha*.32);ctx.lineWidth=ending?7:4;ctx.shadowColor=memory.palette?.water||'#9ce8db';ctx.shadowBlur=ending?18:9;}
      else{ctx.strokeStyle=WIAV.mixColor(memory.palette?.accent||'#e8b0a1','#ffffff',.5,alpha);ctx.lineWidth=ending?1.8:1;ctx.shadowBlur=0;}
      ctx.stroke();
    }
    ctx.setLineDash([]);ctx.restore();
  }
  function drawMemories(ctx,game,camera,width,height){const memories=game.memories||[];if(!memories.length)return;const ending=game.status==='ending';const base=ending?.52:clamp(.08+game.stageIndex*.025,.08,.22);for(let i=0;i<memories.length;i++)drawMemoryPath(ctx,memories[i],camera,width,height,base*(.55+i/memories.length*.45),ending);}
  WIAV.drawMemories=drawMemories;
})(globalThis);
