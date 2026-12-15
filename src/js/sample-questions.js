(function (global) {
  'use strict';

  const MathPad = (global.MathPad = global.MathPad || {});

  const SAMPLE_QUESTIONS = [
    {
      id: 'g4-long-div-1',
      grade: 4,
      topic: 'Long Division (Remainders)',
      promptHtml: 'Solve using long division: <span class="math-expr">347 ÷ 6</span>',
      promptText: 'Solve using long division: 347 ÷ 6',
      placeholder: 'e.g. 57 R5',
      acceptedAnswers: ['57 r5', '57 r 5', '57r5', '57 remainder 5'],
      displayAnswer: '57 R5',
      hint: 'Ask how many 6s fit into 34 first (6 × 5 = 30), then bring down the 7.'
    },
    {
      id: 'g4-mult-2x2-1',
      grade: 4,
      topic: 'Multi-Digit Multiplication',
      promptHtml: 'Multiply and show your partial products: <span class="math-expr">48 × 27</span>',
      promptText: 'Multiply and show your partial products: 48 × 27',
      placeholder: 'Type a number...',
      acceptedAnswers: ['1296'],
      displayAnswer: '1,296',
      hint: 'Try multiplying 48 × 7 first, then 48 × 20, and add the two partial products.'
    },
    {
      id: 'g4-frac-add-1',
      grade: 4,
      topic: 'Fractions (Like Denominators)',
      promptHtml: 'Add the fractions and simplify if you can: <span class="math-expr">5/8 + 7/8</span>',
      promptText: 'Add the fractions and simplify if you can: 5/8 + 7/8',
      placeholder: 'e.g. 1 1/2 or 12/8',
      acceptedAnswers: ['12/8', '3/2', '1 4/8', '1 1/2', '1.5'],
      displayAnswer: '1 1/2 (or 12/8)',
      hint: 'Keep the denominator 8 and add the numerators: 5 + 7 = 12. Then see how many 8/8 wholes fit in 12/8.'
    },
    {
      id: 'g4-word-sub-1',
      grade: 4,
      topic: 'Word Problem · Regrouping',
      promptHtml: 'A school library had <strong>4,025</strong> books. After a book fair, <strong>1,648</strong> books were checked out. How many books are still on the shelves?',
      promptText: 'A school library had 4,025 books. After a book fair, 1,648 books were checked out. How many books are still on the shelves?',
      placeholder: 'Books remaining...',
      acceptedAnswers: ['2377', '2377 books'],
      displayAnswer: '2,377',
      hint: 'Line up the ones, tens, hundreds, and thousands in the grid boxes so borrowing across the zero stays neat.'
    },
    {
      id: 'g5-long-div-2',
      grade: 5,
      topic: 'Long Division (2-Digit Divisor)',
      promptHtml: 'Divide and show every step: <span class="math-expr">864 ÷ 24</span>',
      promptText: 'Divide and show every step: 864 ÷ 24',
      placeholder: 'Type a number...',
      acceptedAnswers: ['36'],
      displayAnswer: '36',
      hint: 'Estimate how many 24s fit into 86 (try 24 × 3 = 72), subtract, and bring down the 4.'
    },
    {
      id: 'g5-frac-unlike-1',
      grade: 5,
      topic: 'Fractions (Unlike Denominators)',
      promptHtml: 'Find a common denominator and add: <span class="math-expr">3/4 + 2/3</span>',
      promptText: 'Find a common denominator and add: 3/4 + 2/3',
      placeholder: 'e.g. 1 5/12 or 17/12',
      acceptedAnswers: ['17/12', '1 5/12'],
      displayAnswer: '1 5/12 (or 17/12)',
      hint: 'Both 4 and 3 divide evenly into 12. Convert both fractions to twelfths first.'
    },
    {
      id: 'g5-decimal-mult-1',
      grade: 5,
      topic: 'Multiplying Decimals',
      promptHtml: 'Multiply and place the decimal point carefully: <span class="math-expr">4.6 × 3.2</span>',
      promptText: 'Multiply and place the decimal point carefully: 4.6 × 3.2',
      placeholder: 'e.g. 14.72',
      acceptedAnswers: ['14.72'],
      displayAnswer: '14.72',
      hint: 'Multiply 46 × 32 first. Since there are 2 decimal places total in 4.6 and 3.2, place the decimal 2 spots from the right.'
    },
    {
      id: 'g5-pemdas-1',
      grade: 5,
      topic: 'Order of Operations',
      promptHtml: 'Evaluate step by step: <span class="math-expr">5 + 3 × (12 − 4) ÷ 2</span>',
      promptText: 'Evaluate step by step: 5 + 3 × (12 − 4) ÷ 2',
      placeholder: 'Type a number...',
      acceptedAnswers: ['17'],
      displayAnswer: '17',
      hint: 'Parentheses first (12 − 4), then multiply and divide from left to right, and add 5 last.'
    }
  ];

  function normalizeAnswer(raw) {
    return String(raw || '')
      .trim()
      .toLowerCase()
      .replace(/,/g, '')
      .replace(/\s+/g, ' ');
  }

  function checkAnswer(question, rawInput) {
    const cleaned = normalizeAnswer(rawInput);
    if (!cleaned) {
      return { isEmpty: true, isCorrect: false };
    }

    const isCorrect = question.acceptedAnswers.some((ans) => normalizeAnswer(ans) === cleaned);
    return { isEmpty: false, isCorrect };
  }

  MathPad.Questions = {
    all: SAMPLE_QUESTIONS,
    checkAnswer
  };
})(window);
