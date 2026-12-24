import {clamp,mix,TAU} from './sky.js'
const {sin,cos,hypot,atan2,PI,abs,max,min}=Math
const navy='#081833',mint='#61ece1',pearl='#fffdfa',gold='#ffd576'
const paths=new Map()
export function path(c,d,fill,stroke,w=1){
 let p=paths.get(d)
 if(!p){p=new Path2D(d);paths.set(d,p)}
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
}
export function dot(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,max(.01,r),0,TAU);c.fill()
}
export function line(c,a,b,color,w){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
}
export function layer(w,h,draw){
 const layer=document.createElement('canvas')
 layer.width=w;layer.height=h
 const c=layer.getContext('2d')
 c.lineJoin=c.lineCap='round';draw(c);return layer
}
export const haze=layer(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64)
 for(let [n,a] of [[0,.98],[.28,.52],[.61,.16],[1,0]])g.addColorStop(n,'rgba(255,255,255,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
const colors=new Map()
export function glow(c,x,y,r,color,amount=1){
 if(!colors.has(color))colors.set(color,layer(128,128,g=>{
  g.drawImage(haze,0,0);g.globalCompositeOperation='source-in';g.fillStyle=color;g.fillRect(0,0,128,128)
 }))
 let a=c.globalAlpha;c.globalAlpha=a*amount;c.drawImage(colors.get(color),x-r,y-r,r*2,r*2);c.globalAlpha=a
}
function fin(c,gilt=false){
 path(c,'M8 4Q-1 -4 -14 -3 Q-10 -9 -18 -14Q-10 -13 -5 -9Q-6 -14 -13 -19 Q2 -17 8 -8L6 -12 Q12 -7 13 4Z',gilt?'#ffb02d':'#0297ac',navy,.95)
 path(c,'M9 2Q0 -6 -12 -10Q-7 -10 -3 -8L-7 -15Q-1 -14 6 -4L4 -9Q8 -8 9 2',gilt?'#fff097':mint)
 path(c,'M7 1Q1 -5 -6 -7Q0 -7 4 -4L-3 -13Q4 -7 7 1',pearl)
}
function spine(gilt){
 return layer(240,180,c=>{
  c.translate(132,122);c.scale(6,6)
  fin(c,gilt)
 })
}
const ridge=[spine(false),spine(true)]
function plate(gilt){
 return layer(188,174,c=>{
  c.translate(94,87);c.scale(6,6)
  const col=gilt?'#fac056':'#a4e8ea'
  path(c,'M10 -10Q0 -13 -12 -10 Q-3 1 -12 10Q-3 12 10 10Q15 0 10 -10Z',col)
  path(c,'M9 -9Q0 -11 -11 -9Q-4 -5 -5 2L-9 7Q-3 10 10 7Z',pearl)
  path(c,'M9 -8Q4 -4 -1 -7Q-4 -1 -9 -3M-1 -7Q-1 -2 4 -2Q4 3 -2 3Q-4 6 -10 6M4 -2Q11 2 11 -4M-2 3Q0 -2 -6 -3',null,gilt?'#e9a444':'#82c1cd',.61)
  path(c,'M-13 -2Q-6 -3 -1 -9Q-5 -2 -13 -2',gilt?'#973616':'#087f9e')
  path(c,'M-9 8Q-4 10 6 8',null,'#c38d4b',.8)
 })
}
const scales=[plate(false),plate(true)]
function paw(c,t,side,back){
 c.save();c.rotate(.22*sin(t*6+side)+.2*(back?-1:1))
 path(c,'M-1 -5Q-14 -6 -16 11L-9 22Q-7 24 -2 19Q-10 10 -7 7L5 2',side>0?pearl:'#9fdae4',navy,1.4)
 path(c,'M-7 6Q-15 11 -21 7Q-18 16 -9 15L-5 14',mint,navy,1)
 c.translate(-6,19);c.rotate(.5*sin(5*t+side+.1))
 path(c,'M-4 -2L3 -3L6 2L1 7L-4 3Z',gold,navy,1)
 for(let i=-1;i<=1;i++){
  c.save();c.translate(3,i*3+3);c.rotate(i*.37)
  path(c,'M-2 -2Q6 -4 7 3Q3 -1 -1 1',pearl,navy,1);c.restore()
 }
 c.restore()
}
function plume(c,w,t,gilt){
 c.save();c.scale(w,w);c.rotate(.21*sin(6*t))
 for(let s of [-1,1]){
  c.save();c.scale(1,s)
  path(c,'M7 0Q-5 -10 -16 -14L-11 -8Q-27 -15 -38 -5Q-26 -9 -20 -2Q-31 -2 -38 6Q-27 1 -19 5Q-6 10 7 0Z',gilt?'#ed780f':'#067a9b',navy,1.4)
  path(c,'M2 0Q-12 -8 -25 -9L-16 -5Q-29 -7 -33 -4Q-22 -4 -16 0L-25 3Q-15 2 -11 5Q-3 6 2 0',gilt?gold:mint)
  path(c,'M1 0Q-6 -5 -16 -5L-12 -2L-25 0L-10 1L-16 3Q-4 5 1 0',pearl)
  c.restore()
 }
 c.restore()
}
export function titleDragon(t){
 const curve=[],b=Math.sin(t*1.63),h=Math.cos(t*1.63)
 function bend(x,y,r,s,u,v){
   const p=curve.at(-1)
   for(let i=1;i<=35;i++){
    let a=i/35,o=1-a
    curve.push({x:p.x*o**3+3*x*o*o*a+3*r*o*a*a+u*a**3,y:p.y*o**3+3*y*o*o*a+3*s*o*a*a+v*a**3})
   }
 }
 curve.push({x:256+9*b,y:491+5*h})
 bend(196,433+16*b,56,527+4*h,59,452)
 bend(57,349+29*h,355,480-40*b,347,360)
 bend(337,242+20*h,130,443+14*b,104,356)
 bend(87,306,148+9*h,285+8*b,222+14*h,302+6*b)
 return curve
}
// The distance between vertebrae stays constant, regardless of the pointer event rate.
export function dragon(c,art,trail,t,k,orientation,gilt=false,hurt=false,hero=false,relax=0){
 if(!trail.length)return
 const n=trail.length,pts=[],step=6*k
 let v=trail[n-1],carry=0
 pts.push(v)
 for(let i=n-2;i>=0;i--){
  const u=trail[i],l=hypot(v.x-u.x,v.y-u.y)
  if(l>0)for(let d=step-carry;d<=l;d+=step)pts.push({x:mix(v.x,u.x,d/l),y:mix(v.y,u.y,d/l)})
  carry=(carry+l)%step;v=u
 }
 const last=pts.length-1
 // Relax the spine after a stroke, never the head or the geometry used for catches.
 const original=pts.slice(),strength=hero?2:5+Math.floor(relax*7)
 for(let i=1;i<last;i++){
   const radius=min(i,last-i,strength)
   let x=0,y=0,n=0
   for(let j=-radius;j<=radius;j++){
    const w=radius+1-abs(j),p=original[i+j]
    x+=p.x*w;y+=p.y*w;n+=w
   }
   pts[i]={x:x/n,y:y/n}
 }
 // Small bends propagate down the body even when coiled around a stationary point.
 for(let i=0;i<=last;i++){
   const p=pts[i],a=pts[max(0,i-2)],b=pts[min(last,i+2)]
   let theta=atan2(a.y-b.y,a.x-b.x)
   const d=sin(i*.27-t*5.3)*min(1.65*k,i*.41)+sin(i*.083-t*3.5)*relax*min(i*.4,9)
   pts[i]={x:p.x-sin(theta)*d,y:p.y+cos(theta)*d,a:theta,
    s:k*(.99-.54*(i/max(1,last))**2)*(1+.038*sin(.36*i-t*8))}

 }
 const head=pts[0],dir=hero?.14:orientation,flip=cos(dir)<0?-1:1
 c.save()
 if(hurt)c.globalAlpha=.68
 if(gilt)for(let i=0;i<pts.length;i+=3)glow(c,pts[i].x,pts[i].y,35*pts[i].s,'#ff9215',.64)
 if(last>6){
  for(let i=last;i>=0;i--){
   const p=pts[i],f=cos(p.a)<0?-1:1
   if(i===last){c.save();c.translate(p.x,p.y);c.rotate(p.a);plume(c,p.s*1.82,t,gilt);c.restore()}
   if(i%3===1&&i<last-2){
    c.save();c.translate(p.x,p.y);c.rotate(p.a);c.scale(p.s,p.s*f)
    c.rotate(.13*sin(i+t*6));c.drawImage(ridge[+gilt],-22,-26,40,30);c.restore()
   }
   if((i===9||i===Math.floor(last*.61))&&i<last-5){
    c.save();c.translate(p.x,p.y);c.rotate(p.a);c.scale(p.s,p.s*f)
    c.translate(-6,0);paw(c,t,-1,i>10);c.restore()
   }
  }
  for(let layer=0;layer<2;layer++){
   const width=layer?20:23
   c.strokeStyle=layer?(gilt?'#ffe69a':'#e3fcfa'):navy
   c.beginPath();c.moveTo(pts[last].x,pts[last].y)
   for(let i=last-1;i>=0;i--){
    const p=pts[i];c.lineTo(p.x,p.y)
    if(i%6===0){c.lineWidth=width*p.s;c.stroke();c.beginPath();c.moveTo(p.x,p.y)}
   }
  }
  for(let i=last-1;i>=1;i-=2){
    const p=pts[i],f=cos(p.a)<0?-1:1
    c.save();c.translate(p.x,p.y);c.rotate(p.a);c.scale(p.s,p.s*f)
    c.drawImage(scales[+gilt],-16,-14.5,32,29)
    c.restore()
  }
  for(let i of [9,Math.floor(last*.61)]){
   if(i>last-4||i<6)continue
   const p=pts[i],f=cos(p.a)<0?-1:1
   c.save();c.translate(p.x,p.y);c.rotate(p.a);c.scale(p.s,p.s*f)
   c.translate(1,4);paw(c,t,1,i>10);c.restore()
  }
 }
 c.translate(head.x,head.y);c.rotate(dir);const sk=k*(hero?1.26:1.1);c.scale(sk,sk*flip)
 if(gilt)glow(c,0,0,57,'#ffe18d',.69)
 if(art.rain){
  c.drawImage(art.rain,-60,-36,82,54.67)
 }else dot(c,0,0,18,pearl)
 for(let i=0;i<=1;i++){
  c.beginPath();c.moveTo(13,1)
  c.bezierCurveTo(34-12*i,17+sin(5*t)*11,-8,26-i*6,-23,22-i*7)
  c.quadraticCurveTo(-52,13+sin(t*6+i)*9,-68-i*24,19+sin(t*4+i)*13)
  c.lineWidth=2.7-i*.87;c.strokeStyle=navy;c.stroke();c.lineWidth=1.4-i*.53;c.strokeStyle=i?pearl:gold;c.stroke()
 }
 c.restore()
}
