// Boundary Dispute. Pure deterministic rules: no browser or renderer dependencies.
export const COURT = Object.freeze({ halfWidth: 10, halfHeight: 15, width: 20, height: 30, step: 1/120, radius: .65, reach: 1.48, playerSpeed: 11.2, maxB: 6, maxS: .55 });
export const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const approach=(v,t,d)=>v<t?Math.min(t,v+d):Math.max(t,v-d);
const finite=(v,d=0)=>Number.isFinite(v)?v:d;
const norm=(x,y)=>{const l=Math.hypot(x,y);return l>1?{x:x/l,y:y/l}:{x,y};};
const sideIndex=s=>s===1?0:1;
function random(st){let x=st.rng|0;x^=x<<13;x^=x>>>17;x^=x<<5;st.rng=x>>>0;return st.rng/4294967296;}
function emit(st,type,data={}){st.events.push({type,seq:++st.eventSequence,time:st.time,x:0,y:0,strength:.7,...data});}
export const getBoundaryY=(st,x)=>st.boundary.b+st.boundary.s*x;
export const territoryShare=(st,side=1)=>.5-side*st.boundary.b/30;
const defaults={playerSpeed:1,reach:1,aiSpeed:1,reactionMultiplier:1,errorMultiplier:1,ballSpeed:1};

function athlete(side){return {x:0,y:side*10,vx:0,vy:0,side,radius:COURT.radius,dashTime:0,dashCooldown:0,dashBuffered:0,dashHeld:false,cut:false,swing:0,grace:0,outside:false,returnInside:false,heading:side===1?-Math.PI/2:Math.PI/2,lastInput:{x:0,y:0},step:0,impact:0};}
export function createMatch(config={}){
 const op=config.opponent||{id:'regular',name:'Ada',points:3,ai:{speed:7,reaction:.24,error:1.0,cutRate:.23,aggression:.25,angle:.35,adapt:0}};
 const diff={...defaults,...(typeof config.difficulty==='object'?config.difficulty:{})};
 return {time:0,phase:'ready',phaseTime:0,score:[0,0],players:[athlete(1),athlete(-1)],
  ball:{x:0,y:-8.5,vx:0,vy:0,radius:.28,speed:0,lastHit:-1,hitAge:1,trail:[]},
  boundary:{b:0,s:0,fromB:0,fromS:0,targetB:0,targetS:0,timer:1,duration:.55,owner:0},
  rally:0,longestRally:0,stats:{returns:0,cuts:0,drives:0,dashes:0,goals:0,playerReturns:0,playerCuts:0,playerDrives:0,playerDashes:0,maxShare:.5,comeback:0},
  events:[],eventSequence:0,opponent:op,difficulty:diff,practice:!!config.practice,winner:null,
  seed:(config.seed||20478)>>>0,rng:(config.seed||20478)>>>0,server:-1,pointWinner:null,pointReason:'',history:[],
  controllers:[{clock:0,targetX:0,targetY:10,cut:false,offset:0},{clock:0,targetX:0,targetY:-10,cut:false,offset:0}],
  totalPoints:0,pointSerial:0,elapsedRally:0,matchFinished:false};
}

function direction(st,side,forcedAim){
 const p=st.players[sideIndex(side)],reach=COURT.reach*(side===1?st.difficulty.reach:1);
 const offset=clamp((st.ball.x-p.x)/reach,-1,1);
 const lateral=clamp(.6*p.lastInput.x+.4*p.vx/COURT.playerSpeed,-1,1);
 const aim=Number.isFinite(forcedAim)?clamp(forcedAim,-.82,.82):clamp(.60*offset+.48*lateral,-.82,.82);
 const angle=aim*1.04;
 return {aim,angle,vx:Math.sin(angle),vy:-side*Math.cos(angle)};
}
export function previewCut(st,side=1,forcedAim){
 const p=st.players[sideIndex(side)],d=direction(st,side,forcedAim),b=st.boundary;
 const desired=clamp(-d.vx/d.vy*.52,-COURT.maxS,COURT.maxS);
 let ds=clamp(desired-b.s,-.14,.14);
 const advance=1.2+.3*clamp((10-Math.abs(p.y))/8,0,1);
 let db=-side*advance-ds*p.x*.25;
 const sweep=Math.abs(db)+10*Math.abs(ds);
 if(sweep>2.8){db*=2.8/sweep;ds*=2.8/sweep;}
 return {b:clamp(b.b+db,-COURT.maxB,COURT.maxB),s:clamp(b.s+ds,-COURT.maxS,COURT.maxS),...d};
}
function moveLine(st,b,s,owner,duration=.55){const l=st.boundary;l.fromB=l.b;l.fromS=l.s;l.targetB=clamp(b,-6,6);l.targetS=clamp(s,-.55,.55);l.timer=0;l.duration=duration;l.owner=owner;}
function tickLine(st,dt){const l=st.boundary;l.timer=Math.min(l.duration,l.timer+dt);const t=clamp(l.timer/l.duration,0,1),k=t*t*(3-2*t);l.b=l.fromB+(l.targetB-l.fromB)*k;l.s=l.fromS+(l.targetS-l.fromS)*k;st.stats.maxShare=Math.max(st.stats.maxShare,territoryShare(st));}

