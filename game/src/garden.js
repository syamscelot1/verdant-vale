// The garden itself: 12 soil beds in a 3x4 grid, a wooden fence, trees, bushes,
// flowers and a stone path. Soil colour tracks moisture (pale dry → dark wet);
// wilted plants get a grey, drooping marker. All meshes are plain primitives.
import * as THREE from '../vendor/three.module.min.js';
import { PLOT_COUNT, SEASONS } from './config.js';
import { mulberry32, range } from './random.js';
import { buildCrop } from './plants.js';

const DRY = new THREE.Color(0x9c7a4d);
const WET = new THREE.Color(0x4a3220);
const tmpColor = new THREE.Color();

export function plotPosition(i) {
  const col = i % 4;
  const row = Math.floor(i / 4);
  return { x: (col - 1.5) * 2.4, z: (row - 1) * 2.4 };
}

export class Garden {
  constructor(scene, seed = 1337) {
    this.scene = scene;
    this.rng = mulberry32(seed);
    this.plotMeshes = [];   // soil boxes, raycast targets
    this.cropGroups = [];   // one THREE.Group per plot, rebuilt on change
    this.soilMats = [];
    this.trees = [];
    this.build();
  }

  build() {
    const s = this.scene;
    // Ground: one big soft lawn.
    this.groundMat = new THREE.MeshLambertMaterial({ color: 0x77b84a });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), this.groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    s.add(ground);

    // Stone path from the gate to the beds.
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0xcfc4ae });
    for (let i = 0; i < 5; i++) {
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.08, 8), stoneMat);
      stone.position.set((this.rng() - 0.5) * 0.3, 0.04, 6.4 + i * 1.15);
      stone.receiveShadow = true;
      s.add(stone);
    }

    // 12 beds: wooden frame + soil box.
    const frameMat = new THREE.MeshLambertMaterial({ color: 0x8a5a2e });
    for (let i = 0; i < PLOT_COUNT; i++) {
      const { x, z } = plotPosition(i);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 2.0), frameMat);
      frame.position.set(x, 0.11, z);
      frame.castShadow = true; frame.receiveShadow = true;
      s.add(frame);
      const soilMat = new THREE.MeshLambertMaterial({ color: 0x6b4a2c });
      const soil = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 1.8), soilMat);
      soil.position.set(x, 0.2, z);
      soil.receiveShadow = true;
      soil.userData.plotIndex = i;
      s.add(soil);
      this.plotMeshes.push(soil);
      this.soilMats.push(soilMat);
      const g = new THREE.Group();
      g.position.set(x, 0.28, z);
      s.add(g);
      this.cropGroups.push(g);
    }

    // Fence around the beds.
    const postMat = new THREE.MeshLambertMaterial({ color: 0x7a4e24 });
    const railMat = new THREE.MeshLambertMaterial({ color: 0x9c6a35 });
    const fence = (x0, z0, x1, z1) => {
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      const n = Math.max(2, Math.round(len / 1.6));
      for (let i = 0; i <= n; i++) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.14), postMat);
        post.position.set(x0 + (dx * i) / n, 0.45, z0 + (dz * i) / n);
        post.castShadow = true;
        s.add(post);
      }
      for (const y of [0.35, 0.7]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.09, 0.07), railMat);
        rail.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
        rail.rotation.y = -Math.atan2(dz, dx);
        s.add(rail);
      }
    };
    fence(-5.6, -4.6, 5.6, -4.6);
    fence(-5.6, 4.6, 5.6, 4.6);
    fence(-5.6, -4.6, -5.6, 4.6);
    fence(5.6, -4.6, 5.6, 4.6);

    // Trees + bushes + wildflowers around the fence.
    this.treeLeafMat = new THREE.MeshLambertMaterial({ color: 0x5da83c });
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6b4226 });
    const treeSpots = [[-8, -6], [8, -5.5], [-8.5, 4], [8.5, 5], [-4, -8], [5, -8.5], [9, 0], [-9, -1]];
    for (const [x, z] of treeSpots) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.6, 7), trunkMat);
      trunk.position.set(x, 0.8, z); trunk.castShadow = true;
      s.add(trunk);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1.3 + this.rng() * 0.5, 10, 8), this.treeLeafMat);
      crown.position.set(x, 2.3, z); crown.castShadow = true;
      s.add(crown);
      this.trees.push(crown);
    }
    const bushMat = new THREE.MeshLambertMaterial({ color: 0x4c8a3a });
    for (const [x, z] of [[-6.5, 6], [6.8, -6.8], [-7, -3], [7.2, 3.5]]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), bushMat);
      b.position.set(x, 0.45, z); b.scale.y = 0.75; b.castShadow = true;
      s.add(b);
    }
    const flowerCols = [0xff6b9d, 0xffd23f, 0xffffff, 0xff8c42];
    for (let i = 0; i < 22; i++) {
      const a = this.rng() * Math.PI * 2;
      const r = 6.2 + this.rng() * 4;
      const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8;
      if (Math.abs(x) < 6 && Math.abs(z) < 5.4) continue;
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5),
        new THREE.MeshLambertMaterial({ color: flowerCols[i % flowerCols.length] }));
      f.position.set(x, 0.28, z);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 5),
        new THREE.MeshLambertMaterial({ color: 0x3e8e41 }));
      st.position.set(x, 0.14, z);
      s.add(st); s.add(f);
    }

    // A small wooden shed in the back corner for charm.
    const shedMat = new THREE.MeshLambertMaterial({ color: 0xa4713d });
    const shed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 1.8), shedMat);
    shed.position.set(-8.2, 0.8, -7.6); shed.castShadow = true;
    s.add(shed);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.0, 4), new THREE.MeshLambertMaterial({ color: 0x7a3b2e }));
    roof.position.set(-8.2, 2.1, -7.6); roof.rotation.y = Math.PI / 4; roof.castShadow = true;
    s.add(roof);
  }

  // Rebuild one plot's plant model from state (cheap: only when stage/crop changes).
  syncPlot(state, i) {
    const plot = state.plots[i];
    const g = this.cropGroups[i];
    while (g.children.length) {
      const c = g.children.pop();
      g.remove(c);
    }
    if (plot.crop) {
      const plant = buildCrop(plot.crop, plot.stage);
      if (plot.wilted) {
        plant.traverse((o) => {
          if (o.isMesh && o.material && o.material.color) o.material.color.setHex(0x8a7a5a);
        });
        plant.rotation.z = 0.35; // drooping
      }
      g.add(plant);
    }
    tmpColor.copy(DRY).lerp(WET, plot.moisture / 100);
    this.soilMats[i].color.copy(tmpColor);
  }

  syncAll(state) { for (let i = 0; i < PLOT_COUNT; i++) this.syncPlot(state, i); }

  // Season dressing: ground + tree leaves follow the season.
  applySeason(seasonIdx) {
    const s = SEASONS[seasonIdx];
    this.groundMat.color.setHex(s.ground);
    this.treeLeafMat.color.setHex(s.leaf);
  }
}
