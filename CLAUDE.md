# Kelo-1

## Working preferences
- Address the owner as "Jeremiah" in every reply, without exception.
- State only what has been verified (read in the code, run, measured or seen); never guess or invent results. Say plainly when something is unverified.
- Always keep `GEMINI.md` updated so Gemini knows the procedures and process set up here: the review process, the testing process and the level of thoroughness (section 4), plus the current status. Update it whenever the state or a procedure changes.

## Handoff & Tracking (Read First)
- [`GEMINI.md`](GEMINI.md) — continual handoff for Gemini/Antigravity and the shared standards; keep it current whenever the project state changes.
- [`.claude/tasks.md`](.claude/tasks.md) — Current `main` status (through PR #45, `561efae`+), merged features, and remaining open QA/optimization items.
- [`.claude/handoff.md`](.claude/handoff.md) — Detailed architecture notes, module boundaries, and system behaviors across Valley, LA, Desktop, and Mobile.
- [`DESIGN.md`](DESIGN.md), [`BRAIN.md`](BRAIN.md), [`GOALS.md`](GOALS.md), [`docs/BUILD.md`](docs/BUILD.md), [`docs/MOBILE.md`](docs/MOBILE.md) — Core design, AI/brain architecture, goals, and build docs.

## Architecture & Build Rules
- **Script bundling (`scripts/build-lib.mjs`):** All `js/*.js` scripts in `index.html` are concatenated into one global scope (`js/kelo.<hash>.js`), and the 19 LA modules (`js/laloader.js`, `LA_FILES`) into `js/kelo-la.<hash>.js`. Never introduce duplicate top-level `let`/`const`/`class` declarations across files, and never reference a `const`/`let` declared later in the bundle from top-level code or hoisted functions called by earlier scripts.
- **Verification before merging:**
  - Syntax check: `for f in js/*.js desktop/*.js scripts/*.mjs tests/*.js; do node --check "$f" || exit 1; done`
  - Unit tests: `npm test` (228/228 passing on main after the fix/la-look-tests merge; run `npm ci` first so three is 0.187)
  - Site & mobile bundles: `npm run build:site` (`_site/`) and `npm run build:web` (`www/`)
- **Releases:** Never push git tags or create GitHub Releases without explicit approval from Jeremiah.

## Gemini <-> Claude Handoff
- **When Gemini runs out of tokens (Gemini -> Claude):**
  1. Gemini records its active branch, PR status, verified checks, uncommitted/pushed state, and exact next steps in `GEMINI.md` (and `.claude/handoff.md` / `.claude/tasks.md` on the working branch).
  2. When taking over, read `GEMINI.md`, `.claude/handoff.md`, and `.claude/tasks.md` first, check the active branch/PR, and continue from the recorded next steps without repeating already-verified work.
- **Reverse handoff (Claude -> Gemini):**
  1. Before ending a session or handing back to Gemini, update `GEMINI.md` with the current branch/PR state, what was verified, what remains open, and any new rules or decisions from Jeremiah so Gemini can read `GEMINI.md` and resume directly.
