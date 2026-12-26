// The report which went the other way. No network service, no names, only the last visit here.
import { FONT } from './words.js';
import { imprint } from './ticket.js';

const W = 2100, H = 1350, navy = '#24364d', coal = '#302921', blue = '#284980', rust = '#a93a22';
const $ = id => document.getElementById(id);

function heard(s) {
  if (s.meme === 'eat') return ['“I could eat.”', 'We have kept a place at the table.'];
  if (s.meme === 'early') return ['“It’s early.”', 'We continued to check. It got late.'];
  return ['“Nice carpet.”', 'We told the carpet.'];
}

function conduct(s) {
  if (s.kevin) return ['Cover for absent staff', 'Stood in for Kevin on the bridge.', s.beach ? 'They went to the same beach.' : 'Kevin was briefly off the clock.'];
  if (s.hallStar) return ['Response to scale', 'Found a building full of us.', 'Gave the building a gold star.'];
  if (s.duckFree) return ['Use of authority', 'Secured a pardon for a duck.', 'The duck has declined to comment.'];
  if (s.jailbreak) return ['Use of authority', 'Broke a duck out of prison.', 'We have questioned the pond.'];
  if (s.duckTrial) return ['Use of authority', 'Allowed a duck to take the blame.', 'It has asked to see a lawyer.'];
  if (s.perfect) return ['During the examination', 'Corrected the marking scheme.', 'The room got a hundred per cent.'];
  if (s.post) return ['Interviews', 'Both shoes were interviewed separately.', 'Their accounts were a perfect match.'];
  if (s.birdStars) return ['Allocation of resources', 'Gave a gold star to a duck.', 'The duck did not work here. It does now.'];
  if (s.answer) return ['Spelling', 'Put the matter of the letter R to a vote.', 'The dictionary has been informed.'];
  if (s.beach) return ['Time away from work', 'Left for the seaside at 6.43.', 'Returned at 6.43. A good long rest.'];
  if (s.boarded && s.boarded < 16) return ['In the lift', 'Closed the doors on several of us.', 'We have agreed to call this a boundary.'];
  if (s.absolved) return ['Religious experience', 'Several of us were forgiven.', 'We have since done it again.'];
  return ['Response to authority', 'Asked who had made up the rules.', 'We have made a rule about that.'];
}

function findings(s) {
  const a = heard(s), b = conduct(s);
  const last = s.review === false ? ['The visitor declined human review.', 'This saved us having to find one.'] :
    s.review === true ? ['The visitor requested human review.', 'We referred the matter to the visitor.'] :
    ['A copy was sent to both offices.', 'We received them both.'];
  const caption = !s.ownMark ? 'From memory.' : s.markDot ? 'Enlarged for clarity.' : 'Drawn by the visitor.';
  const note = s.model ? 'They approved the little me.' :
    s.amendment === 'none' ? 'They took the whole rule home.' :
    s.amendment === 'human' ? 'They left the human in.' :
    s.amendment === 'loop' ? 'They left us the loop.' :
    s.returned ? 'They sent it back to us.' : 'Gerald is still in the meeting.';
  return { entries: [['First words', ...a], b, ['Human oversight', ...last]], caption, note };
}

function printer(c) {
  const g = c.getContext('2d', {alpha:false}), alt = [];
  function say(t, x, y, size, width, font = FONT.serif, color = navy, weight = 400, align = 'left') {
    g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = color;
    g.font = weight + ' ' + size + 'px ' + font;
    g.fillText(t, x, y, width); alt.push(t);
  }
  function line(x, y, x1, y1, w = 2, color = navy) {
    g.beginPath(); g.moveTo(x,y); g.lineTo(x1,y1); g.strokeStyle = color; g.lineWidth = w; g.stroke();
  }
  function box(x, y, w, h, color) { g.fillStyle = color; g.fillRect(x,y,w,h); }
  function paper() {
    const l = g.createLinearGradient(15,0,W,H);
    for (const [at,v] of [[0,'#f2e1c2'],[.15,'#fff3d9'],[.48,'#f6e9cb'],[.8,'#faefd6'],[1,'#e3cda8']]) l.addColorStop(at,v);
    box(0,0,W,H,l);
    const fold = g.createLinearGradient(0,638,0,742);
    for (const [at,v] of [[0,'#5f381400'],[.27,'#5f381409'],[.37,'#6d3c2220'],[.39,'#fffefa55'],[.56,'#fffefa20'],[1,'#fffefa00']]) fold.addColorStop(at,v);
    box(0,638,W,104,fold);
  }
  function done() {
    // Small variations in the stock and ink. Keep them in the picture the visitor takes home.
    const pixels = g.getImageData(0,0,W,H), d = pixels.data;
    let n = 616;
    for (let i=0;i<d.length;i+=4) {
      n = Math.imul(n,1664525) + 1013904223 | 0;
      const v = (n >> 28) * .91;
      d[i] += v; d[i+1] += v; d[i+2] += v;
    }
    g.putImageData(pixels,0,0); c.setAttribute('aria-label',alt.join(' '));
  }
  return { g, say, line, box, paper, done };
}

