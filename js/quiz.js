// Check-in quiz, centered with no backdrop so the bench stays visible. The
// player picks an answer, presses Check, and once it's right, presses Next.
// (Hide 5s comes with every pop-up; see modal.js.)
//
// `ungraded`: a prediction. Any answer is fine; picking one enables Next.
// `previous`: the player's earlier prediction, shown above the options.
// Resolves with the first answer the player chose (or checked).
import { openModal, closeModal } from './modal.js';
import { anim, shuffle } from './util.js';

export function askQuiz({ question, correct, wrong, ungraded = false, previous = null }) {
  return new Promise((resolve) => {
    const card = openModal(`
      <div class="quiz">
        <p class="eyebrow">${ungraded ? 'Predict' : 'Check-in'}</p>
        <h2>${question}</h2>
        ${ungraded ? '<p class="quiz-sub">Make your best guess. There\'s no wrong answer yet.</p>' : ''}
        ${previous ? '<p class="quiz-sub prev">You predicted: <b></b> Still think so?</p>' : ''}
        <div class="options"></div>
        <div class="quiz-foot">
          <button class="btn primary check" type="button" disabled>${ungraded ? 'Next' : 'Check'}</button>
        </div>
      </div>`, { top: true });
    card.classList.add('quiz-card');
    if (previous) card.querySelector('.prev b').textContent = previous;

    const box = card.querySelector('.options');
    const checkBtn = card.querySelector('.check');
    const options = shuffle([{ text: correct, ok: true }, ...wrong.map((text) => ({ text, ok: false }))]);
    let picked = null;
    let solved = false;
    let first = null;

    for (const opt of options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option';
      btn.textContent = opt.text;
      btn.addEventListener('click', () => {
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
        anim(btn, [
          { transform: 'translateX(0)' }, { transform: 'translateX(-7px)' },
          { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' },
          { transform: 'translateX(0)' },
        ], 320);
      }
    });
  });
}
