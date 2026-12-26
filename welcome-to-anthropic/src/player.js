// You: walking, looking, falling, going through doorways. A room can bend the floor (room.space) and change your size.
import * as THREE from 'three';

const V = () => new THREE.Vector3();
const a = V(), b = V(), c = V(), e1 = V(), e2 = V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), M = new THREE.Matrix4();
const Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);

export const FLAT = {                       // the usual kind of space: y is up
  pos: (p, out) => out.copy(p), turn: (p, out) => out.identity(), from: (w, q, out) => out.copy(w),
};
export const clamp = (x, l, h) => Math.max(l, Math.min(h, x));
export const lerp = (x, y, t) => x + (y - x) * t;
export const smooth = (l, h, x) => { const t = clamp((x - l) / (h - l), 0, 1); return t * t * (3 - 2 * t); };
export const ease = (x, y, k, dt) => y + (x - y) * Math.exp(-k * dt);
export const wrap = (x) => { x = (x + Math.PI) % (2 * Math.PI); return (x < 0 ? x + 2 * Math.PI : x) - Math.PI; };

export class Player {
  constructor() {
    this.room = null; this.p = V(); this.v = V();       // feet, in the room's own flat coordinates
    this.yaw = 0; this.pitch = 0; this.roll = 0; this.size = 1;
    this.eyeH = 1.62; this.crouch = 0; this.r = .24;
    this.ground = true; this.air = this.focus = 0; this.phase = .65 * Math.PI; this.bob = 0; this.dip = 0; this.dipV = 0; this.speed = 0;
    this.free = true;                                    // false while something else moves you
    this.steps = null; this.onCross = null; this.fov = 74; this.kick = 0; this.sway = 0; this.steady = false;
    this.cam = new THREE.PerspectiveCamera(74, 1, .035, 260); this.cam.matrixAutoUpdate = false; this.cam.matrixWorldAutoUpdate = false;
    this.eye = V(); this.eyeWas = V(); this.q = new THREE.Quaternion(); this.dir = V(); this.frame = new THREE.Quaternion();
    this.dist = 0; this.head = { pos: V(), q: new THREE.Quaternion() };
  }
  get space() { return this.room.space || FLAT; }

  put(room, x, y, z, yaw = 0, pitch = 0) { this.room = room; this.p.set(x, y, z); this.v.set(0, 0, 0); this.yaw = yaw; this.pitch = pitch; this.ground = true;
    this.air = this.speed = this.bob = this.crouch = this.nod = this.dip = this.dipV = this.kick = this.focus = this.roll = 0;
    this.phase = .65 * Math.PI; this.pose(); this.eyeWas.copy(this.eye); }

  // where the eyes are, in the room's real space
  pose() {
    const s = this.size, sp = this.space;
    sp.turn(this.p, this.frame);
    const h = (this.eyeH * (1 - .42 * this.crouch) + (this.steady ? 0 : this.dip)) * s;
    const w = this.steady ? 0 : this.bob * (1 - .79 * this.focus);
    // The foot meets the ground just before the body's lowest point. No sharp cusp.
    c.copy(this.p); c.y += h - Math.cos(this.phase*2 - .44) * .013 * w * s;
    q0.setFromAxisAngle(Y, this.yaw);
    const side = Math.cos(this.phase - .72) * .012 * w * s; a.set(side, 0, 0).applyQuaternion(q0); c.add(a);
    sp.pos(c, this.eye); if (!this.steady && this.room.shake) this.eye.add(this.room.shake);
    this.q.copy(this.frame).multiply(q0).multiply(q1.setFromAxisAngle(X, this.pitch));
    if (!this.steady && this.nod) { this.eye.addScaledVector(e2.set(0, 0, -1).applyQuaternion(this.q), this.nod * .045 * s); this.q.multiply(q1.setFromAxisAngle(X, -this.nod * .03)); }
    if (!this.steady && this.roll) this.q.multiply(q1.setFromAxisAngle(Z, this.roll));
    this.dir.set(0, 0, -1).applyQuaternion(this.q);
    const m = this.cam; m.matrixWorld.compose(this.eye, this.q, e1.set(1, 1, 1)); m.matrixWorldInverse.copy(m.matrixWorld).invert();
  }
  lens(aspect) {
    const m = this.cam, f = (this.fov + (this.steady ? 0 : this.kick) + (this.zoom || 0)) * (1 - .535*this.focus);   // zoom: something a room is doing to your eyes
    // the same width of view on any screen narrower than 16:9
    const v = aspect >= 1.6 ? f * .78 : 2 * Math.atan(Math.tan(f * .78 * Math.PI / 360) * 1.6 / Math.max(.6, aspect)) * 180 / Math.PI;
    m.fov = Math.min(100, v); m.aspect = aspect; m.near = .035 * this.size; let far = this.room.far || 260; for (const p of this.room.portals) if (p.open && p.to) far = Math.max(far, p.to.room.far || 260); m.far = far; m.updateProjectionMatrix();      // (as far as whatever's behind an open door)
  }

