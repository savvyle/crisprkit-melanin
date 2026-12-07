// Check-in quiz, centered with no backdrop so the bench stays visible. The
// player picks an answer, presses Check, and once it's right, presses Next.
// (Hide 5s comes with every pop-up; see modal.js.)
import { openModal, closeModal } from './modal.js';
import { anim, shuffle } from './util.js';

export function askQuiz({ question, correct, wrong }) {
  return new Promise((resolve) => {
    const card = openModal(`
      <div class="quiz">
        <p class="eyebrow">Check-in</p>
        <h2>${question}</h2>
        <div class="options"></div>
        <div class="quiz-foot">
          <button class="btn primary check" type="button" disabled>Check</button>
        </div>
      </div>`, { top: true });
    card.classList.add('quiz-card');

    const box = card.querySelector('.options');
    const checkBtn = card.querySelector('.check');
    const options = shuffle([{ text: correct, ok: true }, ...wrong.map((text) => ({ text, ok: false }))]);
    let picked = null;
    let solved = false;

    for (const opt of options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option';
      btn.textContent = opt.text;
      btn.addEventListener('click', () => {
        box.querySelectorAll('.option').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        picked = { btn, ok: opt.ok };
        checkBtn.disabled = false;
      });
      box.appendChild(btn);
    }

    checkBtn.addEventListener('click', () => {
      if (solved) {
        closeModal();
        resolve();
        return;
      }
      if (!picked) return;
      const { btn, ok } = picked;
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
