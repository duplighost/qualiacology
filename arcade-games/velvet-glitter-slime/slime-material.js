import * as THREE from './vendor/three.module.js';
// Original Velvet / Glitter Slime pigment and physical-material implementation.
export function createSlimeMaterial(sharedUniforms = {}) {
  const u = {
    uPigmentA: sharedUniforms.uPigmentA || { value: new THREE.Color('#6925d9') },
    uPigmentB: sharedUniforms.uPigmentB || { value: new THREE.Color('#e826a4') },
    uPigmentC: sharedUniforms.uPigmentC || { value: new THREE.Color('#234fea') },
    uSlimeTime: sharedUniforms.uSlimeTime || { value: 0 }
  };
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.105,
    metalness: 0,
    transmission: 0.40,
    thickness: 1.25,
    ior: 1.38,
    attenuationColor: new THREE.Color('#a58be7'),
    attenuationDistance: 3.6,
    clearcoat: 1,
    clearcoatRoughness: 0.075,
    iridescence: 0.20,
    iridescenceIOR: 1.28,
    iridescenceThicknessRange: [170, 390],
    specularIntensity: 1,
    envMapIntensity: 0.85,
    side: THREE.FrontSide,
    dithering: true
  });
  material.userData.slimeUniforms = u;
  material.customProgramCacheKey = () => 'advected-glitter-slime-v1';
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 materialCoord;
        varying vec3 vSlimeCoord;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSlimeCoord = materialCoord;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vSlimeCoord;
        uniform vec3 uPigmentA;
        uniform vec3 uPigmentB;
        uniform vec3 uPigmentC;
        uniform float uSlimeTime;
        float slimeHash(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }
        float slimeNoise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float z0 = mix(mix(slimeHash(i), slimeHash(i + vec3(1,0,0)), f.x),
                         mix(slimeHash(i + vec3(0,1,0)), slimeHash(i + vec3(1,1,0)), f.x), f.y);
          float z1 = mix(mix(slimeHash(i + vec3(0,0,1)), slimeHash(i + vec3(1,0,1)), f.x),
                         mix(slimeHash(i + vec3(0,1,1)), slimeHash(i + vec3(1,1,1)), f.x), f.y);
          return mix(z0, z1, f.z);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 mp = vSlimeCoord * 1.08;
        float mn = slimeNoise(mp * 1.22 + vec3(2.7, 4.1, 8.4));
        float mf = slimeNoise(mp * 3.4 + vec3(6.1, 2.9, 1.3));
        vec3 mq = mp + 0.34 * vec3(
          sin(mp.z * 2.2 + mp.y + mn * 3.2),
          sin(mp.x * 1.8 + mp.z * 1.4),
          cos(mp.x * 2.0 - mp.y * 1.3 + mn * 2.7));
        float marblePhase = (mq.x + mq.z * 0.58) * 4.2
          + 2.9 * sin(mq.z * 1.35 + mq.y * 2.1) + mn * 3.0;
        float magentaBand = smoothstep(-0.04, 0.76, sin(marblePhase));
        float cobaltBand = smoothstep(-0.08, 0.80, sin(marblePhase + 2.15));
        vec3 pigment = mix(uPigmentA, uPigmentC, cobaltBand * 0.91);
        pigment = mix(pigment, uPigmentB, magentaBand * 0.89);
        // The fine pale seams are thin layers of uncoloured gel between pigments.
        float seam = pow(0.5 + 0.5 * sin(marblePhase * 2.12 + mf * 1.7), 19.0);
        pigment = mix(pigment, sqrt(pigment) * 1.12, seam * 0.12);
        diffuseColor.rgb *= pigment;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor *= 0.86 + 0.30 * mf;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // A faint body tint retains pigment depth under the ultraviolet rims.
        totalEmissiveRadiance += pigment * 0.016;`);
    material.userData.shader = shader;
  };
  return material;
}