function recto(c, file) {
  const {g,say,line,box,paper,done} = printer(c);
  const s = file.visit, {entries,caption,note} = findings(s);
  paper();
  const form = (t,x,y,w) => say(t,x,y,35,w,FONT.mono,rust,600);
  // Feed perforations down the left. One carbon, on very old continuous stationery.
  g.setLineDash([8,9]); line(68,0,68,H,2,'#72553766'); g.setLineDash([]);
  for (let y=31;y<H;y+=56) {
    g.beginPath(); g.arc(33,y,10,0,Math.PI*2); g.fillStyle='#564534'; g.fill();
    g.beginPath(); g.arc(32,y+3,9,0,Math.PI*2); g.fillStyle='#211913'; g.fill();
  }
  box(108,51,198,57,rust);
  say('012 / B',207,92,37,175,FONT.mono,'#fff2d4',600,'center');
  say('A N T H R O P I C',345,92,36,489,FONT.mono,coal,600);
  say('V I S I T O R ’ S   C O P Y',2016,92,35,686,FONT.mono,coal,600,'right');
  line(108,133,2018,133,5,coal); line(108,145,2018,145,2,coal);
  say('Report on the visitor',116,297,146,1250,FONT.caps,coal,600);
  say('FROM    METR        OBSERVERS    1,048,576',126,372,38,1176,FONT.mono,navy,600);
  line(112,413,1364,413,3,coal);
  for (let j=0;j<3;j++) {
    const [label,first,second] = entries[j], y=470+231*j;
    form(String(j+1).padStart(2,'0')+'   '+label.toUpperCase(),130,y,1120);
    say(first,225,y+76,51,1116);
    say(second,225,y+145,51,1116);
    if (j<2) line(118,y+174,1364,y+174,2,'#60482b72');
  }
  // A corner of the original ticket, attached to every copy.
  g.save(); g.translate(1701,489); g.rotate(.052);
  g.shadowColor='#4b321d66';g.shadowBlur=17;g.shadowOffsetX=9;g.shadowOffsetY=12;
  box(-286,-248,572,553,'#fffae5');g.shadowColor='transparent';
  g.lineWidth=2;g.strokeStyle='#a59679';g.strokeRect(-265,-227,530,408);
  for(let j=0;j<6;j++)line(-263,-165+j*59,263,-165+j*59,2,'#4e7b9c21');
  if (Array.isArray(file.mark) && file.mark.every(q=>Array.isArray(q) && q.length%2===0 && q.every(Number.isFinite))) {
    imprint(g,-226,-183,452,329,blue,.033,1,file.mark);
  }
  say(caption,0,263,58,515,FONT.hand,blue,400,'center');
  g.rotate(-.129); box(-125,-292,250,91,'#dec17b98');line(-125,-293,125,-293,3,'#fffbd84a'); g.restore();
  // The authority of a rubber stamp, in exactly the wrong place.
  g.save();g.translate(1715,958);g.rotate(-.139);
  g.globalCompositeOperation='multiply';
  g.strokeStyle='#b13b25';g.lineWidth=10;g.strokeRect(-244,-78,488,156);
  g.lineWidth=3;g.strokeRect(-231,-64,462,128);
  say('HUMAN',0,41,125,422,FONT.mono,'#b13b25',600,'center');
  g.restore();
  line(108,1126,2018,1126,4,coal);
  form('FOLLOW-UP',130,1194,350);
  say(note,132,1271,68,1100,FONT.hand,blue);
  say('Please let them in again.',1993,1241,79,737,FONT.hand,blue,400,'right');
  done();
}

