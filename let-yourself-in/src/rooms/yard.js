// THE YARD: where it starts. Night on the ground, day in the sky. It is also the nursery floor, and the inside of the
// little house is the last room; both are here in their real places the whole time.
import * as THREE from 'three';
import { Room } from '../room.js';
import { Pack, capture, picture } from '../assets.js';
import { RoomLight, surface, effect } from '../mats.js';
import { Grass } from '../grass.js';
import { Figure, Shadow, shadowCode } from '../figure.js';
import { strokes, write } from '../hand.js';
import { clamp, ease, smooth, lerp, wrap } from '../player.js';
import { G, Beats, KNOCK, BITS } from '../g.js';
import { Last } from './last.js';

const V = (...a) => new THREE.Vector3(...a);

export function paperTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#e9e3d2'; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${90 + Math.random() * 80},${80 + Math.random() * 60},50,${Math.random() * .05})`; x.fillRect(Math.random() * 1024, Math.random() * 512, 1 + Math.random() * 14, 1); }
  x.strokeStyle = 'rgba(90,120,160,.28)'; x.lineWidth = 3; for (let y = 96; y < 512; y += 72) { x.beginPath(); x.moveTo(0, y); x.lineTo(1024, y + 3); x.stroke(); }
  const S = strokes('let yourself in', 3), k = 860 / S.width; write(x, S, 84, 292, k, { color: '#1a2338', width: .11 });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return t;
}

