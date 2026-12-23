Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/workshop-truck2 (Workshop work #24), from trial/sixtyfifth 4770c749, trial/sixtysixth a8861772 merged. No attribution lines.
Done
- 1 Frame times, plain bay with a dump truck (scripts/perf-hall-ab.cjs <main> <site> high|fast 6 "A dump truck"), main / branch: High 15.5 / 15.8 ms; Low 14.5 / 15.8, places swapped 14.3 / 13.7: no difference (the second page is the
  slower one). 2 to 26 draws more at some places. Garage hall solid check (part hall, he is free first): 0 touches, all steps, seeds 7 and 11; main 28 and 3 touches.
- 2 BUG-250: keloModelColors in js/workshopnorth.js (twice) and js/weldcrane.js. Sheet fix-workshop-truck2/bug-250-colours.jpg: rows High noon, High 22 h, Low noon, Low 22 h; north jib before, after, welding jib before, after.
- 3 BUG-206 live, start to end: on a big machine he worked 1.5 m from the engine (hood point 3.6 u up). js/garage.js `big`: he works at the side of the frame, battery too. 3.2 cm at most.
- 4 BUG-252: js/holds.js lists every activity that sets a busy flag; js/agent.js keloHeldRun holds each until its promise ends, the watchdog clears only what nothing holds (or after 15 min in which nothing about him changed).
  keloStay(ms): a long wait in one place, false once he is off it: used in js/pastimes.js, hobbies.js, itemuse.js, needs.js. tests/busy-holds.test.js. Fishing, cooking, hobby, campfire 6 game min, meal, swim, fire 5, snack 3.
  The rod has a stand at the lake edge (buildRodStand3D): taken out and put back, hand to rod 17.7 cm at most, rod 2.3 cm a frame. The left hand is up to 23 cm from it (only the right one holds it). Sheet bug-252-fishing.jpg.
- 5 BUG-249: js/machines.js workshop.going (wsGoingStart, wsNotedStops, wsGoOn), used per stop and given back (wsPaidTake), same plan by a saved seed (wsPlanOf), goFrom in the plans or WS_GO_FROM, queue settled (wsQueueSettle).
  The machine's own parts leave the ledger in the garage plans' finish (maintPartsUsed): a job collected after a reload kept them before. tests/job-goes-on.test.js (every place, by hand and by itself, five cuts in a row).
  Live after a reload, booked once, each supply once, 0 page errors: oil (2 stages), tyres (4), engine on the dump truck (2), glass (stops 0, 1, 5, 9), woodshop (2, 4, 8, 9), laser, Haas VS-1, PCB mill (2), FDM. Not run live: the routers (their sheet on the bed again: plan.goOn, read only), brakes, frame weld, battery,
  hydraulics before the oil runs, the pcbline, the other printers, DED, Taurus.
- READY: 289b1569, clean checkout: 3286 pass, 0 fail, 0 skipped; syntax, duplicate names, build:site, build:web, smoke 161 real models / 0 page errors; old save from main eb0244d0 loads, 0 page errors.
Joining with fix/factory-line3: js/machines.js conflicts in runMachineJob and wsCollectCycle. Take their placeTakeAlong(wsPalletAtEnd(...)) line, then my two `over` lines after it; my finish line, then their `home =` line; both `let home`
  and my wsCycleRun with ledger, paid, slot. tests/solid.test.js: workshopbuilding.js 5. scripts/live-reload-inside.cjs: theirs.
Open
- A save made before this branch has no workshop.going: a job cut off before its long step in it is lost, as it was.
- Solid moves #2 changes the hall's door, the column lifts' places and OIL_HOME on fix/solid-moves (told: columns at home when a job goes on).
Commands
- node scripts/live-job-reload.cjs <machine key> [site]     (MAKE, CUT, ONLY, TOGETHER, MAX_S; 2 to 10 min)
- CYCLE=100 SERVICE=tires|engine|oil NAME='A dump truck' STAGES='..' node scripts/live-oil-reload.cjs [site]     (4 to 10 min)
- SERVICE=engine MAX_S=500 node scripts/live-oil.cjs "A dump truck"     (4 min)
- node scripts/live-fishing.cjs <site> <out dir>     (3 min)
