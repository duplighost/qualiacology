// World coordinates: x right, y up, -z forward. All dimensions in meters.
export const TABLE = Object.freeze({
  bodyWidth: 3.8, bodyLength: 6.45,
  feltWidth: 3.12, feltLength: 5.76,
  clothY: 1.44, bodyHeight: 1.5,
  ballRadius: 0.205, pocketRadius: 0.37, pocketAssistRadius: 0.49,
  pockets: [
    {x:-1.54,z:-2.85}, {x:1.54,z:-2.85},
    {x:-1.58,z:0}, {x:1.58,z:0},
    {x:-1.54,z:2.85}, {x:1.54,z:2.85}
  ]
});

const route = [
  {x:0,z:54}, {x:0,z:30}, {x:0,z:4}, {x:12,z:-14},
  {x:25,z:-34}, {x:18,z:-47}, {x:-4,z:-59}, {x:-22,z:-73},
  {x:-20,z:-86}, {x:-6,z:-103}, {x:4,z:-122}, {x:4,z:-145}
];

const buildings = [];
let seed = 31;
for (let i=0;i<route.length-1;i++) {
  const a=route[i], b=route[i+1], dx=b.x-a.x,dz=b.z-a.z;
  const length=Math.hypot(dx,dz), n=Math.max(1,Math.round(length/14));
  const nx=-dz/length,nz=dx/length, yaw=Math.atan2(dx,dz);
  for(let j=0;j<n;j++) {
    const f=(j+.5)/n, cx=a.x+dx*f,cz=a.z+dz*f;
    for(const side of [-1,1]) {
      // The final square has a wider opening; no architecture crosses the road.
      const offset = i>=9?29 : i<2?21:20.5;
      const x=cx+nx*offset*side,z=cz+nz*offset*side;
      const h=6.4+((seed*17)%7)*.8;
      buildings.push({id:'building-'+seed,x,z,width:12,depth:length/n-1.2,
        height:h,yaw,palette:seed%6,seed:seed++,side,
        district:i<2?0:i<5?1:i<9?2:3});
    }
  }
}

const obstacles = [
  {id:'crate-yard',type:'box',x:-9,z:27,width:2.4,depth:2.0,height:1.6,yaw:.1},
  {id:'crate-lane',type:'box',x:6.8,z:8,width:1.7,depth:2.2,height:1.0,yaw:-.14},
  {id:'bollard-a',type:'cylinder',x:17,z:-29,radius:.43,height:1.15},
  {id:'bollard-b',type:'cylinder',x:31.6,z:-34,radius:.43,height:1.15},
  {id:'cut-a',type:'cylinder',x:-22,z:-64,radius:.4,height:1.0},
  {id:'cut-b',type:'cylinder',x:-9,z:-68,radius:.4,height:1.0},
  {id:'cart',type:'box',x:-28,z:-82,width:2.1,depth:3.2,height:1.5,yaw:.13},
  {id:'crate-final',type:'box',x:12,z:-108,width:2.0,depth:2.4,height:1.1,yaw:.2}
];

export const LEVEL = Object.freeze({
  version:1,title:'KEEP PLAYING',table:TABLE,
  start:{x:0,y:0,z:42,yaw:0},
  bounds:{minX:-80,maxX:80,minZ:-164,maxZ:68},
  roadWidth:20,route,buildings,obstacles,
  colliders: [...buildings.map(b=>({...b,type:'box'})), ...obstacles,
    {id:'quay-wall',type:'box',x:4,z:-151,width:69,depth:.9,height:2.2,yaw:0}],
  chapters:[
    {id:0,name:'The back court',eyebrow:'THE LAST NIGHT',
      line:'The club closed. The game didn’t.',
      destination:{x:0,z:4,radius:11},rack:{redCount:1},
      hint:'Roll. Brake. Let the balls do the rest.'},
    {id:1,name:'Washday bend',eyebrow:'OUT THROUGH THE SIDE GATE',
      line:'Nobody said where the next frame had to happen.',
      destination:{x:24,z:-37,radius:12},rack:{redCount:2},
      hint:'Hold a curve. The cushion can set up your shot.'},
    {id:2,name:'The service cut',eyebrow:'TAKE THE LONG WAY',
      line:'A poor shot. An excellent way home.',
      destination:{x:-20,z:-81,radius:12},rack:{redCount:3},
      hint:'A hard brake sends the balls forward.'},
    {id:3,name:'The open square',eyebrow:'ROOM FOR ANOTHER',
      line:'There’s room for a table out here.',
      destination:{x:4,z:-125,radius:15},rack:{redCount:3},
      hint:'Finish the frame. Brake in the square. Stay a while.'}
  ]
});

export function nearestRoad(x,z) {
  let best={distance:Infinity,x:0,z:42,tangentX:0,tangentZ:-1,index:0};
  for(let i=0;i<route.length-1;i++) {
    const a=route[i],b=route[i+1],dx=b.x-a.x,dz=b.z-a.z,len2=dx*dx+dz*dz;
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/len2));
    const qx=a.x+dx*t,qz=a.z+dz*t,d=Math.hypot(qx-x,qz-z);
    if(d<best.distance)best={distance:d,x:qx,z:qz,tangentX:dx/Math.sqrt(len2),tangentZ:dz/Math.sqrt(len2),index:i};
  }
  return best;
}
