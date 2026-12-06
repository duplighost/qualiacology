import * as THREE from 'three';

const ROOM_SIZE = 30;
const ROOM_HALF = ROOM_SIZE / 2;
const DOOR_WIDTH = 6.2;
const WALL_HEIGHT = 4.8;
const PLAYER_HEIGHT = 1.68;
const PLAYER_RADIUS = 0.46;
const TAU = Math.PI * 2;

const DIRS = {
  N: { key: 'N', dx: 0, dy: -1, wx: 0, wz: -1, opposite: 'S', label: 'north' },
  S: { key: 'S', dx: 0, dy: 1, wx: 0, wz: 1, opposite: 'N', label: 'south' },
  E: { key: 'E', dx: 1, dy: 0, wx: 1, wz: 0, opposite: 'W', label: 'east' },
  W: { key: 'W', dx: -1, dy: 0, wx: -1, wz: 0, opposite: 'E', label: 'west' }
};
const DIR_LIST = Object.values(DIRS);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth01 = t => t * t * (3 - 2 * t);
const roomKey = (x, y) => `${x},${y}`;
const nowSeconds = () => performance.now() / 1000;

class RNG {
  constructor(seed = 123456789) {
    this.seed = seed >>> 0;
    if (this.seed === 0) this.seed = 0xdecafbad;
  }
  next() {
    // Mulberry32: tiny, deterministic, good enough for procedural rooms.
    let t = this.seed += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  float(min = 0, max = 1) { return min + (max - min) * this.next(); }
  int(min, max) { return Math.floor(this.float(min, max + 1)); }
  chance(p) { return this.next() < p; }
  choice(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.int(0, i);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}

class AudioBus {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }
  start() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.42;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.42;
    return this.muted;
  }
  tone({ type = 'sine', freq = 220, endFreq = null, gain = 0.12, duration = 0.1, attack = 0.004, pan = 0, noise = 0, filter = 900 } = {}) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const out = this.ctx.createGain();
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(gain, t + attack);
    out.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    let last = out;
    if (panner) {
      panner.pan.value = clamp(pan, -1, 1);
      panner.connect(this.master);
      last.connect(panner);
    } else {
      last.connect(this.master);
    }

    if (noise > 0) {
      const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * noise;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const biquad = this.ctx.createBiquadFilter();
      biquad.type = 'lowpass';
      biquad.frequency.value = filter;
      src.connect(biquad);
      biquad.connect(out);
      src.start(t);
      src.stop(t + duration);
    }

    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq != null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t + duration);
    osc.connect(out);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }
  shoot() {
    this.tone({ type: 'square', freq: 120, endFreq: 72, gain: 0.16, duration: 0.055, noise: 0.32, filter: 2600 });
    this.tone({ type: 'sawtooth', freq: 900, endFreq: 320, gain: 0.045, duration: 0.035 });
  }
  enemyShoot() { this.tone({ type: 'triangle', freq: 360, endFreq: 150, gain: 0.065, duration: 0.12, noise: 0.08 }); }
  hit(crit = false) { this.tone({ type: 'triangle', freq: crit ? 880 : 520, endFreq: crit ? 210 : 180, gain: crit ? 0.12 : 0.075, duration: crit ? 0.12 : 0.08, noise: 0.12, filter: 1800 }); }
  hurt() { this.tone({ type: 'sawtooth', freq: 90, endFreq: 42, gain: 0.19, duration: 0.22, noise: 0.34, filter: 900 }); }
  dash() { this.tone({ type: 'sine', freq: 180, endFreq: 540, gain: 0.09, duration: 0.11, noise: 0.13, filter: 1700 }); }
  pickup() { this.tone({ type: 'triangle', freq: 520, endFreq: 1040, gain: 0.08, duration: 0.12 }); }
  door() { this.tone({ type: 'sine', freq: 130, endFreq: 65, gain: 0.11, duration: 0.24, noise: 0.2, filter: 700 }); }
  clear() { this.tone({ type: 'triangle', freq: 220, endFreq: 660, gain: 0.13, duration: 0.34, noise: 0.06 }); }
  boss() { this.tone({ type: 'sawtooth', freq: 58, endFreq: 29, gain: 0.19, duration: 0.75, noise: 0.3, filter: 600 }); }
  win() { this.tone({ type: 'triangle', freq: 330, endFreq: 990, gain: 0.12, duration: 0.45 }); setTimeout(() => this.tone({ type: 'triangle', freq: 660, endFreq: 1320, gain: 0.1, duration: 0.33 }), 120); }
}

class Input {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game;
    this.keys = new Set();
    this.mouseDown = false;
    this.pointerLocked = false;
    this.wantDash = false;
    this.wantInteract = false;
    this.wantMute = false;

    document.addEventListener('keydown', e => {
      if (['KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight','KeyE','KeyM','KeyR'].includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
      if (e.code === 'Space') this.wantDash = true;
      if (e.code === 'KeyE') this.wantInteract = true;
      if (e.code === 'KeyM') this.wantMute = true;
    });
    document.addEventListener('keyup', e => this.keys.delete(e.code));
    canvas.addEventListener('mousedown', e => {
      if (e.button === 0) this.mouseDown = true;
      if (document.pointerLockElement !== canvas && this.game.state === 'playing') canvas.requestPointerLock();
    });
    document.addEventListener('mouseup', e => { if (e.button === 0) this.mouseDown = false; });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('mousemove', e => {
      if (document.pointerLockElement !== canvas || this.game.state !== 'playing') return;
      const p = this.game.player;
      p.yaw -= e.movementX * 0.00215;
      p.pitch -= e.movementY * 0.0019;
      p.pitch = clamp(p.pitch, -1.42, 1.42);
    });
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === canvas;
      this.game.onPointerLockChange(this.pointerLocked);
    });
  }
  down(code) { return this.keys.has(code); }
  consumeFrameFlags() {
    const flags = { dash: this.wantDash, interact: this.wantInteract, mute: this.wantMute };
    this.wantDash = false;
    this.wantInteract = false;
    this.wantMute = false;
    return flags;
  }
}

class Player {
  constructor() {
    this.position = new THREE.Vector3(0, 0, 0);
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.maxHealth = 6;
    this.health = 6;
    this.coins = 0;
    this.items = [];
    this.stats = {
      damage: 22,
      fireDelay: 0.17,
      speed: 7.35,
      acceleration: 28,
      spread: 0.011,
      pellets: 1,
      crit: 0.08,
      dashPower: 16.5,
      dashCooldown: 0.88,
      knockback: 5.0,
      lifeSteal: 0,
      burn: false,
      ricochet: 0,
      reloadBlessing: 0,
      magnet: 0
    };
    this.fireCooldown = 0;
    this.dashCooldown = 0;
    this.invuln = 0;
    this.combo = 0;
    this.kills = 0;
  }
  reset() {
    const fresh = new Player();
    Object.assign(this, fresh);
  }
  heal(amount) {
    const before = this.health;
    this.health = clamp(this.health + amount, 0, this.maxHealth);
    return this.health - before;
  }
}

const ITEM_POOL = [
  {
    id: 'velvet_caliber', name: 'Velvet Caliber',
    desc: '+40% damage. The gun starts speaking in a bedroom voice.',
    apply: p => { p.stats.damage *= 1.4; p.stats.knockback += 1.2; }
  },
  {
    id: 'nerve_lattice', name: 'Nerve Lattice',
    desc: '+30% fire rate, +speed. Hands become caffeinated spiders.',
    apply: p => { p.stats.fireDelay *= 0.77; p.stats.speed += 0.55; p.stats.acceleration += 3; }
  },
  {
    id: 'meat_compass', name: 'Meat Compass',
    desc: '+2 max health and heal. It points toward whatever hates you most.',
    apply: p => { p.maxHealth += 2; p.health = clamp(p.health + 3, 0, p.maxHealth); }
  },
  {
    id: 'wicked_heel', name: 'Wicked Heel',
    desc: 'Dash harder and more often. Elegant violence for terrible people.',
    apply: p => { p.stats.dashCooldown *= 0.68; p.stats.dashPower += 4.1; p.stats.speed += 0.35; }
  },
  {
    id: 'chorus_barrel', name: 'Chorus Barrel',
    desc: '+1 projectile, wider spread. The barrel harmonizes like a drunk choir.',
    apply: p => { p.stats.pellets += 1; p.stats.spread += 0.012; p.stats.damage *= 0.82; }
  },
  {
    id: 'hot_teeth', name: 'Hot Teeth',
    desc: 'Shots ignite enemies. Dental plan: arson.',
    apply: p => { p.stats.burn = true; p.stats.damage *= 1.08; }
  },
  {
    id: 'glass_saint', name: 'Glass Saint',
    desc: '+25% crit, +damage, -1 max health. Canonize the bullet wound.',
    apply: p => { p.maxHealth = Math.max(2, p.maxHealth - 1); p.health = Math.min(p.health, p.maxHealth); p.stats.crit += 0.25; p.stats.damage *= 1.18; }
  },
  {
    id: 'vampire_receipt', name: 'Vampire Receipt',
    desc: 'Crits steal life. The dungeon itemizes your sins.',
    apply: p => { p.stats.lifeSteal += 0.45; p.stats.crit += 0.08; }
  },
  {
    id: 'rubber_psalm', name: 'Rubber Psalm',
    desc: 'Ricochet chance and tighter handling. The walls learn scripture.',
    apply: p => { p.stats.ricochet += 0.35; p.stats.spread *= 0.72; }
  },
  {
    id: 'coin_magnet', name: 'Greed Magnet',
    desc: 'Coins crawl to you. Capitalism finally acts needy.',
    apply: p => { p.stats.magnet += 1; p.coins += 4; }
  }
];

const ENEMY_DATA = {
  skitter: { hp: 42, speed: 4.65, radius: 0.58, damage: 1, color: 0xff3155, emissive: 0x511020, score: 15 },
  spitter: { hp: 38, speed: 3.15, radius: 0.62, damage: 1, color: 0x78fff1, emissive: 0x0b5550, score: 18 },
  brute: { hp: 110, speed: 2.15, radius: 0.95, damage: 2, color: 0xffa23a, emissive: 0x5a2608, score: 34 },
  wisp: { hp: 30, speed: 5.45, radius: 0.45, damage: 1, color: 0xba7cff, emissive: 0x3c1766, score: 22 },
  turret: { hp: 55, speed: 0, radius: 0.72, damage: 1, color: 0xd9ff7a, emissive: 0x5b6b14, score: 20 },
  boss: { hp: 760, speed: 1.65, radius: 1.75, damage: 2, color: 0x9d4dff, emissive: 0x401276, score: 500 }
};

