// GPU-rendered, pearlescent gel surface; CPU physics remains identical in fallback.
import {FEELS} from './physics.js';
const VS=`attribute vec2 a_position;void main(){gl_Position=vec4(a_position,0.,1.);}`;
const FS=`precision highp float;
uniform vec2 u_resolution;
uniform vec2 u_virtual;
uniform vec2 u_nodes[64];
uniform int u_count;
uniform float u_radius;
uniform float u_time;
uniform float u_palette;
uniform float u_contrast;
uniform vec4 u_obstacles[24];
uniform vec3 u_ends[24];
uniform int u_obstacleCount;
uniform vec2 u_center;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
 vec2 uv=vec2(gl_FragCoord.x/u_resolution.x,1.-gl_FragCoord.y/u_resolution.y)*u_virtual;
 float field=0.;vec2 gradient=vec2(0.);vec2 broadGradient=vec2(0.);vec2 material=vec2(0.);float total=0.;
 for(int i=0;i<64;i++){
  if(i>=u_count)break;
  vec2 d=uv-u_nodes[i];float d2=dot(d,d);float s=max(0.,1.-d2/(u_radius*u_radius));
  float v=s*s*s;field+=v;gradient+=-6.*s*s*d/(u_radius*u_radius);
  float broad=exp(-d2/(u_radius*u_radius*4.));broadGradient+=-2.*d*broad/(u_radius*u_radius*4.);
  material+=vec2(float(i)*.91,sin(float(i)*1.9)*4.)*v;total+=v;
 }
 float edge=smoothstep(.47,.58,field);if(edge<.005)discard;
 for(int i=0;i<24;i++){
  if(i>=u_obstacleCount)break;
  vec4 o=u_obstacles[i];vec3 b=u_ends[i];vec2 pa=uv-o.xy,ba=b.xy-o.xy;
  float h=clamp(dot(pa,ba)/max(dot(ba,ba),.001),0.,1.);
  float sd=length(pa-ba*h)-o.z;
  edge*=smoothstep(.3,2.,sd);
 }
 if(edge<.005)discard;
 vec2 m=material/max(total,.001);
 float thick=smoothstep(.49,2.1,field);
 vec3 n=normalize(vec3(-gradient*1.6-broadGradient*2.8,.85));
 vec3 light=normalize(vec3(-.45,-.65,1.));
 float diffuse=max(dot(n,light),0.);
 float stripes=sin(m.x*.31+sin(m.y*.57+u_time*.12)*2.5+uv.y*.021)*.5+.5;
 vec3 a=vec3(.27,.20,.69),b=vec3(.20,.59,.89),c=vec3(.67,.48,.90);
 if(u_palette>.5&&u_palette<1.5){a=vec3(.04,.30,.64);b=vec3(.18,.76,.92);c=vec3(.40,.48,.88);}
 if(u_palette>1.5){a=vec3(.40,.49,.64);b=vec3(.69,.85,.92);c=vec3(.89,.76,.90);}
 vec3 base=mix(a,b,stripes*.78);base=mix(base,c,(sin(m.x*.23-m.y*.17)*.5+.5)*.35);
 vec3 col=base*(.55+diffuse*.53);
 float rim=pow(1.-max(n.z,0.),2.3);
 col+=mix(vec3(.25,.40,.9),vec3(.67,.9,1.),diffuse)*rim*.7;
 vec3 h=normalize(light+vec3(0.,0.,1.));
 float spec=pow(max(dot(n,h),0.),42.);
 col+=vec3(.87,.97,1.)*spec*.84;
 float satin=pow(max(dot(n,normalize(vec3(.65,.15,1.))),0.),20.);
 col+=vec3(.35,.26,.6)*satin*.12;
 // Subtle material-attached flecks, not a screen-space sparkle overlay.
 vec2 cell=floor(m*vec2(6.,8.));float flake=step(.971,hash(cell));
 float spark=flake*pow(max(0.,sin(hash(cell+2.)*12.+u_time*.6)),12.)*.35;
 col+=vec3(.7,.9,1.)*spark*thick;
 float nearEdge=1.-smoothstep(.50,.76,field);
 col+=vec3(.48,.73,1.)*nearEdge*.26;
 col=mix(col,col*1.08+vec3(.08),u_contrast);
 gl_FragColor=vec4(col,edge);
}`;
export class FluidRenderer{
 constructor(canvas){
  this.canvas=canvas;this.gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
  if(!this.gl)throw new Error('WebGL unavailable');
  const gl=this.gl,compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;};
  this.program=gl.createProgram();gl.attachShader(this.program,compile(gl.VERTEX_SHADER,VS));gl.attachShader(this.program,compile(gl.FRAGMENT_SHADER,FS));gl.linkProgram(this.program);
  if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(this.program));
  gl.useProgram(this.program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
  const pos=gl.getAttribLocation(this.program,'a_position');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  this.u={};for(const key of ['resolution','virtual','nodes','count','radius','time','palette','contrast','obstacles','ends','obstacleCount','center'])this.u[key]=gl.getUniformLocation(this.program,'u_'+key);
  this.nodes=new Float32Array(128);this.obstacles=new Float32Array(96);this.ends=new Float32Array(72);
 }
 resize(w,h){this.canvas.width=w;this.canvas.height=h;this.gl.viewport(0,0,w,h);}
 draw(slime,obstacles,{width,height,cameraY,time,palette=0,highContrast=false}){
  const gl=this.gl,u=this.u,shift=height*.5-cameraY,b=slime.bounds,scaleX=this.canvas.width/width,scaleY=this.canvas.height/height;
  gl.disable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.SCISSOR_TEST);
  const x=Math.max(0,Math.floor((b.minX-24)*scaleX)),y=Math.max(0,Math.floor((height-b.maxY-shift-24)*scaleY));
  gl.scissor(x,y,Math.ceil((b.maxX-b.minX+48)*scaleX),Math.ceil((b.maxY-b.minY+48)*scaleY));
  slime.particles.forEach((p,i)=>{this.nodes[i*2]=p.x;this.nodes[i*2+1]=p.y+shift;});
  const obs=obstacles.filter(o=>{const cy=o.type==='circle'?o.y:(o.ay+o.by)*.5;return Math.abs(cy-slime.center.y)<240;}).slice(0,24);
  obs.forEach((o,i)=>{const circle=o.type==='circle';this.obstacles.set([circle?o.x:o.ax,(circle?o.y:o.ay)+shift,o.r,0],i*4);this.ends.set([circle?o.x:o.bx,(circle?o.y:o.by)+shift,0],i*3);});
  gl.useProgram(this.program);gl.uniform2f(u.resolution,this.canvas.width,this.canvas.height);gl.uniform2f(u.virtual,width,height);
  gl.uniform2fv(u.nodes,this.nodes);gl.uniform1i(u.count,slime.particles.length);gl.uniform1f(u.radius,FEELS[slime.feel].radius);
  gl.uniform1f(u.time,time);gl.uniform1f(u.palette,palette);gl.uniform1f(u.contrast,highContrast?1:0);gl.uniform2f(u.center,slime.center.x,slime.center.y+shift);
  gl.uniform4fv(u.obstacles,this.obstacles);gl.uniform3fv(u.ends,this.ends);gl.uniform1i(u.obstacleCount,obs.length);gl.drawArrays(gl.TRIANGLES,0,6);
 }
}

