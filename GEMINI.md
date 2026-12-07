# Kelo-1: handoff for Gemini / Antigravity

Read this file first, every time you start. Claude keeps it up to date whenever the state of the project changes. If you change the state yourself (a merge, a release, a decision from Jeremiah), update this file in the same pull request.

Last updated: 2026-12-07 by Claude (coordinator session).

## 1. Who does what right now
- **Owner:** Jeremiah. Address him as "Jeremiah" in every reply.
- **Gemini/Antigravity:** stopped by Jeremiah on 2026-12-07. Do not start new work until Jeremiah says so. When you do:
  - work only in areas Jeremiah gives you;
  - don't touch branches that start with `agent/`, `qa-results-` or `fix/std-*` (Claude's machines).
- **Claude:** is bringing everything merged after `5829d08` up to the standards below.
  - Fix branches are named `fix/std-<area>`.
  - Results go on `qa-results-*` branches.
  - Claude tests each branch and merges it only with Jeremiah's explicit yes.

## 2. Baseline
- `5829d08` (2026-12-02) is the last push to `main` that Claude tested and Jeremiah approved. It was the Windows updates and loading work.
- PRs #4–#130 (about 128 merged changes) came after it without Claude's tests, and are now under review.
- Releases `v1.1.1`–`v1.1.4` were published in that period.

## 3. Standards (from CLAUDE.md, `.claude/tasks.md` and `.claude/review.md` at the baseline, plus Jeremiah's rules)

### Honesty
- State only what you verified (read, ran, measured or saw). Say plainly when something is unverified.
- UI text must match what the code does. No stubs that claim to work.

### Git and releases
- Commit and push as `jeremiahaguirre <46036250+jeremiahaguirre@users.noreply.github.com>`.
- No AI attribution or `Co-Authored-By` lines.
- Small commits.
- Merge to `main` only with Jeremiah's explicit yes.
- Never push tags or create releases without Jeremiah's explicit approval for that release.
- Release type (app update or game update) is decided per change:
  - **App release** (a `v*` tag, which installed apps pick up with electron-updater): only for changes to `desktop/`, `package.json`, the Electron or electron-builder versions, or the updater code.
  - **Game update:** everything else reaches Windows through `content-manifest.json` from the website.

### Code
- All `js/*.js` files share one global scope (see `scripts/build-lib.mjs`). That means:
  - no duplicate top-level names;
  - no TDZ: top-level code must never use a `const`/`let` declared later in the bundle.
- The CSP forbids `eval` and `new Function`. WASM is allowed (`'wasm-unsafe-eval'`). No inline handlers.
- `state` is saved automatically, and old saves must always load. A renamed or removed field needs a migration, and a new field needs a default.
- No API keys in the repo, ever.
- Assets must have permissive licences (MIT, BSD, Apache, ISC, zlib or CC0; credit CC-BY in `CREDITS.md`), and the files are shipped locally.

### Performance (`.claude/review.md`)
- No per-frame allocations in hot loops.
- One frame loop (`keloEveryFrame`).
- Use `perfEvery` instead of loose intervals.
- Dispose geometries and materials.
- Watch draw calls.

### Game rules from Jeremiah
- Workshop and farm supplies come **only from Jeremiah**. Kelo asks for them through the Post Office, and nothing appears for free.
- No people in the home town.
- The rail line appears **only** once the LA expansion is unlocked.
- Build stages are preserved (runway, farm, roads).
- Home map follows the master layout: `docs/design/kelo1-master-layout-2026.jpg` on branch `design/map-plan`.
- **Concrete and asphalt plants:** real size, and trucks can reach them without squeezing through. There's also a stone quarry.
- **Realism:**
  - real-world sizes (doors about 2.1–2.8 m, storeys 3–4.6 m);
  - vehicles never drive or fly through buildings or into water, and aircraft land safely;
  - Kelo physically does each task: no teleporting, and repairs use parts requested from the Post Office;
  - a machine that isn't maintained breaks down and gets towed.
- **LA expansion:**
  - It is sold like the skins, with a free test unlock.
  - The train goes through a tunnel, and that black-screen tunnel load is the only loading screen.
  - A ticket is required in both directions, but it's free.
  - Money goes into one wallet (`state.wallet`, js/lawallet.js) with a ledger entry for every change. It comes from farm, shop and quarry earnings, the Trade Counter, the digital orders board (the fair price only, booked under `farm`, `shop` or `quarry` by what was sold, counted once), and the Life & Play side games (source `life`; Jeremiah, 2026-12-07). LA shops sell extras only.
  - The museum video loads only when Play is pressed.
  - The hill sign reads "Kelo-Hollywood".
  - The whole map must match the sheets on branch `design/map-plan`: `docs/design/la/`, with `la-whole-map-C102-FINAL.jpg` as the master and 13 detail sheets. Scale is "full scale, wide shops".
- **Loading:** GTA-style streaming. The game should be playable within seconds and cached on the device, with no loading screens except the tunnel. Stay on three.js and add WebGPU gradually.

### Tests before anything goes to `main`
- `for f in js/*.js desktop/*.js scripts/*.mjs tests/*.js; do node --check "$f" || exit 1; done`
- Duplicate names: `grep -ohE '^(function|const|let|var|class) [A-Za-z_$][A-Za-z0-9_$]*' js/*.js | awk '{print $2}' | sort | uniq -d` must print nothing.
- `npm test` (104/104 on 2026-12-07), `npm run build:site` and `npm run build:web`.
- The six game scenarios (reload, ui, chat, vehicle, haul, basement) with no page errors, and the brain test (122/122).
- Load an old save.
- Take screenshots and look at them. For anything visual, compare against the design sheets.

## 4. Current status (2026-12-07)
- A full review of PRs #4–#130 against these standards is running: 8 code reviewers with adversarial checks of each finding, LA compared with the sheets, the home map compared with the layout, and the Windows updater.
- Checks already run on `main` f2003b6:

  | Check | Result |
  |---|---|
  | Syntax | passes |
  | Duplicate names | none |
  | `eval` | none |
  | Keys in the code | none |
  | Build | passes |
  | `npm test` | 104/104 |
  | Six game scenarios + brain test | running |

- Known issue to check, not confirmed yet: PR #36 says self-coded upgrades "always install ... instead of stalling on missing Post Office items". That may break the "supplies only from Jeremiah" rule.
- Still open with Jeremiah:
  - the Hollywood shop proportions: being fixed to match the sheets;
  - the loading order: lazy valley vs code split (PR #9 already merged a lazy valley build);
  - the diary notice for old 1.0.0 Windows installs: its wording needs his OK.
- The confirmed findings and the fix branches will be listed here when the review finishes.

## 5. Where things are
- `.claude/tasks.md`: open tasks. `.claude/handoff.md`: architecture notes.
- Design sheets: branch `design/map-plan` under `docs/design/`, including the loading plan in `docs/design/loading/`.
- Test results and screenshots: branches `qa-results-*`.
