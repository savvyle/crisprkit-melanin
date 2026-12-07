// SVG art for every piece. Colors follow the melanin pathway diagram.
let uid = 0;
const f = (n) => n.toFixed(1);
const helixY = (x) => 40 + 24 * Math.sin((x / 80) * Math.PI * 2);

// Rungs in this x-range (svg units) are the dCas9 target sequence.
export const DNA_TARGET = [140, 180];

// Unwind the DNA around svg-x `cx` (null winds it back up). The two strands
// pull apart into a bubble, with unpaired bases showing; with `guide` the
// gRNA lies along the bottom strand, paired to it.
export function setBubble(svg, cx, { hw = 40, guide = false } = {}) {
  const bubble = svg.querySelector('.bubble');
  const clipL = svg.querySelector('.clip-l');
  const clipR = svg.querySelector('.clip-r');
  if (cx == null) {
    bubble.style.display = 'none';
    clipL.setAttribute('width', 340);
    clipR.setAttribute('x', 330);
    clipR.setAttribute('width', 0);
    return;
  }
  // Snap the ends to points where the two strands cross (y = 40), so both
  // strands peel apart cleanly.
  const x0 = Math.max(0, Math.floor((cx - hw) / 40) * 40);
  const x1 = Math.min(320, Math.ceil((cx + hw) / 40) * 40);
  clipL.setAttribute('width', x0 + 10);
  clipR.setAttribute('x', x1);
  clipR.setAttribute('width', 330 - x1);

  const top = 4;
  const bot = 76;
  const strand = (y) => `M${x0} 40 C${x0 + 14} 40 ${x0 + 8} ${y} ${x0 + 24} ${y} L${x1 - 24} ${y} C${x1 - 8} ${y} ${x1 - 14} 40 ${x1} 40`;
  svg.querySelector('.b-top').setAttribute('d', strand(top));
  svg.querySelector('.b-bot').setAttribute('d', strand(bot));
  let ticks = '';
  for (let x = x0 + 26; x <= x1 - 26; x += 10) {
    ticks += `<line x1="${x}" y1="${top}" x2="${x}" y2="${top + 11}"/><line x1="${x}" y1="${bot}" x2="${x}" y2="${bot - 11}"/>`;
  }
  svg.querySelector('.b-ticks').innerHTML = ticks;
  let g = '';
  if (guide) {
    const gy = bot - 22;
    for (let x = x0 + 26; x <= x1 - 26; x += 10) g += `<line x1="${x}" y1="${gy}" x2="${x}" y2="${bot - 11}" stroke-width="3"/>`;
    g += `<path d="M${x0 + 22} ${gy} H${x1 - 22}" stroke-width="5"/>`;
  }
  svg.querySelector('.b-guide').innerHTML = g;
  bubble.style.display = '';
}

