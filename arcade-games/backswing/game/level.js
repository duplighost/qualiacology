export const LEVEL = {
  id: 'backswing-yard-2',
  title: 'BACKSWING',
  palette: {
    concrete: '#c9c7b6', steel: '#273a50', paint: '#d75f40',
    basin: '#8aa6ad', sky: '#bbced5', ground: '#aaa995', chalk: '#f4e9cb'
  },
  spawn: {x:0, y:2, z:2, heading:0},
  finish: {surfaceId:'apron'},
  chapters: [
    {name:'THE LOW YARD', subtitle:'Find the give in the ground.',startIndex:0},
    {name:'THE OFFSET WORKS',subtitle:'A bend can be spent. Or kept.',startIndex:4},
    {name:'THE HIGH SPAN',subtitle:'Leave yourself a way home.',startIndex:8}
  ],
  surfaces: []
};

const deck = (id,x,y,z,length,width,routeIndex,extra={}) => ({
  id,kind:'deck',x,y,z,length,width,heading:0,routeIndex,
  chapter:Math.min(2,Math.floor(routeIndex/4)),...extra
});
const spring = (id,x,y,z,heading,length,width,routeIndex,extra={}) => ({
  id,kind:'spring',x,y,z,heading,length,width,routeIndex,
  chapter:Math.min(2,Math.floor(routeIndex/4)),stiffness:65,damping:4.6,maxDeflection:2.8,...extra
});

// All placements use the center of the ROOT edge. The bend sampler is shared
// by collision and the render adapter; there is no second visual-only curve.
LEVEL.surfaces.push(deck('apron',0,2,-8,18,20,0,{checkpoint:true,label:'HOME'}));
const turns = [0,0.06,-0.08,0.16,-0.22,0.18,1.15,-1.15,0.18,-0.28,0.18,0];
let root = {x:0,y:2,z:10};
for (let i=0;i<12;i++) {
  const heading=turns[i];
  const length=i===6||i===7?24:i===0?12.5:i<4?13.5:14.5;
  const width=i<3?7.4:i<8?6.6:6.0;
  const index=i+1;
  const id=`span-${String(index).padStart(2,'0')}`;
  LEVEL.surfaces.push(spring(id,root.x,root.y,root.z,heading,length,width,index,{
    label:String(index).padStart(2,'0'), maxDeflection:i<3?2.6:2.9,
    stiffness:i<4?65:i<8?70:76
  }));
  const tip={x:root.x+Math.sin(heading)*length,z:root.z+Math.cos(heading)*length};
  const gap=i===0?3.5:i<4?4.2:4.8;
  const rise=i===0?2.0:i<4?2.45:i<8?2.6:2.8;
  const dock={x:tip.x+Math.sin(heading)*gap,y:root.y+rise,z:tip.z+Math.cos(heading)*gap};
  const dockLength=i===11?13:6.5;
  const dockId=i===11?'summit':`deck-${String(index).padStart(2,'0')}`;
  LEVEL.surfaces.push(deck(dockId,dock.x,dock.y,dock.z,dockLength,i===11?18:10.5,index,{
    checkpoint:true,summit:i===11,label:i===11?'TURNAROUND':index===4?'OFFSET WORKS':index===8?'HIGH SPAN':''
  }));
  // Local lower catch: it returns the runner to this bay's loading root.
  // It cannot bridge the entire yard, so a direct drop cannot erase the return.
  if(i>0) {
    LEVEL.surfaces.push(deck(`catch-${index}`,root.x+width*.65,root.y-1.45,root.z+length*.44,
      length*.52+gap,4.4,index-0.25,{label:'SERVICE',service:true}));
  }
  root={x:dock.x,y:dock.y,z:dock.z+dockLength};
}
// Two real outside lines let a runner leave the main spring held on the way up.
// They are local elastic alternatives, not a staircase bypass of the course.
for (const index of [4,8]) {
  const span=LEVEL.surfaces.find(s=>s.id===`span-${String(index).padStart(2,'0')}`);
  const prior=LEVEL.surfaces.find(s=>s.id===`deck-${String(index-1).padStart(2,'0')}`);
  const next=LEVEL.surfaces.find(s=>s.id===`deck-${String(index).padStart(2,'0')}`);
  prior.width=index===8?34:22; next.width=index===8?34:20;
  const offset=index===8?15:7.5;
  const bx=span.x+offset,bz=span.z;
  // 08 stays parallel and physically separate: 6.127m normal separation,
  // exceeding the two half-widths by .327m across their common length.
  const targetX=next.x+(index===8?15:0);
  const heading=Math.atan2(targetX-bx,next.z-bz),distance=Math.hypot(targetX-bx,next.z-bz);
  LEVEL.surfaces.push(spring(`outside-${index}`,bx,span.y,bz,heading,distance-4.0,5.0,index,{
    label:`${String(index).padStart(2,'0')} / OUTSIDE`,branch:true,stiffness:52,damping:4.3,maxDeflection:3.0
  }));
}
// A short landing lip cuts across the actual 07/08 switchback. Banked strain
// reaches it across the diagonal gap; an ordinary unprepared jump misses.
// Its root joins deck 06 directly, with no route-dependent barriers or rules.
const galleryRoot=LEVEL.surfaces.find(s=>s.id==='deck-06');
LEVEL.surfaces.push(deck('return-gallery',galleryRoot.x,galleryRoot.y,
  galleryRoot.z+galleryRoot.length,6,6.5,6.1,{
    heading:0,chapter:1,service:true,returnGallery:true,label:'HOMEWARD GALLERY'
  }));
LEVEL.bounds={minX:-40,maxX:45,minZ:-24,maxZ:root.z+26,minY:-14,maxY:root.y+36};
LEVEL.summit={x:root.x,y:root.y,z:root.z-5};
LEVEL.route = LEVEL.surfaces.filter(s=>!s.service).map(s=>s.id);

export function centerOf(surface,u=.5) {
  return {x:surface.x+Math.sin(surface.heading)*surface.length*u,
    y:surface.y,z:surface.z+Math.cos(surface.heading)*surface.length*u};
}
