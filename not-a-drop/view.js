import {shower,requests} from './rain.js'
import {W,H,TAU,at,clamp,mix,skies} from './sky.js'
import {dragon,titleDragon,glow,path,dot,line,layer} from './dragon.js'
import {ink,snow,aqua,red,gold,wine,star,paper,boat,enemy,mask,face,orbit,bullet,slash,lightning} from './figures.js'
const {max,min,cos,sin,abs,round,floor,PI}=Math
const sat=x=>clamp(x,0,1)
const rnd=(n)=>Math.sin(n*13.133)*44122-Math.floor(Math.sin(n*13.133)*44122)
const brush='River,Georgia,serif',ui='Sky,Arial,sans-serif'
export const stamp=(x)=>Math.floor(x/60)+':'+String(Math.floor(x)%60).padStart(2,'0')
function word(c,s,x,y,size,col=snow,font=ui,align='center',width=370,outline=true){
 c.font=(font===ui?'700 ':'italic 700 ')+size+'px '+font
 c.textAlign=align;c.textBaseline='middle'
 if(outline){c.lineWidth=size>28?4:3;c.strokeStyle='#050c20b5';c.strokeText(s,x,y,width)}
 c.fillStyle=col;c.fillText(s,x,y,width)
}
function shade(c,y1,y2,from,to){
 const grd=c.createLinearGradient(0,y1,0,y2);grd.addColorStop(0,from);grd.addColorStop(1,to)
 c.fillStyle=grd;c.fillRect(-20,min(y1,y2),440,abs(y2-y1))
}
function wash(c,color,opacity){
 const alpha=c.globalAlpha;c.globalAlpha*=sat(opacity)
 c.fillStyle=color;c.fillRect(-20,-20,W+40,H+40);c.globalAlpha=alpha
}
function drop(c,x,y,full){
 c.save();c.translate(x,y)
 path(c,'M0 -10C1 -6 7 -1 7 2A7 7 0 1 1 -7 2C-7 -1 -2 -6 0 -10Z',full?aqua:'#04152a',full?snow:'#668294',1.2)
 if(full)path(c,'M-4 1 Q-5 6 1 6',null,'#178ba7',1.8)
 c.restore()
}
const wisps=layer(620,95,c=>{
  c.scale(1.5,1.5)
  for(let i=0;i<3;i++){
   path(c,'M1 40Q70 32 86 34Q52 30 21 31Q68 26 99 25Q85 14 162 23C190 8 259 6 270 17Q309 17 299 26Q350 27 398 32Q275 36 267 43Q131 36 1 40Z',i?'#aacde3':'#486483')
   c.translate(13,8);c.scale(.92,.71)
  }
})
const petals=layer(48,48,c=>{
 c.translate(24,24);c.scale(2,2)
 path(c,'M-10 -6Q4 -11 10 5L6 5L5 10Q-11 6 -10 -6', '#ffcede')
 path(c,'M-9 -5Q3 -3 5 7L-3 4Z','#f48992')
})
let levelArt=-1
export class View{
 constructor(canvas,prefs){
  this.c=canvas.getContext('2d',{alpha:false});this.canvas=canvas;this.prefs=prefs;this.art={}
  this.resize();this.messages=[];this.bits=[];this.pulses=[];this.sparks=[]
  this.shake=0;this.white=0;this.damage=0;this.dir=-1;this.drag=[];this.lag=0;this.t=0
  this.cross=0;this.old=0;this.lastSky=0;this.newer=0
  this.banner=0;this.bossTime=0;this.fever=0;this.hp=5;this.spin=0
 }
 resize(){
   const d=min(this.cap||2,window.devicePixelRatio||1)
   const r=this.canvas.getBoundingClientRect()
   this.canvas.width=round(r.width*d);this.canvas.height=round(r.height*d)
   this.sx=this.canvas.width/W;this.sy=this.canvas.height/H
 }
 async load(){
  const load=async id=>{
   const img=new Image()
   img.src='art/'+id+'.webp'
   await img.decode()
   this.art[id]=img
  }
  await Promise.all(['valley','rain'].map(load))
  this.extra=Promise.all(['masks','summit','home','spirits'].map(load)).catch(()=>{})
 }
 light(x,y,power){this.shake=max(this.shake,power);this.white=max(this.white,power*.018)}
 dust(e,count,palette,speed=1){
  for(let i=0;i<count;i++){
   const a=Math.random()*TAU,s=(40+Math.random()*200)*speed,life=.16+Math.random()*.61
   this.bits.push({x:e.x,y:e.y,vx:cos(a)*s,vy:sin(a)*s,life,max:life,size:1.7+Math.random()*3.3,col:palette[i%palette.length],kind:i%5})
  }
  if(this.bits.length>220)this.bits.splice(0,this.bits.length-220)
 }
 ring(e,color,duration,r=56){
  this.pulses.push({x:e.x,y:e.y,life:duration,max:duration,r,color})
 }
 label(e,msg,color=snow,size=21){
  this.messages.push({x:clamp(e.x,78,322),y:e.y,life:.89,msg,color,size})
 }
 event(id,e,g){
  const blue=[aqua,snow,'#169bda'],fire=[gold,red,snow]
  switch(id){
   case 'chapter':
    this.old=this.lastSky;this.lastSky=e.level;this.cross=this.old!==e.level?1.25:0
    this.banner=e.wave?0:g.level===0?2.35:3.4;this.bossTime=0
    this.messages=[];this.sparks=[];this.titles=g.level;this.damage=0;this.fever=0;this.hp=g.hp;break
   case 'wave':if(!g.win)this.bossTime=0;break
   case 'showBoss':this.bossTime=3.8;this.ring(e,gold,1.1,152);break
   case 'phase':this.light(e.x,e.y,3);this.ring(e,red,.56,120);this.dust(e,32,fire);break
   case 'paper':this.label(e,'+1',aqua);this.ring(e,aqua,.45,63);break
   case 'rescue':this.ring(e,aqua,.56,134);this.dust(e,36,[snow,red,gold]);this.label(e,'Safe.',aqua);break
   case 'bloom':this.ring(e,aqua,.42,51);this.dust(e,16,[gold,aqua,snow]);break
   case 'hurt':this.damage=.48;this.shake=6;this.dust(g.head,22,[snow,red]);break
   case 'burst':this.fever=1;this.ring(g.head,gold,.68,250);this.dust(g.head,38,fire);this.light(0,0,4);break
   case 'pop':
    this.ring(e,e.k==='p'?aqua:gold,.37,e.r*2.2)
    this.dust(e,e.k==='f'?9:17,e.k==='p'?blue:fire);break
   case 'drop':this.dust(e,6,blue,.66);break
   case 'hit':this.dust(e,14,fire);this.light(e.x,e.y,2);break
   case 'block':this.ring(e,gold,.21,68);this.label(e,'Hands first',gold,16);break
   case 'return':this.sparks.push({...e,life:.28,kind:'bolt'});break
   case 'loop':
    this.sparks.push({...e,kind:'loop',life:.43})
    if(e.total>0){
     this.light(e.x,e.y,min(4.5,1.3+e.total*.64))
     if(e.total>=3)this.label(e,e.total+' in one',gold,22)
     this.ring(e,aqua,.46,96);this.dust(e,17,blue)
    }break
   case 'breakMask':this.dust(e,112,[gold,red,snow,ink],1.7);this.light(e.x,e.y,10);this.ring(e,snow,.84,260);break
   case 'clear':this.messages=[];break
   case 'home':this.old=this.lastSky;this.lastSky=0;this.cross=1.25;this.messages=[];break
   case 'rain':this.light(200,400,6);this.dust(g.boat,66,blue);this.ring(g.boat,snow,1.31,415);break
  }
 }
 sky(c,l,t){
  let img=l<3?this.art.valley:this.art.summit
  if(!img)return
  const s=l%3
  c.drawImage(img,512*s+3,0,506,1024,-5,-10,410,780)
 }
 backdrop(c,g,t){
  const l=g.state==='title'?0:g.level,rain=g.state==='gift'||g.state==='victory'||g.state==='finish',end=g.state==='finish'
  const battle=g.state==='play'||g.state==='gift'
  this.panX=mix(this.panX||0,battle&&this.prefs.motion?(200-g.head.x)*.015:0,.051)
  this.panY=mix(this.panY||0,battle&&this.prefs.motion?(380-g.head.y)*.017:0,.051)
  c.save()
  c.translate(this.panX,this.panY)
  this.sky(c,g.state==='home'||end?0:l,t)
  c.restore()
  if(this.cross>0){c.globalAlpha=sat(this.cross/1.25);this.sky(c,this.old,t);c.globalAlpha=1}
  if(end&&this.art.home){
   c.globalAlpha=sat((g.age-.15)/1.3);c.drawImage(this.art.home,-5,-10,410,780);c.globalAlpha=1
  }
  let active=g.state==='play'||g.state==='victory'||g.state==='gift'
  if(active){
   wash(c,'#050e25',l>2?.4:.31)
   shade(c,0,160,'#030821eb','#03082100')
   shade(c,760,540,'#02071ed6','#05051c00')
  }else if(!end){
   shade(c,0,272,'#03092472','#05031600')
   shade(c,744,490,'#03031a61','#05072400')
  }
  if(levelArt!==this.lastSky){levelArt=this.lastSky;document.body.dataset.world=this.lastSky}
  for(let i=0;i<4;i++){
   const u=((t*(i+1)*3+i*594)%990)-510
   c.globalAlpha=(active?.055:.085)+i*.009;c.drawImage(wisps,u,159+i*108+sin(.24*t+i)*14,460,68)
  }
  c.globalAlpha=1
  if(l===5&&active){
    glow(c,200,315,210+sin(t*2)*36,'#ff260e',.32);orbit(c,198,317,108+2*sin(t*4),1,'#ffd199bb',.7,t)
  }
  const leaves=l===3||end
  const move=this.prefs.motion?t:t*.24
  for(let i=1;i<=(leaves?40:30);i++){
   const x=(rnd(i*51)*500+move*(8+15*rnd(i*27)))%500-60+sin(move*1.79+i)*12
   const y=(rnd(i*54)*790+move*(leaves?35:-26)*(1+rnd(i*13))%790+790)%790-17
   const f=(.55+.45*sin(t*2.2+i))
   if(leaves){
    c.save();c.translate(x,y);c.rotate(i+move*2.6);c.scale(.65,.68*sin(move*1.87+i))
    if(end)c.drawImage(petals,-9,-9,18,18)
    else path(c,'M-10 0L-4 -2L-6 -8L1 -4L8 -9L6 0L10 4L2 5L0 9L-3 3Z',i%2?red:'#d73a19')
    c.restore()
   }else{
    c.globalAlpha=f
    if(i%3===0)glow(c,x,y,10,l===1?aqua:gold,.7)
    dot(c,x,y,i%3===0?1.25:.6,snow)
   }
  }
  c.globalAlpha=1
  if(rain||g.fever>0&&active||g.state==='play'&&g.win&&g.boss?.phase>0){
    const n=rain?118:g.fever>0?70:33
    c.beginPath()
    for(let i=1;i<n;i++){
      const y=(move*(460+225*rnd(i))+i*287)%795-25,x=((i*752.46)%450)-y*.09
      c.moveTo(x,y);c.lineTo(x-2,y+10+10*rnd(i*93))
    }
    c.strokeStyle=end?'#ffffff83':'#c3feff70';c.lineWidth=.89;c.stroke()
  }
 }


