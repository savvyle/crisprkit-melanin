# CRISPRkit: Melanin

A cozy, hands-on lab puzzle. Players drag molecules from the tray onto the bench to make melanin (Act 1), then use dCas9 and a guide RNA to block it (Act 2). Each step plays its animation, asks a short "What did you see?" quiz, and adds an entry to the lab notebook (the tab on the right).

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

- `js/steps.js`: both acts as data: piece → target, animation, quiz, notebook entry, hint.
- `js/main.js`: drop checking, misses/idle hints, quiz → notebook, act cards.
- `js/art.js`: SVG art for every piece.
- `js/notebook.js`, `js/quiz.js`, `js/drag.js`, `js/pieces.js`: the notebook, the quiz pop-up, dragging, and positioning.
