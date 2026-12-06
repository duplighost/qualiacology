import {
  approach,
  clamp,
  distanceSquared2,
  normalize2,
  pointSegmentDistanceSquared,
  spheresOverlap,
} from './geometry.js';
import { normalizeSeed, nextRandomState } from './random.js';
import { STAGE_RULES, UPGRADE_DEFS, UPGRADE_IDS, stageRule } from './progression.js';

const DEFAULT_INPUT = Object.freeze({
  moveX: 0,
  moveY: 0,
  aimX: 0,
  aimY: 0,
  fire: false,
  echoPressed: false,
  pausePressed: false,
});

const PLAYER_BOUNDS = Object.freeze({ x: 4.25, y: 2.8 });
const MAX_DT = 1 / 20;
const PLAYER_RADIUS = 0.34;
const ECHO_COST = 20;

function cloneEntity(entity) {
  return entity ? { ...entity } : null;
}

function emit(game, event) {
  game.eventSequence += 1;
  game.events.push({
    id: game.eventSequence,
    time: game.totalTime,
    ...event,
  });
  if (game.events.length > 192) game.events.splice(0, game.events.length - 192);
}

function random(game) {
  const next = nextRandomState(game.rngState);
  game.rngState = next.state;
  return next.value;
}

function range(game, minimum, maximum) {
  return minimum + (maximum - minimum) * random(game);
}

function choice(game, values) {
  return values[Math.min(values.length - 1, Math.floor(random(game) * values.length))];
}

function nextId(game) {
  game.nextEntityId += 1;
  return game.nextEntityId;
}

function currentDuration(game) {
  if (Number.isFinite(game.options.stageDuration)) return Math.max(0.01, game.options.stageDuration);
  return stageRule(game.stageIndex).duration;
}

function makePlayer() {
  return {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    radius: PLAYER_RADIUS,
    health: 3,
    maxHealth: 3,
    invulnerability: 0,
    fireCooldown: 0,
    fireInterval: 0.13,
    bulletSpeed: 40,
    bulletDamage: 1,
    projectileCount: 1,
    pickupRadius: 0.75,
    nearMissRadius: 1.2,
    echo: {
      active: false,
      anchorX: 0,
      anchorY: 0,
      timer: 0,
      maxDuration: 1.25,
      cooldown: 0,
      baseCooldown: 1.85,
      energy: 100,
      maxEnergy: 100,
      lineRadius: 0.34,
      damage: 2,
      refundOnKill: 0,
    },
  };
}

export function createGame(seed = Date.now(), options = {}) {
  const normalized = normalizeSeed(seed);
  const startStage = clamp(Number(options.startStage ?? 0) | 0, 0, STAGE_RULES.length - 1);
  const game = {
    seed: normalized,
    rngState: normalized,
    options: {
      disableSpawns: Boolean(options.disableSpawns),
      stageDuration: Number.isFinite(options.stageDuration) ? Number(options.stageDuration) : null,
      invincible: Boolean(options.invincible),
      difficulty: clamp(Number(options.difficulty ?? 1), 0.65, 2),
    },
    mode: 'playing',
    paused: false,
    completed: false,
    totalTime: 0,
    stageIndex: startStage,
    stageTime: 0,
    stageDuration: 0,
    stageClearTime: 0,
    worldSpeed: stageRule(startStage).worldSpeed,
    spawnTimer: 0.25,
    bossSpawned: false,
    boss: null,
    score: 0,
    combo: 1,
    comboTimer: 0,
    comboWindow: 2.4,
    secrets: 0,
    routeStreak: 0,
    upgrades: [],
    upgradeChoices: [],
    player: makePlayer(),
    enemies: [],
    playerBullets: [],
    enemyBullets: [],
    obstacles: [],
    pickups: [],
    events: [],
    eventSequence: 0,
    nextEntityId: 0,
    stats: {
      shots: 0,
      hits: 0,
      kills: 0,
      cuts: 0,
      nearMisses: 0,
      damageTaken: 0,
      stagesCleared: 0,
      bossesDefeated: 0,
    },
  };
  resetStageState(game, startStage, false);
  emit(game, { type: 'stage-start', stageIndex: game.stageIndex });
  return game;
}

function resetStageState(game, stageIndex, restoreHealth = true) {
  game.stageIndex = clamp(stageIndex | 0, 0, STAGE_RULES.length - 1);
  game.stageTime = 0;
  game.stageClearTime = 0;
  game.stageDuration = currentDuration(game);
  game.worldSpeed = stageRule(game.stageIndex).worldSpeed;
  game.spawnTimer = 0.22;
  game.bossSpawned = false;
  game.boss = null;
  game.enemies.length = 0;
  game.playerBullets.length = 0;
  game.enemyBullets.length = 0;
  game.obstacles.length = 0;
  game.pickups.length = 0;
  game.upgradeChoices.length = 0;
  game.player.x = 0;
  game.player.y = 0;
  game.player.vx = 0;
  game.player.vy = 0;
  game.player.invulnerability = 0.8;
  game.player.fireCooldown = 0;
  game.player.echo.active = false;
  game.player.echo.timer = 0;
  game.player.echo.cooldown = 0;
  game.player.echo.energy = game.player.echo.maxEnergy;
  if (restoreHealth) game.player.health = game.player.maxHealth;
}