  update(dt, k) {
    const room = this.room;
    this.focus = ease(this.focus, k.focus ? 1 : 0, k.focus ? 13 : 17, dt);
    const turn = 1 - .58 * this.focus;
    this.yaw = wrap(this.yaw + k.dyaw * turn); this.pitch = clamp(this.pitch + k.dpitch * turn, -1.53, 1.53);
    this.eyeWas.copy(this.eye);
    if (this.free) {
      if (room.mover) room.mover(this, dt, k); else this.walk(dt, k);
    }
    this.crouch = ease(this.crouch, k.crouch && this.free ? 1 : 0, 15, dt);
    // landing: the knees give, then come back
    this.dipV += (-this.dip * 190 - this.dipV * 20) * dt; this.dip += this.dipV * dt;
    this.nod = ease(this.nod || 0, 0, 16, dt);
    this.kick = ease(this.kick, k.run && this.speed > 2.6 ? 3.8 : 0, 7, dt);
    this.pose();
    this.doorways();
  }

  walk(dt, k) {
    const room = this.room, s = this.size;
    const sp = (k.crouch ? 1.15 : k.run ? 3.9 : 2.05) * (room.pace || 1) * s;
    const l = Math.hypot(k.mx, k.mz) || 1, n = Math.min(1, Math.hypot(k.mx, k.mz)) / l;
    const cs = Math.cos(this.yaw), sn = Math.sin(this.yaw);
    const wx = (k.mx * cs + k.mz * sn) * n * sp, wz = (-k.mx * sn + k.mz * cs) * n * sp;
    const acc = this.ground ? (!k.mx && !k.mz ? 31 : this.v.x*wx + this.v.z*wz < 0 ? 27 : 19) : 3;
    this.v.x = ease(this.v.x, wx, acc, dt); this.v.z = ease(this.v.z, wz, acc, dt);
    if (Math.hypot(this.v.x, this.v.z) < .004 * s) this.v.x = this.v.z = 0;
    const g = (room.g ?? 12.5) * s;
    if (k.jump && this.ground) { this.v.y = 3.75 * s; this.ground = false; this.steps?.('jump', this); }
    if (!this.ground) this.v.y -= g * dt;
    if (room.drag) this.v.y *= Math.exp(-room.drag * dt);
    const total = Math.hypot(this.v.x, this.v.z) * dt; const N = Math.max(1, Math.ceil(total / (.06 * s)));
    const was = a.copy(this.p); const x0 = was.x, z0 = was.z;
    for (let i = 0; i < N; i++) {
      const ox = this.p.x, oz = this.p.z;
      this.p.x += this.v.x * dt / N; this.p.z += this.v.z * dt / N; this.collide();
      const f = this.floorAt(); if (this.ground && f > this.p.y + .42 * s) { this.p.x = ox; this.p.z = oz; }   // too tall to step up
    }
    const f = this.floorAt();
    if (this.ground) {
      if (f < this.p.y - .45 * s) { this.ground = false; this.v.y = 0; this.air = 0; } else this.p.y = ease(this.p.y, f, 16, dt);
      if (Math.abs(this.p.y - f) < .002 * s) this.p.y = f;
    } else {
      this.air += dt; this.p.y += this.v.y * dt;
      const top = room.ceil?.(this.p) ?? 1e9; if (this.p.y + (this.eyeH + .15) * s > top && this.v.y > 0) { this.v.y = 0; }
      if (this.p.y <= f && this.v.y <= 0) { const hit = -this.v.y / s; this.p.y = f; this.v.y = 0; this.ground = true; this.dipV -= Math.min(2.4, hit * .42); if (hit > 1.2) this.steps?.('land', this, hit); }
    }
    const moved = Math.hypot(this.p.x - x0, this.p.z - z0); this.pace(moved, dt);
    room.walked?.(this, dt);
  }
  pace(moved, dt) {
    const s = this.size; this.dist += moved; this.speed = ease(this.speed, moved / Math.max(dt, 1e-4) / s, 17, dt);
    this.bob = ease(this.bob, this.ground ? clamp(this.speed / 2, 0, 1.25) : 0, 12, dt);
    if (this.ground) {
      const w = this.phase; const stride = .78 + .39 * smooth(2.2,3.9,this.speed) - .175 * this.crouch; this.phase += moved / s / stride * Math.PI;
      if (Math.floor(w / Math.PI) !== Math.floor(this.phase / Math.PI)) this.steps?.('step', this);
      if (this.phase > 2000 * Math.PI) this.phase -= 2000 * Math.PI;
    }
  }
  floorAt() { return this.room.floor ? this.room.floor(this.p, this) : 0; }

