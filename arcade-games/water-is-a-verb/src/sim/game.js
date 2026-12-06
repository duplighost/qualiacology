(function attachGame(root) {
  const WIAV = root.WIAV ||= {};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function cloneMemories(memories=[]){return memories.map(m=>({stageId:m.stageId,palette:{...m.palette},points:m.points.map(p=>({...p}))}));}
  function makeStageState(index, save, memories=[]) {
    const stage=WIAV.STAGES[index];
    const terrain=WIAV.createTerrainProfile(stage.terrain);
    const ground=WIAV.sampleTerrain(terrain,stage.start.x,stage.start.z).height;
    const player=WIAV.createPlayerState({x:stage.start.x,z:stage.start.z,groundHeight:ground});
    const trail=WIAV.createTrailState(stage.trail);
    WIAV.appendTrailPoint(trail,player.position,0,{width:1,sheltered:isSheltered(stage,player.position.x,player.position.z)});
    return { stageIndex:index,stage,terrain,player,trail,catchments:WIAV.createCatchmentState(stage.catchments),score:WIAV.createScoreState(),hazards:WIAV.createHazardState(stage),
      status:'playing',elapsed:0,recoveryTimer:0,stageCompleteTimer:0,events:[],lastHeading:player.heading,lastSafe:{x:stage.start.x,z:stage.start.z},save,memories:cloneMemories(memories),surfaceState:null,endlessCycle:0 };
  }
  function createGameState(options={}) { const game=makeStageState(options.stageIndex??0,options.save?structuredClone(options.save):WIAV.createDefaultSave(),options.memories||[]);game.endlessCycle=options.endlessCycle||0;return game; }
  function isSheltered(stage,x,z){if(!stage.mechanic.shadePreserves)return false;const field=Math.sin((x+stage.seed)*.067)+Math.cos((z-stage.seed)*.051)+Math.sin((x+z)*.025)*.55;return field>.35;}
  function nearestWetSegment(trail,position,maxDistance=4){
    let best=null,bestDistance=maxDistance;
    for(let i=1;i<trail.points.length;i++){
      const a=trail.points[i-1],b=trail.points[i];if(!a.wet||!b.wet||a.evaporated||b.evaporated)continue;
      const dx=b.x-a.x,dz=b.z-a.z,len2=dx*dx+dz*dz;if(len2<.0001)continue;
      const t=clamp(((position.x-a.x)*dx+(position.z-a.z)*dz)/len2,0,1),px=a.x+dx*t,pz=a.z+dz*t,d=Math.hypot(position.x-px,position.z-pz);
      if(d<bestDistance){const len=Math.sqrt(len2);bestDistance=d;best={distance:d,tangent:{x:dx/len,z:dz/len},point:{x:px,z:pz},index:i-1};}
    }
    return best;
  }
  function applyTrailSurface(game,dt){
    const mechanic=game.stage.mechanic;if(!mechanic.wetSurface&&!mechanic.freezeTrail){game.surfaceState=null;return null;}
    const radius=mechanic.freezeTrail?3.25:2.75,hit=nearestWetSegment(game.trail,game.player.position,radius);if(!hit){game.surfaceState=null;return null;}
    const v=game.player.velocity,speed=Math.hypot(v.x,v.z),dot=v.x*hit.tangent.x+v.z*hit.tangent.z,sign=dot<0?-1:1,tx=hit.tangent.x*sign,tz=hit.tangent.z*sign;
    const targetSpeed=mechanic.freezeTrail?Math.min(31,Math.max(20,speed+dt*18)):Math.min(27,Math.max(speed+dt*9,game.player.tuning.maxSpeed*1.04));
    const blend=1-Math.exp(-(mechanic.freezeTrail?9:4.2)*dt);v.x+=(tx*targetSpeed-v.x)*blend;v.z+=(tz*targetSpeed-v.z)*blend;game.player.flow=Math.min(1,game.player.flow+dt*(mechanic.freezeTrail?.16:.09));
    game.surfaceState={type:mechanic.freezeTrail?'rail':'wet-surface',distance:hit.distance,index:hit.index};return hit;
  }
  function constrainPlayer(player){
    const minX=-92,maxX=92,minZ=-68,maxZ=100;
    if(player.position.x<minX){player.position.x=minX;player.velocity.x=Math.abs(player.velocity.x)*.28;}
    else if(player.position.x>maxX){player.position.x=maxX;player.velocity.x=-Math.abs(player.velocity.x)*.28;}
    if(player.position.z<minZ){player.position.z=minZ;player.velocity.z=Math.abs(player.velocity.z)*.28;}
    else if(player.position.z>maxZ){player.position.z=maxZ;player.velocity.z=-Math.abs(player.velocity.z)*.28;}
    return player;
  }
  function snapshotMemory(game){
    const points=game.trail.points.filter((_,i)=>i%3===0||i===game.trail.points.length-1).map(p=>({x:p.x,y:p.y,z:p.z,width:p.width||1,wet:Boolean(p.wet)}));
    return{stageId:game.stage.id,palette:{...game.stage.palette},points};
  }
  function recover(game) {
    const index=Math.max(0,game.catchments.activeIndex-1); const checkpoint=index>=0&&game.catchments.items[index]?.status==='hydrated'?game.catchments.items[index]:game.stage.start;
    const x=checkpoint.x,z=checkpoint.z; const h=WIAV.sampleTerrain(game.terrain,x,z).height;
    game.player=WIAV.createPlayerState({x,z,groundHeight:h});game.player.flow=.65;
    game.trail=WIAV.createTrailState(game.stage.trail); WIAV.appendTrailPoint(game.trail,game.player.position,game.elapsed,{sheltered:isSheltered(game.stage,x,z)});
    game.status='playing'; game.recoveryTimer=0; game.events.push({type:'recovered',time:game.elapsed});
  }
  function stepGame(game,input,dt) {
    dt=Math.min(.05,Math.max(0,dt)); game.elapsed+=dt;
    if (game.status==='recovering') { game.recoveryTimer-=dt; if(game.recoveryTimer<=0) recover(game); return game; }
    if (game.status!=='playing') return game;
    WIAV.stepPlayer(game.player,input,game.terrain,dt);constrainPlayer(game.player);
    const sheltered=isSheltered(game.stage,game.player.position.x,game.player.position.z);
    WIAV.appendTrailPoint(game.trail,game.player.position,game.elapsed,{width:1+game.player.surge*.55,sheltered});
    WIAV.stepTrail(game.trail,dt,game.elapsed,game.player.position,{...game.stage.trail,...game.stage.mechanic});
    const terrainSample=WIAV.sampleTerrain(game.terrain,game.player.position.x,game.player.position.z);
    const hazard=WIAV.stepHazards(game.hazards,game.player,terrainSample,dt);applyTrailSurface(game,dt);
    const crossing=WIAV.findWakeCross(game.trail,game.player.position,{radius:1.35,ignoreRecent:14});let wakeCross=false;
    if (crossing && Math.hypot(game.player.velocity.x,game.player.velocity.z)>5) {const boost=game.stage.mechanic.wakeBoost;game.player.velocity.x+=Math.sin(game.player.heading)*boost;game.player.velocity.z+=Math.cos(game.player.heading)*boost;game.player.flow=Math.min(1,game.player.flow+.18);WIAV.consumeWakeCross(game.trail);wakeCross=true;game.events.push({type:'wake-cross',time:game.elapsed});}
    const jerk=Math.abs(Math.atan2(Math.sin(game.player.heading-game.lastHeading),Math.cos(game.player.heading-game.lastHeading)))/Math.max(dt,.001)*.025;game.lastHeading=game.player.heading;
    WIAV.updateScore(game.score,{dt,speed:Math.hypot(game.player.velocity.x,game.player.velocity.z),maxSpeed:game.player.tuning.maxSpeed,steeringJerk:jerk,continuous:!game.trail.broken,wakeCross,nearHazard:hazard.near&&!hazard.hit,cleanLanding:game.player.landingImpact>.05&&game.player.landingImpact<.58});
    WIAV.stepCatchments(game.catchments,game.trail,game.player.position,dt);
    if (game.catchments.justHydrated) {const c=game.catchments.items[game.catchments.activeIndex-1];game.lastSafe={x:c.x,z:c.z};game.player.flow=Math.min(1,game.player.flow+.35);game.score.total+=1400*game.score.combo;game.events.push({type:'hydrated',id:c.id,time:game.elapsed});}
    if (game.catchments.completed) { game.status='stage-complete'; game.stageCompleteTimer=1.6; game.events.push({type:'stage-complete',time:game.elapsed}); }
    if (game.trail.broken) { game.status='recovering'; game.recoveryTimer=1.05; game.events.push({type:'break',reason:game.trail.breakReason,time:game.elapsed}); }
    if (game.events.length>64) game.events.splice(0,game.events.length-64);return game;
  }
  function debugCompleteStage(game) { for(const c of game.catchments.items){c.status='hydrated';c.hydration=1;}game.catchments.activeIndex=game.catchments.items.length;game.catchments.completed=true;game.status='stage-complete'; }
  function recordScore(game){const id=game.stage.id;game.save.bestScores[id]=Math.max(game.save.bestScores[id]||0,Math.round(game.score.total));game.save.bestGrades[id]=game.score.grade;}
  function advanceStage(game) {
    recordScore(game);const memories=[...(game.memories||[]),snapshotMemory(game)].slice(-6);
    if (game.stageIndex>=WIAV.STAGES.length-1) { game.memories=memories;game.save.completed=true;game.save.endlessUnlocked=true;game.save.highestUnlockedChapter=5;game.status='ending';return game; }
    const nextIndex=game.stageIndex+1;game.save.highestUnlockedChapter=Math.max(game.save.highestUnlockedChapter,nextIndex);const next=makeStageState(nextIndex,game.save,memories);Object.keys(game).forEach(k=>delete game[k]);Object.assign(game,next);return game;
  }
  function advanceEndless(game){recordScore(game);const memories=[...(game.memories||[]),snapshotMemory(game)].slice(-6);let nextIndex=(game.stageIndex+1+Math.floor((game.score.total+game.elapsed)%5))%WIAV.STAGES.length;if(nextIndex===game.stageIndex)nextIndex=(nextIndex+1)%WIAV.STAGES.length;const cycle=(game.endlessCycle||0)+1,next=makeStageState(nextIndex,game.save,memories);next.endlessCycle=cycle;Object.keys(game).forEach(k=>delete game[k]);Object.assign(game,next);return game;}
  WIAV.createGameState=createGameState;WIAV.stepGame=stepGame;WIAV.debugCompleteStage=debugCompleteStage;WIAV.advanceStage=advanceStage;WIAV.advanceEndless=advanceEndless;WIAV.applyTrailSurface=applyTrailSurface;WIAV.nearestWetSegment=nearestWetSegment;WIAV.isSheltered=isSheltered;WIAV.constrainPlayer=constrainPlayer;
})(globalThis);
