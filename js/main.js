// Game controller: loads acts, checks drops against the current step,
// runs the step's animation, asks the quiz, and writes the notebook.
import { Piece, stage } from './pieces.js';
import { enableDrag } from './drag.js';
import { ART } from './art.js';
import { ease, sleep, IDLE_SECONDS, MISSES_FOR_HINT } from './util.js';
import { askQuiz } from './quiz.js';
import { openModal, closeModal } from './modal.js';
import { notebook } from './notebook.js';
import { ACTS, SLOTS, SIZE, LABEL, BENCH } from './steps.js';

const bench = document.getElementById('bench');
const hintEl = document.getElementById('hint');
const actLabel = document.getElementById('act-label');

const game = {
  actIndex: 0,
  stepIndex: 0,
  pieces: new Map(),
  busy: true,
  misses: 0,
  idleTimer: 0,
  hinting: false,

  get act() { return ACTS[this.actIndex]; },
  get step() { return this.act.steps[this.stepIndex]; },
  p(key) { return this.pieces.get(key); },

  spawn(kind, opts = {}) {
    const piece = new Piece(kind, opts);
    if (!opts.extra) this.pieces.set(kind, piece);
    if (opts.draggable) enableDrag(piece, { canDrag: () => !this.busy && !notebook.isOpen(), onDrop });
    return piece;
  },

  forget(key) {
    this.pieces.get(key)?.remove();
    this.pieces.delete(key);
  },
};
window.__game = game; // handy for debugging in the console

// ---------- acts ----------
function loadAct(i) {
  game.actIndex = i;
  game.busy = true;
  clearHint();
  clearTimeout(game.idleTimer);
  stage.querySelectorAll('.slot, .piece, .puff, .ring').forEach((el) => el.remove());
  game.pieces = new Map();

  const act = game.act;
  actLabel.textContent = `Act ${i + 1} · ${act.title}`;

  act.tray.forEach((kind, slot) => {
    const [x, y] = SLOTS[slot];
    const s = document.createElement('div');
    s.className = 'slot';
    s.style.left = `${x * 100}%`;
    s.style.top = `${y * 100}%`;
    stage.appendChild(s);
    game.spawn(kind, { pos: { x, y }, w: SIZE[kind], label: LABEL[kind], draggable: true });
  });
  act.bench.forEach((kind) => {
    const b = BENCH[kind];
    game.spawn(kind, { pos: b, w: b.w, label: LABEL[kind], z: 4 });
  });

  const card = openModal(`
    <p class="eyebrow">CRISPRkit · Act ${i + 1}</p>
    <h2>${act.title}</h2>
    <p>${act.intro}</p>
    <div class="actions"><button class="btn primary" data-go>Start</button></div>`);
  card.querySelector('[data-go]').addEventListener('click', () => {
    closeModal();
    startStep(0);
  });
}

function startStep(i) {
  game.stepIndex = i;
  game.misses = 0;
  clearHint();
  game.busy = false;
  restartIdle();
}

// ---------- drops ----------
function inRect(rect, pt, pad = 0) {
  return pt.x >= rect.left - pad && pt.x <= rect.right + pad && pt.y >= rect.top - pad && pt.y <= rect.bottom + pad;
}

function hits(target, pt, piece) {
  if (target === 'bench') return inRect(bench.getBoundingClientRect(), pt);
  const t = game.p(target);
  if (!t || t === piece) return false;
  return inRect(t.el.getBoundingClientRect(), pt, 22);
}

function onDrop(piece, pt) {
  const step = game.step;
  if ([].concat(step.piece).includes(piece.kind)) {
    const target = [].concat(step.target).find((t) => hits(t, pt, piece));
    if (target) {
      completeStep(step, piece, target);
      return;
    }
  }
  // Wrong piece or wrong place: bounce back, no message.
  const moved = Math.hypot(piece.pos.x - piece.home.x, piece.pos.y - piece.home.y) > 0.04;
  piece.goHome(450, ease.back);
  if (moved) {
    game.misses++;
    if (game.misses >= MISSES_FOR_HINT) showHint();
  }
}

async function completeStep(step, piece, target) {
  game.busy = true;
  clearHint();
  clearTimeout(game.idleTimer);

  await step.run(game, piece, target);

  if (step.quiz) {
    await sleep(300);
    await askQuiz(step.quiz);
    notebook.add({
      actId: game.act.id,
      actTitle: `Act ${game.actIndex + 1} · ${game.act.title}`,
      use: step.note?.use,
      make: step.note?.make,
      text: step.quiz.correct,
    });
  }

  if (game.stepIndex + 1 < game.act.steps.length) startStep(game.stepIndex + 1);
  else endAct();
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
  const step = game.step;
  hintEl.textContent = step.hint;
  hintEl.hidden = false;

  const piece = [].concat(step.piece).map((k) => game.p(k)).find((p) => p?.draggable);
  piece?.el.classList.add('pulse');
  const target = [].concat(step.target)[0];
  if (target === 'bench') bench.classList.add('pulse');
  else game.p(target)?.el.classList.add('pulse');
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

loadAct(0);
