// Lab notebook: a hidden tab on the right. Every quiz answered correctly
// becomes an entry here.
import { ART, setBubble } from './art.js';

const tab = document.getElementById('nb-tab');
const badge = tab.querySelector('.badge');
const panel = document.getElementById('nb-panel');
const scrim = document.getElementById('nb-scrim');
const body = panel.querySelector('.nb-body');
const EMPTY = '<p class="nb-empty">Nothing yet. Each step you figure out gets written down here.</p>';

let unread = 0;

// Token like "dcas9+" (loaded/active/bound version) or "melanin!x" (crossed out).
function mini(token) {
  let kind = token;
  let cls = 'mini';
  if (kind.endsWith('!x')) { kind = kind.slice(0, -2); cls += ' crossed'; }
  if (kind.endsWith('+')) { kind = kind.slice(0, -1); cls += ' loaded active bound'; }
  return `<span class="${cls} mini-${kind}">${ART[kind]()}</span>`;
}

// Mini icons drawn from live markup (the bound DNA needs its bubble opened).
function finishMinis(li) {
  li.querySelectorAll('.mini-dna_dcas9 svg.dna').forEach((svg) => setBubble(svg, ART.TARGET_CX, { hw: 40, guide: true }));
}

function setCollapsed(section, on) {
  section.classList.toggle('collapsed', on);
  section.querySelector('.nb-act').setAttribute('aria-expanded', String(!on));
}

function renderBadge() {
  badge.hidden = unread === 0;
  badge.textContent = `+${unread}`;
}

export const notebook = {
  isOpen: () => panel.classList.contains('open'),

  open() {
    panel.classList.add('open');
    scrim.classList.add('show');
    tab.setAttribute('aria-expanded', 'true');
    unread = 0;
    renderBadge();
  },

  close() {
    panel.classList.remove('open');
    scrim.classList.remove('show');
    tab.setAttribute('aria-expanded', 'false');
  },

  toggle() { this.isOpen() ? this.close() : this.open(); },

  add({ actId, actTitle, use = [], make = [], text }) {
    body.querySelector('.nb-empty')?.remove();
    let section = body.querySelector(`section[data-act="${actId}"]`);
    if (!section) {
      section = document.createElement('section');
      section.dataset.act = actId;
      // Tap an act's heading to collapse or expand its steps.
      section.innerHTML = `<h3><button type="button" class="nb-act" aria-expanded="true"><svg class="nb-caret" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6 L8 11 L13 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span></span></button></h3><ol></ol>`;
      section.querySelector('.nb-act span').textContent = actTitle;
      section.querySelector('.nb-act').addEventListener('click', () => setCollapsed(section, !section.classList.contains('collapsed')));
      body.appendChild(section);
    }
    setCollapsed(section, false); // a new step always shows
    const li = document.createElement('li');
    li.className = 'new';
    const arrow = make.length ? `<span class="op">→</span>${make.map(mini).join('')}` : '';
    li.innerHTML = `<div class="eq">${use.map(mini).join('<span class="op">+</span>')}${arrow}</div><p>${text}</p>`;
    finishMinis(li);
    section.querySelector('ol').appendChild(li);
    body.scrollTop = body.scrollHeight;

    unread++;
    renderBadge();
    tab.animate([
      { transform: 'rotate(0)' },
      { transform: 'translateX(-6px) rotate(-4deg)' },
      { transform: 'translateX(-3px) rotate(3deg)' },
      { transform: 'rotate(0)' },
    ], { duration: 600, easing: 'ease-in-out' });
  },

  count: () => body.querySelectorAll('li').length,

  // Remove entries until only the first `n` are left (used by Undo/Restart).
  truncate(n) {
    const items = [...body.querySelectorAll('li')];
    items.slice(n).forEach((li) => li.remove());
    body.querySelectorAll('section').forEach((s) => { if (!s.querySelector('li')) s.remove(); });
    if (!body.querySelector('li')) body.innerHTML = EMPTY;
    unread = Math.max(0, unread - Math.max(0, items.length - n));
    renderBadge();
  },

  reset() {
    body.innerHTML = EMPTY;
    unread = 0;
    renderBadge();
    this.close();
  },
};

body.innerHTML = EMPTY;
tab.addEventListener('click', () => notebook.toggle());
scrim.addEventListener('click', () => notebook.close());
panel.querySelector('.nb-close').addEventListener('click', () => notebook.close());
