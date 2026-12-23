# fix/solid-world9 (Solid world #11, 2026-12-23)

## Where part 1 stands by the counts
Last count, my half (outdoor 39, hauls and vehicles 65, boat trip with SEED 1, 2, 3), trial/eightythird b47df6707593221f342f3d0b40bf0ea727d4e103, LEVEL=high, checker e26e41bf10: 0 page errors, none cut short. He 0.5 / 4.4 s, vehicles 0.2 / 36.8 s (m7b, the cattle hauler, about 28 s; main 187.0). Boat trip 0.0 with all three seeds. The other half (106 parts) is with Trips on High #1 (session_014qc4kG3RitRXaxFKYedJ77); I have not seen its result.
NOT CLEAN, two losses against main:
1. v4d, the mountain bike to (-10,6), gives up at (5.9,-6.7), "manoeuvre-failed", seeds 7, 2, 3. Brought by b47df6707593221f342f3d0b40bf0ea727d4e103 (its parent 5bfc215e51fdb282589b8480926e8555a2b3a758 still gets there, parked at (2.0,7.7)). That commit has two changes: VS_GRAIN in js/vehiclesolid.js, and onPierFoot in js/vehicles.js, which bars parking near the ferry pier's foot. I suppose the second (the goal by the pier is barred, the new one is not reached); not tested apart.
2. m4e WITH LA (LA=1), the dump truck through the garage hall: gives up at (81.7,-46.0) after 27 s; main drives through. Without LA it works. Old: already so on 2fd87746c8f588376db6bb0a836cfdd97664b05d. Which join brought it is not looked for. m4g, m4h, m4i with LA fail on main too.
Everything else that is not done is not done on main either, or not played there: see "Steps not done".

## What was done
- 33d10d082ab688ee041976bbae255da70f367787 LEVEL switch in scripts/solid-check.cjs (high, balanced, fast; there is no "low"). High is as fast as fast, nothing is drawn.
- b022f6e74291b5617e438f87b9fabd5df0efefb2 the checker counts mist, smoke and dust as no things, by the game's rule. Take this one, on both sides.
- On the trial: 214e2c142acd63731bb1f99663f88d7a86d1ccc8 foam and dust haze (BUG-423), 5baf4e8b1a82b7aea7629ae76d6504913011bca6 solidMist (BUG-427), 85e62101193ec549891a2058d1ffb8c9accfa23b the field sprayer's mist and the spreader's dust, 92df01e8788785f3abc48aae44143ea81aded8d9 LA cars look along their curve (BUG-433).
- BUG-445 found: 1e5df5e679a4aed026d6a0effb2f1b98b1c544b8 put a console into the column lifts' lane; cured by Driving #37, m4h and m4j played, they finish without LA.
- Not seen: the crusher's dust (no crusher in a new game), the house's kitchen steam and LA's foam in play.

## Steps not done, trial and main on High
The same on both: drive2 (excavator twice, bike), v18 rowing out, v1b home, v4b, v2b to (30,-8) and home, v5b, farm machines he must learn first. v1a: the trial misses only home, main misses every goal. v11 to v13 "plan" and "measured" are printed results, no failures. farmhouse south (BUG-447): main gets there through the porch, the trial stops 1.1 u short, High only. farmwest10 to the lane: the trial runs out of time, main ends 262.5 u from it.
There is no whole count of main on High; only the parts where something was new were played there.

## Part 2, left
1. BUG-421: js/solid.js skips meshes wider than 160 u. At home nothing that matters. In LA 84 joined meshes, about 40 with something at his height. Idea: put a wide mesh into the index only where its triangles are, measure the frame time.
2. BUG-443: his head on the Workshop's stairs (trial 6.5 s, main 27.0): he sways 0.2 u into the side beam of the flight beside him, 0.4 u from his line, and into floor 3's deck edge. Less sway, or his line 0.1 further out.
3. BUG-422 and the staff door's leaf: 5d8b367f2c752aa7a7df295b8e7c7b0c02ac417f applies to the trial by itself, 0.014 ms a call, once a round of the outdoor map; town2, yard1, yard4 0.0 s with it.
4. LA walkers: one in another at (11660.9,-50.5), one at a thing at (12002.8,-163.4); the same on main.
5. Checker: Skins #12: the head count takes parts in hidden groups too (use traverseVisible) and keeps the head's first shape. Still missing: vehicles that stand in something, what he carries, feet and shins, a part that pushes barrow, bin and pallet truck.
6. Small bugs #4's e2b5172 (js/scene.js, the snow step at x 90): play shoredrive, farm, bridge1, bridge2, drive1 with LEVEL=balanced and high, and look at the roads over x 90. The step was on balanced only.
7. Faster start #3 (BUG-416): vsMapFrame 0.25 ms on foot is fine by me, measure the first drive's longest frame; solidYardFrame not halved unless a round stays under about 1 s.

## Tools (fix-solid-world9/)
run2.sh side level tag parts [seed] (the site's folder is site-<side>); out1.txt, rest.txt, vml.txt the three lists of parts; cmp.js old against new, steps and seconds. Hooks and own parts need ../fix-solid-world7/hooked.sh: wide-parts.cjs (widehome, widela: skipped for their width; airyhome, airyla: see-through and solid; softhome, softla: what solidMist takes out), air-parts.cjs (walks through mist), hook-head.js which triangle is by his head, hook-held.js what holds a vehicle, hook-cars.js two LA cars near each other.
This branch also holds part 2 of fix/solid-world8 and the trial as it was at 1edc3995.

Trap: say of main only what was played on main. I had written otherwise in a report's draft; it was stopped.
