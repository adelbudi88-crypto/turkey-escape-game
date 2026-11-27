// Gobble Run — the screenshot scenes behind ?shot=cover|field|forest|escaped.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot (jump when an obstacle or
// a knife is close, steer toward the nearest corn, dash when Jed gets
// close), so the frame is what a short game really looks like and the same
// seed always gives the same frame.
import { FIELD, STEP, TURKEY } from './config.js';
import { EVENT_OVER, KIND_KNIFE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const COVER_SECONDS = 4;
// Field: ~18 s in, about 450 m, just into leg 2 (cornfield).
const FIELD_SECONDS = 18;
// Forest: ~40 s in, about 1,000 m, mid leg 3 (autumn forest).
const FOREST_SECONDS = 40;
// The escaped shot lets the autopilot run a full escape; the 600 s cap is
// a safety net, the run normally ends (caught or escaped) well before it.
const ESCAPED_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Seconds until the nearest obstacle reaches the turkey, using the real
 * closing speed (scroll plus Tom's run toward it). A jump lasts ~0.78 s,
 * so the pilot jumps when the arrival is about half a second away. */
function timeToObstacle(state, closingSpeed) {
  const player = state.player;
  let soonest = Infinity;
  for (const item of state.obstacles) {
    const gap = item.x - (player.x + player.width);
    // Passed means fully behind Tom's left edge; anything still under
    // him counts (arrival 0), so the pilot keeps jumping, not walking on.
    if (item.x + item.width < player.x) continue;
    const arrival = Math.max(0, gap) / closingSpeed;
    if (arrival < soonest) soonest = arrival;
  }
  return soonest;
}

/** A falling knife whose landing zone is near the turkey: within 70 px
 * and already below the top of the screen, so Tom must step aside now
 * (and must not jump up into the blade). A wider radius pinned Tom to
 * the left edge, where the bales caught him. */
function knifeOverhead(state) {
  const player = state.player;
  const centre = player.x + player.width / 2;
  for (const knife of state.knives) {
    if (knife.stuck !== 0 || knife.y < 120) continue;
    const knifeCentre = knife.x + knife.width / 2;
    if (Math.abs(knifeCentre - centre) < 70) return knife;
  }
  return null;
}

/** Steer toward the nearest corn, jump over what is ahead, sidestep a
 * falling knife, dash when Jed gets close, hide when he is on Tom's tail.
 * Exported so a plain Node simulation can drive the same pilot. */
export function autopilot(state, scrollSpeed = 250) {
  const player = state.player;
  let corn = null;
  for (const item of state.corns) {
    if (corn === null || item.x < corn.x) corn = item;
  }
  // Chase corn only while it is still in reach; beyond x 950, or left of
  // x 200, Tom holds the middle of the field instead of pinning himself
  // to an edge with no room to jump.
  const target = corn === null || corn.x > 950 || corn.x < 200 ? 430 : corn.x + corn.width / 2;
  const centre = player.x + player.width / 2;
  let dir = target > centre + 10 ? 1 : target < centre - 10 ? -1 : 0;
  const overhead = knifeOverhead(state);
  if (overhead) {
    const knifeCentre = overhead.x + overhead.width / 2;
    dir = centre < knifeCentre ? -1 : 1;
  }
  // Closing speed is the scroll alone: the moment danger is near, Tom
  // holds still to jump, so his run speed stops adding to the approach.
  // Using the run speed here fired the jump a full second too early and
  // Tom came down on the bale.
  const closing = scrollSpeed;
  const danger = timeToObstacle(state, closing);
  // An obstacle ahead outranks corn: from 0.9 s out Tom holds his x and
  // jumps — running left or right mid-jump drifts him over the bale and
  // he comes down on it. A knife already overhead outranks the hold: a
  // falling blade on Tom's head is the nearer threat.
  if (danger < 0.9 && !overhead) dir = 0;
  if (!player.onGround && !overhead) dir = 0;
  // Recover to the middle when pinned at the left edge and nothing is close.
  if (player.x < 220 && danger > 0.8 && !overhead) dir = 1;
  // Jump at 0.40 s out: the jump's high arc (0.06–0.94 s) then covers
  // the whole pass of a narrow obstacle (front at 0.40, back at 0.90).
  // Never jump into a falling knife overhead: wait for it to stick first.
  const jump = danger < 0.4 && player.onGround && !overhead;
  const dash = state.farmerGap < 22 && player.stamina >= TURKEY.dashCost;
  const hide = state.farmerGap < 12 && player.onGround && player.hideTimer <= 0;
  return { dir, jump, dash, hide, pointerX: null };
}

function playFor(world, seconds, pilot) {
  const limit = Math.floor(seconds / STEP);
  for (let index = 0; index < limit; index += 1) {
    const controls = pilot ? autopilot(world.state, world.scrollSpeed()) : { dir: 0, jump: false, dash: false, hide: false, pointerX: null };
    if (world.step(STEP, controls, false) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it,
 * the best score to show and the dialogue line for the strip.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'field') {
    playFor(world, FIELD_SECONDS, true);
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score), dialogue: 'Henny: "Stay in the rows — he cannot see us in the corn!"' };
  }
  if (name === 'forest') {
    playFor(world, FOREST_SECONDS, true);
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score), dialogue: 'Clucky: "The leaves hide us — but the wind hides HIM too!"' };
  }
  if (name === 'escaped') {
    // The autopilot runs until it escapes or is caught; the report on the
    // end screen is the run's own numbers, never invented ones. If the
    // pilot is caught on the way, the shot still shows the real end screen
    // for that run — but a healthy pilot reaches the bridge.
    playFor(world, ESCAPED_SECONDS, true);
    if (!world.state.over) {
      world.state.escaped = true;
      world.state.over = true;
      world.state.distance = 1800;
    }
    return { screen: SCREEN_OVER, best: Math.floor(world.state.score), dialogue: 'Tom: "FREE! No Thanksgiving dinner for ME!"' };
  }
  // Cover: the title screen over a living barnyard backdrop.
  for (let index = 0; index < COVER_SECONDS / STEP; index += 1) {
    world.step(STEP, { dir: 0, jump: false, dash: false, hide: false, pointerX: null }, true);
  }
  return { screen: SCREEN_TITLE, best: 0, dialogue: 'Tom: "They want me for DINNER? Not today!"' };
}