function moveAthlete(st,p,raw,dt){
 const inp=norm(clamp(finite(raw.x),-1,1),clamp(finite(raw.y),-1,1));
 p.lastInput=inp;p.cut=!!raw.cut;p.swing=Math.max(0,p.swing-dt*4.7);p.impact=Math.max(0,p.impact-dt*5);
 p.dashCooldown=Math.max(0,p.dashCooldown-dt);p.dashTime=Math.max(0,p.dashTime-dt);
 if(raw.dash&&!p.dashHeld)p.dashBuffered=.13;p.dashHeld=!!raw.dash;p.dashBuffered=Math.max(0,p.dashBuffered-dt);
 const ai=st.opponent.ai||{},base=p.side===1?COURT.playerSpeed*st.difficulty.playerSpeed:finite(ai.speed,8)*st.difficulty.aiSpeed;
 if(p.dashBuffered>0&&p.dashCooldown<=0&&Math.hypot(inp.x,inp.y)>.15){
  p.dashTime=.17;p.dashCooldown=.91;p.dashBuffered=0;p.vx=inp.x*base*2.05;p.vy=inp.y*base*2.05;
  st.stats.dashes++;if(p.side===1)st.stats.playerDashes++;emit(st,'dash',{side:p.side,x:p.x,y:p.y,strength:.7});
 }
 const speed=base*(p.dashTime>0?1.95:1),accel=p.dashTime>0?75:Math.hypot(inp.x,inp.y)>.05?110:95;
 p.vx=approach(p.vx,inp.x*speed,accel*dt);p.vy=approach(p.vy,inp.y*speed,accel*dt);
 const ns=Math.hypot(1,st.boundary.s),nx=-st.boundary.s*p.side/ns,ny=p.side/ns;
 const dist=p.side*(p.y-getBoundaryY(st,p.x))/ns;
 const illegal=dist<p.radius-.04;
 if(illegal&&!p.outside){p.outside=true;p.grace=.8;}
 if(!illegal){p.outside=false;p.grace=0;p.returnInside=false;}
 else {p.grace=Math.max(0,p.grace-dt);p.returnInside=p.grace<=0;}
 let dx=p.vx*dt,dy=p.vy*dt;
 const inward=dx*nx+dy*ny;
 const available=Math.max(0,dist-p.radius);
 if(inward< -available){const correction=-available-inward;dx+=nx*correction;dy+=ny*correction;const vn=p.vx*nx+p.vy*ny;if(vn<0){p.vx-=nx*vn;p.vy-=ny*vn;}}
 if(p.returnInside){const voluntary=dx*nx+dy*ny;const correction=Math.min(4.5*dt,Math.max(0,p.radius-dist));if(voluntary<correction){dx+=nx*(correction-voluntary);dy+=ny*(correction-voluntary);}}
 p.x=clamp(p.x+dx,-COURT.halfWidth+p.radius,COURT.halfWidth-p.radius);
 p.y=clamp(p.y+dy,-COURT.halfHeight+p.radius,COURT.halfHeight-p.radius);
 const vel=Math.hypot(p.vx,p.vy);p.step+=vel*dt;p.heading=vel>.6?Math.atan2(p.vy,p.vx):p.heading;
}

function reflectedX(x){const w=COURT.halfWidth-.28,period=4*w;let t=((x+w)%period+period)%period;return t<=2*w?t-w:3*w-t;}
export function predictIntercept(st,side=1,atY){
 const ball=st.ball;const p=st.players[sideIndex(side)];
 let y=Number.isFinite(atY)?atY:p.y;
 if(Math.abs(ball.vy)<.001||ball.vy*side<=0)return {x:0,y:side*9,t:Infinity,incoming:false};
 let t=(y-ball.y)/ball.vy;
 if(t<0){y=clamp(ball.y+side*1.4,-14,14);t=(y-ball.y)/ball.vy;}
 return {x:reflectedX(ball.x+ball.vx*t),y,t:Math.max(0,t),incoming:true};
}

