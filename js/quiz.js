// Check-in quiz. Sits exactly over the storage tray so the bench stays
// visible. The player picks an answer, presses Check, and once it's right,
// presses Next. "Hide 5s" tucks the quiz away for a few seconds so the
// player can look at the storage tray, then it comes back.
import { openModal, closeModal } from './modal.js';
import { anim, shuffle } from './util.js';

const HIDE_SECONDS = 5;

export function askQuiz({ question, correct, wrong }) {
  return new Promise((resolve) => {
    const card = openModal(`
      <div class="quiz">
        <div class="quiz-head">
          <p class="eyebrow">Check-in</p>
          <button class="peek" type="button">Hide ${HIDE_SECONDS}s</button>
        </div>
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

    // Hide the quiz for a few seconds. A small pill counts down; tapping it
    // brings the quiz back early.
    const peekBtn = card.querySelector('.peek');
    peekBtn.addEventListener('click', () => {
      const overlay = card.parentElement;
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'quiz-pill';
      overlay.appendChild(pill);
      card.classList.add('peeking');

      let left = HIDE_SECONDS;
      const render = () => { pill.textContent = `Check-in returns in ${left}s · show now`; };
      render();
      const tick = setInterval(() => {
        left -= 1;
        if (left <= 0) back();
        else render();
      }, 1000);
      function back() {
        clearInterval(tick);
        pill.remove();
        card.classList.remove('peeking');
      }
      pill.addEventListener('click', back);
    });
  });
}
