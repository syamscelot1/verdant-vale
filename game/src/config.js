// VERDANT VALE — config: crops, seasons, quests, economy. All tuning lives here.
// Names are Indonesian (the gardener's market), ids are short English keys.
export const SEED = 1337;

export const SEASONS = [
  { id: 'spring', name: 'Semi',   color: '#8fd35a', ground: 0x77b84a, sky: 0x9fd8ef, leaf: 0x5da83c, hardy: false },
  { id: 'summer', name: 'Panas',  color: '#f2c531', ground: 0x4f9e37, sky: 0x7ec8f2, leaf: 0x2f7d2a, hardy: false },
  { id: 'autumn', name: 'Gugur',  color: '#e07b2e', ground: 0xa8763a, sky: 0xd9b48a, leaf: 0xc96a1e, hardy: false },
  { id: 'winter', name: 'Dingin', color: '#7fb8d8', ground: 0xe8eef2, sky: 0xb9c9d6, leaf: 0x8a9aa5, hardy: false },
];
export const DAYS_PER_SEASON = 7;
export const PLOT_COUNT = 12;

// shape: how the plant is drawn (see plants.js). inSeason: seasons it loves.
// hardy: survives winter. days: days to harvest with daily watering.
export const CROPS = [
  { id: 'radish',    name: 'Lobak',          days: 3,  seed: 5,  sell: 12,  shape: 'root',   seasons: ['spring', 'autumn'], hardy: true,  leaf: 0x3f9e4d, fruit: 0xe14b6a, desc: 'Cepat panen, tahan dingin.' },
  { id: 'lettuce',   name: 'Selada',         days: 4,  seed: 8,  sell: 18,  shape: 'leafy',  seasons: ['spring', 'autumn'], hardy: false, leaf: 0x7ed957, fruit: 0x9be15d, desc: 'Daun renyah musim sejuk.' },
  { id: 'carrot',    name: 'Wortel',         days: 5,  seed: 10, sell: 24,  shape: 'root',   seasons: ['spring', 'autumn', 'winter'], hardy: true, leaf: 0x2f8f3a, fruit: 0xf07f13, desc: 'Akar manis, tahan dingin.' },
  { id: 'sunflower', name: 'Bunga Matahari', days: 6,  seed: 12, sell: 30,  shape: 'flower', seasons: ['summer'],          hardy: false, leaf: 0x3e8e41, fruit: 0xffc93c, desc: 'Mekar menghadap matahari.' },
  { id: 'tomato',    name: 'Tomat',          days: 7,  seed: 15, sell: 38,  shape: 'vine',   seasons: ['summer'],          hardy: false, leaf: 0x2e7d32, fruit: 0xe5383b, desc: 'Buah merah musim panas.' },
  { id: 'corn',      name: 'Jagung',         days: 8,  seed: 18, sell: 45,  shape: 'tall',   seasons: ['summer'],          hardy: false, leaf: 0x4c9a2a, fruit: 0xffd23f, desc: 'Tinggi menjulang, panen besar.' },
  { id: 'pumpkin',   name: 'Labu',           days: 10, seed: 25, sell: 65,  shape: 'vine',   seasons: ['autumn'],          hardy: false, leaf: 0x3c7a2e, fruit: 0xf28c13, desc: 'Raksasa musim gugur.' },
  { id: 'moonberry', name: 'Moonberry',      days: 12, seed: 40, sell: 110, shape: 'berry',  seasons: ['winter'],          hardy: true,  leaf: 0x5b7fb8, fruit: 0xb388ff, desc: 'Beri bercahaya musim dingin.' },
];
export const cropById = (id) => CROPS.find((c) => c.id === id);
export const inSeason = (crop, seasonId) => crop.seasons.includes(seasonId);

export const SHOP = {
  compost:    { id: 'compost',    name: 'Kompos',    price: 15, desc: '+50 kesuburan satu petak' },
  fertilizer: { id: 'fertilizer', name: 'Pupuk Cair', price: 20, desc: '+35% tumbuh satu tanaman' },
};

// Quests chain in order; each completes once and pays its reward.
export const QUESTS = [
  { id: 'q1', name: 'Benih Pertama',      desc: 'Tanam benih pertamamu',        reward: 20,  check: (s) => s.stats.planted >= 1 },
  { id: 'q2', name: 'Panen Perdana',      desc: 'Panen 5 tanaman',              reward: 40,  check: (s) => s.stats.harvested >= 5 },
  { id: 'q3', name: 'Kantong 300 Koin',   desc: 'Punya 300 koin sekaligus',     reward: 50,  check: (s) => s.coins >= 300 },
  { id: 'q4', name: 'Raja Labu',          desc: 'Tanam satu Labu',              reward: 60,  check: (s) => s.stats.plantedPumpkin >= 1 },
  { id: 'q5', name: 'Panen Musim Panas',  desc: 'Panen 5 tanaman saat Panas',   reward: 80,  check: (s) => s.stats.summerHarvests >= 5 },
  { id: 'q6', name: 'Lewati Musim Dingin', desc: 'Bertahan sampai Semi tahun 2', reward: 100, check: (s) => s.stats.survivedWinter >= 1 },
  { id: 'q7', name: 'Master Gardener',    desc: 'Panen 30 tanaman & 1000 koin', reward: 200, check: (s) => s.stats.harvested >= 30 && s.coins >= 1000 },
];

export const START = {
  coins: 100,
  seeds: { radish: 3, lettuce: 2, carrot: 2, sunflower: 1, tomato: 1, corn: 0, pumpkin: 0, moonberry: 0 },
  moisture: 55,
  fertility: 100,
};

export const WEATHER = {
  sunny:  { label: 'Cerah',   icon: '☀️', rain: false, light: 1.0 },
  cloudy: { label: 'Berawan', icon: '☁️', rain: false, light: 0.85 },
  rain:   { label: 'Hujan',   icon: '🌧️', rain: true,  light: 0.7 },
  snow:   { label: 'Salju',   icon: '❄️', rain: true,  light: 0.8 },
};
// Rain chance per season (winter rains as snow).
export const RAIN_CHANCE = { spring: 0.35, summer: 0.25, autumn: 0.4, winter: 0.45 };

export const STAGE_NAMES = ['Benih', 'Kecambah', 'Tumbuh', 'Siap Panen'];
