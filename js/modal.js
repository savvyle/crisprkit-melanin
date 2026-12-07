// One overlay for intro cards, quizzes and end cards. `top: true` pins the
// card to the top of the screen with no backdrop, so the bench stays visible.
const overlay = document.getElementById('overlay');

export function openModal(html, { top = false } = {}) {
  overlay.innerHTML = '';
  overlay.classList.toggle('top', top);
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = html;
  overlay.appendChild(card);
  overlay.hidden = false;
  return card;
}

export function closeModal() {
  overlay.hidden = true;
  overlay.innerHTML = '';
}

export const modalOpen = () => !overlay.hidden;