 title(c,t,save){
  c.save()
  c.translate(200,126)
  for(let side of [-1,1]){
   c.save();c.scale(side,1)
   path(c,'M79 0L153 -1L160 0L98 2Z',gold)
   star(c,165,0,4,gold)
   c.restore()
  }
  word(c,'NOT A',-1,3,43,ink,brush)
  word(c,'NOT A',-1,0,43,snow,brush)
  word(c,'DROP',-2,72,107,'#6c2028',brush,'center',314)
  word(c,'DROP',-2,66,107,snow,brush,'center',314)
  c.restore()
  let curve=titleDragon(t)
  glow(c,200,354,199,'#0ea2ac',.29)
  dragon(c,this.art,curve,t,1.47,0,false,false,true)
  const go=save.current?.level>0||save.current?.wave>0
  let lines=go?[skies[save.current.level]?.name||'The river',save.current.level===6?'One last circle.':'Keep going.']:skies[0].note
  shade(c,469,585,'#01051a00','#05071bc9');shade(c,585,717,'#05071bc9','#05071b00')
  word(c,lines[0],200,540,24,snow,brush)
  word(c,lines[1],200,567,23,snow,brush)
  c.save();c.translate(200,624)
  glow(c,0,0,45,'#ff6a14',.6)
  orbit(c,0,0,14,1.5,snow,.82,t*2.7)
  dot(c,cos(t*2.7)*14,sin(t*2.7)*14,3.8,snow);drop(c,0,0,true);c.restore()
  word(c,go?'DRAG TO CONTINUE':'DRAG TO FLY',200,660,14,snow)
  boat(c,208,701,.68,t*.55)
 }
 field(c,g,t){
  if(g.echo.length>3){
   const pts=g.echo
   c.beginPath();for(const p of pts)c.lineTo(p.x,p.y)
   c.strokeStyle='#ff604180';c.lineWidth=2;c.setLineDash([4,8]);c.stroke();c.setLineDash([])
   const h=pts[0]
   glow(c,h.x,h.y,35,red,.86)
   {c.save();c.translate(h.x,h.y);face(c,this.art.masks,5,41);c.restore()}
  }
  for(const l of g.lines)slash(c,l,t)
  for(const e of g.foes){
   if(e.dead)continue
   c.save();c.translate(e.x,e.y)
   const f=sat(e.age*4.6),size=1-(1-f)**3+sin(f*PI)*.16
   c.scale(size,size)
   if(e.hit>0){c.translate(4*sin(e.hit*89),3*cos(e.hit*55));glow(c,0,0,64,snow)}
   if(e.k==='boss'||e.k==='fake'){
    mask(c,this.art.masks,e,g.level,t,g.ward(e),this.art)
   }else{
    enemy(c,e,t,this.art)
    if(e.max>1)for(let i=0;i<e.max;i++)dot(c,(i-(e.max-1)*.5)*9,e.r+9,3.2,i<e.hp?snow:ink)
   }
   c.restore()
  }

 }
 hud(c,g,t,save){
  const val=g.fever>0?g.fever/4.8:g.power/36
  for(let i=0;i<5;i++)drop(c,24+i*20,35,g.hp>i)
  line(c,{x:18,y:52},{x:109,y:52},'#3c435c',5)
  if(val>0)line(c,{x:18,y:52},{x:18+val*91,y:52},g.fever>0?snow:gold,5)
  word(c,String(g.points).padStart(6,'0'),202,36,22,snow,ui)
  if(g.endless)word(c,'BEST '+save.high,301,38,12,gold,ui,'center',90)
  else for(let i=0;i<3;i++){
    c.globalAlpha=g.marks&(1<<i)?1:.3;paper(c,279+i*23,38,.47,.9)
  }
  c.globalAlpha=1
  if(g.win){
   let b=g.boss
   if(b){
    word(c,g.sky.boss,200,72,20,gold,brush)
    for(let i=0;i<3;i++){
     const x=61+i*94
     line(c,at(x,93),at(x+89,93),ink,8)
     let f=sat(b.hp/b.max*3-i)
     if(f)line(c,at(x,93),at(x+f*89,93),g.ward(b)?gold:red,5)
    }
   }
  }else{
   const w=g.count
   for(let i=0;i<=w;i++){
    let x=200+(i-w/2)*13
    if(i===w)star(c,x,56,5,gold)
    else if(i===g.wave)orbit(c,x,56,3.3,1.5,gold)
    else dot(c,x,56,2.1,i<g.wave?aqua:'#525978')
   }
  }
  if(g.combo>=3){
    word(c,'×'+g.combo,19,g.win?79:88,g.bonusTime>0?25:21,gold,brush,'left',g.win?51:80)
  }
  if(g.fever>0){word(c,'SURGE',24,68,11,gold,ui,'left')}
  if(g.hard||g.endless)word(c,g.hard?'FLOOD':'∞  '+(g.round+1),390,76,12,snow,ui,'right')
  if(this.bossTime>0){
    c.globalAlpha=min(1,this.bossTime*2)
    word(c,g.sky.cue,200,620,18,snow,brush,'center',356)
    c.globalAlpha=1
  }else if(this.banner>0&&g.level>0){
   c.globalAlpha=min(1,this.banner*2)
   word(c,g.sky.name,200,98,24,gold,brush)
   word(c,g.sky.note[0],200,600,19,snow,brush)
   word(c,g.sky.note[1],200,625,19,snow,brush)
   c.globalAlpha=1
  }
  if(g.endless)return
  if(g.level===0&&g.wave===0){
   word(c,'Swipe through the fire.',200,594,21,snow,brush)
   word(c,'Bring the rain back.',200,620,20,snow,brush)
   let s=(t*.66)%1
   let a=at(95,402),b=at(306,256)
   c.globalAlpha=.76*sin(s*PI);c.setLineDash([2,6]);line(c,a,b,snow,2);c.setLineDash([])
   dot(c,mix(a.x,b.x,s),mix(a.y,b.y,s),6,snow);c.globalAlpha=1
  }else if((g.level===0&&g.wave===1)||g.assist>6&&g.age>3){
    const e=g.foes.find(e=>!e.dead&&e.k!=='p'&&e.k!=='fake'&&!g.ward(e))
    if(e){
     const isSoft=['g','f','k'].includes(e.k)
     if(!isSoft)this.guide(c,e,t,e.r+49)
     const msg=g.win&&g.level===3&&g.ward(g.boss)?'Circle the hands.':isSoft?'Swipe through.':'Circle it. Cross your tail.'
     word(c,msg,200,615,21,snow,brush)
    }
  }else if(g.level===0&&g.wave===2&&g.foes.some(e=>e.k==='p')){
    word(c,'Paper cranes heal you.',200,610,19,snow,brush)
  }else if(g.level===0&&g.wave===4&&g.age<4){
    word(c,'Circle spikes to send them back.',200,610,19,snow,brush)
  }
 }
 guide(c,e,t,r){
  const a=(t*.73)%1,b=a*TAU*1.09+.86
  r=min(r,e.x-8,392-e.x)
  c.save();c.setLineDash([4,6]);orbit(c,e.x,e.y,r,2,'#fffdf3a6')
  c.setLineDash([]);orbit(c,e.x,e.y,r,2,aqua,min(1,a*1.11),.86)
  let x=e.x+cos(b)*r,y=e.y+sin(b)*r
  glow(c,x,y,18,aqua);dot(c,x,y,6,snow);c.restore()
 }


