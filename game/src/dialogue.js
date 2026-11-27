// What the flock says. Tom runs, Henny watches, Clucky scouts ahead and
// Poppy quacks from the pond; Jed shouts when he is close. Every line is
// tied to a leg or an event, so the dialogue strip always talks about
// what is actually happening on screen.
import { LEGS } from './config.js';

/** Who announces each leg: Henny opens the farm legs, Clucky the woods, Poppy the kitchen. */
const LEG_SPEAKERS = ['Henny', 'Henny', 'Clucky', 'Poppy'];

/** The line each leg opens with, spoken by the flock. */
export const LEG_LINES = LEGS.map((leg, index) => ({
  speaker: LEG_SPEAKERS[index] || 'Henny',
  text: leg.tagline,
}));

export const EVENT_LINES = {
  start: [
    { speaker: 'Henny', text: 'Thanksgiving is coming — and Tom is NOT the dinner!' },
    { speaker: 'Tom', text: 'Gobble! 1,800 metres to freedom. Here we go!' },
  ],
  corn: [
    { speaker: 'Clucky', text: 'Corn! Grab it — corn is dinner money AND points!' },
    { speaker: 'Henny', text: 'Golden corn! That one pays fifty!' },
    { speaker: 'Poppy', text: 'Quack! Keep the streak alive — every fifth pays double!' },
  ],
  golden: [{ speaker: 'Clucky', text: 'GOLDEN CORN! Fifty points, just like that!' }],
  hit: [
    { speaker: 'Jed', text: 'Gotcha, bird! Into the oven with you!' },
    { speaker: 'Tom', text: 'Ouch! A feather down — keep running!' },
    { speaker: 'Henny', text: 'He clipped you! Watch the red markers!' },
  ],
  dodge: [
    { speaker: 'Clucky', text: 'That knife missed by a feather! +15!' },
    { speaker: 'Poppy', text: 'Ducked it! Nice feet, Tom!' },
  ],
  closeCall: [
    { speaker: 'Henny', text: 'CLOSE CALL! Jed nearly had you — +25!' },
    { speaker: 'Tom', text: 'Too close! My heart is doing the gobble-gobble!' },
    { speaker: 'Jed', text: 'So CLOSE! Come back here, dinner!' },
  ],
  dash: [
    { speaker: 'Tom', text: 'DASH! Eat my dust, farmer!' },
    { speaker: 'Jed', text: 'Hey! No fair sprinting!' },
  ],
  hide: [
    { speaker: 'Henny', text: 'Hide in the hay — he loses the scent!' },
    { speaker: 'Clucky', text: 'Shhh… he is looking right at the haystack!' },
  ],
  jedClose: [
    { speaker: 'Jed', text: 'I can hear you gobbling, bird!' },
    { speaker: 'Henny', text: 'Jed is RIGHT behind you — DASH or HIDE!' },
    { speaker: 'Jed', text: 'The carving knife is already sharpened!' },
  ],
  leg: [
    { speaker: 'Clucky', text: 'New ground! Keep those legs moving!' },
    { speaker: 'Henny', text: 'Leg done. The next one is harder — stay sharp!' },
  ],
  bell: [{ speaker: 'Poppy', text: 'The dinner bell is ringing — Jed is furious now!' }],
  shop: [{ speaker: 'Henny', text: 'Corn well spent! That refit will save feathers.' }],
  caught: [
    { speaker: 'Jed', text: 'Into the oven, Thanksgiving dinner!' },
    { speaker: 'Tom', text: 'Not today, farmer… not today…' },
  ],
  escaped: [
    { speaker: 'Tom', text: 'FREEDOM! 1,800 metres — I am NOT dinner!' },
    { speaker: 'Henny', text: 'He did it! The whole flock is free!' },
    { speaker: 'Poppy', text: 'Quack quack — best Thanksgiving ever!' },
  ],
};

/** Pick a line for an event, rotating so repeats stay rare. */
export function lineFor(event, counter) {
  const lines = EVENT_LINES[event];
  if (!lines || lines.length === 0) return null;
  return lines[counter % lines.length];
}
