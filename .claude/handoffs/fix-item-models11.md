# Handoff: fix/item-models11 (Forklift #9, 2026-12-23), trial/eightythird merged
## Done, each seen live before and after
- BUG-245: the printer from the parcel stays one thing in his arms, on foot, up to its bench (there already); set down, turned to face him. js/printer.js printerKeep, printerOntoBench; js/additive.js setUpPrinter (called away: he goes on with it; after a reload: off its shelf).
- BUG-246: one charging cable, his hand takes the plug from post to scooter and back (js/escooter.js scooterCableTo, 16 cm at most); after practice wheeled onto its dock, no vehicle is moved the last metre by itself (js/skills.js).
- BUG-247: a hand let go of comes down slower (js/kelo-ik.js fallRate): 0.36 to 0.26 m in a tenth of a second at 20 frames a second.
- BUG-241: main puts the goods in the yard before his eyes, here they wait until nobody looks.
- For trial/eightysecond and 83: the e-scooter leaves its dock again (551067db, 1d0e48f7, be8447bb).
- BUG-244 (Item models #14): see git log; its tests now load js/realplaces.js.
## Pop-check, main b5c6cae against here, 39 parts
Printer and scooter pops of main: gone. From nowhere 12 to 5, set down then gone 13 to 0, jumps 22 to 11. Times in all 7546 to 7289: nearly all the Workshop hiding what is out of view (wsViewCull; without it shop1 675 to 0, the laser 67 to 17: NOCULL=1).
Left, on main too: the gift box shrinking in his hands as he unwraps it (4 of the 5), the acrylic offcut (the piece on the bench hidden as he takes it: the checker's own), rings on the water, LA traffic far off, 8 jumps of a ring while rowing, the deck of the floor he leaves by the lift.
Not run: built1, built2, yard1, dug1, winterlift (their play needs solid-page-out.js, which pop-check does not load).
## Open
- The e-scooter's way north past the corner at (20.9, -7.1): once held there 2 cm deep and gave up (Driving's).
- returnVehicleHome says no to bikes and the skateboard, on main too; reason not looked into.
- Far hands: canoe paddle, rug, backpack, the tote's 17 cm; BUG-227: not started.
- Not played live since BUG-244: glass, haas, resin and north prints, edm, the pcb line's gadget, collecting after a reload.
## Commands
SITE=<site> JOBS=2 TOP=30 LOG=1 node scripts/pop-check.cjs printer,scooter,practice,live1 out.json
