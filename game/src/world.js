// Gobble Run — the game's rules and state, with no drawing and no browser
// in it: Tom the turkey, Farmer Jed chasing behind, hay bales, fences,
// scarecrows, logs, ovens and falling carving knives, corn to collect,
// four legs from barnyard to freedom. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react (sound,
// dialogue, screens) without the world knowing about screens or sound.
import { CORN, ESCAPE_BONUS, FIELD, GOALS, KNIFE, LEGS, LIVES, OBSTACLE, RUN, STEP, TURKEY } from './config.js';
import { createEconomy } from './economy.js';
import { legIndexFor } from './route.js';
import { rangeRandom } from './random.js';

export const KIND_BALE = 0;
export const KIND_FENCE = 1;
export const KIND_SCARE = 2;
export const KIND_LOG = 3;
export const KIND_OVEN = 4;
export const KIND_KNIFE = 5;
export const KIND_CORN = 6;
export const KIND_GOLDEN = 7;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_GOLDEN = 4;
export const EVENT_OVER = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_LEG = 32;
export const EVENT_DODGE = 64;
export const EVENT_DASH = 128;
export const EVENT_HIDE = 256;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/** Forgiving player collision: Tom's hitbox is inset a few pixels, so a
 * jump that clears a bale by a feather does not count as a hit. */
function overlapsPlayer(item, player) {
  const inset = 8;
  return item.x < player.x + player.width - inset
    && item.x + item.width > player.x + inset
    && item.y < player.y + player.height - 4
    && item.y + item.height > player.y + 6;
}

function obstacleForLeg(leg, random) {
  if (leg === 0) return random() < 0.6 ? KIND_BALE : KIND_FENCE;
  if (leg === 1) return random() < 0.5 ? KIND_SCARE : KIND_BALE;
  if (leg === 2) return random() < 0.5 ? KIND_LOG : KIND_FENCE;
  return random() < 0.5 ? KIND_OVEN : KIND_KNIFE;
}

