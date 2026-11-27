// Gobble Run — the talking flock. Named characters speak in rotation as
// the escape unfolds: Tom the turkey, Henny the lookout hen, Clucky the
// chick scout, Poppy the duck, and Farmer Jed himself, shouting behind.
// Lines are picked by leg and by event, never at random from the whole
// list, so the story stays in order.
import { LEGS } from './config.js';

const LEG_LINES = [
  [
    'Tom: "They want me for DINNER? Not today!"',
    'Henny: "Run, Tom! Jed is right behind the barn!"',
    'Jed: "Come back here, you delicious bird!"',
  ],
  [
    'Henny: "Stay in the rows — he cannot see us in the corn!"',
    'Clucky: "Corn ahead! Grab it, Tom, grab it!"',
    'Jed: "I can hear you gobbling in there!"',
  ],
  [
    'Clucky: "The leaves hide us — but the wind hides HIM too!"',
    'Poppy: "Keep going! The river bridge is past the trees!"',
    'Jed: "No bird outruns Jed Hawkins in HIS woods!"',
  ],
  [
    'Tom: "Past the oven, over the bridge — FREEDOM!"',
    'Henny: "Mind the knives! Mind the OVEN!"',
    'Jed: "The oven is HOT, birdie. Come home!"',
  ],
];

const EVENT_LINES = {
  corn: ['Tom: "Corn! Fuel for the great escape!"', 'Clucky: "Nice grab, Tom!"'],
  golden: ['Tom: "GOLDEN corn! Thanksgiving can wait!"', 'Henny: "That one is worth fifty!"'],
  hit: ['Tom: "OW! Feathers everywhere!"', 'Jed: "HA! Got you, bird!"'],
  dash: ['Tom: "GOBBLE AND GO!"', 'Clucky: "Wheee! Too fast for Jed!"'],
  hide: ['Tom: "Shhh… he cannot see me in the hay…"', 'Henny: "Hold still. HOLD STILL."'],
  leg: ['Tom: "One leg down! Keep running!"', 'Poppy: "The bridge is closer now!"'],
  caught: ['Jed: "GOTCHA! Into the oven with you!"', 'Tom: "Not the oven! ANYTHING but the oven!"'],
  escaped: ['Tom: "FREE! No Thanksgiving dinner for ME!"', 'Henny: "You did it, Tom! Gobble gobble!"'],
};

/** The line the title screen shows, per leg, for the story strip. */
export function legLine(legIndex, slot) {
  const lines = LEG_LINES[Math.min(legIndex, LEG_LINES.length - 1)];
  return lines[slot % lines.length];
}

/** The leg's own opening line (the first line of its set). */
export function legIntro(legIndex) {
  return LEGS[Math.min(legIndex, LEGS.length - 1)].line;
}

export function eventLine(kind, counter) {
  const lines = EVENT_LINES[kind] || LEG_LINES[0];
  return lines[counter % lines.length];
}

/** The line the title screen's story strip shows before the run starts. */
export function titleLine() {
  return 'Tom: "They want me for DINNER? Not today!"';
}

/** All dialogue lines, for the dossier outline and for tests. */
export function allDialogueLines() {
  return [...LEG_LINES.flat(), ...Object.values(EVENT_LINES).flat()];
}