class Dungeon {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.rng = new RNG(this.seed);
    this.rooms = new Map();
    this.startKey = roomKey(0, 0);
    this.bossKey = null;
    this.bounds = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
    this.generate();
  }
  addRoom(x, y) {
    const key = roomKey(x, y);
    if (this.rooms.has(key)) return this.rooms.get(key);
    const room = {
      key, x, y,
      neighbors: {},
      type: 'combat',
      distance: 0,
      seed: (this.seed ^ ((x + 51) * 73856093) ^ ((y - 17) * 19349663)) >>> 0,
      cleared: false,
      visited: false,
      used: false,
      obstacles: null,
      enemyDefs: null
    };
    this.rooms.set(key, room);
    this.bounds.minX = Math.min(this.bounds.minX, x);
    this.bounds.maxX = Math.max(this.bounds.maxX, x);
    this.bounds.minY = Math.min(this.bounds.minY, y);
    this.bounds.maxY = Math.max(this.bounds.maxY, y);
    return room;
  }
  generate() {
    this.addRoom(0, 0);
    const targetCount = 15;
    let guard = 0;
    while (this.rooms.size < targetCount && guard++ < 1000) {
      const rooms = [...this.rooms.values()];
      const base = this.rng.choice(rooms);
      const dirs = this.rng.shuffle(DIR_LIST);
      for (const d of dirs) {
        const nx = base.x + d.dx;
        const ny = base.y + d.dy;
        const key = roomKey(nx, ny);
        if (!this.rooms.has(key)) {
          // Keep layout from becoming a perfect tumor by rejecting some high-adjacency cells.
          let adjacency = 0;
          for (const od of DIR_LIST) if (this.rooms.has(roomKey(nx + od.dx, ny + od.dy))) adjacency++;
          if (adjacency <= 2 || this.rng.chance(0.35)) {
            this.addRoom(nx, ny);
            break;
          }
        }
      }
    }
    for (const room of this.rooms.values()) {
      for (const d of DIR_LIST) {
        const nk = roomKey(room.x + d.dx, room.y + d.dy);
        if (this.rooms.has(nk)) room.neighbors[d.key] = nk;
      }
    }
    this.assignDistances();
    this.assignTypes();
  }
  assignDistances() {
    const q = [this.rooms.get(this.startKey)];
    const seen = new Set([this.startKey]);
    q[0].distance = 0;
    while (q.length) {
      const room = q.shift();
      for (const nk of Object.values(room.neighbors)) {
        if (seen.has(nk)) continue;
        seen.add(nk);
        const nr = this.rooms.get(nk);
        nr.distance = room.distance + 1;
        q.push(nr);
      }
    }
  }
  assignTypes() {
    const rooms = [...this.rooms.values()];
    const start = this.rooms.get(this.startKey);
    start.type = 'start';
    start.cleared = true;

    const byDist = rooms.filter(r => r.key !== this.startKey).sort((a, b) => b.distance - a.distance);
    const boss = byDist[0];
    boss.type = 'boss';
    boss.cleared = false;
    this.bossKey = boss.key;

    const candidates = byDist.filter(r => r.key !== boss.key && r.distance > 1);
    const treasure = candidates[Math.min(candidates.length - 1, this.rng.int(1, Math.max(1, Math.floor(candidates.length * 0.45))))];
    if (treasure) { treasure.type = 'treasure'; treasure.cleared = true; }

    const shopOptions = candidates.filter(r => r.key !== treasure?.key && r.distance > 2);
    const shop = shopOptions.length ? this.rng.choice(shopOptions) : null;
    if (shop) { shop.type = 'shop'; shop.cleared = true; }

    for (const r of rooms) {
      if (r.type === 'combat') r.cleared = false;
    }
  }
}

class Particle {
  constructor(game, pos, vel, color, life = 0.45, size = 0.12, kind = 'sphere') {
    this.game = game;
    this.life = life;
    this.maxLife = life;
    this.vel = vel.clone();
    const geom = kind === 'box' ? game.geometries.particleBox : game.geometries.particleSphere;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
    this.mesh = new THREE.Mesh(geom, mat);
    this.mesh.scale.setScalar(size);
    this.mesh.position.copy(pos);
    game.scene.add(this.mesh);
  }
  update(dt) {
    this.life -= dt;
    this.vel.y -= 4.5 * dt;
    this.mesh.position.addScaledVector(this.vel, dt);
    this.mesh.material.opacity = Math.max(0, this.life / this.maxLife);
    this.mesh.scale.multiplyScalar(1 + dt * 0.7);
    return this.life > 0;
  }
  destroy() {
    this.game.scene.remove(this.mesh);
    this.mesh.material.dispose();
  }
}

class Projectile {
  constructor(game, pos, vel, opts = {}) {
    this.game = game;
    this.pos = pos.clone();
    this.vel = vel.clone();
    this.owner = opts.owner || 'enemy';
    this.damage = opts.damage || 1;
    this.radius = opts.radius || 0.22;
    this.life = opts.life || 5;
    this.color = opts.color || 0xff3155;
    this.splash = opts.splash || false;
    const geom = game.geometries.projectile;
    const mat = new THREE.MeshStandardMaterial({
      color: this.color,
      emissive: this.color,
      emissiveIntensity: 1.8,
      roughness: 0.3,
      metalness: 0.05
    });
    this.mesh = new THREE.Mesh(geom, mat);
    this.mesh.scale.setScalar(this.radius);
    this.mesh.position.copy(this.pos);
    game.scene.add(this.mesh);
  }
  update(dt) {
    this.life -= dt;
    this.pos.addScaledVector(this.vel, dt);
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.x += dt * 7;
    this.mesh.rotation.y += dt * 9;

    if (this.owner === 'enemy') {
      const p = this.game.player.position;
      const dx = this.pos.x - p.x;
      const dz = this.pos.z - p.z;
      const dy = this.pos.y - PLAYER_HEIGHT * 0.72;
      if (dx * dx + dz * dz + dy * dy < (this.radius + PLAYER_RADIUS + 0.15) ** 2) {
        const dir = new THREE.Vector3(dx, 0, dz).normalize().multiplyScalar(-1);
        this.game.damagePlayer(this.damage, dir);
        this.explode(0xff3155);
        return false;
      }
    }

    if (Math.abs(this.pos.x) > ROOM_HALF - 0.45 || Math.abs(this.pos.z) > ROOM_HALF - 0.45 || this.pos.y < 0.25 || this.life <= 0) {
      this.explode(this.color);
      return false;
    }
    for (const ob of this.game.obstacles) {
      const dx = this.pos.x - ob.x;
      const dz = this.pos.z - ob.z;
      if (dx * dx + dz * dz < (ob.r + this.radius) ** 2 && this.pos.y < ob.h + 0.6) {
        this.explode(this.color);
        return false;
      }
    }
    return true;
  }
  explode(color) {
    const g = this.game;
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * TAU;
      const v = new THREE.Vector3(Math.cos(a) * Math.random() * 2.8, Math.random() * 2.2, Math.sin(a) * Math.random() * 2.8);
      g.spawnParticle(this.pos, v, color, 0.22 + Math.random() * 0.25, 0.08);
    }
  }
  destroy() {
    this.game.scene.remove(this.mesh);
    this.mesh.material.dispose();
  }
}

