// Keyboard and mouse: thrust keys, scan key, pause, mute, refit keys, and clicks
// that set a waypoint or target a world. It reports actions; it never moves the ship.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_REFITS = 8;
export const ACTION_MUTE = 16;

export function createInput(canvas, onClick) {
  const keys = { up: false, down: false, left: false, right: false, brake: false };
  const held = { scan: false };
  let actions = 0;

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };

  function onKeyDown(e) {
    if (KEYMAP[e.code]) {
      keys[KEYMAP[e.code]] = true;
      e.preventDefault();
      return;
    }
    if (/^Digit[1-9]$/.test(e.code)) {
      keys[e.code] = true;
      return;
    }
    if (e.code === 'Space') {
      keys.brake = true;
      actions |= ACTION_CONFIRM;
      e.preventDefault();
    } else if (e.code === 'KeyE') {
      held.scan = true;
      actions |= ACTION_SCAN;
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (e.code === 'KeyU') {
      actions |= ACTION_REFITS;
    } else if (e.code === 'KeyM') {
      actions |= ACTION_MUTE;
    }
  }

  function onKeyUp(e) {
    if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false;
    else if (/^Digit[1-9]$/.test(e.code)) keys[e.code] = false;
    else if (e.code === 'Space') keys.brake = false;
    else if (e.code === 'KeyE') held.scan = false;
  }

  function onMouse(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    onClick((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouse);

  return {
    keys,
    held,
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
