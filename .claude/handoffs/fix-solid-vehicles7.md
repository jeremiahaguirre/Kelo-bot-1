Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving #37 (2026-12-23), branch fix/solid-vehicles7 (holds the part 2 work of fix/solid-vehicles6, all commits below, trial/eightythird 0f3d4e39)
- FOR PART 1, one commit each:
  - e5373415, joined as 25380ea8: BUG-407. The excavator's cab door opened on him (his place at the drain plug is the boarding spot, js/boarding.js boardWorkedOn) and he stands 18 cm further out (js/oilchange.js OIL_SIDE). 6 of 6 jobs end, with LA and without. Bulldozer, both rollers, paver: one job each ends, without LA.
  - d834a53b, joined: BUG-419. Beyond the grid a machine stays on the way it chose (js/driving.js drvWideSame, note `wide-same`). Compact tractor parks in 74 s, before not in 200 s. One turn of about 35 s between the rows is left.
  - 76519d1d, checker only: BUG-435 was no loss. scripts/all-jobs-list.cjs had parked the combine in the grain truck's bay.
  - 51c02523 on 0f3d4e39: BUG-445. The column lifts' console stood in bay 2's lane. m4a to m4j all end without LA (Low); with LA combine true, grader false as on main. Reported, not joined when this was written.
- PART 2, only on this branch: BUG-406, he rolls the four column lifts himself by a bar on each (js/garagehall.js hallColumnsPush, js/oilchange.js oilRoll with `free`). Played once: dump truck, the oil change itself skipped, 43 s each way, hands within 1 cm, 0 touches; test in tests/oil-change.test.js. NOT done: a whole job, tyres and brakes, LA, a reload in mid job, the trailer visit (js/workshopnorth.js, still by themselves), his reached tests.
- 54 trips on High, 7cfcef74, first seed, both ways: all played. Not ending: the known list of fix-solid-vehicles6.md and v2b home without LA (BUG-444). Main on High confirmed only for v7 with LA, v5b, v2b (none of its three ends); the rest and the second seed: Trips on High #1 (session_014qc4kG3RitRXaxFKYedJ77).
- Farm vehicles to the gate and back (farmall.js), High, one run: trial 5 of 5 both ways; main fails big tractor out, combine out, compact home. Grain haul true twice, but the two runs were identical.
## Next
1. BUG-444: wrecker home (v2b, no LA, High and Low) gives up at (78.3,-105.6), held at (73.9,-112.9) in a manoeuvre. Near that point stands the garage hall's front corner (obstacle (74.1,-114) r 0.5; hold.play lists it); that this is what holds it is likely, not proven. The same on 25380ea8.
2. BUG-441: the farm's grain truck is drawn as an ornament 1 u long, on main too: "... box and roll tarp" is read as a list of two (js/items3d.js splitItemList). The patch in the folder (one marker, `whole`) makes it 14.4 x 4.7 u; with it, from the gate to its bay true in 34 s. To do: whole haul, loading at the bin, tipping, seat and doors, BUG-440, old saves, a picture before and after for Jeremiah.
3. BUG-408 low-loader (24.6 u long, hall 23.5): serviced in the yard, or the tractor alone. Not begun.
4. BUG-413: the mixer clips a flat strip, 7.99 x 2.1 u, top 0.25, at (30.5,-4.6) on its way to (30,-8): 0.2 s.
5. He leans into three floor machines: tandem roller 3.4 cm 37 s, paver 5.6 cm 14 s, soil roller 7.9 cm 6 s. He brushes the drain pan as he passes.
6. From others, not looked at: the combine shuffles at the open farm gate (339,-22) up to 160 s; the compact tractor turns 0.25 rad every 10 s in the last metre before the coupling point (about 200 s of `farm:field cultivate`); e6c2c849 (BUG-430) changes js/vehicles.js waitForDriveArrival; BUG-422 the hall's doors (2ad4d484); the parts washer moves to x 13 (fix/machine-looks8).
7. A tow into the hall, the paver that does not move (v4b), and the open list of fix-solid-vehicles6.md.
## Commands (folder fix-solid-vehicles7)
- Hall job with hand distances and door: put h.play before probes/job.play, run probes/probe.cjs with GAME=2500 ARG='{"fleet":["Excavator"],"day":200,"jobs":[["Excavator","hydraulics"]]}', about 4 minutes. `at` is [x,z,rot]. Tracked machines go by low-loader when far off: start them at [86,-104,0].
- Farm: copy follow-high.cjs into scripts/, then node scripts/follow-high.cjs --site _site --out <dir> --runfile <file.js> --prep farm --key x --cap 1200 (High; SEED=2).
- Trips on High: scripts/solid-check.cjs sets 'fast' itself; I patched a copy to read LEVEL.
- Never build into a _site that a run is reading: copy it first. More than 4 pages at once made everything slower.
