// Lightweight particle bursts: small coloured spheres pooled and reused, so
// watering, growth sparkles and harvest poofs never allocate mid-frame.
import * as THREE from '../vendor/three.module.min.js';

export class Particles {
  constructor(scene) {
    this.scene = scene;
    this.pool = [];
    this.live = [];
    const geo = new THREE.SphereGeometry(0.06, 6, 5);
    for (let i = 0; i < 160; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
      m.visible = false;
      scene.add(m);
      this.pool.push(m);
    }
  }
  burst(pos, color, n = 14, up = 1.6, spread = 1.2) {
    for (let i = 0; i < n; i++) {
      const m = this.pool.pop();
      if (!m) return;
      m.visible = true;
      m.material.color.setHex(color);
      m.material.opacity = 1;
      m.position.copy(pos);
      m.scale.setScalar(0.7 + Math.random() * 0.9);
      this.live.push({ m, vx: (Math.random() - 0.5) * spread, vy: Math.random() * up + 0.6, vz: (Math.random() - 0.5) * spread, life: 0.7 + Math.random() * 0.5, age: 0 });
    }
  }
  // A stream of droplets arcing down onto a plot, as if from the watering can.
  droplets(pos, n = 10) {
    for (let i = 0; i < n; i++) {
      const m = this.pool.pop();
      if (!m) return;
      m.visible = true;
      m.material.color.setHex(0x6fc3ff);
      m.material.opacity = 0.95;
      m.position.set(pos.x + (Math.random() - 0.5) * 0.5, pos.y + 1.1 + Math.random() * 0.4, pos.z + (Math.random() - 0.5) * 0.5);
      m.scale.setScalar(0.8);
      this.live.push({ m, vx: (Math.random() - 0.5) * 0.4, vy: -1.2 - Math.random(), vz: (Math.random() - 0.5) * 0.4, life: 0.6, age: 0 });
    }
  }
  update(dt) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const p = this.live[i];
      p.age += dt;
      if (p.age >= p.life || p.m.position.y < 0.05) {
        p.m.visible = false;
        this.pool.push(p.m);
        this.live.splice(i, 1);
        continue;
      }
      p.vy -= 3.5 * dt;
      p.m.position.x += p.vx * dt;
      p.m.position.y += p.vy * dt;
      p.m.position.z += p.vz * dt;
      p.m.material.opacity = 1 - p.age / p.life;
    }
  }
}
