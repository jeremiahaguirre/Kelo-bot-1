# Handoff: fix/std-vehicles2 (2026-12-15, second machine)
Follow GEMINI.md section 3 (Blender rules, no vehicles in the home town) and 4.3/4.5. Commit as jeremiahaguirre, no AI lines, small commits, never main/tags.
Branch = main d1d60da merged (8dec4db) + no-snap e6cebe0 + the work below. Other branches: fix/fuel-real a427bf2, fix/std-no-snap 1380e6a (both have main d1d60da).

## Done this round
- a2cb094 + d18577d turn routine: js/manoeuvre.js manLoop (forward Dubins loop at turnR, dubinsWords + manDubinsCCC RLR/LRL, footprint + MAN_LOOP_PAD 0.4 u, optional 1.6 u reverse at the end), manRouteTarget; manConsider tries manLoop before manPlan (bay and route); driving.js skips the turn spot when a loop fits; drvLegBodyBlocked (whole body, DRV_LEG_PAD then bare body, never on into contact), stuck flips -> 'leg-margin-off' then walkGiveUp. tests/turn-loop.test.js 6 (fail before); driving-unchanged still matches the golden. test:affected 59 files passed (before d18577d).
- 348c1a5 stuck spots: drvStuckAt/drvStuckSpots (driving.js): the planner keeps routes 1.6 u off where the front was stopped (60 s), 3rd stop at a spot -> walkGiveUp('stuck-at-edge'). 2 tests (fail before). test:affected 59 files passed.
- fix/fuel-real eec6ec5: fuelMigrateJetFuel (knowhow.js, on load), avgas in itemuse fuel regex; tests in fuel-real.test.js (7 pass; 2 fail before). Main merged; test:affected 22 files passed; pushed.
- fix/std-no-snap: main merged (1380e6a), test:affected 35 files passed, pushed. Nothing else changed.

## Live proof (scratchpad probe qa/turnout2.js, from qa-results-workshop yarddrive.js; may be gone)
Pickup in yard bay (21.4,-4.6) with the 5 other YARD_SLOTS filled, drive to (8,-150) and back:
- base 8dec4db: out ok but 2,091 footprint hits (through a parked boat trailer from frame 1); back fails: stop-slope/back-off loop at (26.3,-8.9).
- d18577d: no loop fits (loop-none), manPlan fails, legs give up after margin-off -> out false; back: same slope loop.
- 348c1a5: return leg now OK (back in the bay at 21.7,-4.9). Outbound still false: after the boxed-in turn gives up (turn-gave-up:4), the route heads EAST, stop-building at (64.7,2.5), stuck-gave-up; 206 frames inside the town box and 'water' hits at (16.9,-19.5) (check the probe's water test before trusting it). Pre-fix outbound reached (8.5,-150) with 0 town frames, by clipping the trailer.
Open: (0) why the outbound re-route after a give-up goes east / through town (trace drvLastRoute + pathPassRoute). (1) yard: with every bay filled the pickup has no clear way out at real size (bays 3.4 u apart, pickup 2.7 u wide): check whether the bay rows/aisle need widening (workshop/buildings owners) or manPlan needs a bigger budget only here. (2) the slope loop at (26.3,-8.9) is fixed by 348c1a5 (live).

## Next (coordinator order)
1. Above two items, then the pit/haul pass (handoff item 2: 4 loads tipped, disposed true, excavator by low-loader).
2. no-snap haul/vehicle reruns need the pit fix (only on vehicles2; cherry-pick of 180226e conflicts on lowloader.js) and use dump truck + excavator, which are held for the vehicles-models machine: coordinator to decide (run on vehicles2 after the models land?).
3. Town rule (after the buildings layout commit). Note: the harness haul dig (12,-14) and the pit (~20,-9) are inside sitedata town box (x -24.5..19, z -20.5..7.8) or on its edge.

## Commands
`npm run test:affected`; `node --test tests/turn-loop.test.js tests/driving-unchanged.test.js`; probe: `OUT=<dir> KELO_ROOT=<repo> node turnout2.js` (needs lib.js from qa-results-workshop qa/workshop-audit/lib.js).
