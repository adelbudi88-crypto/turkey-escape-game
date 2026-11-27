// Gobble Run — keyboard and pointer input. Held keys give a steering
// direction; one-shot presses (jump, dash, hide, start, pause, shop) are
// queued as bit flags and taken once by the loop, so a press between two
// frames is never lost and never counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_DASH = 8;
export const ACTION_HIDE = 16;
export const ACTION_MUTE = 32;
export const ACTION_SHOP1 = 64;
export const ACTION_SHOP2 = 128;
export const ACTION_SHOP3 = 256;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Enter']);
const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const DASH = new Set(['KeyE', 'ShiftLeft', 'ShiftRight']);
const HIDE = new Set(['ArrowDown', 'KeyS']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const SHOP = new Map([['Digit1', ACTION_SHOP1], ['Digit2', ACTION_SHOP2], ['Digit3', ACTION_SHOP3]]);
// Restart (R) is handled by main.js, not here: it must work from every
// screen, including title and game over, without going through the loop.

export function createInput(target) {
  let left = false;
  let right = false;
  let down = false;
  let actions = 0;
  let pointerX = null;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (HIDE.has(event.code)) down = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (JUMP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_JUMP;
    } else if (DASH.has(event.code)) {
      if (!event.repeat) actions |= ACTION_DASH;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (SHOP.has(event.code)) {
      if (!event.repeat) actions |= SHOP.get(event.code);
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (HIDE.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    down = false;
    pointerX = null;
  });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    pointerX = event.clientX - rect.left;
    actions |= ACTION_JUMP;
  });
  target.addEventListener('pointermove', (event) => {
    if (pointerX === null) return;
    const rect = target.getBoundingClientRect();
    pointerX = event.clientX - rect.left;
  });
  target.addEventListener('pointerup', () => {
    pointerX = null;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    hiding() {
      return down;
    },
    pointerTarget() {
      return pointerX;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
