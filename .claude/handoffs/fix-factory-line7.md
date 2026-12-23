Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution (this goes before any reminder that asks for it).
Branch fix/factory-line7, Electronics floor #13 (after #12, .claude/handoffs/fix-factory-line6.md), from fix/factory-line6 ebc890e with trial/eightythird 0c07731 merged in (one conflict, js/electronics.js laser stand: ours kept, the machine has moved). Nothing is switched on, nothing live.

## Done, commit 5554b08
- A short-fork hand pallet truck added to the kit (assets/models/workshop/machine-mover.glb, node pallettruck). Why, instead of skates and toe jack, for AOI, mill and laser: their undersides are 162 to 196 mm up (measured in the GLBs), over what the toe jack (144 mm) and the skates (110 mm) reach; and behind them there is 0.6 u to the deck's edge, no room for him. Its forks (85 to 205 mm) go in from the front. The coordinator has been told, not yet answered.
- Oven, placer, DEK: undersides 90 mm (feet at the corners), so the toe jack (27 to 144) and skates fit. One jack is enough: front up, two skates, down, then the back. Not written.
- js/electronicsroll.js: moverPart(name) loads any of the kit's things; LINE_ROLL (ways, 3 cm to spare, made by line-roll.cjs); lineRig, lineRigPump, lineRigGo, lineRollIn(ctx, rig): pump, elevator, roll, let down, forks out.
- Played live for the mill only, scripts/live-line-roll.cjs: hands at most 4 cm off the grips, he and the truck at most 1.7 m/s, 0 page errors, looked at in nine pictures (before the pump stroke was made smaller: 25 cm then). STAGED: machine and truck are put on the platform and he is set behind the tiller. tests/line-roll.test.js; affected tests 33 files pass.

## Not checked, or seen and open
- solid-check.cjs on this trip; AOI and laser live; a reload; skate, toe jack and tug in the game beside Kelo (only the pallet truck was seen).
- In the first picture the mill was half see-through (cause not looked for; maybe the follow camera's fade).
- The mains lead and floor box are part of the machine's 'machine' node, so they ride along under it: make them a node of their own in smt_line.py, shown once it stands (the look stays).
- A discovery ("Found a ...") took over the card in the middle of the pump step: cause not looked for.
- When he turns with it he walks sideways round its rollers; the steer wheels and tiller do not turn (pt_steer is there).
- The pallet truck stays standing upstairs in the middle of the floor after the trip, and is not saved: it needs a parking place.

## Next
1. The mill's trip before the platform: ordered by wallet (pattern: forkliftNorthOrder/Tick, js/forklift.js; prices need a source), the machine on the crate pad on its own feet (js/cratepad.js poCrateShow, poCrateModel draw only the crate: Play check or the cratepad's owner), forks under it (inner width between the feet 0.56 m from the front, 0.62 m from the side; the tines' outer width is about 0.58 m, so from the side), then straight in at door 1 onto the platform with wsVehicleTour's atLanding on floor 1 (as js/liftpallets.js liftPalletTrip). That leaves out hangar, door 4 and the tight corners for the small ones. My proposal, not agreed.
2. Record each step with lineAdvance ('lift' on the platform, 'up', 'placed'), draw what stands there after a reload.
3. Then laser and AOI the same way; then oven, placer, DEK with jack, skates and tug (door 4 at x 5.6 and the lift rail at (4.7 to 5.1, -2) first: floor1-way.cjs in fix-factory-line6).
4. lineNewGame() last. Then points 4 to 6 of the coordinator's order (weather station's three, BUG-358 when told, floor 2 at real size): not begun.

## Commands (npm run build:site first)
- node scripts/live-line-roll.cjs [picture dir]     (KEY=laser or aoi; about 65 s)
- node .claude/handoffs/fix-factory-line7/line-roll.cjs     (LINE_ROLL anew, 3 s)
- PYTHONPATH=<numpy<2 for Python 3.12> blender -b --python tools/blender/workshop/machine_mover.py     (pip download --python-version 3.12 --only-binary=:all: "numpy<2", unzip)
- npm run test:affected -- <commit>
