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
  - Unit tests: while working, `npm run test:affected` (only the tests the change can reach; `--list` shows why); the full `npm test` (1733/1733 passing, 8 skipped on main, about 210 s; run `npm ci` first so three is 0.187) once on the trial merge and the merge commit. See GEMINI.md 4.3.
  - Site & mobile bundles: `npm run build:site` (`_site/`) and `npm run build:web` (`www/`)
- **Releases:** Never push git tags or create GitHub Releases without explicit approval from Jeremiah.

## Coordinator queue (keep current; full detail in GEMINI.md section 5)
- Limit: eleven machines at once until Jeremiah says otherwise (2026-12-21: "you can start another 4 machines until I say"; before that six, plus a 7th for Performance render #1). The four: Bug fixes saves+shop #1 (fix/audit-saves), Bug fixes world+chat #1 (fix/audit-world), LA #1 (fix/la-entry, then fix/la-realism on top of job-times), Item models #1 (fix/item-models). One owner per file area. Merge to main only on Jeremiah's yes.
- Merge order: 1) fix/workshop-work (shared helpers) 2) fix/ws-electronics (READY bd1b5c9, trial after 1), fix/ws-glass-cnc, fix/ws-welding (+ fix/north-ceiling close to it: heavy welds wait until the VS-1 has left) 3) fix/std-vehicles3 4) fix/job-times (absorbs fix/std-job-timing; resolve vehicles.js/quarry.js/machines.js once after 1-3) 5) queue below 6) fix/world-integrity last.
- Driving lane after std-vehicles3: fix/fuel-real (two 30,000 L tanks) -> std-blender-vehicles leftovers (rowboat beam, Cat D6) -> std-no-snap leftovers.
- Free-slot queue: a) [running: WS explore camera #4] Follow camera everywhere as third person (Jeremiah 2026-12-21: over the shoulder, orbit then return, fade occluders, shorter boom indoors, no jumps/zoom pumping between buildings) + Explore/trip camera (fix/ws-explore, js/explore.js, js/basements.js) b) [running: Item models #1] wrong item stand-ins (BUG-68; std-blender-models itself is already on main, PR #140) + boathouse/footbridge look, on fix/item-models c) [running: LA #1] LA realism + Hollywood fronts (fix/std-la-hollywood-fronts), after job-times ; [running: New chores #1] new chores from chat, Jeremiah: "All of them" (BUG-38 part B: mow the lawn, clean solar panels, plow snow; fix/new-chores) d) sounds (fix/std-sfx-wire, fix/std-vfx-sound, assets/sfx-elevenlabs), after most merges e) world-integrity.
- Workshop owner after job-times: plane hold from std-no-snap (assembly.js).
- Performance (audit 2026-12-21, measured): 1) roof raycasts explore.js:436/461 (228 frames >100 ms in first 90 s) -> camera #4 first, own branch fix/roof-freeze from main, plus basements.js:92 indoor route cache. 2) driving.js grid rebuild 140-367 ms + long findPath -> Driving #19 after fuel/snow (worker or frame-sliced, edited-cell updates). 3) LA entry laBuildWorld 1.2 s -> LA branch (build over frames behind the flash, compileAsync). 4) fix/perf-render when a slot frees: shaderwarm compileAsync, checkShaderErrors off in release, graphics switch behind fade, matrixAutoUpdate off on statics, fewer shadow casters, minimap less often, powerPreference high-performance. Jeremiah 2026-12-21: "great performance even on high graphics" -> NO visible quality loss at any level (Low..High); every render change proven by before/after screenshots at the same spot and light plus frame numbers. Branch fix/perf-render has the audit probe scripts/perf-probe.cjs; [running: Performance render #1].
- Jeremiah 2026-12-21: car garage OUT of Workshop floor 2; north yard garage hall gets all its equipment at real size (Workshop work #9, new branch fix/garage-yard after fix/workshop-work is ready). Haas VS-1/VS-3 stay real size: north building too low/narrow (VS-3 4.242 m > 4.24 m clear); Jeremiah: raise the north building ceiling to fit both on floor 1 (glass+CNC #6, new branch fix/north-ceiling after fix/ws-glass-cnc). Routers: floor 4 west row long side to aisle, AltMill floor 2 (9e8f54a).
- Jeremiah rules from 2026-12-21: realistic but short job times (lathe ~5 game min; days only for big builds; sleep ~5 game min, he is a robot); unattended machines (CNC, 3D print, PCB mill, annealer...) = Kelo starts, leaves, comes back to unload; MEGA_TIME_SCALE unchanged until he says.
- Open: hand on the cruiser saddle while the seat post slides (unverified). Driving #19: fix/std-vehicles3 trialled (680c9b9, waits its merge turn); fix/fuel-real-2 b07ce61 bowser tow back-up fails live, fix then gates (draft PR 165); seasons.js snow turn-back hijacking trips; then fix/std-blender-vehicles2 (rowboat beam, Cat D6).
- Bug audit (Jeremiah 2026-12-21: every finding, small and big, goes in the queue): `.claude/tasks.md`, section "Bug audit queue" (BUG-01...). Fixes on fix/audit-saves and fix/audit-world from main; tick an item only when its fix is on main. New findings from any machine are added there.
