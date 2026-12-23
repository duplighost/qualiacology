// The one in the coat. Everyone in the house is drawn from this: you in mirrors, whoever is ahead of you, whoever is behind.
import * as THREE from 'three';
import { Pack } from './assets.js';
import { RoomLight, effect, NOISE } from './mats.js';
import { clamp, ease, wrap } from './player.js';
import { U, Gfx } from './gfx.js';

let pack = null;
export const figurePack = () => pack;
export async function loadFigure() { pack = await Pack.load('figure', new RoomLight(0)); return pack; }

// Looking in at an eye you see the room behind it, and somebody sitting there.
const INSIDE = `
  uniform mat4 uHead; uniform float uLid, uGlow, uSit;
  float sdB(vec2 p, vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
  vec3 insideRoom(vec3 W, vec3 C){
    vec3 p=(uHead*vec4(W,1.)).xyz*12.+vec3(0.,1.48,0.), e=(uHead*vec4(C,1.)).xyz*12.+vec3(0.,1.48,0.), d=normalize(p-e);
    vec3 lo=vec3(-1.96,.16,-2.26), hi=vec3(1.96,2.5,2.30); vec3 t3=max((lo-p)/d,(hi-p)/d); float t=min(min(t3.x,t3.y),t3.z); vec3 q=p+d*t;
    vec3 c = vec3(.50,.46,.38); if(t==t3.y) c = d.y<0. ? vec3(.30,.20,.13)*(.8+.2*step(.5,fract(q.x*4.))) : vec3(.62,.6,.55); else c *= .86+.14*step(.5,fract((t==t3.z?q.x:q.z)*6.4));
    float l = .10+.55*smoothstep(3.6,.2,length(q-vec3(clamp(q.x,-1.3,1.3),1.4,2.3)));
    if(t==t3.y&&d.y<0.){ vec2 w=vec2(abs(q.x)-1.12,q.z+.15); l += 1.5*smoothstep(.06,-.04,sdB(w,vec2(.36,.55)))*(1.-.8*smoothstep(.05,.02,abs(w.x)))*(1.-.8*smoothstep(.05,.02,abs(w.y))); }
    c *= l;
    float k=(-1.0-p.z)/d.z; if(k>0.&&k<t){ vec2 s=(p+d*k).xy-vec2(uSit,.16);
      float chair=min(sdB(s-vec2(0.,.55),vec2(.36,.50))-.06, sdB(s-vec2(0.,.30),vec2(.42,.28))-.04); float bod=min(sdB(s-vec2(0.,.72),vec2(.17,.30))-.07, sdB(s-vec2(0.,.30),vec2(.14,.26))-.03);
      vec2 h=s-vec2(0.,1.13); float hd=max(sdB(h-vec2(0.,.12),vec2(.175,.18)), dot(vec2(abs(h.x),h.y-.30),vec2(.70,.71)));
      if(chair<0.) c=vec3(.15,.13,.11)*(.5+l); if(bod<0.) c=vec3(.045,.05,.06)*(.6+l); if(hd<0.) c=vec3(.52,.5,.46)*(.5+.5*l);
      vec2 w=vec2(abs(h.x)-.105,h.y-.115); if(sdB(w,vec2(.034,.056))<0.) c=vec3(1.5,1.4,1.2); }
    return c*uGlow; }`;

