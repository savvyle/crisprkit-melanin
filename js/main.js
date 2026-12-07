// Game controller. One unit at a time sits on the bench. Dropping another
// unit on it either connects them (if they share a snap target) or swaps
// them. The first time each reaction happens, a quiz asks what the player
// saw, and the right answer goes into the notebook.
import { Unit, stage, spot } from './components.js';
import { attachPiece } from './drag.js';
import { ART } from './art.js';
import { ease, sleep, setSpeed } from './util.js';
import { askQuiz } from './quiz.js';
import { openModal, closeModal } from './modal.js';
import { notebook } from './notebook.js';
import { tip } from './tooltip.js';
import { ACTS } from './acts.js';
import { findSnap, REACTIONS } from './reactions.js';

const benchEl = document.getElementById('bench');
const benchHint = document.getElementById('bench-hint');
const benchDesc = document.getElementById('bench-desc');
const overlay = document.getElementById('overlay');
const actLabel = document.getElementById('act-label');

const family = (t) => (t.startsWith('enzyme') ? 'enzyme' : t);

const game = {
  actIndex: 0,
  units: [],
  _bench: null,
  get bench() { return this._bench; },
  set bench(u) {
    this._bench = u;
    benchHint.classList.toggle('off', !!u || !!this.act?.empty);
    // What's on the workspace is described along the bottom (desc may use <b>).
    if (u) benchDesc.innerHTML = u.def.desc;
    benchDesc.classList.toggle('off', !u || !!this.hideDesc);
  },
  _busy: true,
  get busy() { return this._busy; },
  set busy(v) { this._busy = v; refreshTools(); },
  history: [], // snapshots taken before each reaction (for Undo)
  notesAtStart: 0, // notebook entries before this act began (for Restart)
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
  // In acts that count tries, anything brought to the bound gene gets a
  // turn with it instead of just taking its place.
  const tryOnGene = game.act.tries && [u.type, cur.type].includes('dna_dcas9');
  const rid = findSnap(u, cur, pt) || (tryOnGene ? 'nothing' : null);
  if (rid) {
    react(rid, u, cur);
    return;
  }
  // Nothing fits: the new unit takes the bench, the old one goes back to the tray.
  miss();
  game.bench = u;
  cur.goHome(500);
  u.toBench();
}

async function react(rid, mover, bench) {
  game.history.push(snapshot(mover, bench));
  if (rid === 'nothing') miss();
  else resetHints();
  game.busy = true;
  tip.hide();

  const act = game.act;
  const gene = [mover, bench].find((x) => x.type === 'dna_dcas9');
  if (gene && act.tries) game.tried += 1;

  game.hideDesc = true; // description out of the way while products appear below
  benchDesc.classList.add('off');
  game.reacting = true; // the act menu waits until the animation is over
  refreshActMenu();
  const products = (await REACTIONS[rid](game, { mover, bench })) || [];
  game.reacting = false;
  refreshActMenu();
  lastActive = Date.now();

  const quiz = act.quizzes[rid];
  if (quiz && !game.done.has(rid)) {
    game.done.add(rid);
    await sleep(250);
    await ask(quiz);
    if (act.predict?.after === rid) await predict(act.predict);
  }
  for (const p of products) await game.takeBench(p);
  game.hideDesc = false;
  game.bench = game.bench; // refresh the description (the bench thing may have changed type)

  if (act.failOn === rid) {
    await sleep(300);
    failAct();
    return;
  }

  // Act 2 ends once the finishing reaction has happened and the player has
  // brought things to the bound gene enough times (repeats count).
  const over = act.tries
    ? game.done.has(act.finish) && game.tried >= act.tries
    : rid === act.finish && game.done.has(rid);
  if (over && !game.finished) {
    game.finished = true;
    if (act.predict) {
      await sleep(200);
      await recheck(act.predict);
    }
    endAct();
    return;
  }
  game.busy = false;
}

function note(entry) {
  notebook.add({ actId: game.act.id, actTitle: `Act ${game.actIndex + 1} · ${game.act.title}`, ...entry });
}

async function ask(quiz) {
  if (quiz.question) await askQuiz(quiz); // quizzes with only a note just go in the notebook
  // note.text: optional fuller sentence for the notebook
  note({ use: quiz.note?.use, make: quiz.note?.make, text: quiz.note?.text || quiz.correct });
}

