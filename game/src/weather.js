// Weather + sky: sun, drifting clouds, rain and snow as point fields, and the
// light/sky colour that follows season and weather. Rain and snow are plain
// THREE.Points recycled in a box above the garden.
import * as THREE from '../vendor/three.module.min.js';
import { SEASONS, WEATHER } from './config.js';
import { mulberry32 } from './random.js';

function makeDrops(n, color, size) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3);
  const rng = mulberry32(99);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (rng() - 0.5) * 26;
    pos[i * 3 + 1] = rng() * 12;
    pos[i * 3 + 2] = (rng() - 0.5) * 26;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.75, sizeAttenuation: true });
  return new THREE.Points(geo, mat);
}

export class Weather {
  constructor(scene) {
    this.scene = scene;
    this.sun = new THREE.DirectionalLight(0xfff2cc, 1.6);
    this.sun.position.set(8, 14, 6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.left = -12; this.sun.shadow.camera.right = 12;
    this.sun.shadow.camera.top = 12; this.sun.shadow.camera.bottom = -12;
    this.sun.shadow.camera.far = 40;
    scene.add(this.sun);
    scene.add(new THREE.HemisphereLight(0xbfe3ff, 0x6a8a4a, 0.9));

    // Sun disc + a few soft clouds.
    this.sunDisc = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffe98a }));
    this.sunDisc.position.set(11, 13, -10);
    scene.add(this.sunDisc);
    this.clouds = [];
    const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
    const crng = mulberry32(7);
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Group();
      for (let j = 0; j < 3; j++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.9 + crng() * 0.7, 8, 6), cloudMat);
        puff.position.set(j * 1.1 - 1.1, crng() * 0.3, crng() * 0.6 - 0.3);
        puff.scale.y = 0.55;
        c.add(puff);
      }
      c.position.set((crng() - 0.5) * 26, 9 + crng() * 3, -8 - crng() * 8);
      scene.add(c);
      this.clouds.push(c);
    }

    this.rain = makeDrops(700, 0x7fb8e8, 0.12);
    this.rain.visible = false;
    scene.add(this.rain);
    this.snow = makeDrops(500, 0xffffff, 0.18);
    this.snow.visible = false;
    scene.add(this.snow);
    this.mode = 'sunny';
  }

  setMode(mode, seasonIdx) {
    this.mode = mode;
    const season = SEASONS[seasonIdx];
    const w = WEATHER[mode];
    this.rain.visible = mode === 'rain';
    this.snow.visible = mode === 'snow';
    this.sun.intensity = 1.6 * w.light;
    this.sunDisc.visible = mode === 'sunny';
    const sky = new THREE.Color(season.sky);
    if (mode === 'rain') sky.multiplyScalar(0.72);
    if (mode === 'cloudy') sky.multiplyScalar(0.88);
    if (mode === 'snow') sky.lerp(new THREE.Color(0xdfe8ee), 0.4);
    this.scene.background = sky;
    this.scene.fog = new THREE.Fog(sky.getHex(), 22, 40);
  }

  update(dt, t) {
    for (const c of this.clouds) {
      c.position.x += dt * 0.35;
      if (c.position.x > 16) c.position.x = -16;
    }
    if (this.rain.visible) {
      const p = this.rain.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i) - dt * 11;
        if (y < 0) y = 12;
        p.setY(i, y);
      }
      p.needsUpdate = true;
    }
    if (this.snow.visible) {
      const p = this.snow.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i) - dt * 1.4;
        let x = p.getX(i) + Math.sin(t * 0.8 + i) * dt * 0.5;
        if (y < 0) { y = 12; x = (Math.random() - 0.5) * 26; }
        p.setY(i, y); p.setX(i, x);
      }
      p.needsUpdate = true;
    }
  }
}