class Pickup {
  constructor(game, kind, pos, opts = {}) {
    this.game = game;
    this.kind = kind;
    this.pos = pos.clone();
    this.value = opts.value ?? 1;
    this.item = opts.item || null;
    this.price = opts.price || 0;
    this.label = opts.label || '';
    this.stockRef = opts.stockRef || null;
    this.bobSeed = Math.random() * 999;
    this.collected = false;
    this.mesh = this.makeMesh();
    this.mesh.position.copy(this.pos);
    game.scene.add(this.mesh);
  }
  makeMesh() {
    const g = new THREE.Group();
    if (this.kind === 'coin') {
      const coin = new THREE.Mesh(this.game.geometries.coin, this.game.materials.coin);
      coin.rotation.x = Math.PI / 2;
      g.add(coin);
    } else if (this.kind === 'heart') {
      const a = new THREE.Mesh(this.game.geometries.heart, this.game.materials.heart);
      a.scale.set(0.65, 0.65, 0.65);
      g.add(a);
    } else if (this.kind === 'portal') {
      const ring = new THREE.Mesh(this.game.geometries.portalRing, this.game.materials.portal);
      ring.rotation.x = Math.PI / 2;
      ring.scale.set(1.8, 1.8, 1.8);
      const core = new THREE.Mesh(this.game.geometries.portalCore, this.game.materials.portalCore);
      core.scale.setScalar(1.6);
      core.position.y = 0.08;
      g.add(ring, core);
    } else {
      const base = new THREE.Mesh(this.game.geometries.pedestal, this.price > 0 ? this.game.materials.shopPedestal : this.game.materials.pedestal);
      base.position.y = -0.38;
      base.receiveShadow = true;
      base.castShadow = true;
      const icon = new THREE.Mesh(this.game.geometries.item, this.game.materials.item);
      icon.position.y = 0.75;
      icon.castShadow = true;
      const halo = new THREE.Mesh(this.game.geometries.itemHalo, this.game.materials.itemHalo);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.75;
      g.add(base, icon, halo);
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  update(dt, time) {
    this.mesh.position.y = this.pos.y + Math.sin(time * 3.1 + this.bobSeed) * 0.08 + (this.kind === 'item' ? 0.32 : 0.55);
    this.mesh.rotation.y += dt * (this.kind === 'portal' ? 1.8 : 2.4);
    if (this.kind === 'coin' && this.game.player.stats.magnet > 0) {
      const p = this.game.player.position;
      const dx = p.x - this.pos.x;
      const dz = p.z - this.pos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < 80) {
        const d = Math.sqrt(d2) || 1;
        const pull = (1 - d / 9) * 9 * dt;
        this.pos.x += (dx / d) * pull;
        this.pos.z += (dz / d) * pull;
      }
    }
  }
  interactionText() {
    if (this.kind === 'item') {
      if (this.price > 0) return `E — buy ${this.item.name} (${this.price} coins)<br/><small>${this.item.desc}</small>`;
      return `E — take ${this.item.name}<br/><small>${this.item.desc}</small>`;
    }
    if (this.kind === 'portal') return 'E — leave the hole before it files a restraining order';
    return '';
  }
  collect() {
    if (this.collected) return false;
    const p = this.game.player;
    if (this.kind === 'coin') {
      p.coins += this.value;
      this.game.audio.pickup();
      this.game.showFloat(`+${this.value}`, this.pos, '#ffd166');
    } else if (this.kind === 'heart') {
      const healed = p.heal(this.value);
      if (healed <= 0) return false;
      this.game.audio.pickup();
      this.game.showFloat(`+${healed} HP`, this.pos, '#ff3155');
    } else if (this.kind === 'item') {
      if (this.price > 0 && p.coins < this.price) {
        this.game.showToast('Not enough coins, broke little goblin.', 1050);
        return false;
      }
      if (this.price > 0) p.coins -= this.price;
      this.item.apply(p);
      p.items.push(this.item.name);
      this.game.audio.pickup();
      this.game.shake(0.26, 0.18);
      this.game.showToast(`${this.item.name}<br/><small>${this.item.desc}</small>`, 2700);
      this.game.showFloat(this.item.name, this.pos, '#78fff1');
      if (this.stockRef) this.stockRef.sold = true;
      else if (this.price === 0) this.game.currentRoom.used = true;
    } else if (this.kind === 'portal') {
      this.game.winRun();
    }
    this.collected = true;
    this.game.scene.remove(this.mesh);
    return true;
  }
  destroy() { this.game.scene.remove(this.mesh); }
}

class Enemy {
  constructor(game, type, x, z) {
    this.game = game;
    this.type = type;
    const data = ENEMY_DATA[type];
    this.maxHp = data.hp;
    this.hp = data.hp;
    this.speed = data.speed;
    this.radius = data.radius;
    this.damage = data.damage;
    this.score = data.score;
    this.pos = new THREE.Vector3(x, 0, z);
    this.vel = new THREE.Vector3();
    this.attackCd = game.rng.float(0.25, 1.1);
    this.shootCd = game.rng.float(0.4, 1.2);
    this.specialCd = game.rng.float(2, 5);
    this.summonCd = 6.5;
    this.hitFlash = 0;
    this.burnTime = 0;
    this.dead = false;
    this.spawnT = 0;
    this.mesh = this.makeMesh(data);
    this.mesh.position.set(x, 0, z);
    this.mesh.userData.enemy = this;
    this.mesh.traverse(o => { o.userData.enemy = this; });
    game.scene.add(this.mesh);
  }
  makeMesh(data) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: data.color,
      emissive: data.emissive,
      emissiveIntensity: 0.7,
      roughness: 0.68,
      metalness: 0.04
    });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.5 });
    this.baseMaterial = mat;

    if (this.type === 'boss') {
      const body = new THREE.Mesh(this.game.geometries.bossBody, mat);
      body.scale.set(1.25, 1.0, 1.25);
      body.position.y = 1.65;
      body.castShadow = true;
      const maw = new THREE.Mesh(this.game.geometries.bossMaw, new THREE.MeshStandardMaterial({ color: 0x08030d, roughness: 0.9 }));
      maw.position.set(0, 1.34, -1.35);
      maw.rotation.x = Math.PI / 2;
      maw.scale.set(1.2, 0.55, 1.2);
      const eye = new THREE.Mesh(this.game.geometries.eye, eyeMat);
      eye.position.set(0, 2.25, -1.18);
      eye.scale.set(0.55, 0.24, 0.55);
      group.add(body, maw, eye);
      for (let i = 0; i < 8; i++) {
        const horn = new THREE.Mesh(this.game.geometries.spike, mat);
        const a = i / 8 * TAU;
        horn.position.set(Math.cos(a) * 1.2, 2.15 + (i % 2) * 0.18, Math.sin(a) * 1.2);
        horn.rotation.z = -Math.cos(a) * 0.8;
        horn.rotation.x = Math.sin(a) * 0.8;
        horn.scale.setScalar(0.65);
        group.add(horn);
      }
      return group;
    }

    let bodyGeom = this.game.geometries.enemyBody;
    if (this.type === 'brute') bodyGeom = this.game.geometries.bruteBody;
    if (this.type === 'wisp') bodyGeom = this.game.geometries.wispBody;
    if (this.type === 'turret') bodyGeom = this.game.geometries.turretBody;

    const body = new THREE.Mesh(bodyGeom, mat);
    body.position.y = this.type === 'wisp' ? 1.35 : data.radius;
    body.scale.setScalar(this.type === 'brute' ? 1.25 : 1);
    body.castShadow = true;
    group.add(body);

    const eye = new THREE.Mesh(this.game.geometries.eye, eyeMat);
    eye.position.set(0, this.type === 'brute' ? 1.38 : 1.0, -data.radius * 0.84);
    eye.scale.set(0.22, 0.11, 0.22);
    group.add(eye);

    if (this.type === 'skitter') {
      for (let i = 0; i < 6; i++) {
        const leg = new THREE.Mesh(this.game.geometries.leg, mat);
        const side = i % 2 ? 1 : -1;
        leg.position.set(side * 0.54, 0.42, -0.38 + Math.floor(i / 2) * 0.38);
        leg.rotation.z = side * 0.9;
        leg.rotation.x = 0.2;
        leg.scale.set(0.65, 0.65, 0.65);
        group.add(leg);
      }
    }
    return group;
  }
  center() {
    const y = this.type === 'boss' ? 1.7 : (this.type === 'wisp' ? 1.35 : this.radius + 0.28);
    return new THREE.Vector3(this.pos.x, y, this.pos.z);
  }
  update(dt, time) {
    if (this.dead) return;
    this.spawnT += dt;
    this.hitFlash = Math.max(0, this.hitFlash - dt * 6);
    this.attackCd -= dt;
    this.shootCd -= dt;
    this.specialCd -= dt;
    if (this.burnTime > 0) {
      this.burnTime -= dt;
      this.hp -= 8 * dt;
      if (Math.random() < dt * 12) {
        this.game.spawnParticle(this.center(), new THREE.Vector3((Math.random() - 0.5) * 1.2, Math.random() * 1.7, (Math.random() - 0.5) * 1.2), 0xff7a1a, 0.28, 0.08);
      }
      if (this.hp <= 0) this.die();
    }

    if (this.type === 'boss') this.updateBoss(dt, time);
    else this.updateCommon(dt, time);

    const pulse = this.hitFlash > 0 ? 1 + this.hitFlash * 0.09 : 1;
    this.mesh.scale.setScalar(pulse);
    this.baseMaterial.emissiveIntensity = this.hitFlash > 0 ? 2.3 : (this.burnTime > 0 ? 1.7 : 0.72);
    this.mesh.position.set(this.pos.x, 0, this.pos.z);
    this.mesh.rotation.y = Math.atan2(this.game.player.position.x - this.pos.x, this.game.player.position.z - this.pos.z);
    if (this.type === 'wisp') this.mesh.position.y = Math.sin(time * 5 + this.spawnT) * 0.2;
  }
  updateCommon(dt, time) {
    const p = this.game.player.position;
    const toP = new THREE.Vector3(p.x - this.pos.x, 0, p.z - this.pos.z);
    const dist = Math.max(0.001, toP.length());
    const dir = toP.clone().multiplyScalar(1 / dist);
    let desired = new THREE.Vector3();

    if (this.type === 'turret') {
      if (this.shootCd <= 0) {
        this.fireAtPlayer(7.2, 0.04, 0xd9ff7a);
        this.shootCd = 1.25 + Math.random() * 0.45;
      }
    } else if (this.type === 'spitter' || this.type === 'wisp') {
      const ideal = this.type === 'wisp' ? 8.5 : 9.5;
      if (dist < ideal - 2) desired.addScaledVector(dir, -1);
      else if (dist > ideal + 2) desired.add(dir);
      const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(Math.sin(time * (this.type === 'wisp' ? 2.7 : 1.6) + this.spawnT * 2));
      desired.addScaledVector(side, this.type === 'wisp' ? 0.9 : 0.45);
      if (this.shootCd <= 0) {
        this.fireAtPlayer(this.type === 'wisp' ? 8.5 : 6.2, this.type === 'wisp' ? 0.075 : 0.035, this.type === 'wisp' ? 0xba7cff : 0x78fff1);
        this.shootCd = this.type === 'wisp' ? 1.05 : 1.55;
      }
    } else {
      desired.copy(dir);
      if (dist < this.radius + PLAYER_RADIUS + 0.55 && this.attackCd <= 0) {
        this.game.damagePlayer(this.damage, dir);
        this.attackCd = this.type === 'brute' ? 1.0 : 0.62;
      }
    }

    if (desired.lengthSq() > 0.0001) desired.normalize();
    this.vel.lerp(desired.multiplyScalar(this.speed), 1 - Math.exp(-dt * 6));
    this.pos.addScaledVector(this.vel, dt);
    this.resolveWorldCollision();
  }
  updateBoss(dt, time) {
    this.summonCd -= dt;
    const p = this.game.player.position;
    const toP = new THREE.Vector3(p.x - this.pos.x, 0, p.z - this.pos.z);
    const dist = Math.max(0.001, toP.length());
    const dir = toP.clone().multiplyScalar(1 / dist);
    const phase = this.hp / this.maxHp < 0.48 ? 2 : 1;
    let desired = new THREE.Vector3();
    if (dist > 7.3) desired.add(dir);
    if (dist < 4.8) desired.addScaledVector(dir, -0.8);
    desired.add(new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(Math.sin(time * 0.9) * 0.45));
    if (desired.lengthSq() > 0.001) desired.normalize();
    this.vel.lerp(desired.multiplyScalar(this.speed + phase * 0.25), 1 - Math.exp(-dt * 3));
    this.pos.addScaledVector(this.vel, dt);
    this.resolveWorldCollision();

    if (this.shootCd <= 0) {
      const count = phase === 2 ? 5 : 3;
      const spread = phase === 2 ? 0.34 : 0.18;
      this.fireSpread(count, spread, 7.4 + phase * 0.8, 0x9d4dff);
      this.shootCd = phase === 2 ? 0.82 : 1.15;
    }
    if (this.specialCd <= 0) {
      this.radialBurst(phase === 2 ? 28 : 18, phase === 2 ? 6.3 : 5.2);
      this.specialCd = phase === 2 ? 4.4 : 5.8;
      this.game.shake(0.22, 0.25);
      this.game.audio.boss();
    }
    if (this.summonCd <= 0 && this.game.enemies.length < (phase === 2 ? 8 : 6)) {
      for (let i = 0; i < (phase === 2 ? 3 : 2); i++) {
        const a = Math.random() * TAU;
        const r = 4.5 + Math.random() * 3.5;
        const x = clamp(this.pos.x + Math.cos(a) * r, -ROOM_HALF + 4, ROOM_HALF - 4);
        const z = clamp(this.pos.z + Math.sin(a) * r, -ROOM_HALF + 4, ROOM_HALF - 4);
        this.game.spawnEnemy(Math.random() < 0.55 ? 'skitter' : 'wisp', x, z);
        this.game.spawnBurst(new THREE.Vector3(x, 0.7, z), 0xba7cff, 14);
      }
      this.summonCd = phase === 2 ? 7.2 : 9.0;
    }
    if (dist < 3.6 && this.attackCd <= 0) {
      this.game.damagePlayer(2, dir);
      this.game.shake(0.36, 0.22);
      this.attackCd = 1.2;
    }
  }
  resolveWorldCollision() {
    const margin = ROOM_HALF - this.radius - 0.65;
    this.pos.x = clamp(this.pos.x, -margin, margin);
    this.pos.z = clamp(this.pos.z, -margin, margin);
    for (const ob of this.game.obstacles) {
      const dx = this.pos.x - ob.x;
      const dz = this.pos.z - ob.z;
      const min = this.radius + ob.r;
      const d2 = dx * dx + dz * dz;
      if (d2 > 0.0001 && d2 < min * min) {
        const d = Math.sqrt(d2);
        const push = (min - d) / d;
        this.pos.x += dx * push;
        this.pos.z += dz * push;
      }
    }
  }
  fireAtPlayer(speed = 7, spread = 0.03, color = 0xff3155) {
    const origin = this.center();
    const target = this.game.camera.position.clone();
    const dir = target.sub(origin).normalize();
    dir.x += (Math.random() - 0.5) * spread;
    dir.y += (Math.random() - 0.5) * spread;
    dir.z += (Math.random() - 0.5) * spread;
    dir.normalize();
    this.game.projectiles.push(new Projectile(this.game, origin.addScaledVector(dir, this.radius + 0.2), dir.multiplyScalar(speed), { owner: 'enemy', damage: this.damage, radius: 0.23, color }));
    this.game.audio.enemyShoot();
  }
  fireSpread(count, spread, speed, color) {
    const origin = this.center();
    const base = this.game.camera.position.clone().sub(origin).normalize();
    const yaw = Math.atan2(base.x, base.z);
    const pitch = Math.asin(base.y);
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : (i / (count - 1) - 0.5);
      const y = yaw + t * spread;
      const dir = new THREE.Vector3(Math.sin(y) * Math.cos(pitch), Math.sin(pitch), Math.cos(y) * Math.cos(pitch)).normalize();
      this.game.projectiles.push(new Projectile(this.game, origin.clone().addScaledVector(dir, this.radius + 0.2), dir.multiplyScalar(speed), { owner: 'enemy', damage: this.damage, radius: 0.24, color }));
    }
    this.game.audio.enemyShoot();
  }
  radialBurst(count, speed) {
    const origin = this.center();
    for (let i = 0; i < count; i++) {
      const a = i / count * TAU + Math.random() * 0.04;
      const dir = new THREE.Vector3(Math.cos(a), 0.05 + Math.random() * 0.06, Math.sin(a)).normalize();
      this.game.projectiles.push(new Projectile(this.game, origin.clone().addScaledVector(dir, 1.8), dir.multiplyScalar(speed), { owner: 'enemy', damage: 1, radius: 0.2, color: 0xff3155 }));
    }
  }
  hit(damage, dir, crit = false) {
    if (this.dead) return;
    this.hp -= damage;
    this.hitFlash = 1;
    if (this.type !== 'boss') {
      this.pos.x += dir.x * this.game.player.stats.knockback * 0.035;
      this.pos.z += dir.z * this.game.player.stats.knockback * 0.035;
    }
    if (this.game.player.stats.burn) this.burnTime = Math.max(this.burnTime, 2.5);
    this.game.audio.hit(crit);
    if (this.hp <= 0) this.die();
  }
  die() {
    if (this.dead) return;
    this.dead = true;
    this.game.player.kills += 1;
    this.game.score += this.score;
    this.game.spawnBurst(this.center(), this.type === 'boss' ? 0x9d4dff : ENEMY_DATA[this.type].color, this.type === 'boss' ? 90 : 22);
    if (this.type === 'brute') {
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU;
        const dir = new THREE.Vector3(Math.cos(a), 0.08, Math.sin(a)).normalize();
        this.game.projectiles.push(new Projectile(this.game, this.center().addScaledVector(dir, 0.9), dir.multiplyScalar(5.6), { owner: 'enemy', damage: 1, radius: 0.18, color: 0xffa23a }));
      }
    }
    this.game.scene.remove(this.mesh);
  }
}

