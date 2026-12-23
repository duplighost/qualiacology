// Paper, dust, and the photograph.
import * as THREE from 'three';
import { V, TAU, clamp, rng, smooth } from './kit.js';

export class Paper {
  constructor(scene, n = 260) {
    this.n = n; const m = (this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.05, 0.075), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), n)); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
    this.p = Array.from({ length: n }, () => ({ on: 0, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, va: 0, vb: 0, s: 1, w: 0 })); this.i = 0; this.d = new THREE.Object3D(); this.clear();
  }
  clear() { for (const p of this.p) { p.on = 0; p.y = -99; } this.dirty = true; }
  burst(count, colors, o = {}) {
    const c = new THREE.Color(); for (let k = 0; k < count; k++) { const i = this.i++ % this.n, p = this.p[i], a = Math.random() * TAU, r = Math.random() * 0.5, sp = (o.speed ?? 5.2) * (0.5 + Math.random() * 0.8);
      Object.assign(p, { on: 1, x: Math.sin(a) * r, y: (o.y ?? 1.3) + Math.random() * 0.2, z: Math.cos(a) * r - 0.1, vx: Math.sin(a) * sp * 0.42 * Math.random(), vy: sp, vz: Math.cos(a) * sp * 0.36 * Math.random() - sp * 0.2, a: Math.random() * 6, b: Math.random() * 6, va: (Math.random() - 0.5) * 22, vb: (Math.random() - 0.5) * 22, s: (o.size ?? 1) * (0.6 + Math.random() * 0.8), w: Math.random() * 9 }); this.m.setColorAt(i, c.set(colors[k % colors.length])); }
    this.m.instanceColor.needsUpdate = true; this.dirty = true;
  }
  update(dt, eye) {
    if (!this.dirty) return; let any = false; const d = this.d;
    for (let i = 0; i < this.n; i++) { const p = this.p[i];
      if (p.on === 1) { any = true; const k = Math.exp(-dt * 3.4); p.vx *= k; p.vy = p.vy * k - 7.2 * dt; p.vz *= k; p.w += dt; p.x += (p.vx + Math.sin(p.w * 5 + i) * 0.28) * dt; p.y += p.vy * dt; p.z += (p.vz + Math.cos(p.w * 4.3 + i) * 0.24) * dt; p.a += p.va * dt; p.b += p.vb * dt;
        if (eye) { const dx = p.x - eye.x, dy = p.y - eye.y, dz = p.z - eye.z, q = Math.hypot(dx, dy, dz); if (q < 0.55) { const f = (0.55 - q) / (q + 0.02); p.x += dx * f; p.y += dy * f * 0.3; p.z += (dz - 0.1) * f; } } // never flat against the glass
        const onTable = Math.abs(p.x) < 2.8 && p.z > -2.1 && p.z < 2.2, inBox = Math.abs(p.x) < 0.78 && Math.abs(p.z) < 0.78, fl = inBox ? -9 : onTable ? -0.02 : -3.08; if (p.y < fl) { p.y = fl; p.on = 2; p.a = -Math.PI / 2; p.b = 0; } if (inBox && p.y < 1.2) p.on = 0, p.y = -99; }
      d.position.set(p.x, p.y, p.z); d.rotation.set(p.a, p.on === 2 ? 0 : p.b, p.on === 2 ? p.w : 0); d.scale.setScalar(p.on ? p.s : 0.0001); d.updateMatrix(); this.m.setMatrixAt(i, d.matrix); }
    this.m.instanceMatrix.needsUpdate = true; this.dirty = any;
  }
}

// a print, dropped in front of your eyes
export class Print {
  constructor(cam) {
    this.g = new THREE.Group(); const w = 0.42, h = 0.315; this.pm = new THREE.MeshBasicMaterial({ color: '#fff', depthTest: false }); this.bm = new THREE.MeshBasicMaterial({ color: '#f6f1e6', depthTest: false });
    const b = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.03, h + 0.03), this.bm), p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.pm); b.renderOrder = 50; p.renderOrder = 51; p.position.z = 0.0005; this.g.add(b, p); this.g.visible = false; cam.add(this.g); this.g.position.set(0, 0, -0.44);
  }
  show(t) { this.pm.map = t; this.pm.needsUpdate = true; this.g.visible = true; }
  hide() { this.g.visible = false; }
}
