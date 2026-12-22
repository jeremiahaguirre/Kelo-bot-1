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
