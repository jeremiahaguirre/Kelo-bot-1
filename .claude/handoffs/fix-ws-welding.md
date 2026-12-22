Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Owner: WS welding #6 next. js/welding.js, js/weldcrane.js, welding/sculpture parts of js/workshop.js, makerWeldRun(+makerWeldStore) and MAKER_OUTSIDE_SHOPS.weldstudio in js/shopmaker.js, tests/welding-*.test.js, tests/weld-crane.test.js, scripts/live-weld.cjs. Not yours: machines.js, forklift.js, projects.js, garage.js, kelo-ik.js, animations.js (#10; requests to the coordinator).
Branch fix/ws-welding, code aaf77dd: READY FOR TRIAL. fix/workshop-work ab03bed merged (454c887; holds main and the BUG-66 back-wall fix). Commits without AI attribution (GEMINI 4.4).

Done (#5)
- Carry (689b457): carrying arm eases joint by joint to one pose (WELD_CARRY). Live STOP_CARRY=1: set-down max 11.5 cm (was 24.6), 0 frames >20.
- Parts over 25 kg (BUG-46): real (shop cabinet one part 62.1 kg, Dome 46.2, Mountain 29.2; AI limit was 268.7, now fitted to the pallet deck, about 63 in a 150-design search). Pillar jib crane assets/models/workshop/weld_jib.glb (500 kg, 2 m jib; ABUS LSX class from web search summaries, estimates marked in weld_jib.py), js/weldcrane.js: radio remote in his left hand, slings, slews while he stands clear, guides it down by hand. It serves the floor stand and the pallet, not the table (nothing heavy is built there).
- Pallet at studio-local (2.55, 2.45), in front (the old spot stood in the back wall). Drawn only when the Haas VS-1 is off that floor (weldPalletRoom); spares WELD_SPARES (5.1, 3), (7.4, 3) only when VS-3 is (weldSpareRoom). Next heavy piece: forklift brings a spare (weldPalletBringPlan); none left: asks for two (WELD_PALLET_ITEM).
- No pallet to be had: sculptures and shop orders wait, nothing begun, through a reload, said once (weldPalletBlocked, creation.saidWait).
- A weld job waits until he is out of any building and no drive runs (09c379b); it had counted as a failed try. Possibly also #4's first forklift failure; not confirmed.

- A shop piece waits for its real model (5391c23) and is welded from at most 8 real sections (a bracket was 32 parts, 2d148cb). The forklift-out waits for the errand he is on (7eb6de1): begun mid-errand it was refused at once, likely also #4's first failure.

Gates on aaf77dd: npm test 1927 pass, 0 fail, 8 skipped; build:site, build:web, smoke 104/0/0. Old save from main bd39b69 (heavy piece welded on the table, a waiting build, welder set up, wallet), checked on 454c887: loads whole, 0 errors.
Live (Haas mills taken off the floor by the script, shadows off). On aaf77dd HEAVY=1: placed, drawn 0 cm off its pallet, crane step max 2.3 cm, guiding hand 1.8 cm, jumps 0, errors 0. Before the last merge: HEAVY=2 both pieces, the 2nd on a forklifted pallet; HEAVY=1 SETUP=0; SHOP=bracket (on its Storehouse shelf); SHOP=chair HEAVY=1 (51 kg, outside on its pallet).
Open: one drawn frame over 20 cm a heavy run with a thing in his right hand (23.3, 21.7 cm; step not found). First bracket run never reached the table, cause not found, not seen again. Asking for more pallets when both spares are used: unit code only, not run live. Not measured live with a real Haas move.
Merge: heavy pieces only start once the VS-1 is off the Workshop floor (spare pallets: the VS-3 too), so close to fix/north-ceiling.

Next
1. GLOVES (Jeremiah): he really pulls the welding gloves on over his fingers. Now s.glovesAt flips to 'hands' and weldRig.gauntlets become visible (js/welding.js, search glovesAt / ensureWeldGauntlets).
   - A left and a right real-size leather gauntlet (about 35 cm, finger tubes for his own fingers and thumb, open cuff). fix/item-models a2e44670 has welding gloves (0.365 m) and a TIG torch: see its .claude/handoffs/fix-item-models.md; use them on the cart if they fit, worn ones to match.
   - One glove by the cuff, other hand pushed in, slides from fingertips to wrist, a tug; then the second with the gloved hand. Off: pulled by the fingertips, laid back on the welder one at a time.
   - Cover hand and fingers fully, bend with his fingers on gun, clamp and filler rod.
   - Flexible leather, not a block: grained, slightly worn; soft cuff opens as the hand goes in; creases at knuckles and wrist; lie slack on the welder. The look behind ONE function: Materials #1 (fix/materials) brings leather and bend helpers. Don't wait for it.
   - Each glove always in exactly one place (welder, in a hand, on a hand), also after a reload or interruption; old saves with glovesAt load. Shared put-on/take-off helper, model as a parameter (nitrile gloves later).
   - Proof: live close-ups of each step, largest finger-to-glove gap, a test on the states.
2. Plasma table and MIG/TIG welder come down beside the crane once VS-1/VS-3 have left (not on this branch). Proposed table spot: studio-local about (7.6, 3.0), where spare pallet 2 stands (that spare moves or goes); sheet by forklift, the crane does not reach it. NOT checked against its real size or the forklift's route.
3. Wording in js/forklift.js (#10): "The empty pallet is on a pallet in the CNC hall".

Commands
- node --test tests/welding-jobs.test.js tests/welding-pallet.test.js tests/weld-crane.test.js tests/welding-work.test.js
- npm run build:site && HEAVY=1|2 [SETUP=0] [SHOP=bracket|chair] BEAD_MS=2000 MAX_S=2400 node scripts/live-weld.cjs <shots dir>  (one browser at a time, nothing else running: a loaded machine stalls his walk)
- crane model: PYTHONPATH=<numpy for Python 3.12> blender -b --python tools/blender/workshop/weld_jib.py
