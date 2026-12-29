# Every job #1 (2026-12-29), branch fix/every-job (from trial/update4c 0b54cabf5, a00f0be merged in). For update 4, NOT live. No PR, no AI lines
Job: the 22 garage: entries of scripts/all-jobs.cjs that were not true on 42d5e53 (first round: .claude/handoffs/trial-update4c/drive-42d5e53.json). The rest of the entries is Join #8's.
Live here = origin/main, last js commit 4246a16 (the clone is shallow, 07e3465c is not in it). LA on, seed 7, one play each.
## Result: all 22 play to their end alone
20 were only cut off at 900 s; tires pickup and battery KX308 were false behind another entry in a group. 'running' at an engine is its good end in this list (up to the parts washer he leaves on); the whole engine is garage to the end:engine, not played here.
| entry | now | s | he touches s | vehicles |
|---|---|---|---|---|
| tires pickup / truck / mixer / wrecker / mountain bike | true | 614 / 817 / 928 / 817 / 663 | 0.03 / 0.7 / 0.38 / 0 / 0.1 | 0 |
| brakes pickup / truck / mixer / wrecker / mountain bike | true | 923 / 1122 / 1233 / 1123 / 943 | 0 / 0.63 / 0.38 / 0 / 0 | 0 |
| oil truck / mixer / wrecker | true | 970 / 928 / 926 | 1.23 / 1.11 / 1.03 | 0 |
| hydraulics dump truck / wrecker | true | 980 / 956 | 1.57 / 0.47 | 0 |
| engine pickup / truck / KX308 / mixer / wrecker / mountain bike | running | 1475 / 1487 / 1460 / 1630 / 1508 / 1467 | 0.03 / 0.46 / 0 / 0.28 / 0 / 0.03 | 0 |
| battery KX308 | true alone | 546 | 0 | 0 |
No single touch is over 0.33 s. Live beside, played for two only: hydraulics dump truck true 983 s, he 4.85; oil wrecker true 996 s, he 23.98.
Not replayed after the later cures: brakes, engines, mixer's oil, hydraulics wrecker (its refill was, 0 s) and the tires except pickup.
Over 900 s and why (work, not walking): brakes 15 + 5 game min, oil and hydraulics his own steps, engine 0.7 h up to the washer. The coordinator: fine.
## Cured
1. Tire change 45 game min, now 10 as docs/JOB_TIMES.md says (js/machines.js WS_CYCLES.garage): 1662 to 614 s.
2. A bicycle wore an engine and oil, he rebuilt a mountain bike's engine: js/garage.js garageNoEngine, js/maintenance.js maintServiceLines. An old save's bicycle loses them without an error (test). Entries engine / oil / battery mountain bike leave the list.
3. Dump truck's refill, he 34.6 s in one go in the oil dolly's lever: he was sent into the gap behind the cab and drifted there (js/skins.js skinStepBack keeps his head clear). js/oilchange.js oilSpec S.fill (outside the body), OIL_DOLLY_BY. Picture: every-job/refill-dump-truck.jpg.
4. Wrecker's side 0.6 s: garageStepTo tried 0.525 from a machine's side first, though 0.6 was measured as the least: GARAGE_SIDE_LEAST.
## Open
BUG-673 (Driving #74): battery KX308 straight after brakes KX308 is false: a planned manoeuvre puts it 4 cm into the parked dump truck and then no plan may start. Live false too. Play: XJ=.claude/handoffs/every-job/after.js node scripts/all-jobs.cjs --la 1 --trace 1 --group 2 --only '^(garage:brakes KX308 excavator|probe:battery after)$' --site <build> --out <dir>.
Seen, without a number: on the four-post lift he touches the runway at the mountain bike's frame weld and oil change (first round: 1.8 and 3.1 s); the oil entry is gone, the frame weld was not looked at. A bicycle's tires, brakes and frame are still done on a car's lift.
Next part, if the coordinator gives it: garage and Workshop jobs in PAIRS, B straight after A.
## Tests
On the merge: affected tests 121 of 121 files (base origin/trial/update4c), syntax, both builds, smoke 172 models, 0 page errors, 0 local 4xx. Not run: the full npm test, an old save in the browser.
## Tools
scripts/all-jobs.cjs --trace 1: what fills the time, by his title, and what he said when and where. XJ=<file.js>: own plays beside the list. A run that is stopped writes PAGE entries: take them out before going on.
every-job/: hyd.js (the refill alone), map.js (where he can stand), who.js (which code moves him), obj.js (what he is in), after.js and pair.js (one job after another), film.cjs, res.py, waitn.sh.
