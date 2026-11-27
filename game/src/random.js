// Gobble Run — a small seeded random number generator (mulberry32): the
// same seed gives the same escape, which is what makes the screenshot
// scenes repeatable and the playtests deterministic.
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry of `list` with the seeded generator. */
export function pickRandom(random, list) {
  return list[Math.floor(random() * list.length)];
}

/** A value in [min, max) from the seeded generator. */
export function rangeRandom(random, min, max) {
  return min + random() * (max - min);
}

/** An integer in [min, max] from the seeded generator. */
export function intRandom(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}
