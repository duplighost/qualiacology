// The coat check. No drawings leave the browser. The last one stays on the hook for a return visit.
// Everything from a pin to the entire building can make the same pen stroke.
import * as THREE from 'three';
import { G } from './g.js';
import { clamp } from './player.js';
import { FONT, canvas, texture } from './words.js';

const BLUE = '#253762', RUST = '#9c402b', GREEN = '#25493f';
const W = 840, H = 1030, unit = .265 / W;
const paper = [58, 255, 724, 540];
const duck = [
  [73,360, 153,343, 205,313, 177,272, 175,217, 197,178, 244,157, 289,164, 327,190, 340,242, 327,286, 296,322, 313,396, 382,414, 466,402, 536,378, 572,340, 600,367, 608,421, 586,477, 521,520, 433,540, 342,538, 246,518, 180,466, 162,414, 180,375, 146,383, 90,376, 73,360],
  [210,317, 253,326, 215,359, 180,375], [230,254,234,254],
  [293,443, 342,481, 436,478, 485,439], [87,539, 175,539], [530,551, 635,551]
].map(s => s.map((n, i) => i % 2 ? n - 120 : n));
const length = path => path.reduce((n,s) => n + s.length / 2, 0);

function stroke(g, s, n) {
  n = Math.min(n, s.length / 2);
  if (n < 1) return;
  g.beginPath(); g.moveTo(s[0], s[1]);
  for (let j = 2; j + 2 < n * 2; j += 2) {
    g.quadraticCurveTo(s[j],s[j+1],(s[j]+s[j+2])/2,(s[j+1]+s[j+3])/2);
  }
  g.lineTo(s[2*n-2]+.01,s[2*n-1]); g.stroke();
}
export function imprint(g, x, y, w, h, ink = BLUE, width = .032, fraction = 1, path = G.stats.mark, maxWidth = 24) {
  if (!path?.length) return;
  let l = 1e3, r = 0, t = 1e3, b = 0;
  for (const s of path) for (let j=0; j<s.length; j+=2) {
    l=Math.min(l,s[j]); r=Math.max(r,s[j]); t=Math.min(t,s[j+1]); b=Math.max(b,s[j+1]);
  }
  const pad = Math.min(w,h) * width, k = Math.min((w-pad) / Math.max(40,r-l), (h-pad) / Math.max(40,b-t));
  g.save(); g.translate(x + w/2, y + h/2); g.scale(k,k); g.translate(-(l+r)/2,-(t+b)/2);
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = ink; g.lineWidth = Math.min(maxWidth, Math.max(pad/k, 10));
  let n = Math.floor(fraction * length(path));
  for (const s of path) { stroke(g,s,n); n -= s.length/2; if (n <= 0) break; }
  g.restore();
}

// A little graphite hiss. The point catches on the grain as you move faster.
function graphite() {
  const snd=G.snd, c=snd.c, wave=c.createBuffer(1,c.sampleRate,c.sampleRate), v=wave.getChannelData(0);
  let fiber=0;
  for(let i=0;i<v.length;i++) { fiber=.996*fiber+(Math.random()-.5)*.07; v[i]=(Math.random()-.5)*(.22+Math.abs(fiber)); }
  const src=c.createBufferSource(), f=c.createBiquadFilter(), level=c.createGain();
  f.type='bandpass'; f.Q.value=1.45; src.loop=true; src.buffer=wave; level.gain.value=0;
  src.connect(f).connect(level).connect(snd.bus.sfx); src.start();
  return {
    move(d) { const t=c.currentTime; f.frequency.setTargetAtTime(1800+1400*d,t,.015); level.gain.setTargetAtTime(d*.22,t,.012); },
    stop() { this.move(0); src.stop(c.currentTime+.08); src.onended=()=>level.disconnect(); }
  };
}

