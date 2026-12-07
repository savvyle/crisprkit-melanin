# CRISPRkit: Melanin

A cozy, hands-on lab puzzle for high school biology. Players drag molecules from storage onto the workspace to see how a pigment cell makes melanin, then use dCas9 and a guide RNA to stop it, without cutting the gene. It runs in the browser with touch or mouse, in a portrait layout.

## How it plays

- **Start page.** Choose **Player** (acts in order, normal speed) or **Developer** (jump to any act from the act name at the top right; animations run 5× faster).
- **Storage and workspace.** Storage is the box at the top; the workspace is the space below it. One thing sits on the workspace at a time. When it's empty, it says "Drag objects to the workspace below to see how they interact."
- **Connect or swap.** Dropping something onto the workspace thing connects them if they fit (e.g. Cu⁺ into tyrosinase) and the reaction plays by itself. Otherwise the new thing takes the workspace and the old one goes back to storage. Connected pieces move as one unit.
- **Products.** After a reaction, the new thing (mRNA, enzyme, melanin…) takes the workspace and what was there goes back to storage.
- **Descriptions.** Hover over or tap anything to see what it does. Whatever is on the workspace is also described along its bottom.
- **Check-ins.** The first time each reaction happens, a check-in asks what happened. Tapping an option selects it, Check grades it (wrong answers grey out and shake), and Next moves on. Some check-ins are "select all that apply". Every pop-up except the act intros has a **Hide 5s** button to peek at the table.
- **Notebook.** Each step is written into the lab notebook (the tab at the bottom right), with small pictures of what was used and made. Tap an act's heading to collapse it.
- **Hints.** After a stretch of no activity, or several drops that don't connect, the two things that go together next glow.

### Acts

1. **Making melanin.** Gene + RNA polymerase → mRNA; mRNA + ribosome → tyrosinase; tyrosinase + Cu⁺ → active tyrosinase; active tyrosinase + tyrosine → melanin.
2. **Blocking with dCas9.** gRNA + dCas9 → dCas9 + gRNA (a notebook entry, no check-in); dCas9 + gRNA scans the gene, the DNA unwinds, and the guide pairs with it.
   - Right after binding, the player makes an ungraded prediction about melanin.
   - RNA polymerase then runs into dCas9 and can't get past.
   - The player has to bring things to the bound gene 3 times (repeats count, and RNA polymerase must be one of them). Then the prediction is asked again, graded, showing the earlier answer.
   - Making melanin instead ends with "Melanin was still made" and a restart.
   - **Undo** (steps back one reaction) and **Restart** sit at the bottom left.
3. **Cas9 vs dCas9.** Not built yet (shows a "still being built" card).
4. **Putting it all together.** Not built yet.

## Run it

It's plain HTML/CSS/JS with no build step. Serve the folder, since browsers won't load ES modules from `file://`. The included server turns off caching so edits show up on reload:

```bash
python3 dev_server.py
```

Then open http://localhost:8000.

## Tuning

- **Animation speed:** set per role in `ROLES` near the bottom of `js/main.js`. Adding `?speed=N` to the URL overrides it for both roles.
- **Hint timing:** `IDLE_MS` (milliseconds with nothing happening) and `MISSES` (drops that don't connect) in the hints section of `js/main.js`. The glow's pulse length is in `.piece.hinted .body` in `css/style.css`.
- **Descriptions:** the `desc` of each type in `js/components.js`. Wrap words in `<b>…</b>` to bold them.
- **Check-ins and notebook text:** `js/acts.js`. A `correct` list (instead of one string) makes a "select all that apply" check-in; a quiz with only a `note` writes to the notebook without asking.
- `window.__game` in the console exposes the game state.

## Where things live

- `js/main.js`: start page and roles, workspace rules (connect, swap, bump), check-ins → notebook, hints, Undo/Restart, act menu, act cards.
- `js/acts.js`: what each act starts with, where things live in storage, the order of steps, check-ins, the prediction, and notebook entries.
- `js/components.js`: every unit type (its pieces, label, description) and how units are laid out and moved.
- `js/reactions.js`: snap targets (what connects to what) and the animation for each reaction.
- `js/art.js`: SVG art for every piece, including the DNA unwinding under dCas9.
- `js/quiz.js`: check-ins (single answer, select all that apply, and ungraded predictions).
- `js/modal.js`: pop-up cards and Hide 5s.
- `js/notebook.js`, `js/tooltip.js`, `js/drag.js`, `js/util.js`: the notebook, descriptions, dragging, and timing helpers.
- `dev_server.py`: a local server that never caches.
