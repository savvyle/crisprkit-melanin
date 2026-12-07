// Game controller. One unit at a time sits on the bench. Dropping another
// unit on it either connects them (if they share a snap target) or swaps
// them. The first time each reaction happens, a quiz asks what the player
// saw, and the right answer goes into the notebook.
import { Unit, stage, spot } from './units.js';
import { attachPiece } from './drag.js';
import { ART } from './art.js';
import { ease, sleep, IDLE_SECONDS, MISSES_FOR_HINT } from './util.js';
import { askQuiz } from './quiz.js';
import { openModal, closeModal } from './modal.js';
import { notebook } from './notebook.js';
import { tip } from './tooltip.js';
import { ACTS } from './acts.js';
import { findSnap, REACTIONS } from './reactions.js';

const benchEl = document.getElementById('bench');
const hintEl = document.getElementById('hint');
const actLabel = document.getElementById('act-label');

const family = (t) => (t.startsWith('enzyme') ? 'enzyme' : t);

const game = {
  actIndex: 0,
  units: [],
  bench: null,
  busy: true,
  misses: 0,
  idleTimer: 0,
  hinting: false,
  done: new Set(),
  finished: false,

  get act() { return ACTS[this.actIndex]; },
  homeFor(type) { return spot(this.act.home[type] || [2, 3]); },
  find(type) { return this.units.find((u) => u.type === type); },

  makeUnit(type) {
    const u = new Unit(type, { home: this.homeFor(type), onPiece: (el) => attachPiece(el, dragHooks) });
    this.units.push(u);
    return u;
  },

  discard(u) {
    u.remove();
    this.units = this.units.filter((x) => x !== u);
    if (this.bench === u) this.bench = null;
  },

  // Move a unit onto the bench (the previous bench unit must already be dealt with).
  async putOnBench(u, resettle = false) {
    if (this.bench === u && !resettle) return;
    this.bench = u;
    await u.toBench(resettle ? 250 : 450);
  },

  // After a reaction, the new thing takes the bench and what was on the bench
  // goes back to storage. If an older copy of the new thing is already in
  // storage, it's folded into the new one.
  async takeBench(u) {
    const old = this.bench;
    const twin = this.units.find((x) => x !== u && x !== old && family(x.type) === family(u.type));
    if (twin) {
      if (u.type === 'melanin') u.setCount(u.count + twin.count);
      await twin.fade(0, 200);
      this.discard(twin);
    }
    u.home = this.homeFor(u.type);
    this.bench = u;
    await Promise.all([old && old !== u ? old.goHome(600) : null, u.toBench(600)]);
    u.showLabel(true);
  },
};
window.__game = game; // handy for debugging in the console

// ---------- drag and drop ----------
const dragHooks = {
  canDrag: (u) => !game.busy && !notebook.isOpen() && u.at !== null,
  onDrop(u, pt) {
    if (game.bench === u) game.bench = null;
    const b = benchEl.getBoundingClientRect();
    const onBench = pt.x >= b.left && pt.x <= b.right && pt.y >= b.top && pt.y <= b.bottom;
    if (onBench) benchDrop(u, pt);
    else u.goHome(450, ease.back);
  },
};

function benchDrop(u, pt) {
  const cur = game.bench;
  if (!cur) {
    game.bench = u;
    u.toBench();
    return;
  }
  const rid = findSnap(u, cur, pt);
  if (rid) {
    react(rid, u, cur);
    return;
  }
  // Nothing fits: the new unit takes the bench, the old one goes back to the tray.
  game.bench = u;
  cur.goHome(500);
  u.toBench();
  game.misses++;
  if (game.misses >= MISSES_FOR_HINT) showHint();
}

async function react(rid, mover, bench) {
  game.busy = true;
  clearHint();
  clearTimeout(game.idleTimer);
  tip.hide();

  const products = (await REACTIONS[rid](game, { mover, bench })) || [];
  game.misses = 0;

  const act = game.act;
  const quiz = act.quizzes[rid];
  if (quiz && !game.done.has(rid)) {
    game.done.add(rid);
    await sleep(250);
    await ask(quiz);
  }
  for (const p of products) await game.takeBench(p);

  if (rid === act.finish && game.done.has(rid) && !game.finished) {
    game.finished = true;
    if (act.finalQuiz) {
      await sleep(200);
      await ask(act.finalQuiz);
    }
    endAct();
    return;
  }
  game.busy = false;
  restartIdle();
}

