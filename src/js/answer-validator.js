(function (global) {
  'use strict';

  const MathPad = (global.MathPad = global.MathPad || {});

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

  function simplifyFraction(num, den) {
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) {
      return null;
    }
    let n = Math.trunc(num);
    let d = Math.trunc(den);
    if (d < 0) {
      n = -n;
      d = -d;
    }
    const g = gcd(n, d);
    return { num: n / g, den: d / g };
  }

  function normalizeBase(raw) {
    return String(raw == null ? '' : raw)
      .trim()
      .toLowerCase()
      .replace(/[−–—]/g, '-')
      .replace(/,/g, '')
      .replace(/\s+/g, ' ');
  }

  function stripCommonUnits(str, extraUnits) {
    let s = str.replace(/^\$\s*/, '');
    const defaultUnits = [
      'cubic inches', 'cubic feet', 'cubic yards', 'cubic centimeters', 'cubic meters', 'cubic units',
      'square inches', 'square feet', 'square yards', 'square centimeters', 'square meters', 'square units',
      'cu in', 'cu ft', 'cu yd', 'cu cm', 'cu m', 'cu units',
      'sq in', 'sq ft', 'sq yd', 'sq cm', 'sq m', 'sq units',
      'in³', 'ft³', 'yd³', 'cm³', 'm³', 'in^3', 'ft^3', 'yd^3', 'cm^3', 'm^3',
      'in²', 'ft²', 'yd²', 'cm²', 'm²', 'in^2', 'ft^2', 'yd^2', 'cm^2', 'm^2',
      'inches', 'inch', 'feet', 'foot', 'yards', 'yard', 'centimeters', 'centimeter',
      'meters', 'meter', 'miles', 'mile', 'kilometers', 'kilometer', 'units', 'unit',
      'dollars', 'dollar', 'cents', 'cent',
      'in', 'ft', 'yd', 'cm', 'mm', 'm', 'mi', 'km',
      'oz', 'lb', 'lbs', 'kg', 'g', 'l', 'ml', 'cups', 'cup', 'pints', 'pint', 'quarts', 'quart', 'gallons', 'gallon'
    ];
    const allUnits = (Array.isArray(extraUnits) ? extraUnits : []).concat(defaultUnits);
    // Sort longest first so multi-word units strip cleanly
    const sorted = allUnits
      .map((u) => String(u).toLowerCase().trim())
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);

    for (let i = 0; i < sorted.length; i++) {
      const escaped = sorted[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(?:\\s+|(?<=\\d))${escaped}\\.?$`, 'i');
      if (re.test(s)) {
        s = s.replace(re, '').trim();
        break;
      }
    }
    return s;
  }

  function parseNumeric(raw, extraUnits) {
    const cleaned = stripCommonUnits(normalizeBase(raw), extraUnits);
    if (!/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(cleaned)) {
      return null;
    }
    const val = Number(cleaned);
    return Number.isFinite(val) ? val : null;
  }

  function parseRemainder(raw) {
    const cleaned = normalizeBase(raw);

    // Match "57 r5", "57 r 5", "57r5", "57 remainder 5", "57 rem 5"
    const remMatch = cleaned.match(/^(\d+)\s*(?:r|rem|remainder)\.?\s*(\d+)$/i);
    if (remMatch) {
      return {
        quotient: parseInt(remMatch[1], 10),
        remainder: parseInt(remMatch[2], 10),
        hasRemainderToken: true
      };
    }

    // Match plain integer "57"
    const intMatch = cleaned.match(/^(\d+)$/);
    if (intMatch) {
      return {
        quotient: parseInt(intMatch[1], 10),
        remainder: 0,
        hasRemainderToken: false
      };
    }

    return null;
  }

  function parseFraction(raw, extraUnits) {
    const cleaned = stripCommonUnits(normalizeBase(raw), extraUnits);
    if (!cleaned) return null;

    // Mixed number: "1 3/4", "1-3/4", "-2 1/3"
    const mixedMatch = cleaned.match(/^(-?)(\d+)(?:\s+|-)(\d+)\s*\/\s*(\d+)$/);
    if (mixedMatch) {
      const sign = mixedMatch[1] === '-' ? -1 : 1;
      const whole = parseInt(mixedMatch[2], 10);
      const num = parseInt(mixedMatch[3], 10);
      const den = parseInt(mixedMatch[4], 10);
      if (den === 0) return null;
      const totalNum = sign * (whole * den + num);
      const simplified = simplifyFraction(totalNum, den);
      return {
        num: simplified.num,
        den: simplified.den,
        rawNum: num,
        rawDen: den,
        isMixed: true,
        isSimplified: gcd(num, den) === 1 && num < den
      };
    }

    // Simple or improper fraction: "3/4", "12/8", "-5/6"
    const fracMatch = cleaned.match(/^(-?\d+)\s*\/\s*(\d+)$/);
    if (fracMatch) {
      const num = parseInt(fracMatch[1], 10);
      const den = parseInt(fracMatch[2], 10);
      if (den === 0) return null;
      const simplified = simplifyFraction(num, den);
      return {
        num: simplified.num,
        den: simplified.den,
        rawNum: num,
        rawDen: den,
        isMixed: false,
        isSimplified: gcd(num, den) === 1 && Math.abs(num) < den
      };
    }

    // Plain integer: "3"
    if (/^-?\d+$/.test(cleaned)) {
      const whole = parseInt(cleaned, 10);
      return {
        num: whole,
        den: 1,
        rawNum: whole,
        rawDen: 1,
        isMixed: false,
        isSimplified: true
      };
    }

    // Exact terminating decimal: "1.5", ".75"
    if (/^-?(?:\d+\.\d+|\.\d+)$/.test(cleaned)) {
      const parts = cleaned.split('.');
      const decimals = parts[1].length;
      if (decimals <= 6) {
        const scale = Math.pow(10, decimals);
        const scaled = Math.round(Number(cleaned) * scale);
        const simplified = simplifyFraction(scaled, scale);
        return {
          num: simplified.num,
          den: simplified.den,
          rawNum: scaled,
          rawDen: scale,
          isMixed: false,
          isDecimal: true,
          isSimplified: true
        };
      }
    }

    return null;
  }

  function parseComparison(raw) {
    const cleaned = normalizeBase(raw);
    if (cleaned === '<' || cleaned === 'less' || cleaned === 'less than' || cleaned === 'lt') {
      return '<';
    }
    if (cleaned === '>' || cleaned === 'greater' || cleaned === 'greater than' || cleaned === 'more' || cleaned === 'gt') {
      return '>';
    }
    if (cleaned === '=' || cleaned === '==' || cleaned === 'equal' || cleaned === 'equals' || cleaned === 'equal to' || cleaned === 'eq') {
      return '=';
    }
    return null;
  }

  function formatFraction(num, den) {
    const simp = simplifyFraction(num, den);
    if (!simp) return '';
    if (simp.den === 1) return String(simp.num);
    const absNum = Math.abs(simp.num);
    const sign = simp.num < 0 ? '-' : '';
    if (absNum > simp.den) {
      const whole = Math.floor(absNum / simp.den);
      const rem = absNum % simp.den;
      return `${sign}${whole} ${rem}/${simp.den}`;
    }
    return `${sign}${absNum}/${simp.den}`;
  }

  function checkAnswer(question, rawInput) {
    const trimmed = String(rawInput == null ? '' : rawInput).trim();
    if (!trimmed) {
      return {
        isEmpty: true,
        isCorrect: false,
        feedback: 'Type your final answer first!'
      };
    }

    const answer = question.answer || null;
    const extraUnits = question.units || [];

    // Backwards compatibility for Phase 1 questions with acceptedAnswers array
    if (!answer && Array.isArray(question.acceptedAnswers)) {
      const cleaned = normalizeBase(trimmed);
      const ok = question.acceptedAnswers.some((a) => normalizeBase(a) === cleaned);
      return {
        isEmpty: false,
        isCorrect: ok,
        feedback: ok
          ? `Nice work! ${question.displayAnswer} is correct.`
          : 'Not quite yet — double-check your steps on the scratchpad and try again!'
      };
    }

    if (!answer) {
      return { isEmpty: false, isCorrect: false, feedback: 'Unable to validate this question.' };
    }

    switch (answer.type) {
      case 'integer': {
        const val = parseNumeric(trimmed, extraUnits);
        if (val === null) {
          return {
            isEmpty: false,
            isCorrect: false,
            feedback: 'Enter a whole number (for example, 1,296).'
          };
        }
        const ok = Math.abs(val - Number(answer.value)) < 1e-9;
        return {
          isEmpty: false,
          isCorrect: ok,
          feedback: ok
            ? `Nice work! ${question.displayAnswer} is correct.`
            : 'Not quite yet — double-check your steps on the scratchpad and try again!'
        };
      }

      case 'decimal': {
        const val = parseNumeric(trimmed, extraUnits);
        if (val === null) {
          return {
            isEmpty: false,
            isCorrect: false,
            feedback: 'Enter a decimal number (for example, 14.72).'
          };
        }
        const tol = typeof answer.tolerance === 'number' ? answer.tolerance : 1e-6;
        const ok = Math.abs(val - Number(answer.value)) <= tol;
        return {
          isEmpty: false,
          isCorrect: ok,
          feedback: ok
            ? `Nice work! ${question.displayAnswer} is correct.`
            : 'Not quite yet — check your decimal point alignment and try again!'
        };
      }

      case 'remainder': {
        const parsed = parseRemainder(trimmed);
        if (!parsed) {
          return {
            isEmpty: false,
            isCorrect: false,
            feedback: 'Format remainders like "57 R5" (or just a whole number if there is no remainder).'
          };
        }
        const expQ = Number(answer.quotient);
        const expR = Number(answer.remainder || 0);
        if (parsed.quotient === expQ && parsed.remainder === expR) {
          return {
            isEmpty: false,
            isCorrect: true,
            feedback: `Nice work! ${question.displayAnswer} is correct.`
          };
        }
        if (parsed.quotient === expQ && expR > 0 && !parsed.hasRemainderToken) {
          return {
            isEmpty: false,
            isCorrect: false,
            feedback: `Your quotient ${expQ} is right, but don't forget the remainder! Write it like ${expQ} R_.`
          };
        }
        return {
          isEmpty: false,
          isCorrect: false,
          feedback: 'Not quite yet — check your division steps and remainder on the scratchpad!'
        };
      }

      case 'fraction': {
        const parsed = parseFraction(trimmed, extraUnits);
        if (!parsed) {
          return {
            isEmpty: false,
            isCorrect: false,
            feedback: 'Enter a fraction like 3/4 or a mixed number like 1 1/2.'
          };
        }
        const expected = simplifyFraction(answer.num, answer.den);
        const ok = parsed.num === expected.num && parsed.den === expected.den;
        if (!ok) {
          return {
            isEmpty: false,
            isCorrect: false,
            feedback: 'Not quite yet — check your numerator and common denominator on the scratchpad!'
          };
        }
        const niceForm = formatFraction(expected.num, expected.den);
        const simplifiedNote =
          !parsed.isSimplified && niceForm !== trimmed
            ? ` (Simplified form: ${niceForm})`
            : '';
        return {
          isEmpty: false,
          isCorrect: true,
          feedback: `Nice work! ${question.displayAnswer} is correct.${simplifiedNote}`
        };
      }

      case 'comparison': {
        const sym = parseComparison(trimmed);
        if (!sym) {
          return {
            isEmpty: false,
            isCorrect: false,
            feedback: 'Type <, >, or = to compare the two values.'
          };
        }
        const ok = sym === answer.symbol;
        return {
          isEmpty: false,
          isCorrect: ok,
          feedback: ok
            ? `Nice work! ${answer.symbol} is correct.`
            : 'Not quite — compare carefully place by place (or use a common denominator) and try again!'
        };
      }

      default: {
        const accepted = Array.isArray(answer.accepted) ? answer.accepted : [question.displayAnswer];
        const cleaned = normalizeBase(trimmed);
        const ok = accepted.some((a) => normalizeBase(a) === cleaned);
        return {
          isEmpty: false,
          isCorrect: ok,
          feedback: ok
            ? `Nice work! ${question.displayAnswer} is correct.`
            : 'Not quite yet — double-check your work on the scratchpad and try again!'
        };
      }
    }
  }

  MathPad.Validator = {
    gcd,
    simplifyFraction,
    formatFraction,
    parseNumeric,
    parseRemainder,
    parseFraction,
    parseComparison,
    checkAnswer
  };
})(window);
