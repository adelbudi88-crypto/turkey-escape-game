// Gobble Run — a turkey-run-game-01 entry (Node 22, standard library
// only). Tom the turkey runs 1,800 metres from Farmer Jed: barnyard,
// cornfield, autumn forest, kitchen gauntlet. Four legs, a named flock
// that talks, a corn economy with a refit shop, missions, a route plan
// with a minimap, in-world distance labels, golden-hour light and a leaf
// storm — all drawn in code on a vanilla Canvas 2D stage, all sound
// synthesized live with WebAudio, no library and no network request.
//
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules). This program
// hands it in: it copies game/ and screenshots/ from beside this file to
// /output and writes /output/dossier.json, the summary the judge reads,
// with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The entry ships exactly the four deterministic 1280x720 screenshots in
// screenshots/ (each under 256 KiB, two runs byte-identical); the dossier
// below refuses anything over those caps, so a bad shot fails here, not
// at the judge. Never delete /output: this program only ever copies into it.
// It writes nothing else and reads nothing outside this repository.

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse (more than
// 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48
// MiB of game files, in all, or a path under game/ over 1000 bytes: game/
// counts beside /output's own 1000-entry cap, its screenshots/ and
// dossier.json).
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
