Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Owner: WS welding #8. Branch fix/ws-plasma, main merged in. No PR, no AI attribution. READY FOR TRIAL, code 70dbc34: npm test 2804/2804, syntax, names, both builds, smoke 0 errors, old saves ok.
Files: plasma part of js/garage.js, js/weld*.js, js/shopmaker.js (migtig plan), js/matterstate.js (craneSway), rack in js/forklift.js, wsFloorKit in js/workshopbuilding.js.

## Done
- Plasma table, wing, spare pallets, BUG-120: see git log of #7 (29bb91ca, 0bc83043).
- Carried part (item 1): was the carry of a part by its hub; fixed by garage-yard's garageTake. Live at normal cut time: palms at most 10.6 cm from what he carries, torch at most 0.027 u a frame. His hands leave the console now and then on purpose (the 'machine' clip: he steps back to check).
- Studio welder: weld-cart.glb (tools/blender/workshop/weld_cart.py), marks in WELD_CART_MARKS (js/weldstudio.js), test tests/weld-cart.test.js. 8-inch spool.
- Bench 0.9 back (70 cm behind him). BUG-93 rest: weldHotPlate / weldHotAdd (js/welding.js).
- Stainless could never be TIG welded: the TIG rods matched the MIG wire's pattern. Fixed, tested.
- His own fingers are not drawn inside a worn glove (the thumb came through in a tight fist).
- Old saves: garageMigrateSave (on main) ran before the save was loaded; called from js/main.js now, with plasmaMigrateSave.
- Scan for hanging things (floors 1 to 3) and its fixes: signs, wing lamps, bar stock, sawhorses, bench grinder shaft, plasma table shelf.

## Not possible / open
- A 4 x 4 ft or 1.2 x 1.0 m sheet by forklift square to the plasma table: rows clear through door 5 are z <= -10.5, the turn needs z >= -9.75. The table's stock is 0.4 x 0.3 m, 3.2 kg, by hand.
- After the live jobs the table moved 0.2 back (door 4's turning box): tests only, no plasma job run live since. The hitch's timed cut step (js/machines.js) also only by tests.
- Crane run: 3 single frames at 20.6 to 22.8 cm (a gift was in his arms, put there by the check's own start); 0 jumps.
- gloves in live-gloves.cjs, both proportions: looked at before his fingers were hidden inside; not looked at again after. The gun from its hook to the table: only by numbers, 0 jumps.
- The floating scan leaves 5 bits on floor 1 within 3 cm, and 3 to 5 small ones on the DED cell and the FDM printer that looked right in the pictures.
- Next, NOT started: nitrile gloves pulled on finger by finger, new branch from main once this is merged. They are only used up and spoken of today (useWorkshopSupply('gloves') at js/additive.js 1234, 1378, 1481, 1571, 1668; garage.js, plasmaCut). Idea: a thin glove model like tools/blender/items/models/welding-gloves.py, bent by js/weldgloves.js's code (its numbers are in WELD_GLOVE: make them a parameter), taken from the box on the station.

## Commands (from .claude/handoffs/fix-ws-plasma-probes; build first; SITE, PORT, MODE by env)
- node look.cjs plasma.js|fork.js (MODE=sheet|pallet)|scan.js (MODE=1..3)|glow.js|hitch.js <shots>
- SETUP=0 SHOP=bracket [METAL=stainless] node scripts/live-weld.cjs <shots>; HEAVY=1 for the crane
- node scripts/live-plasma-oldsave.cjs <old _site> <new _site>
- Models: PYTHONPATH=<numpy<2 for Python 3.12> blender --python-use-system-env -b --python tools/blender/workshop/weld_cart.py
