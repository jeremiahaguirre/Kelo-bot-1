Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Owner: WS welding #6. js/welding.js, js/weldgloves.js, js/weldcrane.js, welding parts of js/workshop.js and js/shopmaker.js, tests/weld*.test.js, scripts/live-weld.cjs, scripts/live-gloves.cjs, the welding-gloves model.
Branch fix/ws-welding2 = fix/ws-welding (aaf77dd) + origin/main + fix/north-ceiling 29720bc: ONE branch to trial. fix/ws-welding stays as it is.

## Gloves (BUG-78, BUG-98)
- One model: tools/blender/items/models/welding-gloves.py -> welding-gloves.glb (three fingers and a thumb, sewn to Kelo's hand after the Lincoln K2979 pattern; 0.298 x 0.249 x 0.03 m as a pair). js/weldgloves.js takes the two gloves out of it; its numbers (WELD_GLOVE) and the script's go together.
- A glove is bent on the processor from a row of 26 frames along it (lying / hanging from a fist / on his arm, mixed; wgRow, wgTurn) and one short row per finger. State per glove: at 'cart' | 'held' | 'on' | 'carried'. Saved: only weldSetup.glovesAt ('cart' | 'hands'); a reload or a job cut short puts both on the welder (weldGlovesSettle).
- Order: weldGlovesOn (left, then right), weldGlovesOff (right, then left), he stands at WELD_SPOTS.gloves. weldGlovesCarried: fetched, both cuffs in one fist.
- Arm poses come from a search with his real joint lengths (WELD_GLOVE.arm, .across; weldRig.turnWant turns the helping arm in its shoulder). The adult proportions (?keloadult=1) have their own numbers, NOT seen live.
- js/surfaces.js swaps any shape it has not laid out for a copy: geo.userData.surfaceUV = 'glove' keeps ours.

## Commands
- node --test tests/weld-gloves.test.js (2 s; cover of every finger and the palm, cuff, steps, carried, cut short)
- npm run build:site && ONLY=on|off|stills|carry|reload node scripts/live-gloves.cjs <shots> (about 1 min each; ONE browser at a time, nothing else running)
- BEAD_MS=2000 [SETUP=0] [HEAVY=1 [ASK=1]] [SHOP=bracket] node scripts/live-weld.cjs [shots] (10 min and more)

## Also done here
- Heavy welds: pose ended before he walks, he straightens up on the way: HEAVY=1 0 frames over 20 cm (drawn max 18.7). HEAVY=1 ASK=1: waits, asks once, given two, forklift brings one, piece out on its pallet, 1 spare left. Pallets sent as material are now taken out of his belongings (test).
- SHOP=bracket reached its shelf in 3 runs of 3. The cause of #5's first failure was never found and it was not seen again.
- Grinding a near seam: weldGrindStand. No torch in his fist while he fetches hood or gloves (js/scene.js goes by the word "welding"). The gun goes from its hook to the table in his hand. These last two are not looked at in a live picture.

## Open
- Fitting the regulator: 20.2 cm in two frames (solved, not as drawn).
- Nitrile gloves (additive.js): the shape and pose functions take any glove cut to WELD_GLOVE; not started.
- Next branch, plasma table and MIG/TIG in the wing (floor plan). On paper, wing-local: a 4x4 ft table (Torchmate 4400, 74 x 67 x 63 in, 1,322 lb, from a web search summary: confirm) = 3.0 x 2.7 u. At (4.8, -14.6) it overlaps the bar rack (x from 5.85) by 0.28 m; at about (4.2, -14.6) it clears the rack and the aisle (z -13) and the bench stand. Both WELD_SPARES then have to move (pallet racking?). Not checked: forklift route with a sheet, where he stands, the MIG/TIG welder's spot.
