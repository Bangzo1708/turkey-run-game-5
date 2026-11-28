// Keyboard and mouse (and touch) input: Space / ArrowUp / W / click / tap jumps,
// ArrowDown / S slides under a thrown knife, P pauses, Enter confirms. Jump and slide
// are edge-triggered actions the loop takes once; holding a key never double-fires.

export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;

export function createInput(canvas) {
  let queued = 0;
  let heldSlide = false;

  function press(action) {
    queued |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
      event.preventDefault();
      press(ACTION_JUMP | ACTION_CONFIRM);
    } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
      event.preventDefault();
      press(ACTION_SLIDE);
      heldSlide = true;
    } else if (event.code === 'Enter') {
      press(ACTION_CONFIRM);
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      press(ACTION_PAUSE);
    }
  }

  function onKeyUp(event) {
    if (event.code === 'ArrowDown' || event.code === 'KeyS') heldSlide = false;
  }

  function onPointer(event) {
    event.preventDefault();
    press(ACTION_JUMP | ACTION_CONFIRM);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);

  return {
    /** Take and clear this frame's queued actions. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    /** Is the slide key held down right now? */
    slideHeld() {
      return heldSlide;
    },
    /** The world's step input for this frame: a jump only on a fresh press. */
    stepInput(actions) {
      return { jump: (actions & ACTION_JUMP) !== 0, slide: (actions & ACTION_SLIDE) !== 0 || heldSlide };
    },
  };
}
