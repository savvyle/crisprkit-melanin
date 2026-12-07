// A Unit is one or more pieces that are connected and move as one
// (e.g. the enzyme with copper in it, or the gene with dCas9 on it).
// Positions are fractions of the stage; member offsets and widths are in
// "W units" (fractions of the stage width) at scale 1.
import { ART, DNA_TARGET, setBubble } from './art.js';
import { tween, ease, lerp } from './util.js';

export const stage = document.getElementById('stage');

// height / width of each piece's artwork
const ASPECT = {
  dna: 80 / 320, polymerase: 1, ribosome: 110 / 120, mrna: 30 / 300, enzyme: 100 / 120,
  cu: 40 / 80, tyrosine: 44 / 98, pile: 92 / 104, grna: 76 / 150, dcas9: 100 / 110,
};

// Where dCas9 sits on the gene (offset from the gene's center, W units).
export const DCAS9_DX = (((DNA_TARGET[0] + DNA_TARGET[1]) / 2) / 320 - 0.5) * 0.88;
export const DNA_START = -0.40; // promoter end of the gene
export const DNA_END = 0.40;

export const TYPES = {
  dna: {
    label: 'tyrosinase gene',
    desc: 'A section of <b>DNA</b>. Can be read by <b>RNA polymerase</b> to make the tyrosinase enzyme.',
    members: [{ kind: 'dna', w: 0.88 }],
  },
  dna_dcas9: {
    label: 'tyrosinase gene + dCas9',
    desc: 'The tyrosinase gene with dCas9 holding on to it.',
    // dCas9 is bigger than the DNA and sits behind it (zo: -1), so the
    // unwound strands show on top of it.
    members: [{ kind: 'dna', w: 0.88, cls: 'bound' }, { kind: 'dcas9', dx: DCAS9_DX, w: 0.3, cls: 'loaded on-dna', zo: -1 }],
  },
  polymerase: {
    label: 'RNA polymerase',
    desc: 'An organelle that reads a <b>gene</b> to make a messenger RNA strand <b>(mRNA)</b> for the <b>ribosome</b> to use.',
    members: [{ kind: 'polymerase', w: 0.17 }],
  },
  ribosome: {
    label: 'ribosome',
    desc: 'An organelle that can turn the <b>mRNA</b> into the <b>tyrosinase enzyme</b>.',
    members: [{ kind: 'ribosome', w: 0.19 }],
  },
  mrna: {
    label: 'mRNA',
    desc: 'A copy of the gene that the <b>ribosome</b> can read to make protein.',
    members: [{ kind: 'mrna', w: 0.7 }],
  },
  enzyme: {
    label: 'tyrosinase (inactive)',
    desc: 'An enzyme that turns <b>tyrosine</b> into <b>melanin</b>, once it\'s activated.',
    members: [{ kind: 'enzyme', w: 0.3 }],
  },
  enzyme_active: {
    label: 'tyrosinase (active)',
    desc: 'An enzyme that turns <b>tyrosine</b> into <b>melanin</b>.',
    members: [{ kind: 'enzyme', w: 0.3, cls: 'active' }],
  },
  cu: {
    label: 'Cu⁺ ions',
    desc: 'Copper ions. They activate the <b>tyrosinase enzyme</b>.',
    members: [{ kind: 'cu', w: 0.12 }],
  },
  tyrosine: {
    label: 'tyrosine',
    desc: 'A molecule that can be turned into <b>melanin</b> by the <b>tyrosinase enzyme</b>.',
    members: [{ kind: 'tyrosine', w: 0.17 }],
  },
  melanin: {
    label: 'melanin',
    desc: 'The dark pigment in skin, hair and eyes.',
    members: [{ kind: 'pile', w: 0.2 }],
  },
  grna: {
    label: 'gRNA',
    desc: 'Guide RNA. Its sequence can guide <b>dCas9</b> to a specific region of <b>DNA</b>.',
    members: [{ kind: 'grna', w: 0.26 }],
  },
  dcas9: {
    label: 'dCas9',
    desc: 'A protein that binds to <b>DNA</b> with the help of a <b>guide RNA</b>.',
    members: [{ kind: 'dcas9', w: 0.3 }],
  },
  dcas9_grna: {
    label: 'dCas9 + gRNA',
    desc: 'dCas9 carrying a guide. It binds to a specific region of <b>DNA</b>.',
    members: [{ kind: 'dcas9', w: 0.3, cls: 'loaded' }],
  },
};

