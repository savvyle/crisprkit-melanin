// Check-in quiz, centered with no backdrop so the bench stays visible. The
// player picks an answer, presses Check, and once it's right, presses Next.
// (Hide 5s comes with every pop-up; see modal.js.)
//
// `ungraded`: a prediction. Any answer is fine; picking one enables Next.
// `previous`: the player's earlier prediction, shown above the options.
// `correct` as an array: select all that apply. Check greys out any wrong
// picks; it's solved once every right answer (and nothing else) is picked.
// Resolves with the first answer the player chose (or checked).
import { openModal, closeModal } from './modal.js';
import { anim, shuffle } from './util.js';

export function askQuiz({ question, correct, wrong, ungraded = false, previous = null }) {
  const multi = Array.isArray(correct);
  return new Promise((resolve) => {
    const card = openModal(`
      <div class="quiz">
        <p class="eyebrow">${ungraded ? 'Predict' : 'Check-in'}</p>
        <h2>${question}</h2>
        ${ungraded ? '<p class="quiz-sub">Make your best guess. There\'s no wrong answer yet.</p>' : ''}
        ${multi ? '<p class="quiz-sub">Select all that apply.</p>' : ''}
        ${previous ? '<p class="quiz-sub prev">You predicted: <b></b> Still think so?</p>' : ''}
        <div class="options"></div>
        <div class="quiz-foot">
          <span class="quiz-msg"></span>
          <button class="btn primary check" type="button" disabled>${ungraded ? 'Next' : 'Check'}</button>
        </div>
      </div>`, { top: true });
    card.classList.add('quiz-card');
    if (previous) card.querySelector('.prev b').textContent = previous;

    const box = card.querySelector('.options');
    const checkBtn = card.querySelector('.check');
    const rights = multi ? correct : [correct];
    const options = shuffle([...rights.map((text) => ({ text, ok: true })), ...wrong.map((text) => ({ text, ok: false }))]);
    const msg = card.querySelector('.quiz-msg');
    const shakeIt = (btn) => anim(btn, [
      { transform: 'translateX(0)' }, { transform: 'translateX(-7px)' },
      { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' },
      { transform: 'translateX(0)' },
    ], 320);
    let picked = null;
    let solved = false;
    let first = null;

    for (const opt of options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option';
      btn.textContent = opt.text;
      btn.ok = opt.ok;
      btn.addEventListener('click', () => {
        if (multi) {
          btn.classList.toggle('selected');
          msg.textContent = '';
          checkBtn.disabled = !box.querySelector('.option.selected');
          return;
        }
        box.querySelectorAll('.option').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        picked = { btn, ok: opt.ok, text: opt.text };
        checkBtn.disabled = false;
      });
      box.appendChild(btn);
    }

    checkBtn.addEventListener('click', () => {
      if (ungraded) {
        if (!picked) return;
        closeModal();
        resolve(picked.text);
        return;
      }
      if (solved) {
        closeModal();
        resolve(first);
        return;
      }
      if (multi) {
        const sel = [...box.querySelectorAll('.option.selected')];
        if (!sel.length) return;
        first ??= sel.map((b) => b.textContent).join(' / ');
        const bad = sel.filter((b) => !b.ok);
        bad.forEach((b) => {
          b.classList.remove('selected');
          b.classList.add('wrong');
          b.disabled = true;
          shakeIt(b);
        });
        const all = [...box.querySelectorAll('.option')].filter((b) => b.ok);
        if (!bad.length && all.every((b) => b.classList.contains('selected'))) {
          solved = true;
          msg.textContent = '';
          all.forEach((b) => { b.classList.remove('selected'); b.classList.add('right'); });
          box.querySelectorAll('.option').forEach((b) => { b.disabled = true; });
          checkBtn.textContent = 'Next';
        } else {
          msg.textContent = bad.length ? '' : 'Some right answers are still missing.';
          checkBtn.disabled = !box.querySelector('.option.selected');
        }
        return;
      }
      if (!picked) return;
      const { btn, ok } = picked;
      first ??= picked.text;
      btn.classList.remove('selected');
      if (ok) {
        solved = true;
        btn.classList.add('right');
        box.querySelectorAll('.option').forEach((b) => { b.disabled = true; });
        checkBtn.textContent = 'Next';
      } else {
        btn.disabled = true;
        btn.classList.add('wrong');
        picked = null;
        checkBtn.disabled = true;
        shakeIt(btn);
      }
    });
  });
}
