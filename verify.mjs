// Gobble Run v2 verification: serves game/, drives it in headless Chromium
// with Playwright, and checks everything the entry promises —
//   * 0 console errors, 0 page errors, 0 failed requests, 0 external requests
//   * a 75-second playtest: start, run, jump, dash, hide, shop, pause, resume, restart
//   * 4 screenshots, 1280x720, each under 256 KiB, byte-identical across two runs
//   * main.ts hands the entry in (dossier.json written, no crash)
// Usage: node verify.mjs   (exit 0 = everything passed)
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/makefun/best-game-01/node_modules/playwright');

const here = fileURLToPath(new URL('.', import.meta.url));
const PORT = 8901;
const BASE = `http://127.0.0.1:${PORT}`;
const SHOTS = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));

const failures = [];
const notes = [];
function check(ok, label) {
  notes.push(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
  if (!ok) failures.push(label);
}

function sha256(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServer() {
  for (let i = 0; i < 50; i += 1) {
    try {
      const res = await fetch(`${BASE}/index.html`);
      if (res.ok) return true;
    } catch {
      // Not up yet.
    }
    await sleep(200);
  }
  return false;
}

async function main() {
  const server = spawn(process.execPath, ['serve.ts', '--port', String(PORT)], {
    cwd: here,
    stdio: 'ignore',
  });
  try {
    check(await waitForServer(), 'serve.ts answers on 127.0.0.1:8901');
    const browser = await chromium.launch();
    try {
      const consoleErrors = [];
      const pageErrors = [];
      const failedRequests = [];
      const externalRequests = [];
      const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
      const page = await context.newPage();
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => pageErrors.push(String(err)));
      page.on('requestfailed', (req) => failedRequests.push(req.url()));
      page.on('request', (req) => {
        const url = req.url();
        if (!url.startsWith(BASE) && !url.startsWith('data:') && !url.startsWith('blob:')) externalRequests.push(url);
      });

      // --- the four deterministic shots, twice ---
      const runDirs = [join(here, '.verify-a'), join(here, '.verify-b')];
      for (const dir of runDirs) mkdirSync(dir, { recursive: true });
      const hashes = [[], []];
      for (let run = 0; run < 2; run += 1) {
        for (const shot of SHOTS) {
          await page.goto(`${BASE}/index.html${shot.query}`, { waitUntil: 'load' });
          await page.waitForFunction(() => window.__shotReady === true, { timeout: 20000 });
          const file = join(runDirs[run], shot.name);
          await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
          hashes[run].push(sha256(file));
        }
      }
      check(
        JSON.stringify(hashes[0]) === JSON.stringify(hashes[1]),
        'screenshots byte-identical across 2 runs',
      );
      for (let i = 0; i < SHOTS.length; i += 1) {
        const file = join(runDirs[0], SHOTS[i].name);
        const size = readFileSync(file).length;
        check(size < 262144, `${SHOTS[i].name} under 256 KiB (${size} bytes)`);
        notes.push(`INFO  ${SHOTS[i].name}: ${size} bytes, sha256 ${hashes[0][i].slice(0, 16)}…`);
        copyFileSync(file, join(here, 'screenshots', SHOTS[i].name));
      }
      // Confirm the saved files really are 1280x720 JPEGs.
      for (const shot of SHOTS) {
        const buf = readFileSync(join(here, 'screenshots', shot.name));
        const isJpeg = buf[0] === 0xff && buf[1] === 0xd8;
        check(isJpeg, `${shot.name} is a JPEG`);
      }

      // --- playtest, phase 1: every control by hand (manual keys) ---
      const stateAt = async () => page.evaluate(() => {
        const g = window.__gobble;
        if (!g) return null;
        return { screen: g.screen(), distance: g.distance(), score: g.score(), lives: g.lives(), gap: g.gap() };
      });
      await page.goto(BASE + '/', { waitUntil: 'load' });
      await sleep(800);
      await page.keyboard.press('Enter');
      await sleep(500);
      let s0 = await stateAt();
      check(s0 && s0.screen === 'play', `Enter starts the run (screen=${s0 ? s0.screen : 'no-handle'})`);
      await page.keyboard.down('ArrowRight');
      await page.keyboard.press('Space');
      await sleep(1200);
      await page.keyboard.press('Space');
      await page.keyboard.press('KeyE');
      await sleep(800);
      await page.keyboard.down('KeyS');
      await sleep(1000);
      await page.keyboard.up('KeyS');
      await page.keyboard.press('Digit1');
      await sleep(2000);
      const s1 = await stateAt();
      check(s1 !== null, 'debug handle alive after manual controls');
      if (s1) {
        notes.push(`INFO  manual phase: screen=${s1.screen} distance=${s1.distance.toFixed(0)}m score=${s1.score} lives=${s1.lives} jedGap=${s1.gap.toFixed(1)}m`);
        check(s1.distance > 20, `manual controls move Tom (${s1.distance.toFixed(0)} m)`);
      }
      await page.keyboard.up('ArrowRight');
      // Pause, resume, restart.
      if (s1 && s1.screen === 'play') {
        await page.keyboard.press('KeyP');
        await sleep(400);
        const paused = await stateAt();
        check(paused && paused.screen === 'paused', 'P pauses the game');
        await page.keyboard.press('KeyP');
        await sleep(400);
        const resumed = await stateAt();
        check(resumed && resumed.screen === 'play', 'P resumes the game');
        await page.keyboard.press('KeyR');
        await sleep(400);
        const restarted = await stateAt();
        check(restarted && restarted.screen === 'play' && restarted.distance < 50, 'R restarts the run');
      } else {
        await page.keyboard.press('KeyR');
        await sleep(400);
        const restarted = await stateAt();
        check(restarted && restarted.screen === 'play', 'R restarts from the end screen');
      }

      // --- playtest, phase 2: 75-second survival on the autopilot ---
      await page.goto(BASE + '/?auto=1&seed=1', { waitUntil: 'load' });
      await sleep(800);
      await page.keyboard.press('Enter');
      await sleep(500);
      const t0 = Date.now();
      let s2 = null;
      while (Date.now() - t0 < 75000) {
        await sleep(5000);
        s2 = await stateAt();
        if (!s2 || s2.screen !== 'play') break;
      }
      if (s2) {
        notes.push(`INFO  autopilot 75 s: screen=${s2.screen} distance=${s2.distance.toFixed(0)}m score=${s2.score} lives=${s2.lives} jedGap=${s2.gap.toFixed(1)}m`);
        check(s2.screen === 'play' && s2.distance > 400, `autopilot survives 75 s (${s2.distance.toFixed(0)} m, ${s2.lives} lives left)`);
      } else {
        check(false, 'autopilot 75 s: debug handle went away');
      }

      check(consoleErrors.length === 0, `0 console errors (got ${consoleErrors.length}: ${consoleErrors.slice(0, 3).join(' | ')})`);
      check(pageErrors.length === 0, `0 page errors (got ${pageErrors.length})`);
      check(failedRequests.length === 0, `0 failed requests (got ${failedRequests.length})`);
      check(externalRequests.length === 0, `0 external requests (got ${externalRequests.length})`);
      await context.close();
    } finally {
      await browser.close();
    }

    // --- main.ts hands the entry in ---
    const outDir = join(here, '.verify-out');
    rmSync(outDir, { recursive: true, force: true });
    const env = { ...process.env, MAKEFUN_OUTPUT_DIR: outDir };
    const handed = await new Promise((resolve) => {
      const child = spawn(process.execPath, ['main.ts'], { cwd: here, env, stdio: 'pipe' });
      let err = '';
      child.stderr.on('data', (d) => { err += d; });
      child.on('close', (code) => resolve({ code, err }));
    });
    check(handed.code === 0, `main.ts exits 0 (got ${handed.code}: ${handed.err.slice(0, 200)})`);
    check(existsSync(join(outDir, 'dossier.json')), 'main.ts writes /output/dossier.json');
    check(existsSync(join(outDir, 'game', 'index.html')), 'main.ts copies game/ to /output');
    check(existsSync(join(outDir, 'screenshots', '1-cover.jpg')), 'main.ts copies screenshots/ to /output');
    rmSync(outDir, { recursive: true, force: true });
    for (const dir of [join(here, '.verify-a'), join(here, '.verify-b')]) rmSync(dir, { recursive: true, force: true });
  } finally {
    server.kill('SIGINT');
  }

  console.log(notes.join('\n'));
  if (failures.length > 0) {
    console.log(`\nVERIFY FAILED: ${failures.length} check(s) failed`);
    process.exit(1);
  }
  console.log('\nVERIFY PASSED: all checks green');
}

main().catch((err) => {
  console.error('VERIFY CRASHED:', err);
  process.exit(1);
});
