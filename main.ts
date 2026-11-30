// ASHFALL VALE — the hand-in program (Node 22, standard library only). It copies
// this repository's game/ and screenshots/ into /output and writes
// /output/dossier.json with the make.fun library, exactly as the scorer rebuilds
// it. Two runs write the same bytes: the copy is content-only, the dossier is
// deterministic, and nothing here reads the clock or the network.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces (its gate.json): only text_max_bytes shapes the
// dossier's bytes; the rest refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function countFiles(dir: string): number {
  let n = 0;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    n += e.isDirectory() ? countFiles(join(dir, e.name)) : 1;
  }
  return n;
}

function clearDirContents(dir: string): void {
  // Never the directory itself — on the grader /output is a mount point.
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) rmSync(join(dir, entry), { recursive: true, force: true });
}

mkdirSync(out, { recursive: true });
clearDirContents(join(out, 'game'));
clearDirContents(join(out, 'screenshots'));
mkdirSync(join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// A copied symlink would point outside game/ and break the offline gate, so
// refuse the hand-in early instead of letting buildDossier find it.
const badLinks: string[] = [];
const walkLinks = (d: string, rel: string) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = rel === '' ? e.name : `${rel}/${e.name}`;
    if (e.isSymbolicLink()) badLinks.push(p);
    else if (e.isDirectory()) walkLinks(join(d, e.name), p);
  }
};
walkLinks(join(out, 'game'), '');
if (!existsSync(join(out, 'game', 'index.html'))) badLinks.push('index.html is missing from game/');
if (badLinks.length > 0) {
  console.error(`main.ts: no dossier.json written: ${badLinks.map((l) => `game/${l}`).join(', ')}`);
  process.exitCode = 1;
  process.exit(1);
}

try {
  // buildDossier returns the dossier as bytes, not a string.
  const dossierBytes = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossierBytes);
  // Read it back and check it parses with the right schema before calling the
  // run a success — a truncated or mistyped dossier must fail here, not at
  // the scorer.
  const dossierText = Buffer.from(dossierBytes).toString('utf8');
  const parsed = JSON.parse(dossierText) as { schema?: string; images?: unknown[]; text?: string };
  if (parsed.schema !== 'makefun/dossier/v1') throw new Error(`dossier schema is ${parsed.schema ?? 'missing'}, expected makefun/dossier/v1`);
  const gameFiles = countFiles(join(out, 'game'));
  const shotFiles = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).length;
  console.log(
    `ASHFALL VALE: dossier written to ${join(out, 'dossier.json')} ` +
      `(${gameFiles} game files, ${shotFiles} screenshots, ${dossierBytes.length} dossier bytes, ${Buffer.byteLength(parsed.text ?? '')} text bytes)`,
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, err));
  process.exitCode = 1;
}

// --- why buildDossier refused, in plain lines ---------------------------------
// A small, independent re-check of the same caps, so a local run names every
// problem at once instead of the first one buildDossier stops at.

function refusalReport(dir: string, err: Error): string {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  let entries = 0;
  let bytes = 0;
  const walk = (d: string, rel: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = rel === '' ? e.name : `${rel}/${e.name}`;
      entries++;
      if (Buffer.byteLength(p) > 1000) found.push(`dossier cap: game/${p} is over 1000 bytes as a path`);
      const st = lstatSync(join(d, e.name));
      if (e.isDirectory()) walk(join(d, e.name), p);
      else if (e.isFile()) bytes += st.size;
      else found.push(`dossier: game/${p} is a link or special file`);
    }
  };
  if (!existsSync(gameDir)) found.push('dossier: game/ is missing');
  else {
    walk(gameDir, '');
    if (entries > 993) found.push(`dossier cap: game/ holds ${entries} entries (max 993)`);
    if (bytes > 50331648) found.push(`dossier cap: game/ is ${bytes} bytes (max 50331648)`);
    if (!existsSync(join(gameDir, 'index.html'))) found.push('dossier: game/index.html is missing');
  }
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir)) found.push('dossier: screenshots/ is missing');
  else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ holds ${shots.length} files (max ${maxShots})`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${size} bytes (max ${maxShotBytes})`);
    }
  }
  const head = `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} reason${found.length === 1 ? '' : 's'}):`;
  return [head, ...found.map((l) => `  ${l}`), `(buildDossier stopped at the first it met: ${err.message})`].join('\n');
}
