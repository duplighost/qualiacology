import {clamp,mix,at,dist,TAU,skies,traits} from './sky.js'
const {PI,sin,cos,hypot,atan2,round,min,max,abs}=Math
const angle=(e,p)=>atan2(p.y-e.y,p.x-e.x)
const len2=(x,y)=>x*x+y*y
function lineDist(p,a,b){
 const x=b.x-a.x,y=b.y-a.y,t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1)
 return len2(p.x-a.x-x*t,p.y-a.y-y*t)
}
function inside(p,loop,pad){
 let odd=false
 for(let i=0,j=loop.length-1;i<loop.length;j=i++){
   const a=loop[j],b=loop[i]
   if(lineDist(p,a,b)<pad*pad) return true
   if((a.y>p.y)!=(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)odd=!odd
 }
 return odd
}
function area(poly){
 let s=0
 for(let i=0,j=poly.length-1;i<poly.length;j=i++)s+=poly[i].x*poly[j].y-poly[i].y*poly[j].x
 return abs(s*.5)
}
const stepSize=5,tail=178
export class Storm{
 constructor(emit=()=>{}){
  this.emit=emit;this.time=0;this.serial=0;this.slow=false;this.state='title'
  this.head=at(200,500);this.trail=[];this.pressed=false;this.orient=0;this.wake=0;this.moving=0;this.focus=0
  this.level=0;this.wave=0;this.foes=[];this.bullets=[];this.lines=[];this.echo=[]
  this.seed=151;this.points=0;this.combo=0;this.hp=5;this.power=0;this.fever=0;this.grace=0
  this.sample=0;this.loopStart=0;this.elapsed=0;this.strokes=0;this.marks=0;this.off=0
 }
 get sky(){return skies[this.level]}
 get boss(){return this.foes.find(e=>e.k==='boss'&&!e.dead)}
 get hard(){return this.mode==='flood'}
 get endless(){return this.mode==='endless'}
 get count(){return this.endless?4:this.sky.waves.length}
 get win(){return this.wave===this.count}
 random(){ this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0; return this.seed/4294967296 }
 start(level=0,mode='story',wave=0,save=null){
  this.mode=mode;this.round=0;this.deck=[]
  if(this.endless)level=this.shuffle()
  this.loopStart=this.sample;this.pressed=false;this.trail=[];this.moving=0;this.off=0
  this.points=0;this.power=0;this.fever=0;this.combo=0;this.hp=5;this.best=0;this.elapsed=0
  this.head=at(194,500);this.orient=-1;this.focus=0
  for(let i=0;i<=76;i++)this.trail.push({x:194+sin(i*.081-6.156)*90,y:500+(76-i)*2.4,seq:this.sample-76+i})
  if(level===6){this.level=0;this.marks=0;this.home();return}
  this.chapter(level,wave,save)
 }
 shuffle(){
  if(!this.deck.length){
   this.deck=[0,1,2,3,4,5]
   for(let i=5;i>0;i--){
    let j=Math.floor(Math.random()*(i+1))
    ;[this.deck[i],this.deck[j]]=[this.deck[j],this.deck[i]]
   }
   if(this.deck.at(-1)===this.level)this.deck.push(this.deck.shift())
  }
  return this.deck.pop()
 }
 chapter(l,wave=0,save=null){
  this.level=l;this.passenger=!!this.boatUnlocked
  if(this.endless)this.remix=Array.from({length:4},(_,i)=>{
   const source=skies[(l+i+this.round)%6].waves
   const pick=source[2+Math.floor(Math.random()*(source.length-2))]
   const rev=Math.random()<.5
   return pick.filter(q=>q[0]!=='p').map(([k,x,y])=>[k,x,rev?666-y:y])
  })
  if(save?.passenger===false)this.passenger=false
  this.elapsed=0;this.wounds=0;this.restarts=0;this.marks=0;this.caught=0;this.best=0;this.strokes=0
  this.base=this.points;this.bonusTime=0
  if(save)for(let key of ['points','hp','marks','elapsed','wounds','restarts','best','caught','base','strokes'])if(Number.isFinite(save[key]))this[key]=save[key]
  this.state='play';this.wait=0;this.hp=this.endless?min(this.hp+1,5):save?max(1,this.hp):5
  if(!this.endless){this.power=0;this.fever=0;this.combo=0}
  this.emit('chapter',{level:l,wave});this.begin(wave)
 }
 snapshot(){
  const out={level:this.level,wave:this.wave,passenger:this.passenger}
  for(let k of ['points','hp','marks','elapsed','wounds','restarts','best','caught','base','strokes'])out[k]=this[k]
  return out
 }
 begin(w){
  this.clear();this.wave=w;this.state='play';this.age=0;this.grace=1.1;this.next=0;this.since=0;this.wait=0
  this.loopStart=this.sample;this.echo=[];this.assist=0
  this.seed=1592+w*802+this.level*123
  if(this.win){
   this.hp=this.endless?this.hp:min(5,this.hp+1)
   const b=this.spawn('boss',200,295)
   b.hp=b.max=round((this.sky.hp+this.round*1.5)*(this.hard?1.26:1))
   b.r=[48,43,45,52,43,51][this.level];b.cd=1.45;b.hop=0;b.pass=0;b.phase=0;b.anim=0
   this.bossForm(b)
   this.emit('showBoss',b)
  }else{
   let wave=this.endless?this.remix[w]:this.sky.waves[w]
   for(let [k,x,y] of wave){
    const e=this.spawn(k,this.endless&&this.round%2?400-x:x,y)
    if(k==='p')e.bit=1<<this.sky.waves.slice(0,w).filter(w=>w.some(q=>q[0]==='p')).length
   }
   if(this.hard||this.endless&&this.round>1)this.spawn(w%2?'k':'v',200,w%2?467:184)
   if(this.endless&&w===2)this.spawn('p',275,397).bit=1
  }
  this.saved=this.snapshot()
  this.emit('wave',this.saved)
 }
 clear(){this.foes=[];this.bullets=[];this.lines=[];this.echo=[]}
 spawn(k,x,y){
  const [r,hp]=traits[k],id=this.serial++
  const e={k,x,y,r,hp,max:hp,id,homeX:x,homeY:y,age:0,cd:1.25+this.random()*1.5,phase:this.random()*TAU,hit:0,shots:0,dead:false}
  if(k==='i')e.cd=.9
  this.foes.push(e)
  return e
 }
 down(x,y){
  if(!['play','gift','victory','home','finish'].includes(this.state))return
  this.pressed=true;this.focus=0;this.off=0;this.loopStart=this.sample
  this.move(x,y,true)
  this.loopStart=this.sample
 }
 move(x,y,first=false){
  if(!this.pressed)return
  x=clamp(x,4,396);y=clamp(y,59,729)
  const a=this.head,d=hypot(x-a.x,y-a.y)
  if(d<.01)return
  const dir=atan2(y-a.y,x-a.x)
  if(d>1.2)this.orient=dir
  this.moving=.115
  const n=Math.ceil(d/stepSize)
  for(let i=1;i<=n;i++){
    const h=this.head=at(mix(a.x,x,i/n),mix(a.y,y,i/n))
    this.traverse(h,first)
  }
 }
 traverse(h,first){
  const tr=this.trail,last=tr[tr.length-1]
  if(last&&len2(h.x-last.x,h.y-last.y)<13)return
  tr.push({...h,seq:++this.sample})
  if(tr.length>tail)tr.shift()
  if(this.state==='gift')this.water(h)
  if(this.state==='play'){
   for(const e of this.foes){
    if(e.dead||len2(h.x-e.x,h.y-e.y)>(e.r+9)**2)continue
    if(['f','g','k','p'].includes(e.k))this.hit(e,1)
    else if(this.fever>0&&e.hit<=0&&!first)this.hit(e,1)
   }
   for(const q of this.bullets)if(!q.dead&&(q.soft||this.fever>0)&&len2(h.x-q.x,h.y-q.y)<(q.r+11)**2)this.catch(q)
  }
  if(!first&&this.sample-this.loopStart>24)this.tryLoop(23)
 }
 up(cancel=false){
  if(!this.pressed)return
  if(!cancel&&this.sample-this.loopStart>25)this.tryLoop(74)
  this.pressed=false;this.off=0;this.focus=.56;this.loopStart=this.sample
 }
 tryLoop(gap){
  // A small miss still counts if the final corner was rounded off by the finger.
  const tr=this.trail,h=this.head
  for(let i=tr.length-24;i>=0;i--){
   if(tr[i].seq<this.loopStart)break
   if(len2(h.x-tr[i].x,h.y-tr[i].y)>gap*gap)continue
   let j=i
   while(j>0&&tr[j-1].seq>=this.loopStart&&dist(h,tr[j-1])<dist(h,tr[j]))j--
   let poly=tr.slice(j)
   if(area(poly)<(gap>24?1800:1020))continue
   if(gap>24&&dist(h,tr[j])>min(74,Math.sqrt(area(poly))*.78))continue
   this.loopStart=this.sample
   this.close(poly)
   return
  }
 }
 close(poly){
  const x=poly.reduce((a,b)=>a+b.x,0)/poly.length,y=poly.reduce((a,b)=>a+b.y,0)/poly.length
  let count=0,shots=0,struck=[],deflected=0
  if(this.state==='play'){
   for(const q of this.bullets)if(!q.dead&&inside(q,poly,q.r+9)){
    this.catch(q);shots++
   }
   for(const e of this.foes)if(!e.dead&&e.age>.08&&inside(e,poly,e.r*.57+9))struck.push(e)
   // A bolt caught in the circle breaks, even when the caster is outside it.
   for(const b of this.lines)if(!b.dead&&poly.some(p=>lineDist(p,b.a,b.b)<225)){
    b.dead=true;shots++;this.reward(b.a,30,2)
   }
   count=struck.length
   for(const e of struck){
    const damage=e.k==='boss'?1+(shots>0?1:0)+(count>=2?1:0):1+(shots>=2?1:0)
    this.hit(e,damage,true)
   }
   const alive=this.foes.filter(e=>!e.dead&&e.k!=='p'&&e.k!=='fake'&&!this.ward(e))
   if(shots&&alive.length){
    alive.sort((a,b)=>len2(a.x-x,a.y-y)-len2(b.x-x,b.y-y))
    const e=alive[0]
    if(!struck.includes(e)){
      this.emit('return',{a:at(x,y),b:at(e.x,e.y)})
      this.hit(e,min(3,1+Math.floor(shots/3)),true);deflected=1
    }
   }
   if(count||shots){this.grace=max(this.grace,.23);this.strokes++;this.assist=0}
  }else if(this.state==='home'&&inside(this.boat,poly,32))this.releaseBoat()
  const total=count+shots
  if(total>=2){this.points+=total*total*24;this.bonusTime=.6}
  this.emit('loop',{x,y,poly,total,deflected,shots})
 }
 ward(e){return e.k==='boss'&&this.foes.some(h=>!h.dead&&h.k==='hand')}
 reward(e,score,p){
  this.combo++;this.since=0;this.best=max(this.best,this.combo)
  const mult=min(8,1+Math.floor(this.combo/6))
  this.points+=score*mult;this.caught++
  if(this.fever<=0){
   this.power+=p
   if(this.power>=36){
    this.power=0;this.fever=4.8;this.emit('burst',e)
   }
  }
 }
 hit(e,n,loop=false){
  if(e.dead||e.hit>.13||e.lock>0)return
  if(this.ward(e)){this.emit('block',e);return}
  e.hp-=n;e.hit=loop?.17:.32
  if(e.k==='boss'&&e.phase<2)e.hp=max(e.hp,Math.floor(e.max*(2-e.phase)/3))
  if(e.hp<=0){
   e.dead=true
   if(e.k==='p'){
    this.marks|=e.bit;this.hp=min(5,this.hp+1);this.emit('paper',e)
   }
   if(e.k==='g'){
    for(let i=0;i<5;i++)this.fire(e,i*TAU/5,78,true)
   }
   if(e.k==='fake')this.radial(e,5,107,false)
   this.emit(e.k==='boss'?'breakMask':'pop',e)
  }else this.emit('hit',e)
  this.reward(e, e.k==='p'?500:e.k==='boss'?n*170:e.k==='f'?40:e.dead?160:80,e.k==='f'?1:e.k==='p'?5:2)
 }
 catch(q){
  q.dead=true;this.reward(q,q.soft?45:90,q.soft?1:2);this.emit('drop',q)
 }
 hurt(e){
  if(this.grace>0||this.fever>0||this.state!=='play'||this.focus>0)return
  if(this.passenger){
   this.passenger=false;this.grace=1.7;this.emit('rescue',this.head)
   for(let q of this.bullets)if(dist(this.head,q)<128)q.dead=true
   this.emit('wave',{...this.saved,passenger:false})
   return
  }
  this.hp--;this.wounds++;this.grace=1.55;this.combo=0;this.power=max(0,this.power-4)
  this.emit('hurt',e)
  for(let q of this.bullets)if(dist(this.head,q)<75)q.dead=true
  if(this.hp<=0){
   this.state='down';this.pressed=false;this.wait=.32;this.emit('down',this.snapshot())
  }
 }
 retry(){
  if(this.endless){this.start(0,'endless');return}
  this.hp=5;this.points=this.saved.points;this.marks=this.saved.marks;this.combo=0
  this.restarts++;this.power=0;this.fever=0;this.pressed=false;this.begin(this.wave)
 }
 fire(e,a,s,soft=false,type='normal'){
  const b={x:e.x,y:e.y,angle:a,s,soft,type,age:0,r:soft?7:8,life:type==='mine'?3.8:6.5}
  this.bullets.push(b);return b
 }
 radial(e,n,s,soft=true,spin=0,type='normal'){
  for(let j=0;j<n;j++)this.fire(e,spin+j*TAU/n,s,soft&&(j%3===1),type)
 }
 fan(e,n,s,a,arc=1.1,mixShots=false){
  for(let j=0;j<n;j++)this.fire(e,a+(j-(n-1)*.5)*arc/max(1,n-1),s,mixShots&&j%2===1)
 }
 beam(a,b,d=.95,size=9,kind='cut'){
  this.lines.push({a:at(a.x,a.y),b:at(b.x,b.y),age:0,d,size,kind})
  this.emit('warn',a)
 }
 aim(e,a,kind='cut',d=.94){
  this.beam(e,at(e.x+cos(a)*740,e.y+sin(a)*740),d,kind==='tongue'?13:8,kind)
 }


 creature(e,dt){
  const k=e.k,t=e.age,a=t*1.85+e.phase,l=this.level
  let x=e.homeX,y=e.homeY
  if(k==='boss'){this.mask(e,dt);return}
  if(k==='hand'){
   const b=this.boss
   if(!b){e.dead=true;return}
   const side=e.homeX<200?-1:1
   e.x=clamp(b.x+side*(98+16*sin(t*3)),46,354)
   e.y=b.y+70+sin(t*3)*43
  }else if(k==='fake'){
   const b=this.boss
   if(!b){e.dead=true;return}
   e.x=mix(e.x,b.tx===x?200:x,min(1,dt*4));e.y=y+sin(t*3)*16
  }else if(k==='k'){
   e.x=200+127*cos(t*1.45+e.phase);e.y=y+45*sin(a*1.3)
  }else if(k==='b'){
   e.x=x+sin(t*2+this.wave)*44;e.y=y+sin(t*1.49+x*.009)*54
  }else if(k==='w'){
   e.x=x+48*sin(a);e.y=y+54*cos(a)
  }else if(k==='i'){
   e.x=mix(e.x,e.homeX,dt*4);e.y=mix(e.y,e.homeY,dt*4)
  }else if(k==='p'){
   e.x=x+sin(a*.72)*27;e.y=y+cos(a*.9)*24
  }else{
   e.x=x+sin(a)*(k==='f'?10:18)
   e.y=y+sin(a*.84+1.32)*(k==='l'?31:13)
  }
  if(['p','f','g','fake'].includes(k)||e.cd>0)return
  const dir=angle(e,this.head),speed=99+7*l
  e.shots++
  switch(k){
   case 's': this.fan(e,3,speed,dir,1.34,true);e.cd=2.25;break
   case 'l':this.radial(e,7,89,true,t*.73);e.cd=2.64;break
   case 'w':this.radial(e,5,100,true,t,'curl');e.cd=1.9;break
   case 'v':this.aim(e,dir);e.cd=2.25;break
   case 'b':this.fire(e,dir,speed+27,e.shots%2===0);e.cd=1.78;break
   case 'k':this.fire(e,dir,36,false,'mine');e.cd=1.43;break
   case 't':this.beam(at(e.x,44),at(e.x,753),1.03,11,'lightning');e.cd=2.15;break
   case 'd':this.radial(e,12,144,true,t*.58);e.cd=2.8;break
   case 'hand':this.aim(e,dir,'smash',1.14);e.cd=2.6;break
   case 'i':
    this.fire(e,dir,105,true)
    e.homeX=clamp(400-this.head.x+cos(e.phase)*73,70,330)
    e.homeY=clamp(675-this.head.y+sin(e.phase)*96,156,520)
    e.cd=1.65;break
  }
 }
 bossForm(b){
  const l=this.level,p=b.phase
  this.bullets.length=0;this.lines.length=0;this.echo.length=0
  for(const e of this.foes)if(e!==b)e.dead=true
  b.tx=200;b.ty=308;b.lock=p?.48:.32;b.cd=p?.47:.74;b.pass=l===0?p:0;b.anim=.48
  if(l===2){
   b.tx=[200,95,305][p];b.ty=p===0?275:330
   for(const x of [95,200,305])if(x!==b.tx)this.spawn('fake',x,330)
  }
  if(l===3)for(let x of [89,311]){
    const hand=this.spawn('hand',x,390)
    hand.hp=hand.max=p===2?3:2
  }
  if(l===5&&p===1)for(let x of [105,295])this.spawn('i',x,460)
  if(p)this.emit('phase',b)
 }
 mask(b,dt){
  let p=min(2,Math.floor((1-b.hp/b.max)*3)),l=this.level
  if(p>b.phase){b.phase=p;this.bossForm(b)}
  b.anim=max(0,b.anim-dt);b.lock=max(0,b.lock-dt)
  const t=b.age,run=.8+p*.26,dir=angle(b,this.head)
  let x=200,y=312,follow=3.3
  if(l===0){
   x=b.tx;y=b.ty+sin(t*3)*14-70*sin(b.hop*PI)
   b.hop=max(0,b.hop-dt*1.7);follow=6
  }else if(l===1){
   x=200+111*sin(t*1.63*run);y=333+114*sin(t*3.26*run);follow=6.8
  }else if(l===2){
   x=b.tx;y=b.ty+sin(t*3)*18;follow=5.7
  }else if(l===3){
   x=200+sin(t*1.42)*52;y=253+sin(t*2.6)*28
  }else if(l===4){
   x=b.tx;y=b.ty+sin(t*3)*22;follow=5
   if(b.dive){
    let v=b.dive;v.age+=dt
    if(v.age>.78){
     let u=clamp((v.age-.78)/.48,0,1)
     b.x=mix(v.a.x,v.b.x,u);b.y=mix(v.a.y,v.b.y,u)
     if(u>=1){b.dive=null;b.tx=v.b.x;b.ty=v.b.y;this.radial(b,9,142,true,t)}
    }
   }
  }else{
   x=200+sin(t*1.44*run)*(p===2?85:61);y=324+cos(t*1.19*run)*86
   if(!b.lock){
    this.echo.push({...this.head,time:this.age})
    while(this.echo.length&&this.echo[0].time<this.age-1.4)this.echo.shift()
    if(this.echo.length&&this.age-this.echo[0].time>1.3){
     let h=this.echo[0]
     if(dist(h,this.head)<15)this.hurt(h)
    }
   }
  }
  if(!b.dive){b.x=mix(b.x,x,min(1,dt*follow));b.y=mix(b.y,y,min(1,dt*follow))}
  if(b.cd>0)return
  const n=b.pass++,s=103+p*27
  b.anim=.34
  switch(l){
   case 0:{
    if(n%3===0){
     this.radial(b,8+p*3,s,true,t);b.cd=1.16;b.hop=1;b.tx=n%2?298:103;b.ty=310+60*cos(n)
    }else if(n%3===1){
     b.inhale=.86;b.cd=.95;this.emit('inhale',b)
    }else{
     this.aim(b,dir,'tongue',.8)
     if(p)this.fan(b,3+p,s,dir,2.2,true)
     b.cd=1.8;b.tx=200;b.ty=p===2?420:260;b.hop=1
    }break
   }
   case 1:
    this.aim(b,dir)
    if(p>0)this.aim(b,dir+(n%2?1:-1)*.72)
    if(p===2||n%2){
     this.beam(at(40,160+(n%4)*104),at(360,525-(n%4)*94),.97)
     this.fan(b,4,128,dir,1.88,true)
    }
    b.cd=1.37-p*.09;break
   case 2:{
    this.radial(b,10,s,true,n*.76,'curl')
    for(const h of this.foes)if(h.k==='fake'&&!h.dead)this.fire(h,angle(h,this.head),s,true)
    if(n%2===1){
     const all=this.foes.filter(h=>h.k==='fake'&&!h.dead)
     if(all.length){const h=all[n%all.length];[b.tx,h.homeX]=[h.homeX,b.tx]}
     else if(p)this.spawn('fake',b.tx===95?305:95,358)
    }
    if(p===2)this.aim(b,dir)
    b.cd=1.54-p*.18;break
   }
   case 3:
    if(n%2===0)this.radial(b,11+p*2,100,true,n*.68)
    else for(let j=0;j<2+p;j++){
     const x=56+j*89
     this.beam(at(x,80),at(x,685),.95+.14*j,16,'smash')
    }
    b.cd=1.85-p*.12;break
   case 4:
    if(n%2===0){
     const dest=at(b.x>=200?81:319,b.y>332?170:499)
     b.dive={a:at(b.x,b.y),b:dest,age:0}
     this.beam(b,dest,.87,16,'dive');b.cd=1.62
    }else{
     b.tx=200+sin(t)*117;b.ty=200
     for(let j=0;j<3+p;j++)this.fire(at(55+73*j,645),-1.57,137+p*14,j%2===0,'curl')
     if(p)this.beam(at(this.head.x,50),at(this.head.x,724),.95,11,'lightning')
     b.cd=1.41
    }break
   case 5:
    if(n%3===0)this.radial(b,12+4*p,s*.87,true,t,'curl')
    else if(n%3===1)this.fan(b,6+p,150,dir,2.3,true)
    else {
     for(let i=-1;i<=1;i++)this.aim(b,dir+i*1.1,'lightning',1)
     if(p===2)this.radial(b,9,125,true,t)
    }
    b.cd=1.47-p*.2;break
  }
 }


 tick(real){
  this.time+=real;this.moving-=real;this.off=this.pressed?0:this.off+real;this.focus-=real
  this.wake=mix(this.wake,this.moving>0?1:0,min(1,real*8))
  if(this.state==='down'){this.wait-=real;return}
  if(this.state==='gift'){
   this.giftTick(real);return
  }
  if(this.state==='victory'){
   this.wait-=real
   if(this.wait<=0){
    if(this.endless){
      this.round++
      this.chapter(this.shuffle())
    }else if(this.level===5)this.home()
    else this.chapter(this.level+1)
   }
   return
  }
  if(this.state==='home'||this.state==='finish'){
   this.age+=real
   if(this.state==='home'){this.boat.x=202+sin(this.age*1.55)*26;this.boat.y=404+sin(this.age*3.2)*9}
   else{
    const a=clamp(this.age/1.4,0,1),b=clamp((this.age-1.4)/4,0,1)
    this.boat.x=mix(204,229,a)-b*29+19*sin(b*7)*b;this.boat.y=mix(404,621,a*a)+b*100
    if(this.age>4&&!this.ended){this.ended=true;this.emit('end')}
   }
   return
  }
  if(this.state!=='play')return
  this.elapsed+=real;this.since+=real;this.fever-=real;this.grace-=real;this.bonusTime-=real
  if(this.since>3.3)this.combo=0
  let dt=real*(this.focus>0?.34:1)*(this.slow?.71:1)*(this.hard?1.24:this.endless?min(1.85,1.08+.052*this.round):1)
  this.age+=dt;this.assist+=real
  let b=this.boss
  if(b&&b.inhale>0)b.inhale-=dt
  for(let e of this.foes){
   if(e.dead)continue
   e.age+=dt;e.cd-=dt;e.hit=max(0,e.hit-real)
   this.creature(e,dt)
  }
  for(let q of this.bullets){
   if(q.dead)continue
   q.age+=dt
   if(q.type==='curl')q.angle+=dt*.86
   q.x+=cos(q.angle)*dt*q.s;q.y+=sin(q.angle)*dt*q.s
   if(b&&b.inhale>0){
    const a=angle(q,b)
    q.x+=dt*cos(a)*295;q.y+=dt*sin(a)*295
    if(dist(q,b)<31){q.dead=true;continue}
   }
   if(q.age>q.life||q.x< -26||q.x>426||q.y<35||q.y>748){q.dead=true;continue}
   if(q.age>.21&&dist(q,this.head)<q.r+6){
    if(q.soft||this.fever>0)this.catch(q)
    else{this.hurt(q);q.dead=true}
   }
  }
  for(let l of this.lines){
   if(l.dead)continue
   l.age+=dt
   if(l.age>=l.d){
    if(!l.fired){l.fired=true;this.emit('strike',l)}
    if(lineDist(this.head,l.a,l.b)<(l.size+6)**2)this.hurt(l.a)
    if(l.age>l.d+.19)l.dead=true
   }
  }
  this.lines=this.lines.filter(l=>!l.dead)
  this.foes=this.foes.filter(e=>!e.dead)
  this.bullets=this.bullets.filter(q=>!q.dead)
  if(this.state!=='play')return
  const more=this.win?this.boss:this.foes.some(e=>e.k!=='p')
  if(!more){
   if(!this.next){
    this.bullets=[];this.lines=[]
    this.next=this.foes.some(e=>e.k==='p')&&!this.win?1.48:.45
    if(this.win){if(this.endless)this.victory();else this.gift();return}
   }
   this.next-=real
   if(this.next<=0)this.begin(this.wave+1)
  }
 }
 gift(){
  this.clear();this.state='gift';this.age=0;this.seeds=[];this.nextSeed=0;this.sown=0;this.fever=0
  this.wet=0;this.giftMax=[16,22,19,36,18,24][this.level];this.grace=1;this.emit('gift')
 }
 water(h){
  if(!this.seeds)return
  for(const v of this.seeds){
   if(v.wet||v.age<.05)continue
   let hit=dist(v,h)<v.r+18
   if(this.level===1)hit=abs(v.x-h.x)<25&&h.y>=v.y-11&&h.y<=v.y+v.stem
   if(!hit)continue
   this.sprout(v)
   if(this.level===2)for(const f of this.seeds)if(!f.wet&&dist(v,f)<109)f.fuse=.14
  }
 }
 sprout(v){
   if(v.wet)return
   v.wet=true;v.life=0;this.wet++;this.points+=90+this.wet*10
   this.emit('bloom',v)
 }
 giftTick(dt){
  const l=this.level
  this.age+=dt;this.nextSeed-=dt
  const intervals=[.41,.32,.37,.193,.38,.28]
  if(this.nextSeed<0&&this.sown<this.giftMax){
   this.nextSeed=intervals[l]
   const n=this.sown++,a=n/this.giftMax*TAU
   const v={age:0,wet:false,life:0,id:n,r:21,phase:this.random()*TAU}
   switch(l){
    case 0:v.x=65+90*(n%4);v.y=480-66*Math.floor(n/4)+31*sin(n*1.7);break
    case 1:v.x=64+n%7*46;v.y=203+sin(n*.52)*91;v.stem=170;break
    case 2:v.x=92+n%3*107;v.y=615;v.vy=-223-this.random()*128;break
    case 3:v.x=50+this.random()*300;v.y=97;v.vy=185+this.random()*152;v.r=19;break
    case 4:v.x=200+sin(a*3)*134;v.y=333-148*cos(a*2);break
    case 5:v.x=198+cos(a*2.5)*(148-4*n);v.y=316+sin(a*2.5)*(148-4*n);break
   }
   this.seeds.push(v)
  }
  for(const v of this.seeds){
   v.age+=dt
   if(v.wet){v.life+=dt;continue}
   if(v.vy){v.y+=v.vy*dt;v.x+=cos(v.phase+v.age*3)*dt*32;if(l===2)v.vy+=dt*73}
   if(l===1)v.stem+=dt*143
   if(v.fuse!==undefined&&(v.fuse-=dt)<=0)this.sprout(v)
   if(v.y<70||v.y>666||v.age>2.5&&l===2)v.expired=true
  }
  if(this.pressed)this.water(this.head)
  this.seeds=this.seeds.filter(v=>!v.expired)
  if(this.age>9.15||this.sown>=this.giftMax&&this.seeds.every(v=>v.wet&&v.life>.22)){
   this.victory()
  }
 }
 victory(){
  this.clear();this.state='victory';this.wait=2.72
  const time=this.elapsed,stars=(this.marks&1)+((this.marks>>1)&1)+((this.marks>>2)&1)
  const speed=round(max(0,this.sky.par-time)*55)
  this.points+=speed+stars*550+max(0,5-this.wounds)*300
  const grade=this.restarts>1?'D':this.restarts?'C':this.wounds>3?'B':this.wounds<=1&&stars===3&&time<=this.sky.par&&!this.slow?'S':'A'
  this.result={stars,grade,time,marks:this.marks,level:this.level,score:this.points-this.base,best:this.best}
  this.emit('clear',this.result)
 }
 home(){
  this.state='home';this.age=0;this.ended=false;this.clear();this.boat=at(200,404);this.fever=0
  this.loopStart=this.sample;this.emit('home')
 }
 releaseBoat(){
  this.state='finish';this.age=0;this.emit('rain')
 }
}
