// Playwright verification for Gobble Run. Serves game/ on a local port,
// loads the game in Chromium at 1280x720, collects console errors and
// failed/external requests, playtests 75 seconds with keyboard input
// (including pause and restart), and takes the four screenshots twice to
// prove they are deterministic byte-identical.
// Usage: node verify.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/makefun/verify-tools/node_modules/playwright-core');
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = '/home/hatch/workspace/makefun/turkey-escape-game';
const PORT = 8131;
const errors = [];
const failedRequests = [];
const checks = [];
function check(name, ok, detail = '') {
  checks.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}
function sha(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 16);
}
function serve() {
  return new Promise((resolve, reject) => {
    const proc = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: ROOT, stdio: 'pipe' });
    let out = '';
    proc.stdout.on('data', (d) => { out += d; if (out.includes(`:${PORT}`)) resolve(proc); });
    proc.stderr.on('data', (d) => { out += d; });
    setTimeout(() => reject(new Error(`serve did not start: ${out}`)), 8000);
  });
}

const server = await serve();
console.log(`serving on :${PORT}`);
const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('requestfailed', (req) => failedRequests.push(`${req.url()} ${req.failure()?.errorText ?? ''}`));
  page.on('request', (req) => {
    if (!req.url().startsWith(`http://127.0.0.1:${PORT}`) && !req.url().startsWith('data:')) {
      failedRequests.push(`EXTERNAL REQUEST: ${req.url()}`);
    }
  });

  async function canvasDraws() {
    return page.evaluate(() => {
      const c = document.querySelector('#game');
      if (!c) return false;
      const ctx = c.getContext('2d');
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let nonBlank = 0;
      for (let i = 3; i < d.length; i += 401 * 4) if (d[i] > 0) nonBlank++;
      return nonBlank > 5;
    });
  }

  // --- title screen ------------------------------------------------------
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  check('title screen draws', await canvasDraws());

  // --- 75-second playtest: run, jump, dash, hide, pause, restart --------
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  await page.keyboard.down('ArrowRight');
  const started = Date.now();
  let jumps = 0;
  let pausedOk = false;
  while (Date.now() - started < 75000) {
    const elapsed = Date.now() - started;
    await page.keyboard.press('Space');
    jumps += 1;
    if (elapsed > 20000 && elapsed < 23000 && !pausedOk) {
      await page.keyboard.press('KeyP');
      await page.waitForTimeout(600);
      const pausedDraws = await canvasDraws();
      await page.keyboard.press('KeyP');
      await page.waitForTimeout(400);
      pausedOk = pausedDraws;
    }
    if (elapsed > 40000 && elapsed < 41000) await page.keyboard.press('KeyE');
    if (elapsed > 55000 && elapsed < 56000) await page.keyboard.press('KeyS');
    await page.waitForTimeout(900);
  }
  await page.keyboard.up('ArrowRight');
  check('75s playtest runs without errors', errors.length === 0, `jumps=${jumps} errors=${errors.length}`);
  check('pause shows a frame and resumes', pausedOk);
  check('game still draws after 75s', await canvasDraws());
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(800);
  check('restart (R) redraws', await canvasDraws());

  // --- screenshots, twice each for determinism ---------------------------
  const shots = [
    ['1-cover.jpg', '?shot=cover&seed=1'],
    ['2-cornfield.jpg', '?shot=field&seed=1'],
    ['3-forest.jpg', '?shot=forest&seed=1'],
    ['4-escaped.jpg', '?shot=escaped&seed=1'],
  ];
  mkdirSync(join(ROOT, 'screenshots'), { recursive: true });
  mkdirSync('/tmp/gobble-shots-2', { recursive: true });
  for (const [name, query] of shots) {
    const hashes = [];
    for (let run = 0; run < 2; run += 1) {
      await page.goto(`http://127.0.0.1:${PORT}/${query}`, { waitUntil: 'load' });
      await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 20000 });
      const dest = run === 0 ? join(ROOT, 'screenshots', name) : join('/tmp/gobble-shots-2', name);
      await page.screenshot({ path: dest, type: 'jpeg', quality: 82 });
      hashes.push(sha(dest));
    }
    const bytes = statSync(join(ROOT, 'screenshots', name)).size;
    check(`shot ${name} deterministic`, hashes[0] === hashes[1], `sha ${hashes[0]} vs ${hashes[1]}`);
    check(`shot ${name} under 256 KiB`, bytes <= 262144, `${(bytes / 1024).toFixed(1)} KiB`);
  }
} catch (err) {
  console.log('VERIFY ERROR', err.message);
  failed = true;
} finally {
  await browser.close();
  server.kill();
}
check('0 console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
check('0 failed/external requests', failedRequests.length === 0, failedRequests.slice(0, 3).join(' | '));
const bad = checks.filter((c) => !c.ok);
console.log(bad.length === 0 && !failed ? 'ALL CHECKS PASSED' : `FAILURES: ${bad.length}`);
process.exit(bad.length === 0 && !failed ? 0 : 1);
