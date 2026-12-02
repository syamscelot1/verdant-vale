// Game state: one plain object, created fresh per run. No globals leak out of here
// except through the returned state; the 3D side reads it, never mutates it directly
// except via the action functions below.
import { CROPS, DAYS_PER_SEASON, PLOT_COUNT, QUESTS, RAIN_CHANCE, SEASONS, START, WEATHER, cropById, inSeason } from './config.js';
import { clamp, mulberry32 } from './random.js';

export function emptyPlot() {
  return { crop: null, progress: 0, stage: 0, moisture: START.moisture, fertility: START.fertility, wilted: false, justGrew: false };
}

export function createState(seed = 1337) {
  const rng = mulberry32(seed);
  const state = {
    seed,
    rng,
    coins: START.coins,
    day: 1,                 // 1..7 inside the season
    seasonIdx: 0,           // 0 Semi, 1 Panas, 2 Gugur, 3 Dingin
    year: 1,
    weather: 'sunny',
    forecast: [],           // 7 entries for the current season, index day-1
    seeds: { ...START.seeds },
    harvest: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    plots: Array.from({ length: PLOT_COUNT }, emptyPlot),
    compost: 1,
    fertilizer: 1,
    selectedSeed: 'radish',
    tool: 'seed',           // seed | water | hand | shovel | compost | fertilizer
    stats: { planted: 0, harvested: 0, earned: 0, plantedPumpkin: 0, summerHarvests: 0, survivedWinter: 0, watered: 0, sold: 0 },
    quests: QUESTS.map((q) => ({ id: q.id, done: false })),
    started: false,
    paused: false,
    muted: false,
    masterShown: false,
    dayCount: 0,            // total days played
  };
  rollForecast(state);
  state.weather = state.forecast[0];
  return state;
}

export function seasonOf(state) { return SEASONS[state.seasonIdx]; }
export function seasonId(state) { return SEASONS[state.seasonIdx].id; }
export function weatherOf(state) { return WEATHER[state.weather]; }

// Roll a 7-day forecast for the current season. Rain chance follows the season;
// winter rain falls as snow. Deterministic from the seeded rng.
export function rollForecast(state) {
  const sid = seasonId(state);
  const rainP = RAIN_CHANCE[sid];
  state.forecast = Array.from({ length: DAYS_PER_SEASON }, () => {
    const r = state.rng();
    if (r < rainP) return sid === 'winter' ? 'snow' : 'rain';
    if (r < rainP + 0.25) return 'cloudy';
    return 'sunny';
  });
}

// Growth multiplier for a crop today: 2x in-season, 0.5x out, 0 when dry or frozen.
export function growthRate(state, plot) {
  const crop = cropById(plot.crop);
  if (!crop || plot.wilted) return 0;
  if (plot.moisture <= 0) return 0;
  let rate = 1 / crop.days;
  rate *= inSeason(crop, seasonId(state)) ? 2 : 0.5;
  if (plot.fertility < 30) rate *= 0.5;
  return rate;
}

export function stageOf(progress) {
  if (progress <= 0) return 0;
  if (progress < 0.34) return 1;
  if (progress < 0.67) return 2;
  return 3;
}

// ---- player actions (return {ok, msg} so the HUD can toast) ----

export function plant(state, i) {
  const plot = state.plots[i];
  if (!plot) return { ok: false, msg: 'Petak tidak ada' };
  if (plot.crop) return { ok: false, msg: 'Petak sudah ditanami' };
  if (plot.wilted) return { ok: false, msg: 'Bersihkan dulu dengan sekop' };
  const id = state.selectedSeed;
  if ((state.seeds[id] ?? 0) <= 0) return { ok: false, msg: 'Benih habis — beli di toko' };
  const crop = cropById(id);
  state.seeds[id]--;
  plot.crop = id; plot.progress = 0; plot.stage = 0; plot.justGrew = true;
  state.stats.planted++;
  if (id === 'pumpkin') state.stats.plantedPumpkin++;
  return { ok: true, msg: `${crop.name} ditanam`, crop: id };
}

export function water(state, i) {
  const plot = state.plots[i];
  if (!plot) return { ok: false, msg: 'Petak tidak ada' };
  if (plot.moisture >= 100) return { ok: false, msg: 'Tanah sudah basah' };
  plot.moisture = clamp(plot.moisture + 45, 0, 100);
  state.stats.watered++;
  return { ok: true, msg: 'Disiram 💧' };
}

export function harvestPlot(state, i) {
  const plot = state.plots[i];
  if (!plot || !plot.crop) return { ok: false, msg: 'Tidak ada tanaman' };
  if (plot.wilted) return { ok: false, msg: 'Tanaman layu — bersihkan' };
  if (plot.stage < 3) return { ok: false, msg: 'Belum siap panen' };
  const crop = cropById(plot.crop);
  const bonus = inSeason(crop, seasonId(state));
  const qty = 1;
  state.harvest[plot.crop] += qty;
  state.stats.harvested += qty;
  if (seasonId(state) === 'summer') state.stats.summerHarvests += qty;
  plot.crop = null; plot.progress = 0; plot.stage = 0;
  plot.fertility = clamp(plot.fertility - 12, 0, 100);
  return { ok: true, msg: `${crop.name} dipanen!${bonus ? ' (musimnya! +50% harga jual)' : ''}`, crop: crop.id, bonus };
}