// Also exported for deterministic policy tests. This is ordinary action input,
// not a state modification or perfect-aim path.
export function botInput(st,side=1,options={}){
 const i=sideIndex(side),p=st.players[i],ai=st.opponent.ai||{},ctrl=st.controllers[i];
 const dt=options.dt||COURT.step;
 ctrl.clock-=dt;
 const reaction=finite(options.reaction,finite(ai.reaction,.17))*st.difficulty.reactionMultiplier;
 if(ctrl.clock<=0){
  ctrl.clock=reaction;
  const aggression=finite(options.aggression,finite(ai.aggression,.4));
  const near=getBoundaryY(st,p.x)+side*(3.8+(1-aggression)*4.0);
  let targetY=clamp(near,-12.8,12.8);
  if(st.ball.vy*side>0&&side*(st.ball.y-targetY)>0)targetY=clamp(st.ball.y+side*2.0,-13.7,13.7);
  const pred=predictIntercept(st,side,targetY),error=finite(options.error,finite(ai.error,.7))*st.difficulty.errorMultiplier;
  const other=st.players[1-i];
  const angle=finite(ai.angle,.55);
  let aimSign=other.x>1?-1:other.x< -1?1:random(st)>.5?1:-1;
  if(random(st)<.15)aimSign*=-1;
  const wanted=aimSign*(.25+angle*.46);
  ctrl.offset=wanted/.6*COURT.reach;
  ctrl.targetX=clamp(pred.incoming?pred.x-ctrl.offset+(random(st)-.5)*error:other.x*.22+(random(st)-.5)*1.8,-8.7,8.7);
  ctrl.targetY=pred.incoming?targetY:clamp(getBoundaryY(st,ctrl.targetX)+side*(3.4+(1-aggression)*4.5),-12.8,12.8);
  const share=territoryShare(st,side),recent=st.history.filter(h=>h.side===-side).slice(-3);
  let rate=finite(ai.cutRate,.4)+(share<.4?.3:share>.63?-.25:0);
  if(finite(ai.adapt,0)>.2&&recent.length>=2&&recent.filter(h=>h.mode==='cut').length>=2)rate-=.38*ai.adapt;
  ctrl.cut=options.policy==='cut'?true:options.policy==='drive'?false:random(st)<rate;
 }
 const dx=ctrl.targetX-p.x,dy=ctrl.targetY-p.y;
 const tolerance=st.ball.vy*side>0?.23:.45;
 const x=Math.abs(dx)>tolerance?clamp(dx*1.7,-1,1):0,y=Math.abs(dy)>tolerance?clamp(dy*1.7,-1,1):0;
 const pred=predictIntercept(st,side,ctrl.targetY),danger=pred.incoming&&pred.t<.40&&Math.abs(pred.x-p.x)>2.1;
 return {x,y,cut:ctrl.cut,dash:danger&&p.dashCooldown<=0,serve:true};
}

