# CRISPRkit: Melanin 

A cozy, hands-on lab puzzle. Players drag molecules from the tray onto the bench to make melanin (Act 1), then use dCas9 and a guide RNA to block it (Act 2).

One thing sits on the bench at a time. Dropping something onto it connects the two if they share a snap target (e.g. Cu⁺ into tyrosinase); otherwise the new thing takes the bench and the old one goes back to the tray. Connected pieces move as one unit. The first time each reaction happens, a "What did you see?" quiz pops up at the top, and the right answer is written into the lab notebook (the tab at the bottom right). Tap or hover over anything for a short description.


## Run it

It's plain HTML/CSS/JS with no build step. Serve the folder, since browsers won't load ES modules from `file://`:
```bash
python3 dev_server.py
```
Then open http://localhost:8000.


## Where things live

- `js/main.js`: start page and roles, workspace rules (connect, swap, bump), check-ins → notebook, hints, Undo/Restart, act menu, act cards.
- `js/acts.js`: what each act starts with, where things live in storage, the order of steps, check-ins, the prediction, and notebook entries.
- `js/components.js`: every unit type (its pieces, label, description) and how units are laid out and moved.
- `js/reactions.js`: snap targets (what connects to what) and the animation for each reaction.
- `js/art.js`: SVG art for every piece.
- `js/notebook.js`, `js/quiz.js`, `js/tooltip.js`, `js/drag.js`: the notebook, the quiz pop-up, descriptions, and dragging.
