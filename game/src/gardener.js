// The gardener: a low-poly figure in green overalls and a straw hat, always
// carrying the watering can in the right hand. WASD walks; the can tilts and
// pours when the player waters a plot.
import * as THREE from '../vendor/three.module.min.js';
import { clamp } from './random.js';

function mat(color) { return new THREE.MeshLambertMaterial({ color }); }

export class Gardener {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.speed = 4.2;
    this.pos = new THREE.Vector3(0, 0, 6.2);
    this.heading = Math.PI; // facing the beds
    this.walkPhase = 0;
    this.moving = false;
    this.pouring = 0; // seconds left of the pour animation
    this.build();
    scene.add(this.group);
  }

  build() {
    const g = this.group;
    const skin = mat(0xf2c89b), shirt = mat(0x3f7d44), overalls = mat(0x2e5d8a),
      boots = mat(0x5b3a1a), hat = mat(0xe8c96a), hatBand = mat(0x8a5a2e);
    // Legs (overalls) + boots
    this.legL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, 0.24), overalls);
    this.legL.position.set(-0.14, 0.35, 0);
    this.legR = this.legL.clone(); this.legR.position.x = 0.14;
    const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.36), boots);
    bootL.position.set(-0.14, 0.08, 0.04);
    const bootR = bootL.clone(); bootR.position.x = 0.14;
    // Torso + shirt arms
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.36), shirt);
    torso.position.y = 0.95;
    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.05), overalls);
    bib.position.set(0, 0.98, 0.2);
    this.armL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.2), shirt);
    this.armL.position.set(-0.42, 0.95, 0);
    this.armR = this.armL.clone(); this.armR.position.x = 0.42;
    // Head + straw hat
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), skin);
    head.position.y = 1.52;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), skin);
    nose.position.set(0, 1.5, 0.26);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x222222 });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), eyeMat);
    eyeL.position.set(-0.09, 1.56, 0.23);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.09;
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 5, 10, Math.PI), eyeMat);
    smile.position.set(0, 1.44, 0.24); smile.rotation.z = Math.PI;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.05, 14), hat);
    brim.position.y = 1.7;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.18, 12), hat);
    crown.position.y = 1.8;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.29, 0.06, 12), hatBand);
    band.position.y = 1.74;
    g.add(this.legL, this.legR, bootL, bootR, torso, bib, this.armL, this.armR,
      head, nose, eyeL, eyeR, smile, brim, crown, band);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });

    // The watering can, held forward in the right hand.
    this.can = new THREE.Group();
    const canMat = mat(0x4a90c2), canDark = mat(0x2f6ea8);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.3, 10), canMat);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.42, 8), canDark);
    spout.position.set(0.3, 0.08, 0); spout.rotation.z = -0.9;
    const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.06, 8), canDark);
    rose.position.set(0.46, 0.26, 0); rose.rotation.z = -0.9;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 6, 12, Math.PI), canDark);
    handle.position.set(-0.16, 0.05, 0); handle.rotation.z = Math.PI / 2;
    this.can.add(body, spout, rose, handle);
    this.can.position.set(0.42, 0.72, 0.3);
    this.can.rotation.z = 0.15;
    g.add(this.can);
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.heading;
  }

  pour() { this.pouring = 0.9; }

  update(dt, keys) {
    let dx = 0, dz = 0;
    if (keys.w || keys.arrowup) dz -= 1;
    if (keys.s || keys.arrowdown) dz += 1;
    if (keys.a || keys.arrowleft) dx -= 1;
    if (keys.d || keys.arrowright) dx += 1;
    this.moving = dx !== 0 || dz !== 0;
    if (this.moving) {
      const len = Math.hypot(dx, dz);
      dx /= len; dz /= len;
      this.pos.x = clamp(this.pos.x + dx * this.speed * dt, -9.5, 9.5);
      this.pos.z = clamp(this.pos.z + dz * this.speed * dt, -9.5, 9.5);
      const target = Math.atan2(dx, dz);
      let diff = target - this.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heading += diff * Math.min(1, dt * 10);
      this.walkPhase += dt * 11;
    }
    const swing = this.moving ? Math.sin(this.walkPhase) * 0.5 : 0;
    this.legL.rotation.x = swing;
    this.legR.rotation.x = -swing;
    this.armL.rotation.x = -swing * 0.7;
    // Right arm holds the can steady; when pouring it tips forward.
    if (this.pouring > 0) {
      this.pouring -= dt;
      this.armR.rotation.x = -1.1;
      this.can.rotation.z = -0.55;
    } else {
      this.armR.rotation.x = -swing * 0.7 - 0.25;
      this.can.rotation.z = 0.15;
    }
    this.group.position.copy(this.pos);
    this.group.position.y = this.moving ? Math.abs(Math.sin(this.walkPhase)) * 0.05 : 0;
    this.group.rotation.y = this.heading;
  }
}
