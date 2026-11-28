// Hearth Budget — make.fun entry program (Node 22, standard library only).
//
// The site itself lives in app/ beside this file: plain static files (HTML,
// CSS and ES modules, no build step, no network request) that a browser opens
// at app/index.html on a desktop or a phone. This program is the hand-in: it
// copies app/ and screenshots/ into the grader's output directory and writes
// dossier.json there with the vendored make.fun library, so the judge can read
// the screenshots, the first load's files and bytes, and the source outline.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the site locally while developing with `node serve.ts`, then open
// http://localhost:8080.
//
// vendor/makefun-frontend.ts is the kit's copy, unchanged: the scorer
// requires dossier.json to be byte for byte what its own copy writes.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(`hearth-budget: ${message}`);
  process.exit(1);
}

function mustBeDirectory(path: string, label: string): void {
  if (!existsSync(path) || !statSync(path).isDirectory()) fail(`missing ${label} directory: ${path}`);
}

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return total;
}

mustBeDirectory(join(repoRoot, 'app'), 'app');
mustBeDirectory(join(repoRoot, 'screenshots'), 'screenshots');

const shotFiles = readdirSync(join(repoRoot, 'screenshots')).filter((name) => /\.(png|jpe?g)$/i.test(name));
if (shotFiles.length < 3 || shotFiles.length > 4) {
  fail(`expected 3 or 4 screenshots, found ${shotFiles.length}`);
}

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'app'), join(outputDir, 'app'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files and directories in app/
// or 16 MiB of app files: app/ counts beside /output's own 1000-entry cap,
// its screenshots/ and dossier.json).
writeFileSync(
  join(outputDir, 'dossier.json'),
  buildDossier(outputDir, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);

const dossierPath = join(outputDir, 'dossier.json');
const dossierBytes = statSync(dossierPath).size;
if (dossierBytes === 0) fail('dossier.json came out empty');
console.log(`hearth-budget: dossier.json is ${dossierBytes} bytes`);

console.log(`hearth-budget: handed in ${countFiles(join(outputDir, 'app'))} app files and ${shotFiles.length} screenshots to ${outputDir}`);
