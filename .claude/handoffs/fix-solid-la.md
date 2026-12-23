Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/farm-meadow (from fix/solid-la 4699e98, base trial/seventyeighth 0c28960b; trial/seventyninth is NOT in it: its road part made every frame slower and was taken back). Main measured at 54cfb98c.
## Next: BUG-265, before everything else, the update waits for it. NOTHING of it is built
Jeremiah, passed on by the coordinator 2026-12-23: "The whole farm should be on flat meadow". The coordinator's order:
1. farmSurveySite (js/farmland.js:199): count the climb over lane + the farm's own bank (FARM_BLEND 30 u); east taken (level 2.9), west no candidate any more, for new farms. The site graded flat as designed, its lane drivable by hauler, combine and forklift.
2. Old saves with the west farm move to the meadows once, on loading, in the way of js/sitemigrate.js, own stamp: everything at the same place within the farm (buildings, fields and crop stages, animals, machines, parked vehicles, stock, fences, half-done land work, open jobs and orders); no money or work lost; nothing left on the mountain, the hill natural with its trees; a plain diary line; he himself and any trip under way there put right; a farm surveyed but not begun too.
3. What stands on the meadow in old saves (own builds, trees, parked vehicles, shore, snow turn-back): say what gives way and how.
4. Proof: tests; old saves live (west finished, west half built, surveyed only, no farm, east untouched); m7a, m7b (on the meadows), m7c and the farm year with 0 s in things, all delivered; pictures of farm and bare mountain, before and after, looked at first, for Jeremiah.
Leads (read, not tried): the west site is a MIRROR (farmWorld / farmLocalOf, js/farmland.js:50 to 58: x runs from maxX), so siteMigrate's dx, dz is right only for the same id. Each stored spot goes world -> local by the old site -> world by the new, headings mirrored as well. Field rects, animals' a.x / a.z and vehicles are stored in world units. Gate 3 m in at the west, 10 m at the east (farmGateM). Every `'west'` in js/farm*.js, js/seasons.js, js/matterstate.js, js/realism.js. The lane's z window -142 to -90 (farmland.js:155) misses both lanes; at the east the ground is the same with and without it. BUG-265-plan.md beside this has the figures; its mountain lane is dropped.
## After it
5. yardWalk (scripts/solid-parts-out.cjs) sets him down in door frames of the yard's halls (48.6,-112; 92.3,-114): 5.3 of the 8.8 s at home. 6. Last touches: orchard post 376.8,-220 (7.5 cm), barn corners 415,-94.5 and 385,-98/-107, station steps 121.7,-28, coaster ramp (5 cm).
## Done, main / branch, one checker version each time
- LA, 50 parts (64c809f): finished 99 / 99 of 101, he 172.6 / 5.0 s in things, people standing 3253 / 0 s. Farm, yard, quarry, built, boarding, winter, 53 parts: finished 600 of 618 / 618 of 637, he 146.6 / 8.8 s.
- e17f11b, 10 parts (hauler west, boarding, farm chores, winter day, pier, one LA walk): he 79.2 / 1.3 s, vehicles 186.2 / 8.8 s, all of the 8.8 in m7b; 0 page errors. m7b: main delivers 2, here 0.
- Pier: floors under his feet, out of the gondola by its opening, round the wheel: 0 s there. BUG-264: 26 of 26 ways by the east gate. The scooter's dock: cured by Driving.
- BUG-257: herd out 228 s, in 215 s; main gives up after 312 s, WITHOUT a calf in the herd too. The calf's pace (test) is one cause; what else held main's herd is not isolated.
- Frame time against trial/seventythird, High: LA about +1 % (order swapped; +2.3 % as second build, +0.3 % as first), town -0.6 %. Low, LA: -2.4 %, one run. Medium not measured.
- Gates on 34b52e4, clean checkout: 3494 of 3494, both builds, smoke, old saves at home and in LA. On trial/seventyninth the coordinator runs them. Three farm stops inside the barn and the shed taken out of the checker; the kelo-cab wait on a still clock (162 of 162).
## Commands (.claude/handoffs/fix-solid-la/)
- One spot: node dbg.cjs <_site> <play.js> [la|east|west] (names step, wait, F, site, X are taken)
- Main and branch: S=<scratch> bash both.sh <tag> <list, a part a line> <site> 4; cmp.cjs <main> <branch>; places.cjs <folder>. A run stopped half way leaves cut-off json files: delete them.
- Frame time with LA: perf-same-la.cjs beside the scripts of fix/solid-world2; four browsers at most, draws alike, order swapped
