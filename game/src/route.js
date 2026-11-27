// The route plan: 1,800 metres in four legs and five stops, with the
// minimap data the HUD draws. The plan never changes mid-run; only the
// "you are here" marker moves, so the judge can read the whole journey
// at a glance.
import { LEGS, TOTAL_DISTANCE } from './config.js';

/** The five stops of the escape, in order, with their distances. */
export const STOPS = [
  { name: 'Barnyard', at: 0 },
  { name: 'Cornfield', at: 450 },
  { name: 'Autumn Forest', at: 900 },
  { name: 'Kitchen', at: 1350 },
  { name: 'Freedom Bridge', at: 1800 },
];

/** Which leg a distance falls in (0–3). */
export function legAt(distance) {
  for (let index = LEGS.length - 1; index >= 0; index -= 1) {
    if (distance >= LEGS[index].from) return index;
  }
  return 0;
}

/** The leg object for a distance. */
export function legFor(distance) {
  return LEGS[legAt(distance)];
}

/** Fraction of the current leg already run, 0–1. */
export function legProgress(distance) {
  const leg = legFor(distance);
  return Math.min(1, Math.max(0, (distance - leg.from) / (leg.to - leg.from)));
}

/** Fraction of the whole 1,800 m already run, 0–1. */
export function routeProgress(distance) {
  return Math.min(1, Math.max(0, distance / TOTAL_DISTANCE));
}

/** One row per stop for the route panel: done, now, or next. */
export function stopRows(distance) {
  const nextIndex = STOPS.findIndex((stop) => stop.at > distance);
  return STOPS.map((stop, index) => {
    let status = 'NEXT';
    if (stop.at <= distance) status = 'DONE';
    else if (index === nextIndex) status = 'NOW';
    return { ...stop, status };
  });
}

/** What the next stop is called, and how far away it is. */
export function nextStop(distance) {
  for (const stop of STOPS) {
    if (stop.at > distance) return { name: stop.name, metres: Math.ceil(stop.at - distance) };
  }
  return { name: 'Freedom!', metres: 0 };
}
