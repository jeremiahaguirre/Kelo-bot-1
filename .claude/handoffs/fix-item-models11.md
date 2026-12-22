Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models11 (Item models #14), code head 61091bd, from fix/item-models10 ec27434 (trial/sixtieth in it). NOT READY: no full gates, no old save, no newer trial merged.
## Done
- BUG-244, one helper js/realplaces.js. Products: placeTakeAlong wraps a visit's last stop (js/machines.js runMachineJob, wsCollectCycle): what is in his hands, or what a job named with placeProduct(obj), goes home with him; placeProductHome then runs putAwayItems with that very thing. If he has to put it down outdoors on the way it stays lying (jobLaid) and is fetched. Stays put: pallet jobs, build parts, art (placeStays). Stock: placeStack (blanks, acrylic, plate: as many as the supply has left), placeStackReady (empty: the new pack out of the tote first), placeTakeBrought (the bowl blank out of the tote, else off the rack).
  Live, 4 jobs (pcbmill to the point where it runs alone; laser, plasma, woodturning to the shelf): 0 from nowhere, 0 gone, 0 page errors. Of the old 12, most were the checker's own: a machine's piece hidden and its copy in his hands in the same frame.
- Bowl gouge lies on the lathe's bed from when the model is built (it popped in as he went for it).
- pop-check.cjs: fixed day, seeded dice, a clock that waits for every fetch and image, answers handed on in the order asked; twins, rebuilt parts and pieces set into a machine no longer count; parts taken out of their parent do count now (numbers before and after are not comparable); userData.popOk = 'why' names a harmless one, counted apart; the first 10 s apart.
- Tests: tests/real-places.test.js new; 283/283 in the files round this change. npm run test:affected did not finish in 9 min here (cut off, no result): run it in parts.
## Next
1. Same result every run: job-plasma and live1 were the same twice, live2 was not (another decision at about 11 s). Compare the count of Math.random calls per C.go step between two runs, find the first step that differs. Not ruled out: shader compile polling at boot, observers, image load order.
2. Name the harmless or cure: `group of 13` / `group of 3` in the Workshop, 200 to 285 times (wsViewFloor / wsViewCull hiding what is behind a deck; cause read, not proven); the spheres #f8fafc at -7.1,1.5,-16.3 (house.js smokeGroup has popOk since 61091bd, still in the counts: maybe not that one); storehouse.js:688 scan beam; interiors.js:135 screen glow; plasma torch arc (garage.js:695); floor decks and lift.
3. BUG-245: "Carrying his new 3D printer to a bench" comes from nowhere and is later gone 8.7 m off (live runs). Not touched. Use placeTakeBrought / jobLaid.
4. BUG-246: js/escooter.js:104 cableHooked / cablePlugged are switched by scooterDockShow (line 131): needs his hand on the plug. Jump 0.8 m at "Bringing the bike home". Not touched; parking is Driving #28's.
5. BUG-247: glove jumped 0.4 m once at "Cutting ... 1 min left", not in the runs with the even clock. Cause not found: suspect his hand let go of the e-stop (garage.js plasmaCut, watch()).
6. garage, woodshop, altmill, mjf, edm do not start in the checker (0 s: garage false, the others 'waiting' for the forklift lift). Numbers on main 54cfb98c and here still owed.
7. Far hand: canoe paddle 43 cm, rug 38, backpack 44; the tote's 17 cm at "off with it"; BUG-227 and BUG-241 live. Not started.
8. Then newest trial, full gates on a clean checkout, old save, READY.
## Open, unverified
- .claude/tasks.md on this branch is older than main's (no BUG-244 there): tick nothing until main is merged.
- Not run live since the change: glass, haas, resin and north prints, edm, the pcb line's gadget, collecting after a reload, an empty stack filled from the tote. The owners (Workshop #22, Electronics floor #8) : Workshop #22 was told of the edits (garage.js plasmaCut, woodshop.js) after they were made, no answer yet; Electronics floor #8 could NOT be told of those in electronics.js (session inactive): tell its successor.
## Commands (NODE_PATH=$(npm root -g); npm ci; build:site; copy _site)
SITE=<copy> JOBS=4 TOP=30 LOG=1 node scripts/pop-check.cjs job-laser,job-plasma,live1 out.json (4 jobs about 1 min)
