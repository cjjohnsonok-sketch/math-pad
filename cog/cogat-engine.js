  (() => {
    // ============================================================
    // RANDOM & UTILITY HELPERS
    // ============================================================
    const LETTERS = ['A', 'B', 'C', 'D', 'E'];
    const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const shuffle = arr => {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    const pickDistinct = (arr, n) => shuffle(arr).slice(0, n);

    function shuffleChoicesWithAnswer(choices, correctIdx) {
      const tagged = choices.map((c, i) => ({ c, isAns: i === correctIdx }));
      const mixed = shuffle(tagged);
      return {
        choices: mixed.map(x => x.c),
        answer: mixed.findIndex(x => x.isAns)
      };
    }

    function buildNumericChoices(answer, candidateOffsets) {
      const set = new Set([answer]);
      for (const off of shuffle(candidateOffsets)) {
        const val = answer + off;
        if (val > 0 && Number.isInteger(val)) set.add(val);
        if (set.size === 5) break;
      }
      let delta = 1;
      while (set.size < 5) {
        if (answer + delta > 0) set.add(answer + delta);
        if (set.size < 5 && answer - delta > 0) set.add(answer - delta);
        delta++;
      }
      const sorted = [...set].sort((a, b) => a - b);
      return {
        choices: sorted.map(String),
        answer: sorted.indexOf(answer)
      };
    }

    // ============================================================
    // SVG HELPER ENGINE FOR NONVERBAL BATTERY
    // ============================================================
    let _uid = 0;
    const uid = (prefix = 'id') => `${prefix}_${++_uid}`;

    const INK = 'var(--foreground)';
    const ACCENT = 'var(--primary)';
    const MUTED = 'var(--muted-foreground)';
    const CARD_BG = 'var(--card)';

    const wrapSvg = (inner, size = 84) =>
      `<svg viewBox="0 0 100 100" width="${size}" height="${size}" class="block mx-auto overflow-visible" aria-hidden="true">${inner}</svg>`;

    function shapeMarkup(shape, cx, cy, r, style = {}) {
      const fill = style.fill ?? 'none';
      const stroke = style.stroke ?? INK;
      const sw = style.strokeWidth ?? 3;
      const extra = style.extra ?? '';
      if (shape === 'circle') {
        return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
      }
      if (shape === 'square') {
        const s = r * 1.75;
        return `<rect x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" ${extra}/>`;
      }
      if (shape === 'diamond') {
        const pts = `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
        return `<polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" ${extra}/>`;
      }
      if (shape === 'triangle') {
        const h = r * 1.85;
        const topY = cy - h * 0.56;
        const botY = cy + h * 0.44;
        const halfW = r * 1.05;
        const pts = `${cx},${topY} ${cx + halfW},${botY} ${cx - halfW},${botY}`;
        return `<polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" ${extra}/>`;
      }
      if (shape === 'pentagon') {
        const pts = [];
        for (let i = 0; i < 5; i++) {
          const a = (-90 + i * 72) * Math.PI / 180;
          pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
        }
        return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" ${extra}/>`;
      }
      if (shape === 'hexagon') {
        const pts = [];
        for (let i = 0; i < 6; i++) {
          const a = (i * 60) * Math.PI / 180;
          pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
        }
        return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" ${extra}/>`;
      }
      return '';
    }

    function styledShapeSvg(shape, mode, size = 84, r = 30) {
      if (mode === 'solid') {
        return wrapSvg(shapeMarkup(shape, 50, 50, r, { fill: ACCENT, stroke: INK, strokeWidth: 2.5 }), size);
      }
      if (mode === 'hollow') {
        return wrapSvg(shapeMarkup(shape, 50, 50, r, { fill: 'none', stroke: INK, strokeWidth: 3.4 }), size);
      }
      if (mode === 'small-solid') {
        return wrapSvg(shapeMarkup(shape, 50, 50, r * 0.54, { fill: ACCENT, stroke: INK, strokeWidth: 2.5 }), size);
      }
      if (mode === 'small-hollow') {
        return wrapSvg(shapeMarkup(shape, 50, 50, r * 0.54, { fill: 'none', stroke: INK, strokeWidth: 3.2 }), size);
      }
      if (mode === 'striped') {
        const pid = uid('pat');
        const defs = `
          <defs>
            <pattern id="${pid}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="8" stroke="${ACCENT}" stroke-width="3.5"/>
            </pattern>
          </defs>`;
        return wrapSvg(defs + shapeMarkup(shape, 50, 50, r, { fill: `url(#${pid})`, stroke: INK, strokeWidth: 3 }), size);
      }
      return '';
    }

    function arrowSvg(angleDeg, doubleHeaded = false, size = 84, hollow = false) {
      const fill = hollow ? 'none' : ACCENT;
      const sw = hollow ? 3.2 : 2.5;
      if (doubleHeaded) {
        return wrapSvg(`
          <path d="M 50 14 L 72 34 L 58 34 L 58 66 L 72 66 L 50 86 L 28 66 L 42 66 L 42 34 L 28 34 Z"
                fill="${fill}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>
        `, size);
      }
      return wrapSvg(`
        <g transform="rotate(${angleDeg} 50 50)">
          <path d="M 50 14 L 76 42 L 60 42 L 60 84 L 40 84 L 40 42 L 24 42 Z"
                fill="${fill}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>
        </g>
      `, size);
    }

    function flagSvg(angleDeg, doubleFlag = false, size = 84, hollow = false) {
      const fill = hollow ? 'none' : ACCENT;
      const sw = hollow ? 3.0 : 2.4;
      if (doubleFlag) {
        return wrapSvg(`
          <g transform="rotate(${angleDeg} 50 50)">
            <rect x="44" y="18" width="12" height="64" rx="2" fill="${INK}"/>
            <polygon points="56,18 82,32 56,46" fill="${fill}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>
            <polygon points="44,54 18,68 44,82" fill="${fill}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>
          </g>
        `, size);
      }
      return wrapSvg(`
        <g transform="rotate(${angleDeg} 50 50)">
          <rect x="34" y="16" width="10" height="68" rx="2" fill="${INK}"/>
          <polygon points="44,18 82,34 44,50" fill="${fill}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>
        </g>
      `, size);
    }

    function nestedShapesSvg(outer, inner, size = 84) {
      const innerCy = outer === 'triangle' ? 58 : 50;
      const outerR = outer === 'triangle' ? 37 : 34;
      const innerR = outer === 'triangle' ? 13 : 15;
      return wrapSvg(
        shapeMarkup(outer, 50, 50, outerR, { fill: 'none', stroke: INK, strokeWidth: 3.2 }) +
        shapeMarkup(inner, 50, innerCy, innerR, { fill: ACCENT, stroke: INK, strokeWidth: 2.2 }),
        size
      );
    }

    function quadrantSvg(shadedQuad, dotQuad, size = 84) {
      const coords = {
        TL: { x: 14, y: 14, cx: 32, cy: 32 },
        TR: { x: 50, y: 14, cx: 68, cy: 32 },
        BL: { x: 14, y: 50, cx: 32, cy: 68 },
        BR: { x: 50, y: 50, cx: 68, cy: 68 },
      };
      const sq = coords[shadedQuad];
      const dq = coords[dotQuad];
      return wrapSvg(`
        <rect x="14" y="14" width="72" height="72" fill="none" stroke="${INK}" stroke-width="3"/>
        <rect x="${sq.x}" y="${sq.y}" width="36" height="36" fill="${ACCENT}" fill-opacity="0.72"/>
        <line x1="50" y1="14" x2="50" y2="86" stroke="${INK}" stroke-width="2.2"/>
        <line x1="14" y1="50" x2="86" y2="50" stroke="${INK}" stroke-width="2.2"/>
        <rect x="14" y="14" width="72" height="72" fill="none" stroke="${INK}" stroke-width="3"/>
        <circle cx="${dq.cx}" cy="${dq.cy}" r="8" fill="${INK}"/>
      `, size);
    }

    function matrixGridHtml(cells, cols = 2) {
      const gridCls = cols === 3 ? 'grid-cols-3 max-w-xs' : 'grid-cols-2 max-w-[230px]';
      return `
        <div class="grid ${gridCls} gap-2 mx-auto p-3 rounded-xl border border-[var(--border)] bg-[var(--background)]">
          ${cells.map(c => c === '?'
            ? `<div class="aspect-square rounded-lg border-2 border-dashed border-[var(--primary)] bg-[var(--card)] flex items-center justify-center text-2xl font-bold text-[var(--primary)]">?</div>`
            : `<div class="aspect-square rounded-lg border border-[var(--border)] bg-[var(--card)] flex items-center justify-center p-1.5">${c}</div>`
          ).join('')}
        </div>`;
    }

    // Paper folding SVGs & exact reflection math
    const mapP = v => 12 + (v / 100) * 76;
    const foldGhostSquare = `<rect x="12" y="12" width="76" height="76" rx="2" fill="none" stroke="${MUTED}" stroke-width="1.5" stroke-dasharray="4 3"/>`;

    function foldArrow(d) {
      const mid = uid('arr');
      return `
        <defs>
          <marker id="${mid}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="${ACCENT}"/>
          </marker>
        </defs>
        <path d="${d}" fill="none" stroke="${ACCENT}" stroke-width="2.5" marker-end="url(#${mid})"/>`;
    }

    function punchDots(holes) {
      return holes.map(([x, y]) =>
        `<circle cx="${mapP(x).toFixed(1)}" cy="${mapP(y).toFixed(1)}" r="5.2" fill="${ACCENT}" stroke="${INK}" stroke-width="1.5"/>`
      ).join('');
    }

    function unfoldedPaperSvg(holes, size = 84) {
      const r = holes.length >= 6 ? 4.5 : 5.4;
      const holeDots = holes.map(([x, y]) =>
        `<circle cx="${mapP(x).toFixed(1)}" cy="${mapP(y).toFixed(1)}" r="${r}" fill="${INK}"/>`
      ).join('');
      return wrapSvg(`
        <rect x="12" y="12" width="76" height="76" rx="3" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.6"/>
        ${holeDots}
      `, size);
    }

    function foldSequenceHtml(steps) {
      return `
        <div class="flex flex-wrap items-center justify-center gap-2 sm:gap-3 p-3 rounded-xl border border-[var(--border)] bg-[var(--background)]">
          ${steps.map((s, idx) =>
            (idx > 0 ? `<span class="text-lg font-bold text-[var(--muted-foreground)] select-none">→</span>` : '') +
            `<div class="flex flex-col items-center gap-1">
              <div class="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)]">${wrapSvg(s.svg, 86)}</div>
              <span class="text-xs font-medium text-[var(--muted-foreground)]">${s.label}</span>
            </div>`
          ).join('')}
        </div>`;
    }

    function reflectPoint(pt, axis) {
      const [x, y] = pt;
      if (axis === 'V') return [100 - x, y];
      if (axis === 'H') return [x, 100 - y];
      if (axis === 'D1') return [y, x];
      if (axis === 'D2') return [100 - y, 100 - x];
      return pt;
    }

    function dedupeHoles(holes) {
      const map = new Map();
      for (const [x, y] of holes) {
        const key = `${Math.round(x)},${Math.round(y)}`;
        if (!map.has(key)) map.set(key, [Math.round(x), Math.round(y)]);
      }
      return [...map.values()];
    }

    function unfoldHoles(holes, axesInFoldOrder) {
      let current = holes.map(p => [...p]);
      for (let i = axesInFoldOrder.length - 1; i >= 0; i--) {
        const ax = axesInFoldOrder[i];
        const reflected = current.map(p => reflectPoint(p, ax));
        current = dedupeHoles([...current, ...reflected]);
      }
      return current;
    }

    const holesSignature = holes =>
      dedupeHoles(holes).map(([x, y]) => `${x},${y}`).sort().join('|');

    function buildFoldChoices(correctHoles, distractorCandidates) {
      const sigs = new Set([holesSignature(correctHoles)]);
      const list = [correctHoles];
      for (const cand of distractorCandidates) {
        const clean = dedupeHoles(cand).filter(([x, y]) => x >= 10 && x <= 90 && y >= 10 && y <= 90);
        if (!clean.length) continue;
        const sig = holesSignature(clean);
        if (!sigs.has(sig)) {
          sigs.add(sig);
          list.push(clean);
        }
        if (list.length === 5) break;
      }
      const fallbacks = [
        [[50, 50]],
        [[20, 20], [80, 20], [20, 80], [80, 80]],
        [[35, 35], [65, 35], [35, 65], [65, 65]],
        [[50, 20], [80, 50], [50, 80], [20, 50]],
        [[25, 25], [75, 75]],
        [[25, 75], [75, 25]]
      ];
      for (const fb of fallbacks) {
        if (list.length === 5) break;
        const sig = holesSignature(fb);
        if (!sigs.has(sig)) {
          sigs.add(sig);
          list.push(fb);
        }
      }
      const svgs = list.map(h => unfoldedPaperSvg(h));
      return shuffleChoicesWithAnswer(svgs, 0);
    }

    // Classification SVG Helpers
    function classificationRowHtml(svgs) {
      return `
        <div class="flex flex-wrap items-center justify-center gap-3 p-3 rounded-xl border border-[var(--border)] bg-[var(--background)]">
          ${svgs.map(s => `<div class="w-24 h-24 rounded-lg border border-[var(--border)] bg-[var(--card)] flex items-center justify-center p-1.5">${s}</div>`).join('')}
        </div>`;
    }

    function customPolySvg(points, size = 84) {
      return wrapSvg(`<polygon points="${points}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>`, size);
    }

    function fractionShadedSvg(kind, size = 84) {
      const cid = uid('clip');
      if (kind === 'circle-left') {
        return wrapSvg(`
          <defs><clipPath id="${cid}"><circle cx="50" cy="50" r="34"/></clipPath></defs>
          <rect x="10" y="10" width="40" height="80" fill="${ACCENT}" fill-opacity="0.75" clip-path="url(#${cid})"/>
          <line x1="50" y1="16" x2="50" y2="84" stroke="${INK}" stroke-width="2.4"/>
          <circle cx="50" cy="50" r="34" fill="none" stroke="${INK}" stroke-width="3.2"/>
        `, size);
      }
      if (kind === 'square-diag') {
        return wrapSvg(`
          <polygon points="84,16 84,84 16,84" fill="${ACCENT}" fill-opacity="0.75"/>
          <line x1="84" y1="16" x2="16" y2="84" stroke="${INK}" stroke-width="2.4"/>
          <rect x="16" y="16" width="68" height="68" fill="none" stroke="${INK}" stroke-width="3.2"/>
        `, size);
      }
      if (kind === 'tri-right') {
        return wrapSvg(`
          <polygon points="50,14 86,84 50,84" fill="${ACCENT}" fill-opacity="0.75"/>
          <line x1="50" y1="14" x2="50" y2="84" stroke="${INK}" stroke-width="2.4"/>
          <polygon points="50,14 86,84 14,84" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        `, size);
      }
      if (kind === 'hex-top') {
        const pts = [];
        for (let i = 0; i < 6; i++) {
          const a = (i * 60) * Math.PI / 180;
          pts.push(`${(50 + 36 * Math.cos(a)).toFixed(1)},${(50 + 36 * Math.sin(a)).toFixed(1)}`);
        }
        return wrapSvg(`
          <defs><clipPath id="${cid}"><polygon points="${pts.join(' ')}"/></clipPath></defs>
          <rect x="10" y="10" width="80" height="40" fill="${ACCENT}" fill-opacity="0.75" clip-path="url(#${cid})"/>
          <line x1="14" y1="50" x2="86" y2="50" stroke="${INK}" stroke-width="2.4"/>
          <polygon points="${pts.join(' ')}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        `, size);
      }
      if (kind === 'diamond-left') {
        return wrapSvg(`
          <polygon points="50,14 14,50 50,86" fill="${ACCENT}" fill-opacity="0.75"/>
          <line x1="50" y1="14" x2="50" y2="86" stroke="${INK}" stroke-width="2.4"/>
          <polygon points="50,14 86,50 50,86 14,50" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        `, size);
      }
      if (kind === 'rect-bottom') {
        return wrapSvg(`
          <rect x="14" y="50" width="72" height="26" fill="${ACCENT}" fill-opacity="0.75"/>
          <line x1="14" y1="50" x2="86" y2="50" stroke="${INK}" stroke-width="2.4"/>
          <rect x="14" y="24" width="72" height="52" fill="none" stroke="${INK}" stroke-width="3.2"/>
        `, size);
      }
      if (kind === 'square-quarter') {
        return wrapSvg(`
          <rect x="16" y="16" width="34" height="34" fill="${ACCENT}" fill-opacity="0.75"/>
          <line x1="50" y1="16" x2="50" y2="84" stroke="${INK}" stroke-width="2.2"/>
          <line x1="16" y1="50" x2="84" y2="50" stroke="${INK}" stroke-width="2.2"/>
          <rect x="16" y="16" width="68" height="68" fill="none" stroke="${INK}" stroke-width="3.2"/>
        `, size);
      }
      if (kind === 'circle-quarter') {
        return wrapSvg(`
          <defs><clipPath id="${cid}"><circle cx="50" cy="50" r="34"/></clipPath></defs>
          <rect x="50" y="10" width="40" height="40" fill="${ACCENT}" fill-opacity="0.75" clip-path="url(#${cid})"/>
          <line x1="50" y1="16" x2="50" y2="84" stroke="${INK}" stroke-width="2.2"/>
          <line x1="16" y1="50" x2="84" y2="50" stroke="${INK}" stroke-width="2.2"/>
          <circle cx="50" cy="50" r="34" fill="none" stroke="${INK}" stroke-width="3.2"/>
        `, size);
      }
      if (kind === 'rect-quarter') {
        return wrapSvg(`
          <rect x="14" y="26" width="18" height="48" fill="${ACCENT}" fill-opacity="0.75"/>
          <line x1="32" y1="26" x2="32" y2="74" stroke="${INK}" stroke-width="2.2"/>
          <line x1="50" y1="26" x2="50" y2="74" stroke="${INK}" stroke-width="2.2"/>
          <line x1="68" y1="26" x2="68" y2="74" stroke="${INK}" stroke-width="2.2"/>
          <rect x="14" y="26" width="72" height="48" fill="none" stroke="${INK}" stroke-width="3.2"/>
        `, size);
      }
      if (kind === 'diamond-quarter') {
        return wrapSvg(`
          <polygon points="50,50 86,50 50,86" fill="${ACCENT}" fill-opacity="0.75"/>
          <line x1="50" y1="14" x2="50" y2="86" stroke="${INK}" stroke-width="2.2"/>
          <line x1="14" y1="50" x2="86" y2="50" stroke="${INK}" stroke-width="2.2"/>
          <polygon points="50,14 86,50 50,86 14,50" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        `, size);
      }
      if (kind === 'circle-three-quarters') {
        return wrapSvg(`
          <defs><clipPath id="${cid}"><circle cx="50" cy="50" r="34"/></clipPath></defs>
          <g clip-path="url(#${cid})">
            <rect x="10" y="10" width="40" height="80" fill="${ACCENT}" fill-opacity="0.75"/>
            <rect x="50" y="50" width="40" height="40" fill="${ACCENT}" fill-opacity="0.75"/>
          </g>
          <line x1="50" y1="16" x2="50" y2="84" stroke="${INK}" stroke-width="2.2"/>
          <line x1="16" y1="50" x2="84" y2="50" stroke="${INK}" stroke-width="2.2"/>
          <circle cx="50" cy="50" r="34" fill="none" stroke="${INK}" stroke-width="3.2"/>
        `, size);
      }
      if (kind === 'rect-full') {
        return wrapSvg(`<rect x="14" y="26" width="72" height="48" fill="${ACCENT}" fill-opacity="0.75" stroke="${INK}" stroke-width="3.2"/>`, size);
      }
      if (kind === 'tri-empty') {
        return wrapSvg(`<polygon points="50,14 86,84 14,84" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>`, size);
      }
      return '';
    }

    function polyWithDotsSvg(shape, dotCoords, size = 84) {
      const r = shape === 'triangle' ? 38 : 35;
      const dots = dotCoords.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.4" fill="${ACCENT}" stroke="${INK}" stroke-width="1.2"/>`).join('');
      return wrapSvg(
        shapeMarkup(shape, 50, 50, r, { fill: 'none', stroke: INK, strokeWidth: 3.2 }) + dots,
        size
      );
    }

    function dotLayout(n, shape) {
      if (shape === 'triangle') {
        if (n === 2) return [[42, 62], [58, 62]];
        if (n === 3) return [[50, 44], [38, 66], [62, 66]];
        if (n === 4) return [[50, 40], [36, 66], [50, 66], [64, 66]];
        if (n === 5) return [[50, 38], [41, 53], [59, 53], [35, 68], [65, 68]];
        return [[50, 36], [42, 51], [58, 51], [34, 67], [50, 67], [66, 67]];
      }
      if (n === 2) return [[38, 50], [62, 50]];
      if (n === 3) return [[50, 36], [38, 60], [62, 60]];
      if (n === 4) return [[38, 38], [62, 38], [38, 62], [62, 62]];
      if (n === 5) return [[36, 36], [64, 36], [50, 50], [36, 64], [64, 64]];
      return [[36, 38], [50, 38], [64, 38], [36, 62], [50, 62], [64, 62]];
    }

    function overlapSvg(kind, size = 84) {
      const cid = uid('ov');
      if (kind === 'two-circles') {
        return wrapSvg(`
          <defs><clipPath id="${cid}"><circle cx="37" cy="50" r="25"/></clipPath></defs>
          <circle cx="63" cy="50" r="25" fill="${ACCENT}" fill-opacity="0.78" clip-path="url(#${cid})"/>
          <circle cx="37" cy="50" r="25" fill="none" stroke="${INK}" stroke-width="2.8"/>
          <circle cx="63" cy="50" r="25" fill="none" stroke="${INK}" stroke-width="2.8"/>
        `, size);
      }
      if (kind === 'two-squares') {
        return wrapSvg(`
          <defs><clipPath id="${cid}"><rect x="15" y="20" width="44" height="44"/></clipPath></defs>
          <rect x="41" y="36" width="44" height="44" fill="${ACCENT}" fill-opacity="0.78" clip-path="url(#${cid})"/>
          <rect x="15" y="20" width="44" height="44" fill="none" stroke="${INK}" stroke-width="2.8"/>
          <rect x="41" y="36" width="44" height="44" fill="none" stroke="${INK}" stroke-width="2.8"/>
        `, size);
      }
      if (kind === 'circle-square') {
        return wrapSvg(`
          <defs><clipPath id="${cid}"><circle cx="37" cy="50" r="25"/></clipPath></defs>
          <rect x="43" y="26" width="42" height="48" fill="${ACCENT}" fill-opacity="0.78" clip-path="url(#${cid})"/>
          <circle cx="37" cy="50" r="25" fill="none" stroke="${INK}" stroke-width="2.8"/>
          <rect x="43" y="26" width="42" height="48" fill="none" stroke="${INK}" stroke-width="2.8"/>
        `, size);
      }
      if (kind === 'two-diamonds-overlap') {
        const d1 = '37,24 62,50 37,76 12,50';
        const d2 = '63,24 88,50 63,76 38,50';
        return wrapSvg(`
          <defs><clipPath id="${cid}"><polygon points="${d1}"/></clipPath></defs>
          <polygon points="${d2}" fill="${ACCENT}" fill-opacity="0.78" clip-path="url(#${cid})"/>
          <polygon points="${d1}" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
          <polygon points="${d2}" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        `, size);
      }
      if (kind === 'two-tris-overlap') {
        const t1 = '38,18 68,78 8,78';
        const t2 = '62,18 92,78 32,78';
        return wrapSvg(`
          <defs><clipPath id="${cid}"><polygon points="${t1}"/></clipPath></defs>
          <polygon points="${t2}" fill="${ACCENT}" fill-opacity="0.78" clip-path="url(#${cid})"/>
          <polygon points="${t1}" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
          <polygon points="${t2}" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        `, size);
      }
      if (kind === 'two-tris-both-shaded') {
        const t1 = '38,18 66,76 10,76';
        const t2 = '62,18 90,76 34,76';
        return wrapSvg(`
          <polygon points="${t1}" fill="${ACCENT}" fill-opacity="0.65" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
          <polygon points="${t2}" fill="${ACCENT}" fill-opacity="0.65" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        `, size);
      }
      if (kind === 'separate-circles') {
        return wrapSvg(`
          <circle cx="28" cy="50" r="18" fill="${ACCENT}" fill-opacity="0.72" stroke="${INK}" stroke-width="2.8"/>
          <circle cx="72" cy="50" r="18" fill="none" stroke="${INK}" stroke-width="2.8"/>
        `, size);
      }
      if (kind === 'two-rects-inverse') {
        return wrapSvg(`
          <defs><clipPath id="${cid}"><rect x="14" y="22" width="46" height="40"/></clipPath></defs>
          <rect x="14" y="22" width="46" height="40" fill="${ACCENT}" fill-opacity="0.72"/>
          <rect x="40" y="38" width="46" height="40" fill="${ACCENT}" fill-opacity="0.72"/>
          <rect x="40" y="38" width="46" height="40" fill="${CARD_BG}" clip-path="url(#${cid})"/>
          <rect x="14" y="22" width="46" height="40" fill="none" stroke="${INK}" stroke-width="2.8"/>
          <rect x="40" y="38" width="46" height="40" fill="none" stroke="${INK}" stroke-width="2.8"/>
        `, size);
      }
      if (kind === 'two-tris-one-shaded') {
        const t1 = '38,18 66,76 10,76';
        const t2 = '62,18 90,76 34,76';
        return wrapSvg(`
          <polygon points="${t1}" fill="${ACCENT}" fill-opacity="0.72" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
          <polygon points="${t2}" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        `, size);
      }
      return '';
    }

    // ============================================================
    // CURATED VERBAL QUESTION DECKS (86 QUESTIONS — WITH DEDICATED L11)
    // ============================================================
    const VERBAL_ANALOGY_POOL = [
      // Level 10 & L10/11
      { a: 'Glove', b: 'Hand', c: 'Sock', ans: 'Foot', d: ['Shoe', 'Leg', 'Toe', 'Boot'], l11: false, level: 'Grade 4 (L10)', exp: 'A glove is worn directly over a hand, just as a sock is worn directly over a foot.' },
      { a: 'Author', b: 'Book', c: 'Composer', ans: 'Symphony', d: ['Piano', 'Orchestra', 'Stage', 'Conductor'], l11: false, level: 'Grade 4 (L10)', exp: 'An author creates a book, just as a composer creates a symphony.' },
      { a: 'Tadpole', b: 'Frog', c: 'Caterpillar', ans: 'Butterfly', d: ['Cocoon', 'Leaf', 'Spider', 'Worm'], l11: false, level: 'Grade 4–5 (L10/11)', exp: 'A tadpole transforms into an adult frog, just as a caterpillar transforms into a butterfly.' },
      { a: 'Petal', b: 'Flower', c: 'Page', ans: 'Book', d: ['Chapter', 'Library', 'Ink', 'Desk'], l11: false, level: 'Grade 4 (L10)', exp: 'A petal is a part of a flower, just as a page is a part of a book.' },
      { a: 'Baker', b: 'Bread', c: 'Sculptor', ans: 'Statue', d: ['Clay', 'Museum', 'Chisel', 'Painter'], l11: false, level: 'Grade 4 (L10)', exp: 'A baker makes bread, just as a sculptor creates a statue.' },
      { a: 'Compass', b: 'Direction', c: 'Clock', ans: 'Time', d: ['Wall', 'Battery', 'Alarm', 'Number'], l11: false, level: 'Grade 4 (L10)', exp: 'A compass tells direction, just as a clock tells time.' },
      { a: 'Flock', b: 'Birds', c: 'School', ans: 'Fish', d: ['Ocean', 'Teacher', 'Swimmers', 'Coral'], l11: false, level: 'Grade 4–5 (L10/11)', exp: 'A group of birds is called a flock, just as a group of fish is called a school.' },
      { a: 'Puppy', b: 'Dog', c: 'Calf', ans: 'Cow', d: ['Barn', 'Milk', 'Lamb', 'Pasture'], l11: false, level: 'Grade 4 (L10)', exp: 'A puppy is a young dog, just as a calf is a young cow.' },
      { a: 'Lens', b: 'Camera', c: 'String', ans: 'Violin', d: ['Music', 'Concert', 'Stage', 'Wood'], l11: false, level: 'Grade 4–5 (L10/11)', exp: 'A lens is a key part of a camera, just as a string is a key part of a violin.' },
      { a: 'Oar', b: 'Rowboat', c: 'Pedal', ans: 'Bicycle', d: ['Helmet', 'Road', 'Track', 'Brake'], l11: false, level: 'Grade 4 (L10)', exp: 'You move a rowboat using an oar, just as you move a bicycle using a pedal.' },
      { a: 'Arctic', b: 'Cold', c: 'Sahara', ans: 'Dry', d: ['Sand', 'Camel', 'Africa', 'Map'], l11: false, level: 'Grade 4–5 (L10/11)', exp: 'The Arctic is famous for being cold, and the Sahara desert is famous for being dry.' },
      { a: 'Pilot', b: 'Airplane', c: 'Captain', ans: 'Ship', d: ['Ocean', 'Anchor', 'Crew', 'Harbor'], l11: false, level: 'Grade 4 (L10)', exp: 'A pilot guides an airplane, just as a captain commands a ship.' },
      { a: 'Microscope', b: 'Tiny', c: 'Telescope', ans: 'Distant', d: ['Bright', 'Round', 'Heavy', 'Shiny'], l11: false, level: 'Grade 4–5 (L10/11)', exp: 'A microscope helps you see tiny objects, while a telescope helps you see distant objects.' },
      { a: 'Timber', b: 'House', c: 'Fabric', ans: 'Shirt', d: ['Needle', 'Loom', 'Closet', 'Cotton'], l11: false, level: 'Grade 4–5 (L10/11)', exp: 'Timber is a building material used to make a house, just as fabric is used to make a shirt.' },
      { a: 'Courageous', b: 'Brave', c: 'Clever', ans: 'Smart', d: ['Kind', 'Loud', 'Tall', 'Quick'], l11: false, level: 'Grade 4 (L10)', exp: 'Courageous and brave are synonyms, just as clever and smart are synonyms.' },
      // Dedicated Grade 5 (Level 11) — 15 items
      { a: 'Thermometer', b: 'Temperature', c: 'Barometer', ans: 'Air pressure', d: ['Wind speed', 'Rainfall', 'Humidity', 'Altitude'], l11: true, level: 'Grade 5 (L11)', exp: 'A thermometer measures temperature, and a barometer measures air pressure.' },
      { a: 'Scarce', b: 'Abundant', c: 'Fragile', ans: 'Sturdy', d: ['Delicate', 'Glass', 'Heavy', 'Tiny'], l11: true, level: 'Grade 5 (L11)', exp: 'Scarce and abundant are opposites (antonyms), just as fragile and sturdy are opposites.' },
      { a: 'Expand', b: 'Shrink', c: 'Ascend', ans: 'Descend', d: ['Climb', 'Rise', 'Float', 'Peak'], l11: true, level: 'Grade 5 (L11)', exp: 'Expand and shrink are opposites, just as ascend (go up) and descend (go down) are opposites.' },
      { a: 'Drought', b: 'Rain', c: 'Famine', ans: 'Food', d: ['Water', 'Desert', 'Storm', 'Winter'], l11: true, level: 'Grade 5 (L11)', exp: 'A drought is a severe shortage of rain, just as a famine is a severe shortage of food.' },
      { a: 'Giggle', b: 'Laugh', c: 'Drizzle', ans: 'Downpour', d: ['Cloud', 'Umbrella', 'Puddle', 'Fog'], l11: true, level: 'Grade 5 (L11)', exp: 'A giggle is a light laugh, just as a drizzle is a light version of a downpour (heavy rain).' },
      { a: 'Architect', b: 'Blueprint', c: 'Chef', ans: 'Recipe', d: ['Kitchen', 'Apron', 'Oven', 'Waiter'], l11: true, level: 'Grade 5 (L11)', exp: 'An architect follows or creates a blueprint to build a structure, just as a chef uses a recipe to prepare a dish.' },
      { a: 'Peninsula', b: 'Land', c: 'Bay', ans: 'Water', d: ['Boat', 'Beach', 'Island', 'Cliff'], l11: true, level: 'Grade 5 (L11)', exp: 'A peninsula is a body of land bordered on three sides by water; a bay is a body of water bordered on three sides by land.' },
      { a: 'Opaque', b: 'Transparent', c: 'Shallow', ans: 'Deep', d: ['Narrow', 'Water', 'Clear', 'Calm'], l11: true, level: 'Grade 5 (L11)', exp: 'Opaque (blocks light) and transparent (lets light through) are opposites, just as shallow and deep are opposites.' },
      { a: 'Prologue', b: 'Beginning', c: 'Epilogue', ans: 'Ending', d: ['Chapter', 'Author', 'Middle', 'Title'], l11: true, level: 'Grade 5 (L11)', exp: 'A prologue is an introductory section at the beginning of a book, while an epilogue is a concluding section at the ending.' },
      { a: 'Herbivore', b: 'Plants', c: 'Carnivore', ans: 'Meat', d: ['Forest', 'Teeth', 'Hunter', 'Bones'], l11: true, level: 'Grade 5 (L11)', exp: 'An herbivore eats plants, just as a carnivore eats meat.' },
      { a: 'Century', b: 'Hundred', c: 'Decade', ans: 'Ten', d: ['Five', 'Twelve', 'Fifty', 'Thousand'], l11: true, level: 'Grade 5 (L11)', exp: 'A century is a period of one hundred years, just as a decade is a period of ten years.' },
      { a: 'Magnify', b: 'Larger', c: 'Compress', ans: 'Smaller', d: ['Heavier', 'Faster', 'Softer', 'Brighter'], l11: true, level: 'Grade 5 (L11)', exp: 'To magnify makes something appear larger; to compress squeezes something to make it smaller.' },
      { a: 'Stethoscope', b: 'Doctor', c: 'Gavel', ans: 'Judge', d: ['Courtroom', 'Jury', 'Law', 'Witness'], l11: true, level: 'Grade 5 (L11)', exp: 'A stethoscope is a signature tool used by a doctor, just as a gavel is a signature tool used by a judge.' },
      { a: 'Spark', b: 'Blaze', c: 'Tremor', ans: 'Earthquake', d: ['Volcano', 'Thunder', 'Breeze', 'Ground'], l11: true, level: 'Grade 5 (L11)', exp: 'A spark is a tiny version of a blaze, just as a tremor is a small version of an earthquake.' },
      { a: 'Symmetry', b: 'Balanced', c: 'Chaos', ans: 'Disorderly', d: ['Loud', 'Quick', 'Ancient', 'Crowded'], l11: true, level: 'Grade 5 (L11)', exp: 'Symmetry is defined by being balanced, just as chaos is defined by being disorderly.' }
    ];

    const SENTENCE_COMPLETION_POOL = [
      // Level 10 & L10/11
      { s: 'Because the trail was steep and covered in loose gravel, the hikers moved ___ down the mountain.', ans: 'cautiously', d: ['carelessly', 'eagerly', 'noisily', 'proudly'], l11: false, level: 'Grade 4 (L10)', exp: 'A steep, slippery trail requires extra care, so "cautiously" (carefully) fits best.' },
      { s: 'Although Maya was nervous before her violin recital, she remained ___ and played every note clearly.', ans: 'composed', d: ['panicked', 'clumsy', 'reluctant', 'drowsy'], l11: false, level: 'Grade 4 (L10)', exp: '"Although" signals a contrast with being nervous. "Composed" means calm and in control.' },
      { s: 'The museum curator carefully ___ the ancient pottery so visitors could view it without causing damage.', ans: 'preserved', d: ['discarded', 'ignored', 'shattered', 'borrowed'], l11: false, level: 'Grade 4–5 (L10/11)', exp: '"Preserved" means protected and kept in good condition so it lasts over time.' },
      { s: 'Because the instructions were written so ___, every student assembled the solar car on the first try.', ans: 'clearly', d: ['faintly', 'hastily', 'vaguely', 'loudly'], l11: false, level: 'Grade 4 (L10)', exp: 'Everyone succeeding on the first try shows the directions were written "clearly."' },
      { s: 'The squirrel began to ___ acorns beneath the oak tree weeks before the first winter frost arrived.', ans: 'hoard', d: ['scatter', 'neglect', 'melt', 'polish'], l11: false, level: 'Grade 4–5 (L10/11)', exp: '"Hoard" means to gather and store away supplies for later use.' },
      { s: 'After hours of hiking under the hot sun, the cool shade of the pine grove looked ___ to the tired travelers.', ans: 'inviting', d: ['hazardous', 'bitter', 'invisible', 'noisy'], l11: false, level: 'Grade 4 (L10)', exp: 'To tired, overheated hikers, cool shade would appear "inviting" (welcoming and refreshing).' },
      { s: 'Although the magician\'s vanishing trick seemed ___, it actually relied on a hidden mirror and quick hands.', ans: 'impossible', d: ['ordinary', 'boring', 'clumsy', 'familiar'], l11: false, level: 'Grade 4 (L10)', exp: '"Although" contrasts a seemingly "impossible" trick with its simple real-world explanation.' },
      { s: 'The librarian spoke in a ___ voice so she would not disturb students who were studying nearby.', ans: 'hushed', d: ['booming', 'frantic', 'metallic', 'harsh'], l11: false, level: 'Grade 4 (L10)', exp: '"Hushed" means very quiet and soft, fitting a library setting.' },
      { s: 'Astronomers had to ___ the telescope carefully before they could focus on the faint rings around Saturn.', ans: 'adjust', d: ['shatter', 'abandon', 'ignore', 'conceal'], l11: false, level: 'Grade 4–5 (L10/11)', exp: 'To bring a distant planet into focus, you must "adjust" (fine-tune) the telescope.' },
      { s: 'Because the two towns were separated by a wide canyon, engineers built a suspension bridge to ___ them.', ans: 'connect', d: ['divide', 'hide', 'shrink', 'enclose'], l11: false, level: 'Grade 4 (L10)', exp: 'A bridge is built across a canyon to "connect" two separated places.' },
      { s: 'Rather than making a hasty guess, Leo took a moment to ___ the clues before answering the riddle.', ans: 'examine', d: ['erase', 'forget', 'interrupt', 'disguise'], l11: false, level: 'Grade 4–5 (L10/11)', exp: '"Rather than making a hasty guess" clues that Leo chose to carefully "examine" (inspect) the clues.' },
      { s: 'The heavy downpour caused the small creek to ___ its banks and flood the nearby soccer field.', ans: 'overflow', d: ['freeze', 'avoid', 'shrink', 'mirror'], l11: false, level: 'Grade 4 (L10)', exp: 'Heavy rain causes water to rise above and "overflow" a creek\'s banks.' },
      { s: 'Everyone admired Rosa\'s ___ when she admitted her mistake and offered to fix the science poster.', ans: 'honesty', d: ['curiosity', 'clumsiness', 'envy', 'silence'], l11: false, level: 'Grade 4–5 (L10/11)', exp: 'Admitting a mistake openly shows "honesty."' },
      // Dedicated Grade 5 (Level 11) — 15 items
      { s: 'Unlike the ___ desert afternoon, the night air grew surprisingly chilly after sunset.', ans: 'scorching', d: ['frigid', 'damp', 'breezy', 'gloomy'], l11: true, level: 'Grade 5 (L11)', exp: '"Unlike" contrasts with "chilly." "Scorching" means intensely hot.' },
      { s: 'Even after two unexpected setbacks, the robotics team stayed ___ and eventually solved the wiring problem.', ans: 'persistent', d: ['indifferent', 'hesitant', 'boastful', 'puzzled'], l11: true, level: 'Grade 5 (L11)', exp: 'Staying "persistent" means keeping at a task despite setbacks until succeeding.' },
      { s: 'Owls are ___ hunters, meaning they rest during the day and search for prey after dark.', ans: 'nocturnal', d: ['clumsy', 'tropical', 'harmless', 'aquatic'], l11: true, level: 'Grade 5 (L11)', exp: '"Nocturnal" animals are active at night and sleep during the daytime.' },
      { s: 'The chef added a pinch of cinnamon to ___ the flavor of the baked apples without overpowering them.', ans: 'enhance', d: ['ruin', 'erase', 'delay', 'freeze'], l11: true, level: 'Grade 5 (L11)', exp: '"Enhance" means to improve or bring out the quality of something.' },
      { s: 'Because the silver coin had been buried for centuries, its surface was ___ and dull until experts cleaned it.', ans: 'tarnished', d: ['spotless', 'glowing', 'slippery', 'flexible'], l11: true, level: 'Grade 5 (L11)', exp: '"Tarnished" means dulled or discolored over time, matching "dull until experts cleaned it."' },
      { s: 'To make sure the plant experiment was fair, the students kept every condition ___ except the amount of sunlight.', ans: 'identical', d: ['random', 'fragile', 'separate', 'invisible'], l11: true, level: 'Grade 5 (L11)', exp: 'In a fair scientific test, all control variables must stay "identical" (the exact same).' },
      { s: 'When the snowstorm knocked out the streetlights, the neighborhood became ___ quiet and dark.', ans: 'eerily', d: ['brightly', 'noisily', 'warmly', 'proudly'], l11: true, level: 'Grade 5 (L11)', exp: '"Eerily" means strangely or unusually, fitting an unexpectedly dark and silent neighborhood.' },
      { s: 'Although the two paintings looked identical from across the gallery, a closer inspection revealed ___ differences in brushwork.', ans: 'subtle', d: ['obvious', 'noisy', 'reckless', 'massive'], l11: true, level: 'Grade 5 (L11)', exp: 'Differences only visible upon close inspection are "subtle" (delicate and hard to notice at first).' },
      { s: 'Because the mountain pass was blocked by an avalanche, the supply trucks had to take an ___ route through the valley.', ans: 'alternate', d: ['indoor', 'invisible', 'ancient', 'upright'], l11: true, level: 'Grade 5 (L11)', exp: 'When the main road is blocked, drivers must use an "alternate" (different or backup) route.' },
      { s: 'Rather than ___ the rumor without proof, the student journalist checked the facts with the principal first.', ans: 'repeating', d: ['solving', 'admiring', 'measuring', 'hiding'], l11: true, level: 'Grade 5 (L11)', exp: 'A careful journalist verifies facts instead of "repeating" an unverified rumor.' },
      { s: 'The chameleon can ___ into leafy branches so smoothly that predators often walk right past it.', ans: 'blend', d: ['stumble', 'echo', 'tumble', 'drift'], l11: true, level: 'Grade 5 (L11)', exp: 'Camouflage allows a chameleon to "blend" into its surroundings so it goes unnoticed.' },
      { s: 'Since the ancient map was missing its compass rose, the explorers had to ___ which direction was north using the stars.', ans: 'deduce', d: ['forget', 'paint', 'ignore', 'invent'], l11: true, level: 'Grade 5 (L11)', exp: '"Deduce" means to figure something out logically from available clues (like star positions).' },
      { s: 'Although the volcano had been ___ for over a century, geologists still monitored its faint underground rumblings.', ans: 'dormant', d: ['erupting', 'fragile', 'hasty', 'hollow'], l11: true, level: 'Grade 5 (L11)', exp: '"Dormant" means inactive or resting for a long period, contrasting with underground rumblings.' },
      { s: 'The coach reminded the team that one generous ___ can encourage a teammate far more than harsh criticism.', ans: 'compliment', d: ['penalty', 'obstacle', 'rumor', 'argument'], l11: true, level: 'Grade 5 (L11)', exp: 'The sentence contrasts harsh criticism with a positive, encouraging remark—a "compliment."' },
      { s: 'Because the bridge was built to ___ hurricane-force winds, engineers tested the model inside a giant wind tunnel.', ans: 'withstand', d: ['attract', 'create', 'dodge', 'imitate'], l11: true, level: 'Grade 5 (L11)', exp: '"Withstand" means to hold up strongly against heavy force without breaking.' }
    ];

    const VERBAL_CLASS_POOL = [
      // Level 10 & L10/11
      { w: ['Oak', 'Maple', 'Pine'], ans: 'Birch', d: ['Acorn', 'Forest', 'Leaf', 'Lumber'], l11: false, level: 'Grade 4 (L10)', exp: 'Oak, maple, pine, and birch are all specific types of trees.' },
      { w: ['Whisper', 'Murmur', 'Mumble'], ans: 'Mutter', d: ['Shout', 'Listen', 'Echo', 'Applaud'], l11: false, level: 'Grade 4 (L10)', exp: 'Whisper, murmur, mumble, and mutter are all ways of speaking softly or quietly.' },
      { w: ['Sprint', 'Jog', 'Trot'], ans: 'Dash', d: ['Swim', 'Climb', 'Crawl', 'Slide'], l11: false, level: 'Grade 4 (L10)', exp: 'Sprint, jog, trot, and dash are all ways of running.' },
      { w: ['Cottage', 'Cabin', 'Bungalow'], ans: 'Mansion', d: ['Roof', 'Brick', 'Yard', 'Street'], l11: false, level: 'Grade 4 (L10)', exp: 'Cottage, cabin, bungalow, and mansion are all types of houses/dwellings.' },
      { w: ['Inch', 'Foot', 'Yard'], ans: 'Mile', d: ['Pound', 'Gallon', 'Minute', 'Degree'], l11: false, level: 'Grade 4 (L10)', exp: 'Inch, foot, yard, and mile are all customary units used to measure length or distance.' },
      { w: ['Emerald', 'Ruby', 'Sapphire'], ans: 'Diamond', d: ['Copper', 'Marble', 'Pebble', 'Steel'], l11: false, level: 'Grade 4–5 (L10/11)', exp: 'Emerald, ruby, sapphire, and diamond are all precious gemstones.' },
      { w: ['River', 'Lake', 'Stream'], ans: 'Pond', d: ['Desert', 'Island', 'Valley', 'Volcano'], l11: false, level: 'Grade 4 (L10)', exp: 'River, lake, stream, and pond are all bodies of freshwater.' },
      { w: ['Eagle', 'Hawk', 'Falcon'], ans: 'Owl', d: ['Penguin', 'Ostrich', 'Duck', 'Chicken'], l11: false, level: 'Grade 4–5 (L10/11)', exp: 'Eagle, hawk, falcon, and owl are all birds of prey (raptors).' },
      { w: ['Hammer', 'Wrench', 'Screwdriver'], ans: 'Pliers', d: ['Nail', 'Lumber', 'Garage', 'Paint'], l11: false, level: 'Grade 4 (L10)', exp: 'Hammer, wrench, screwdriver, and pliers are all hand tools.' },
      { w: ['Novel', 'Biography', 'Fable'], ans: 'Mystery', d: ['Shelf', 'Author', 'Bookmark', 'Paper'], l11: false, level: 'Grade 4–5 (L10/11)', exp: 'Novel, biography, fable, and mystery are all types (genres) of books or stories.' },
      { w: ['Copper', 'Silver', 'Iron'], ans: 'Aluminum', d: ['Plastic', 'Glass', 'Rubber', 'Timber'], l11: false, level: 'Grade 4–5 (L10/11)', exp: 'Copper, silver, iron, and aluminum are all metals.' },
      { w: ['Chuckle', 'Snicker', 'Giggle'], ans: 'Laugh', d: ['Frown', 'Yawn', 'Blink', 'Sneeze'], l11: false, level: 'Grade 4 (L10)', exp: 'Chuckle, snicker, giggle, and laugh are all ways of laughing.' },
      { w: ['Canoe', 'Kayak', 'Raft'], ans: 'Rowboat', d: ['Train', 'Bicycle', 'Submarine', 'Scooter'], l11: false, level: 'Grade 4 (L10)', exp: 'Canoe, kayak, raft, and rowboat are all small hand-powered watercraft.' },
      // Dedicated Grade 5 (Level 11) — 15 items
      { w: ['Triangle', 'Pentagon', 'Hexagon'], ans: 'Octagon', d: ['Circle', 'Sphere', 'Cylinder', 'Angle'], l11: true, level: 'Grade 5 (L11)', exp: 'All four are 2D polygons made of straight line segments.' },
      { w: ['Mercury', 'Venus', 'Mars'], ans: 'Saturn', d: ['Moon', 'Comet', 'Asteroid', 'Galaxy'], l11: true, level: 'Grade 5 (L11)', exp: 'Mercury, Venus, Mars, and Saturn are all planets in our solar system.' },
      { w: ['Violin', 'Cello', 'Harp'], ans: 'Guitar', d: ['Trumpet', 'Flute', 'Drum', 'Clarinet'], l11: true, level: 'Grade 5 (L11)', exp: 'Violin, cello, harp, and guitar are all stringed musical instruments.' },
      { w: ['Carrot', 'Radish', 'Beet'], ans: 'Turnip', d: ['Lettuce', 'Apple', 'Celery', 'Tomato'], l11: true, level: 'Grade 5 (L11)', exp: 'Carrot, radish, beet, and turnip are all root vegetables that grow underground.' },
      { w: ['Blizzard', 'Hurricane', 'Tornado'], ans: 'Cyclone', d: ['Rainbow', 'Sunshine', 'Breeze', 'Dew'], l11: true, level: 'Grade 5 (L11)', exp: 'Blizzard, hurricane, tornado, and cyclone are all severe weather storms.' },
      { w: ['Cinnamon', 'Pepper', 'Ginger'], ans: 'Nutmeg', d: ['Sugar', 'Butter', 'Flour', 'Honey'], l11: true, level: 'Grade 5 (L11)', exp: 'Cinnamon, pepper, ginger, and nutmeg are all spices.' },
      { w: ['Compass', 'Ruler', 'Protractor'], ans: 'Yardstick', d: ['Eraser', 'Chalk', 'Stapler', 'Folder'], l11: true, level: 'Grade 5 (L11)', exp: 'Compass, ruler, protractor, and yardstick are all measuring or geometry tools.' },
      { w: ['Tundra', 'Desert', 'Rainforest'], ans: 'Grassland', d: ['Climate', 'Cactus', 'Equator', 'Altitude'], l11: true, level: 'Grade 5 (L11)', exp: 'Tundra, desert, rainforest, and grassland are all major land biomes.' },
      { w: ['Fraction', 'Decimal', 'Percentage'], ans: 'Ratio', d: ['Calculator', 'Ruler', 'Graph', 'Homework'], l11: true, level: 'Grade 5 (L11)', exp: 'Fraction, decimal, percentage, and ratio are all mathematical ways to compare quantities or parts of a whole.' },
      { w: ['Metaphor', 'Simile', 'Alliteration'], ans: 'Hyperbole', d: ['Paragraph', 'Dictionary', 'Chapter', 'Author'], l11: true, level: 'Grade 5 (L11)', exp: 'Metaphor, simile, alliteration, and hyperbole are all figures of speech (literary devices).' },
      { w: ['Oxygen', 'Nitrogen', 'Helium'], ans: 'Hydrogen', d: ['Gravity', 'Magnet', 'Fossil', 'Mineral'], l11: true, level: 'Grade 5 (L11)', exp: 'Oxygen, nitrogen, helium, and hydrogen are all chemical elements that exist as gases at room temperature.' },
      { w: ['Chronicle', 'Memoir', 'Autobiography'], ans: 'Diary', d: ['Library', 'Publisher', 'Index', 'Headline'], l11: true, level: 'Grade 5 (L11)', exp: 'Chronicle, memoir, autobiography, and diary are all written records of real-life events or personal history.' },
      { w: ['Granite', 'Marble', 'Sandstone'], ans: 'Limestone', d: ['Volcano', 'Soil', 'Crystal', 'Fossil'], l11: true, level: 'Grade 5 (L11)', exp: 'Granite, marble, sandstone, and limestone are all types of rock.' },
      { w: ['Acute', 'Obtuse', 'Right'], ans: 'Straight', d: ['Parallel', 'Polygon', 'Radius', 'Perimeter'], l11: true, level: 'Grade 5 (L11)', exp: 'Acute, obtuse, right, and straight are all classifications of angles by their degree measure.' },
      { w: ['Salamander', 'Toad', 'Newt'], ans: 'Frog', d: ['Lizard', 'Turtle', 'Snake', 'Gecko'], l11: true, level: 'Grade 5 (L11)', exp: 'Salamander, toad, newt, and frog are all amphibians (the distractors are reptiles).' }
    ];

    // Separate decks per mode so switching modes never starves the other pool
    const verbalDecks = {
      mixed_analogy: [], mixed_sentence: [], mixed_classify: [],
      l11_analogy: [],   l11_sentence: [],   l11_classify: []
    };

    function drawFromDeck(deckKey, pool, count) {
      const drawn = [];
      for (let i = 0; i < count; i++) {
        if (verbalDecks[deckKey].length === 0) {
          verbalDecks[deckKey] = shuffle(pool);
        }
        drawn.push(verbalDecks[deckKey].pop());
      }
      return drawn;
    }

    // ============================================================
    // QUESTION SET GENERATORS (SUPPORTS 'mixed' AND '5th' LEVEL 11)
    // ============================================================
    function generateVerbalQuestions(gradeLevel) {
      const is5th = gradeLevel === '5th';
      const prefix = is5th ? 'l11' : 'mixed';
      const aPool = is5th ? VERBAL_ANALOGY_POOL.filter(x => x.l11) : VERBAL_ANALOGY_POOL;
      const sPool = is5th ? SENTENCE_COMPLETION_POOL.filter(x => x.l11) : SENTENCE_COMPLETION_POOL;
      const cPool = is5th ? VERBAL_CLASS_POOL.filter(x => x.l11) : VERBAL_CLASS_POOL;

      const out = [];
      let qNum = 1;

      for (const item of drawFromDeck(`${prefix}_analogy`, aPool, 5)) {
        const { choices, answer } = shuffleChoicesWithAnswer([item.ans, ...item.d], 0);
        out.push({
          id: qNum++, battery: 'Verbal', subtest: 'Verbal Analogies', level: item.level,
          instruction: 'Find the word that completes the second pair in the same way the first two words go together.',
          promptHtml: `
            <div class="flex flex-wrap items-center justify-center gap-3 p-4 rounded-xl border border-[var(--border)] bg-[var(--background)] text-base sm:text-lg font-semibold">
              <span class="px-3 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">${item.a} <span class="text-[var(--primary)] mx-1">→</span> ${item.b}</span>
              <span class="text-[var(--muted-foreground)] font-normal">as</span>
              <span class="px-3 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">${item.c} <span class="text-[var(--primary)] mx-1">→</span> <span class="text-[var(--primary)] underline decoration-dashed">?</span></span>
            </div>`,
          choices, answer, explanation: item.exp
        });
      }

      for (const item of drawFromDeck(`${prefix}_sentence`, sPool, 5)) {
        const { choices, answer } = shuffleChoicesWithAnswer([item.ans, ...item.d], 0);
        const formatted = item.s.replace('___', '<span class="inline-block w-24 border-b-2 border-[var(--primary)] mx-1"></span>');
        out.push({
          id: qNum++, battery: 'Verbal', subtest: 'Sentence Completion', level: item.level,
          instruction: 'Choose the word that best completes the sentence.',
          promptHtml: `<p class="text-base sm:text-lg leading-relaxed p-4 rounded-xl border border-[var(--border)] bg-[var(--background)]">${formatted}</p>`,
          choices, answer, explanation: item.exp
        });
      }

      for (const item of drawFromDeck(`${prefix}_classify`, cPool, 5)) {
        const { choices, answer } = shuffleChoicesWithAnswer([item.ans, ...item.d], 0);
        out.push({
          id: qNum++, battery: 'Verbal', subtest: 'Verbal Classification', level: item.level,
          instruction: 'The three words below belong to the same group. Choose the word that also belongs in this group.',
          promptHtml: `
            <div class="flex flex-wrap items-center justify-center gap-3 p-4 rounded-xl border border-[var(--border)] bg-[var(--background)] text-base sm:text-lg font-semibold">
              ${item.w.map(word => `<span class="px-4 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">${word}</span>`).join('')}
            </div>`,
          choices, answer, explanation: item.exp
        });
      }

      return out;
    }

    function analogyPairHtml(p1, p2, p3Left) {
      return `
        <div class="flex flex-wrap items-center justify-center gap-3 p-4 rounded-xl border border-[var(--border)] bg-[var(--background)] font-mono text-lg font-bold">
          <span class="px-3.5 py-2 rounded-lg bg-[var(--card)] border border-[var(--border)]">[ ${p1[0]} <span class="text-[var(--primary)]">→</span> ${p1[1]} ]</span>
          <span class="px-3.5 py-2 rounded-lg bg-[var(--card)] border border-[var(--border)]">[ ${p2[0]} <span class="text-[var(--primary)]">→</span> ${p2[1]} ]</span>
          <span class="px-3.5 py-2 rounded-lg bg-[var(--card)] border-2 border-[var(--primary)]">[ ${p3Left} <span class="text-[var(--primary)]">→</span> ? ]</span>
        </div>`;
    }

    function puzzleBoxHtml(exprHtml) {
      return `<div class="p-4 rounded-xl border border-[var(--border)] bg-[var(--background)] text-center font-mono text-xl sm:text-2xl font-bold">${exprHtml}</div>`;
    }

    const qMarkBadge = `<span class="px-2 py-0.5 rounded bg-[var(--primary)] text-[var(--primary-foreground)]">?</span>`;

    function seriesBoxHtml(nums) {
      return `
        <div class="flex flex-wrap items-center justify-center gap-2 p-4 rounded-xl border border-[var(--border)] bg-[var(--background)] font-mono text-lg font-bold">
          ${nums.map(n => `<span class="min-w-[2.75rem] h-11 px-2 rounded-lg bg-[var(--card)] border border-[var(--border)] flex items-center justify-center">${n}</span>`).join('')}
          <span class="w-11 h-11 rounded-lg border-2 border-dashed border-[var(--primary)] text-[var(--primary)] flex items-center justify-center">?</span>
        </div>`;
    }

    function generateQuantitativeQuestions(gradeLevel) {
      const is5th = gradeLevel === '5th';
      const out = [];
      let qNum = 16;

      // Helper builders
      const mkTwoStepMulAnalogy = (add, level) => {
        const a = pick([2, 3, 4]);
        const b = randInt(2, 6);
        const xs = pickDistinct([4, 5, 6, 7, 8, 9, 11], 3).sort((x, y) => x - y);
        const fn = x => add ? a * x + b : a * x - b;
        const ans = fn(xs[2]);
        const { choices, answer } = buildNumericChoices(ans, [-4, -2, -1, 1, 2, 3, 4]);
        return {
          id: qNum++, battery: 'Quantitative', subtest: 'Number Analogies', level,
          instruction: 'Find the two-step rule linking each pair of numbers, then solve for the missing number.',
          promptHtml: analogyPairHtml([xs[0], fn(xs[0])], [xs[1], fn(xs[1])], xs[2]),
          choices, answer,
          explanation: `Rule: multiply by ${a}, then ${add ? 'add' : 'subtract'} ${b}. (${xs[0]} × ${a}) ${add ? '+' : '−'} ${b} = ${fn(xs[0])} and (${xs[1]} × ${a}) ${add ? '+' : '−'} ${b} = ${fn(xs[1])}, so (${xs[2]} × ${a}) ${add ? '+' : '−'} ${b} = ${ans}.`
        };
      };

      const mkDivThenAddAnalogy = () => {
        const k = pick([3, 4, 5]);
        const c = randInt(2, 6);
        const qs = pickDistinct([3, 4, 5, 6, 7, 8, 9, 11], 3).sort((a, b) => a - b);
        const fn = q => q + c;
        const ans = fn(qs[2]);
        const { choices, answer } = buildNumericChoices(ans, [-3, -2, -1, 1, 2, 3, 4]);
        return {
          id: qNum++, battery: 'Quantitative', subtest: 'Number Analogies', level: 'Grade 5 (L11)',
          instruction: 'Find the two-step rule linking each pair of numbers, then solve for the missing number.',
          promptHtml: analogyPairHtml([qs[0] * k, fn(qs[0])], [qs[1] * k, fn(qs[1])], qs[2] * k),
          choices, answer,
          explanation: `Rule: divide by ${k}, then add ${c}. (${qs[0] * k} ÷ ${k}) + ${c} = ${fn(qs[0])} and (${qs[1] * k} ÷ ${k}) + ${c} = ${fn(qs[1])}, so (${qs[2] * k} ÷ ${k}) + ${c} = ${ans}.`
        };
      };

      const mkAddThenMulAnalogy = () => {
        const c = randInt(2, 5);
        const k = pick([2, 3]);
        const xs = pickDistinct([3, 4, 5, 6, 7, 8, 9], 3).sort((a, b) => a - b);
        const fn = x => (x + c) * k;
        const ans = fn(xs[2]);
        const { choices, answer } = buildNumericChoices(ans, [-k * 2, -k, -1, 1, k, k * 2]);
        return {
          id: qNum++, battery: 'Quantitative', subtest: 'Number Analogies', level: 'Grade 5 (L11)',
          instruction: 'Find the rule linking each pair of numbers, then solve for the missing number.',
          promptHtml: analogyPairHtml([xs[0], fn(xs[0])], [xs[1], fn(xs[1])], xs[2]),
          choices, answer,
          explanation: `Rule: add ${c}, then multiply by ${k}. (${xs[0]} + ${c}) × ${k} = ${fn(xs[0])} and (${xs[1]} + ${c}) × ${k} = ${fn(xs[1])}, so (${xs[2]} + ${c}) × ${k} = ${ans}.`
        };
      };

      const mkSquareAnalogy = (withOffset) => {
        const off = withOffset ? pick([-1, 1, 2]) : 0;
        const xs = pickDistinct([4, 5, 6, 7, 8, 9, 10], 3).sort((a, b) => a - b);
        const fn = x => x * x + off;
        const ans = fn(xs[2]);
        const { choices, answer } = buildNumericChoices(ans, [-xs[2], -4, -2, -1, 1, 2, xs[2]]);
        const offText = off === 0 ? '' : (off > 0 ? `, then add ${off}` : `, then subtract ${Math.abs(off)}`);
        return {
          id: qNum++, battery: 'Quantitative', subtest: 'Number Analogies', level: 'Grade 5 (L11)',
          instruction: 'Find the rule linking each pair of numbers, then solve for the missing number.',
          promptHtml: analogyPairHtml([xs[0], fn(xs[0])], [xs[1], fn(xs[1])], xs[2]),
          choices, answer,
          explanation: `Rule: square the number (multiply it by itself)${offText}. ${xs[0]}²${off ? (off > 0 ? `+${off}` : `${off}`) : ''} = ${fn(xs[0])}, ${xs[1]}²${off ? (off > 0 ? `+${off}` : `${off}`) : ''} = ${fn(xs[1])}, so ${xs[2]}²${off ? (off > 0 ? `+${off}` : `${off}`) : ''} = ${ans}.`
        };
      };

      // --- 16-20: Number Analogies ---
      if (is5th) {
        out.push(mkTwoStepMulAnalogy(true, 'Grade 5 (L11)'));
        out.push(mkTwoStepMulAnalogy(false, 'Grade 5 (L11)'));
        out.push(mkDivThenAddAnalogy());
        out.push(mkAddThenMulAnalogy());
        out.push(mkSquareAnalogy(Math.random() < 0.5));
      } else {
        // Mixed Grades 4-5 progression
        {
          const k = randInt(3, 6);
          const xs = pickDistinct([3, 4, 5, 6, 7, 8, 9, 11], 3).sort((a, b) => a - b);
          const ans = xs[2] * k;
          const { choices, answer } = buildNumericChoices(ans, [-k, -2, -1, 1, 2, k, k * 2]);
          out.push({
            id: qNum++, battery: 'Quantitative', subtest: 'Number Analogies', level: 'Grade 4 (L10)',
            instruction: 'Look at how the first number changes to the second number in the first two pairs. Apply the same rule to find the missing number.',
            promptHtml: analogyPairHtml([xs[0], xs[0] * k], [xs[1], xs[1] * k], xs[2]),
            choices, answer,
            explanation: `Rule: multiply the first number by ${k}. ${xs[0]} × ${k} = ${xs[0] * k} and ${xs[1]} × ${k} = ${xs[1] * k}, so ${xs[2]} × ${k} = ${ans}.`
          });
        }
        {
          const isAdd = Math.random() < 0.5;
          const d = randInt(5, 14);
          const xs = pickDistinct([16, 19, 22, 25, 28, 31, 34, 38], 3).sort((a, b) => a - b);
          const fn = x => isAdd ? x + d : x - d;
          const ans = fn(xs[2]);
          const { choices, answer } = buildNumericChoices(ans, [-3, -2, -1, 1, 2, 3, 4]);
          out.push({
            id: qNum++, battery: 'Quantitative', subtest: 'Number Analogies', level: 'Grade 4 (L10)',
            instruction: 'Find the rule linking each pair of numbers, then solve for the missing number.',
            promptHtml: analogyPairHtml([xs[0], fn(xs[0])], [xs[1], fn(xs[1])], xs[2]),
            choices, answer,
            explanation: `Rule: ${isAdd ? 'add' : 'subtract'} ${d}. ${xs[0]} ${isAdd ? '+' : '−'} ${d} = ${fn(xs[0])} and ${xs[1]} ${isAdd ? '+' : '−'} ${d} = ${fn(xs[1])}, so ${xs[2]} ${isAdd ? '+' : '−'} ${d} = ${ans}.`
          });
        }
        out.push(mkTwoStepMulAnalogy(Math.random() < 0.6, 'Grade 4–5 (L10/11)'));
        {
          const k = pick([3, 4, 5, 6]);
          const qs = pickDistinct([4, 5, 6, 7, 8, 9, 11, 12, 13], 3).sort((a, b) => a - b);
          const ans = qs[2];
          const { choices, answer } = buildNumericChoices(ans, [-3, -2, -1, 1, 2, 3, 4]);
          out.push({
            id: qNum++, battery: 'Quantitative', subtest: 'Number Analogies', level: 'Grade 5 (L11)',
            instruction: 'Find the rule linking each pair of numbers, then solve for the missing number.',
            promptHtml: analogyPairHtml([qs[0] * k, qs[0]], [qs[1] * k, qs[1]], qs[2] * k),
            choices, answer,
            explanation: `Rule: divide the first number by ${k}. ${qs[0] * k} ÷ ${k} = ${qs[0]} and ${qs[1] * k} ÷ ${k} = ${qs[1]}, so ${qs[2] * k} ÷ ${k} = ${ans}.`
          });
        }
        out.push(Math.random() < 0.6 ? mkSquareAnalogy(false) : mkAddThenMulAnalogy());
      }

      // --- 21-25: Number Puzzles ---
      const mkTwoStepLinearPuzzle = (add) => {
        const a = randInt(3, 8), ans = randInt(4, 12), b = randInt(3, 10);
        const target = add ? a * ans + b : a * ans - b;
        const { choices, answer } = buildNumericChoices(ans, [-3, -2, -1, 1, 2, 3]);
        return {
          id: qNum++, battery: 'Quantitative', subtest: 'Number Puzzles', level: 'Grade 5 (L11)',
          instruction: 'Find the number that replaces the question mark (?) so both sides of the equation are equal.',
          promptHtml: puzzleBoxHtml(`(${a} × ${qMarkBadge}) ${add ? '+' : '−'} ${b} = ${target}`),
          choices, answer,
          explanation: `${add ? `Subtract ${b} from` : `Add ${b} to`} both sides: ${a} × ? = ${a * ans}. Divide by ${a}: ${a * ans} ÷ ${a} = ${ans}.`
        };
      };

      const mkDivBalancePuzzle = () => {
        const rightVal = randInt(4, 9);
        const ans = randInt(4, 9);
        const dividend = rightVal * ans;
        const b = randInt(5, 12);
        const a = rightVal + b;
        const { choices, answer } = buildNumericChoices(ans, [-3, -2, -1, 1, 2, 3]);
        return {
          id: qNum++, battery: 'Quantitative', subtest: 'Number Puzzles', level: 'Grade 5 (L11)',
          instruction: 'Find the number that replaces the question mark (?) so both sides of the equation are equal.',
          promptHtml: puzzleBoxHtml(`${dividend} ÷ ${qMarkBadge} = ${a} − ${b}`),
          choices, answer,
          explanation: `Simplify the right side: ${a} − ${b} = ${rightVal}. Now solve ${dividend} ÷ ? = ${rightVal}: since ${dividend} ÷ ${ans} = ${rightVal}, ? = ${ans}.`
        };
      };

      const mkUnknownDividendPuzzle = () => {
        const k = pick([3, 4, 5, 6]);
        const qVal = randInt(5, 11);
        const ans = k * qVal;
        const b = randInt(4, 12);
        const target = qVal + b;
        const { choices, answer } = buildNumericChoices(ans, [-k * 2, -k, -2, 2, k, k * 2]);
        return {
          id: qNum++, battery: 'Quantitative', subtest: 'Number Puzzles', level: 'Grade 5 (L11)',
          instruction: 'Find the number that replaces the question mark (?) so both sides of the equation are equal.',
          promptHtml: puzzleBoxHtml(`(${qMarkBadge} ÷ ${k}) + ${b} = ${target}`),
          choices, answer,
          explanation: `Subtract ${b} from both sides: ? ÷ ${k} = ${qVal}. Multiply both sides by ${k}: ${qVal} × ${k} = ${ans}.`
        };
      };

      const mkTwoSideBalancePuzzle = () => {
        const d = pick([3, 4, 5, 6]);
        const ans = randInt(5, 11);
        const rhs = d * ans;
        const c = randInt(4, 12);
        const total = rhs + c;
        // Find clean a*b = total or pick directly
        const templates = [
          [6, 7, 6, 4, 9],   // 42 - 6 = 36 = 9 * 4
          [8, 6, 8, 5, 8],   // 48 - 8 = 40 = 8 * 5
          [7, 8, 11, 5, 9],  // 56 - 11 = 45 = 9 * 5
          [9, 6, 6, 6, 8],   // 54 - 6 = 48 = 8 * 6
          [8, 7, 8, 6, 8],   // 56 - 8 = 48 = 8 * 6
          [9, 5, 9, 4, 9],   // 45 - 9 = 36 = 9 * 4
          [7, 6, 7, 5, 7],   // 42 - 7 = 35 = 7 * 5
          [8, 8, 10, 6, 9],  // 64 - 10 = 54 = 9 * 6
          [9, 7, 9, 6, 9]    // 63 - 9 = 54 = 9 * 6
        ];
        const [ta, tb, tc, td, tans] = pick(templates);
        const leftVal = ta * tb - tc;
        const { choices, answer } = buildNumericChoices(tans, [-3, -2, -1, 1, 2, 3]);
        return {
          id: qNum++, battery: 'Quantitative', subtest: 'Number Puzzles', level: 'Grade 5 (L11)',
          instruction: 'Find the number that replaces the question mark (?) so both sides of the equation are equal.',
          promptHtml: puzzleBoxHtml(`(${ta} × ${tb}) − ${tc} = ${qMarkBadge} × ${td}`),
          choices, answer,
          explanation: `Compute the left side first: (${ta} × ${tb}) − ${tc} = ${ta * tb} − ${tc} = ${leftVal}. Then divide by ${td}: ${leftVal} ÷ ${td} = ${tans}.`
        };
      };

      if (is5th) {
        out.push(mkTwoStepLinearPuzzle(true));
        out.push(mkTwoStepLinearPuzzle(false));
        out.push(mkDivBalancePuzzle());
        out.push(mkUnknownDividendPuzzle());
        out.push(mkTwoSideBalancePuzzle());
      } else {
        {
          const a = randInt(7, 15), b = randInt(6, 14);
          const total = a + b;
          const c = randInt(4, Math.min(12, total - 3));
          const ans = total - c;
          const { choices, answer } = buildNumericChoices(ans, [-2, -1, 1, 2, 3, -3]);
          out.push({
            id: qNum++, battery: 'Quantitative', subtest: 'Number Puzzles', level: 'Grade 4 (L10)',
            instruction: 'Find the number that replaces the question mark (?) so both sides of the equation are equal.',
            promptHtml: puzzleBoxHtml(`${a} + ${b} = ${qMarkBadge} + ${c}`),
            choices, answer,
            explanation: `First simplify the left side: ${a} + ${b} = ${total}. Then solve ? + ${c} = ${total}: ${total} − ${c} = ${ans}.`
          });
        }
        {
          const pairs = [
            [4, 6, 3, 8], [3, 8, 4, 6], [6, 6, 4, 9], [4, 9, 6, 6],
            [5, 8, 4, 10], [6, 8, 4, 12], [3, 12, 4, 9], [6, 10, 5, 12], [4, 10, 5, 8]
          ];
          const [a, b, c, ans] = pick(pairs);
          const { choices, answer } = buildNumericChoices(ans, [-3, -2, -1, 1, 2, 3, 4]);
          out.push({
            id: qNum++, battery: 'Quantitative', subtest: 'Number Puzzles', level: 'Grade 4 (L10)',
            instruction: 'Find the number that replaces the question mark (?) so both sides of the equation are equal.',
            promptHtml: puzzleBoxHtml(`${a} × ${b} = ${qMarkBadge} × ${c}`),
            choices, answer,
            explanation: `The left side equals ${a} × ${b} = ${a * b}. Since ${ans} × ${c} = ${a * b}, the missing number is ${ans}.`
          });
        }
        {
          const a = randInt(38, 65), b = randInt(12, 24);
          const diff = a - b;
          const c = randInt(10, diff - 4);
          const ans = diff - c;
          const { choices, answer } = buildNumericChoices(ans, [-3, -2, -1, 1, 2, 3]);
          out.push({
            id: qNum++, battery: 'Quantitative', subtest: 'Number Puzzles', level: 'Grade 4–5 (L10/11)',
            instruction: 'Find the number that replaces the question mark (?) so both sides of the equation are equal.',
            promptHtml: puzzleBoxHtml(`${a} − ${b} = ${c} + ${qMarkBadge}`),
            choices, answer,
            explanation: `First compute ${a} − ${b} = ${diff}. Then solve ${c} + ? = ${diff}: ${diff} − ${c} = ${ans}.`
          });
        }
        out.push(mkTwoStepLinearPuzzle(Math.random() < 0.6));
        out.push(mkDivBalancePuzzle());
      }

      // --- 26-30: Number Series ---
      const mkIncreasingDiffSeries = (level) => {
        const diffStart = pick([1, 2, 3]);
        const diffStep = pick([1, 2]);
        let val = randInt(2, 9);
        const seq = [val];
        const diffs = [];
        for (let i = 0; i < 5; i++) {
          const d = diffStart + i * diffStep;
          diffs.push(d);
          val += d;
          seq.push(val);
        }
        const nextDiff = diffStart + 5 * diffStep;
        const ans = val + nextDiff;
        const { choices, answer } = buildNumericChoices(ans, [-3, -2, -1, 1, 2, 3]);
        return {
          id: qNum++, battery: 'Quantitative', subtest: 'Number Series', level,
          instruction: 'Look at the pattern of numbers and decide which number comes next.',
          promptHtml: seriesBoxHtml(seq),
          choices, answer,
          explanation: `The amount added increases by ${diffStep} each time (${diffs.map(d => '+' + d).join(', ')}), so the next step is +${nextDiff}. ${val} + ${nextDiff} = ${ans}.`
        };
      };

      const mkAltDiffSeries = () => {
        const d1 = randInt(3, 6);
        let d2 = randInt(2, 5);
        if (d2 === d1) d2 = d1 + 1;
        const subMode = Math.random() < 0.5;
        let val = subMode ? randInt(48, 65) : randInt(6, 16);
        const seq = [val];
        for (let i = 0; i < 5; i++) {
          const step = i % 2 === 0 ? d1 : d2;
          val = subMode ? val - step : val + step;
          seq.push(val);
        }
        const ans = subMode ? val - d2 : val + d2;
        const { choices, answer } = buildNumericChoices(ans, [-3, -2, -1, 1, 2, 3]);
        const sign = subMode ? '−' : '+';
        return {
          id: qNum++, battery: 'Quantitative', subtest: 'Number Series', level: 'Grade 5 (L11)',
          instruction: 'Look at the pattern of numbers and decide which number comes next.',
          promptHtml: seriesBoxHtml(seq),
          choices, answer,
          explanation: `The pattern alternates ${sign}${d1}, ${sign}${d2}, ${sign}${d1}, ${sign}${d2}, ${sign}${d1}, so the next step is ${sign}${d2}. ${val} ${sign} ${d2} = ${ans}.`
        };
      };

      const mkAltMulSeries = () => {
        const k = randInt(2, 4);
        const isMinus = Math.random() < 0.6;
        let val = randInt(3, 6);
        const seq = [val];
        for (let i = 0; i < 5; i++) {
          val = i % 2 === 0 ? val * 2 : (isMinus ? val - k : val + k);
          seq.push(val);
        }
        const ans = isMinus ? val - k : val + k;
        const { choices, answer } = buildNumericChoices(ans, [-4, -2, -1, 1, 2, 4, val]);
        const op = isMinus ? `−${k}` : `+${k}`;
        return {
          id: qNum++, battery: 'Quantitative', subtest: 'Number Series', level: 'Grade 5 (L11)',
          instruction: 'Look at the pattern of numbers and decide which number comes next.',
          promptHtml: seriesBoxHtml(seq),
          choices, answer,
          explanation: `The pattern alternates ×2 then ${op}. After multiplying by 2 to get ${val}, the next step is ${val} ${isMinus ? '−' : '+'} ${k} = ${ans}.`
        };
      };

      const mkFibOrInterleavedSeries = () => {
        if (Math.random() < 0.5) {
          const a = randInt(1, 4), b = randInt(a + 1, a + 4);
          const seq = [a, b];
          for (let i = 2; i < 6; i++) seq.push(seq[i - 1] + seq[i - 2]);
          const ans = seq[5] + seq[4];
          const { choices, answer } = buildNumericChoices(ans, [-5, -3, -2, 2, 3, 5]);
          return {
            id: qNum++, battery: 'Quantitative', subtest: 'Number Series', level: 'Grade 5 (L11)',
            instruction: 'Look at the pattern of numbers and decide which number comes next.',
            promptHtml: seriesBoxHtml(seq),
            choices, answer,
            explanation: `Each number is the sum of the two numbers right before it (${seq[0]}+${seq[1]}=${seq[2]}, ${seq[1]}+${seq[2]}=${seq[3]}, etc.). So ${seq[4]} + ${seq[5]} = ${ans}.`
          };
        } else {
          // Two interwoven sequences: odd positions +s1, even positions +s2
          const a0 = randInt(3, 9), s1 = randInt(3, 6);
          const b0 = randInt(20, 32), s2 = randInt(2, 5);
          const seq = [a0, b0, a0 + s1, b0 - s2, a0 + 2 * s1, b0 - 2 * s2];
          const ans = a0 + 3 * s1;
          const { choices, answer } = buildNumericChoices(ans, [-4, -2, -1, 1, 2, 4]);
          return {
            id: qNum++, battery: 'Quantitative', subtest: 'Number Series', level: 'Grade 5 (L11)',
            instruction: 'Look carefully at alternating positions in the sequence to find which number comes next.',
            promptHtml: seriesBoxHtml(seq),
            choices, answer,
            explanation: `There are two alternating patterns: the 1st, 3rd, 5th numbers increase by +${s1} (${seq[0]}, ${seq[2]}, ${seq[4]}), while the 2nd, 4th, 6th decrease by −${s2} (${seq[1]}, ${seq[3]}, ${seq[5]}). The 7th number follows the first pattern: ${seq[4]} + ${s1} = ${ans}.`
          };
        }
      };

      const mkSquaresSeries = () => {
        const off = pick([0, 1, 2]);
        const startN = pick([1, 2]);
        const seq = Array.from({ length: 5 }, (_, i) => (startN + i) * (startN + i) + off);
        const nextN = startN + 5;
        const ans = nextN * nextN + off;
        const { choices, answer } = buildNumericChoices(ans, [-5, -3, -2, 2, 3, 5]);
        const expText = off === 0
          ? `These are consecutive perfect squares: ${startN}², ${startN + 1}², ${startN + 2}², ${startN + 3}², ${startN + 4}². Next is ${nextN}² = ${ans}.`
          : `Each number is a perfect square plus ${off} (${startN}²+${off}, ${startN + 1}²+${off}, ...). Next is ${nextN}² + ${off} = ${nextN * nextN} + ${off} = ${ans}.`;
        return {
          id: qNum++, battery: 'Quantitative', subtest: 'Number Series', level: 'Grade 5 (L11)',
          instruction: 'Look at the pattern of numbers and decide which number comes next.',
          promptHtml: seriesBoxHtml(seq),
          choices, answer,
          explanation: expText
        };
      };

      if (is5th) {
        out.push(mkIncreasingDiffSeries('Grade 5 (L11)'));
        out.push(mkAltDiffSeries());
        out.push(mkAltMulSeries());
        out.push(mkFibOrInterleavedSeries());
        out.push(mkSquaresSeries());
      } else {
        {
          const inc = Math.random() < 0.65;
          const step = randInt(4, 9);
          const start = inc ? randInt(3, 15) : randInt(60, 85);
          const seq = Array.from({ length: 5 }, (_, i) => inc ? start + i * step : start - i * step);
          const ans = inc ? seq[4] + step : seq[4] - step;
          const { choices, answer } = buildNumericChoices(ans, [-3, -2, -1, 1, 2, 3]);
          out.push({
            id: qNum++, battery: 'Quantitative', subtest: 'Number Series', level: 'Grade 4 (L10)',
            instruction: 'Look at the pattern of numbers and decide which number comes next.',
            promptHtml: seriesBoxHtml(seq),
            choices, answer,
            explanation: `Each number ${inc ? 'increases' : 'decreases'} by ${step}. ${seq[4]} ${inc ? '+' : '−'} ${step} = ${ans}.`
          });
        }
        {
          const grow = Math.random() < 0.65;
          if (grow) {
            const start = randInt(2, 5);
            const seq = [start, start * 2, start * 4, start * 8, start * 16];
            const ans = start * 32;
            const { choices, answer } = buildNumericChoices(ans, [-16, -8, -4, 4, 8, 16]);
            out.push({
              id: qNum++, battery: 'Quantitative', subtest: 'Number Series', level: 'Grade 4 (L10)',
              instruction: 'Look at the pattern of numbers and decide which number comes next.',
              promptHtml: seriesBoxHtml(seq),
              choices, answer,
              explanation: `Each number doubles (×2) to get the next number. ${seq[4]} × 2 = ${ans}.`
            });
          } else {
            const end = randInt(3, 7);
            const seq = [end * 32, end * 16, end * 8, end * 4, end * 2];
            const ans = end;
            const { choices, answer } = buildNumericChoices(ans, [-2, -1, 1, 2, 3, 4]);
            out.push({
              id: qNum++, battery: 'Quantitative', subtest: 'Number Series', level: 'Grade 4 (L10)',
              instruction: 'Look at the pattern of numbers and decide which number comes next.',
              promptHtml: seriesBoxHtml(seq),
              choices, answer,
              explanation: `Each number is divided by 2 (cut in half) to get the next number. ${seq[4]} ÷ 2 = ${ans}.`
            });
          }
        }
        out.push(mkIncreasingDiffSeries('Grade 4–5 (L10/11)'));
        out.push(mkAltDiffSeries());
        out.push(mkAltMulSeries());
      }

      return out;
    }

    function generateNonverbalQuestions(gradeLevel) {
      const is5th = gradeLevel === '5th';
      const out = [];
      let qNum = 31;
      const ALL_SHAPES = ['circle', 'square', 'triangle', 'diamond', 'pentagon', 'hexagon'];

      // ---- Figure Matrix Helpers ----
      const mkNestedSwapMatrix = (level) => {
        const [o1, i1, o2, i2, extra] = pickDistinct(['circle', 'square', 'triangle', 'diamond', 'hexagon'], 5);
        const rawChoices = [
          nestedShapesSvg(i2, o2),
          nestedShapesSvg(o2, i2),
          nestedShapesSvg(i2, i1),
          nestedShapesSvg(o1, o2),
          nestedShapesSvg(i2, extra)
        ];
        const { choices, answer } = shuffleChoicesWithAnswer(rawChoices, 0);
        return {
          id: qNum++, battery: 'Nonverbal', subtest: 'Figure Matrices', level,
          instruction: 'Look at how the top-left figure changes into the top-right figure. Apply the same change to the bottom row.',
          promptHtml: matrixGridHtml([
            nestedShapesSvg(o1, i1),
            nestedShapesSvg(i1, o1),
            nestedShapesSvg(o2, i2),
            '?'
          ], 2),
          isVisualChoices: true, choices, answer,
          explanation: `The outer and inner shapes swap places! Swapping the bottom-left outer ${o2} and inner ${i2} puts a ${o2} inside a larger ${i2} (choice ${LETTERS[answer]}).`
        };
      };

      const mkRotateAndFillMatrix = () => {
        const useArrow = Math.random() < 0.55;
        const rot = pick([90, 270]);
        const dirName = rot === 90 ? '90° clockwise' : '90° counterclockwise';
        const startHollow = Math.random() < 0.5;
        const endHollow = !startHollow;
        const [a1, a2] = pickDistinct([0, 90, 180, 270], 2);
        const r1 = (a1 + rot) % 360;
        const r2 = (a2 + rot) % 360;
        const drawFn = useArrow ? arrowSvg : flagSvg;
        const rawChoices = [
          drawFn(r2, false, 84, endHollow),
          drawFn(r2, false, 84, startHollow),
          drawFn((r2 + 90) % 360, false, 84, endHollow),
          drawFn((r2 + 180) % 360, false, 84, endHollow),
          drawFn((r2 + 270) % 360, false, 84, endHollow)
        ];
        const { choices, answer } = shuffleChoicesWithAnswer(rawChoices, 0);
        return {
          id: qNum++, battery: 'Nonverbal', subtest: 'Figure Matrices', level: 'Grade 5 (L11)',
          instruction: 'Two things change from left to right in the top row. Apply BOTH changes to the bottom row.',
          promptHtml: matrixGridHtml([
            drawFn(a1, false, 84, startHollow),
            drawFn(r1, false, 84, endHollow),
            drawFn(a2, false, 84, startHollow),
            '?'
          ], 2),
          isVisualChoices: true, choices, answer,
          explanation: `Two rules happen together: the figure rotates ${dirName} AND changes from ${startHollow ? 'hollow to solid' : 'solid to hollow'}. Applying both rules gives choice ${LETTERS[answer]}.`
        };
      };

      const mk3x3Matrix = (doubleLatin) => {
        const shapes = pickDistinct(['circle', 'square', 'triangle', 'diamond', 'hexagon'], 3);
        const fills = shuffle(['solid', 'striped', 'hollow']);
        const fillByCol = Math.random() < 0.5;
        const cells = [];
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            if (r === 2 && c === 2) {
              cells.push('?');
            } else {
              const sh = shapes[(r + c) % 3];
              const fl = doubleLatin ? fills[(r + 2 * c) % 3] : (fillByCol ? fills[c] : fills[r]);
              cells.push(styledShapeSvg(sh, fl, 72, 27));
            }
          }
        }
        const ansShape = shapes[(2 + 2) % 3]; // shapes[1]
        const ansFill = doubleLatin ? fills[(2 + 4) % 3] : fills[2]; // fills[0] if doubleLatin else fills[2]
        const otherFills = fills.filter(f => f !== ansFill);
        const otherShapes = shapes.filter(s => s !== ansShape);
        const rawChoices = [
          styledShapeSvg(ansShape, ansFill),
          styledShapeSvg(ansShape, otherFills[0]),
          styledShapeSvg(ansShape, otherFills[1]),
          styledShapeSvg(otherShapes[0], ansFill),
          styledShapeSvg(otherShapes[1], ansFill)
        ];
        const { choices, answer } = shuffleChoicesWithAnswer(rawChoices, 0);
        const ruleDesc = doubleLatin
          ? `Every row AND every column contains all 3 shapes (${shapes.join(', ')}) AND all 3 fill styles (solid, striped, hollow) exactly once. The missing cell needs the ${ansFill} ${ansShape} (choice ${LETTERS[answer]}).`
          : `Every row and column has one ${shapes[0]}, one ${shapes[1]}, and one ${shapes[2]}—so the missing shape is a ${ansShape}. Each ${fillByCol ? 'column' : 'row'} shares the same fill style, so it must be ${ansFill} (choice ${LETTERS[answer]}).`;
        return {
          id: qNum++, battery: 'Nonverbal', subtest: 'Figure Matrices', level: 'Grade 5 (L11)',
          instruction: 'Study the pattern across all rows and columns of the 3×3 grid. Which figure belongs in the empty square?',
          promptHtml: matrixGridHtml(cells, 3),
          isVisualChoices: true, choices, answer,
          explanation: ruleDesc
        };
      };

      const mkQuadrantFlipMatrix = () => {
        const isHoriz = Math.random() < 0.5;
        const flipH = q => ({ TL: 'TR', TR: 'TL', BL: 'BR', BR: 'BL' }[q]);
        const flipV = q => ({ TL: 'BL', BL: 'TL', TR: 'BR', BR: 'TR' }[q]);
        const flip = isHoriz ? flipH : flipV;
        const topPair = isHoriz
          ? pick([['TL', 'BL'], ['BL', 'TL'], ['TR', 'BR'], ['BR', 'TR']])
          : pick([['TL', 'TR'], ['TR', 'TL'], ['BL', 'BR'], ['BR', 'BL']]);
        const botPair = pick([['BL', 'TR'], ['TR', 'BL'], ['TL', 'BR'], ['BR', 'TL']]);
        const topR = [flip(topPair[0]), flip(topPair[1])];
        const ansPair = [flip(botPair[0]), flip(botPair[1])];

        const allPairs = [];
        for (const a of ['TL', 'TR', 'BL', 'BR']) {
          for (const b of ['TL', 'TR', 'BL', 'BR']) {
            if (a !== b && !(a === ansPair[0] && b === ansPair[1])) allPairs.push([a, b]);
          }
        }
        const oppFlip = isHoriz ? flipV : flipH;
        const strongD = [botPair, [oppFlip(botPair[0]), oppFlip(botPair[1])], [ansPair[1], ansPair[0]], ...shuffle(allPairs)];
        const chosenD = [];
        const usedKeys = new Set([`${ansPair[0]}-${ansPair[1]}`]);
        for (const p of strongD) {
          const k = `${p[0]}-${p[1]}`;
          if (!usedKeys.has(k)) { usedKeys.add(k); chosenD.push(p); }
          if (chosenD.length === 4) break;
        }
        const rawChoices = [ansPair, ...chosenD].map(([s, d]) => quadrantSvg(s, d));
        const { choices, answer } = shuffleChoicesWithAnswer(rawChoices, 0);
        return {
          id: qNum++, battery: 'Nonverbal', subtest: 'Figure Matrices', level: 'Grade 5 (L11)',
          instruction: 'Look at how the top-left square reflects into the top-right square. Apply the exact same mirror flip to the bottom row.',
          promptHtml: matrixGridHtml([
            quadrantSvg(topPair[0], topPair[1]),
            quadrantSvg(topR[0], topR[1]),
            quadrantSvg(botPair[0], botPair[1]),
            '?'
          ], 2),
          isVisualChoices: true, choices, answer,
          explanation: `The square flips ${isHoriz ? 'horizontally (left ↔ right across the vertical center line)' : 'vertically (top ↔ bottom across the horizontal center line)'}. Applying that same flip to the bottom-left square gives choice ${LETTERS[answer]}.`
        };
      };

      // ========== 31-35: FIGURE MATRICES ==========
      if (is5th) {
        out.push(mkNestedSwapMatrix('Grade 5 (L11)'));
        out.push(mkRotateAndFillMatrix());
        out.push(mk3x3Matrix(false));
        out.push(mk3x3Matrix(true));
        out.push(mkQuadrantFlipMatrix());
      } else {
        // Mixed Grades 4-5
        {
          const rules = [
            { from: 'solid', to: 'hollow', desc: 'changes from solid to hollow (outlined)' },
            { from: 'hollow', to: 'solid', desc: 'changes from hollow (outlined) to solid' },
            { from: 'solid', to: 'striped', desc: 'changes from solid to striped' },
            { from: 'striped', to: 'hollow', desc: 'changes from striped to hollow (outlined)' },
            { from: 'solid', to: 'small-solid', desc: 'shrinks to a smaller version of the same solid shape' }
          ];
          const rule = pick(rules);
          const [s1, s2, s3] = pickDistinct(ALL_SHAPES, 3);
          const otherMode = rule.to === 'solid' ? 'striped' : 'solid';
          const rawChoices = [
            styledShapeSvg(s2, rule.to),
            styledShapeSvg(s2, rule.from),
            styledShapeSvg(s1, rule.to),
            styledShapeSvg(s3, rule.to),
            styledShapeSvg(s2, otherMode === rule.from ? 'small-hollow' : otherMode)
          ];
          const { choices, answer } = shuffleChoicesWithAnswer(rawChoices, 0);
          out.push({
            id: qNum++, battery: 'Nonverbal', subtest: 'Figure Matrices', level: 'Grade 4 (L10)',
            instruction: 'Look at how the top-left figure changes into the top-right figure. Choose the figure that completes the bottom row in the same way.',
            promptHtml: matrixGridHtml([
              styledShapeSvg(s1, rule.from),
              styledShapeSvg(s1, rule.to),
              styledShapeSvg(s2, rule.from),
              '?'
            ], 2),
            isVisualChoices: true, choices, answer,
            explanation: `Going left to right keeps the same shape, but ${rule.desc}. Applying that rule to the bottom-left ${s2} gives choice ${LETTERS[answer]}.`
          });
        }
        {
          const useArrow = Math.random() < 0.55;
          const rot = pick([90, 270]);
          const dirName = rot === 90 ? '90° clockwise (a quarter turn right)' : '90° counterclockwise (a quarter turn left)';
          const [a1, a2] = pickDistinct([0, 90, 180, 270], 2);
          const r1 = (a1 + rot) % 360;
          const r2 = (a2 + rot) % 360;
          const drawFn = useArrow ? arrowSvg : flagSvg;
          const rawChoices = [
            drawFn(r2), drawFn((r2 + 90) % 360), drawFn((r2 + 180) % 360), drawFn((r2 + 270) % 360), drawFn(r2, true)
          ];
          const { choices, answer } = shuffleChoicesWithAnswer(rawChoices, 0);
          out.push({
            id: qNum++, battery: 'Nonverbal', subtest: 'Figure Matrices', level: 'Grade 4 (L10)',
            instruction: 'Look at how the top-left figure rotates into the top-right figure. Apply the exact same rotation to the bottom row.',
            promptHtml: matrixGridHtml([drawFn(a1), drawFn(r1), drawFn(a2), '?'], 2),
            isVisualChoices: true, choices, answer,
            explanation: `Each figure rotates ${dirName} from left to right. Rotating the bottom-left figure by the same quarter turn produces choice ${LETTERS[answer]}.`
          });
        }
        out.push(mkNestedSwapMatrix('Grade 4–5 (L10/11)'));
        out.push(mk3x3Matrix(false));
        out.push(mkQuadrantFlipMatrix());
      }

      // ---- Paper Folding Helpers ----
      const mkDiagFold = (twoHoles, level) => {
        const diagType = pick(['D1-BL', 'D2-TL']);
        let step1Svg, step2Svg, axis, holes;
        if (diagType === 'D1-BL') {
          axis = 'D1';
          holes = twoHoles ? pick([[[20, 78], [38, 62]], [[18, 56], [36, 84]]]) : [pick([[24, 76], [20, 62], [38, 80]])];
          step1Svg = `<rect x="12" y="12" width="76" height="76" rx="2" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.5"/><line x1="12" y1="12" x2="88" y2="88" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${foldArrow('M 74 26 Q 58 58 34 66')}`;
          step2Svg = `${foldGhostSquare}<polygon points="12,12 88,88 12,88" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><line x1="12" y1="12" x2="88" y2="88" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${punchDots(holes)}`;
        } else {
          axis = 'D2';
          holes = twoHoles ? pick([[[20, 22], [38, 38]], [[18, 44], [36, 16]]]) : [pick([[24, 24], [20, 38], [38, 20]])];
          step1Svg = `<rect x="12" y="12" width="76" height="76" rx="2" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.5"/><line x1="88" y1="12" x2="12" y2="88" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${foldArrow('M 74 74 Q 42 58 34 34')}`;
          step2Svg = `${foldGhostSquare}<polygon points="12,12 88,12 12,88" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><line x1="88" y1="12" x2="12" y2="88" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${punchDots(holes)}`;
        }
        const correct = unfoldHoles(holes, [axis]);
        const distractors = [
          unfoldHoles(holes, ['V']),
          unfoldHoles(holes, ['H']),
          unfoldHoles(holes, [axis === 'D1' ? 'D2' : 'D1']),
          unfoldHoles(holes, ['V', 'H']),
          holes
        ];
        const { choices, answer } = buildFoldChoices(correct, distractors);
        return {
          id: qNum++, battery: 'Nonverbal', subtest: 'Paper Folding', level,
          instruction: `The square paper is folded diagonally and ${twoHoles ? 'two holes are' : 'one hole is'} punched. Choose what the paper looks like when unfolded.`,
          promptHtml: foldSequenceHtml([{ label: '1. Fold diagonally', svg: step1Svg }, { label: twoHoles ? '2. Punch 2 holes' : '2. Punch hole', svg: step2Svg }]),
          isVisualChoices: true, choices, answer,
          explanation: `Unfolding across the diagonal crease mirrors ${twoHoles ? 'each punched hole' : 'the punched hole'} straight across the diagonal line to the opposite half of the square (choice ${LETTERS[answer]}).`
        };
      };

      const mkDoubleFoldVH = (holeList, descLabel) => {
        const correct = unfoldHoles(holeList, ['V', 'H']);
        const step1Svg = `<rect x="12" y="12" width="76" height="76" rx="2" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.5"/><line x1="50" y1="8" x2="50" y2="92" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${foldArrow('M 24 50 Q 50 30 74 48')}`;
        const step2Svg = `${foldGhostSquare}<rect x="50" y="12" width="38" height="76" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.5"/><line x1="46" y1="50" x2="92" y2="50" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${foldArrow('M 69 24 Q 84 50 70 72')}`;
        const step3Svg = `${foldGhostSquare}<rect x="50" y="50" width="38" height="38" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.6"/>${punchDots(holeList)}`;
        const h0 = holeList[0];
        const distractors = [
          holeList.length === 2
            ? [[35, 35], [65, 35], [35, 65], [65, 65]]
            : (h0[0] < 75 ? [[15, 15], [85, 15], [15, 85], [85, 85]] : [[35, 35], [65, 35], [35, 65], [65, 65]]),
          unfoldHoles(holeList, ['H']),
          unfoldHoles(holeList, ['V']),
          unfoldHoles(holeList.map(([x, y]) => [y, x]), ['V', 'H']),
          [[50, 15], [85, 50], [50, 85], [15, 50]]
        ];
        const { choices, answer } = buildFoldChoices(correct, distractors);
        return {
          id: qNum++, battery: 'Nonverbal', subtest: 'Paper Folding', level: 'Grade 5 (L11)',
          instruction: `The paper is folded twice (right, then down) and ${holeList.length === 2 ? 'two holes are' : 'one hole is'} punched. What does it look like when completely unfolded?`,
          promptHtml: foldSequenceHtml([
            { label: '1. Fold right', svg: step1Svg },
            { label: '2. Fold down', svg: step2Svg },
            { label: holeList.length === 2 ? '3. Punch 2 holes' : '3. Punch hole', svg: step3Svg }
          ]),
          isVisualChoices: true, choices, answer,
          explanation: `Folding twice makes 4 layers, so ${holeList.length === 2 ? '2 punches create 8 symmetric holes' : '1 punch creates 4 symmetric holes'} mirroring across both the horizontal and vertical center creases (${descLabel}, choice ${LETTERS[answer]}).`
        };
      };

      const mkDoubleFoldHV = (holeList, descLabel) => {
        const correct = unfoldHoles(holeList, ['H', 'V']);
        const step1Svg = `<rect x="12" y="12" width="76" height="76" rx="2" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.5"/><line x1="8" y1="50" x2="92" y2="50" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${foldArrow('M 50 76 Q 72 50 52 26')}`;
        const step2Svg = `${foldGhostSquare}<rect x="12" y="12" width="76" height="38" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.5"/><line x1="50" y1="8" x2="50" y2="54" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${foldArrow('M 76 31 Q 50 16 28 30')}`;
        const step3Svg = `${foldGhostSquare}<rect x="12" y="12" width="38" height="38" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.6"/>${punchDots(holeList)}`;
        const swapped = unfoldHoles(holeList.map(([x, y]) => [y, x]), ['H', 'V']);
        const h0 = holeList[0];
        const distractors = [
          swapped,
          [[15, 15], [85, 15], [15, 85], [85, 85]],
          [[35, 35], [65, 35], [35, 65], [65, 65]],
          [[h0[0], h0[1]], [100 - h0[0], h0[1]], [h0[0], h0[1] + 50], [100 - h0[0], h0[1] + 50]],
          unfoldHoles(holeList, ['V'])
        ];
        const { choices, answer } = buildFoldChoices(correct, distractors);
        return {
          id: qNum++, battery: 'Nonverbal', subtest: 'Paper Folding', level: 'Grade 5 (L11)',
          instruction: `The paper is folded upward, then folded to the left, and ${holeList.length === 2 ? 'two holes are' : 'one hole is'} punched. Choose what the unfolded paper looks like.`,
          promptHtml: foldSequenceHtml([
            { label: '1. Fold up', svg: step1Svg },
            { label: '2. Fold left', svg: step2Svg },
            { label: holeList.length === 2 ? '3. Punch 2 holes' : '3. Punch hole', svg: step3Svg }
          ]),
          isVisualChoices: true, choices, answer,
          explanation: `Unfolding right mirrors across the vertical center line, and unfolding down mirrors across the horizontal center line—${descLabel} (choice ${LETTERS[answer]}).`
        };
      };

      // ========== 36-40: PAPER FOLDING ==========
      if (is5th) {
        out.push(mkDiagFold(true, 'Grade 5 (L11)'));
        const innerMode = Math.random() < 0.5;
        out.push(mkDoubleFoldVH(innerMode ? [[65, 65]] : [[85, 85]], innerMode ? 'clustered near the center' : 'at the 4 outer corners'));
        const edgeA = Math.random() < 0.5;
        out.push(mkDoubleFoldHV(edgeA ? [[15, 38]] : [[38, 15]], edgeA ? 'forming vertical pairs near the left and right edges' : 'forming horizontal pairs near the top and bottom edges'));
        out.push(mkDoubleFoldVH([[64, 64], [85, 85]], '4 inner holes around the center plus 4 holes at the outer corners'));
        out.push(mkDoubleFoldHV(edgeA ? [[38, 15]] : [[15, 38]], edgeA ? 'forming horizontal pairs along the top and bottom edges' : 'forming vertical pairs along the left and right edges'));
      } else {
        // Mixed Grades 4-5
        {
          const variant = pick(['V-right', 'V-left', 'H-down', 'H-up']);
          let step1Svg, step2Svg, label1, axis, hole;
          if (variant === 'V-right') {
            axis = 'V'; label1 = '1. Fold right';
            hole = pick([[75, 28], [75, 72], [65, 30], [82, 50]]);
            step1Svg = `<rect x="12" y="12" width="76" height="76" rx="2" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.5"/><line x1="50" y1="8" x2="50" y2="92" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${foldArrow('M 24 50 Q 50 28 74 48')}`;
            step2Svg = `${foldGhostSquare}<rect x="50" y="12" width="38" height="76" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.6"/><line x1="50" y1="12" x2="50" y2="88" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${punchDots([hole])}`;
          } else if (variant === 'V-left') {
            axis = 'V'; label1 = '1. Fold left';
            hole = pick([[25, 28], [25, 72], [35, 30], [18, 50]]);
            step1Svg = `<rect x="12" y="12" width="76" height="76" rx="2" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.5"/><line x1="50" y1="8" x2="50" y2="92" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${foldArrow('M 76 50 Q 50 28 26 48')}`;
            step2Svg = `${foldGhostSquare}<rect x="12" y="12" width="38" height="76" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.6"/><line x1="50" y1="12" x2="50" y2="88" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${punchDots([hole])}`;
          } else if (variant === 'H-down') {
            axis = 'H'; label1 = '1. Fold down';
            hole = pick([[28, 75], [72, 75], [30, 65], [50, 82]]);
            step1Svg = `<rect x="12" y="12" width="76" height="76" rx="2" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.5"/><line x1="8" y1="50" x2="92" y2="50" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${foldArrow('M 50 24 Q 72 50 52 74')}`;
            step2Svg = `${foldGhostSquare}<rect x="12" y="50" width="76" height="38" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.6"/><line x1="12" y1="50" x2="88" y2="50" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${punchDots([hole])}`;
          } else {
            axis = 'H'; label1 = '1. Fold up';
            hole = pick([[28, 25], [72, 25], [30, 35], [50, 18]]);
            step1Svg = `<rect x="12" y="12" width="76" height="76" rx="2" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.5"/><line x1="8" y1="50" x2="92" y2="50" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${foldArrow('M 50 76 Q 72 50 52 26')}`;
            step2Svg = `${foldGhostSquare}<rect x="12" y="12" width="76" height="38" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.6"/><line x1="12" y1="50" x2="88" y2="50" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${punchDots([hole])}`;
          }
          const correct = unfoldHoles([hole], [axis]);
          const otherAx = axis === 'V' ? 'H' : 'V';
          const distractors = [
            unfoldHoles([hole], [otherAx]),
            [hole, [100 - hole[0], 100 - hole[1]]],
            [hole],
            unfoldHoles([hole], ['V', 'H']),
            [[50, hole[1]]]
          ];
          const { choices, answer } = buildFoldChoices(correct, distractors);
          out.push({
            id: qNum++, battery: 'Nonverbal', subtest: 'Paper Folding', level: 'Grade 4 (L10)',
            instruction: 'A square piece of paper is folded once along the dashed line and one hole is punched. Choose what it looks like when completely unfolded.',
            promptHtml: foldSequenceHtml([{ label: label1, svg: step1Svg }, { label: '2. Punch hole', svg: step2Svg }]),
            isVisualChoices: true, choices, answer,
            explanation: `Unfolding across the ${axis === 'V' ? 'vertical' : 'horizontal'} center crease mirrors the punched hole symmetrically onto the opposite half, creating 2 matching holes (choice ${LETTERS[answer]}).`
          });
        }
        {
          const isH = Math.random() < 0.5;
          let step1Svg, step2Svg, label1, axis, holes, distractors;
          if (isH) {
            axis = 'H'; label1 = '1. Fold down';
            holes = pick([[[25, 68], [75, 85]], [[25, 85], [75, 68]], [[22, 65], [72, 84]]]);
            step1Svg = `<rect x="12" y="12" width="76" height="76" rx="2" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.5"/><line x1="8" y1="50" x2="92" y2="50" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${foldArrow('M 50 24 Q 72 50 52 74')}`;
            step2Svg = `${foldGhostSquare}<rect x="12" y="50" width="76" height="38" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.6"/><line x1="12" y1="50" x2="88" y2="50" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${punchDots(holes)}`;
            distractors = [
              [holes[0], holes[1], [holes[0][0], holes[0][1] - 50], [holes[1][0], holes[1][1] - 50]],
              [holes[0], holes[1], [holes[0][0], 100 - holes[1][1]], [holes[1][0], 100 - holes[0][1]]],
              [[holes[0][0], 30], [holes[0][0], 70], [holes[1][0], 30], [holes[1][0], 70]],
              [holes[0], holes[1], [holes[0][0], 85], [holes[1][0], 68]]
            ];
          } else {
            axis = 'V'; label1 = '1. Fold right';
            holes = pick([[[68, 25], [85, 75]], [[85, 25], [68, 75]], [[65, 22], [84, 72]]]);
            step1Svg = `<rect x="12" y="12" width="76" height="76" rx="2" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.5"/><line x1="50" y1="8" x2="50" y2="92" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${foldArrow('M 24 50 Q 50 28 74 48')}`;
            step2Svg = `${foldGhostSquare}<rect x="50" y="12" width="38" height="76" fill="${CARD_BG}" stroke="${INK}" stroke-width="2.6"/><line x1="50" y1="12" x2="50" y2="88" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 3"/>${punchDots(holes)}`;
            distractors = [
              [holes[0], holes[1], [holes[0][0] - 50, holes[0][1]], [holes[1][0] - 50, holes[1][1]]],
              [holes[0], holes[1], [100 - holes[1][0], holes[0][1]], [100 - holes[0][0], holes[1][1]]],
              [[30, holes[0][1]], [70, holes[0][1]], [30, holes[1][1]], [70, holes[1][1]]],
              [holes[0], holes[1]]
            ];
          }
          const correct = unfoldHoles(holes, [axis]);
          const { choices, answer } = buildFoldChoices(correct, distractors);
          out.push({
            id: qNum++, battery: 'Nonverbal', subtest: 'Paper Folding', level: 'Grade 4 (L10)',
            instruction: 'The paper is folded in half and two holes are punched. What does it look like when completely unfolded?',
            promptHtml: foldSequenceHtml([{ label: label1, svg: step1Svg }, { label: '2. Punch 2 holes', svg: step2Svg }]),
            isVisualChoices: true, choices, answer,
            explanation: `Unfolding mirrors each hole across the ${isH ? 'horizontal' : 'vertical'} center crease. The hole closer to the crease reflects close to the crease, while the hole near the outer edge reflects near the opposite outer edge (choice ${LETTERS[answer]}).`
          });
        }
        out.push(mkDiagFold(false, 'Grade 4–5 (L10/11)'));
        const innerMode = Math.random() < 0.55;
        out.push(mkDoubleFoldVH(innerMode ? [[65, 65]] : [[85, 85]], innerMode ? 'clustered near the center' : 'at the 4 outer corners'));
        const edgeSide = Math.random() < 0.5;
        out.push(mkDoubleFoldHV(edgeSide ? [[15, 38]] : [[38, 15]], edgeSide ? 'forming vertical pairs near the left and right edges' : 'forming horizontal pairs near the top and bottom edges'));
      }

      // ---- Figure Classification Helpers ----
      const mkFractionClass = (forceQuarter, level) => {
        const useHalf = forceQuarter ? false : Math.random() < 0.6;
        if (useHalf) {
          const halves = shuffle(['circle-left', 'square-diag', 'tri-right', 'hex-top', 'diamond-left', 'rect-bottom']);
          const rawChoices = [
            fractionShadedSvg(halves[3]),
            fractionShadedSvg('square-quarter'),
            fractionShadedSvg('circle-three-quarters'),
            fractionShadedSvg('rect-full'),
            fractionShadedSvg('tri-empty')
          ];
          const { choices, answer } = shuffleChoicesWithAnswer(rawChoices, 0);
          return {
            id: qNum++, battery: 'Nonverbal', subtest: 'Figure Classification', level,
            instruction: 'The three figures below follow the same rule. Choose the figure that belongs in the same group.',
            promptHtml: classificationRowHtml(halves.slice(0, 3).map(k => fractionShadedSvg(k))),
            isVisualChoices: true, choices, answer,
            explanation: `Each given figure is split into two equal halves with exactly one half (1/2) shaded. Choice ${LETTERS[answer]} follows the same rule.`
          };
        } else {
          const quarters = shuffle(['square-quarter', 'circle-quarter', 'rect-quarter', 'diamond-quarter']);
          const rawChoices = [
            fractionShadedSvg(quarters[3]),
            fractionShadedSvg('circle-left'),
            fractionShadedSvg('circle-three-quarters'),
            fractionShadedSvg('rect-full'),
            fractionShadedSvg('tri-empty')
          ];
          const { choices, answer } = shuffleChoicesWithAnswer(rawChoices, 0);
          return {
            id: qNum++, battery: 'Nonverbal', subtest: 'Figure Classification', level,
            instruction: 'The three figures below follow the same rule. Choose the figure that belongs in the same group.',
            promptHtml: classificationRowHtml(quarters.slice(0, 3).map(k => fractionShadedSvg(k))),
            isVisualChoices: true, choices, answer,
            explanation: `Each given figure is divided into 4 equal quarters with exactly one quarter (1/4) shaded. Choice ${LETTERS[answer]} is the only choice showing 1/4 shaded.`
          };
        }
      };

      const mkNestedClass = (level) => {
        const sameShapeRule = Math.random() < 0.5;
        const shapes = shuffle(['circle', 'square', 'triangle', 'diamond', 'hexagon']);
        if (sameShapeRule) {
          const rawChoices = [
            nestedShapesSvg(shapes[3], shapes[3]),
            nestedShapesSvg(shapes[0], shapes[1]),
            nestedShapesSvg(shapes[1], shapes[2]),
            nestedShapesSvg(shapes[2], shapes[4]),
            nestedShapesSvg(shapes[4], shapes[0])
          ];
          const { choices, answer } = shuffleChoicesWithAnswer(rawChoices, 0);
          return {
            id: qNum++, battery: 'Nonverbal', subtest: 'Figure Classification', level,
            instruction: 'The three figures below follow the same rule. Choose the figure that belongs in the same group.',
            promptHtml: classificationRowHtml(shapes.slice(0, 3).map(s => nestedShapesSvg(s, s))),
            isVisualChoices: true, choices, answer,
            explanation: `In every figure, the inner shaded shape is the exact same shape as the outer shape. Choice ${LETTERS[answer]} (${shapes[3]} inside ${shapes[3]}) matches this rule.`
          };
        } else {
          const sharedInner = shapes[0];
          const outers = shapes.slice(1);
          const rawChoices = [
            nestedShapesSvg(outers[3], sharedInner),
            nestedShapesSvg(outers[0], outers[1]),
            nestedShapesSvg(outers[1], outers[2]),
            nestedShapesSvg(outers[2], outers[0]),
            nestedShapesSvg(sharedInner, outers[3])
          ];
          const { choices, answer } = shuffleChoicesWithAnswer(rawChoices, 0);
          return {
            id: qNum++, battery: 'Nonverbal', subtest: 'Figure Classification', level,
            instruction: 'The three figures below follow the same rule. Choose the figure that belongs in the same group.',
            promptHtml: classificationRowHtml(outers.slice(0, 3).map(o => nestedShapesSvg(o, sharedInner))),
            isVisualChoices: true, choices, answer,
            explanation: `Even though the outer shapes change, every figure has a small shaded ${sharedInner} inside. Choice ${LETTERS[answer]} is the only choice with a ${sharedInner} inside.`
          };
        }
      };

      const mkDotsEqualSidesClass = () => {
        const matchingPolys = shuffle([
          { name: 'triangle', sides: 3, svg: polyWithDotsSvg('triangle', dotLayout(3, 'triangle')) },
          { name: 'square', sides: 4, svg: polyWithDotsSvg('square', dotLayout(4, 'square')) },
          { name: 'pentagon', sides: 5, svg: polyWithDotsSvg('pentagon', [[50, 32], [33, 46], [67, 46], [39, 66], [61, 66]]) },
          { name: 'hexagon', sides: 6, svg: polyWithDotsSvg('hexagon', dotLayout(6, 'hexagon')) }
        ]);
        const target = matchingPolys[3];
        const rawChoices = [
          target.svg,
          polyWithDotsSvg('hexagon', dotLayout(4, 'hexagon')),
          polyWithDotsSvg('triangle', dotLayout(4, 'triangle')),
          polyWithDotsSvg('square', dotLayout(2, 'square')),
          polyWithDotsSvg('circle', dotLayout(5, 'circle'))
        ];
        const { choices, answer } = shuffleChoicesWithAnswer(rawChoices, 0);
        return {
          id: qNum++, battery: 'Nonverbal', subtest: 'Figure Classification', level: 'Grade 5 (L11)',
          instruction: 'The three figures below follow the same rule. Choose the figure that belongs in the same group.',
          promptHtml: classificationRowHtml(matchingPolys.slice(0, 3).map(p => p.svg)),
          isVisualChoices: true, choices, answer,
          explanation: `In each figure, the number of dots inside equals the number of sides of the polygon! Choice ${LETTERS[answer]} (${target.name} with ${target.sides} sides and ${target.sides} dots) follows the exact same rule.`
        };
      };

      const mkFixedDotCountClass = () => {
        const targetDots = pick([4, 5]);
        const shapes = shuffle(['circle', 'square', 'triangle', 'hexagon', 'diamond']);
        const wrongCounts = [2, 3, 4, 5, 6].filter(n => n !== targetDots);
        const rawChoices = [
          polyWithDotsSvg(shapes[3], dotLayout(targetDots, shapes[3])),
          polyWithDotsSvg(shapes[0], dotLayout(wrongCounts[0], shapes[0])),
          polyWithDotsSvg(shapes[1], dotLayout(wrongCounts[1], shapes[1])),
          polyWithDotsSvg(shapes[2], dotLayout(wrongCounts[2], shapes[2])),
          polyWithDotsSvg(shapes[4], dotLayout(wrongCounts[3], shapes[4]))
        ];
        const { choices, answer } = shuffleChoicesWithAnswer(rawChoices, 0);
        return {
          id: qNum++, battery: 'Nonverbal', subtest: 'Figure Classification', level: 'Grade 5 (L11)',
          instruction: 'The three figures below follow a hidden rule. Choose the figure that belongs in the same group.',
          promptHtml: classificationRowHtml(shapes.slice(0, 3).map(s => polyWithDotsSvg(s, dotLayout(targetDots, s)))),
          isVisualChoices: true, choices, answer,
          explanation: `Ignore the changing outer shapes and count the dots! Every figure contains exactly ${targetDots} dots inside. Choice ${LETTERS[answer]} is the only option with ${targetDots} dots.`
        };
      };

      const mkOverlapClass = () => {
        const overlaps = shuffle(['two-circles', 'two-squares', 'circle-square', 'two-diamonds-overlap', 'two-tris-overlap']);
        const rawChoices = [
          overlapSvg(overlaps[3]),
          overlapSvg('two-tris-both-shaded'),
          overlapSvg('separate-circles'),
          overlapSvg('two-rects-inverse'),
          overlapSvg('two-tris-one-shaded')
        ];
        const { choices, answer } = shuffleChoicesWithAnswer(rawChoices, 0);
        return {
          id: qNum++, battery: 'Nonverbal', subtest: 'Figure Classification', level: 'Grade 5 (L11)',
          instruction: 'The three figures below follow the same rule. Choose the figure that belongs in the same group.',
          promptHtml: classificationRowHtml(overlaps.slice(0, 3).map(k => overlapSvg(k))),
          isVisualChoices: true, choices, answer,
          explanation: `Every figure shows two overlapping shapes with ONLY the shared overlapping area shaded. Choice ${LETTERS[answer]} is the only figure matching that rule.`
        };
      };

      // ========== 41-45: FIGURE CLASSIFICATION ==========
      if (is5th) {
        out.push(mkFractionClass(true, 'Grade 5 (L11)'));
        out.push(mkNestedClass('Grade 5 (L11)'));
        out.push(mkDotsEqualSidesClass());
        out.push(mkFixedDotCountClass());
        out.push(mkOverlapClass());
      } else {
        {
          const useQuads = Math.random() < 0.6;
          if (useQuads) {
            const quads = shuffle([
              customPolySvg('20,20 80,20 80,80 20,80'),
              customPolySvg('12,30 88,30 88,70 12,70'),
              customPolySvg('28,22 72,22 86,78 14,78'),
              customPolySvg('26,24 88,24 74,76 12,76'),
              customPolySvg('50,14 82,46 50,86 18,46')
            ]);
            const rawChoices = [
              quads[3],
              styledShapeSvg('triangle', 'hollow'),
              styledShapeSvg('pentagon', 'hollow'),
              styledShapeSvg('circle', 'hollow'),
              styledShapeSvg('hexagon', 'hollow')
            ];
            const { choices, answer } = shuffleChoicesWithAnswer(rawChoices, 0);
            out.push({
              id: qNum++, battery: 'Nonverbal', subtest: 'Figure Classification', level: 'Grade 4 (L10)',
              instruction: 'The three figures below belong together because they follow a visual rule. Choose the figure that belongs in the same group.',
              promptHtml: classificationRowHtml(quads.slice(0, 3)),
              isVisualChoices: true, choices, answer,
              explanation: `All three given figures are quadrilaterals (polygons with exactly 4 straight sides). Choice ${LETTERS[answer]} is the only option with 4 sides.`
            });
          } else {
            const tris = shuffle([
              customPolySvg('50,14 86,84 14,84'),
              customPolySvg('18,18 18,84 84,84'),
              customPolySvg('14,24 86,24 50,84'),
              customPolySvg('14,72 86,72 68,20'),
              customPolySvg('20,16 84,50 20,84')
            ]);
            const rawChoices = [
              tris[3],
              styledShapeSvg('square', 'hollow'),
              styledShapeSvg('pentagon', 'hollow'),
              styledShapeSvg('circle', 'hollow'),
              styledShapeSvg('diamond', 'hollow')
            ];
            const { choices, answer } = shuffleChoicesWithAnswer(rawChoices, 0);
            out.push({
              id: qNum++, battery: 'Nonverbal', subtest: 'Figure Classification', level: 'Grade 4 (L10)',
              instruction: 'The three figures below belong together because they follow a visual rule. Choose the figure that belongs in the same group.',
              promptHtml: classificationRowHtml(tris.slice(0, 3)),
              isVisualChoices: true, choices, answer,
              explanation: `All three given figures are triangles (polygons with exactly 3 straight sides). Choice ${LETTERS[answer]} is the only triangle.`
            });
          }
        }
        out.push(mkFractionClass(false, 'Grade 4 (L10)'));
        out.push(mkNestedClass('Grade 4–5 (L10/11)'));
        out.push(mkDotsEqualSidesClass());
        out.push(mkOverlapClass());
      }

      return out;
    }

    function generateFullTestSet(gradeLevel) {
      return [
        ...generateVerbalQuestions(gradeLevel),
        ...generateQuantitativeQuestions(gradeLevel),
        ...generateNonverbalQuestions(gradeLevel)
      ];
    }

    // ============================================================
    // STANDALONE THEME & URL PARAMETER INTEGRATION
    // ============================================================
    const params = new URLSearchParams(window.location.search);

    function applyTheme(theme) {
      const normalized = theme === 'dark' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', normalized);
      const btn = document.getElementById('btn-theme');
      if (btn) {
        btn.textContent = normalized === 'dark' ? '☀' : '☾';
        btn.title = normalized === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      }
    }

    function initTheme() {
      const paramTheme = params.get('theme');
      let saved = null;
      try { saved = localStorage.getItem('cogat_theme'); } catch (_) {}
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      applyTheme(paramTheme || saved || (prefersDark ? 'dark' : 'light'));
    }

    function initIntegrationParams() {
      if (params.get('embed') === '1') {
        const appEl = document.getElementById('app');
        if (appEl) {
          appEl.classList.remove('px-4', 'py-5');
          appEl.classList.add('px-2', 'py-2');
        }
      }
      const backUrl = params.get('back');
      const backEl = document.getElementById('back-link');
      if (backUrl && backEl && !/^\s*javascript:/i.test(backUrl)) {
        backEl.href = backUrl;
        backEl.classList.remove('hidden');
      }
    }

    // ============================================================
    // APPLICATION STATE
    // ============================================================
    const paramLevel = params.get('level') === '5th' ? '5th' : 'mixed';
    const validBatteries = ['all', 'Verbal', 'Quantitative', 'Nonverbal'];
    const rawBattery = params.get('battery') || 'all';
    const paramBattery = validBatteries.find(b => b.toLowerCase() === rawBattery.toLowerCase()) || 'all';
    const paramMode = params.get('mode') === 'test' ? 'test' : 'study';

    const state = {
      gradeLevel: paramLevel,
      setNumber: 1,
      batteryFilter: paramBattery,
      mode: paramMode,
      view: 'quiz',         // 'quiz' | 'results' | 'print'
      currentIdx: 0,
      answers: {},
      checked: {},
      flagged: {},
      submitted: false,
      reviewFilter: 'all',
      printWithAnswers: false,
      timerSeconds: paramBattery === 'all' ? 30 * 60 : 10 * 60,
      timerRunning: false,
      timerInterval: null
    };

    let QUESTIONS = generateFullTestSet(state.gradeLevel);

    const getFilteredQuestions = () =>
      state.batteryFilter === 'all'
        ? QUESTIONS
        : QUESTIONS.filter(q => q.battery === state.batteryFilter);

    const defaultSecondsForFilter = () =>
      state.batteryFilter === 'all' ? 30 * 60 : 10 * 60;

    // ============================================================
    // TIMER CONTROLS
    // ============================================================
    function formatTime(sec) {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function stopTimer() {
      if (state.timerInterval) {
        clearInterval(state.timerInterval);
        state.timerInterval = null;
      }
      state.timerRunning = false;
    }

    function startTimer() {
      stopTimer();
      state.timerRunning = true;
      state.timerInterval = setInterval(() => {
        if (state.timerSeconds > 0) {
          state.timerSeconds--;
          updateTimerUi();
        } else {
          stopTimer();
          finishTest();
        }
      }, 1000);
      updateTimerUi();
    }

    function updateTimerUi() {
      const box = document.getElementById('timer-box');
      const disp = document.getElementById('timer-display');
      const tog = document.getElementById('timer-toggle');
      if (state.mode === 'test' && state.view === 'quiz') {
        box.classList.remove('hidden');
        box.classList.add('flex');
      } else {
        box.classList.add('hidden');
        box.classList.remove('flex');
      }
      disp.textContent = formatTime(state.timerSeconds);
      disp.className = `font-semibold ${state.timerSeconds <= 120 ? 'text-[var(--error)]' : 'text-[var(--foreground)]'}`;
      tog.textContent = state.timerRunning ? 'Pause' : 'Resume';
    }

    // ============================================================
    // REFRESH WITH NEW QUESTIONS
    // ============================================================
    function refreshWithNewQuestions(animate = true) {
      stopTimer();
      QUESTIONS = generateFullTestSet(state.gradeLevel);
      state.setNumber++;
      state.answers = {};
      state.checked = {};
      state.flagged = {};
      state.submitted = false;
      state.currentIdx = 0;
      state.reviewFilter = 'all';
      state.timerSeconds = defaultSecondsForFilter();
      if (state.view === 'results') state.view = 'quiz';
      if (state.mode === 'test' && state.view === 'quiz') startTimer();

      if (animate) {
        const icon = document.getElementById('refresh-icon');
        icon.classList.remove('spin-once');
        void icon.offsetWidth;
        icon.classList.add('spin-once');
      }

      render();
    }

    // ============================================================
    // RENDERING
    // ============================================================
    function renderHeaderControls() {
      const is5th = state.gradeLevel === '5th';
      document.getElementById('grade-badge').textContent = is5th ? '5th Grade Only' : 'Grades 4–5';
      document.getElementById('level-badge').textContent = is5th ? 'CogAT Level 11 Challenge' : 'CogAT Levels 10 & 11';
      document.getElementById('set-badge').textContent = `Set #${state.setNumber} • 45 Questions`;

      document.querySelectorAll('.battery-tab').forEach(btn => {
        const active = btn.dataset.battery === state.batteryFilter;
        btn.className = `battery-tab px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
          active
            ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
            : 'bg-[var(--background)] text-[var(--muted-foreground)] border border-[var(--border)] hover:text-[var(--foreground)]'
        }`;
      });

      const mixedBtn = document.getElementById('grade-mixed');
      const fifthBtn = document.getElementById('grade-5th');
      mixedBtn.className = `px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
        !is5th
          ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
          : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
      }`;
      fifthBtn.className = `px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
        is5th
          ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
          : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
      }`;

      const studyBtn = document.getElementById('mode-study');
      const testBtn = document.getElementById('mode-test');
      studyBtn.className = `px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
        state.mode === 'study'
          ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
          : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
      }`;
      testBtn.className = `px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
        state.mode === 'test'
          ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
          : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
      }`;

      const list = getFilteredQuestions();
      const answeredCount = list.filter(q => state.answers[q.id] !== undefined).length;
      const flaggedCount = list.filter(q => state.flagged[q.id]).length;
      const pct = list.length ? Math.round((answeredCount / list.length) * 100) : 0;
      document.getElementById('progress-label').textContent = `${answeredCount} of ${list.length} answered (${pct}%)`;
      document.getElementById('flagged-label').textContent = `${flaggedCount} flagged`;
      document.getElementById('progress-fill').style.width = `${pct}%`;

      document.getElementById('btn-print-view').textContent =
        state.view === 'print' ? 'Back to Interactive Test' : 'Printable View';

      updateTimerUi();
    }

    function renderNavGrid() {
      const list = getFilteredQuestions();
      const nav = document.getElementById('nav-grid');
      nav.innerHTML = list.map((q, idx) => {
        const isCurrent = idx === state.currentIdx;
        const isAnswered = state.answers[q.id] !== undefined;
        const isFlagged = !!state.flagged[q.id];
        const isChecked = state.submitted || (state.mode === 'study' && state.checked[q.id]);
        const isCorrect = isAnswered && state.answers[q.id] === q.answer;

        let cls = 'bg-[var(--background)] text-[var(--muted-foreground)] border border-[var(--border)]';
        if (isChecked && isAnswered) {
          cls = isCorrect
            ? 'bg-[var(--success)] text-white border border-transparent'
            : 'bg-[var(--error)] text-white border border-transparent';
        } else if (isCurrent) {
          cls = 'bg-[var(--primary)] text-[var(--primary-foreground)] border border-[var(--primary)]';
        } else if (isAnswered) {
          cls = 'bg-[var(--accent)] text-[var(--foreground)] border border-[var(--border)] font-semibold';
        }

        const ring = isCurrent ? 'ring-2 ring-[var(--primary)] ring-offset-1 ring-offset-[var(--card)]' : '';
        const flagStyle = isFlagged ? 'outline outline-2 outline-[var(--warning)] -outline-offset-2' : '';

        return `<button data-nav-idx="${idx}" type="button" title="Question ${q.id}: ${q.subtest}"
          class="w-7 h-7 rounded-md text-xs font-mono tabular-nums flex items-center justify-center transition-all hover:opacity-90 ${cls} ${ring} ${flagStyle}">
          ${q.id}
        </button>`;
      }).join('');
    }

    function renderActiveQuestion() {
      const list = getFilteredQuestions();
      if (state.currentIdx >= list.length) state.currentIdx = Math.max(0, list.length - 1);
      const q = list[state.currentIdx];
      const selected = state.answers[q.id];
      const showFeedback = state.submitted || (state.mode === 'study' && !!state.checked[q.id]);
      const isFlagged = !!state.flagged[q.id];

      const batteryColor = {
        Verbal: 'bg-[var(--chart-1)]',
        Quantitative: 'bg-[var(--chart-2)]',
        Nonverbal: 'bg-[var(--chart-3)]'
      }[q.battery] || 'bg-[var(--primary)]';

      const choicesGridCls = q.isVisualChoices
        ? 'grid grid-cols-2 sm:grid-cols-5 gap-2.5'
        : 'grid grid-cols-1 sm:grid-cols-2 gap-2.5';

      const choicesHtml = q.choices.map((ch, idx) => {
        const isSel = selected === idx;
        const isAns = q.answer === idx;

        let borderCls = 'border-[var(--border)] bg-[var(--background)] hover:border-[var(--primary)]';
        let badgeCls = 'border-[var(--border)] text-[var(--muted-foreground)] bg-[var(--card)]';

        if (showFeedback) {
          if (isAns) {
            borderCls = 'border-2 border-[var(--success)] bg-[var(--card)]';
            badgeCls = 'bg-[var(--success)] text-white border-transparent';
          } else if (isSel && !isAns) {
            borderCls = 'border-2 border-[var(--error)] bg-[var(--card)]';
            badgeCls = 'bg-[var(--error)] text-white border-transparent';
          }
        } else if (isSel) {
          borderCls = 'border-2 border-[var(--primary)] bg-[var(--card)]';
          badgeCls = 'bg-[var(--primary)] text-[var(--primary-foreground)] border-transparent';
        }

        if (q.isVisualChoices) {
          return `
            <button type="button" data-choice="${idx}"
              class="choice-btn rounded-xl border p-3 flex flex-col items-center gap-2 text-center ${borderCls}">
              <span class="w-6 h-6 rounded-full border text-xs font-bold flex items-center justify-center ${badgeCls}">${LETTERS[idx]}</span>
              <div class="w-full flex items-center justify-center">${ch}</div>
            </button>`;
        }

        return `
          <button type="button" data-choice="${idx}"
            class="choice-btn rounded-xl border px-3.5 py-3 flex items-center gap-3 text-left ${borderCls}">
            <span class="w-7 h-7 shrink-0 rounded-full border text-xs font-bold flex items-center justify-center ${badgeCls}">${LETTERS[idx]}</span>
            <span class="text-sm sm:text-base font-medium">${ch}</span>
          </button>`;
      }).join('');

      let feedbackHtml = '';
      if (showFeedback) {
        const correct = selected === q.answer;
        const statusColor = correct ? 'border-[var(--success)]' : 'border-[var(--error)]';
        const statusTitle = selected === undefined
          ? `Correct Answer: ${LETTERS[q.answer]}`
          : correct
            ? `Correct! (${LETTERS[q.answer]})`
            : `Not quite — you picked ${LETTERS[selected]}, correct answer is ${LETTERS[q.answer]}`;
        const statusTextCls = correct ? 'text-[var(--success)]' : 'text-[var(--error)]';

        feedbackHtml = `
          <div class="rounded-xl border-l-4 ${statusColor} border border-[var(--border)] bg-[var(--background)] p-4 space-y-1">
            <div class="text-sm font-bold ${statusTextCls}">${statusTitle}</div>
            <p class="text-xs sm:text-sm text-[var(--foreground)] leading-relaxed">${q.explanation}</p>
          </div>`;
      }

      document.getElementById('question-card').innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--background)]">
              <span class="w-2 h-2 rounded-full ${batteryColor}"></span>
              ${q.battery} • ${q.subtest}
            </span>
            <span class="text-xs text-[var(--muted-foreground)]">${q.level}</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-xs font-mono text-[var(--muted-foreground)]">Question ${q.id} (${state.currentIdx + 1}/${list.length})</span>
            <button id="btn-flag" type="button"
              class="px-2.5 py-1 rounded-md border text-xs font-medium transition-colors ${
                isFlagged
                  ? 'border-[var(--warning)] text-[var(--warning)] bg-[var(--background)]'
                  : 'border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
              }">
              ${isFlagged ? '⚑ Flagged' : '⚐ Flag'}
            </button>
          </div>
        </div>

        <div class="space-y-4">
          <p class="text-sm font-medium text-[var(--muted-foreground)]">${q.instruction}</p>
          <div>${q.promptHtml}</div>
        </div>

        <div class="${choicesGridCls}" role="radiogroup" aria-label="Answer choices">
          ${choicesHtml}
        </div>

        ${feedbackHtml}
      `;

      document.getElementById('btn-prev').disabled = state.currentIdx === 0;
      document.getElementById('btn-next').disabled = state.currentIdx === list.length - 1;
      const checkBtn = document.getElementById('btn-check-one');
      if (state.mode === 'study' && !state.submitted) {
        checkBtn.classList.remove('hidden');
        checkBtn.disabled = selected === undefined || !!state.checked[q.id];
        checkBtn.textContent = state.checked[q.id] ? 'Checked' : 'Check Answer';
      } else {
        checkBtn.classList.add('hidden');
      }
      document.getElementById('btn-finish').textContent = state.submitted ? 'View Score Report' : 'Finish & Score Test';
    }

    function renderResults() {
      const list = getFilteredQuestions();
      const total = list.length;
      const correctCount = list.filter(q => state.answers[q.id] === q.answer).length;
      const pct = total ? Math.round((correctCount / total) * 100) : 0;
      const levelLabel = state.gradeLevel === '5th' ? '5th Grade • Level 11' : 'Grades 4–5 • Levels 10 & 11';

      const batteries = ['Verbal', 'Quantitative', 'Nonverbal'].filter(b => list.some(q => q.battery === b));
      const batteryCards = batteries.map(b => {
        const qs = list.filter(q => q.battery === b);
        const ok = qs.filter(q => state.answers[q.id] === q.answer).length;
        const bpct = Math.round((ok / qs.length) * 100);
        return `
          <div class="p-4 rounded-xl border border-[var(--border)] bg-[var(--background)] space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-sm font-bold">${b} Battery</span>
              <span class="text-sm font-mono font-bold">${ok}/${qs.length} (${bpct}%)</span>
            </div>
            <div class="w-full h-2 rounded-full bg-[var(--card)] border border-[var(--border)] overflow-hidden">
              <div class="h-full bg-[var(--primary)]" style="width:${bpct}%"></div>
            </div>
          </div>`;
      }).join('');

      const subtests = [...new Set(list.map(q => q.subtest))];
      const subtestRows = subtests.map(st => {
        const qs = list.filter(q => q.subtest === st);
        const ok = qs.filter(q => state.answers[q.id] === q.answer).length;
        const spct = Math.round((ok / qs.length) * 100);
        const barColor = spct >= 80 ? 'bg-[var(--success)]' : spct >= 60 ? 'bg-[var(--warning)]' : 'bg-[var(--error)]';
        return `
          <div class="flex items-center justify-between gap-3 py-2 border-b border-[var(--border)] last:border-b-0 text-xs sm:text-sm">
            <div class="min-w-0">
              <span class="font-medium">${st}</span>
              <span class="text-xs text-[var(--muted-foreground)] ml-1.5">(${qs[0].battery})</span>
            </div>
            <div class="flex items-center gap-3 shrink-0">
              <div class="w-24 h-2 rounded-full bg-[var(--background)] border border-[var(--border)] overflow-hidden">
                <div class="h-full ${barColor}" style="width:${spct}%"></div>
              </div>
              <span class="font-mono w-16 text-right font-semibold">${ok}/${qs.length}</span>
            </div>
          </div>`;
      }).join('');

      const reviewQs = list.filter(q => {
        if (state.reviewFilter === 'missed') return state.answers[q.id] !== q.answer;
        if (state.reviewFilter === 'flagged') return !!state.flagged[q.id];
        return true;
      });

      const reviewHtml = reviewQs.length === 0
        ? `<p class="text-sm text-[var(--muted-foreground)] py-6 text-center">No questions match this filter.</p>`
        : reviewQs.map(q => {
            const sel = state.answers[q.id];
            const isOk = sel === q.answer;
            const badge = isOk
              ? `<span class="px-2 py-0.5 rounded text-xs font-semibold bg-[var(--success)] text-white">Correct</span>`
              : `<span class="px-2 py-0.5 rounded text-xs font-semibold bg-[var(--error)] text-white">${sel === undefined ? 'Skipped' : 'Missed'}</span>`;

            const answerSummary = q.isVisualChoices
              ? `Your choice: <strong>${sel !== undefined ? LETTERS[sel] : 'None'}</strong> • Correct: <strong>${LETTERS[q.answer]}</strong>`
              : `Your choice: <strong>${sel !== undefined ? `${LETTERS[sel]}) ${q.choices[sel]}` : 'None'}</strong> • Correct: <strong>${LETTERS[q.answer]}) ${q.choices[q.answer]}</strong>`;

            return `
              <div class="p-4 rounded-xl border border-[var(--border)] bg-[var(--background)] space-y-2.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--border)]">Q${q.id}</span>
                    <span class="text-xs font-semibold text-[var(--muted-foreground)]">${q.battery} • ${q.subtest}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    ${badge}
                    <button type="button" data-jump-qid="${q.id}" class="text-xs text-[var(--link)] hover:underline font-medium">Open Question</button>
                  </div>
                </div>
                <div class="text-xs sm:text-sm">${answerSummary}</div>
                <p class="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">${q.explanation}</p>
              </div>`;
          }).join('');

      document.getElementById('results-view').innerHTML = `
        <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 sm:p-6 space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
            <div>
              <h2 class="text-xl font-bold">Practice Test Score Report — ${levelLabel} (Set #${state.setNumber})</h2>
              <p class="text-xs sm:text-sm text-[var(--muted-foreground)] mt-0.5">
                ${pct >= 85 ? 'Outstanding work! Strong reasoning across batteries.' : pct >= 70 ? 'Solid performance! Review the missed subtests below to level up.' : 'Great practice run! Use the explanations below to strengthen tricky patterns.'}
              </p>
            </div>
            <div class="flex items-center gap-2.5 flex-wrap">
              <div class="text-right mr-1">
                <div class="text-3xl font-bold font-mono tabular-nums text-[var(--primary)]">${pct}%</div>
                <div class="text-xs text-[var(--muted-foreground)]">${correctCount} of ${total} correct</div>
              </div>
              <button id="btn-back-to-test" type="button" class="px-3.5 py-2 rounded-lg border border-[var(--border)] hover:border-[var(--primary)] text-xs font-semibold">
                Back to Questions
              </button>
              <button id="btn-results-new-set" type="button" class="px-3.5 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 text-xs font-semibold">
                ↻ Try New Questions
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">${batteryCards}</div>

          <div class="p-4 rounded-xl border border-[var(--border)] bg-[var(--background)]">
            <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)] mb-2">Subtest Mastery Breakdown</h3>
            <div>${subtestRows}</div>
          </div>
        </div>

        <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 sm:p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-base font-bold">Detailed Answer Review</h3>
            <div class="inline-flex rounded-lg border border-[var(--border)] p-0.5 bg-[var(--background)]">
              ${['all', 'missed', 'flagged'].map(f => `
                <button type="button" data-review-filter="${f}"
                  class="px-2.5 py-1 rounded-md text-xs font-medium capitalize ${
                    state.reviewFilter === f
                      ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                      : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                  }">${f}</button>
              `).join('')}
            </div>
          </div>
          <div class="space-y-3">${reviewHtml}</div>
        </div>
      `;
    }

    function renderPrintView() {
      const list = getFilteredQuestions();
      const levelLabel = state.gradeLevel === '5th' ? '5th Grade (Level 11)' : 'Grades 4–5 (Levels 10 & 11)';
      const blocks = list.map(q => {
        const choicesMarkup = q.isVisualChoices
          ? `<div class="grid grid-cols-5 gap-2 mt-2">
              ${q.choices.map((ch, idx) => `
                <div class="border border-[var(--border)] rounded-lg p-2 flex flex-col items-center gap-1">
                  <span class="text-xs font-bold">${LETTERS[idx]}</span>
                  ${ch}
                </div>`).join('')}
            </div>`
          : `<div class="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-2 text-sm">
              ${q.choices.map((ch, idx) => `<div class="px-2.5 py-1.5 rounded border border-[var(--border)]"><strong>${LETTERS[idx]}.</strong> ${ch}</div>`).join('')}
            </div>`;

        const keyBlock = state.printWithAnswers
          ? `<div class="mt-2 p-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-xs">
              <strong>Answer: ${LETTERS[q.answer]}</strong> — ${q.explanation}
            </div>`
          : '';

        return `
          <article class="print-break bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-2.5">
            <div class="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
              <span class="font-bold text-[var(--foreground)]">Question ${q.id} — ${q.battery}: ${q.subtest}</span>
              <span>${q.level}</span>
            </div>
            <p class="text-xs text-[var(--muted-foreground)]">${q.instruction}</p>
            <div>${q.promptHtml}</div>
            ${choicesMarkup}
            ${keyBlock}
          </article>`;
      }).join('');

      document.getElementById('print-view').innerHTML = `
        <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 no-print">
          <div>
            <h2 class="text-base font-bold">Printable Worksheet &amp; Answer Key — ${levelLabel} • Set #${state.setNumber} (${list.length} Qs)</h2>
            <p class="text-xs text-[var(--muted-foreground)]">Toggle answer explanations on or off, or click New Questions for a fresh worksheet before printing.</p>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <label class="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] cursor-pointer">
              <input id="chk-print-key" type="checkbox" ${state.printWithAnswers ? 'checked' : ''} class="accent-[var(--primary)]"/>
              Include Answer Key &amp; Explanations
            </label>
            <button id="btn-do-print" type="button" class="px-3.5 py-1.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-semibold">
              Print / Save PDF
            </button>
          </div>
        </div>
        <div class="space-y-4">${blocks}</div>
      `;
    }

    function render() {
      renderHeaderControls();
      const ws = document.getElementById('test-workspace');
      const rv = document.getElementById('results-view');
      const pv = document.getElementById('print-view');

      ws.classList.toggle('hidden', state.view !== 'quiz');
      rv.classList.toggle('hidden', state.view !== 'results');
      pv.classList.toggle('hidden', state.view !== 'print');

      if (state.view === 'quiz') {
        rv.innerHTML = '';
        pv.innerHTML = '';
        renderNavGrid();
        renderActiveQuestion();
      } else if (state.view === 'results') {
        document.getElementById('question-card').innerHTML = '';
        pv.innerHTML = '';
        renderResults();
      } else if (state.view === 'print') {
        document.getElementById('question-card').innerHTML = '';
        rv.innerHTML = '';
        renderPrintView();
      }
    }

    function finishTest() {
      state.submitted = true;
      stopTimer();
      state.view = 'results';
      render();
    }

    // ============================================================
    // EVENT LISTENERS
    // ============================================================
    document.getElementById('btn-new-questions').addEventListener('click', () => refreshWithNewQuestions(true));

    document.getElementById('grade-mixed').addEventListener('click', () => {
      if (state.gradeLevel === 'mixed') return;
      state.gradeLevel = 'mixed';
      refreshWithNewQuestions(false);
    });

    document.getElementById('grade-5th').addEventListener('click', () => {
      if (state.gradeLevel === '5th') return;
      state.gradeLevel = '5th';
      refreshWithNewQuestions(false);
    });

    document.getElementById('battery-tabs').addEventListener('click', e => {
      const btn = e.target.closest('.battery-tab');
      if (!btn) return;
      state.batteryFilter = btn.dataset.battery;
      state.currentIdx = 0;
      if (state.mode === 'test' && !state.submitted) {
        state.timerSeconds = defaultSecondsForFilter();
        startTimer();
      }
      render();
    });

    document.getElementById('mode-study').addEventListener('click', () => {
      state.mode = 'study';
      stopTimer();
      render();
    });

    document.getElementById('mode-test').addEventListener('click', () => {
      state.mode = 'test';
      state.timerSeconds = defaultSecondsForFilter();
      if (!state.submitted && state.view === 'quiz') startTimer();
      render();
    });

    document.getElementById('timer-toggle').addEventListener('click', () => {
      if (state.timerRunning) stopTimer();
      else startTimer();
      updateTimerUi();
    });

    document.getElementById('btn-print-view').addEventListener('click', () => {
      if (state.view === 'print') {
        state.view = state.submitted ? 'results' : 'quiz';
      } else {
        stopTimer();
        state.view = 'print';
      }
      render();
    });

    document.getElementById('btn-reset').addEventListener('click', () => {
      stopTimer();
      state.answers = {};
      state.checked = {};
      state.flagged = {};
      state.submitted = false;
      state.currentIdx = 0;
      state.timerSeconds = defaultSecondsForFilter();
      state.view = 'quiz';
      if (state.mode === 'test') startTimer();
      render();
    });

    document.getElementById('nav-grid').addEventListener('click', e => {
      const btn = e.target.closest('[data-nav-idx]');
      if (!btn) return;
      state.currentIdx = Number(btn.dataset.navIdx);
      render();
    });

    const questionCardEl = document.getElementById('question-card');
    let activeChoiceTouch = null;
    let suppressChoiceClickUntil = 0;

    function selectChoiceByIndex(choiceIdx) {
      const q = getFilteredQuestions()[state.currentIdx];
      if (!q) return;
      if (state.submitted || (state.mode === 'study' && state.checked[q.id])) return;
      state.answers[q.id] = Number(choiceIdx);
      render();
    }

    // Dedicated touch/pen tap handling with generous finger-roll tolerance (prevents Surface touch micro-drags from canceling taps)
    questionCardEl.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
      const choiceBtn = e.target.closest('[data-choice]');
      if (!choiceBtn) {
        activeChoiceTouch = null;
        return;
      }
      activeChoiceTouch = {
        pointerId: e.pointerId,
        choiceIdx: Number(choiceBtn.dataset.choice),
        x: e.clientX,
        y: e.clientY
      };
      choiceBtn.classList.add('is-touch-pressed');
    }, { passive: true });

    questionCardEl.addEventListener('pointerup', e => {
      if (!activeChoiceTouch || activeChoiceTouch.pointerId !== e.pointerId) return;
      const tap = activeChoiceTouch;
      activeChoiceTouch = null;
      const moved = Math.hypot(e.clientX - tap.x, e.clientY - tap.y);
      questionCardEl.querySelectorAll('.choice-btn.is-touch-pressed').forEach(el => el.classList.remove('is-touch-pressed'));
      if (moved <= 22) {
        suppressChoiceClickUntil = Date.now() + 450;
        selectChoiceByIndex(tap.choiceIdx);
      }
    });

    questionCardEl.addEventListener('pointercancel', () => {
      activeChoiceTouch = null;
      questionCardEl.querySelectorAll('.choice-btn.is-touch-pressed').forEach(el => el.classList.remove('is-touch-pressed'));
    });

    questionCardEl.addEventListener('click', e => {
      const q = getFilteredQuestions()[state.currentIdx];
      if (!q) return;

      const flagBtn = e.target.closest('#btn-flag');
      if (flagBtn) {
        state.flagged[q.id] = !state.flagged[q.id];
        render();
        return;
      }

      const choiceBtn = e.target.closest('[data-choice]');
      if (choiceBtn) {
        if (Date.now() < suppressChoiceClickUntil) return;
        selectChoiceByIndex(choiceBtn.dataset.choice);
      }
    });

    document.getElementById('btn-prev').addEventListener('click', () => {
      if (state.currentIdx > 0) {
        state.currentIdx--;
        render();
      }
    });

    document.getElementById('btn-next').addEventListener('click', () => {
      const list = getFilteredQuestions();
      if (state.currentIdx < list.length - 1) {
        state.currentIdx++;
        render();
      }
    });

    document.getElementById('btn-check-one').addEventListener('click', () => {
      const q = getFilteredQuestions()[state.currentIdx];
      if (!q || state.answers[q.id] === undefined) return;
      state.checked[q.id] = true;
      render();
    });

    document.getElementById('btn-finish').addEventListener('click', () => {
      finishTest();
    });

    document.getElementById('results-view').addEventListener('click', e => {
      if (e.target.closest('#btn-back-to-test')) {
        state.view = 'quiz';
        render();
        return;
      }
      if (e.target.closest('#btn-results-new-set')) {
        refreshWithNewQuestions(true);
        return;
      }
      const filterBtn = e.target.closest('[data-review-filter]');
      if (filterBtn) {
        state.reviewFilter = filterBtn.dataset.reviewFilter;
        renderResults();
        return;
      }
      const jumpBtn = e.target.closest('[data-jump-qid]');
      if (jumpBtn) {
        const qid = Number(jumpBtn.dataset.jumpQid);
        const list = getFilteredQuestions();
        const idx = list.findIndex(q => q.id === qid);
        if (idx >= 0) {
          state.currentIdx = idx;
          state.view = 'quiz';
          render();
        }
      }
    });

    document.getElementById('print-view').addEventListener('change', e => {
      if (e.target.id === 'chk-print-key') {
        state.printWithAnswers = e.target.checked;
        renderPrintView();
      }
    });

    document.getElementById('print-view').addEventListener('click', e => {
      if (e.target.closest('#btn-do-print')) {
        window.print();
      }
    });

    window.addEventListener('keydown', e => {
      if (state.view !== 'quiz') return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const list = getFilteredQuestions();
      const q = list[state.currentIdx];
      if (!q) return;

      if (e.key === 'ArrowRight' && state.currentIdx < list.length - 1) {
        state.currentIdx++;
        render();
      } else if (e.key === 'ArrowLeft' && state.currentIdx > 0) {
        state.currentIdx--;
        render();
      } else {
        const keyMap = { a: 0, b: 1, c: 2, d: 3, e: 4, '1': 0, '2': 1, '3': 2, '4': 3, '5': 4 };
        const idx = keyMap[e.key.toLowerCase()];
        if (idx !== undefined && !state.submitted && !(state.mode === 'study' && state.checked[q.id])) {
          state.answers[q.id] = idx;
          render();
        }
      }
    });

    const themeBtn = document.getElementById('btn-theme');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try { localStorage.setItem('cogat_theme', next); } catch (_) {}
      });
    }

    initTheme();
    initIntegrationParams();
    if (state.mode === 'test') startTimer();
    render();
  })();