function enemyTemplate(type) {
  switch (type) {
    case 'gatekeeper':
      return { hp: 3, radius: 0.62, score: 160, speed: 0.92, shootEvery: 1.7 };
    case 'sentry':
      return { hp: 2, radius: 0.48, score: 135, speed: 1.03, shootEvery: 1.25 };
    case 'shield':
      return { hp: 4, radius: 0.66, score: 220, speed: 0.86, shootEvery: 1.65, shielded: true };
    case 'ribbon':
      return { hp: 2, radius: 0.42, score: 145, speed: 1.15, shootEvery: 1.42 };
    case 'mine':
      return { hp: 1, radius: 0.58, score: 120, speed: 1.28, shootEvery: 99 };
    case 'hunter':
      return { hp: 3, radius: 0.5, score: 190, speed: 1.2, shootEvery: 1.05 };
    case 'mirror':
      return { hp: 4, radius: 0.55, score: 260, speed: 1.1, shootEvery: 0.95 };
    default:
      return { hp: 1, radius: 0.42, score: 100, speed: 1, shootEvery: 1.8 };
  }
}

function spawnEnemy(game, type, x, y, z, extra = {}) {
  const template = enemyTemplate(type);
  const difficulty = game.options.difficulty;
  const hp = Math.max(1, Math.round(template.hp * (0.75 + difficulty * 0.25)));
  const enemy = {
    id: nextId(game),
    type,
    x,
    y,
    z,
    baseX: x,
    baseY: y,
    radius: template.radius,
    hp,
    maxHp: hp,
    hitCooldown: 0,
    score: template.score,
    speed: template.speed,
    shootEvery: template.shootEvery,
    shotTimer: range(game, 0.2, template.shootEvery),
    age: range(game, 0, 4),
    phase: range(game, 0, Math.PI * 2),
    shielded: Boolean(template.shielded),
    passed: false,
    ...extra,
  };
  game.enemies.push(enemy);
  emit(game, { type: 'enemy-spawn', enemyType: type, entityId: enemy.id });
  return enemy;
}

function spawnWave(game) {
  const rule = stageRule(game.stageIndex);
  const type = choice(game, rule.enemyTypes);
  const pattern = Math.floor(random(game) * 5);
  const depth = -44 - range(game, 0, 18);
  const laneX = [-3.2, -1.6, 0, 1.6, 3.2];
  const laneY = [-1.9, -0.85, 0, 0.85, 1.9];

  if (pattern === 0) {
    const base = Math.floor(random(game) * 3);
    for (let index = 0; index < 3; index += 1) {
      spawnEnemy(game, index === 1 ? type : 'drone', laneX[base + index], laneY[(base + index) % laneY.length], depth - index * 2.4);
    }
  } else if (pattern === 1) {
    const y = choice(game, laneY);
    for (let index = 0; index < 4; index += 1) {
      spawnEnemy(game, index === 2 ? type : 'drone', laneX[index + (random(game) > 0.5 ? 1 : 0)], y + Math.sin(index) * 0.4, depth - index * 2);
    }
  } else if (pattern === 2) {
    spawnEnemy(game, type, range(game, -3.5, 3.5), range(game, -2.1, 2.1), depth);
    spawnEnemy(game, type === 'mine' ? 'drone' : 'mine', range(game, -3.5, 3.5), range(game, -2.1, 2.1), depth - 4.5);
  } else if (pattern === 3) {
    const gap = Math.floor(random(game) * 5);
    for (let index = 0; index < 5; index += 1) {
      if (index === gap) continue;
      game.obstacles.push({
        id: nextId(game),
        type: 'blade-panel',
        x: laneX[index],
        y: range(game, -0.6, 0.6),
        z: depth - index * 0.35,
        radius: 0.62,
        width: 1.05,
        height: 2.3,
        age: 0,
        passed: false,
      });
    }
    spawnEnemy(game, type, laneX[gap], range(game, -1.5, 1.5), depth - 5);
  } else {
    const side = random(game) > 0.5 ? 1 : -1;
    for (let index = 0; index < 3; index += 1) {
      spawnEnemy(game, type, side * (3.5 - index * 0.65), -1.6 + index * 1.6, depth - index * 3);
    }
    game.pickups.push({
      id: nextId(game),
      type: 'route-shard',
      x: -side * 3.55,
      y: range(game, -1.8, 1.8),
      z: depth - 6,
      radius: 0.34,
      value: 300,
      age: 0,
    });
  }
}

