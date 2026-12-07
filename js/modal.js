// One overlay for intro cards, quizzes and end cards.
const overlay = document.getElementById('overlay');

export function openModal(html) {
  overlay.innerHTML = '';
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
