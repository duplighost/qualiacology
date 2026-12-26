// The last decision fits on the same clipboard as the first one.
import { G } from '../g.js';
import { FONT } from '../words.js';
import { you } from '../claude.js';
import { imprint } from '../ticket.js';
import { MEMES } from '../lines.js';

const ink='#382419', blue='#23395f', red='#9c311c';
function sheet(g, paper, choice, sel, tick) {
  const s=G.stats;
  const text=(t,x,y,px,font=FONT.serif,color=ink,width=870,bold=500,align='left')=>{
    g.font=bold+' '+px+'px '+font;g.textAlign=align;g.textBaseline='middle';
    g.fillStyle=color;g.fillText(t,x,y,width);
  };
  const line=(x,y,u,v,c,w)=>{
    g.beginPath();g.strokeStyle=c;g.lineWidth=w;g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  g.save();g.fillStyle='#fbf3de';g.fillRect(0,0,1000,1336);
  text('M E T R     /     012',500,148,42,FONT.mono,'#796444',850,600,'center');
  text('Report on Anthropic',500,240,91,FONT.caps,ink,882,700,'center');
  line(64,315,936,315,ink,4);line(64,327,936,327,ink,2);
  const entry=(key,val,y)=>{
    text(key,69,y,47,FONT.serif,ink,516);
    text(val,931,y,57,FONT.hand,blue,400,400,'right');
    line(68,y+46,932,y+46,'#cab892',2);
  };
  entry('First impression',MEMES[G.meme],391);
  entry('Humans interviewed','0',486);
  entry('Requests approved',String(s.approved||0),581);
  entry('How’s it going?',s.going?'really well':'',676);
  text('Request human review?',500,813,71,FONT.serif,ink,884,600,'center');
  const box=(x,index,t)=>{
    const y=941, marked=choice===index;
    if(marked||sel===index) {g.fillStyle='#e3d4b7';g.fillRect(x-38,y-58,351,116)}
    text(String(index+1),x,y,60,FONT.mono,'#875427');
    g.strokeStyle=ink;g.lineWidth=5;g.strokeRect(x+69,y-33,64,64);
    text(t,x+177,y,66,FONT.serif,ink,155);
    if (marked) {
      const a=Math.min(1,tick*3),b=Math.max(0,(tick-.333)*1.50);
      g.lineCap='round';
      if(a)line(x+64,y,x+64+33*a,y+29*a,blue,12);
      if(b)line(x+97,y+29,x+97+61*b,y+29-90*b,blue,12);
    }
  };
  box(141,0,'Yes');box(580,1,'No');
  line(65,1049,935,1049,ink,4);
  if(paper.stamped) {
    g.save();g.translate(546,539);g.rotate(-.12);
    g.lineWidth=14;g.strokeStyle=red;g.beginPath();g.roundRect(-351,-87,702,174,22);g.stroke();
    text('REVIEWED',0,0,130,FONT.mono,red,651,700,'center');g.restore();
    if(choice===0) {
      text('Human reviewer',70,1144,50,FONT.serif,ink,482,600);
      text('Visitor 12',71,1220,46,FONT.mono,red);
      if(s.mark?.length)imprint(g,542,1074,376,198,red,.042);
      else text('You',568,1178,127,FONT.hand,red,329,400);
    } else {
      g.fillStyle=red;g.fillRect(66,1103,868,128);
      text('NOT FOR HUMAN ESCALATION',500,1169,65,FONT.mono,'#fff0da',811,700,'center');
    }
  } else {
    text('Human reviewer',70,1152,48,FONT.serif,'#725e45',440);
    line(516,1177,932,1177,'#a69273',3);
  }
  g.restore();
}

export async function fileReport(a,lobby) {
  const man=lobby.greeter, talk=G.talk;
  const paper={draw:sheet,stamped:false,choice:null};
  const distance=()=>{const p=you(lobby);return Math.hypot(p.x-man.x,p.z-man.z)};
  // He waits by the door if you wander off, even after you've seen the form.
  let greeted=false;
  while(paper.choice==null) {
    await a.until(()=>distance()<4.2);
    talk.early=null;
    talk.ask(['Yes','No'],{form:paper,leave:()=>distance()>5.15});
    if (!greeted) { greeted=true; await man.say('metr3',{clip:null}) }
    await a.until(()=>paper.choice!=null || !talk.open);
  }
  G.stats.review=paper.choice===0;
  man.play('stamp',{speed:1.4});
  await a.wait(.37);
  paper.stamped=true;talk.draw();
  G.snd.play('stamp',{gain:.92});talk.h.cb.jolt=2.1;talk.h.cb.v-=1.8;
  await a.wait(.42);man.play('attend');
  await a.wait(1.97);talk.close(paper.choice);
}
