# fix/solid-world (Solid world #1; BUG-231, BUG-232), base trial/fiftyfifth
Done:
- Checker scripts/solid-check.cjs (runner, own clock), solid-page.js (measures, own triangle tree), solid-parts.cjs (what is played). `npm run build:site && LOG=1 node scripts/solid-check.cjs all out.json` (about 7 min; or parts by name). MAX=80 cuts long parts by the wall clock: compare main and branch only with the same version, parts and MAX.
- js/solid.js: index of drawn things (solidScan, solidNear, solidTriangles, onPut/onOut for js/vehiclesolid.js), solidFrame = the last check, once a frame in js/scene.js before he is drawn; solidTripWatch (step aside, new way, then the walk is rejected); solidPlanFrame + solidExtras (indoors), solidYardFrame (outdoors, worldObstacles with drawn: true, only on foot); solidArrival (his bed: beside it is there); solidLetOut (old save inside something).
- Marks: userData.solidPass = reason (object or material), solidDoor (a leaf), solidKept (hidden only for the camera). tests/solid.test.js also lists the files that write state.botPos: a new one fails.
- Found and cured on the way: house, storehouse, NetNode, post office doors only moved while drawn; cafe door never opened; wreath hung in the open doorway; Workshop stair rails across his way on floors 2 and 3; bed walk was unchecked.
Not mine, reported: js/electronics.js laserStep draws the kerf as a 63 cm black block (Electronics floor #8). It is most of what the checker still counts for him (about 249 s in part jobs1).
Open:
- Census over all floors at 0 is not proven: solid = drawn now holds by construction, scripts/solid-census.cjs still reads the old lists.
- routeInside still ends in a straight line when there is no way; the last check stops him in it, he says so. Climbing into vehicles goes through their doors (counted as "boarding", not in the totals). Shins on stair treads counted as "on stairs".
- Glass job (part jobs2) runs to its cycle; the farm by season, trips by plane and boat are not in the parts.
- vsMovingSolids() of js/vehiclesolid.js: ask it in solidAround once Driving #28 has pushed it.
Pitfalls: performance.now stands nearly still inside a frame on the checker's clock; the camera must follow him (far buildings are swapped for painted boxes); things held in his hands are told by hand/moved in solidAround.

Final measure (checker b3011f7466, 22 parts, 80 s each; main 54cfb98c -> branch code of 'Off the stairs on floor 2 by the middle of the aisle', which holds trial/fiftyfifth): he 396.3 s -> 266.4 s in things; without the laser block (253.8 / 247.4 s, one bug on both) 142.5 -> 19.0 s, over 15.3 and 17.2 km. Not done: the same 8 steps on both, none that only the branch misses. Runs differ from each other, so small differences mean nothing.
Next, in this order:
1. Checker the same every time. NOT solved in 7e07f5de: date, start moment and dice are fixed, yet drive1 gave 6.5 s and then 22.1 s (GAME=120). Not yet looked at: his own free will and timers during the loading (they run on real time until C.begin), and models that come in during the play (the loop in run() moves the clock by 1 ms a try). Events and the fixed end (GAME, part.game) work.
2. Parts that prove nothing yet: storehouse and museum end 'false' on both builds, fishing (lake frozen), printbench, Excavator, Mountain bike. The farm in season, planes and boats have no part.
3. Left for him: annealer in the glass job (2.5 s, 8 cm), NetNode's desk (1.3 s, 10 cm), stairs' wall on floor 3 (1.8 s, 7 cm).
4. Merge fix/solid-la (living bodies, solidPutIn instead of solidLetOut, parked tractors), fix/solid-forklift and fix/solid-vehicles checker parts; one checker.
5. Not done at all: one whole free day watched in the drawn game; the clip for Jeremiah; census at 0 over all floors; Performance #8's cheaper way (asked, sha 7e07f5de).
Tests: tests/plain-clock-moves.test.js fails, also on trial/fiftyfifth alone (js/metalbench.js 126, 224, js/trackservice.js 152; Workshop's). Reported to the coordinator.
