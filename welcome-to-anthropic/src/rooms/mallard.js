// One of the few living things on this street. The bill, neck, eyes, wings,
// hocks and webbed feet move separately. Local +Z is the front of the bird.
import * as T from 'three';

const PI = Math.PI, TAU = PI * 2, { sin, cos, abs } = Math;
const V = (x,y,z) => new T.Vector3(x,y,z);
const black = 0x13141f, pearl = 0xfff6df, leg = 0xe65a14;
const colours = new Map();
function dye(c) {
  if (typeof c !== 'number') return c;
  if (!colours.has(c)) colours.set(c,new T.Color(c));
  return colours.get(c);
}
function tint(c,k) { return dye(c).clone().multiplyScalar(k); }

// Each joint gets one draw, including the smaller feathers and details.
export class Skin {
  p = []; i = []; c = []; u = [];
  pt(x,y,z,col,feel) {
    const { r,g,b } = dye(col);
    this.p.push(x,y,z); this.c.push(r,g,b); this.u.push(feel,0);
  }
  grid(n,m,closed,add) {
    const base = this.p.length / 3, stride = n + !closed;
    for (let j=0; j<=m; j++) for (let i=0; i<stride; i++) {
      add(i/n,j/m);
      if (!j || i===n) continue;
      const a = base + (j-1)*stride+i, b = a+1-(i+1===stride ? stride : 0);
      this.i.push(a,b,a+stride,b,b+stride,a+stride);
    }
  }
  // Cross sections [distance along axis, centre, half width, half depth, lateral offset].
  loft(profile,col,{ up=false, feel=0, n=28, k=3, shape }={}) {
    const rows = profile.length-1;
    this.grid(n,k*rows,true,(u,v) => {
      const i = Math.min(rows-1,Math.floor(v*rows+1e-6)), t=v*rows-i;
      const get = j => {
        const a=profile[Math.max(0,i-1)][j]||0, b=profile[i][j]||0,
              c=profile[i+1][j]||0, d=profile[Math.min(rows,i+2)][j]||0;
        return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
      };
      const z=get(0), s=sin(u*TAU), x=get(4)+Math.max(.00001,get(2))*cos(u*TAU);
      const y=get(1)+Math.max(.00001,get(3))*s*(up?-1:1);
      const p = up ? [x,z,y] : [x,y,z];
      if (shape) shape(p,u,v);
      this.pt(...p,typeof col==='function' ? col(...p,u,v) : col,feel);
    });
  }
  oval(x,y,z,w,h,d,c,feel=0,n=16) {
    this.grid(n,Math.ceil(n*.65),true,(u,v)=>{
      const a=u*TAU, b=PI*(v-.5), r=Math.max(.0001,cos(b));
      this.pt(x+w*r*cos(a),y+h*r*sin(a),z+d*sin(b),c,feel);
    });
  }
  rod(path,r,c,feel=0,n=8) {
    const pts=path.map(p=>V(...p)), tube=new T.TubeGeometry(new T.CatmullRomCurve3(pts),path.length*2,r,n,false);
    this.take(tube,c,feel);
  }
  take(g,col,feel=0) {
    const at=this.p.length/3, pos=g.attributes.position;
    for(let i=0;i<pos.count;i++) this.pt(pos.getX(i),pos.getY(i),pos.getZ(i),col,feel);
    if (g.index) for(const i of g.index.array) this.i.push(at+i);
    else for(let i=0;i<pos.count;i++) this.i.push(at+i);
    g.dispose();
  }
  mesh(m,parent,x=0,y=0,z=0) {
    const g=new T.BufferGeometry();
    for(const [name,data,width] of [['position',this.p,3],['uv',this.u,2],['color',this.c,3]])
      g.setAttribute(name,new T.Float32BufferAttribute(data,width));
    g.setIndex(this.i); g.computeVertexNormals();
    const o=new T.Mesh(g,m); parent.add(o); o.position.set(x,y,z); return o;
  }
}

