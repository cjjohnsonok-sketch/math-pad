// Minimal ISO/IEC 18004 QR Code SVG renderer (Versions 1-4, Byte Mode)
(function (global) {
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecCount) {
    const gen = rsGenerator(ecCount);
    const buf = new Uint8Array(data.length + ecCount);
    buf.set(data);
    for (let i = 0; i < data.length; i++) {
      const coef = buf[i];
      if (coef !== 0) {
        for (let j = 1; j < gen.length; j++) {
          buf[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return buf.slice(data.length);
  }

  // Single-block specs: Versions 1-3 ECC-M, Version 4 ECC-L (up to 78 UTF-8 bytes)
  const SPECS = [
    { ver: 1, size: 21, eccBits: 0, dataCap: 16, ecLen: 10, align: [] },       // 1-M (max 14 bytes)
    { ver: 2, size: 25, eccBits: 0, dataCap: 28, ecLen: 16, align: [6, 18] },  // 2-M (max 26 bytes)
    { ver: 3, size: 29, eccBits: 0, dataCap: 44, ecLen: 26, align: [6, 22] },  // 3-M (max 42 bytes)
    { ver: 4, size: 33, eccBits: 1, dataCap: 80, ecLen: 20, align: [6, 26] }   // 4-L (max 78 bytes)
  ];

  function encodeQR(text) {
    const utf8 = new TextEncoder().encode(text);
    const spec = SPECS.find((s) => utf8.length + 2 <= s.dataCap);
    if (!spec) throw new Error("QR text too long");

    // Build data bit stream: mode=0100 (4 bits), len (8 bits), bytes, terminator, pad
    const bits = [];
    const pushBits = (val, n) => {
      for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(utf8.length, 8);
    for (const b of utf8) pushBits(b, 8);

    const maxBits = spec.dataCap * 8;
    const term = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = new Uint8Array(spec.dataCap);
    for (let i = 0; i < bits.length / 8; i++) {
      let v = 0;
      for (let j = 0; j < 8; j++) v = (v << 1) | bits[i * 8 + j];
      dataBytes[i] = v;
    }
    const padBytes = [0xec, 0x11];
    let padIdx = 0;
    for (let i = bits.length / 8; i < spec.dataCap; i++) {
      dataBytes[i] = padBytes[padIdx++ % 2];
    }

    const ecBytes = rsEncode(dataBytes, spec.ecLen);
    const allBits = [];
    for (const b of dataBytes) for (let i = 7; i >= 0; i--) allBits.push((b >> i) & 1);
    for (const b of ecBytes) for (let i = 7; i >= 0; i--) allBits.push((b >> i) & 1);

    const N = spec.size;
    const base = Array.from({ length: N }, () => new Int8Array(N).fill(-1));
    const isFunc = Array.from({ length: N }, () => new Uint8Array(N));

    const setFunc = (r, c, v) => {
      if (r >= 0 && r < N && c >= 0 && c < N) {
        base[r][c] = v ? 1 : 0;
        isFunc[r][c] = 1;
      }
    };

    // Finder patterns + separators
    const drawFinder = (tr, tc) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = tr + dr, c = tc + dc;
          if (r < 0 || r >= N || c < 0 || c >= N) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r, c, inOuter && (onBorder || inCenter));
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, N - 7);
    drawFinder(N - 7, 0);

    // Alignment pattern (for versions 2-4, single center at [align[1], align[1]])
    if (spec.align.length === 2) {
      const ar = spec.align[1], ac = spec.align[1];
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const d = Math.max(Math.abs(dr), Math.abs(dc));
          setFunc(ar + dr, ac + dc, d === 0 || d === 2);
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < N - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Reserve format info areas + dark module
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        isFunc[8][i] = 1;
        isFunc[i][8] = 1;
      }
    }
    for (let i = N - 8; i < N; i++) {
      isFunc[8][i] = 1;
      isFunc[i][8] = 1;
    }
    setFunc(N - 8, 8, 1);

    // Place data + EC bits in zigzag upward/downward 2-column strips
    let bitIdx = 0;
    let upward = true;
    for (let col = N - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < N; step++) {
        const r = upward ? (N - 1 - step) : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!isFunc[r][c]) {
            base[r][c] = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
          }
        }
      }
      upward = !upward;
    }

    // Masking functions 0..7
    const maskFn = [
      (r, c) => (r + c) % 2 === 0,
      (r, c) => r % 2 === 0,
      (r, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
    ];

    function formatBits(eccBits, maskIdx) {
      const data5 = (eccBits << 3) | maskIdx;
      let rem = data5 << 10;
      for (let i = 14; i >= 10; i--) {
        if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
      }
      return ((data5 << 10) | rem) ^ 0x5412;
    }

    function applyFormat(grid, fmt) {
      const bit = (i) => (fmt >> i) & 1;
      // Top-left copy
      const tl = [
        [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
        [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
      ];
      for (let i = 0; i < 15; i++) grid[tl[i][0]][tl[i][1]] = bit(14 - i);

      // Bottom-left + top-right copy
      for (let i = 0; i < 7; i++) grid[N - 1 - i][8] = bit(14 - i);
      for (let i = 0; i < 8; i++) grid[8][N - 8 + i] = bit(7 - i);
    }

    function penalty(grid) {
      let score = 0;
      // Runs in rows & cols
      for (let r = 0; r < N; r++) {
        let run = 1;
        for (let c = 1; c < N; c++) {
          if (grid[r][c] === grid[r][c - 1]) {
            run++;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else run = 1;
        }
      }
      for (let c = 0; c < N; c++) {
        let run = 1;
        for (let r = 1; r < N; r++) {
          if (grid[r][c] === grid[r - 1][c]) {
            run++;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else run = 1;
        }
      }
      // 2x2 blocks
      for (let r = 0; r < N - 1; r++) {
        for (let c = 0; c < N - 1; c++) {
          const v = grid[r][c];
          if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
        }
      }
      // Dark ratio balance
      let dark = 0;
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (grid[r][c]) dark++;
      const pct = (dark * 100) / (N * N);
      score += Math.floor(Math.abs(pct - 50) / 5) * 10;
      return score;
    }

    let bestGrid = null;
    let bestScore = Infinity;

    for (let m = 0; m < 8; m++) {
      const g = base.map((row) => new Int8Array(row));
      const fn = maskFn[m];
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (!isFunc[r][c] && fn(r, c)) g[r][c] ^= 1;
        }
      }
      applyFormat(g, formatBits(spec.eccBits, m));
      const p = penalty(g);
      if (p < bestScore) {
        bestScore = p;
        bestGrid = g;
      }
    }

    return { size: N, modules: bestGrid };
  }

  function renderQRToSVG(text, pixelSize = 210) {
    const qr = encodeQR(text);
    const quiet = 3;
    const total = qr.size + quiet * 2;
    let rects = "";
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1"/>`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#ffffff"/><g fill="#0b1022">${rects}</g></svg>`;
  }

  global.QuizQR = { encodeQR, renderQRToSVG };
})(window);
