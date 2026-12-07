// Snap targets and what happens when two units meet on the bench.
//
// Every unit type lists the snap targets it offers: a point on it, which
// unit type that point accepts, and the reaction that runs. When something
// is dropped on the bench unit, the closest matching target wins; if the
// bench unit has none, the dropped unit's own targets are checked. No
// match means the dropped unit replaces the bench unit.
import { stage, DCAS9_DX, DNA_START, DNA_END, benchScale } from './components.js';
import { ART, DNA_TARGET, setBubble } from './art.js';
import { anim, ease, lerp, clamp, sleep, tween } from './util.js';

const P = (x, y = 0) => ({ x, y });

export const TARGETS = {
  dna: [
    { at: P(DNA_START), accepts: 'polymerase', r: 'transcribe' },
    { at: P(DCAS9_DX), accepts: 'dcas9_grna', r: 'bind' },
  ],
  dna_dcas9: [{ at: P(DNA_START), accepts: 'polymerase', r: 'block' }],
  mrna: [{ at: P(-0.3), accepts: 'ribosome', r: 'translate' }],
  enzyme: [{ at: P(0), accepts: 'cu', r: 'activate' }],
  enzyme_active: [{ at: P(0), accepts: 'tyrosine', r: 'catalyze' }],
  dcas9: [{ at: P(0), accepts: 'grna', r: 'load' }],
  dcas9_grna: [{ at: P(0), accepts: 'dna', r: 'bind' }],
  grna: [{ at: P(0), accepts: 'dcas9', r: 'load' }],
  polymerase: [
    { at: P(0), accepts: 'dna', r: 'transcribe' },
    { at: P(0), accepts: 'dna_dcas9', r: 'block' },
  ],
  ribosome: [{ at: P(0), accepts: 'mrna', r: 'translate' }],
  cu: [{ at: P(0), accepts: 'enzyme', r: 'activate' }],
  tyrosine: [{ at: P(0), accepts: 'enzyme_active', r: 'catalyze' }],
};

// Which reaction (if any) happens when `mover` is dropped at `pt` (page px)
// onto `bench`.
export function findSnap(mover, bench, pt) {
  const r = stage.getBoundingClientRect();
  const dist = (t) => {
    const p = bench.toStage(t.at);
    return Math.hypot(r.left + p.x * r.width - pt.x, r.top + p.y * r.height - pt.y);
  };
  const onBench = (TARGETS[bench.type] || [])
    .filter((t) => t.accepts === mover.type)
    .sort((a, b) => dist(a) - dist(b));
  if (onBench.length) return onBench[0].r;
  return (TARGETS[mover.type] || []).find((t) => t.accepts === bench.type)?.r || null;
}

// ---------- little animations ----------
const body = (u, kind) => (kind ? u.el(kind) : u.els()[0]).querySelector('.body');

const squash = (u, kind) => anim(body(u, kind), [
  { transform: 'scale(1,1)' }, { transform: 'scale(1.14,0.86)' },
  { transform: 'scale(0.94,1.06)' }, { transform: 'scale(1,1)' },
], 380);