export function createWorld(random) {
  const economy = createEconomy();
  const player = {
    x: TURKEY.runX,
    y: FIELD.groundY - TURKEY.height,
    width: TURKEY.width,
    height: TURKEY.height,
    vy: 0,
    onGround: true,
    hidden: false,
    hideTimer: 0,
    invulnerable: 0,
    stamina: 100,
    dashTimer: 0,
  };
  const state = {
    player,
    obstacles: [],
    corns: [],
    knives: [],
    leaves: [],
    distance: 0,
    score: 0,
    lives: LIVES,
    leg: 0,
    farmerGap: RUN.farmerStartGap,
    elapsed: 0,
    spawnTimer: 1.0,
    cornTimer: 0.6,
    knifeTimer: 2.4,
    leafTimer: 0,
    cornCollected: 0,
    knivesDodged: 0,
    dashes: 0,
    hides: 0,
    over: false,
    escaped: false,
    economy,
    goalsDone: {},
  };

  function reset() {
    player.x = TURKEY.runX;
    player.y = FIELD.groundY - TURKEY.height;
    player.vy = 0;
    player.onGround = true;
    player.hidden = false;
    player.hideTimer = 0;
    player.invulnerable = 0;
    player.stamina = 100;
    player.dashTimer = 0;
    state.obstacles.length = 0;
    state.corns.length = 0;
    state.knives.length = 0;
    state.leaves.length = 0;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.leg = 0;
    state.farmerGap = RUN.farmerStartGap;
    state.elapsed = 0;
    state.spawnTimer = 1.0;
    state.cornTimer = 0.6;
    state.knifeTimer = 2.4;
    state.leafTimer = 0;
    state.cornCollected = 0;
    state.knivesDodged = 0;
    state.dashes = 0;
    state.hides = 0;
    state.over = false;
    state.escaped = false;
    state.goalsDone = {};
    const fresh = createEconomy();
    state.economy = fresh;
  }

  function scrollSpeed() {
    return RUN.baseScroll + RUN.scrollPerLeg * state.leg + (state.economy.state.speedBonus * 900);
  }

  /** A falling carving knife, aimed ahead of Tom. Only the knife timer
   * calls this; the ground-obstacle timer never spawns one, so two
   * obstacles can never land on the same spot and form a wall. */
  function spawnKnife() {
    // Aimed well ahead of Tom (180–520 px), never dropped on his head:
    // the player must see it coming and step aside.
    state.knives.push({
      kind: KIND_KNIFE, x: player.x + rangeRandom(random, 180, 520), y: -KNIFE.height,
      width: KNIFE.width, height: KNIFE.height,
      speed: KNIFE.fallSpeed + state.leg * 40, stuck: 0, passed: false,
    });
  }

  function spawnObstacle() {
    // Never spawn into the last obstacle's space: keep one jump's width
    // of clear ground between obstacles.
    for (const item of state.obstacles) {
      if (item.x > FIELD.width - 220) return;
    }
    let kind = obstacleForLeg(state.leg, random);
    if (kind === KIND_KNIFE) kind = KIND_OVEN;
    // Narrow obstacles: a bale takes 0.50 s to pass under a jumping Tom,
    // inside the jump's 0.88 s high arc. Wide ones landed him on top.
    const widths = [52, 44, 48, 64, 80, 26];
    const heights = [56, 64, 78, 44, 70, 64];
    const width = widths[kind];
    const height = heights[kind];
    state.obstacles.push({
      kind, x: FIELD.width + 40, y: FIELD.groundY - height,
      width, height, passed: false,
    });
  }

  function spawnCornRow() {
    const golden = random() < 0.14;
    const count = 3 + Math.floor(random() * 3);
    const baseY = FIELD.groundY - rangeRandom(random, 70, 190);
    for (let i = 0; i < count; i += 1) {
      state.corns.push({
        kind: golden && i === 1 ? KIND_GOLDEN : KIND_CORN,
        x: FIELD.width + 40 + i * 44, y: baseY - Math.abs(i - count / 2) * 8,
        width: 30, height: 30, taken: false,
      });
    }
  }

  function spawnLeaf() {
    state.leaves.push({
      x: rangeRandom(random, 0, FIELD.width), y: -12,
      size: rangeRandom(random, 6, 14), drift: rangeRandom(random, -30, 30),
      fall: rangeRandom(random, 40, 110), hue: Math.floor(random() * 3),
      phase: random() * 6.28,
    });
  }

  function hurt(events) {
    if (player.invulnerable > 0 || player.hidden) return events;
    state.lives -= 1;
    player.invulnerable = 2;
    state.farmerGap = 42;
    // The live economy lives on state (reset() swaps it), so break the
    // combo through state, never through the first economy object.
    state.economy.breakCombo();
    if (state.lives <= 0) {
      state.over = true;
      state.escaped = false;
      return events | EVENT_HIT | EVENT_OVER;
    }
    return events | EVENT_HIT;
  }

  function checkGoals() {
    const done = state.goalsDone;
    if (state.cornCollected >= GOALS[0].target) done.corn20 = true;
    if (state.knivesDodged >= GOALS[1].target) done.dodge8 = true;
    if (state.distance >= GOALS[2].target) done.reach900 = true;
    if (state.escaped) done.escape = true;
  }

  /**
   * One fixed step. controls: { dir (-1/0/1), jump, dash, hide, pointerX }.
   * With `harmless` set (the title screen's backdrop) the world scrolls
   * but nothing can hurt Tom and nothing scores.
   */
  function step(dt, controls, harmless) {
    let events = 0;
    state.elapsed += dt;
    const economyState = state.economy.state;
    economy.tick(dt);
    const scroll = scrollSpeed();

    // --- Tom: run, jump, dash, hide -------------------------------------
    const targetX = controls.pointerX !== null && controls.pointerX !== undefined
      ? Math.min(TURKEY.maxX, Math.max(TURKEY.minX, controls.pointerX - TURKEY.width / 2))
      : null;
    if (targetX !== null) {
      const dx = targetX - player.x;
      player.x += Math.max(-TURKEY.speed * dt, Math.min(TURKEY.speed * dt, dx));
    } else {
      player.x = Math.min(TURKEY.maxX, Math.max(TURKEY.minX, player.x + controls.dir * TURKEY.speed * dt));
    }
    if (controls.jump && player.onGround) {
      player.vy = -TURKEY.jumpVelocity;
      player.onGround = false;
    }
    if (!player.onGround) {
      player.vy += TURKEY.gravity * dt;
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY - player.height) {
        player.y = FIELD.groundY - player.height;
        player.vy = 0;
        player.onGround = true;
      }
    }
    if (player.stamina < 100) player.stamina = Math.min(100, player.stamina + 14 * dt);
    if (controls.dash && player.stamina >= TURKEY.dashCost && player.dashTimer <= 0) {
      player.stamina -= TURKEY.dashCost;
      player.dashTimer = 0.45;
      state.dashes += 1;
      state.farmerGap = Math.min(90, state.farmerGap + 9);
      events |= EVENT_DASH;
    }
    if (player.dashTimer > 0) player.dashTimer -= dt;
    if (controls.hide && player.onGround && player.hideTimer <= 0 && !player.hidden) {
      player.hidden = true;
      player.hideTimer = TURKEY.hideSeconds;
      state.hides += 1;
      state.farmerGap = Math.min(90, state.farmerGap + 18);
      events |= EVENT_HIDE;
    }
    if (player.hideTimer > 0) {
      player.hideTimer -= dt;
      if (player.hideTimer <= 0) player.hidden = false;
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    // --- distance, score, farmer ----------------------------------------
    if (!harmless) {
      const dashBoost = player.dashTimer > 0 ? TURKEY.dashBoost : 0;
      const metres = ((scroll + dashBoost) * dt) / RUN.distancePerMetre;
      state.distance += metres;
      state.score += metres * 1;
      state.farmerGap = Math.max(0, state.farmerGap - RUN.farmerCloseRate * dt * 0.6);
      const leg = legIndexFor(state.distance);
      if (leg !== state.leg) {
        state.leg = leg;
        events |= EVENT_LEG;
      }
      if (state.distance >= RUN.totalMetres) {
        state.distance = RUN.totalMetres;
        state.escaped = true;
        state.over = true;
        state.goalsDone.escape = true;
        // Escaping pays a flat bonus on top of the run's score.
        state.score += ESCAPE_BONUS;
        return events | EVENT_ESCAPED | EVENT_OVER;
      }
      if (state.farmerGap <= RUN.farmerCatchGap) {
        events = hurt(events);
        if (state.over) return events;
      }
    }

    // --- spawning --------------------------------------------------------
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      state.spawnTimer = Math.max(
        OBSTACLE.minGap,
        OBSTACLE.spawnInterval * (1 - state.leg * 0.09) + random() * 0.5,
      );
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCornRow();
      state.cornTimer = 1.6 + random() * 1.2;
    }
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0) {
      spawnKnife();
      state.knifeTimer = 3.5 + random() * 1.5;
    }
    // Leaves drift in leg 3 (forest) and a few everywhere for autumn feel.
    state.leafTimer -= dt;
    if (state.leafTimer <= 0) {
      spawnLeaf();
      state.leafTimer = state.leg === 2 ? 0.12 : 0.55;
    }

    // --- obstacles move and collide --------------------------------------
    const move = (scroll + (player.dashTimer > 0 ? TURKEY.dashBoost : 0)) * dt;
    for (let i = state.obstacles.length - 1; i >= 0; i -= 1) {
      const item = state.obstacles[i];
      item.x -= move;
      if (item.x + item.width < 0) {
        state.obstacles.splice(i, 1);
        continue;
      }
      if (!item.passed && item.x + item.width < player.x) {
        item.passed = true;
        if (!harmless) state.score += 5;
      }
      if (!harmless && !player.hidden && overlapsPlayer(item, player)) {
        state.obstacles.splice(i, 1);
        events = hurt(events);
        if (state.over) return events;
      }
    }
    for (let i = state.knives.length - 1; i >= 0; i -= 1) {
      const knife = state.knives[i];
      if (knife.stuck > 0) {
        knife.stuck -= dt;
        if (knife.stuck <= 0) state.knives.splice(i, 1);
        continue;
      }
      knife.y += knife.speed * dt;
      knife.x -= move * 0.25;
      if (knife.y >= FIELD.groundY - knife.height) {
        knife.y = FIELD.groundY - knife.height;
        // The blade stuck in the ground without touching Tom: that IS
        // the dodge. Count it here, not when it drifts past, because a
        // stuck knife is removed before it ever passes Tom's x. Mark it
        // passed so the drift-past check below cannot count it twice.
        if (knife.stuck === 0 && !harmless) {
          state.knivesDodged += 1;
          state.score += KNIFE.dodgePoints;
          events |= EVENT_DODGE;
          knife.passed = true;
        }
        knife.stuck = 1.1;
      }
      if (!knife.passed && knife.x + knife.width < player.x) {
        knife.passed = true;
        if (!harmless) {
          state.knivesDodged += 1;
          state.score += KNIFE.dodgePoints;
          events |= EVENT_DODGE;
        }
      }
      if (!harmless && !player.hidden && knife.stuck === 0 && overlapsPlayer(knife, player)) {
        state.knives.splice(i, 1);
        events = hurt(events);
        if (state.over) return events;
      }
    }
    // --- corn: magnet, collect -------------------------------------------
    for (let i = state.corns.length - 1; i >= 0; i -= 1) {
      const corn = state.corns[i];
      corn.x -= move;
      if (economyState.magnetSeconds > 0) {
        const cx = corn.x + corn.width / 2;
        const cy = corn.y + corn.height / 2;
        const px = player.x + player.width / 2;
        const py = player.y + player.height / 2;
        const dx = px - cx;
        const dy = py - cy;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < 260) {
          corn.x += (dx / dist) * 320 * dt;
          corn.y += (dy / dist) * 320 * dt;
        }
      }
      if (corn.x + corn.width < 0) {
        state.corns.splice(i, 1);
        continue;
      }
      if (!harmless && overlaps(corn, player)) {
        const golden = corn.kind === KIND_GOLDEN;
        const points = state.economy.collect(golden);
        state.score += points;
        state.cornCollected += 1;
        state.corns.splice(i, 1);
        events |= golden ? EVENT_GOLDEN : EVENT_CORN;
      }
    }
    // --- leaves drift ------------------------------------------------------
    for (let i = state.leaves.length - 1; i >= 0; i -= 1) {
      const leaf = state.leaves[i];
      leaf.y += leaf.fall * dt;
      leaf.x += (leaf.drift + Math.sin(state.elapsed * 2 + leaf.phase) * 24) * dt;
      if (leaf.y > FIELD.height + 16) state.leaves.splice(i, 1);
    }
    checkGoals();
    return events;
  }

  reset();
  return { state, reset, step, scrollSpeed };
}

export { LEGS, STEP };
