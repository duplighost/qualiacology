const STAGE_DEFINITIONS = [
  {
    id: 'glass-causeway',
    title: 'GLASS CAUSEWAY',
    subtitle: 'THE FIRST PATH IS NEVER THE ONLY ONE',
    boss: 'auditor',
    bossName: 'THE AUDITOR',
    environment: 'prismatic-viaduct',
    palette: {
      background: [0.012, 0.025, 0.07],
      fog: [0.06, 0.15, 0.25],
      primary: [0.52, 0.9, 1.0],
      secondary: [0.18, 0.48, 0.82],
      accent: [1.0, 0.78, 0.25],
      danger: [1.0, 0.18, 0.12],
      neutral: [0.76, 0.86, 0.95],
    },
    moduleKinds: ['glass-arch', 'prism-pylon', 'sun-rail', 'floating-slab', 'lens-gate'],
    fogNear: 20,
    fogFar: 86,
    bloom: 0.72,
    music: { tempo: 132, root: 48, scale: [0, 3, 5, 7, 10], pulse: 'glass' },
  },
  {
    id: 'verdigris-works',
    title: 'VERDIGRIS WORKS',
    subtitle: 'EVERY MACHINE HAS A MOMENT IT REFUSES',
    boss: 'furnace-warden',
    bossName: 'FURNACE WARDEN',
    environment: 'copper-pressure-foundry',
    palette: {
      background: [0.045, 0.018, 0.012],
      fog: [0.15, 0.065, 0.025],
      primary: [0.22, 0.93, 0.62],
      secondary: [0.08, 0.44, 0.34],
      accent: [1.0, 0.54, 0.08],
      danger: [1.0, 0.1, 0.035],
      neutral: [0.55, 0.46, 0.34],
    },
    moduleKinds: ['copper-turbine', 'pressure-piston', 'furnace-frame', 'chain-vault', 'valve-halo'],
    fogNear: 18,
    fogFar: 76,
    bloom: 0.48,
    music: { tempo: 144, root: 43, scale: [0, 2, 5, 7, 9], pulse: 'forge' },
  },
  {
    id: 'rain-orchard',
    title: 'RAIN ORCHARD',
    subtitle: 'GROWTH IS A FORM OF ESCAPE',
    boss: 'choir-serpent',
    bossName: 'CHOIR SERPENT',
    environment: 'storm-suspended-garden',
    palette: {
      background: [0.008, 0.035, 0.045],
      fog: [0.03, 0.17, 0.16],
      primary: [0.5, 1.0, 0.52],
      secondary: [0.08, 0.55, 0.46],
      accent: [0.98, 0.42, 0.82],
      danger: [1.0, 0.2, 0.52],
      neutral: [0.55, 0.78, 0.7],
    },
    moduleKinds: ['orchard-rib', 'petal-wheel', 'rain-spire', 'root-bridge', 'seed-crown'],
    fogNear: 16,
    fogFar: 72,
    bloom: 0.64,
    music: { tempo: 150, root: 50, scale: [0, 2, 3, 7, 9], pulse: 'rain' },
  },
  {
    id: 'blackwater-relay',
    title: 'BLACKWATER RELAY',
    subtitle: 'THE DARK DOES NOT MAKE THE ROUTE SMALLER',
    boss: 'floodlight',
    bossName: 'THE FLOODLIGHT',
    environment: 'submerged-signal-trench',
    palette: {
      background: [0.002, 0.008, 0.016],
      fog: [0.008, 0.045, 0.07],
      primary: [0.12, 0.82, 1.0],
      secondary: [0.035, 0.28, 0.5],
      accent: [0.9, 1.0, 0.45],
      danger: [1.0, 0.32, 0.08],
      neutral: [0.28, 0.48, 0.6],
    },
    moduleKinds: ['relay-ring', 'flood-beam', 'sunken-pillar', 'signal-cage', 'caustic-fan'],
    fogNear: 12,
    fogFar: 62,
    bloom: 0.82,
    music: { tempo: 126, root: 38, scale: [0, 1, 5, 7, 8], pulse: 'depth' },
  },
  {
    id: 'the-measure',
    title: 'THE MEASURE',
    subtitle: 'NO LINE CAN TELL YOU WHAT YOU ARE WORTH',
    boss: 'measure',
    bossName: 'THE MEASURE',
    environment: 'white-gold-verdict-engine',
    palette: {
      background: [0.055, 0.045, 0.032],
      fog: [0.2, 0.16, 0.1],
      primary: [1.0, 0.96, 0.78],
      secondary: [0.55, 0.46, 0.28],
      accent: [1.0, 0.48, 0.16],
      danger: [1.0, 0.38, 0.12],
      neutral: [0.72, 0.68, 0.58],
    },
    moduleKinds: ['measure-halo', 'verdict-monolith', 'balance-arm', 'golden-aperture', 'white-crown'],
    fogNear: 22,
    fogFar: 94,
    bloom: 0.56,
    music: { tempo: 168, root: 41, scale: [0, 1, 4, 6, 7, 11], pulse: 'verdict' },
  },
];