class Game {
  constructor() {
    this.container = document.getElementById('game');
    this.hud = document.getElementById('hud');
    this.overlay = document.getElementById('overlay');
    this.startButton = document.getElementById('start-button');
    this.healthEl = document.getElementById('health');
    this.statsEl = document.getElementById('stats');
    this.runInfoEl = document.getElementById('run-info');
    this.minimapEl = document.getElementById('minimap');
    this.toastEl = document.getElementById('toast');
    this.interactEl = document.getElementById('interact');
    this.bossbarEl = document.getElementById('bossbar');
    this.bossbarFillEl = document.getElementById('bossbar-fill');
    this.bossbarLabelEl = document.getElementById('bossbar-label');
    this.vignetteEl = document.getElementById('damage-vignette');
    this.crosshairEl = document.getElementById('crosshair');

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x07060a);
    this.scene.fog = new THREE.FogExp2(0x07060a, 0.038);
    this.camera = new THREE.PerspectiveCamera(76, window.innerWidth / window.innerHeight, 0.05, 220);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.container.appendChild(this.renderer.domElement);

    this.audio = new AudioBus();
    this.input = new Input(this.renderer.domElement, this);
    this.player = new Player();
    this.rng = new RNG(123);
    this.clock = new THREE.Clock();
    this.state = 'menu';
    this.score = 0;
    this.runStartedAt = 0;
    this.roomEnteredAt = 0;
    this.toastTimer = 0;
    this.lockToastTimer = 0;
    this.shakePower = 0;
    this.shakeTime = 0;
    this.weaponKick = 0;
    this.crosshairKick = 0;
    this.currentRoom = null;
    this.roomGroup = null;
    this.doorVisuals = [];
    this.obstacles = [];
    this.solidMeshes = [];
    this.enemies = [];
    this.projectiles = [];
    this.particles = [];
    this.pickups = [];
    this.tracers = [];
    this.knownItemIds = new Set();

    this.makeAssets();
    this.setupLights();
    this.makeWeapon();
    this.bindUI();
    this.onResize();
    window.addEventListener('resize', () => this.onResize());

