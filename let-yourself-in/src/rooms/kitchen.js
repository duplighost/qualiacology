// THE KITCHEN. Where you stand is when it is. Walk forwards and it blows up; walk back and it never happened.
import * as THREE from 'three';
import { Room } from '../room.js';
import { Pack, capture } from '../assets.js';
import { effect, surface, NOISE } from '../mats.js';
import { U } from '../gfx.js';
import { Figure } from '../figure.js';
import { G } from '../g.js';
import { clamp, ease, smooth, lerp } from '../player.js';
const V = (...a) => new THREE.Vector3(...a);

let vol = null;
export function noise3() {                          // one small block of tileable cloud, for fire and smoke and weather
  if (vol) return vol; const N = 64, d = new Uint8Array(N * N * N); const lat = (n, s) => { const a = new Float32Array(n * n * n); let q = s; for (let i = 0; i < a.length; i++) { q = (q * 16807) % 2147483647; a[i] = q / 2147483647; } return a; }; const L = [[4, 7], [8, 91], [16, 353], [32, 911]].map(([n, s]) => [n, lat(n, s)]); const f = (t) => t * t * (3 - 2 * t);
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { let s = 0, w = .53; for (const [n, a] of L) { const u = x / N * n, v = y / N * n, t = z / N * n, x0 = u | 0, y0 = v | 0, z0 = t | 0, fx = f(u - x0), fy = f(v - y0), fz = f(t - z0), x1 = (x0 + 1) % n, y1 = (y0 + 1) % n, z1 = (z0 + 1) % n; const g = (X, Y, Z) => a[X + n * (Y + n * Z)]; const e = (Z) => (g(x0, y0, Z) * (1 - fx) + g(x1, y0, Z) * fx) * (1 - fy) + (g(x0, y1, Z) * (1 - fx) + g(x1, y1, Z) * fx) * fy; s += (e(z0) * (1 - fz) + e(z1) * fz) * w; w *= .5; } d[i] = Math.min(255, s * 262); }
  vol = new THREE.Data3DTexture(d, N, N, N); vol.format = THREE.RedFormat; vol.type = THREE.UnsignedByteType; vol.minFilter = vol.magFilter = THREE.LinearFilter; vol.wrapS = vol.wrapT = vol.wrapR = THREE.RepeatWrapping; vol.unpackAlignment = 1; vol.needsUpdate = true; return vol;
}