export class Figure {
  constructor(room, { layer = 0, glow = 1.6, add = true, crowd = null, lit = null } = {}) {
    this.room = room; const L = room.light; this.g = new THREE.Group(); this.g.matrixAutoUpdate = true;
    this.u = { uLegs: { value: new THREE.Vector2() }, uSway: { value: new THREE.Vector2() }, uBend: { value: 0 }, uHead: { value: new THREE.Matrix4() }, uLid: { value: 0 }, uGlow: { value: glow }, uDim: { value: 1 }, uSit: { value: 0 } };
    const cloth = {
      VHEAD: `uniform vec2 uLegs, uSway; uniform float uBend; vec3 bendC(vec3 p, float k){ if(uBend<=0.||p.y>.95) return p; float y=.90, a=1.45*uBend*k; float t=smoothstep(.95,.78,p.y); vec3 q=p-vec3(0.,y,-.02); float s=sin(a*t), c=cos(a*t); return vec3(p.x*(1.+.10*t*uBend), y+q.y*c+q.z*s*.9-.02*t, -.02+q.z*c-q.y*s); }`,
      VLOCAL: `{ float k=max(0.,.90-p.y); float a=mix(uLegs.y,uLegs.x,smoothstep(-.13,.13,p.x)); float s=sin(a)*k*.82; p.z += p.z>0. ? max(s,0.)+min(s,0.)*.22 : min(s,0.)+max(s,0.)*.22; p.xz += uSway*k*k*2.4; if(uBend>0.){ vec3 q=bendC(p,1.), q2=bendC(p+n*.01,1.); p=q; n=normalize(q2-q); } }`,
    };
    const tail = { VHEAD: 'uniform vec2 uSway; uniform vec2 uLegs;', VLOCAL: '{ float k=max(0.,1.43-p.y)*step(0.02,p.z)*step(p.y,1.43); p.xz += uSway*k*1.3; p.z += k*k*.10*abs(uLegs.x); p.x += sin(uTime*1.1+p.y*7.)*k*k*.03; }' };
    // crowd: many of the same one. xyz = how far off; the fourth is 1 when it is also turned half round the middle
    const many = (c = {}) => crowd ? { ...c, VHEAD: (c.VHEAD || '') + ' in vec4 off; out vec3 vOff; out float vTurn;', VWORLD: (c.VWORLD || '') + ' if(off.w>.5){ w.xz=-w.xz; wn.xz=-wn.xz; } w.xyz += off.xyz; vOff=off.xyz; vTurn=off.w;' } : c;
    const mk = (k, more = {}) => { const c = many(more.code) || {}; const m = { light: L, key: 'f' + (crowd ? 'c' : '') + (lit ? 'l' : ''), ...more, code: c }; if (lit) { m.uniforms = { ...(more.uniforms || {}), ...lit.uniforms }; m.code = { ...c, FHEAD: (c.FHEAD || '') + lit.head, FIRR: (c.FIRR || '') + lit.irr }; } return pack.mesh(k, { more: m }); };   // lit: a lamp that is only a sum
   
    this.body = new THREE.Group(); this.g.add(this.body);
    this.coat = mk('coat', { key: 'coat' + (Figure.n = (Figure.n || 0) + 1), two: true, code: cloth, uniforms: this.u }); this.body.add(this.coat);
    this.scarf = mk('scarf', { key: 'sc' + Figure.n, two: true, code: tail, uniforms: this.u }); this.body.add(this.scarf);
    this.neck = new THREE.Group(); this.neck.position.set(0, 1.49, -.004); this.body.add(this.neck);
    this.head = new THREE.Group(); this.head.position.set(0, .13, .0); this.neck.add(this.head); this.head.add(mk('head'));
    const eye = (key) => pack.mesh(key, { more: { light: L, key: 'eye' + Figure.n, uniforms: this.u, code: {
      ...many({}), FHEAD: INSIDE + (crowd ? 'in vec3 vOff; in float vTurn;' : ''), FSURF: 'rough=.06;', FOUT: `{ float lid = step(1.-uLid, vUv.y+.0001); ${crowd ? 'vec3 w_=vW-vOff, c_=uCam-vOff; if(vTurn>.5){ w_.xz=-w_.xz; c_.xz=-c_.xz; } vec3 rm = insideRoom(w_, c_);' : 'vec3 rm = insideRoom(vW, uCam);'} vec3 bl = vec3(.62,.58,.50)*(.10+.35*irr)*(1.-.25*step(.5,fract(vUv.y*9.))*0.) ; c = mix(rm, bl, uLid>.001?lid:0.) + spc*.8; }` } } });
    this.eyes = eye('eyes'); this.sides = eye('sides'); this.head.add(this.eyes, this.sides);
    this.legs = [1, -1].map((s) => { const hip = new THREE.Group(), knee = new THREE.Group(), ank = new THREE.Group(); hip.position.set(.094 * s, .88, -.004); knee.position.set(0, -.41, 0); ank.position.set(0, -.366, .008); ank.rotation.y = .12 * s; hip.add(mk('thigh'), knee); knee.add(mk('shin'), ank); ank.add(mk('shoe')); this.body.add(hip); return { hip, knee, ank, s }; });
    this.g.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; if (!crowd) o.layers.enable(3); else { const b = o.geometry, i = new THREE.InstancedBufferGeometry(); i.index = b.index; for (const k in b.attributes) i.setAttribute(k, b.attributes[k]); i.setAttribute('off', crowd); i.instanceCount = crowd.count; o.geometry = i; } } });
    this.phase = 0; this.amp = 0; this.byaw = null; this.sway = new THREE.Vector2(); this.blink = 0; this.nextBlink = 2 + Math.random() * 3; this.lid = 0; this.was = new THREE.Vector3(); this.first = true;
    if (add) room.scene.add(this.g);
  }
  set visible(v) { v = !!v; this.g.visible = v; if (!v) this.first = true; } get visible() { return this.g.visible; }

  // at = feet, in the room's space; frame = which way is up; yaw, pitch where the head looks; phase = the walker's own
  pose(at, yaw, pitch, { phase = null, speed = 0, frame = null, scale = 1, sit = 0, dt = 1 / 60, crouch = 0, float = 0, lid = null, lean = 0 } = {}) {
    const g = this.g; if (this.first) { this.byaw = yaw; this.was.copy(at); this.first = false; this.amp = 0; this.sway.set(0, 0); }
    // the shoulders follow the head, a little late
    let off = wrap(yaw - this.byaw); const turn = speed > .2 ? 9 : Math.abs(off) > .75 ? 6 : 1.1; this.byaw = wrap(this.byaw + off * (1 - Math.exp(-turn * dt))); off = clamp(wrap(yaw - this.byaw), -1.15, 1.15); this.byaw = wrap(yaw - off);
    this.amp = ease(this.amp, clamp(speed / 2.0, 0, 1.45), 9, dt); if (phase == null) { this.phase += speed * dt / (speed > 2.9 ? 1.18 : .74) * Math.PI; phase = this.phase; }
    if (this.onStep) { const s = Math.floor(phase / Math.PI); if (this.ls != null && s !== this.ls && this.amp > .15 && !sit && !float) this.onStep(at); this.ls = s; }
    const A = this.amp, run = clamp((speed - 2.4) / 1.4, 0, 1); const hipA = .40 + .16 * run, kneeA = .82 + .5 * run;
    let low = 1e9; const lg = this.legs, R = [0, 0];
    for (let i = 0; i < 2; i++) {
      const c = phase + (i ? Math.PI : 0); let h = Math.sin(c) * hipA * A, k = (.06 + kneeA * Math.pow(Math.max(0, Math.cos(c + .25)), 1.3)) * A + .02;
      h += crouch * .85; k += crouch * 1.55; h = h * (1 - sit) + 1.45 * sit; k = k * (1 - sit) + 1.42 * sit; if (float) { h = h * (1 - float) + float * (.16 + .10 * Math.sin(U.uTime.value * .9 + i * 2.4)); k = k * (1 - float) + float * (.34 + .16 * Math.sin(U.uTime.value * .8 + i * 1.7)); }
      const l = lg[i]; l.hip.rotation.x = -h; l.knee.rotation.x = k; const flat = h - k; const toe = Math.max(0, -Math.sin(c + .5)) * .45 * A; l.ank.rotation.x = clamp(flat + toe, -.9, .9) + float * .5; R[i] = h;
      const y = .88 - .41 * Math.cos(h) - .366 * Math.cos(h - k) - .104 * Math.cos(toe) - .06 * Math.sin(toe); low = Math.min(low, y);
    }
    this.u.uLegs.value.set(R[0] * (1 - sit), R[1] * (1 - sit)); this.u.uBend.value = sit;
    // how the hem swings when you start, stop and turn
    const cs = Math.cos(this.byaw + Math.PI), sn = Math.sin(this.byaw + Math.PI); const vx = (at.x - this.was.x) / Math.max(dt, 1e-3) / scale, vz = (at.z - this.was.z) / Math.max(dt, 1e-3) / scale; this.was.copy(at);
    const lx = clamp(-(vx * cs - vz * sn) * .055, -.2, .2), lz = clamp(-(vx * sn + vz * cs) * .055, -.2, .2); if (dt > 0) { this.sway.x = ease(this.sway.x, lx, 5, dt); this.sway.y = ease(this.sway.y, lz, 5, dt); } this.u.uSway.value.copy(this.sway);
    this.body.position.y = float ? 0 : sit ? -.86 + .475 : -low; this.body.rotation.set((.02 + .05 * run) * A + crouch * .18 + sit * .06 + lean, 0, Math.sin(phase) * .018 * A);
    const br = Math.sin(U.uTime.value * 1.35 + this.byaw) * .0025; this.coat.scale.set(1 + br, 1 + br * .6, 1 + br * 1.6);
    this.neck.rotation.set(-pitch * .92 - this.body.rotation.x, wrap(yaw - this.byaw), -Math.sin(phase) * .012 * A, 'YXZ');
    g.position.copy(at); g.scale.setScalar(scale); if (frame) { g.quaternion.copy(frame).multiply(_q.setFromAxisAngle(_y, this.byaw + Math.PI)); } else g.quaternion.setFromAxisAngle(_y, this.byaw + Math.PI);
    // eyelids
    this.nextBlink -= dt; if (this.nextBlink < 0) { this.blink = 1; this.nextBlink = 2.2 + Math.random() * 4.5; } if (this.blink > 0) this.blink = Math.max(0, this.blink - dt / .24);
    this.u.uLid.value = lid ?? Math.min(1, Math.sin(Math.min(1, this.blink) * Math.PI) * 1.25);
    g.updateMatrixWorld(true); this.u.uHead.value.copy(this.head.matrixWorld).invert();
  }
}
const _q = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0);