    this.renderer.setAnimationLoop(() => this.update());
  }
  makeAssets() {
    this.geometries = {
      floor: new THREE.BoxGeometry(ROOM_SIZE, 0.25, ROOM_SIZE),
      wall: new THREE.BoxGeometry(1, WALL_HEIGHT, 1),
      doorFrame: new THREE.BoxGeometry(1, 1, 1),
      cube: new THREE.BoxGeometry(1, 1, 1),
      cylinder: new THREE.CylinderGeometry(1, 1, 1, 18),
      enemyBody: new THREE.IcosahedronGeometry(0.72, 1),
      bruteBody: new THREE.DodecahedronGeometry(0.92, 1),
      wispBody: new THREE.OctahedronGeometry(0.55, 1),
      turretBody: new THREE.CylinderGeometry(0.72, 0.9, 1.05, 8),
      bossBody: new THREE.SphereGeometry(1.35, 24, 18),
      bossMaw: new THREE.TorusGeometry(0.52, 0.16, 8, 18),
      eye: new THREE.SphereGeometry(1, 16, 8),
      spike: new THREE.ConeGeometry(0.26, 0.95, 8),
      leg: new THREE.CapsuleGeometry(0.06, 0.7, 4, 8),
      projectile: new THREE.SphereGeometry(1, 12, 8),
      particleSphere: new THREE.SphereGeometry(1, 8, 5),
      particleBox: new THREE.BoxGeometry(1, 1, 1),
      coin: new THREE.CylinderGeometry(0.36, 0.36, 0.08, 24),
      heart: new THREE.DodecahedronGeometry(0.42, 1),
      pedestal: new THREE.CylinderGeometry(0.78, 0.96, 0.55, 12),
      item: new THREE.IcosahedronGeometry(0.38, 1),
      itemHalo: new THREE.TorusGeometry(0.62, 0.025, 8, 32),
      portalRing: new THREE.TorusGeometry(0.8, 0.09, 12, 40),
      portalCore: new THREE.SphereGeometry(0.54, 18, 12)
    };
    this.materials = {
      floor: new THREE.MeshStandardMaterial({ color: 0x17111f, roughness: 0.85, metalness: 0.02 }),
      floorStart: new THREE.MeshStandardMaterial({ color: 0x101f22, roughness: 0.85, metalness: 0.02 }),
      floorBoss: new THREE.MeshStandardMaterial({ color: 0x1a0d22, roughness: 0.86, metalness: 0.02 }),
      wall: new THREE.MeshStandardMaterial({ color: 0x2a2035, roughness: 0.82, metalness: 0.03 }),
      wallTrim: new THREE.MeshStandardMaterial({ color: 0x47314f, roughness: 0.72, metalness: 0.08 }),
      obstacle: new THREE.MeshStandardMaterial({ color: 0x24192e, roughness: 0.92, metalness: 0.05 }),
      obstacleAlt: new THREE.MeshStandardMaterial({ color: 0x35213a, roughness: 0.9, metalness: 0.02 }),
      doorLocked: new THREE.MeshStandardMaterial({ color: 0xff3155, emissive: 0x6c0f1f, emissiveIntensity: 0.8, transparent: true, opacity: 0.62 }),
      doorOpen: new THREE.MeshStandardMaterial({ color: 0x78fff1, emissive: 0x0b6a62, emissiveIntensity: 0.45, transparent: true, opacity: 0.26 }),
      doorBoss: new THREE.MeshStandardMaterial({ color: 0xba7cff, emissive: 0x441266, emissiveIntensity: 0.72, transparent: true, opacity: 0.46 }),
      coin: new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0x8a5b05, emissiveIntensity: 0.52, roughness: 0.35, metalness: 0.45 }),
      heart: new THREE.MeshStandardMaterial({ color: 0xff3155, emissive: 0x7a1024, emissiveIntensity: 0.8, roughness: 0.48 }),
      pedestal: new THREE.MeshStandardMaterial({ color: 0x34233f, emissive: 0x120618, emissiveIntensity: 0.45, roughness: 0.78 }),
      shopPedestal: new THREE.MeshStandardMaterial({ color: 0x31452d, emissive: 0x193a1d, emissiveIntensity: 0.45, roughness: 0.78 }),
      item: new THREE.MeshStandardMaterial({ color: 0x78fff1, emissive: 0x0b6a62, emissiveIntensity: 1.15, roughness: 0.38, metalness: 0.2 }),
      itemHalo: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42 }),
      portal: new THREE.MeshStandardMaterial({ color: 0xba7cff, emissive: 0x9d4dff, emissiveIntensity: 1.4, roughness: 0.25 }),
      portalCore: new THREE.MeshBasicMaterial({ color: 0xff3155, transparent: true, opacity: 0.58 })
    };
  }
  setupLights() {
    const hemi = new THREE.HemisphereLight(0x9db8ff, 0x120611, 0.55);
    this.scene.add(hemi);
    this.mainLight = new THREE.DirectionalLight(0xffd7e2, 0.55);
    this.mainLight.position.set(4, 12, 7);
    this.mainLight.castShadow = true;
    this.mainLight.shadow.mapSize.set(1024, 1024);
    this.mainLight.shadow.camera.left = -22;
    this.mainLight.shadow.camera.right = 22;
    this.mainLight.shadow.camera.top = 22;
    this.mainLight.shadow.camera.bottom = -22;
    this.scene.add(this.mainLight);
    this.roomLight = new THREE.PointLight(0xff3155, 0.55, 44, 2.0);
    this.roomLight.position.set(0, 4.2, 0);
    this.scene.add(this.roomLight);
  }
  makeWeapon() {
    this.weapon = new THREE.Group();
    const matMetal = new THREE.MeshStandardMaterial({ color: 0x1c1822, roughness: 0.44, metalness: 0.72 });
    const matHot = new THREE.MeshStandardMaterial({ color: 0xff3155, emissive: 0xff3155, emissiveIntensity: 0.35, roughness: 0.55 });
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.92, 12), matMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.33, -0.27, -0.76);
    const barrel2 = barrel.clone();
    barrel2.position.x += 0.12;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.25, 0.5), matMetal);
    body.position.set(0.39, -0.31, -0.45);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.19), matHot);
    grip.rotation.x = -0.25;
    grip.position.set(0.44, -0.61, -0.24);
    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.16), matHot);
    sight.position.set(0.39, -0.13, -0.64);
    this.muzzle = new THREE.PointLight(0xffd166, 0, 6, 2);
    this.muzzle.position.set(0.39, -0.25, -1.28);
    this.muzzleFlash = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 5), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0 }));
    this.muzzleFlash.position.copy(this.muzzle.position);
    this.weapon.add(body, barrel, barrel2, grip, sight, this.muzzle, this.muzzleFlash);
    this.camera.add(this.weapon);
  }
  bindUI() {
    this.startButton.addEventListener('click', () => {
      this.audio.start();
      if (this.state === 'menu' || this.state === 'dead' || this.state === 'won') this.startNewRun();
      else if (this.state === 'paused') this.resume();
    });
  }
  setOverlay(title, body, button) {
    this.overlay.querySelector('h1').innerHTML = title;
    this.overlay.querySelector('.tagline').innerHTML = body;
    this.startButton.textContent = button;
    this.overlay.classList.remove('hidden');
  }
  startNewRun() {
    this.state = 'playing';
    this.overlay.classList.add('hidden');
    this.hud.classList.remove('hidden');
    this.player.reset();
    this.score = 0;
    this.runStartedAt = nowSeconds();
    const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    this.rng = new RNG(seed);
    this.dungeon = new Dungeon(seed);
    this.knownItemIds.clear();
    this.clearDynamic();
    this.player.position.set(0, 0, 0);
    this.player.velocity.set(0, 0, 0);
    this.player.yaw = 0;
    this.player.pitch = 0;
    this.enterRoom(this.dungeon.startKey, null);
    this.showToast('Find the purple boss door. Kill what answers.', 2400);
    this.renderer.domElement.requestPointerLock();
  }
  resume() {
    this.state = 'playing';
    this.overlay.classList.add('hidden');
    this.renderer.domElement.requestPointerLock();
  }
  onPointerLockChange(locked) {
    if (!locked && this.state === 'playing') {
      this.state = 'paused';
      this.setOverlay('Paused', 'Mouse released. The dungeon is politely pretending not to eat you.', 'Resume');
    }
  }
  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
  clearDynamic() {
    for (const e of this.enemies) this.scene.remove(e.mesh);
    for (const p of this.projectiles) p.destroy();
    for (const p of this.particles) p.destroy();
    for (const p of this.pickups) p.destroy();
    for (const t of this.tracers) this.scene.remove(t.line);
    this.enemies = [];
    this.projectiles = [];
    this.particles = [];
    this.pickups = [];
    this.tracers = [];
    if (this.roomGroup) {
      this.scene.remove(this.roomGroup);
      this.roomGroup = null;
    }
  }
  enterRoom(key, fromDir) {
    this.clearDynamic();
    const room = this.dungeon.rooms.get(key);
    this.currentRoom = room;
    room.visited = true;
    this.roomEnteredAt = nowSeconds();
    this.buildRoom(room);
    this.audio.door();

    if (fromDir) {
      const od = DIRS[fromDir].opposite;
      if (od === 'N') this.player.position.set(0, 0, -ROOM_HALF + 2.8);
      if (od === 'S') this.player.position.set(0, 0, ROOM_HALF - 2.8);
      if (od === 'E') this.player.position.set(ROOM_HALF - 2.8, 0, 0);
      if (od === 'W') this.player.position.set(-ROOM_HALF + 2.8, 0, 0);
      this.player.velocity.multiplyScalar(0.15);
    } else {
      this.player.position.set(0, 0, 0);
      this.player.velocity.set(0, 0, 0);
    }

    if ((room.type === 'combat' || room.type === 'boss') && !room.cleared) {
      if (room.type === 'boss') {
        this.showToast('THE MAW OF SMALL REGRETS', 2600);
        this.audio.boss();
        this.spawnEnemy('boss', 0, -3.2);
      } else {
        this.showToast(this.roomName(room), 1700);
        this.spawnRoomEnemies(room);
      }
    } else if (room.type === 'treasure') {
      this.showToast('Treasure Room', 1500);
      if (!room.used) {
        if (!room.treasureItem) room.treasureItem = this.chooseItem(room.seed + 123);
        this.spawnItemPedestal(new THREE.Vector3(0, 0, -1.5), 0, room.seed + 123, null, room.treasureItem);
      }
    } else if (room.type === 'shop') {
      this.showToast('Shop — cursed retail therapy', 1600);
      if (!room.used) this.spawnShop(room);
    } else if (room.type === 'start') {
      this.showToast('Start Room — don’t embarrass the gun.', 1900);
      if (!room.used) {
        this.spawnPickup('heart', new THREE.Vector3(-2.1, 0, -2), { value: 1 });
        room.used = true;
      }
    }
    this.updateMinimap();
  }
  roomName(room) {
    const names = ['The Meat Chapel', 'Throat Gallery', 'Basement of Bad Ideas', 'Wet Library', 'The Apology Pit', 'Nerve Pantry', 'Bone Laundromat', 'The Divorce Aquarium'];
    return names[Math.abs(room.seed) % names.length];
  }
  buildRoom(room) {
    if (this.roomGroup) this.scene.remove(this.roomGroup);
    this.roomGroup = new THREE.Group();
    this.scene.add(this.roomGroup);
    this.solidMeshes = [];
    this.doorVisuals = [];
    this.obstacles = [];

    const floorMat = room.type === 'start' ? this.materials.floorStart : (room.type === 'boss' ? this.materials.floorBoss : this.materials.floor);
    const floor = new THREE.Mesh(this.geometries.floor, floorMat);
    floor.position.y = -0.14;
    floor.receiveShadow = true;
    this.roomGroup.add(floor);

    const grid = new THREE.GridHelper(ROOM_SIZE, 15, 0x58314d, 0x23152c);
    grid.position.y = 0.012;
    grid.material.transparent = true;
    grid.material.opacity = 0.33;
    this.roomGroup.add(grid);

    this.addWalls(room);
    this.addRoomDecor(room);

    const accentColor = room.type === 'boss' ? 0xba7cff : (room.type === 'treasure' ? 0xffd166 : 0xff3155);
    this.roomLight.color.setHex(accentColor);
    this.roomLight.intensity = room.type === 'boss' ? 0.9 : 0.58;
  }
  addSolid(mesh) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.roomGroup.add(mesh);
    this.solidMeshes.push(mesh);
  }
  addWallSegment(x, z, sx, sz) {
    const mesh = new THREE.Mesh(this.geometries.wall, this.materials.wall);
    mesh.scale.set(sx, 1, sz);
    mesh.position.set(x, WALL_HEIGHT / 2 - 0.02, z);
    this.addSolid(mesh);
    const trim = new THREE.Mesh(this.geometries.wall, this.materials.wallTrim);
    trim.scale.set(sx + 0.06, 0.08, sz + 0.06);
    trim.position.set(x, WALL_HEIGHT - 0.15, z);
    this.roomGroup.add(trim);
  }
  addWalls(room) {
    const t = 0.82;
    const sideLen = (ROOM_SIZE - DOOR_WIDTH) / 2;
    const addDoor = (dirKey) => {
      const dir = DIRS[dirKey];
      const hasDoor = !!room.neighbors[dirKey];
      const target = hasDoor ? this.dungeon.rooms.get(room.neighbors[dirKey]) : null;
      if (dirKey === 'N' || dirKey === 'S') {
        const z = dirKey === 'N' ? -ROOM_HALF : ROOM_HALF;
        if (hasDoor) {
          this.addWallSegment(-(DOOR_WIDTH / 2 + sideLen / 2), z, sideLen, t);
          this.addWallSegment(DOOR_WIDTH / 2 + sideLen / 2, z, sideLen, t);
          this.addDoorVisual(dirKey, target);
        } else this.addWallSegment(0, z, ROOM_SIZE, t);
      } else {
        const x = dirKey === 'W' ? -ROOM_HALF : ROOM_HALF;
        if (hasDoor) {
          this.addWallSegment(x, -(DOOR_WIDTH / 2 + sideLen / 2), t, sideLen);
          this.addWallSegment(x, DOOR_WIDTH / 2 + sideLen / 2, t, sideLen);
          this.addDoorVisual(dirKey, target);
        } else this.addWallSegment(x, 0, t, ROOM_SIZE);
      }
    };
    addDoor('N'); addDoor('S'); addDoor('E'); addDoor('W');
  }
  addDoorVisual(dirKey, target) {
    const unlocked = this.currentRoom.cleared;
    const boss = target?.type === 'boss';
    const mat = boss ? this.materials.doorBoss : (unlocked ? this.materials.doorOpen : this.materials.doorLocked);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(DOOR_WIDTH - 0.7, WALL_HEIGHT - 1.1, 0.12), mat);
    panel.position.y = (WALL_HEIGHT - 1.1) / 2;
    if (dirKey === 'N') panel.position.set(0, panel.position.y, -ROOM_HALF + 0.12);
    if (dirKey === 'S') panel.position.set(0, panel.position.y, ROOM_HALF - 0.12);
    if (dirKey === 'E') { panel.rotation.y = Math.PI / 2; panel.position.set(ROOM_HALF - 0.12, panel.position.y, 0); }
    if (dirKey === 'W') { panel.rotation.y = Math.PI / 2; panel.position.set(-ROOM_HALF + 0.12, panel.position.y, 0); }
    this.roomGroup.add(panel);
    this.doorVisuals.push(panel);

    const frameMat = boss ? this.materials.doorBoss : this.materials.wallTrim;
    const top = new THREE.Mesh(this.geometries.doorFrame, frameMat);
    top.scale.set(DOOR_WIDTH + 0.55, 0.28, 0.36);
    top.position.y = WALL_HEIGHT - 0.85;
    const left = new THREE.Mesh(this.geometries.doorFrame, frameMat);
    const right = new THREE.Mesh(this.geometries.doorFrame, frameMat);
    left.scale.set(0.32, WALL_HEIGHT - 1.0, 0.36);
    right.scale.copy(left.scale);
    left.position.y = right.position.y = (WALL_HEIGHT - 1.0) / 2;
    if (dirKey === 'N' || dirKey === 'S') {
      const z = dirKey === 'N' ? -ROOM_HALF + 0.25 : ROOM_HALF - 0.25;
      top.position.set(0, top.position.y, z);
      left.position.set(-DOOR_WIDTH / 2, left.position.y, z);
      right.position.set(DOOR_WIDTH / 2, right.position.y, z);
    } else {
      const x = dirKey === 'E' ? ROOM_HALF - 0.25 : -ROOM_HALF + 0.25;
      top.rotation.y = left.rotation.y = right.rotation.y = Math.PI / 2;
      top.position.set(x, top.position.y, 0);
      left.position.set(x, left.position.y, -DOOR_WIDTH / 2);
      right.position.set(x, right.position.y, DOOR_WIDTH / 2);
    }
    this.roomGroup.add(top, left, right);
  }
  addRoomDecor(room) {
    if (!room.obstacles) {
      const rng = new RNG(room.seed ^ 0xace00ff);
      const count = room.type === 'boss' ? 4 : (room.type === 'combat' ? rng.int(3, 6) : rng.int(1, 3));
      room.obstacles = [];
      for (let i = 0; i < count; i++) {
        let x = 0, z = 0, ok = false;
        for (let tries = 0; tries < 40 && !ok; tries++) {
          x = rng.float(-ROOM_HALF + 4.2, ROOM_HALF - 4.2);
          z = rng.float(-ROOM_HALF + 4.2, ROOM_HALF - 4.2);
          ok = Math.hypot(x, z) > 4.0 && Math.abs(x) > DOOR_WIDTH / 2 + 0.7 && Math.abs(z) > DOOR_WIDTH / 2 + 0.7;
        }
        const r = rng.float(0.75, room.type === 'boss' ? 1.25 : 1.55);
        const h = rng.float(1.05, 2.25);
        room.obstacles.push({ x, z, r, h, cylinder: rng.chance(0.55), alt: rng.chance(0.5) });
      }
    }
    for (const ob of room.obstacles) {
      const mesh = new THREE.Mesh(ob.cylinder ? this.geometries.cylinder : this.geometries.cube, ob.alt ? this.materials.obstacleAlt : this.materials.obstacle);
      mesh.position.set(ob.x, ob.h / 2, ob.z);
      if (ob.cylinder) mesh.scale.set(ob.r, ob.h, ob.r);
      else mesh.scale.set(ob.r * 1.6, ob.h, ob.r * 1.6);
      mesh.rotation.y = ob.cylinder ? 0 : (ob.x * 0.17 + ob.z * 0.11);
      this.addSolid(mesh);
      this.obstacles.push(ob);
    }
    // Grimy ceiling ribs, purely aesthetic.
    for (let i = 0; i < 4; i++) {
      const rib = new THREE.Mesh(this.geometries.cube, this.materials.wallTrim);
      rib.scale.set(0.18, 0.18, ROOM_SIZE - 1.5);
      rib.position.set(-10 + i * 6.6, WALL_HEIGHT + 0.05, 0);
      rib.castShadow = true;
      this.roomGroup.add(rib);
    }
  }
  refreshDoorVisuals() {
    for (const panel of this.doorVisuals) panel.material = this.materials.doorOpen;
  }
  spawnRoomEnemies(room) {
    if (!room.enemyDefs) {
      const rng = new RNG(room.seed ^ 0xbadc0de);
      const dist = room.distance;
      const count = clamp(2 + Math.floor(dist * 0.8) + rng.int(0, 2), 3, 8);
      const types = [];
      for (let i = 0; i < count; i++) {
        let pool = ['skitter', 'skitter', 'spitter'];
        if (dist >= 3) pool.push('brute', 'wisp');
        if (dist >= 4) pool.push('turret', 'spitter');
        types.push(rng.choice(pool));
      }
      room.enemyDefs = types.map(type => {
        let x = 0, z = 0, ok = false;
        for (let tries = 0; tries < 80 && !ok; tries++) {
          x = rng.float(-ROOM_HALF + 4, ROOM_HALF - 4);
          z = rng.float(-ROOM_HALF + 4, ROOM_HALF - 4);
          ok = Math.hypot(x, z) > 5.5;
          for (const ob of room.obstacles || []) if (Math.hypot(x - ob.x, z - ob.z) < ob.r + 1.8) ok = false;
        }
        return { type, x, z };
      });
    }
    for (const e of room.enemyDefs) this.spawnEnemy(e.type, e.x, e.z);
  }
  spawnEnemy(type, x, z) {
    const enemy = new Enemy(this, type, x, z);
    this.enemies.push(enemy);
    return enemy;
  }
  spawnPickup(kind, pos, opts = {}) {
    const pickup = new Pickup(this, kind, pos, opts);
    this.pickups.push(pickup);
    return pickup;
  }
  chooseItem(seed) {
    const rng = new RNG(seed);
    let options = ITEM_POOL.filter(i => !this.knownItemIds.has(i.id));
    if (!options.length) options = ITEM_POOL;
    const item = rng.choice(options);
    this.knownItemIds.add(item.id);
    return item;
  }
  spawnItemPedestal(pos, price = 0, seed = Math.floor(Math.random() * 999999), stockRef = null, itemOverride = null) {
    const item = itemOverride || this.chooseItem(seed);
    return this.spawnPickup('item', pos, { item, price, stockRef });
  }
  spawnShop(room) {
    const rng = new RNG(room.seed ^ 0x5150);
    if (!room.shopStock) {
      room.shopStock = [
        { kind: 'item', item: this.chooseItem(room.seed + 1), price: rng.int(5, 8), sold: false },
        { kind: 'item', item: this.chooseItem(room.seed + 2), price: rng.int(7, 11), sold: false },
        { kind: 'heart', value: 2, price: 3, sold: false }
      ];
    }
    const slots = [new THREE.Vector3(-4.2, 0, -1.5), new THREE.Vector3(0, 0, -1.5), new THREE.Vector3(4.2, 0, -1.5)];
    room.shopStock.forEach((stock, i) => {
      if (stock.sold) return;
      if (stock.kind === 'item') this.spawnItemPedestal(slots[i], stock.price, room.seed + i + 1, stock, stock.item);
      else this.spawnPickup('heart', slots[i], { value: stock.value, price: stock.price, label: 'Heart', stockRef: stock });
    });
    this.spawnPickup('coin', new THREE.Vector3(-6, 0, 4), { value: 1 });
  }
  spawnReward() {
    const rng = this.rng;
    const n = rng.int(2, 5);
    for (let i = 0; i < n; i++) {
      const a = rng.float(0, TAU);
      const r = rng.float(0.8, 2.6);
      this.spawnPickup('coin', new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), { value: rng.chance(0.22) ? 2 : 1 });
    }
    if (rng.chance(this.player.health <= 2 ? 0.75 : 0.32)) {
      this.spawnPickup('heart', new THREE.Vector3(rng.float(-2, 2), 0, rng.float(-2, 2)), { value: 1 });
    }
    if (rng.chance(0.08)) this.spawnItemPedestal(new THREE.Vector3(0, 0, 1.8), 0, Math.floor(rng.next() * 999999));
  }
  spawnBurst(pos, color, count = 16) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const s = Math.random() * 4.6 + 1.2;
      const v = new THREE.Vector3(Math.cos(a) * s, Math.random() * 4.4, Math.sin(a) * s);
      this.spawnParticle(pos, v, color, 0.28 + Math.random() * 0.45, 0.055 + Math.random() * 0.08, Math.random() < 0.55 ? 'sphere' : 'box');
    }
  }
  spawnParticle(pos, vel, color, life, size, kind = 'sphere') {
    if (this.particles.length > 260) return;
    this.particles.push(new Particle(this, pos, vel, color, life, size, kind));
  }
  update() {
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.033);
    const time = nowSeconds();

    if (this.state !== 'playing') {
      this.animateMenu(dt, time);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const flags = this.input.consumeFrameFlags();
    if (flags.mute) this.showToast(this.audio.toggleMute() ? 'Muted' : 'Sound on', 900);

    this.updatePlayer(dt, flags);
    this.updateShooting(dt);
    this.updateEnemies(dt, time);
    this.updateProjectiles(dt);
    this.updatePickups(dt, time, flags);
    this.updateParticles(dt);
    this.updateTracers(dt);
    this.checkRoomClear();
    this.updateCamera(dt, time);
    this.updateHUD(time);

    this.renderer.render(this.scene, this.camera);
  }
  animateMenu(dt, time) {
    this.weapon.rotation.z = Math.sin(time * 0.8) * 0.02;
    this.weapon.position.set(0.02, -0.02 + Math.sin(time * 1.4) * 0.01, 0);
    this.muzzle.intensity = Math.max(0, this.muzzle.intensity - dt * 12);
    this.muzzleFlash.material.opacity = Math.max(0, this.muzzleFlash.material.opacity - dt * 9);
  }
  updatePlayer(dt, flags) {
    const p = this.player;
    p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.invuln = Math.max(0, p.invuln - dt);

    const forward = new THREE.Vector3(Math.sin(p.yaw), 0, -Math.cos(p.yaw));
    const right = new THREE.Vector3(Math.cos(p.yaw), 0, Math.sin(p.yaw));
    const wish = new THREE.Vector3();
    if (this.input.down('KeyW')) wish.add(forward);
    if (this.input.down('KeyS')) wish.addScaledVector(forward, -1);
    if (this.input.down('KeyD')) wish.add(right);
    if (this.input.down('KeyA')) wish.addScaledVector(right, -1);
    if (wish.lengthSq() > 0) wish.normalize();

    if (flags.dash && p.dashCooldown <= 0) {
      const d = wish.lengthSq() > 0 ? wish.clone() : forward.clone();
      p.velocity.addScaledVector(d, p.stats.dashPower);
      p.dashCooldown = p.stats.dashCooldown;
      p.invuln = Math.max(p.invuln, 0.16);
      this.shake(0.18, 0.12);
      this.audio.dash();
      for (let i = 0; i < 16; i++) {
        const v = d.clone().multiplyScalar(-Math.random() * 3.5).add(new THREE.Vector3((Math.random()-0.5)*2, Math.random()*1.4, (Math.random()-0.5)*2));
        this.spawnParticle(new THREE.Vector3(p.position.x, 0.35, p.position.z), v, 0x78fff1, 0.25, 0.05);
      }
    }

    const accel = p.stats.acceleration;
    p.velocity.x += wish.x * accel * dt;
    p.velocity.z += wish.z * accel * dt;
    const maxSpeed = p.stats.speed * (this.input.down('ShiftLeft') || this.input.down('ShiftRight') ? 1.08 : 1);
    const horizontalSpeed = Math.hypot(p.velocity.x, p.velocity.z);
    if (horizontalSpeed > maxSpeed && p.dashCooldown < p.stats.dashCooldown - 0.14) {
      const scale = lerp(1, maxSpeed / horizontalSpeed, 0.18);
      p.velocity.x *= scale;
      p.velocity.z *= scale;
    }
    const friction = wish.lengthSq() > 0 ? 3.6 : 8.8;
    p.velocity.x *= Math.exp(-friction * dt);
    p.velocity.z *= Math.exp(-friction * dt);

    p.position.addScaledVector(p.velocity, dt);
    this.tryDoorTransition();
    this.resolvePlayerCollision();
  }
  tryDoorTransition() {
    const p = this.player.position;
    const room = this.currentRoom;
    let dirKey = null;
    if (p.z < -ROOM_HALF + 0.9 && Math.abs(p.x) < DOOR_WIDTH / 2) dirKey = 'N';
    else if (p.z > ROOM_HALF - 0.9 && Math.abs(p.x) < DOOR_WIDTH / 2) dirKey = 'S';
    else if (p.x > ROOM_HALF - 0.9 && Math.abs(p.z) < DOOR_WIDTH / 2) dirKey = 'E';
    else if (p.x < -ROOM_HALF + 0.9 && Math.abs(p.z) < DOOR_WIDTH / 2) dirKey = 'W';
    if (!dirKey || !room.neighbors[dirKey]) return;
    if (!room.cleared) {
      if (nowSeconds() > this.lockToastTimer) {
        this.showToast('Doors are sealed. Finish the room.', 900);
        this.lockToastTimer = nowSeconds() + 1.0;
      }
      const d = DIRS[dirKey];
      p.x -= d.wx * 0.7;
      p.z -= d.wz * 0.7;
      this.player.velocity.multiplyScalar(-0.1);
      return;
    }
    this.enterRoom(room.neighbors[dirKey], dirKey);
  }
  resolvePlayerCollision() {
    const p = this.player.position;
    const margin = ROOM_HALF - PLAYER_RADIUS - 0.38;
    p.x = clamp(p.x, -margin, margin);
    p.z = clamp(p.z, -margin, margin);
    for (const ob of this.obstacles) {
      const dx = p.x - ob.x;
      const dz = p.z - ob.z;
      const min = PLAYER_RADIUS + ob.r + 0.06;
      const d2 = dx * dx + dz * dz;
      if (d2 > 0.000001 && d2 < min * min) {
        const d = Math.sqrt(d2);
        const push = (min - d) / d;
        p.x += dx * push;
        p.z += dz * push;
        this.player.velocity.x *= 0.5;
        this.player.velocity.z *= 0.5;
      }
    }
  }
  updateShooting(dt) {
    if (this.input.mouseDown && this.player.fireCooldown <= 0) this.fireWeapon();
    this.weaponKick = Math.max(0, this.weaponKick - dt * 8.5);
    this.crosshairKick = Math.max(0, this.crosshairKick - dt * 7);
    this.muzzle.intensity = Math.max(0, this.muzzle.intensity - dt * 25);
    this.muzzleFlash.material.opacity = Math.max(0, this.muzzleFlash.material.opacity - dt * 13);
  }
  fireWeapon() {
    const p = this.player;
    p.fireCooldown = p.stats.fireDelay;
    this.audio.shoot();
    this.weaponKick = 1;
    this.crosshairKick = 1;
    this.shake(0.055, 0.08);
    this.muzzle.intensity = 2.5;
    this.muzzleFlash.material.opacity = 0.9;

    const pellets = p.stats.pellets;
    for (let i = 0; i < pellets; i++) {
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      const spread = p.stats.spread * (1 + Math.hypot(p.velocity.x, p.velocity.z) / 16);
      const sx = (Math.random() - 0.5) * spread * (pellets > 1 ? 2.3 : 1.0);
      const sy = (Math.random() - 0.5) * spread * (pellets > 1 ? 2.0 : 1.0);
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
      dir.addScaledVector(right, sx).addScaledVector(up, sy).normalize();
      this.castShot(dir, pellets);
    }
    p.pitch += 0.006 + Math.random() * 0.004;
    p.yaw += (Math.random() - 0.5) * 0.0035;
  }
  castShot(dir, pellets = 1, depth = 0) {
    const origin = this.camera.position.clone();
    const raycaster = new THREE.Raycaster(origin, dir, 0.1, this.player.stats.range);
    const objects = [...this.solidMeshes, ...this.enemies.map(e => e.mesh)];
    const hits = raycaster.intersectObjects(objects, true);
    let end = origin.clone().addScaledVector(dir, this.player.stats.range);
    let hitEnemy = null;
    let hitPoint = null;
    let hitSolid = null;

    for (const h of hits) {
      const enemy = this.enemyFromObject(h.object);
      if (enemy && !enemy.dead) {
        hitEnemy = enemy;
        hitPoint = h.point.clone();
        end.copy(hitPoint);
        break;
      }
      if (!enemy) {
        hitSolid = h;
        hitPoint = h.point.clone();
        end.copy(hitPoint);
        break;
      }
    }

    this.spawnTracer(origin.clone().addScaledVector(dir, 0.45), end, hitEnemy ? 0xfff1c1 : 0x78fff1);

    if (hitEnemy) {
      const crit = Math.random() < this.player.stats.crit || (hitPoint.y > hitEnemy.center().y + 0.25 && hitEnemy.type !== 'boss');
      let dmg = this.player.stats.damage / Math.sqrt(pellets);
      if (crit) dmg *= 1.85;
      hitEnemy.hit(dmg, dir, crit);
      this.score += Math.floor(dmg * (crit ? 0.7 : 0.35));
      this.showFloat(`${Math.floor(dmg)}${crit ? '!' : ''}`, hitPoint, crit ? '#ffd166' : '#ffffff');
      this.spawnBurst(hitPoint, crit ? 0xffd166 : ENEMY_DATA[hitEnemy.type].color, crit ? 12 : 7);
      if (crit && this.player.stats.lifeSteal > 0 && Math.random() < this.player.stats.lifeSteal) this.player.heal(1);
    } else if (hitSolid && this.player.stats.ricochet > 0 && depth < 1 && Math.random() < this.player.stats.ricochet) {
      const normal = hitSolid.face?.normal?.clone() || new THREE.Vector3(0, 0, 1);
      normal.transformDirection(hitSolid.object.matrixWorld);
      const reflected = dir.clone().reflect(normal).normalize();
      this.spawnBurst(hitSolid.point, 0x78fff1, 5);
      this.castShot(reflected, pellets, depth + 1);
    }
  }
  enemyFromObject(obj) {
    let o = obj;
    while (o) {
      if (o.userData?.enemy) return o.userData.enemy;
      o = o.parent;
    }
    return null;
  }
  spawnTracer(start, end, color = 0xffffff) {
    const geom = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.78 });
    const line = new THREE.Line(geom, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.055, maxLife: 0.055 });
  }
  updateTracers(dt) {
    this.tracers = this.tracers.filter(t => {
      t.life -= dt;
      t.line.material.opacity = Math.max(0, t.life / t.maxLife) * 0.78;
      if (t.life <= 0) {
        this.scene.remove(t.line);
        t.line.geometry.dispose();
        t.line.material.dispose();
        return false;
      }
      return true;
    });
  }
  updateEnemies(dt, time) {
    for (const e of this.enemies) e.update(dt, time);
    this.enemies = this.enemies.filter(e => !e.dead);
    const boss = this.enemies.find(e => e.type === 'boss');
    if (boss) {
      this.bossbarEl.classList.remove('hidden');
      this.bossbarFillEl.style.width = `${clamp(boss.hp / boss.maxHp, 0, 1) * 100}%`;
      this.bossbarLabelEl.textContent = 'THE MAW OF SMALL REGRETS';
    } else this.bossbarEl.classList.add('hidden');
  }
  updateProjectiles(dt) {
    this.projectiles = this.projectiles.filter(pr => {
      const alive = pr.update(dt);
      if (!alive) pr.destroy();
      return alive;
    });
  }
  updatePickups(dt, time, flags) {
    let nearest = null;
    let nearestD = 999;
    const p = this.player.position;
    for (const pu of this.pickups) {
      pu.update(dt, time);
      const d = Math.hypot(pu.pos.x - p.x, pu.pos.z - p.z);
      if (pu.kind === 'coin' && d < 1.15) pu.collect();
      if (pu.kind === 'heart' && d < 1.15) {
        if (pu.price > 0) {
          // Paid hearts are handled as interaction prompts below.
        } else pu.collect();
      }
      if ((pu.kind === 'item' || pu.kind === 'portal' || (pu.kind === 'heart' && pu.price > 0)) && d < 2.25 && d < nearestD) {
        nearest = pu;
        nearestD = d;
      }
    }
    if (nearest) {
      let text = nearest.interactionText();
      if (nearest.kind === 'heart' && nearest.price > 0) text = `E — buy heart (${nearest.price} coins)`;
      this.interactEl.innerHTML = text;
      this.interactEl.classList.add('show');
      if (flags.interact) {
        if (nearest.kind === 'heart' && nearest.price > 0) {
          if (this.player.coins >= nearest.price) {
            this.player.coins -= nearest.price;
            nearest.price = 0;
            nearest.collect();
            if (nearest.stockRef) nearest.stockRef.sold = true;
          } else this.showToast('Not enough coins.', 800);
        } else nearest.collect();
      }
    } else {
      this.interactEl.classList.remove('show');
    }
    this.pickups = this.pickups.filter(pu => !pu.collected);
  }
  updateParticles(dt) {
    this.particles = this.particles.filter(p => {
      const alive = p.update(dt);
      if (!alive) p.destroy();
      return alive;
    });
  }
  checkRoomClear() {
    const room = this.currentRoom;
    if (!room || room.cleared || !(room.type === 'combat' || room.type === 'boss')) return;
    if (this.enemies.length === 0) {
      room.cleared = true;
      this.refreshDoorVisuals();
      this.audio.clear();
      this.shake(0.24, 0.2);
      if (room.type === 'boss') {
        this.showToast('Boss dead. Exit portal opened.', 2600);
        this.spawnPickup('portal', new THREE.Vector3(0, 0, 0), {});
        this.score += 1000;
      } else {
        this.showToast('Room purged.', 1100);
        this.spawnReward();
      }
      this.updateMinimap();
    }
  }
  updateCamera(dt, time) {
    const p = this.player;
    const speed = Math.hypot(p.velocity.x, p.velocity.z);
    const bob = Math.sin(time * (7.5 + speed * 0.25)) * Math.min(0.055, speed * 0.006);
    const roll = clamp((this.input.down('KeyA') ? 0.035 : 0) + (this.input.down('KeyD') ? -0.035 : 0), -0.055, 0.055);

    let sx = 0, sy = 0, sz = 0;
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      const k = this.shakePower * (this.shakeTime / Math.max(0.0001, this.shakeDuration));
      sx = (Math.random() - 0.5) * k;
      sy = (Math.random() - 0.5) * k;
      sz = (Math.random() - 0.5) * k * 0.18;
    }

    this.camera.position.set(p.position.x + sx * 0.25, PLAYER_HEIGHT + bob + sz, p.position.z);
    this.camera.rotation.set(p.pitch + sy * 0.015, p.yaw + sx * 0.015, roll, 'YXZ');
    this.camera.fov = lerp(this.camera.fov, 76 + (p.dashCooldown > p.stats.dashCooldown - 0.15 ? 5.0 : 0), 1 - Math.exp(-dt * 8));
    this.camera.updateProjectionMatrix();

    this.weapon.position.set(0.025, -0.012 + bob * 0.5, this.weaponKick * 0.075);
    this.weapon.rotation.x = -this.weaponKick * 0.07 + Math.sin(time * 1.5) * 0.005;
    this.weapon.rotation.y = this.weaponKick * 0.045;
    this.weapon.rotation.z = roll * -0.45;
    this.crosshairEl.style.transform = `scale(${1 + this.crosshairKick * 0.55})`;
  }
  shake(power, duration) {
    if (power > this.shakePower || this.shakeTime <= 0) {
      this.shakePower = power;
      this.shakeTime = duration;
      this.shakeDuration = duration;
    }
  }
  damagePlayer(amount, dir = new THREE.Vector3()) {
    const p = this.player;
    if (p.invuln > 0 || this.state !== 'playing') return;
    p.health -= amount;
    p.invuln = 0.72;
    p.velocity.addScaledVector(dir, 5.5);
    this.shake(0.42, 0.25);
    this.audio.hurt();
    this.vignetteEl.classList.add('flash');
    setTimeout(() => this.vignetteEl.classList.remove('flash'), 140);
    if (p.health <= 0) this.dieRun();
  }
  showFloat(text, worldPos, color = '#ffffff') {
    const v = worldPos.clone().project(this.camera);
    if (v.z < -1 || v.z > 1) return;
    const x = (v.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
    const el = document.createElement('div');
    el.className = 'floatText';
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = color;
    document.body.appendChild(el);
    requestAnimationFrame(() => {
      el.style.transform = `translate(${(Math.random()-0.5)*28}px, -48px) scale(1.08)`;
      el.style.opacity = '0';
    });
    setTimeout(() => el.remove(), 650);
  }
  showToast(html, duration = 1400) {
    this.toastEl.innerHTML = html;
    this.toastEl.classList.add('show');
    this.toastTimer = nowSeconds() + duration / 1000;
    clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => this.toastEl.classList.remove('show'), duration);
  }
  updateHUD(time) {
    const p = this.player;
    let hearts = '';
    for (let i = 1; i <= p.maxHealth; i++) hearts += i <= p.health ? '♥' : '♡';
    this.healthEl.innerHTML = hearts;
    const fireRate = (1 / p.stats.fireDelay).toFixed(1);
    this.statsEl.innerHTML = `DMG ${p.stats.damage.toFixed(1)} · ROF ${fireRate}/s · SPD ${p.stats.speed.toFixed(1)}<br/>Coins ${p.coins} · Items ${p.items.length} · Kills ${p.kills} · Score ${this.score}`;
    const elapsed = Math.floor(time - this.runStartedAt);
    const roomType = this.currentRoom ? this.currentRoom.type.toUpperCase() : '';
    this.runInfoEl.innerHTML = `${roomType}<br/>Enemies ${this.enemies.length} · Dash ${p.dashCooldown <= 0 ? 'READY' : p.dashCooldown.toFixed(1)}<br/>Time ${Math.floor(elapsed/60)}:${String(elapsed%60).padStart(2,'0')}`;
  }
  updateMinimap() {
    const b = this.dungeon.bounds;
    const w = b.maxX - b.minX + 1;
    const h = b.maxY - b.minY + 1;
    this.minimapEl.style.gridTemplateColumns = `repeat(${w}, 14px)`;
    this.minimapEl.innerHTML = '';
    const known = new Set();
    for (const r of this.dungeon.rooms.values()) {
      if (!r.visited) continue;
      known.add(r.key);
      for (const nk of Object.values(r.neighbors)) known.add(nk);
    }
    for (let y = b.minY; y <= b.maxY; y++) {
      for (let x = b.minX; x <= b.maxX; x++) {
        const key = roomKey(x, y);
        const room = this.dungeon.rooms.get(key);
        const cell = document.createElement('div');
        cell.className = 'map-cell';
        if (room && known.has(key)) {
          cell.classList.add('known');
          if (!room.cleared) cell.classList.add('uncleared');
          if (room.type === 'boss') cell.classList.add('boss');
          if (room.type === 'treasure') cell.classList.add('treasure');
          if (room.type === 'shop') cell.classList.add('shop');
          if (room.key === this.currentRoom?.key) cell.classList.add('current');
        }
        this.minimapEl.appendChild(cell);
      }
    }
  }
  dieRun() {
    this.state = 'dead';
    document.exitPointerLock?.();
    this.hud.classList.add('hidden');
    const itemText = this.player.items.length ? this.player.items.join(', ') : 'none, naked as a cursed worm';
    this.setOverlay('You Died', `Score ${this.score}. Kills ${this.player.kills}. Items: ${itemText}.<br/>The dungeon has described your gameplay as “nutritionally void.”`, 'Try Again');
  }
  winRun() {
    this.state = 'won';
    document.exitPointerLock?.();
    this.audio.win();
    this.hud.classList.add('hidden');
    const elapsed = Math.floor(nowSeconds() - this.runStartedAt);
    const itemText = this.player.items.length ? this.player.items.join(', ') : 'none';
    this.setOverlay('Ascended', `You killed the boss and crawled out sparkling with felony energy.<br/>Score ${this.score} · Kills ${this.player.kills} · Time ${Math.floor(elapsed/60)}:${String(elapsed%60).padStart(2,'0')}<br/>Items: ${itemText}`, 'Run It Back');
  }
}

const game = new Game();
window.ICHOR_DESCENT = game;
