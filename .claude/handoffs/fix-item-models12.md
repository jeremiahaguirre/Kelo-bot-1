# Handoff: fix/item-models12 (Items and hands #1, 2026-12-23), from fix/item-models11 f4384013
## Done, each played live
- North machines, resin and the board line to the finished thing, collected in the same visit (`back-<machine>`) and after a reload (`re-<machine>`: haasvs1, mjf, sla, edm, pcbline). Cured: the MJF build unit pulled by both hands, walking backward; unpacked where it stands when the gap beside the station is too narrow (before, the part flew in from 18 m); the PolyJet print stays on its tray until he takes it; a piece he takes goes from how it lies into his hands (it turned at once), js/garage.js, js/kelo-handoff.js.
- The five parts built1, built2, yard1, dug1, winterlift play in the pop-check: nothing pops. (yard1 and built2 each have one walk that ends short of its goal.)
- BUG-281: Solid world #4's cure is in (this branch's own was taken out). LA has no bed he sleeps in; farmhouse: ITEMS-3.
- BUG-227: 16.3 cm at most at the oil change up to where it stops, 5.7 at the go-kart's notching. Far hands (part `hold`): paddle 5, rug 13.5, tote 7 cm; the backpack hangs from one hand by its loop, the other is free.
- Gifts: the box as large as the thing, set down, lid off, thing taken out (js/items3d.js unboxInHands). Pictures looked at.
## Open, worst first
- BUG-302 (new from the coordinator, not started): filling an empty vehicle from a can (js/fueldepot.js, fix/play-check a168149, soon in trial/eightythird) he has his back to the truck and does not pour. Wanted: he faces the filler, can in both hands, tips it, spout within 20 cm of the filler, sets it down after, as the card says.
- ITEMS-1: the oil change stops part way, no fresh oil. Pan at (8.3, -6.09) to (-11.85, 10.9); obstacles near the pan: (7.64 to 8.55, -7.4) r 0.62. js/oilchange.js oilWay.
- ITEMS-2: hand on the oil jug up to 40 cm off while it tips. A fixed grip per hand made it worse, taken back.
- ITEMS-3: asleep at the farmhouse he stands outside its door.
- At the Post Office the small parcel from his box still becomes the big wrapped one in his hand at once.
- The e-scooter stops and goes the other way in one frame at the corner (22.1, -3.7), 0.2 u (Driving's).
- The MJF unit is mostly unpacked in the aisle: amTurnUnit and amSlideUnit find no room beside the station.
- Not looked at: rings on the water and while rowing, LA traffic far off, the deck by the lift.
- Getting up out of bed in the joined trial: legs through the mattress (tasks.md BUG-281).
## Frame time against 7df93c6a, before the last merge
Both orders averaged: Workshop floor 1 High +1.8 %, Low +1.5 %; floor 2 High +1.4 %, Low -1.5 %; north High +0.6 %, Low +2.0 %. One copy a run: single readings differ by up to 4 points, one was +3.4 %.
## Commands
Affected tests in this clone: node scripts/affected-tests.mjs f4384013 (without a base it finds none and picks 0).
SITE=<site> NOCULL=1 JOBS=2 LOG=1 node scripts/pop-check.cjs back-mjf,re-sla,hold,gift out.json; SIDE=-1.9 node scripts/pop-film.cjs gift Unwrapping out.jpg; node scripts/live-bed.cjs <dir>; js/ of a site must not be rebuilt while a run uses it: copy _site first.
