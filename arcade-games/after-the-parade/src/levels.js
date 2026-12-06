// Authoritative collision and rendering geometry. Forward is negative Z.
// Surface/obstacle y values are cuboid centres, not their top faces.
export function roadY(level, z) { return z * level.slope; }

function road(x, from, to, width, slope, kind = 'road') {
  const rx = -Math.atan(slope), h = 1.2, z = -(from + to) / 2;
  return { x, y:z*slope-h/(2*Math.cos(rx)), z, w:width, h,
    d:(to-from+0.45)/Math.cos(rx), rx, kind };
}
function block(x, s, w, h, d, slope, kind = 'barricade') {
  return {x,y:-s*slope+h/2,z:-s,w,h,d,rx:0,kind};
}
function ramp(x, start, run, width, rise, slope) {
  const angle = Math.atan(rise/run-slope), h = 0.8;
  const z = -start-run/2, nearY=-start*slope;
  return {x, y:nearY+(rise-run*slope)/2-h/(2*Math.cos(angle)), z,
    w:width,h,d:run/Math.cos(angle),rx:angle,kind:'ramp'};
}
function stop(id, x, s, count, slope) {
  return {id,x,y:-s*slope,z:-s,count,radius:6.8};
}
function checkpoint(id, x, s, slope) {return {id,x,y:-s*slope+1.72,z:-s};}
function base(id, name, subtitle, length, width, slope, theme, palette) {
  return {id,name,subtitle,length,width,slope,theme,palette,
    start:{x:0,y:1.72,z:0},surfaces:[],obstacles:[],ramps:[],gusts:[],stops:[],checkpoints:[],
    finish:{x:0,y:-length*slope,z:-length,radius:11,requiresFlare:false},
    route:[]};
}

const yard = base('parade-yard','THE PARADE YARD','One enormous head. A city to cross.',330,30,0.035,'yard',
  {sky:'#91c6d9',fog:'#d3d9c9',road:'#d7bd91',plaster:'#e9b394',accent:'#b53c34',shadow:'#53606a'});
yard.surfaces=[road(0,-25,350,30,yard.slope)];
yard.obstacles=[block(-7,62,18,2.7,7,yard.slope),block(7,156,18,2.7,7,yard.slope),
  block(-8.625,231,12.75,5,3.5,yard.slope,'pinch'),block(8.625,231,12.75,5,3.5,yard.slope,'pinch')];
yard.ramps=[ramp(0,97,19,14,4.8,yard.slope)];
yard.surfaces.push(...yard.ramps);
yard.gusts=[{x:0,y:-1,z:-132,w:27,h:18,d:42,fx:2.5,fy:7,fz:-1}];
yard.stops=[stop('yard-a',6,26,3,yard.slope),stop('yard-b',-8,185,2,yard.slope)];
yard.checkpoints=[checkpoint('yard-start',0,0,yard.slope),checkpoint('yard-half',0,172,yard.slope),checkpoint('yard-gate',0,245,yard.slope)];
yard.route=[{s:0,x:0},{s:40,x:7},{s:70,x:7},{s:95,x:0},{s:125,x:-7},{s:165,x:-7},{s:195,x:0},{s:250,x:0},{s:330,x:0}];

const switchback=base('switchback','THE SWITCHBACK','Fold wide. Turn tight.',390,32,.055,'switchback',
  {sky:'#95c2d3',fog:'#d9c4ad',road:'#cda47f',plaster:'#e8b29c',accent:'#47678c',shadow:'#625366'});
switchback.surfaces=[road(0,-25,415,32,switchback.slope)];
switchback.obstacles=[block(-7,72,21,3.2,7,switchback.slope),block(7,138,21,3.2,7,switchback.slope),
  block(-7,214,21,3.2,7,switchback.slope),block(7,280,21,3.2,7,switchback.slope),
  block(-9.125,341,13.75,5,4,switchback.slope,'pinch'),block(9.125,341,13.75,5,4,switchback.slope,'pinch')];
