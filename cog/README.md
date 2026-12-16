# CogAT Practice Test — 4th & 5th Grade (Levels 10 & 11)

A zero-build, standalone interactive **Cognitive Abilities Test (CogAT)** practice web app covering all **3 batteries** and **9 subtests** (45 questions per generated set):

- **Verbal Battery (15 Qs):** Verbal Analogies, Sentence Completion, Verbal Classification (backed by an 86-question curated Grade 4–5 bank, including 45 dedicated Level 11 items)
- **Quantitative Battery (15 Qs):** Number Analogies, Number Puzzles, Number Series (procedurally generated with verified whole-number math and explanations)
- **Nonverbal Battery (15 Qs):** Figure Matrices, Paper Folding, Figure Classification (procedurally generated SVG diagrams with exact geometric reflection math)

## Files Included

| File | Purpose |
| :--- | :--- |
| `index.html` | Standalone entry point (works directly in a browser, on GitHub Pages, or inside an `<iframe>`) |
| `styles.css` | Light & Dark theme CSS variables, layout transitions, and print stylesheet |
| `cogat-engine.js` | Question banks, procedural Quantitative & Nonverbal SVG generators, timer, grading, and UI logic |
| `README.md` | Integration instructions and test reference |

---

## How to Include Inside Your GitHub Web App

### Option 1: Plain HTML / GitHub Pages Site
1. Copy the entire `cogat-practice-test/` folder into your repository root (next to your main `index.html`).
2. Add a menu link or button from your main app:
   ```html
   <a href="./cogat-practice-test/index.html?back=../index.html">
     CogAT Practice Test (4th &amp; 5th Grade)
   </a>
   ```

### Option 2: Embed Inside an Existing Page (`<iframe>`)
Drop the folder into your repo (or `public/cogat-practice-test/` for React / Vite / Next.js) and render:
```html
<iframe
  src="/cogat-practice-test/index.html?embed=1"
  title="CogAT Practice Test"
  style="width: 100%; min-height: 850px; border: 0; border-radius: 12px;"
></iframe>
```

### Option 3: React / Vite / Next.js App
Copy `cogat-practice-test/` into your project's `public/` directory (`public/cogat-practice-test/`), then link to `/cogat-practice-test/index.html` or embed it in an `<iframe>`. No extra npm packages or build config are needed.

---

## Optional URL Parameters

You can pre-configure the test directly from your main app's links:

| Parameter | Values | Example |
| :--- | :--- | :--- |
| `level` | `mixed` (default) or `5th` | `?level=5th` (starts in 5th Grade Level 11 mode) |
| `battery` | `all`, `Verbal`, `Quantitative`, `Nonverbal` | `?battery=Nonverbal` |
| `mode` | `study` (default) or `test` | `?mode=test` (starts Timed Test countdown) |
| `theme` | `light` or `dark` | `?theme=dark` |
| `back` | Relative or absolute URL | `?back=../index.html` (shows a `← Back` button in the header) |
| `embed` | `1` | `?embed=1` (uses tighter outer padding for iframe embedding) |

**Example combined link:**
```text
./cogat-practice-test/index.html?level=5th&mode=test&back=../index.html
```

---

## Official CogAT Levels 10 & 11 Timing Reference

- **Per Subtest:** 10 minutes (9 subtests total)
- **Per Battery:** 30 minutes (Verbal: 64 Qs • Quantitative: 52 Qs • Nonverbal: 60 Qs)
- **Full Test:** 90 minutes total (176 questions)
- **Screening Form:** 30 minutes total (Analogy subtest only from each battery, 10 min each)
