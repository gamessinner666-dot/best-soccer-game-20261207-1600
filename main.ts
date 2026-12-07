// VELVET TERRACE '74 — Make.fun submission entrypoint (Node 22, stdlib only).
// Copies static game/ and screenshots/ into MAKEFUN_OUTPUT_DIR (or /output)
// and writes deterministic dossier.json via the kit's vendor/makefun-game.ts.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyFolderClean(src: string, dest: string): void {
  if (existsSync(dest)) {
    rmSync(dest, { recursive: true, force: true });
  }
  mkdirSync(dest, { recursive: true });
  if (existsSync(src)) {
    cpSync(src, dest, { recursive: true });
  }
}

mkdirSync(outputDir, { recursive: true });
copyFolderClean(join(repoRoot, 'game'), join(outputDir, 'game'));
copyFolderClean(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));

try {
  const dossierBytes = buildDossier(outputDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`Dossier build failed: ${error.message}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
