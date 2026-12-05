// Authored tabletop compositions. Coordinates are x across the table and u
// forward through one 16-unit room; each room has open entry/exit aprons.
// These names/descriptions are design metadata, never play-screen labels.
export const FORMATION_FLOOR = .16;
export const FORMATION_LENGTH = 16;
const F = FORMATION_FLOOR;
function room(name, description, make) {
  const pieces=[],balls=[];
  const p=(id,x,u,r,top,material='porcelain',bottom=F)=>pieces.push({id,type:'post',x,u,r,height:top,bottom,material});
  const b=(id,ax,au,bx,bu,r,top,material='porcelain',bottom=F)=>pieces.push({id,type:'bar',ax,au,bx,bu,r,height:top,bottom,material});
  const ball=(x,u,number=8,r=.54)=>balls.push({x,u,number,r});
  const arch=(id,x1,x2,u,underside=2.5,r=.46,material='porcelain',thickness=.38)=>{
    p(id+'-left',x1,u,r,underside,material);p(id+'-right',x2,u,r,underside,material);
    b(id+'-lintel',x1,u,x2,u,r+.10,underside+thickness,material,underside);
  };
  const pile=(id,x,u,tiers)=>{
    let bottom=F;
    tiers.forEach((t,i)=>{p(id+'-'+i,x+(t[3]||0),u+(t[4]||0),t[0],bottom+t[1],t[2]||'porcelain',bottom);bottom+=t[1];});
  };
  make({p,b,ball,arch,pile});
  return Object.freeze({name,description,pieces:Object.freeze(pieces),balls:Object.freeze(balls)});
}

