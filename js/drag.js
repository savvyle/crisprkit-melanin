// Pointer-event dragging for units: one code path for mouse, pen and touch.
// Grabbing any piece of a unit drags the whole unit. A press that barely
// moves counts as a tap (shows the description instead).
import { stage } from './components.js';
import { clamp } from './util.js';
import { tip } from './tooltip.js';

export function attachPiece(el, { canDrag, onDrop }) {
  el.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse' && !e.buttons) tip.hoverStart(el.unit);
  });
  el.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') tip.hoverEnd();
  });

  el.addEventListener('pointerdown', (e) => {
    const u = el.unit;
    if (e.button !== 0 || !u.members.length) return;
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }

    const draggable = canDrag(u);
    const r = stage.getBoundingClientRect();
    const start = { x: e.clientX, y: e.clientY };
    const off = { x: e.clientX - (r.left + u.pos.x * r.width), y: e.clientY - (r.top + u.pos.y * r.height) };
    let dragging = false;

    const move = (ev) => {
      if (!draggable) return;
      if (!dragging) {
        if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 6) return;
        dragging = true;
        tip.hide();
        u.at = null;
        u.setZ(40);
        u.addClass('lifted');
        u.showLabel(false);
      }
      u.pos.x = clamp((ev.clientX - off.x - r.left) / r.width, 0.04, 0.96);
      u.pos.y = clamp((ev.clientY - off.y - r.top) / r.height, 0.05, 0.97);
      u.place();
    };
    const up = (ev) => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      if (!dragging) {
        if (ev.type === 'pointerup') {
          if (e.pointerType === 'mouse') tip.show(u);
          else tip.toggle(u);
        }
        return;
      }
      u.removeClass('lifted');
      u.showLabel(true);
      onDrop(u, { x: ev.clientX, y: ev.clientY });
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  });
}
