// Pointer-event dragging: one code path for mouse, pen and touch.
import { stage } from './pieces.js';
import { clamp } from './util.js';

export function enableDrag(piece, { canDrag, onDrop }) {
  const el = piece.el;
  el.addEventListener('pointerdown', (e) => {
    if (!piece.draggable || piece.moving || !canDrag()) return;
    if (e.button !== 0) return;
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }

    const r = stage.getBoundingClientRect();
    const off = {
      x: e.clientX - (r.left + piece.pos.x * r.width),
      y: e.clientY - (r.top + piece.pos.y * r.height),
    };
    const prevZ = el.style.zIndex;
    el.style.zIndex = 40;
    el.classList.add('lifted');

    const move = (ev) => {
      piece.pos.x = clamp((ev.clientX - off.x - r.left) / r.width, 0.03, 0.97);
      piece.pos.y = clamp((ev.clientY - off.y - r.top) / r.height, 0.05, 0.97);
      piece.place();
    };
    const up = (ev) => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.classList.remove('lifted');
      el.style.zIndex = prevZ;
      onDrop(piece, { x: ev.clientX, y: ev.clientY });
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  });
}
