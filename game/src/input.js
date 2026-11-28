// Input: pointer drag turns the ring, arrow keys turn it slowly, and the first
// gesture wakes the sound. Nothing here hurries the player: drags map 1:1 to angle.
import { ensureAudio } from './audio.js';

export function createInput(canvas, world) {
  let dragging = false;
  let lastAngle = 0;
  let dragDelta = 0;
  let keyTurn = 0;

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    return Math.atan2(y, x);
  }

  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio();
    dragging = true;
    lastAngle = pointerAngle(event);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const a = pointerAngle(event);
    let d = a - lastAngle;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    dragDelta += d;
    lastAngle = a;
  });
  const endDrag = () => { dragging = false; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    ensureAudio();
    if (event.key === 'ArrowLeft') keyTurn = -1;
    if (event.key === 'ArrowRight') keyTurn = 1;
  });
  window.addEventListener('keyup', (event) => {
    if ((event.key === 'ArrowLeft' && keyTurn === -1) || (event.key === 'ArrowRight' && keyTurn === 1)) keyTurn = 0;
  });

  /** The drag since the last read (radians), and the held key direction. */
  function read() {
    const d = dragDelta;
    dragDelta = 0;
    return { drag: d, turn: keyTurn };
  }

  return { read };
}
