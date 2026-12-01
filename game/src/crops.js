// crops.js — definisi tanaman KEBUN SENJA: jadwal panen, harga, musim favorit.
// Satu tanaman = satu pilihan ekonomi: cepat murah vs lambat mahal, dan musim
// yang memberi bonus pertumbuhan + harga jual.

export const SEASONS = [
  { id: 'semi', name: 'Semi', color: '#7ec850', days: 7 },
  { id: 'panas', name: 'Panas', color: '#f5a623', days: 7 },
  { id: 'gugur', name: 'Gugur', color: '#d97b29', days: 7 },
  { id: 'dingin', name: 'Dingin', color: '#7fb2d9', days: 7 },
];

export const STAGE_NAMES = ['Benih', 'Tunas', 'Tumbuh', 'Dewasa', 'Siap panen'];

export const CROP_TYPES = [
  {
    id: 'tomat',
    name: 'Tomat',
    leafColor: '#3f9e4d',
    fruitColor: '#e33e2b',
    daysToHarvest: 3,
    seedCost: 5,
    sellPrice: 12,
    bestSeason: 'semi',
    blurb: 'Cepat panen, andalan musim Semi.',
  },
  {
    id: 'wortel',
    name: 'Wortel',
    leafColor: '#4da34a',
    fruitColor: '#f07f13',
    daysToHarvest: 2,
    seedCost: 3,
    sellPrice: 8,
    bestSeason: 'gugur',
    blurb: 'Paling cepat panen, murah meriah.',
  },
  {
    id: 'labu',
    name: 'Labu',
    leafColor: '#2f7d32',
    fruitColor: '#ff8c1a',
    daysToHarvest: 4,
    seedCost: 8,
    sellPrice: 20,
    bestSeason: 'gugur',
    blurb: 'Lambat tapi hasil paling besar.',
  },
  {
    id: 'bunga',
    name: 'Bunga Matahari',
    leafColor: '#5da244',
    fruitColor: '#ffd21f',
    daysToHarvest: 2,
    seedCost: 4,
    sellPrice: 10,
    bestSeason: 'panas',
    blurb: 'Mekar di musim Panas, harga naik.',
  },
];

export function cropById(cropId) {
  return CROP_TYPES.find((crop) => crop.id === cropId) || null;
}

export function seasonOfDay(dayNumber) {
  const seasonIndex = Math.floor((dayNumber - 1) / SEASONS.length) % SEASONS.length;
  return SEASONS[seasonIndex];
}

export function dayWithinSeason(dayNumber) {
  return ((dayNumber - 1) % SEASONS.length) + 1;
}

// Faktor pertumbuhan: musim favorit 1.5x, musim Dingin 0.6x untuk semua tanaman.
export function growthFactorFor(crop, seasonId) {
  if (crop.bestSeason === seasonId) return 1.5;
  if (seasonId === 'dingin') return 0.6;
  return 1;
}

// Harga jual: +50% saat musim favorit tanaman itu.
export function sellPriceFor(crop, seasonId) {
  if (crop.bestSeason === seasonId) return Math.round(crop.sellPrice * 1.5);
  return crop.sellPrice;
}
