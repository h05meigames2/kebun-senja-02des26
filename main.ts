// main.ts — menyerahkan entry KEBUN SENJA ke make.fun: menyalin game/ dan
// screenshots/ ke direktori output lalu menulis dossier.json dengan
// buildDossier dari vendor/makefun-game.ts (salinan kit, tak berubah).
// Di luar grader, MAKEFUN_OUTPUT_DIR menggantikan /output. Hanya ISI direktori
// output yang dibersihkan — direktori itu sendiri tidak pernah dihapus.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function clearOutputContents(dir) {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function handInEntry() {
  clearOutputContents(outDir);
  const gameSource = join(repoRoot, 'game');
  const shotsSource = join(repoRoot, 'screenshots');
  if (!existsSync(gameSource)) throw new Error(`game/ tidak ditemukan di ${repoRoot}`);
  if (!existsSync(shotsSource)) throw new Error(`screenshots/ tidak ditemukan di ${repoRoot}`);
  cpSync(gameSource, join(outDir, 'game'), { recursive: true });
  cpSync(shotsSource, join(outDir, 'screenshots'), { recursive: true });
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`KEBUN SENJA diserahkan ke ${outDir}`);
  console.log(`dossier.json: ${dossier.length} byte`);
}

handInEntry();
