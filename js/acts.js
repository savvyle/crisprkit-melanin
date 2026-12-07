// The two acts: what starts in the tray, where each thing lives in the tray
// ([column, row]), the quiz asked the first time each reaction happens,
// which reaction finishes the act, and the hint for wherever the player is.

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
    quizzes: {
      transcribe: {
        question: 'What did RNA polymerase just do?',
        correct: 'RNA polymerase copied the gene into mRNA.',
        wrong: [
          'RNA polymerase built the tyrosinase enzyme.',
          'RNA polymerase cut the DNA in half.',
          'RNA polymerase turned tyrosine into melanin.',
        ],
        note: { use: ['polymerase', 'dna'], make: ['mrna'] },
      },
      translate: {
        question: 'What did the ribosome just do?',
        correct: 'The ribosome read the mRNA and built the tyrosinase enzyme.',
        wrong: [
          'The ribosome copied the DNA into mRNA.',
          'The ribosome turned tyrosine into melanin.',
          'The ribosome switched the enzyme on with copper.',
        ],
        note: { use: ['ribosome', 'mrna'], make: ['enzyme'] },
      },
      activate: {
        question: 'Why did the enzyme change?',
        correct: 'Copper ions (Cu⁺) switched tyrosinase on.',
        wrong: [
          'Copper ions turned into melanin.',
          'Copper ions cut the enzyme into pieces.',
          'Copper ions made a new copy of the gene.',
        ],
        note: { use: ['cu', 'enzyme'], make: ['enzyme+'] },
      },
      catalyze: {
        question: 'What did active tyrosinase do?',
        correct: 'Active tyrosinase turned tyrosine into melanin.',
        wrong: [
          'Tyrosinase turned melanin back into tyrosine.',
          'Tyrosinase copied the gene into mRNA.',
          'Tyrosinase broke the copper ions apart.',
        ],
        note: { use: ['tyrosine', 'enzyme+'], make: ['melanin'] },
      },
    },
    hint(g) {
      const has = (t) => g.find(t);
      const on = (t) => g.bench?.type === t;
      if (!has('mrna')) {
        return on('dna')
          ? { text: 'The gene is on the bench. Something has to read it.', pulse: ['polymerase'] }
          : { text: 'Everything starts with the tyrosinase gene.', pulse: ['dna'], bench: true };
      }
      if (!has('enzyme') && !has('enzyme_active')) {
        return on('mrna')
          ? { text: 'The mRNA is a message. What reads messages and builds proteins?', pulse: ['ribosome'] }
          : { text: 'You made mRNA. Take a closer look at it on the bench.', pulse: ['mrna'], bench: true };
      }
      if (has('enzyme')) {
        return on('enzyme')
          ? { text: 'Tyrosinase isn\'t working yet. Something has to switch it on.', pulse: ['cu'] }
          : { text: 'The new enzyme is ready. Bring it to the bench.', pulse: ['enzyme'], bench: true };
      }
      return on('enzyme_active')
        ? { text: 'Active tyrosinase is ready. Give it something to work on.', pulse: ['tyrosine'] }
        : { text: 'Bring the active enzyme back to the bench.', pulse: ['enzyme_active'], bench: true };
    },
  },

  {
    id: 'act2',
    title: 'Blocking with dCas9',
    intro: 'dCas9 is a Cas9 protein that has been changed so it can\'t cut DNA. Can you stop this cell from making melanin, without cutting the gene?',
    start: ['dna', 'grna', 'dcas9', 'polymerase', 'ribosome', 'cu', 'tyrosine'],
    home: {
      dna: [0, 0], grna: [1, 0], dcas9: [2, 0],
      polymerase: [0, 1], ribosome: [1, 1], cu: [2, 1],
      tyrosine: [0, 2], mrna: [1, 2], enzyme: [2, 2], enzyme_active: [2, 2],
      melanin: [1, 3],
    },
    finish: 'block',
    quizzes: {
      load: {
        question: 'What is the gRNA\'s job?',
        correct: 'The gRNA guides dCas9 to a matching DNA sequence.',
        wrong: [
          'The gRNA cuts the DNA.',
          'The gRNA is read by the ribosome to make tyrosinase.',
          'The gRNA turns tyrosine into melanin.',
        ],
        note: { use: ['grna', 'dcas9'], make: ['dcas9+'] },
      },
      bind: {
        question: 'What did dCas9 just do to the gene?',
        correct: 'dCas9 found its matching sequence and held on, without cutting the DNA.',
        wrong: [
          'dCas9 cut the tyrosinase gene in half.',
          'dCas9 copied the gene into mRNA.',
          'dCas9 deleted the tyrosinase gene.',
        ],
        note: { use: ['dcas9+', 'dna'] },
      },
      block: {
        question: 'Why was no mRNA made this time?',
        correct: 'dCas9 blocked RNA polymerase from moving along the gene.',
        wrong: [
          'RNA polymerase needed copper first.',
          'The gene was cut, so there was nothing to copy.',
          'The ribosome was in the way.',
        ],
        note: { use: ['polymerase', 'dcas9+'], make: ['mrna!x'] },
      },
    },
    finalQuiz: {
      question: 'Predict: what happens to melanin production now?',
      correct: 'No melanin is made: no mRNA means no tyrosinase enzyme.',
      wrong: [
        'More melanin is made, because dCas9 speeds up the gene.',
        'Melanin is still made, because tyrosine is still there.',
        'Melanin is made, but it comes out a different color.',
      ],
      note: { use: ['ribosome', 'cu', 'tyrosine'], make: ['melanin!x'] },
    },
    hint(g) {
      const has = (t) => g.find(t);
      const on = (t) => g.bench?.type === t;
      if (has('dna_dcas9')) {
        return on('dna_dcas9')
          ? { text: 'Now try to copy the gene, just like in Act 1.', pulse: ['polymerase'] }
          : { text: 'Put the gene with dCas9 on it back on the bench.', pulse: ['dna_dcas9'], bench: true };
      }
      if (has('dcas9_grna')) {
        return { text: 'dCas9 has its guide now. Bring it together with the gene.', pulse: ['dcas9_grna', 'dna'] };
      }
      return { text: 'dCas9 can\'t find the gene on its own. It needs a guide.', pulse: ['dcas9', 'grna'] };
    },
  },
];
