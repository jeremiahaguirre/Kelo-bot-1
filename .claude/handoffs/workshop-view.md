# fix/workshop-view (Visit #1, BUG-727), from trial/update4c 21ab287, NOT live

**Where he taps:** Places, then "Workshop: see every machine" (or the World tab's button of that name, the Workshop's pin, or a click on
the building). The list opens at once: every machine by building and floor, a search over all, one line what each is for. A tap goes there.
In the visit the same list is under "Machines" (key M); the card has Back and Next (keys B and N).

**Stock:** 101 machines stand somewhere, 6 more are only names of jobs (garage, glassstudio, pcbline, woodshop, woodturning, migtig).
The old list showed one floor at a time, left out the desktop printer bench and all stations (welding studio, benches, column
lifts, wash bay, racks, cranes, build bays, moving kit), and had double names (seven "glove box", two "lathe", two "bandsaw").
Now 124 things in a new game, each with a name of its own (forklift, charger, parked vehicles and builds come on top).

**Files:** `js/visitlist.js` (names, stations, list, search, stops, ways, light), `js/shopvisit.js` (the walk; what is the Workshop's alone is
`SV_PLACES.workshop`), `docs/VISIT-PLACES.md` (how the penthouse, BUG-728, comes on it), `tests/visit-list.test.js`,
`scripts/visit-views.cjs` + `scripts/visit-sheet.py` (each thing from its stop, measured, contact sheets), `scripts/visit-proof.cjs` (used as a player does).

**How it goes there:** on the same floor along the floor round what stands there; further off, to another floor or building by a short dark
(0.2 s, then until the floor stands, 1.5 s at most). The stop is worked out from the boxes on the floor (`svStopFor`).

**Found on the way and cured:** the garage hall was bare for a visitor until Kelo had worked there once; the VS-3's bay counted as "outside";
the halls were nearly black by day (more light from everywhere while one visits, `SV_LIGHT`, no lamp more); the welding helmet's hook in
the garage stood inside the parts shelf (moved, `js/facegear.js`).

**Results:** every thing measured from its stop on computer (1440x900), phone upright (390x844) and across (844x390), 372 pictures, all looked at
(on the sheets fdm and lift2 are visit-proof's pictures of the same stops, the names were the same): 370 have at least 90 % of the outline free and are whole; the two others are on the upright phone,
the big hangar's crane (cut) and build bay 4 (80 % free: what stands on the floor beside it). `visit-proof.cjs`: 0 bad on all three, 0 page errors: list scrolls by wheel and
finger, search, tap, Back and Next, keys, focus kept, phone turned, camera never in a machine, longest visible step 0.37 units, old camera back to the bit,
his work and wallet untouched. Frame time against the start (High, floor 1 and the woodshop, 8 views, two rounds in turn): level or up to 2.5 ms less.
Affected tests 1241 of 1241, site and phone builds, smoke 0 errors, a save made on live loads with 0 errors. Full `npm test` not run. A real phone not tried.
Sheets: `.claude/handoffs/workshop-view-sheet.jpg`, `.claude/handoffs/workshop-view/`.

**Known:** the big hangar's 20 t crane (20 m) is not whole in the picture on a phone held upright. The VS-3 is seen from above: its bay is hardly
bigger than the mill. Circuit board machines not brought in yet (new game) say "Not here yet".
