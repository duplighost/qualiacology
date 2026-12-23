// A lawn that is also a rug. Two sizes of tuft: fine ones round your feet, coarse ones to the edge.
import * as THREE from 'three';
import { effect } from './mats.js';

function tuft(size, n, wide, seed) {
  const pos = [], root = [], idx = []; let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const x = (r() - .5) * size, z = (r() - .5) * size, a = r() * 6.283, h = .055 + .075 * r() * r() + .02 * r(), w = wide * (.7 + .6 * r()), lean = (.25 + .9 * r()) * h, la = a + 1.57 + (r() - .5) * 1.4, t = r();
    const cx = Math.cos(a) * w, cz = Math.sin(a) * w, lx = Math.cos(la) * lean, lz = Math.sin(la) * lean; const b = pos.length / 3;
    const v = (px, py, pz, k) => { pos.push(px, py, pz); root.push(x, z, k, t); };
    v(x - cx, 0, z - cz, 0); v(x + cx, 0, z + cz, 0); v(x - cx * .7 + lx * .35, h * .6, z - cz * .7 + lz * .35, .6); v(x + cx * .7 + lx * .35, h * .6, z + cz * .7 + lz * .35, .6); v(x + lx, h, z + lz, 1);
    idx.push(b, b + 1, b + 3, b, b + 3, b + 2, b + 2, b + 3, b + 4);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('root', new THREE.Float32BufferAttribute(root, 4)); g.setIndex(idx); return g;
}

export class Grass {
  // spots: [x, z] centres of 2 m squares; maps = the ground's baked light, one per layer
  constructor(light, spots, maps, frame, { code = '', uniforms = {}, tint = [.06, .115, .035], fine = 900, coarse = 230, near = 8.5, extra = '' } = {}) {
    const mk = (g, isFine) => effect(light, {
      side: THREE.DoubleSide, defines: { FINE: isFine ? 1 : 0, NL: maps.length }, uniforms: {
        uNear: { value: near }, uK: { value: 1 }, uT: { value: new THREE.Vector3(...tint) }, uG: { value: new THREE.Vector3(...frame) }, uMaps: { value: maps }, uLw: { value: [light.u.uLw0.value, light.u.uLw1.value, light.u.uLw2.value] }, ...uniforms },
      vs: `in vec4 root; in vec2 spot; out vec4 vR; out vec2 vG; uniform float uNear, uK; uniform vec3 uG;
        float hh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
        ${extra}
        void main(){ vec2 c = spot; float a = floor(hh(spot)*4.)*1.5708; mat2 R = mat2(cos(a),sin(a),-sin(a),cos(a));
          vec2 rt = R*root.xy + c; vec3 p = position; vec2 d = R*(p.xz-root.xy);
          float h = 1.; ${code}
          float dist = length(uCam.xz-rt)/uK;
          #if FINE
            h *= 1.-smoothstep(uNear*.62, uNear, dist);
          #else
            d *= 1.+min(2.2, dist*.05);
          #endif
          float k = root.z; vec2 w = vec2(sin(uTime*1.3+rt.x*.55+rt.y*.3), cos(uTime*1.05+rt.y*.6))*.012 + vec2(sin(uTime*3.1+rt.x*2.7), cos(uTime*2.7+rt.y*3.1))*.0035;
          vW = vec3(rt.x + d.x*h + w.x*k*k, p.y*h, rt.y + d.y*h + w.y*k*k); vN = vec3(0,1,0); vUv = vec2(0.); vR = vec4(root.zw, h, dist); vG = vec2((rt.x-uG.x)/uG.z, 1.-(rt.y-uG.y)/uG.z);
          gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); if(h<.02) gl_Position = vec4(2.,2.,2.,1.); }`,
      fs: `in vec4 vR; in vec2 vG; uniform vec3 uT; uniform sampler2D uMaps[NL]; uniform vec3 uLw[3];
        vec3 dec(vec3 e){ vec3 x=min(e*e,.996); return x/(1.-x); }
        void main(){ CLIP vec3 l = dec(texture(uMaps[0],vG).rgb)*uLw[0];
          #if NL>1
            l += dec(texture(uMaps[1],vG).rgb)*uLw[1]*LAMPSH;
          #endif
          #if NL>2
            l += dec(texture(uMaps[2],vG).rgb)*uLw[2]*DOORSH;
          #endif
          float k = vR.x; vec3 c = uT*(.65+.7*vR.y)*mix(vec3(.8,.95,.9),vec3(1.25,1.12,.75),vR.y*k); c *= .28+1.1*k; o = vec4(mix(c*l*1.35, uFog.rgb, fogAt(vW)), 1.); }`.replace('LAMPSH', uniforms.uShOL ? 'shL(vW)' : '1.').replace('DOORSH', uniforms.uShOD ? 'shD(vW)*shG(vW)' : '1.'),
    });
    this.near = near; this.spots = spots; this.group = new THREE.Group(); this.sets = [];
    for (const [g, fineSet, max] of [[tuft(2, fine, .0065, 11), true, 110], [tuft(2, coarse, .012, 77), false, spots.length]]) {
      const ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; for (const k in g.attributes) ig.setAttribute(k, g.attributes[k]);
      const at = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); at.setUsage(THREE.DynamicDrawUsage); ig.setAttribute('spot', at);
      const m = new THREE.Mesh(ig, mk(ig, fineSet)); m.frustumCulled = false; this.group.add(m); this.sets.push({ ig, at, max, fine: fineSet, m });
    }
  }
  // called once per frame with the main eye; other views reuse the same choice
  tick(eye, dir, size = 1) {
    for (const s of this.sets) {
      let n = 0; const R = this.near * size + 1.5; s.m.material.uniforms.uK.value = size;
      if (!(s.fine && size > 2.2)) for (const [x, z] of this.spots) {
        const dx = x - eye.x, dz = z - eye.z; if (s.fine && dx * dx + dz * dz > R * R) continue; if (dx * dir.x + dz * dir.z < -4 * size - 2 && !this.all) continue; if (n >= s.max) break; s.at.array[n * 2] = x; s.at.array[n * 2 + 1] = z; n++;
      }
      s.ig.instanceCount = n; s.at.needsUpdate = true;
    }
  }
}
