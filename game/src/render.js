// render.js — semua gambar KEBUN SENJA di satu canvas 2D: langit senja, bedeng,
// tanaman tiap tahap, panel benih + toko + hasil panen, kalender musim,
// partikel air dan panen, serta kursor gembor. Juga pemilik layout + hit-test.

import { SEASONS, cropById, dayWithinSeason, seasonOfDay } from './crops.js';
import { BED_COLUMNS, BED_ROWS, countReadyBeds, stageOfBed } from './garden.js';

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const LAYOUT = {
  beds: { x: 24, y: 84, size: 112, gap: 12 },
  panel: { x: 792, y: 84, width: 464 },
  seedRows: { y: 150, height: 62, gap: 8 },
  harvestRows: { y: 452, height: 26 },
  endDayButton: { x: 792, y: 600, width: 464, height: 52 },
  muteButton: { x: 792, y: 660, width: 224, height: 36 },
  canButton: { x: 1024, y: 660, width: 232, height: 36 },
  messageBar: { x: 24, y: 664, width: 744, height: 36 },
};

function bedRect(column, row) {
  const { x, y, size, gap } = LAYOUT.beds;
  return { x: x + column * (size + gap), y: y + row * (size + gap), size };
}

export function bedCenter(column, row) {
  const rect = bedRect(column, row);
  return { x: rect.x + rect.size / 2, y: rect.y + rect.size / 2 };
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 3, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Gambar satu tanaman pada tahapnya; mudah dikenali di tiap tahap.
export function drawCropPlant(ctx, crop, stage, centerX, centerY, size, timeMs) {
  const sway = Math.sin(timeMs / 900 + centerX) * 2;
  if (stage === 0) {
    ctx.fillStyle = '#5d3a1e';
    ctx.beginPath();
    ctx.ellipse(centerX, centerY + size * 0.28, size * 0.22, size * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8d9a0';
    [-0.12, 0, 0.12].forEach((dx) => {
      ctx.beginPath();
      ctx.arc(centerX + dx * size, centerY + size * 0.24, size * 0.045, 0, Math.PI * 2);
      ctx.fill();
    });
    return;
  }
  const stemTop = centerY - size * (0.1 + stage * 0.09);
  ctx.strokeStyle = crop.leafColor;
  ctx.lineWidth = Math.max(3, size * 0.05);
  ctx.beginPath();
  ctx.moveTo(centerX, centerY + size * 0.3);
  ctx.quadraticCurveTo(centerX + sway, centerY, centerX + sway, stemTop);
  ctx.stroke();
  if (stage === 1) {
    drawLeaf(ctx, centerX - size * 0.08, centerY + size * 0.05, size * 0.28, -0.7, crop.leafColor);
    drawLeaf(ctx, centerX + size * 0.08, centerY + size * 0.02, size * 0.28, 0.7, crop.leafColor);
    return;
  }
  drawLeaf(ctx, centerX - size * 0.14, centerY + size * 0.08, size * 0.34, -0.8, crop.leafColor);
  drawLeaf(ctx, centerX + size * 0.14, centerY + size * 0.02, size * 0.34, 0.8, crop.leafColor);
  drawLeaf(ctx, centerX - size * 0.1, centerY - size * 0.1, size * 0.3, -0.5, crop.leafColor);
  if (stage === 2) return;
  if (stage === 3) {
    ctx.fillStyle = crop.fruitColor;
    [-0.12, 0.1].forEach((dx) => {
      ctx.beginPath();
      ctx.arc(centerX + dx * size + sway, stemTop + size * 0.06, size * 0.07, 0, Math.PI * 2);
      ctx.fill();
    });
    return;
  }
  // Tahap 4 — siap panen, buah/bunga khas tiap tanaman.
  if (crop.id === 'tomat') {
    ctx.fillStyle = crop.fruitColor;
    [[-0.16, 0.02], [0.14, -0.04], [0, 0.12]].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(centerX + dx * size + sway, centerY + dy * size, size * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff7a5c';
      ctx.beginPath();
      ctx.arc(centerX + dx * size + sway - size * 0.04, centerY + dy * size - size * 0.04, size * 0.045, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruitColor;
    });
  } else if (crop.id === 'wortel') {
    ctx.fillStyle = crop.fruitColor;
    ctx.beginPath();
    ctx.moveTo(centerX - size * 0.12, centerY + size * 0.3);
    ctx.lineTo(centerX + size * 0.12, centerY + size * 0.3);
    ctx.lineTo(centerX + sway, centerY + size * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(centerX - size * 0.13, centerY + size * 0.26, size * 0.26, size * 0.05);
  } else if (crop.id === 'labu') {
    ctx.fillStyle = crop.fruitColor;
    ctx.beginPath();
    ctx.ellipse(centerX + sway, centerY + size * 0.16, size * 0.26, size * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d96a00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(centerX + sway, centerY + size * 0.16, size * 0.13, size * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (crop.id === 'bunga') {
    const petalCount = 8;
    ctx.fillStyle = crop.fruitColor;
    for (let i = 0; i < petalCount; i++) {
      const angle = (i / petalCount) * Math.PI * 2;
      const px = centerX + sway + Math.cos(angle) * size * 0.2;
      const py = stemTop + Math.sin(angle) * size * 0.2;
      ctx.beginPath();
      ctx.ellipse(px, py, size * 0.11, size * 0.06, angle, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.arc(centerX + sway, stemTop, size * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3f7fbf';
  roundRect(ctx, -16, -12, 34, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#2f639a';
  ctx.fillRect(-20, -8, 8, 8);
  ctx.strokeStyle = '#2f639a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(18, -6);
  ctx.quadraticCurveTo(34, -14, 38, 2);
  ctx.stroke();
  ctx.fillStyle = '#7fb2e5';
  ctx.beginPath();
  ctx.arc(38, 4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2f639a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-6, -12, 10, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
}

function drawCoin(ctx, x, y, radius) {
  ctx.fillStyle = '#ffd21f';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c89300';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#c89300';
  ctx.font = `bold ${Math.round(radius * 1.1)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('C', x, y + 1);
}

function drawSeasonCalendar(ctx, state) {
  const current = seasonOfDay(state.day);
  const x0 = 470;
  const y0 = 10;
  const cellWidth = 104;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  SEASONS.forEach((season, i) => {
    const x = x0 + i * (cellWidth + 6);
    const isCurrent = season.id === current.id;
    ctx.fillStyle = isCurrent ? 'rgba(255,255,255,0.92)' : 'rgba(0,0,0,0.28)';
    roundRect(ctx, x, y0, cellWidth, 46, 8);
    ctx.fill();
    ctx.fillStyle = isCurrent ? '#333' : '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(season.name.toUpperCase(), x + 10, y0 + 13);
    for (let d = 0; d < season.days; d++) {
      const dotX = x + 12 + d * 12;
      const dotY = y0 + 34;
      const passed = isCurrent && d < dayWithinSeason(state.day);
      const isToday = isCurrent && d === dayWithinSeason(state.day) - 1;
      ctx.fillStyle = isToday ? season.color : passed ? season.color : isCurrent ? '#bbb' : 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(dotX, dotY, isToday ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('KALENDER MUSIM', x0, y0 + 62 - 8);
}

function drawHeader(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, 76);
  sky.addColorStop(0, '#ff8c42');
  sky.addColorStop(1, '#ffb26b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 76);
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.arc(432, 32, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('KEBUN SENJA', 24, 26);
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText('Sunset Harvest Garden', 24, 52);
  drawSeasonCalendar(ctx, state);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  roundRect(ctx, 920, 12, 150, 34, 8);
  ctx.fill();
  drawCoin(ctx, 938, 29, 11);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`${state.coins} koin`, 956, 30);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  roundRect(ctx, 1082, 12, 174, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`Hari ${state.day} · ${seasonOfDay(state.day).name}`, 1096, 30);
}

function drawBeds(ctx, state, timeMs, hoverBed) {
  for (let row = 0; row < BED_ROWS; row++) {
    for (let col = 0; col < BED_COLUMNS; col++) {
      const index = row * BED_COLUMNS + col;
      const bed = state.beds[index];
      const rect = bedRect(col, row);
      const isHover = hoverBed === index;
      ctx.fillStyle = bed.water > 0 ? '#5a3a20' : '#7a4a26';
      roundRect(ctx, rect.x, rect.y, rect.size, rect.size, 10);
      ctx.fill();
      ctx.strokeStyle = isHover ? '#ffd21f' : '#4a2c14';
      ctx.lineWidth = isHover ? 3 : 2;
      ctx.stroke();
      // Garis alur tanah.
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (let line = 1; line <= 2; line++) {
        const ly = rect.y + (rect.size / 3) * line;
        ctx.beginPath();
        ctx.moveTo(rect.x + 10, ly);
        ctx.lineTo(rect.x + rect.size - 10, ly);
        ctx.stroke();
      }
      if (bed.water > 0) {
        ctx.fillStyle = '#4aa3df';
        for (let drop = 0; drop < bed.water; drop++) {
          ctx.beginPath();
          ctx.arc(rect.x + 14 + drop * 16, rect.y + 14, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        // Label kelembapan disembunyikan pada bedeng siap panen (tag PANEN! di atas).
        if (!bed.crop || stageOfBed(bed) < 4) {
          ctx.fillStyle = '#cfe8ff';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText(bed.water === 2 ? 'BASAH' : 'LEMBAP', rect.x + rect.size - 10, rect.y + 18);
          ctx.textAlign = 'left';
        }
      }
      if (bed.crop) {
        const crop = cropById(bed.crop);
        const stage = stageOfBed(bed);
        const center = bedCenter(col, row);
        drawCropPlant(ctx, crop, stage, center.x, center.y - 6, rect.size * 0.62, timeMs);
        if (stage === 4) {
          const pulse = 0.5 + 0.5 * Math.sin(timeMs / 300);
          ctx.strokeStyle = `rgba(255,210,31,${0.5 + pulse * 0.5})`;
          ctx.lineWidth = 3;
          roundRect(ctx, rect.x + 2, rect.y + 2, rect.size - 4, rect.size - 4, 10);
          ctx.stroke();
          ctx.fillStyle = '#b8860b';
          roundRect(ctx, rect.x + 22, rect.y + 6, 68, 18, 9);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('PANEN!', center.x, rect.y + 15);
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          const stageNames = ['Benih', 'Tunas', 'Tumbuh', 'Dewasa'];
          ctx.fillText(stageNames[stage], center.x, rect.y + rect.size - 12);
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('+', rect.x + rect.size / 2, rect.y + rect.size / 2 + 7);
      }
    }
  }
}

function drawPanel(ctx, state) {
  const panel = LAYOUT.panel;
  ctx.fillStyle = 'rgba(60,32,12,0.88)';
  roundRect(ctx, panel.x, panel.y, panel.width, 612, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('BENIH — klik untuk memilih (tombol 1–4)', panel.x + 16, 108);
  const { y, height, gap } = LAYOUT.seedRows;
  ['tomat', 'wortel', 'labu', 'bunga'].forEach((cropId, i) => {
      const crop = cropById(cropId);
      const rowY = y + i * (height + gap);
      const selected = state.selected.kind === 'seed' && state.selected.crop === cropId;
      ctx.fillStyle = selected ? '#ff8c42' : 'rgba(255,255,255,0.12)';
      roundRect(ctx, panel.x + 12, rowY, panel.width - 24, height, 8);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#ffd21f';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = crop.fruitColor;
      ctx.beginPath();
      ctx.arc(panel.x + 34, rowY + height / 2, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(`${i + 1}. ${crop.name}`, panel.x + 54, rowY + 20);
      ctx.fillStyle = '#ffd9a0';
      ctx.font = '12px sans-serif';
      ctx.fillText(`${crop.daysToHarvest} hari · jual ${crop.sellPrice} koin · favorit ${crop.bestSeason}`, panel.x + 54, rowY + 42);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`x${state.seeds[cropId] || 0}`, panel.x + panel.width - 108, rowY + height / 2);
      ctx.fillStyle = state.coins >= crop.seedCost ? '#7ec850' : '#888';
      roundRect(ctx, panel.x + panel.width - 96, rowY + 14, 82, 34, 7);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Beli ${crop.seedCost}`, panel.x + panel.width - 55, rowY + 32);
      ctx.textAlign = 'left';
    });
  const harvestY = LAYOUT.harvestRows.y;
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('HASIL PANEN', panel.x + 16, harvestY - 8);
  ['tomat', 'wortel', 'labu', 'bunga'].forEach((cropId, i) => {
    const crop = cropById(cropId);
    const rowY = harvestY + i * LAYOUT.harvestRows.height;
    ctx.fillStyle = crop.fruitColor;
    ctx.beginPath();
    ctx.arc(panel.x + 24, rowY + 8, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '13px sans-serif';
    ctx.fillText(`${crop.name}: ${state.harvest[cropId] || 0}`, panel.x + 38, rowY + 9);
  });
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`Total panen: ${state.totalHarvested} · Total koin diperoleh: ${state.totalEarned}`, panel.x + 16, harvestY + 4 * 26 + 12);
  const ready = countReadyBeds(state);
  if (ready > 0) {
    ctx.fillStyle = '#ffd21f';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`>> ${ready} tanaman siap panen — klik bedengnya!`, panel.x + 16, harvestY + 4 * 26 + 34);
  }
  const endDay = LAYOUT.endDayButton;
  ctx.fillStyle = '#2f7d32';
  roundRect(ctx, endDay.x, endDay.y, endDay.width, endDay.height, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AKHIRI HARI  (Spasi)', endDay.x + endDay.width / 2, endDay.y + 27);
  ctx.textAlign = 'left';
  const mute = LAYOUT.muteButton;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, mute.x, mute.y, mute.width, mute.height, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.muted ? 'Suara: MATI (M)' : 'Suara: NYALA (M)', mute.x + mute.width / 2, mute.y + 19);
  const can = LAYOUT.canButton;
  const canSelected = state.selected.kind === 'can';
  ctx.fillStyle = canSelected ? '#3f7fbf' : 'rgba(255,255,255,0.14)';
  roundRect(ctx, can.x, can.y, can.width, can.height, 8);
  ctx.fill();
  if (canSelected) {
    ctx.strokeStyle = '#ffd21f';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  ctx.fillText('Gembor: AKTIF (W / 5)', can.x + can.width / 2, can.y + 19);
  ctx.textAlign = 'left';
}

function drawParticles(ctx, state) {
  state.particles.forEach((particle) => {
    if (particle.kind === 'water') {
      ctx.fillStyle = 'rgba(74,163,223,0.9)';
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (particle.kind === 'spark') {
      ctx.fillStyle = `rgba(255,210,31,${Math.max(0, particle.life)})`;
      ctx.fillRect(particle.x - 3, particle.y - 1, 6, 2);
      ctx.fillRect(particle.x - 1, particle.y - 3, 2, 6);
    }
  });
  ctx.textAlign = 'center';
  state.floaters.forEach((floater) => {
    ctx.fillStyle = `rgba(255,255,255,${Math.max(0, floater.life)})`;
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(floater.text, floater.x, floater.y);
  });
}

function drawMessageBar(ctx, state) {
  const bar = LAYOUT.messageBar;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, bar.x, bar.y, bar.width, bar.height, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.message, bar.x + 14, bar.y + 19);
}

function drawCustomCursor(ctx, state, mouse) {
  if (!mouse) return;
  if (state.selected.kind === 'can') {
    drawWateringCan(ctx, mouse.x, mouse.y, 1.1, -0.5);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Gembor — klik bedeng untuk menyiram', mouse.x + 14, mouse.y - 18);
  } else {
    const crop = cropById(state.selected.crop);
    ctx.fillStyle = crop.fruitColor;
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`${crop.name} — klik bedeng kosong untuk menanam`, mouse.x + 14, mouse.y - 12);
  }
}

export function drawGame(ctx, state, ui) {
  const ground = ctx.createLinearGradient(0, 76, 0, CANVAS_HEIGHT);
  ground.addColorStop(0, '#ffe0ae');
  ground.addColorStop(1, '#e8b06a');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 76, CANVAS_WIDTH, CANVAS_HEIGHT - 76);
  ctx.fillStyle = '#c98d4e';
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.quadraticCurveTo(320, 600, 640, 632);
  ctx.quadraticCurveTo(960, 660, CANVAS_WIDTH, 630);
  ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.lineTo(0, CANVAS_HEIGHT);
  ctx.closePath();
  ctx.fill();
  drawHeader(ctx, state);
  drawBeds(ctx, state, ui.timeMs, ui.hoverBed);
  drawPanel(ctx, state);
  drawParticles(ctx, state);
  drawMessageBar(ctx, state);
  ctx.fillStyle = '#5a3a20';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('1–4 pilih benih · W/5 gembor · Spasi akhiri hari · H panen semua · M suara', 24, 648);
  drawCustomCursor(ctx, state, ui.mouse);
}

// Hit-test layar -> aksi, dipakai input.js. Koordinat canvas 1280x720.
export function hitTestAt(x, y) {
  const beds = LAYOUT.beds;
  if (x >= beds.x && x < beds.x + BED_COLUMNS * (beds.size + beds.gap) - beds.gap
    && y >= beds.y && y < beds.y + BED_ROWS * (beds.size + beds.gap) - beds.gap) {
    const col = Math.floor((x - beds.x) / (beds.size + beds.gap));
    const row = Math.floor((y - beds.y) / (beds.size + beds.gap));
    const localX = (x - beds.x) % (beds.size + beds.gap);
    const localY = (y - beds.y) % (beds.size + beds.gap);
    if (localX < beds.size && localY < beds.size) {
      return { type: 'bed', index: row * BED_COLUMNS + col };
    }
  }
  const panel = LAYOUT.panel;
  const seed = LAYOUT.seedRows;
  for (let i = 0; i < 4; i++) {
    const rowY = seed.y + i * (seed.height + seed.gap);
    if (x >= panel.x + 12 && x < panel.x + panel.width - 12 && y >= rowY && y < rowY + seed.height) {
      const cropId = ['tomat', 'wortel', 'labu', 'bunga'][i];
      if (x >= panel.x + panel.width - 96) return { type: 'buy', crop: cropId };
      return { type: 'seed', crop: cropId };
    }
  }
  const endDay = LAYOUT.endDayButton;
  if (x >= endDay.x && x < endDay.x + endDay.width && y >= endDay.y && y < endDay.y + endDay.height) {
    return { type: 'endDay' };
  }
  const mute = LAYOUT.muteButton;
  if (x >= mute.x && x < mute.x + mute.width && y >= mute.y && y < mute.y + mute.height) {
    return { type: 'mute' };
  }
  const can = LAYOUT.canButton;
  if (x >= can.x && x < can.x + can.width && y >= can.y && y < can.y + can.height) {
    return { type: 'can' };
  }
  return null;
}
