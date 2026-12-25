Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Update 4 join #2 (2026-12-25), branch trial/update4b (from trial/update4 ea669062). No PR, no AI lines
Live = main 7646c03f. In it besides the join: fix/solid-vehicles29 8c5407f, fix/play-finds 54ec6f6d, fix/la-surf9 173f8a9a, fix/solid-vehicles30 de5b55ec. All plays: High's checker, seed 7, one play each unless said.
## Done
1. Paver's haul to (72,-140) and home: true / true with and without LA (seeds 7 and 11 on bd7367a, seed 7 again on the last bays, 43549c5's; the two seeds play alike to the second). Machine Park now: grader 51.9, dozer 59.75, truck 73.6, excavator 81.4, compactor -34.5 (js/machinepark.js, machineParkV 6). Why: x 62.4 to 71 free for the jaw crusher's way, the lane behind the row (z -169.6) free from x 70 on for the paver's let-down, x -17.5 and -26 free for its loading with LA. js/lowloader.js: the way is looked at along the run-in too (goal.on), loading places it does not get on from come last (spare), a machine let down beside a taken place counts as there (llBesideTaken).
2. The 20-part table beside live, with and without LA: no trip lost, vehicles in things 0.06 s / 0.06 s, he 0 s live / 0.09 s and 0.26 s with LA, page errors 0. Cured on the way: the recovery truck stopped 4.02 u from its bay, 4 counts (js/vehicles.js driveNearUnposed).
   Which build: 22 of the 40 plays of the join on 43549c5, 18 (pickup, dozer, tractor, tows, hall, fuel, boat) on a93669a.
3. Garage with LA: tires truck true 1868 s, brakes truck true 1215 s (43549c5). Pickup's tow with LA: v6 of the table, a93669a.
4. Old saves of live (43549c5): parked, with the paver on the low-loader, and out driving the grader: money 4321 kept, no vehicle lost, 0 page errors, every machine at its new bay from the first picture on. JOB=drive|haul scripts/live-old-save-park.cjs. A machine on the deck lifts 1.7 u some seconds after the load: live does it too, not cured.
5. Quarry step 5 without LA: true at the 2nd try, 2504 s (43549c5).
6. Parked vehicles drawn joined (js/vehicleparked.js): the switch as he comes near changes at most 207 of 230,400 dots, single edge dots; dozer and combine were not joined while measured. scripts/parked-same.cjs.
7. Frame time beside live, on the last game code, each pair in both orders, one round (ft.sh): High, Balanced, Low, 12 and 22 h, town, quarry, LA street: -3.8 to +1.9 %. The highest: Balanced town noon +1.9 (single runs +5.0 and -1.3), Balanced quarry 22 h +1.9. One run alone swings by 2.5 % on live against itself: never judge by one order.
8. build:web and build:site ready, smoke 168 real models, 0 page errors, 0 local 4xx. Affected tests (511 files, base ea669062): 4770 of 4771.
## Open, in this order
1. RED TEST, tests/skin-cab.test.js balloon.glb: the long pull of the blast valve (e1eba6a, came with fix/solid-vehicles30, red there by itself) goes through the heads of 7 skins, up to 8.3 cm (Spark's ear). Driving's to cure, not touched here.
2. BUG-562 Quarry step 5 WITH LA (live has the cause too): never set up. (a) The jaw crusher's place (135,-95) lay in the railing of the road over the railway: with LA it is (150,-75) now, js/quarrymachines.js QM_PARK_LA, old one moved at load. (b) STILL FAILS: from there it stands and plans for good, every 1.5 s "edge-route" gate (87.4,-75), straight west over the railway, to the loading place (78,-75). From (135,-95) the driving chose "road-chain" over the bridge. Next: why no road-chain from (150,-75) (js/driving.js), or a loading place east of the railway. Probe cp.js, play q5S (q5.l with n7, LA 1).
   With the LA flag off but its world there (the tool's fault, below) the crusher got to the quarry and the empty rig stuck at (-249,-175) on the way home: may come next.
3. Every "with LA" result of a job through jt.cjs or all-jobs.cjs before a93669a was played with LA's world but the LA flag OFF: all-jobs-list.cjs prepare() cleared it. Cured in scripts/ (e.g. GT, GB here were played again; the trip parts v*, drive*, x4 were never touched by it).
4. BUG-563 (live too) a machine on the low-loader's deck lifts 1.7 u, 5 to 33 s after a save is loaded.
5. Tows from (20,-30) and (40,-28): not begun (live fails). Old save with an own LA crusher: only the unit test, not played.
6. Not played after the last commit (js/quarrymachines.js only): the table, the old saves.
## Not run
Full npm test. More than one round of frame time. The grader's trip to (60,-120), the bikes, the dark sliver by the weighbridge.
## Tools (.claude/handoffs/trial-update4b/)
trial-update4/setup.sh now also copies pc-*.cjs (without them every play of the table ends at once with "Cannot find module"; tab2.py says "cut 20"). ly.cjs + ly.sh: the paver's loading and let-down place for several bay layouts in a minute, LAY='kind,x,z,r+kind,x,z,r;...' DROP=1. hv.sh: the haul, seeds 7 and 11, both LA. ft.sh <scratch> <build> <rounds>: 45 min a round, alone.