// ---------------------------------------------------------------- shadows thrown by the one in the coat
export const shadowCode = (L) => `
uniform mat4 uShM${L}; uniform highp sampler2DShadow uShT${L}; uniform float uShO${L};
float sh${L}(vec3 p){ if(uShO${L}<.01) return 1.; vec4 q=uShM${L}*vec4(p,1.); if(q.w<=0.) return 1.; vec3 c=q.xyz/q.w*.5+.5; if(any(lessThan(c.xy,vec2(.004)))||any(greaterThan(c.xy,vec2(.996)))||c.z>1.||c.z<0.) return 1.;
  float s=0.; float r=.0022; for(int i=0;i<12;i++){ float a=float(i)*2.4+fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)*6.28, k=sqrt((float(i)+.5)/12.)*r; s+=texture(uShT${L},vec3(c.xy+vec2(cos(a),sin(a))*k,c.z-.0008)); }
  return mix(1.,s/12.,uShO${L}); }`;
export class Shadow {
  constructor(L, size = 1024) {
    const dt = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); dt.compareFunction = THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter;
    this.rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: dt, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    Gfx.it.r.initRenderTarget(this.rt); Gfx.it.r.initTexture(dt);
    this.cam = new THREE.PerspectiveCamera(50, 1, .2, 90); this.cam.matrixWorldAutoUpdate = false; this.cam.layers.set(3); this.m = new THREE.Matrix4();
    this.u = { ['uShM' + L]: { value: this.m }, ['uShT' + L]: { value: dt }, ['uShO' + L]: { value: 0 } }; this.on = this.u['uShO' + L];
  }
  draw(gfx, scene, from, at, radius, far = 90, near = .2) {
    const c = this.cam, d = from.distanceTo(at); c.fov = clamp(2 * Math.atan(radius / Math.sqrt(Math.max(.01, d * d - radius * radius))) * 180 / Math.PI, 4, 120); c.near = Math.max(near, d - radius * 2); c.far = far; c.updateProjectionMatrix();
    c.position.copy(from); c.up.set(0, 1, 0); c.lookAt(at); c.updateMatrix(); c.matrixWorld.copy(c.matrix); c.matrixWorldInverse.copy(c.matrixWorld).invert(); this.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const r = gfx.r; const was = U.uClip.value.clone(); U.uClip.value.set(0, 0, 0, 1); r.setRenderTarget(this.rt); r.clear(true, true, false); r.render(scene, c); r.setRenderTarget(null); U.uClip.value.copy(was);
  }
}
