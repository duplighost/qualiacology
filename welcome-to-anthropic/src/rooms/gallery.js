// The room is a lantern. Everything else in the building can see the light.
// Intersect the refracted view ray with successive circular galleries. Distant
// figures are below the resolving power of the stippled glass.
export const GALLERY = `
uniform float uAudience, uKnock, uVeto;
float border(vec2 p, vec2 b, float r) {
  vec2 d=abs(p)-b+r;
  return length(max(d,vec2(0.)))+min(max(d.x,d.y),0.)-r;
}
float cover(float d,float blur){return 1.-smoothstep(-blur,blur,d);}
vec3 ringRay(vec3 dir,float r){
  float A=dot(dir.xz,dir.xz),B=dot(vW.xz,dir.xz);
  return vW+dir*((-B+sqrt(max(B*B-A*(dot(vW.xz,vW.xz)-r*r),0.)))/max(.00001,A));
}
vec3 audience(vec3 room,vec3 ray,vec2 refraction,vec4 grain,float turnAt,float shadow) {
  // The glass is never quite clear. The lower panes look out into the dark well.
  float sweep=clamp(uAudience*1.35-.19+.18*cos(turnAt-3.14159),0.,1.);
  vec3 d=normalize(ray+vec3(refraction.x*cos(turnAt),refraction.y,-refraction.x*sin(turnAt))*.021);
  vec3 night=mix(vec3(.003,.007,.014),vec3(.024,.064,.107),smoothstep(-.06,.7,d.y));
  vec3 farP=ringRay(d,42.);
  vec2 farG=vec2(atan(farP.x,farP.z)*40.1,farP.y*.79);
  vec2 win=fract(farG)-.5;
  float seed=hh(floor(farG));
  night+=mix(vec3(.14,.26,.36),vec3(.50,.27,.10),seed)*smoothstep(.43,.07,length(win))*seed;
  night+=vec3(.05,.106,.135)*smoothstep(.13,.0,abs(win.y+.41));
  vec3 outside=night;
  for (int k=0;k<3;++k) {
    float scale=k==0?.71:(k==1?1.08:1.51),r=k==0?19.6:(k==1?11.9:7.33);
    vec3 hit=ringRay(d,r);
    float az=atan(hit.x,hit.z),lanes=k==0?194.:(k==1?76.:33.);
    vec2 grid=vec2(az*lanes*.15915494+.22*float(k),hit.y/scale/1.22+.12*float(k));
    vec2 id=floor(grid);
    float rand=hh(id+float(k)*.821),nr=hh(id+35.14);
    vec2 a=vec2((fract(grid.x)-.5)*6.283185*r/lanes/scale,(fract(grid.y)-.627)*1.22);
    float foot=a.y;
    float rise=smoothstep(0.,.31,uAudience+.25-.24*float(k)-.18*nr-.14*(1.+cos(az))-.05*id.y);
    float blur=k==0?.080:(k==1?.050:.026);
    float ripple=smoothstep(0.,.12,uKnock-.07*abs(id.y)-.27*abs(sin(az*.5)))*(1.-smoothstep(.12,.7,uKnock-.07*abs(id.y)-.27*abs(sin(az*.5))));
    float rem=cover(-hit.y-.3,.4)*cover(hit.y-8.,1.);
    a.y-=(rand-.5)*.138+.019*sin(uTime*(1.2+rand)+id.x*3.)+.055*ripple;
    a.x+=(nr-.5)*.117+.033*sin(uTime*.65+nr*10.);
    a.y+=.68*(1.-rise);
    float tilt=(nr-.5)*.32+.045*sin(rand*7.+uTime*.7)-.10*ripple;
    a*=1.14-.21*rand;
    a=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*a;
    float width=k==2?.342:.294;
    float roundR=k==2?.158:.132;
    float head=border(a,vec2(width,.256),roundR);
    float coat=border((a-vec2(0.,-.54))*vec2(1.14,1.),vec2(.25,.30),.19);
    float ears=border(vec2(abs(a.x)-width,a.y),vec2(.029,.091),.025);
    float body=min(head,min(ears,coat));
    vec3 shell=mix(vec3(.02,.014,.015),vec3(.37,.098,.028),.15+rand*.78);
    shell*=.30+.50*smoothstep(-.26,.26,a.y)+.35*smoothstep(.02,-.29,a.x);
    shell+=vec3(.078,.18,.26)*smoothstep(.14,.31,a.y);
    // Round the corners away from the viewer. Perspective moves the face a little on its shell.
    float viewside=dot(uCam.xz,vec2(cos(az),-sin(az)))/r;
    vec2 nose=a-vec2(.116*viewside,.008-.038*clamp((uCam.y-hit.y)/r,-1.,1.));
    nose.x*=1.+.28*viewside*viewside;
    float screen=border(nose,vec2(width*.77,.19),roundR*.80);
    float wake=smoothstep(.26,1.,rise);
    vec3 face=mix(vec3(.34,.56,.76),vec3(.88,.68,.38),rand*.77);
    // Their eyes turn towards your real position, even with the train stopped.
    vec2 eye=nose;
    eye.x-=dot(uCam.xz,vec2(cos(az),-sin(az)))*.011;
    eye.y-=.014*clamp(uCam.y-hit.y,-3.,3.);
    float blink=pow(max(0.,sin(uTime*2.3+nr*91.)),52.);
    float height=.061*(1.-.91*max(uVeto,blink));
    float pupil=border(vec2(abs(eye.x)-.085,eye.y),vec2(.023+uVeto*.025,max(height,.012)),.016);
    float bright=(.19+.39*rand+.26*ripple)*wake*(.95-.36*length(nose));
    bright*=mix(.32,1.,smoothstep(-.05,.09,sin(id.y*2.57+id.x*1.47+nr*7.+uTime*.15)+.65));
    face*=bright*(1.-.98*cover(pupil,blur*.73));
    shell=mix(shell,face,cover(screen,blur*.96));
    vec2 crown=a-vec2(0.,.334);
    float spike=length(crown)-.066-.015*cos(atan(crown.y,crown.x)*12.);
    body=min(body,spike);
    shell=mix(shell,vec3(.63,.284,.054)*(.24+.40*rand),cover(spike,blur));
    float bib=cover(border(a-vec2(.0,-.432),vec2(.046,.057),.008),blur);
    shell=mix(shell,vec3(.30,.31,.29),bib*.72);
    // A lip on each gallery, with fingers curled over it. It stays put when they lean.
    float rail=abs(foot+.542)-.027;
    float hands=border(vec2(abs(a.x)-.19,foot+.519),vec2(.06,.048),.03);
    body=min(body,min(rail,hands));
    shell=mix(shell,mix(vec3(.011,.013,.024),vec3(.145,.115,.064),smoothstep(-.557,-.516,foot)),cover(rail,blur));
    shell=mix(shell,vec3(.35,.34,.292),cover(hands,blur));
    float depth=k==0?.14:(k==1?.42:.98);
    shell=mix(night,shell,depth);
    float fog=cover(body,blur)*rise*rem;
    outside=mix(outside,shell,fog);
  }
  float fres=pow(1.-abs(dot(normalize(vec3(vW.x,0.,vW.z)),-ray)),3.);
  vec3 inside=room*vec3(.17,.24,.36);
  vec3 wash=outside*(.87+.36*grain.w)*(1.-.79*shadow)+inside*(.16+.18*grain.w+.54*fres);
  return mix(room,wash,sweep);
}`;