export class Kitchen extends Room {
  constructor() { super('kitchen', 1); this.look = { exposure: 1.0, min: .4, max: 1.5, bloom: .09, sat: 1.05 }; this.T = -3; }
  // z of the walker -> seconds before (-) or after (+) the blast
  when(z) { const d = -z; if (d < .5) return -3.0; if (d < 2.9) return -3.0 + 3.0 * (d - .5) / 2.4; return Math.min(1.28, (d - 2.9) * .27); }
  async load() {
    const p = this.pack = await Pack.load('kitchen', this.light), E = this.E = p.head.extra, L = this.light.u; this.uT = { uT: { value: -3 }, uFireK: { value: 0 }, uStove: { value: V(...E.stove) }, uCup: { value: V(...p.head.marks.cup) }, uEye: { value: V() } }; L.uLw0.value.setScalar(1.15); L.uAmb.value = .26;
    const glow = 'irr += vec3(1.,.42,.12)*uFireK*.0;'; this.scene.add(p.mesh('static', { more: { key: 's', uniforms: this.uT, code: { FHEAD: 'uniform float uT, uFireK; uniform vec3 uStove;' + NOISE, FSURF: '{ float d=length(vW-uStove); float s=smoothstep(0.,.5,uT)*smoothstep(2.6,.4,d+fbm(vW*5.)*.9); alb*=1.-.80*s; rough=mix(rough,.95,s); }' } } }));
    const FLY = `in vec3 c, v, r, t; uniform float uT; uniform vec3 uCup, uEye; out float vAge; out float vOn;
      mat3 rotv(vec3 w, float a){ float l=length(w); if(l<1e-5) return mat3(1.); vec3 k=w/l; float s=sin(l*a), q=cos(l*a), o=1.-q; return mat3(q+k.x*k.x*o,k.y*k.x*o+k.z*s,k.z*k.x*o-k.y*s, k.x*k.y*o-k.z*s,q+k.y*k.y*o,k.z*k.y*o+k.x*s, k.x*k.z*o+k.y*s,k.y*k.z*o-k.x*s,q+k.z*k.z*o); }`;
    const MOVE = `{ vec3 C=c; float a; vAge=0.; vOn=1.; bool cup=t.x<-5.;
        if(cup){ // off the edge of the table on its own, before anything else
          float q=uT+1.35; vec3 d=vec3(0.); float th=0.; if(q>0.){ float sl=min(q,.55); d.x-=.16*smoothstep(0.,.55,sl); th=1.9*smoothstep(.35,.95,q); float f=max(0.,q-.52); float drop=min(4.9*f*f,uCup.y-.004); d.y-=drop; d.x-=.10*f*2.; float hit=.52+sqrt(uCup.y/4.9); float g=q-hit; if(g>0.){ float k=g; vec3 dv=vec3(v.x,0.,v.z)*.5*(1.-exp(-k*3.))/3.; float yy=max(0.,v.y*k-4.9*k*k); C+=dv; d.y+=yy; a=min(g,.5); p=rotv(r,a)*(p-c)+c; } else { p=rotv(vec3(0.,0.,1.),th)*(p-uCup)+uCup; } vAge=max(0.,q-.4); } p+=C-c+d; }
        else { a=max(0.,uT-t.x); vAge=a; if(t.y<0.) vOn=step(.0001,a); float D=1.1; float k=(1.-exp(-D*a))/D; vec3 d=v*k; d.y-=4.9*a*a*.92; mat3 R=rotv(r,a*1.15); n=R*n; vec3 q=R*(p-c); vec3 at=c+d; float fl=.012+.02*fract(t.y*9.); if(at.y<fl){ at.y=fl; } vec3 e=at-uEye; float l=length(e); at+=e/max(l,.01)*max(0.,.62-l)*step(.0001,a); p=at+q; } if(vOn<.5) p=vec3(0.,-50.,0.); }`;
    this.frag = p.mesh('frag', { more: { key: 'f', uniforms: this.uT, code: { VHEAD: FLY, VLOCAL: MOVE, FHEAD: 'in float vAge; in float vOn; uniform float uT, uFireK; uniform vec3 uStove;',
      FIRR: '{ vec3 dyn=textureLod(uEnv,N,5.).rgb*uEnvK*1.05+vec3(.95,1.,.86)*max(0.,-N.z)*.30*smoothstep(.05,.6,uT); irr=mix(irr,dyn,smoothstep(0.,.16,vAge)); }' } } }); this.frag.traverse((o) => { o.frustumCulled = false; }); this.scene.add(this.frag);
    this.gate('dining', p.head.portals.dining); this.gate('court', p.head.portals.court); this.doors.court.open = false; this.box(-E.X, E.Z, E.X, 0, [['s', -.48, .48], ['n', -.95, 1.05]]); this.plug = this.seg(-.95, E.Z, 1.05, E.Z); this.solids.push(...p.head.col); this.seg(-1.1, E.Z, -1.1, E.Z - .3); this.seg(1.2, E.Z, 1.2, E.Z - .3);
    // a sheet of the same wall just behind the pieces, so that no chink shows before there is anything to show
    { const q = this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.72), p.material('kwall', null, { key: 'sheet', noLights: true, code: { FIRR: 'irr=vec3(.118,.112,.100)*(uLw0.x/1.15)+vec3(.40,.19,.070)*uLw1.x*2.0;' } })); q.position.set(.05, 1.36, E.Z - .0042); const uv = q.geometry.attributes.uv, ps = q.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) + .05, ps.getY(i) + 1.36); this.scene.add(q); }
    this.fireball(); this.steam(); this.dropOf(); this.scene.updateMatrixWorld(true); this.fx.updateMatrixWorld(true);
  }
  async after() { this.uT.uT.value = -3; await capture(this, [0, 1.5, -3.6], [-this.E.X, 0, this.E.Z], [this.E.X, this.E.H, 0]); }
  surface(p) { return this.T > .1 && p.z < -3.3 ? 'rubble' : 'tile'; }

  fireball() {
    const S = V(...this.E.stove), n = noise3(); this.zt = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); this.zr = new THREE.WebGLRenderTarget(4, 4, { depthTexture: this.zt, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); G.gfx.r.initRenderTarget(this.zr);
    this.fu = { uT: this.uT.uT, uN: { value: n }, uC: { value: S }, uZ: { value: this.zt }, uZs: { value: new THREE.Vector4(0, 0, .05, 200) }, uFwd: { value: V(0, 0, -1) } }; const m = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.86, 7.2), effect(this.light, { transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.fu,
      fs: `precision highp sampler3D; uniform float uT; uniform sampler3D uN; uniform vec3 uC, uFwd; uniform highp sampler2D uZ; uniform vec4 uZs;
        float N3(vec3 p){ return texture(uN,p).r; }
        float puff(float n){ return 1.-abs(2.*n-1.); }                     // round on top, sharp in the creases
        // density in x, how much of the fire shows in y
        vec2 cloud(vec3 p, float T, float R, vec3 C, float cool){ vec3 q=p-C; float r=length(q); vec3 w=q/max(R,.05); float d=1.-r/R; float sp=smoothstep(.10,1.05,T);
          vec3 c2=vec3(C.x+1.15*sp,2.80,C.z-.7*sp), rd2=vec3(.35+2.9*sp,.10+.52*sp,.35+3.2*sp); if(sp>0.) d=max(d,(1.-length((p-c2)/rd2))*.95); if(d<-.85) return vec2(-1.,0.); w=mix(w,(p-c2)*vec3(.95,1.3,.95)+vec3(0.,.4,0.),smoothstep(1.7,2.5,p.y)*sp*.0); float roll=T*.55; vec3 a=vec3(0.,-roll*.5,.31);
          float n1=N3(w*.16+a), n2=puff(N3(w*.31+a*1.3+n1*.10)), n3=puff(N3(w*.74-a*1.7+n1*.2)), n4=puff(N3(w*1.7+a*2.3)), n5=N3(w*4.1-a); float b=(n1-.5)*.75 + (n2-.45)*.52 + (n3-.45)*.26 + (n4-.45)*.14 + (n5-.5)*.10; float crease=clamp(1.15-(n2*.52+n3*.44+n4*.22),0.,1.);
          return vec2(d+b-1.9*smoothstep(1.30,.30,length(p-uCam)), crease); }
        void main(){ CLIP if(uT<=.0) discard; vec3 lo=vec3(-2.2,.0,-8.4), hi=vec3(2.2,2.75,-1.5); vec3 ro=uCam, rd=normalize(vW-uCam); vec3 a=(lo-ro)/rd,b=(hi-ro)/rd; vec3 mi=min(a,b), ma=max(a,b); float t0=max(0.,max(max(mi.x,mi.y),mi.z)), t1=min(min(ma.x,ma.y),ma.z);
          if(uZs.x>0.){ float z=texelFetch(uZ,ivec2(gl_FragCoord.xy*uZs.xy),0).r; float l=uZs.z*uZs.w/(uZs.w-z*(uZs.w-uZs.z)); t1=min(t1, l/max(dot(rd,uFwd),.05)); }
          if(t1<=t0) discard; float T=uT; float R=1.28*(1.-exp(-T*8.5))+.12*T; float cool=smoothstep(.13,.85,T); vec3 C=uC+vec3(.34+.20*(1.-exp(-T*3.)),.22+1.05*(1.-exp(-T*1.7)),-.10-.45*T);
          // only the part of the ray that can meet it
          if(T<.10){ vec3 oc=ro-C; float B=dot(oc,rd), Q=dot(oc,oc)-pow(R*1.75+.15,2.); float D=B*B-Q; if(D<=0.) discard; D=sqrt(D); t0=max(t0,-B-D); t1=min(t1,-B+D); if(t1<=t0) discard; }
          const int S=64; float dt=(t1-t0)/float(S); float j=hash2(gl_FragCoord.xy+fract(uTime*7.)*61.); vec3 L=vec3(0.); float A=0.; vec3 up=normalize(vec3(.45,.75,.35));
          for(int i=0;i<S;i++){ if(A>.985) break; vec3 p=ro+rd*(t0+dt*(float(i)+j)); vec2 k=cloud(p,T,R,C,cool); if(k.x<=0.) continue; float dens=smoothstep(.0,.06,k.x)*mix(1.,.62,cool)*(1.-smoothstep(.62,1.25,T)*.84);
            float heat=clamp(k.x*1.7+k.y*1.55-.62-cool*(1.05+.35*k.y)+.55*exp(-T*9.),0.,1.);
            vec3 em=mix(vec3(.62,.045,.004),vec3(1.,.30,.03),smoothstep(.04,.38,heat)); em=mix(em,vec3(1.,.72,.30),smoothstep(.36,.78,heat)); em*=(heat*heat*20.+heat*1.2)*(1.-.55*cool);
            float sh=1.; if(A<.7){ vec2 k2=cloud(p+up*.16*R,T,R,C,cool); sh=clamp(1.-max(0.,k2.x)*2.6,.10,1.); }
            vec3 sm=mix(vec3(.060,.034,.022),vec3(.075,.071,.066),cool)*(.25+1.5*sh)+vec3(.60,.17,.035)*.45*(1.-cool)*(1.-sh)*smoothstep(.0,.5,k.x);
            float o1=1.-exp(-dens*dt*mix(17.,8.5,cool)); L+=(1.-A)*o1*(em+sm); A+=(1.-A)*o1; }
          o=vec4(L,A); }` })); m.position.set(0, 1.37, -4.95); this.ball = m; m.frustumCulled = false; this.fx.add(m); m.renderOrder = 5;
    // dust, everywhere at once, a moment later
    const d = this.dust = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.75), effect(this.light, { transparent: true, depthWrite: false, uniforms: { uT: this.uT.uT }, fs: 'uniform float uT; void main(){ CLIP float a=smoothstep(.12,.5,uT)*.5*(1.-.85*smoothstep(.65,1.2,uT)); float n=fbm(vec3(vUv*4.,uT*1.5)); vec2 q=(vUv-vec2(.52,.43))*vec2(4.4,2.75); a*=smoothstep(.2,.8,n+.25)*smoothstep(1.9,.6,length(q)); o=vec4(vec3(.62,.58,.50),a*.7); }' })); d.position.set(0, 1.375, this.E.Z + .35); this.fx.add(d);
  }
  steam() {
    const [x, y, z] = this.pack.head.marks.kettle; const n = 16, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.instanceCount = n; g.setAttribute('id', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, (_, i) => i / n)), 1));
    const m = new THREE.Mesh(g, effect(this.light, { transparent: true, depthWrite: false, uniforms: { uT: this.uT.uT, uP: { value: V(x + .12, y - .02, z + .10) } }, vs: 'in float id; uniform float uT; uniform vec3 uP; out float vA, vI; void main(){ float t=fract(id+uT*.9); vI=id; vec3 c=uP+vec3(t*.16+.03*sin(id*40.),t*.62,.05*sin(id*70.+t*3.)); float s=.05+.26*t; vA=smoothstep(0.,.1,t)*(1.-t)*(1.-t)*(1.-smoothstep(-.02,.02,uT)); vUv=uv; vN=vec3(0.); vec4 v=viewMatrix*vec4(c,1.); float a=id*30.+t*1.5; v.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*s; vW=c; gl_Position=projectionMatrix*v; }', fs: 'in float vA, vI; void main(){ CLIP vec2 q=vUv*2.-1.; float n=fbm(vec3(vUv*3.,vI*20.)); float a=smoothstep(1.,.1,dot(q,q))*smoothstep(.3,.7,n)*vA; o=vec4(vec3(.85,.86,.84),a*.55); }' })); m.frustumCulled = false; this.fx.add(m);
  }
  dropOf() { const [x, y, z] = this.pack.head.marks.tap; this.tap = V(x, y, z); this.drip = new THREE.Mesh(new THREE.SphereGeometry(.0085, 14, 12), surface(this.light, { tint: [.6, .78, .82], rough: .03, spec: 1, noLights: true })); this.scene.add(this.drip); }
  link() { this.who = new Figure(this, { glow: 1.4 }); this.who.visible = false; }

  tick(dt, v) {
    const pl = G.player, here = v.here, e = v.eye; const want = Math.min(G.rooms.court?.ready || !G.rooms.sky ? 9 : -.12, here ? this.when(pl.p.z) : e.z > -2 ? -3 : 1.28); this.T = here ? ease(this.T, want, 16, dt) : want; if (Math.abs(this.T - want) < .0004) this.T = want; const T = this.T; this.uT.uT.value = T; this.uT.uEye.value.copy(e);
    // the light of it
    const f = T > 0 ? smooth(0, .035, T) * (Math.exp(-T * 2.1) * 1.15 + .05) : 0; this.uT.uFireK.value = f; const L = this.light.u; L.uLw1.value.setScalar(f * .62); const day = 1 - .35 * smooth(.03, .4, T); L.uLw0.value.setScalar(1.15 * day); L.uLw2.value.setScalar(smooth(.06, .5, T) * 1.25); const s = this.E.stove; L.uLP.value[0].set(s[0] + .75, s[1] + .35, s[2], .5); L.uLC.value[0].set(1.0, .44, .13).multiplyScalar(f * 14); L.uEnvK.value = 1;
    const open = T > .045 && !!this.doors.court.to; this.doors.court.open = open; if (this.doors.court.to) this.doors.court.to.open = open && (G.rooms.court?.holeOpen?.() ?? true); this.plug.off = T > .30; for (const c of this.solids) if (c.tag === 'moves') c.off = T > .06; this.sheet.visible = T < .16; this.ball.visible = T > .001; this.dust.visible = T > .1;
    // a drop from the tap that waits for you
    const q = ((T + 3.05) % 1.1 + 1.1) % 1.1, dy = q < .55 ? 0 : 4.9 * (q - .55) ** 2; this.drip.position.set(this.tap.x, this.tap.y - Math.min(.30, dy), this.tap.z); this.drip.visible = dy < .26; const k = q < .55 ? .35 + .65 * q / .55 : 1; this.drip.scale.set(k, k * 1.2, k);
    // the one ahead is walking out through it as if nothing had happened, and only moves when you do
    if (this.who) { const z = lerp(-5.2, -10.2, clamp((T + .55) / 1.85, 0, 1)); const on = here && T > -.9 && z > -8.62; this.who.visible = on; if (on) { const d = this.lz == null ? 0 : Math.abs(z - this.lz); this.wph = (this.wph || 0) + d / .74 * Math.PI; this.who.pose(V(.12, 0, z), 0, 0, { phase: this.wph, speed: d > 1e-5 || this.wph ? 1.7 : 0, dt: Math.min(dt, .016) }); } this.lz = z; }
    if (here && G.snd) { if (!this.scr) this.scr = G.snd.scrub('kitchen'); { const mv = Math.abs(want - (this.wT ?? want)) / Math.max(dt, .001); this.wT = want; this.mv = ease(this.mv || 0, Math.min(1, mv * 2.2), mv > .02 ? 9 : 2.2, dt); this.scr?.set(3.4 + T, T < -.02 ? .55 : lerp(.13, .46, this.mv)); } } else if (this.scr) { this.scr.end(); this.scr = null; }
  }
  // how far away everything is, so that the fire can go behind some of it
  shadows(gfx) {
    const on = G.player.room === this && this.T > .001 && this.T < 1.3; const z = this.fu.uZs.value; if (!on) { z.x = 0; return; }
    const w = gfx.w, h = gfx.h; if (this.zr.width !== w || this.zr.height !== h) { this.zr.setSize(w, h); this.zt.image.width = w; this.zt.image.height = h; gfx.r.initRenderTarget(this.zr); }
    const c = G.player.cam, r = gfx.r; U.uClip.value.set(0, 0, 0, 1); U.uCam.value.setFromMatrixPosition(c.matrixWorld); r.setRenderTarget(this.zr); r.state.setScissorTest(false); r.clear(true, true, false); r.render(this.scene, c); r.setRenderTarget(null); z.set(1, 1, c.near, c.far); this.fu.uFwd.value.copy(G.player.dir);
  }
  beforeFx(cam, depth) { const z = this.fu.uZs.value; if (depth > 0) { this.zk = z.x; z.x = 0; } }
  beds(s) { s.bed('a_room', .7); }
  hum() { return null; }
}
