// Keyboard and pointer input. Held keys give a steering direction and hold
// the fire button down; the mouse steers by pointing instead. One-shot
// presses (start or restart, pause) are queued as bit flags and taken once by
// the loop, so a press between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const FIRE = new Set(['Space']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

/**
 * `toField` turns a pointer's client coordinates into playfield coordinates;
 * the renderer supplies it, since it owns the scale and letterboxing.
 */
export function createInput(target, toField) {
  let left = false;
  let right = false;
  let fireKey = false;
  let firePointer = false;
  let mouseX = null;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (FIRE.has(event.code)) {
      fireKey = true;
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (FIRE.has(event.code)) fireKey = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    fireKey = false;
    firePointer = false;
  });
  target.addEventListener('pointermove', (event) => {
    mouseX = toField(event.clientX, event.clientY).x;
  });
  target.addEventListener('pointerdown', (event) => {
    mouseX = toField(event.clientX, event.clientY).x;
    firePointer = true;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', () => {
    firePointer = false;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The playfield x the pointer last pointed at, or null when it never has. */
    mouseX() {
      return mouseX;
    },
    /** True while Space or the pointer button is held down. */
    firing() {
      return fireKey || firePointer;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
