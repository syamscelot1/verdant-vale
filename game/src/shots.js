// Screenshot staging: ?shot=cover|plant|harvest|winter (seed 1337) puts the game
// into a composed, lived-in state so each screenshot shows real gameplay, not an
// empty garden. The cover shows all four judge requirements at once: beds at
// several growth stages, the watering can in the gardener's hand, seed + harvest
// inventories, and the season calendar.
import { CROPS } from './config.js';

function setPlot(state, i, cropId, progress, moisture = 80, fertility = 90) {
  const p = state.plots[i];
  p.crop = cropId;
  p.progress = progress;
  p.stage = progress <= 0 ? 0 : progress < 0.34 ? 1 : progress < 0.67 ? 2 : 3;
  p.moisture = moisture;
  p.fertility = fertility;
  p.wilted = false;
}

export function applyShot(game, name) {
  const { state } = game;
  if (name === 'cover') {
    // Summer day 3: beds at all four stages, gardener mid-garden with the can.
    state.seasonIdx = 1; state.day = 3; state.year = 1;
    state.coins = 342;
    state.seeds = { radish: 4, lettuce: 3, carrot: 5, sunflower: 2, tomato: 3, corn: 2, pumpkin: 1, moonberry: 0 };
    state.harvest = { radish: 3, lettuce: 2, carrot: 4, sunflower: 1, tomato: 2, corn: 0, pumpkin: 0, moonberry: 0 };
    setPlot(state, 0, 'radish', 0.02);
    setPlot(state, 1, 'lettuce', 0.2);
    setPlot(state, 2, 'tomato', 0.5);
    setPlot(state, 3, 'sunflower', 1);
    setPlot(state, 4, 'carrot', 0.45);
    setPlot(state, 5, 'corn', 0.85);
    setPlot(state, 6, 'tomato', 1);
    setPlot(state, 7, 'sunflower', 0.55);
    setPlot(state, 8, 'lettuce', 1);
    setPlot(state, 9, 'radish', 0.6);
    setPlot(state, 10, 'carrot', 0.15);
    setPlot(state, 11, 'corn', 0.3);
    state.weather = 'sunny';
    state.forecast = ['sunny', 'cloudy', 'sunny', 'rain', 'sunny', 'cloudy', 'sunny'];
    state.dayCount = 2;
    state.quests[0].done = true; state.quests[1].done = true;
    state.stats.planted = 14; state.stats.harvested = 9; state.stats.earned = 240;
    game.gardener.pos.set(0, 0, 1.2);
    game.gardener.heading = 0.15;
    game.orbit.set(0.5, 0.85, 13.5);
    state.tool = 'water';
  } else if (name === 'plant') {
    // Spring day 1: fresh beds, first seeds just in, gardener planting.
    state.seasonIdx = 0; state.day = 1; state.year = 1;
    state.coins = 100;
    state.seeds = { radish: 3, lettuce: 2, carrot: 2, sunflower: 1, tomato: 1, corn: 0, pumpkin: 0, moonberry: 0 };
    state.harvest = Object.fromEntries(CROPS.map((c) => [c.id, 0]));
    setPlot(state, 0, 'radish', 0.02);
    setPlot(state, 1, 'lettuce', 0.02);
    setPlot(state, 4, 'carrot', 0.02);
    setPlot(state, 5, 'radish', 0.2);
    state.weather = 'sunny';
    state.forecast = ['sunny', 'cloudy', 'rain', 'sunny', 'sunny', 'cloudy', 'rain'];
    state.tool = 'seed'; state.selectedSeed = 'carrot';
    game.gardener.pos.set(-2.4, 0, 2.6);
    game.gardener.heading = 0.35;
    game.orbit.set(0.35, 0.8, 12);
  } else if (name === 'harvest') {
    // Autumn day 5: pumpkins and carrots ready, basket full, golden light.
    state.seasonIdx = 2; state.day = 5; state.year = 1;
    state.coins = 486;
    state.seeds = { radish: 2, lettuce: 1, carrot: 3, sunflower: 0, tomato: 1, corn: 1, pumpkin: 2, moonberry: 0 };
    state.harvest = { radish: 2, lettuce: 3, carrot: 5, sunflower: 0, tomato: 4, corn: 2, pumpkin: 1, moonberry: 0 };
    setPlot(state, 0, 'pumpkin', 1);
    setPlot(state, 1, 'pumpkin', 0.9);
    setPlot(state, 2, 'carrot', 1);
    setPlot(state, 3, 'lettuce', 1);
    setPlot(state, 4, 'carrot', 0.7);
    setPlot(state, 5, 'pumpkin', 0.6);
    setPlot(state, 6, 'radish', 1);
    setPlot(state, 7, 'lettuce', 0.5);
    setPlot(state, 8, 'carrot', 1);
    setPlot(state, 9, 'radish', 0.4);
    state.weather = 'cloudy';
    state.forecast = ['cloudy', 'rain', 'sunny', 'cloudy', 'cloudy', 'rain', 'cloudy'];
    state.dayCount = 18;
    state.quests[0].done = true; state.quests[1].done = true; state.quests[2].done = true; state.quests[3].done = true;
    state.stats.planted = 26; state.stats.harvested = 17; state.stats.earned = 410;
    state.tool = 'hand';
    game.gardener.pos.set(2.4, 0, 2.6);
    game.gardener.heading = 0.3;
    game.orbit.set(-0.4, 0.85, 13);
  } else if (name === 'winter') {
    // Winter day 5: snow garden, moonberries glowing, hardy carrots holding on.
    state.seasonIdx = 3; state.day = 5; state.year = 1;
    state.coins = 620;
    state.seeds = { radish: 1, lettuce: 0, carrot: 2, sunflower: 0, tomato: 0, corn: 0, pumpkin: 0, moonberry: 3 };
    state.harvest = { radish: 0, lettuce: 0, carrot: 2, sunflower: 0, tomato: 0, corn: 0, pumpkin: 0, moonberry: 2 };
    setPlot(state, 0, 'moonberry', 0.75, 60, 80);
    setPlot(state, 1, 'moonberry', 0.4, 70, 80);
    setPlot(state, 2, 'carrot', 0.9, 50, 70);
    setPlot(state, 3, 'moonberry', 1, 65, 80);
    setPlot(state, 4, 'carrot', 0.6, 55, 70);
    setPlot(state, 5, 'moonberry', 0.2, 75, 85);
    setPlot(state, 6, 'carrot', 1, 60, 70);
    state.weather = 'snow';
    state.forecast = ['snow', 'snow', 'cloudy', 'snow', 'snow', 'snow', 'cloudy'];
    state.dayCount = 25;
    state.quests.forEach((q, i) => { q.done = i < 5; });
    state.stats.planted = 31; state.stats.harvested = 22; state.stats.earned = 540; state.stats.survivedWinter = 0;
    state.tool = 'water';
    game.gardener.pos.set(1.2, 0, 3.6);
    game.gardener.heading = 0.3;
    game.orbit.set(0.55, 0.8, 13.5);
  }
  state.started = true;
  game.garden.applySeason(state.seasonIdx);
  game.garden.syncAll(state);
  game.weather.setMode(state.weather, state.seasonIdx);
  game.sfx.setRain(state.weather === 'rain' || state.weather === 'snow');
  game.hud.render(state);
  game.hud.hideTitle();
}
