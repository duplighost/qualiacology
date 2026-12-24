import {clamp,TAU,mix} from './sky.js'
import {dot,path,glow,layer,line} from './dragon.js'
const {PI,sin,cos,abs,min,max}=Math
export const ink='#0a1025',snow='#fff9df',aqua='#7af8f6',gold='#ffca57',red='#ff503d',wine='#8f1526'
export function orbit(c,x,y,r,w,color,f=1,start=-PI/2){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(x,y,r,start,start+TAU*max(.0001,min(1,f)));c.stroke()
}
export function star(c,x,y,r,col){
 c.save();c.translate(x,y);c.scale(r/10,r/10)
 path(c,'M0 -11Q1 -1 9 0 Q1 1 0 12 Q-1 1 -9 0 Q-1 -1 0 -11',col);c.restore()
}
export function paper(c,x,y,s,wing){
 c.save();c.translate(x,y);c.scale(s,s)
 path(c,'M-26 -5L-5 1L4 0L20 -13L26 -9L21 -9L10 9L-6 10Z',snow,ink,1.25)
 path(c,'M-7 1L10 9L-3 8L-26 -5Z','#f38742')
 c.scale(1,.63+.43*wing)
 path(c,'M-5 7L-13 -24L10 4Z','#ffefe2',ink,1.25)
 path(c,'M-5 7L-13 -24L0 2L10 4Z','#f05139')
 c.restore()
}
export function boat(c,x,y,s,t){
 c.save();c.translate(x,y);c.rotate(sin(t*3)*.074);c.scale(s,s)
 path(c,'M-37 -5L0 2L37 -5L22 10L-21 10Z',snow,ink,1.4)
 path(c,'M-15 7L0 -18L14 8Z',snow,ink,1.1)
 path(c,'M-15 7L0 -18L0 6Z','#ded4bd')
 path(c,'M-37 -5L-2 8L24 8L20 12L-22 12Z',red,ink,1.2)
 path(c,'M0 -16L0 -29L14 -23L0 -20Z',red,ink,1.3);c.restore()
}
function eye(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s)
 path(c,'M-12 0 Q-3 -10 11 -1Q2 11 -12 0',gold,ink,1)
 dot(c,0,0,4,ink);dot(c,2,-2,1.8,snow);c.restore()
}
function flame(c,t){
 c.save();c.rotate(sin(t*5)*.21)
 path(c,'M-3 15C-17 12 -20 -3 -10 -14L-9 -5Q2 -11 -1 -25Q12 -18 9 -7L13 -12C22 5 12 16 -3 15',red,ink,2)
 path(c,'M0 14Q-13 11 -11 -3Q-8 1 -7 -3L3 -14Q8 -9 6 -3L9 -6Q17 10 0 14',gold)
 path(c,'M0 12Q-9 10 -6 1L-3 4L2 -5Q11 7 0 12',snow)
 c.restore()
}
function wing(c,t,k){
 const s=sin(8*t)
 c.save();c.rotate(.32*s)
 path(c,'M0 -6Q22 -4 40 -22Q45 -10 25 -1L37 -5Q33 4 19 6L25 7Q16 13 0 8Z',k==='b'?'#292445':gold,ink,1.8)
 path(c,'M1 -2Q24 -2 35 -15Q23 -1 4 3L21 0Q18 6 2 6Z',k==='b'?red:snow)
 c.restore()
}
function drawEnemy(c,k,t,frame){
 const a=frame*TAU/12
 if(k==='f'){flame(c,a/5);return}
 if(k==='b'||k==='k'){
  for(let s of [-1,1]){
   c.save();c.scale(s,1)
   if(k==='b')wing(c,a/8,k)
   else{
    c.rotate(sin(a)*.27)
    path(c,'M1 2Q6 -18 18 -24Q19 -16 10 -3Q17 2 0 10',red,ink,1.8)
    path(c,'M0 1Q25 -13 23 0Q10 10 0 9',gold,ink,1.8)
   }
   c.restore()
  }
 }
 if(k==='k'){
   path(c,'M-11 3Q-12 -7 0 -17Q11 -8 12 4C12 22 -11 22 -11 3',gold,ink,2)
   path(c,'M-10 6Q-4 11 10 5Q6 19 -2 17Q-8 17 -10 6',snow)
   dot(c,0,4,5,red)
   for(let i of [-1,1])dot(c,i*8,9,2.3,ink)
   return
 }
 if(k==='l'||k==='g'){
  path(c,'M-11 -17L11 -17L11 16L-11 16Z',gold,ink,3)
  if(k==='g'){
   path(c,'M-8 -12C-9 -4 -22 0 -14 13Q0 19 14 13C21 3 9 -5 8 -12Z','#ff8d26',ink,2)
   path(c,'M-14 4Q0 11 14 4L12 10Q0 16 -12 10',gold)
   dot(c,0,2,6,snow);dot(c,0,2,3,red)
   path(c,'M-11 -16L11 -16L9 -10L-9 -10Z',gold,ink,1.5)
   return
  }
  path(c,'M-11 -14C-23 -11 -23 11 -11 14L10 14C24 10 24 -10 11 -14Z',red,ink,2)
  for(let y=-10;y<14;y+=4)line(c,{x:-15,y},{x:15,y},wine,.76)
  for(let i=-2;i<=2;i++){
   line(c,{x:i*3,y:16},{x:i*4+sin(a)*3,y:25-abs(i)},red,2)
  }
  eye(c,0,-1,1.3);return
 }
 if(k==='t'){
  for(let i=-1;i<=1;i++){
    dot(c,i*14,abs(i)*5,13,ink);dot(c,i*14,abs(i)*5,10,'#524684')
  }
  path(c,'M3 -14L-9 4L-1 3L-4 20L10 -2L4 -1L10 -14Z',gold,ink,1.6)
  return
 }
 if(k==='v'||k==='w'||k==='i'||k==='s'){
  c.save();c.rotate(a/(k==='w'?5:k==='v'?3:k==='i'?4:8))
  let n=k==='v'?3:k==='w'?5:k==='i'?4:8
  for(let j=0;j<n;j++){
    if(k==='v'||k==='w')path(c,'M-8 -6 Q-9 -20 6 -24 Q-2 -19 9 -3L2 2Z',k==='v'?snow:red,ink,1.7)
    else path(c,k==='i'?'M-10 -9L0 -24L10 -9Z':'M-8 -9L-1 -22L7 -9Z',k==='i'?'#8481ae':red,ink,1.7)
    c.rotate(TAU/n)
  }
  c.restore()
 }
 if(k==='d'){
  dot(c,0,0,22,ink);dot(c,0,0,20,red)
  for(let i=0;i<12;i++)dot(c,cos(i*PI/6)*17,sin(i*PI/6)*17,2,gold)
 }
 if(k==='hand'){
  for(let i=0;i<4;i++){
    let y=abs(i-1.5)*3
    path(c,'M-18 1L-10 16L13 18L19 2Z',wine,ink,1)
    dot(c,i*10-15,y-6,8,ink);dot(c,i*10-15,y-6,6,red)
  }
  path(c,'M-17 10Q-11 -7 6 0L8 6L-1 8L-6 16Z',red,ink,1.2)
  return
 }
 dot(c,0,0,14,ink);orbit(c,0,0,12,2,k==='i'?'#baadfa':red)
 eye(c,0,0,.86)
 if(k==='b')path(c,'M-5 8L4 8L0 19Z',gold,ink,1.5)
}
let sheet
const kinds=['f','s','b','g','l','i','k','v','w','d','t','hand']
export function enemy(c,e,t,art){
 if(!sheet)sheet=layer(12*144,12*144,g=>{
   kinds.forEach((k,i)=>{
    for(let j=0;j<12;j++){
     g.save();g.translate(144*j+72,i*144+72);g.scale(1.56,1.56);drawEnemy(g,k,0,j);g.restore()
    }
   })
 })
 let s=e.r/18
 if(e.k==='p'){
   glow(c,0,0,39,'#fff1ab',.56);paper(c,0,0,.83,sin(t*6));return
 }
 if(e.cd<.5&&!['f','g'].includes(e.k)){
   glow(c,0,0,49,red,(.5-e.cd)*1.8)
   orbit(c,0,0,e.r+6+e.cd*21,1.6,gold,.92)
 }
 if(['f','k','g'].includes(e.k))glow(c,0,0,44,'#ff8b21',.59)
 else glow(c,0,0,e.r*2.4,ink,.95)
 const imageIndex={s:2,hand:0,d:1,w:4,k:5}[e.k]
 if(art.spirits&&imageIndex!==undefined){
   let i=imageIndex,scale=(e.k==='hand'?2.5:2.6)*e.r
   if(e.k==='k')c.scale(sin(t*1.45+e.phase)>0?-1:1,1)
   if(e.k==='hand'&&e.homeX>200)c.scale(-1,1)
   c.rotate(e.k==='w'?t*3.5:.21*sin(t*3.1+e.phase))
   if(e.k==='hand')scale*=1+.14*Math.max(0,sin(e.cd*5))
   c.drawImage(art.spirits,i%3*256,Math.floor(i/3)*256,256,256,-scale/2,-scale/2,scale,scale)
   return
 }
 const idx=kinds.indexOf(e.k),fr=(Math.floor((t+e.phase)*16)%12)
 c.rotate(sin(t*2.5+e.phase)*.16)
 c.drawImage(sheet,144*fr,144*idx,144,144,-46*s,-46*s,92*s,92*s)
}