export const FORMATIONS = Object.freeze([
  room('A Door for Nobody','An unnecessarily grand freestanding doorway, with one ball loitering beside the entrance.',({arch,ball})=>{
    arch('door',-3.2,3.2,11,2.55,.48,'porcelain',.42);
    ball(2.75,7.25,8);ball(-3.7,13.5,12);
  }),
  room('Pancake Crisis','Five slightly misaligned stone pancakes; an escaped plate waits beside the pile.',({pile,p,ball})=>{
    pile('pancakes',0,7.2,[[1.22,.43,'glass'],[1.08,.43,'porcelain',.10],[.94,.43,'porcelain',-.12],[.80,.43,'porcelain',.14],[.66,.43,'satin',.08]]);
    p('escaped-plate',3.6,11.6,.66,.49,'porcelain');ball(-3.35,6.2,9);ball(3.2,4.0,8);
  }),
  room('Eight-Ball Traffic Jam','Three identical eight balls queue inside a lane that ends in a solid wall. The broad bypass is open.',({b,ball})=>{
    b('left-lane',-4.55,3,-4.55,11,.23,.70,'satin');b('right-lane',-1.8,3,-1.8,11,.23,.70,'satin');
    b('absolutely-closed',-4.55,11,-1.8,11,.23,.70,'porcelain');
    ball(-3.18,4.5,8);ball(-3.18,6.0,8);ball(-3.18,7.5,8);
  }),
  room('Stubborn Bowling','Ten stone pins politely decline to fall over. Pool balls can ricochet between their legs.',({p,ball})=>{
    for(let row=0;row<4;row++)for(let col=0;col<=row;col++)p('pin-'+row+'-'+col,-2.6+(col-row*.5)*.76,8.2+row*.88,.25,.94-row*.08,'porcelain');
    ball(-2.6,4.5,1,.58);ball(2.9,7.7,8);
  }),
  room('VIP Queue','A velvet-rope queue without the rope, beside a conspicuously self-important stack.',({b,pile,ball})=>{
    b('queue-wall',2.2,3,2.2,11.2,.25,.82,'satin');b('queue-end',2.2,11.2,4.6,11.2,.25,.82,'satin');
    pile('vip',-3.25,8.0,[[.95,.50,'glass'],[.76,.57,'porcelain'],[.49,.72,'satin']]);
    ball(3.5,4.8,10);ball(3.5,7.1,11);
  }),
  room('Bridge over Nothing','A long stone bridge supported at both ends, crossing perfectly ordinary dry cloth.',({p,b,ball})=>{
    p('near-pier',0,4.6,.60,2.55,'glass');p('far-pier',0,10.8,.60,2.55,'glass');
    b('unnecessary-bridge',0,4.6,0,10.8,.78,2.96,'porcelain',2.55);
    ball(-3.05,7.8,2);ball(3.05,7.8,9);
  }),
  room('Under the Dinner Table','A proper raised round tabletop with three stools; the ball has chosen the floor.',({p,ball})=>{
    p('table-foot',-2.65,8,.58,2.50,'glass');p('tabletop',-2.65,8,1.50,2.88,'porcelain',2.50);
    p('stool-left',-4.25,8,.34,.70,'satin');p('stool-near',-2.65,5.9,.38,.70,'satin');p('stool-far',-2.65,10.1,.38,.70,'satin');
    ball(-1.32,8,8,.49);ball(3.1,11,4);
  }),
  room('Sideways Rake','Five broad fingers leave little pockets to stretch into. The unobstructed right side keeps travel easy.',({b,ball})=>{
    for(let i=0;i<5;i++)b('rake-'+i,-4.55,3.7+i*1.8,-1.65,3.7+i*1.8,.22,.59,i%2?'satin':'porcelain');
    ball(-3.1,4.6,3,.45);ball(-3.1,8.2,12,.45);ball(2.9,10.4,8);
  }),
  room('A Monument to Very Little','A massive plinth narrows into an absurdly small final stone.',({pile,ball})=>{
    pile('monument',0,8,[[1.26,.66,'glass'],[.83,.52,'porcelain'],[.44,.92,'porcelain'],[.19,.36,'satin']]);
    ball(-3.35,6.0,8);ball(3.35,6.0,13);
  }),
  room('Staircase to Nowhere','Five real steps grow taller along one edge and terminate without a destination.',({b,ball})=>{
    for(let i=0;i<5;i++)b('step-'+i,-4.35,4.6+i*1.6,-2.55,4.6+i*1.6,.80,.57+i*.40,i%2?'glass':'porcelain');
    ball(1.5,6.8,8);ball(3.3,9.0,11);
  }),
  room('Stone Hugs','Two open bays face each other, inviting a long sticky stretch across the aisle.',({b,ball})=>{
    for(const s of [-1,1]){
      b('back-'+s,s*4.45,4.0,s*4.45,10.5,.35,.98,'porcelain');
      b('near-arm-'+s,s*4.45,4.0,s*2.35,4.0,.35,.98,'porcelain');
      b('far-arm-'+s,s*4.45,10.5,s*2.35,10.5,.35,.98,'porcelain');
      ball(s*3.25,7.2,s<0?4:12);
    }
  }),
  room('Domino Disagreement','Four upright slabs agree on the direction. The fifth has plainly refused.',({b,ball})=>{
    for(let i=0;i<4;i++)b('upright-'+i,-3.65,3.7+i*2.05,-1.75,3.7+i*2.05,.20,1.48,'porcelain');
    b('contrarian',-2.7,11.0,-2.7,12.8,.20,1.48,'glass');
    ball(-2.7,4.72,5,.45);ball(-2.7,8.82,13,.45);
  }),
  room('The Grand Detour','The fancy doorway is squeezed against the side; the comfortable route goes around it.',({arch,ball})=>{
    arch('side-door',-4.05,-1.70,7.8,2.62,.48,'porcelain',.40);
    ball(-2.88,4.7,1,.48);ball(2.7,8.0,8);
  }),
  room('Button Factory','A precise grid of low stone buttons offers nine different little places to smear and peel.',({p,ball})=>{
    for(let row=0;row<3;row++)for(let col=0;col<3;col++)p('button-'+row+'-'+col,-4.15+col*1.25,4+row*3.2,.38,.42+col*.13,row===1?'satin':'porcelain');
    ball(-2.9,5.6,6,.48);ball(2.6,9,14);
  }),
  room('Two Lanes, One Blob','A long median splits the table cleanly, making opposed stretches and side switches possible.',({b,ball})=>{
    b('median',0,3.3,0,12.2,.29,.84,'porcelain');
    ball(-2.7,5.1,2);ball(2.7,5.1,10);ball(-2.7,9.2,3);ball(2.7,9.2,11);
  }),
  room('Flatpack Cathedral','Two honest arches support a central roof beam. It is far too grand for two pool balls.',({arch,b,ball})=>{
    arch('near-arch',-3.18,3.18,4.5,2.55,.45,'glass',.36);
    arch('far-arch',-3.18,3.18,11.2,2.55,.45,'glass',.36);
    b('roof-spine',0,4.5,0,11.2,.34,3.25,'porcelain',2.91);
    ball(-1.25,7.8,8);ball(1.25,7.8,15);
  }),
  room('The Misfiled Shelf','Two shelves on real supports; three small balls have rolled underneath the bottom shelf.',({p,b,ball})=>{
    p('near-lower-support',-3.65,3.8,.38,1.12,'glass');p('far-lower-support',-3.65,12.0,.38,1.12,'glass');
    b('low-shelf',-3.65,3.8,-3.65,12.0,.69,1.46,'porcelain',1.12);
    p('near-upper-support',-3.65,3.8,.38,2.5,'glass',1.46);p('far-upper-support',-3.65,12.0,.38,2.5,'glass',1.46);
    b('high-shelf',-3.65,3.8,-3.65,12.0,.69,2.84,'porcelain',2.5);
    ball(-3.65,6.0,1,.40);ball(-3.65,7.8,2,.40);ball(-3.65,9.6,3,.40);
  }),
  room('Private Cul-de-sac','A deep folding bay reserves an entire side of the table for three balls with nowhere urgent to be.',({b,ball})=>{
    b('outer-wall',-4.5,3,-4.5,11.8,.27,.90,'glass');b('inner-wall',-.85,3,-.85,11.8,.27,.90,'glass');
    b('back-wall',-4.5,11.8,-.85,11.8,.27,.90,'porcelain');
    ball(-2.65,5.2,8);ball(-2.65,7.3,9);ball(-2.65,9.4,10);
  }),
  room('Important Tiny Tunnel','A squat portal is built to suit a small ball. Slime can squash through it or go around.',({arch,ball})=>{
    arch('tiny-tunnel',-1.45,1.45,8.0,.98,.36,'porcelain',.34);
    ball(0,8.0,8,.35);ball(0,4.2,2,.52);
  }),
  room('Three Cups, No Prize','Three matching open pockets each contain one completely ordinary ball.',({b,ball})=>{
    for(let i=0;i<3;i++){
      const u=3.5+i*4.1;
      b('cup-back-'+i,-4.4,u-.95,-4.4,u+.95,.21,.72,'porcelain');
      b('cup-near-'+i,-4.4,u-.95,-2.35,u-.95,.21,.72,'porcelain');
      b('cup-far-'+i,-4.4,u+.95,-2.35,u+.95,.21,.72,'porcelain');
      ball(-3.25,u,[1,3,8][i],.49);
    }
  }),
  room('An Unequal Argument','A tall narrow stack faces a broad low stack across a generous aisle.',({pile,ball})=>{
    pile('tall',-3.25,8,[[.93,.48,'glass'],[.77,.63,'porcelain'],[.60,.66,'porcelain'],[.43,.69,'satin']]);
    pile('wide',3.25,8,[[1.13,.36,'glass'],[1.02,.34,'porcelain']]);
    ball(0,4.9,8);ball(0,11.4,12);
  }),
  room('Almost a Spiral','A little spiral-shaped alcove remains open; an outside route avoids making it a trap.',({b,ball})=>{
    b('outer-left',-1.78,4.4,-1.78,11.0,.23,.87,'porcelain');
    b('outer-back',-1.78,11.0,1.78,11.0,.23,.87,'porcelain');
    b('outer-right',1.78,7.3,1.78,11.0,.23,.87,'porcelain');
    b('inner-return',-.45,7.3,1.78,7.3,.23,.87,'satin');
    ball(0,9.1,8,.49);ball(0,4.9,7);
  }),
  room('Bureaucratic Sandwich','Balanced slabs alternate directions like paperwork that has become architecture.',({b,ball})=>{
    b('bottom-file',-2.65,4.7,-2.65,11.0,.58,.72,'glass');
    b('middle-file',-4.55,7.85,-.75,7.85,.54,1.14,'porcelain',.72);
    b('top-file',-2.65,5.4,-2.65,10.3,.48,1.56,'satin',1.14);
    ball(2.7,5.5,10);ball(2.7,10.2,3);
  }),
  room('One Proud Coin','A stack of broad plates holds one tiny metal disc at the exact center.',({pile,p,ball})=>{
    pile('coin-plinth',0,8,[[1.18,.22,'glass'],[1.10,.22,'porcelain'],[1.02,.22,'satin'],[.94,.22,'porcelain'],[.15,.16,'gold']]);
    p('spare-coin-left',-3.55,11.7,.43,.32,'gold');p('spare-coin-right',3.55,11.7,.43,.32,'gold');
    ball(-3.25,5.8,8);ball(3.25,5.8,9);
  }),
  room('Two Sizes of Welcome','One generous stone doorway and one tiny doorway provide very different ideas of hospitality.',({arch,ball})=>{
    arch('generous',-4.45,-.35,8.2,2.52,.31,'porcelain',.38);
    arch('stingy',2.8,4.4,8.2,1.10,.31,'glass',.32);
    ball(-2.4,6.5,1);ball(3.6,7.9,8,.40);
  }),
  room('Waiting Room','Three supported little benches line one side. The balls wait between them.',({p,b,ball})=>{
    for(let i=0;i<3;i++){
      const u=3.8+i*3.8;
      p('leg-a-'+i,-4.1,u,.25,.78,'glass');p('leg-b-'+i,-2.45,u,.25,.78,'glass');
      b('seat-'+i,-4.1,u,-2.45,u,.35,1.04,'porcelain',.78);
    }
    ball(-3.28,5.7,8);ball(-3.28,9.5,12);ball(2.8,5.0,1);
  }),
  room('Awkward Dinner','A high central table and one distant stool leave an enormous conversational gap.',({p,ball})=>{
    p('table-pedestal',0,8,.62,2.50,'glass');p('round-table',0,8,1.58,2.88,'porcelain',2.50);
    p('only-chair',-3.45,8,.44,.76,'satin');
    ball(-1.4,4.8,8);ball(1.4,4.8,4);
  }),
  room('The Zipper Has Opinions','An alternating line of rounded stones offers a close weave and a roomy bypass.',({p,b,ball})=>{
    b('zipper-spine',-4.7,2.7,-4.7,12.3,.18,.49,'satin');
    for(let i=0;i<5;i++)p('link-'+i,i%2?-1.75:-3.5,3.6+i*2.0,.43,1.02,i%2?'glass':'porcelain');
    ball(-2.6,4.65,4,.47);ball(-2.6,8.65,12,.47);
  }),
  room('Pinball Lobby','Four angled cushions funnel into an open central meeting place for two balls.',({b,ball})=>{
    for(const s of [-1,1]){
      b('entrance-'+s,s*4.65,3.2,s*2.2,6.4,.28,.85,'satin');
      b('exit-'+s,s*2.2,9.3,s*4.65,12.5,.28,.85,'satin');
    }
    ball(-.68,7.8,8);ball(.68,7.8,9);
  }),
  room('Crooked Library','Four carefully balanced long stones form a stack that looks carelessly left behind.',({b,ball})=>{
    b('volume-a',-4.3,4.4,-1.5,10.6,.48,.60,'glass');
    b('volume-b',-4.0,5.0,-1.8,10.0,.46,1.04,'porcelain',.60);
    b('volume-c',-4.55,7.5,-1.1,7.5,.43,1.48,'satin',1.04);
    b('volume-d',-3.5,5.7,-2.15,9.3,.40,1.92,'porcelain',1.48);
    ball(2.75,5.6,6);ball(2.75,10.0,14);
  }),
  room('Traffic Circle with No Traffic','Three balls orbit a broad three-tier island, each offering a different side to nudge around.',({pile,ball})=>{
    pile('roundabout',0,8,[[1.32,.43,'glass'],[1.02,.45,'porcelain'],[.70,.50,'satin']]);
    ball(-3.35,8.0,2);ball(3.35,8.0,10);ball(0,4.5,8);
  }),
  room('The Squeeze Audit','A narrow ball-sized aisle is entirely optional; both outside lanes remain wide.',({b,ball})=>{
    b('left-gauge',-.78,3.4,-.78,12.1,.24,1.05,'porcelain');b('right-gauge',.78,3.4,.78,12.1,.24,1.05,'porcelain');
    ball(0,5.4,1,.35);ball(0,7.7,8,.35);ball(0,10.0,9,.35);
  }),
  room('A Very Serious Queue','Five progressively taller posts wait in perfect order. One short post has cut in at the front.',({p,ball})=>{
    for(let i=0;i<5;i++)p('waiting-'+i,-3.2,3.7+i*2.05,.40,.50+i*.40,i%2?'glass':'porcelain');
    p('queue-jumper',-1.65,11.9,.35,.48,'satin');
    ball(-3.2,4.72,8,.43);ball(-3.2,8.82,8,.43);
  }),
  room('Overqualified Goalposts','A huge open goal is followed by a much smaller goal. Both are real supported structures.',({arch,p,ball})=>{
    arch('large-goal',-3.65,3.65,5.0,2.52,.40,'porcelain',.36);
    p('trophy',0,5,.22,3.25,'gold',2.88);
    arch('small-goal',-.66,.66,11.2,1.02,.18,'glass',.24);
    ball(-1.2,6.7,1);ball(1.2,6.7,9);ball(0,11.2,8,.39);
  }),
  room('Stone Helix','Four centered slabs twist into a balanced spiral stack, with room to flow around either side.',({b,ball})=>{
    for(let i=0;i<4;i++){
      const a=i*Math.PI/4,dx=Math.cos(a)*1.55,du=Math.sin(a)*1.55;
      b('twist-'+i,-dx,8-du,dx,8+du,.36,F+(i+1)*.48,i%2?'porcelain':'glass',F+i*.48);
    }
    ball(-3.45,8,4);ball(3.45,8,12);
  }),
  room('Eight-Ball Tribunal','A large presiding stack and four smaller stools form a tiny hearing around one eight ball.',({pile,p,ball})=>{
    pile('presiding',-2.95,10.5,[[.90,.76,'glass'],[.73,.42,'porcelain']]);
    for(const x of [-4.15,-1.75])for(const u of [5.2,7.9])p('juror-'+x+'-'+u,x,u,.32,.76,'porcelain');
    ball(-2.95,6.5,8);ball(2.8,8.3,1);
  })
]);

