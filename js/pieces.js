// A Piece is one object on the table. Its position (center) and width are
// fractions of the stage, so the layout scales with the screen for free.
import { ART } from './art.js';
import { tween, ease, lerp } from './util.js';

export const stage = document.getElementById('stage');

export class Piece {
  constructor(kind, { pos, w, label = '', draggable = false, z = 10 }) {
    this.kind = kind;
    this.pos = { x: pos.x, y: pos.y };
    this.w = w;
    this.home = { ...this.pos };
    this.homeW = w;
    this.moving = 0;

    const el = document.createElement('div');
    el.className = `piece piece-${kind}`;
    el.style.zIndex = z;
    el.innerHTML = `<div class="body">${ART[kind]()}</div><div class="label"></div>`;
    this.el = el;
    this.body = el.querySelector('.body');
    this.labelEl = el.querySelector('.label');
    this.setLabel(label);
    if (!label) this.hideLabel();
    this.setDraggable(draggable);
    stage.appendChild(el);
    this.place();
  }

  place() {
    const s = this.el.style;
    s.left = `${this.pos.x * 100}%`;
    s.top = `${this.pos.y * 100}%`;
    s.width = `${this.w * 100}%`;
  }

  setHome(pos = this.pos, w = this.w) {
    this.home = { x: pos.x, y: pos.y };
    this.homeW = w;
  }

  moveTo(pos, w = this.w, ms = 400, easing = ease.inOut) {
    const fx = this.pos.x;
    const fy = this.pos.y;
    const fw = this.w;
    this.moving++;
    return tween(ms, (t) => {
      this.pos.x = lerp(fx, pos.x, t);
      this.pos.y = lerp(fy, pos.y, t);
      this.w = lerp(fw, w, t);
      this.place();
    }, easing).finally(() => { this.moving--; });
  }

  goHome(ms = 450, easing = ease.inOut) {
    return this.moveTo(this.home, this.homeW, ms, easing);
  }

  fade(to, ms = 250) {
    const from = parseFloat(getComputedStyle(this.el).opacity);
    return tween(ms, (t) => { this.el.style.opacity = lerp(from, to, t); });
  }

  setDraggable(v) {
    this.draggable = v;
    this.el.classList.toggle('draggable', v);
  }

  setLabel(text) { this.labelEl.textContent = text; }
  hideLabel() { this.labelEl.classList.add('hidden'); }
  showLabel() { this.labelEl.classList.remove('hidden'); }
  q(sel) { return this.el.querySelector(sel); }
  qa(sel) { return this.el.querySelectorAll(sel); }
  remove() { this.el.remove(); }
}
