# Driving #65 (2026-12-28), branch fix/whole-roads (Driving #64's handoff: git show 2c36ff14:.claude/handoffs/fix-whole-roads.md). No PR
## Where it stands
- STEP 1 (trips beside live) held at 8d6dcf7f, taken into trial/update4c by the coordinator. BUG-595 at 4cebda3f, reported. Everything after 8d6dcf7f is a follower.
- WHOLE ROADS: ALL FOUR built from plan to paint, each in ONE run, by himself, page errors 0. Vehicle touches (all to be cured, then each played once more on the tip):
  - home 7 (build of 5412f02a) 11892 game s: 0.
  - LA 9 (build w8) 7260 s: paver in the culvert's headwall and pipe, 43 cm, 0.4 s each.
  - farm 8 (w8) 8100 s: dump truck in the headwall, 77 cm, 0.43 s ("Backing the hot mix up to the paver").
  - home 11 (w8) 9130 s: mixer in the headwall, 94 cm, 1.1 s; the soil roller over his snowshoes, 217 cm, 20 touches in all 16.5 s. They stood at (-64.5,-38.9), 7.7 u from the road's line: GEAR_ROAD_ROOM (js/snowgear.js, 7.3 u in all) is too small, the roller swings wider on its second pass. (Wider: look that a place is still found, the places looked at end 11.6 u from him.)
  w8 = the commit "BUG-572: room to walk up to a machine set aside". The headwalls and the pipe lie 5 cm deeper since a5eace6b: NOT played.
- Pictures: fix-whole-roads/home7-finished.jpg (older run, drawn by the build of 4cebda3f: lines whole, no grass in the road, ditches whole). The small white quad in it = the headwall's top corner, not a flag.
## Cured (tests beside each)
- js/plants.js, jobtimes.js: the bitumen heats by itself (asphalt.bitumen.heat, 5 game min cold), he starts it and comes back; the tank cools in 100 h, not 10.
- BUG-587 js/garage.js, maintenance.js: oil due after 25 engine hours (250 x MEGA_TIME_SCALE), all parts of all vehicles in the same ratio (5.6 x slower). After a whole road the dump truck's oil: 28 %.
- BUG-586 js/lowloader.js articOver keeps `.dense`. LL_TRACKS_SHARE 2/3 (was half: the excavator's haul with LA was lost and tab2.py did not show it: compare seconds and metres too).
- BUG-595 js/manoeuvre.js MAN_AHEAD: a way that begins under the machine is no reason to turn. BUG-594 (bike 3.75 u long, drawn 2.8) not touched.
- BUG-588 NOT cured. Play it: node mk588.js, ./whole.sh h588 <site> 9 (about 2 real min): the bulldozer's haul to LA 9's road; let down at (108.7,-6.8), the rig at (135.7,-6.8) facing +x, home from there: only artic-way-none, held 200 u off. llWayOut had said there is a way. Tried and taken out again (b7393a4c, 4464346b): the same wide search in articWholeWay, also with the empty rig's height: none found (231 ms). Next to look at: what llWayOut was really asked (its place, and `far`, over 260 u it says yes without looking: the distance here is about 255), and drvState.articMet.
- js/roadworks.js: rwDrive counts within its own `near`; RW_DOOR_ROOM (machines set aside keep room to walk up); rwShutInBy/rwLetHimOut (a parked machine shuts him in: home with it first); headwalls by the lowest ground at their foot, top as a strip 'road culvert top'. js/pushtools.js pushStepBack. js/snowgear.js gearOnRoadWorks. js/landscape.js roadRibbonTop: paint lies on the asphalt as drawn.
## NEXT, in the coordinator's order
1. BUG-588 (above); the snowshoes; then LA 9, farm 8 and home 11 once more on the tip: no headwall touch, no shoes.
2. The look (coordinator, after the picture): real shallow ditches in the ground or at least a sunken soil strip with the game's dirt (js/surfaces.js), soft uneven edges, grass down its slopes, wet after rain; a narrow gravel shoulder as the game's other roads have; no more than 1 % frame time; then the same picture beside one of the game's own roads. Drawn in proRoadMesh (js/roadworks.js), roadRibbon (js/landscape.js).
3. The untraced rest of the 10 % more time without LA. Same metres, a fixed time per ride (pickup +5 s, grader +10 to 24 s): points at the cab doors and climbing, NOT traced. Compactor: its bay moved, twice the way. Fuel trailer to the excavator: 287 to 360 m, not looked into.
4. LA: the loaded rig is held at (69.1,-99.9), the corner of the railway bridge's abutment, and lets the paver down there; it goes on by itself, 170 s lost. He touches the dump truck in the garage hall 0.17 s, 14 cm (on 4dc1b2ed too).
5. BUG-577 not begun.
## Not run
The 80 trips after be36769b as a whole (hauls again on 8d6dcf7f; bike, pickup, dump truck, scooter on 4cebda3f). test:affected --base in full: on d5299e5e (598 files, one failure, cured), since then the files each change reaches. smoke and build:web last on 8d6dcf7f.
## Tools (fix-whole-roads/): two folders, one for trips (trial-update4/setup.sh), one for roads
Roads: fix-solid-vehicles30/setup.sh <S>/R, then copy fix-solid-vehicles32/*, its j/*, fix-driving-end/* and these ONE AFTER THE OTHER (cp of all at once keeps the first of two equal names: runs were cut at 2400 s), put your path in with sed, node mkroad.js. fr.sh runs from the plan (about 35 to 60 real min), mksnap.js goes on from any o/snap-*.json, wend.sh waits, pause.sh lets one run stand still for a short probe (after a kill: kill -CONT), slot4.sh holds a slot of the trips. The page says GAVE UP (which obstacle), round him, wear, waits. In the check he does not go to LA by himself, and is called only when he is free.