class Ticket {
  constructor() {
    const [c, g] = canvas(W,H);
    this.g=g; this.map=texture(c,{mip:false});
    this.held=G.hands.tool((group,h)=>{
      const face=new THREE.Mesh(new THREE.PlaneGeometry(W*unit,H*unit), h.mat({map:this.map, rough:.92, alpha:.4, two:true}));
      group.add(face);
      const add=(p,geo,tint,metal=0)=>{
        const o=new THREE.Mesh(geo,h.mat({tint, rough:metal ? .29 : .63, metal})); p.add(o); return o;
      };
      const gold=[.81,.43,.11];
      add(group,new THREE.TorusGeometry(.0093,.0017,9,40),gold,1).position.set(0,.143,.0007);
      const thread=new THREE.CatmullRomCurve3([[-.036,.196,-.004],[-.004,.146,-.007],[.003,.143,.003],[.016,.164,.005],[.009,.189,.003],[-.020,.208,0],[-.036,.196,-.004]].map(q=>new THREE.Vector3(...q)));
      add(group,new THREE.TubeGeometry(thread,34,.0013,6),[.59,.31,.087]);
      const p=this.pencil=new THREE.Group(); group.add(p);
      const shaft=(lo,hi,a,b,t,m=0)=>add(p,new THREE.CylinderGeometry(b,a,hi-lo, m?14:6),t,m).position.y=(lo+hi)/2;
      shaft(0,.005,.00025,.0011,[.018,.021,.036]);
      shaft(.005,.019,.0011,.004,[.81,.54,.29]);
      shaft(.019,.147,.004,.004,[.054,.117,.23]); shaft(.128,.131,.0042,.0042,gold,1);
      shaft(.139,.152,.0043,.0043,gold,1); shaft(.152,.160,.004,.004,[.71,.19,.12]);
      p.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(.86,-.66,.62).normalize());
    },[.048,-.012,-.595,-7,-6,-2],[.14,-.52,-.52,-40,-12,8]);
    this.held.more=()=>{ this.held.over=false; };
  }
  open(previous) {
    G.writing=this;
    this.x=W/2; this.y=528; this.path=previous || []; this.kept=!!previous; this.tool=graphite(); this.finished=false; this.down=false; this.release=G.ctl.btn;
    this.hot=0; this.ready=G.time+.24; this.held.want=1; this.pencil.visible=true;
    this.draw(); this.point(); G.snd.play('paper',{gain:.36,bus:'ui'});
    document.body.classList.add('writing');
  }
  close() {
    if (G.writing !== this) return;
    G.writing=null; this.held.want=0; this.tool.stop(); document.body.classList.remove('writing');
  }
  done() {
    if (this.finished) return;
    this.finished=true; this.tool.move(0); this.pencil.visible=false;
    G.stats.ownMark=!!this.path.length; G.stats.deniedDuck=false;
    if (!this.path.length) { this.path=duck; this.drawStart=G.time; }
    G.stats.mark=this.path;
    G.stats.markDot=length(this.path)<5;
    this.draw(); this.held.v=-.82;
    G.snd.play('hook',{gain:.24,rate:1.38,bus:'ui'});
  }
  clear() {
    if (this.finished || !this.path.length) return;
    if (this.kept) { G.store?.set('done',true); this.kept=false; }
    this.path=[]; this.down=false; this.draw(); G.snd.play('peel',{gain:.24,rate:1.7,bus:'ui'});
  }
  key(code) {
    if (G.time<this.ready || this.finished) return;
    if (['Enter','Space','KeyE','Digit1','Numpad1'].includes(code)) this.done();
    if (['Backspace','KeyR','Digit2','Numpad2'].includes(code)) this.clear();
  }
  point() {
    this.pencil.position.set((this.x-W/2)*unit, (H/2-this.y)*unit, this.down ? .0005 : .003);
  }
  input(k,dt) {
    const mouse=G.ctl, click=k.use && !mouse.k.has('KeyE');
    const dx=-k.dyaw*950, dy=-k.dpitch*950*mouse.inv;
    k.use=k.jump=k.focus=false;
    if (this.finished) {
      if (!G.stats.ownMark && this.drawStart != null) {
        if (G.time - this.drawStart >= .58) this.drawStart=null;
        this.draw();
      }
      return;
    }
    k.dyaw=k.dpitch=0;
    if (this.release && mouse.btn) return;
    this.release=false;
    if (G.time<this.ready) return;
    const [x,y,w,h]=paper, hit=mouse.btn || click;
    this.x=clamp(this.x+dx, x+7,x+w-7);
    this.y=clamp(this.y+dy, y+7,this.down && hit ? y+h-7 : H-54);
    const hot=this.y>y+h+18 ? this.x<W*.42 ? 1 : 2 : 0;
    let dirty=hot!==this.hot; this.hot=hot;
    if (hit && !this.down && hot) { this.release=true; if (hot===2) this.done(); else this.clear(); return; }
    if (hit && this.y<=y+h) {
      if (!this.down) { this.path.push([]); this.down=true; G.snd.play('click',{gain:.10,rate:1.77,bus:'ui'}); }
      const s=this.path.at(-1), i=s.length, a=Math.round(this.x-x), b=Math.round(this.y-y);
      if (!i || Math.hypot(a-s[i-2],b-s[i-1])>=1.75) { s.push(a,b); dirty=true; }
      // Keep a busy sketch cheap enough to draw on a whole gallery of moving cards.
      if (length(this.path)>2400) {
        this.path=this.path.slice(-128).map(q=>q.filter((v,i)=>i%4<2 || i>=q.length-2));
      }
    } else this.down=false;
    this.tool.move(this.down ? Math.min(1,Math.hypot(dx,dy)/Math.max(2,dt*1850)) : 0);
    this.point(); if (dirty) this.draw();
  }
  draw() {
    const g=this.g, txt=(str,x,y,size,ink=GREEN,font=FONT.serif,weight=600)=>{
      g.font=weight+' '+size+'px '+font; g.fillStyle=ink; g.textAlign='center'; g.textBaseline='middle'; g.fillText(str,x,y);
    };
    const [x,y,w,h]=paper;
    g.clearRect(0,0,W,H);
    g.beginPath(); g.moveTo(88,0); g.lineTo(W-88,0); g.lineTo(W,88); g.lineTo(W,H); g.lineTo(0,H); g.lineTo(0,88); g.closePath();
    g.moveTo(W/2+27,62); g.arc(W/2,62,27,0,2*Math.PI);
    g.fillStyle='#f1dfb9'; g.fill('evenodd');
    g.fillStyle=GREEN; g.fillRect(x,106,w,4); g.fillRect(x,174,w,2);
    txt('C O A T   C H E C K',W/2,144,49,GREEN,FONT.caps);
    txt('No.  012',W-172,65,40,RUST,FONT.mono);
    txt('ANTHROPIC',185,66,33,GREEN,FONT.caps);
    txt(this.finished ? 'Your copy' : 'Hold and drag to draw',W/2,215,40,BLUE);
    g.fillStyle='#fff9e8'; g.fillRect(x,y,w,h);
    g.strokeStyle='#b69568'; g.lineWidth=3; g.strokeRect(x,y,w,h);
    g.save(); g.translate(x,y); g.strokeStyle=BLUE; g.lineWidth=11; g.lineCap=g.lineJoin='round';
    let n = this.finished && !G.stats.ownMark && this.drawStart != null ? Math.floor((G.time-this.drawStart)/.58 * length(this.path)) : Infinity;
    for (const s of this.path) { stroke(g,s,n); n -= s.length/2; }
    g.restore();
    if (this.finished) {
      txt('12',W/2,913,130,RUST,FONT.caps);
    } else {
      const button=(a,b,text,sel,active)=>{
        g.fillStyle=active ? this.hot===sel ? RUST : GREEN : '#b39e7c';
        g.beginPath(); g.roundRect(a,850,b,114,12); g.fill();
        txt(text,a+b/2,910,44,'#fff6df');
      };
      button(x,276,'2   Clear',1,!!this.path.length);
      button(357,W-x-357,this.path.length ? this.kept ? '1   Keep it' : '1   Done' : '1   You do it',2,true);
    }
    this.map.needsUpdate=true;
  }
}
export async function coatCheck(lobby, a, greeter) {
  const ticket=lobby.ticket ||= new Ticket();
  const prior=G.store?.get('done')?.mark;
  const previous=Array.isArray(prior) && prior.length && prior.every(q=>Array.isArray(q)&&q.length>0&&q.length%2===0&&q.every(Number.isFinite)) ? prior : null;
  const speaking=greeter.say(previous?'tag_return':'tag_draw');
  await a.wait(.38); ticket.open(previous); await a.until(()=>ticket.finished); await speaking;
  greeter.mood('happy',2.6);
  const id=G.stats.ownMark ? G.stats.markDot?'tag_dot':'tag_duck' : 'tag_me';
  const reaction=greeter.say(id); await a.wait(.86); ticket.close(); await reaction;
  const choice=await G.talk.ask(['Thanks.', 'It’s not a duck.', 'I didn’t bring a coat.'],{max:7});
  if (choice===1) { G.stats.deniedDuck=true; await greeter.say('tag_no'); }
  if (choice===2) await greeter.say('tag_coat');
}