// First time round: ungraded. Any answer moves on, and it's kept.
async function predict(quiz) {
  await sleep(200);
  game.prediction = await askQuiz({ ...quiz, ungraded: true });
  note({ text: `My prediction: ${game.prediction}` });
}

// Second time round: graded, with the earlier prediction shown.
async function recheck(quiz) {
  const first = await askQuiz({ ...quiz, previous: game.prediction });
  const verdict = game.prediction === quiz.correct ? 'My prediction was right.'
    : first === game.prediction ? 'I kept my prediction at first, then found the answer.'
      : 'I changed my mind after seeing it happen.';
  note({ use: quiz.note?.use, make: quiz.note?.make, text: `${quiz.correct} ${verdict}` });
}

// ---------- hints ----------
// After however many with nothing happening, or however many drops that don't connect, the two
// things that go together next start to glow. A real reaction clears it.
const IDLE_MS = 25000;
const MISSES = 5;
let lastActive = Date.now();
let misses = 0;
let hinted = [];

// The latest step in the act whose two parts are both on the table.
function nextPair() {
  for (const pair of [...(game.act.steps || [])].reverse()) {
    const units = pair.map((t) => game.find(t));
    if (units.every(Boolean) && units[0] !== units[1]) return units;
  }
  return null;
}

function showHint() {
  if (hinted.length) return;
  hinted = nextPair() || [];
  hinted.forEach((u) => u.addClass('hinted'));
}

function clearHint() {
  hinted.forEach((u) => { if (game.units.includes(u)) u.removeClass('hinted'); });
  hinted = [];
}

function resetHints() {
  clearHint();
  misses = 0;
  lastActive = Date.now();
}

function miss() {
  misses += 1;
  if (misses >= MISSES) showHint();
}

document.addEventListener('pointerdown', () => { lastActive = Date.now(); });
setInterval(() => {
  const quiet = !game.busy && overlay.hidden && !notebook.isOpen() && !game.finished && !game.act.empty;
  if (!quiet) { lastActive = Date.now(); return; }
  if (Date.now() - lastActive >= IDLE_MS) showHint();
}, 500);

// ---------- undo / restart (Act 2) ----------
const tools = document.getElementById('act-tools');
const undoBtn = tools.querySelector('[data-undo]');
const restartBtn = tools.querySelector('[data-restart]');

function refreshTools() {
  tools.hidden = !game.act?.tools;
  undoBtn.disabled = game.busy || !game.history?.length;
  restartBtn.disabled = game.busy;
}

// Everything needed to put the table back as it was. `mover` was in the
// player's hand when the reaction started, so it goes back to storage.
function snapshot(mover, bench) {
  return {
    units: game.units.map((u) => ({
      type: u.type, count: u.count, home: { ...u.home },
      bench: u === bench && u !== mover,
    })),
    done: [...game.done],
    tried: game.tried,
    prediction: game.prediction,
    notes: notebook.count(),
  };
}

function clearTable() {
  clearHint();
  tip.hide();
  game.units.forEach((u) => u.remove());
  game.units = [];
  game.bench = null;
  stage.querySelectorAll('.puff, .flyer').forEach((el) => el.remove());
}

function undo() {
  const s = game.history.pop();
  if (!s || game.busy) return;
  clearTable();
  resetHints();
  for (const d of s.units) {
    const u = game.makeUnit(d.type);
    u.home = d.home;
    if (d.count) u.setCount(d.count);
    if (d.bench) { u.at = 'bench'; game.bench = u; u.setZ(8); }
    u.settle();
  }
  game.done = new Set(s.done);
  game.tried = s.tried;
  game.prediction = s.prediction;
  notebook.truncate(s.notes);
  refreshTools();
}

function restart() {
  if (game.busy && !game.failed) return;
  closeModal();
  notebook.truncate(game.notesAtStart);
  loadAct(game.actIndex, { intro: false });
}

undoBtn.addEventListener('click', undo);
restartBtn.addEventListener('click', restart);

// Act 2: the player made melanin, so the gene wasn't blocked.
function failAct() {
  game.failed = true;
  game.busy = true;
  const card = openModal(`
    <p class="eyebrow">Act 2 · Try again</p>
    <h2>Melanin was made</h2>
    <p>You didn't block melanin production. The tyrosinase gene was copied into mRNA, and the cell had everything it needed to make melanin.</p>
    <div class="actions"><button class="btn primary" data-restart>Restart Act 2</button></div>`);
  card.querySelector('[data-restart]').addEventListener('click', restart);
}

