// A small, fixed-step position-based elastic material. No dependencies.
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const FEELS={
  silk:{label:'Silk',spring:.095,area:.25,drag:3.9,grip:.14,radius:18.8},
  jelly:{label:'Jelly',spring:.20,area:.38,drag:2.7,grip:.16,radius:18.4},
  putty:{label:'Putty',spring:.055,area:.19,drag:7.3,grip:.115,radius:19.1}
};

export function nearestOnSegment(x,y,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);
  return {x:ax+t*dx,y:ay+t*dy};
}

export class Slime{
  constructor(x=195,y=0){this.feel='silk';this.holds=new Map();this.contacts=0;this.time=0;this.reset(x,y);}
  reset(x=195,y=0){
    this.holds.clear();this.particles=[];this.links=[];this.triangles=[];
    const spacing=11.2;
    for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
      const rx=(i+j*.5)*spacing,ry=j*spacing*.8660254;
      if(rx*rx+ry*ry<43*43)this.particles.push({x:x+rx,y:y+ry,px:x+rx,py:y+ry,rx,ry});
    }
    for(let i=0;i<this.particles.length;i++)for(let j=i+1;j<this.particles.length;j++){
      const a=this.particles[i],b=this.particles[j],d=Math.hypot(a.rx-b.rx,a.ry-b.ry);
      if(d<spacing*1.78)this.links.push({a:i,b:j,rest:d,near:d<spacing*1.1});
    }
    for(let i=0;i<this.particles.length;i++)for(let j=i+1;j<this.particles.length;j++)for(let k=j+1;k<this.particles.length;k++){
      const a=this.particles[i],b=this.particles[j],c=this.particles[k];
      if(Math.hypot(a.rx-b.rx,a.ry-b.ry)>spacing*1.02||Math.hypot(a.rx-c.rx,a.ry-c.ry)>spacing*1.02||Math.hypot(b.rx-c.rx,b.ry-c.ry)>spacing*1.02)continue;
      const area=((b.rx-a.rx)*(c.ry-a.ry)-(b.ry-a.ry)*(c.rx-a.rx))*.5;
      this.triangles.push({a:i,b:j,c:k,area});
    }
    this.center={x,y};this.speed=0;this.stretch=1;this.bounds={minX:x-43,maxX:x+43,minY:y-43,maxY:y+43};
  }
  grab(id,x,y){
    let best=1e10,index=0;this.particles.forEach((p,i)=>{const d=Math.hypot(p.x-x,p.y-y);if(d<best){best=d;index=i;}});
    const p=this.particles[index];
    this.holds.set(id,{x,y,index,near:best<65,ox:best<24?p.x-x:0,oy:best<24?p.y-y:0,age:0});
    return best;
  }
  move(id,x,y){const h=this.holds.get(id);if(h){h.x=x;h.y=y;}}
  release(id){this.holds.delete(id);}
  releaseAll(){this.holds.clear();}
  poke(x,y){for(const p of this.particles){let dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)||1;const f=Math.exp(-d*d/2200)*1.1;p.px-=dx/d*f;p.py-=dy/d*f;}}
  centerAt(x,y){const dx=x-this.center.x,dy=y-this.center.y;for(const p of this.particles){p.x+=dx;p.px=p.x;p.y+=dy;p.py=p.y;}this.measure(1/120);}
  step(dt,obstacles,force,mode='wander'){
    this.time+=dt;const f=FEELS[this.feel],ps=this.particles;
    const damp=Math.exp(-f.drag*dt),previous={...this.center};this.contacts=0;
    for(const p of ps){
      let vx=(p.x-p.px)*damp,vy=(p.y-p.py)*damp,s=Math.hypot(vx,vy),max=dt*560;
      if(s>max){vx*=max/s;vy*=max/s;}
      p.px=p.x;p.py=p.y;
      const flow=force?force(p.x,p.y):{x:0,y:0};
      p.x+=vx+clamp(flow.x||0,-95,95)*dt*dt;p.y+=vy+clamp(flow.y||0,-95,95)*dt*dt;
    }
    for(let iter=0;iter<5;iter++){
      // Direct adhesion: the touched region moves first, the mass follows.
      for(const h of this.holds.values()){
        h.age+=dt/5;const a=ps[h.index];let tx=h.x+h.ox,ty=h.y+h.oy;
        let dx=tx-a.x,dy=ty-a.y,dist=Math.hypot(dx,dy);
        const limit=145;if(dist>limit){dx*=limit/dist;dy*=limit/dist;}
        const grip=(h.near?f.grip:f.grip*.42);
        dx*=grip;dy*=grip;
        const correction=Math.hypot(dx,dy),maxCorrection=dt*480/5;
        if(correction>maxCorrection){dx*=maxCorrection/correction;dy*=maxCorrection/correction;}
        for(let i=0;i<ps.length;i++){
          const p=ps[i],r2=(p.rx-a.rx)**2+(p.ry-a.ry)**2;
          const weight=Math.exp(-r2/(h.near?310:1300));
          p.x+=dx*weight;p.y+=dy*weight;
        }
      }
      for(const l of this.links){
        const a=ps[l.a],b=ps[l.b],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.001;
        // Very stretched bonds become stronger, keeping the material together.
        const stiffness=(l.near?f.spring:f.spring*.32)+(d>l.rest*2.0?.2:0);
        const c=(d-l.rest)/d*stiffness*.5;
        a.x+=dx*c;a.y+=dy*c;b.x-=dx*c;b.y-=dy*c;
      }
      for(const t of this.triangles){
        const a=ps[t.a],b=ps[t.b],c=ps[t.c];
        const area=((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))*.5;
        const ax=(b.y-c.y)*.5,ay=(c.x-b.x)*.5,bx=(c.y-a.y)*.5,by=(a.x-c.x)*.5,cx=(a.y-b.y)*.5,cy=(b.x-a.x)*.5;
        const den=ax*ax+ay*ay+bx*bx+by*by+cx*cx+cy*cy+1;
        const scale=clamp((area-t.area)/den*f.area,-.5,.5);
        a.x-=ax*scale;a.y-=ay*scale;b.x-=bx*scale;b.y-=by*scale;c.x-=cx*scale;c.y-=cy*scale;
      }
      // Prevent folding through itself, with a little compressibility.
      for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
        const a=ps[i],b=ps[j],dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;
        if(d2>76||d2<.00001)continue;
        const d=Math.sqrt(d2),c=(8.72-d)/d*.3;a.x-=dx*c;a.y-=dy*c;b.x+=dx*c;b.y+=dy*c;
      }
      for(const p of ps){
        p.x=clamp(p.x,31,359);
        if(mode==='playroom')p.y=clamp(p.y,-335,290);
        else p.y=Math.min(p.y,345);
        for(const o of obstacles)this.collide(p,o,6.5);
      }
      // A midpoint constraint also protects the elastic skin between nodes.
      if(iter>=3)for(const l of this.links){
        if(!l.near)continue;
        const a=ps[l.a],b=ps[l.b],p={x:(a.x+b.x)*.5,y:(a.y+b.y)*.5};
        const ox=p.x,oy=p.y;
        for(const o of obstacles)this.collide(p,o,3.5);
        let dx=p.x-ox,dy=p.y-oy;const move=Math.hypot(dx,dy);if(move>.85){dx*=.85/move;dy*=.85/move;}if(dx||dy){a.x+=dx;a.y+=dy;b.x+=dx;b.y+=dy;}
      }
    }
    // Constraints can otherwise move farther than the integrator's velocity cap.
    // Sweep the complete step so a fast pull cannot send a node through a post.
    for(const p of ps){
      let dx=p.x-p.px,dy=p.y-p.py,d=Math.hypot(dx,dy),cap=dt*620;
      if(d>cap){p.x=p.px+dx*cap/d;p.y=p.py+dy*cap/d;}
      this.sweep(p,obstacles,6.5);
      for(const o of obstacles)this.collide(p,o,6.5);
      p.x=clamp(p.x,31,359);p.y=mode==='playroom'?clamp(p.y,-335,290):Math.min(p.y,345);
    }
    this.measure(dt,previous);
    if(!Number.isFinite(this.center.x)||!Number.isFinite(this.center.y))this.reset(195,Number.isFinite(previous.y)?previous.y:0);
  }
  collide(p,o,r){
    let q=o.type==='circle'?o:nearestOnSegment(p.x,p.y,o.ax,o.ay,o.bx,o.by);
    let dx=p.x-q.x,dy=p.y-q.y,rr=o.r+r,d2=dx*dx+dy*dy;
    if(d2>=rr*rr)return false;
    if(d2<.000001){dx=1;dy=0;d2=1;}
    const d=Math.sqrt(d2),k=(rr-d)/d;p.x+=dx*k;p.y+=dy*k;this.contacts++;return true;
  }
  sweep(p,obstacles,r){
    const ox=p.px,oy=p.py,dx=p.x-ox,dy=p.y-oy,a=dx*dx+dy*dy;
    if(a<1e-10)return;let first=1;
    const circle=(cx,cy,rr)=>{
      const sx=ox-cx,sy=oy-cy,c=sx*sx+sy*sy-rr*rr;
      if(c<-.001)return;const b=2*(sx*dx+sy*dy),disc=b*b-4*a*c;if(disc<0)return;
      const t=(-b-Math.sqrt(disc))/(2*a);if(t>=0&&t<first)first=t;
    };
    for(const o of obstacles){
      const rr=o.r+r;
      if(o.type==='circle'){circle(o.x,o.y,rr);continue;}
      circle(o.ax,o.ay,rr);circle(o.bx,o.by,rr);
      const sx=o.bx-o.ax,sy=o.by-o.ay,len=Math.hypot(sx,sy);if(len<.001)continue;
      const tx=sx/len,ty=sy/len,nx=-ty,ny=tx,dist=(ox-o.ax)*nx+(oy-o.ay)*ny,change=dx*nx+dy*ny;
      if(Math.abs(change)<1e-10)continue;
      for(const sign of [-1,1]){
        if(dist*sign<rr-.001||change*sign>=0)continue;
        const t=(rr*sign-dist)/change,along=(ox+dx*t-o.ax)*tx+(oy+dy*t-o.ay)*ty;
        if(t>=0&&t<first&&along>=0&&along<=len)first=t;
      }
    }
    if(first<1){const safe=Math.max(0,first-.0001);p.x=ox+dx*safe;p.y=oy+dy*safe;this.contacts++;}
  }
  measure(dt,old=this.center){
    let x=0,y=0,minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for(const p of this.particles){x+=p.x;y+=p.y;minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);}
    const n=this.particles.length;this.center={x:x/n,y:y/n};
    this.speed+=(Math.hypot(this.center.x-old.x,this.center.y-old.y)/dt-this.speed)*.12;
    this.bounds={minX,maxX,minY,maxY};this.stretch=Math.max(maxX-minX,maxY-minY)/78;
  }
  serialize(){return {feel:this.feel,particles:this.particles.map(p=>[p.x,p.y])};}
  restore(data){
    if(!data||!Array.isArray(data.particles)||data.particles.length!==this.particles.length||data.particles.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||Math.abs(p[1])>1e9||p[0]<-400||p[0]>800))return false;
    data.particles.forEach((p,i)=>Object.assign(this.particles[i],{x:p[0],px:p[0],y:p[1],py:p[1]}));
    this.feel=FEELS[data.feel]?data.feel:'silk';this.measure(1/120);return true;
  }
}
