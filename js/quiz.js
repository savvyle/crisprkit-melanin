// "What did you see?" pop-up. Resolves once the player picks the right answer.
import { openModal, closeModal } from './modal.js';
import { anim, shuffle, sleep } from './util.js';

export function askQuiz({ question, correct, wrong }) {
  return new Promise((resolve) => {
    const card = openModal(`
      <div class="quiz">
        <p class="eyebrow">What did you see?</p>
        <h2>${question}</h2>
        <div class="options"></div>
      </div>`, { top: true });
    const box = card.querySelector('.options');
    const options = shuffle([{ text: correct, ok: true }, ...wrong.map((text) => ({ text, ok: false }))]);

    for (const opt of options) {
      const btn = document.createElement('button');
      btn.className = 'option';
      btn.textContent = opt.text;
      btn.addEventListener('click', async () => {
        if (opt.ok) {
          box.querySelectorAll('button').forEach((b) => { b.disabled = true; });
          btn.classList.add('right');
          await sleep(750);
          closeModal();
          resolve();
        } else {
          btn.disabled = true;
          btn.classList.add('wrong');
          anim(btn, [
            { transform: 'translateX(0)' }, { transform: 'translateX(-7px)' },
            { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' },
            { transform: 'translateX(0)' },
          ], 320);
        }
      });
      box.appendChild(btn);
    }
  });
}