// ---------- layout of the stage ----------
export const BENCH_C = { x: 0.5, y: 0.66 };
const COLS = [0.19, 0.5, 0.81];
const ROWS = [0.115, 0.215, 0.315, 0.415];
export const spot = ([c, r]) => ({ x: COLS[c], y: ROWS[r] - 0.008 });

function bboxOf(type) {
  let x0 = Infinity; let x1 = -Infinity; let y0 = Infinity; let y1 = -Infinity;
  for (const m of TYPES[type].members) {
    const hw = m.w / 2;
    const hh = (m.w * ASPECT[m.kind]) / 2;
    const dx = m.dx || 0;
    const dy = m.dy || 0;
    x0 = Math.min(x0, dx - hw); x1 = Math.max(x1, dx + hw);
    y0 = Math.min(y0, dy - hh); y1 = Math.max(y1, dy + hh);
  }
  return { w: x1 - x0, h: y1 - y0, c: { x: (x0 + x1) / 2, y: (y0 + y1) / 2 } };
}

const stageSize = () => ({ W: stage.clientWidth, H: stage.clientHeight });

// Scale that fits a unit into its spot in the tray / onto the bench.
export function topScale(type) {
  const { W, H } = stageSize();
  const b = bboxOf(type);
  return Math.min(1, 0.27 / b.w, (0.06 * H) / (b.h * W));
}
export function benchScale(type) {
  const { W, H } = stageSize();
  const b = bboxOf(type);
  return Math.min(1, 0.92 / b.w, (0.24 * H) / (b.h * W));
}

// ---------- Unit ----------
export class Unit {
  constructor(type, { home, onPiece }) {
    this.home = { ...home };
    this.pos = { ...home };
    this.at = 'top'; // 'top' | 'bench' | null while moving
    this.members = [];
    this.count = 0; // melanin pile size
    this.onPiece = onPiece;
    this.z = 10;
    this.labelEl = document.createElement('div');
    this.labelEl.className = 'label';
    stage.appendChild(this.labelEl);
    this.type = type;
    this.scale = topScale(type);
    this.setType(type);
  }

  get def() { return TYPES[this.type]; }

  // Change what this unit is (e.g. enzyme -> enzyme_active), reusing pieces.
  setType(type) {
    this.type = type;
    const old = [...this.members];
    const next = [];
    for (const m of TYPES[type].members) {
      const i = old.findIndex((o) => o.kind === m.kind);
      let el;
      if (i >= 0) {
        el = old.splice(i, 1)[0].el;
      } else {
        el = document.createElement('div');
        el.innerHTML = `<div class="body">${m.kind === 'pile' ? ART.pile(this.count) : ART[m.kind]()}</div>`;
        el.unit = this;
        this.onPiece?.(el);
        stage.appendChild(el);
      }
      el.className = `piece piece-${m.kind} ${m.cls || ''}`;
      next.push({ kind: m.kind, dx: m.dx || 0, dy: m.dy || 0, w: m.w, zo: m.zo || 0, el });
    }
    old.forEach((o) => o.el.remove());
    this.members = next;
    // DNA held by dCas9 stays unwound around the target, with the gRNA paired.
    const dna = next.find((m) => m.kind === 'dna');
    if (dna) {
      const cx = type === 'dna_dcas9' ? (DNA_TARGET[0] + DNA_TARGET[1]) / 2 : null;
      setBubble(dna.el.querySelector('svg'), cx, { hw: 40, guide: true });
    }
    this.bbox = bboxOf(type);
    this.labelEl.textContent = TYPES[type].label;
    this.setZ(this.z);
    this.place();
  }

