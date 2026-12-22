Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/windows-own-updates (Windows app #1, 2026-12-22)
Head before this file: cb843ca8, main merged at 6451e74d. The first part (67958b03) is already on main.

## Done
- BUG-101: the portable app downloads, checks and starts its own new version (desktop/portable-updater.js); failures tried again by desktop/retry.js; no download page left. How it works: docs/WINDOWS-UPDATES.md.
- Shortcuts: the release file is Kelo-1-World-Portable.exe (no version). The new version runs from userData/app first; once its game runs it replaces the player's own .exe in one rename, same path and name.
- package.json portable.unpackDirName true: a new temp folder per start; the app ends Electron's helpers before it exits, so a close leaves nothing there.
- BUG-114: Anthropic SDK 1.3.0 in js/vendor/anthropic (340 KB, licences beside it), jsdelivr out of the CSP. Its call was proven with a played API on site, phone build and file://.

## Proof
- Windows runner, packaged .exe files, local feed: run 50985680146 (295384e2), both jobs green: renamed copy opened by a .lnk updates and the same .lnk opens the new version, wrong hash, cut connection, locked folder (old .exe still starts, late swap), game-update restart, crash leftovers, 1.1.4 with this game, installed 1.0.0 -> 1.1.0 -> 1.1.1.

- After the last main merge: npm test 2671 pass, 0 fail, 0 skipped; syntax, both builds, smoke, old save ok.

## Next (all need Jeremiah's yes)
1. Merge this branch. 2. Website live first (old portable copies get their text from the game). 3. App release: docs/WINDOWS-UPDATES.md, "App updates", checklist; check latest-portable.json is on the release page.
4. After the release after that one: watch one real portable update from GitHub.

## Open findings (unverified)
- An update from a real GitHub Release, virus scanners, SmartScreen, a real USB stick, a full disk.
- A real Claude call with a real key; the Android and iOS apps were not built (only build:web).
- Windows screenshots exist in the runs' artifacts, nobody looked at them: this session's network blocks the download.
- Portable copies 1.1.0-1.1.4 restart into the unpacked copy after a game update (old code, can't be changed); not tested whether that goes wrong.

## Commands
- node --test tests/portable-updater.test.js tests/updater.test.js tests/desktop-main.test.js
- Windows: a push to this branch that touches desktop/ runs validate-windows-updates.yml; results as annotations: gh api repos/jeremiahaguirre/Kelo-bot-1/check-runs/<job id>/annotations
- npm run vendor:anthropic after a version change in package.json
