# Kelo-1

## Working preferences
- Address the owner as "Jeremiah" in every reply, without exception.
- State only what has been verified (read in the code, run, measured or seen); never guess or invent results. Say plainly when something is unverified.
- Always keep `GEMINI.md` updated so Gemini knows the procedures and process set up here: the review process, the testing process and the level of thoroughness (section 4), plus the current status. Update it whenever the state or a procedure changes.

## Handoff & Tracking
Start with `GEMINI.md` sections 3–5 (standards, process, current status). `.claude/handoff.md` and `.claude/tasks.md` are large: search them and read only the sections the task needs.
- [`GEMINI.md`](GEMINI.md) — continual handoff for Gemini/Antigravity and the shared standards; keep it current whenever the project state changes.
- [`.claude/tasks.md`](.claude/tasks.md) — Current `main` status, merged features, and remaining open QA/optimization items.
- [`.claude/handoff.md`](.claude/handoff.md) — Detailed architecture notes, module boundaries, and system behaviors across Valley, LA, Desktop, and Mobile.
- [`DESIGN.md`](DESIGN.md), [`BRAIN.md`](BRAIN.md), [`GOALS.md`](GOALS.md), [`docs/BUILD.md`](docs/BUILD.md), [`docs/MOBILE.md`](docs/MOBILE.md) — Core design, AI/brain architecture, goals, and build docs.

## Project skills (`.claude/skills/`)
Use them: `kelo-test-gates` (what to run when), `kelo-live-check` (browser proofs, old saves; `npm run smoke`), `kelo-blender-model` (real-size models, colliders, tests), `kelo-handoff` (handoff at ~250k context, then stop).

## Architecture & Build Rules
- **Script bundling (`scripts/build-lib.mjs`):** All `js/*.js` scripts in `index.html` are concatenated into one global scope (`js/kelo.<hash>.js`), and the 19 LA modules (`js/laloader.js`, `LA_FILES`; `js/lawallet.js` is in the main bundle) into `js/kelo-la.<hash>.js`. Never introduce duplicate top-level `let`/`const`/`class` declarations across files, and never reference a `const`/`let` declared later in the bundle from top-level code or hoisted functions called by earlier scripts.
- **Verification before merging:**
  - Syntax check: `for f in js/*.js desktop/*.js scripts/*.mjs tests/*.js; do node --check "$f" || exit 1; done`
  - Unit tests: while working, `npm run test:affected` (only the tests the change can reach; `--list` shows why); the full `npm test` (1341/1341 passing, 8 skipped on main, about 210 s; run `npm ci` first so three is 0.187) once on the trial merge and the merge commit. See GEMINI.md 4.3.
  - Site & mobile bundles: `npm run build:site` (`_site/`) and `npm run build:web` (`www/`)
- **Releases:** Never push git tags or create GitHub Releases without explicit approval from Jeremiah.
