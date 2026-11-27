// Gobble Run — the corn economy: corn is both score and money. Picking
// corn up feeds the combo (each unbroken pickup raises the multiplier),
// and the same corn buys refits from the shop panel (keys 1/2/3). No
// purchase is ever forced: the shop is a choice, and every choice is
// visible in the HUD the moment it is made.
import { SHOP } from './config.js';

export function createEconomy() {
  const state = {
    corn: 0,
    golden: 0,
    combo: 0,
    bestCombo: 0,
    streak: 0,
    magnetSeconds: 0,
    speedBonus: 0,
    spent: 0,
  };

  function collect(golden) {
    state.combo += 1;
    state.streak += 1;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    const base = golden ? 50 : 10;
    state.corn += 1;
    if (golden) state.golden += 1;
    // Combo pays: every 5th unbroken pickup doubles that pickup's points.
    const points = base * (state.combo > 0 && state.combo % 5 === 0 ? 2 : 1);
    return points;
  }

  function breakCombo() {
    state.combo = 0;
    state.streak = 0;
  }

  /** Buy shop item `index` (0-2). Returns the bought item or null. */
  function buy(index, lives, maxLives) {
    const item = SHOP[index];
    if (!item) return null;
    if (state.corn < item.cost) return null;
    if (index === 0 && lives >= maxLives) return null;
    state.corn -= item.cost;
    state.spent += item.cost;
    if (index === 1) state.speedBonus += 0.15;
    if (index === 2) state.magnetSeconds = 60;
    return item;
  }

  function tick(dt) {
    if (state.magnetSeconds > 0) state.magnetSeconds = Math.max(0, state.magnetSeconds - dt);
  }

  /** The current combo multiplier shown in the HUD (x1, or x2 on a 5-streak). */
  function multiplier() {
    return state.combo > 0 && state.combo % 5 === 0 ? 2 : 1;
  }

  return {
    state,
    collect,
    breakCombo,
    buy,
    tick,
    multiplier,
    shopItems() {
      return SHOP;
    },
    canAfford(index) {
      const item = SHOP[index];
      return !!item && state.corn >= item.cost;
    },
  };
}
