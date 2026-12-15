(function (global) {
  'use strict';

  const MathPad = (global.MathPad = global.MathPad || {});

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function fmtInt(n) {
    return Number(n).toLocaleString('en-US');
  }

  function fmtDec(val, maxPlaces) {
    const places = typeof maxPlaces === 'number' ? maxPlaces : 4;
    const fixed = Number(val).toFixed(places);
    return fixed.replace(/\.?0+$/, '');
  }

  function gcd(a, b) {
    let x = Math.abs(Math.trunc(a));
    let y = Math.abs(Math.trunc(b));
    while (y !== 0) {
      const t = x % y;
      x = y;
      y = t;
    }
    return x || 1;
  }

  function lcm(a, b) {
    return Math.abs(a * b) / gcd(a, b);
  }

  function simplify(num, den) {
    const g = gcd(num, den);
    return { num: num / g, den: den / g };
  }

  function fracHtml(num, den) {
    return `<span class="frac"><span class="frac-num">${num}</span><span class="frac-den">${den}</span></span>`;
  }

  function mixedHtml(whole, num, den) {
    if (!whole) return fracHtml(num, den);
    if (!num) return `${whole}`;
    return `<span class="mixed-num">${whole}${fracHtml(num, den)}</span>`;
  }

  function formatFractionDisplay(num, den) {
    const s = simplify(num, den);
    if (s.den === 1) return String(s.num);
    if (s.num > s.den) {
      const w = Math.floor(s.num / s.den);
      const r = s.num % s.den;
      return `${w} ${r}/${s.den} (or ${s.num}/${s.den})`;
    }
    return `${s.num}/${s.den}`;
  }

  function countAdditionCarries(a, b) {
    let x = a;
    let y = b;
    let carry = 0;
    let carries = 0;
    while (x > 0 || y > 0) {
      const sum = (x % 10) + (y % 10) + carry;
      if (sum >= 10) {
        carry = 1;
        carries++;
      } else {
        carry = 0;
      }
      x = Math.floor(x / 10);
      y = Math.floor(y / 10);
    }
    return carries;
  }

  function countSubtractionBorrows(a, b) {
    let x = a;
    let y = b;
    let borrow = 0;
    let borrows = 0;
    while (x > 0 || y > 0) {
      const d1 = (x % 10) - borrow;
      const d2 = y % 10;
      if (d1 < d2) {
        borrow = 1;
        borrows++;
      } else {
        borrow = 0;
      }
      x = Math.floor(x / 10);
      y = Math.floor(y / 10);
    }
    return borrows;
  }

  function rectDiagramSvg(topLabel, sideLabel) {
    return `
      <svg class="geo-diagram" viewBox="0 0 190 92" width="166" height="80" role="img" aria-label="Rectangle with dimensions ${topLabel} by ${sideLabel}">
        <rect x="20" y="24" width="110" height="54" rx="3" fill="#eff6ff" stroke="#2563eb" stroke-width="2.2" />
        <text x="75" y="16" text-anchor="middle" font-size="13" font-weight="700" fill="#1e3a5f">${topLabel}</text>
        <text x="138" y="55" text-anchor="start" font-size="13" font-weight="700" fill="#1e3a5f">${sideLabel}</text>
      </svg>
    `;
  }

  function prismDiagramSvg(lengthLabel, widthLabel, heightLabel) {
    return `
      <svg class="geo-diagram" viewBox="0 0 210 108" width="176" height="90" role="img" aria-label="Rectangular prism with dimensions ${lengthLabel}, ${widthLabel}, ${heightLabel}">
        <!-- Back hidden edges -->
        <line x1="48" y1="16" x2="48" y2="68" stroke="#93c5fd" stroke-width="1.3" stroke-dasharray="4 3" />
        <line x1="48" y1="68" x2="146" y2="68" stroke="#93c5fd" stroke-width="1.3" stroke-dasharray="4 3" />
        <line x1="20" y1="88" x2="48" y2="68" stroke="#93c5fd" stroke-width="1.3" stroke-dasharray="4 3" />
        <!-- Visible faces -->
        <polygon points="20,36 48,16 146,16 118,36" fill="#dbeafe" stroke="#2563eb" stroke-width="2" stroke-linejoin="round" />
        <polygon points="118,36 146,16 146,68 118,88" fill="#bfdbfe" stroke="#2563eb" stroke-width="2" stroke-linejoin="round" />
        <rect x="20" y="36" width="98" height="52" fill="#eff6ff" stroke="#2563eb" stroke-width="2" stroke-linejoin="round" />
        <!-- Labels -->
        <text x="69" y="103" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1e3a5f">${lengthLabel}</text>
        <text x="139" y="90" text-anchor="start" font-size="12.5" font-weight="700" fill="#1e3a5f">${widthLabel}</text>
        <text x="154" y="46" text-anchor="start" font-size="12.5" font-weight="700" fill="#1e3a5f">${heightLabel}</text>
      </svg>
    `;
  }

  function underlineDigitHtml(numStr, targetIndex) {
    let html = '';
    for (let i = 0; i < numStr.length; i++) {
      if (i === targetIndex) {
        html += `<u class="digit-highlight">${numStr[i]}</u>`;
      } else {
        html += numStr[i];
      }
    }
    return html;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normDiff(difficulty) {
    if (difficulty === 'gentle' || difficulty === 'challenge') return difficulty;
    return 'standard';
  }

  // =========================================================================
  // 4TH GRADE GENERATORS
  // =========================================================================

  function genG4AddSub(difficulty, forcedMode) {
    const diff = normDiff(difficulty);
    const mode =
      forcedMode ||
      (diff === 'gentle'
        ? pick(['add-3', 'add-4', 'sub-3'])
        : diff === 'challenge'
        ? pick(['add-5', 'sub-zeros', 'sub-zeros', 'sub-regroup'])
        : pick(['add-4', 'add-5', 'sub-regroup', 'sub-zeros']));

    if (mode === 'estimate-whole') {
      const isAdd = Math.random() < 0.55;
      const place = pick([
        { name: 'hundred', factor: 100, min: 320, max: 4880 },
        { name: 'thousand', factor: 1000, min: 2200, max: 18800 }
      ]);
      // Pick values clearly away from exact .5 midpoint so rounding is unmistakable
      const pickClear = () => {
        const base = randInt(Math.ceil(place.min / place.factor), Math.floor(place.max / place.factor)) * place.factor;
        const offset = pick([-3, -2, -1, 1, 2, 3]) * (place.factor / 10) + randInt(1, Math.max(2, Math.floor(place.factor / 20)));
        return Math.max(place.factor, Math.round(base + offset));
      };
      let a = pickClear();
      let b = pickClear();
      if (!isAdd && a <= b + place.factor) a = b + randInt(2, 5) * place.factor + randInt(10, 80);
      const ra = Math.round(a / place.factor) * place.factor;
      const rb = Math.round(b / place.factor) * place.factor;
      const est = isAdd ? ra + rb : ra - rb;
      return {
        grade: 4,
        topicId: 'g4-add-sub',
        topic: 'Estimating Sums & Differences',
        promptHtml: `Estimate the ${isAdd ? 'sum' : 'difference'} by rounding each number to the nearest <strong>${place.name}</strong>: <span class="math-expr">${fmtInt(a)} ${isAdd ? '+' : '−'} ${fmtInt(b)}</span>`,
        promptText: `Estimate the ${isAdd ? 'sum' : 'difference'} by rounding each number to the nearest ${place.name}: ${fmtInt(a)} ${isAdd ? '+' : '-'} ${fmtInt(b)}`,
        placeholder: 'Type the estimate...',
        answer: { type: 'integer', value: est },
        displayAnswer: fmtInt(est),
        hint: `Round ${fmtInt(a)} to the nearest ${place.name} (${fmtInt(ra)}) and ${fmtInt(b)} to the nearest ${place.name} (${fmtInt(rb)}), then ${isAdd ? 'add' : 'subtract'}.`,
        solutionSteps: `${fmtInt(ra)} ${isAdd ? '+' : '-'} ${fmtInt(rb)} = ${fmtInt(est)}`
      };
    }

    if (mode === 'add-3' || mode === 'add-4' || mode === 'add-5') {
      const min = mode === 'add-5' ? 12345 : mode === 'add-4' ? 1250 : 240;
      const max = mode === 'add-5' ? 79999 : mode === 'add-4' ? 8999 : 899;
      const minCarries = diff === 'gentle' ? 1 : 2;
      let a = 0;
      let b = 0;
      for (let tries = 0; tries < 40; tries++) {
        a = randInt(min, max);
        b = randInt(min, max);
        if (countAdditionCarries(a, b) >= minCarries) break;
      }
      const sum = a + b;
      return {
        grade: 4,
        topicId: 'g4-add-sub',
        topic: 'Multi-Digit Addition',
        promptHtml: `Add and show your regrouping: <span class="math-expr">${fmtInt(a)} + ${fmtInt(b)}</span>`,
        promptText: `Add and show your regrouping: ${fmtInt(a)} + ${fmtInt(b)}`,
        placeholder: 'Type the sum...',
        answer: { type: 'integer', value: sum },
        displayAnswer: fmtInt(sum),
        hint: 'Line up the ones, tens, hundreds, and thousands in grid columns. Start adding from the ones column on the right and carry any 10s.',
        solutionSteps: `${fmtInt(a)} + ${fmtInt(b)} = ${fmtInt(sum)}`
      };
    }

    if (mode === 'sub-zeros') {
      // Guarantee borrowing across at least one zero (e.g. 5,024 - 1,687 or 7,003 - 2,458)
      const thousands = diff === 'challenge' ? randInt(20, 89) : randInt(3, 9);
      const tens = diff === 'challenge' ? 0 : pick([0, randInt(1, 4)]);
      const ones = randInt(1, 6);
      const a = thousands * 1000 + tens * 10 + ones;
      let b = randInt(1245, a - 450);
      for (let tries = 0; tries < 30; tries++) {
        b = randInt(diff === 'challenge' ? 4500 : 1245, a - 450);
        if (b % 10 > a % 10 && Math.floor((b / 100) % 10) >= 3) break;
      }
      const diffVal = a - b;
      return {
        grade: 4,
        topicId: 'g4-add-sub',
        topic: 'Subtraction Across Zeros',
        promptHtml: `Subtract and show your borrowing: <span class="math-expr">${fmtInt(a)} − ${fmtInt(b)}</span>`,
        promptText: `Subtract and show your borrowing: ${fmtInt(a)} - ${fmtInt(b)}`,
        placeholder: 'Type the difference...',
        answer: { type: 'integer', value: diffVal },
        displayAnswer: fmtInt(diffVal),
        hint: 'Stack the numbers carefully in the grid boxes. When borrowing across a 0, regroup from the next non-zero place to the left.',
        solutionSteps: `${fmtInt(a)} - ${fmtInt(b)} = ${fmtInt(diffVal)}`
      };
    }

    // Standard / gentle multi-digit subtraction with regrouping
    const minA = mode === 'sub-3' ? 420 : diff === 'challenge' ? 24000 : 4100;
    const maxA = mode === 'sub-3' ? 980 : 95400;
    const minB = mode === 'sub-3' ? 145 : 1350;
    const minBorrows = diff === 'gentle' ? 1 : 2;
    let a = 0;
    let b = 0;
    for (let tries = 0; tries < 40; tries++) {
      a = randInt(minA, maxA);
      b = randInt(minB, a - (mode === 'sub-3' ? 90 : 600));
      if (countSubtractionBorrows(a, b) >= minBorrows) break;
    }
    const diffVal = a - b;
    return {
      grade: 4,
      topicId: 'g4-add-sub',
      topic: 'Multi-Digit Subtraction',
      promptHtml: `Subtract and show your regrouping: <span class="math-expr">${fmtInt(a)} − ${fmtInt(b)}</span>`,
      promptText: `Subtract and show your regrouping: ${fmtInt(a)} - ${fmtInt(b)}`,
      placeholder: 'Type the difference...',
      answer: { type: 'integer', value: diffVal },
      displayAnswer: fmtInt(diffVal),
      hint: 'Align place values in columns. Remember: if the top digit is smaller than the bottom digit, regroup 10 from the column to the left.',
      solutionSteps: `${fmtInt(a)} - ${fmtInt(b)} = ${fmtInt(diffVal)}`
    };
  }

  function genG4Mult(difficulty, forcedMode) {
    const diff = normDiff(difficulty);
    const mode =
      forcedMode ||
      (diff === 'gentle'
        ? pick(['2x1', '3x1', '2x2-small'])
        : diff === 'challenge'
        ? pick(['4x1', '2x2', '2x2'])
        : pick(['4x1', '3x1', '2x2', '2x2']));
    let a;
    let b;
    let label;
    let hint;

    if (mode === '2x1') {
      a = randInt(24, 96);
      b = randInt(3, 8);
      label = 'Multiplication (2×1)';
      hint = `Multiply ${a % 10} × ${b} first, then ${Math.floor(a / 10) * 10} × ${b}, and add.`;
    } else if (mode === '4x1') {
      a = randInt(diff === 'challenge' ? 2456 : 1234, diff === 'challenge' ? 8976 : 4987);
      b = randInt(diff === 'challenge' ? 6 : 3, 9);
      label = 'Multiplication (4×1)';
      hint = `Multiply each place value of ${fmtInt(a)} by ${b}, starting with the ones digit (${a % 10} × ${b}), and add any carried tens.`;
    } else if (mode === '3x1') {
      a = randInt(135, 789);
      b = randInt(3, 8);
      label = 'Multiplication (3×1)';
      hint = `Multiply ${a} × ${b} column by column (or break ${a} into hundreds + tens + ones and add the partial products).`;
    } else {
      a = mode === '2x2-small' ? randInt(13, 38) : randInt(diff === 'challenge' ? 46 : 23, 94);
      b = mode === '2x2-small' ? randInt(12, 26) : randInt(diff === 'challenge' ? 34 : 14, 89);
      if (a % 10 === 0) a += randInt(2, 8);
      if (b % 10 === 0) b += randInt(2, 8);
      label = 'Multiplication (2×2)';
      const bOnes = b % 10;
      const bTens = Math.floor(b / 10) * 10;
      hint = `Find two partial products: first ${a} × ${bOnes}, then ${a} × ${bTens} (don't forget the placeholder 0!), then add them.`;
    }

    const prod = a * b;
    return {
      grade: 4,
      topicId: 'g4-mult',
      topic: label,
      promptHtml: `Multiply and show your work: <span class="math-expr">${fmtInt(a)} × ${fmtInt(b)}</span>`,
      promptText: `Multiply and show your work: ${fmtInt(a)} × ${fmtInt(b)}`,
      placeholder: 'Type the product...',
      answer: { type: 'integer', value: prod },
      displayAnswer: fmtInt(prod),
      hint,
      solutionSteps: `${fmtInt(a)} × ${fmtInt(b)} = ${fmtInt(prod)}`
    };
  }

  function genG4LongDiv(difficulty, forcedMode) {
    const diff = normDiff(difficulty);
    const withRem =
      forcedMode === 'with-rem'
        ? true
        : forcedMode === 'exact'
        ? false
        : diff === 'gentle'
        ? Math.random() < 0.35
        : diff === 'challenge'
        ? Math.random() < 0.7
        : Math.random() < 0.55;
    const divisor = diff === 'gentle' ? randInt(2, 6) : diff === 'challenge' ? randInt(6, 9) : randInt(3, 9);
    const quotient = diff === 'gentle' ? randInt(14, 65) : diff === 'challenge' ? randInt(145, 780) : randInt(28, 340);
    const remainder = withRem ? randInt(1, divisor - 1) : 0;
    const dividend = divisor * quotient + remainder;

    const display = withRem ? `${fmtInt(quotient)} R${remainder}` : fmtInt(quotient);
    const firstDigits = String(dividend).slice(0, Number(String(dividend)[0]) >= divisor ? 1 : 2);

    return {
      grade: 4,
      topicId: 'g4-long-div',
      topic: withRem ? 'Long Division (Remainders)' : 'Long Division (Exact)',
      promptHtml: `Solve using long division: <span class="math-expr">${fmtInt(dividend)} ÷ ${divisor}</span>`,
      promptText: `Solve using long division: ${fmtInt(dividend)} ÷ ${divisor}`,
      placeholder: withRem ? 'e.g. 57 R5' : 'Type quotient (or e.g. 57 R5)...',
      quickKeys: [' R'],
      answer: { type: 'remainder', quotient, remainder },
      displayAnswer: display,
      hint: `Divide, Multiply, Subtract, Bring Down. Start by asking how many ${divisor}s fit into ${firstDigits}.`,
      solutionSteps: `${fmtInt(dividend)} ÷ ${divisor} = ${display} (Check: ${divisor} × ${quotient}${withRem ? ` + ${remainder}` : ''} = ${fmtInt(dividend)})`
    };
  }

  function genG4PlaceValue(difficulty, forcedMode) {
    const mode = forcedMode || pick(['value-digit', 'round', 'compare']);

    if (mode === 'value-digit') {
      // Distinct digits in a 5- or 6-digit number so the underlined digit is unambiguous
      const len = pick([5, 6]);
      const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, len);
      const rawNum = Number(digits.join(''));
      const formatted = fmtInt(rawNum);
      // Pick which digit position (0 = highest place, up to len-2 so it's at least tens place)
      const digitPos = randInt(0, len - 2);
      const placePower = len - 1 - digitPos;
      const digitVal = digits[digitPos];
      const fullVal = digitVal * Math.pow(10, placePower);
      const placeNames = ['ones', 'tens', 'hundreds', 'thousands', 'ten-thousands', 'hundred-thousands'];

      // Map digitPos into formatted string index (skipping commas)
      let seen = 0;
      let strIdx = 0;
      for (let i = 0; i < formatted.length; i++) {
        if (/\d/.test(formatted[i])) {
          if (seen === digitPos) {
            strIdx = i;
            break;
          }
          seen++;
        }
      }

      return {
        grade: 4,
        topicId: 'g4-place-value',
        topic: 'Place Value',
        promptHtml: `What is the <strong>value</strong> of the underlined digit in <span class="math-expr">${underlineDigitHtml(formatted, strIdx)}</span>?`,
        promptText: `What is the value of the digit ${digitVal} (in the ${placeNames[placePower]} place) in ${formatted}?`,
        placeholder: 'e.g. 70,000',
        answer: { type: 'integer', value: fullVal },
        displayAnswer: fmtInt(fullVal),
        hint: `Count the place values from right to left (ones, tens, hundreds, thousands...). The ${digitVal} is in the ${placeNames[placePower]} place.`,
        solutionSteps: `${digitVal} in the ${placeNames[placePower]} place has a value of ${fmtInt(fullVal)}.`
      };
    }

    if (mode === 'round') {
      const places = [
        { name: 'ten', factor: 10, min: 1200, max: 9899 },
        { name: 'hundred', factor: 100, min: 3200, max: 49899 },
        { name: 'thousand', factor: 1000, min: 12300, max: 389900 },
        { name: 'ten-thousand', factor: 10000, min: 112000, max: 894999 }
      ];
      const chosen = pick(places);
      let n = randInt(chosen.min, chosen.max);
      if (n % chosen.factor === 0) n += Math.floor(chosen.factor / 2);
      const rounded = Math.round(n / chosen.factor) * chosen.factor;

      return {
        grade: 4,
        topicId: 'g4-place-value',
        topic: 'Rounding Numbers',
        promptHtml: `Round <span class="math-expr">${fmtInt(n)}</span> to the nearest <strong>${chosen.name}</strong>.`,
        promptText: `Round ${fmtInt(n)} to the nearest ${chosen.name}.`,
        placeholder: 'Type rounded number...',
        answer: { type: 'integer', value: rounded },
        displayAnswer: fmtInt(rounded),
        hint: `Find the ${chosen.name}s digit and look at the digit right next to it on the right: 5 or more rounds up, 4 or less stays the same.`,
        solutionSteps: `${fmtInt(n)} rounded to the nearest ${chosen.name} is ${fmtInt(rounded)}.`
      };
    }

    // Compare two close multi-digit numbers
    const base = randInt(12, 89) * 10000;
    const diffType = pick(['less', 'greater', 'equal']);
    let a = base + randInt(1000, 8999);
    let b;
    if (diffType === 'equal') {
      b = a;
    } else {
      // Make numbers look close (swap adjacent digits or tweak hundreds/tens)
      const delta = pick([10, 90, 100, 900, 1000]);
      b = diffType === 'less' ? a + delta : Math.max(10000, a - delta);
    }
    const symbol = a < b ? '<' : a > b ? '>' : '=';

    return {
      grade: 4,
      topicId: 'g4-place-value',
      topic: 'Comparing Numbers',
      promptHtml: `Compare using <strong>&lt;</strong>, <strong>&gt;</strong>, or <strong>=</strong>: <span class="math-expr">${fmtInt(a)} &nbsp;○&nbsp; ${fmtInt(b)}</span>`,
      promptText: `Compare using <, >, or =: ${fmtInt(a)} ___ ${fmtInt(b)}`,
      placeholder: 'Type <, >, or =',
      quickKeys: ['<', '>', '='],
      answer: { type: 'comparison', symbol },
      displayAnswer: `${fmtInt(a)} ${symbol} ${fmtInt(b)}`,
      hint: 'Compare digits from left to right starting with the largest place value until you find two digits that are different.',
      solutionSteps: `${fmtInt(a)} ${symbol} ${fmtInt(b)}`
    };
  }

  function genG4Fractions(difficulty, forcedMode) {
    const diff = normDiff(difficulty);
    const mode =
      forcedMode === 'like-add-sub'
        ? pick(['like-add', 'like-sub'])
        : forcedMode === 'mixed-add-sub'
        ? pick(['mixed-add', 'mixed-sub'])
        : forcedMode ||
          (diff === 'gentle'
            ? pick(['equivalent', 'like-add', 'like-sub', 'compare'])
            : diff === 'challenge'
            ? pick(['compare', 'mixed-add', 'mixed-sub', 'mixed-sub', 'equivalent'])
            : pick(['equivalent', 'compare', 'like-add', 'like-sub', 'mixed-add', 'mixed-sub']));

    if (mode === 'equivalent') {
      const den = pick([2, 3, 4, 5, 6, 8]);
      const num = randInt(1, den - 1);
      const mult = randInt(2, 6);
      const newNum = num * mult;
      const newDen = den * mult;
      const missingTop = Math.random() < 0.6;

      if (missingTop) {
        return {
          grade: 4,
          topicId: 'g4-fractions',
          topic: 'Equivalent Fractions',
          promptHtml: `Find the missing number to make equivalent fractions: <span class="math-expr">${fracHtml(num, den)} = ${fracHtml('?', newDen)}</span>`,
          promptText: `Find the missing number: ${num}/${den} = ?/${newDen}`,
          placeholder: 'Type the missing number...',
          answer: { type: 'integer', value: newNum },
          displayAnswer: String(newNum),
          hint: `Ask: ${den} × what = ${newDen}? Multiply the numerator (${num}) by that same number (${mult}).`,
          solutionSteps: `${num}/${den} × ${mult}/${mult} = ${newNum}/${newDen}, so ? = ${newNum}`
        };
      }

      return {
        grade: 4,
        topicId: 'g4-fractions',
        topic: 'Equivalent Fractions',
        promptHtml: `Find the missing denominator: <span class="math-expr">${fracHtml(num, den)} = ${fracHtml(newNum, '?')}</span>`,
        promptText: `Find the missing denominator: ${num}/${den} = ${newNum}/?`,
        placeholder: 'Type the missing number...',
        answer: { type: 'integer', value: newDen },
        displayAnswer: String(newDen),
        hint: `Since ${num} × ${mult} = ${newNum}, multiply the denominator (${den}) by ${mult} as well.`,
        solutionSteps: `${num}/${den} × ${mult}/${mult} = ${newNum}/${newDen}, so ? = ${newDen}`
      };
    }

    if (mode === 'compare') {
      const dens = [2, 3, 4, 5, 6, 8, 10, 12];
      let d1 = pick(dens);
      let d2 = pick(dens);
      while (d1 === d2) d2 = pick(dens);
      const n1 = randInt(1, d1 - 1);
      const n2 = randInt(1, d2 - 1);
      const left = n1 * d2;
      const right = n2 * d1;
      const symbol = left < right ? '<' : left > right ? '>' : '=';
      const common = lcm(d1, d2);

      return {
        grade: 4,
        topicId: 'g4-fractions',
        topic: 'Comparing Fractions',
        promptHtml: `Compare using <strong>&lt;</strong>, <strong>&gt;</strong>, or <strong>=</strong>: <span class="math-expr">${fracHtml(n1, d1)} &nbsp;○&nbsp; ${fracHtml(n2, d2)}</span>`,
        promptText: `Compare using <, >, or =: ${n1}/${d1} ___ ${n2}/${d2}`,
        placeholder: 'Type <, >, or =',
        quickKeys: ['<', '>', '='],
        answer: { type: 'comparison', symbol },
        displayAnswer: `${n1}/${d1} ${symbol} ${n2}/${d2}`,
        hint: `Convert both fractions to a common denominator (${common}), or compare both to 1/2.`,
        solutionSteps: `${n1}/${d1} = ${(n1 * common) / d1}/${common} and ${n2}/${d2} = ${(n2 * common) / d2}/${common}, so ${n1}/${d1} ${symbol} ${n2}/${d2}`
      };
    }

    if (mode === 'like-add') {
      const d = pick([4, 5, 6, 8, 10, 12]);
      const n1 = randInt(2, d - 1);
      const n2 = randInt(2, d - 1);
      const sumNum = n1 + n2;
      return {
        grade: 4,
        topicId: 'g4-fractions',
        topic: 'Fractions (Like Denominators)',
        promptHtml: `Add the fractions (simplify if you can): <span class="math-expr">${fracHtml(n1, d)} + ${fracHtml(n2, d)}</span>`,
        promptText: `Add the fractions: ${n1}/${d} + ${n2}/${d}`,
        placeholder: 'e.g. 1 1/4 or 5/4',
        quickKeys: ['/'],
        answer: { type: 'fraction', num: sumNum, den: d },
        displayAnswer: formatFractionDisplay(sumNum, d),
        hint: `Keep the denominator ${d} the same and add the numerators: ${n1} + ${n2}.`,
        solutionSteps: `${n1}/${d} + ${n2}/${d} = ${sumNum}/${d} = ${formatFractionDisplay(sumNum, d)}`
      };
    }

    if (mode === 'like-sub') {
      const d = pick([5, 6, 8, 10, 12]);
      const n1 = randInt(Math.ceil(d / 2), d - 1);
      const n2 = randInt(1, n1 - 1);
      const diffNum = n1 - n2;
      return {
        grade: 4,
        topicId: 'g4-fractions',
        topic: 'Fractions (Like Denominators)',
        promptHtml: `Subtract the fractions: <span class="math-expr">${fracHtml(n1, d)} − ${fracHtml(n2, d)}</span>`,
        promptText: `Subtract the fractions: ${n1}/${d} - ${n2}/${d}`,
        placeholder: 'e.g. 3/8',
        quickKeys: ['/'],
        answer: { type: 'fraction', num: diffNum, den: d },
        displayAnswer: formatFractionDisplay(diffNum, d),
        hint: `Keep the denominator ${d} and subtract the numerators: ${n1} − ${n2}.`,
        solutionSteps: `${n1}/${d} - ${n2}/${d} = ${diffNum}/${d} = ${formatFractionDisplay(diffNum, d)}`
      };
    }

    if (mode === 'mixed-add') {
      const d = pick([4, 5, 6, 8]);
      const w1 = randInt(1, 5);
      const w2 = randInt(1, 4);
      const n1 = randInt(1, d - 1);
      const n2 = randInt(1, d - 1);
      const totalNum = (w1 + w2) * d + n1 + n2;
      return {
        grade: 4,
        topicId: 'g4-fractions',
        topic: 'Mixed Numbers',
        promptHtml: `Add the mixed numbers: <span class="math-expr">${mixedHtml(w1, n1, d)} + ${mixedHtml(w2, n2, d)}</span>`,
        promptText: `Add the mixed numbers: ${w1} ${n1}/${d} + ${w2} ${n2}/${d}`,
        placeholder: 'e.g. 4 3/8',
        quickKeys: ['/'],
        answer: { type: 'fraction', num: totalNum, den: d },
        displayAnswer: formatFractionDisplay(totalNum, d),
        hint: `Add the whole numbers (${w1} + ${w2}) and add the fractions (${n1}/${d} + ${n2}/${d}). If the fraction is ${d}/${d} or bigger, trade ${d}/${d} for 1 whole!`,
        solutionSteps: `${w1} ${n1}/${d} + ${w2} ${n2}/${d} = ${formatFractionDisplay(totalNum, d)}`
      };
    }

    // mixed-sub (with optional regrouping a whole)
    const d = pick([4, 5, 6, 8]);
    const w1 = randInt(3, 7);
    const w2 = randInt(1, w1 - 1);
    const n1 = randInt(1, d - 2);
    const n2 = randInt(n1 + 1, d - 1); // Forces borrowing 1 whole!
    const totalNum = (w1 * d + n1) - (w2 * d + n2);
    return {
      grade: 4,
      topicId: 'g4-fractions',
      topic: 'Mixed Numbers (Regrouping)',
      promptHtml: `Subtract the mixed numbers: <span class="math-expr">${mixedHtml(w1, n1, d)} − ${mixedHtml(w2, n2, d)}</span>`,
      promptText: `Subtract the mixed numbers: ${w1} ${n1}/${d} - ${w2} ${n2}/${d}`,
      placeholder: 'e.g. 2 3/8',
      quickKeys: ['/'],
      answer: { type: 'fraction', num: totalNum, den: d },
      displayAnswer: formatFractionDisplay(totalNum, d),
      hint: `Since ${n1}/${d} is smaller than ${n2}/${d}, borrow 1 whole (= ${d}/${d}) from ${w1} to rewrite ${w1} ${n1}/${d} as ${w1 - 1} ${n1 + d}/${d}.`,
      solutionSteps: `${w1 - 1} ${n1 + d}/${d} - ${w2} ${n2}/${d} = ${formatFractionDisplay(totalNum, d)}`
    };
  }

  function genG4AreaPerimeter(difficulty, forcedMode) {
    const diff = normDiff(difficulty);
    const unit = pick(['cm', 'in', 'ft', 'm']);
    const mode =
      forcedMode === 'missing-side'
        ? pick(['missing-side-area', 'missing-side-perim'])
        : forcedMode ||
          (diff === 'gentle'
            ? pick(['area', 'perimeter'])
            : diff === 'challenge'
            ? pick(['missing-side-area', 'missing-side-perim', 'area', 'perimeter'])
            : pick(['area', 'perimeter', 'missing-side-area', 'missing-side-perim']));
    const length = diff === 'gentle' ? randInt(5, 12) : diff === 'challenge' ? randInt(14, 32) : randInt(7, 24);
    const width = diff === 'gentle' ? randInt(3, length - 1) : randInt(4, Math.min(diff === 'challenge' ? 22 : 16, length - 1));

    if (mode === 'area') {
      const area = length * width;
      return {
        grade: 4,
        topicId: 'g4-area-perimeter',
        topic: 'Area of a Rectangle',
        promptHtml: `Find the <strong>area</strong> of a rectangle with length <strong>${length} ${unit}</strong> and width <strong>${width} ${unit}</strong>.`,
        promptText: `Find the area of a rectangle with length ${length} ${unit} and width ${width} ${unit}.`,
        diagramHtml: rectDiagramSvg(`${length} ${unit}`, `${width} ${unit}`),
        placeholder: `Area in sq ${unit}...`,
        units: [unit, `sq ${unit}`, `${unit}2`, `${unit}²`],
        answer: { type: 'integer', value: area },
        displayAnswer: `${fmtInt(area)} sq ${unit}`,
        hint: 'Area of a rectangle = length × width.',
        solutionSteps: `Area = ${length} × ${width} = ${fmtInt(area)} sq ${unit}`
      };
    }

    if (mode === 'perimeter') {
      const perim = 2 * (length + width);
      return {
        grade: 4,
        topicId: 'g4-area-perimeter',
        topic: 'Perimeter of a Rectangle',
        promptHtml: `Find the <strong>perimeter</strong> of a rectangle with length <strong>${length} ${unit}</strong> and width <strong>${width} ${unit}</strong>.`,
        promptText: `Find the perimeter of a rectangle with length ${length} ${unit} and width ${width} ${unit}.`,
        diagramHtml: rectDiagramSvg(`${length} ${unit}`, `${width} ${unit}`),
        placeholder: `Perimeter in ${unit}...`,
        units: [unit],
        answer: { type: 'integer', value: perim },
        displayAnswer: `${fmtInt(perim)} ${unit}`,
        hint: 'Perimeter is the distance all the way around: add all 4 sides (length + width + length + width).',
        solutionSteps: `Perimeter = 2 × (${length} + ${width}) = ${fmtInt(perim)} ${unit}`
      };
    }

    if (mode === 'missing-side-area') {
      const area = length * width;
      return {
        grade: 4,
        topicId: 'g4-area-perimeter',
        topic: 'Area · Missing Side',
        promptHtml: `A rectangle has an area of <strong>${fmtInt(area)} sq ${unit}</strong> and a width of <strong>${width} ${unit}</strong>. What is its length?`,
        promptText: `A rectangle has an area of ${fmtInt(area)} sq ${unit} and a width of ${width} ${unit}. What is its length?`,
        diagramHtml: rectDiagramSvg(`? ${unit}`, `${width} ${unit}`),
        placeholder: `Length in ${unit}...`,
        units: [unit],
        answer: { type: 'integer', value: length },
        displayAnswer: `${length} ${unit}`,
        hint: `Since Area = length × width, divide the area (${area}) by the width (${width}).`,
        solutionSteps: `${area} ÷ ${width} = ${length} ${unit}`
      };
    }

    const perim = 2 * (length + width);
    return {
      grade: 4,
      topicId: 'g4-area-perimeter',
      topic: 'Perimeter · Missing Side',
      promptHtml: `A rectangle has a perimeter of <strong>${perim} ${unit}</strong> and a length of <strong>${length} ${unit}</strong>. What is its width?`,
      promptText: `A rectangle has a perimeter of ${perim} ${unit} and a length of ${length} ${unit}. What is its width?`,
      diagramHtml: rectDiagramSvg(`${length} ${unit}`, `? ${unit}`),
      placeholder: `Width in ${unit}...`,
      units: [unit],
      answer: { type: 'integer', value: width },
      displayAnswer: `${width} ${unit}`,
      hint: `Two lengths equal ${length} + ${length} = ${2 * length}. Subtract that from ${perim}, then divide by 2 for one width.`,
      solutionSteps: `(${perim} - ${2 * length}) ÷ 2 = ${width} ${unit}`
    };
  }

  // =========================================================================
  // 5TH GRADE GENERATORS
  // =========================================================================

  function genG5MultDiv(difficulty, forcedMode) {
    const diff = normDiff(difficulty);
    const mode =
      forcedMode === 'div-2d'
        ? pick(['div-2d-exact', 'div-2d-rem'])
        : forcedMode ||
          (diff === 'gentle'
            ? pick(['3x2-mult', 'div-2d-exact'])
            : diff === 'challenge'
            ? pick(['3x2-mult', 'div-2d-rem', 'div-2d-rem'])
            : pick(['3x2-mult', '3x2-mult', 'div-2d-exact', 'div-2d-rem']));

    if (mode === '3x2-mult') {
      let a = diff === 'gentle' ? randInt(112, 345) : diff === 'challenge' ? randInt(428, 987) : randInt(134, 896);
      let b = diff === 'gentle' ? randInt(12, 34) : diff === 'challenge' ? randInt(46, 94) : randInt(23, 89);
      if (a % 10 === 0) a += randInt(2, 7);
      if (b % 10 === 0) b += randInt(2, 7);
      const prod = a * b;
      return {
        grade: 5,
        topicId: 'g5-mult-div',
        topic: 'Multi-Digit Multiplication (3×2)',
        promptHtml: `Multiply and show your partial products: <span class="math-expr">${fmtInt(a)} × ${b}</span>`,
        promptText: `Multiply and show your partial products: ${fmtInt(a)} × ${b}`,
        placeholder: 'Type the product...',
        answer: { type: 'integer', value: prod },
        displayAnswer: fmtInt(prod),
        hint: `Multiply ${a} × ${b % 10} first, then multiply ${a} × ${Math.floor(b / 10) * 10} (remember the zero in the ones place), and add.`,
        solutionSteps: `${a} × ${b % 10} = ${fmtInt(a * (b % 10))}; ${a} × ${Math.floor(b / 10) * 10} = ${fmtInt(a * Math.floor(b / 10) * 10)}; Total = ${fmtInt(prod)}`
      };
    }

    const withRem = mode === 'div-2d-rem';
    const divisor =
      diff === 'gentle'
        ? pick([12, 14, 15, 16, 20, 25])
        : diff === 'challenge'
        ? pick([23, 27, 29, 34, 37, 43, 47, 52])
        : pick([12, 14, 15, 16, 18, 21, 23, 24, 25, 26, 28, 32, 34, 36, 42, 45]);
    const quotient = diff === 'gentle' ? randInt(12, 35) : diff === 'challenge' ? randInt(38, 128) : randInt(16, 89);
    const remainder = withRem ? randInt(2, divisor - 1) : 0;
    const dividend = divisor * quotient + remainder;
    const display = withRem ? `${quotient} R${remainder}` : String(quotient);

    return {
      grade: 5,
      topicId: 'g5-mult-div',
      topic: withRem ? 'Long Division (2-Digit Divisor · R)' : 'Long Division (2-Digit Divisor)',
      promptHtml: `Divide and show every step: <span class="math-expr">${fmtInt(dividend)} ÷ ${divisor}</span>`,
      promptText: `Divide and show every step: ${fmtInt(dividend)} ÷ ${divisor}`,
      placeholder: withRem ? 'e.g. 34 R7' : 'Type quotient...',
      quickKeys: [' R'],
      answer: { type: 'remainder', quotient, remainder },
      displayAnswer: display,
      hint: `Round ${divisor} to the nearest ten (about ${Math.round(divisor / 10) * 10}) to estimate each quotient digit, then multiply ${divisor} by your estimate to check.`,
      solutionSteps: `${fmtInt(dividend)} ÷ ${divisor} = ${display}`
    };
  }

  function genG5Fractions(difficulty, forcedMode) {
    const diff = normDiff(difficulty);
    const mode =
      forcedMode === 'unlike-add-sub'
        ? pick(['unlike-add', 'unlike-sub'])
        : forcedMode ||
          (diff === 'gentle'
            ? pick(['unlike-add', 'unlike-sub', 'mult-frac'])
            : diff === 'challenge'
            ? pick(['mixed-unlike', 'unlike-sub', 'mult-frac', 'div-unit-frac'])
            : pick(['unlike-add', 'unlike-sub', 'mixed-unlike', 'mult-frac', 'div-unit-frac']));

    if (mode === 'unlike-add') {
      const pairs = [
        [3, 4], [2, 3], [4, 5], [3, 5], [4, 6], [3, 8], [5, 6], [4, 10], [6, 8], [3, 10]
      ];
      const [d1, d2] = pick(pairs);
      const n1 = randInt(1, d1 - 1);
      const n2 = randInt(1, d2 - 1);
      const common = lcm(d1, d2);
      const sumNum = (n1 * common) / d1 + (n2 * common) / d2;

      return {
        grade: 5,
        topicId: 'g5-fractions',
        topic: 'Adding Unlike Fractions',
        promptHtml: `Find a common denominator and add: <span class="math-expr">${fracHtml(n1, d1)} + ${fracHtml(n2, d2)}</span>`,
        promptText: `Add: ${n1}/${d1} + ${n2}/${d2}`,
        placeholder: 'e.g. 1 5/12 or 17/12',
        quickKeys: ['/'],
        answer: { type: 'fraction', num: sumNum, den: common },
        displayAnswer: formatFractionDisplay(sumNum, common),
        hint: `Both ${d1} and ${d2} go into ${common}. Convert both fractions to denominator ${common} first.`,
        solutionSteps: `${(n1 * common) / d1}/${common} + ${(n2 * common) / d2}/${common} = ${sumNum}/${common} = ${formatFractionDisplay(sumNum, common)}`
      };
    }

    if (mode === 'unlike-sub') {
      const pairs = [
        [2, 3], [3, 4], [4, 5], [3, 5], [4, 6], [5, 6], [3, 8], [6, 8]
      ];
      const [da, db] = pick(pairs);
      let n1 = randInt(1, da - 1);
      let n2 = randInt(1, db - 1);
      let d1 = da;
      let d2 = db;
      if (n1 * d2 === n2 * d1) n1 = Math.min(d1 - 1, n1 + 1);
      if (n1 * d2 < n2 * d1) {
        [n1, d1, n2, d2] = [n2, d2, n1, d1];
      }
      const common = lcm(d1, d2);
      const diffNum = (n1 * common) / d1 - (n2 * common) / d2;

      return {
        grade: 5,
        topicId: 'g5-fractions',
        topic: 'Subtracting Unlike Fractions',
        promptHtml: `Find a common denominator and subtract: <span class="math-expr">${fracHtml(n1, d1)} − ${fracHtml(n2, d2)}</span>`,
        promptText: `Subtract: ${n1}/${d1} - ${n2}/${d2}`,
        placeholder: 'e.g. 5/12',
        quickKeys: ['/'],
        answer: { type: 'fraction', num: diffNum, den: common },
        displayAnswer: formatFractionDisplay(diffNum, common),
        hint: `Convert both fractions to the common denominator ${common} before subtracting the numerators.`,
        solutionSteps: `${(n1 * common) / d1}/${common} - ${(n2 * common) / d2}/${common} = ${diffNum}/${common} = ${formatFractionDisplay(diffNum, common)}`
      };
    }

    if (mode === 'mixed-unlike') {
      const [d1, d2] = pick([[2, 3], [3, 4], [2, 5], [4, 6], [3, 6]]);
      const w1 = randInt(2, 5);
      const w2 = randInt(1, 3);
      const n1 = randInt(1, d1 - 1);
      const n2 = randInt(1, d2 - 1);
      const common = lcm(d1, d2);
      const totalNum = (w1 + w2) * common + (n1 * common) / d1 + (n2 * common) / d2;

      return {
        grade: 5,
        topicId: 'g5-fractions',
        topic: 'Adding Mixed Numbers',
        promptHtml: `Add the mixed numbers: <span class="math-expr">${mixedHtml(w1, n1, d1)} + ${mixedHtml(w2, n2, d2)}</span>`,
        promptText: `Add: ${w1} ${n1}/${d1} + ${w2} ${n2}/${d2}`,
        placeholder: 'e.g. 5 7/12',
        quickKeys: ['/'],
        answer: { type: 'fraction', num: totalNum, den: common },
        displayAnswer: formatFractionDisplay(totalNum, common),
        hint: `Rewrite the fractions using common denominator ${common}, add the fractions, and add the whole numbers.`,
        solutionSteps: `${w1} ${n1}/${d1} + ${w2} ${n2}/${d2} = ${formatFractionDisplay(totalNum, common)}`
      };
    }

    if (mode === 'mult-frac') {
      const fracByWhole = Math.random() < 0.35;
      if (fracByWhole) {
        const d = pick([3, 4, 5, 6, 8]);
        const n = randInt(1, d - 1);
        const w = randInt(3, 12);
        const num = n * w;
        return {
          grade: 5,
          topicId: 'g5-fractions',
          topic: 'Multiplying Fractions',
          promptHtml: `Multiply: <span class="math-expr">${fracHtml(n, d)} × ${w}</span>`,
          promptText: `Multiply: ${n}/${d} × ${w}`,
          placeholder: 'e.g. 4 1/2 or 9/2',
          quickKeys: ['/'],
          answer: { type: 'fraction', num, den: d },
          displayAnswer: formatFractionDisplay(num, d),
          hint: `Write ${w} as ${w}/1, then multiply numerator × numerator and denominator × denominator.`,
          solutionSteps: `(${n} × ${w}) / ${d} = ${num}/${d} = ${formatFractionDisplay(num, d)}`
        };
      }

      const d1 = pick([3, 4, 5, 6, 8]);
      const d2 = pick([3, 4, 5, 6, 8]);
      const n1 = randInt(1, d1 - 1);
      const n2 = randInt(1, d2 - 1);
      return {
        grade: 5,
        topicId: 'g5-fractions',
        topic: 'Multiplying Fractions',
        promptHtml: `Multiply and simplify if you can: <span class="math-expr">${fracHtml(n1, d1)} × ${fracHtml(n2, d2)}</span>`,
        promptText: `Multiply: ${n1}/${d1} × ${n2}/${d2}`,
        placeholder: 'e.g. 3/8',
        quickKeys: ['/'],
        answer: { type: 'fraction', num: n1 * n2, den: d1 * d2 },
        displayAnswer: formatFractionDisplay(n1 * n2, d1 * d2),
        hint: `Multiply straight across: (${n1} × ${n2}) over (${d1} × ${d2}), then simplify.`,
        solutionSteps: `${n1 * n2}/${d1 * d2} = ${formatFractionDisplay(n1 * n2, d1 * d2)}`
      };
    }

    // Dividing unit fractions and whole numbers (5.NF.B.7)
    const wholeFirst = Math.random() < 0.5;
    const whole = randInt(2, 9);
    const den = pick([2, 3, 4, 5, 6, 8]);
    if (wholeFirst) {
      const ans = whole * den;
      return {
        grade: 5,
        topicId: 'g5-fractions',
        topic: 'Dividing Fractions',
        promptHtml: `Divide: <span class="math-expr">${whole} ÷ ${fracHtml(1, den)}</span>`,
        promptText: `Divide: ${whole} ÷ 1/${den}`,
        placeholder: 'Type the answer...',
        answer: { type: 'fraction', num: ans, den: 1 },
        displayAnswer: String(ans),
        hint: `Ask: how many 1/${den} pieces fit inside ${whole} wholes? Each whole has ${den} pieces!`,
        solutionSteps: `${whole} ÷ 1/${den} = ${whole} × ${den} = ${ans}`
      };
    }

    return {
      grade: 5,
      topicId: 'g5-fractions',
      topic: 'Dividing Fractions',
      promptHtml: `Divide: <span class="math-expr">${fracHtml(1, den)} ÷ ${whole}</span>`,
      promptText: `Divide: 1/${den} ÷ ${whole}`,
      placeholder: 'e.g. 1/12',
      quickKeys: ['/'],
      answer: { type: 'fraction', num: 1, den: den * whole },
      displayAnswer: `1/${den * whole}`,
      hint: `Splitting 1/${den} into ${whole} equal smaller parts gives 1/(${den} × ${whole}).`,
      solutionSteps: `1/${den} ÷ ${whole} = 1/${den} × 1/${whole} = 1/${den * whole}`
    };
  }

  function genG5Decimals(difficulty, forcedMode) {
    const diff = normDiff(difficulty);
    const mode =
      forcedMode ||
      (diff === 'gentle'
        ? pick(['place-value', 'round', 'estimate-benchmarks', 'add-sub'])
        : diff === 'challenge'
        ? pick(['multiply', 'divide', 'add-sub', 'estimate-benchmarks', 'round'])
        : pick(['place-value', 'round', 'estimate-benchmarks', 'add-sub', 'multiply', 'divide']));

    if (mode === 'estimate-benchmarks') {
      const isAdd = Math.random() < 0.55;
      const useHalfBench = diff === 'gentle' ? Math.random() < 0.35 : Math.random() < 0.55;

      // Pick decimals unmistakably close (within ±0.08) to their benchmark so there is zero ambiguity
      const makeNearBenchmark = (useHalves, minWhole, maxWhole) => {
        const whole = randInt(minWhole, maxWhole);
        const halfStep = useHalves ? pick([0, 0.5, 1]) : pick([0, 1]);
        const target = whole + halfStep;
        let offset = pick([-0.08, -0.07, -0.06, -0.04, -0.03, 0.03, 0.04, 0.06, 0.07, 0.08]);
        if (target + offset <= 0.15) offset = Math.abs(offset);
        const actual = Math.round((target + offset) * 100) / 100;
        return { actual, benchmark: target };
      };

      const maxW = diff === 'challenge' ? 18 : diff === 'gentle' ? 7 : 12;
      let a = makeNearBenchmark(useHalfBench, 2, maxW);
      let b = makeNearBenchmark(useHalfBench, 1, isAdd ? maxW : Math.max(2, Math.floor(a.benchmark) - 1));
      if (!isAdd && a.benchmark <= b.benchmark) {
        a = makeNearBenchmark(useHalfBench, Math.ceil(b.benchmark) + 2, Math.ceil(b.benchmark) + 6);
      }

      const estVal = Math.round((isAdd ? a.benchmark + b.benchmark : a.benchmark - b.benchmark) * 10) / 10;
      const estStr = fmtDec(estVal, 1);
      const aBenchStr = fmtDec(a.benchmark, 1);
      const bBenchStr = fmtDec(b.benchmark, 1);
      const benchRule = useHalfBench
        ? 'the nearest half (0, 0.5, 1, 1.5, ...)'
        : 'the nearest whole number';

      return {
        grade: 5,
        topicId: 'g5-decimals',
        topic: 'Estimate Decimals (Benchmarks)',
        promptHtml: `Estimate the ${isAdd ? 'sum' : 'difference'} using benchmarks — round each decimal to <strong>${benchRule}</strong>: <span class="math-expr">${a.actual.toFixed(2)} ${isAdd ? '+' : '−'} ${b.actual.toFixed(2)}</span>`,
        promptText: `Estimate the ${isAdd ? 'sum' : 'difference'} using benchmarks (${benchRule}): ${a.actual.toFixed(2)} ${isAdd ? '+' : '-'} ${b.actual.toFixed(2)}`,
        placeholder: useHalfBench ? 'e.g. 4.5 or 6' : 'e.g. 8',
        answer: { type: 'decimal', value: estVal },
        displayAnswer: estStr,
        hint: `Find which benchmark each decimal is closest to: ${a.actual.toFixed(2)} is close to ${aBenchStr}, and ${b.actual.toFixed(2)} is close to ${bBenchStr}. Then ${isAdd ? 'add' : 'subtract'} the benchmarks!`,
        solutionSteps: `${a.actual.toFixed(2)} ≈ ${aBenchStr}, ${b.actual.toFixed(2)} ≈ ${bBenchStr} → ${aBenchStr} ${isAdd ? '+' : '-'} ${bBenchStr} = ${estStr}`
      };
    }

    if (mode === 'place-value') {
      const whole = randInt(1, 39);
      const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
      const decStr = `${whole}.${digits.join('')}`;
      const decPos = randInt(0, 2); // 0 = tenths, 1 = hundredths, 2 = thousandths
      const dotIdx = decStr.indexOf('.');
      const targetIdx = dotIdx + 1 + decPos;
      const d = digits[decPos];
      const placeNames = ['tenths', 'hundredths', 'thousandths'];
      const val = d / Math.pow(10, decPos + 1);
      const display = fmtDec(val, decPos + 1);

      return {
        grade: 5,
        topicId: 'g5-decimals',
        topic: 'Decimal Place Value',
        promptHtml: `What is the <strong>value</strong> of the underlined digit in <span class="math-expr">${underlineDigitHtml(decStr, targetIdx)}</span>?`,
        promptText: `What is the value of the digit ${d} in the ${placeNames[decPos]} place of ${decStr}?`,
        placeholder: 'e.g. 0.08',
        answer: { type: 'decimal', value: val },
        displayAnswer: display,
        hint: `After the decimal point, the places are tenths (0.1), hundredths (0.01), and thousandths (0.001).`,
        solutionSteps: `${d} in the ${placeNames[decPos]} place equals ${display}.`
      };
    }

    if (mode === 'round') {
      const whole = randInt(4, 48);
      const frac = randInt(111, 989);
      const raw = Number(`${whole}.${frac}`);
      const target = pick([
        { name: 'whole number', places: 0 },
        { name: 'tenth', places: 1 },
        { name: 'hundredth', places: 2 }
      ]);
      const factor = Math.pow(10, target.places);
      const rounded = Math.round(raw * factor) / factor;
      const display = target.places === 0 ? String(rounded) : rounded.toFixed(target.places);

      return {
        grade: 5,
        topicId: 'g5-decimals',
        topic: 'Rounding Decimals',
        promptHtml: `Round <span class="math-expr">${raw.toFixed(3)}</span> to the nearest <strong>${target.name}</strong>.`,
        promptText: `Round ${raw.toFixed(3)} to the nearest ${target.name}.`,
        placeholder: 'Type rounded decimal...',
        answer: { type: 'decimal', value: rounded },
        displayAnswer: display,
        hint: `Find the ${target.name}s place and look one digit to its right: 5 or more rounds up, 4 or less stays the same.`,
        solutionSteps: `${raw.toFixed(3)} rounded to the nearest ${target.name} is ${display}.`
      };
    }

    if (mode === 'add-sub') {
      const isAdd = Math.random() < 0.5;
      // Use integer hundredths for exact arithmetic
      const aH = randInt(450, 2950);
      let bH = randInt(125, isAdd ? 1850 : aH - 120);
      // Often make one tenths-only and one hundredths to practice aligning decimal points!
      const aClean = Math.random() < 0.5 ? Math.floor(aH / 10) * 10 : aH;
      if (!isAdd && bH >= aClean) bH = aClean - randInt(115, 350);
      const aStr = fmtDec(aClean / 100, 2);
      const bStr = fmtDec(bH / 100, 2);
      const resH = isAdd ? aClean + bH : aClean - bH;
      const resVal = resH / 100;
      const display = fmtDec(resVal, 2);

      return {
        grade: 5,
        topicId: 'g5-decimals',
        topic: isAdd ? 'Adding Decimals' : 'Subtracting Decimals',
        promptHtml: `${isAdd ? 'Add' : 'Subtract'} and line up the decimal points: <span class="math-expr">${aStr} ${isAdd ? '+' : '−'} ${bStr}</span>`,
        promptText: `${isAdd ? 'Add' : 'Subtract'}: ${aStr} ${isAdd ? '+' : '-'} ${bStr}`,
        placeholder: 'e.g. 12.45',
        answer: { type: 'decimal', value: resVal },
        displayAnswer: display,
        hint: 'Line up the decimal points vertically! Add a trailing 0 if one number has fewer decimal places.',
        solutionSteps: `${aStr} ${isAdd ? '+' : '-'} ${bStr} = ${display}`
      };
    }

    if (mode === 'multiply') {
      const bothDec = Math.random() < 0.65;
      if (bothDec) {
        let aT = randInt(14, 96);
        let bT = randInt(12, 84);
        if (aT % 10 === 0) aT += 3;
        if (bT % 10 === 0) bT += 4;
        const prod = (aT * bT) / 100;
        const display = fmtDec(prod, 2);
        return {
          grade: 5,
          topicId: 'g5-decimals',
          topic: 'Multiplying Decimals',
          promptHtml: `Multiply and place the decimal point carefully: <span class="math-expr">${(aT / 10).toFixed(1)} × ${(bT / 10).toFixed(1)}</span>`,
          promptText: `Multiply: ${(aT / 10).toFixed(1)} × ${(bT / 10).toFixed(1)}`,
          placeholder: 'e.g. 14.72',
          answer: { type: 'decimal', value: prod },
          displayAnswer: display,
          hint: `Multiply ${aT} × ${bT} as whole numbers first. Since there are 2 total decimal digits in the factors, place the decimal 2 spots from the right.`,
          solutionSteps: `${aT} × ${bT} = ${aT * bT} → ${display}`
        };
      }

      let aH = randInt(125, 895);
      if (aH % 10 === 0) aH += 5;
      const w = randInt(3, 9);
      const prod = (aH * w) / 100;
      const display = fmtDec(prod, 2);
      return {
        grade: 5,
        topicId: 'g5-decimals',
        topic: 'Multiplying Decimals',
        promptHtml: `Multiply: <span class="math-expr">${(aH / 100).toFixed(2)} × ${w}</span>`,
        promptText: `Multiply: ${(aH / 100).toFixed(2)} × ${w}`,
        placeholder: 'e.g. 21.45',
        answer: { type: 'decimal', value: prod },
        displayAnswer: display,
        hint: `Multiply ${aH} × ${w}, then move the decimal point 2 places from the right.`,
        solutionSteps: `${(aH / 100).toFixed(2)} × ${w} = ${display}`
      };
    }

    // Dividing decimals with clean terminating answer
    const decDivisor = Math.random() < 0.35;
    if (decDivisor) {
      const divisorT = pick([2, 3, 4, 5, 6, 8, 12, 15]); // represents 0.2 .. 1.5
      const quotT = randInt(14, 65); // represents 1.4 .. 6.5
      const dividendH = divisorT * quotT;
      const divStr = (divisorT / 10).toFixed(1);
      const dividendStr = fmtDec(dividendH / 100, 2);
      const ansVal = quotT / 10;
      const display = fmtDec(ansVal, 2);

      return {
        grade: 5,
        topicId: 'g5-decimals',
        topic: 'Dividing Decimals',
        promptHtml: `Divide: <span class="math-expr">${dividendStr} ÷ ${divStr}</span>`,
        promptText: `Divide: ${dividendStr} ÷ ${divStr}`,
        placeholder: 'e.g. 4.5',
        answer: { type: 'decimal', value: ansVal },
        displayAnswer: display,
        hint: `Multiply both numbers by 10 to make the divisor a whole number: ${fmtDec(dividendH / 10, 1)} ÷ ${divisorT}.`,
        solutionSteps: `${dividendStr} ÷ ${divStr} = ${fmtDec(dividendH / 10, 1)} ÷ ${divisorT} = ${display}`
      };
    }

    const divisor = pick([3, 4, 5, 6, 8, 9]);
    const quotH = randInt(125, 745);
    const dividendH = divisor * quotH;
    const dividendStr = fmtDec(dividendH / 100, 2);
    const ansVal = quotH / 100;
    const display = fmtDec(ansVal, 2);

    return {
      grade: 5,
      topicId: 'g5-decimals',
      topic: 'Dividing Decimals',
      promptHtml: `Divide and bring the decimal point straight up: <span class="math-expr">${dividendStr} ÷ ${divisor}</span>`,
      promptText: `Divide: ${dividendStr} ÷ ${divisor}`,
      placeholder: 'e.g. 4.65',
      answer: { type: 'decimal', value: ansVal },
      displayAnswer: display,
      hint: `Set up long division just like whole numbers, and place the decimal point directly above the decimal point in ${dividendStr}.`,
      solutionSteps: `${dividendStr} ÷ ${divisor} = ${display}`
    };
  }

  function genG5Pemdas(difficulty, forcedMode) {
    const diff = normDiff(difficulty);
    const template =
      forcedMode ||
      (diff === 'gentle'
        ? pick(['add-mult-paren', 'two-parens'])
        : diff === 'challenge'
        ? pick(['nested-brackets', 'paren-div-add', 'mult-sub-paren'])
        : pick(['add-mult-paren', 'paren-div-add', 'mult-sub-paren', 'nested-brackets', 'two-parens']));
    let exprHtml = '';
    let exprText = '';
    let value = 0;
    let hint = '';
    let steps = '';

    if (template === 'add-mult-paren') {
      const a = randInt(4, 18);
      const b = randInt(2, 6);
      const c = randInt(9, 18);
      const d = randInt(2, c - 3);
      value = a + b * (c - d);
      exprHtml = `${a} + ${b} × (${c} − ${d})`;
      exprText = `${a} + ${b} × (${c} - ${d})`;
      hint = `Parentheses first (${c} − ${d}), then multiply by ${b}, and add ${a} last.`;
      steps = `${c} - ${d} = ${c - d} → ${b} × ${c - d} = ${b * (c - d)} → ${a} + ${b * (c - d)} = ${value}`;
    } else if (template === 'paren-div-add') {
      const div = pick([2, 3, 4, 5, 6]);
      const innerQ = randInt(3, 9);
      const innerSum = div * innerQ;
      const x = randInt(4, innerSum - 4);
      const y = innerSum - x;
      const m = randInt(2, 6);
      const add = randInt(3, 15);
      value = add + m * innerQ;
      exprHtml = `${add} + ${m} × (${x} + ${y}) ÷ ${div}`;
      exprText = `${add} + ${m} × (${x} + ${y}) ÷ ${div}`;
      hint = `Evaluate (${x} + ${y}) first, then multiply and divide from left to right, and add ${add} last.`;
      steps = `(${x} + ${y}) = ${innerSum} → ${m} × ${innerSum} ÷ ${div} = ${m * innerQ} → ${add} + ${m * innerQ} = ${value}`;
    } else if (template === 'mult-sub-paren') {
      const a = randInt(5, 9);
      const b = randInt(4, 8);
      const c = randInt(3, 10);
      const d = randInt(2, 9);
      const prod = a * b;
      const sum = c + d;
      // Ensure non-negative result
      const bigProd = Math.max(prod, sum + 5);
      const factor1 = bigProd === prod ? a : 7;
      const factor2 = bigProd === prod ? b : 6;
      value = factor1 * factor2 - (c + d);
      exprHtml = `${factor1} × ${factor2} − (${c} + ${d})`;
      exprText = `${factor1} × ${factor2} - (${c} + ${d})`;
      hint = `Find (${c} + ${d}) first, then multiply ${factor1} × ${factor2}, and subtract last.`;
      steps = `${factor1 * factor2} - ${c + d} = ${value}`;
    } else if (template === 'nested-brackets') {
      const mult = randInt(2, 5);
      const a = randInt(3, 8);
      const b = randInt(2, 5);
      const c = randInt(2, 7);
      const inner = a + b * c;
      value = mult * inner;
      exprHtml = `${mult} × [${a} + (${b} × ${c})]`;
      exprText = `${mult} × [${a} + (${b} × ${c})]`;
      hint = `Start inside the innermost parentheses (${b} × ${c}), then finish inside the brackets, then multiply by ${mult}.`;
      steps = `${b} × ${c} = ${b * c} → ${a} + ${b * c} = ${inner} → ${mult} × ${inner} = ${value}`;
    } else {
      const a = randInt(3, 9);
      const b = randInt(2, 8);
      const c = randInt(9, 16);
      const d = randInt(2, c - 3);
      value = (a + b) * (c - d);
      exprHtml = `(${a} + ${b}) × (${c} − ${d})`;
      exprText = `(${a} + ${b}) × (${c} - ${d})`;
      hint = `Solve inside both sets of parentheses first, then multiply the two results together.`;
      steps = `${a + b} × ${c - d} = ${value}`;
    }

    return {
      grade: 5,
      topicId: 'g5-pemdas',
      topic: 'Order of Operations (PEMDAS)',
      promptHtml: `Evaluate step by step: <span class="math-expr">${exprHtml}</span>`,
      promptText: `Evaluate step by step: ${exprText}`,
      placeholder: 'Type the value...',
      answer: { type: 'integer', value },
      displayAnswer: fmtInt(value),
      hint,
      solutionSteps: steps
    };
  }

  function genG5Volume(difficulty, forcedMode) {
    const diff = normDiff(difficulty);
    const unit = pick(['cm', 'in', 'ft', 'm']);
    const mode =
      forcedMode ||
      (diff === 'gentle'
        ? pick(['lwh', 'base-height'])
        : diff === 'challenge'
        ? pick(['missing-dim', 'missing-dim', 'lwh'])
        : pick(['lwh', 'lwh', 'base-height', 'missing-dim']));
    const l = diff === 'gentle' ? randInt(3, 8) : diff === 'challenge' ? randInt(8, 18) : randInt(4, 14);
    const w = diff === 'gentle' ? randInt(2, 6) : diff === 'challenge' ? randInt(5, 12) : randInt(3, 9);
    const h = diff === 'gentle' ? randInt(2, 6) : diff === 'challenge' ? randInt(4, 12) : randInt(3, 10);
    const vol = l * w * h;

    if (mode === 'lwh') {
      return {
        grade: 5,
        topicId: 'g5-volume',
        topic: 'Volume of Rectangular Prisms',
        promptHtml: `Find the <strong>volume</strong> of a rectangular prism with length <strong>${l} ${unit}</strong>, width <strong>${w} ${unit}</strong>, and height <strong>${h} ${unit}</strong>.`,
        promptText: `Find the volume of a rectangular prism: length ${l} ${unit}, width ${w} ${unit}, height ${h} ${unit}.`,
        diagramHtml: prismDiagramSvg(`${l} ${unit}`, `${w} ${unit}`, `${h} ${unit}`),
        placeholder: `Volume in cubic ${unit}...`,
        units: [unit, `cu ${unit}`, `cubic ${unit}`, `${unit}3`, `${unit}³`],
        answer: { type: 'integer', value: vol },
        displayAnswer: `${fmtInt(vol)} cu ${unit}`,
        hint: `Volume = length × width × height. Multiply ${l} × ${w} first, then multiply by ${h}.`,
        solutionSteps: `V = ${l} × ${w} × ${h} = ${fmtInt(vol)} cubic ${unit}`
      };
    }

    if (mode === 'base-height') {
      const baseArea = l * w;
      return {
        grade: 5,
        topicId: 'g5-volume',
        topic: 'Volume (Base Area × Height)',
        promptHtml: `A storage box has a base area of <strong>${baseArea} sq ${unit}</strong> and a height of <strong>${h} ${unit}</strong>. What is its volume?`,
        promptText: `A storage box has a base area of ${baseArea} sq ${unit} and a height of ${h} ${unit}. What is its volume?`,
        placeholder: `Volume in cubic ${unit}...`,
        units: [unit, `cu ${unit}`, `cubic ${unit}`, `${unit}3`, `${unit}³`],
        answer: { type: 'integer', value: vol },
        displayAnswer: `${fmtInt(vol)} cu ${unit}`,
        hint: `Volume = Base area (B) × height (h). Multiply ${baseArea} × ${h}.`,
        solutionSteps: `V = ${baseArea} × ${h} = ${fmtInt(vol)} cubic ${unit}`
      };
    }

    return {
      grade: 5,
      topicId: 'g5-volume',
      topic: 'Volume · Missing Dimension',
      promptHtml: `A rectangular prism has a volume of <strong>${fmtInt(vol)} cubic ${unit}</strong>, length <strong>${l} ${unit}</strong>, and width <strong>${w} ${unit}</strong>. What is its height?`,
      promptText: `A rectangular prism has volume ${fmtInt(vol)} cubic ${unit}, length ${l} ${unit}, and width ${w} ${unit}. What is its height?`,
      diagramHtml: prismDiagramSvg(`${l} ${unit}`, `${w} ${unit}`, `? ${unit}`),
      placeholder: `Height in ${unit}...`,
      units: [unit],
      answer: { type: 'integer', value: h },
      displayAnswer: `${h} ${unit}`,
      hint: `First find the base area (${l} × ${w} = ${l * w}). Then divide the volume (${fmtInt(vol)}) by ${l * w}.`,
      solutionSteps: `Base = ${l * w}; Height = ${fmtInt(vol)} ÷ ${l * w} = ${h} ${unit}`
    };
  }

  function genG5WordProblems(difficulty, forcedMode) {
    const names = ['Maya', 'Liam', 'Noah', 'Sofia', 'Ethan', 'Chloe', 'Lucas', 'Aria'];
    const name = pick(names);
    const scenario = forcedMode || pick(['shopping-change', 'packing-boxes', 'recipe-fractions', 'garden-fence', 'aquarium-volume', 'field-trip']);

    if (scenario === 'shopping-change') {
      const itemA = pick(['notebooks', 'sketchbooks', 'packs of markers']);
      const qtyA = randInt(3, 6);
      const priceACents = pick([245, 275, 325, 350, 385, 425]);
      const itemB = pick(['a binder', 'a pencil case', 'a ruler set']);
      const priceBCents = pick([450, 525, 575, 640, 695]);
      const totalCents = qtyA * priceACents + priceBCents;
      const paidDollars = Math.ceil((totalCents + 200) / 1000) * 10;
      const changeCents = paidDollars * 100 - totalCents;
      const changeVal = changeCents / 100;

      return {
        grade: 5,
        topicId: 'g5-word-problems',
        topic: 'Multi-Step Word Problem',
        promptHtml: `${name} bought <strong>${qtyA} ${itemA}</strong> at <strong>$${(priceACents / 100).toFixed(2)}</strong> each and <strong>${itemB}</strong> for <strong>$${(priceBCents / 100).toFixed(2)}</strong>. If ${name} paid with <strong>$${paidDollars}.00</strong>, how much change should ${name} get back?`,
        promptText: `${name} bought ${qtyA} ${itemA} at $${(priceACents / 100).toFixed(2)} each and ${itemB} for $${(priceBCents / 100).toFixed(2)}. If ${name} paid with $${paidDollars}.00, how much change should ${name} get back?`,
        placeholder: 'e.g. 6.25',
        units: ['dollars', 'dollar'],
        answer: { type: 'decimal', value: changeVal },
        displayAnswer: `$${changeVal.toFixed(2)}`,
        hint: `Step 1: Multiply ${qtyA} × $${(priceACents / 100).toFixed(2)}. Step 2: Add $${(priceBCents / 100).toFixed(2)}. Step 3: Subtract the total from $${paidDollars}.00.`,
        solutionSteps: `${qtyA} × $${(priceACents / 100).toFixed(2)} = $${((qtyA * priceACents) / 100).toFixed(2)}; + $${(priceBCents / 100).toFixed(2)} = $${(totalCents / 100).toFixed(2)}; Change = $${changeVal.toFixed(2)}`
      };
    }

    if (scenario === 'packing-boxes') {
      const crates = randInt(12, 24);
      const perCrate = randInt(18, 32);
      const damaged = randInt(15, 45);
      const perPack = pick([5, 6, 8, 9, 12]);
      // Adjust damaged so remaining divides evenly into packs!
      const rawTotal = crates * perCrate;
      const rem = (rawTotal - damaged) % perPack;
      const adjDamaged = damaged + rem;
      const good = rawTotal - adjDamaged;
      const packs = good / perPack;

      return {
        grade: 5,
        topicId: 'g5-word-problems',
        topic: 'Multi-Step Word Problem',
        promptHtml: `A bakery made <strong>${crates} trays</strong> with <strong>${perCrate} muffins</strong> on each tray. They set aside <strong>${adjDamaged} muffins</strong> for teachers and packed the rest evenly into boxes of <strong>${perPack}</strong>. How many boxes did they fill?`,
        promptText: `A bakery made ${crates} trays with ${perCrate} muffins on each tray. They set aside ${adjDamaged} muffins for teachers and packed the rest evenly into boxes of ${perPack}. How many boxes did they fill?`,
        placeholder: 'Number of boxes...',
        units: ['boxes', 'box'],
        answer: { type: 'integer', value: packs },
        displayAnswer: `${packs} boxes`,
        hint: `Step 1: Multiply ${crates} × ${perCrate} to find total muffins. Step 2: Subtract ${adjDamaged}. Step 3: Divide by ${perPack}.`,
        solutionSteps: `${crates} × ${perCrate} = ${rawTotal}; ${rawTotal} - ${adjDamaged} = ${good}; ${good} ÷ ${perPack} = ${packs} boxes`
      };
    }

    if (scenario === 'recipe-fractions') {
      const [d1, d2] = pick([[2, 4], [3, 6], [4, 8], [2, 3], [3, 4]]);
      const n1 = randInt(1, d1 - 1);
      const n2 = randInt(1, d2 - 1);
      const common = lcm(d1, d2);
      const usedNum = (n1 * common) / d1 + (n2 * common) / d2;
      const startWhole = Math.ceil(usedNum / common) + randInt(1, 2);
      const leftNum = startWhole * common - usedNum;

      return {
        grade: 5,
        topicId: 'g5-word-problems',
        topic: 'Word Problem · Fractions',
        promptHtml: `${name} had <strong>${startWhole} cups</strong> of flour. ${name} used <span class="math-expr">${fracHtml(n1, d1)}</span> cup for pancakes and <span class="math-expr">${fracHtml(n2, d2)}</span> cup for muffins. How many cups of flour are left?`,
        promptText: `${name} had ${startWhole} cups of flour. ${name} used ${n1}/${d1} cup for pancakes and ${n2}/${d2} cup for muffins. How many cups of flour are left?`,
        placeholder: 'e.g. 2 1/4',
        quickKeys: ['/'],
        units: ['cups', 'cup'],
        answer: { type: 'fraction', num: leftNum, den: common },
        displayAnswer: `${formatFractionDisplay(leftNum, common)} cups`,
        hint: `Step 1: Add ${n1}/${d1} + ${n2}/${d2} using common denominator ${common}. Step 2: Subtract that total from ${startWhole}.`,
        solutionSteps: `Used ${formatFractionDisplay(usedNum, common)} cups; ${startWhole} - ${formatFractionDisplay(usedNum, common)} = ${formatFractionDisplay(leftNum, common)} cups`
      };
    }

    if (scenario === 'garden-fence') {
      const l = randInt(12, 26);
      const w = randInt(8, l - 3);
      const perim = 2 * (l + w);
      const costPerFt = randInt(4, 9);
      const gateCost = randInt(25, 60);
      const total = perim * costPerFt + gateCost;

      return {
        grade: 5,
        topicId: 'g5-word-problems',
        topic: 'Word Problem · Perimeter & Cost',
        promptHtml: `${name} is fencing a rectangular garden that is <strong>${l} ft</strong> long and <strong>${w} ft</strong> wide. Fencing costs <strong>$${costPerFt} per foot</strong>, plus <strong>$${gateCost}</strong> for a gate. What is the total cost?`,
        promptText: `${name} is fencing a rectangular garden that is ${l} ft long and ${w} ft wide. Fencing costs $${costPerFt} per foot, plus $${gateCost} for a gate. What is the total cost?`,
        placeholder: 'Total cost in dollars...',
        units: ['dollars', 'dollar'],
        answer: { type: 'integer', value: total },
        displayAnswer: `$${fmtInt(total)}`,
        hint: `Step 1: Find the perimeter of the garden (2 × (${l} + ${w})). Step 2: Multiply by $${costPerFt}. Step 3: Add $${gateCost}.`,
        solutionSteps: `Perimeter = ${perim} ft; ${perim} × $${costPerFt} = $${fmtInt(perim * costPerFt)}; + $${gateCost} = $${fmtInt(total)}`
      };
    }

    if (scenario === 'aquarium-volume') {
      const l = randInt(8, 15);
      const w = randInt(4, 8);
      const h = randInt(6, 10);
      const fillH = h - randInt(2, 3);
      const vol = l * w * fillH;

      return {
        grade: 5,
        topicId: 'g5-word-problems',
        topic: 'Word Problem · Volume',
        promptHtml: `A fish tank is <strong>${l} in</strong> long, <strong>${w} in</strong> wide, and <strong>${h} in</strong> tall. ${name} fills it with water up to <strong>${h - fillH} inches below the top</strong>. What is the volume of the water in cubic inches?`,
        promptText: `A fish tank is ${l} in long, ${w} in wide, and ${h} in tall. ${name} fills it with water up to ${h - fillH} inches below the top. What is the volume of the water in cubic inches?`,
        placeholder: 'Volume in cu in...',
        units: ['cu in', 'cubic inches', 'in', 'in³', 'in3'],
        answer: { type: 'integer', value: vol },
        displayAnswer: `${fmtInt(vol)} cu in`,
        hint: `Step 1: Find the water's height (${h} − ${h - fillH} = ${fillH} in). Step 2: Multiply length × width × water height.`,
        solutionSteps: `Water height = ${fillH} in; Volume = ${l} × ${w} × ${fillH} = ${fmtInt(vol)} cubic inches`
      };
    }

    // field-trip
    const classes = randInt(4, 6);
    const studentsPerClass = randInt(22, 28);
    const adults = randInt(8, 16);
    const totalPeople = classes * studentsPerClass + adults;
    const busCap = pick([36, 40, 44, 48]);
    const buses = Math.ceil(totalPeople / busCap);

    return {
      grade: 5,
      topicId: 'g5-word-problems',
      topic: 'Word Problem · Division & Buses',
      promptHtml: `There are <strong>${classes} classes</strong> of <strong>${studentsPerClass} students</strong> plus <strong>${adults} teachers</strong> going on a museum trip. Each bus holds <strong>${busCap} people</strong>. How many buses are needed so everyone has a seat?`,
      promptText: `There are ${classes} classes of ${studentsPerClass} students plus ${adults} teachers going on a museum trip. Each bus holds ${busCap} people. How many buses are needed so everyone has a seat?`,
      placeholder: 'Number of buses...',
      units: ['buses', 'bus'],
      answer: { type: 'integer', value: buses },
      displayAnswer: `${buses} buses`,
      hint: `Step 1: Find total people (${classes} × ${studentsPerClass} + ${adults}). Step 2: Divide by ${busCap}. If there is a remainder, you'll need 1 extra bus!`,
      solutionSteps: `Total people = ${totalPeople}; ${totalPeople} ÷ ${busCap} = ${Math.floor(totalPeople / busCap)} R${totalPeople % busCap} → ${buses} buses needed`
    };
  }

  // =========================================================================
  // TOPIC CATALOG & SESSION GENERATOR
  // =========================================================================

  const TOPICS = [
    // 4th Grade
    {
      id: 'g4-add-sub',
      grade: 4,
      name: 'Multi-Digit Addition & Subtraction',
      shortName: 'Add & Subtract',
      description: '4- and 5-digit regrouping & borrowing across zeros',
      defaultPaper: 'grid',
      generator: genG4AddSub
    },
    {
      id: 'g4-mult',
      grade: 4,
      name: 'Multi-Digit Multiplication',
      shortName: 'Multiplication',
      description: 'Up to 4×1 and 2×2 partial products',
      defaultPaper: 'grid',
      generator: genG4Mult
    },
    {
      id: 'g4-long-div',
      grade: 4,
      name: 'Long Division',
      shortName: 'Long Division',
      description: '3- and 4-digit ÷ 1-digit (with & without remainders)',
      defaultPaper: 'grid',
      generator: genG4LongDiv
    },
    {
      id: 'g4-place-value',
      grade: 4,
      name: 'Place Value, Rounding & Comparing',
      shortName: 'Place Value & Rounding',
      description: 'Digit values, rounding, and comparing large numbers',
      defaultPaper: 'grid',
      generator: genG4PlaceValue
    },
    {
      id: 'g4-fractions',
      grade: 4,
      name: 'Fractions & Mixed Numbers',
      shortName: 'Fractions (4th)',
      description: 'Equivalent, comparing, like denominators & mixed numbers',
      defaultPaper: 'wide-grid',
      generator: genG4Fractions
    },
    {
      id: 'g4-area-perimeter',
      grade: 4,
      name: 'Area & Perimeter of Rectangles',
      shortName: 'Area & Perimeter',
      description: 'Area, perimeter, and missing side lengths',
      defaultPaper: 'grid',
      generator: genG4AreaPerimeter
    },

    // 5th Grade
    {
      id: 'g5-mult-div',
      grade: 5,
      name: '3×2 Multiplication & 2-Digit Division',
      shortName: 'Mult & 2-Digit Div',
      description: '3×2 digit multiplication and 2-digit divisor long division',
      defaultPaper: 'grid',
      generator: genG5MultDiv
    },
    {
      id: 'g5-fractions',
      grade: 5,
      name: 'Fractions (Unlike, Multiply & Divide)',
      shortName: 'Fractions (5th)',
      description: 'Unlike denominators, multiplying & dividing fractions',
      defaultPaper: 'wide-grid',
      generator: genG5Fractions
    },
    {
      id: 'g5-decimals',
      grade: 5,
      name: 'Decimals (All Operations)',
      shortName: 'Decimals',
      description: 'Place value, rounding, add, subtract, multiply & divide',
      defaultPaper: 'grid',
      generator: genG5Decimals
    },
    {
      id: 'g5-pemdas',
      grade: 5,
      name: 'Order of Operations (PEMDAS)',
      shortName: 'Order of Operations',
      description: 'Parentheses, brackets, multiply/divide, add/subtract',
      defaultPaper: 'lined',
      generator: genG5Pemdas
    },
    {
      id: 'g5-volume',
      grade: 5,
      name: 'Volume of Rectangular Prisms',
      shortName: 'Volume',
      description: 'L × W × H, base area × height, and missing dimensions',
      defaultPaper: 'grid',
      generator: genG5Volume
    },
    {
      id: 'g5-word-problems',
      grade: 5,
      name: 'Multi-Step Word Problems',
      shortName: 'Word Problems',
      description: 'Real-world multi-step problems with money, fractions & volume',
      defaultPaper: 'lined',
      generator: genG5WordProblems
    }
  ];

  const TOPIC_MAP = {};
  TOPICS.forEach((t) => {
    TOPIC_MAP[t.id] = t;
  });

  function getTopicsByGrade(grade) {
    if (grade === 'all' || grade === 'mix' || !grade) {
      return TOPICS.slice();
    }
    const g = Number(grade);
    return TOPICS.filter((t) => t.grade === g);
  }

  function getTopic(topicId) {
    return TOPIC_MAP[topicId] || null;
  }

  function parseCustomAnswer(answerType, rawInput) {
    const Validator = MathPad.Validator;
    const raw = String(rawInput == null ? '' : rawInput).trim();
    if (!raw) {
      return { valid: false, error: 'Please enter an expected answer.' };
    }

    switch (answerType) {
      case 'integer': {
        const val = Validator.parseNumeric(raw);
        if (val === null || !Number.isInteger(val)) {
          return { valid: false, error: 'Enter a whole number (for example: 240 or 1,296).' };
        }
        return {
          valid: true,
          answer: { type: 'integer', value: val },
          displayAnswer: fmtInt(val),
          summary: `Whole number: ${fmtInt(val)}`
        };
      }
      case 'decimal': {
        const val = Validator.parseNumeric(raw);
        if (val === null) {
          return { valid: false, error: 'Enter a decimal or dollar amount (for example: 14.75 or $6.25).' };
        }
        const hasDollar = raw.includes('$');
        const disp = hasDollar ? `$${val.toFixed(2)}` : fmtDec(val, 4);
        return {
          valid: true,
          answer: { type: 'decimal', value: val },
          displayAnswer: disp,
          summary: `Decimal value: ${disp}`
        };
      }
      case 'fraction': {
        const parsed = Validator.parseFraction(raw);
        if (!parsed) {
          return { valid: false, error: 'Enter a fraction or mixed number (for example: 3/4 or 1 1/2).' };
        }
        const disp = formatFractionDisplay(parsed.num, parsed.den);
        return {
          valid: true,
          answer: { type: 'fraction', num: parsed.num, den: parsed.den },
          displayAnswer: disp,
          summary: `Fraction: ${disp} (accepts all equivalent forms)`
        };
      }
      case 'remainder': {
        const parsed = Validator.parseRemainder(raw);
        if (!parsed) {
          return { valid: false, error: 'Enter quotient & remainder (for example: 57 R5 or 36).' };
        }
        const disp = parsed.remainder > 0 ? `${fmtInt(parsed.quotient)} R${parsed.remainder}` : fmtInt(parsed.quotient);
        return {
          valid: true,
          answer: { type: 'remainder', quotient: parsed.quotient, remainder: parsed.remainder },
          displayAnswer: disp,
          summary: `Division: ${disp}`
        };
      }
      case 'comparison': {
        const sym = Validator.parseComparison(raw);
        if (!sym) {
          return { valid: false, error: 'Enter <, >, or =.' };
        }
        return {
          valid: true,
          answer: { type: 'comparison', symbol: sym },
          displayAnswer: sym,
          summary: `Comparison symbol: ${sym}`
        };
      }
      default: {
        return {
          valid: true,
          answer: { type: 'text', accepted: [raw] },
          displayAnswer: raw,
          summary: `Exact text match: "${raw}"`
        };
      }
    }
  }

  function buildCustomQuestionObject(record, idOverride) {
    const parsed = record.answer
      ? { valid: true, answer: record.answer, displayAnswer: record.displayAnswer || record.expectedAnswerRaw }
      : parseCustomAnswer(record.answerType || 'text', record.expectedAnswerRaw);

    const ansType = (parsed.answer && parsed.answer.type) || record.answerType || 'text';
    let quickKeys = null;
    if (ansType === 'comparison') quickKeys = ['<', '>', '='];
    else if (ansType === 'remainder') quickKeys = [' R'];
    else if (ansType === 'fraction') quickKeys = ['/'];

    const gradeNum = record.grade === '5' ? 5 : 4;
    const safePrompt = escapeHtml(record.promptText || '').replace(/\n/g, '<br />');

    return {
      id: idOverride || `custom_q_${record.id}_${Date.now()}`,
      customQuestionId: record.id,
      isCustom: true,
      grade: record.grade === 'all' ? '4 & 5' : gradeNum,
      topicId: 'custom',
      topic: record.topic || 'Parent Custom Problem',
      topicShortName: 'Custom Problems',
      promptHtml: safePrompt,
      promptText: record.promptText || '',
      placeholder:
        ansType === 'remainder'
          ? 'e.g. 57 R5'
          : ansType === 'fraction'
          ? 'e.g. 1 1/2 or 3/4'
          : ansType === 'comparison'
          ? 'Type <, >, or ='
          : 'Type final answer...',
      quickKeys,
      units: Array.isArray(record.units) ? record.units : [],
      answer: parsed.valid ? parsed.answer : { type: 'text', accepted: [record.expectedAnswerRaw || ''] },
      displayAnswer: parsed.displayAnswer || record.expectedAnswerRaw || '',
      hint: record.hint || 'Read the problem carefully and show each step on your scratchpad.',
      solutionSteps: `Expected answer: ${parsed.displayAnswer || record.expectedAnswerRaw || ''}`,
      defaultPaper: 'grid'
    };
  }

  const SUBSKILLS = [
    // 4th Grade granular skills
    { id: 'g4-add-regroup', topicId: 'g4-add-sub', grade: 4, mode: 'add-4', name: 'Add multi-digit whole numbers (with regrouping)' },
    { id: 'g4-sub-regroup', topicId: 'g4-add-sub', grade: 4, mode: 'sub-regroup', name: 'Subtract multi-digit whole numbers (with regrouping)' },
    { id: 'g4-sub-zeros', topicId: 'g4-add-sub', grade: 4, mode: 'sub-zeros', name: 'Subtract across zeros' },
    { id: 'g4-est-whole', topicId: 'g4-add-sub', grade: 4, mode: 'estimate-whole', name: 'Estimate sums and differences of whole numbers' },

    { id: 'g4-mult-4x1', topicId: 'g4-mult', grade: 4, mode: '4x1', name: 'Multiply 3-digit or 4-digit numbers by 1-digit numbers' },
    { id: 'g4-mult-2x2', topicId: 'g4-mult', grade: 4, mode: '2x2', name: 'Multiply 2-digit numbers by 2-digit numbers' },

    { id: 'g4-div-exact', topicId: 'g4-long-div', grade: 4, mode: 'exact', name: 'Divide larger numbers by 1-digit numbers (exact)' },
    { id: 'g4-div-rem', topicId: 'g4-long-div', grade: 4, mode: 'with-rem', name: 'Divide larger numbers by 1-digit numbers with remainders' },

    { id: 'g4-pv-value', topicId: 'g4-place-value', grade: 4, mode: 'value-digit', name: 'Value of a digit (place value)' },
    { id: 'g4-pv-round', topicId: 'g4-place-value', grade: 4, mode: 'round', name: 'Round whole numbers up to hundred-thousands' },
    { id: 'g4-pv-compare', topicId: 'g4-place-value', grade: 4, mode: 'compare', name: 'Compare multi-digit whole numbers' },

    { id: 'g4-frac-equiv', topicId: 'g4-fractions', grade: 4, mode: 'equivalent', name: 'Find equivalent fractions (missing numerator or denominator)' },
    { id: 'g4-frac-compare', topicId: 'g4-fractions', grade: 4, mode: 'compare', name: 'Compare fractions using benchmarks or common denominators' },
    { id: 'g4-frac-like-add-sub', topicId: 'g4-fractions', grade: 4, mode: 'like-add-sub', name: 'Add and subtract fractions with like denominators' },
    { id: 'g4-frac-mixed', topicId: 'g4-fractions', grade: 4, mode: 'mixed-add-sub', name: 'Add and subtract mixed numbers with like denominators' },

    { id: 'g4-geo-area', topicId: 'g4-area-perimeter', grade: 4, mode: 'area', name: 'Find the area of rectangles' },
    { id: 'g4-geo-perim', topicId: 'g4-area-perimeter', grade: 4, mode: 'perimeter', name: 'Find the perimeter of rectangles' },
    { id: 'g4-geo-missing', topicId: 'g4-area-perimeter', grade: 4, mode: 'missing-side', name: 'Find a missing side length given area or perimeter' },

    // 5th Grade granular skills
    { id: 'g5-mult-3x2', topicId: 'g5-mult-div', grade: 5, mode: '3x2-mult', name: 'Multiply 3-digit numbers by 2-digit numbers' },
    { id: 'g5-div-2d-exact', topicId: 'g5-mult-div', grade: 5, mode: 'div-2d-exact', name: 'Divide by 2-digit numbers (exact)' },
    { id: 'g5-div-2d-rem', topicId: 'g5-mult-div', grade: 5, mode: 'div-2d-rem', name: 'Divide by 2-digit numbers with remainders' },

    { id: 'g5-frac-unlike-add-sub', topicId: 'g5-fractions', grade: 5, mode: 'unlike-add-sub', name: 'Add and subtract fractions with unlike denominators' },
    { id: 'g5-frac-mixed-unlike', topicId: 'g5-fractions', grade: 5, mode: 'mixed-unlike', name: 'Add mixed numbers with unlike denominators' },
    { id: 'g5-frac-mult', topicId: 'g5-fractions', grade: 5, mode: 'mult-frac', name: 'Multiply fractions and whole numbers' },
    { id: 'g5-frac-div', topicId: 'g5-fractions', grade: 5, mode: 'div-unit-frac', name: 'Divide unit fractions and whole numbers' },

    { id: 'g5-dec-estimate-benchmarks', topicId: 'g5-decimals', grade: 5, mode: 'estimate-benchmarks', name: 'Estimate sums and differences of decimals using benchmarks' },
    { id: 'g5-dec-place-value', topicId: 'g5-decimals', grade: 5, mode: 'place-value', name: 'Place values in decimal numbers (tenths to thousandths)' },
    { id: 'g5-dec-round', topicId: 'g5-decimals', grade: 5, mode: 'round', name: 'Round decimals' },
    { id: 'g5-dec-add-sub', topicId: 'g5-decimals', grade: 5, mode: 'add-sub', name: 'Add and subtract decimal numbers' },
    { id: 'g5-dec-mult', topicId: 'g5-decimals', grade: 5, mode: 'multiply', name: 'Multiply decimals' },
    { id: 'g5-dec-div', topicId: 'g5-decimals', grade: 5, mode: 'divide', name: 'Divide decimals' },

    { id: 'g5-pemdas-expr', topicId: 'g5-pemdas', grade: 5, mode: null, name: 'Evaluate numerical expressions (order of operations / PEMDAS)' },
    { id: 'g5-pemdas-brackets', topicId: 'g5-pemdas', grade: 5, mode: 'nested-brackets', name: 'Evaluate numerical expressions with parentheses and brackets' },

    { id: 'g5-vol-prism', topicId: 'g5-volume', grade: 5, mode: 'lwh', name: 'Volume of rectangular prisms (L × W × H)' },
    { id: 'g5-vol-base', topicId: 'g5-volume', grade: 5, mode: 'base-height', name: 'Volume of rectangular prisms (base area × height)' },
    { id: 'g5-vol-missing', topicId: 'g5-volume', grade: 5, mode: 'missing-dim', name: 'Find a missing dimension given volume of a rectangular prism' },

    { id: 'g5-word-multi', topicId: 'g5-word-problems', grade: 5, mode: null, name: 'Multi-step word problems' },
    { id: 'g5-word-money', topicId: 'g5-word-problems', grade: 5, mode: 'shopping-change', name: 'Multi-step word problems with money and decimals' },
    { id: 'g5-word-frac', topicId: 'g5-word-problems', grade: 5, mode: 'recipe-fractions', name: 'Add and subtract fractions: word problems' }
  ];

  const SUBSKILL_MAP = {};
  SUBSKILLS.forEach((s) => {
    SUBSKILL_MAP[s.id] = s;
  });

  function getSubskill(subskillId) {
    return SUBSKILL_MAP[subskillId] || null;
  }

  function generateQuestion(topicId, idPrefix, opts) {
    const topic = TOPIC_MAP[topicId] || TOPICS[0];
    const difficulty = normDiff(opts && opts.difficulty);
    const forcedMode = (opts && opts.mode) || null;
    const q = topic.generator(difficulty, forcedMode);
    q.id = idPrefix || `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    q.topicId = topic.id;
    q.topicShortName = topic.shortName;
    q.difficulty = difficulty;
    if (opts && opts.subskillId) {
      q.subskillId = opts.subskillId;
    }
    q.defaultPaper = q.defaultPaper || topic.defaultPaper || 'grid';
    return q;
  }

  function generateSubskillQuestion(subskillId, idPrefix, opts) {
    const sub = SUBSKILL_MAP[subskillId];
    if (!sub) return generateQuestion(TOPICS[0].id, idPrefix, opts);
    return generateQuestion(sub.topicId, idPrefix, {
      difficulty: opts && opts.difficulty,
      mode: sub.mode,
      subskillId: sub.id
    });
  }

  function generateSessionQuestions(options) {
    const opts = options || {};
    const grade = opts.grade || '4';
    const count = Math.max(1, Math.min(30, Number(opts.count) || 8));
    const difficulty = normDiff(opts.difficulty);
    const sessionId = opts.sessionId || `sess_${Date.now()}`;

    const customPool = Array.isArray(opts.customQuestions) ? opts.customQuestions.filter((c) => c && c.enabled !== false && c.promptText) : [];
    const maxCustom = opts.maxCustomPerSession === 'all'
      ? customPool.length
      : Math.max(0, Number(opts.maxCustomPerSession || 0));

    const chosenCustom = customPool.length && maxCustom > 0
      ? shuffle(customPool).slice(0, Math.min(count, maxCustom, customPool.length))
      : [];

    const proceduralCount = Math.max(0, count - chosenCustom.length);

    // If focused IXL subskillIds are provided, generate directly from those exact sub-skills!
    const validSubskills = Array.isArray(opts.subskillIds)
      ? opts.subskillIds.filter((id) => Boolean(SUBSKILL_MAP[id]))
      : [];

    const seenPrompts = new Set();
    const rawQuestions = [];

    if (validSubskills.length && proceduralCount > 0) {
      const chosenSubs = [];
      let subBag = shuffle(validSubskills);
      while (chosenSubs.length < proceduralCount) {
        if (!subBag.length) subBag = shuffle(validSubskills);
        chosenSubs.push(subBag.pop());
      }

      for (let i = 0; i < chosenSubs.length; i++) {
        const sid = chosenSubs[i];
        let q = null;
        for (let attempt = 0; attempt < 12; attempt++) {
          const candidate = generateSubskillQuestion(sid, `${sessionId}_tmp_${i}`, { difficulty });
          if (!seenPrompts.has(candidate.promptText)) {
            q = candidate;
            seenPrompts.add(candidate.promptText);
            break;
          }
          q = candidate;
        }
        rawQuestions.push(q);
      }
    } else if (proceduralCount > 0) {
      let poolIds = Array.isArray(opts.topicIds) && opts.topicIds.length
        ? opts.topicIds.filter((id) => Boolean(TOPIC_MAP[id]))
        : getTopicsByGrade(grade).map((t) => t.id);

      if (!poolIds.length) {
        poolIds = TOPICS.map((t) => t.id);
      }

      const chosenIds = [];
      let bag = shuffle(poolIds);
      while (chosenIds.length < proceduralCount) {
        if (!bag.length) bag = shuffle(poolIds);
        chosenIds.push(bag.pop());
      }

      for (let i = 0; i < chosenIds.length; i++) {
        const tid = chosenIds[i];
        let q = null;
        for (let attempt = 0; attempt < 10; attempt++) {
          const candidate = generateQuestion(tid, `${sessionId}_tmp_${i}`, { difficulty });
          if (!seenPrompts.has(candidate.promptText)) {
            q = candidate;
            seenPrompts.add(candidate.promptText);
            break;
          }
          q = candidate;
        }
        rawQuestions.push(q);
      }
    }

    chosenCustom.forEach((rec, i) => {
      rawQuestions.push(buildCustomQuestionObject(rec, `${sessionId}_custom_${i}`));
    });

    const mixed = shuffle(rawQuestions);
    return mixed.map((q, idx) => {
      q.id = `${sessionId}_q${idx + 1}`;
      q.index = idx;
      return q;
    });
  }

  MathPad.MathEngine = {
    TOPICS,
    SUBSKILLS,
    getTopicsByGrade,
    getTopic,
    getSubskill,
    parseCustomAnswer,
    buildCustomQuestionObject,
    generateQuestion,
    generateSubskillQuestion,
    generateSessionQuestions
  };
})(window);
