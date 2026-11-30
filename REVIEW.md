# Kelo-1: review of what is missing or broken (2026-11-30, branch agent/vehicles)

Scope: a targeted read of the vehicle, roadworks, eye-camera, save/load and graphics code, plus static
checks over all of js/ (guarded calls to functions that do not exist, buttons with no handler, TODO text)
and probes run in the real page (Playwright, swiftshader). Each item says how it was checked.
Severity: **High** = loses the player's progress or a whole feature never works; **Medium** = a feature
does not do what its name says; **Low** = cosmetic or dead code.
"Fixed" = fixed on agent/vehicles; everything else is left for later, as asked.

## Fixed on this branch

| # | Sev | What | Evidence | Status |
|---|-----|------|----------|--------|
| F1 | High | **A brand-new device wipes its first session on the second load.** `loadPersistentBrainState` returns early when there is no save, so `freshWorldOnce` never stamps `kelo1_fresh_world_2026_11_17`; on the next load (now with a save) the one-time reset runs and empties the map (worldEdits, roads, digs, plantings), the Museum and the shelves. | js/agent.js:1355 (old `if (!raw) return;`), js/agent.js:1438-1443. Probe: fresh context, add a road edit, save, reload → `worldEdits` 1 → 0 and the stamp only appears after the reload. | Fixed (js/agent.js:1357 stamps the new device). Same probe after: the edit survives the reload. |
| F2 | Low | Parked town cars leave invisible obstacles behind when the graphics level changes: `ambBuildCars` calls `removeObstacle`, which does not exist anywhere, so each level change adds a new set of car obstacles on top of the old ones. | js/ambience.js:357 (old), static check (no `function removeObstacle` in js/). | Fixed: the obstacle is spliced out of `worldObstacles` and `obstacleVersion` bumped. |
| F3 | Medium | The motor grader did not grade: the grading step just drove it along the road and drew a brown strip; the blade never moved and the ground never changed. | js/roadworks.js:743-746 (`rwPass(t, 'grader', 'graded', …)`), js/roadworks.js:678-695 (`rwPass` only drives). | Fixed: js/grading.js (see REPORT.md). |
| F4 | Medium | Riding a vehicle had no cab: nothing to see through his eyes but a wheel on a few models; the truck's wheel sits 1.2 units above the seat, out of his reach, so his hands stretch for it. | js/gearmodels.js:116-120 (wheel at y 2.15, seat y 0.95), js/vehicles.js:276. | Fixed for all kinds by js/cabs.js (wheel moved into reach, levers, pedals, dials, screen). |
| F5 | Low | Road works' cleared, graded and subgrade strips render almost white: `rwMat` gives every textured stage a white base colour, but the soil texture is greyscale (only the gravel texture carries its own colour), so soil reads as pale grey. | js/roadworks.js:1027-1031 (old), js/materials.js:755-758 (soil drawn in greys). Seen in the grader test screenshots before the fix. | Fixed: only the gravel stages get the white base. |

## Open (not fixed)

| # | Sev | What | Evidence |
|---|-----|------|----------|
| 1 | High | **A new road job almost never starts.** `rwRouteOk` rejects any line that passes a tree (`pointBlocked`), and in the current valley nearly every straight 13-22 m line does. `rwPickRoute` returned null 15/15 times; of 200 random candidate lines 128 failed on a tree, 39 on slope, 26 too far south, 7 off limits, 0 passed. An AI "road" decision with its own coordinates falls back to the same picker and silently does nothing. The clear step's dozer would be the natural thing to fell those trees. | js/roadworks.js:400-416, 417-425, 981-990, 1135. Probe in the page (fresh world). |
| 2 | Medium | The bulldozer's clear step does not clear: the blade (`userData.blade`) is never moved by any code, no trees, turf or topsoil are removed, the ground does not change; only the road strip turns brown. | js/roadworks.js:739-742, 210-235; grep: nothing outside the model reads `userData.blade` for the dozer. Next in the rollout (same pattern as the grader). |
| 3 | Medium | Soil and tandem rollers only drive: no vibration, the drum rolls but nothing is compacted or changes (the stage colour changes). | js/roadworks.js:783-786, 816-818, 859-862. |
| 4 | Medium | The asphalt paver's screed and hopper never move and no mix flows; the "hot" strip appears behind it. | js/roadworks.js:827-858; grep: `userData.screed` is never read. |
| 5 | Medium | The excavator "digs" the road's side ditches by driving past them; the boom does not move there (it only moves in `haulDirt`). | js/roadworks.js:750-758 vs js/vehicles.js:573-587. |
| 6 | Medium | Farm machines have no movable hitch/PTO/header parts in their models (`userData.hitch`, `pto`, `header` do not exist), so the cab levers for them (js/cabs.js) never move; only the combine's reel turns. Needs the model parts first (rollout). | js/farmmodels.js (no such userData), js/farm.js:230. |
| 7 | Low | Skin shop: "Buy" with the mock payment provider only shows "Payments coming soon", and the sheet's text reads "Looks he already has stay his." (garbled). A dead end for players. | js/skins.js:1111-1112, js/skinsui.js:168. |
| 8 | Low | `scatterApplyLevel` is called but never defined. Harmless today (scatter.js reads the level live each update) but dead code. | js/look.js:462; static check. |
| 9 | Low | Phase-1 cab specs for bikes, snowmobiles, boats and aircraft are generic: a second set of handlebars is added next to the model's own, the balloon/heli/plane controls are basic. Rollout item. | js/cabs.js CAB_SPECS. |
| 10 | Info | Known open items carried from earlier reports (not re-checked here): real-GPU/laptop/phone frame rates never measured; Windows app on r187 not run; farm stage 2 beef-steer path and orchard spray never reached in a run; lane not in KELO_ROADS. | .claude/tasks.md |

## Checks that found nothing
- Every `<button id>` in index.html is referenced from js/ (no unbound buttons).
- No duplicate top-level names across js/*.js (the project's own check).
- No TODO/FIXME left in game code except the placeholder NetNode project template (js/main.js:1074, intentional).
