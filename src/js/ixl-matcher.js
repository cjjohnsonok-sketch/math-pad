(function (global) {
  'use strict';

  const MathPad = (global.MathPad = global.MathPad || {});

  // Rich offline keyword & phrase rules aligned with real 4th & 5th grade IXL recommendation phrasing
  const SKILL_RULES = {
    'g5-dec-estimate-benchmarks': {
      phrases: [
        ['estimate sums and differences of decimals', 16],
        ['decimals using benchmarks', 14],
        ['using benchmarks', 7],
        ['estimate sums and differences', 7],
        ['estimate decimals', 11],
        ['benchmark decimals', 11]
      ],
      words: {
        estimate: 6, estimating: 6, estimation: 6,
        benchmark: 7, benchmarks: 7,
        decimal: 5, decimals: 5,
        sum: 2, sums: 2, difference: 2, differences: 2, add: 1, subtract: 1
      },
      requireAny: ['decimal', 'decimals']
    },
    'g5-dec-round': {
      phrases: [['round decimals', 14], ['rounding decimals', 14], ['nearest tenth', 10], ['nearest hundredth', 10]],
      words: { round: 6, rounding: 6, decimal: 5, decimals: 5, tenth: 3, hundredth: 3, thousandth: 3 },
      requireAny: ['decimal', 'decimals', 'tenth', 'hundredth', 'thousandth']
    },
    'g5-dec-place-value': {
      phrases: [['place value in decimal', 14], ['decimal place value', 14], ['value of a digit in a decimal', 14], ['understanding decimals', 8]],
      words: { place: 4, value: 4, digit: 4, decimal: 5, decimals: 5, tenths: 4, hundredths: 4, thousandths: 4 },
      requireAny: ['decimal', 'decimals', 'tenths', 'hundredths', 'thousandths']
    },
    'g5-dec-add-sub': {
      phrases: [
        ['add and subtract decimals', 14], ['add decimals', 12], ['subtract decimals', 12],
        ['add decimal numbers', 12], ['subtract decimal numbers', 12], ['sums and differences of decimals', 9]
      ],
      words: { add: 4, adding: 4, subtract: 4, subtracting: 4, sum: 3, sums: 3, difference: 3, differences: 3, decimal: 5, decimals: 5 },
      penalize: { estimate: -8, estimating: -8, benchmark: -8, benchmarks: -8 },
      requireAny: ['decimal', 'decimals']
    },
    'g5-dec-mult': {
      phrases: [['multiply decimals', 14], ['multiply two decimals', 14], ['multiply a decimal', 13], ['products of decimals', 12]],
      words: { multiply: 6, multiplying: 6, multiplication: 5, product: 4, decimal: 5, decimals: 5 },
      requireAny: ['decimal', 'decimals']
    },
    'g5-dec-div': {
      phrases: [['divide decimals', 14], ['divide by decimals', 14], ['division with decimal', 13], ['decimal quotients', 12]],
      words: { divide: 6, dividing: 6, division: 5, quotient: 4, decimal: 5, decimals: 5 },
      requireAny: ['decimal', 'decimals']
    },

    'g4-est-whole': {
      phrases: [['estimate sums', 11], ['estimate differences', 11], ['estimate sums and differences', 12]],
      words: { estimate: 6, estimating: 6, sum: 3, sums: 3, difference: 3, differences: 3, whole: 3, numbers: 2, round: 2 },
      penalize: { decimal: -10, decimals: -10, fraction: -10, fractions: -10 }
    },
    'g4-add-regroup': {
      phrases: [['add numbers up to', 12], ['add multi-digit', 12], ['addition with regrouping', 12], ['add two multi-digit', 12]],
      words: { add: 5, adding: 5, addition: 5, sum: 3, sums: 3, regroup: 4, regrouping: 4, whole: 2, digit: 2 },
      penalize: { decimal: -10, decimals: -10, fraction: -10, fractions: -10, estimate: -7, mixed: -8 }
    },
    'g4-sub-zeros': {
      phrases: [['subtract across zeros', 16], ['subtraction across zeros', 16], ['borrowing across zero', 14]],
      words: { subtract: 5, subtracting: 5, subtraction: 5, across: 6, zeros: 7, zero: 6 },
      penalize: { decimal: -10, decimals: -10, fraction: -10, fractions: -10 }
    },
    'g4-sub-regroup': {
      phrases: [['subtract numbers up to', 12], ['subtract multi-digit', 12], ['subtraction with regrouping', 12]],
      words: { subtract: 5, subtracting: 5, subtraction: 5, difference: 3, regroup: 4, regrouping: 4, borrow: 4, borrowing: 4 },
      penalize: { decimal: -10, decimals: -10, fraction: -10, fractions: -10, estimate: -7, mixed: -8 }
    },

    'g4-mult-4x1': {
      phrases: [['multiply 3-digit', 14], ['multiply 4-digit', 15], ['by 1-digit', 10], ['by a 1-digit', 10]],
      words: { multiply: 7, multiplying: 7, multiplication: 7, product: 4, '1-digit': 6, '4-digit': 5, '3-digit': 3 },
      penalize: { decimal: -12, decimals: -12, fraction: -12, fractions: -12, divide: -16, dividing: -16, division: -16, remainder: -12, remainders: -12, '2-digit': -4 },
      requireAny: ['multiply', 'multiplying', 'multiplication', 'product', 'products']
    },
    'g4-mult-2x2': {
      phrases: [['2-digit numbers by 2-digit', 16], ['2-digit by 2-digit', 16], ['multiply two 2-digit', 14], ['partial products', 10]],
      words: { multiply: 7, multiplying: 7, multiplication: 7, '2-digit': 6, partial: 4, products: 3 },
      penalize: { decimal: -12, decimals: -12, fraction: -12, fractions: -12, divide: -16, dividing: -16, division: -16, '3-digit': -5 },
      requireAny: ['multiply', 'multiplying', 'multiplication', 'product', 'products', 'partial']
    },
    'g5-mult-3x2': {
      phrases: [['multiply by 2-digit', 14], ['3-digit numbers by 2-digit', 16], ['multiply multi-digit', 11], ['3-digit by 2-digit', 16]],
      words: { multiply: 7, multiplying: 7, multiplication: 7, '3-digit': 6, '2-digit': 5, multi: 3 },
      penalize: { decimal: -12, decimals: -12, fraction: -12, fractions: -12, divide: -16, dividing: -16, division: -16 },
      requireAny: ['multiply', 'multiplying', 'multiplication', 'product', 'products']
    },

    'g4-div-rem': {
      phrases: [['with remainders', 15], ['interpret remainders', 16], ['divide by 1-digit', 12], ['by 1-digit', 9], ['long division', 8]],
      words: { divide: 7, dividing: 7, division: 7, remainder: 8, remainders: 8, '1-digit': 6 },
      penalize: { decimal: -12, decimals: -12, fraction: -12, fractions: -12, multiply: -16, multiplying: -16, multiplication: -16, '2-digit': -6 },
      requireAny: ['divide', 'dividing', 'division', 'quotient', 'remainder', 'remainders']
    },
    'g4-div-exact': {
      phrases: [['divide by 1-digit', 13], ['divide 3-digit', 10], ['divide 4-digit', 10], ['divide larger numbers by 1-digit', 14]],
      words: { divide: 7, dividing: 7, division: 7, quotient: 5, '1-digit': 6 },
      penalize: { decimal: -12, decimals: -12, fraction: -12, fractions: -12, multiply: -16, multiplying: -16, multiplication: -16, '2-digit': -7, remainder: -6, remainders: -6 },
      requireAny: ['divide', 'dividing', 'division', 'quotient']
    },
    'g5-div-2d-rem': {
      phrases: [['divide by 2-digit', 15], ['2-digit divisors', 15], ['2-digit divisor', 15], ['with remainders', 10], ['interpret remainders', 10]],
      words: { divide: 7, dividing: 7, division: 7, '2-digit': 7, divisor: 6, divisors: 6, remainder: 6, remainders: 6 },
      penalize: { decimal: -12, decimals: -12, fraction: -12, fractions: -12, multiply: -16, multiplying: -16, multiplication: -16 },
      requireAny: ['divide', 'dividing', 'division', 'quotient', 'divisor', 'divisors']
    },
    'g5-div-2d-exact': {
      phrases: [['divide by 2-digit', 15], ['2-digit divisors', 15], ['2-digit divisor', 15], ['divide 4-digit numbers by 2-digit', 16]],
      words: { divide: 7, dividing: 7, division: 7, '2-digit': 7, divisor: 6, divisors: 6 },
      penalize: { decimal: -12, decimals: -12, fraction: -12, fractions: -12, multiply: -16, multiplying: -16, multiplication: -16, remainder: -5, remainders: -5 },
      requireAny: ['divide', 'dividing', 'division', 'quotient', 'divisor', 'divisors']
    },

    'g4-pv-value': {
      phrases: [['value of a digit', 15], ['place value', 12], ['underlined digit', 14], ['place value names', 11]],
      words: { place: 5, value: 5, digit: 5, thousands: 3, millions: 3 },
      penalize: { decimal: -10, decimals: -10, tenths: -8, hundredths: -8 }
    },
    'g4-pv-round': {
      phrases: [['round whole numbers', 14], ['rounding whole', 14], ['round to the nearest', 11], ['round up to', 12]],
      words: { round: 7, rounding: 7, nearest: 5, thousand: 4, hundred: 3, ten: 2 },
      penalize: { decimal: -10, decimals: -10, tenth: -8, hundredth: -8, estimate: -5 }
    },
    'g4-pv-compare': {
      phrases: [['compare numbers', 14], ['compare whole numbers', 15], ['order numbers', 10], ['compare multi-digit', 14]],
      words: { compare: 7, comparing: 7, comparison: 6, greater: 4, less: 4, numbers: 3 },
      penalize: { fraction: -10, fractions: -10, decimal: -6, decimals: -6 }
    },

    'g4-frac-equiv': {
      phrases: [['equivalent fractions', 16], ['find equivalent fractions', 16], ['equivalent fraction', 15]],
      words: { equivalent: 8, fraction: 5, fractions: 5, simplify: 5, missing: 3 },
      requireAny: ['fraction', 'fractions', 'equivalent']
    },
    'g4-frac-compare': {
      phrases: [['compare fractions', 16], ['compare fractions using benchmarks', 18], ['order fractions', 12]],
      words: { compare: 7, comparing: 7, benchmark: 5, benchmarks: 5, fraction: 5, fractions: 5 },
      requireAny: ['fraction', 'fractions']
    },
    'g4-frac-like-add-sub': {
      phrases: [['like denominators', 16], ['same denominator', 15], ['add fractions with like', 16], ['subtract fractions with like', 16]],
      words: { add: 4, subtract: 4, like: 5, same: 4, denominator: 4, denominators: 4, fraction: 5, fractions: 5 },
      penalize: { unlike: -12, different: -8, mixed: -6, multiply: -8, divide: -8 },
      requireAny: ['fraction', 'fractions', 'denominator', 'denominators']
    },
    'g4-frac-mixed': {
      phrases: [['mixed numbers with like', 16], ['add and subtract mixed numbers', 12], ['mixed numbers', 10]],
      words: { mixed: 7, number: 2, numbers: 2, like: 5, add: 3, subtract: 3, fraction: 3, fractions: 3 },
      penalize: { unlike: -10 }
    },

    'g5-frac-unlike-add-sub': {
      phrases: [['unlike denominators', 16], ['different denominators', 15], ['add fractions with unlike', 16], ['subtract fractions with unlike', 16], ['common denominator', 12]],
      words: { unlike: 8, different: 5, common: 4, denominator: 4, denominators: 4, add: 4, subtract: 4, fraction: 5, fractions: 5 },
      penalize: { multiply: -8, divide: -8 },
      requireAny: ['fraction', 'fractions', 'denominator', 'denominators']
    },
    'g5-frac-mixed-unlike': {
      phrases: [['mixed numbers with unlike', 18], ['add mixed numbers with unlike', 18], ['subtract mixed numbers with unlike', 16]],
      words: { mixed: 7, unlike: 7, add: 4, subtract: 4, fraction: 3, fractions: 3 }
    },
    'g5-frac-mult': {
      phrases: [['multiply fractions', 16], ['multiply two fractions', 16], ['multiply a fraction by a whole', 16], ['fractions of a number', 11]],
      words: { multiply: 7, multiplying: 7, multiplication: 6, product: 4, fraction: 5, fractions: 5 },
      requireAny: ['fraction', 'fractions']
    },
    'g5-frac-div': {
      phrases: [['divide unit fractions', 16], ['divide fractions', 16], ['divide whole numbers by unit fractions', 18], ['divide unit fractions by whole', 18]],
      words: { divide: 7, dividing: 7, division: 6, unit: 4, fraction: 5, fractions: 5 },
      requireAny: ['fraction', 'fractions']
    },

    'g4-geo-area': {
      phrases: [['area of rectangles', 16], ['area of a rectangle', 16], ['find the area', 13], ['area of squares', 12]],
      words: { area: 8, rectangle: 5, rectangles: 5, square: 3, length: 2, width: 2 },
      penalize: { missing: -4, volume: -10 }
    },
    'g4-geo-perim': {
      phrases: [['perimeter of rectangles', 16], ['find the perimeter', 15], ['perimeter of polygons', 11]],
      words: { perimeter: 9, rectangle: 5, rectangles: 5, around: 3 },
      penalize: { missing: -4 }
    },
    'g4-geo-missing': {
      phrases: [['missing side length', 16], ['missing side', 15], ['find the missing side', 16]],
      words: { missing: 7, side: 6, length: 4, width: 4, area: 4, perimeter: 4, rectangle: 4 }
    },

    'g5-pemdas-expr': {
      phrases: [['order of operations', 16], ['evaluate numerical expressions', 15], ['numerical expressions', 13], ['with parentheses', 11]],
      words: { pemdas: 10, order: 5, operations: 6, evaluate: 6, expression: 6, expressions: 6, parentheses: 6 }
    },
    'g5-pemdas-brackets': {
      phrases: [['parentheses and brackets', 16], ['nested parentheses', 16], ['evaluate numerical expressions with parentheses and brackets', 18]],
      words: { brackets: 8, braces: 7, parentheses: 6, evaluate: 5, expressions: 5, pemdas: 6 }
    },

    'g5-vol-prism': {
      phrases: [['volume of rectangular prisms', 16], ['volume of a rectangular prism', 16], ['volume of cubes and rectangular prisms', 16], ['unit cubes', 11]],
      words: { volume: 9, rectangular: 5, prism: 6, prisms: 6, cubic: 5, cubes: 4 },
      penalize: { missing: -5 }
    },
    'g5-vol-base': {
      phrases: [['base area', 14], ['volume using base', 15]],
      words: { volume: 8, base: 6, area: 4, height: 4, prism: 4 }
    },
    'g5-vol-missing': {
      phrases: [['missing dimension', 16], ['volume: find the missing', 16], ['find the height given volume', 16]],
      words: { volume: 7, missing: 7, height: 5, dimension: 6, prism: 4 }
    },

    'g5-word-multi': {
      phrases: [['multi-step word problems', 16], ['multistep word problems', 16], ['word problems', 10]],
      words: { 'multi-step': 8, multistep: 8, word: 5, problem: 4, problems: 5, step: 3 }
    },
    'g5-word-money': {
      phrases: [['money word problems', 15], ['add and subtract money', 13], ['making change', 13], ['price lists', 11]],
      words: { money: 7, dollars: 6, cost: 5, change: 5, shopping: 5, word: 4, problems: 4 }
    },
    'g5-word-frac': {
      phrases: [['fractions: word problems', 16], ['fraction word problems', 16], ['word problems with fractions', 16]],
      words: { fraction: 5, fractions: 5, word: 6, problems: 6, recipe: 4 }
    }
  };

  function cleanSkillLine(raw) {
    return String(raw || '')
      .trim()
      // Strip leading bullets, numbering, or IXL skill codes like "H.4 ", "5.NBT.A.4 ", "W.12: "
      .replace(/^[\s•\-*–—]+/, '')
      .replace(/^(?:\d+\s*[.)]\s*)/, '')
      .replace(/^(?:[A-Z]{1,3}\.\d+\s*[:.\-–]?\s*)/i, '')
      .replace(/^(?:[45]\.[A-Z]{2,4}\.[A-Z]\.\d+\s*[:.\-–]?\s*)/i, '')
      .replace(/[.]+$/, '')
      .trim();
  }

  function tokenize(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\-\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  }

  function matchSingleSkill(rawLine, preferredGrade) {
    const Engine = MathPad.MathEngine;
    const cleaned = cleanSkillLine(rawLine);
    const lower = cleaned.toLowerCase();
    const tokens = tokenize(cleaned);
    const tokenSet = new Set(tokens);

    const scored = Engine.SUBSKILLS.map((sub) => {
      const rule = SKILL_RULES[sub.id] || {};
      let score = 0;
      const reasons = [];

      // Check required domain words so e.g. whole-number skills don't falsely match decimal-only rules
      if (Array.isArray(rule.requireAny) && rule.requireAny.length) {
        const hasReq = rule.requireAny.some((w) => tokenSet.has(w) || lower.includes(w));
        if (!hasReq) {
          return { subskill: sub, score: 0, reasons: [] };
        }
      }

      if (Array.isArray(rule.phrases)) {
        rule.phrases.forEach(([phrase, weight]) => {
          if (lower.includes(phrase)) {
            score += weight;
            reasons.push(phrase);
          }
        });
      }

      if (rule.words) {
        Object.keys(rule.words).forEach((w) => {
          if (tokenSet.has(w)) {
            score += rule.words[w];
            if (reasons.length < 3 && !reasons.includes(w)) reasons.push(w);
          }
        });
      }

      if (rule.penalize) {
        Object.keys(rule.penalize).forEach((w) => {
          if (tokenSet.has(w)) {
            score += rule.penalize[w];
          }
        });
      }

      // Token overlap against subskill name as gentle fallback
      const nameTokens = tokenize(sub.name);
      let nameHits = 0;
      nameTokens.forEach((nt) => {
        if (nt.length >= 4 && tokenSet.has(nt)) nameHits++;
      });
      score += nameHits * 1.2;

      // Subtle grade preference tie-breaker (doesn't override a clear cross-grade match)
      if (preferredGrade && String(preferredGrade) === String(sub.grade) && score >= 6) {
        score += 1.5;
      }

      return { subskill: sub, score, reasons };
    })
      .filter((r) => r.score >= 6)
      .sort((a, b) => b.score - a.score);

    const top = scored.slice(0, 3).map((r) => ({
      subskill: r.subskill,
      score: r.score,
      confidence: r.score >= 18 ? 'exact' : r.score >= 11 ? 'strong' : 'related',
      reasons: r.reasons
    }));

    return {
      originalLine: rawLine.trim(),
      cleanedLine: cleaned,
      matches: top,
      selectedSubskillId: top.length ? top[0].subskill.id : null
    };
  }

  function matchSkillsFromText(rawText, preferredGrade) {
    const lines = String(rawText || '')
      .split(/\r?\n|;/)
      .map((l) => l.trim())
      .filter((l) => cleanSkillLine(l).length >= 3);

    return lines.map((line) => matchSingleSkill(line, preferredGrade));
  }

  MathPad.IXLMatcher = {
    cleanSkillLine,
    matchSingleSkill,
    matchSkillsFromText
  };
})(window);