// ---------- act menu (top right) ----------
const actBtn = document.getElementById('act-btn');
const actMenu = document.getElementById('act-menu');

// Only developers can jump between acts; players go through them in order.
function refreshActMenu() {
  const dev = game.role === 'developer';
  actBtn.classList.toggle('locked', !dev);
  actBtn.disabled = !dev || !!game.reacting;
  if (actBtn.disabled) closeActMenu();
}

function openActMenu() {
  actMenu.innerHTML = '';
  ACTS.forEach((a, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitem');
    if (i === game.actIndex) b.className = 'current';
    b.innerHTML = `<span class="num">Act ${i + 1}</span><span></span>${a.empty ? '<span class="soon">soon</span>' : ''}`;
    b.children[1].textContent = a.title;
    b.addEventListener('click', () => {
      closeActMenu();
      goToAct(i);
    });
    actMenu.appendChild(b);
  });
  actMenu.hidden = false;
  actBtn.setAttribute('aria-expanded', 'true');
}

function closeActMenu() {
  actMenu.hidden = true;
  actBtn.setAttribute('aria-expanded', 'false');
}

actBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (actMenu.hidden) openActMenu();
  else closeActMenu();
});
document.addEventListener('pointerdown', (e) => {
  if (!actMenu.hidden && !actMenu.contains(e.target) && !actBtn.contains(e.target)) closeActMenu();
});

// Jump to any act. This act's notebook entries stay; everything on the
// table is reset.
function goToAct(i) {
  closeModal();
  notebook.close();
  loadAct(i);
}

// ---------- acts ----------
function loadAct(i, { intro = true } = {}) {
  game.actIndex = i;
  game.history = [];
  game.hideDesc = false;
  resetHints();
  game.tried = 0; // times something was brought to the bound gene
  game.failed = false;
  game.prediction = null;
  game.busy = true;
  game.done = new Set();
  game.finished = false;
  clearTable();

  const act = game.act;
  actLabel.textContent = `Act ${i + 1} · ${act.title}`;
  act.start.forEach((type) => game.makeUnit(type));
  game.notesAtStart = notebook.count();
  if (!intro) { game.busy = false; return; }

  if (act.empty) {
    const card = openModal(`
      <p class="eyebrow">CRISPRkit · Act ${i + 1}</p>
      <h2>${act.title}</h2>
      <p>${act.intro}</p>
      <div class="actions"><button class="btn primary" data-pick>Choose another act</button></div>`, { peek: false });
    card.querySelector('[data-pick]').addEventListener('click', (e) => {
      e.stopPropagation();
      openActMenu();
    });
    return;
  }

  const card = openModal(`
    <p class="eyebrow">CRISPRkit · Act ${i + 1}</p>
    <h2>${act.title}</h2>
    <p>${act.intro}</p>
    <p class="tip-line">Tap or hover over anything to learn what it does.</p>
    <div class="actions"><button class="btn primary" data-go>Start</button></div>`, { peek: false });
  card.querySelector('[data-go]').addEventListener('click', () => {
    closeModal();
    game.busy = false;
  });
}

// ---------- end cards ----------
function endAct() {
  game.busy = true;
  const pile = ART.melanin().repeat(3);

  if (game.actIndex === 0) {
    const card = openModal(`
      <p class="eyebrow">Act 1 complete</p>
      <h2>Melanin made!</h2>
      <div class="pile">${pile}</div>
      <div class="actions">
        <button class="btn ghost" data-notebook>Review notebook</button>
        <button class="btn primary" data-next>Go to Act 2</button>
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

// ---------- start page: player or developer ----------
const ROLES = {
  player: { speed: 1 },
  developer: { speed: 5 },
};

function chooseRole() {
  game.busy = true;
  actLabel.textContent = '';
  const card = openModal(`
    <p class="eyebrow">CRISPRkit · Melanin</p>
    <h2>Who's playing?</h2>
    <div class="roles">
      <button class="role" type="button" data-role="player">
        <b>Player</b><span>Play the acts in order, at normal speed.</span>
      </button>
      <button class="role" type="button" data-role="developer">
        <b>Developer</b><span>Jump to any act from the top right. Animations run 5× faster.</span>
      </button>
    </div>`, { peek: false });
  card.querySelectorAll('[data-role]').forEach((btn) => btn.addEventListener('click', () => {
    game.role = btn.dataset.role;
    setSpeed(ROLES[game.role].speed);
    refreshActMenu();
    loadAct(0);
  }));
}

refreshActMenu();
chooseRole();