  setCount(n) {
    this.count = n;
    const m = this.members.find((x) => x.kind === 'pile');
    if (m) m.el.querySelector('.body').innerHTML = ART.pile(n);
  }

  place() {
    const { W, H } = stageSize();
    const s = this.scale;
    const c = this.bbox.c;
    for (const m of this.members) {
      const st = m.el.style;
      st.left = `${this.pos.x * W + (m.dx - c.x) * s * W}px`;
      st.top = `${this.pos.y * H + (m.dy - c.y) * s * W}px`;
      st.width = `${m.w * s * W}px`;
    }
    const ls = this.labelEl.style;
    ls.left = `${this.pos.x * W}px`;
    ls.top = `${this.pos.y * H + (this.bbox.h / 2) * s * W}px`;
  }

  // Unit-local point (W units, same space as member offsets) -> stage fractions.
  toStage(p) {
    const { W, H } = stageSize();
    const s = this.scale;
    return {
      x: (this.pos.x * W + (p.x - this.bbox.c.x) * s * W) / W,
      y: (this.pos.y * H + (p.y - this.bbox.c.y) * s * W) / H,
    };
  }

  // Bounding box in page pixels (for hit tests and tooltips).
  rect() {
    const r = stage.getBoundingClientRect();
    const s = this.scale;
    const w = this.bbox.w * s * r.width;
    const h = this.bbox.h * s * r.width;
    const cx = r.left + this.pos.x * r.width;
    const cy = r.top + this.pos.y * r.height;
    return { left: cx - w / 2, right: cx + w / 2, top: cy - h / 2, bottom: cy + h / 2, cx, cy };
  }

  moveTo(pos, scale = this.scale, ms = 400, easing = ease.inOut) {
    const f = { ...this.pos };
    const fs = this.scale;
    return tween(ms, (t) => {
      this.pos.x = lerp(f.x, pos.x, t);
      this.pos.y = lerp(f.y, pos.y, t);
      this.scale = lerp(fs, scale, t);
      this.place();
    }, easing);
  }

  async goHome(ms = 450, easing = ease.inOut) {
    this.at = null;
    this.setZ(10);
    await this.moveTo(this.home, topScale(this.type), ms, easing);
    this.at = 'top';
  }

  async toBench(ms = 450, easing = ease.out) {
    this.at = null;
    this.setZ(8);
    await this.moveTo(BENCH_C, benchScale(this.type), ms, easing);
    this.at = 'bench';
  }

  // Snap back to wherever it belongs (used after a window resize).
  settle() {
    if (this.at === 'top') { this.pos = { ...this.home }; this.scale = topScale(this.type); }
    if (this.at === 'bench') { this.pos = { ...BENCH_C }; this.scale = benchScale(this.type); }
    this.place();
  }

  setZ(z) {
    this.z = z;
    this.members.forEach((m) => { m.el.style.zIndex = z + m.zo; });
    this.labelEl.style.zIndex = z;
  }

  els() { return this.members.map((m) => m.el); }
  el(kind) { return this.members.find((m) => m.kind === kind)?.el; }
  showLabel(v = true) { this.labelEl.classList.toggle('hidden', !v); }
  addClass(c) { this.els().forEach((e) => e.classList.add(c)); }
  removeClass(c) { this.els().forEach((e) => e.classList.remove(c)); }

  fade(to, ms = 250) {
    const els = [...this.els(), this.labelEl];
    const from = parseFloat(getComputedStyle(els[0]).opacity);
    return tween(ms, (t) => { els.forEach((e) => { e.style.opacity = lerp(from, to, t); }); });
  }

  remove() {
    this.els().forEach((e) => e.remove());
    this.labelEl.remove();
    this.members = [];
  }
}
