// The hotel someone made up in the lift.
import * as T from 'three';
import { G } from '../g.js';
import { Place } from '../place.js';
import { Nap } from './nap.js';
import { CheckIn } from './checkin.js';
import { tidePool, Holiday } from './watch.js';
import { furnish } from './resort.js';
import { SUN, coastline, sandLevel } from './tide.js';

export class Offsite extends Place {
  constructor() { super('offsite',0); }
  async load() {
    this.far=327; this.sight=16; this.loud=.72;
    this.gate('in',{pos:[0,0,0],n:[0,0,-1],w:.96,h:2.1});
    this.box(-12.8,-12.89,12.8,0,[['s',-.48,.48]]);
    this.echo={time:.245,wet:.05,bright:2500};
    this.look={exposure:1.02,min:.52,max:1.66,bloom:.14,vig:.29,con:1.06,sat:1.10,ao:.82,aoR:.5};
    this.sky.setRGB(.51,.26,.28);
    const u=this.light.u;
    u.uLowD.value.copy(SUN); u.uLowC.value.set(3.64,1.69,.64);
    u.uFog.value.set(1.1,.49,.31,.016); u.uFogH.value.set(0,0,5,1);
    u.uFogS.value.set(.74,.27,.061,7);
    u.uAmb.value=1.58;
    coastline(this);furnish(this);tidePool(this);
    this.holiday=new Holiday(this);this.nap=new Nap(this);
    G.snd.load(['backwash','breakers',...['shore','wade'].flatMap(k=>[1,2,3,4].map(i=>'step_'+k+i))]);
    this.reset();
  }
  link() {
    const r=this.doors.in.to?.room;
    if (!r) return false;
    this.porter=r.hotel=new CheckIn(this,r);
    return true;
  }
  reset() {
    this.quit();this.time=0;this.low=0;this.taken=0;this.holiday.reset();this.nap.reset();
    this.sunset.uBeachTime.value=this.sunset.uLowT.value=0;
  }
  floor(p) { return sandLevel(p.x,p.z); }
  surface(p) { return Math.abs(p.x)<.88&&p.z> -2.22 ? 'wood':p.y<-.57-this.low*1.31 ? 'wade':'shore'; }
  begin() { this.came(); }
  came() {
    this.porter?.d.open();
    G.stats.beach=true;this.arrival=G.time;
    G.snd.loop('surf','breakers',{gain:.65,fade:.73});
  }
  leave() {
    if(this.holiday.far)this.porter?.sweep.sand();
    G.snd.unloop('surf',.8);G.snd.unloop('typingSea',.6);
  }
  // Only the rendered beach. One small print goes into the visit, like the
  // visitor's drawing. No UI, screen access, permissions or network requests.
  afterView(canvas) {
    const u=this.sunset,p=G.player,H=this.holiday;
    if(G.hands.up||G.talk.open||p.dir.z>-.79||p.dir.y<-.324||p.dir.y>.31)return;
    const k=this.low>.935?(u.uClock.value>.987?5:3):this.low<.15?1:0;
    if(!k||this.taken>=k||H.busy&&u.uClock.value<.987||G.time-this.arrival<.3)return;
    this.taken=k;
    const c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false});
    c.width=680;c.height=402;
    const w=canvas.width,h=canvas.height,r=Math.min(w/c.width,h/c.height);
    const width=c.width*r,height=c.height*r;
    try {
      g.drawImage(canvas,(w-width)*.5,(h-height)*.5,width,height,0,0,c.width,c.height);
      const src=c.toDataURL('image/jpeg',.83);
      if(src.length<2e5)G.stats.beachPrint=src;
    } catch { /* his painting will do */ }
  }
  run(dt) {
    this.time+=dt;this.sunset.uBeachTime.value=this.time;
    this.holiday.run(dt,G.player.room===this);this.nap.tick(dt);
    if(this.holiday.far&&G.player.room===this&&G.player.dir.z<.48)this.porter?.sweep.sand();
  }
}
