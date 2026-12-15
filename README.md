# MathPad

Offline-first 4th & 5th grade math practice web app built for **Microsoft Surface tablets with a Surface Pen**.

See [`PLAN.md`](PLAN.md) for the full roadmap and current progress.

## Quick Start (Zero Installs Required)
- **Fastest way:** Double-click `index.html` to open MathPad directly in Microsoft Edge or Chrome.
- **Local server mode (optional, enables PWA install testing):**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\serve.ps1
  ```
  Then open `http://localhost:8080` in Edge.

## Syncing Between Work & Home Computers
1. Before starting work on either computer:
   ```powershell
   git pull
   ```
2. Open the `math-pad` folder as your active workspace in Antigravity.
3. When finished making changes:
   ```powershell
   git status
   git add .
   git commit -m "Describe your update"
   git push
   ```
