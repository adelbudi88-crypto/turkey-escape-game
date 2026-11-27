// Gobble Run v2 — the turkey-run-game-01 entry, handed in by this program
// (Node 22, standard library only). Tom the turkey runs 1,800 metres from
// Farmer Jed Hawkins — barnyard, cornfield, autumn forest, kitchen — while
// the dinner bell counts down, knives fall with red markers, and the flock
// talks him through it. Four legs, a corn economy with a refit shop,
// missions, a route plan with a minimap, close-call drama, golden-hour
// light and a leaf storm — all drawn in code on a vanilla Canvas 2D stage,
// all sound synthesized live with WebAudio, no library, no network.
//
// The game itself lives in game/ next to this file: plain static files a
// desktop browser loads offline (game/index.html and its ES modules).
// This program's only job is to hand those files in: it copies game/ and
// screenshots/ from beside this file into the output directory and writes
// /output/dossier.json there, the summary the judge reads, using the
// vendored make.fun library. It deletes nothing and writes nothing else.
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

// Copy the game and its four screenshots into the output directory. The
// output directory is only ever added to, never emptied: a stale file in
// it is the grader's business, not something this program removes.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The entry ships exactly the four deterministic 1280x720 screenshots in
// screenshots/ (each under 256 KiB, two runs byte-identical); the dossier
// below refuses anything over those caps, so a bad shot fails here, not
// at the judge. The caps mirror the scorer's own limits: only
// text_max_bytes shapes the bytes, the rest refuse an entry the scorer
// would refuse (more than 4 screenshots or one over 256 KiB; more than
// 993 files in game/ or 48 MiB of game files in all, or a path under
// game/ over 1000 bytes). A one-line summary goes to stdout so a human
// running this by hand can see the hand-in landed.
console.log(`Gobble Run v2 handed in: game/ + screenshots/ copied to ${out}, dossier.json written.`);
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
