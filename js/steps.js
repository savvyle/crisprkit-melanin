// The two acts, as ordered steps. Each step says which piece goes onto which
// target, what plays when it snaps, the quiz that follows, the notebook entry,
// and the hint shown after 6 misses or 40 s idle.
import { stage } from './pieces.js';
import { DNA_TARGET } from './art.js';
import { anim, ease, lerp, clamp, sleep, tween } from './util.js';

// Tray slot centers (fractions of the stage).
export const SLOTS = [
  [0.19, 0.155], [0.5, 0.155], [0.81, 0.155],
  [0.19, 0.315], [0.5, 0.315], [0.81, 0.315],
];

// Piece widths in the tray (fraction of stage width).
export const SIZE = {
  dna: 0.26, polymerase: 0.16, ribosome: 0.18, cu: 0.14,
  tyrosine: 0.09, grna: 0.24, dcas9: 0.17,
};

export const LABEL = {
  dna: 'tyrosinase gene', polymerase: 'RNA polymerase', ribosome: 'ribosome',
  cu: 'Cu⁺', tyrosine: 'tyrosine', grna: 'gRNA', dcas9: 'dCas9',
  mrna: 'mRNA', enzyme: 'tyrosinase (inactive)', melanin: 'melanin',
};

// Where things sit on the bench.
export const BENCH = {
  dna: { x: 0.5, y: 0.53, w: 0.88 },
  mrna: { x: 0.5, y: 0.655, w: 0.7 },
  enzyme: { x: 0.5, y: 0.825, w: 0.3 },
};

const ON_DNA_W = 0.17; // width of polymerase / dCas9 while sitting on the DNA
const DCAS9_LOCK_X = BENCH.dna.x - BENCH.dna.w / 2 + (((DNA_TARGET[0] + DNA_TARGET[1]) / 2) / 320) * BENCH.dna.w;

// ---------- little animations ----------
const squash = (p) => anim(p.body, [
  { transform: 'scale(1,1)' }, { transform: 'scale(1.14,0.86)' },
  { transform: 'scale(0.94,1.06)' }, { transform: 'scale(1,1)' },
], 380);

