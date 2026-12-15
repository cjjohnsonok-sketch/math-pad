# MathPad — 4th & 5th Grade Surface Pen Math App

A kid-friendly, offline-first math practice web app (PWA) built for **Microsoft Surface tablets with a Surface Pen**. Kids solve 4th and 5th grade math problems while showing all their work on a digital scratchpad, and parents configure the curriculum and review their handwritten work.

---

## Core Decisions
- **Code Sync (Work ↔ Home PCs):** Private GitHub repository.
- **Platform:** Zero-install modular HTML5 + CSS3 + JavaScript web app (PWA-ready). Opens immediately via `index.html` (no Node.js or build tools needed on work or home PCs) and can also be served locally via built-in Windows PowerShell (`serve.ps1`) or GitHub Pages to install as a full-screen app in Surface Edge.
- **Data Storage:** 100% local-only (IndexedDB with `localStorage` fallback) — no cloud accounts required, works completely offline. *(Optional JSON backup export/import planned in Phase 5.)*
- **Curriculum:** Built-in procedural generators for 4th & 5th grade math topics **plus** parent-authored custom questions/word problems.
- **Checking Work:** Kids submit their final answer for instant feedback, while their handwritten scratchpad work is saved automatically for parent review.

---

## Surface Pen & Tablet UX Requirements
- **Palm Rejection:** Pen-only drawing mode using Pointer Events (`pointerType === 'pen'`) so kids can rest their hand comfortably on the Surface screen, with a quick toggle to allow mouse/touch for desktop testing.
- **Hardware Pen Eraser:** Automatically activates the eraser when the child flips the Surface Pen over (`buttons === 32` / eraser pointer).
- **Natural Ink:** High-DPI canvas (`devicePixelRatio`) with pressure-sensitive stroke width and smooth curves.
- **Math Paper Backgrounds:** Toggleable **Graph Grid** (default — great for place-value alignment in multi-digit multiplication & long division), **Lined**, **Dot Grid**, and **Blank**.
- **Tablet-First Ergonomics:** Large buttons, `touch-action: none` on the canvas (no accidental page bounce/zoom while writing), and generous drawing area.

---

## Phased Roadmap

### Phase 1 — Project Scaffold & Surface Pen Scratchpad Prototype *(Complete)*
- [x] Initialize project folder and `PLAN.md`
- [x] Scaffold zero-install modular web app (`index.html`, `src/css/`, `src/js/`, `manifest.webmanifest`, `serve.ps1`)
- [x] Build full-featured ink scratchpad (pen, highlighter, eraser, hardware pen eraser, palm rejection toggle, colors, stroke size, undo/redo, undoable clear, paper styles)
- [x] Add sample 4th/5th grade question switcher + answer entry bar + local save preview so pen feel can be tested on the Surface right away
- [x] Initialize Git repository for private GitHub sync

### Phase 2 — 4th & 5th Grade Math Engine & Practice Sessions *(Complete)*
- [x] Procedural generators for 4th grade topics:
  - Multi-digit addition & subtraction (with regrouping)
  - Multi-digit multiplication (up to 4×1 and 2×2)
  - Long division (with and without remainders)
  - Place value, rounding & comparing numbers
  - Fractions (equivalent, comparing, adding/subtracting like denominators, mixed numbers)
  - Area & perimeter of rectangles
- [x] Procedural generators for 5th grade topics:
  - Multi-digit multiplication (3×2) & 2-digit divisor long division
  - Fractions (unlike denominators, multiplying & dividing fractions)
  - Decimals (place value, rounding, add/subtract/multiply/divide)
  - Order of operations (PEMDAS)
  - Volume of rectangular prisms
  - Multi-step word problems
- [x] Practice session runner: N questions per session, answer validation (including fractions/remainders/decimals), and automatic saving of strokes + PNG snapshot per question in IndexedDB

### Phase 3 — Kid Profiles & Parent Curriculum Builder *(Complete)*
- [x] Multiple child profiles (e.g., 4th grader & 5th grader) with avatar/color
- [x] PIN-protected Parent Dashboard
- [x] Curriculum skill toggles & difficulty controls per child
- [x] Daily practice set builder (pick question count & topic mix)
- [x] IXL Skill Recommendation Matcher (paste one or more IXL skill recommendations like *"Estimate sums and differences of decimals using benchmarks."* to match exact sub-skill generators, preview sample questions, and launch focused IXL practice sets offline)
- [x] Custom Question Editor (add custom math problems & word problems with expected answers and optional hints)

### Phase 4 — Parent Review & Progress Tracking *(Next)*
- [ ] Session history list with scores, date, time spent, and accuracy by topic
- [ ] Side-by-side review of every answered question and the child's saved handwritten scratchpad (filterable to "Missed / Needs Review")
- [ ] Stroke playback or annotated view to see *how* the child worked through a problem

### Phase 5 — PWA Offline Polish & Backups
- [ ] Service worker + Web App Manifest for true offline install on Surface Edge ("Install this site as an app")
- [ ] Kid-friendly progress streaks / gentle celebration on session completion
- [ ] JSON export/import backup for transferring or backing up local Surface data

---

## Work ↔ Home Git Workflow
When switching between your work and home computers:
1. **Start of session:** `git pull`
2. **End of session:**
   ```powershell
   git status
   git add .
   git commit -m "Describe what changed"
   git push
   ```
3. Open this folder (`math-pad`) as the active workspace in Antigravity on both computers so Antigravity always reads `PLAN.md` and sees the latest code.