export const ART = {
  TARGET_CX: (DNA_TARGET[0] + DNA_TARGET[1]) / 2,

  // The DNA held by dCas9 (notebook icon): dCas9 behind, DNA in front.
  // Laid out in the notebook's 40x30 icon box so each part is drawn at the
  // same size as its own icon (dCas9 fills the height, DNA fills the width).
  // Call setBubble on the inner .dna svg to unwind it.
  dna_dcas9() {
    const inner = (s, attrs) => s.replace('<svg ', `<svg ${attrs} `);
    return `<svg class="art dna_dcas9" viewBox="0 0 40 30">
      ${inner(ART.dcas9(), 'x="3.5" y="0" width="33" height="30"')}
      ${inner(ART.dna(), 'x="0" y="10" width="40" height="10"')}
    </svg>`;
  },

  // The helix is drawn through a clip window, so a stretch of it can be
  // swapped for an unwound "bubble" (see setBubble).
  dna() {
    const id = `dna-clip-${++uid}`;
    let a = '';
    let b = '';
    let rungs = '';
    for (let x = 0; x <= 320; x += 4) {
      const y = helixY(x);
      a += `${x},${f(y)} `;
      b += `${x},${f(80 - y)} `;
    }
    for (let x = 8; x < 320; x += 12) {
      const y = helixY(x);
      const target = x >= DNA_TARGET[0] && x <= DNA_TARGET[1] ? ' target' : '';
      rungs += `<line class="rung${target}" data-x="${x}" x1="${x}" y1="${f(y)}" x2="${x}" y2="${f(80 - y)}"/>`;
    }
    return `<svg class="art dna" viewBox="0 0 320 80">
      <defs><clipPath id="${id}">
        <rect class="clip-l" x="-10" y="-20" width="340" height="120"/>
        <rect class="clip-r" x="330" y="-20" width="0" height="120"/>
      </clipPath></defs>
      <g clip-path="url(#${id})">
        <g stroke="#b9d3f1" stroke-width="3.5" stroke-linecap="round">${rungs}</g>
        <polyline points="${b}" fill="none" stroke="#a9c9ee" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <polyline points="${a}" fill="none" stroke="#6f9fd8" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <g class="bubble" style="display:none" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <g class="b-ticks" stroke="#b9d3f1" stroke-width="3"></g>
        <path class="b-bot" stroke="#a9c9ee" stroke-width="7"/>
        <path class="b-top" stroke="#6f9fd8" stroke-width="7"/>
        <g class="b-guide" stroke="#2f5fa8"></g>
      </g>
    </svg>`;
  },

  polymerase() {
    return `<svg class="art polymerase" viewBox="0 0 100 100">
      <path d="M52 6 C80 8 96 34 92 60 C88 84 66 96 44 92 C20 88 6 70 8 46 C10 22 28 4 52 6Z" fill="#5566d4"/>
      <ellipse cx="36" cy="28" rx="13" ry="7" transform="rotate(-25 36 28)" fill="#fff" opacity=".28"/>
    </svg>`;
  },

  ribosome() {
    return `<svg class="art ribosome" viewBox="0 0 120 110">
      <ellipse cx="60" cy="80" rx="46" ry="26" fill="#7556b8"/>
      <path d="M18 50 C12 20 40 4 66 6 C96 8 114 30 108 54 C102 74 72 74 54 72 C34 70 22 66 18 50Z" fill="#9a7bd4"/>
      <ellipse cx="44" cy="24" rx="16" ry="7" transform="rotate(-12 44 24)" fill="#fff" opacity=".28"/>
    </svg>`;
  },

  mrna() {
    const id = `mrna-clip-${++uid}`;
    let ticks = '';
    for (let x = 8; x < 296; x += 10) ticks += `<line x1="${x}" y1="20" x2="${x}" y2="9"/>`;
    return `<svg class="art mrna" viewBox="0 0 300 30">
      <defs><clipPath id="${id}"><rect class="grow" x="0" y="-10" width="300" height="50"/></clipPath></defs>
      <g clip-path="url(#${id})">
        <g stroke="#7cc0b2" stroke-width="3" stroke-linecap="round">${ticks}</g>
        <path d="M4 21 H296" stroke="#4f9e8f" stroke-width="5" stroke-linecap="round"/>
      </g>
    </svg>`;
  },

  // Inactive: a loose, pale tangle. Active (.active on a parent): a tight,
  // bright fold with copper in its center and a glow. The chain of beads is
  // shown while the ribosome is still building it.
  enzyme() {
    let beads = '';
    for (let i = 0; i < 14; i++) {
      beads += `<circle class="bead" cx="${f(10 + i * 7.7)}" cy="${f(50 + 10 * Math.sin(i * 0.9))}" r="5"/>`;
    }
    const loose = 'M22 62 C10 34 48 18 46 44 S82 72 72 42 S102 16 98 46 S72 88 52 76 S24 88 30 66 S62 50 76 62 S106 82 100 62';
    const tight = 'M44 64 C30 50 40 30 56 32 S82 30 80 46 S70 70 56 66 S38 50 50 42 S74 40 72 54 S56 64 52 54';
    return `<svg class="art enzyme" viewBox="0 0 120 100">
      <g class="chain" fill="#e3a585" style="opacity:0">${beads}</g>
      <g class="fold">
        <g class="loose">
          <path d="${loose}" fill="none" stroke="#e8b9a0" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="${loose}" fill="none" stroke="#cf9a80" stroke-width="2" stroke-linecap="round" opacity=".6"/>
        </g>
        <g class="tight">
          <circle cx="60" cy="49" r="44" fill="#ffd8a8" opacity=".45"/>
          <g transform="translate(60 50) scale(1.45) translate(-61 -49)">
            <path d="${tight}" fill="none" stroke="#d9472a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="${tight}" fill="none" stroke="#a8301b" stroke-width="2" stroke-linecap="round" opacity=".55"/>
            <circle cx="55" cy="49" r="4.5" fill="#c27a45" stroke="#fff3e0" stroke-width="1.2"/>
            <circle cx="66" cy="51" r="4.5" fill="#c27a45" stroke="#fff3e0" stroke-width="1.2"/>
          </g>
        </g>
      </g>
    </svg>`;
  },

  cu() {
    return `<svg class="art cu" viewBox="0 0 80 40">
      <circle cx="22" cy="20" r="13" fill="#c27a45"/><circle cx="58" cy="20" r="13" fill="#c27a45"/>
      <circle cx="18" cy="15" r="3.5" fill="#fff" opacity=".35"/><circle cx="54" cy="15" r="3.5" fill="#fff" opacity=".35"/>
    </svg>`;
  },

  // A small supply of three tyrosine molecules.
  tyrosine() {
    const ball = (cx) => `<g class="ball"><circle cx="${cx}" cy="22" r="15" fill="#d9b98f"/><circle cx="${cx - 5}" cy="16" r="3.5" fill="#fff" opacity=".35"/></g>`;
    return `<svg class="art tyrosine" viewBox="0 0 98 44">${ball(17)}${ball(49)}${ball(81)}</svg>`;
  },

  // One melanin granule (used in the notebook and on the end card).
  melanin() {
    return `<svg class="art melanin" viewBox="0 0 40 40"><rect x="3" y="3" width="34" height="34" rx="8" fill="#4a2c22"/></svg>`;
  },

  // The pile of melanin made so far. Cubes sit inside the box, so the label
  // underneath is never covered.
  pile(n = 0) {
    const spots = [[22, 34], [52, 34], [82, 34], [37, 6], [67, 6], [52, -22]];
    let cubes = '';
    for (let i = 0; i < Math.min(n, spots.length); i++) {
      const [x, y] = spots[i];
      cubes += `<rect x="${x - 13}" y="${y + 4}" width="26" height="26" rx="6" fill="#4a2c22"/>`;
    }
    return `<svg class="art pile" viewBox="0 -24 104 92">${cubes}</svg>`;
  },

  grna() {
    let t = '';
    for (let x = 12; x <= 84; x += 9) t += `<line x1="${x}" y1="66" x2="${x}" y2="54"/>`;
    for (let y = 36; y <= 60; y += 7) t += `<line x1="96" y1="${y}" x2="120" y2="${y}"/>`;
    return `<svg class="art grna" viewBox="0 0 150 76">
      <g fill="none" stroke="#2f5fa8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
        ${t}<path d="M6 66 H96 V30 A12 12 0 0 1 120 30 V66 H146"/>
      </g>
    </svg>`;
  },

  // Small lobe at the top right, big body at the bottom left (the body is the
  // original shape mirrored). The "cargo" hairpin appears once the gRNA is
  // loaded; it isn't mirrored, so it still reads the right way round.
  dcas9() {
    return `<svg class="art dcas9" viewBox="0 0 110 100">
      <g transform="translate(110 0) scale(-1 1)">
        <path d="M40 8 C60 2 76 18 72 34 C70 44 82 46 94 50 C108 56 108 78 96 88 C80 100 40 100 22 86 C4 72 6 46 18 30 C24 20 30 12 40 8Z" fill="#c94f43"/>
        <ellipse cx="42" cy="24" rx="10" ry="6" transform="rotate(-20 42 24)" fill="#fff" opacity=".25"/>
      </g>
      <g class="cargo" fill="none" stroke="#2f5fa8" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M30 70 H64 V52 A8 8 0 0 1 80 52 V70 H92"/>
        <line x1="64" y1="58" x2="80" y2="58"/><line x1="64" y1="64" x2="80" y2="64"/>
      </g>
    </svg>`;
  },
};