// A bounded, particle-splatted normal map keeps the same liquid look on browsers
// without WebGL. Work scales with the blob's small screen area, not the viewport.
export class SoftwareGel{
 constructor(){this.canvas=document.createElement('canvas');this.ctx=this.canvas.getContext('2d');this.w=0;this.h=0;}
 draw(ctx,slime,shift,palette=0,obstacles=[],time=0){
  const b=slime.bounds,pad=22,ww=b.maxX-b.minX+pad*2,hh=b.maxY-b.minY+pad*2;
  const q=Math.min(1.65,210/Math.max(ww,hh)),w=Math.ceil(ww*q),h=Math.ceil(hh*q),left=b.minX-pad,top=b.minY-pad;
  if(w!==this.w||h!==this.h){this.w=w;this.h=h;this.canvas.width=w;this.canvas.height=h;this.field=new Float32Array(w*h);this.mx=new Float32Array(w*h);this.my=new Float32Array(w*h);this.image=this.ctx.createImageData(w,h);}
  const field=this.field,mx=this.mx,my=this.my,pixels=this.image.data;field.fill(0);mx.fill(0);my.fill(0);pixels.fill(0);
  const radius=FEELS[slime.feel].radius*q,r2=radius*radius;
  for(const p of slime.particles){
   const cx=(p.x-left)*q,cy=(p.y-top)*q,x0=Math.max(0,Math.floor(cx-radius)),x1=Math.min(w-1,Math.ceil(cx+radius)),y0=Math.max(0,Math.floor(cy-radius)),y1=Math.min(h-1,Math.ceil(cy+radius));
   for(let y=y0;y<=y1;y++){const dy=y-cy;for(let x=x0;x<=x1;x++){const dx=x-cx,s=1-(dx*dx+dy*dy)/r2;if(s<=0)continue;const v=s*s*s,i=y*w+x;field[i]+=v;mx[i]+=p.rx*v;my[i]+=p.ry*v;}}
  }
  const colors=palette===1?[[32,89,173],[69,185,218],[122,131,219]]:palette===2?[[126,144,177],[203,226,230],[211,180,216]]:[[92,67,177],[65,143,214],[172,120,211]];
  const cx=slime.center.x,cy=slime.center.y,rx=Math.max(30,(b.maxX-b.minX)*.58),ry=Math.max(30,(b.maxY-b.minY)*.58);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x,d=field[i];if(d<.49)continue;
   const wx=left+x/q,wy=top+y/q,u=mx[i]/d,v=my[i]/d;
   let nx=(wx-cx)/rx*.72-(field[i+1]-field[i-1])*q*.35,ny=(wy-cy)/ry*.72-(field[i+w]-field[i-w])*q*.35,nz=.82;
   const n=1/Math.sqrt(nx*nx+ny*ny+nz*nz);nx*=n;ny*=n;nz*=n;
   const diffuse=Math.max(0,-nx*.37-ny*.50+nz*.78),stripe=(Math.sin(u*.071+v*.034+Math.sin(v*.09)*1.5)+1)*.5;
   const secondary=(Math.sin(v*.055-u*.035)+1)*.13;
   let spec=Math.max(0,-nx*.19-ny*.27+nz*.945);spec*=spec;spec*=spec;spec*=spec;spec*=spec;spec*=spec;spec*=spec;
   let wide=Math.max(0,-nx*.28-ny*.34+nz*.897);wide*=wide;wide*=wide;wide*=wide;
   const rim=(1-nz)*(1-nz),shine=spec*.95+wide*.1;
   const flake=(Math.sin(u*2.17+v*.19)*Math.sin(v*2.37-u*.15)>.992)?(.25+Math.sin(time*.6+i)*.18):0;
   const edge=1-Math.min(1,(d-.49)*3),l=.56+diffuse*.53;
   for(let k=0;k<3;k++){
    let col=colors[0][k]*(1-stripe*.67)+colors[1][k]*stripe*.67;col=col*(1-secondary)+colors[2][k]*secondary;
    col=col*l+[195,223,255][k]*shine+[62,118,211][k]*rim*.8+[80,114,180][k]*edge*.23+210*flake;
    pixels[i*4+k]=Math.min(255,Math.max(0,col));
   }
   pixels[i*4+3]=Math.min(255,(d-.49)*2550);
  }
  this.ctx.putImageData(this.image,0,0);ctx.save();ctx.translate(0,shift);
  const mask=new Path2D();mask.rect(left-10,top-10,ww+20,hh+20);
  for(const o of obstacles){
   if(o.type==='circle'){mask.moveTo(o.x+o.r+1,o.y);mask.arc(o.x,o.y,o.r+1,0,Math.PI*2);}
   else{const a=Math.atan2(o.by-o.ay,o.bx-o.ax),r=o.r+1;mask.moveTo(o.bx+Math.cos(a-Math.PI/2)*r,o.by+Math.sin(a-Math.PI/2)*r);mask.arc(o.bx,o.by,r,a-Math.PI/2,a+Math.PI/2);mask.arc(o.ax,o.ay,r,a+Math.PI/2,a+Math.PI*1.5);mask.closePath();}
  }
  ctx.clip(mask,'evenodd');ctx.imageSmoothingEnabled=true;ctx.drawImage(this.canvas,left,top,w/q,h/q);ctx.restore();
 }
}