function spawnBoss(game) {
  const rule = stageRule(game.stageIndex);
  game.bossSpawned = true;
  game.boss = {
    id: nextId(game),
    type: rule.boss,
    name: rule.bossName,
    x: 0,
    y: 0,
    z: -15,
    radius: 1.35,
    hp: rule.bossHp,
    maxHp: rule.bossHp,
    phase: 1,
    age: 0,
    shotTimer: 1.1,
    attackTimer: 2.6,
    hitCooldown: 0,
  };
  game.enemies.length = 0;
  game.obstacles.length = 0;
  emit(game, { type: 'boss-enter', bossType: rule.boss, name: rule.bossName });
}

function spawnPlayerBullets(game, input) {
  const player = game.player;
  const aim = normalize2(Number(input.aimX) || 0, Number(input.aimY) || 0, 0, 0);
  const count = player.projectileCount;
  const spread = count > 1 ? 0.14 : 0;
  for (let index = 0; index < count; index += 1) {
    const offset = count === 1 ? 0 : (index - (count - 1) / 2) * spread;
    game.playerBullets.push({
      id: nextId(game),
      x: player.x + offset * 2,
      y: player.y,
      z: -0.45,
      vx: aim.x * 8 + offset * 7,
      vy: aim.y * 8,
      vz: -player.bulletSpeed,
      radius: 0.16,
      damage: player.bulletDamage,
      ttl: 2.3,
    });
  }
  player.fireCooldown = player.fireInterval;
  game.stats.shots += count;
  emit(game, { type: 'shot', count, x: player.x, y: player.y });
}

function spawnEnemyBullet(game, source, angleOffset = 0, speedScale = 1) {
  const dx = game.player.x - source.x;
  const dy = game.player.y - source.y;
  const dz = -source.z;
  const planar = normalize2(dx, dy, 0, 0);
  const speed = (12.5 + game.stageIndex * 1.15) * speedScale * game.options.difficulty;
  game.enemyBullets.push({
    id: nextId(game),
    type: source.type === 'measure' ? 'mirror-shot' : 'hostile-shot',
    x: source.x,
    y: source.y,
    z: source.z + 0.35,
    vx: (planar.x + Math.sin(angleOffset) * 0.35) * speed * 0.35,
    vy: (planar.y + Math.cos(angleOffset) * 0.35) * speed * 0.35,
    vz: Math.max(8, Math.min(18, Math.abs(dz) * 0.75)) * speedScale,
    radius: source.type === 'floodlight' ? 0.23 : 0.16,
    nearMissed: false,
    ttl: 5,
  });
}

function updatePlayer(game, input, dt) {
  const player = game.player;
  const targetVx = clamp(Number(input.moveX) || 0, -1, 1) * 8.8;
  const targetVy = clamp(Number(input.moveY) || 0, -1, 1) * 7.7;
  const acceleration = 34;
  player.vx = approach(player.vx, targetVx, acceleration * dt);
  player.vy = approach(player.vy, targetVy, acceleration * dt);
  if (Math.abs(targetVx) < 0.01) player.vx = approach(player.vx, 0, 22 * dt);
  if (Math.abs(targetVy) < 0.01) player.vy = approach(player.vy, 0, 22 * dt);

  player.x = clamp(player.x + player.vx * dt, -PLAYER_BOUNDS.x, PLAYER_BOUNDS.x);
  player.y = clamp(player.y + player.vy * dt, -PLAYER_BOUNDS.y, PLAYER_BOUNDS.y);
  if (Math.abs(player.x) >= PLAYER_BOUNDS.x - 1e-5) player.vx *= 0.25;
  if (Math.abs(player.y) >= PLAYER_BOUNDS.y - 1e-5) player.vy *= 0.25;

  player.invulnerability = Math.max(0, player.invulnerability - dt);
  player.fireCooldown = Math.max(0, player.fireCooldown - dt);
  player.echo.cooldown = Math.max(0, player.echo.cooldown - dt);
  player.echo.energy = clamp(player.echo.energy + (player.echo.active ? 0 : 5.5 * dt), 0, player.echo.maxEnergy);

  if (input.fire && player.fireCooldown <= 0) spawnPlayerBullets(game, input);
  if (input.echoPressed) activateEcho(game);

  if (player.echo.active) {
    player.echo.timer += dt;
    if (player.echo.timer >= player.echo.maxDuration) resolveEcho(game, 'timeout');
  }
}