 finish(c,g,t,save){
   const r=g.age,h=g.state==='home'
   if(h){
    this.guide(c,g.boat,t,80)
    word(c,'Dear River,',200,195,29,snow,brush)
    word(c,'I kept it for you.',200,230,25,snow,brush)
    if(r>4)word(c,'One last circle.',200,565,21,snow,brush)
   }else{
    const f=sat((r-2.9)*.92)
    const n=save.records.reduce((n,r)=>n+(r?.marks||0).toString(2).replaceAll('0','').length,0)
    for(let i=0;i<n;i++){
      const k=(r-2-i*.28)
      if(k<=0)continue
      let a=((k*45)%580)/580
      let x=mix(228,clamp(200+155*sin(i*614),48,350),sat(a*3))+sin(r+i)*18
      paper(c,x,628-654*a,.18+min(.36,a),sin(k*7))
    }
    if(f){
     c.globalAlpha=f;shade(c,0,380,'#051329e8','#05091c00')
     word(c,'Dear boat,',200,139,30,snow,brush)
     word(c,'sorry I’m late.',200,176,32,snow,brush)
     word(c,'— River',260,226,22,gold,brush)
     c.globalAlpha=1
    }
   }
   glow(c,g.boat.x,g.boat.y,59,gold,.49)
   if(!h&&r>1.4)for(let i=0;i<5;i++){
     const u=(i*.21+r)%1
     c.beginPath();c.ellipse(g.boat.x,g.boat.y+9,37*u,11*u,0,0,TAU)
     c.lineWidth=1;c.strokeStyle='rgba(255,255,255,'+(1-u)+')';c.stroke()
   }
   boat(c,g.boat.x,g.boat.y,h?1:.87,t)
 }
 effects(c,g,t){
  for(let z of this.sparks){
   c.save()
   if(z.kind==='loop'){
    c.globalAlpha=sat(z.life*2.5)
    const p=z.poly
    c.beginPath();for(const u of p)c.lineTo(u.x,u.y);c.closePath()
    c.fillStyle=z.total?'#4bf5f34d':'#4bf5f317';c.fill()
    c.strokeStyle=z.total?aqua:'#8fbec9';c.lineWidth=z.life*9;c.stroke()
    if(z.total){
     for(let i=0;i<3;i++){const a=p[Math.floor(p.length*((i*.33+t*2)%1))];lightning(c,a,z,2,snow,t)}
    }
   }else{
    c.globalAlpha=sat(z.life*4);lightning(c,z.a,z.b,9,aqua,t);lightning(c,z.a,z.b,3,snow,t)
   }
   c.restore()
  }
  for(let r of this.pulses){
   let f=r.life/r.max
   c.globalAlpha=f;orbit(c,r.x,r.y,r.r*(1-f*f*.97),1+3*f,r.color)
  }
  c.globalAlpha=1
 }
 paint(g,save,dt){
  this.t+=dt;let t=this.t,c=this.c
  this.shake*=Math.exp(-12*dt);this.damage-=dt;this.white-=dt*.88
  this.bossTime-=dt;this.banner-=dt;this.cross-=dt
  c.setTransform(this.sx,0,0,this.sy,0,0);c.globalAlpha=1;c.lineJoin='round';c.lineCap='round'
  c.save()
  if(this.shake>.36&&this.prefs.motion)c.translate(sin(t*176)*this.shake*.68,cos(t*148)*this.shake*.75)
  this.backdrop(c,g,t)
  if(g.state==='title'){this.title(c,t,save);c.restore();return}
  if(g.state==='home'||g.state==='finish')this.finish(c,g,t,save)
  if(g.state==='play'||g.state==='down')this.field(c,g,t)
  if(g.state==='gift')shower(c,g,t)
  this.effects(c,g,t)
  if(g.state==='finish')c.globalAlpha=g.moving>0?1:Math.max(.08,1-g.age*.41)
  if(g.trail.length){
   let tr=g.trail,dir=g.orient
   if(tr.length>3&&g.moving>0){
    let h=tr.at(-1),p=tr.at(-4)
    dir=Math.atan2(h.y-p.y,h.x-p.x)
   }
   const delta=Math.atan2(sin(dir-this.dir),cos(dir-this.dir))
   this.dir+=delta*min(1,dt*30)
   if(g.pressed&&g.sample-g.loopStart>22){
    let p=tr.find(u=>u.seq>=g.loopStart)
    if(p)glow(c,p.x,p.y,20,aqua,.66)
   }
   dragon(c,this.art,tr,t,.8,this.dir,g.fever>0,g.grace>.24&&this.damage>0,false,sat(g.off*2.3))
  }else{
   let pts=[]
   for(let i=0;i<88;i++)pts.push({x:g.head.x+sin(i*.075-6.525)*85,y:g.head.y+139-i*1.6+5*sin(t*4+i*.1)})
   dragon(c,this.art,pts,t,.83,-.45)
  }
  c.globalAlpha=1
  if(g.passenger&&g.state==='play'&&g.trail.length>18){
   const perch=g.trail[g.trail.length-18]
   glow(c,perch.x,perch.y-10,30,gold,.73)
   boat(c,perch.x,perch.y-14,.48,t)
  }
  // Danger passes above the tail, so a harmless body crossing can't hide a spike.
  if(g.state==='play')for(const q of g.bullets)if(!q.dead)bullet(c,q)
  for(let a of this.bits){
   const s=a.life/a.max
   a.x+=a.vx*dt;a.y+=a.vy*dt;a.vx*=1-2*dt;a.vy+=dt*153
   c.globalAlpha=min(1,s*3)
   const r=a.size*s
   if(a.kind===0)star(c,a.x,a.y,r*2.8,a.col)
   else if(a.kind<=2)line(c,a,at(a.x+a.vx*.052,a.y+a.vy*.052),a.col,1.4+r*.57)
   else dot(c,a.x,a.y,r,a.col)
  }
  for(let m of this.messages){
    c.globalAlpha=sat(m.life*3)
    word(c,m.msg,m.x,m.y-35-(1-m.life)*46,m.size,m.color,brush)
  }
  c.globalAlpha=1
  for(const key of ['messages','bits','sparks','pulses'])if(this[key].length)this[key]=this[key].filter(x=>(x.life-=dt)>0)
  if(this.white>0&&this.prefs.motion)wash(c,snow,min(.17,this.white))
  if(this.damage>0){
   c.globalAlpha=sat(this.damage*3);shade(c,0,117,'#ff3c40ab','#ff001000');shade(c,760,623,'#ff3c40ab','#ff001000')
   c.globalAlpha=1
  }
  c.restore()
  if(g.state==='gift'){
    word(c,requests[g.level],200,69,25,snow,brush)
    word(c,g.wet+' / '+g.giftMax,200,109,20,gold)
    line(c,at(105,133),at(295-g.age*20.75,133),aqua,2.5)
  }
  if(g.state==='play')this.hud(c,g,t,save)
  if(g.state==='victory'){
    const d=g.result
    c.globalAlpha=min(1,g.wait*2.4,(2.72-g.wait)*4)
    shade(c,0,255,'#070c23cc','#04071d00')
    word(c,g.sky.name,200,85,28,snow,brush)
    word(c,d.grade,200,150,81,gold,brush)
    word(c,stamp(d.time)+'     /     '+d.score+'     /     ×'+d.best,200,203,16,snow)
    for(let i=0;i<3;i++){
     c.save();if(!(g.marks&(1<<i)))c.globalAlpha*=.3;paper(c,164+i*36,243,.67,sin(t*5));c.restore()
    }
    c.globalAlpha=1
  }
 }
}