const pop = (p) => anim(p.body, [
  { transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' },
], 420);

const wobble = (p) => anim(p.body, [
  { transform: 'rotate(0)' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(8deg)' },
  { transform: 'rotate(-5deg)' }, { transform: 'rotate(0)' },
], 600);

const shake = (p, times = 3) => anim(p.body, [
  { transform: 'translateX(0)' }, { transform: 'translateX(-7%)' },
  { transform: 'translateX(6%)' }, { transform: 'translateX(-4%)' }, { transform: 'translateX(0)' },
], 280, { iterations: times });

function fx(cls, pos, html = '') {
  const el = document.createElement('div');
  el.className = cls;
  el.innerHTML = html;
  el.style.left = `${pos.x * 100}%`;
  el.style.top = `${pos.y * 100}%`;
  stage.appendChild(el);
  return el;
}

async function ring(pos, w) {
  const el = fx('ring', pos);
  el.style.width = `${w * 100}%`;
  await anim(el, [{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 1 },
    { transform: 'translate(-50%,-50%) scale(1.5)', opacity: 0 }], 600, { easing: 'ease-out' });
  el.remove();
}

async function puff(pos, text = '?') {
  const el = fx('puff', { x: pos.x + 0.06, y: pos.y - 0.05 }, text);
  await anim(el, [{ transform: 'translate(-50%,-30%)', opacity: 0 },
    { transform: 'translate(-50%,-60%)', opacity: 1, offset: 0.3 },
    { transform: 'translate(-50%,-140%)', opacity: 0 }], 1100, { easing: 'ease-out' });
  el.remove();
}

// Open the rungs of the DNA near stage-x `sx` (null closes it again).
function dnaOpen(dna, sx) {
  const left = dna.pos.x - dna.w / 2;
  const svgX = sx == null ? null : ((sx - left) / dna.w) * 320;
  dna.qa('.rung').forEach((r) => {
    const open = svgX != null && Math.abs(Number(r.dataset.x) - svgX) < 26;
    r.style.opacity = open ? 0.08 : 1;
  });
}

// ---------- acts ----------
export const ACTS = [
  {
    id: 'act1',
    title: 'Making melanin',
    intro: 'Here is everything a pigment cell uses to make melanin. Put the pieces together in the right order.',
    tray: ['dna', 'polymerase', 'ribosome', 'cu', 'tyrosine'],
    bench: [],
    steps: [
      {
        piece: 'dna',
        target: 'bench',
        hint: 'Start by putting the tyrosinase gene on the bench.',
        async run(g, dna) {
          dna.el.style.zIndex = 4;
          await dna.moveTo(BENCH.dna, BENCH.dna.w, 500, ease.out);
          dna.setHome();
          dna.setDraggable(false);
          await squash(dna);
        },
      },
      {
        piece: 'polymerase',
        target: 'dna',
        hint: 'Something has to read the gene. Try the RNA polymerase on the DNA.',
        note: { use: ['polymerase', 'dna'], make: ['mrna'] },
        quiz: {
          question: 'What did RNA polymerase just do?',
          correct: 'RNA polymerase copied the gene into mRNA.',
          wrong: [
            'RNA polymerase built the tyrosinase enzyme.',
            'RNA polymerase cut the DNA in half.',
            'RNA polymerase turned tyrosine into melanin.',
          ],
        },
        async run(g, pol) {
          const dna = g.p('dna');
          const y = BENCH.dna.y;
          const [x0, x1] = [0.12, 0.88];
          pol.hideLabel();
          pol.el.style.zIndex = 12;
          await pol.moveTo({ x: x0, y }, ON_DNA_W, 300, ease.out);
          await squash(pol);

          const mrna = g.spawn('mrna', { pos: BENCH.mrna, w: BENCH.mrna.w, label: LABEL.mrna, z: 5 });
          mrna.hideLabel();
          const grow = mrna.q('.grow');
          const m0 = BENCH.mrna.x - BENCH.mrna.w / 2;
          await tween(2800, (t) => {
            pol.pos.x = lerp(x0, x1, t);
            pol.place();
            dnaOpen(dna, pol.pos.x);
            grow.setAttribute('width', clamp((pol.pos.x - m0) / BENCH.mrna.w, 0, 1) * 300);
          }, ease.linear);
          dnaOpen(dna, null);
          mrna.showLabel();
          await pol.goHome(600);
          pol.el.style.zIndex = 10;
          pol.showLabel();
        },
      },
      {
        piece: 'ribosome',
        target: 'mrna',
        hint: 'The mRNA is a message. What reads messages and builds proteins?',
        note: { use: ['ribosome', 'mrna'], make: ['enzyme'] },
        quiz: {
          question: 'What did the ribosome just do?',
          correct: 'The ribosome read the mRNA and built the tyrosinase enzyme.',
          wrong: [
            'The ribosome copied the DNA into mRNA.',
            'The ribosome turned tyrosine into melanin.',
            'The ribosome switched the enzyme on with copper.',
          ],
        },
        async run(g, rib) {
          const y = BENCH.mrna.y;
          rib.hideLabel();
          rib.el.style.zIndex = 12;
          await rib.moveTo({ x: 0.2, y }, 0.17, 300, ease.out);
          await squash(rib);

          const enz = g.spawn('enzyme', { pos: BENCH.enzyme, w: BENCH.enzyme.w, label: LABEL.enzyme, z: 6 });
          enz.hideLabel();
          const chain = enz.q('.chain');
          const fold = enz.q('.fold');
          const beads = [...enz.qa('.bead')];
          chain.style.opacity = 1;
          fold.style.opacity = 0;
          beads.forEach((b) => { b.style.opacity = 0; });

          await tween(2800, (t) => {
            rib.pos.x = lerp(0.2, 0.8, t);
            rib.place();
            beads.forEach((b, i) => { b.style.opacity = i < t * beads.length ? 1 : 0; });
          }, ease.linear);

          // fold the chain up into the enzyme
          await tween(900, (t) => {
            chain.style.opacity = 1 - t;
            fold.style.opacity = t;
            const s = lerp(0.6, 1, t);
            fold.setAttribute('transform', `translate(60 50) rotate(${(1 - t) * -50}) scale(${s}) translate(-60 -50)`);
          }, ease.out);
          enz.showLabel();
          await pop(enz);
          await rib.goHome(600);
          rib.el.style.zIndex = 10;
          rib.showLabel();
        },
      },
      {
        piece: 'cu',
        target: 'enzyme',
        hint: 'Tyrosinase needs copper before it can work.',
        note: { use: ['cu', 'enzyme'], make: ['enzyme+'] },
        quiz: {
          question: 'Why did the enzyme change?',
          correct: 'Copper ions (Cu⁺) switched tyrosinase on.',
          wrong: [
            'Copper ions turned into melanin.',
            'Copper ions cut the enzyme into pieces.',
            'Copper ions made a new copy of the gene.',
          ],
        },
        async run(g, cu) {
          const enz = g.p('enzyme');
          cu.hideLabel();
          await cu.moveTo(enz.pos, 0.07, 500, ease.inOut);
          await cu.fade(0, 220);
          g.forget('cu');
          enz.el.classList.add('active');
          enz.setLabel('tyrosinase (active)');
          await pop(enz);
          await ring(enz.pos, enz.w);
        },
      },
      {
        piece: 'tyrosine',
        target: 'enzyme',
        hint: 'Active tyrosinase is ready. Give it something to work on.',
        note: { use: ['tyrosine', 'enzyme+'], make: ['melanin'] },
        quiz: {
          question: 'What did active tyrosinase do?',
          correct: 'Active tyrosinase turned tyrosine into melanin.',
          wrong: [
            'Tyrosinase turned melanin back into tyrosine.',
            'Tyrosinase copied the gene into mRNA.',
            'Tyrosinase broke the copper ions apart.',
          ],
        },
        async run(g, tyr) {
          const enz = g.p('enzyme');
          const spots = [{ x: 0.8, y: 0.8 }, { x: 0.875, y: 0.845 }, { x: 0.795, y: 0.875 }];
          tyr.hideLabel();

          const convert = async (t, i) => {
            await t.moveTo(enz.pos, 0.05, 550, ease.inOut);
            await t.fade(0, 180);
            t.remove();
            pop(enz);
            const m = g.spawn('melanin', { pos: enz.pos, w: 0.075, z: 7, extra: true, label: i === 0 ? LABEL.melanin : '' });
            await m.moveTo(spots[i], 0.075, 550, ease.out);
          };

          g.pieces.delete('tyrosine');
          await convert(tyr, 0);
          for (let i = 1; i < 3; i++) {
            const t = g.spawn('tyrosine', { pos: { x: 0.08, y: BENCH.enzyme.y }, w: 0.07, extra: true });
            t.el.style.opacity = 0;
            await t.fade(1, 200);
            await convert(t, i);
          }
        },
      },
    ],
  },

  {
    id: 'act2',
    title: 'Blocking with dCas9',
    intro: 'dCas9 is a Cas9 protein that has been changed so it can\'t cut DNA. Can you stop this cell from making melanin, without cutting the gene?',
    tray: ['grna', 'dcas9', 'polymerase', 'ribosome', 'cu', 'tyrosine'],
    bench: ['dna'],
    steps: [
      {
        piece: ['grna', 'dcas9'],
        target: ['dcas9', 'grna'],
        hint: 'dCas9 can\'t find the gene on its own. Give it a guide.',
        note: { use: ['grna', 'dcas9'], make: ['dcas9+'] },
        quiz: {
          question: 'What is the gRNA\'s job?',
          correct: 'The gRNA guides dCas9 to a matching DNA sequence.',
          wrong: [
            'The gRNA cuts the DNA.',
            'The gRNA is read by the ribosome to make tyrosinase.',
            'The gRNA turns tyrosine into melanin.',
          ],
        },
        async run(g, piece) {
          const d = g.p('dcas9');
          const r = g.p('grna');
          if (piece === d) await d.goHome(300);
          r.hideLabel();
          await r.moveTo(d.pos, 0.09, 500, ease.inOut);
          await r.fade(0, 200);
          g.forget('grna');
          d.el.classList.add('loaded');
          d.setLabel('dCas9 + gRNA');
          await squash(d);
        },
      },
      {
        piece: 'dcas9',
        target: 'dna',
        hint: 'dCas9 is carrying its guide now. Put it on the gene.',
        note: { use: ['dcas9+', 'dna'] },
        quiz: {
          question: 'What did dCas9 just do to the gene?',
          correct: 'dCas9 found its matching sequence and held on, without cutting the DNA.',
          wrong: [
            'dCas9 cut the tyrosinase gene in half.',
            'dCas9 copied the gene into mRNA.',
            'dCas9 deleted the tyrosinase gene.',
          ],
        },
        async run(g, d) {
          const dna = g.p('dna');
          const y = BENCH.dna.y;
          d.hideLabel();
          d.setDraggable(false);
          d.el.style.zIndex = 12;
          await d.moveTo({ x: 0.84, y }, ON_DNA_W, 400, ease.out);
          // scan along the DNA, checking for a match
          await d.moveTo({ x: 0.68, y }, ON_DNA_W, 700);
          await wobble(d);
          await d.moveTo({ x: 0.54, y }, ON_DNA_W, 600);
          await wobble(d);
          await d.moveTo({ x: DCAS9_LOCK_X, y }, ON_DNA_W, 500, ease.out);
          dna.el.classList.add('bound');
          d.setHome();
          await squash(d);
          await ring(d.pos, d.w);
        },
      },
      {
        piece: 'polymerase',
        target: 'dna',
        hint: 'Now try to copy the gene, just like in Act 1.',
        note: { use: ['polymerase', 'dcas9+'], make: ['mrna!x'] },
        quiz: {
          question: 'Why was no mRNA made this time?',
          correct: 'dCas9 blocked RNA polymerase from moving along the gene.',
          wrong: [
            'RNA polymerase needed copper first.',
            'The gene was cut, so there was nothing to copy.',
            'The ribosome was in the way.',
          ],
        },
        async run(g, pol) {
          const dna = g.p('dna');
          const d = g.p('dcas9');
          const y = BENCH.dna.y;
          const stopX = DCAS9_LOCK_X - ON_DNA_W + 0.02;
          pol.hideLabel();
          pol.el.style.zIndex = 12;
          await pol.moveTo({ x: 0.12, y }, ON_DNA_W, 300, ease.out);
          await squash(pol);
          await tween(1000, (t) => {
            pol.pos.x = lerp(0.12, stopX, t);
            pol.place();
            dnaOpen(dna, pol.pos.x);
          }, ease.out);
          await Promise.all([shake(pol, 3), sleep(150).then(() => wobble(d))]);
          await sleep(250);
          await puff(pol.pos, '!');
          dnaOpen(dna, null);
          await pol.goHome(650);
          pol.el.style.zIndex = 10;
          pol.showLabel();
        },
      },
      {
        piece: ['ribosome', 'cu', 'tyrosine'],
        target: ['dna', 'bench'],
        hint: 'Try the ribosome, copper or tyrosine on the bench. Is there anything for them to work on?',
        note: { use: ['ribosome', 'cu', 'tyrosine'], make: ['melanin!x'] },
        quiz: {
          question: 'Predict: what happens to melanin production now?',
          correct: 'No melanin is made: no mRNA means no tyrosinase enzyme.',
          wrong: [
            'More melanin is made, because dCas9 speeds up the gene.',
            'Melanin is still made, because tyrosine is still there.',
            'Melanin is made, but it comes out a different color.',
          ],
        },
        async run(g, piece) {
          await wobble(piece);
          await puff(piece.pos, '?');
          await piece.goHome(500);
        },
      },
    ],
  },
];