export class Yard extends Room {
  constructor() {
    super('yard', 0); this.look = { exposure: 1.0, auto: .35, min: .7, max: 1.6, bloom: .075, sat: 1.05, vig: .38, grain: .03 }; this.g = 12.5; this.far = 170;
    this.inner = new RoomLight(0); this.lid = 0; this.lidWant = 0; this.phase = 1; this.nextBlink = 14; this.doorLight = 0; this.blinks = 0;
    this.sky.setRGB(.004, .006, .010);
  }
  async load() {
    const [p, sky] = await Promise.all([Pack.load('yard', this.light), picture('pic/daysky.webp', {})]); sky.wrapS = THREE.RepeatWrapping; this.pack = p; const E = this.E = p.head.extra, H = this.H = E.house;
    const L = this.light.u, I = this.inner.u;
    L.uLw0.value.set(.050, .066, .098); L.uLw1.value.setScalar(1); L.uLw2.value.setScalar(0);
    I.uLw0.value.setScalar(.8); I.uLw1.value.setScalar(1);
    this.shL = new Shadow('L', 1024); this.shD = new Shadow('D', 1024); this.shG = new Shadow('G', 1024);
    const sh = { ...this.shL.u, ...this.shD.u, ...this.shG.u }; const shHead = shadowCode('L') + shadowCode('D') + shadowCode('G');
    // the baked lamp and door light, minus whoever is standing in it
    const lit = { key: 's', uniforms: sh, code: { FHEAD: shHead, FIRR: `irr = LMX(uLm0,uLmd0)*uLw0 + LMX(uLm1,uLmd1)*uLw1*shL(vW) + LMX(uLm2,uLmd2)*uLw2*shD(vW)*shG(vW);` } };
    // FIRR sits outside the block the lightmap macro reads its slopes from, so give it its own
    lit.code.FIRR = `{ vec3 T,B; tbn(Ng,vW,vUv1,T,B); vec2 q=vec2(dot(N,T),dot(N,B)); ${lit.code.FIRR} }`;
    { const st = p.mesh('static', { more: lit }); st.name = 'static'; this.scene.add(st); } const gr = p.mesh('ground', { more: lit }); this.scene.add(gr);
    this.toyL = new RoomLight(0); this.toyL.u.uLw0.value.set(.02, .026, .04); this.toyL.u.uLw1.value.setScalar(0); this.scene.add(p.mesh('toys', { more: { light: this.toyL, key: 'toy' } }));
    // ---- the sky, thrown on walls, ceiling, door and curtains from where the house is
    const skyU = { uSky: { value: sky }, uSkyK: { value: 1.55 } }; this.skyU = skyU;
    const skyCode = (soft) => ({ FHEAD: 'uniform sampler2D uSky; uniform float uSkyK;\n#define PI 3.14159265', FIRR: 'irr *= 0.;',
      FOUT: `{ vec3 d=normalize(vW-vec3(0.,1.6,1.)); float el=asin(clamp(d.y,0.,1.))/(PI*.5); vec3 s=textureLod(uSky,vec2(atan(d.x,-d.z)/(2.*PI)+.62,1.-el*.985),0.).rgb; s=pow(s,vec3(2.2)); float l=dot(s,vec3(.25,.6,.15)); s=max(vec3(0.),mix(vec3(l),s,1.28)); s*=.72+.28*smoothstep(.02,.32,el);
        float k=mix(1., .35+.75*max(dot(N,-d),0.), ${soft.toFixed(2)}); c = alb*s*uSkyK*k; }` });
    const G = p.mesh('shell', { more: { key: 'sky', uniforms: skyU } }); this.scene.add(G);
    for (const m of G.children) m.material = p.material(m.name, null, { key: 'sky' + m.name, uniforms: skyU, code: skyCode(m.name === 'cloth' ? .85 : m.name === 'shelld' ? .55 : .18), noLights: true });
    this.bigDoor = p.mesh('ndoor', {}); this.bigDoor.children.forEach((m) => { if (m.name === 'shelld') m.material = p.material('shelld', null, { key: 'skyshelld', uniforms: skyU, code: skyCode(.55), noLights: true }); });
    this.bigDoor.position.set(-E.K * .474, E.room[4] + .05, E.room[2] + .5); this.scene.add(this.bigDoor);
    // ---- trees
    const lampP = this.lampP = V(...p.head.marks.lamp); const tu = { uLampP: { value: lampP }, uLampC: { value: V(1.0, .66, .32) }, uDoorK: { value: 0 }, uSkyC: { value: V(.16, .24, .40) } }; this.treeU = tu;
    const treeLight = (leafy) => `{ vec3 l=uLampP-vW; float d=length(l); l/=d; float w=${leafy ? 'max(0.,dot(N,l)*.6+.4)' : 'max(0.,dot(N,l))'}; float up=${leafy ? '(.10+.90*pow(vLf.y,3.))*(.45+.55*clamp(N.y*.5+.5,0.,1.))' : '.22'};
        irr = uSkyC*uLw0.g*7.*up + uLampC*uLw1.g*w*13./(d*d+1.5) + vec3(1.,.86,.66)*uDoorK*max(0.,N.z*.5+.5)*${leafy ? '(.3+.7*vLf.y)' : '.5'}; }`;
    const uni = { ...tu }; const HEAD = 'uniform vec3 uLampP, uLampC, uSkyC; uniform float uDoorK;';
    for (let k = 0; k < 3; k++) {
      const M = p.matrices('trees' + k);
      const w = p.mesh(`tree${k}w`, { inst: M, more: { key: 'tw', uniforms: uni, code: { FHEAD: HEAD, FIRR: treeLight(false) } } });
      const l = p.mesh(`tree${k}l`, { inst: k === 2 ? [...M, ...p.matrices('hedge')] : M, more: { key: 'tl', alpha: 0, two: true, uniforms: uni, defines: { A2C: 1 }, state: { alphaToCoverage: true }, spec: .12, rough: .8, code: {
        VHEAD: 'in vec3 leaf; out vec3 vLf;', VLOCAL: '{ vLf=leaf; vec3 o=vec3(instanceMatrix[3]); float t=uTime*.8+o.x*.3; p.xz += leaf.z*vec2(sin(t+position.y),cos(t*.8+position.x))*.035 + vec2(sin(t*2.3+leaf.x*30.),cos(t*2.7+leaf.x*40.))*.018*leaf.z; }',
        FHEAD: HEAD + 'in vec3 vLf;', FSURF: `{ float q=(al-.42)/max(fwidth(al),.0001)+.5; if(q<=0.) discard; al=clamp(q,0.,1.); alb = uTint*mp.r*2.1*(.8+.45*vLf.x); }`, FIRR: treeLight(true) } } });
      for (const g of [w, l]) g.children.forEach((m) => { m.frustumCulled = false; this.scene.add(m); });
    }
    // ---- grass, on the rug and nowhere near the house or the stones
    const spots = []; const [R, cz] = E.rug; for (let x = -R; x < R; x += 2) for (let z = cz - R; z < cz + R; z += 2) { const a = x + 1, b = z + 1; if (Math.hypot(a, b - cz) < R - .6 && !(Math.abs(a) < 1.0 && Math.abs(b) < 1.3)) spots.push([a, b]); }
    this.grass = new Grass(this.light, spots, p.lm.ground, E.glm, { uniforms: sh, tint: [.085, .165, .045],
      code: `h *= 1.-smoothstep(.0,.10,min(2.22-abs(rt.x), 2.52-abs(rt.y))+.02); if(abs(rt.x)<.62&&rt.y>2.3&&rt.y<3.2) h=0.; { float px=.10*sin((10.6-rt.y)/.70*2.1); float q=abs(rt.x-px); if(rt.y>2.9&&rt.y<11.) h*=.22+.78*smoothstep(.36,.60,q); } h *= .75+.6*hh(floor(rt*1.7)); if(length(rt-uG2.xy)>uG2.z) h=0.;`,
      extra: `const vec3 uG2 = vec3(0., ${cz.toFixed(2)}, ${(R - .15).toFixed(2)});` });
    for (const s of this.grass.sets) { s.m.material.fragmentShader = s.m.material.fragmentShader.replace('in vec4 vR;', shHead + '\nin vec4 vR;'); s.m.layers.set(0); }
    this.scene.add(this.grass.group);
    // ---- inside the house
    this.inside = p.mesh('inside', { more: { light: this.inner, key: 'in' } }); for (const m of this.inside.children) { m.material.polygonOffset = true; m.material.polygonOffsetFactor = -1; m.material.polygonOffsetUnits = -6; }   /* its floor and the top of the footing are at the same height */ this.scene.add(this.inside);
    // ---- its front door, its gate, a gnome, a chair that rocks
    const door = this.houseDoor = p.mesh('door', { more: { ...lit, key: 'hd', lm: null, lmd: null, code: { FHEAD: shHead + 'uniform float uDL, uDD;', FIRR: 'irr = vec3(.02,.028,.042)*1.2 + vec3(1.,.66,.32)*.62*uDL*shL(vW) + vec3(1.,.86,.66)*uDD*shD(vW)*shG(vW);' }, uniforms: { ...sh, uDL: this.uDL = { value: 1 }, uDD: this.uDD = { value: 0 } } } });
    const g = this.gate_ = p.mesh('gate', { more: { key: 'gt', code: { FIRR: 'irr = vec3(.03,.04,.06) + vec3(1.,.66,.32)*.05*max(0.,-vN.z);' } } }); g.position.set(...p.head.marks.gate); this.scene.add(g);
    this.gateSeg = this.seg(-.62, 11.6, .62, 11.6);
    this.gnome = p.mesh('gnome', { more: { key: 'gn', code: { FIRR: 'irr = vec3(.032,.042,.062) + vec3(1.,.66,.32)*.16*max(0.,N.x*.98+N.z*.17);' } } }); this.gnome.position.set(...p.head.marks.gnome); this.gnome.rotation.y = 1.9; this.scene.add(this.gnome);
    this.rocker = p.mesh('rocker', { more: { key: 'rk', code: { FIRR: 'irr = vec3(.030,.042,.066)*(1.+.6*N.y);' } } }); this.rocker.position.set(...p.head.marks.rocker); this.rocker.rotation.order = 'YXZ'; this.scene.add(this.rocker);
    // ---- the note
    const paper = this.note = new THREE.Mesh(new THREE.PlaneGeometry(.236, .118), effect(this.light, { uniforms: { t: { value: paperTexture() }, ...sh, uDL: this.uDL, uDD: this.uDD }, side: THREE.DoubleSide,
      fs: shHead.replace(/uniform vec4 uClip;/, '') + 'uniform sampler2D t; uniform float uDL, uDD; void main(){ CLIP vec3 c=texture(t,vec2(vUv.x,1.-vUv.y)).rgb; o=vec4(c*(vec3(.030,.040,.060)*1.6+vec3(1.,.72,.42)*.78*uDL*shL(vW)+vec3(1.,.86,.66)*uDD*shD(vW)*shG(vW)),1.); }' }));
    this.notePlace = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(.474, 1.335 - .02, -.0045);
    const pg = paper.geometry.attributes.position; for (let i = 0; i < pg.count; i++) if (pg.getY(i) < 0) pg.setZ(i, .012 * (pg.getX(i) > 0 ? 1.4 : .5));
    // ---- glass, lamp, smoke
    this.panes(); this.lampGlow(); this.smoke();
    // ---- places to stand
    const P = p.head.portals; this.gate('front', P.front); this.gate('nursery', P.nursery); this.doors.nursery.open = false;
    this.solids.push(...p.head.col);
    const d = .48, hx = H.HX, hz = H.HZ, ix = H.IX, iz = H.IZ;
    this.seg(-hx, hz, -d, hz), this.seg(d, hz, hx, hz), this.seg(-hx, -hz, hx, -hz), this.seg(-hx, -hz, -hx, hz), this.seg(hx, -hz, hx, hz);
    this.seg(-ix, iz, -d, iz), this.seg(d, iz, ix, iz), this.seg(-ix, -iz, ix, -iz), this.seg(-ix, -iz, -ix, iz), this.seg(ix, -iz, ix, iz), this.seg(-d, iz, -d, hz), this.seg(d, iz, d, hz);
    this.people(); this.bigDoorway(); this.hang(); this.last = new Last(this); await this.last.load();
    this.scene.updateMatrixWorld(true); this.fx.updateMatrixWorld(true);
  }
  async after() { await capture(this, [0, 1.7, 6.2], [-40, -1, -36], [40, 33, 46]); this.inner.u.uEnv.value = this.light.u.uEnv.value; this.inner.u.uEnvK.value = .35; }

