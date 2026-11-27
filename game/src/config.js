// Gobble Run v2 — every tuning number, leg and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size. v2 reframes the
// camera: the ground band starts at y=330 (the bottom 54% of the frame is
// earth, fences and corn), the sky is only the top strip, and Tom and Jed
// are drawn big enough to read at thumbnail size.
export const FIELD = { width: 1280, height: 720, groundY: 330, barY: 688 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** The whole escape: barnyard, cornfield, autumn forest, kitchen, bridge. */
export const TOTAL_DISTANCE = 1800;

/** Pixels the world scrolls for every metre Tom runs. */
export const PX_PER_METRE = 26;

export const PLAYER = {
  width: 116,
  height: 132,
  x: 400,
  // A floaty, forgiving jump: ~1.14 s in the air, clearing a fence for
  // almost a second of it — a human player gets a fair window, not a
  // frame-perfect one, and Tom stays above a wide obstacle for its whole
  // crossing instead of landing on its far edge.
  jumpVelocity: 1250,
  gravity: 2200,
  invulnerable: 1.6,
};

export const JED = {
  width: 118,
  height: 152,
  startGap: 42,
  closeGap: 15,
  caughtGap: 0,
  /** Metres per second Jed gains on Tom while Tom just runs. */
  gain: 0.32,
  /** Extra gain while the dinner bell has run out. */
  enragedGain: 0.85,
};

export const RUN = {
  baseMetresPerSecond: 9,
  throttleMin: 0.55,
  throttleMax: 1.45,
  dashMetres: 9,
  dashStaminaCost: 34,
  staminaMax: 100,
  staminaRegen: 16,
  hideGapGain: 14,
};

export const LIVES = 3;

/** The most feathers Tom can hold at once (Feather Shield caps here). */
export const FEATHER_MAX = 5;

/** Thanksgiving dinner is served this many seconds after the run starts. */
export const DINNER_BELL_SECONDS = 180;

export const KNIFE = {
  width: 26,
  height: 74,
  fallSpeed: 430,
  warnSeconds: 0.75,
  spawnEveryMetres: 55,
  dodgePoints: 15,
  closeCallPx: 46,
};

export const CORN = {
  size: 30,
  points: 10,
  goldenPoints: 50,
  goldenChance: 0.14,
  /** Every Nth unbroken pickup doubles that pickup. */
  streakDouble: 5,
};

export const SHOP = [
  { key: '1', name: 'Feather Shield', cost: 40, blurb: '+1 feather (life) now' },
  { key: '2', name: 'Swift Boots', cost: 60, blurb: '+15% run speed, rest of run' },
  { key: '3', name: 'Corn Magnet', cost: 50, blurb: 'corn flies to Tom, 60 s' },
];

export const MISSIONS = [
  { id: 'corn20', text: 'Collect 20 corn', target: 20 },
  { id: 'dodge8', text: 'Dodge 8 knives', target: 8 },
  { id: 'reach900', text: 'Reach 900 m', target: 900 },
  { id: 'escape', text: 'Escape 1,800 m', target: 1800 },
];

/** One leg per stretch of the run: name, span, palette and weather. */
export const LEGS = [
  {
    name: 'Barnyard',
    from: 0,
    to: 450,
    place: 'Hawkins Farm · the red barn',
    skyTop: '#ffb347',
    skyBottom: '#ffd98a',
    sun: '#fff3c4',
    hill: '#c98a3d',
    hillFar: '#e0a958',
    ground: '#7a4a22',
    path: '#d9a05b',
    leaf: '#e8a33c',
    leaves: 14,
    tagline: 'The barn door is open. RUN!',
  },
  {
    name: 'Cornfield Dash',
    from: 450,
    to: 900,
    place: 'Ladang Jagung · Row 12',
    skyTop: '#ff9e3d',
    skyBottom: '#ffe08a',
    sun: '#fff7cf',
    hill: '#b5772e',
    hillFar: '#d99a4a',
    ground: '#6e421c',
    path: '#c98f45',
    leaf: '#f2c94c',
    leaves: 22,
    tagline: 'Stay in the rows — he cannot see us in the corn!',
  },
  {
    name: 'Autumn Forest',
    from: 900,
    to: 1350,
    place: 'Old oak woods · leaf storm',
    skyTop: '#e86a2e',
    skyBottom: '#ffb35c',
    sun: '#ffe9a8',
    hill: '#8a4a24',
    hillFar: '#b06a33',
    ground: '#5d3416',
    path: '#a86f35',
    leaf: '#ff7a2e',
    leaves: 64,
    tagline: 'Leaves everywhere — perfect cover!',
  },
  {
    name: 'Kitchen Gauntlet',
    from: 1350,
    to: 1800,
    place: 'The farmhouse kitchen · oven row',
    skyTop: '#c94b2e',
    skyBottom: '#ff8a4d',
    sun: '#ffd9a0',
    hill: '#7a3a20',
    hillFar: '#9c5230',
    ground: '#4e2a14',
    path: '#96603a',
    leaf: '#ff5a2e',
    leaves: 30,
    tagline: 'The oven is HOT. The bridge is close!',
  },
];

/** The named flock: who they are, where they stand, what colour they are. */
export const FLOCK = [
  { name: 'Tom', role: 'the runaway', colour: '#8a5230' },
  { name: 'Henny', role: 'lookout hen', colour: '#f5e6c8' },
  { name: 'Clucky', role: 'chick scout', colour: '#ffe066' },
  { name: 'Poppy', role: 'duck', colour: '#7ec8e3' },
  { name: 'Jed', role: 'Farmer Jed Hawkins', colour: '#3b6fd4' },
];

export const PALETTE = {
  panel: 'rgba(28, 16, 6, 0.82)',
  panelEdge: '#ffb347',
  text: '#fff8e6',
  muted: '#e8c98a',
  accent: '#ffd23f',
  danger: '#ff4d2e',
  good: '#7be382',
  tom: '#8a5230',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c0392b'],
  head: '#f5f0e6',
  wattle: '#e5534b',
  beak: '#f2a541',
  knife: '#e8edf2',
  knifeHandle: '#7a4a26',
  corn: '#f2c94c',
  cornHusk: '#7fb069',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score and best distance are kept between visits. */
export const BEST_KEY = 'gobble-run-v2.best';
export const BEST_DIST_KEY = 'gobble-run-v2.best-distance';