export const STAGES = Object.freeze(STAGE_DEFINITIONS.map((stage) => Object.freeze({
  ...stage,
  palette: Object.freeze(Object.fromEntries(
    Object.entries(stage.palette).map(([key, value]) => [key, Object.freeze([...value])]),
  )),
  moduleKinds: Object.freeze([...stage.moduleKinds]),
  music: Object.freeze({ ...stage.music, scale: Object.freeze([...stage.music.scale]) }),
})));

function luminance(color) {
  const [r = 0, g = 0, b = 0] = color;
  const linear = (channel) => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

export function paletteContrast(a, b) {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return Math.abs(l1 - l2);
}

function seedFor(stageIndex, seed) {
  let value = (Number(seed) >>> 0) ^ Math.imul((stageIndex + 1) >>> 0, 0x9e3779b1);
  value ^= value >>> 16;
  value = Math.imul(value, 0x7feb352d);
  value ^= value >>> 15;
  value = Math.imul(value, 0x846ca68b);
  value ^= value >>> 16;
  return value >>> 0 || 0x6d2b79f5;
}

function makeRng(stageIndex, seed) {
  let state = seedFor(stageIndex, seed);
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function generateRouteModules(stageIndex, seed, count = 96) {
  const stage = STAGES[Math.max(0, Math.min(STAGES.length - 1, stageIndex | 0))];
  const rng = makeRng(stageIndex, seed);
  const result = [];
  const moduleCount = Math.max(1, count | 0);
  for (let index = 0; index < moduleCount; index += 1) {
    const kindOffset = Math.floor(rng() * stage.moduleKinds.length);
    const kind = stage.moduleKinds[(index + kindOffset + stageIndex) % stage.moduleKinds.length];
    const side = index % 3 === 0 ? 0 : (rng() > 0.5 ? 1 : -1);
    const spread = stageIndex === 3 ? 5.3 : 4.4 + stageIndex * 0.18;
    result.push({
      id: `${stage.id}-${index}`,
      kind,
      x: side === 0 ? (rng() - 0.5) * 1.2 : side * (spread + rng() * (2.4 + stageIndex * 0.35)),
      y: (rng() - 0.5) * (5.2 + stageIndex * 0.5),
      z: -14 - index * (7.2 + stageIndex * 0.35) - rng() * 1.8,
      scale: [
        0.75 + rng() * 1.65,
        0.75 + rng() * 2.2,
        0.75 + rng() * 1.45,
      ],
      rotation: (rng() - 0.5) * Math.PI * 2,
      tilt: (rng() - 0.5) * 0.42,
      spin: (rng() - 0.5) * (0.18 + stageIndex * 0.035),
      side,
      colorRole: rng() > 0.78 ? 'accent' : (rng() > 0.86 ? 'danger' : 'secondary'),
      phase: rng() * Math.PI * 2,
    });
  }
  return result;
}
