// The two acts: what starts in the tray, where each thing lives in the tray
// ([column, row]), the quiz asked the first time each reaction happens,
// and which reaction finishes the act.

export const ACTS = [
  {
    id: 'act1',
    title: 'Making melanin',
    intro: 'Here is everything a pigment cell uses to make melanin. Bring things to the bench and see what fits together.',
    start: ['dna', 'polymerase', 'ribosome', 'cu', 'tyrosine'],
    home: {
      dna: [0, 0], polymerase: [1, 0], ribosome: [2, 0],
      cu: [0, 1], tyrosine: [1, 1],
      mrna: [0, 2], enzyme: [1, 2], enzyme_active: [1, 2], melanin: [2, 2],
    },
    finish: 'catalyze',
    // What goes with what, in order (used to highlight the next pair).
    steps: [['dna', 'polymerase'], ['mrna', 'ribosome'], ['enzyme', 'cu'], ['enzyme_active', 'tyrosine']],
    quizzes: {
      transcribe: {
        question: 'What did RNA polymerase do?',
        correct: 'It copied the gene into mRNA.',
        wrong: [
          'It built the tyrosinase enzyme.',
          'It cut the DNA in half.',
          'It turned tyrosine into melanin.',
        ],
        note: { use: ['polymerase', 'dna'], make: ['mrna'], text: 'RNA polymerase copied the gene into mRNA.' },
      },
      translate: {
        question: 'Which molecule read the mRNA and built the tyrosinase enzyme?',
        correct: 'Ribosome',
        wrong: [
          'RNA polymerase',
          'Copper ion (Cu⁺)',
          'Tyrosine',
        ],
        note: { use: ['ribosome', 'mrna'], make: ['enzyme'], text: 'The ribosome read the mRNA and built the tyrosinase enzyme.' },
      },
      activate: {
        question: 'Which molecule activated the tyrosinase enzyme?',
        correct: 'Cu⁺',
        wrong: [
          'Tyrosine',
          'Ribosome',
          'DNA',
        ],
        note: { use: ['cu', 'enzyme'], make: ['enzyme+'], text: 'Copper ions (Cu⁺) switched tyrosinase on.' },
      },
      catalyze: {
        question: 'What did active tyrosinase do?',
        correct: 'It turned tyrosine into melanin.',
        wrong: [
          'It turned melanin into tyrosine.',
          'It copied the gene into mRNA.',
          'It broke the copper ions apart.',
        ],
        note: { use: ['tyrosine', 'enzyme+'], make: ['melanin'], text: 'Active tyrosinase turned tyrosine into melanin.' },
      },
    },
  },

  {
    id: 'act2',
    title: 'Blocking with dCas9',
    intro: 'Can you stop this cell from making melanin?',
    start: ['dna', 'grna', 'dcas9', 'polymerase', 'ribosome', 'cu', 'tyrosine'],
    home: {
      dna: [0, 0], grna: [1, 0], dcas9: [2, 0], dcas9_grna: [2, 0],
      // The bound DNA is wide, so it takes the middle of the top row (the
      // gRNA has been used up by then).
      dna_dcas9: [1, 0],
      polymerase: [0, 1], ribosome: [1, 1], cu: [2, 1],
      tyrosine: [0, 2], mrna: [1, 2], enzyme: [2, 2], enzyme_active: [2, 2],
      melanin: [1, 3],
    },
    finish: 'block',
    steps: [['dcas9', 'grna'], ['dcas9_grna', 'dna'], ['dna_dcas9', 'polymerase']],
    tries: 3, // ...and things brought to the bound gene 3 times (repeats count) before it ends
    failOn: 'catalyze', // making melanin here means the gene wasn't blocked
    tools: true, // show Undo / Restart
    quizzes: {
      // No check-in here, just a notebook entry.
      load: {
        note: { use: ['grna', 'dcas9'], make: ['dcas9+'], text: 'The gRNA bound to dCas9.' },
      },
      bind: {
        question: 'What did dCas9 just do to the gene?',
        correct: 'It found its matching sequence and held on.',
        wrong: [
          'It cut the tyrosinase gene in half.',
          'It copied the gene into mRNA.',
          'It deleted the tyrosinase gene.',
        ],
        note: { use: ['dcas9+', 'dna'], make: ['dna_dcas9'], text: 'dCas9 found its matching sequence and held on.' },
      },
      block: {
        question: 'What happened?',
        // Select all that apply.
        correct: [
          'dCas9 was in the way.',
          'mRNA cannot be made.',
          'RNA polymerase cannot read the DNA.',
        ],
        wrong: [
          'dCas9 was in in the way.',
          'The gene was cut, so there was nothing to copy.',
          'Ribosome was in the way.',
        ],
        note: { use: ['polymerase', 'dcas9+'], make: ['mrna!x'], text: 'dCas9 blocked RNA polymerase from moving along the gene, so mRNA cannot be made.' },
      },
    },
    // Asked twice: once as an ungraded prediction right after dCas9 binds
    // (any answer moves on), then again, graded, after the block, so the
    // player can see whether they changed their mind.
    predict: {
      after: 'bind',
      question: 'What happens to melanin production now?',
      correct: 'No melanin is made: no mRNA means no tyrosinase enzyme.',
      wrong: [
        'More melanin is made, because dCas9 speeds up the gene.',
        'Melanin is made, because tyrosine is still there.',
        'Melanin is made, but it comes out a different color.',
      ],
      note: { use: ['ribosome', 'cu', 'tyrosine'], make: ['melanin!x'] },
    },
  },
  // Not built yet: these show a "coming soon" card and an empty table.
  {
    id: 'act3',
    title: 'Cas9 vs dCas9',
    empty: true,
    intro: 'Compare Cas9, which cuts DNA, with dCas9, which only holds on. This act is still being built.',
    start: [],
    home: {},
    quizzes: {},
  },
  {
    id: 'act4',
    title: 'Putting it all together',
    empty: true,
    intro: 'Use everything you\'ve learned. This act is still being built.',
    start: [],
    home: {},
    quizzes: {},
  },
];

// Act 2 also writes Act 1's steps in the notebook if the player makes them
// (even on the way to making melanin). No check-in, since Act 1 asked already.
for (const [rid, q] of Object.entries(ACTS[0].quizzes)) {
  ACTS[1].quizzes[rid] ??= { note: { ...q.note, text: q.note?.text || q.correct } };
}