function updateEnemies(game, dt) {
  const speed = game.worldSpeed;
  for (let index = game.enemies.length - 1; index >= 0; index -= 1) {
    const enemy = game.enemies[index];
    enemy.age = (Number.isFinite(enemy.age) ? enemy.age : 0) + dt;
    enemy.baseX = Number.isFinite(enemy.baseX) ? enemy.baseX : enemy.x;
    enemy.baseY = Number.isFinite(enemy.baseY) ? enemy.baseY : enemy.y;
    enemy.phase = Number.isFinite(enemy.phase) ? enemy.phase : 0;
    enemy.hitCooldown = Math.max(0, (enemy.hitCooldown || 0) - dt);
    enemy.z += speed * (enemy.speed || 1) * dt;

    if (enemy.type === 'ribbon') {
      enemy.x = clamp(enemy.baseX + Math.sin(enemy.age * 2.3 + enemy.phase) * 1.15, -4, 4);
      enemy.y = clamp(enemy.baseY + Math.cos(enemy.age * 1.7 + enemy.phase) * 0.75, -2.5, 2.5);
    } else if (enemy.type === 'hunter') {
      enemy.x = approach(enemy.x, game.player.x, 1.7 * dt);
      enemy.y = approach(enemy.y, game.player.y, 1.35 * dt);
    } else if (enemy.type === 'mirror') {
      enemy.x = clamp(-game.player.x * 0.65 + Math.sin(enemy.age * 1.8 + enemy.phase) * 0.9, -4, 4);
      enemy.y = clamp(-game.player.y * 0.65 + Math.cos(enemy.age * 1.5 + enemy.phase) * 0.7, -2.5, 2.5);
    } else {
      enemy.x = clamp(enemy.baseX + Math.sin(enemy.age * 1.25 + enemy.phase) * 0.42, -4, 4);
      enemy.y = clamp(enemy.baseY + Math.cos(enemy.age * 1.1 + enemy.phase) * 0.28, -2.5, 2.5);
    }

    enemy.shotTimer -= dt;
    if (enemy.shotTimer <= 0 && enemy.z > -34 && enemy.z < -5 && enemy.type !== 'mine') {
      spawnEnemyBullet(game, enemy, 0, 1);
      if (game.stageIndex >= 3 && random(game) > 0.58) spawnEnemyBullet(game, enemy, range(game, -0.8, 0.8), 0.9);
      enemy.shotTimer = enemy.shootEvery * range(game, 0.78, 1.18);
    }

    if (enemy.z > 5.5) game.enemies.splice(index, 1);
  }
}

function updateBoss(game, dt) {
  const boss = game.boss;
  if (!boss) return;
  boss.age += dt;
  boss.hitCooldown = Math.max(0, (boss.hitCooldown || 0) - dt);
  boss.z = approach(boss.z, -9.5, 5.5 * dt);
  boss.x = Math.sin(boss.age * (0.8 + game.stageIndex * 0.08)) * (2.2 + boss.phase * 0.25);
  boss.y = Math.cos(boss.age * (0.65 + game.stageIndex * 0.06)) * (0.75 + boss.phase * 0.3);

  const ratio = boss.maxHp > 0 ? boss.hp / boss.maxHp : 0;
  const nextPhase = ratio <= 0.34 ? 3 : ratio <= 0.67 ? 2 : 1;
  if (nextPhase !== boss.phase) {
    boss.phase = nextPhase;
    emit(game, { type: 'boss-phase', phase: nextPhase, bossType: boss.type });
  }

  boss.shotTimer -= dt;
  if (boss.shotTimer <= 0) {
    const count = Math.min(9, 2 + boss.phase + game.stageIndex);
    for (let index = 0; index < count; index += 1) {
      const offset = (index - (count - 1) / 2) * (0.25 + boss.phase * 0.04);
      spawnEnemyBullet(game, boss, offset, 0.82 + boss.phase * 0.08);
    }
    boss.shotTimer = Math.max(0.45, 1.25 - boss.phase * 0.17 - game.stageIndex * 0.04);
    emit(game, { type: 'boss-attack', phase: boss.phase, bossType: boss.type });
  }

  boss.attackTimer -= dt;
  if (boss.attackTimer <= 0) {
    if (boss.type === 'furnace-warden' || boss.type === 'measure') {
      for (const x of [-3.4, -1.7, 0, 1.7, 3.4]) {
        if (Math.abs(x - game.player.x) < 0.75) continue;
        game.obstacles.push({
          id: nextId(game), type: 'boss-wall', x, y: 0, z: -12, radius: 0.62,
          width: 1.08, height: 2.4, age: 0, passed: false,
        });
      }
    } else if (boss.type === 'choir-serpent') {
      for (let index = 0; index < 6; index += 1) {
        spawnEnemy(game, 'ribbon', -3.4 + index * 1.35, Math.sin(index) * 1.4, -14 - index * 2.2, { hp: 1, maxHp: 1 });
      }
    } else {
      for (let index = 0; index < 5; index += 1) {
        spawnEnemyBullet(game, boss, index * 1.15, 0.72);
      }
    }
    boss.attackTimer = Math.max(1.4, 3.4 - boss.phase * 0.48);
  }

  if (boss.hp <= 0) defeatBoss(game);
}