switchback.stops=[stop('switch-a',-9,32,2,switchback.slope),stop('switch-b',9,175,3,switchback.slope),stop('switch-c',-8,309,2,switchback.slope)];
switchback.checkpoints=[checkpoint('switch-start',0,0,switchback.slope),checkpoint('switch-mid',-8,155,switchback.slope),checkpoint('switch-end',-7,296,switchback.slope)];
switchback.route=[{s:0,x:0},{s:45,x:9},{s:80,x:9},{s:115,x:-9},{s:150,x:-9},{s:188,x:9},{s:225,x:9},{s:256,x:-9},{s:292,x:-9},{s:328,x:0},{s:390,x:0}];

const wash=base('washline','THE WASHLINE','The paper remembers the wind.',420,30,.045,'washline',
  {sky:'#78b8ce',fog:'#d5d7b8',road:'#d4bea0',plaster:'#e6c392',accent:'#376a91',shadow:'#4b646b'});
wash.surfaces=[road(0,-25,150,30,wash.slope),road(0,178,445,30,wash.slope),
  road(7,120,136,44,wash.slope,'detour'),road(22,130,194,12,wash.slope,'detour'),road(7,183,200,44,wash.slope,'detour')];
wash.ramps=[ramp(0,129,21,13,5,wash.slope),ramp(-4,277,21,15,5.5,wash.slope)];wash.surfaces.push(...wash.ramps);
wash.gusts=[{x:0,y:-1,z:-169,w:29,h:26,d:64,fx:2.4,fy:5.5,fz:-2},
  {x:-2,y:-7,z:-322,w:30,h:25,d:54,fx:-3,fy:4.8,fz:-1}];
wash.obstacles=[block(-7,68,18,2.8,7,wash.slope),block(8,241,17,3.1,7,wash.slope),
  block(-8.625,370,12.75,5,4,wash.slope,'pinch'),block(8.625,370,12.75,5,4,wash.slope,'pinch')];
wash.stops=[stop('wash-a',7,30,2,wash.slope),stop('wash-b',-8,212,4,wash.slope)];
wash.checkpoints=[checkpoint('wash-start',0,0,wash.slope),checkpoint('wash-flight',0,108,wash.slope),checkpoint('wash-second',-3,263,wash.slope),checkpoint('wash-gate',0,385,wash.slope)];
wash.route=[{s:0,x:0},{s:45,x:7},{s:79,x:7},{s:115,x:0},{s:187,x:0},{s:220,x:-7},{s:250,x:-7},{s:279,x:-4},{s:309,x:-4},{s:347,x:0},{s:420,x:0}];

const canal=base('canal-cut','THE CANAL CUT','Carry the weight. Keep the air.',450,32,.05,'canal',
  {sky:'#9cbed0',fog:'#d7d1b8',road:'#c7b28f',plaster:'#deae91',accent:'#4b7b7f',shadow:'#4d6571'});
canal.surfaces=[road(0,-25,127,32,canal.slope),road(0,159,281,32,canal.slope),road(0,317,475,32,canal.slope),
  road(8,95,112,48,canal.slope,'detour'),road(23,106,179,12,canal.slope,'detour'),road(8,164,181,48,canal.slope,'detour'),
  road(-8,249,265,48,canal.slope,'detour'),road(-23,260,337,12,canal.slope,'detour'),road(-8,322,339,48,canal.slope,'detour')];
canal.ramps=[ramp(0,105,22,14,5.6,canal.slope),ramp(0,258,23,14,6,canal.slope)];canal.surfaces.push(...canal.ramps);
canal.gusts=[{x:0,y:-1,z:-143,w:32,h:28,d:60,fx:-3.6,fy:6,fz:-1.8},
  {x:0,y:-8,z:-300,w:34,h:30,d:70,fx:4,fy:6.2,fz:-2.2}];
canal.obstacles=[block(8,66,20,3,7,canal.slope),block(-8,215,20,3,7,canal.slope),
  block(-9.125,393,13.75,5,4,canal.slope,'pinch'),block(9.125,393,13.75,5,4,canal.slope,'pinch')];