export function face(c,img,i,size){
 if(!img){
   dot(c,0,0,size*.45,ink);orbit(c,0,0,size*.45,3,gold)
   c.save();c.scale(size/31,size/31);eye(c,0,0,1);c.restore()
   return
 }
 // The knot on the frog falls just short of the horn of the ogre beneath it.
 let x=384*(i%3),y=i>=3?375:0
 const h=i>=3?393:374
 c.drawImage(img,x+2,y,380,h,-size/2,-size/2,size,size)
}
export function mask(c,img,e,l,t,shield,art){
 let s=e.r*2.65,a=e.anim||0,p=e.phase||0
 if(e.k==='fake'){
  face(c,img,2,82)
  path(c,'M-23 -4Q-7 -20 21 -4Q0 11 -23 -4Z',wine,ink,2)
  path(c,'M-20 -5Q0 6 20 -5',null,gold,3);return
 }
 glow(c,0,0,119,ink)
 glow(c,0,0,87,p===2?red:'#ff9d1b',.48+a*.63)
 if(l===0&&e.inhale>0)for(let i=0;i<5;i++){
  const d=60+(e.inhale*185+i*32)%160
  orbit(c,0,0,d,1.6,gold,.39,t*5+i*1.5)
 }
 if(l===5||l===3){
  c.save();c.rotate(t*(.35+p*.15));orbit(c,0,0,68,2,gold);orbit(c,0,0,72,1,red)
  for(let i=0;i<24;i++){
    c.rotate(PI/12)
    path(c,i%2?'M-4 69L0 83L4 69':'M-5 67L0 101L5 67',i%2?gold:red,ink,1.3)
  }
  c.restore()
 }
 for(let sign of [-1,1]){
  c.save();c.scale(sign,1)
  if(l===1){
    c.rotate(.35*sin(4*t)-a*1.8)
    path(c,'M24 6L80 -47L86 -41L40 28Z','#369d6a',ink,3)
    path(c,'M81 -43Q110 -1 59 82L82 21L72 22L83 1Z',snow,ink,2)
    path(c,'M81 -43L72 14L82 9L59 82Q110 2 81 -43',gold,ink,1)
  }else if(l===4){
   if(art.spirits){
     c.rotate(.29+.47*sin(t*5.5))
     c.drawImage(art.spirits,0,256,256,256,7,-89,164,150)
   }else for(let i=0;i<6;i++){
    c.save();c.rotate(i*.21-.68+sin(7*t)*.32)
    c.scale(1-i*.073,1)
    path(c,'M21 -4Q96 -34 152 -29Q142 4 33 14Z',i%2?'#325aba':snow,ink,2)
    path(c,'M45 6L145 -25L114 -7Z',gold)
    c.restore()
   }
  }else if(l===2||l===5){
   for(let i=0;i<(l===2?2:4);i++){
    c.save();c.rotate(sin(t*3+i)*.32-.62+.56*i)
    path(c,'M14 14Q61 35 68 -5Q92 -37 115 0Q94 -11 90 19Q85 46 63 48Q32 49 14 14',l===5?ink:red,gold,1.55)
    path(c,'M32 32Q65 48 74 4Q79 -11 91 -11Q79 -5 80 7Q72 50 32 32',l===5?red:snow)
    c.restore()
   }
  }else if(l===0){
   c.rotate(.2*cos(t*5))
   path(c,'M15 26Q64 1 71 40Q62 65 25 47L55 43Q46 39 15 26',gold,ink,2)
   for(let i=0;i<3;i++)dot(c,26+i*6,45+i*2,5,'#de8221')
  }
  c.restore()
 }
 c.rotate(sin(t*3)*.09+e.hit*1.4)
 c.scale(1+a*.32,1-a*.22)
 face(c,img,l,s)
 if(shield){orbit(c,0,0,s*.55,4,ink);orbit(c,0,0,s*.55,2,gold)
  for(let j=0;j<8;j++)star(c,cos(t+j*PI/4)*s*.55,sin(t+j*PI/4)*s*.55,6,gold)}
}
const darts=[0,1].map(soft=>layer(128,128,c=>{
 c.translate(64,64);c.scale(2,2)
 glow(c,0,0,31,soft?'#ffb722':'#ff1818',.64)
 if(soft){dot(c,0,0,9,'#ff9923');dot(c,0,0,6,snow)}
 else {
  for(let i=0;i<6;i++){
    c.rotate(PI/3);path(c,'M-5 -5L0 -15L5 -5Z',red,snow,1.6)
  }
  dot(c,0,0,9,ink);orbit(c,0,0,9,1.6,red)
  dot(c,0,0,3,red)
 }
}))
export function bullet(c,q){
 c.save();c.translate(q.x,q.y);c.rotate(q.angle)
 c.globalAlpha*=clamp(q.age*9,0,1)*min(1,(q.life-q.age)*4)
 if(q.s>60)path(c,'M-3 -5L-37 0L-3 5Z',q.soft?'#ffb62bb3':'#ff364494')
 c.rotate(q.age*3);c.drawImage(darts[+q.soft],-32,-32,64,64);c.restore()
}
export function lightning(c,a,b,w,col,t=0){
 c.beginPath();c.moveTo(a.x,a.y)
 for(let i=1;i<14;i++)c.lineTo(mix(a.x,b.x,i/14)+sin(t*54+i*49)*6,mix(a.y,b.y,i/14)+cos(t*55+i*4)*7)
 c.lineTo(b.x,b.y);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
export function slash(c,l,t){
 const a=l.a,b=l.b
 if(l.fired){
   line(c,a,b,ink,l.size*2+4);line(c,a,b,red,l.size*2)
   if(l.kind==='lightning')lightning(c,a,b,6,snow,t)
   else line(c,a,b,l.kind==='tongue'?'#ffa284':snow,l.size)
 }else{
   let p=l.age/l.d
   line(c,a,b,'#42031787',l.size*1.6)
   c.setLineDash([7,6]);line(c,a,b,'#ff9375',1.7);c.setLineDash([])
   line(c,a,{x:mix(a.x,b.x,p),y:mix(a.y,b.y,p)},p>.78?snow:red,2+2*p)
 }
}
