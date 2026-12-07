# CRISPRkit: Melanin

A cozy, hands-on lab puzzle. Players drag molecules from the tray onto the bench to make melanin (Act 1), then use dCas9 and a guide RNA to block it (Act 2).

One thing sits on the bench at a time. Dropping something onto it connects the two if they share a snap target (e.g. Cu⁺ into tyrosinase); otherwise the new thing takes the bench and the old one goes back to the tray. Connected pieces move as one unit. The first time each reaction happens, a "What did you see?" quiz pops up at the top, and the right answer is written into the lab notebook (the tab at the bottom right). Tap or hover over anything for a short description.

## Run it

It's plain HTML/CSS/JS with no build step. Serve the folder, since browsers won't load ES modules from `file://`:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Testing helpers

- `?speed=3` runs every animation 3× faster.
- `?idle=5` shows the hint after 5 s idle instead of 40 s.
- `window.__game` in the console exposes the game state.

## Where things live

- `js/units.js`: every unit type (its pieces, label, description) and how units are laid out and moved.
- `js/reactions.js`: snap targets (what connects to what) and the animation for each reaction.
- `js/acts.js`: what each act starts with, where things live in the tray, quizzes, notebook entries and hints.
- `js/main.js`: the bench rules (connect or swap), quizzes → notebook, hints, act cards.
- `js/art.js`: SVG art for every piece.
- `js/notebook.js`, `js/quiz.js`, `js/tooltip.js`, `js/drag.js`: the notebook, the quiz pop-up, descriptions, and dragging.