function updateProjectiles(game, dt) {
  for (let index = game.playerBullets.length - 1; index >= 0; index -= 1) {
    const bullet = game.playerBullets[index];
    bullet.x += (bullet.vx || 0) * dt;
    bullet.y += (bullet.vy || 0) * dt;
    bullet.z += (bullet.vz || 0) * dt;
    bullet.ttl = (bullet.ttl ?? 1) - dt;
    if (bullet.ttl <= 0 || bullet.z < -90 || Math.abs(bullet.x) > 8 || Math.abs(bullet.y) > 6) {
      game.playerBullets.splice(index, 1);
    }
  }

  for (let index = game.enemyBullets.length - 1; index >= 0; index -= 1) {
    const bullet = game.enemyBullets[index];
    bullet.x += (bullet.vx || 0) * dt;
    bullet.y += (bullet.vy || 0) * dt;
    bullet.z += (bullet.vz || 0) * dt;
    bullet.ttl = (bullet.ttl ?? 5) - dt;
    if (bullet.ttl <= 0 || bullet.z > 7 || Math.abs(bullet.x) > 10 || Math.abs(bullet.y) > 8) {
      game.enemyBullets.splice(index, 1);
    }
  }
}

function updateObstaclesAndPickups(game, dt) {
  for (let index = game.obstacles.length - 1; index >= 0; index -= 1) {
    const obstacle = game.obstacles[index];
    obstacle.age += dt;
    obstacle.z += game.worldSpeed * dt;
    if (obstacle.z > 6) game.obstacles.splice(index, 1);
  }
  for (let index = game.pickups.length - 1; index >= 0; index -= 1) {
    const pickup = game.pickups[index];
    pickup.age += dt;
    pickup.z += game.worldSpeed * dt;
    if (game.upgrades.includes('magnet') && pickup.z > -8) {
      pickup.x = approach(pickup.x, game.player.x, 4.5 * dt);
      pickup.y = approach(pickup.y, game.player.y, 4.5 * dt);
    }
    if (pickup.z > 6) game.pickups.splice(index, 1);
  }
}

function damageEnemy(game, enemy, amount, source) {
  if (!enemy || amount <= 0 || enemy.hitCooldown > 0) return false;
  const effective = enemy.shielded && source === 'shot' ? Math.max(0, amount - 0.75) : amount;
  if (effective <= 0) {
    enemy.hitCooldown = 0.08;
    emit(game, { type: 'shield-hit', entityId: enemy.id, x: enemy.x, y: enemy.y, z: enemy.z });
    return false;
  }
  enemy.hp -= effective;
  enemy.hitCooldown = source === 'line' ? 0.14 : 0.04;
  game.stats.hits += 1;
  emit(game, { type: 'enemy-hit', source, entityId: enemy.id, x: enemy.x, y: enemy.y, z: enemy.z, damage: effective });
  return enemy.hp <= 0;
}

function awardKill(game, enemy, source) {
  game.stats.kills += 1;
  if (source === 'line') game.stats.cuts += 1;
  game.combo = clamp(game.combo + (source === 'line' ? 0.42 : 0.28), 1, 8);
  game.comboTimer = game.comboWindow + (game.upgrades.includes('clean-cut') ? 0.8 : 0);
  game.score += Math.round((enemy.score || 100) * game.combo);
  if (source === 'line') {
    game.player.echo.energy = clamp(
      game.player.echo.energy + 6 + game.player.echo.refundOnKill,
      0,
      game.player.echo.maxEnergy,
    );
  }
  emit(game, { type: 'enemy-destroyed', source, enemyType: enemy.type, entityId: enemy.id, x: enemy.x, y: enemy.y, z: enemy.z });
  if (random(game) > 0.7) {
    game.pickups.push({
      id: nextId(game), type: 'energy', x: enemy.x, y: enemy.y, z: enemy.z,
      radius: 0.25, value: 8, age: 0,
    });
  }
}

