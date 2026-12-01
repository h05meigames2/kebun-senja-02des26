// input.js — mouse + keyboard untuk KEBUN SENJA. Mengubah klik/ketikan menjadi
// aksi kebun (tanam, siram, panen, beli, akhiri hari) lewat callback actions.

import { bedCenter, hitTestAt } from './render.js';

function canvasPosition(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
}

export function attachInput(canvas, state, actions) {
  const ui = { mouse: null, hoverBed: null, timeMs: 0 };

  canvas.addEventListener('mousemove', (event) => {
    const pos = canvasPosition(canvas, event.clientX, event.clientY);
    ui.mouse = pos;
    const hit = hitTestAt(pos.x, pos.y);
    ui.hoverBed = hit && hit.type === 'bed' ? hit.index : null;
  });

  canvas.addEventListener('mouseleave', () => {
    ui.mouse = null;
    ui.hoverBed = null;
  });

  canvas.addEventListener('click', (event) => {
    const pos = canvasPosition(canvas, event.clientX, event.clientY);
    const hit = hitTestAt(pos.x, pos.y);
    if (!hit) return;
    if (hit.type === 'bed') actions.onBedClick(hit.index);
    else if (hit.type === 'seed') actions.onSelectSeed(hit.crop);
    else if (hit.type === 'buy') actions.onBuySeed(hit.crop);
    else if (hit.type === 'endDay') actions.onEndDay();
    else if (hit.type === 'mute') actions.onToggleMute();
    else if (hit.type === 'can') actions.onSelectCan();
  });

  window.addEventListener('keydown', (event) => {
    if (event.key >= '1' && event.key <= '4') {
      actions.onSelectSeed(['tomat', 'wortel', 'labu', 'bunga'][Number(event.key) - 1]);
    } else if (event.key === '5' || event.key === 'w' || event.key === 'W') {
      actions.onSelectCan();
    } else if (event.key === ' ') {
      event.preventDefault();
      actions.onEndDay();
    } else if (event.key === 'h' || event.key === 'H') {
      actions.onHarvestAll();
    } else if (event.key === 'm' || event.key === 'M') {
      actions.onToggleMute();
    }
  });

  return ui;
}

export function bedCenterForShot(column, row) {
  return bedCenter(column, row);
}
