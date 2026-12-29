# Every job #1 (2026-12-29), branch fix/every-job from trial/update4c 0b54cabf5. No PR, no AI lines
Job: the garage: entries of scripts/all-jobs.cjs that were not true on 42d5e53 (first round: .claude/handoffs/trial-update4c/drive-42d5e53.json), 22 of them; the rest of the entries is Join #8's.
Live here = origin/main (last js commit 4246a16; the clone is shallow, 07e3465c is not in it). LA on, seed 7.
## Tool
scripts/all-jobs.cjs --trace 1: results.json holds by entry what fills the time, by his title (on foot, at the wheel, standing, metres), and the line of what he said when and where.
A run that is stopped writes PAGE entries: take them out of results.json before going on.
## Cured (tests written, see "Tests" for what ran)
1. Tire change: 45 game min at the tire changer (1350 s of 1662), the table's value is 10 (docs/JOB_TIMES.md, "garage tyres 10"; brakes, engine, weld, battery had theirs). js/machines.js WS_CYCLES.garage.
2. A bicycle wore an engine and oil, and he would pull and rebuild a mountain bike's engine: js/garage.js garageNoEngine, js/maintenance.js maintServiceLines. The entries garage:engine/oil/battery mountain bike leave the list with it.
## Tests
Not run yet as a whole.
