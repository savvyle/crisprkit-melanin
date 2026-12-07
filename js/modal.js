// One overlay for intro cards, check-ins and end cards. `top: true` drops the
// blurred backdrop so the bench stays visible behind a check-in.
//
// Every pop-up gets a "Hide 5s" button: the card (and its backdrop) fade out
// for a few seconds so the player can look at the table, then come back. A
// small pill under the storage area counts down; tapping it brings the card
// back early.
const overlay = document.getElementById('overlay');
const HIDE_SECONDS = 5;
let stopPeek = null;

// `peek: false` leaves out Hide 5s (the act intro cards don't need it).
export function openModal(html, { top = false, peek: canPeek = true } = {}) {
  stopPeek?.();
  overlay.innerHTML = '';
  overlay.classList.toggle('top', top);
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = html;
  // Put "Hide 5s" on the same row as the card's eyebrow line, so it never
  // sits on top of the question text.
  if (!canPeek) {
    overlay.appendChild(card);
    overlay.hidden = false;
    return card;
  }
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'peek';
  btn.textContent = `Hide ${HIDE_SECONDS}s`;
  btn.addEventListener('click', peek);
  const head = document.createElement('div');
  head.className = 'card-head';
  const eyebrow = card.querySelector('.eyebrow');
  if (eyebrow) { eyebrow.replaceWith(head); head.append(eyebrow, btn); } else { head.append(btn); card.prepend(head); }
  overlay.appendChild(card);
  overlay.hidden = false;
  return card;
}

export function closeModal() {
  stopPeek?.();
  overlay.hidden = true;
  overlay.innerHTML = '';
}

export const modalOpen = () => !overlay.hidden;

function peek() {
  const pill = document.createElement('button');
  pill.type = 'button';
  pill.className = 'peek-pill';
  overlay.appendChild(pill);
  overlay.classList.add('peeking');

  let left = HIDE_SECONDS;
  const render = () => { pill.textContent = `Back in ${left}s · show now`; };
  render();
  const tick = setInterval(() => {
    left -= 1;
    if (left <= 0) stopPeek();
    else render();
  }, 1000);

  stopPeek = () => {
    clearInterval(tick);
    pill.remove();
    overlay.classList.remove('peeking');
    stopPeek = null;
  };
  pill.addEventListener('click', () => stopPeek?.());
}
