import {TAU,clamp,at} from './sky.js'
import {glow,path,dot,line} from './dragon.js'
import {ink,gold,red,snow,aqua,orbit,star,lightning} from './figures.js'
const {sin,cos,PI,min,max}=Math
const leaves=['#51d396','#48a78a','#1f7a74']
export const requests=['Wake up the fields.','Cut through the bamboo.','Set them all off.','Catch the falling stars.','Pull down the lightning.','Take back the sun.']
function blossom(c,t,i){
 const k=min(1,t*4)
 for(let j of [-1,1]){
   c.save();c.scale(j*k,k)
   path(c,'M0 4C-11 -22 -34 -1 -39 -18Q-36 4 0 8',leaves[i%3],ink,1.1)
   path(c,'M-31 -9L-2 5',null,aqua,.9);c.restore()
 }
 c.scale(k,k)
 for(let j=0;j<7;j++){
  c.rotate(TAU/7)
  path(c,'M0 2Q14 -14 4 -24L0 -21L-5 -25Q-14 -16 0 2',i%2?snow:'#ffada9',ink,1.2)
  path(c,'M0 0L5 -16L0 -11L-3 -18Z','#ff7149')
 }
 dot(c,0,0,8,gold);dot(c,0,0,4,wineRed)
}
const wineRed='#b52625'
function bamboo(c,e,t){
 const len=e.stem,y=e.life*e.life*491
 c.save()
 if(e.wet){
  c.translate(y*.45*(e.id%2?1:-1),y);c.rotate(e.life*1.35*(e.id%2?1:-1))
 }
 for(let i=0;i<len;i+=78){
  if(i>380)break
  c.fillStyle='#174e54';c.fillRect(-11,i,22,78)
  c.fillStyle='#7baa57';c.fillRect(-8,i,14,78)
  c.fillStyle='#e7e78e';c.fillRect(-4,i,3,78)
  c.fillStyle='#0e3138';c.fillRect(-12,i,24,4)
  c.save();c.translate(4,i+4);c.scale((i/78+e.id)%2?1:-1,1);c.rotate(sin(t*4+e.id)*.15)
  path(c,'M0 0Q19 -42 65 -33Q25 -30 18 1Q35 -4 67 18Q5 15 0 0',leaves[e.id%3],ink,1.4);c.restore()
 }
 if(!e.wet){
  c.rotate(-.26)
  path(c,'M-16 -3L18 -5L-14 4Z',snow)
 }
 c.restore()
}
function firework(c,e){
 const t=e.life
 if(t>1.28)return
 c.globalAlpha=clamp(1.5-t*1.3,0,1)
 for(let j=0;j<30;j++){
   let a=j*TAU/30,r=(65+21*sin(j*87))*(1-(1-t)**3),col=[red,aqua,snow,gold][(j%2+e.id)%4]
   let p=at(cos(a)*r,sin(a)*r+50*t*t),q=at(cos(a)*r*.8,sin(a)*r*.8+41*t*t)
   line(c,p,q,col,1.6);dot(c,p.x,p.y,2.2,snow)
 }
}
export function shower(c,g,t){
 let l=g.level
 if(l===5){glow(c,198,317,154,red,.95);dot(c,198,317,105,ink);orbit(c,198,317,106,3,gold);glow(c,198,317,112,aqua,g.wet/24)}
 for(let e of g.seeds){
  c.save();c.translate(e.x,e.y)
  if(l===1){bamboo(c,e,t);c.restore();continue}
  if(e.wet){
    if(l===0)blossom(c,e.life,e.id)
    if(l===2)firework(c,e)
    if(l===4&&e.life<.35){
     lightning(c,at(0,-e.y),at(0,0),7,'#1793ad',t)
     lightning(c,at(0,-e.y),at(0,0),2.8,snow,t)
    }
    if(l===5){
     orbit(c,0,0,17,1.2,aqua);star(c,0,0,13,aqua)
    }
   }else{
    c.globalAlpha=min(1,e.age*7);glow(c,0,0,48,l>3?aqua:gold,.85)
    if(l===2||l===3){
     c.rotate(l===3?PI:0)
     path(c,'M0 3Q18 27 0 75Q-14 38 0 3','#ff9e487d')
     path(c,'M0 3Q9 34 0 55Q-7 38 0 3',gold)
    }
    if(l===0){
     path(c,'M0 20Q-22 4 -14 -17L-6 -9L0 -25L6 -10L16 -15Q23 8 0 20','#ff6150',ink,1.5)
     path(c,'M0 18L-9 -6L0 1L9 -6Z',gold)
    }else if(l===4){
     path(c,'M1 -24L-14 4L-2 2L-6 25L16 -5L3 -3L9 -24Z',snow,'#045778',2)
    }else if(l===2){
     path(c,'M0 -21L14 -4L8 -4L9 13L-9 13L-8 -4L-14 -4Z',red,ink,1.6)
     path(c,'M-10 -3L11 -3L-10 9',gold)
    }else{
     c.rotate(t*3);star(c,0,0,20,gold);star(c,0,0,13,snow)
    }
    orbit(c,0,0,22+sin(t*6)*2,1.3,snow,.67,t*4)
  }
  c.restore()
 }
}
