'use strict';
const $=q=>document.querySelector(q);
const stage=$('dialog'),image=$('#shot'),scrub=$('#scrub'),go=$('#play'),fly=$('#locator');
const lines=[$('#fresh'),$('#travel')],speed=$('#speed');
const stampNames=['Crumbmarket','Orchard','Works','Shipyard','Cloister','Forest','Castle','Supper'];
const first=photos[0][0],last=photos.at(-1)[0];
const coords=[],lengths=[0];
track.forEach(([t,x,y],i)=>{
 coords.push([x,y].join(' '));
 if(i)lengths.push(lengths[i-1]+Math.hypot(x-track[i-1][1],y-track[i-1][2]));
});
const size=lengths.at(-1);
for(let p of document.querySelectorAll('.chart path'))p.setAttribute('d','M'+coords.join('L'));
const seconds=s=>Math.floor(Math.round(s)/60)+':'+String(Math.round(s)%60).padStart(2,'0');
const setPos=(b,x,y)=>{b.style.left=x/20+'%';b.style.top=y/18+'%'};
const selected=(b,on)=>{b.classList.toggle('current',on); if(on)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current')};
const linkButtons=[],markers=[];
parts.forEach(([name,stamp,[x,y],from,to,pivot],i)=>{
 const b=document.createElement('button');
 b.type='button';b.className='stop';
 b.innerHTML='<span class="mark" aria-hidden="true"></span><span>'+stampNames[i]+'</span>';
 b.setAttribute('aria-label',(i+1)+' · '+name);b.title=name+'   '+seconds(photos[from][0]);
 b.firstElementChild.style.backgroundPosition=stamp%6*20+'% '+Math.floor(stamp/6)*100/9+'%';
 b.firstElementChild.style.setProperty('--lean',[4,-5,3.5,-2.5,6,-6,2,-3][i]+'deg');
 b.onclick=()=>jump(from);
 $('.chapters').appendChild(b);linkButtons.push(b);
 const pin=document.createElement('button');
 pin.className='flag';pin.textContent=i+1;
 const label=(pivot===from?name:photos[pivot][5]);pin.dataset.label=label;
 pin.setAttribute('aria-label',label+' · '+seconds(photos[pivot][0]));
 pin.onclick=()=>jump(pivot);setPos(pin,x,y);$('#pins').appendChild(pin);markers.push(pin);
});
let frame=-1,chapter=-1,t=first,playing=false,timer=0,raf=0,mult=8;
function at(array,t){
 let i=0,j=array.length;
 while (i+1<j){const k=(i+j)>>1;if(array[k][0]<=t+.0001)i=k;else j=k}
 return i
}
function paint(tick){
 t=Math.min(last,Math.max(first,tick));let i=at(track,t),next=Math.min(i+1,track.length-1);
 const a=track[i],b=track[next],f=Math.min(1,Math.max(0,(t-a[0])/Math.max(.001,b[0]-a[0])));
 const pos=lengths[i]+(lengths[next]-lengths[i])*f;
 for(const path of lines)path.setAttribute('stroke-dasharray',pos+' '+(size+10));
 setPos(fly,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f);
 const xx=a[1]+(b[1]-a[1])*f,yy=a[2]+(b[2]-a[2])*f;
 let atPin=false;
 for(let j=0;j<parts.length;j++){
   const [gx,gy]=parts[j][2];
   const near=Math.hypot(xx-gx,yy-gy)<88;
   markers[j].classList.toggle('here',near);atPin=atPin||near;
 }
 fly.classList.toggle('hidden',atPin);
 const n=at(photos,t);
 if(n!==frame){
  frame=n;
  const [stamp,,,,k,title,src]=photos[frame];
  if(k!==chapter){
   chapter=k;markers.forEach((b,j)=>selected(b,j===k));linkButtons.forEach((b,j)=>selected(b,j===k));
   $('#place').textContent=(k+1).toString().padStart(2,'0')+'  /  '+parts[k][0];
   $('#mapPlace').textContent=parts[k][0];
  }
  $('#number').textContent=(n+1)+' / '+photos.length;
  $('#subject').textContent=title;
  image.alt=title+' · '+parts[k][0]+' · '+seconds(stamp);
  image.src=src;
  if(stage.open)large()
 }
 if(wanted&&+select.value===-1&&follow()!==want)sync();
 if($('#clock').textContent!==seconds(t))$('#clock').textContent=seconds(t);
 scrub.value=t;scrub.style.setProperty('--p',100*(t-first)/(last-first)+'%');scrub.setAttribute('aria-valuetext',seconds(t)+' · '+photos[frame][5]);
}
function pause(){
 playing=false;cancelAnimationFrame(raf);go.setAttribute('aria-pressed','false');
 go.setAttribute('aria-label','Play route');go.title='Play route (Space)'
}
function jump(n){pause();n=(n+photos.length)%photos.length;paint(photos[n][0])}
function more(time){
 if(!playing)return;
 const dt=Math.min(.18,Math.max(0,(time-timer)/1000));timer=time;
 if(image.complete)paint(t+mult*dt);
 if(t>=last)pause();else raf=requestAnimationFrame(more);
}
function toggle(){
 if(playing)return pause();
 if(t>=last)paint(first);playing=true;go.setAttribute('aria-pressed','true');
 go.setAttribute('aria-label','Pause route');go.title='Pause route (Space)';timer=performance.now();raf=requestAnimationFrame(more)
}
function large(){
 const big=$('dialog img');big.src=image.src;big.alt=image.alt;
 $('dialog span').textContent=seconds(photos[frame][0])+'    ·    '+photos[frame][5];
}
$('.photo').onclick=()=>{pause();stage.showModal();large()};
go.onclick=toggle;
$('#end').textContent=seconds(last);
scrub.min=first;scrub.max=last;
scrub.oninput=()=>{pause();paint(+scrub.value)};
scrub.onpointerdown=pause;
speed.onclick=()=>{mult=({1:4,4:8,8:16,16:32,32:1})[mult];speed.textContent=mult+'×'};
$('#prev').onclick=()=>jump(frame-1);$('#next').onclick=()=>jump(frame+1);
window.onkeydown=e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest('select,#gain'))return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault();jump(frame+(e.key==='ArrowRight'?1:-1));return;
 }
 if(stage.open)return;
 if(e.key==='Home'||e.key==='End'){e.preventDefault();jump(e.key==='Home'?0:-1);return}
 if(e.code==='Space'&&!e.target.closest('button,a')){e.preventDefault();toggle()}
};
stage.onclick=e=>{if(e.target===stage||e.target.tagName==='IMG')stage.close()};
document.onvisibilitychange=()=>{if(document.hidden)pause()};
const listen=$('#listen'),select=$('#record'),volume=$('#gain');
let context,master,current=null,arm=0,want=-1,wanted=false,after;
records.forEach(([title],i)=>{let option=new Option((i+1).toString().padStart(2,'0')+'   '+title,String(i));select.add(option)});
function follow(){
 if(chapter<0)return 0;
 if(chapter>0&&chapter<7&&frame>=parts[chapter][5]&&t<finishes[chapter-1])return 7+chapter;
 return chapter
}
function label(){
 const on=wanted;
 $('#listen span').textContent=on?'Music on':'Music off';listen.setAttribute('aria-pressed',String(on));
 listen.title=on?'Stop music':'Listen to the score';
 select.options[0].text=!on?'Follow map':'Map · '+records[follow()][0];
}
function retire(prev,time){
 if(!prev)return;
 const now=context.currentTime,level=prev.g.gain;
 if(level.cancelAndHoldAtTime)level.cancelAndHoldAtTime(now);
 else {const a=level.value;level.cancelScheduledValues(now);level.setValueAtTime(a,now)}
 level.linearRampToValueAtTime(0,now+time);
 prev.s.stop(now+time+.045);
}
async function spin(i,token){
 try{
  if(!wanted||token!==arm||i===current?.i)return;
  const response=await fetch(records[i][2]);
  if (!response.ok) throw Error('Could not load this record');
  if(!wanted||token!==arm)return;
  const buf=await context.decodeAudioData(await response.arrayBuffer());
  if(!wanted||token!==arm)return;
  const s=context.createBufferSource(),g=context.createGain();
  const now=context.currentTime;
  s.loop=true;s.buffer=buf;s.connect(g);g.connect(master);
  g.gain.value=0;g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(records[i][1],now+(current?1.2:.41));
  s.onended=()=>{s.disconnect();g.disconnect()};
  s.start();retire(current,1.1);current={i,s,g}
 }catch(err){if(token!==arm)return;mute();$('#listen span').textContent='Try again';listen.title=err.message}
}
function sync(){
 const auto=follow(),i=select.value==='-1'?auto:Number(select.value);
 label();
 if(!wanted||i===want)return;
 const token=++arm;
 clearTimeout(after);want=i;
 if(!current)spin(i,token);else after=setTimeout(()=>spin(i,token),160)
}
function mute(){
 wanted=false;want=-1;++arm;clearTimeout(after);retire(current,.25);current=null;label();
}
async function start(){
 if(!context){context=new AudioContext({latencyHint:'playback'});master=context.createGain();master.connect(context.destination);master.gain.value=volume.value/100}
 wanted=true;label();await context.resume();sync()
}
volume.oninput=()=>{if(master)master.gain.setTargetAtTime(+volume.value/100,context.currentTime,.04)};
listen.onclick=()=>wanted?mute():start();
select.onchange=()=>{if(wanted)sync();else if(select.value!=='-1')start()};
window.addEventListener('pagehide',mute);

paint(first);
