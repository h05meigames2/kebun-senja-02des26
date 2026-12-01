// take-shots.mjs — alat pengambil screenshot KEBUN SENJA (bukan bagian game):
// menyajikan game/ lewat HTTP lokal, membuka Chromium headless dari cache,
// memainkan adegan lewat window.__kebun, lalu menyimpan 3 JPEG ke screenshots/.
// Dipakai dari root repo: node tools/take-shots.mjs

import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');

// playwright-core tinggal di node_modules shot-tools (sudah terpasang di VM).
const toolsRequire = createRequire('/home/hatch/workspace/makefun/shot-tools/node_modules/playwright-core/package.json');
const { chromium } = toolsRequire('playwright-core');
const CHROME_PATH = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

function serveGame() {
  return new Promise((resolve) => {
    const server = createServer(async (req, res) => {
      try {
        const path = req.url === '/' ? '/index.html' : req.url.split('?')[0];
        if (path === '/favicon.ico') { res.writeHead(204); res.end(); return; }
        const file = join(gameDir, path);
        const data = await readFile(file);
        res.writeHead(200, { 'content-type': MIME[path.slice(path.lastIndexOf('.'))] || 'application/octet-stream' });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end('not found');
      }
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

// Baca lebar x tinggi JPEG dari marker SOF.
function jpegDimensions(buffer) {
  let offset = 2;
  while (offset < buffer.length - 9) {
    if (buffer[offset] !== 0xff) { offset += 1; continue; }
    const marker = buffer[offset + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { width: buffer.readUInt16BE(offset + 7), height: buffer.readUInt16BE(offset + 5) };
    }
    const length = buffer.readUInt16BE(offset + 2);
    offset += 2 + length;
  }
  throw new Error('marker SOF JPEG tidak ditemukan');
}

async function bedCenter(page, column, row) {
  return page.evaluate(([c, r]) => window.__kebun.bedCenter(c, r), [column, row]);
}

async function takeShot(page, name, scene, clickBed, hoverBed, keyBeforeClick) {
  await page.evaluate((sceneName) => window.__kebun.applyShot(sceneName), scene);
  await page.waitForTimeout(350);
  if (keyBeforeClick) {
    await page.keyboard.press(keyBeforeClick);
    await page.waitForTimeout(120);
  }
  if (clickBed) {
    const point = await bedCenter(page, clickBed[0], clickBed[1]);
    await page.mouse.click(point.x, point.y);
    await page.waitForTimeout(280);
  }
  if (hoverBed) {
    const point = await bedCenter(page, hoverBed[0], hoverBed[1]);
    await page.mouse.move(point.x, point.y);
    await page.waitForTimeout(300);
  }
  const buffer = await page.screenshot({ type: 'jpeg', quality: 82 });
  const file = join(shotsDir, name);
  await writeFile(file, buffer);
  const dims = jpegDimensions(buffer);
  const info = await stat(file);
  const ready = await page.evaluate(() => window.__kebun.readyCount());
  console.log(`${name}: ${info.size} byte, ${dims.width}x${dims.height}, siap panen: ${ready}`);
  if (info.size > 262144) throw new Error(`${name} melebihi 256 KiB`);
  if (dims.width > 1280 || dims.height < 480 || dims.width < 480) throw new Error(`${name} resolusi di luar batas`);
  return { name, bytes: info.size, width: dims.width, height: dims.height };
}

async function main() {
  const server = await serveGame();
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: CHROME_PATH, args: ['--no-sandbox'] });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`console: ${msg.text()}`); });
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__kebun !== undefined, null, { timeout: 5000 });
    // Cover: kebun terpadat + gembor menyiram bedeng (tetesan air terlihat).
    await takeShot(page, '1-cover.jpg', 'cover', [1, 0], [2, 0]);
    // Play: musim Semi, tahap awal, gembor di tangan.
    await takeShot(page, '2-play.jpg', 'play', null, [1, 1]);
    // Harvest: pilih benih dulu (klik bedeng siap panen dengan benih dipilih = panen),
    // lalu panen satu bedeng (kilau + floater +koin), lalu foto momen panen.
    await takeShot(page, '3-harvest.jpg', 'harvest', [0, 0], [1, 0], '1');
    if (errors.length > 0) throw new Error(`Error halaman: ${errors.join(' | ')}`);
    console.log('Semua screenshot OK, tanpa error halaman.');
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => { console.error('GAGAL:', err.message); process.exit(1); });
