Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving #38 (2026-12-23), branch fix/solid-vehicles8 (trial/eightyfourth 45d19cf8 merged in, so part 2 plus the list below)
- 1bd559a3 (on trial/eightythird 41ae8214; coordinator: for part 2): after a hold, the step back was refused in the frame its way was found in and the way looked for again for good (js/vehiclesolid.js `keep`). Cures BUG-444: v2b, no LA, High: held once at (73.9,-112.9), home in 98 s; main 20039905 loses all three legs. Whether VS_GRAIN alone would have done it was not separated.
- BUG-448 itself is Play check #8's (b47df670), read, fine.
- a905fd6e: parked in the way.
  - BUG-432: with the airplane on the helipad the helicopter overflowed to before bay 1. Now beside its pad (194,-193). Dump truck through the hall: in, out by the back door, home.
  - BUG-343: the screen plant lay across Pass Road, the crusher on the LA railway's line (0.0 u). Now (160,-115) and (135,-95), older saves' are moved.
  - BUG-364: solarBringHome led through the yard's west bay, where the pickup stands. Home in 42 s, once, without LA.
- BUG-406 joined (the column lifts rolled by hand). Its reached tests on 2c1b5928: 1925 pass, 0 fail. Not played: whole job, LA, reload in mid job, trailer visit.
## Looked at, for ticks (High, no LA, day 200 or 22 December, one run each)
- BUG-263, 290: v1a, v1b, v4d home are true (the cure was in part 2 already). The skateboard was not tried.
- BUG-283: true now: dump truck home, pickup home, bike home, mixer to (30,-8) in drive2. False: mixer (v5b) and wrecker to (30,-8), a made-up goal in the hangar's open front; paver (v4b), excavator (drive2) say no at once; with the low-loader in the fleet the excavator is not refused at once (its haul was not played to the end). Bike to (-10,6) and (-20,6): turn-gave-up at (5.7,-6.7).
- BUG-408: the game never asks it: garageVehicles() leaves the low-loader out. Only the test did. Suggest a tick.
- BUG-413: the strip is the two wheel stops of the yard's bays, 9 cm high; a wheel rolls over one end for 0.2 s on the way to the hangar goal. Left alone.
- On the hangar's floor (drawn 0.17, the game's ground 0.05) a truck is drawn 7.5 cm down in it: js/vehicles.js wheelFloorAt knows roads only. The checker's touches of the wrecker there are the floor's painted lines.
## Next
1. BUG-362, and the plants' haul: the low-loader fetches the machine and stops short at the quarry, held at (-241.9,-160.1) by the edge of what is drawn at x -256..-222, z -169..-159 (a heap, by its place a stockpile; its name not read). Rig at (-241.7,-154.3). Its way there is planned too near it. qmSetUp('crusher') with quarry stage 3 shows it in 84 s.
2. BUG-279, 288: off the map a pickup sent 8 u back plans rig-loop (33 u) again and again (js/rigplan.js:295): at (-60,-60) not there in 75 s. Not begun.
3. BUG-337, 267 not looked at. BUG-454 is not in the notes I had: ask the coordinator.
4. The low-loader with the screen plant after the crusher has gone: not played. LA with the plants' new places: not played.
## Quick tools (folder fix-solid-vehicles8)
- Copy live.cjs, pc-jobs.cjs, pc-list.cjs into scripts/, `mkdir /tmp/q`, `[PREP=quarry DAY=200] node scripts/live.cjs <_site> a 0 &` keeps a page open (last argument 1: every landmark); `ask.sh a file.js` runs a script body in it and prints the answer: seconds instead of a minute each. Begin the script with lib.js (V, JOB, FREE). Never `await free()` there: the clock stands still between questions, use FREE.
- `// fresh` as first line opens a new page. `touch /tmp/q/a.stop` ends it.
## Tests
- 212 affected test files against trial/eightyfourth 45d19cf8, on a905fd6e with the new test: 1919 of 1920; the one was tests/quarry-machines.test.js with the plants' old places written in it, corrected, 5 of 5 after. NOT run: npm test whole, build:web, the 54 trips, LA, an old save in the browser.
## After the handoff
- ce952a98486e3eadb3a6c4ac5d2d1db3ea52576f, directly on trial/eightythird 04406850, for part 1: v4d with every landmark, bike to (-10,6). Not VS_GRAIN, not 1bd559a3 (bisected, four builds). onPierFoot is asked for parking only; it changed where the bike starts, and so its way: into a passage 1.5 u wide between two houses, no room to turn in. drvWayRound (js/driving.js): shut for a minute, planned round, twice at most. There in 58 s, High, seeds 7 and 11, and with LA on seed 7; main stops about 15 u short. Affected tests: 59 files, 576 pass. NOT played: the other 53 trips. Every ride that had no room to turn tries a way round now.
