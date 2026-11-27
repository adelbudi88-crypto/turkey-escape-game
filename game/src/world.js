// The rules of the escape: Tom runs 1,800 m while Farmer Jed closes in,
// obstacles scroll in, knives fall, corn pays, and the dinner bell counts
// down. Everything random comes from the seeded RNG, so the same seed
// always plays the same escape.
import {
  CORN,
  DINNER_BELL_SECONDS,
  FIELD,
  JED,
  KNIFE,
  LEGS,
  LIVES,
  PLAYER,
  PX_PER_METRE,
  RUN,
  STEP,
  TOTAL_DISTANCE,
} from './config.js';
import { breakStreak, buyItem, closeCallBonus, collectCorn, createEconomy, dodgeKnife } from './economy.js';
import { legAt, legFor } from './route.js';
import { LEG_LINES, lineFor } from './dialogue.js';

/** Screen x of something sitting at world distance `at`, right now. */
export function screenXAt(state, at) {
  return PLAYER.x + (at - state.distance) * PX_PER_METRE;
}

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      time: 0,
      distance: 0,
      score: 0,
      lives: LIVES,
      leg: 0,
      speed: 0,
      tomY: 0,
      tomVy: 0,
      grounded: true,
      hidden: false,
      hiding: false,
      hideSaid: false,
      invuln: 0,
      runPhase: 0,
      jedGap: JED.startGap,
      jedEnraged: false,
      jedCloseWarned: false,
      stamina: RUN.staminaMax,
      dashT: 0,
      bell: DINNER_BELL_SECONDS,
      bellRang: false,
      obstacles: [],
      knives: [],
      corns: [],
      popups: [],
      leaves: [],
      dialogue: { speaker: 'Henny', text: 'Thanksgiving is coming — and Tom is NOT the dinner!', t: 5 },
      radio: ['Henny: Thanksgiving is coming — and Tom is NOT the dinner!'],
      closeCall: { text: '', t: 0 },
      banner: { text: '', sub: '', t: 0 },
      shake: 0,
      caughtFlash: 0,
      nextObstacleAt: 55,
      nextKnifeAt: 40,
      nextCornAt: 22,
      won: false,
      over: false,
      lineCounter: 0,
      economy: createEconomy(),
    };
  }

  function say(speaker, text, seconds) {
    state.dialogue = { speaker, text, t: seconds || 4 };
    state.radio.push(`${speaker}: ${text}`);
    if (state.radio.length > 3) state.radio.shift();
  }

  function sayEvent(event) {
    const line = lineFor(event, state.lineCounter);
    state.lineCounter += 1;
    if (line) say(line.speaker, line.text);
  }

  function popup(x, y, text, colour) {
    state.popups.push({ x, y, text, t: 1.2, colour: colour || '#ffd23f' });
  }

  function spawnLeaves(count) {
    state.leaves = [];
    for (let i = 0; i < count; i += 1) {
      state.leaves.push({
        x: random.range(0, FIELD.width),
        y: random.range(0, FIELD.height),
        vy: random.range(26, 70),
        sway: random.range(14, 42),
        phase: random.range(0, Math.PI * 2),
        size: random.range(7, 15),
        rot: random.range(0, Math.PI * 2),
      });
    }
  }

  function spawnObstacle(at) {
    const leg = legAt(at);
    const pool = leg >= 3
      ? ['oven', 'oven', 'knife-log', 'fence', 'hay', 'log']
      : leg === 2
        ? ['log', 'log', 'fence', 'scarecrow', 'hay', 'hay']
        : ['hay', 'fence', 'hay', 'scarecrow', 'log', 'fence'];
    const kind = random.pick(pool);
    state.obstacles.push({ kind, at, passed: false, id: state.obstacles.length + at });
    return kind;
  }

  function spawnCornArc(at) {
    const count = random.int(3, 5);
    const high = random.chance(0.45);
    for (let i = 0; i < count; i += 1) {
      state.corns.push({
        at: at + i * 1.6,
        height: high ? 120 + Math.sin((i / (count - 1)) * Math.PI) * 60 : 46,
        golden: random.chance(CORN.goldenChance),
        taken: false,
      });
    }
  }

  function spawnKnife() {
    const targetX = PLAYER.x + random.range(-90, 300);
    state.knives.push({
      targetX,
      y: -90,
      warn: KNIFE.warnSeconds,
      landed: false,
      landedT: 0,
      dodged: false,
    });
  }

  function hitTom(events) {
    if (state.invuln > 0 || state.hidden || state.over) return;
    state.lives -= 1;
    state.invuln = PLAYER.invulnerable;
    state.shake = 0.5;
    state.caughtFlash = 0.4;
    breakStreak(state.economy);
    sayEvent('hit');
    events.push('hit');
    if (state.lives <= 0) {
      state.over = true;
      events.push('caught');
      sayEvent('caught');
    }
  }

  function stepLeaves(dt) {
    const leg = legFor(state.distance);
    if (state.leaves.length !== leg.leaves) spawnLeaves(leg.leaves);
    for (const leaf of state.leaves) {
      leaf.y += leaf.vy * dt;
      leaf.x += Math.sin(state.time * 1.4 + leaf.phase) * leaf.sway * dt;
      leaf.rot += dt * 1.5;
      if (leaf.y > FIELD.height + 10) {
        leaf.y = -12;
        leaf.x = random.range(0, FIELD.width);
      }
      if (leaf.x < -12) leaf.x = FIELD.width + 10;
      if (leaf.x > FIELD.width + 12) leaf.x = -10;
    }
  }

  function step(dt, controls, attract) {
    const events = [];
    state.time += dt;
    if (state.invuln > 0) state.invuln -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.caughtFlash > 0) state.caughtFlash -= dt;
    if (state.closeCall.t > 0) state.closeCall.t -= dt;
    if (state.banner.t > 0) state.banner.t -= dt;
    if (state.dialogue.t > 0) state.dialogue.t -= dt;
    for (const pop of state.popups) pop.t -= dt;
    state.popups = state.popups.filter((pop) => pop.t > 0);
    stepLeaves(dt);

    if (attract) {
      state.runPhase += dt * 9;
      return events;
    }
    if (state.over || state.won) return events;

    // --- the dinner bell: when it rings, Jed runs angry ---
    state.bell -= dt;
    if (state.bell <= 0 && !state.bellRang) {
      state.bellRang = true;
      state.jedEnraged = true;
      state.banner = { text: 'THE DINNER BELL RINGS!', sub: 'Jed is furious — run faster!', t: 2.4 };
      sayEvent('bell');
      events.push('bell');
    }

    // --- speed, dash and hide ---
    const boots = state.economy.boots ? 1.15 : 1;
    let speed = RUN.baseMetresPerSecond * boots;
    if (controls.throttle > 0) speed *= 1 + 0.22 * controls.throttle;
    if (controls.throttle < 0) speed *= 1 + 0.3 * controls.throttle;
    if (state.dashT > 0) {
      state.dashT -= dt;
      speed *= 1.45;
    }
    if (controls.dash && state.stamina >= RUN.dashStaminaCost && state.dashT <= 0) {
      state.stamina -= RUN.dashStaminaCost;
      state.dashT = 0.7;
      state.jedGap = Math.min(60, state.jedGap + RUN.dashMetres);
      sayEvent('dash');
      events.push('dash');
      popup(PLAYER.x + 40, FIELD.groundY - 190, 'DASH!', '#7be382');
    }
    state.stamina = Math.min(RUN.staminaMax, state.stamina + RUN.staminaRegen * dt);
    if (state.economy.magnetSeconds > 0) state.economy.magnetSeconds -= dt;

    // Hiding only works tucked into a haystack.
    const nearHay = state.obstacles.some(
      (ob) => ob.kind === 'hay' && Math.abs(screenXAt(state, ob.at) - PLAYER.x) < 130,
    );
    state.hidden = Boolean(controls.hide && nearHay && state.grounded);
    state.hiding = Boolean(controls.hide && state.grounded);
    if (state.hidden) {
      speed = 0;
      state.jedGap = Math.min(60, state.jedGap + RUN.hideGapGain * dt);
      if (!state.hideSaid) {
        state.hideSaid = true;
        sayEvent('hide');
        events.push('hide');
      }
    } else {
      state.hideSaid = false;
    }

    state.speed = speed;
    state.distance += speed * dt;
    state.runPhase += dt * (4 + speed * 1.4);

    // --- Jed closes in; running faster than base pulls away ---
    const gain = JED.gain + (state.jedEnraged ? JED.enragedGain : 0);
    state.jedGap -= gain * dt;
    state.jedGap += (speed - RUN.baseMetresPerSecond) * 0.42 * dt;
    state.jedGap = Math.max(-1, Math.min(60, state.jedGap));
    if (state.jedGap < JED.closeGap && !state.jedCloseWarned) {
      state.jedCloseWarned = true;
      state.closeCall = { text: 'JED IS RIGHT BEHIND YOU!', t: 2 };
      sayEvent('jedClose');
      events.push('jedclose');
    }
    if (state.jedGap > 25) state.jedCloseWarned = false;
    if (state.jedGap <= JED.caughtGap) {
      state.lives -= 1;
      state.jedGap = 35;
      state.invuln = PLAYER.invulnerable;
      state.shake = 0.6;
      state.caughtFlash = 0.4;
      breakStreak(state.economy);
      sayEvent('hit');
      events.push('hit');
      if (state.lives <= 0) {
        state.over = true;
        events.push('caught');
        sayEvent('caught');
      }
    }

    // --- legs: a new leg means a banner, a line and a Jed surge ---
    const leg = legAt(state.distance);
    if (leg !== state.leg) {
      state.leg = leg;
      state.jedGap = Math.max(8, state.jedGap - 6);
      const legLine = LEG_LINES[leg];
      state.banner = { text: `LEG ${leg + 1}/4 — ${LEGS[leg].name.toUpperCase()}`, sub: legLine.text, t: 2.6 };
      say(legLine.speaker, legLine.text, 4);
      events.push('leg');
    }

    // --- spawning ahead of Tom ---
    while (state.distance + 62 > state.nextObstacleAt) {
      spawnObstacle(state.nextObstacleAt);
      state.nextObstacleAt += random.range(38, 68);
    }
    while (state.distance + 62 > state.nextCornAt) {
      spawnCornArc(state.nextCornAt);
      state.nextCornAt += random.range(24, 40);
    }
    while (state.distance + 62 > state.nextKnifeAt) {
      spawnKnife();
      state.nextKnifeAt += random.range(KNIFE.spawnEveryMetres * 0.7, KNIFE.spawnEveryMetres * 1.3);
    }

    // --- jumping and gravity ---
    if (controls.jump && state.grounded && !state.hidden) {
      state.tomVy = PLAYER.jumpVelocity;
      state.grounded = false;
    }
    if (!state.grounded) {
      state.tomY += state.tomVy * dt;
      state.tomVy -= PLAYER.gravity * dt;
      if (state.tomY <= 0) {
        state.tomY = 0;
        state.tomVy = 0;
        state.grounded = true;
      }
    }

    // --- shop, bought with corn mid-run ---
    if (controls.shop >= 0) {
      const message = buyItem(state.economy, state, controls.shop);
      if (message) {
        say('Henny', message, 3.5);
        events.push('buy');
      }
    }

    // --- obstacles: hit them on the ground, jump them in the air ---
    // Tom's hitbox is his body core, not his tail or beak: the drawing is
    // wider than the bird that can be hit, which is what makes jumps fair.
    const tomLeft = PLAYER.x + 4;
    const tomRight = PLAYER.x + PLAYER.width - 44;
    const tomFeet = FIELD.groundY - state.tomY;
    for (const ob of state.obstacles) {
      const x = screenXAt(state, ob.at);
      const width = ob.kind === 'hay' ? 120 : ob.kind === 'oven' ? 110 : 84;
      if (x + width < -40 || x > FIELD.width + 40) continue;
      // How high Tom must be to clear it: fences and ovens are tall, hay
      // and logs are low. A jump clears the tall ones for about half a
      // second mid-flight, which is the fair window for a human player.
      const top = ob.kind === 'oven'
        ? FIELD.groundY - 104
        : ob.kind === 'fence' || ob.kind === 'scarecrow'
          ? FIELD.groundY - 100
          : FIELD.groundY - 80;
      const overlaps = x < tomRight && x + width > tomLeft && tomFeet > top + 12;
      if (overlaps && !ob.passed && !state.hidden) {
        ob.passed = true;
        hitTom(events);
      }
      if (x + width < tomLeft && !ob.passed) {
        ob.passed = true;
        state.score += 5;
      }
    }
    state.obstacles = state.obstacles.filter((ob) => screenXAt(state, ob.at) > -220);

    // --- corn: walk into it, or let the magnet fetch it ---
    const tomCentreX = PLAYER.x + PLAYER.width / 2;
    const tomCentreY = FIELD.groundY - state.tomY - 66;
    for (const corn of state.corns) {
      if (corn.taken) continue;
      let x = screenXAt(state, corn.at);
      let y = FIELD.groundY - corn.height;
      if (state.economy.magnetSeconds > 0) {
        const dx = tomCentreX - x;
        const dy = tomCentreY - y;
        const dist = Math.hypot(dx, dy);
        if (dist < 260) {
          x += (dx / dist) * 420 * dt;
          y += (dy / dist) * 420 * dt;
          corn.at = state.distance + (x - PLAYER.x) / PX_PER_METRE;
          corn.height = FIELD.groundY - y;
        }
      }
      const near = Math.abs(x - tomCentreX) < 62 && Math.abs(y - tomCentreY) < 78;
      if (near) {
        corn.taken = true;
        const points = collectCorn(state.economy, corn.golden);
        state.score += points;
        popup(x, y - 30, `+${points}`, corn.golden ? '#ffd23f' : '#fff8e6');
        sayEvent(corn.golden ? 'golden' : 'corn');
        events.push(corn.golden ? 'golden' : 'corn');
      }
    }
    state.corns = state.corns.filter((corn) => !corn.taken && screenXAt(state, corn.at) > -80);

    // --- knives: a red marker warns where one will land ---
    for (const knife of state.knives) {
      if (knife.landed) {
        knife.landedT += dt;
        continue;
      }
      if (knife.warn > 0) {
        knife.warn -= dt;
        knife.y = -90;
      } else {
        knife.y += KNIFE.fallSpeed * dt;
      }
      if (knife.y >= FIELD.groundY - 8) {
        knife.y = FIELD.groundY - 8;
        knife.landed = true;
        const gap = Math.abs(knife.targetX - tomCentreX);
        if (gap < 62 && state.grounded && !state.hidden) {
          hitTom(events);
        } else if (gap < 62 + KNIFE.closeCallPx) {
          const bonus = closeCallBonus(state.economy);
          state.score += bonus;
          state.closeCall = { text: 'CLOSE CALL! +25', t: 1.8 };
          state.shake = Math.max(state.shake, 0.25);
          sayEvent('closeCall');
          events.push('close');
          popup(tomCentreX, tomCentreY - 90, 'CLOSE CALL +25', '#ff6a4d');
        } else {
          const points = dodgeKnife(state.economy);
          state.score += points;
          sayEvent('dodge');
          events.push('dodge');
          popup(knife.targetX, FIELD.groundY - 120, `DODGED +${points}`, '#7be382');
        }
      }
    }
    state.knives = state.knives.filter((knife) => !knife.landed || knife.landedT < 0.8);

    // --- the bridge: 1,800 m and Tom is free ---
    if (state.distance >= TOTAL_DISTANCE) {
      state.distance = TOTAL_DISTANCE;
      state.won = true;
      state.score += 500;
      events.push('won');
      sayEvent('escaped');
    }

    return events;
  }

  function reset() {
    const keep = state;
    const fresh = freshState();
    for (const key of Object.keys(fresh)) keep[key] = fresh[key];
    spawnLeaves(LEGS[0].leaves);
    say('Henny', 'Thanksgiving is coming — and Tom is NOT the dinner!', 5);
  }

  spawnLeaves(LEGS[0].leaves);

  return {
    state,
    step,
    reset,
    screenXAt: (at) => screenXAt(state, at),
    say,
    sayEvent,
  };
}