  collide() {
    const p = this.p, s = this.size, R = this.r * s, feet = p.y + .30 * s, top = p.y + 1.7 * s;
    for (let it = 0; it < 3; it++) {
      let hit = false;
      for (const k of this.room.solids) {
        if (k.off || feet > (k.y1 ?? 1e9) || top < (k.y0 ?? -1e9)) continue;
        if (k.t === 'c') { const dx = p.x - k.x, dz = p.z - k.z, d = Math.hypot(dx, dz), m = k.r + R; if (d < m) { const u = d > 1e-5 ? 1 / d : 0; p.x = k.x + (u ? dx * u : 1) * m; p.z = k.z + dz * u * m; hit = true; } }
        else if (k.t === 'b') {
          const cs = Math.cos(k.a || 0), sn = Math.sin(k.a || 0); const dx = p.x - k.x, dz = p.z - k.z; const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
          const qx = clamp(lx, -k.hx, k.hx), qz = clamp(lz, -k.hz, k.hz); let ex = lx - qx, ez = lz - qz; const d = Math.hypot(ex, ez);
          if (d >= R) continue; let nx, nz;
          if (d > 1e-6) { const m = (R - d) / d; nx = lx + ex * m; nz = lz + ez * m; } else { const px = k.hx - Math.abs(lx), pz = k.hz - Math.abs(lz); if (px < pz) { nx = Math.sign(lx || 1) * (k.hx + R); nz = lz; } else { nz = Math.sign(lz || 1) * (k.hz + R); nx = lx; } }
          p.x = k.x + nx * cs + nz * sn; p.z = k.z - nx * sn + nz * cs; hit = true;
        } else {
          const ax = k.x1 - k.x0, az = k.z1 - k.z0, L = ax * ax + az * az; const t = clamp(((p.x - k.x0) * ax + (p.z - k.z0) * az) / L, 0, 1); const dx = p.x - k.x0 - ax * t, dz = p.z - k.z0 - az * t, d = Math.hypot(dx, dz);
          if (d < R && d > 1e-6) { p.x += dx / d * (R - d); p.z += dz / d * (R - d); hit = true; }
        }
      }
      if (!hit) break;
    }
    this.room.bound?.(p, R);
  }