async function ask(quiz) {
  await askQuiz(quiz);
  notebook.add({
    actId: game.act.id,
    actTitle: `Act ${game.actIndex + 1} · ${game.act.title}`,
    use: quiz.note?.use,
    make: quiz.note?.make,
    text: quiz.note?.text || quiz.correct, // note.text: optional fuller sentence for the notebook
  });
}

// ---------- acts ----------
function loadAct(i) {
  game.actIndex = i;
  game.busy = true;
  game.done = new Set();
  game.finished = false;
  game.misses = 0;
  clearHint();
  tip.hide();
  clearTimeout(game.idleTimer);
  game.units.forEach((u) => u.remove());
  game.units = [];
  game.bench = null;
  stage.querySelectorAll('.puff, .ring, .flyer').forEach((el) => el.remove());

  const act = game.act;
  actLabel.textContent = `Act ${i + 1} · ${act.title}`;
  act.start.forEach((type) => game.makeUnit(type));

  const card = openModal(`
    <p class="eyebrow">CRISPRkit · Act ${i + 1}</p>
    <h2>${act.title}</h2>
    <p>${act.intro}</p>
    <p class="tip-line">Tap or hover over anything to learn what it does.</p>
    <div class="actions"><button class="btn primary" data-go>Start</button></div>`);
  card.querySelector('[data-go]').addEventListener('click', () => {
    closeModal();
    game.busy = false;
    restartIdle();
  });
}

// ---------- hints ----------
function restartIdle() {
  clearTimeout(game.idleTimer);
  game.idleTimer = setTimeout(showHint, IDLE_SECONDS * 1000);
}

document.addEventListener('pointerdown', () => {
  if (!game.busy && !game.hinting) restartIdle();
});

function showHint() {
  if (game.hinting || game.busy) return;
  game.hinting = true;
  clearTimeout(game.idleTimer);
  const h = game.act.hint(game);
  hintEl.textContent = h.text;
  hintEl.hidden = false;
  game.units.filter((u) => h.pulse?.includes(u.type)).forEach((u) => u.addClass('pulse'));
  if (h.bench) benchEl.classList.add('pulse');
}

function clearHint() {
  game.hinting = false;
  hintEl.hidden = true;
  document.querySelectorAll('.pulse').forEach((el) => el.classList.remove('pulse'));
}

// ---------- end cards ----------
function endAct() {
  game.busy = true;
  clearTimeout(game.idleTimer);
  const pile = ART.melanin().repeat(3);

  if (game.actIndex === 0) {
    const card = openModal(`
      <p class="eyebrow">Act 1 complete</p>
      <h2>Melanin made!</h2>
      <div class="pile">${pile}</div>
      <div class="actions">
        <button class="btn ghost" data-notebook>Review notebook</button>
        <button class="btn primary" data-next>Continue to Act 2</button>
      </div>`);
    card.querySelector('[data-notebook]').addEventListener('click', () => notebook.open());
    card.querySelector('[data-next]').addEventListener('click', () => loadAct(1));
  } else {
    const card = openModal(`
      <p class="eyebrow">Act 2 complete</p>
      <h2>No melanin this time</h2>
      <div class="compare">
        <div class="cbox"><div class="ctitle">Act 1 · no dCas9</div><div class="cart">${pile}</div><div class="cnote">melanin</div></div>
        <div class="cbox"><div class="ctitle">Act 2 · dCas9 + gRNA</div><div class="cart empty"></div><div class="cnote">no melanin</div></div>
      </div>
      <div class="actions">
        <button class="btn ghost" data-notebook>Review notebook</button>
        <button class="btn primary" data-again>Play again</button>
      </div>`);
    card.querySelector('[data-notebook]').addEventListener('click', () => notebook.open());
    card.querySelector('[data-again]').addEventListener('click', () => {
      notebook.reset();
      loadAct(0);
    });
  }
}

window.addEventListener('resize', () => {
  game.units.forEach((u) => u.settle());
  tip.hide();
});

loadAct(0);
