// Description bubble shown when a unit is hovered (mouse) or tapped.
// Descriptions say what a thing does, not what the player should do.
const tipEl = document.getElementById('tip');
const app = document.getElementById('app');
let hoverTimer = 0;
let current = null;

function position(u) {
  const r = u.rect();
  const a = app.getBoundingClientRect();
  const tw = tipEl.offsetWidth;
  const th = tipEl.offsetHeight;
  const x = Math.min(Math.max(r.cx - a.left - tw / 2, 8), a.width - tw - 8);
  let y = r.top - a.top - th - 10;
  if (y < 34) y = r.bottom - a.top + 28; // no room above: go under the label
  tipEl.style.left = `${x}px`;
  tipEl.style.top = `${y}px`;
}

export const tip = {
  show(u) {
    clearTimeout(hoverTimer);
    if (!u.members.length) return;
    current = u;
    // desc may use <b>…</b> to bold words.
    tipEl.innerHTML = `<span class="tip-title">${u.def.label}</span><span>${u.def.desc}</span>`;
    tipEl.hidden = false;
    position(u);
  },
  hide() {
    clearTimeout(hoverTimer);
    current = null;
    tipEl.hidden = true;
  },
  toggle(u) { if (current === u) this.hide(); else this.show(u); },
  hoverStart(u) {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => this.show(u), 280);
  },
  hoverEnd() { this.hide(); },
};

document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.piece')) tip.hide();
});
