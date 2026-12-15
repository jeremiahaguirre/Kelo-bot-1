---
name: kelo-test-gates
description: Which Kelo-1 checks to run and when. Use before reporting a branch, before saying anything passes, and on every trial merge or merge to main. Affected checks while working; full gates once at merge.
---
# Kelo-1 test gates (GEMINI.md 4.3)

## While working and when reporting a branch: affected only
1. `git fetch origin main && git merge origin/main` (keep the branch current).
2. Syntax of changed files: `git diff --name-only origin/main... | grep -E '\.(js|mjs|cjs)$' | xargs -r -n1 node --check`
3. `npm run test:affected` (`node scripts/affected-tests.mjs --list` shows what it picked and why). If it picks 0 tests for changed code, add a test or run the browser check for that area.
4. `npm run build:site` only if js/, index.html, assets/, models/ or scripts/build-* changed (it also runs the duplicate-name check). `npm run build:web` only if mobile/build files changed.
5. Browser check only for the area changed: `npm run smoke` (built site, 0 page errors), plus the live check for that feature (skill kelo-live-check).

## Merge to main (trial merge and the merge commit): everything
- Full syntax loop: `for f in js/*.js desktop/*.js scripts/*.mjs tests/*.js; do node --check "$f" || exit 1; done`
- Duplicate names: `grep -ohE '^(function|const|let|var|class) [A-Za-z_$][A-Za-z0-9_$]*' js/*.js | awk '{print $2}' | sort | uniq -d` prints nothing.
- `npm test` (all pass, about 210 s; run `npm ci` first so three is 0.187), `npm run build:site`, `npm run build:web`, `npm run smoke`.
- Old save: make a save on a build of current main, load it on the merge (kelo-live-check). It must load with 0 page errors and progress intact.
- Only with Jeremiah's own yes for that branch. Never tags or releases without his approval.

## Reporting
Real numbers only (`800/800`, `0 page errors`). Say what was not run. Keep output small: `| tail -5`, `grep -E "^# (tests|pass|fail)"`.
