import * as THREE from './vendor/three.module.js';

// The recovered Velvet / Glitter body's material model, with mobile garden
// travel and collision handling. Pigment and particle identities stay attached.
const FLOOR = .16 + .245;
const SKIN = .20;
const FOLD_ID = '__velvet_fold__';
const finitePoint = p => p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z);
const clamp = THREE.MathUtils.clamp;

export class SlimePhysics {
  constructor() {
    this.particles = [];
    this.links = [];
    this.pokes = [];
    this.grabbing = false;
    this.foldActive = false;
    this.tearCount = 0;
    this.onBubble = null;
    this.onTear = null;
    this.environment = null;
    this._time = 0;
    this._accumulator = 0;
    this._grabs = new Map();
    this._grab = null;
    this._fold = null;
    this._relinkAt = .35;
    this._bubbleAt = 0;
    this._seed = 47281;
    this._center = new THREE.Vector3();
    this._temp = new THREE.Vector3();
    this._old = [];
    this._bondKeys = new Set();
    this._selected = new Set();
    this._colliders = [];
    this._sphereContacts = new Map();
    this._stepDt = .01;
    this._hasSpheres = false;
    this._focusId = 0;
    this._activeMask = new Uint8Array(90);
    this._sleeping = new Uint8Array(90);
    this._activeCount = 90;
    this._components = [];
    this._recallCount = 0;
    this._recallCooldown = 0;
    this._recallTargets = [];
    this._recallApproaches = new Map();
    this.onRecallMerge = null;
    // Original staggered sunflower disks: 90 nodes, not a replacement sphere.
    const counts = [24, 26, 22, 14, 4];
    const radii = [1.42, 1.52, 1.34, 1.00, .46];
    const heights = [.43, .76, 1.09, 1.40, 1.65];
    let id = 0;
    for (let layer = 0; layer < counts.length; layer++) {
      for (let k = 0; k < counts[layer]; k++) {
        const angle = k * 2.399963229728653 + layer * 1.73;
        const r = radii[layer] * Math.sqrt((k + .32) / counts[layer]);
        const x = Math.cos(angle) * r + .09 * Math.sin(layer * 1.2);
        const z = Math.sin(angle) * r * .88 + .07 * Math.cos(layer * 2.1);
        const y = heights[layer] + .035 * Math.sin(k * 5.18 + layer);
        const pos = new THREE.Vector3(x, y, z);
        this.particles.push({
          pos, vel: new THREE.Vector3(), rest: pos.clone(),
          pigment: new THREE.Vector3(x / 3.6 + .5, y / 2.0, z / 3.2 + .5),
          radius: .375 + .035 * this._random(),
          id: id++, cooldown: 0, strain: 1,
          adhesion: layer === 0 ? 1 : 0,
          groundAnchor: new THREE.Vector3(x, FLOOR, z)
        });
        this._old.push(pos.clone());
      }
    }
    this._initialLinks();
    this._refreshComponents();
  }

  get time() { return this._time; }
  get grabCount() { return this._grabs.size; }
  get activeMass() { return this._activeCount / this.particles.length; }
  get mobility() { return 1 + .65 * (1 - Math.sqrt(this.activeMass)); }
  get recalling() { return this._recallCount > 0; }
  get detachedCount() { return this.particles.length - this._activeCount; }

