const normal = (x,z) => {const n=Math.hypot(x,z);return {nx:x/n,nz:z/n};};
export const LEVEL = {
  width:88, depth:72, cols:177, rows:145,
  start:{x:-21,z:26},
  stencil:[[-24,22],[-28,17],[-28,13],[-23,13],[-18,13],[-13,13],[-10,17],[-10,22],[-15,24],[-20,24],[-20,19],[-20,14],[-20,10]],
  challenges:[
    {id:'first-cut',frameId:'a',index:0,title:'THE FIRST CUT',instruction:'Hold PRESS through a turn. Cross your raised edge and release.',x:-20,z:7,nx:0,nz:-1,width:10,clearance:1.26,kind:'jump',phase:'outward',cue:'A bank makes the jump.',wetness:1},
    {id:'make-room',frameId:'b',index:1,title:'MAKE ROOM',instruction:'Go around the form. Carve an angled takeoff.',x:12,z:-8,...normal(1,-.72),width:10,clearance:1.70,kind:'jump',phase:'outward',cue:'Turn a corner into a launch.',wetness:1},
    {id:'long-way',frameId:'c',index:2,title:'THE LONG WAY',instruction:'Keep your speed. Carry a bank over the drainage cut.',x:19,z:-25,nx:0,nz:-1,width:12,clearance:1.45,kind:'jump',phase:'outward',cue:'Let the shoulder carry you.',wetness:1},
    {id:'cross-tracks',frameId:'b',index:3,title:'CROSS YOUR TRACKS',instruction:'Head back. The ground remembers the way you came.',x:12,z:-8,...normal(-1,.72),width:10,clearance:1.70,kind:'jump',phase:'return',cue:'Your old bank. A new approach.',wetness:.72},
    {id:'what-you-left',frameId:'a',index:4,title:'WHAT YOU LEFT',instruction:'Ride your first cut from the other side.',x:-20,z:7,nx:0,nz:1,width:10,clearance:1.26,kind:'jump',phase:'return',cue:'Find the line inside your marks.',wetness:.48},
    {id:'open-tomorrow',frameId:'d',index:5,title:'BRING IT HOME',instruction:'Follow the open apron back to the entrance.',x:0,z:26,...normal(.66,1),width:14,clearance:.15,kind:'finish',phase:'return',cue:'One last run. Then it stays.',wetness:.25}
  ],
  obstacles:[
    {id:'form',x:0,z:1,hx:4.4,hz:4.0,height:1.05,color:0xd7c1a4},
    {id:'forms-west',x:-33,z:-16,hx:2.2,hz:5.0,height:1.8,color:0x7890a0},
    {id:'forms-east',x:31,z:7,hx:2.8,hz:4.4,height:1.2,color:0xd8a174}
  ],
  channels:[{x:19,z:-19,hx:11,hz:1.5,depth:1.65}],
  safeAnchors:[{x:-21,z:24},{x:-17,z:-1},{x:9,z:-12},{x:19,z:-29},{x:23,z:-16},{x:-24,z:0}]
};
