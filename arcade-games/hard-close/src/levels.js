const NAMES = ['TIME CLOCK', 'SORT LINE', 'SHUTTER BANK', 'LOADING LOFT', 'CROSS-DOCK', 'MAIN DRIVE'];
const COLORS = [0xbc513c,0xa84936,0xd29a47,0x466d71,0xb85040,0xc17b45];

export function buildLevel({prototype=false}={}) {
  const count=prototype?1:6, sections=[],platforms=[],doors=[],shutters=[];
  const length=count*64;
  const platform=(id,x,z,w,d,y,section,kind='landing',checkpoint=false)=>platforms.push({id,x,z,w,d,y,section,kind,checkpoint});
  platform('staff-exit',0,-13,20,16,0,0,'exit',false);
  for(let i=0;i<count;i++){
    const z=i*64, y=i*2.6;
    sections.push({id:i,name:NAMES[i],startZ:z,endZ:z+64,y,color:COLORS[i]});
    const shift=[0,2,-2,1,-3,0][i];
    platform(`p${i}a`,0,z+6.5,27,23,y,i,'apron',true);
    platform(`p${i}b`,shift,z+33,23,16,y+1.3,i,'landing');
    platform(`p${i}c`,0,z+56.5,27,17,y+2.6,i,'landing');
    // Connected low service spurs reach every resting grip edge. They sit below
    // the next deck: an ordinary hop cannot climb 1.3 m, but return travel can
    // descend them safely without resetting a door or requiring a timed catch.
    platform(`p${i}sA`,-5,z+21,8,7,y,i,'recovery');
    platform(`p${i}sB`,shift+5,z+44,8,7,y+1.3,i,'recovery');
    const shutterId=i===0?'shutter0':`shutter${i}`;
    shutters.push({id:shutterId,x:shift,y:y+1.3,z:z+28.5,w:18,h:5.1,period:10.5+i*.31,phase:i*1.21+2.4,section:i});
    doors.push({id:`d${i}a`,x:-6,y:y+1.25,z:z+15.3,r:6,axis:'y',angle:0,minAngle:-1.42,maxAngle:1.42,mass:i===1?1.6:1,forwardSign:1,section:i,shutterId:null,final:false});
    // Second hinge starts toward the center; incoming forward motion gives clockwise rotation.
    const hatch=i===3;
    doors.push(hatch?
      {id:`d${i}b`,x:shift,y:y+7.65,z:z+35.1,r:6,axis:'x',angle:-1.0,minAngle:-1.05,maxAngle:.65,mass:1.45,forwardSign:1,section:i,shutterId,final:false}:
      {id:`d${i}b`,x:shift+6,y:y+2.55,z:z+37.5,r:6,axis:'y',angle:Math.PI,minAngle:Math.PI-1.42,maxAngle:Math.PI+1.42,mass:i===2?1.65:1.15,forwardSign:-1,section:i,shutterId,final:false});
  }
  const fy=count*2.6;
  platform('drive-platform',0,length+10,29,27,fy,count-1,'drive',true);
  doors.push({id:'main-drive',x:-7,y:fy+1.25,z:length+10,r:7,axis:'y',angle:0,minAngle:-1.42,maxAngle:1.42,mass:2.2,forwardSign:1,section:count-1,shutterId:null,final:true});
  // Outbound exit is closed by a visible mechanical gate, not an invisible victory plane.
  return {length,start:{x:0,y:0,z:3},exit:{x:0,y:0,z:-13},sections,platforms,doors,shutters,prototype};
}
