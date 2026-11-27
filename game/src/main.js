// Gobble Run — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. The game moves between four
// screens: title, play, paused and game over (caught or escaped).
//
// ?seed=N fixes the escape pattern. ?shot=cover|field|forest|escaped (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_DISTANCE_KEY, BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CORN, EVENT_DASH, EVENT_DODGE, EVENT_ESCAPED, EVENT_GOLDEN, EVENT_HIDE, EVENT_HIT, EVENT_LEG, EVENT_OVER } from './world.js';
import { ACTION_CONFIRM, ACTION_DASH, ACTION_HIDE, ACTION_JUMP, ACTION_MUTE, ACTION_PAUSE, ACTION_SHOP1, ACTION_SHOP2, ACTION_SHOP3, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { eventLine, legIntro } from './dialogue.js';
import { stageShot } from './shots.js';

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
    // Storage can be off (private windows): the best then lasts this visit.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  // Only the escaped shot has run 1,800 m; the cover has run none.
  world.state.bestDistance = name === 'escaped' ? 1800 : 0;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, scene.dialogue);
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
  let bestDistance = readBest(BEST_DISTANCE_KEY);
  let accumulator = 0;
  let last = performance.now();
  let dialogue = legIntro(0);
  let dialogueCounter = 0;
  let muted = false;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    dialogue = legIntro(0);
    screen = SCREEN_PLAY;
    audio.unlock();
    announce(`Playing. ${LIVES} lives. Escape 1,800 metres from Farmer Jed.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    const finalScore = Math.floor(world.state.score);
    if (finalScore > best) {
      best = finalScore;
      saveBest(BEST_KEY, best);
    }
    const finalDistance = Math.floor(world.state.distance);
    if (finalDistance > bestDistance) {
      bestDistance = finalDistance;
      saveBest(BEST_DISTANCE_KEY, bestDistance);
    }
    world.state.bestDistance = bestDistance;
    if (world.state.escaped) {
      audio.escape();
      dialogue = eventLine('escaped', dialogueCounter);
      announce(`Escaped! Score ${finalScore}. Best ${best}.`);
    } else {
      audio.caught();
      dialogue = eventLine('caught', dialogueCounter);
      announce(`Caught. Score ${finalScore}. Best ${best}.`);
    }
  }

  function handleEvents(events) {
    if (events & EVENT_CORN) {
      audio.corn();
      dialogue = eventLine('corn', dialogueCounter);
      dialogueCounter += 1;
    }
    if (events & EVENT_GOLDEN) {
      audio.golden();
      dialogue = eventLine('golden', dialogueCounter);
      dialogueCounter += 1;
    }
    if (events & EVENT_DODGE) audio.corn();
    if (events & EVENT_DASH) {
      audio.dash();
      dialogue = eventLine('dash', dialogueCounter);
      dialogueCounter += 1;
    }
    if (events & EVENT_HIDE) {
      audio.hide();
      dialogue = eventLine('hide', dialogueCounter);
      dialogueCounter += 1;
    }
    if (events & EVENT_LEG) {
      audio.leg();
      dialogue = legIntro(world.state.leg);
      announce(`Leg ${world.state.leg + 1} of 4.`);
    }
    if (events & EVENT_HIT) {
      audio.hit();
      audio.shout();
      dialogue = eventLine('hit', dialogueCounter);
      dialogueCounter += 1;
      announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`);
    }
    if (events & EVENT_ESCAPED) dialogue = eventLine('escaped', dialogueCounter);
    if (events & EVENT_OVER) endGame();
  }

  function buyShop(index) {
    const item = world.state.economy.buy(index, world.state.lives, LIVES);
    if (!item) return;
    if (index === 0) world.state.lives = Math.min(LIVES, world.state.lives + 1);
    audio.golden();
    dialogue = `Tom bought ${item.name}! (${item.cost} corn)`;
    announce(`Bought ${item.name}.`);
  }

  // Actions are taken exactly once per frame, in frame(), and handed to
  // both handleActions (menus, pause, shop) and step (jump, dash): taking
  // them twice would eat the jump press before the world ever saw it.
  function handleActions(actions) {
    if (actions & ACTION_MUTE) {
      muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & (ACTION_CONFIRM | ACTION_JUMP)) startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen === SCREEN_PLAY) {
      if (actions & ACTION_SHOP1) buyShop(0);
      if (actions & ACTION_SHOP2) buyShop(1);
      if (actions & ACTION_SHOP3) buyShop(2);
    }
  }

  function step(actions) {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { dir: 0, jump: false, dash: false, hide: false, pointerX: null }, true);
      return;
    }
    const controls = {
      dir: input.direction(),
      jump: !!(actions & ACTION_JUMP),
      dash: !!(actions & ACTION_DASH),
      hide: input.hiding() || !!(actions & ACTION_HIDE),
      pointerX: input.pointerTarget(),
    };
    const events = world.step(STEP, controls, false);
    handleEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // One take per frame; the first sub-step gets the presses, later
    // sub-steps in the same frame get none, so a jump fires exactly once.
    const actions = input.takeActions();
    handleActions(actions);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      let firstStep = true;
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(firstStep ? actions : 0);
        firstStep = false;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    world.state.bestDistance = bestDistance;
    renderer.draw(world.state, screen, best, dialogue);
  }

  // Leaving the tab pauses a running game rather than letting Jed catch Tom unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });
  // R restarts the escape from anywhere.
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyR' && !event.repeat) {
      audio.unlock();
      startGame();
    }
  });

  announce('Gobble Run. Press Enter or click to run from Farmer Jed.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
