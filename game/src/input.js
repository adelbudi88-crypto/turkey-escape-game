// Keyboard and mouse, turned into one small controls object per frame.
// Held keys steer, pressed keys act once: jump, dash, hide, shop, pause.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

/**
 * A controls bundle for one frame: throttle -1..1 (slower..faster),
 * jump/hide/dash edge-triggered, shop digits, and the action bits.
 */
export function emptyControls() {
  return { throttle: 0, jump: false, hide: false, dash: false, shop: -1, actions: 0, pointerX: null };
}

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let pointerX = null;
  let pointerDown = false;

  function keyName(event) {
    // Lowercase everything: 'Enter', 'ArrowLeft' and 'a' all arrive in one
    // spelling, so the checks below never miss a key for its capital letter.
    return event.key.toLowerCase();
  }

  function onKeyDown(event) {
    const key = keyName(event);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (!keys.has(key)) pressed.add(key);
    keys.add(key);
  }

  function onKeyUp(event) {
    keys.delete(keyName(event));
  }

  function onPointerDown(event) {
    pointerDown = true;
    pointerX = event.clientX;
    pressed.add('click');
  }

  function onPointerMove(event) {
    if (pointerDown) pointerX = event.clientX;
  }

  function onPointerUp() {
    pointerDown = false;
    pointerX = null;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  // A lost window must not leave a key stuck down: clear everything on blur.
  window.addEventListener('blur', () => {
    keys.clear();
    pressed.clear();
    pointerDown = false;
    pointerX = null;
  });
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  function takeControls() {
    const controls = emptyControls();
    const left = keys.has('arrowleft') || keys.has('a');
    const right = keys.has('arrowright') || keys.has('d');
    controls.throttle = (right ? 1 : 0) - (left ? 1 : 0);
    controls.jump = pressed.has(' ') || pressed.has('w') || pressed.has('arrowup') || pressed.has('click');
    controls.hide = keys.has('s') || keys.has('arrowdown');
    controls.dash = pressed.has('e');
    if (pressed.has('1')) controls.shop = 0;
    if (pressed.has('2')) controls.shop = 1;
    if (pressed.has('3')) controls.shop = 2;
    if (pressed.has('enter') || pressed.has(' ')) controls.actions |= ACTION_CONFIRM;
    if (pressed.has('p') || pressed.has('escape')) controls.actions |= ACTION_PAUSE;
    if (pressed.has('r')) controls.actions |= ACTION_RESTART;
    if (pressed.has('m')) controls.actions |= 8; // mute toggle, handled by main
    controls.pointerX = pointerX;
    pressed.clear();
    return controls;
  }

  function takeActions() {
    const controls = takeControls();
    return controls.actions;
  }

  return { takeControls, takeActions };
}