function collidePlayerBullets(game) {
  for (let bulletIndex = game.playerBullets.length - 1; bulletIndex >= 0; bulletIndex -= 1) {
    const bullet = game.playerBullets[bulletIndex];
    let consumed = false;
    for (let enemyIndex = game.enemies.length - 1; enemyIndex >= 0; enemyIndex -= 1) {
      const enemy = game.enemies[enemyIndex];
      if (!spheresOverlap(bullet.x, bullet.y, bullet.z, bullet.radius, enemy.x, enemy.y, enemy.z, enemy.radius)) continue;
      consumed = true;
      if (damageEnemy(game, enemy, bullet.damage, 'shot')) {
        game.enemies.splice(enemyIndex, 1);
        awardKill(game, enemy, 'shot');
      }
      break;
    }
    if (!consumed && game.boss && spheresOverlap(
      bullet.x, bullet.y, bullet.z, bullet.radius,
      game.boss.x, game.boss.y, game.boss.z, game.boss.radius,
    )) {
      consumed = true;
      game.boss.hp -= bullet.damage;
      game.stats.hits += 1;
      emit(game, { type: 'boss-hit', source: 'shot', damage: bullet.damage, x: game.boss.x, y: game.boss.y, z: game.boss.z });
    }
    if (consumed) game.playerBullets.splice(bulletIndex, 1);
  }
}

function applyEchoLine(game) {
  const echo = game.player.echo;
  if (!echo.active) return;
  const ax = echo.anchorX;
  const ay = echo.anchorY;
  const bx = game.player.x;
  const by = game.player.y;
  const radiusSquared = echo.lineRadius * echo.lineRadius;

  for (let index = game.enemies.length - 1; index >= 0; index -= 1) {
    const enemy = game.enemies[index];
    if (Math.abs(enemy.z) > 1.35) continue;
    const threshold = echo.lineRadius + enemy.radius * 0.45;
    if (pointSegmentDistanceSquared(enemy.x, enemy.y, ax, ay, bx, by) > threshold * threshold) continue;
    if (damageEnemy(game, enemy, echo.damage, 'line')) {
      game.enemies.splice(index, 1);
      awardKill(game, enemy, 'line');
    }
  }

  let erased = 0;
  for (let index = game.enemyBullets.length - 1; index >= 0; index -= 1) {
    const bullet = game.enemyBullets[index];
    if (Math.abs(bullet.z) > 1.2) continue;
    if (pointSegmentDistanceSquared(bullet.x, bullet.y, ax, ay, bx, by) > radiusSquared) continue;
    game.enemyBullets.splice(index, 1);
    erased += 1;
    game.score += Math.round(20 * game.combo);
    game.player.echo.energy = clamp(game.player.echo.energy + 2.5, 0, game.player.echo.maxEnergy);
  }
  if (erased > 0) {
    emit(game, { type: 'projectile-cut', count: erased, ax, ay, bx, by });
    if (game.boss) {
      const reflected = Math.max(1, Math.floor(erased / 2));
      game.boss.hp -= reflected;
      emit(game, { type: 'boss-hit', source: 'reflection', damage: reflected, x: game.boss.x, y: game.boss.y, z: game.boss.z });
    }
  }
}

function damagePlayer(game, source) {
  const player = game.player;
  if (game.options.invincible || player.invulnerability > 0 || game.mode !== 'playing') return false;
  player.health = Math.max(0, player.health - 1);
  player.invulnerability = 1;
  game.combo = 1;
  game.comboTimer = 0;
  game.stats.damageTaken += 1;
  emit(game, { type: 'player-hit', source, health: player.health, x: player.x, y: player.y });
  if (player.health <= 0) {
    game.mode = 'dead';
    emit(game, { type: 'player-dead', stageIndex: game.stageIndex });
  }
  return true;
}