export const FORMATION_NAMES = Object.freeze(FORMATIONS.map(f=>f.name));

// First visit follows the authored sequence. Later circuits reorder complete
// rooms, preserving each arrangement's composition rather than scattering parts.
export function formationFor(index,seed=46191){
  const count=FORMATIONS.length,cycle=Math.floor(index/count),position=index%count;
  const catalogIndex=cycle===0?position:(position*11+cycle*7+(seed>>>0)%17)%count;
  const mirrored=index===0?false:((Math.imul(index+1,1103515245)^(seed|0)^cycle)&2)!==0;
  return {definition:FORMATIONS[catalogIndex],catalogIndex,mirrored,cycle};
}

export function worldFormation(index,seed=46191){
  const selected=formationFor(index,seed),{definition}=selected,flip=selected.mirrored?-1:1,entry=6-index*FORMATION_LENGTH;
  const pieces=definition.pieces.map(p=>p.type==='post'
    ?{id:index+':'+p.id,type:'post',x:p.x*flip,z:entry-p.u,r:p.r,height:p.height,bottom:p.bottom,material:p.material}
    :{id:index+':'+p.id,type:'bar',ax:p.ax*flip,az:entry-p.au,bx:p.bx*flip,bz:entry-p.bu,r:p.r,height:p.height,bottom:p.bottom,material:p.material});
  const balls=definition.balls.map(p=>({x:p.x*flip,z:entry-p.u,number:p.number,r:p.r}));
  return {index,name:definition.name,description:definition.description,catalogIndex:selected.catalogIndex,mirrored:selected.mirrored,cycle:selected.cycle,pieces,balls};
}
