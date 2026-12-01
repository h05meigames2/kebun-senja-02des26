// shots.js — preset adegan untuk screenshot: menata kebun pada keadaan bermain
// yang padat (banyak tahap tumbuh, gembor di tangan, inventory, kalender musim)
// supaya tiap screenshot menampilkan game yang lengkap, bukan kebun kosong.

import { createGardenState } from './garden.js';

function setBed(state, index, cropId, growth, water) {
  const bed = state.beds[index];
  bed.crop = cropId;
  bed.growth = growth;
  bed.water = water;
}

// Pola tanam cover: semua tahap tumbuh 0..4 hadir sekaligus, beberapa bedeng basah.
const COVER_PATTERN = [
  ['tomat', 1, 2], ['wortel', 1, 1], ['labu', 0.05, 0], ['bunga', 1, 2],
  ['wortel', 0.3, 1], ['tomat', 0.55, 2], ['bunga', 0.8, 1], ['labu', 1, 0],
  ['labu', 0.55, 0], ['bunga', 0.3, 2], ['tomat', 0.8, 1], ['wortel', 1, 1],
  ['bunga', 0.05, 0], ['labu', 0.3, 1], ['wortel', 0.55, 2], ['tomat', 1, 1],
  ['tomat', 0.3, 1], ['wortel', 0.8, 0], ['bunga', 0.55, 1], ['labu', 0.8, 2],
  ['wortel', 0.05, 0], ['tomat', 0.55, 1], ['labu', 1, 1], ['bunga', 0.8, 0],
];

export function applyShotScene(state, sceneName) {
  const fresh = createGardenState();
  Object.assign(state, fresh);
  state.selected = { kind: 'can', crop: 'tomat' };
  if (sceneName === 'cover') {
    state.day = 9;
    state.coins = 86;
    state.totalEarned = 74;
    state.totalHarvested = 9;
    state.seeds = { tomat: 2, wortel: 3, labu: 1, bunga: 2 };
    state.harvest = { tomat: 3, wortel: 5, labu: 1, bunga: 4 };
    COVER_PATTERN.forEach(([crop, growth, water], index) => setBed(state, index, crop, growth, water));
    state.message = 'Kebun sedang ramai — 4 tanaman siap panen! Siram yang masih tumbuh.';
  } else if (sceneName === 'play') {
    state.day = 3;
    state.coins = 41;
    state.totalEarned = 16;
    state.totalHarvested = 2;
    state.seeds = { tomat: 2, wortel: 2, labu: 1, bunga: 3 };
    state.harvest = { tomat: 1, wortel: 1, labu: 0, bunga: 0 };
    const early = [
      ['wortel', 0.3, 1], ['tomat', 0.55, 2], ['bunga', 0.8, 1], ['labu', 0.05, 0],
      ['tomat', 0.05, 0], ['wortel', 0.55, 1], ['labu', 0.3, 2], ['bunga', 0.3, 1],
      ['bunga', 0.55, 0], ['labu', 0.8, 1], ['tomat', 0.3, 2], ['wortel', 0.05, 0],
      ['labu', 0.55, 1], ['wortel', 0.8, 0], ['tomat', 0.3, 1], ['bunga', 0.05, 0],
      ['tomat', 0.8, 1], ['bunga', 0.3, 2], ['wortel', 0.3, 0], ['labu', 0.05, 1],
      ['wortel', 0.55, 2], ['labu', 0.3, 0], ['bunga', 0.8, 1], ['tomat', 0.55, 0],
    ];
    early.forEach(([crop, growth, water], index) => setBed(state, index, crop, growth, water));
    state.message = 'Hari 3 musim Semi — tomat tumbuh 1.5x lebih cepat. Siram semuanya!';
  } else if (sceneName === 'harvest') {
    state.day = 16;
    state.coins = 132;
    state.totalEarned = 148;
    state.totalHarvested = 14;
    state.seeds = { tomat: 4, wortel: 2, labu: 2, bunga: 1 };
    state.harvest = { tomat: 6, wortel: 5, labu: 2, bunga: 3 };
    const ripe = [
      ['tomat', 1, 0], ['wortel', 1, 0], ['labu', 1, 0], ['bunga', 1, 0],
      ['wortel', 1, 0], ['tomat', 0.8, 1], ['bunga', 1, 0], ['labu', 0.55, 1],
      ['labu', 1, 0], ['bunga', 0.55, 0], ['tomat', 1, 0], ['wortel', 0.3, 1],
      ['wortel', 0.55, 1], ['bunga', 0.3, 0], ['labu', 0.8, 1], ['tomat', 0.55, 0],
      ['bunga', 0.8, 0], ['tomat', 0.3, 1], ['wortel', 0.8, 0], ['labu', 0.3, 1],
      ['tomat', 0.05, 0], ['bunga', 0.55, 1], ['wortel', 0.55, 0], ['labu', 1, 0],
    ];
    ripe.forEach(([crop, growth, water], index) => setBed(state, index, crop, growth, water));
    state.message = 'Panen raya musim Gugur — labu bonus harga! Klik tanaman berlabel PANEN.';
  } else {
    throw new Error(`Adegan screenshot tidak dikenal: ${sceneName}`);
  }
  return state;
}
