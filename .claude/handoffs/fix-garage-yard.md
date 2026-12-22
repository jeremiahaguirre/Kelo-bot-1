Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/garage-yard (Workshop work #14 -> next machine). origin/main 6451e74d merged in. READY FOR TRIAL, code 835c45a2: npm test 2679 pass, 0 fail, 0 skipped; syntax, no duplicate names, both builds, smoke 148 models / 0 errors / 0 4xx, old save from main ok.

Done (#14)
- The hall visit awaits wnBoard/wnPark; a refused drive ends the visit.
- BUG-107: the check's own fault, not the game's. scripts/live-garage-hall.cjs started the job on top of a practice drive or a visit indoors already begun. It now pauses free will from the bundle's first moment (/pause.js from its server; the page's CSP takes no inline script, an inline one is silently dropped).
- BUG-108: reachPose (js/basements.js) squats up to 0.2 deeper and folds further for things under 0.8. He turns to what he takes (garageTurnTo).
- BUG-109: not real. The jumps came with several pages at once, at driving speed over long frames; the check now uses the driving limit while he rides.
- garageTake (js/garage.js): a part from a machine lost the machine group's 1.6 scale (wheel 1.09 -> 0.68 units) and was carried by its hub, so it sank 0.33 into the floor. Now at its size, carried by its base. Also used by the CNC and additive jobs.
- garageWithTool: his hands were held on the carried wrench, which itself follows his palms: a loop. Never hold hands on a carried thing.
- hallTurnOut: a vehicle whose parking spot is right behind it backs round a quarter circle first (it gave up between the doors and the fence).
- garageMigrateSave: a vehicle left inside the hall by a cut-off visit comes out on the yard.
- tests/job-timing.test.js knows the hall (wnBuilt.hall, ctx.def, ctx.site).

Live results (QUICK: nothing drawn; free will paused; 0 page errors each unless said)
- engine, from start to the return from the washer, refit, home: finished, no step over 20 cm. tires, brakes, oil, battery, hydraulics: true. Again on 835c45a2: tires alone on one page 0 jumps, no step over 20 cm; brakes true, 0 jumps, one hand-off (rotor onto the lathe) reads 27 cm in its first frames, median 4.9.
- excavator, hydraulics on the column lifts: true, home. Broken down before the hall (TOW=1), battery: true.
- old save from main, tire job on Workshop floor 2 (mountain bike): goes on at the hall's tire changer, finished, home (scripts/live-garage-oldsave.cjs).

Open
- The tow itself (maintTowIn) fails on main and here alike: started facing away from the broken pickup the wrecker gives up on its way to it; once hooked up (pickup at 59.35, 9.4) it stopped about 110 units short of the hall. To the coordinator for a number.
- The column lifts' step says "Forks under every tyre" for a tracked excavator too.
- Reload at the washer stage and a body job were not run by #14 (body: true by #13).

Next: fix/woodshop-north on top: north 3 = woodshop + AltMill at (-2.26, -9.385), W1 (.claude/handoffs/fix-north-ceiling.md). Then the plane hold (assembly.js, std-no-snap). Then the ignored waitForArrival results in assembly.js, projectSetForks and maintenance.js (KNOWN in tests/walk-results.test.js).

Commands
- `npm run build:site && QUICK=1 MAX_S=300 node scripts/live-garage-hall.cjs tires "A pickup truck"` (engine needs RETURN=1 MAX_S=560, oil MAX_S=760; PORT and SITE=<copy of _site> for a second page).
- `node scripts/live-garage-oldsave.cjs <main's _site> <this _site>`; `node --test tests/garage-hall.test.js`.