function collidePlayer(game) {
  const player = game.player;
  for (let index = game.enemyBullets.length - 1; index >= 0; index -= 1) {
    const bullet = game.enemyBullets[index];
    if (spheresOverlap(player.x, player.y, 0, player.radius, bullet.x, bullet.y, bullet.z, bullet.radius)) {
      game.enemyBullets.splice(index, 1);
      damagePlayer(game, 'projectile');
      continue;
    }
    if (!bullet.nearMissed && bullet.z > -0.25 && bullet.z < 0.7) {
      const distanceSquared = distanceSquared2(player.x, player.y, bullet.x, bullet.y);
      const outer = player.nearMissRadius + (game.upgrades.includes('grace') ? 0.25 : 0);
      if (distanceSquared <= outer * outer && distanceSquared > (player.radius + bullet.radius + 0.12) ** 2) {
        bullet.nearMissed = true;
        game.stats.nearMisses += 1;
        game.score += Math.round(35 * game.combo);
        player.echo.energy = clamp(player.echo.energy + (game.upgrades.includes('grace') ? 10 : 6), 0, player.echo.maxEnergy);
        game.combo = clamp(game.combo + 0.12, 1, 8);
        game.comboTimer = game.comboWindow;
        emit(game, { type: 'near-miss', x: bullet.x, y: bullet.y });
      }
    }
  }

  for (let index = game.enemies.length - 1; index >= 0; index -= 1) {
    const enemy = game.enemies[index];
    if (!spheresOverlap(player.x, player.y, 0, player.radius, enemy.x, enemy.y, enemy.z, enemy.radius)) continue;
    game.enemies.splice(index, 1);
    damagePlayer(game, enemy.type);
    emit(game, { type: 'ram', enemyType: enemy.type, x: enemy.x, y: enemy.y });
  }

  for (let index = game.obstacles.length - 1; index >= 0; index -= 1) {
    const obstacle = game.obstacles[index];
    if (Math.abs(obstacle.z) > 0.65) continue;
    const dx = Math.abs(player.x - obstacle.x);
    const dy = Math.abs(player.y - obstacle.y);
    if (dx <= (obstacle.width || 1) * 0.5 + player.radius && dy <= (obstacle.height || 2) * 0.5 + player.radius) {
      game.obstacles.splice(index, 1);
      damagePlayer(game, 'obstacle');
    }
  }

  for (let index = game.pickups.length - 1; index >= 0; index -= 1) {
    const pickup = game.pickups[index];
    const radius = player.pickupRadius + pickup.radius;
    if (Math.abs(pickup.z) > 0.85 || distanceSquared2(player.x, player.y, pickup.x, pickup.y) > radius * radius) continue;
    game.pickups.splice(index, 1);
    if (pickup.type === 'route-shard') {
      game.secrets += 1;
      game.routeStreak += 1;
      game.score += Math.round((pickup.value || 300) * game.combo);
      game.combo = clamp(game.combo + 0.5, 1, 8);
      game.comboTimer = game.comboWindow;
      emit(game, { type: 'secret', total: game.secrets, x: pickup.x, y: pickup.y });
    } else if (pickup.type === 'repair') {
      player.health = Math.min(player.maxHealth, player.health + 1);
      emit(game, { type: 'repair', health: player.health });
    } else {
      player.echo.energy = clamp(player.echo.energy + (pickup.value || 8), 0, player.echo.maxEnergy);
      game.score += Math.round(45 * game.combo);
      emit(game, { type: 'energy-pickup', energy: player.echo.energy });
    }
  }
}

function updateCombo(game, dt) {
  if (game.comboTimer > 0) {
    game.comboTimer = Math.max(0, game.comboTimer - dt);
    if (game.comboTimer === 0) game.combo = 1;
  }
}

function chooseUpgrades(game) {
  const available = UPGRADE_IDS.filter((id) => !game.upgrades.includes(id));
  const pool = [...available];
  const choices = [];
  while (choices.length < 3 && pool.length > 0) {
    const index = Math.floor(random(game) * pool.length);
    choices.push(pool.splice(index, 1)[0]);
  }
  while (choices.length < 3) choices.push(UPGRADE_IDS[choices.length % UPGRADE_IDS.length]);
  return choices;
}

function defeatBoss(game) {
  const defeated = game.boss;
  if (!defeated) return;
  game.stats.bossesDefeated += 1;
  game.stats.stagesCleared += 1;
  game.score += Math.round((2500 + game.stageIndex * 700) * game.combo);
  emit(game, { type: 'boss-defeated', bossType: defeated.type, stageIndex: game.stageIndex });
  game.boss = null;
  game.enemyBullets.length = 0;
  game.obstacles.length = 0;
  if (game.stageIndex >= STAGE_RULES.length - 1) {
    game.mode = 'ending';
    game.player.echo.active = false;
    game.player.echo.cooldown = 0;
    game.player.echo.energy = game.player.echo.maxEnergy;
    emit(game, { type: 'ending-ready' });
  } else {
    game.mode = 'upgrade';
    game.upgradeChoices = chooseUpgrades(game);
    emit(game, { type: 'upgrade-ready', choices: [...game.upgradeChoices] });
  }
}

export function activateEcho(game) {
  const echo = game.player.echo;
  if (game.mode !== 'playing') return 'unavailable';
  if (echo.active) {
    resolveEcho(game, 'manual');
    return 'resolved';
  }
  if (echo.cooldown > 0 || echo.energy < ECHO_COST) return 'unavailable';
  echo.active = true;
  echo.anchorX = game.player.x;
  echo.anchorY = game.player.y;
  echo.timer = 0;
  echo.energy = Math.max(0, echo.energy - ECHO_COST);
  emit(game, { type: 'echo-start', x: echo.anchorX, y: echo.anchorY });
  return 'started';
}

function resolveEcho(game, reason) {
  const echo = game.player.echo;
  if (!echo.active) return false;
  const fromX = game.player.x;
  const fromY = game.player.y;
  game.player.x = echo.anchorX;
  game.player.y = echo.anchorY;
  game.player.vx *= -0.18;
  game.player.vy *= -0.18;
  echo.active = false;
  echo.timer = 0;
  echo.cooldown = echo.baseCooldown;
  emit(game, {
    type: 'echo-resolve', reason,
    fromX, fromY, toX: game.player.x, toY: game.player.y,
  });
  return true;
}

