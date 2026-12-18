Follow GEMINI.md section 3 Blender rules and 4.5 owners.

# Kelo-1 handoff for the next chat · 2026-12-18

Address the owner as Jeremiah. Give concise progress updates and report observed results and gaps separately.
Read current main’s GEMINI.md §§3–5, CLAUDE.md, .claude/tasks.md, .claude/handoff.md and relevant area handoffs before editing.

## Completed and deployed

- [PR #161](https://github.com/jeremiahaguirre/Kelo-bot-1/pull/161) merged. Reviewed code head fix/std-menu 51559dfb, merge 0fd583af, main 602bec74 with records. Growth run 81 retained. Start new work from refreshed main.
- Menu, HUD, camera, Post Office, drafts and input fixes shipped. 3e1cac49 protects photo receipts across reloads and failed writes. 51559dfb fixes arcade focus and Escape. Independent re-review cleared all three findings.
- Trial and final suites each passed 1,371 tests with zero failures and 8 vehicle-model skips. Site and mobile web builds passed. Smoke found 103 models, zero page errors and zero local HTTP errors.
- Mock brain checks passed 122/122. Chromium UI, reload, chat, basement, vehicle and haul scenarios ended without page errors. Controlled runs used reduced resolution, mocked lookups and background activity controls. Main save retained wallet, LA access, terrain and diary.
- [Pages run 397](https://github.com/jeremiahaguirre/Kelo-bot-1/actions/runs/50317883204) succeeded. All 356 live manifest file hashes matched build cefc226070b50178. No installer, tag or release was created.

## Proposed next investigation · movement and pathfinding

Jeremiah requested this handoff. Movement was recommended but has not been assigned yet. Confirm scope before changing code.
The latest haul completed a lake fill with an empty truck, yet the harness sampled a 78.49-unit change in state.botPos between frames from (53.536, 2.987) to (−8.5, −45.1) during “Driving the dirt down to the lake to make new land”.
The trace also showed workshop discovery, lighthouse planning, farm research and a no-path record. Timing, competing tasks and boarding are hypotheses. No root cause or movement fix is claimed.

1. Run `git fetch origin --prune` and `git branch -r`. Compare `git log --oneline origin/main..origin/fix/std-no-snap` and inspect fix/std-vehicles2, fix/std-blender-vehicles, fix/std-blender-kelo and agent/behaviour for overlapping work.
2. Read the “Home teleport found” entry in GEMINI.md and js/vehicles.js:964–976 and :1097 on 602bec74. driveVehicle sets riding after waitForArrival without checking the boarding distance. Inspect js/postoffice.js, js/interiors.js and walkGiveUp in js/scene.js before changing shared arrival behavior.
3. With qa-tools checked out separately at ../qa-tools, run `KELO_ROOT="$PWD" PORT=8938 HAUL_FILL=30 node ../qa-tools/qa/harness.js haul` from the game checkout. Repeat with HAUL_FILL=pit. Supply Playwright via NODE_PATH if needed. Allow long runs.
4. Record elapsed time, frame rate, bot and vehicle positions, boarding distance, target changes, path failures, active routines and task credit. Compare idle-start and concurrent runs. Never clear busy flags mid-routine. Test blocked boarding, timeout and rerouting before proposing a fix.
5. Respect the driving-and-hauling owner. The dumptruck.glb file exists on 602bec74. Verify which model and footprints are actually loaded before claiming final integrated proof.

## Gates and open checks

- Use a separate scoped branch. Run `npm ci`, failing-before/passing-after regressions and `npm run test:affected` during development. Run `npm run build:site` and `npm run smoke` for browser changes.
- Follow GEMINI.md §4 for independent review, trial integration, full checks and fresh approval. Jeremiah’s previous merge approval covered #161 only. Verify live refs directly before pushing. Automatic growth commits can move main.
- Native Windows updater and install-over-1.0.0, physical touch and microphone, slow-device LA first unlock, live accounts and payments remain unverified here. Keep the offline brain unchanged. Never publish a release without separate approval.
