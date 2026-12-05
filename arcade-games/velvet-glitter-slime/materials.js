import * as THREE from './vendor/three.module.js';
import {assetURL} from './assets.js';

// Photographic walnut/wool maps: Poly Haven CC0. See assets/materials/PROVENANCE.md.
// Cut stone and brushed metal are intentionally subtle original procedural maps;
// a photographed tile pattern would be incorrect on these solid sculptural pieces.
export const GARDEN_MATERIAL_COLORS = Object.freeze({
  porcelain: '#faf6ed', rail: '#ffffff', glass: '#39403e', gold: '#b3a17e'
});

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CLOTH_REPEAT = [3, 4];
function hash(x, y, seed = 71) {
  let n = Math.imul(x + seed, 374761393) ^ Math.imul(y - seed, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  return (hash(ix, iy) * (1 - fx) + hash(ix + 1, iy) * fx) * (1 - fy) +
    (hash(ix, iy + 1) * (1 - fx) + hash(ix + 1, iy + 1) * fx) * fy;
}

// Periodic mineral noise keeps the stone maps seamless even on long shelves.
function mineralNoise(x, y, period) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const wrap = v => ((v % period) + period) % period;
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const h = (xx, yy) => hash(wrap(xx), wrap(yy), 239);
  return (h(ix, iy) * (1 - fx) + h(ix + 1, iy) * fx) * (1 - fy) +
    (h(ix, iy + 1) * (1 - fx) + h(ix + 1, iy + 1) * fx) * fy;
}

function configure(texture, color = false, repeat = [1, 1]) {
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(...repeat);
  texture.anisotropy = 8;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function fallbackPack(kind, textures) {
  const size = kind === 'stone' ? 512 : 256;
  const color = new Uint8Array(size * size * 4), rough = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(size * size * 4), heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, k = i * 4, fine = hash(x, y), cloud = noise(x / 24, y / 24);
    let rgb, h, r;
    if (kind === 'stone') {
      const u = x / size, v = y / size;
      const broad = mineralNoise(u * 4, v * 4, 4), mineral = mineralNoise(u * 16, v * 16, 16);
      const dust = mineralNoise(u * 128, v * 128, 128);
      const strata = Math.pow(.5 + .5 * Math.sin(v * Math.PI * 6 + broad * 3 + mineral), 18);
      const grain = (broad - .5) * 15 + (mineral - .5) * 9 + (dust - .5) * 4 - strata * 3;
      const pore = fine > .997 ? 5 : 0;
      rgb = [229 + grain - pore, 224 + grain - pore, 212 + grain * .88 - pore];
      h = .5 + (dust - .5) * .013 + (fine - .5) * .005 - pore * .0004;
      r = 205 + broad * 22 + mineral * 10;
    } else if (kind === 'walnut') {
      const line = Math.sin(x * .37 + noise(x / 43, y / 85) * 7), grain = line * 8 + (fine - .5) * 5;
      rgb = [126 + grain, 94 + grain * .8, 67 + grain * .65];
      h = .5 + line * .008 + (fine - .5) * .006; r = 154 + cloud * 24;
    } else if (kind === 'felt') {
      const weave = Math.sin(x * Math.PI / 2) * Math.sin(y * Math.PI / 2);
      const grain = (fine - .5) * 8 + weave * 4;
      rgb = [139 + grain, 140 + grain, 137 + grain];
      h = .5 + weave * .022 + (fine - .5) * .009; r = 235 + fine * 16;
    } else {
      // Brushing lives mainly in roughness; strong albedo columns looked like
      // flashing bars on the flat caps at phone resolution.
      const stripe = hash(x, 0) - .5, grain = stripe * 1.5 + (fine - .5) * .5;
      rgb = [235 + grain, 235 + grain, 232 + grain];
      h = .5 + stripe * .0015 + (fine - .5) * .0004;
      r = 200 + stripe * 6 + (fine - .5) * 2;
    }
    color[k] = clamp(rgb[0], 0, 255); color[k + 1] = clamp(rgb[1], 0, 255); color[k + 2] = clamp(rgb[2], 0, 255); color[k + 3] = 255;
    rough[k] = rough[k + 1] = rough[k + 2] = clamp(r, 0, 255); rough[k + 3] = 255; heights[i] = h;
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const at = (xx, yy) => heights[((yy + size) % size) * size + ((xx + size) % size)];
    const nx = -(at(x + 1, y) - at(x - 1, y)) * 4, ny = -(at(x, y + 1) - at(x, y - 1)) * 4;
    const inv = 1 / Math.hypot(nx, ny, 1), k = (y * size + x) * 4;
    normal[k] = (nx * inv * .5 + .5) * 255; normal[k + 1] = (ny * inv * .5 + .5) * 255; normal[k + 2] = (inv * .5 + .5) * 255; normal[k + 3] = 255;
  }
  const repeat = kind === 'felt' ? CLOTH_REPEAT : [1, 1];
  const make = (data, srgb) => {
    const t = configure(new THREE.DataTexture(data, size, size, THREE.RGBAFormat), srgb, repeat);
    textures.add(t); return t;
  };
  return { map: make(color, true), normalMap: make(normal, false), roughnessMap: make(rough, false) };
}