  // stepping through: the eye crossed the plane of a doorway since the last frame
  doorways() {
    for (let guard = 0; guard < 3; guard++) {
      let through = null;
      for (const d of this.room.portals) {
        if (!d.open || !d.to || d.look) continue;
        e1.copy(this.eyeWas).applyMatrix4(d.inv); e2.copy(this.eye).applyMatrix4(d.inv);
        if (!(e1.z >= 0 && e2.z < 0)) continue;
        const t = e1.z / (e1.z - e2.z), x = lerp(e1.x, e2.x, t), y = lerp(e1.y, e2.y, t);
        if (Math.abs(x) <= d.w / 2 + .02 && y >= -.1 && y <= d.h + .1) { through = d; break; }
      }
      if (!through) return;
      this.cross(through);
    }
  }
  cross(d) {
    const from = this.room, sp = this.space, to = d.to.room;
    sp.turn(this.p, this.frame); sp.pos(this.p, a);
    q0.setFromAxisAngle(Y, this.yaw); q0.premultiply(this.frame);               // facing, level
    b.copy(this.v).applyQuaternion(this.frame);
    q1.setFromRotationMatrix(M.copy(d.warp).scale(e1.set(1 / d.scale, 1 / d.scale, 1 / d.scale))); this.size *= d.scale; b.multiplyScalar(d.scale);
    a.applyMatrix4(d.warp); q0.premultiply(q1); b.applyQuaternion(q1);
    this.eyeWas.applyMatrix4(d.warp);
    this.room = to; const s2 = this.space;
    s2.from(a, q0, this.p); s2.turn(this.p, this.frame);
    q1.copy(this.frame).invert(); q0.premultiply(q1); c.set(0, 0, -1).applyQuaternion(q0); this.yaw = Math.atan2(-c.x, -c.z);
    this.v.copy(b).applyQuaternion(q1);
    this.pose();
    from.leave?.(this, d); to.enter?.(this, d.to); this.onCross?.(from, to, d);
  }
}

// ---------------------------------------------------------------- hands on the controls
export class Controls {
  constructor(el) {
    this.el = el; this.k = new Set(); this.dx = this.dy = 0; this.used = false; this.jump = false; this.locked = false; this.sens = 1; this.inv = 1; this.any = 0; this.last = 0;
    this.clicks = 0; this.moved = 0; this.hx = this.hy = 0;
    const down = (e) => {
      if (e.repeat) return; this.k.add(e.code); this.any++; this.last = performance.now(); this.onKey?.(e.code, e);
      if (e.code === 'Space') { this.jump = true; if (this.locked) e.preventDefault(); } if (e.code === 'KeyE') this.used = true;
      if (this.locked && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    };
    addEventListener('keydown', down); addEventListener('keyup', (e) => { if (e.key === 'Meta') this.k.clear(); else this.k.delete(e.code); }); addEventListener('blur', () => { this.k.clear(); this.middle = this.btn = false; });
    addEventListener('mousemove', (e) => { if (!this.locked) return; let x = e.movementX, y = e.movementY; const far = 300 + 40 * Math.min(100, e.timeStamp - (this.mt || 0)); this.mt = e.timeStamp; if (Math.abs(x) > far || Math.abs(y) > far) return; /* (a slow frame brings a whole turn of the wrist in one piece: only what no hand could do is thrown away) */ this.dx += x; this.dy += y; this.hx += x; this.hy += y; this.moved += Math.hypot(x, y); this.last = performance.now(); });
    addEventListener('mousedown', (e) => { if (e.button === 1 && this.locked) { this.middle = true; e.preventDefault(); } if (e.button === 0) { this.btn = true; if (this.locked) { this.used = true; this.clicks++; this.last = performance.now(); } } });
    addEventListener('mouseup', (e) => { if (e.button === 1) this.middle = false; if (e.button === 0) this.btn = false; });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === el; if (!this.locked) { this.k.clear(); this.middle = this.btn = this.used = this.jump = false; this.dx = this.dy = 0; } this.onLock?.(this.locked); });
  }
  async lock() {
    if (!this.el.requestPointerLock) return false;
    try { await this.el.requestPointerLock({ unadjustedMovement: true }); }
    catch { try { await this.el.requestPointerLock(); } catch { return false; } }
    // Some browsers still finish by event alone.
    for (let n=0; n<25 && document.pointerLockElement!==this.el; n++)
      await new Promise(r=>setTimeout(r,20));
    return document.pointerLockElement===this.el;
  }
  read() {
    const k = this.k, d = (...c) => c.some((q) => k.has(q)) ? 1 : 0;
    const o = { mx: d('KeyD', 'ArrowRight') - d('KeyA', 'ArrowLeft'), mz: d('KeyS', 'ArrowDown') - d('KeyW', 'ArrowUp'), run: !!d('ShiftLeft', 'ShiftRight'), crouch: !!d('KeyC'), focus: !!(this.middle || d('KeyZ')), jump: this.jump, use: this.used,
      dyaw: -this.dx * .0021 * this.sens, dpitch: -this.dy * .0021 * this.sens * this.inv };
    this.dx = this.dy = 0; this.jump = this.used = false; return o;
  }
}