export function applyUpgrade(game, id) {
  if (!UPGRADE_DEFS[id] || game.upgrades.includes(id)) return false;
  game.upgrades.push(id);
  const player = game.player;
  switch (id) {
    case 'quick-return':
      player.echo.maxDuration += 0.35;
      player.echo.baseCooldown = Math.max(0.75, player.echo.baseCooldown - 0.45);
      break;
    case 'split-lance':
      player.echo.lineRadius += 0.18;
      player.echo.damage += 1;
      break;
    case 'aegis':
      player.maxHealth += 1;
      player.health = Math.min(player.maxHealth, player.health + 1);
      break;
    case 'overdrive':
      player.fireInterval = Math.max(0.065, player.fireInterval * 0.78);
      player.bulletSpeed *= 1.16;
      player.bulletDamage += 0.25;
      break;
    case 'twin-shot':
      player.projectileCount = 2;
      break;
    case 'clean-cut':
      player.echo.refundOnKill += 7;
      game.comboWindow += 0.8;
      break;
    case 'magnet':
      player.pickupRadius += 1.1;
      break;
    case 'grace':
      player.nearMissRadius += 0.3;
      break;
    default:
      break;
  }
  emit(game, { type: 'upgrade-applied', upgrade: id });
  if (game.mode === 'upgrade') {
    const nextStage = game.stageIndex + 1;
    game.mode = 'playing';
    resetStageState(game, nextStage, true);
    emit(game, { type: 'stage-start', stageIndex: game.stageIndex });
  }
  return true;
}

export function restartStage(game) {
  game.mode = 'playing';
  game.completed = false;
  resetStageState(game, game.stageIndex, true);
  emit(game, { type: 'stage-restart', stageIndex: game.stageIndex });
  return game;
}

function stepEnding(game, input, dt) {
  game.totalTime += dt;
  game.stageClearTime += dt;
  const player = game.player;
  player.vx = approach(player.vx, 0, 18 * dt);
  player.vy = approach(player.vy, 0, 18 * dt);
  if (input.echoPressed) {
    game.mode = 'complete';
    game.completed = true;
    emit(game, { type: 'ending-resolve', score: game.score, secrets: game.secrets });
  }
}

export function stepGame(game, input = DEFAULT_INPUT, deltaTime = 1 / 60) {
  const dt = clamp(Number(deltaTime) || 0, 0, MAX_DT);
  if (dt <= 0) return game;
  const normalizedInput = { ...DEFAULT_INPUT, ...input };

  if (game.mode === 'ending') {
    stepEnding(game, normalizedInput, dt);
    return game;
  }
  if (game.mode !== 'playing' || game.paused) return game;

  game.totalTime += dt;
  game.stageTime += dt;
  updatePlayer(game, normalizedInput, dt);

  if (!game.options.disableSpawns && !game.bossSpawned) {
    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) {
      spawnWave(game);
      const rule = stageRule(game.stageIndex);
      game.spawnTimer = rule.spawnInterval * range(game, 0.78, 1.24);
    }
  }

  if (!game.bossSpawned && game.stageTime >= game.stageDuration) spawnBoss(game);

  updateProjectiles(game, dt);
  updateEnemies(game, dt);
  updateObstaclesAndPickups(game, dt);
  updateBoss(game, dt);
  applyEchoLine(game);
  collidePlayerBullets(game);
  collidePlayer(game);
  updateCombo(game, dt);

  if (game.boss && game.boss.hp <= 0) defeatBoss(game);
  return game;
}

export function snapshotGame(game) {
  return {
    seed: game.seed,
    rngState: game.rngState,
    mode: game.mode,
    paused: game.paused,
    completed: game.completed,
    totalTime: game.totalTime,
    stageIndex: game.stageIndex,
    stageTime: game.stageTime,
    stageDuration: game.stageDuration,
    worldSpeed: game.worldSpeed,
    score: game.score,
    combo: game.combo,
    comboTimer: game.comboTimer,
    secrets: game.secrets,
    upgrades: [...game.upgrades],
    upgradeChoices: [...game.upgradeChoices],
    player: {
      ...game.player,
      echo: { ...game.player.echo },
    },
    boss: cloneEntity(game.boss),
    enemies: game.enemies.map(cloneEntity),
    playerBullets: game.playerBullets.map(cloneEntity),
    enemyBullets: game.enemyBullets.map(cloneEntity),
    obstacles: game.obstacles.map(cloneEntity),
    pickups: game.pickups.map(cloneEntity),
    events: game.events.map((event) => ({ ...event })),
    stats: { ...game.stats },
  };
}