  surface(p) { const H = this.H, x = Math.abs(p.x), z = p.z; if (x < H.HX && Math.abs(z) < H.HZ) return 'wood'; if (x < .8 && z > 0 && z < H.HZ + .7) return 'marble'; if (x < .42 && z > 2.9 && z < 11 && Math.sin((10.9 - z) * 9.2) > -.35) return 'marble'; const [R, cz] = this.E.rug; return Math.hypot(p.x, z - cz) < R ? 'grass' : 'wood'; }
  beds(s, v) {
    if (this.last.hidden) { this.last.beds(s, v); return; }
    // crickets come from the ground, larks from the sky: which you hear depends on which you look at
    const up = smooth(-.10, .75, G.player.dir.y), sz = v.here ? v.size : 1, small = 1 - smooth(1.4, 7, sz); const ins = this.last.inside ? .12 : 1; s.bed('a_night', 1.25 * (1 - .75 * up) * small * ins); s.bed('a_day', (.10 + 1.1 * up) * (.25 + .75 * small) * ins); s.bed('a_room', .6 * (1 - small)); s.bed('padA', .05 + .06 * up, { wet: .7 }); const r = Math.hypot(v.eye.x - 30, v.eye.z - 27) / sz; s.bed('a_rocker', .20 / (1 + r * .02) * (.35 + .65 * (1 - small)), { rate: lerp(1, .34, small), lp: lerp(9000, 700, small) }); this.last.beds?.(s, v);
  }
  hum() { if (this.last.inside) return null; if (this.phase === 1) return this.knocked ? null : { room: this, at: V(0, 1.4, -.6), gain: .85, lp: 900, ref: 1.7 }; return null; }
  air() { return this.last.inside ? 'last' : G.player.size > 3 ? 'sitting' : 'yard'; }
  floor(p) {
    const H = this.H, x = Math.abs(p.x), z = p.z;
    if (x < H.HX && Math.abs(z) < H.HZ) return H.Y0;
    if (x < .60 && z > 0 && z < H.HZ + .24) return H.Y0; if (x < .72 && z > 0 && z < H.HZ + .62) return .08;
    const [R, cz] = this.E.rug; return Math.hypot(p.x, z - cz) < R ? 0 : this.E.room[4];
  }

