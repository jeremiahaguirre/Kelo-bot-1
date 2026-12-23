# fix/la-touches (LA touches #1, 2026-12-23)

Base: trial/eightythird 888cd09a. The checker is scripts/solid-check.cjs of fix/solid-world9 (`LEVEL=high`).

## Done
| Commit | What | For |
|---|---|---|
| 1b91f09 | Solid world #11's 92df01e8: a driver looks along his curve for the car ahead (BUG-433) | part 1 |
| 46d222c | A car and a walker waited for each other for good and the street filled up (js/lacrowd.js `laStepRoundCar`; test in tests/la-rules.test.js) | part 1 |
| ede86e6, cafef7e | No bench before a shop's or the showroom's door (BUG-459): it is solid now and kept him from Pacific Motors' door | part 1 |
| 164eee5 | No two walkers begin on one spot: two of the 325 points of the ways lie in one place at the pier (part of BUG-451, on main too) | update 3 |

The coordinator says the first four are in trial/eightythird (cherry-picked there, so other shas).

## Measured
- The 18.5 s in latown2 (High, seed 23) were LA car 0 and car 2 in each other near 12088, 37. He touched nothing.
- Simulated hours, High: trial 2 of 6 seeds jammed; with 1b91f09 alone 3 of 5; with 46d222c 0 of 8, no car in a car, 31.5 to 31.6 crossings a minute (main 31.6). Low, 3 hours: no jam.
- The game itself, 150 s, High seeds 23, 1 to 4 and Low 23, on 46d222c: no touches.
- cafef7e, High, two seeds: 8 shops, lounge, star, a shortened office shift and 8 walks all end. He brushes one signal pole, 0.1 s, 5 and 7.5 cm (main, walks, one seed: 11.2 s in 30 things).
- 164eee5, High and Low, two seeds each (bikeRental, pacificSurf, lawalk7, lawalk8): no touches at all.
- Shop doors, High, one seed: open 1.00 as he goes in and out at sunsetThreads, brightByte, casaLuz, starLane, pacificSurf. At motors, beachGear and bikeRental he crosses none of the 8 doors in `W.polDoors`: not looked into. Main has no such doors.

## Not measured
- LA's frame time (Performance #9). The 32 activities on High ran on 46d222c, not again on cafef7e; no Low pass of all 32. The office shift at full length was not seen to its end. 46d222c was played on seed 23 once, not three times.

## Next
1. BUG-451, the rest: a15a782 (fix/solid-world9: signal poles, benches, bins, hydrants and shelters in his walking map) takes away the pole above. Seen once on High (lawalk6, default seed): a walker 11.8 cm in a wall-like piece of la-world for 0.5 s near 12080, -128. Then walkers in walkers over more seeds.
2. BUG-421: about 40 of the 84 wide merged meshes have something at his height (the coordinator's numbers, not checked here): solidWide with their real shapes, frame time looked at once.
3. LA's street at night.

## Probes (.claude/handoffs/fix-la-touches/)
`CHK=<checkout of the checker>/scripts`, default /home/user/chk/scripts; run from that checkout.
- stress.cjs `<name=site> <level> <seed> <minutes>`: the town without frames, an hour in about 35 s: overlaps, jams, crossings.
- cars.cjs `<name=site> <level> <seed> <seconds>`: the same in the game with the checker.
- lounge.cjs, doors.cjs, who.cjs `<site> <level>`: what blocks him at the showroom; how far the doors are open; who stands in whom at the start.
- pic.cjs `<site> <out.png>`: the car and the walker, staged. jam-trial-above-cure-below.png is its result.
