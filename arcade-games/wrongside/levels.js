// All collision profiles are authored here and shared with the renderer.
const PI = Math.PI;
const palette = (sky, ground, outer, inner, accent) => ({sky,ground,outer,inner,accent});
const arc = (id,cx,cy,r,a0=-3.05,a1=-.10,extra={}) => ({id,type:'arc',cx,cy,r,a0,a1,thickness:.42,depth:4.8,driveSign:1,material:'shell',...extra});
const line = (id,x1,y1,x2,y2,extra={}) => ({id,type:'line',x1,y1,x2,y2,thickness:.5,depth:4.8,driveSign:1,material:'bridge',...extra});
const hinge = (id,x,y,extra={}) => ({id,x,y,rest:0,angle:0,omega:0,min:-.16,max:.56,inertia:80,spring:24,damping:14,...extra});
const fin = (x,y,w,h,rotation=0) => ({type:'fin',x,y,w,h,depth:2.5,rotation});
export const LEVELS = [
  {
    id:'the-lip',name:'The Lip',subtitle:'There are two sides to a surface.',
    lesson:'Ride the curve. Turn through it. Keep your speed.',
    palette:palette('#c5d4dc','#d8c5b3','#f8ecda','#ed5638','#334c70'),
    start:{surfaceId:'first',u:.10,side:-1,speed:0},
    route:['first','catcher','arrival'],
    checkpoints:[{id:'catcher',surfaceId:'catcher',u:.30,side:-1,name:'The receiving curve'}],
    bounds:{minX:-18,maxX:48,minY:-12,maxY:48},camera:{x:6,y:11,zoom:1},
    goal:{x:36,y:16.3,w:5,h:3.8},medalTimes:[12,23],
    surfaces:[
      arc('first',0,9,8,-3.04,-.08,{depth:5.4}),
      arc('catcher',21,15,10,-3.08,-.08,{depth:4.7}),
      line('arrival',32.25,14.2,40,14.2,{depth:6}),
    ],hinges:[],props:[fin(-14,1,2,21,-.07),fin(43,5,3,33,.08)],
    hintSteps:[
      {until:3,text:'A / D  ·  ride the curve'},
      {until:7,text:'SPACE  ·  turn through the shell'},
      {until:14,text:'X  ·  peel away     SHIFT  ·  hold your grip'},
    ],
  },
  {
    id:'underhand',name:'Underhand',subtitle:'The way round is underneath.',
    lesson:'Grip the far face. Peel when the angle is yours.',
    palette:palette('#c9d6ca','#c7c5ae','#e7ecd9','#ca5a48','#244d58'),
    start:{surfaceId:'run-in',u:.11,side:-1,speed:0},
    route:['run-in','under-cup','crown','arrival'],
    checkpoints:[{id:'under-cup',surfaceId:'under-cup',u:.30,side:-1,name:'The moving cradle'},{id:'crown',surfaceId:'crown',u:.50,side:1,name:'The crown'}],
    bounds:{minX:-18,maxX:73,minY:-17,maxY:47},camera:{x:3,y:12,zoom:1},
    goal:{x:61,y:18,w:6,h:4},medalTimes:[19,34],
    surfaces:[
      arc('run-in',0,11,9,-3.04,-.12,{depth:5.2}),
      line('overhang',13,20,30,20,{thickness:1.2,depth:5.8,material:'metal'}),
      arc('under-cup',25,16,10,-3.10,-.06,{depth:4.5,motion:{axis:'y',amplitude:1.2,frequency:.65,phase:.2}}),
      arc('crown',46,15,10,.08,PI-.08,{driveSign:-1,depth:4.2}),
      line('arrival',56.5,15.8,65,15.8,{depth:6}),
      arc('second-chance',17,-1,7,-3.03,-.10,{depth:3.2,material:'metal'}),
    ],hinges:[],props:[fin(-14,0,3,25),fin(69,3,3,35,-.08)],
    hintSteps:[{until:6,text:'Hold SHIFT to stay on the outside.'},{until:14,text:'Space turns through a shell. X lets it go.'}],
  },
  {
    id:'give',name:'Give',subtitle:'Your weight is an argument.',
    lesson:'A fast low run loads the hinge. Use the opening.',
    palette:palette('#dfc8bf','#d4af99','#fff0d9','#bc4032','#38536b'),
    start:{surfaceId:'lever-bowl',u:.35,side:-1,speed:0},
    route:['lever-bowl','lever-wing','high-catch','arrival'],
    checkpoints:[{id:'high-catch',surfaceId:'high-catch',u:.30,side:-1,name:'The high curve'}],
    bounds:{minX:-22,maxX:64,minY:-18,maxY:58},camera:{x:1,y:15,zoom:.96},
    goal:{x:54,y:30.55,w:6,h:4.5},medalTimes:[23,42],
    surfaces:[
      arc('lever-bowl',-2,14,10,-3.06,-.04,{hingeId:'main',depth:6}),
      line('lever-wing',9.25,14,27,14,{hingeId:'main',depth:5.1}),
      arc('high-catch',41,28,9,-3.06,-.04,{depth:5.2}),
      line('arrival',51.25,28.1,59,28.1,{depth:6}),
      arc('recovery',22,-3,9,-3.05,-.08,{depth:3.8,material:'metal'}),
    ],hinges:[hinge('main',8,14,{inertia:100,spring:900,damping:85,max:.58,latchAngle:.43,latchDirection:1})],
    props:[fin(-18,5,3,28,-.04),fin(63,9,3,39,.04)],
    hintSteps:[{until:6,text:'The hinge moves because you push on the curve.'},{until:15,text:'Low and fast loads the long side. The wing lifts.'}],
  },
  {
    id:'counterweight',name:'Counterweight',subtitle:'Same motion. Different leverage.',
    lesson:'Read the pivot. A new contact changes the opening.',
    palette:palette('#bdd1d3','#c5b7a7','#f2e6d1','#db7250','#273f5e'),
    start:{surfaceId:'first-bowl',u:.30,side:-1,speed:0},
    route:['first-bowl','first-wing','second-bowl','second-wing','upper-catch','arrival'],
    checkpoints:[{id:'second-bowl',surfaceId:'second-bowl',u:.30,side:-1,name:'The heavy bowl'},{id:'upper-catch',surfaceId:'upper-catch',u:.30,side:-1,name:'The upper curve'}],
    bounds:{minX:-20,maxX:86,minY:-20,maxY:64},camera:{x:1,y:13,zoom:.94},
    goal:{x:76,y:36.3,w:6,h:4},medalTimes:[29,51],
    surfaces:[
      arc('first-bowl',-1,13,8,-3.06,-.04,{hingeId:'light',depth:4.7}),
      line('first-wing',8.25,13,20,13,{hingeId:'light',depth:4.7}),
      arc('second-bowl',33,23,10,-3.06,-.04,{hingeId:'heavy',depth:6.1}),
      line('second-wing',44.25,23,54,23,{hingeId:'heavy',depth:5.3}),
      arc('upper-catch',64,34,9,-3.07,-.06,{depth:4.5}),
      line('arrival',74.25,34.1,81,34.1,{depth:6}),
      arc('low-catch',28,-4,11,-3.06,-.04,{depth:3.4,material:'metal'}),
    ],hinges:[
      hinge('light',7,13,{inertia:90,spring:850,damping:80,max:.56,latchAngle:.44,latchDirection:1}),
      hinge('heavy',43,23,{inertia:130,spring:1100,damping:105,max:.55,latchAngle:.42,latchDirection:1}),
    ],props:[fin(-16,8,3,32),fin(83,13,3,45,.06)],
    hintSteps:[{until:7,text:'A long lever needs a different approach.'},{until:16,text:'Turn to catch the far face. Keep the speed you earned.'}],
  },
  {
    id:'finishing-room',name:'The Finishing Room',subtitle:'Do not let it finish you.',
    lesson:'Move with the shell. Pick your moment through the press.',
    palette:palette('#bcc6d1','#c6b5a6','#efdfc8','#c64a39','#3b425a'),
    start:{surfaceId:'entry',u:.10,side:-1,speed:0},
    route:['entry','moving-cradle','rising-catch','final-bridge','arrival'],
    checkpoints:[{id:'moving-cradle',surfaceId:'moving-cradle',u:.30,side:-1,name:'The moving cradle'},{id:'rising-catch',surfaceId:'rising-catch',u:.30,side:-1,name:'The rising curve'},{id:'final-bridge',surfaceId:'final-bridge',u:.25,side:1,name:'The last bridge'}],
    bounds:{minX:-20,maxX:85,minY:-18,maxY:57},camera:{x:0,y:12,zoom:.94},
    goal:{x:74,y:27.45,w:6,h:4.5},medalTimes:[27,50],
    surfaces:[
      arc('entry',0,11,9,-3.05,-.08,{depth:5.2}),
      arc('moving-cradle',25,16,10,-3.06,-.08,{depth:5.0,motion:{axis:'y',amplitude:2.5,frequency:.72,phase:.4}}),
      line('press',18,25,32,25,{depth:6.2,thickness:2.8,material:'metal',hazard:true,motion:{axis:'y',amplitude:5.2,frequency:1.1,phase:1.2}}),
      arc('rising-catch',47,24,10,-3.07,-.06,{depth:4.9,motion:{axis:'y',amplitude:1.6,frequency:.54,phase:2}}),
      line('final-bridge',57,23.4,67,25,{depth:4.5}),
      line('arrival',67,25,79,25,{depth:6}),
      arc('lower-return',30,-5,8,-3.05,-.05,{depth:3.4,material:'metal'}),
    ],hinges:[],props:[fin(-15,5,3,29),fin(83,11,3,37)],
    hintSteps:[{until:6,text:'The dark press is solid. Wait, or take its underside.'},{until:15,text:'A moving catch lends you its motion.'}],
  },
  {
    id:'unfinished',name:'Unfinished',subtitle:'Leave it open.',
    lesson:'Every opening is a consequence of the way you move.',
    palette:palette('#ddd6c9','#d8bca4','#fff0d6','#ef6a46','#3d5062'),
    start:{surfaceId:'inner-bowl',u:.35,side:-1,speed:0},
    route:['inner-bowl','inner-wing','middle-bowl','middle-wing','outer-bowl','outer-wing','last-catch','arrival'],
    checkpoints:[{id:'middle-bowl',surfaceId:'middle-bowl',u:.30,side:-1,name:'The middle bowl'},{id:'outer-bowl',surfaceId:'outer-bowl',u:.30,side:-1,name:'The outer bowl'},{id:'last-catch',surfaceId:'last-catch',u:.30,side:-1,name:'The final curve'}],
    bounds:{minX:-24,maxX:142,minY:-23,maxY:75},camera:{x:1,y:15,zoom:.92},
    goal:{x:135,y:46.2,w:7,h:5},medalTimes:[38,67],
    surfaces:[
      arc('inner-bowl',-2,14,9,-3.06,-.04,{hingeId:'inner',depth:6.2}),
      line('inner-wing',8.25,14,20,14,{hingeId:'inner',depth:5.4}),
      arc('middle-bowl',40,24,10,-3.07,-.04,{hingeId:'middle',depth:5.4}),
      line('middle-wing',51.25,24,61,24,{hingeId:'middle',depth:5}),
      arc('outer-bowl',81,35,11,-3.08,-.04,{hingeId:'outer',depth:6}),
      line('outer-wing',93.25,35,103,35,{hingeId:'outer',depth:5.1}),
      arc('last-catch',120,44,9,-3.06,-.07,{depth:4.8}),
      line('arrival',130.25,43.5,139,43.5,{depth:6}),
      arc('lower-return',31,-5,12,-3.06,-.05,{depth:3.4,material:'metal'}),
    ],hinges:[
      hinge('inner',7,14,{inertia:95,spring:900,damping:85,max:.56,latchAngle:.42,latchDirection:1}),
      hinge('middle',50,24,{inertia:130,spring:1050,damping:105,max:.55,latchAngle:.42,latchDirection:1}),
      hinge('outer',92,35,{inertia:150,spring:1200,damping:115,max:.58,latchAngle:.44,latchDirection:1}),
    ],props:[fin(-19,10,4,43,-.05),fin(146,19,4,63,.05)],
    hintSteps:[{until:7,text:'Open one shell. Carry the movement into the next.'},{until:18,text:'The last opening uses everything you already know.'}],
  },
];
export function formatTime(seconds){
  if(!Number.isFinite(seconds)) return '—';
  const min=Math.floor(seconds/60), sec=seconds%60;
  return min ? `${min}:${sec.toFixed(2).padStart(5,'0')}` : `${sec.toFixed(2)}s`;
}
export function medalFor(level,seconds){
  return seconds<=level.medalTimes[0]?'Gold':seconds<=level.medalTimes[1]?'Silver':'Complete';
}