function torso() {
  const b = new Skin();
  b.loft([[-.30,.281,0,0],[-.256,.255,.056,.038],[-.211,.233,.077,.062],[-.14,.217,.105,.088],
    [-.038,.217,.122,.105],[.063,.218,.118,.107],[.137,.23,.097,.105],[.19,.245,.069,.09],
    [.214,.245,.05,.068],[.23,.236,.022,.04],[.233,.235,0,0]],(x,y,z)=>{
      if (z<-.168+(y-.21)*.6) return y>.21 && y<.236 ? pearl : 0x151623;
      const breast=(z+(y-.205)*.72);
      if(breast>.12) return tint(0x79301b,1.06+(y-.23)*1.1-(z-.145)*1.5);
      const col = breast>.085 ? 0xb38068 : y>.28 ? 0x655d54 : 0xddd7c9;
      return tint(col,.88+.17*sin(440*z+sin(y*76)*.8)*sin(y*113));
    },{k:5,feel:1,n:36});
  // The tail is white underneath, with two curled black central feathers.
  for(let j=-4;j<=4;j++) {
    const x=j*.014,r=.334-abs(j)*.014;
    b.loft([[-r,.284,.001,.001,x],[-r+.016,.278,.016,.004,x],[-.226,.246,.018,.009,x*.7],[-.174,.242,.005,.003,x*.6]],abs(j)>1?pearl:0x393934,{n:10,k:2});
  }
  for(const s of [-1,1]) {
    const x=.013*s;
    b.rod([[x,.284,-.23],[x,.289,-.282],[x,.313,-.305],[x,.332,-.295],[x,.329,-.277],[x,.321,-.274]],.006,black);
    b.oval(s*.046,.139,-.022,.033,.047,.034,0xa39d8d,1);
  }
  return b;
}

function folded(s) {
  const b=new Skin();
  // Fan of pointed primaries, overlapping the back as they turn in toward the tail.
  for(let j=0;j<6;j++) {
    const x=.081-j*.009,z=-.243-.011*j,h=.23+.0125*j;
    b.loft([[z,.278+.003*j,.001,.001,s*(x-.022)],[z+.035,.272+.004*j,.007,.010,s*x],
      [-.11,h+.012,.011,.014,s*(x+.019)],[-.012,h,.013,.016,s*(x+.027)],[.038,h,.002,.002,s*(x+.03)]],
      (x,y,z,u,v)=>v<.16?0x27212a:j<2?0x3f3837:0x544f49,{k:2,n:10});
  }
  // Each feather follows the curvature of the folded wing. The long secondaries
  // carry a single iridescent band. The shorter coverts overlap like scales.
  function feather(z0,z1,a0,w,depth,c,edge,kind=1,j=0) {
    b.grid(8,kind===2?24:10,false,(u,v)=>{
      const across=2*(s===1?u:1-u)-1;
      const a=a0+across*w*(.67+.33*sin(PI*v));
      const z=z0+(z1-z0)*v+across*across*.019*(1-v)**3;
      const tail=Math.max(0,Math.min(1,-z/.285)), shoulder=Math.max(0,z/.146);
      const r=Math.sqrt(Math.max(.01,1-tail*tail*.94-shoulder*shoulder));
      const h=depth+.004*(1-across*across)+.001*(1-v)+.002*sin(PI*v);
      const x=s*(.126*r+h)*cos(a);
      const y=.216+.073*tail**1.7+(.104*r+h)*sin(a);
      let colour=c;
      if(kind===2) {
        const t=v+.035*across;
        colour=t<.07||t>.60?pearl:t<.14||t>.51?black:0x233a8a;
      } else if(v===0||abs(across)>.96) colour=edge;
      const k=(.96-.25*v+.085*across)*(1+.075*sin(j*23));
      b.pt(x,y,z,tint(colour,k),kind);
    });
  }
  for(let j=0;j<11;j++) {
    const a=j/10;
    feather(-.216+.043*a+.022*(1-a)**3,-.066+.02*a,.032+.094*j,.064,.004,0,0,2,j);
  }
  for(let row=0;row<4;row++) {
    for(let j=0;j<10;j++) {
      const a=-.14+j*.147+.073*(row%2), y=a-.44;
      const z=-.121+.042*row+.051*y*y+.006*sin(15*j+4*row);
      const c=j<1?0xc1bba9:row===0?0x645f5c:row<2?0x72695c:0x918578;
      feather(z,.091-.126*y*y+.008*row,a,.094,.005+row*.00175,c,0xbaab93,1,17*row+j);
    }
  }
  return b;
}

function neck() {
  const b = new Skin();
  b.loft([[-.018,.105,.071,.079],[.026,.12,.071,.081],[.066,.126,.062,.064],[.102,.131,.049,.049],
    [.162,.14,.046,.046],[.205,.155,.056,.052],[.22,.16,.041,.047]],
    (x,y,z)=>y<.083+z*.08?0x712e19:y<.097+z*.08 && z>.088 ? pearl : 0x05544a,
    {up:true,feel:3,k:6});
  return b;
}