function feltShader(material) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGardenWorld;');
    shader.vertexShader = shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvGardenWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vGardenWorld;
      float gardenHash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float gardenNoise(vec2 p) {
        vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(gardenHash(i),gardenHash(i+vec2(1.,0.)),f.x),mix(gardenHash(i+vec2(0.,1.)),gardenHash(i+vec2(1.,1.)),f.x),f.y);
      }
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      // Very slight direction-of-pile variation; the close detail is real wool.
      diffuseColor.rgb *= .975 + .045 * gardenNoise(vGardenWorld.xz * vec2(2.5,.75));
    `);
    // Keep roughnessmap_fragment intact for the owner's local wet-trail overlay.
  };
  material.customProgramCacheKey = () => 'table-felt-v2';
}

export function createGardenMaterials() {
  const textures = new Set();
  const cloth = fallbackPack('felt', textures), wood = fallbackPack('walnut', textures);
  const stone = fallbackPack('stone', textures), metal = fallbackPack('metal', textures);
  const materials = {
    velvet: new THREE.MeshPhysicalMaterial({ color: 0x8b9e94, ...cloth, roughness: .98, metalness: 0,
      normalScale: new THREE.Vector2(.075, .075), sheen: .24, sheenColor: new THREE.Color(0xc0cdc4), sheenRoughness: .92 }),
    rail: new THREE.MeshPhysicalMaterial({ color: GARDEN_MATERIAL_COLORS.rail, ...wood, roughness: .68, metalness: 0,
      normalScale: new THREE.Vector2(.09, .09), clearcoat: .20, clearcoatRoughness: .52 }),
    porcelain: new THREE.MeshPhysicalMaterial({ color: GARDEN_MATERIAL_COLORS.porcelain, ...stone, roughness: .78, metalness: 0,
      normalScale: new THREE.Vector2(.10, .10), clearcoat: .025, clearcoatRoughness: .60 }),
    satin: new THREE.MeshPhysicalMaterial({ color: 0xc9cbc7, ...metal, roughness: .66, metalness: .92,
      normalScale: new THREE.Vector2(.025, .015), anisotropy: .12, anisotropyRotation: 0 }),
    ceramic: new THREE.MeshPhysicalMaterial({ color: 0xe9e5db, normalMap: stone.normalMap, roughnessMap: stone.roughnessMap,
      roughness: .43, metalness: 0, normalScale: new THREE.Vector2(.025, .025), clearcoat: .30, clearcoatRoughness: .30 }),
    glass: new THREE.MeshPhysicalMaterial({ color: GARDEN_MATERIAL_COLORS.glass, ...stone, roughness: .81, metalness: 0,
      normalScale: new THREE.Vector2(.10, .10), clearcoat: .025, clearcoatRoughness: .65 }),
    gold: new THREE.MeshStandardMaterial({ color: GARDEN_MATERIAL_COLORS.gold, roughness: .53, metalness: .87, side: THREE.DoubleSide }),
    inset: new THREE.MeshStandardMaterial({ color: 0x26332e, roughness: .91, metalness: 0 }),
    seam: new THREE.MeshStandardMaterial({ color: 0x20150f, roughness: .91, metalness: 0 }),
    ivory: new THREE.MeshStandardMaterial({ color: 0xc9c1a8, roughness: .46, metalness: .07 })
  };
  // Semantic aliases let an authored assembly choose a coherent material family.
  materials.stone = materials.porcelain;
  materials.wood = materials.rail;
  materials.metal = materials.satin;
  feltShader(materials.velvet);
  materials.rail.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vec3(.65,.58,.50);');
  };
  materials.rail.customProgramCacheKey = () => 'oiled-walnut-v2';
  let disposed = false;
  const requests = [];
  // TextureLoader depends on Image/document. The same module is safe in the Node
  // collision/cleanup harness, which deliberately retains the finite fallbacks.
  if (typeof document !== 'undefined' && typeof Image !== 'undefined') {
    const loader = new THREE.TextureLoader();
    for (const [prefix, material, repeat] of [['felt', materials.velvet, CLOTH_REPEAT], ['walnut', materials.rail, [1, 1]]]) {
      for (const [suffix, slot, srgb] of [['color', 'map', true], ['normal', 'normalMap', false], ['roughness', 'roughnessMap', false]]) {
        requests.push(new Promise(resolve => {
          loader.load(assetURL(`./assets/materials/${prefix}-${suffix}.webp`), texture => {
            if (disposed) { texture.dispose(); resolve(false); return; }
            configure(texture, srgb, repeat); textures.add(texture); material[slot] = texture; material.needsUpdate = true; resolve(true);
          }, undefined, () => resolve(false));
        }));
      }
    }
  }
  return {
    materials, ready: Promise.all(requests),
    disposeTextures() { disposed = true; for (const texture of textures) texture.dispose(); textures.clear(); }
  };
}