function sweptCircle(ax,ay,bx,by,r){
 const dx=bx-ax,dy=by-ay,c=ax*ax+ay*ay-r*r;
 if(c<=0)return 0;
 const a=dx*dx+dy*dy;if(a<1e-12)return null;
 const b=2*(ax*dx+ay*dy),disc=b*b-4*a*c;
 if(disc<0)return null;const t=(-b-Math.sqrt(disc))/(2*a);return t>=0&&t<=1?t:null;
}
function strike(st,p){
 const ball=st.ball,side=p.side;
 const mode=p.cut&&!p.returnInside?'cut':'drive';
 const d=direction(st,side);
 const speed=(mode==='cut'?Math.min(17.5,12.4+st.rally*.20):Math.min(26,17.4+st.rally*.34))*st.difficulty.ballSpeed;
 const cut=previewCut(st,side,d.aim);
 ball.vx=d.vx*speed;ball.vy=d.vy*speed;ball.speed=speed;ball.lastHit=side;ball.hitAge=0;
 ball.x=clamp(ball.x,-9.7,9.7);ball.y+=-side*.06;
 if(mode==='cut'){moveLine(st,cut.b,cut.s,side);st.stats.cuts++;if(side===1)st.stats.playerCuts++;}
 else {moveLine(st,st.boundary.b*.96,st.boundary.s*.92,0);st.stats.drives++;if(side===1)st.stats.playerDrives++;}
 st.rally++;st.longestRally=Math.max(st.longestRally,st.rally);st.stats.returns++;if(side===1)st.stats.playerReturns++;
 p.swing=1;p.impact=1;
 st.history.push({side,mode,time:st.time,x:p.x,aim:d.aim});if(st.history.length>30)st.history.shift();
 emit(st,'hit',{x:ball.x,y:ball.y,side,strength:clamp(speed/24,.3,1),mode,angle:d.angle,rally:st.rally});
 if(mode==='cut')emit(st,'cut',{x:p.x,y:p.y,side,strength:.6,b:cut.b,s:cut.s});
}
export function serveBall(st){
 if(st.phase!=='ready')return;
 const side=st.server,p=st.players[sideIndex(side)],ball=st.ball;
 ball.x=clamp(p.x,-8.8,8.8);ball.y=clamp(p.y-side*1.65,-13,13);
 const aim=(random(st)-.5)*.32,speed=12.7*st.difficulty.ballSpeed;
 ball.vx=Math.sin(aim)*speed;ball.vy=-side*Math.cos(aim)*speed;ball.speed=speed;ball.lastHit=side;ball.hitAge=0;ball.trail=[];
 st.phase='rally';st.phaseTime=0;st.rally=0;st.elapsedRally=0;
 emit(st,'serve',{x:ball.x,y:ball.y,side,strength:.45});
}
function goal(st,exitSide){
 const winner=-exitSide,index=sideIndex(winner);
 st.pointWinner=winner;st.pointReason=winner===1?'Clean through.':'Past your baseline.';st.totalPoints++;st.pointSerial++;
 if(!st.practice)st.score[index]++;
 st.stats.goals++;st.stats.comeback=Math.max(st.stats.comeback,st.score[1]-st.score[0]);
 st.ball.vx=st.ball.vy=st.ball.speed=0;st.ball.hitAge=1;
 st.phase='point';st.phaseTime=0;st.server=exitSide;
 moveLine(st,0,0,0,.9);
 emit(st,'point',{side:winner,x:st.ball.x,y:exitSide*15,strength:1,score:[...st.score]});
 const needed=st.opponent.points||4;
 if(!st.practice&&st.score[index]>=needed){st.winner=winner;st.matchFinished=true;}
}
export function stepMatch(st,input={},dt=COURT.step){
 dt=clamp(finite(dt,COURT.step),0,1/30);st.events=[];
 if(!dt||st.phase==='won'||st.phase==='lost')return st;
 st.time+=dt;st.phaseTime+=dt;tickLine(st,dt);
 const previous=st.players.map(p=>({x:p.x,y:p.y}));
 const ai=botInput(st,-1,{dt});
 moveAthlete(st,st.players[0],input,dt);moveAthlete(st,st.players[1],ai,dt);
 if(st.phase==='point'){
  if(st.phaseTime>=1.18){
   if(st.matchFinished){st.phase=st.winner===1?'won':'lost';emit(st,'match',{side:st.winner,x:0,y:0,strength:1});}
   else {st.phase='ready';st.phaseTime=0;st.ball.trail=[];st.rally=0;}
  }
  return st;
 }
 if(st.phase==='ready'){
  const server=st.players[sideIndex(st.server)];st.ball.x=server.x;st.ball.y=server.y-st.server*1.6;
  if((input.serve&&st.phaseTime>.18)||st.phaseTime>1.7)serveBall(st);
  return st;
 }
 const ball=st.ball;st.elapsedRally+=dt;ball.hitAge+=dt;
 const old={x:ball.x,y:ball.y};ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
 const bound=COURT.halfWidth-ball.radius;
 if(Math.abs(ball.x)>bound){const sign=Math.sign(ball.x);ball.x=sign*(bound-(Math.abs(ball.x)-bound));ball.vx*=-1;emit(st,'rail',{x:sign*bound,y:ball.y,side:0,strength:clamp(ball.speed/26,.3,1)});}
 for(let i=0;i<2;i++){
  const p=st.players[i];if(ball.lastHit===p.side||ball.vy*p.side<=0||ball.hitAge<.06)continue;
  const reach=COURT.reach*(p.side===1?st.difficulty.reach:1)+ball.radius;
  const t=sweptCircle(old.x-previous[i].x,old.y-previous[i].y,ball.x-p.x,ball.y-p.y,reach);
  if(t!==null){ball.x=old.x+(ball.x-old.x)*t;ball.y=old.y+(ball.y-old.y)*t;strike(st,p);break;}
 }
 if(Math.abs(ball.y)>COURT.halfHeight+ball.radius)goal(st,Math.sign(ball.y));
 if(st.phase==='rally'){
  ball.trail.push({x:ball.x,y:ball.y,t:st.time});
  while(ball.trail.length>28||ball.trail.length&&st.time-ball.trail[0].t>.19)ball.trail.shift();
 }
 return st;
}

export function snapshot(st){return JSON.parse(JSON.stringify(st));}