function head() {
  const b=new Skin();
  b.loft([[-.08,-.013,0,0],[-.071,-.005,.031,.04],[-.051,.001,.054,.065],[-.017,.002,.069,.077],
    [.021,0,.066,.073],[.051,0,.054,.058],[.072,-.005,.034,.036],[.079,-.007,0,0]],
    (x,y,z)=>tint(0x045448,1.03-.66*Math.min(1,abs(.003-y)/.073)**1.75),{feel:3,n:32,k:4});
  // The top half of a mallard bill rises up between the eyes and broadens at the end.
  b.loft([[.036,-.009,.030,.031],[.061,-.010,.039,.026],[.083,-.018,.032,.017],
    [.125,-.032,.033,.009],[.155,-.038,.035,.007],[.174,-.04,.026,.005],[.181,-.04,0,0]],
    (x,y,z)=>z>.172&&abs(x)<.013?0x302728:0xf8b528,{feel:4});
  for(const s of [-1,1]) {
    b.oval(.018*s,-.003,.08,.004,.0028,.009,0x623112);
    b.oval(.059*s,.011,.029,.009,.015,.016,0x06332e);
  }
  return b;
}

function chin() {
  const b = new Skin();
  b.loft([[0,0,.019,.005],[.02,-.003,.034,.01],[.069,-.011,.031,.008],
    [.098,-.013,.032,.006],[.115,-.012,.02,.004],[.12,-.012,0,0]],
    (x,y,z)=>y>-.001-z*.093 ? 0x3f1818:0xd67b18,{feel:4,k:2});
  return b;
}
function eye(s) {
  const b=new Skin();
  b.oval(0,0,0,.009,.0108,.011,0x411e10,5);
  b.oval(s*.003,.0001,.0013,.007,.009,.0093,0x090609,5);
  b.oval(s*.009,.0043,.004,.0016,.0017,.0017,pearl,6,10);
  return b;
}
function foot() {
  const b=new Skin();
  b.oval(0,.011,0,.016,.01,.024,0xc85314);
  b.rod([[0,.013,0],[0,.007,-.017],[0,.003,-.033]],.004,leg);
  for (const s of [-1,1]) {
    // Thin curved webs with a shallow scallop between adjacent toes.
    b.grid(7,6,false,(u,v)=>{
      const a=s*(s>0?u:1-u),m=abs(a),r=v*(.011*(1-m)+.006*m+.079-.019*sin(PI*m));
      b.pt(.56*r*a,.004+.009*(1-v)+.002*sin(m*PI),r*(1-.17*m),0xf67414,0);
    });
  }
  for (const s of [-1,0,1]) {
    const x=s*.048,z=s ? .07 : .09;
    b.rod([[0,.013,0],[x*.46,.01,z*.47],[x,.005,z]],.005,leg);
    b.rod([[x,.005,z],[x*1.05,.005,z+.003],[x*1.072,.003,z+.007]],.002,0x7b431c);
  }
  return b;
}

function badge() {
  const s=new T.Shape(),b=new Skin();
  for(let i=0;i<10;i++) {
    const t=PI*.5+i*PI/5,r=i%2 ? .024 : .048;
    s[i?'lineTo':'moveTo'](cos(t)*r,sin(t)*r);
  }
  s.closePath();
  b.take(new T.ExtrudeGeometry(s,{depth:.001,bevelSegments:1,bevelSize:.001,bevelThickness:.001}),0xffc724,7);
  return b;
}

