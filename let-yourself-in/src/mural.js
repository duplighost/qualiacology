// A picture on a wall that is not sure whether it is flat. depth 0 = printed; 1 = you could walk into it.
// In between the scene is drawn from an eye part of the way from the painter's to yours, so the parallax comes in slowly.
import * as THREE from 'three';
import { G } from './g.js';
import { effect, surface } from './mats.js';

export class Mural {
  constructor(portal, spot, px = 2048) {
    this.p = portal; this.spot = new THREE.Vector3(...spot); const h = Math.round(px * portal.h / portal.w);
    this.rt = new THREE.WebGLRenderTarget(px, h, { type: THREE.HalfFloatType, depthBuffer: true, stencilBuffer: true, samples: 4, resolveDepthBuffer: false, resolveStencilBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }); this.rt.texture.anisotropy = 4;
    this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = false; this.cam.matrixWorldAutoUpdate = false; this.t = { value: this.rt.texture }; this.e = new THREE.Vector3(); this.m = new THREE.Matrix4();
  }
  // given back when nobody can see it. If somebody looks after all, it is painted again the frame after
  watch(mesh) { mesh.onBeforeRender = () => { this.asked = true; }; }
  let_go() { this.rt.dispose(); this.gone = true; this.asked = false; }
  draw(gfx, eye, depth) {
    this.gone = false;
    const p = this.p, c = this.cam, B = p.to.room; const e = this.e.copy(this.spot).lerp(eye, depth).applyMatrix4(p.inv); e.z = Math.max(.25, e.z);        // in the frame of the wall: x right, y up, z out of it
    c.projectionMatrix.makePerspective(-p.w / 2 - e.x, p.w / 2 - e.x, p.h - e.y, -e.y, e.z, 140); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.near = e.z; c.far = 140;
    this.m.makeTranslation(e.x, e.y, e.z); c.matrixWorld.copy(p.warp).multiply(p.frame).multiply(this.m); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    const was = p.to.open; p.to.open = false; gfx.world(B, c, this.rt); p.to.open = was; gfx.r.setRenderTarget(null);
  }
}

// ink on paper
export const PRINT = `
  vec3 inkOn(vec3 f, vec2 m, vec3 paper, float expo){ float L=1.-exp(-dot(f,vec3(.30,.58,.12))*expo); L=pow(L,.85);
    float w=.0045*sin(m.x*31.+3.*sin(m.y*7.))+.003*sin(m.x*83.), per=.0125; float ph=(m.y+w)/per, aa=fwidth(ph); float ln=abs(fract(ph)-.5)*2.; float ph2=(m.x*.72+m.y*.70+w)/per; float l2=abs(fract(ph2)-.5)*2.;
    float t=smoothstep(.78,.30,L), d=smoothstep(.42,.10,L); float k=1.-smoothstep(.55,1.4,aa);
    float h1=mix(t*.62, smoothstep(-.12,.12,t*1.12-ln), k), h2=mix(d*.75, smoothstep(-.12,.12,d*1.05-l2), k);
    vec3 a=mix(paper, vec3(.36,.44,.33), h1*.62); a=mix(a, vec3(.10,.165,.125), h2*.86); return a*(.97+.05*sin(m.x*900.)*sin(m.y*900.)*k); }`;
// oil on canvas
export const PAINT = `
  vec3 oilOn(sampler2D t, vec2 q, vec2 m, float flatness){ vec3 s=vec3(0.); float n=vnoise(vec3(m*2.3,1.))*6.28; vec2 d=vec2(cos(n),sin(n)); float w=0.;
      for(int i=-3;i<=3;i++){ vec2 j=(vec2(vnoise(vec3(m*34.,3.)),vnoise(vec3(m*34.,7.)))-.5)*.016; float k=1.-abs(float(i))*.22; s+=textureLod(t,q+(d*float(i)*.0034+j*.55)*flatness,1.2*flatness).rgb*k; w+=k; } s/=w;
      float br=vnoise(vec3(dot(m,d)*18.,dot(m,vec2(-d.y,d.x))*130.,2.))-.5; float crk=smoothstep(.035,.0,abs(vnoise(vec3(m*15.,9.))-.5)-.002)*smoothstep(.45,.62,vnoise(vec3(m*2.,4.))); return s*(1.+br*.42*flatness)*(1.-.30*crk*flatness); }`;
