// Emberfall Keep — main.ts
// Entry point for the make.fun grader: copies game/ and screenshots/ into
// the output directory and writes the dossier. Node 22, standard library
// only. The output directory itself is never removed — only its contents
// are emptied, one entry at a time (removing the directory itself fails on
// the grader's mount point).

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Empty the output directory's contents, never the directory itself.
mkdirSync(outDir, { recursive: true });
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}

cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

if (existsSync(join(outDir, 'dossier.json'))) {
  console.log(`dossier written: ${dossier.length} bytes -> ${join(outDir, 'dossier.json')}`);
}
