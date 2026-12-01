// garden.js — state kebun dan aturan main: tanam, siram, panen, beli benih,
// pergantian hari dan musim. Tidak ada drawing di sini, hanya logika.

import {
  CROP_TYPES,
  cropById,
  growthFactorFor,
  seasonOfDay,
  sellPriceFor,
} from './crops.js';

export const BED_COLUMNS = 6;
export const BED_ROWS = 4;
export const BED_COUNT = BED_COLUMNS * BED_ROWS;
export const STARTING_COINS = 30;

export function createGardenState() {
  return {
    day: 1,
    coins: STARTING_COINS,
    totalEarned: 0,
    totalHarvested: 0,
    seeds: { tomat: 3, wortel: 4, labu: 2, bunga: 3 },
    harvest: { tomat: 0, wortel: 0, labu: 0, bunga: 0 },
    beds: Array.from({ length: BED_COUNT }, () => ({
      crop: null,
      growth: 0,
      water: 0,
    })),
    selected: { kind: 'seed', crop: 'tomat' },
    muted: false,
    message: 'Pilih benih, klik bedeng untuk menanam. Siram dengan gembor (W).',
    particles: [],
    floaters: [],
  };
}

export function bedIndex(column, row) {
  return row * BED_COLUMNS + column;
}

// Tahap tumbuh 0..4 dari progress 0..1: benih, tunas, tumbuh, dewasa, siap panen.
export function stageOfBed(bed) {
  if (!bed.crop) return -1;
  if (bed.growth >= 1) return 4;
  if (bed.growth >= 0.7) return 3;
  if (bed.growth >= 0.45) return 2;
  if (bed.growth >= 0.2) return 1;
  return 0;
}

export function plantSeed(state, index, cropId) {
  const bed = state.beds[index];
  const crop = cropById(cropId);
  if (!bed || !crop) return { ok: false, reason: 'bedeng tidak ada' };
  if (bed.crop) return { ok: false, reason: 'bedeng sudah terisi' };
  if ((state.seeds[cropId] || 0) <= 0) {
    return { ok: false, reason: `Benih ${crop.name} habis — beli di toko` };
  }
  state.seeds[cropId] -= 1;
  bed.crop = cropId;
  bed.growth = 0;
  bed.water = 0;
  state.message = `${crop.name} ditanam. Siram supaya tumbuh!`;
  return { ok: true, crop };
}

export function waterBed(state, index) {
  const bed = state.beds[index];
  if (!bed || !bed.crop) return { ok: false, reason: 'tidak ada tanaman' };
  if (bed.water >= 2) return { ok: false, reason: 'tanah sudah basah' };
  bed.water += 1;
  state.message = 'Disiram — tanah lembap, tanaman siap tumbuh besok.';
  return { ok: true };
}

export function harvestBed(state, index) {
  const bed = state.beds[index];
  if (!bed || !bed.crop) return { ok: false, coins: 0, reason: 'tidak ada tanaman' };
  if (stageOfBed(bed) < 4) {
    return { ok: false, coins: 0, reason: 'belum siap panen' };
  }
  const crop = cropById(bed.crop);
  const season = seasonOfDay(state.day);
  const price = sellPriceFor(crop, season.id);
  state.coins += price;
  state.totalEarned += price;
  state.totalHarvested += 1;
  state.harvest[bed.crop] = (state.harvest[bed.crop] || 0) + 1;
  const bonus = price > crop.sellPrice ? ' (bonus musim!)' : '';
  state.message = `Panen ${crop.name}! +${price} koin${bonus}`;
  bed.crop = null;
  bed.growth = 0;
  bed.water = 0;
  return { ok: true, coins: price, crop };
}

export function harvestAllReady(state) {
  let gained = 0;
  let count = 0;
  state.beds.forEach((bed, index) => {
    if (bed.crop && stageOfBed(bed) >= 4) {
      const result = harvestBed(state, index);
      if (result.ok) {
        gained += result.coins;
        count += 1;
      }
    }
  });
  if (count > 0) state.message = `Panen massal: ${count} tanaman, +${gained} koin!`;
  return { count, gained };
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return { ok: false, reason: 'benih tidak ada' };
  if (state.coins < crop.seedCost) {
    return { ok: false, reason: `Koin kurang — benih ${crop.name} ${crop.seedCost} koin` };
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  state.message = `Beli 1 benih ${crop.name} (${crop.seedCost} koin).`;
  return { ok: true, crop };
}

// Akhir hari: tanaman yang disiram tumbuh; tanah mengering satu tingkat.
export function advanceDay(state) {
  const season = seasonOfDay(state.day);
  state.beds.forEach((bed) => {
    if (!bed.crop) return;
    const crop = cropById(bed.crop);
    if (bed.water > 0) {
      bed.growth = Math.min(1, bed.growth + growthFactorFor(crop, season.id) / crop.daysToHarvest);
    }
    bed.water = Math.max(0, bed.water - 1);
  });
  state.day += 1;
  const nextSeason = seasonOfDay(state.day);
  if (nextSeason.id !== season.id) {
    state.message = `Musim berganti: ${nextSeason.name}! Tanaman favorit musim ini tumbuh lebih cepat.`;
  } else {
    state.message = `Hari ${state.day} — ${nextSeason.name}. Siram tanamanmu!`;
  }
  return { day: state.day, season: nextSeason };
}

export function countReadyBeds(state) {
  return state.beds.filter((bed) => bed.crop && stageOfBed(bed) >= 4).length;
}

export function countPlantedBeds(state) {
  return state.beds.filter((bed) => bed.crop).length;
}

export function seedCatalog() {
  return CROP_TYPES;
}
