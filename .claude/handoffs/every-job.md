# Every job #1 (2026-12-29), branch fix/every-job from trial/update4c 0b54cabf5. No PR, no AI lines
Job: the garage: entries of scripts/all-jobs.cjs that were not true on 42d5e53 (first round: .claude/handoffs/trial-update4c/drive-42d5e53.json), 22 of them; the rest of the entries is Join #8's.
Live here = origin/main (last js commit 4246a16; the clone is shallow, 07e3465c is not in it). LA on, seed 7.
## Tool
scripts/all-jobs.cjs --trace 1: results.json holds by entry what fills the time, by his title (on foot, at the wheel, standing, metres), and the line of what he said when and where.
A run that is stopped writes PAGE entries: take them out of results.json before going on.
## Cured (tests written, see "Tests" for what ran)
1. Tire change: 45 game min at the tire changer (1350 s of 1662), the table's value is 10 (docs/JOB_TIMES.md, "garage tyres 10"; brakes, engine, weld, battery had theirs). js/machines.js WS_CYCLES.garage.
2. A bicycle wore an engine and oil, and he would pull and rebuild a mountain bike's engine: js/garage.js garageNoEngine, js/maintenance.js maintServiceLines. The entries garage:engine/oil/battery mountain bike leave the list with it.
3. (being played) Hydraulic refill at the dump truck: he was sent into the gap behind the cab and stood 35 s in the oil dolly. js/oilchange.js oilSpec S.fill, oilDollyFill.
## Open
battery KX308 straight after brakes KX308: false every time (136.7 s, he cannot back it to the hall's back door); battery after battery works. Probe: XJ=.claude/handoffs/every-job/pair.js --only '^probe:pair'.
Oil change at the wrecker: he 0.6 s at (83.5,-127.9). tires truck and mixer. Live beside: only the refill, the wrecker's oil change and the pair.
Merge trial/update4c before closing (seven tests "the board line's ways on floor 1" fail on the base, cured there).
## First play of the 22, each alone, LA on, seed 7, touches on (build 0b54cabf5 with the tire change cured, tires pickup without it)
All played true or, for engine, 'running' (up to the parts washer he leaves on: its good end). Seconds: brakes pickup 923, truck 1122, mixer 1233, wrecker 1123, bike 943; oil truck 957, mixer 928, wrecker 929; hydraulics truck 988, wrecker 956; engine pickup 1475, truck 1487, KX308 1460, mixer 1630, wrecker 1508, bike 1467; battery KX308 546; tires pickup 1662 (now 614), wrecker 817, bike 663.
## Tests
Not run yet as a whole.
