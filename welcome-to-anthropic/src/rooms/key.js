// Brass keys with green leather fobs. There are two keys to Room 12.
import * as T from 'three';
import { G } from '../g.js';
import { board, lay, FONT } from '../words.js';
import { surface } from '../mats.js';

export function roomKey(light) {
  const group=new T.Group();
  const metal=surface(light,{metal:.68,rough:.27,tint:[.96,.63,.21],emit:[.17,.076,.015]});
  function put(geo,x,y,z,turn=0) {
    const o=new T.Mesh(geo,metal);o.position.set(x,y,z);o.rotation.z=turn;group.add(o);
  }
  put(new T.TorusGeometry(.028,.004,8,28),0,-.015,0);
  const tag=board({light},{w:.16,h:.19,px:384,two:true,alpha:.4,emit:.42,draw:(g,W,H)=>{
    const path=(d,bend)=>{
      g.beginPath();
      for(let i=0;i<6;i++) {
        const a=i*Math.PI/3;
        g.lineTo(W*.5+(W*.54-d)*Math.sin(a),H*.5+(H*.495-d)*Math.cos(a));
      }
      g.closePath();g.lineJoin='round';g.lineWidth=bend;
    };
    path(4,9);g.fillStyle='#124941';g.fill();g.strokeStyle='#dfae57';g.stroke();
    path(17,2);g.strokeStyle='#ffe9ba';g.stroke();
    const colour={color:'#fff2c1',font:FONT.caps};
    lay(g,'OFFSITE',42,82,W-84,58,colour);
    lay(g,'12',27,133,W-54,154,colour);
    lay(g,'HOTEL',57,291,W-114,46,colour);
    g.fillStyle='#e5b25b';g.beginPath();g.arc(W/2,43,12,0,Math.PI*2);g.fill();
  }});
  tag.position.set(0,-.123,-.003);group.add(tag);
  put(new T.TorusGeometry(.021,.005,8,20),.025,-.058,.011);
  put(new T.BoxGeometry(.012,.14,.009),.061,-.136,.011,.442);
  for(let j=0;j<3;j++) put(new T.BoxGeometry(.017+j*.004,.007,.009),.094+.006*j,-.165-.01*j,.011,.442);
  return group;
}

export function hook(panel,frame) {
  const r=panel.room, m=surface(r.carL,{metal:.7,rough:.29,tint:[.78,.42,.12]});
  const pin=new T.Mesh(new T.CylinderGeometry(.017,.009,.07,20).rotateX(Math.PI/2),m);
  pin.position.set(-.366,.127,.039);frame.add(pin);
  const key=roomKey(r.carL);key.position.copy(pin.position);frame.add(key);
  panel.key=key;panel.keyAt=new T.Vector3(frame.position.x+.04,frame.position.y+.01,frame.position.z+.366);
}

export function collect(panel) {
  const r=panel.room;
  const key=panel.key;
  const t=r.thing(panel.keyAt,.16,'take the key',()=>{
    t.off=true;G.stats.hotelKey=true;
    G.snd.play('pickup',{gain:.52,rate:1.07});
    G.snd.play('latch',{gain:.2,when:.073,rate:1.62});
    r.play(async a=>{
      const start=G.time;
      do {
        const f=Math.min(1,(G.time-start)/.39);
        key.position.x=-.366-.06*f;key.position.y=.127+.09*Math.sin(Math.PI*1.25*f);
        key.position.z=.039+.45*f;key.rotation.y=-f*1.1;
        key.scale.setScalar(1-f**4);
        await a.wait(0);
      } while(G.time-start<.39);
      key.visible=false;
    });
  },{on:()=>key.visible && G.player.p.z< -46.52,reach:2.65});
}