// Warm brown in the centre of the feathers, a cool sheen towards their edges.
// The close-up grain is in the joint's own coordinates and fades with distance.
const down = {
  VHEAD: 'out vec3 vFeather;',
  VLOCAL: 'vFeather=position;',
  FHEAD: 'in vec3 vFeather;',
  FSURF: `
    float kind=vUv.x, rim=1.-clamp(dot(N,V),0.,1.);
    rough=.78;
    if (kind>.5 && kind<3.5) {
      vec3 p=vFeather;
      float phase=p.z*480.+p.y*233.+19.*p.x+sin(p.y*136.+p.x*114.)*2.5;
      float hatch=sin(phase)*sin(p.x*273.+p.y*114.+p.z*48.);
      alb*=1.+.103*hatch*(1.-smoothstep(.75,3.,fwidth(phase)));
      if (kind>1.5) {
        float gloss=smoothstep(.045,.165,alb.g+alb.b)*(1.-smoothstep(.52,1.15,alb.r));
        alb=mix(alb,alb*vec3(.85,.81,1.69),gloss*rim);
        if (kind>2.5) alb.g+=.045*(1.-rim)*gloss;
        rough-=.25*gloss;
      }
    }
    if(kind>3.5) rough=.45;
    if(kind>4.5) rough=.19;
    if(kind>5.5) emit=vec3(.7);
    if(kind>6.5){ metal=.35; rough=.27; emit=vec3(.5,.23,.018); }
    ao=.70+.30*smoothstep(.01,.18,vW.y);
  `,
  FIRR: 'irr+=vec3(.064,.075,.101)*(.88+.3*N.y);',
};
function link(mat,root,width) {
  const b=new Skin();
  b.loft([[0,0,width,width],[.3,0,width*.90,width*.90],[.8,0,width*.7,width*.7],[1,0,width,width]],leg,{up:true,n:10,k:1});
  const o=b.mesh(mat,root), y=V(0,1,0), d=V();
  return (a,z) => {
    o.position.copy(a); d.subVectors(z,a); o.scale.y=d.length();
    o.quaternion.setFromUnitVectors(y,d.normalize());
  };
}
export function print(room,parent,w,l,amount,x=0,y=.006,z=0) {
  const o=new T.Mesh(new T.PlaneGeometry(w,l), room.fxmat({
    transparent:true, depthWrite:false, uniforms:{ strength:{value:amount} },
    fs:`uniform float strength;
    void main() { CLIP vec2 p=vUv*2.-1.; float t=max(0.,1.-dot(p,p)); o=vec4(.009,.004,.008,strength*t*t); }`,
  }));
  o.rotation.x=-PI/2; o.position.set(x,y,z); parent.add(o); return o;
}
function pair(root,mat,s,body,face,room) {
  const wing=folded(s).mesh(mat,body);
  const sticker=badge().mesh(mat,wing,s*.140,.249,-.014);
  sticker.rotation.set(0,s*PI/2,.21*s);
  const pupil=eye(s).mesh(mat,face,.063*s,.012,.03);
  const web=foot().mesh(mat,root), contact=print(room,root,.175,.218,.91);
  const thigh=link(mat,root,.014), shin=link(mat,root,.011);
  const hip=V(),knee=V(),ankle=V(),joint=new Skin();
  joint.oval(0,0,0,.0125,.013,.012,leg,0,10);
  const hock=joint.mesh(mat,root);
  return (phase,stride,blink,rustle,starred) => {
    const k=(phase+(s===1 ? .5 : 0))%1;
    const lift=k<.5 ? 0 : sin(TAU*(k-.5));
    const z=k<.5 ? .5-2*k : -.5*cos((k-.5)*TAU);
    const raise=.047*lift*stride;
    web.position.set(s*(.045+.014*lift*stride),raise,-.026+z*stride*.15);
    web.rotation.set(.13*lift*stride,.16*s,0);
    contact.position.set(web.position.x,.006,web.position.z+.032);
    contact.material.uniforms.strength.value=.89-raise*14;
    ankle.copy(web.position); ankle.y+=.012;
    hip.set(body.position.x+s*.044,.132+body.position.y,-.019);
    knee.lerpVectors(ankle,hip,.5); knee.z-=.039*(1+lift*.5*stride);
    thigh(hip,knee); shin(knee,ankle); hock.position.copy(knee);
    pupil.scale.y=Math.max(.04,1-blink); pupil.position.x=s*(.063-.007*blink);
    sticker.visible=!!starred;
    wing.rotation.y=-s*rustle*.14; wing.position.x=rustle*s*.017;
  };
}

export function mallard(room) {
  const root = new T.Group(); room.scene.add(root);
  const m = room.mat({ vcol:true, two:true, code:down, spec:.32 });
  const body=torso().mesh(m,root), n=neck().mesh(m,body,0,.223,0);
  const face=head().mesh(m,n,0,.207,.153), jaw=chin().mesh(m,face,0,-.031,.055);
  const sides=[-1,1].map(s=>pair(root,m,s,body,face,room));
  print(room,root,.64,.96,.73,0,.005,-.016);
  return { root, face, pose(t,phase,stride,turn,tilt,quack,starred,stretch=0) {
    const rock=sin(TAU*phase)*stride, bounce=cos(TAU*phase*2)*stride;
    body.position.set(.019*rock,.005*stride-.004*bounce+.002*sin(t*3.6),0);
    body.rotation.set(-.032*bounce,.038*rock,.056*rock);
    const r=(t%6.7), blink=Math.max(0,1-abs(r-1.73)*14,1-abs(r-4.66)*13,1-abs(r-4.88)*14);
    const rustle=(r>5.25&&r<6.05 ? sin(PI*(r-5.25)/.80)**2*(.65+.35*sin(t*33)) : 0)+quack*.28;
    for(const side of sides) side(phase,stride,blink,rustle,starred);
    n.position.y=.223+.004*sin(t*3.4)+.006*quack;
    n.rotation.x=.043*bounce+.016*sin(t*2.1)+tilt*.25;
    face.rotation.order='YXZ';
    face.rotation.set(tilt-n.rotation.x*.77-.09*quack+.012*cos(t*2.8),turn,.09*sin(t*1.3)+.10*turn);
    face.position.z=.153+.009*bounce+.014*quack;
    face.position.y=.207+.014*stretch;
    jaw.rotation.x=quack*.25;
  } };
}
