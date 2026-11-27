// The four deterministic screenshot scenes behind ?shot=cover|field|forest|
// escaped. Each one plays the real rules forward from a fresh world with a
// simple autopilot (jump the obstacle ahead, dodge the knife marker, chase
// the nearest corn), so the frame is what a real game looks like — and the
// same seed always gives the same frame. The field shot is staged as a
// close call on purpose: Jed 12 m behind, the banner up, a knife marker
// on the ground — the most dramatic honest moment of the run.
import { FIELD, PLAYER, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { legAt } from './route.js';
import { screenXAt } from './world.js';

const COVER_SECONDS = 4;
const FIELD_METRES = 512;
const FOREST_METRES = 1040;
const MAX_STEPS = 60 * 240;
const SAMPLE = 1 / 30;

/**
 * The autopilot. Tom's screen x never moves — the world scrolls past him —
 * so a knife cannot be sidestepped, only jumped: being airborne when it
 * lands is the dodge. A jump is a commitment of ~1.1 s, and a knife-jump
 * mistimed by a hair lands Tom on the next fence, so this pilot does not
 * jump on a timer: it simulates the jump. Every step, while Tom is on the
 * ground, it works out the earliest threat (an obstacle's overlap window
 * or a knife's landing) and asks "if I jump right now, does the whole
 * jump stay clear of everything in the next 1.2 s?" It jumps when a
 * threat is close and the simulated jump clears it, and waits when
 * jumping now would land Tom on the far edge of an obstacle.
 */
const TOM_LEFT = PLAYER.x + 4;
const TOM_RIGHT = PLAYER.x + PLAYER.width - 44;
const TOM_CENTRE = PLAYER.x + PLAYER.width / 2;

function obstacleNeed(kind) {
  if (kind === 'oven') return 92;
  if (kind === 'fence' || kind === 'scarecrow') return 88;
  return 68;
}

function obstacleWidth(kind) {
  if (kind === 'hay') return 120;
  if (kind === 'oven') return 110;
  return 84;
}

/**
 * Would a jump taken right now keep Tom clear for its whole flight?
 * The simulation uses the flight scroll speed (full tilt, never slower):
 * the pilot never eases off mid-jump, so the obstacle approaches at the
 * same rate in the simulation as in the real flight. Simulating with a
 * slower scroll once let a jump pass that landed Tom on a hay bale's far
 * edge — the obstacle arrived later, in time, than the simulation said.
 */
function jumpClears(state) {
  const scroll = Math.max(state.speed, 11) * 26;
  for (let t = 0; t <= 1.2; t += 1 / 60) {
    const y = Math.max(0, PLAYER.jumpVelocity * t - 0.5 * PLAYER.gravity * t * t);
    for (const ob of state.obstacles) {
      const x = screenXAt(state, ob.at) - scroll * t;
      const width = obstacleWidth(ob.kind);
      if (x < TOM_RIGHT && x + width > TOM_LEFT && y <= obstacleNeed(ob.kind)) return false;
    }
    for (const knife of state.knives) {
      if (knife.landed) continue;
      const landIn = knife.warn > 0
        ? knife.warn + (322 - -90) / 430
        : (322 - knife.y) / 430;
      if (Math.abs(landIn - t) < 1 / 60 && Math.abs(knife.targetX - TOM_CENTRE) < 62 && y <= 0) return false;
    }
  }
  return true;
}

/** Seconds until the nearest threat reaches Tom (0 when it is on him). */
function nextThreatIn(state) {
  const scroll = Math.max(1, state.speed * 26);
  let soonest = Infinity;
  for (const ob of state.obstacles) {
    const x = screenXAt(state, ob.at);
    const width = obstacleWidth(ob.kind);
    if (x + width < TOM_LEFT) continue;
    const enterIn = Math.max(0, (x - TOM_RIGHT) / scroll);
    if (enterIn < soonest) soonest = enterIn;
  }
  for (const knife of state.knives) {
    if (knife.landed) continue;
    if (Math.abs(knife.targetX - TOM_CENTRE) >= 62) continue;
    const landIn = knife.warn > 0
      ? knife.warn + (322 - -90) / 430
      : (322 - knife.y) / 430;
    if (landIn < soonest) soonest = landIn;
  }
  return soonest;
}

/** The pilot, exported so tests and the verifier can drive it directly. */
export function autopilot(state) {
  const jump = { throttle: 1, jump: true, hide: false, dash: false, shop: -1, actions: 0, pointerX: null };
  // Mid-jump, Tom holds full tilt: easing off stretches every obstacle's
  // overlap window past the jump's clearance, which is how jumps that
  // "should" clear still landed Tom on the far edge.
  if (!state.grounded) {
    return { throttle: 1, jump: false, hide: false, dash: false, shop: -1, actions: 0, pointerX: null };
  }
  if (state.grounded) {
    const threatIn = nextThreatIn(state);
    if (threatIn <= 0.45) {
      if (jumpClears(state) || threatIn <= 0.05) return jump;
    }
  }
  // Jed right behind Tom: dash away while there is stamina for it.
  if (state.jedGap < 12 && state.stamina > 40) {
    return { throttle: 1, jump: false, hide: false, dash: true, shop: -1, actions: 0, pointerX: null };
  }
  // Otherwise run at full tilt and chase the nearest corn by speed.
  let corn = null;
  for (const item of state.corns) {
    if (item.taken) continue;
    if (!corn || item.at < corn.at) corn = item;
  }
  if (corn) {
    const cx = screenXAt(state, corn.at);
    return { throttle: cx > TOM_CENTRE + 30 ? 1 : cx < TOM_CENTRE - 30 ? -1 : 0, jump: false, hide: false, dash: false, shop: -1, actions: 0, pointerX: null };
  }
  return { throttle: 1, jump: false, hide: false, dash: false, shop: -1, actions: 0, pointerX: null };
}

function runTo(world, targetMetres) {
  let steps = 0;
  while (world.state.distance < targetMetres && steps < MAX_STEPS) {
    world.step(STEP, autopilot(world.state), false);
    steps += 1;
    if (world.state.over) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it
 * and the best score to show. Unknown names stage the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'field') {
    runTo(world, FIELD_METRES);
    // Stage the drama: Jed breathing down Tom's neck, banner up.
    world.state.jedGap = 12;
    world.state.closeCall = { text: 'JED IS RIGHT BEHIND YOU!', t: 9 };
    world.state.dialogue = { speaker: 'Henny', text: 'Jed is RIGHT behind you — DASH or HIDE!', t: 9 };
    world.state.radio = [
      'Henny: Jed is RIGHT behind you — DASH or HIDE!',
      'Tom: Too close! My heart is doing the gobble-gobble!',
      'Jed: So CLOSE! Come back here, dinner!',
    ];
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'forest') {
    runTo(world, FOREST_METRES);
    world.state.dialogue = { speaker: 'Clucky', text: 'Leaves everywhere — perfect cover!', t: 9 };
    world.state.banner = { text: 'LEG 3/4 — AUTUMN FOREST', sub: 'Leaves everywhere — perfect cover!', t: 9 };
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'escaped') {
    // A real completed run: the autopilot must genuinely reach the bridge.
    // If it is caught on the way, the shot is the caught screen instead —
    // never a faked win.
    runTo(world, 1800);
    if (world.state.won) {
      world.state.dialogue = { speaker: 'Tom', text: 'FREEDOM! 1,800 metres — I am NOT dinner!', t: 9 };
      return { screen: SCREEN_OVER, best: world.state.score };
    }
    world.state.dialogue = { speaker: 'Tom', text: 'Not today, farmer… not today…', t: 9 };
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // Cover: the title screen, a few seconds in so the scene is alive.
  for (let index = 0; index < COVER_SECONDS / STEP; index += 1) world.step(STEP, autopilot(world.state), true);
  return { screen: SCREEN_TITLE, best: 0 };
}
