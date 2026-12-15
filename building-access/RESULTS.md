# fix/building-access results (2026-12-15)
Branch fix/building-access: 1a fix commit + merge of main (b2d81dc5). Probes in this folder (Playwright on the built _site, seed 42, free will paused for single-routine runs where noted).

## Storehouse put-away (Jeremiah's report)
- Before (main 6d58aee4, putaway.cjs, normal speed): putAwayItems threw at the Storehouse door: "TypeError: Cannot set properties of undefined (setting 'opacity') at runIndoorTrip"; nothing was stored by the trip.
- After: he walked from the NetNode to the door (8.4,-10.5), in, "Stored Claw Hammer in BAY A-01", "Stored Tape Measure in BAY A-0x", back out to the door; 0 page errors.
- Fetch (fetch.cjs): put away then fetch the Claw Hammer: both trips ran to the end (asrs-place done, asrs-take done, 15 s fetch); 0 page errors.
- Cause: the Blender Storehouse (also house/Museum) puts its roof node (a Group, no material) in cutawayRoofMeshes; basements.js set r.material.opacity. Fix: indoorRoofOpacity fades every mesh under it. tests/indoor-roof-group.test.js fails before with the same TypeError.

## Going in and out of buildings (visits.cjs, trips.cjs, switch.cjs; free will paused)
- NetNode: in, seated at the computer, out. Cafe: in, seated, out. Post Office: in (mail run done; visit NetNode->PO 26 s, out of NetNode after 15 s). PO->Cafe 31 s, no stop outside.
- House: walked to the bed (22.7 s). Museum: carryIntoMuseum painting: trip in, placed, out (76.5 s). His walk to the Museum pin ends at its door (-23,-8.2): the pin lies inside the building's footprint boxes, so the door is the walk goal by design.
- Soak "kelo-stuck to NetNode (1.3,6.4)" from (0.8,3.5) and (-19.6,0.9): those are the NetNode computer seat and the cafe seat inside visits; the soak flags target-set-but-not-moving, so these read as false positives (not proven for the third, (53.5,1.6)).
- Not done: screenshots (numbers only); the NetNode object at (-5.4,-0.7) is not identified.

## Gates on fix/building-access b2d81dc5 (main 7c39e240 merged)
- npm test 1034/1034 (after npm ci). build:site 57.1 MB; smoke: 103 real models, 0 page errors, 0 local 4xx. build:web 43.7 MB.
- Old save: made on main's build (wallet +1234.5, diary marker, savePersistentBrainStateNow), loaded on the branch build at the same origin (port 8996): wallet 1234.5, marker kept, 0 page errors.
