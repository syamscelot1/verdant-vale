// Crop models: every crop is recognisable at every stage. Stage 0 is a seed mound,
// 1 a sprout, 2 the growing plant, 3 the mature plant carrying its fruit/flower
// plus a soft golden ring that says "ready to harvest". All low-poly primitives.
import * as THREE from '../vendor/three.module.min.js';
import { cropById } from './config.js';

function mat(color, opts = {}) {
  return new THREE.MeshLambertMaterial({ color, ...opts });
}
function ball(r, color, x = 0, y = 0, z = 0, squashY = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat(color));
  m.position.set(x, y, z); m.scale.y = squashY;
  return m;
}
function stem(h, color, r = 0.045) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.3, h, 7), mat(color));
  m.position.y = h / 2;
  return m;
}
function leaf(color, x, y, z, ry = 0, s = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(color));
  m.scale.set(1.5 * s, 0.28 * s, 0.8 * s);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  return m;
}
function readyRing() {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.035, 6, 24),
    new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.9 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.06;
  ring.name = 'readyRing';
  return ring;
}

// Build one crop plant for a stage. `t` is a time value for gentle sway (set by caller).
export function buildCrop(cropId, stage) {
  const crop = cropById(cropId);
  const g = new THREE.Group();
  const leafC = crop.leaf;
  const fruitC = crop.fruit;

  // Stage 0 — seed mound: a little dome of dark soil with two specks.
  if (stage === 0) {
    const mound = ball(0.22, 0x4a3220, 0, 0.06, 0, 0.5);
    g.add(mound);
    g.add(ball(0.05, 0xd8c49a, -0.07, 0.14, 0.03));
    g.add(ball(0.05, 0xd8c49a, 0.08, 0.13, -0.04));
    return g;
  }
  // Stage 1 — sprout: short stem, two small leaves.
  if (stage === 1) {
    g.add(stem(0.3, 0x4e9a3a));
    g.add(leaf(leafC, -0.14, 0.3, 0, 0.5, 0.7));
    g.add(leaf(leafC, 0.14, 0.32, 0.05, -0.6, 0.7));
    return g;
  }

  // Stages 2 and 3 share the plant body; stage 3 adds fruit/flowers + the ring.
  const mature = stage === 3;
  const s = mature ? 1.35 : 1.0;
  switch (crop.shape) {
    case 'root': { // radish / carrot: leafy top, bulb shows at harvest
      g.add(stem(0.35 * s, 0x4e9a3a));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.add(leaf(leafC, Math.cos(a) * 0.2, 0.42 * s, Math.sin(a) * 0.2, a, 0.9 * s));
      }
      if (mature) {
        const bulb = ball(0.2, fruitC, 0, 0.16, 0.1, 0.85);
        g.add(bulb);
        g.add(ball(0.09, 0xffffff, -0.05, 0.3, 0.22, 0.7)); // leaf tuft highlight
      }
      break;
    }
    case 'leafy': { // lettuce: layered leaves
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = 0.22 * s;
        g.add(leaf(leafC, Math.cos(a) * r, 0.16 * s, Math.sin(a) * r, a, 1.05 * s));
      }
      g.add(ball(0.26 * s, crop.fruit, 0, 0.22 * s, 0, 0.75));
      if (mature) g.add(ball(0.12, 0xeaf7c8, 0, 0.38 * s, 0, 0.8));
      break;
    }
    case 'flower': { // sunflower: tall stem, big face
      g.add(stem(0.95 * s, 0x4e9a3a, 0.06));
      g.add(leaf(leafC, -0.2, 0.5 * s, 0, 0.4, 1));
      g.add(leaf(leafC, 0.2, 0.65 * s, 0.05, -0.5, 1));
      if (mature) {
        const face = new THREE.Group();
        face.position.y = 1.0 * s;
        const disc = ball(0.22, 0x5b3a1a, 0, 0, 0, 0.5);
        disc.rotation.x = Math.PI / 2.4;
        face.add(disc);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const petal = leaf(fruitC, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0, a, 0.9);
          petal.rotation.z = a;
          face.add(petal);
        }
        g.add(face);
      } else {
        g.add(ball(0.14, 0x7a9a3a, 0, 0.98 * s, 0, 0.8)); // closed bud
      }
      break;
    }
    case 'tall': { // corn: tall stalk with cobs
      g.add(stem(1.15 * s, 0x5da83c, 0.07));
      for (let i = 0; i < 4; i++) {
        const y = 0.35 + i * 0.22;
        g.add(leaf(leafC, i % 2 ? -0.3 : 0.3, y * s, 0, i % 2 ? 0.3 : -0.3, 1.2 * s));
      }
      if (mature) {
        const cob = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.42, 8), mat(fruitC));
        cob.position.set(0.16, 0.62 * s, 0); cob.rotation.z = -0.25;
        g.add(cob);
        const cob2 = cob.clone(); cob2.position.set(-0.16, 0.5 * s, 0.05); cob2.rotation.z = 0.25;
        g.add(cob2);
      }
      break;
    }
    case 'vine': { // tomato / pumpkin: sprawling vine, fruit on the ground
      g.add(stem(0.45 * s, 0x3e7d32, 0.06));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.add(leaf(leafC, Math.cos(a) * 0.3, 0.2 * s, Math.sin(a) * 0.3, a, 1.1 * s));
      }
      if (mature) {
        if (crop.id === 'pumpkin') {
          const p = ball(0.34, fruitC, 0.25, 0.18, 0.15, 0.8);
          g.add(p);
          const stalk = stem(0.14, 0x6b4a1f, 0.04);
          stalk.position.set(0.25, 0.42, 0.15);
          g.add(stalk);
          g.add(ball(0.2, fruitC, -0.3, 0.12, -0.2, 0.75));
        } else {
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2 + 0.4;
            g.add(ball(0.13, fruitC, Math.cos(a) * 0.32, 0.3 * s, Math.sin(a) * 0.32, 0.9));
          }
        }
      } else {
        g.add(ball(0.08, fruitC, 0.2, 0.3 * s, 0.1)); // one small green fruit
      }
      break;
    }
    case 'berry': { // moonberry: blue bush with glowing berries
      g.add(ball(0.42 * s, leafC, 0, 0.3 * s, 0, 0.85));
      g.add(ball(0.3 * s, 0x4a6ea8, 0.1, 0.5 * s, 0.05, 0.8));
      if (mature) {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const b = ball(0.09, fruitC, Math.cos(a) * 0.34, 0.35 * s + (i % 2) * 0.18, Math.sin(a) * 0.34);
          b.material = new THREE.MeshBasicMaterial({ color: fruitC });
          g.add(b);
        }
      }
      break;
    }
    default:
      g.add(stem(0.4, 0x4e9a3a));
  }
  if (mature) g.add(readyRing());
  return g;
}
