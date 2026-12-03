// Keyboard and pointer input. One-shot presses are queued as events and taken once by the
// loop, so a press between two frames is never lost and never counted twice.

export const EVENT_CONFIRM = 'confirm';
export const EVENT_PAUSE = 'pause';
export const EVENT_SUBMIT = 'submit';
export const EVENT_BACK = 'back';
export const EVENT_LETTER = 'letter';
export const EVENT_CLICK = 'click';

const LETTER_KEYS = new Set(
  Array.from({ length: 26 }, (_, i) => `Key${String.fromCharCode(65 + i)}`),
);
const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const SUBMIT_KEYS = new Set(['Enter']);
const BACK_KEYS = new Set(['Backspace']);

export function createInput(canvas) {
  const queue = [];

  function push(event) {
    queue.push(event);
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (LETTER_KEYS.has(event.code)) {
      push({ type: EVENT_LETTER, letter: event.code.slice(3) });
    } else if (SUBMIT_KEYS.has(event.code)) {
      push({ type: EVENT_SUBMIT });
    } else if (BACK_KEYS.has(event.code)) {
      push({ type: EVENT_BACK });
    } else if (CONFIRM_KEYS.has(event.code)) {
      push({ type: EVENT_CONFIRM });
    } else if (PAUSE_KEYS.has(event.code)) {
      push({ type: EVENT_PAUSE });
    } else {
      return;
    }
    event.preventDefault();
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    push({
      type: EVENT_CLICK,
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    });
  });

  return {
    /** The queued events since the last call, in the order they arrived. */
    takeEvents() {
      return queue.splice(0, queue.length);
    },
  };
}
