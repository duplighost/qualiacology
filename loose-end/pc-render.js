/* LOOSE END PC: native-resolution surfaces, shared light, material debris and
   interpolated presentation. This adapter never owns or changes game rules. */
(function(){
  'use strict';
  const Base=window.WreckRenderer, PI=Math.PI,TAU=PI*2,W=1600,H=1000;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
  const themes=['garden','baths','midway'];
  const defaults={renderScale:1,effectsIntensity:1,screenShake:.65,cameraZoom:1,reducedMotion:false};
  function random(seed){let x=seed>>>0;return()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);}
  function oval(c,x,y,rx,ry,color){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);if(color){c.fillStyle=color;c.fill();}}
  function pathLine(c,x,y,xx,yy,color,width=1){c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
  function rounded(c,x,y,w,h,r,color){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();}
  function grad(c,x,y,xx,yy,a,b){const g=c.createLinearGradient(x,y,xx,yy);g.addColorStop(0,a);g.addColorStop(1,b);return g;}
  const lightColors={gold:['255,195,101','255,139,48'],jade:['119,255,204','45,166,157'],ice:['164,227,249','76,149,201'],rose:['255,176,128','174,61,65'],white:['255,244,210','255,172,74']};
  class PCRenderer extends Base{
    constructor(canvas){
      super(canvas);
      this.settings={...defaults};this.fx=[];this.debris=[];this.scars=[];this.notes=[];this.footprints=[];this.footContact=null;
      this.glows=new Map();this.masks=new Map();this.nightSprites=new Map();this.flashSprites=new Map();this.fragments=new Map();this.handlesSpriteFlash=true;this.actorFlash=0;this.layerCache=new Map();this.lastFxTime=0;
      this.prev=new WeakMap();this.view=new WeakMap();this.inlayPaths=new Map();this.surrounds=new Map();this.farCaches=new Map();this.prepared=false;this._previousPlayer=null;this.presentationVersion='6.0.0';
    }
    configure(value){
      this.settings={...defaults,...value};this.reducedMotion=!!this.settings.reducedMotion;
      if(this.reducedMotion||this.settings.effectsIntensity<=0){this.debris.length=0;this.footprints.length=0;}
      this.resize(this.width,this.height);
    }
    prepareAssets(onProgress=()=>{}){
      if(this.preparation)return this.preparation;
      const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      this.preparation=(async()=>{
        const sources=[...this.imageSources.values()];
        while(sources.some(source=>!source.settled)){onProgress(sources.filter(source=>source.settled).length/Math.max(1,sources.length)*.08);await nextFrame();}
        if(sources.some(source=>source.failed))throw new Error('A park image could not load. Reload the game to retry.');
        let decoded=0;
        await Promise.all(sources.map(async source=>{if(source.image.decode)await source.image.decode();onProgress(.08+ ++decoded/sources.length*.12);}));
        const c=this.ctx,prime=canvas=>{c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=.01;c.drawImage(canvas,0,0,8,8);c.restore();};
        const jobs=[];
        for(let world=0;world<3;world++){
          jobs.push(()=>prime(this.floorFor(world*2)));
          jobs.push(()=>prime(this.surroundFor(world)));
          jobs.push(()=>{this.farFor(world);prime(this.farTexture.canvas);});
        }
        for(const[key,asset]of this.assets){if(!asset.ready||!(/^(hero-|enemy-|prop-|fixture-|topiarist|bathmaster|carousel|weight$)/.test(key)))continue;
          jobs.push(()=>{const old=this.actorFlash;this.actorFlash=.12;c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=.01;this.sprite(c,key,4,4,8,8);c.restore();this.actorFlash=old;const mask=this.maskFor(key);if(mask)prime(mask);});
          if(/^(enemy-|prop-|topiarist$|bathmaster$|carousel$|carousel-joint$)/.test(key))for(let i=0;i<6;i++)jobs.push(()=>{const fragment=this.fragmentFor(key,i);if(fragment)prime(fragment);});
        }
        for(const color of Object.keys(lightColors))jobs.push(()=>{c.save();c.setTransform(1,0,0,1,0,0);this.glow(c,4,4,3,3,color,.01);c.restore();});
        // Image caches alone do not compile every clipped, blended actor path.
        // Render isolated preparation scenes offscreen, with no connection to the live match.
        this.warmSurface=document.createElement('canvas');this.warmSurface.width=this.canvas.width;this.warmSurface.height=this.canvas.height;
        const warmContext=this.warmSurface.getContext('2d',{alpha:false,willReadFrequently:false});
        warmContext.imageSmoothingEnabled=c.imageSmoothingEnabled;
        warmContext.imageSmoothingQuality=c.imageSmoothingQuality;
        for(let room=0;room<6;room++)jobs.push(()=>this.prepareScene(room,warmContext,prime));
        let completed=0;
        while(completed<jobs.length){
          await nextFrame();const start=performance.now();
          do{jobs[completed++]();}while(completed<jobs.length&&performance.now()-start<4);
          onProgress(.2+completed/jobs.length*.78);
        }
        // One startup-only readback waits for the submitted GPU work as well as the JS jobs.
        warmContext.getImageData(Math.floor(this.warmSurface.width/2),Math.floor(this.warmSurface.height/2),1,1);
        await nextFrame();await nextFrame();this.prepared=true;onProgress(1);
      })();
      return this.preparation;
    }
    prepareScene(room,warmContext,prime){
      const events=[],match=new window.WreckPhysics.Match({onEvent:event=>events.push(event),seed:842});match.loadRoom(room,4);match.start();
      const s=match.state,canvas=this.canvas,context=this.ctx;
      this.canvas=this.warmSurface;this.ctx=warmContext;
      try{
        s.time=1;for(const h of s.hazards||[])h.phase='active';
        if(s.boss){s.boss.vulnerable=true;s.boss.openCharges=2;if(s.boss.kind==='bathmaster')s.boss.phase='venting';}
        const draw=()=>{
          for(const event of events.splice(0))this.onEvent(event,s);
          this.render(s,{scene:'preparing',interpolation:1});
          // Complete this GPU variant before the next opaque scene can replace it.
          // This startup-only fence never runs in live rendering.
          warmContext.getImageData(Math.floor(this.warmSurface.width/2),Math.floor(this.warmSurface.height/2),1,1);
          prime(this.warmSurface);
        };
        draw();
        s.time+=1/60;s.player.flash=.8;for(const o of s.objects)o.flash=.5;for(const e of s.enemies)e.flash=1;
        if(s.boss)match.damageBoss(s.boss,1,.8);draw();
        // Use the real destruction effects on this isolated match so expanded rings,
        // spark bursts and the illuminated exit are prepared along with the remains.
        for(const o of s.objects)match.breakObject(o,1);
        for(const e of s.enemies){e.destroyed=true;e.hp=0;}
        if(s.boss){for(const part of s.boss.parts||[])match.damageBoss(part,part.hp,1);match.damageBoss(s.boss,s.boss.hp,1);}
        match.openExit();draw();
        for(const dt of[.08,.27,.35,.08]){s.time+=dt;match.updateEffects(dt);draw();}
      }finally{this.canvas=canvas;this.ctx=context;}
    }
    surroundFor(world){
      const cached=this.surrounds?.get(world),ready=!!this.assets.get(themes[world]+'-surround')?.ready;
      if(cached&&cached.ready===ready){this.surroundCache=cached;return cached.canvas;}
      if(this.surroundCache?.world===world)this.surroundCache=null;
      const canvas=super.surroundFor(world);this.surroundCache.ready=ready;this.surrounds?.set(world,this.surroundCache);return canvas;
    }
    farFor(world){
      const cached=this.farCaches?.get(world);if(cached){this.farTexture=cached;return cached.pattern;}
      const pattern=super.farFor(world);this.farCaches?.set(world,this.farTexture);return pattern;
    }
    resize(w,h){
      super.resize(w,h);
      const cfg=this.settings||defaults;
      this.dpr=Math.min(window.devicePixelRatio||1,2)*clamp(cfg.renderScale,.5,1.5);
      this.canvas.width=Math.round(this.width*this.dpr);this.canvas.height=Math.round(this.height*this.dpr);
      this.ctx.imageSmoothingEnabled=true;this.ctx.imageSmoothingQuality='high';
      this.centerY=this.height*.51;this.viewHeight=this.height-118;
      this.baseScale=(this.landscape?Math.min(this.width/1480,this.viewHeight/860):Math.max(this.width/660,this.viewHeight/940))*clamp(cfg.cameraZoom,.75,1.4);
      this.scale=this.baseScale;this.cameraNeedsSnap=true;this.clampCamera();
    }
    captureTransforms(s){
      if(!this.prev)return;
      const save=a=>{if(!a)return;let r=this.prev.get(a);if(!r){r={};this.prev.set(a,r);}for(const k of['x','y','angle','headX','headY'])if(Number.isFinite(a[k]))r[k]=a[k];};
      save(s.player);for(const a of s.player?.rope?.nodes||[])save(a);
      for(const a of s.enemies||[])save(a);for(const a of s.projectiles||[])save(a);
      save(s.boss);for(const a of s.boss?.parts||[])save(a);
    }
    present(a,alpha){
      if(!a)return a;let v=this.view.get(a);if(!v){v={};this.view.set(a,v);}Object.assign(v,a);
      const p=this.prev.get(a);if(p&&Math.hypot(a.x-p.x,a.y-p.y)<180){
        for(const k of['x','y','headX','headY'])if(Number.isFinite(p[k])&&Number.isFinite(a[k]))v[k]=mix(p[k],a[k],alpha);
        if(Number.isFinite(a.angle)&&Number.isFinite(p.angle))v.angle=p.angle+Math.atan2(Math.sin(a.angle-p.angle),Math.cos(a.angle-p.angle))*alpha;
      }return v;
    }
    render(s,input={}){
      if(!s)return;
      if(s.player!==this._previousPlayer){this.fx.length=0;this.debris.length=0;this.scars.length=0;this.notes.length=0;this.footprints.length=0;this.footContact=null;this._previousPlayer=s.player;this.prev=new WeakMap();this.view=new WeakMap();}
      const alpha=clamp(input.interpolation??1,0,1),v={...s};
      if(input.scene==='play')v.time=Math.max(0,s.time-(1-alpha)/120);
      v.player=this.present(s.player,alpha);
      v.player.rope={...s.player.rope,nodes:s.player.rope.nodes.map(a=>this.present(a,alpha))};
      v.enemies=s.enemies.map(a=>this.present(a,alpha));v.projectiles=s.projectiles.map(a=>this.present(a,alpha));
      if(s.boss){v.boss=this.present(s.boss,alpha);v.boss.parts=s.boss.parts.map(a=>this.present(a,alpha));}
      v.shake=(s.shake||0)*(this.settings.screenShake??.65);
      this.currentState=v;this.currentInput=input;this.fxNow=v.time||0;
      this.updateFootContacts(v);
      this.advanceFX(clamp(this.fxNow-this.lastFxTime,0,.04));this.lastFxTime=this.fxNow;
      super.render(v,input);
    }
    glow(c,x,y,rx,ry,color='gold',opacity=1){
      if(opacity<=0||rx<=0||ry<=0)return;
      let tile=this.glows.get(color);if(!tile){tile=document.createElement('canvas');tile.width=tile.height=128;const q=tile.getContext('2d'),rgb=lightColors[color]||lightColors.gold,g=q.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba('+rgb[0]+',.8)');g.addColorStop(.16,'rgba('+rgb[0]+',.40)');g.addColorStop(.45,'rgba('+rgb[1]+',.13)');g.addColorStop(1,'rgba('+rgb[1]+',0)');q.fillStyle=g;q.fillRect(0,0,128,128);this.glows.set(color,tile);}
      c.save();c.globalCompositeOperation='screen';c.globalAlpha=opacity;c.drawImage(tile,x-rx,y-ry,rx*2,ry*2);c.restore();
    }
    floorFor(room){
      const world=Math.floor(clamp(room||0,0,5)/2),key='pc-theme-'+world,terrain=this.assets.get(themes[world]),ready=!!terrain?.ready,cached=this.floors.get(key);
      if(cached&&cached._sourceReady===ready)return cached;
      const canvas=document.createElement('canvas');canvas.width=3200;canvas.height=2000;canvas._sourceReady=ready;
      const c=canvas.getContext('2d');c.scale(2,2);c.imageSmoothingQuality='high';
      if(ready)c.drawImage(terrain.image,0,0,W,H);else{c.fillStyle='#0b2027';c.fillRect(0,0,W,H);}
      const r=random(761+world*889);
      // One tiny native-resolution grain tile replaces 36,000 draw calls per stage.
      // The three complete terrain canvases are shared by approach and guardian rooms.
      if(!this.microTexture){
        const tile=this.microTexture=document.createElement('canvas');tile.width=tile.height=512;const q=tile.getContext('2d'),noise=random(673201);q.scale(2,2);
        for(let i=0;i<2000;i++){q.fillStyle=i%3?'rgba(8,13,19,.08)':'rgba(222,223,201,.11)';q.fillRect(noise()*256,noise()*256,.2+noise()*1.1,.15+noise()*.6);}
      }
      c.save();c.beginPath();c.rect(78,82,1444,836);c.clip();
      const grain=c.createPattern(this.microTexture,'repeat');grain.setTransform({a:.5,b:0,c:0,d:.5,e:world*83,f:world*47});c.fillStyle=grain;c.fillRect(78,82,1444,836);
      if(world===1){
        c.globalAlpha=.16;for(let y=120;y<880;y+=48)for(let x=110;x<1490;x+=48){c.fillStyle='#c0c2a2';c.beginPath();c.moveTo(x,y-2);c.lineTo(x+2,y);c.lineTo(x,y+2);c.lineTo(x-2,y);c.closePath();c.fill();}c.globalAlpha=1;
      }
      // Hairline chips break up large flat source pixels without competing with tells.
      for(let i=0;i<220;i++){const x=100+r()*1400,y=100+r()*800,len=2+r()*10;pathLine(c,x,y,x+len,y+len*.19,'rgba(2,10,17,.15)',.6);pathLine(c,x,y-.5,x+len*.65,y+len*.12-.5,'rgba(229,217,178,.10)',.4);}
      c.restore();this.featherEdges(c,0,0,W,H,24);this.floors.set(key,canvas);while(this.floors.size>3)this.floors.delete(this.floors.keys().next().value);return canvas;
    }
    drawStageInlay(c,room){
      const key=clamp(room||0,0,5),world=Math.floor(key/2);let shapes=this.inlayPaths.get(key);
      if(!shapes){
        const cx=key%2?1000:800,cy=500,rad=key%2?321:288,rings=new Path2D(),ticks=new Path2D(),major=new Path2D();
        for(const radius of[rad,rad-5,rad-18,rad-21]){rings.moveTo(cx+radius,cy);rings.arc(cx,cy,radius,0,TAU);}
        for(let i=0;i<64;i++){const a=i*TAU/64,d=i%4===0?18:6,p=i%4===0?major:ticks;p.moveTo(cx+Math.cos(a)*(rad-7),cy+Math.sin(a)*(rad-7));p.lineTo(cx+Math.cos(a)*(rad-7-d),cy+Math.sin(a)*(rad-7-d));}
        shapes={rings,ticks,major};this.inlayPaths.set(key,shapes);
      }
      c.save();c.strokeStyle=world===1?'rgba(158,192,190,.25)':'rgba(217,183,119,.21)';c.lineWidth=.75;c.stroke(shapes.rings);
      c.strokeStyle=world===1?'rgba(128,185,185,.22)':'rgba(209,175,114,.24)';c.lineWidth=.5;c.stroke(shapes.ticks);c.lineWidth=1.2;c.stroke(shapes.major);c.restore();
    }
    ambient(c,t){
      const state=this.currentState,world=this.worldIndex,intensity=clamp(this.settings.effectsIntensity,0,1.5);
      if(!state)return;
      this.drawStageInlay(c,state.roomIndex);
      this.drawSurfaceLight(c,t,intensity);
      this.drawContactLight(c,state,t,intensity);
      this.drawFootContacts(c,t);
      this.drawScars(c);
      if(!this.reducedMotion&&intensity>0){
        c.save();c.globalAlpha=.16*intensity;
        if(world===0){
          // Leaves drift above the floor; ground shadows follow below them.
          for(let i=0;i<22;i++){const x=85+(i*173+t*(9+i%5))%1430,y=90+(i*139+Math.sin(t*.5+i)*32)%815,a=t*.65+i;
            oval(c,x+9,y+15,3,1.2,'#020c12');c.save();c.translate(x,y);c.rotate(a);oval(c,0,0,i%3?3.2:4,1.8,i%3?'#b99456':'#b75d52');pathLine(c,-3,0,3,0,'#e0c18b',.6);c.restore();}
        }else if(world===1){
          for(let i=0;i<20;i++){const x=95+(i*169)%1420,y=120+(i*117)%730,phase=(t*.34+i*.39)%1;c.globalAlpha=(1-phase)*.105*intensity;c.beginPath();c.ellipse(x,y,8+phase*38,2+phase*10,0,0,TAU);c.strokeStyle='#b2dfd3';c.lineWidth=.8;c.stroke();}
        }else{
          c.globalCompositeOperation='screen';for(let i=0;i<28;i++){const x=100+(i*137+t*(i%3+1)*3)%1400,y=120+(i*197+Math.sin(t*.7+i)*24)%760;c.globalAlpha=(.15+Math.sin(t*.8+i)*.1)*intensity;oval(c,x,y,1.3,1.3,'#eccf87');}
        }c.restore();
      }
    }
    updateFootContacts(s){
      const p=s.player,t=s.time||0;if(!p)return;
      this.footprints=this.footprints.filter(f=>t-f.t<f.life&&t>=f.t);
      let f=this.footContact;
      if(!f){this.footContact={x:p.x,y:p.y,t,travel:0,side:1};return;}
      const dx=p.x-f.x,dy=p.y-f.y,d=Math.hypot(dx,dy),elapsed=t-f.t;
      if(!this.reducedMotion&&this.settings.effectsIntensity>0&&p.hp>0&&elapsed>0&&d<140&&d>0.02){
        f.travel+=d;const stride=p.dashTime>0?40:58;
        if(f.travel>=stride){
          f.travel%=stride;f.side*=-1;const ux=dx/d,uy=dy/d,world=Math.floor((s.roomIndex||0)/2);
          this.footprints.push({x:p.x-uy*6*f.side,y:p.y+ux*6*f.side,t,life:world===1?.72:.45,world,angle:Math.atan2(dy,dx),dash:p.dashTime>0});
          if(this.footprints.length>32)this.footprints.shift();
        }
      }else if(d>=140||elapsed<0)f.travel=0;
      f.x=p.x;f.y=p.y;f.t=t;
      if(this.reducedMotion||this.settings.effectsIntensity<=0)this.footprints.length=0;
    }
    drawFootContacts(c,t){
      const intensity=this.settings.effectsIntensity;if(!intensity||this.reducedMotion)return;
      c.save();
      for(const f of this.footprints){
        const age=clamp((t-f.t)/f.life,0,1),fade=(1-age)*intensity;
        if(f.world===1){
          c.globalAlpha=fade*.30;c.strokeStyle='#d2e9da';c.lineWidth=.8;
          for(let k=0;k<2;k++){const size=2+age*(f.dash?25:17)+k*3;c.beginPath();c.ellipse(f.x,f.y,size,size*.42,0,0,TAU);c.stroke();}
          for(let k=0;k<3;k++){const a=f.angle+PI+(k-1)*.7,d=age*(f.dash?19:10);c.globalAlpha=fade*.42;oval(c,f.x+Math.cos(a)*d,f.y+Math.sin(a)*d*.6-Math.sin(age*PI)*7,.8,1.4,'#bfdfdb');}
        }else{
          c.globalAlpha=fade*.105;oval(c,f.x,f.y-age*4,3+age*8,2+age*4,f.world===2?'#d6b38a':'#b3b9a3');
          c.globalAlpha=fade*.22;for(let k=0;k<3;k++){const a=f.angle+PI+(k-1)*.6,d=2+age*11;pathLine(c,f.x+Math.cos(a)*d,f.y+Math.sin(a)*d*.65,f.x+Math.cos(a)*(d+2),f.y+Math.sin(a)*(d+2)*.65,f.world===2?'#b9a07c':'#a0ac88',.8);}
        }
      }
      c.restore();
    }
    drawSurfaceLight(c,t,intensity){
      const world=this.worldIndex,clock=this.reducedMotion?0:t;
      // Pools of practical light at the original lantern positions.
      const lamps=world===0?[[190,113],[1390,118],[80,459],[1503,425],[1503,585],[173,883],[1397,885]]:world===1?[[390,95],[790,95],[1195,95],[125,700],[1405,700],[420,890],[1170,890]]:[[100,180],[100,820],[1490,180],[1490,820],[445,100],[1155,100]];
      for(let i=0;i<lamps.length;i++){const[x,y]=lamps[i],v=(.20+.018*Math.sin(clock*2.3+i))*intensity;this.glow(c,x,y,160,115,world===1?'ice':'gold',v);this.glow(c,x,y,10,9,'white',.4*intensity);}
      if(intensity<=0)return;
      c.save();c.beginPath();c.rect(80,83,1440,833);c.clip();
      // Long soft highlights on damp stone, kept underneath every actor and tell.
      for(let i=0;i<14;i++){
        const x=140+(i*271)%1330,y=140+(i*163)%720;
        const g=c.createLinearGradient(x-85,y,x+85,y);g.addColorStop(0,'rgba(141,197,195,0)');g.addColorStop(.45,world===2?'rgba(229,170,102,.035)':'rgba(135,192,195,.045)');g.addColorStop(1,'rgba(141,197,195,0)');
        oval(c,x,y,75+Math.sin(clock*.4+i)*4,10,g);
      }
      if(world===1){
        c.save();c.globalCompositeOperation='screen';c.globalAlpha=.07*intensity;
        for(let j=0;j<9;j++){c.beginPath();const y=145+j*83;for(let i=0;i<32;i++){const x=90+i*47,yy=y+Math.sin(x*.013+clock*.7+j)*5+Math.sin(x*.021-clock*.45+j)*4;i?c.lineTo(x,yy):c.moveTo(x,yy);}c.strokeStyle='#8bc3c8';c.lineWidth=1.2;c.stroke();}c.restore();
      }
      if(world===2){
        c.save();c.translate(940,500);const a=clock*.055;c.rotate(a);c.globalCompositeOperation='screen';const g=grad(c,0,0,560,0,'rgba(255,201,123,.035)','rgba(255,201,123,0)');for(let i=0;i<3;i++){c.rotate(TAU/3);c.beginPath();c.moveTo(45,-6);c.lineTo(600,-125);c.quadraticCurveTo(680,0,600,125);c.lineTo(45,6);c.closePath();c.fillStyle=g;c.fill();}c.restore();
      }
      c.restore();
    }
    drawContactLight(c,s,t,intensity){
      for(const o of s.objects){if(o.destroyed)continue;const light=o.kind==='glass'?'jade':o.kind==='core'?'gold':null;if(light)this.glow(c,o.x,o.y+8,o.r*3.4,o.r*1.8,light,(.34+.03*Math.sin(t*2+o.x))*intensity);}
      if(s.boss&&!s.boss.destroyed){const b=s.boss;this.glow(c,b.x,b.y+15,b.r*2.4,b.r*1.6,b.vulnerable?'gold':b.kind==='bathmaster'?'ice':'rose',.20*intensity);}
      for(const q of s.projectiles||[])this.glow(c,q.x,q.y,q.r*5,q.r*3,q.reflected?'jade':q.reflectable?'gold':'rose',.40*intensity);
      for(const e of this.fx){const age=Math.max(0,t-e.t);if(age<e.life)this.glow(c,e.x,e.y,e.radius*(.7+age/e.life*.35),e.radius*.55,e.color,(1-age/e.life)*e.power*intensity);}
    }
    maskFor(key){
      if(this.masks.has(key))return this.masks.get(key);const a=this.assets.get(key);if(!a?.ready)return null;
      const crop=a.spec.crop||{x:0,y:0,w:a.image.naturalWidth,h:a.image.naturalHeight};
      const q=document.createElement('canvas');q.width=Math.min(384,crop.w);q.height=Math.round(q.width*crop.h/crop.w);const c=q.getContext('2d');c.drawImage(a.image,crop.x,crop.y,crop.w,crop.h,0,0,q.width,q.height);c.globalCompositeOperation='source-in';c.fillStyle='#020910';c.fillRect(0,0,q.width,q.height);this.masks.set(key,q);return q;
    }
    sprite(c,key,x,y,width,height,angle=0,alpha=1){
      const a=this.assets.get(key);
      if(!this.nightSprites||!a?.ready||!(/^(hero-|enemy-|prop-|fixture-|topiarist|bathmaster|carousel|weight$)/.test(key)))return super.sprite(c,key,x,y,width,height,angle,alpha);
      let tile=this.nightSprites.get(key);if(!tile){
        const crop=a.spec.crop||{x:0,y:0,w:a.image.naturalWidth,h:a.image.naturalHeight};tile=document.createElement('canvas');tile.width=Math.min(768,crop.w);tile.height=Math.round(tile.width*crop.h/crop.w);const q=tile.getContext('2d');
        q.drawImage(a.image,crop.x,crop.y,crop.w,crop.h,0,0,tile.width,tile.height);
        // The weight keeps its original color and native crop; retaining that crop
        // removes the last large source-atlas draw from the per-frame actor path.
        if(key!=='weight'){
          q.globalCompositeOperation='multiply';q.fillStyle=key==='prop-glass'?'#d8e7df':'#c4ccc5';q.fillRect(0,0,tile.width,tile.height);
          q.globalCompositeOperation='destination-in';q.drawImage(a.image,crop.x,crop.y,crop.w,crop.h,0,0,tile.width,tile.height);
          q.globalCompositeOperation='source-atop';q.fillStyle=grad(q,0,0,tile.width,tile.height,'rgba(237,182,96,.075)','rgba(30,74,89,.06)');q.fillRect(0,0,tile.width,tile.height);
        }
        this.nightSprites.set(key,tile);
      }
      const anchor=a.spec.anchor||{x:.5,y:.5};c.save();c.translate(x,y);c.rotate(angle-(a.spec.facing||0));c.globalAlpha*=alpha;c.drawImage(tile,-width*anchor.x,-height*anchor.y,width,height);
      if(key!=='weight'&&this.actorFlash>0){
        let flash=this.flashSprites.get(key);if(!flash){flash=document.createElement('canvas');flash.width=tile.width;flash.height=tile.height;const q=flash.getContext('2d');q.drawImage(tile,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#fff0c4';q.fillRect(0,0,flash.width,flash.height);this.flashSprites.set(key,flash);}
        c.globalCompositeOperation='screen';c.globalAlpha*=this.actorFlash;c.drawImage(flash,-width*anchor.x,-height*anchor.y,width,height);
      }c.restore();return true;
    }
    projectedShadow(c,key,x,y,w,h,rotation=0,opacity=.25){
      const mask=this.maskFor(key),a=this.assets.get(key);if(!mask||!a)return;const anchor=a.spec.anchor||{x:.5,y:.5};
      c.save();c.translate(x+8,y+8);c.rotate(rotation);c.transform(1,0,-.38,-.32,0,0);c.globalAlpha=opacity;c.drawImage(mask,-w*anchor.x,-h*anchor.y,w,h);c.restore();
    }
    reflection(c,key,x,y,w,h,rotation=0,opacity=.10){
      const asset=this.assets.get(key);if(!asset?.ready||this.settings.effectsIntensity===0)return;
      c.save();c.translate(x,y+7);c.scale(1,-.30);c.globalAlpha=opacity*this.settings.effectsIntensity;this.sprite(c,key,0,0,w,h,rotation);c.restore();
    }
    drawObject(c,o,t){
      const a=this.assets.get('prop-'+o.kind),w=o.r*(o.kind==='machine'?1.65:1.8),h=a?.spec.crop?w*a.spec.crop.h/a.spec.crop.w:w;
      this.projectedShadow(c,'prop-'+o.kind,o.x,o.y,w,h,o.angle||0,.30);
      this.reflection(c,'prop-'+o.kind,o.x,o.y+h*.20,w,h,o.angle||0,.12);
      const previous=this.actorFlash;this.actorFlash=clamp((o.flash||0)*1.4,0,.24);super.drawObject(c,o,t);this.actorFlash=previous;
    }
    drawPlayer(c,p,t){
      const direction=this.heroAnim?.direction||'east',frame=this.heroAnim?.frame??1,key='hero-'+direction+'-'+frame;
      this.projectedShadow(c,key,p.x,p.y,96,96,0,.32);
      this.reflection(c,key,p.x,p.y,96,96,0,this.worldIndex===1?.13:.07);
      const previous=this.actorFlash;this.actorFlash=clamp((p.flash||0)*.35,0,.22);super.drawPlayer(c,p,t);this.actorFlash=previous;
      if(p.dashTime>0&&!this.reducedMotion){this.glow(c,p.x,p.y+3,35,12,'gold',.25*this.settings.effectsIntensity);}
    }
    drawEnemy(c,e,t){
      const a=this.assets.get('enemy-'+e.archetype),w=e.r*2.65,h=a?.spec.crop?w*a.spec.crop.h/a.spec.crop.w:w;
      this.projectedShadow(c,'enemy-'+e.archetype,e.x,e.y,w,h,e.angle||0,.28);
      const previous=this.actorFlash;this.actorFlash=clamp((e.flash||0)*.5,0,.24);super.drawEnemy(c,e,t);this.actorFlash=previous;
    }
    drawBoss(c,b,t){
      if(b&&!b.destroyed){const a=this.assets.get(b.kind),w=b.r*2.45,h=a?.spec.crop?w*a.spec.crop.h/a.spec.crop.w:w;
        this.projectedShadow(c,b.kind,b.x,b.y,w,h,b.angle||0,.30);}
      const previous=this.actorFlash;this.actorFlash=clamp((b?.flash||0)*.7,0,.23);super.drawBoss(c,b,t);this.actorFlash=previous;
    }
    clipArena(c){
      const q=window.WreckPhysics.constants;c.beginPath();c.rect(q.LEFT,q.TOP,q.RIGHT-q.LEFT,q.BOTTOM-q.TOP);c.clip();
    }
    drawEnemyTell(c,e,t){c.save();this.clipArena(c);super.drawEnemyTell(c,e,t);c.restore();}
    drawBossTell(c,b,t){c.save();this.clipArena(c);super.drawBossTell(c,b,t);c.restore();}
    drawWall(c,w){
      const world=this.worldIndex,key=world===0?'fixture-planter-pc':world===1?'fixture-pool-pc':'fixture-cabinet-pc';
      if((world===0&&w.h<=w.w)||!this.assets.get(key)?.ready){super.drawWall(c,w);return;}
      const width=w.w+(world===1?4:12),height=w.h+(world===1?8:22),x=w.x+w.w/2,y=w.y+w.h/2-5;
      this.projectedShadow(c,key,x,y,width,height,0,.40);
      this.sprite(c,key,x,y,width,height);
      if(world===1)this.waterSurface(c,w,this.fxNow);
      if(world===2){for(const yy of[w.y+14,w.y+w.h-20])this.glow(c,w.x+w.w*.5,yy,w.w*.8,35,'gold',.15*this.settings.effectsIntensity);}
    }
    waterSurface(c,w,t){
      if(!w||w.w<100||this.settings.effectsIntensity===0)return;const clock=this.reducedMotion?0:t;
      c.save();c.beginPath();c.roundRect(w.x+w.w*.15,w.y+w.h*.16,w.w*.70,w.h*.62,12);c.clip();c.globalCompositeOperation='screen';
      for(let j=0;j<12;j++){const yy=w.y+35+j*(w.h-80)/12;c.beginPath();for(let i=0;i<24;i++){const x=w.x+12+i*w.w/23,y=yy+Math.sin(i*.65+clock*1.4+j)*3+Math.cos(i*.3-clock*.8)*2;i?c.lineTo(x,y):c.moveTo(x,y);}c.strokeStyle='rgba(130,214,212,.065)';c.lineWidth=.8;c.stroke();}
      for(let i=0;i<3;i++){const f=(clock*.55+i/3)%1;c.globalAlpha=(1-f)*.23;c.beginPath();c.ellipse(w.x+w.w*.5,w.y+w.h*.21,3+f*35,2+f*15,0,0,TAU);c.strokeStyle='#c8e7df';c.lineWidth=.7;c.stroke();}c.globalAlpha=1;
      const g=grad(c,w.x,w.y,w.x+w.w,w.y+w.h,'rgba(107,192,196,.08)','rgba(4,38,64,0)');c.fillStyle=g;c.fillRect(w.x,w.y,w.w,w.h);c.restore();
    }
    drawHazard(c,h,t){
      if(!h||h.transient||h.kind==='impact')return super.drawHazard(c,h,t);
      const a=this.assets.get('fixture-pool-pc');
      if(!a?.ready)return super.drawHazard(c,h,t);
      const r=(h.r||68)*.39,im=a.image;c.save();c.translate(h.x,h.y);c.scale(1,.86);
      oval(c,3,5,r+4,r+4,'rgba(1,11,17,.5)');oval(c,0,0,r+2,r+2,grad(c,-r,-r,r,r,'#a18e60','#2c3837'));
      c.save();c.beginPath();c.arc(0,0,r,0,TAU);c.clip();
      c.drawImage(im,im.naturalWidth*.267,im.naturalHeight*.281,im.naturalWidth*.065,im.naturalHeight*.061,-r,-r,2*r,2*r);
      c.globalAlpha=h.disabled?.52:.16;c.fillStyle='#0b2529';c.fillRect(-r,-r,2*r,2*r);c.restore();
      for(let i=0;i<6;i++){const angle=i*TAU/6;oval(c,Math.cos(angle)*(r-2),Math.sin(angle)*(r-2),1.1,1.1,'#c9b77f');}
      c.restore();super.drawHazard(c,{...h,transient:true},t);
      if(h.phase==='active'&&!h.disabled)this.drawActiveSteam(c,h,t);
    }
    drawActiveSteam(c,h,t){
      const r=h.r||68,clock=this.reducedMotion?0:t;c.save();c.translate(h.x,h.y);
      // This high-contrast broken rim communicates damage independently of decorative FX settings.
      oval(c,0,0,r,r,'rgba(219,143,83,.08)');
      for(let i=0;i<16;i++){const a=i*TAU/16;c.beginPath();c.arc(0,0,r-1,a,a+.25);c.strokeStyle='#183037';c.lineWidth=5;c.stroke();c.strokeStyle='#f6d7a2';c.lineWidth=2.1;c.stroke();
        pathLine(c,Math.cos(a)*(r-8),Math.sin(a)*(r-8),Math.cos(a)*(r-3),Math.sin(a)*(r-3),'rgba(255,215,159,.65)',1.2);}
      const intensity=this.settings.effectsIntensity;
      if(intensity>0){
        this.glow(c,0,-8,r*.8,r*.52,'ice',.18*intensity);
        for(let i=0;i<7;i++){
          const f=(clock*1.5+i/7)%1,x=Math.sin(i*2.39)*r*.43,y=-f*(58+i%3*8),fade=Math.sin(f*PI)*intensity;
          this.glow(c,x+Math.sin(clock*2+i)*5,y,10+f*24,14+f*18,'ice',fade*.25);
          c.beginPath();c.moveTo(x*.7,3);c.bezierCurveTo(x-7,-13,x+10,y+12,x+Math.sin(clock*1.8+i)*8,y);
          c.strokeStyle='rgba(205,232,224,'+(fade*.18)+')';c.lineWidth=3+f*8;c.stroke();
          c.strokeStyle='rgba(239,245,221,'+(fade*.17)+')';c.lineWidth=1.1+f*2;c.stroke();
        }
      }c.restore();
    }
    drawCableAndWeight(c,p,t){
      // Preserve exact contact points, round the visual rope bends between them.
      if(!p)return;super.drawCableAndWeight(c,p,t);
      const speed=Math.hypot(p.headVX||0,p.headVY||0),amount=clamp((speed-650)/1600,0,.7)*this.settings.effectsIntensity;
      if(amount>0&&!this.reducedMotion){this.glow(c,p.headX-6,p.headY-9,28,22,'gold',amount*.25);}
    }
    drawWeightTrail(c,p,t){
      super.drawWeightTrail(c,p,t);if(this.reducedMotion||this.settings.effectsIntensity<=0)return;
      const trail=this.weightTrail,speed=Math.hypot(p.headVX||0,p.headVY||0);if(speed<900||trail.length<3)return;
      c.save();c.globalCompositeOperation='screen';
      for(let i=1;i<trail.length;i++){const a=trail[i-1],b=trail[i],age=clamp(1-(t-b.t)/.115,0,1);pathLine(c,a.x,a.y-4,b.x,b.y-4,'rgba(255,225,164,'+(age*.22*this.settings.effectsIntensity)+')',1.1);}
      c.restore();
    }
    fragmentFor(key,index){
      const cacheKey=key+':'+index;if(this.fragments.has(cacheKey))return this.fragments.get(cacheKey);
      const a=this.assets.get(key);if(!a?.ready)return null;
      const crop=a.spec.crop||{x:0,y:0,w:a.image.naturalWidth,h:a.image.naturalHeight},r=random(index*927+Array.from(key).reduce((n,ch)=>n+ch.charCodeAt(0)*31,0)),tile=document.createElement('canvas');tile.width=tile.height=96;
      const c=tile.getContext('2d'),cx=.27+r()*.42,cy=.27+r()*.40,span=.16+r()*.09;
      c.beginPath();c.moveTo(5,27);c.lineTo(43+r()*18,5);c.lineTo(91,25+r()*15);c.lineTo(78,75);c.lineTo(31,90);c.lineTo(12,58);c.closePath();c.clip();
      c.drawImage(a.image,crop.x+(cx-span/2)*crop.w,crop.y+(cy-span/2)*crop.h,span*crop.w,span*crop.h,0,0,96,96);
      c.globalCompositeOperation='source-atop';c.fillStyle='rgba(15,32,35,.17)';c.fillRect(0,0,96,96);this.fragments.set(cacheKey,tile);return tile;
    }
    drawRubble(c,o){
      const key='prop-'+o.kind;if(!this.assets.get(key)?.ready)return super.drawRubble(c,o);
      const r=random(Math.round(o.x*17+o.y*91)),radius=o.r||30;
      c.save();c.globalAlpha=.2;oval(c,o.x+3,o.y+5,radius*1.15,radius*.55,'#020b11');
      for(let i=0;i<6;i++){const a=r()*TAU,d=r()*radius*.9,size=radius*(.22+r()*.15),tile=this.fragmentFor(key,i%6);c.save();c.translate(o.x+Math.cos(a)*d,o.y+Math.sin(a)*d*.65);c.rotate(a);c.scale(1,.56);c.globalAlpha=.77;c.drawImage(tile,-size,-size,size*2,size*2);c.restore();}
      c.restore();
    }
    onEvent(e,s){
      if(!this.fx)return;
      if(e.type==='room'){this.fx.length=this.debris.length=this.scars.length=this.notes.length=this.footprints.length=0;this.footContact=null;return;}
      const impacts=['hit','break','boss-hit','boss-part','boss-break','reflect','boss-block','enemy-block'];
      if(!impacts.includes(e.type))return;const t=s.time||0,x=e.x??s.player.headX,y=e.y??s.player.headY,power=clamp(e.power||.5,.2,1),big=e.type==='boss-break';
      const material=e.kind==='glass'?'glass':e.kind==='crate'?'wood':e.type==='reflect'?'pearl':'metal',color=material==='glass'?'jade':material==='pearl'?'ice':'gold';
      this.fx.push({x,y,t,life:big?.8:.22,radius:big?290:75+power*75,color,power:big?1:.55,contactX:s.player.headX,contactY:s.player.headY,glint:!big});if(this.fx.length>24)this.fx.shift();
      if(e.type==='break'||e.type==='boss-part'||big){this.scars.push({x,y,r:big?65:20+power*18,kind:material});if(this.scars.length>70)this.scars.shift();}
      if(e.damage)this.notes.push({x,y:y-30,t,value:String(e.damage),big:e.type==='boss-hit'});
      if(this.reducedMotion||this.settings.effectsIntensity<=0)return;
      const r=random(Math.round(x*171+y*19+t*1000)),breaking=e.type==='break'||e.type==='boss-part'||big,count=Math.round((big?26:breaking?18:9)*this.settings.effectsIntensity),assetKey=big||e.type==='boss-part'?e.kind==='carousel'&&e.type==='boss-part'?'carousel-joint':e.kind:e.kind==='drone'?'enemy-'+(e.archetype||'rusher'):'prop-'+e.kind;
      for(let i=0;i<count;i++){
        const fragment=breaking&&i<(big?8:5)?this.fragmentFor(assetKey,i%6):null,a=r()*TAU,v=(big?100:50)+r()*(big?310:210),size=fragment?(big?10+r()*12:4+r()*5):material==='glass'?2+r()*4:material==='wood'?2+r()*4:1+r()*2;
        this.debris.push({x,y,z:4+r()*14,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:80+r()*200,life:fragment?.9+r()*.65:.45+r()*.55,age:0,size,angle:r()*TAU,spin:(r()-.5)*12,kind:material,fragment,bounce:0,color:material==='glass'?(i%2?'#68b7a1':'#b2dfd2'):material==='wood'?(i%2?'#b88c60':'#735441'):(i%3?'#d6a368':'#f7d7a0')});
      }if(this.debris.length>320)this.debris.splice(0,this.debris.length-320);
    }
    advanceFX(dt){
      for(const p of this.debris){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vz-=740*dt;p.vx*=Math.exp(-dt*.8);p.vy*=Math.exp(-dt*.8);p.angle+=p.spin*dt;if(p.z<0){p.z=0;p.vz=Math.abs(p.vz)*.28;p.vx*=.65;p.vy*=.65;p.bounce++;}}
      this.debris=this.debris.filter(p=>p.age<p.life);this.fx=this.fx.filter(p=>this.fxNow-p.t<p.life);this.notes=this.notes.filter(p=>this.fxNow-p.t<.7);
    }
    drawScars(c){
      c.save();for(const s of this.scars){c.globalAlpha=.12;oval(c,s.x,s.y,s.r,s.r*.5,'#020a10');c.globalAlpha=.25;const r=random(Math.round(s.x+s.y*73));for(let i=0;i<6;i++){const a=r()*TAU,l=5+r()*s.r;pathLine(c,s.x+Math.cos(a)*4,s.y+Math.sin(a)*3,s.x+Math.cos(a)*l,s.y+Math.sin(a)*l*.5,s.kind==='glass'?'#517c70':'#777060',.8);}}c.restore();
    }
    drawEffects(c,s){
      c.save();c.lineCap='round';
      for(const ring of s.rings||[]){const f=1-clamp(ring.life/(ring.maxLife||.3),0,1);c.globalAlpha=(1-f)*.36;c.strokeStyle=ring.color||'#dcc18a';c.lineWidth=1.3+(1-f)*2;c.beginPath();c.arc(ring.x,ring.y,Number.isFinite(ring.r)?ring.r:mix(8,ring.maxR||70,f),0,TAU);c.stroke();}
      // Legacy simulation bursts become fine directional sparks. Material fragments below carry mass.
      for(const p of this.reducedMotion||this.settings.effectsIntensity<=0?[]:s.particles||[]){const alpha=clamp(p.life/(p.maxLife||.5),0,1),speed=Math.hypot(p.vx||0,p.vy||0),length=Math.min(13,2+speed*.035);c.globalAlpha=alpha*.63*this.settings.effectsIntensity;
        const a=speed>1?Math.atan2(p.vy,p.vx):p.angle||0;pathLine(c,p.x,p.y,p.x-Math.cos(a)*length,p.y-Math.sin(a)*length,p.color||'#e8c78c',Math.max(.65,(p.size||3)*.22));
        if(alpha>.72){c.globalAlpha=(alpha-.72)*1.2;oval(c,p.x,p.y,1.1,.8,'#fff0d0');}
      }
      for(const p of this.debris){
        const alpha=clamp((p.life-p.age)/.25,0,1),z=p.z,size=p.size;c.globalAlpha=alpha*.22;oval(c,p.x+5,p.y+5,size*1.2,size*.5,'#010911');c.globalAlpha=alpha;c.save();c.translate(p.x,p.y-z);c.rotate(p.angle);
        if(p.fragment)c.drawImage(p.fragment,-size,-size,size*2,size*2);
        else if(p.kind==='wood'){
          c.beginPath();c.moveTo(-size*1.7,-size*.25);c.lineTo(size*1.9,-size*.10);c.lineTo(size*1.45,size*.27);c.lineTo(-size*1.4,size*.35);c.closePath();c.fillStyle=p.color;c.fill();pathLine(c,-size*1.2,0,size*1.4,.3,'#d0b183',.6);pathLine(c,-size,-size*.14,size,-size*.05,'#4b3828',.6);
        }else if(p.kind==='glass'){
          c.globalAlpha=alpha*.67;c.beginPath();c.moveTo(-size,-size*.15);c.lineTo(size*.12,-size*.9);c.lineTo(size*.9,-size*.4);c.lineTo(size*.58,size*.78);c.lineTo(-size*.34,size*.47);c.closePath();c.fillStyle=p.color;c.fill();c.globalAlpha=alpha*.88;pathLine(c,-size,-size*.15,size*.12,-size*.9,'#cce9db',.7);pathLine(c,size*.12,-size*.9,size*.58,size*.78,'rgba(213,241,231,.40)',.65);
        }else if(p.kind==='pearl'){oval(c,0,0,size,size*.6,'#c9e9e2');oval(c,-size*.25,-size*.2,size*.28,size*.15,'#fff5d8');}
        else{
          c.beginPath();c.moveTo(-size*1.15,-size*.5);c.lineTo(size*.85,-size*.3);c.lineTo(size,size*.28);c.lineTo(-size*.75,size*.65);c.closePath();c.fillStyle='#6d7060';c.fill();pathLine(c,-size*1.15,-size*.5,size*.85,-size*.3,p.color,1);pathLine(c,-size*.75,size*.65,size,size*.28,'#c7ac74',.65);
        }c.restore();
      }
      for(const f of this.fx){const age=Math.max(0,s.time-f.t);if(!f.glint||age>.13||!this.settings.effectsIntensity)continue;const k=1-age/.13,len=5+k*10;c.globalAlpha=k*.8;pathLine(c,f.contactX-len,f.contactY-5,f.contactX+len,f.contactY-5,'#fff0bd',1);pathLine(c,f.contactX,f.contactY-5-len*.55,f.contactX,f.contactY-5+len*.55,'#fff5d8',.8);}
      for(const n of this.notes){const age=s.time-n.t;c.globalAlpha=clamp((.7-age)/.25,0,1);c.font=(n.big?'bold 17px':'bold 13px')+' Georgia';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#09161b';c.strokeText(n.value,n.x,n.y-age*32);c.fillStyle=n.big?'#ffe6ac':'#ead4aa';c.fillText(n.value,n.x,n.y-age*32);}
      c.restore();
    }
    drawScreenAtmosphere(c,t,scene){
      super.drawScreenAtmosphere(c,t,scene);
      const intensity=this.settings.effectsIntensity;if(!intensity||this.reducedMotion)return;
      // Airborne dust catches oblique moonlight, with a clear center for combat.
      c.save();c.globalCompositeOperation='screen';c.globalAlpha=.028*intensity;
      const g=grad(c,0,0,this.width*.45,this.height,'#a8cbd8','rgba(100,151,171,0)');
      c.fillStyle=g;c.beginPath();c.moveTo(this.width*.1,0);c.lineTo(this.width*.18,0);c.lineTo(this.width*.52,this.height);c.lineTo(this.width*.35,this.height);c.closePath();c.fill();c.restore();
    }
  }
  window.WreckRenderer=PCRenderer;
})();
