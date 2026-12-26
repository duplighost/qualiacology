// You can forget the key. They can't be any less helpful than that.
import * as T from 'three';
import { Housekeeping } from './housekeeping.js';
import { roomKey } from './key.js';
import { board, lay, FONT } from '../words.js';
import { tween } from '../props.js';
import { G } from '../g.js';
import { smooth } from '../player.js';

const V = (...a)=>new T.Vector3(...a);

export class CheckIn {
  constructor(hotel,ring) {
    this.h=hotel;this.r=ring;
    this.sweep=new Housekeeping(ring);
    const a=ring.doors.land;
    this.d=ring.door(a,hotel.doors.in,'leaf2',{max:1.76,side:1});
    ring.hotelBlank.visible=false; ring.hotelStop.off=true;
    const loc=(x,y,z)=>V(x,y,z).applyMatrix4(a.frame);
    this.handle=loc(-.364,1.02,.048); this.mid=loc(0,1.18,0);
    this.glow=loc(0,.64,.64);
    this.key=roomKey(ring.light);
    this.pin=loc(-.364,1.01,.109);this.start=loc(0,.015,.06);
    this.key.scale.setScalar(1.32);
    ring.scene.add(this.key);
    const sign=board(ring,{w:.346,h:.224,px:444,emit:.29,draw(g,w,h) {
      g.fillStyle='#0b4640';g.fillRect(0,0,w,h);
      g.lineWidth=5;g.strokeStyle='#edbd75';g.strokeRect(8,8,w-16,h-16);
      lay(g,'12',0,19,w,h*.58,{font:FONT.caps,color:'#ffe6aa'});
      lay(g,'SEA VIEW',0,h*.65,w,h*.24,{font:FONT.caps,color:'#ffe6aa',track:.076});
    }});
    sign.position.copy(loc(0,1.62,.031));ring.scene.add(sign);this.plate=sign;
    // Sun spilling under the door. It fades in a narrow column as it swings open.
    this.light=ring.mesh(new T.PlaneGeometry(2.58,4.32),ring.fxmat({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{opening:{value:0}},
      fs:`uniform float opening;
      void main(){ CLIP
        vec2 p=vec2((vUv.x-.5)*2.58, vUv.y*4.32);
        float d=abs(p.x+.114*p.y), l=1.-smoothstep(.425,.492+p.y*.056,d);
        float k=(.56*exp(-p.y*3.1)+opening*.42*exp(-p.y*.45))*l;
        o=vec4(vec3(1.,.49,.22),k);
      }`
    }));
    this.light.position.copy(loc(0,.018,2.16));
    this.light.rotation.x=-Math.PI/2;
    this.reset();
  }
  reset() {
    this.d.want=0; this.d.set(0);
    this.busy=false;
    this.key.visible=this.light.visible=false; this.plate.visible=true;
    this.h.reset();this.sweep.reset();
  }
  invite() {
    const r=this.r,d=this.d;
    this.light.visible=true; this.key.visible=!!G.stats.hotelKey;
    this.key.position.copy(this.pin);this.key.rotation.set(0,0,.02);
    const t=r.thing(this.mid,.68,'knock',()=>this.visit(t),{
      on:()=>!this.busy && !r.dark && d.ang<.02 && d.want===0,reach:2.83
    });
    if(G.stats.hotelKey) t.word='turn the key';
    let atDoor=false;
    r.every(dt=>{
      this.sweep.tick(dt);
      const p=G.player,here=p.room===r;
      const dist=here?p.p.distanceTo(this.mid):1e3;
      if(here&&d.want>0&&dist>5.35) d.close();
      if(!here&&p.room===this.h) atDoor=true;
      if(here && atDoor && dist>2.48 && d.want>0) { d.close();atDoor=false; }
      const dark=r.dark;
      this.plate.visible=d.ang<.012&&!dark;
      this.light.visible=!dark;
      this.light.material.uniforms.opening.value=smooth(0,1.05,d.ang);
      if(!this.busy) {
        this.key.visible=G.stats.hotelKey&&!dark&&d.ang<.012;
        this.key.rotation.z=.044*Math.sin(G.time*4.14);
      }
      const g=!here||dark?0:smooth(6.8,1.4,dist)*(.115+.4*smooth(.03,1.1,d.ang));
      if(g>0||G.snd.loops.pier) {
        if(g>0) G.snd.loop('pier','breakers',{gain:g,fade:.3,at:this.mid,ref:1.85});
        else G.snd.unloop('pier',.52);
      }
    });
  }
  hush() {
    this.d.close();this.light.visible=this.key.visible=this.plate.visible=false;
    G.snd.unloop('pier',.15);
  }
  visit(t) {
    const r=this.r,d=this.d;
    if(this.busy||r.dark) return;
    this.busy=true;
    r.play(async a=>{
      if(!G.stats.hotelKey) {
        G.snd.play('knock',{at:this.mid,gain:.5,rate:.9});
        G.snd.play('knock',{at:this.mid,gain:.37,rate:.91,when:.24});
        await a.wait(.54);
        if(!r.dark&&!G.snd.live.size) G.snd.say('ht_lost',{at:this.mid,ref:2.3,wet:.84});
        await a.wait(2.32);
        if(r.dark||!r.here()){this.busy=false;return;}
        G.stats.hotelKey=true;
        G.snd.play('pickup',{at:this.start,gain:.61});
        this.key.visible=true;
        await tween(a,.39,k=>{
          this.key.position.copy(this.start);this.key.position.z+=k*.83;
          this.key.rotation.set(-1.55,0,.68*k);
        });
        await a.wait(.28);
        const from=this.key.position.clone();
        await tween(a,.50,k=>{
          this.key.position.lerpVectors(from,this.pin,k);this.key.position.y+=.42*Math.sin(Math.PI*k);
          this.key.rotation.set(-1.55*(1-k),0,.68*(1-k));
        });
      }
      t.word='turn the key';
      G.snd.play('latch',{at:this.handle,gain:.48,rate:.9});
      await tween(a,.25,k=>{this.key.rotation.z=k*1.38;this.key.position.z=this.pin.z-.036*k;});
      this.key.visible=false;
      if(r.here()&&!r.dark&&G.player.p.distanceTo(this.mid)<4.5) {
        d.open();G.snd.play('door_open',{at:this.handle,gain:.53,rate:.92});
      }
      this.key.position.copy(this.pin);this.busy=false;
    });
  }
}
