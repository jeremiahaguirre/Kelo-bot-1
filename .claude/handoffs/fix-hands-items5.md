# fix/hands-items5 (Hands and items #5), from trial/eightyfourth 4587a8b5

Measured with scripts/hands-check.cjs (new: every frame, his body, his hands, what they hold), 30 frames a second on the checker's clock.

Done
- BUG-342: js/fuelhose.js (new). Nozzle and hose on both pumps and on the fuel trailer; he takes it to the filler, cap off, in, out, cap on, back on its hook. Filler places: FUEL_FILLERS. Nozzle to palm at most 19 cm, cap 16. Proven at the pump: pickup, dump, wrecker, mixer, tractor, 4WD tractor, combine, grader, both rollers; by trailer: excavator (part v9).
- BUG-142, 184, 195, 251: hand on the handle at most 16 cm while he holds it, 14 vehicles. The tow truck and low-loader had no cab marks at all (15 to 21 cm a frame): hvCabMarks, js/heavymodels.js; the low-loader has a new grab bar.
- BUG-402, 363 (boats part): oars trailed along the hull, short strokes out and in (boatClose, js/vehicles.js); hands off the oars 812 frames before, about half a second each way now.
- BUG-411: a last eased step to the tail (planeStepIn).
- New, cured: airplane, his hands 40 cm off the stick the whole flight (a second code-made cockpit, js/cabs.js cabGlbInterior); he was turned in one frame at the walk-around before a flight (js/aircockpit.js).
- scripts/pop-check.cjs stopped on every part since solid-page-out.js; works again.

Not reproduced: BUG-331, his hand as he waits for the train (latrain1, one run, nothing over 20 cm).

Open
- BUG-331 surfboard, casting notice, fish tacos; BUG-383; BUG-359: not looked at.
- BUG-363 the rest (farm lane, snowmobile trip, chop a tree): not looked at.
- Not run to the end at the pump: low-loader (its drive was refused in the test's set-up, before this branch too); grain truck: he fuelled it from a can (45 to 50 %), no nozzle: in the test no side of its model was found at the filler heights looked at, cause not looked for; dozer, paver, crusher, screening plant by trailer: the pickup did not get to them in the test's set-up. Their trailer was filled right.
- Jerry cans (snowmobile, boats, aircraft): poured as before, no cap. The farm's own diesel tank (js/farm.js farmFuelUp) still fills by itself: Solid LA and farm's file.
- Combine: his body 39 cm in one frame at the start of one climb in (fuel-combine).
- Seen, not from this branch as far as looked at: a pale sheet of lake inside the rowboat's hull out from the dock (play-check, High, day 200); grass growing through the depot's concrete apron.
- Frame time not measured. Added at rest: a nozzle and a hose mesh for each of the two pumps and the trailer, two small meshes on a vehicle once it has been fuelled; the hose is only shaped while he uses it.
