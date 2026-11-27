// Gobble Run — every tuning number, colour, leg and character in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 596 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const TURKEY = {
  width: 74,
  height: 62,
  runX: 330,
  minX: 90,
  maxX: 980,
  speed: 330,
  // A jump lasts a full second and peaks ~237 px up: Tom stays above a
  // 56 px bale for 0.87 s, longer than the 0.58 s a bale needs to pass
  // under him at scroll speed. A shorter jump lands him on the bale.
  jumpVelocity: 950,
  gravity: 1900,
  dashCost: 30,
  dashBoost: 300,
  hideSeconds: 2.2,
};

export const RUN = {
  baseScroll: 250,
  scrollPerLeg: 26,
  distancePerMetre: 10,
  legMetres: 450,
  totalMetres: 1800,
  farmerStartGap: 58,
  // Jed closes slowly enough that a fair run stays ahead of him; hits,
  // not the clock, are what let him catch Tom.
  farmerCloseRate: 1.5,
  farmerCatchGap: 3,
};

export const LIVES = 3;

export const CORN = { points: 10, goldenPoints: 50, cornPerMetre: 1 };

/** Flat bonus paid the moment Tom crosses Freedom Bridge. */
export const ESCAPE_BONUS = 500;
export const KNIFE = { width: 26, height: 64, fallSpeed: 380, dodgePoints: 15 };
export const OBSTACLE = { spawnInterval: 1.4, minGap: 0.8, speedJitter: 40 };

/** One leg of the escape: name, place, light, ground and what hunts Tom there. */
export const LEGS = [
  {
    name: 'BARNYARD BREAKOUT',
    place: 'Kandang Ayam · Hawkins Farm',
    sky: ['#ff9e4f', '#ffc46b', '#ffe3a1'],
    sun: '#fff3c4',
    hillFar: '#c98a4b',
    hillNear: '#a8652f',
    ground: '#8a5a2b',
    grass: '#d9a441',
    danger: 'hay bale',
    line: 'Jed: "That bird is DINNER, boys!"',
  },
  {
    name: 'CORNFIELD DASH',
    place: 'Ladang Jagung · Row 12',
    sky: ['#ff8a3d', '#ffb347', '#ffd98a'],
    sun: '#fff0b0',
    hillFar: '#b97a35',
    hillNear: '#96592a',
    ground: '#7d4f24',
    grass: '#e8b93f',
    danger: 'scarecrow',
    line: 'Henny: "Stay in the rows, Tom — he cannot see us in the corn!"',
  },
  {
    name: 'AUTUMN FOREST',
    place: 'Hutan Musim Gugur · Leaf Storm',
    sky: ['#e86a4a', '#f49a4d', '#ffd27a'],
    sun: '#ffe9a8',
    hillFar: '#8a5a33',
    hillNear: '#6b4423',
    ground: '#5d3d1e',
    grass: '#c98a2e',
    danger: 'fallen log',
    line: 'Clucky: "The leaves hide us — but the wind hides HIM too!"',
  },
  {
    name: 'KITCHEN GAUNTLET',
    place: 'Dapur Thanksgiving · The Oven',
    sky: ['#c94f2e', '#e87a3a', '#ffb35c'],
    sun: '#ffd9a0',
    hillFar: '#7a4a28',
    hillNear: '#5d3418',
    ground: '#4e2c14',
    grass: '#b97a2e',
    danger: 'carving knife',
    line: 'Tom: "Past the oven, over the bridge — FREEDOM!"',
  },
];

/** The named flock and the farmer, with a one-line status each. */
export const FLOCK = [
  { name: 'Tom', role: 'the runaway turkey', status: 'RUNNING' },
  { name: 'Henny', role: 'hen, lookout', status: 'HIDING' },
  { name: 'Clucky', role: 'chick, scout', status: 'AHEAD' },
  { name: 'Poppy', role: 'duck, river guide', status: 'WAITING' },
];

export const FARMER = { name: 'Jed Hawkins', role: 'farmer, carving knife in hand' };

/** Goals ticked live during a run; the checklist on the left shows them. */
export const GOALS = [
  { id: 'corn20', label: 'Collect 20 corn', target: 20 },
  { id: 'dodge8', label: 'Dodge 8 knives', target: 8 },
  { id: 'reach900', label: 'Reach 900 m', target: 900 },
  { id: 'escape', label: 'Escape 1,800 m', target: 1800 },
];

/** Refit shop: spend corn (keys 1/2/3) any time during a run. */
export const SHOP = [
  { key: '1', name: 'Feather Shield', cost: 40, blurb: '+1 feather (life) now' },
  { key: '2', name: 'Swift Boots', cost: 60, blurb: '+15% run speed, rest of run' },
  { key: '3', name: 'Corn Magnet', cost: 50, blurb: 'corn flies to Tom, 60 s' },
];

export const PALETTE = {
  panel: 'rgba(28,16,8,0.82)',
  panelEdge: '#ffb35c',
  text: '#fff6e6',
  muted: '#f2c98a',
  accent: '#ffb35c',
  danger: '#ff5a3c',
  good: '#8fe388',
  gold: '#ffd94d',
  sky: '#ff9e4f',
  turkeyBody: '#8a5230',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c94f2e'],
  farmerShirt: '#3a6ea5',
  farmerHat: '#6b4423',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#4a2c14',
  corn: '#f2c94c',
  cornLeaf: '#5da24a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';
export const BEST_DISTANCE_KEY = 'gobble-run.best-distance';
