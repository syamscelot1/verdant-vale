// Input: click a bed to use the active tool, drag empty space to orbit the camera,
// wheel to zoom, WASD to walk the gardener, number keys pick seeds. A click is only
// a click if the pointer barely moved, so orbiting never plants by accident.
import * as THREE from '../vendor/three.module.min.js';
import { clamp } from './random.js';

export class Input {
  constructor(canvas, camera, plotMeshes, callbacks) {
    this.canvas = canvas;
    this.camera = camera;
    this.plotMeshes = plotMeshes;
    this.cb = callbacks; // {onPlot(i), onHover(i|null), onOrbit(dx, dy), onZoom(d)}
    this.ray = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.keys = {};
    this.downAt = null;
    this.downMoved = false;
    this.wire();
  }

  wire() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      this.downAt = { x: e.clientX, y: e.clientY };
      this.downMoved = false;
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (this.downAt) {
        const dx = e.clientX - this.downAt.x;
        const dy = e.clientY - this.downAt.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) this.downMoved = true;
        if (this.downMoved) {
          this.cb.onOrbit(dx, dy);
          this.downAt = { x: e.clientX, y: e.clientY };
        }
      } else {
        this.cb.onHover(this.pickPlot(e));
      }
    });
    c.addEventListener('pointerup', (e) => {
      if (this.downAt && !this.downMoved) {
        const i = this.pickPlot(e);
        if (i !== null) this.cb.onPlot(i);
      }
      this.downAt = null;
    });
    c.addEventListener('pointerleave', () => this.cb.onHover(null));
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.cb.onZoom(e.deltaY); }, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      this.keys[e.key.toLowerCase()] = true;
      if (this.cb.onKey) this.cb.onKey(e.key.toLowerCase(), e);
    });
    window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });
    window.addEventListener('blur', () => { this.keys = {}; });
  }

  pickPlot(e) {
    const r = this.canvas.getBoundingClientRect();
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
    const hits = this.ray.intersectObjects(this.plotMeshes, false);
    return hits.length ? hits[0].object.userData.plotIndex : null;
  }
}

// Orbit camera rig: yaw/pitch/distance around a target, with soft damping.
export class OrbitCam {
  constructor(camera, target = new THREE.Vector3(0, 0.5, 0)) {
    this.camera = camera;
    this.target = target;
    this.yaw = 0.45;
    this.pitch = 0.9;
    this.dist = 13;
    this.wantYaw = this.yaw; this.wantPitch = this.pitch; this.wantDist = this.dist;
  }
  orbit(dx, dy) {
    this.wantYaw -= dx * 0.005;
    this.wantPitch = clamp(this.wantPitch - dy * 0.004, 0.35, 1.25);
  }
  zoom(d) { this.wantDist = clamp(this.wantDist + d * 0.01, 7, 20); }
  set(yaw, pitch, dist) {
    this.yaw = this.wantYaw = yaw; this.pitch = this.wantPitch = pitch; this.dist = this.wantDist = dist;
  }
  update(dt) {
    const k = Math.min(1, dt * 8);
    this.yaw += (this.wantYaw - this.yaw) * k;
    this.pitch += (this.wantPitch - this.pitch) * k;
    this.dist += (this.wantDist - this.dist) * k;
    const sp = Math.sin(this.pitch), cp = Math.cos(this.pitch);
    this.camera.position.set(
      this.target.x + Math.sin(this.yaw) * cp * this.dist,
      this.target.y + sp * this.dist,
      this.target.z + Math.cos(this.yaw) * cp * this.dist,
    );
    this.camera.lookAt(this.target);
  }
}