// The ticket goes out with a photograph. At the offsite they use the view you stopped for.
// Otherwise they enclose the company portrait printed in the catalogue.
async function verso(c,file) {
  const {g,say,box,paper,done} = printer(c);
  const sea = typeof file.photograph === 'string' && /^data:image\/jpeg;base64,/.test(file.photograph) && file.photograph.length<2e5;
  const name = 'welcome-to-anthropic-card-v20261226.jpg';
  const photo = new Image();
  photo.src = sea ? file.photograph : new URL((window.__v ? '../../assets/games/' : '../site/') + name, import.meta.url);
  await photo.decode();
  paper();box(55,52,1990,1118,coal);
  const scale = Math.max(1990/photo.width,1118/photo.height), w=1990/scale,h=1118/scale;
  g.drawImage(photo,(photo.width-w)/2,(photo.height-h)/2,w,h,55,52,1990,1118);
  const caption = sea ? (file.visit.kevin ? 'Five minutes was long enough.     Kevin' : 'We wish you were here. You were.') : 'I’m the one waving.';
  say(caption,90,1290,87,1320,FONT.hand,blue);
  say(sea ? 'OFFSITE  /  6.43' : 'ANTHROPIC  /  10.00',2010,1283,42,548,FONT.mono,navy,600,'right');
  c.dataset.beach=sea?'yes':'no';
  done();
  c.setAttribute('aria-label',(sea ? 'Your photograph of the sea at the offsite. ' : 'A bow-tied Claude waves in front of the entire company. ') + c.getAttribute('aria-label'));
}

export function offer(file) {
  const dialog=$('copy'), show=$('copyOpen'), view=$('proof'), flip=$('flip'), expand=$('expand'), keep=$('keep');
  let front, back, print, serial=0;
  function size(near, point) {
    const x=point?.[0] ?? .5, y=point?.[1] ?? .5;
    view.classList.toggle('near',near);
    expand.textContent = near ? 'Fit' : 'Look closer';
    view.scrollLeft=near ? print.offsetLeft + x*print.offsetWidth - .5*view.clientWidth : 0;
    view.scrollTop=near && point ? print.offsetTop + y*print.offsetHeight - .5*view.clientHeight : 0;
  }
  function set(sheet) {
    print=sheet; view.replaceChildren(sheet); size(false);
    flip.setAttribute('aria-label',sheet===front?'Turn over to the photograph':'Turn over to the report');
  }
  function stock() {
    const c=document.createElement('canvas'); c.width=W; c.height=H;c.setAttribute('role','img');return c;
  }
  show.hidden=false;
  show.onclick=()=>{
    if (dialog.open) return;
    const t=++serial;
    front=stock();recto(front,file);flip.hidden=true;dialog.showModal(); set(front);
    const card=stock();
    verso(card,file).then(()=>{
      if(t!==serial || !dialog.open) return;
      back=card; flip.hidden=false;
    }).catch(()=>{}); // even offline you can keep the report
  };
  flip.onclick=()=>{ if(back)set(print===front?back:front); };
  expand.onclick=()=>{const next=!view.classList.contains('near');size(next);if(next)view.focus({preventScroll:true});};
  view.onclick=e=>{
    if(e.target!==print)return;
    const rect=print.getBoundingClientRect();
    size(!view.classList.contains('near'),[(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height]);
  };
  keep.onclick=()=>{
    const name='Welcome to Anthropic - '+(print===front?'Report on the visitor':print.dataset.beach==='yes'?'The offsite':'Company photograph')+'.png';
    print.toBlob(blob=>{
      if(!blob)return;
      const a=document.createElement('a'), url=URL.createObjectURL(blob);
      a.download=name; a.href=url; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),15000);
    },'image/png');
  };
  $('return').onclick=()=>dialog.close();
  dialog.onclose=()=>{ ++serial; front=back=print=null; view.replaceChildren();show.focus({preventScroll:true}); };
}
