// VERDANT VALE — main: builds the scene, runs the loop, wires every system
// together. The game object is exposed as window.__game so automated playtests
// (and curious players) can drive the same actions the UI calls.
import * as THREE from '../vendor/three.module.min.js';
import { CROPS, SEED } from './config.js';
import { createState, endDay, plant, water, harvestPlot, clearPlot, applyCompost, applyFertilizer, sellAll, buySeed, buyItem, checkQuests, seasonOf } from './state.js';
import { Garden, plotPosition } from './garden.js';
import { Gardener } from './gardener.js';
import { Weather } from './weather.js';
import { Particles } from './effects.js';
import { Sfx } from './audio.js';
import { Hud } from './hud.js';
import { Shop } from './shop.js';
import { Input, OrbitCam } from './input.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED_PARAM = Number(params.get('seed') || SEED);

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fd8ef);
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);

const state = createState(SEED_PARAM);
const sfx = new Sfx();
const garden = new Garden(scene, SEED_PARAM);
const gardener = new Gardener(scene);
const weather = new Weather(scene);
const particles = new Particles(scene);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const orbit = new OrbitCam(camera);
orbit.set(0.45, 0.9, 13);

let hud;
let shop;
let input;
let frames = 0;
let lastGrewAt = 0;

const game = {
  state, garden, gardener, weather, sfx, particles, orbit, camera,
  get hud() { return hud; },
  // --- actions the playtest + UI share ---
  usePlot(i) { return doPlotAction(i); },
  endDayNow() { return doEndDay(); },
  buySeed(id, n) { return doBuySeed(id, n); },
  buyItem(id, n) { return doBuyItem(id, n); },
  sell() { return doSell(); },
  setTool(t) { setTool(t); },
  selectSeed(id) { state.selectedSeed = id; state.tool = 'seed'; afterChange(); },
  start() { startGame(); },
};

function toastResult(res, okSound) {
  if (!res) return;
  hud.toast(res.msg, res.ok ? '' : 'err');
  if (res.ok && okSound) sfx[okSound]();
  if (!res.ok) sfx.error();
}

function afterChange() {
  hud.render(state);
  garden.syncAll(state);
}

function setTool(t) {
  state.tool = t;
  hud.render(state);
  sfx.click();
}

function doPlotAction(i) {
  if (!state.started || state.paused) return { ok: false, msg: 'Mulai dulu gamenya' };
  const plot = state.plots[i];
  const pos = plotPosition(i);
  const top = new THREE.Vector3(pos.x, 0.3, pos.z);
  let res;
  switch (state.tool) {
    case 'seed': {
      res = plant(state, i);
      if (res.ok) {
        particles.burst(top, 0x9be15d, 10, 1.2, 0.8);
        sfx.plant();
      }
      break;
    }
    case 'water': {
      res = water(state, i);
      if (res.ok) {
        gardener.pour();
        particles.droplets(top, 12);
        sfx.water();
        // Walk the gardener next to the plot so the can reads as the source.
        gardener.pos.set(pos.x, 0, pos.z + 1.6);
        gardener.heading = Math.PI;
      }
      break;
    }
    case 'hand': {
      res = harvestPlot(state, i);
      if (res.ok) {
        particles.burst(top, 0xffd23f, 18, 2.2, 1.4);
        sfx.harvest();
      }
      break;
    }
    case 'shovel': {
      res = clearPlot(state, i);
      if (res.ok) sfx.click();
      break;
    }
    case 'compost': {
      res = applyCompost(state, i);
      if (res.ok) { particles.burst(top, 0x8a5a2e, 12, 1.4, 1); sfx.plant(); }
      break;
    }
    case 'fertilizer': {
      res = applyFertilizer(state, i);
      if (res.ok) { particles.burst(top, 0xb388ff, 16, 2, 1.2); sfx.quest(); }
      break;
    }
    default: res = { ok: false, msg: 'Pilih alat dulu' };
  }
  toastResult(res);
  const quests = checkQuests(state);
  for (const q of quests) {
    hud.toast(`🎉 Quest selesai: ${q.name} (+${q.reward}🪙)`, 'good');
    sfx.quest();
  }
  if (quests.length && state.quests[6].done && !state.masterShown) {
    state.masterShown = true;
    hud.showMaster(state);
    sfx.dayJingle();
  }
  afterChange();
  return res;
}

function doEndDay() {
  if (!state.started || state.paused) return null;
  const summary = endDay(state);
  sfx.dayJingle();
  // Growth sparkles on every plot that levelled up.
  state.plots.forEach((p, i) => {
    if (p.justGrew) {
      const pos = plotPosition(i);
      particles.burst(new THREE.Vector3(pos.x, 0.6, pos.z), 0xffd23f, 14, 2, 1.2);
    }
  });
  garden.applySeason(state.seasonIdx);
  weather.setMode(state.weather, state.seasonIdx);
  sfx.setRain(state.weather === 'rain' || state.weather === 'snow');
  const quests = checkQuests(state);
  for (const q of quests) { hud.toast(`🎉 Quest selesai: ${q.name} (+${q.reward}🪙)`, 'good'); sfx.quest(); }
  if (state.quests[6].done && !state.masterShown) {
    state.masterShown = true;
    hud.showMaster(state);
  }
  hud.showNight(summary, state);
  afterChange();
  return summary;
}

