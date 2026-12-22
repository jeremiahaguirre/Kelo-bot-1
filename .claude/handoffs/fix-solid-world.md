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
