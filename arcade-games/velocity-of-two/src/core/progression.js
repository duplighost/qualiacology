export const STAGE_RULES = Object.freeze([
  Object.freeze({
    id: 'glass-causeway',
    title: 'GLASS CAUSEWAY',
    boss: 'auditor',
    bossName: 'THE AUDITOR',
    bossHp: 24,
    duration: 95,
    worldSpeed: 12.5,
    spawnInterval: 0.78,
    enemyTypes: ['drone', 'drone', 'gatekeeper'],
  }),
  Object.freeze({
    id: 'verdigris-works',
    title: 'VERDIGRIS WORKS',
    boss: 'furnace-warden',
    bossName: 'FURNACE WARDEN',
    bossHp: 32,
    duration: 105,
    worldSpeed: 13.2,
    spawnInterval: 0.72,
    enemyTypes: ['sentry', 'gatekeeper', 'shield'],
  }),
  Object.freeze({
    id: 'rain-orchard',
    title: 'RAIN ORCHARD',
    boss: 'choir-serpent',
    bossName: 'CHOIR SERPENT',
    bossHp: 38,
    duration: 115,
    worldSpeed: 13.8,
    spawnInterval: 0.68,
    enemyTypes: ['ribbon', 'ribbon', 'sentry', 'mine'],
  }),
  Object.freeze({
    id: 'blackwater-relay',
    title: 'BLACKWATER RELAY',
    boss: 'floodlight',
    bossName: 'THE FLOODLIGHT',
    bossHp: 46,
    duration: 125,
    worldSpeed: 14.4,
    spawnInterval: 0.64,
    enemyTypes: ['hunter', 'mine', 'shield', 'hunter'],
  }),
  Object.freeze({
    id: 'the-measure',
    title: 'THE MEASURE',
    boss: 'measure',
    bossName: 'THE MEASURE',
    bossHp: 60,
    duration: 135,
    worldSpeed: 15,
    spawnInterval: 0.58,
    enemyTypes: ['mirror', 'hunter', 'ribbon', 'shield', 'mine'],
  }),
]);

export const UPGRADE_DEFS = Object.freeze({
  'quick-return': Object.freeze({
    id: 'quick-return',
    name: 'QUICK RETURN',
    description: 'Longer split. Faster echo recharge.',
  }),
  'split-lance': Object.freeze({
    id: 'split-lance',
    name: 'SPLIT LANCE',
    description: 'The line grows wider and deals more damage.',
  }),
  aegis: Object.freeze({
    id: 'aegis',
    name: 'AEGIS',
    description: 'Gain one maximum hull and repair one hull.',
  }),
  overdrive: Object.freeze({
    id: 'overdrive',
    name: 'OVERDRIVE',
    description: 'Fire faster. Projectiles travel harder and faster.',
  }),
  'twin-shot': Object.freeze({
    id: 'twin-shot',
    name: 'TWIN SHOT',
    description: 'Fire paired projectiles with a narrow spread.',
  }),
  'clean-cut': Object.freeze({
    id: 'clean-cut',
    name: 'CLEAN CUT',
    description: 'Line kills refund echo energy and extend combo time.',
  }),
  magnet: Object.freeze({
    id: 'magnet',
    name: 'MAGNET',
    description: 'Pull distant score and repair fragments toward you.',
  }),
  grace: Object.freeze({
    id: 'grace',
    name: 'GRACE WINDOW',
    description: 'Near misses are safer and refill more echo energy.',
  }),
});

export const UPGRADE_IDS = Object.freeze(Object.keys(UPGRADE_DEFS));

export function stageRule(index) {
  return STAGE_RULES[Math.max(0, Math.min(STAGE_RULES.length - 1, index | 0))];
}
