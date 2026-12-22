Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/garage-yard (Workshop work #12 -> #13). NOT ready for trial. origin/main 05ef838 merged in. Then fix/woodshop-north, then plane hold in js/assembly.js.

Done (#12)
- Picnic table full live run on main 4952950 (sawn, placed, driven out by the forklift): result true, both drives true, 0 page errors. Hands: up to 46.9 cm while putting it together at about 1 drawn frame a second (one-frame lag as he turns); repeated with nothing drawn (QUICK, about 60 fps): placing max 13.9, walking 9.2, measuring 11.5, sanding 11.6. No game change made. Jumps are not counted by that script.
- js/garagehall.js (new, after maintenance.js): the garage's machines are building 'hall' (registered with gh() in js/garage.js), the vehicle job (runGarageHallVisit): in through bay door 4 (3 for big machines), lift2 (tires, brakes, engine), lift4 (oil, hydraulics, battery, body) or the column lifts, stops at the hall's machines, backed out, home. A big machine's oil change stays at the pit (garageHallVisit, maintenance.js's oil sequence); drive-through unchanged.
- 11 Blender models, tools/blender/workshop/garage.py -> assets/models/workshop/garage-*.glb; maker, model and sizes in its head (figures read in web-search extracts, not opened PDFs; est. marked). All within 5%.
- Unattended: the engine job's spray-cabinet parts washer (WS_STATION_CYCLES.partswasher, 20 game min): he lowers the lift, leaves, v.hallStay keeps the vehicle there (driveVehicle refuses it), he comes back in on foot for the rest.
- Old saves: garageMigrateSave (vehicle inside the Workshop -> yard; running garage cycles -> hall machines; step numbers unchanged because each service keeps its stop order: keep it so).
- Workshop lift is called freight elevator everywhere; wsDriveIn, wsDriveOut, wsFitsOne.garageLift and WORKSHOP_STATIONS.garage are gone. wsVehicleTour STAYS: js/forklift.js:618 takes pallets upstairs with it.
- Bay 4 was a wash bay with nothing using it: its drain, washer and reel moved to bay 1 (flush, lane clear). migtig and plasma still stand on Workshop floor 2 (welding's).
- Parts and towed vehicles go to the hall (js/maintenance.js maintShopSpot, maintTowSpot).
- Hall floor: getIslandGroundHeight is raised by the 0.12 u slab inside the hall, with a drawn ramp in each doorway.

Checked: tests/garage-hall 7/7 and the 11 test files around it pass on the merge; smoke 145 models, 0 page errors (before the maintenance.js change). Old save from main 4952950 loads, 0 page errors, but it had no vehicle in the Workshop and no garage job (those only in the test). Live, before the merge of main:
- tires, pickup: a whole run gave result true, 0 jumps, 0 errors, but BEFORE the animation fix. After it: steps 1-5 seen, 0 jumps, truck on its lift; not run to the end.
- engine, pickup: to the washer, result 'running', hands at work max 13.7 cm, 0 jumps, 0 errors. The coming back is NOT run.
- test:affected on the pre-merge head: 1 failure (garage-let-go), fixed since; the full affected list was not run again.

Next
1. The engine hoist works at its parking spot, not at the truck. Plan: park it at (8.0, 10.2) ry PI; move airtools to (8.1, -3.0); he pushes it (stands 1.82 u behind its middle) along x 8.1 to z 1.0, turns it round its middle, on to (11.33, 1.95) heading (.959, .282), so the hook is at about (12.0, 2.15) over the engine bay with the lift at 0.25; back out with the engine hanging, in again for the refit, then park. Mutate def.at while it moves (hallMachineCircles reads it).
2. Hands over 20 cm, tires job: carrying 'Seating the beads' 44, 'Spinning on the balancer' 27, 'Breaking the bead' 22-24 (garageTake/garageSetDown at the tire changer and balancer; garageStepTo's route check probably refuses the step in, not traced). 'on their way or letting go' frames are counted apart.
3. Not run live: oil, brakes, body, hydraulics, battery; the excavator on the column lifts; the return to the washer; reload in mid job; a tow to the hall. Look at screenshots: NO picture of the hall or its models has been looked at yet (SHOTS arg, without QUICK).
4. Hall machines beyond garage: tyre size for big machines uses the car tire changer. Doors: his walk in through door 4 (v.hallStay case) not seen live.
5. Merge origin/main and origin/fix/north-ceiling (coordinator, 29720bc7 in trial; it also changes garage.js, workshopnorth.js, workshopbuilding.js, machinemodels.js) BEFORE the final gates. Then GEMINI.md/tasks status, full gates once (npm test, build:site, build:web, smoke, old save with a vehicle on floor 2), then "ready for trial <sha>".

Commands
- `npm run build:site && QUICK=1 MAX_S=200 node scripts/live-garage-hall.cjs <service> "A pickup truck"` (QUICK: nothing drawn, 60 fps; one service about 2-4 min; at most two at once, started 15 s apart, or pages time out). SITE=<dir> takes a copy of _site.
- `blender -b -P tools/blender/workshop/garage.py -- assets/models/workshop [key ...]` (needs `apt-get install -y python3-numpy` in a new container).
