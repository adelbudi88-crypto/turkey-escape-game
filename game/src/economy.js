// The corn economy: corn is score AND money at once. Picking corn up pays
// points, builds a combo and a streak, and the same corn buys refits in the
// shop — so every grab is a choice between points now and safety later.
import { CORN, FEATHER_MAX, SHOP } from './config.js';

/** A fresh wallet: no corn, no combo, no streak, nothing bought. */
export function createEconomy() {
  return {
    corn: 0,
    cornCollected: 0,
    combo: 0,
    streak: 0,
    knivesDodged: 0,
    closeCalls: 0,
    shield: false,
    boots: false,
    magnetSeconds: 0,
  };
}

/**
 * Bank one corn pickup. Returns the points it paid, after the streak rule:
 * every CORN.streakDouble-th unbroken pickup pays double, and a golden cob
 * pays the golden price instead of the plain one.
 */
export function collectCorn(economy, golden) {
  economy.corn += 1;
  economy.cornCollected += 1;
  economy.combo += 1;
  economy.streak += 1;
  let points = golden ? CORN.goldenPoints : CORN.points;
  if (economy.streak % CORN.streakDouble === 0) points *= 2;
  return points;
}

/** Points a dodged knife pays. */
const KNIFE_DODGE_POINTS = 15;

/** A knife that fell and missed Tom: a dodge, worth points, streak kept. */
export function dodgeKnife(economy) {
  economy.knivesDodged += 1;
  return KNIFE_DODGE_POINTS;
}

/** A near miss (knife lands within a whisker, or Jed nearly grabs Tom). */
export function closeCallBonus(economy) {
  economy.closeCalls += 1;
  return 25;
}

/** Getting hit breaks the streak: the next pickup starts from one again. */
export function breakStreak(economy) {
  economy.streak = 0;
  economy.combo = 0;
}

/**
 * Try to buy shop item `index` (0-based). Returns a short message for the
 * flock radio, or null when the purchase cannot happen.
 */
export function buyItem(economy, state, index) {
  const item = SHOP[index];
  if (!item) return null;
  if (economy.corn < item.cost) return `Not enough corn for ${item.name} — ${item.cost} needed!`;
  if (index === 0 && state.lives >= FEATHER_MAX) return 'Feathers are full already!';
  if (index === 1 && economy.boots) return 'Swift Boots already on!';
  if (index === 2 && economy.magnetSeconds > 0) return 'Corn Magnet already humming!';
  economy.corn -= item.cost;
  if (index === 0) {
    state.lives += 1;
    return `Feather Shield! +1 feather — ${state.lives} lives now.`;
  }
  if (index === 1) {
    economy.boots = true;
    return 'Swift Boots on! Tom runs 15% faster.';
  }
  economy.magnetSeconds = 60;
  return 'Corn Magnet on! Corn flies to Tom for 60 s.';
}