  panes() {                                        // window glass, seen from the yard; and the blinds behind the front two
    const H = this.H, h = H.WY1 - H.WY0, y = (H.WY0 + H.WY1) / 2; const g = [];
    const add = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), null); m.position.set(x, y, z); m.rotation.y = ry; g.push(m); };
    add(H.WW, -H.WX, H.HZ - .045, 0), add(H.WW, H.WX, H.HZ - .045, 0), add(H.SW, H.HX - .045, 0, Math.PI / 2), add(H.SW, -H.HX + .045, 0, -Math.PI / 2), add(H.SW, H.BKX, -H.HZ + .045, Math.PI);
    const r = new THREE.Mesh(new THREE.CircleGeometry(.24, 24), null); r.position.set(0, 3.26, H.HZ - .02); g.push(r);
    const mat = effect(this.light, { transparent: true, depthWrite: false, side: THREE.DoubleSide, fs: `void main(){ CLIP vec3 N=normalize(vN), V=normalize(uCam-vW); if(dot(N,V)<0.) N=-N; float f=.04+.96*pow(1.-abs(dot(N,V)),5.); vec3 R=reflect(-V,N); R+= .012*(vec3(vnoise(vW*7.),vnoise(vW*7.+9.),0.)-.5);
      vec3 e=textureLod(uEnv,R,0.6).rgb*uEnvK; float dirt=.02+.05*smoothstep(.45,.9,fbm(vW*3.)); o=vec4(e*(f+.02)+vec3(.02,.03,.04)*dirt, clamp(f+dirt,0.,1.)); }` });
    this.glass = g; for (const m of g) { m.material = mat; this.fx.add(m); }
    r.material = effect(this.light, { fs: 'void main(){ CLIP vec3 V=normalize(uCam-vW); o=vec4(vec3(.004,.005,.008)+textureLod(uEnv,reflect(-V,normalize(vN)),1.).rgb*.10,1.); }' });
    const bl = this.blinds = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(H.WW + .03, h), null); m.geometry.translate(0, -h / 2, 0); m.position.set(s * H.WX, H.WY1 + .01, H.IZ + .05); m.scale.y = .0001; this.scene.add(m); return m; });
    const bm = this.blindM = surface(this.light, { tint: [.72, .68, .58], rough: .9, two: true, code: { FHEAD: 'uniform float uOut; uniform vec3 uIn;', FIRR: 'irr = (N.z>0.? vec3(.035,.045,.065)+vec3(1.,.66,.32)*.30*uOut : uIn);', FSURF: 'alb *= .92+.08*sin(vW.y*420.);' }, uniforms: { uOut: { value: 1 }, uIn: this.blindIn = { value: V(.02, .02, .022) } } }); bl.forEach((m) => { m.material = bm; });
  }
  lampGlow() {
    const P = this.lampP; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uP: { value: P }, uK: this.lampK = { value: 1 } },
      vs: 'uniform vec3 uP; void main(){ vUv=position.xy; vec3 c=uP; vW=c; vN=vec3(0.); vec4 v=viewMatrix*vec4(c,1.); v.xy+=position.xy*3.6; v.z+=.25; gl_Position=projectionMatrix*v; }',
      fs: 'uniform float uK; void main(){ CLIP float r=length(vUv)*2.; float a=exp(-r*r*26.)*2.2+exp(-r*7.)*.42*(1.-smoothstep(.7,1.,r)); o=vec4(vec3(1.,.62,.28)*a*.20*uK,1.); }' })); m.frustumCulled = false; this.fx.add(m);
    const b = new THREE.Mesh(new THREE.SphereGeometry(.052, 14, 10), effect(this.light, { uniforms: { uK: this.lampK }, fs: 'uniform float uK; void main(){ CLIP o=vec4(vec3(1.,.72,.38)*(26.*uK+.05),1.); }' })); b.scale.set(.8, 1.35, .8); b.position.copy(P); this.scene.add(b); b.layers.set(0);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(.24, .45, .24), effect(this.light, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: this.lampK }, fs: 'uniform float uK; void main(){ CLIP o=vec4(vec3(1.,.66,.34)*(.10+.25*exp(-abs(vUv.y-.5)*5.))*uK,1.); }' })); gl.position.set(P.x, P.y, P.z); this.fx.add(gl);
  }
  smoke() {
    const n = 22, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('normal', q.attributes.normal); g.instanceCount = n;
    g.setAttribute('id', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, (_, i) => i / n)), 1)); const [cx, cy, cz] = this.H.CH;
    const m = new THREE.Mesh(g, effect(this.light, { transparent: true, depthWrite: false, uniforms: { uP: { value: V(cx, cy, cz) } },
      vs: 'in float id; uniform vec3 uP; out float vA; out float vI; void main(){ float t=fract(id+uTime*.045); vI=id; float s=.16+1.5*pow(t,.8); vec3 c=uP+vec3(sin(t*5.+id*9.)*.16+t*t*2.2, t*4.6, cos(t*4.+id*7.)*.14+t*t*.7); vA=smoothstep(0.,.06,t)*pow(1.-t,1.6); vUv=uv; vN=vec3(0.); vec4 v=viewMatrix*vec4(c,1.); float a=id*20.+t*1.4; v.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*s; vW=c; gl_Position=projectionMatrix*v; }',
      fs: 'in float vA, vI; void main(){ CLIP vec2 q=vUv*2.-1.; float r=dot(q,q); if(r>1.) discard; float n=fbm(vec3(vUv*2.2,vI*30.+uTime*.12)); float a=smoothstep(.28,.75,n*(1.15-r))*vA*.42; o=vec4(vec3(.30,.32,.36)*(.7+.6*vUv.y), a); }' })); m.frustumCulled = false; this.fx.add(m);
  }

  // ---------------------------------------------------------------- who is about
  people() {
    this.me = new Figure(this); this.me.visible = false;
    this.sitter = new Figure(this, { add: false, glow: 1.5 }); this.scene.add(this.sitter.g); this.sitter.g.traverse((o) => { if (o.isMesh) o.layers.set(0); });
    this.giant = new Figure(this, { glow: 2.4 }); this.giant.visible = false; this.giantAt = V(0, this.E.room[4], 52); this.giantYaw = 0;
    this.ghost = new Figure(this, { lit: { uniforms: { uLampP: this.treeU.uLampP, uLw1f: this.light.u.uLw1 }, head: 'uniform vec3 uLampP, uLw1f;', irr: '{ vec3 l=uLampP-vW; float d2=dot(l,l); irr=irr*.55+vec3(1.,.66,.32)*uLw1f.x*(.75*max(0.,dot(N,l)*inversesqrt(d2))+.10)*7.5/(d2+1.); }' } }); this.ghost.visible = false; this.ghostT = 0;
    this.sit = { yaw: Math.PI, pitch: .02, ty: Math.PI, tp: .02, next: 1 };
    this.beats = new Beats(); this.house = new Beats(); this.knocked = false; this.saw = false; this.open2 = 0; this.want2 = 0;
  }
  bigDoorway() {
    const E = this.E, K = E.K, w = .96 * K, h = 2.1 * K, y = E.room[4], z = E.room[2];
    // until it opens there is only sky there
    const c = this.cover = new THREE.Mesh(new THREE.PlaneGeometry(w + 3.4, h + 1.8), this.pack.material('shell', null, { key: 'skyshell' })); c.rotation.y = Math.PI; c.position.set(0, y + (h + 1.8) / 2, z - .62); this.scene.add(c);
    const g = this.beyond = new THREE.Mesh(new THREE.PlaneGeometry(w + 1, h + 1), effect(this.light, { uniforms: { k: this.beyondK = { value: 0 } }, fs: 'uniform float k; void main(){ CLIP o=vec4(vec3(1.,.86,.64)*k*(6.+5.*vUv.y),1.); }' })); g.rotation.y = Math.PI; g.position.set(0, y + (h + 1) / 2, z + 1.1); g.visible = false; this.scene.add(g);
  }
  setBigDoor(a) { this.bigA = a; this.bigDoor.rotation.y = a; const on = a > .001; this.beyond.visible = on && this.phase === 1; this.beyondK.value = 1; if (on) this.cover.visible = false; this.doorLight = smooth(0, .75, a); }

  // the door opens in the sky; somebody comes in; it shuts
  visit() {
    this.saw = true; G.cues.push([G.recT, 'visit']); const s = G.snd, at = V(0, 14, 47); this.bigWant = 1.15; this.visitT = 0;
    s?.play('bigopen', { room: this, at, gain: 1.2, ref: 30 });
    this.beats.start([[1.35, () => { this.giant.visible = true; }], [2.0, () => this.stomp(1)], [2.9, () => this.stomp(.8)], [3.5, () => { this.bigWant = 0; }], [3.9, () => this.stomp(.6)], [5.0, () => { s?.play('bigshut', { room: this, at, gain: 1.4, ref: 30 }); this.jolt = .6; }]]);
  }
  stomp(k) { this.jolt = Math.max(this.jolt || 0, k * .5); G.snd?.play('stomp', { room: this, at: this.giantAt.clone().setY(1), gain: k, ref: 26 }); }

  knock() {
    if (this.knocked) return; this.knocked = true; const at = V(0, 1.6, this.H.HZ); G.cues.push([G.recT, 'knock']); const s = G.snd;
    const list = KNOCK.map((t, i) => [t, () => { s?.knock({ room: this, at, gain: i === 0 || i > 2 ? 1 : .8 }); G.player.nod = 1; }]);
    s?.hush?.(3.2);
    list.push(...BITS.map((t) => [KNOCK[4] + 1.55 + t, () => s?.knock({ room: this, at, gain: .55, inside: true })]));
    list.push([KNOCK[4] + 3.0, () => { this.letIn = true; }]);
    this.house.start(list);
  }
  // the front door, shut: before the hall has come, and again the second time round, when there is no hall behind it
  hang() {
    const g = this.leaf2 = new THREE.Group(); g.add(this.houseDoor); const n = this.note.clone(); n.matrixAutoUpdate = false; n.matrix.copy(this.notePlace); g.add(n); g.position.set(.474, this.H.Y0 + .004, this.H.HZ - .074); g.rotation.y = Math.PI; this.scene.add(g); this.leafSeg = this.seg(-.48, this.H.HZ - .09, .48, this.H.HZ - .09); this.gone2 = 0;
  }
  link() {                                          // called once the hall is ready
    this.front = G.Door ? new G.Door(this.doors.front, G.rooms.hall.doors.front, (L) => { const g = new THREE.Group(); const d = this.pack.mesh('door', L === this.light ? {} : { more: { light: L, key: 'hd' } }); if (L === this.light) d.children.forEach((m, i) => { m.material = this.houseDoor.children[i].material; }); g.add(d); if (L === this.light) { const n = this.note.clone(); n.matrixAutoUpdate = false; n.matrix.copy(this.notePlace); g.add(n); } else { const n = new THREE.Mesh(this.note.geometry, effect(L, { side: THREE.DoubleSide, uniforms: { t: this.note.material.uniforms.t }, fs: 'uniform sampler2D t; void main(){ CLIP o=vec4(texture(t,vec2(vUv.x,1.-vUv.y)).rgb*textureLod(uEnv,normalize(vN),5.).rgb*uEnvK,1.); }' })); n.matrixAutoUpdate = false; n.matrix.copy(this.notePlace); g.add(n); } return g; }, { max: 1.62 }) : null;
    this.leaf2.visible = false; this.leafSeg.off = true; this.last.link();
    this.things.push({ at: V(0, 1.32, this.H.HZ), r: .62, reach: 2.1, on: () => this.phase === 1 && !this.knocked && G.player.p.z > this.H.HZ, use: () => this.knock() },
      { at: V(0, 1.32, this.H.HZ), r: .62, reach: 2.1, on: () => this.phase === 2 && this.want2 === 0 && !this.last.inside, use: () => this.enter2() });
  }
  enter2() { this.want2 = 1.7; G.snd?.play('open', { room: this, at: V(0, 1.4, this.H.HZ), gain: .9 }); }

  // ---------------------------------------------------------------- the second time you are in this room you know how big it is
  arrive() {
    this.phase = 2; this.giant.visible = false; this.sitter.visible = false; this.bigDoor.visible = false; this.beyond.visible = false; this.cover.visible = false; this.doorLight = 0; this.gateSeg.off = true; this.gateWant = 1.9;
    this.doors.front.open = false; if (this.front) { this.front.set(0); this.front.want = 0; this.front.ga.visible = this.front.gb.visible = false; this.front.solidA.off = true; } this.leaf2.visible = true; this.leafSeg.off = false; this.open2 = this.want2 = 0;
    this.toyWant = 1; const c = G.cues.find((q) => q[1] === 'visit'); this.ghostT = c ? c[0] - .55 : 0; this.ghost.visible = G.rec.length > 10; this.ghostDone = false; this.played = new Set();
  }
  again() {                                         // back to how it was
    this.phase = 1; this.letIn = false; this.knocked = this.saw = false; this.giant.visible = false; this.sitter.visible = true; this.bigDoor.visible = true; this.cover.visible = true; this.setBigDoor(0); this.cover.visible = true; this.bigWant = 0; this.gateSeg.off = false; this.gateWant = 0; this.toyWant = 0; this.ghost.visible = false;
    if (this.front) { this.front.ga.visible = this.front.gb.visible = true; this.front.set(0); this.front.want = 0; this.front.solidA.off = false; } this.leaf2.visible = false; this.leafSeg.off = true; this.last.reset(); this.nextBlink = 16; this.blinks = 0; G.rec = []; G.cues = []; G.recT = 0; this.beats.stop(); this.house.stop();
  }
  sizeAt(z) { const a = 12.3, b = 37; const t = clamp((z - a) / (b - a), 0, 1); const k = t * t * (3 - 2 * t); return Math.exp(Math.log(this.E.K) * (k * .72 + t * .28)); }
  walked(p, dt) {
    if (this.phase !== 2) return; const s = p.p.z > 12.3 ? this.sizeAt(p.p.z) : 1; if (Math.abs(p.size - s) > 1e-4) p.size = s;
  }
  bound(p, R) {
    if (this.phase === 2 && p.z > 11.6) { const w = lerp(.36, 34, Math.pow(clamp((p.z - 12) / 34, 0, 1), 1.25)); p.x = clamp(p.x, -w, w); p.z = Math.min(p.z, this.doors.nursery.open ? 60 : 47 - R); if (p.z > 46.2) p.x = clamp(p.x, -2.8, 2.8); }
  }
  before(cam, depth) {
    const pl = G.player; const mine = pl && pl.room === this; this.me.visible = !!(mine && depth > 0 && this.phase === 2 && false);
    this.last.before(cam, depth);
  }

  shadows(gfx) {
    if (this.last.hidden) { this.shL.on.value = this.shD.on.value = this.shG.on.value = 0; this.me.g.visible = false; this.last.shadows(gfx); return; }
    const p = G.player; if (!p || p.room !== this) { this.shL.on.value = this.shD.on.value = this.shG.on.value = 0; return; }
    const s = p.size, me = this.me; me.visible = !this.last.seated; me.pose(p.p, p.yaw, p.pitch, { phase: p.phase, speed: p.speed, scale: s, crouch: p.crouch, dt: G.dt }); const mid = V(p.p.x, p.p.y + 1.0 * s, p.p.z);
    const hide = [this.sitter.g, this.giant.g, this.ghost.g]; const vis = hide.map((g) => g.visible); const only = (g) => { hide.forEach((q) => { q.visible = q === g; }); me.g.visible = g === me.g; };
    if (this.lampK.value > .01) { const near = this.ghost.visible && this.phase === 2 && s > 1.5 ? this.ghost.g : me.g; const at = near === me.g ? mid : V(this.ghost.g.position.x, 1, this.ghost.g.position.z); only(near); this.shL.draw(gfx, this.scene, this.lampP, at, 1.25 * (near === me.g ? s : 1), 60, .15); this.shL.on.value = near === me.g && s > 1.5 ? 0 : 1; }
    if (this.doorLight > .003) {
      const src = V(0, 21, 58); if (s < 2) { only(me.g); this.shD.draw(gfx, this.scene, src, mid, 1.3, 90, 1); this.shD.on.value = 1; } else this.shD.on.value = 0;
      const big = this.phase === 1 ? (vis[1] ? this.giant.g : null) : (s > 2 ? me.g : null); if (big) { only(big); const q = big.position; this.shG.draw(gfx, this.scene, src, V(q.x, q.y + 1.0 * big.scale.x, q.z), 1.35 * big.scale.x, 90, 1); this.shG.on.value = 1; } else this.shG.on.value = 0;
    } else this.shD.on.value = this.shG.on.value = 0;
    hide.forEach((g, i) => { g.visible = vis[i]; }); me.g.visible = false;
  }

  tick(dt, view) {
    const T = this.T_ = (this.T_ || 0) + dt, e = view.eye, pl = G.player, here = view.here;
    const rk = Math.sin(T * 1.15) * .10 * (1 + .3 * Math.sin(T * .13)); this.rocker.rotation.set(rk, Math.PI * 1.27, 0);
    this.lid = this.lidWant > this.lid ? Math.min(this.lidWant, this.lid + dt * 9) : Math.max(this.lidWant, this.lid - dt * 6.5);
    for (const b of this.blinds) { b.scale.y = Math.max(.0001, this.lid); b.visible = this.lid > .001; b.updateMatrixWorld(true); }
    this.grass.group.visible = !(this.last.inside && this.last.seated); if (this.grass.group.visible) this.grass.tick(e, view.dir, view.size || 1);
    const k = this.doorLight; this.light.u.uLw2.value.setScalar(k * .95); this.uDD.value = k * 1.15; this.treeU.uDoorK.value = k * .6;
    // whoever is in there comes to the door once there is a hall to come through
    if (this.letIn && this.front && G.rooms.hall?.ready) { this.letIn = false; this.front.open(1); G.cues.push([G.recT, 'open']); G.snd?.play('open', { room: this, at: V(0, 1.6, this.H.HZ), gain: .9 }); }
    this.beats.tick(dt); this.house.tick(dt); this.front?.tick(dt);
    // the ground shakes a little when something that size puts its foot down
    this.jolt = ease(this.jolt || 0, 0, 5, dt); this.shake = this.jolt > .004 && here ? (this.shakeV ||= V()).set(Math.sin(T * 61) * .012, Math.sin(T * 83) * .02, 0).multiplyScalar(this.jolt * (pl?.size || 1)) : null;
    this.toy = ease(this.toy ?? 0, this.toyWant || 0, 1.2, dt); const q = this.toy; this.toyL.u.uLw0.value.set(lerp(.012, .26, q), lerp(.016, .30, q), lerp(.026, .36, q)); this.toyL.u.uLw1.value.setScalar(k * .8); const sz = here ? pl.size : 1; this.light.u.uLw0.value.set(.050, .066, .098).multiplyScalar(1 + .9 * smooth(1.5, 9, sz));
    this.gate_.rotation.y = this.gateA = ease(this.gateA || 0, this.gateWant || 0, 2.2, dt);
    if (this.phase === 1) this.first(dt, e, here); else this.second(dt, e, here);
    this.last.tick(dt, view);
  }

  first(dt, e, here) {
    const pl = G.player, H = this.H;
    // whoever is in the chair looks about the way you do with a mouse
    const S = this.sit; S.next -= dt; if (S.next < 0) { S.next = .35 + Math.random() * 2.4; const big = Math.random() < .25; S.ty = Math.PI + (Math.random() - .5) * (big ? 1.0 : .34); S.tp = (Math.random() - .5) * .16 + .02; }
    S.yaw = ease(S.yaw, S.ty, 11, dt); S.pitch = ease(S.pitch, S.tp, 11, dt); this.sitter.pose(V(0, H.Y0, -1.08), S.yaw, S.pitch, { sit: 1, dt, lid: this.lid > .02 ? this.lid : null });
    if (here) {
      G.recT += dt; if (!G.rec.length || G.recT - G.rec[G.rec.length - 1][0] > .05) G.rec.push([G.recT, pl.p.x, pl.p.y, pl.p.z, pl.yaw, pl.pitch, pl.speed, pl.crouch]);
      // it blinks. Once, and only if you happen to be looking
      const d = Math.hypot(e.x, e.z - H.HZ), look = pl.dir.dot(V(-e.x, 1.6 - e.y, H.HZ - e.z).normalize()); this.nextBlink -= dt; if (this.nextBlink < 0 && look > .9 && d > 3 && d < 9 && e.z > H.HZ + 1) { this.nextBlink = 24 + Math.random() * 20; this.wink(); }
      // you are at the door: the other door
      if (!this.saw && pl.p.z > H.HZ && pl.p.z < H.HZ + 2.7 && Math.abs(pl.p.x) < 1.5 && Math.abs(wrap(pl.yaw)) < .7) { this.waitDoor = (this.waitDoor || 0) + dt; if (this.waitDoor > .7) this.visit(); } 
    }
    if (this.saw) {
      const w = this.bigWant; let a = this.bigA || 0; if (w > a) a = Math.min(w, a + dt * (.18 + a * 1.1)); else if (w < a) a = Math.max(0, a - dt * (.35 + .9 * Math.sin(Math.min(1, a / 1.15) * 3))); if (a !== this.bigA) this.setBigDoor(a);
      if (this.giant.visible) {
        this.visitT = (this.visitT || 0) + dt; const t = smooth(0, 3.1, this.visitT), to = V(-11.5, this.E.room[4], 28.5), fr = V(1.5, this.E.room[4], 55); const was = this.giantAt.clone(); this.giantAt.lerpVectors(fr, to, t); const sp = was.distanceTo(this.giantAt) / Math.max(dt, .001) / this.E.K; const f = Math.atan2(-(e.x - this.giantAt.x), -(e.z - this.giantAt.z)); const dy = (e.y - (this.giantAt.y + 1.62 * this.E.K)) / Math.hypot(e.x - this.giantAt.x, e.z - this.giantAt.z);
        this.giantYaw = this.giantYaw + wrap(f - this.giantYaw) * (1 - Math.exp(-dt * .9)); this.giant.pose(this.giantAt, this.giantYaw, Math.atan(dy) * .9, { speed: sp * 1.0, scale: this.E.K, dt });
      }
    } else this.setBigDoor(0), this.cover.visible = true;
  }
  wink() { this.lidWant = 1; setTimeout(() => { this.lidWant = 0; }, 130); G.snd?.play('blink', { room: this, at: V(0, 1.4, this.H.HZ), gain: .5 }); }

  second(dt, e, here) {
    const H = this.H, pl = G.player;
    if (this.ghost.visible) {
      this.ghostT += dt; const R = G.rec, t = this.ghostT; let i = this.gi || 0; if (!R[i] || R[i][0] > t) i = 0; while (i < R.length - 2 && R[i + 1][0] < t) i++; this.gi = i; const a = R[i], b = R[Math.min(R.length - 1, i + 1)], u = clamp((t - a[0]) / Math.max(.001, b[0] - a[0]), 0, 1);
      const at = V(lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)); this.ghost.pose(at, a[4] + wrap(b[4] - a[4]) * u, lerp(a[5], b[5], u), { speed: lerp(a[6], b[6], u), crouch: lerp(a[7], b[7], u), dt });
      for (const c of G.cues) if (c[0] < t && !this.played.has(c)) { this.played.add(c); const at2 = V(0, 1.6, H.HZ); if (c[1] === 'knock') { KNOCK.forEach((q) => setTimeout(() => G.snd?.knock({ room: this, at: at2, gain: .8 }), q * 1000)); } if (c[1] === 'open' && !this.last.inside) { this.want2 = 1.7; G.snd?.play('open', { room: this, at: at2, gain: .7 }); } }
      if (t > R[R.length - 1][0] + .02 || (at.z < H.HZ - .02 && Math.abs(at.x) < 1)) { this.ghost.visible = false; this.ghostDone = true; if (!this.last.inside) setTimeout(() => { if (!this.last.inside && Math.hypot(pl.p.x, pl.p.z - H.HZ) > 1.3) this.want2 = 0; }, 900); }
    }
    const o = this.open2; this.open2 = ease(o, this.want2, 3.0, dt); if (this.want2 === 0 && this.open2 < .012) { if (o > .012) G.snd?.play('shut', { room: this, at: V(0, 1.2, H.HZ), gain: .8 }); this.open2 = 0; } if (!this.last.hidden) this.leaf2.rotation.y = Math.PI - this.open2; this.leafSeg.off = this.open2 > .6;
  }
}