canal.stops=[stop('canal-a',-8,30,3,canal.slope),stop('canal-b',8,190,3,canal.slope),stop('canal-c',-8,352,2,canal.slope)];
canal.checkpoints=[checkpoint('canal-start',0,0,canal.slope),checkpoint('canal-first',0,91,canal.slope),checkpoint('canal-second',0,242,canal.slope),checkpoint('canal-last',0,365,canal.slope)];
canal.route=[{s:0,x:0},{s:45,x:-8},{s:76,x:-8},{s:101,x:0},{s:166,x:0},{s:192,x:8},{s:226,x:8},{s:254,x:0},{s:450,x:0}];

const descent=base('grand-descent','THE GRAND DESCENT','The whole city beneath your paper skin.',440,34,.085,'descent',
  {sky:'#d5bfa9',fog:'#dfb79f',road:'#d5a47f',plaster:'#df9d85',accent:'#b84a42',shadow:'#6b5670'});
descent.surfaces=[road(0,-25,179,34,descent.slope),road(0,211,465,34,descent.slope),
  road(-7,147,163,48,descent.slope,'detour'),road(-24,158,232,12,descent.slope,'detour'),road(-7,216,233,48,descent.slope,'detour')];
descent.ramps=[ramp(0,157,22,14,6,descent.slope),ramp(0,313,22,15,5.6,descent.slope)];descent.surfaces.push(...descent.ramps);
descent.obstacles=[block(-7,63,22,3,7,descent.slope),block(7,121,22,3,7,descent.slope),
  block(-8,274,20,3.2,7,descent.slope),block(-9.625,394,14.75,5,4,descent.slope,'pinch'),block(9.625,394,14.75,5,4,descent.slope,'pinch')];
descent.gusts=[{x:0,y:-7,z:-196,w:34,h:30,d:67,fx:3.7,fy:5.8,fz:-1.2},
  {x:0,y:-22,z:-351,w:34,h:28,d:65,fx:-2.5,fy:4.5,fz:-1}];
descent.stops=[stop('descent-a',8,29,3,descent.slope),stop('descent-b',-8,240,4,descent.slope)];
descent.checkpoints=[checkpoint('descent-start',0,0,descent.slope),checkpoint('descent-flight',0,145,descent.slope),checkpoint('descent-run',7,291,descent.slope),checkpoint('descent-home',0,410,descent.slope)];
descent.route=[{s:0,x:0},{s:40,x:9},{s:73,x:9},{s:101,x:-9},{s:132,x:-9},{s:156,x:0},{s:224,x:0},{s:253,x:8},{s:285,x:8},{s:310,x:0},{s:440,x:0}];

const dock=base('last-crossing','THE LAST CROSSING','Open. Let them through.',340,32,.04,'dock',
  {sky:'#dfbba3',fog:'#e9c5a5',road:'#c4ab91',plaster:'#d8ab96',accent:'#3e707d',shadow:'#5d5b6d'});
dock.surfaces=[road(0,-25,380,32,dock.slope)];
dock.obstacles=[block(8,72,20,2.8,7,dock.slope),block(-8,145,20,2.8,7,dock.slope),
  block(-9.125,218,13.75,5,4,dock.slope,'pinch'),block(9.125,218,13.75,5,4,dock.slope,'pinch'),
  block(-6,341,2,1.5,18,dock.slope,'cradle'),block(6,341,2,1.5,18,dock.slope,'cradle')];
dock.stops=[stop('dock-a',-8,30,3,dock.slope)];
dock.checkpoints=[checkpoint('dock-start',0,0,dock.slope),checkpoint('dock-gate',0,238,dock.slope),checkpoint('dock-cradle',0,306,dock.slope)];
dock.finish={x:0,y:-dock.length*dock.slope,z:-dock.length,radius:4.5,requiresFlare:true};
dock.route=[{s:0,x:0},{s:46,x:-8},{s:84,x:-8},{s:120,x:8},{s:157,x:8},{s:192,x:0},{s:340,x:0}];

// First-course braking, turning, launch, actual pinch footprint and recovery were
// runtime-proven before this authored expansion. All chapters are separately tested.
export const LEVELS = [yard,switchback,wash,canal,descent,dock];
export const BODY_RADIUS = 1.6;