  _refreshComponents() {
    const n = this.particles.length, parent = Array.from({length:n}, (_,i)=>i);
    const find = i => { while(parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    for (const b of this.links) {
      if (this.particles[b.a].recall || this.particles[b.b].recall) continue;
      const a = find(b.a), c = find(b.b); if(a !== c) parent[c] = a;
    }
    const groups = new Map();
    for(let i=0;i<n;i++) {
      const key = find(i); if(!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(i);
    }
    this._components = [...groups.values()];
    const focused = find(clamp(this._focusId,0,n-1));
    this._activeMask.fill(0); this._activeCount = 0;
    for(let i=0;i<n;i++) if(find(i) === focused && !this.particles[i].recall) { this._activeMask[i]=1; this._activeCount++; }
    if(!this._activeCount) { this._focusId = this.particles.findIndex(p=>!p.recall); if(this._focusId<0)this._focusId=0; this._activeMask[this._focusId]=1; this._activeCount=1; }
  }

  recall() {
    if(this.recalling || this._recallCooldown > 0) return false;
    if(this.foldActive)this.endGrab(FOLD_ID);
    this._refreshComponents();
    const away = this.particles.filter(p=>!this._activeMask[p.id] && !this._selected.has(p.id));
    if(!away.length) return false;
    const center = this.getCenter();
    this._recallApproaches.clear();
    this._recallTargets = this.particles.filter(p=>this._activeMask[p.id]).map(p=>p.id);
    const ids = new Set(away.map(p=>p.id));
    for(let i=this.links.length-1;i>=0;i--) {
      const l=this.links[i]; if(ids.has(l.a)||ids.has(l.b)){this._bondKeys.delete(l.key);this.links.splice(i,1);}
    }
    for(const p of away) {
      const distance=p.pos.distanceTo(center);
      p.recall={start:p.pos.clone(),age:0,delay:(p.id%7)*.018,duration:clamp(.62+Math.sqrt(distance)*.075,.72,1.6),cruise:Math.min(6.05,Math.max(p.pos.y,center.y)+(distance>3?4.7:1.3))};
      p.vel.set(0,0,0);p.adhesion=0;p.cooldown=0;this._sleeping[p.id]=0;
    }
    this._recallCount=away.length;this._recallCooldown=1.8;
    return {count:away.length};
  }

  _recallApproach(target,colliders,key) {
    const cached=this._recallApproaches.get(key);
    if(cached && this._time-cached.time<.18 && cached.target.distanceToSquared(target)<.04)return cached.path;
    const pointClear=(x,z)=>{
      for(const o of colliders) {
        if(o.type==='sphere'){if(Math.hypot(x-o.x,target.y-o.y,z-o.z)<o.r+.195)return false;}
        else if(target.y<o.height+.195 && target.y>(o.bottom??.16)-.195){const q=this._nearest(x,z,o);if(Math.hypot(x-q.x,z-q.z)<o.r+.195)return false;}
      }
      return true;
    };
    const columnClear=(x,z)=>{
      for(const o of colliders) {
        if(o.type==='sphere'){if(o.y+o.r+.20>target.y && Math.hypot(x-o.x,z-o.z)<o.r+.22)return false;}
        else if(o.height+.19>target.y){const q=this._nearest(x,z,o);if(Math.hypot(x-q.x,z-q.z)<o.r+.22)return false;}
      }
      return true;
    };
    let path=[target.clone()];
    if(!columnClear(target.x,target.z)) {
      // Find a low, clear approach beneath an overhang before the final merge.
      // Flying straight down would strand returning mass on an arch's roof.
      const step=.42,start={ix:0,iz:0,x:target.x,z:target.z,parent:null};
      const queue=[start],seen=new Set(['0,0']),directions=[[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
      let found=null;
      for(let i=0;i<queue.length && i<1000;i++) {
        const node=queue[i];
        if(columnClear(node.x,node.z)){found=node;break;}
        for(const [dx,dz] of directions) {
          const ix=node.ix+dx,iz=node.iz+dz,id=ix+','+iz;
          if(Math.abs(ix)>14||Math.abs(iz)>14||seen.has(id))continue;seen.add(id);
          const x=target.x+ix*step,z=target.z+iz*step;
          if(Math.abs(x)>5.15||z>4.65||!pointClear(x,z)||!pointClear((x+node.x)*.5,(z+node.z)*.5))continue;
          queue.push({ix,iz,x,z,parent:node});
        }
      }
      if(found){path=[];for(let node=found;node;node=node.parent)path.push(new THREE.Vector3(node.x,target.y,node.z));}
    }
    this._recallApproaches.set(key,{time:this._time,target:target.clone(),path});return path;
  }

  _advanceRecall(h,colliders) {
    if(!this.recalling)return;
    let arrivals=0;
    const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u);};
    for(const p of this.particles) {
      const r=p.recall;if(!r)continue;
      r.age+=h;const u=clamp((r.age-r.delay)/r.duration,0,1);
      if(r.age<r.delay)continue;
      const anchor=this.particles[this._recallTargets[p.id%this._recallTargets.length]];
      const target=anchor.pos.clone(),path=this._recallApproach(target,colliders,anchor.id),landing=path[0];
      const old=p.pos.clone(),travel=smooth((u-.10)/.58);
      p.pos.x=r.start.x+(landing.x-r.start.x)*travel;
      p.pos.z=r.start.z+(landing.z-r.start.z)*travel;
      const cruise=Math.max(r.cruise,target.y+.5);
      p.pos.y=u<.2?r.start.y+(cruise-r.start.y)*smooth(u/.2):cruise+(target.y-cruise)*smooth((u-.50)/.30);
      if(u>.80) {
        const segments=path.map((q,i)=>i?path[i-1].distanceTo(q):0),total=segments.reduce((a,b)=>a+b,0);
        let distance=total*smooth((u-.80)/.20),point=target;
        for(let i=1;i<path.length;i++){if(distance<=segments[i]){point=path[i-1].clone().lerp(path[i],segments[i]?distance/segments[i]:1);break;}distance-=segments[i];}
        p.pos.copy(point);
      }
      if(u>.68){this._sweep(p,old,colliders);this._collide(p,old,colliders);}
      p.pos.x=clamp(p.pos.x,-5.2,5.2);p.pos.z=this._boundedZ(p.pos.z);p.pos.y=clamp(p.pos.y,this._floorAt(p.pos.x,p.pos.z),6.25);
      p.vel.copy(p.pos).sub(old).multiplyScalar(1/h);if(p.vel.length()>32)p.vel.setLength(32);
      this._old[p.id].copy(p.pos);p.groundAnchor.copy(p.pos);
      if(u>=1) {
        p.recall=null;this._recallCount--;arrivals++;
        p.vel.multiplyScalar(.12);if(p.vel.length()>3.5)p.vel.setLength(3.5);
        p.vel.y=Math.max(-2.5,p.vel.y);p.cooldown=0;p.adhesion=0;
        const near=this._recallTargets.map(i=>({i,d:p.pos.distanceTo(this.particles[i].pos)})).sort((a,b)=>a.d-b.d).slice(0,3);
        for(const q of near)if(q.i!==p.id)this._addLink(q.i,p.id,Math.max(.31,Math.min(q.d,.8)));
      }
    }
    if(arrivals) {
      const c=this.getCenter();
      const kick=Math.min(.42,arrivals*.07);
      for(const p of this.particles)if(this._activeMask[p.id]&&!p.recall) {
        const dx=p.pos.x-c.x,dz=p.pos.z-c.z,d=Math.hypot(dx,dz)||1;
        p.vel.x+=dx/d*kick;p.vel.z+=dz/d*kick;p.vel.y+=kick*.7;
        p.pos.y=Math.max(this._floorAt(p.pos.x,p.pos.z),p.pos.y-kick*.07);
      }
      this.onRecallMerge?.(c.clone(),arrivals,this._recallCount===0);
    }
  }

  _random() {
    this._seed = (1664525 * this._seed + 1013904223) >>> 0;
    return this._seed / 4294967296;
  }

  _initialLinks() {
    this.links.length = 0;
    this._bondKeys.clear();
    for (let a = 0; a < this.particles.length; a++) {
      for (let b = a + 1; b < this.particles.length; b++) {
        const d = this.particles[a].pos.distanceTo(this.particles[b].pos);
        if (d < .68) this._addLink(a, b, d);
      }
    }
  }

  _addLink(a, b, distance) {
    if (a > b) [a, b] = [b, a];
    const key = a * 128 + b;
    if (this._bondKeys.has(key)) return;
    this._bondKeys.add(key);
    this.links.push({a, b, rest: Math.max(.27, distance), base: distance, age: 0, stress: 0, key});
  }

  getCenter(out = new THREE.Vector3()) {
    out.set(0, 0, 0);
    let count=0;
    for (const p of this.particles) if(this._activeMask[p.id]) {out.add(p.pos);count++;}
    return count ? out.multiplyScalar(1/count) : out.copy(this.particles[this._focusId]?.pos || this.particles[0].pos);
  }

  setEnvironment(environment) {
    this.environment = environment || null;
    return this;
  }

  _refreshGrabs() {
    this._selected.clear();
    for (const grab of this._grabs.values()) {
      for (const node of grab.nodes) this._selected.add(node.i);
    }
    this._grab = this._grabs.values().next().value || null;
    this.grabbing = this._grabs.size > 0;
    this.foldActive = this._grabs.has(FOLD_ID) && !!this._fold;
  }

  beginGrab(point, id = 'primary') {
    if (!finitePoint(point)) return false;
    if (id !== FOLD_ID && this._fold) this.endGrab(FOLD_ID);
    let nearest = 0, d2 = Infinity;
    for (let i = 0; i < this.particles.length; i++) {
      if(this.particles[i].recall)continue;
      const d = this.particles[i].pos.distanceToSquared(point);
      if (d < d2) { nearest = i; d2 = d; }
    }
    if (d2 > 2.2 * 2.2) return false;
    if(id!==FOLD_ID){this._focusId=nearest;this._refreshComponents();}
    const anchor = this.particles[nearest].pos;
    const patch = [];
    for (let i = 0; i < this.particles.length; i++) {
      const d = this.particles[i].pos.distanceToSquared(anchor);
      if (d < .62 * .62 && !this.particles[i].recall) patch.push({i, d});
    }
    patch.sort((a, b) => a.d - b.d);
    const nodes = patch.slice(0, 8).map(({i, d}) => {
      this.particles[i].adhesion = 0;
      return {i, weight: i === nearest ? 1 : .75 * Math.exp(-d / .22),
        offset: this.particles[i].pos.clone().sub(point)};
    });
    const start = new THREE.Vector3(point.x, point.y, point.z);
    this._grabs.set(id, {target: start.clone(), smoothed: start.clone(), start,
      previous: start.clone(), nodes, age: 0, extent: 0});
    this._refreshGrabs();
    return true;
  }

  moveGrab(point, id = 'primary') {
    const grab = this._grabs.get(id);
    if (!grab || !finitePoint(point)) return false;
    grab.target.set(clamp(point.x, -5.2, 5.2), clamp(point.y, .32, 6.0), point.z);
    return true;
  }

  endGrab(id) {
    const ids = id === undefined || id === 'all' ? [...this._grabs.keys()] : [id];
    for (const key of ids) {
      const grab = this._grabs.get(key);
      if (grab && grab.extent > .65 && this.onBubble) {
        const p = this.particles[grab.nodes[0].i].pos;
        this.onBubble(p.clone(), Math.min(grab.extent / 3, 1));
      }
      this._grabs.delete(key);
      if (key === FOLD_ID) this._fold = null;
    }
    this._refreshGrabs();
  }

  poke(point) {
    if (!finitePoint(point)) return false;
    this.pokes.push({pos: new THREE.Vector3(point.x, point.y, point.z), age: 0, strength: 1, radius: .56});
    if (this.pokes.length > 6) this.pokes.shift();
    for (const p of this.particles) {
      const dx = p.pos.x - point.x, dz = p.pos.z - point.z;
      const vertical = p.pos.y - point.y;
      const influence = Math.exp(-(dx * dx + dz * dz) / .35 - vertical * vertical / .9);
      p.vel.y -= 1.5 * influence;
      p.vel.x += dx * 1.2 * influence;
      p.vel.z += dz * 1.2 * influence;
      p.pos.y -= .065 * influence;
      p.pos.y = Math.max(this._floorAt(p.pos.x, p.pos.z), p.pos.y);
    }
    return true;
  }

  fold(angleOverride, duration = 3.2) {
    if (this.grabbing || this.foldActive) return false;
    const center = this.getCenter(new THREE.Vector3());
    const angle = Number.isFinite(angleOverride) ? angleOverride : -.45 + this._random();
    const direction = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    // Use the recovered gesture's broad, elevated, curved folding path.
    let best = 0, score = -Infinity;
    for (let i = 0; i < this.particles.length; i++) {
      if(!this._activeMask[i]||this.particles[i].recall)continue;
      const p = this.particles[i].pos;
      const s = (p.x - center.x) * direction.x + (p.z - center.z) * direction.z + .18 * p.y;
      if (s > score) { best = i; score = s; }
    }
    const start = this.particles[best].pos.clone();
    if (!this.beginGrab(start, FOLD_ID)) return false;
    const c1 = start.clone().addScaledVector(direction, .35); c1.y += 2.2;
    const c2 = center.clone().addScaledVector(direction, -.45); c2.y += 2.7;
    const end = center.clone().addScaledVector(direction, -.75); end.y += .55;
    this._fold = {age: 0, duration: Number.isFinite(duration) ? clamp(duration, 2.2, 5.4) : 3.2, start, c1, c2, end, emitted: false};
    this.foldActive = true;
    return true;
  }

  update(dt) {
    if (!Number.isFinite(dt)) return;
    const frameDt = Math.min(Math.max(dt, 0), .06);
    this._accumulator = Math.min(this._accumulator + frameDt, .075);
    const step = .01;
    while (this._accumulator + 1e-10 >= step) {
      this._step(step);
      this._accumulator = Math.max(0, this._accumulator - step);
    }
    for (let i = this.pokes.length - 1; i >= 0; i--) {
      const poke = this.pokes[i];
      poke.age += frameDt;
      poke.strength = Math.exp(-poke.age * .75) * Math.min(1, poke.age * 25 + .4);
      if (poke.age > 4.5) this.pokes.splice(i, 1);
    }
  }

  _floorAt(x, z) {
    const ground = this.environment?.getFloorHeight?.(x, z, this._time);
    return Number.isFinite(ground) ? ground + .245 : FLOOR;
  }

  _boundedZ(z) {
    const bounds = this.environment?.bounds;
    const min = Number.isFinite(bounds?.minZ) ? bounds.minZ : -Infinity;
    const max = Number.isFinite(bounds?.maxZ) ? bounds.maxZ : Infinity;
    return clamp(z, min, max);
  }

  _loadColliders(centerZ) {
    const list = this.environment?.getColliders?.(centerZ, this._time);
    this._colliders = Array.isArray(list) ? list.filter(o => o && Number.isFinite(o.r) && o.r > 0 &&
      (o.type === 'sphere' ? [o.x, o.y, o.z].every(Number.isFinite) :
        Number.isFinite(o.height) && o.height > (Number.isFinite(o.bottom) ? o.bottom : .16) &&
        (o.bottom === undefined || Number.isFinite(o.bottom)) && (o.type === 'post' ? Number.isFinite(o.x) && Number.isFinite(o.z) :
          o.type === 'bar' && [o.ax, o.az, o.bx, o.bz].every(Number.isFinite)))) : [];
    this._hasSpheres = this._colliders.some(o => o.type === 'sphere');
  }

  _recordSphereContact(particle, old, o, nx, ny, nz, depth, desired = particle.pos) {
    const inverseMass = Number.isFinite(o.inverseMass) ? Math.max(0, o.inverseMass) : 1;
    if (!o.dynamic || !inverseMass || o.id === undefined || !this.environment?.applyColliderImpulse) return;
    const h = this._stepDt;
    const vx = (desired.x - old.x) / h - (Number.isFinite(o.vx) ? o.vx : 0);
    const vy = (desired.y - old.y) / h - (Number.isFinite(o.vy) ? o.vy : 0);
    const vz = (desired.z - old.z) / h - (Number.isFinite(o.vz) ? o.vz : 0);
    const inward = Math.max(0, -(vx * nx + vy * ny + vz * nz));
    // Small parcel mass and bounded penetration bias make a whole 90-node
    // body push like one soft object, not ninety full-strength rigid bodies.
    const mass = 1 / (1 / .035 + inverseMass);
    const impulse = mass * (inward + Math.min(1.4, Math.max(0, depth) / h * .14));
    if (impulse < 1e-6) return;
    let contact = this._sphereContacts.get(o.id);
    if (!contact) { contact = {o, inverseMass, nodes: new Map()}; this._sphereContacts.set(o.id, contact); }
    const previous = contact.nodes.get(particle.id);
    if (!previous || impulse > previous.impulse) contact.nodes.set(particle.id, {
      impulse, x: -nx * impulse, y: -ny * impulse, z: -nz * impulse,
      px: o.x + nx * o.r, py: o.y + ny * o.r, pz: o.z + nz * o.r
    });
  }

  _flushSphereImpulses() {
    if (!this.environment?.applyColliderImpulse) return;
    for (const [id, contact] of this._sphereContacts) {
      let x = 0, y = 0, z = 0, px = 0, py = 0, pz = 0, weight = 0;
      for (const node of contact.nodes.values()) {
        x += node.x; y += node.y; z += node.z;
        px += node.px * node.impulse; py += node.py * node.impulse; pz += node.pz * node.impulse; weight += node.impulse;
      }
      const magnitude = Math.hypot(x, y, z);
      const cap = Math.min(.12, .18 / contact.inverseMass) * (this._stepDt / .01);
      if (magnitude > cap) { x *= cap / magnitude; y *= cap / magnitude; z *= cap / magnitude; }
      if (magnitude > 1e-6 && weight > 0) this.environment.applyColliderImpulse(id, {x, y, z}, {x: px / weight, y: py / weight, z: pz / weight});
    }
  }

  _collideSphere(particle, old, o) {
    const p = particle.pos, radius = o.r + SKIN;
    let dx = p.x - o.x, dy = p.y - o.y, dz = p.z - o.z, distance = Math.hypot(dx, dy, dz);
    if (distance >= radius) return;
    if (distance < 1e-9) {
      dx = old.x - o.x; dy = old.y - o.y; dz = old.z - o.z; distance = Math.hypot(dx, dy, dz);
      if (distance < 1e-9) { dx = 0; dy = 1; dz = 0; distance = 1; }
    }
    const nx = dx / distance, ny = dy / distance, nz = dz / distance;
    this._recordSphereContact(particle, old, o, nx, ny, nz, radius - distance);
    p.set(o.x + nx * radius, o.y + ny * radius, o.z + nz * radius);
    const floor = this._floorAt(p.x, p.z);
    // A sphere is not a cylinder. Nodes can climb its curved top, while nodes
    // below its center spread around the footprint without entering the floor.
    if (p.y < floor) {
      p.y = floor;
      const horizontal = Math.sqrt(Math.max(0, radius * radius - (floor - o.y) ** 2));
      let hx = dx, hz = dz, length = Math.hypot(hx, hz);
      if (length < 1e-9) { hx = old.x - o.x; hz = old.z - o.z; length = Math.hypot(hx, hz); }
      if (length < 1e-9) { hx = 1; hz = 0; length = 1; }
      p.x = o.x + hx / length * horizontal; p.z = o.z + hz / length * horizontal;
    }
    p.x = clamp(p.x, -5.2, 5.2); p.z = this._boundedZ(p.z);
    // Near a rail, lift around the ball's exposed upper arc rather than solve
    // the floor and sphere by alternately burying a node in each one.
    const horizontal2 = (p.x - o.x) ** 2 + (p.z - o.z) ** 2;
    if (horizontal2 + (p.y - o.y) ** 2 < radius * radius - 1e-9) {
      p.y = Math.max(p.y, o.y + Math.sqrt(Math.max(0, radius * radius - horizontal2)));
    }
  }

  _sweepSpheres(particle, old, colliders) {
    const p = particle.pos;
    let sx = old.x, sy = old.y, sz = old.z, ex = p.x, ey = p.y, ez = p.z;
    for (let iteration = 0; iteration < 3; iteration++) {
      const dx = ex - sx, dy = ey - sy, dz = ez - sz, a = dx * dx + dy * dy + dz * dz;
      if (a < 1e-12) break;
      let first = 1, hit = null, nx = 0, ny = 0, nz = 0;
      for (const o of colliders) {
        if (o.type !== 'sphere') continue;
        const radius = o.r + SKIN, ox = sx - o.x, oy = sy - o.y, oz = sz - o.z;
        const c = ox * ox + oy * oy + oz * oz - radius * radius;
        if (c < -.0001) continue;
        const b = 2 * (ox * dx + oy * dy + oz * dz), disc = b * b - 4 * a * c;
        if (disc < 0) continue;
        const t = (-b - Math.sqrt(disc)) / (2 * a);
        if (t < -1e-7 || t >= first || t > 1) continue;
        const hx = sx + dx * t - o.x, hy = sy + dy * t - o.y, hz = sz + dz * t - o.z;
        const length = Math.hypot(hx, hy, hz) || 1;
        if (dx * hx + dy * hy + dz * hz >= -1e-10) continue;
        first = Math.max(0, t); hit = o; nx = hx / length; ny = hy / length; nz = hz / length;
      }
      if (!hit) break;
      this._recordSphereContact(particle, old, hit, nx, ny, nz, 0, {x: ex, y: ey, z: ez});
      const hx = sx + dx * first + nx * .0002, hy = sy + dy * first + ny * .0002, hz = sz + dz * first + nz * .0002;
      let rx = dx * (1 - first), ry = dy * (1 - first), rz = dz * (1 - first);
      const inward = Math.min(0, rx * nx + ry * ny + rz * nz);
      rx -= inward * nx; ry -= inward * ny; rz -= inward * nz;
      sx = hx; sy = hy; sz = hz; ex = hx + rx; ey = hy + ry; ez = hz + rz;
    }
    p.set(ex, ey, ez);
  }

  _nearest(x, z, o) {
    if (o.type === 'post') return {x: o.x, z: o.z};
    const dx = o.bx - o.ax, dz = o.bz - o.az;
    const u = clamp(((x - o.ax) * dx + (z - o.az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    return {x: o.ax + dx * u, z: o.az + dz * u};
  }

  _capIsFree(x, y, z, colliders, current) {
    // A touching pair of stacked pieces has no exposed internal cap. Resolving
    // into that cap would make a node bounce between the two solids forever.
    for (const o of colliders) {
      if (o === current) continue;
      if (o.type === 'sphere') {
        if (Math.hypot(x - o.x, y - o.y, z - o.z) < o.r + SKIN - .0001) return false;
        continue;
      }
      const bottom = (Number.isFinite(o.bottom) ? o.bottom : .16) - SKIN;
      if (y <= bottom + .0001 || y >= o.height + SKIN - .0001) continue;
      const q = this._nearest(x, z, o);
      if (Math.hypot(x - q.x, z - q.z) < o.r + SKIN - .0001) return false;
    }
    return true;
  }

  _collide(particle, old, colliders) {
    const p = particle.pos;
    for (const o of colliders) {
      if (o.type === 'sphere') { this._collideSphere(particle, old, o); continue; }
      const top = o.height + SKIN, bottom = (Number.isFinite(o.bottom) ? o.bottom : .16) - SKIN;
      if (p.y >= top || p.y <= bottom) continue;
      const q = this._nearest(p.x, p.z, o);
      let dx = p.x - q.x, dz = p.z - q.z, d2 = dx * dx + dz * dz;
      const rr = o.r + SKIN;
      if (d2 >= rr * rr) continue;
      const canLand = this._capIsFree(p.x, top, p.z, colliders, o);
      const canUnder = bottom >= this._floorAt(p.x, p.z) && this._capIsFree(p.x, bottom, p.z, colliders, o);
      if (old.y >= top - .012 && particle.vel.y <= .2 && canLand) {
        p.y = top; particle.vel.y = Math.max(0, particle.vel.y); continue;
      }
      if (old.y <= bottom + .012 && canUnder) {
        p.y = bottom; particle.vel.y = Math.min(0, particle.vel.y); continue;
      }
      const distance = Math.sqrt(d2), sideDepth = rr - distance;
      // This also handles an old saved body lying across a newly authored tier.
      // Use only exposed caps, preserving a free passage beneath a raised slab.
      if (canLand && top - p.y <= sideDepth && (!canUnder || top - p.y <= p.y - bottom)) {
        p.y = top; particle.vel.y = Math.max(0, particle.vel.y); continue;
      }
      if (canUnder && p.y - bottom <= sideDepth) {
        p.y = bottom; particle.vel.y = Math.min(0, particle.vel.y); continue;
      }
      if (d2 < 1e-10) {
        dx = old.x - q.x; dz = old.z - q.z; d2 = dx * dx + dz * dz;
        if (d2 < 1e-10) {
          if (o.type === 'bar') { dx = -(o.bz - o.az); dz = o.bx - o.ax; d2 = dx * dx + dz * dz; }
          if (d2 < 1e-10) { dx = 1; dz = 0; d2 = 1; }
        }
      }
      const d = Math.sqrt(d2);
      p.x = q.x + dx / d * rr; p.z = q.z + dz / d * rr;
    }
  }

  _sweep(particle, old, colliders) {
    // Sweep against finite extruded capsules: curved sides AND both flat caps.
    // A raised bar is a bridge with a usable underside, not a floor-height wall.
    const p = particle.pos;
    let sx = old.x, sy = old.y, sz = old.z, ex = p.x, ey = p.y, ez = p.z;
    for (let iteration = 0; iteration < 4; iteration++) {
      const dx = ex - sx, dy = ey - sy, dz = ez - sz, a = dx * dx + dz * dz;
      if (a + dy * dy < 1e-12) break;
      let first = 1, nx = 0, ny = 0, nz = 0;
      const accept = (t, normalX, normalY, normalZ) => {
        if (t < -1e-7 || t >= first || t > 1) return;
        if (dx * normalX + dy * normalY + dz * normalZ >= -1e-9) return;
        first = Math.max(0, t); nx = normalX; ny = normalY; nz = normalZ;
      };
      const side = (t, normalX, normalZ, o) => {
        const y = sy + dy * t, bottom = (Number.isFinite(o.bottom) ? o.bottom : .16) - SKIN;
        if (y < bottom - .0001 || y > o.height + SKIN + .0001) return;
        const x = sx + dx * t, z = sz + dz * t, q = this._nearest(x, z, o);
        // End-circle arcs inside a capsule's straight section are not surfaces.
        if (Math.hypot(x - q.x, z - q.z) < o.r + SKIN - .0001) return;
        accept(t, normalX, 0, normalZ);
      };
      const circle = (cx, cz, rr, o) => {
        if (a < 1e-12) return;
        const ox = sx - cx, oz = sz - cz, c = ox * ox + oz * oz - rr * rr;
        if (c < -.0001) return;
        const b = 2 * (ox * dx + oz * dz), disc = b * b - 4 * a * c;
        if (disc < 0) return;
        const t = (-b - Math.sqrt(disc)) / (2 * a);
        const hx = sx + dx * t - cx, hz = sz + dz * t - cz, length = Math.hypot(hx, hz) || 1;
        side(t, hx / length, hz / length, o);
      };
      for (const o of colliders) {
        if (o.type === 'sphere') continue;
        const rr = o.r + SKIN, top = o.height + SKIN, bottom = (Number.isFinite(o.bottom) ? o.bottom : .16) - SKIN;
        if (Math.min(sy, ey) > top || Math.max(sy, ey) < bottom) continue;
        const cap = (height, normalY) => {
          if (Math.abs(dy) < 1e-12) return;
          const t = (height - sy) / dy;
          if (t < -1e-7 || t > 1) return;
          const x = sx + dx * t, z = sz + dz * t, q = this._nearest(x, z, o);
          if ((x - q.x) ** 2 + (z - q.z) ** 2 <= rr * rr + 1e-8) accept(t, 0, normalY, 0);
        };
        if (sy >= top - .0001 && dy < 0) cap(top, 1);
        if (sy <= bottom + .0001 && dy > 0) cap(bottom, -1);
        if (o.type === 'post') { circle(o.x, o.z, rr, o); continue; }
        circle(o.ax, o.az, rr, o); circle(o.bx, o.bz, rr, o);
        const bx = o.bx - o.ax, bz = o.bz - o.az, len = Math.hypot(bx, bz);
        if (len < 1e-9) continue;
        const tx = bx / len, tz = bz / len, normalX = -tz, normalZ = tx;
        const distance = (sx - o.ax) * normalX + (sz - o.az) * normalZ;
        const change = dx * normalX + dz * normalZ;
        if (Math.abs(change) < 1e-12) continue;
        for (const sign of [-1, 1]) {
          if (distance * sign < rr - .0001 || change * sign >= 0) continue;
          const t = (rr * sign - distance) / change;
          const along = (sx + dx * t - o.ax) * tx + (sz + dz * t - o.az) * tz;
          if (along >= 0 && along <= len) side(t, normalX * sign, normalZ * sign, o);
        }
      }
      if (first === 1) break;
      const hx = sx + dx * first + nx * .0002, hy = sy + dy * first + ny * .0002, hz = sz + dz * first + nz * .0002;
      let rx = dx * (1 - first), ry = dy * (1 - first), rz = dz * (1 - first);
      const inward = Math.min(0, rx * nx + ry * ny + rz * nz);
      rx -= inward * nx; ry -= inward * ny; rz -= inward * nz;
      sx = hx; sy = hy; sz = hz; ex = hx + rx; ey = hy + ry; ez = hz + rz;
    }
    p.set(ex, ey, ez);
  }

  _step(h) {
    this._time += h;
    this._stepDt = h; this._sphereContacts.clear();
    this._refreshComponents();
    this.environment?.beginStep?.(h, this._time);
    const n = this.particles.length;
    const center = this.getCenter(this._center);
    const previousCenterZ = center.z;
    this._recallCooldown=Math.max(0,this._recallCooldown-h);
    for(const p of this.particles)this._sleeping[p.id]=!this._activeMask[p.id]&&!p.recall&&Math.abs(p.pos.z-center.z)>23?1:0;
    this._loadColliders(center.z);
    const colliders = this._colliders;
    if (this._fold) {
      const f = this._fold, grab = this._grabs.get(FOLD_ID);
      f.age += h;
      const u = Math.min(f.age / f.duration, 1), s = u * u * (3 - 2 * u), v = 1 - s;
      grab.target.copy(f.start).multiplyScalar(v * v * v)
        .addScaledVector(f.c1, 3 * v * v * s).addScaledVector(f.c2, 3 * v * s * s).addScaledVector(f.end, s * s * s);
      if (u > .8 && !f.emitted) {
        f.emitted = true;
        if (this.onBubble) for (let k = 0; k < 5; k++) {
          const bubble = center.clone();
          bubble.x += (this._random() - .5) * .7; bubble.z += (this._random() - .5) * .7;
          bubble.y += .25 + this._random() * .5;
          this.onBubble(bubble, .35 + this._random() * .5);
        }
      }
      if (u >= 1) this.endGrab(FOLD_ID);
    }
    let travelX = 0, travelZ = 0, targetX = 0, targetZ = 0, userGrabs = 0;
    for (const [id, grab] of this._grabs) {
      grab.age += h;
      const change = this._temp.copy(grab.target).sub(grab.smoothed);
      const length = change.length();
      if (length > .145) change.multiplyScalar(.145 / length);
      grab.smoothed.addScaledVector(change, .6);
      grab.extent = Math.max(grab.extent, grab.smoothed.distanceTo(grab.start));
      if (id !== FOLD_ID) {
        travelX += grab.smoothed.x - grab.previous.x; travelZ += grab.smoothed.z - grab.previous.z;
        targetX += grab.smoothed.x; targetZ += grab.smoothed.z; userGrabs++;
      }
      if (this._time > this._bubbleAt && grab.smoothed.y < grab.previous.y - .0015 && grab.extent > .7) {
        this._bubbleAt = this._time + .5;
        if (this.onBubble) this.onBubble(grab.smoothed.clone(), .45);
      }
      grab.previous.copy(grab.smoothed);
    }
    if (userGrabs === 1) {
      travelX /= userGrabs; travelZ /= userGrabs; targetX /= userGrabs; targetZ /= userGrabs;
      const dx = targetX - center.x, dz = targetZ - center.z, distance = Math.hypot(dx, dz);
      const follow = Math.min(.012*this.mobility, Math.max(0, distance - 1.8*Math.sqrt(this.activeMass)) * h * .28*this.mobility);
      travelX = travelX * .30*this.mobility + (distance ? dx / distance * follow : 0);
      travelZ = travelZ * .30*this.mobility + (distance ? dz / distance * follow : 0);
      const travel = Math.hypot(travelX, travelZ);
      const maxTravel=.038*this.mobility;
      if (travel > maxTravel) { travelX *= maxTravel / travel; travelZ *= maxTravel / travel; }
    }
    if(userGrabs>1){travelX=0;travelZ=0;}
    const airDamping = Math.exp(-h * 3.3);
    for (let i = 0; i < n; i++) {
      const p = this.particles[i];
      this._old[i].copy(p.pos);
      p._shiftX = 0; p._shiftZ = 0;
      if(p.recall||this._sleeping[i]){if(this._sleeping[i])p.vel.set(0,0,0);continue;}
      p.cooldown = Math.max(0, p.cooldown - h); p.strain = 1;
      p.vel.multiplyScalar(airDamping); p.vel.y -= 5.5 * h;
      const speed = p.vel.length(); if (speed > 12) p.vel.multiplyScalar(12 / speed);
      p.pos.addScaledVector(p.vel, h);
      // Yielding traction carries the body without replacing the local grab.
      // Opposed two-finger pulls cancel here, leaving a true material stretch.
      if (userGrabs && this._activeMask[i] && !this._selected.has(i)) {
        p.pos.x += travelX; p.pos.z += travelZ;
        p.groundAnchor.x += travelX; p.groundAnchor.z += travelZ;
        p._shiftX += travelX; p._shiftZ += travelZ;
      }
      const dx = center.x - p.pos.x, dz = center.z - p.pos.z, distance = Math.hypot(dx, dz);
      if (distance > 2.6 && this._activeMask[i] && !this._selected.has(i)) {
        const gather = Math.min(.008, (distance - 2.6) * h * .14);
        p.pos.x += dx / distance * gather; p.pos.z += dz / distance * gather;
        p.groundAnchor.x += dx / distance * gather; p.groundAnchor.z += dz / distance * gather;
        p._shiftX += dx / distance * gather; p._shiftZ += dz / distance * gather;
        p.adhesion = 0;
      }
    }

    // Original soft bonds retain yielding, local rupture, and plastic folds.
    for (let k = this.links.length - 1; k >= 0; k--) {
      const bond = this.links[k], a = this.particles[bond.a], b = this.particles[bond.b];
      const d = a.pos.distanceTo(b.pos), strain = d / bond.rest;
      bond.age += h; a.strain = Math.max(a.strain, strain); b.strain = Math.max(b.strain, strain);
      const heldTogether=this._selected.has(bond.a)&&this._selected.has(bond.b)&&[...this._grabs.values()].some(g=>g.nodes.some(q=>q.i===bond.a)&&g.nodes.some(q=>q.i===bond.b));
      const breakStrain=userGrabs?2.25:3.0,breakDistance=userGrabs?.90:1.5;
      bond.stress = strain > breakStrain && d > breakDistance && !heldTogether && !this.foldActive ? bond.stress + h : Math.max(0, bond.stress - h * 2);
      if (bond.stress > (userGrabs?.06:.08)) {
        this._bondKeys.delete(bond.key); this.links.splice(k, 1);
        a.cooldown = b.cooldown = .9; this.tearCount++;
        if (this.onTear && this.tearCount % 5 === 1) this.onTear(a.pos.clone().add(b.pos).multiplyScalar(.5));
        continue;
      }
      if (strain > 1.08 && strain < 2.5) bond.rest += (Math.min(d, bond.base * 1.8) - bond.rest) * h * .3;
      else if (strain < .97) bond.rest += (Math.max(d, bond.base * .78) - bond.rest) * h * .075;
      if (!this.grabbing) bond.rest += (bond.base - bond.rest) * h * .008;
    }

    for (let iteration = 0; iteration < 4; iteration++) {
      for (const bond of this.links) {
        if(this.particles[bond.a].recall||this.particles[bond.b].recall||this._sleeping[bond.a]||this._sleeping[bond.b])continue;
        const pa = this.particles[bond.a].pos, pb = this.particles[bond.b].pos;
        let dx = pb.x - pa.x, dy = pb.y - pa.y, dz = pb.z - pa.z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || .0001;
        const pull = (d - bond.rest) / d * (d > bond.rest ? .012 : .045);
        dx *= pull; dy *= pull; dz *= pull;
        pa.x += dx; pa.y += dy; pa.z += dz; pb.x -= dx; pb.y -= dy; pb.z -= dz;
      }
      for (let a = 0; a < n; a++) {
        if(this.particles[a].recall||this._sleeping[a])continue;
        const pa = this.particles[a].pos;
        for (let b = a + 1; b < n; b++) {
          if(this.particles[b].recall||this._sleeping[b])continue;
          const pb = this.particles[b].pos;
          let dx = pb.x - pa.x, dy = pb.y - pa.y, dz = pb.z - pa.z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > .31 * .31 || d2 < 1e-10) continue;
          const d = Math.sqrt(d2), correction = (.31 - d) / d * .32;
          dx *= correction; dy *= correction; dz *= correction;
          pa.x -= dx; pa.y -= dy; pa.z -= dz; pb.x += dx; pb.y += dy; pb.z += dz;
        }
      }
      for (const grab of this._grabs.values()) for (const node of grab.nodes) {
        const p = this.particles[node.i].pos;
        const delta = this._temp.copy(grab.smoothed).add(node.offset).sub(p).multiplyScalar(.30 * node.weight);
        const length = delta.length(), maxCorrection = h * 12*this.mobility / 4;
        if (length > maxCorrection) delta.multiplyScalar(maxCorrection / length);
        p.add(delta);
      }
      for (const particle of this.particles) {
        if(particle.recall||this._sleeping[particle.id])continue;
        const p = particle.pos, floor = this._floorAt(p.x, p.z);
        if (particle.adhesion && !this._selected.has(particle.id)) {
          if ((particle.strain > 1.6 && p.y > floor + .08) || p.y > floor + .24) particle.adhesion = 0;
          else {
            const stick = userGrabs ? .008 : .045;
            p.x += (particle.groundAnchor.x - p.x) * stick;
            p.z += (particle.groundAnchor.z - p.z) * stick;
            p.y += (floor - p.y) * .45;
          }
        }
        p.y = clamp(p.y, floor, 6.25); p.x = clamp(p.x, -5.2, 5.2); p.z = this._boundedZ(p.z);
        this._collide(particle, this._old[particle.id], colliders);
      }
    }
    // Detached mass keeps its own world position. Nothing tethers the held
    // island to old fragments or a global bounding box.
    for (let i = 0; i < n; i++) {
      const particle = this.particles[i], p = particle.pos, old = this._old[i];
      if(particle.recall||this._sleeping[i])continue;
      const delta = this._temp.copy(p).sub(old);
      const movement = delta.length(), maxMove = h * 14;
      if (movement > maxMove) p.copy(old).addScaledVector(delta, maxMove / movement);
      this._sweep(particle, old, colliders);
      if (this._hasSpheres) this._sweepSpheres(particle, old, colliders);
      this._collide(particle, old, colliders);
      if (this._hasSpheres) this._collide(particle, old, colliders);
      p.x = clamp(p.x, -5.2, 5.2); p.z = this._boundedZ(p.z); p.y = clamp(p.y, this._floorAt(p.x, p.z), 6.25);
      particle.vel.copy(p).sub(old).multiplyScalar(1 / h);
      // Bulk traction is an imposed surface movement, not a new impulse every
      // fixed step. Remove its applied part from inferred velocity so a long
      // touch cannot accelerate unselected material away from the grabbed patch.
      const shift = Math.hypot(particle._shiftX, particle._shiftZ);
      if (shift > 1e-10) {
        const ux = particle._shiftX / shift, uz = particle._shiftZ / shift;
        const applied = clamp((p.x - old.x) * ux + (p.z - old.z) * uz, 0, shift);
        particle.vel.x -= ux * applied / h; particle.vel.z -= uz * applied / h;
      }
      const floor = this._floorAt(p.x, p.z);
      if (p.y < floor + .012) {
        particle.vel.y = Math.max(0, particle.vel.y) * .05;
        particle.vel.x *= userGrabs ? .965 : .91; particle.vel.z *= userGrabs ? .965 : .91;
        if (!this._selected.has(i) && !particle.adhesion && particle.vel.length() < .4) {
          particle.adhesion = 1; particle.groundAnchor.copy(p);
        }
      }
      if (particle.adhesion) particle.groundAnchor.lerp(p, h * (userGrabs ? 4 : .45));
    }
    this._advanceRecall(h,colliders);
    if (this._time > this._relinkAt) {
      this._relinkAt = this._time + .28;
      const degree = new Uint8Array(n);
      for (const bond of this.links) { degree[bond.a]++; degree[bond.b]++; }
      for (let a = 0; a < n; a++) {
        if (this.particles[a].recall || this._sleeping[a] || this.particles[a].cooldown > 0 || degree[a] > 18) continue;
        for (let b = a + 1; b < n; b++) {
          if (this.particles[b].recall || this._sleeping[b] || this.particles[b].cooldown > 0 || degree[b] > 18 || this._bondKeys.has(a * 128 + b)) continue;
          const d = this.particles[a].pos.distanceTo(this.particles[b].pos);
          if (d < .57 && d > .26) { this._addLink(a, b, d); degree[a]++; degree[b]++; }
        }
      }
    }
    if (!this.particles.every(p => finitePoint(p.pos) && finitePoint(p.vel))) this.reset(0, Number.isFinite(previousCenterZ) ? previousCenterZ : 0);
    else {this._refreshComponents();this._flushSphereImpulses();}
  }

  translate(dx, dz) {
    if (!Number.isFinite(dx) || !Number.isFinite(dz)) return false;
    for (let i = 0; i < this.particles.length; i++) {
      for (const p of [this.particles[i].pos, this.particles[i].groundAnchor, this._old[i]]) { p.x += dx; p.z += dz; }
    }
    for (const grab of this._grabs.values()) for (const key of ['target', 'smoothed', 'start', 'previous']) { grab[key].x += dx; grab[key].z += dz; }
    if (this._fold) for (const key of ['start', 'c1', 'c2', 'end']) { this._fold[key].x += dx; this._fold[key].z += dz; }
    for (const poke of this.pokes) { poke.pos.x += dx; poke.pos.z += dz; }
    return true;
  }

  recenter(x = 0, z = this.getCenter(this._center).z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    const center = this.getCenter(this._center);
    return this.translate(x - center.x, z - center.z);
  }

  reset(x = 0, z = 0) {
    if (typeof x === 'object') { z = x.z ?? 0; x = x.x ?? 0; }
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    x = clamp(x, -3.5, 3.5);
    const bounds = this.environment?.bounds;
    if (Number.isFinite(bounds?.maxZ)) z = Math.min(z, bounds.maxZ - 1.6);
    if (Number.isFinite(bounds?.minZ)) z = Math.max(z, bounds.minZ + 1.6);
    this._grabs.clear(); this._fold = null; this._refreshGrabs(); this.pokes.length = 0;
    this._accumulator = 0;this._focusId=0;this._recallCount=0;this._recallCooldown=0;this._sleeping.fill(0);
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.recall=null;
      p.pos.copy(p.rest); p.pos.x += x; p.pos.z += z;
      p.vel.set(0, 0, 0); p.cooldown = 0; p.strain = 1; p.adhesion = i < 24 ? 1 : 0;
      p.groundAnchor.copy(p.pos); p.groundAnchor.y = this._floorAt(p.pos.x, p.pos.z);
      this._old[i].copy(p.pos);
    }
    this._initialLinks();this._refreshComponents();
    return true;
  }

  serialize() {
    return {
      version: 2, focusId:this._focusId, recalling:this.recalling, time: this._time, seed: this._seed, tearCount: this.tearCount,
      particles: this.particles.map(p => {
        const anchor = p.adhesion ? p.groundAnchor : p.pos;
        return [p.pos.x, p.pos.y, p.pos.z, p.vel.x, p.vel.y, p.vel.z,
          p.adhesion ? 1 : 0, anchor.x, anchor.y, anchor.z];
      }),
      links: this.links.map(b => [b.a, b.b, b.rest, b.base, b.age, b.stress])
    };
  }

  restore(data) {
    if (!data || ![1,2].includes(data.version) || (data.version===2&&(!Number.isInteger(data.focusId)||data.focusId<0||data.focusId>=this.particles.length)) || !Array.isArray(data.particles) || data.particles.length !== this.particles.length ||
      !Array.isArray(data.links) || data.links.length > 4005 || !Number.isFinite(data.time) || data.time < 0 ||
      !Number.isInteger(data.seed) || data.seed < 0 || data.seed > 0xffffffff ||
      !Number.isInteger(data.tearCount) || data.tearCount < 0) return false;
    if (data.particles.some(p => !Array.isArray(p) || p.length !== 10 || !p.every(Number.isFinite) ||
      Math.abs(p[0]) > 5.3 || p[1] < -.1 || p[1] > 6.5 || Math.abs(p[2]) > 1e8 ||
      p.slice(3, 6).some(v => Math.abs(v) > 40) || (p[6] !== 0 && p[6] !== 1) ||
      Math.abs(p[7]) > 20 || Math.abs(p[8]) > 10 || Math.abs(p[9] - p[2]) > 20)) return false;
    if (data.particles.some(p => Math.abs(this._boundedZ(p[2]) - p[2]) > .00001)) return false;
    const keys = new Set();
    for (const b of data.links) {
      if (!Array.isArray(b) || b.length !== 6 || !b.every(Number.isFinite) || !Number.isInteger(b[0]) ||
        !Number.isInteger(b[1]) || b[0] < 0 || b[1] >= this.particles.length || b[0] >= b[1] ||
        b[2] < .05 || b[2] > 5 || b[3] < .05 || b[3] > 5 || b[4] < 0 || b[5] < 0) return false;
      const key = b[0] * 128 + b[1]; if (keys.has(key)) return false; keys.add(key);
    }
    // Version 2 deliberately permits separated islands anywhere along the course.
    this._focusId=Number.isInteger(data.focusId)?data.focusId:0;this._recallCount=0;this._recallCooldown=0;this._sleeping.fill(0);
    this._grabs.clear(); this._fold = null; this._refreshGrabs(); this.pokes.length = 0; this._accumulator = 0;
    this._time = data.time; this._seed = data.seed; this.tearCount = data.tearCount; this._relinkAt = this._time + .28;
    data.particles.forEach((v, i) => {
      const p = this.particles[i]; p.recall=null;p.pos.set(v[0], v[1], v[2]);
      // Resume peacefully, without replaying a stale throw after app backgrounding.
      p.vel.set(0, 0, 0); p.adhesion = v[6]; p.groundAnchor.set(v[7], v[8], v[9]);
      p.cooldown = 0; p.strain = 1; this._old[i].copy(p.pos);
    });
    this._bondKeys = keys;
    this.links = data.links.map(b => ({a: b[0], b: b[1], rest: b[2], base: b[3], age: b[4], stress: b[5], key: b[0] * 128 + b[1]}));
    this._refreshComponents();if(data.recalling)this.recall();
    return true;
  }
}