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
  },
];
