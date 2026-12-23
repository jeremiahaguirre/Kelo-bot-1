Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models15 (Items and hands #4, 2026-12-23), from fix/item-models14 7416b255, with trial/eightythird 11ab88b9 joined
## Done, each played live (scripts/pop-check.cjs)
- LA's shops (BUG-359): Coastal Beach Gear has real goods on its shelves (js/lacoast.js laBeachGoods, laBeachGear). Everything on sale in the seven shops with stock was bought in turn (part `buy`). Cured: hats, scarf and glasses at Sunset Threads and two gadgets at Bright Byte (own stock, in his reach); a tee off a rail held edge on, 30 cm off (js/kelo-handoff.js keloHandoffUp measures square); what he carries stays on one arm as he pays, and he steps up to the counter (js/lashops.js laReachCarrying); hats and glasses put on by hand (laPutOn).
- Too big for his bag (over 1 m): paid, back on its stand with a sold tag, home as a Post Office parcel at real size (laLeaveForPost, js/latrip.js laUnpackBag; `full` in js/postoffice.js).
- Woodshop: planer fed in shorter pushes; the board's box is its own size (woodBoardStage; it was never the wrong size, three.js counted all its stages); dry-fitting he stands before the board.
- Snowman rolled, lifted and dressed by hand; hole in the ice drilled with a hand auger (js/weather.js iceAuger*, items/ice-auger.glb): old saves have it with their gear, a new game asks for it.
- Slate on Stage 2 and the backlot: both hands of the crew member on it (js/lastudio.js laPersonHolds). It floated before him.
- E-scooter: trial's ride home kept, its cable put in by hand (js/vehicles.js scooterRideHome).
## Tools
pop-check parts: buy (SHOP=, ITEMS=), snowman, parcel (PARCEL=). It says what an unnamed thing is made of, hidden or taken out. SEED= overrides the live parts' own dice: leave it out for live1 to live6, or they are all the same run.
## Checked
- Whole pop-check on one build, 1afe3c44: 209 parts, 62 km walked, 459443 frames of his hands, 0 page errors, 1377 finds of 161 kinds. Most, by their names, are floors, cabs and rooms shown or hidden for the lens; not every kind was looked into. What came after that build (auger, sold tag, paying at the counter) was played on its own: 0 hand finds; the auger's trip showed the Storehouse's shelf copies and belt screen.
- Frame time against trial 11ab88b9 (JS ms, GL not drawn, 20 turns). High, three runs, both orders: town +4.6, +3.0, -2.4 %, mean +1.7; north floors +4.7, 0.0, +0.7 %, mean +1.8. The trial against itself: 0.0 and +2.1 %. Low, one run: town -4.0, floors -5.4 %.
- Saves made on main (home and in LA) load: wallet, vehicle, edits there, 0 page errors.
- Full gates on 5dd66560 (only these notes came after): tests 3712 of 3712, both builds, smoke 165 models, 0 page errors.
## Open
1. Electronics floor's: the weather station's front panel (js/electronics.js), up to 33.4 m from his hands.
2. Unplugging the e-scooter: right hand 38 cm off for 119 frames, once (live2 with its own dice). He stood in the right place; cause not found.
3. Driving's: winching the rowboat on, left hand 21.5 cm for 11 frames (part boattrip).
4. A glass bowl and a PolyJet print appear on the Storehouse belt instead of coming from his hands (back-/re-glassstudio, -polyjet).
5. Not checked: the garage job (part job-garage returns false at once); collecting the woodshop piece (its job outlasts the part's 1500 s); whether the SLA print logged as failed is only the dice.
## Commands
NOCULL=1 JOBS=1 LOG=1 SITE=<site> SHOP=beachGear node scripts/pop-check.cjs buy out.json (SEED=31 for all but live1 to live6).
