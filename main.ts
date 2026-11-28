// Gobble Dash, the round-5 entry for turkey-run-game-01 (Node 22, standard library
// only): the game is this directory's game/ folder, plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and no network
// request), and this program hands it in. It copies game/ and screenshots/ from beside
// this file to /output and writes /output/dossier.json, the summary the judge reads,
// with the vendored make.fun library.
//
// The game itself: a side-scrolling farmyard runner. A turkey flees the farmer at
// dusk, jumping fences, hay bales and a burning oven, sliding under the carving
// knives the farmer throws, eating corn to slow him down, racing 1,000 metres to the
// woods. Three stumbles and the farmer catches it; reaching the woods is an escape.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function countFiles(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return total;
}

function requireDir(path, label) {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    throw new Error(`missing ${label}: ${path}`);
  }
}

requireDir(join(here, 'game'), 'game/');
if (!existsSync(join(here, 'game', 'index.html'))) {
  throw new Error('missing game/index.html: the game must open from its own index.html');
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate takes 3 or 4 screenshots: refuse to hand in fewer, so a missing
// render is caught here instead of at the gate.
const shotCount = readdirSync(join(out, 'screenshots')).filter((name) => !name.startsWith('.')).length;
if (shotCount < 3 || shotCount > 4) {
  throw new Error(`screenshots/ holds ${shotCount} images, the gate takes 3 or 4`);
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes;
// the others refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in all, or a path
// under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
const gameFiles = countFiles(join(here, 'game'));
if (gameFiles > 993) throw new Error(`game/ holds ${gameFiles} files, over the 993 cap`);

writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

console.log(`Gobble Dash handed in: ${gameFiles} game files, screenshots copied, dossier written to ${out}/dossier.json`);
