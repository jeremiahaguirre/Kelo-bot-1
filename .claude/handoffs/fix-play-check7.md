# fix/play-check7 (Play check #7): the last round of part 1

Table of every job: fix-play-check7/table.md (seconds on the game's clock, one play each unless said). A = trial a9980ed8db5d9b1a01c782396a5f55399c068ae1, B = 2fd87746c8f588376db6bb0a836cfdd97664b05d, C = 1edc399553e4df0cd746ea7b1c084b8cde3abd08, D = 0c64b632a8722ac634bca76eb6245c04198c0f8e. Main compared = 58f2e90c's code (2695869a).

Nothing that works on main is known to be lost.
- First half (97): on LOW, sha A; not repeated on High. solarBringHome fails (BUG-364, on main too). Six had only been counted and were played anew on High.
- Other half without mega, mower, blower (Play check #8 has them): done on High, but farmHaulSupplies (main too; since then on foot, done). Paving 2616 s; main gives up after 1360 s.
- garage:* really played for the first time (the checker took "waiting-parts" for good): 10 of 11 done. OPEN: the pickup's engine was still at it at my limit of 6000 s: he left it in the parts washer, came back and went on, at the limit at "New gaskets, engine back in, 8 min left": it goes on, its very end was not seen. Main not played.
- Main's times: 17 of the 35 slow jobs played on both, none takes twice main's time (crate by forklift and watering fail on main, not on the trial); the other 18 were not played on main (stopped, usage).

Old saves of main:
- Airplane, cylinder cart, pickup before the door, forklift by the trestles: good. An airplane in bays 3 and 4 takes off inside the building, on main too (js/assembly.js hangarExitFor, planeRunwayDir take the door to be south).
- Garage hall's back door: truck in mid tire change (no LA) goes on in bay 2, out and home; vehicles standing in the hall, with and without LA: load, touch nothing. Main could make no other save in mid job. Winter and night: snow clear, truck in and out, doors shut after him; the roll-up doors go up and down while he walks about inside (184 changes noted in one oil change; the sensor's rule is main's).
- The excavator does not drive home from (60,-104): canDriveThere says no, on main too.

Cures: BUG-442 (parcels counted twice after a reload) 5f458767407566e91ea5a684fc76d9ca5e5ea347, live. BUG-452 (empty vehicle driven to the pump for ever) cda4f34c0b903cfd4d176e0a79a9515df22b25ad for main, unused: the trial has its own (BUG-297); test bd24ca7cae87c75157c17271a7b96f1d79b16b49.

NOT DONE: a day and a night by himself on an old save, main beside it, High and Low (part 4 of the round); main's 18 times; the engine's end.

Tools: scripts/play-check.cjs --stop ends with --do. In fix-play-check7/: plane-save.js and hall-save.js (make old saves on main with --keep), hall-load.js, hall-winter-night.js, farm-mail.js (lists sent by the menu's own buttons, CUT = a reload in the middle), farm-haul-own-life.js, fuel-loop.js, follow-log.cjs (copy into scripts/; --level, --pre route-notes.js, --eval around-goal.js).
Beware: this clone is shallow, merging main needs a full one (git clone --filter=blob:none). A killed all-jobs run leaves "PAGE" results that count as played: delete them from results.json before going on.
