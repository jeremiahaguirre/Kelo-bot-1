# North building round 6 (fix/std-workshop ce69547..58e7ecb, main 56f63ad merged), 2026-12-15
Run: KELO_ROOT=<checkout>/_site node routerdown.js <outdir> (lib.js one dir up), SwiftShader Chromium.
routerdown.js: the game's runMachineJob('avid4896'), as round 5's routerlift.js, plus the part coming DOWN.
Setup only: router marked known, its supplies in his belongings, a forklift added (new game had none).
QA workaround (not part of the proof, a main bug reported to the coordinator): GLB roof Groups in
cutawayRoofMeshes swapped for their meshes (9 swaps); without it runIndoorTrip throws at the end of every
Storehouse fetch (out-try3: the job never started).
Result (out/summary.json, try 4 = out/):
- try 1 'waiting' (forklift not known yet; "The plywood sheet stock ... has to go up ... it waits").
- try 2: plywood up by forklift to P/D R5 (12 legs), "The plywood sheet stock is at P/D R5 ..."; router job ran;
  "The Avid-routed plywood sign is too heavy for the stair: onto the pallet at P/D R5 for the forklift."
- Down run (12 legs: ride, drive 333, ride up, drive 108, lift, back 12, drive 118, ride down, drive 360, lower,
  back 12, drive 97): pallet starts at (38.1, 20.05, -63.6) = P/D R5 on floor 4, on the forks 60 of 192 samples,
  ends at (34, 0.17, -9.95) = parking bay 1 (34, -10); forklift y 0.05..20.05; record moved floor 4 -> bay 1.
  Largest pallet move between samples 5.73 u over 3.71 s (a frame stall) = 1.54 u/s, the forklift's 1.6 u/s: no jump.
  "The Avid-routed plywood sign is down in parking bay 1 in the hangar. Forklift back on charge at 99%."
- Job result true; 884 floor-4 samples of Kelo, 0 hits, 0 in the stair hole; 0 page errors, 0 console errors.
Not checked: the dock aisle line (the script's mesh filter found none: unmeasured). After the job he takes the sign
to the Storehouse by hand (existing unstored-items routine; heavy part carried by hand: open).
out-try1: pre-merge build, cut by the script's 55 min cap while the down run planned.
