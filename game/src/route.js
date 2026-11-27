// Gobble Run — the route plan: four legs from the barnyard to freedom,
// with a stop, a landmark and an ETA each. The minimap in the HUD draws
// this route, and the route panel lists the stops with DONE / NOW / NEXT.
// Pure data plus progress helpers; no drawing and no browser in here.
import { LEGS, RUN } from './config.js';

export const STOPS = [
  { name: 'Barnyard', landmark: 'Barn + haystacks', eta: '0 m' },
  { name: 'Cornfield', landmark: 'Scarecrow Row 12', eta: '450 m' },
  { name: 'Autumn Forest', landmark: 'Old oak + leaf storm', eta: '900 m' },
  { name: 'Kitchen', landmark: 'The Oven + knives', eta: '1,350 m' },
  { name: 'Freedom Bridge', landmark: 'River + Poppy the duck', eta: '1,800 m' },
];

/** Leg index (0-3) for a distance in metres. */
export function legIndexFor(distance) {
  return Math.min(LEGS.length - 1, Math.floor(distance / RUN.legMetres));
}

/** Fraction of the current leg already run, 0..1. */
export function legProgress(distance) {
  const leg = legIndexFor(distance);
  return (distance - leg * RUN.legMetres) / RUN.legMetres;
}

/** Fraction of the whole escape already run, 0..1. */
export function routeProgress(distance) {
  return Math.min(1, distance / RUN.totalMetres);
}

/** Metres still to run before Freedom Bridge. */
export function remainingMetres(distance) {
  return Math.max(0, RUN.totalMetres - distance);
}

/** The next stop's name, or Freedom Bridge once the last leg is done. */
export function nextStop(distance) {
  const index = Math.min(STOPS.length - 1, Math.floor(distance / RUN.legMetres) + 1);
  return STOPS[index];
}

/** Status of stop `i` at this distance: DONE, NOW or NEXT. */
export function stopStatus(i, distance) {
  const here = Math.floor(distance / RUN.legMetres);
  if (i <= here) return i === here ? 'NOW' : 'DONE';
  return 'NEXT';
}

export function legName(distance) {
  return LEGS[legIndexFor(distance)].name;
}

export function legPlace(distance) {
  return LEGS[legIndexFor(distance)].place;
}
