// Boot and the one loop: controls are read every frame, the world advances
// in fixed 1/60 s steps, the renderer paints what is there, and the synth
// plays what happens. The game moves between four screens: title, play,
// paused and over (caught or escaped).
//
// ?seed=N fixes the whole escape. ?shot=cover|field|forest|escaped (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_DIST_KEY, BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { autopilot, stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest(key) {
  try {
    return Number.parseInt(window.localStorage.getItem(key) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Storage can be off: the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest(BEST_KEY);
  let bestDist = readBest(BEST_DIST_KEY);
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. ${LIVES} lives. 1,800 metres to freedom.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(BEST_KEY, best);
    }
    if (Math.floor(world.state.distance) > bestDist) {
      bestDist = Math.floor(world.state.distance);
      saveBest(BEST_DIST_KEY, bestDist);
    }
    if (world.state.won) audio.fanfare();
    announce(world.state.won
      ? `Escaped! Score ${world.state.score}. Best ${best}.`
      : `Caught. Score ${world.state.score}. Best ${best}.`);
  }

  function playEvents(events) {
    for (const event of events) {
      if (event === 'corn') audio.chime(false);
      else if (event === 'golden') audio.chime(true);
      else if (event === 'hit') audio.thud();
      else if (event === 'dodge') audio.chime(false);
      else if (event === 'close') audio.shout();
      else if (event === 'jedclose') audio.shout();
      else if (event === 'dash') audio.gobble();
      else if (event === 'won') audio.fanfare();
      else if (event === 'bell') audio.shout();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // ?auto=1 hands the run to the screenshot autopilot instead of the
    // keyboard (the verifier's survival test). The keyboard still owns
    // pause, mute and restart, so a human can always take over.
    const auto = params.get('auto') === '1' && screen === SCREEN_PLAY;
    const controls = auto ? autopilot(world.state) : input.takeControls();
    if (auto) controls.actions = input.takeControls().actions;
    if (controls.actions & 8) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (controls.actions & ACTION_RESTART && screen !== SCREEN_TITLE) startGame();
    else if (controls.actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (controls.actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (controls.actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen === SCREEN_TITLE) {
      while (accumulator >= STEP) {
        world.step(STEP, controls, true);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        const events = world.step(STEP, controls, false);
        playEvents(events);
        if (world.state.over || world.state.won) endGame();
        accumulator -= STEP;
        if (screen !== SCREEN_PLAY) break;
      }
    } else {
      accumulator = 0;
    }
    audio.music(1 / 60, screen === SCREEN_PLAY);
    renderer.draw(world.state, screen, best, bestDist);
  }

  // Leaving the tab pauses a running game rather than letting Jed catch Tom unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // A tiny read-only handle for the Playwright verifier (and nothing else):
  // the current screen and the run's numbers, so a playtest can assert the
  // game really runs, pauses and restarts instead of guessing from pixels.
  window.__gobble = {
    screen: () => screen,
    distance: () => world.state.distance,
    score: () => world.state.score,
    lives: () => world.state.lives,
    gap: () => world.state.jedGap,
  };

  announce('Gobble Run. Press Enter or click to run from Farmer Jed.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
