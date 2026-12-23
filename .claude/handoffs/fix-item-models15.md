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