function doSell() {
  const res = sellAll(state);
  toastResult(res);
  if (res.ok) sfx.coin();
  checkQuests(state);
  afterChange();
  return res;
}
function doBuySeed(id, n) {
  const res = buySeed(state, id, n);
  toastResult(res);
  if (res.ok) sfx.coin();
  shop.render(state);
  afterChange();
  return res;
}
function doBuyItem(id, n) {
  const res = buyItem(state, id, n);
  toastResult(res);
  if (res.ok) sfx.coin();
  shop.render(state);
  afterChange();
  return res;
}

function startGame() {
  sfx.resume();
  state.started = true;
  state.paused = false;
  hud.hideTitle();
  hud.showPause(false);
  hud.render(state);
  hud.toast('Selamat berkebun! Tanam benih, siram, panen 🌻', 'good');
}

function togglePause() {
  if (!state.started) return;
  state.paused = !state.paused;
  hud.showPause(state.paused);
  sfx.click();
}

hud = new Hud({
  onTool: (t) => setTool(t),
  onSeed: (id) => { state.selectedSeed = id; state.tool = 'seed'; sfx.click(); afterChange(); },
  onSell: () => doSell(),
  onShop: () => { sfx.click(); shop.show(state); },
  onCloseShop: () => shop.hide(),
  onEndDay: () => doEndDay(),
  onStart: () => startGame(),
  onResume: () => togglePause(),
  onPause: () => togglePause(),
  onMute: () => { state.muted = !state.muted; sfx.setMuted(state.muted); hud.render(state); },
  onCloseNight: () => hud.hideNight(),
  onCloseMaster: () => hud.hideMaster(),
});
shop = new Shop({ onBuySeed: (id, n) => doBuySeed(id, n), onBuyItem: (id, n) => doBuyItem(id, n) });

input = new Input(canvas, camera, garden.plotMeshes, {
  onPlot: (i) => doPlotAction(i),
  onHover: (i) => { if (i === null) hud.hidePlotTip(); else hud.showPlotTip(state, i); },
  onOrbit: (dx, dy) => orbit.orbit(dx, dy),
  onZoom: (d) => orbit.zoom(d),
  onKey: (key) => {
    if (key === 'escape' || key === 'p') { togglePause(); return; }
    if (key === 'm') { state.muted = !state.muted; sfx.setMuted(state.muted); hud.render(state); return; }
    if (!state.started || state.paused) return;
    if (key >= '1' && key <= '8') {
      const crop = CROPS[Number(key) - 1];
      if (crop) { state.selectedSeed = crop.id; state.tool = 'seed'; afterChange(); }
      return;
    }
    if (key === 'q') setTool('water');
    else if (key === 'e') setTool('hand');
    else if (key === 'x') setTool('shovel');
    else if (key === 'c') setTool('compost');
    else if (key === 'v') setTool('fertilizer');
    else if (key === 't') shop.show(state);
    else if (key === 'n') doEndDay();
  },
});

// ---- initial paint ----
garden.applySeason(state.seasonIdx);
garden.syncAll(state);
weather.setMode(state.weather, state.seasonIdx);
hud.render(state);
if (SHOT) {
  applyShot(game, SHOT);
} else {
  hud.showTitle();
}

window.__game = game;
window.__state = state;

// ---- main loop ----
const clock = new THREE.Clock();
let elapsed = 0;
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  if (!state.paused) {
    gardener.update(dt, input.keys);
    weather.update(dt, elapsed);
    particles.update(dt);
    // Sway ready-rings and moonberry glow.
    for (const g of garden.cropGroups) {
      const ring = g.getObjectByName('readyRing');
      if (ring) {
        ring.material.opacity = 0.55 + Math.sin(elapsed * 3) * 0.3;
        ring.rotation.z = elapsed * 0.5;
      }
    }
    // Sparkle once when a plot levels up (visual reward for watering well).
    for (let i = 0; i < state.plots.length; i++) {
      const p = state.plots[i];
      if (p.justGrew && elapsed - lastGrewAt > 0.4) {
        lastGrewAt = elapsed;
        p.justGrew = false; // one sparkle per level-up, then quiet
        const pos = plotPosition(i);
        particles.burst(new THREE.Vector3(pos.x, 0.7, pos.z), 0xfff3a0, 8, 1.6, 0.8);
      }
    }
  }
  orbit.update(dt);
  renderer.render(scene, camera);
  frames++;
  if (frames === 5) {
    window.__shotReady = true;
    document.getElementById('status').textContent =
      `Verdant Vale siap. Hari ${state.day}, musim ${seasonOf(state).name}, ${state.coins} koin.`;
  }
}
loop();