export const pop = (u, kind) => anim(body(u, kind), [
  { transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' },
], 420);

const wobble = (u, kind) => anim(body(u, kind), [
  { transform: 'rotate(0)' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(8deg)' },
  { transform: 'rotate(-5deg)' }, { transform: 'rotate(0)' },
], 600);

const shake = (u, times = 3) => anim(body(u), [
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

async function puff(pos, text) {
  const el = fx('puff', { x: pos.x + 0.06, y: pos.y - 0.05 }, text);
  await anim(el, [{ transform: 'translate(-50%,-30%)', opacity: 0 },
    { transform: 'translate(-50%,-60%)', opacity: 1, offset: 0.3 },
    { transform: 'translate(-50%,-140%)', opacity: 0 }], 1100, { easing: 'ease-out' });
  el.remove();
}

// Open the DNA rungs around stage-x `sx` (null closes them again).
// Stage-x (fraction of stage width) -> x in the DNA's svg units.
function dnaSvgX(u, sx) {
  const r = u.el('dna').getBoundingClientRect();
  const s = stage.getBoundingClientRect();
  return ((s.left + sx * s.width - r.left) / r.width) * 320;
}

function dnaOpen(u, sx) {
  const el = u.el('dna');
  const svgX = sx == null ? null : dnaSvgX(u, sx);
  el.querySelectorAll('.rung').forEach((rung) => {
    const open = svgX != null && Math.abs(Number(rung.dataset.x) - svgX) < 26;
    rung.style.opacity = open ? 0.08 : 1;
  });
}

// Split a pair into the "base" (stays on the bench) and the "helper".
async function roles(g, mover, bench, baseType) {
  const base = mover.type === baseType ? mover : bench;
  const helper = base === mover ? bench : mover;
  helper.at = null;
  helper.setZ(12);
  helper.showLabel(false);
  await g.putOnBench(base);
  return { base, helper };
}

async function helperHome(u) {
  await u.goHome(600);
  u.showLabel(true);
}

// ---------- reactions ----------
export const REACTIONS = {
  // RNA polymerase reads the gene and an mRNA strand grows out behind it.
  async transcribe(g, { mover, bench }) {
    const { base: dna, helper: pol } = await roles(g, mover, bench, 'dna');
    const start = dna.toStage(P(DNA_START));
    const end = dna.toStage(P(DNA_END));
    await pol.moveTo(start, dna.scale, 320, ease.out);
    await squash(pol);

    const m = g.makeUnit('mrna');
    m.at = null;
    m.scale = dna.scale;
    m.pos = dna.toStage(P(0, 0.34)); // clear gap below the gene and its label
    m.setZ(9);
    m.showLabel(false);
    m.place();
    const grow = m.el('mrna').querySelector('.grow');
    grow.setAttribute('width', 0);
    const mL = m.toStage(P(-0.35)).x;
    const mR = m.toStage(P(0.35)).x;

    await tween(2800, (t) => {
      pol.pos.x = lerp(start.x, end.x, t);
      pol.place();
      dnaOpen(dna, pol.pos.x);
      grow.setAttribute('width', clamp((pol.pos.x - mL) / (mR - mL), 0, 1) * 300);
    }, ease.linear);
    dnaOpen(dna, null);
    m.showLabel(true);
    await helperHome(pol);
    return [m]; // after the quiz it takes the bench and the gene goes to storage
  },

  // The ribosome rolls along the mRNA, a chain grows, and it folds into tyrosinase.
  async translate(g, { mover, bench }) {
    const { base: m, helper: rib } = await roles(g, mover, bench, 'mrna');
    const a = m.toStage(P(-0.3, -0.03));
    const b = m.toStage(P(0.3, -0.03));
    await rib.moveTo(a, m.scale, 320, ease.out);
    await squash(rib);

    const e = g.makeUnit('enzyme');
    e.at = null;
    e.scale = benchScale('enzyme') * 0.85;
    e.pos = m.toStage(P(0, 0.34));
    e.setZ(9);
    e.showLabel(false);
    e.place();
    const el = e.el('enzyme');
    const chain = el.querySelector('.chain');
    const fold = el.querySelector('.fold');
    const beads = [...el.querySelectorAll('.bead')];
    chain.style.opacity = 1;
    fold.style.opacity = 0;
    beads.forEach((bd) => { bd.style.opacity = 0; });

    await tween(2800, (t) => {
      rib.pos.x = lerp(a.x, b.x, t);
      rib.place();
      beads.forEach((bd, i) => { bd.style.opacity = i < t * beads.length ? 1 : 0; });
    }, ease.linear);

    await tween(900, (t) => {
      chain.style.opacity = 1 - t;
      fold.style.opacity = t;
      fold.setAttribute('transform', `translate(60 50) rotate(${(1 - t) * -50}) scale(${lerp(0.6, 1, t)}) translate(-60 -50)`);
    }, ease.out);
    fold.removeAttribute('transform');
    chain.style.opacity = 0;
    e.showLabel(true);
    await helperHome(rib);
    return [e];
  },

  // Copper settles into the enzyme, which tightens up and lights up.
  async activate(g, { mover, bench }) {
    const { base: enz, helper: cu } = await roles(g, mover, bench, 'enzyme');
    await cu.moveTo(enz.toStage(P(0)), cu.scale * 0.6, 500);
    await cu.fade(0, 200);
    g.discard(cu);
    enz.setType('enzyme_active');
    await pop(enz);
    await g.putOnBench(enz, true);
  },

  // Tyrosine goes in, melanin comes out and is stacked in the tray.
  async catalyze(g, { mover, bench }) {
    const { base: enz, helper: tyr } = await roles(g, mover, bench, 'enzyme_active');
    await tyr.moveTo(enz.toStage(P(0)), tyr.scale * 0.6, 550);
    await tyr.fade(0, 200);
    g.discard(tyr);

    // New melanin gathers next to the enzyme so it's visible during the quiz.
    const pile = g.makeUnit('melanin');
    pile.at = null;
    pile.scale = enz.scale;
    pile.pos = enz.toStage(P(0, 0.34));
    pile.setZ(9);
    pile.place();
    for (let i = 0; i < 3; i++) {
      pop(enz);
      const cube = fx('flyer', enz.pos, ART.melanin());
      const from = { ...enz.pos };
      const to = pile.toStage(P(0));
      await tween(650, (t) => {
        cube.style.left = `${lerp(from.x, to.x, t) * 100}%`;
        cube.style.top = `${(lerp(from.y, to.y, t) - Math.sin(t * Math.PI) * 0.06) * 100}%`;
      }, ease.inOut);
      cube.remove();
      pile.setCount(pile.count + 1);
      pop(pile);
      await sleep(120);
    }
    return [pile];
  },

  // The guide RNA threads into dCas9.
  async load(g, { mover, bench }) {
    const { base: d, helper: gr } = await roles(g, mover, bench, 'dcas9');
    await gr.moveTo(d.toStage(P(0, 0.02)), gr.scale * 0.5, 500);
    await gr.fade(0, 200);
    g.discard(gr);
    d.setType('dcas9_grna');
    await squash(d);
    await g.putOnBench(d, true);
  },

  // dCas9 + gRNA scans the gene and locks on where the guide matches.
  async bind(g, { mover, bench }) {
    const { base: dna, helper: c } = await roles(g, mover, bench, 'dna');
    const at = (x) => dna.toStage(P(x));
    const svg = dna.el('dna').querySelector('svg');
    // dCas9 slides behind the DNA; wherever it sits, the strands unzip a
    // little so the guide can check for a match.
    c.setZ(dna.z - 1);
    const scan = async (x, ms, easing) => {
      let on = true;
      const follow = () => {
        if (!on) return;
        setBubble(svg, dnaSvgX(dna, c.pos.x), { hw: 30 });
        requestAnimationFrame(follow);
      };
      requestAnimationFrame(follow);
      await c.moveTo(at(x), dna.scale, ms, easing);
      on = false;
      setBubble(svg, dnaSvgX(dna, c.pos.x), { hw: 30 });
    };
    await c.moveTo(at(0.36), dna.scale, 420, ease.out);
    await scan(0.2, 700);
    await wobble(c); // no match here
    await scan(DCAS9_DX, 700, ease.out);
    // Match: the bubble opens fully and the guide pairs with the DNA.
    setBubble(svg, (DNA_TARGET[0] + DNA_TARGET[1]) / 2, { hw: 40, guide: true });
    g.discard(c);
    dna.setType('dna_dcas9');
    dna.home = g.homeFor('dna_dcas9'); // a new thing: it gets its own spot in storage
    await squash(dna, 'dcas9');
  },

  // Something that doesn't work on DNA is brought to the bound gene:
  // it bumps up against it, nothing happens, and it goes back.
  async nothing(g, { mover, bench }) {
    const { base: dna, helper: h } = await roles(g, mover, bench, 'dna_dcas9');
    await h.moveTo(dna.toStage(P(-0.3, -0.02)), h.scale, 450, ease.out);
    await Promise.all([wobble(h), puff(h.pos, '?')]);
    await helperHome(h);
  },

  // RNA polymerase runs into dCas9 and can't get past it.
  async block(g, { mover, bench }) {
    const { base: dna, helper: pol } = await roles(g, mover, bench, 'dna_dcas9');
    const start = dna.toStage(P(DNA_START));
    const stop = dna.toStage(P(DCAS9_DX - 0.21));
    await pol.moveTo(start, dna.scale, 320, ease.out);
    await squash(pol);
    await tween(1000, (t) => {
      pol.pos.x = lerp(start.x, stop.x, t);
      pol.place();
      dnaOpen(dna, pol.pos.x);
    }, ease.out);
    await Promise.all([shake(pol, 3), sleep(150).then(() => wobble(dna, 'dcas9'))]);
    await sleep(200);
    await puff(pol.pos, '!');
    dnaOpen(dna, null);
    await helperHome(pol);
  },
};
