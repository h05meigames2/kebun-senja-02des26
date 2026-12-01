// main.js — titik masuk KEBUN SENJA: state, loop gambar, aksi pemain,
// partikel, dan jembatan debug window.__kebun untuk screenshot/uji.

import { CANVAS_HEIGHT, CANVAS_WIDTH, bedCenter, drawGame } from './render.js';
import { attachInput } from './input.js';
import { applyShotScene } from './shots.js';
import {
  advanceDay,
  buySeed,
  countReadyBeds,
  createGardenState,
  harvestAllReady,
  harvestBed,
  plantSeed,
  stageOfBed,
  waterBed,
} from './garden.js';
import {
  soundBuy,
  soundCoin,
  soundDayEnd,
  soundError,
  soundHarvest,
  soundPlant,
  soundWater,
} from './audio.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const state = createGardenState();
const ui = attachInput(canvas, state, {
  onBedClick: handleBedClick,
  onSelectSeed: selectSeed,
  onBuySeed: handleBuySeed,
  onEndDay: handleEndDay,
  onToggleMute: toggleMute,
  onSelectCan: selectWateringCan,
  onHarvestAll: handleHarvestAll,
});

function spawnWaterDrops(bedIndex) {
  const column = bedIndex % 6;
  const row = Math.floor(bedIndex / 6);
  const center = bedCenter(column, row);
  for (let i = 0; i < 10; i++) {
    state.particles.push({
      kind: 'water',
      x: center.x - 24 + Math.random() * 48,
      y: center.y - 30 + Math.random() * 20,
      vx: (Math.random() - 0.5) * 20,
      vy: 60 + Math.random() * 60,
      life: 0.7,
    });
  }
}

function spawnHarvestSparkles(bedIndex) {
  const column = bedIndex % 6;
  const row = Math.floor(bedIndex / 6);
  const center = bedCenter(column, row);
  for (let i = 0; i < 12; i++) {
    state.particles.push({
      kind: 'spark',
      x: center.x - 30 + Math.random() * 60,
      y: center.y - 30 + Math.random() * 60,
      vx: (Math.random() - 0.5) * 40,
      vy: -20 - Math.random() * 40,
      life: 1,
    });
  }
}

function spawnCoinFloater(bedIndex, coins) {
  const column = bedIndex % 6;
  const row = Math.floor(bedIndex / 6);
  const center = bedCenter(column, row);
  state.floaters.push({ text: `+${coins}`, x: center.x, y: center.y - 40, life: 1 });
}

function selectSeed(cropId) {
  state.selected = { kind: 'seed', crop: cropId };
  state.message = `Benih dipilih. Klik bedeng kosong untuk menanam.`;
}

function selectWateringCan() {
  state.selected = { kind: 'can', crop: state.selected.crop };
  state.message = 'Gembor di tangan — klik bedeng bertanaman untuk menyiram.';
}

function toggleMute() {
  state.muted = !state.muted;
  state.message = state.muted ? 'Suara dimatikan.' : 'Suara dinyalakan.';
}

function handleBedClick(bedIndex) {
  const bed = state.beds[bedIndex];
  if (state.selected.kind === 'can') {
    const result = waterBed(state, bedIndex);
    if (result.ok) {
      spawnWaterDrops(bedIndex);
      soundWater(state.muted);
    } else {
      soundError(state.muted);
    }
    return;
  }
  if (bed.crop && stageOfBed(bed) >= 4) {
    const result = harvestBed(state, bedIndex);
    if (result.ok) {
      spawnHarvestSparkles(bedIndex);
      spawnCoinFloater(bedIndex, result.coins);
      soundHarvest(state.muted);
      soundCoin(state.muted);
    }
    return;
  }
  if (bed.crop) {
    state.message = 'Tanaman ini belum siap panen — siram setiap hari supaya cepat tumbuh.';
    soundError(state.muted);
    return;
  }
  const result = plantSeed(state, bedIndex, state.selected.crop);
  if (result.ok) {
    soundPlant(state.muted);
  } else {
    soundError(state.muted);
  }
}

function handleBuySeed(cropId) {
  const result = buySeed(state, cropId);
  if (result.ok) soundBuy(state.muted);
  else soundError(state.muted);
}

function handleEndDay() {
  advanceDay(state);
  soundDayEnd(state.muted);
}

function handleHarvestAll() {
  const before = countReadyBeds(state);
  if (before === 0) {
    state.message = 'Belum ada tanaman siap panen.';
    soundError(state.muted);
    return;
  }
  const result = harvestAllReady(state);
  if (result.count > 0) {
    soundHarvest(state.muted);
    soundCoin(state.muted);
  }
}

function updateParticles(deltaSeconds) {
  state.particles = state.particles.filter((particle) => particle.life > 0);
  state.particles.forEach((particle) => {
    particle.x += particle.vx * deltaSeconds;
    particle.y += particle.vy * deltaSeconds;
    particle.life -= deltaSeconds;
  });
  state.floaters = state.floaters.filter((floater) => floater.life > 0);
  state.floaters.forEach((floater) => {
    floater.y -= 30 * deltaSeconds;
    floater.life -= deltaSeconds * 0.8;
  });
}

let lastTime = performance.now();

function gameLoop(nowMs) {
  const deltaSeconds = Math.min(0.05, (nowMs - lastTime) / 1000);
  lastTime = nowMs;
  ui.timeMs = nowMs;
  updateParticles(deltaSeconds);
  drawGame(ctx, state, ui);
  requestAnimationFrame(gameLoop);
}

// Jembatan untuk screenshot dan uji otomatis (bukan bagian permainan).
window.__kebun = {
  state,
  applyShot: (sceneName) => applyShotScene(state, sceneName),
  advanceDay: () => advanceDay(state),
  bedCenter,
  readyCount: () => countReadyBeds(state),
};

requestAnimationFrame(gameLoop);