export function clearPlot(state, i) {
  const plot = state.plots[i];
  if (!plot) return { ok: false, msg: 'Petak tidak ada' };
  if (!plot.crop && !plot.wilted) return { ok: false, msg: 'Petak sudah bersih' };
  plot.crop = null; plot.progress = 0; plot.stage = 0; plot.wilted = false;
  plot.fertility = clamp(plot.fertility + 5, 0, 100);
  return { ok: true, msg: 'Petak dibersihkan' };
}

export function applyCompost(state, i) {
  const plot = state.plots[i];
  if (!plot) return { ok: false, msg: 'Petak tidak ada' };
  if (state.compost <= 0) return { ok: false, msg: 'Kompos habis — beli di toko' };
  if (plot.fertility >= 100) return { ok: false, msg: 'Tanah sudah subur' };
  state.compost--;
  plot.fertility = clamp(plot.fertility + 50, 0, 100);
  return { ok: true, msg: 'Kompos ditabur 🌱' };
}

export function applyFertilizer(state, i) {
  const plot = state.plots[i];
  if (!plot || !plot.crop || plot.wilted) return { ok: false, msg: 'Butuh tanaman hidup' };
  if (state.fertilizer <= 0) return { ok: false, msg: 'Pupuk habis — beli di toko' };
  state.fertilizer--;
  plot.progress = clamp(plot.progress + 0.35, 0, 1);
  plot.stage = stageOf(plot.progress);
  plot.justGrew = true;
  return { ok: true, msg: 'Pupuk bekerja! ✨' };
}

export function sellAll(state) {
  let total = 0, count = 0;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id];
    if (!n) continue;
    const price = Math.round(crop.sell * (inSeason(crop, seasonId(state)) ? 1.5 : 1));
    total += price * n; count += n;
    state.harvest[crop.id] = 0;
  }
  if (!count) return { ok: false, msg: 'Belum ada panen untuk dijual' };
  state.coins += total;
  state.stats.earned += total;
  state.stats.sold += count;
  return { ok: true, msg: `Terjual ${count} panen: +${total} koin 🪙`, total, count };
}

export function buySeed(state, id, n = 1) {
  const crop = cropById(id);
  if (!crop) return { ok: false, msg: 'Benih tidak dikenal' };
  const cost = crop.seed * n;
  if (state.coins < cost) return { ok: false, msg: 'Koin tidak cukup' };
  state.coins -= cost;
  state.seeds[id] = (state.seeds[id] ?? 0) + n;
  return { ok: true, msg: `Beli ${n}× benih ${crop.name} (−${cost})` };
}

export function buyItem(state, id, n = 1) {
  const item = id === 'compost' ? { price: 15, name: 'Kompos' } : { price: 20, name: 'Pupuk Cair' };
  const cost = item.price * n;
  if (state.coins < cost) return { ok: false, msg: 'Koin tidak cukup' };
  state.coins -= cost;
  state[id] += n;
  return { ok: true, msg: `Beli ${n}× ${item.name} (−${cost})` };
}

// ---- quests ----

export function checkQuests(state) {
  const done = [];
  state.quests.forEach((q, idx) => {
    if (q.done) return;
    if (QUESTS[idx].check(state)) {
      q.done = true;
      state.coins += QUESTS[idx].reward;
      done.push(QUESTS[idx]);
    }
  });
  return done;
}

// ---- end of day: the heart of the game ----
// Returns a summary the night modal shows. Rain waters for free; dry soil stalls
// growth; winter kills anything not cold-hardy; moisture and fertility carry over.
export function endDay(state) {
  const summary = { grew: [], wilted: [], rained: false, seasonChanged: false, newSeason: null, newDay: 0 };
  const raining = state.weather === 'rain' || state.weather === 'snow';
  if (raining) summary.rained = true;
  for (const plot of state.plots) {
    plot.justGrew = false;
    if (raining) plot.moisture = 100;
    else plot.moisture = clamp(plot.moisture - (16 + state.rng() * 10), 0, 100);
    if (!plot.crop || plot.wilted) continue;
    const crop = cropById(plot.crop);
    if (seasonId(state) === 'winter' && !crop.hardy) {
      plot.wilted = true;
      summary.wilted.push(crop.name);
      continue;
    }
    const before = plot.stage;
    plot.progress = clamp(plot.progress + growthRate(state, plot), 0, 1);
    plot.stage = stageOf(plot.progress);
    if (plot.stage > before) { plot.justGrew = true; summary.grew.push(`${crop.name} → ${['Benih', 'Kecambah', 'Tumbuh', 'Siap Panen'][plot.stage]}`); }
  }
  // Advance the calendar.
  state.day++;
  state.dayCount++;
  if (state.day > DAYS_PER_SEASON) {
    state.day = 1;
    const wasWinter = seasonId(state) === 'winter';
    state.seasonIdx = (state.seasonIdx + 1) % SEASONS.length;
    if (state.seasonIdx === 0) state.year++;
    if (wasWinter) state.stats.survivedWinter++;
    summary.seasonChanged = true;
    summary.newSeason = seasonOf(state).name;
    rollForecast(state);
  }
  state.weather = state.forecast[state.day - 1];
  summary.newDay = state.day;
  return summary;
}
