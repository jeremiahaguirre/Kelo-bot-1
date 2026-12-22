# Handoff: fix/forklift-real (Forklift #1, 2026-12-22)

## Done
- BUG-169: forklift.glb and the drawn model: mast foot 5 cm off the floor, forks 40 mm thick, 1.05 m long, underside 5.2 cm (4 cm going in). FL_TINE, FL_PALLET, FL_PALLET_DECK, FL_SIZE (js/forklift.js) are the one set of numbers; js/projects.js reads them. The pallet is 1200 x 1000 x 143 mm with nine blocks and stands against the shanks (it was 12 cm inside them).
- Every pick-up and set-down goes through flEntryH / flFollow (going in and out, level, in the middle of the openings), flTake (up until the forks bear it, then it is attached where it stands), flSetDown (level, down until it stands). flMastTo waits for the drawn mast. Height is worked out from the drawn parts each frame, on any floor, beam, pad or slope.
- flLegIn: the last 2 to 2.25 units into a load are straight, the load itself in the way of any swing.
- BUG-170: state.workshop.rack holds the racking's two; flHangarPlace is the one place on the hangar's floor (store: true). flStoreNext / flStorePlan move what stands there to a free place. A record is only replaced when the pallet stands again, so a reload on the way finds it where it was. Old piles: flStoreMigrate (js/liftpallets.js).
- BUG-171: wsAnimate, wsDoorGatedAnimate and forkliftAnim go by keloClock (100 ms at most for one frame).
- Also: the truck has no springs (userData.rigid, js/vehicles.js); the racking is a real bay, 0.47 m further east (the truck could not turn in to its west pallet); a casting on its skid could no longer be planned off the crate pad or in to P/D A1 (both failed on main too): flPDSpot, wsSkidSpot('pad') 0.2 u off the bollards; the crate from the pad is the thing on the forks and in the hangar; the yard's turning circle 3.47 u at x 37.3.

## Measured (609ebd23)
- Full gates: 3027 pass, 0 fail, 0 skipped; both builds; smoke 153 models, 0 page errors.
- Live, every frame, once each (free will paused): racking to hangar and back, hangar to floor 3 by the lift, parts to P/D E3 on north floor 2 and down again, a plywood sheet to router R1 on floor 4, a casting to P/D A1 and off the crate pad, a Post Office crate, an empty pallet to the welding studio, a picnic table out: 0 jumps over 20 cm, forks at most 0.11 cm into a load. A forced 3 s stall: 10 cm in the biggest step.
- Not run live: Workshop floor 2, north floor 3, the big hangar's own forklift and the haul road, a pallet of building goods (js/projects.js megaHaul), a truck's bed (no such job). Frame times not compared before and after. The loads against walls were checked by the planner's poses, not frame by frame.
- Old save from main (six pallets piled, a crate on the forks): loaded twice, 0 lost, 0 doubled, 0 page errors; a reload in the middle of a trip: as before the trip.

## Look out
- One slow frame outdoors is still caught up in 20 to 25 cm steps: that is driveVehicle's own movement (js/driving.js), not the forklift's.
- The parts pallet in parking bay 1 is still made there when a run starts; the last one goes when it is out of view, or at once where the next stands.
- flUsedUp: when the racking and the hangar are full, the oldest pallet (over a world hour old, out of view) counts as used up to make room for a crate.

## Commands (npm run build:site first)
- MODE=store|up3|down|bed|casting|pad|po|weld node .claude/handoffs/fix-ws-plasma-probes/look.cjs .claude/handoffs/fix-forklift-real-probes/jobs.js <shots>; heavy.js: a picnic table out.
- node scripts/live-forklift-saves.cjs <old _site> <new _site>
- Blender: PYTHONPATH=<numpy<2 for Python 3.12> blender -b --python-use-system-env --python tools/blender/vehicles/forklift.py (it aborts on exit after a good export).

## Asked by other machines, nothing built (for the coordinator)
- Electronics floor #6, BUG-177 (d9d985f on fix/factory-line2): floor 2's pallet on a shelf 3.42 u over the deck. The drawn mast is one stage, 2.4 model units: with the carriage plate still about 0.4 in the rails the shelf top can be about 2.86 u at most (worked out, not run); forkliftMast has no limit and gives no warning. A lower shelf, or a second mast stage in forklift.glb and forkliftModel. Merge of js/liftpallets.js: keep flSetDown (with the shelf's height on floor 2) and the record handling from here, their raise, shelf and restore.
- Item models #10, BUG-151: forkliftCarryHeavy(obj, from, to, what), yard to hangar. Nearest model: wsSkidPlan. The hangar floor has no free place but flHangarPlace; a 3.0 m stack crosswise sweeps about 3.6 u + 0.5 against the yard circle's 3.47 u and is wider than door 5 (4.4 u).
