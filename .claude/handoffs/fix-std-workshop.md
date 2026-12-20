Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-workshop (2026-12-16, round 13, workshop #13; head 9d4af3a+handoff; main merged at cf69653)
Work from origin/fix/std-workshop. Proofs: qa-results-workshop f83fd61 (qa/workshop-audit/r13-2026-12-16).
Rules: this branch only, no merge to main, author jeremiahaguirre, no AI lines/tags; report to the coordinator.
## Done (round 13)
- 7a517dd skid supplies land straight in the skid bay (option a); old saves' where:'pad' -> 'bay' at load, before drawn;
  tests/workshop-skid-bay.test.js 6/6 (delivery, migration, scooter dock clear).
- Merge of origin/main cf69653 (no conflicts). Gates on it: syntax + dup names clean; npm test 1293/1301, 0 fail,
  8 skipped (canoe/kayak/mixer/dozer/rowboat glb not on branch); build:site, build:web OK; smoke 103 models, 0 errors,
  0 4xx; main save -> merge 0 page errors, progress marker kept. Reported "ready for merge" (6a4b63a) to coordinator.
- Indoor y dip traced (sent to coordinator for LA life #3): js/kelo-ik.js:270-272 hip drop (planted-foot reach incl.
  frame-ahead a.speed*dt), cap KELO_IK.maxDrop :25. ~2 fps: 0.27-0.29 u avg in AND outdoors; fixed 60 fps (Playwright
  clock): 0.012 avg outdoors, 0.022 avg / 0.062 max indoors. Low-fps rig artifact, not basements.js.
- 9d4af3a pillars out of doorways (Jeremiah's words): Workshop wall columns in door 1/3/4 -> columns at door sides +
  header beam (only where a column was displaced); car elevator south masts/rails/top beam 1 u back from door 1
  (mastZ); hangar rear-door columns -> jambs + header, its downspout moved west of the door; Workshop north window
  band (wsBackWin) and wnShed side bands (glazeAround) no longer glaze across door 4 / north dock door.
  tests/workshop-door-pillars.test.js (all doors of Workshop, hangar, north building, big hangar, garage hall; 0.1 m
  = 0.16 u clear, 1 u either side of the wall): 5 openings failed on old code, passes now. tests/north-real.js
  loadReal(before) hook added. test:affected 56 files pass. Lit shot south-doors-inside looked at; door4-inside and
  hangar-rear-door shots saved, NOT looked at.
## Done (fix/ws-doors, 2026-12-16 ~17:30 UTC, cloud session without Chromium)
- Merged origin/main (brain/growth.json only). 0af6aaef already removed the door-4 deck posts; qa r13 door4-inside.png predates it
  (navy post visible = the removed post); hangar-rear-door.png shows the opening clear.
- Sensor doors + man-doors (Next 2 below): 18 registered doors (WS_DOOR_LIST, js/workshopbuilding.js end section). Roll curtains
  (wsRollCurtain, bottom edge moves, closed by default, open to 0.08 u under the coil box), sensors with red/green lens
  (wsDoorSensor), staff doors with a leaf + levers (wsManDoorLeaf, Kelo only, setKeloReach to the lever when not walking).
  Triggers: keloGroup + vehicleMeshes, doorway beam or moving toward the door; hold 3 s. Not saved; no collider (every mover
  opens them), routes/obstacles unchanged. tests/workshop-doors-open.test.js 56/56; pillars/skid/door4 11/11; test:affected
  41 files; build:site, build:web, syntax, dup names clean.
- Not done here (Chromium blocked, never playwright install): npm run smoke, live walk + forklift through doors 1-5 and the
  hangar doors, watch the hand reach the lever, lit shots of open/closed doors and lenses, old save, full npm test.
## Done (fix/ws-doors, 2026-12-16 ~18:45 UTC): headless walk-through of every door
- Probe (not in the repo): loadReal + garage hall + big hangar, a 60 fps fake clock running rAF, updateIndoorTrip and
  runKeloFrameHooks; Kelo's crossings (curtain clear over his 2.60 and 3.12 top, jamb margin, leaf gap) and each vehicle's
  drawn box per door (head under the curtain, side margin in the wall's thickness).
- Fixed: late doors where a route starts next to them (look-ahead + Kelo waits + drives wait to set off), door 1 held open
  by a parked pickup (footprint sensing, beam 0.5), forklift fork tips on door 4's east jamb (drive-through turn).
- Pickup on the drive-through: can't make door 5's turn inside the lane; Jeremiah 2026-12-20 chose the garage hall's
  drive-through bay for it (wsDriveThroughMaxLen/wsDriveThroughFits, garageHallVisit job.through). Dump truck never drives
  through (too wide).
## Next (in order)
1. (shots looked at, see above) Live walk + forklift run through door 4 and the hangar rear
   door after 9d4af3a (forklift plans: probes skidplan.cjs pattern in qa r12); then npm test on the branch.
2. DONE in code on fix/ws-doors, live checks left: sensor doors + man-doors (coordinator 2026-12-16 01:21-01:34; GEMINI.md line ~304): roll-up curtains
   js/workshopbuilding.js ~650 (curtain.scale.y 0.6, static), hangar big/rear doors ~1550-1570, north wnShed doors,
   west loading door ~670; person door leaf fixed open (rotation.y -1.3, ~640). Wanted: named moving parts, closed by
   default, bay/hangar/garage doors open by a visible motion sensor, man-doors by Kelo on the handle, colliders follow
   state, routes still work, measuring test first, lit shots, live runs, old saves.
3. Station labels (mmLabel) show as blank bars from some angles: unchecked.
4. 100 ms sampling rule: step at fixed dt 0.1 s game time (Playwright page.clock.install + runFor, see fixed2.cjs).
## Open findings
- keloAnim.speed 3.55 indoors while the trip walks 1.8 u/s (unexplained; motion/rig).
- A Workshop visit from town travelled to (127,-70) in 2 probe runs (free will stubbed): unverified cause.
- Two skid supplies would be drawn at the same bay spot (bay holds one).
- Vehicle door 1 east edge (7.925) and rear door east edge (12.15) run into the corner/end wall (existing layout).
- 3.16 u frame move on the way to the north building: still unverified.
## Commands
npm ci; npm run test:affected; node --test tests/workshop-door-pillars.test.js tests/workshop-skid-bay.test.js;
npm run build:site && npm run smoke; probes: qa r13 (KELO_ROOT=$PWD/_site node dip.cjs, fixed2.cjs, doorshots.cjs).
