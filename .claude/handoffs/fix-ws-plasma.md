Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Owner: WS welding #7. Branch fix/ws-plasma = fix/ws-welding2 e877922a + main 8b5f7380. NOT ready for trial: full gates not run. No PR, no AI attribution.
Files: plasma and garage parts of js/garage.js, js/weld*.js, js/shopmaker.js (migtig plan), js/matterstate.js (craneSway), rack in js/forklift.js, wsFloorKit in js/workshopbuilding.js.

## Done
- Plasma table (29bb91ca, 0bc83043): tools/blender/workshop/plasma_table.py -> plasma-table.glb, 1.880 x 1.600 x 1.702 m (tested). Torchmate 4400 74 x 67 x 63 in, 1,322 lb: from web search text of Lincoln/Torchmate documents; the sheets themselves are blocked by the network policy (403), so NOT read. Slat height 0.86 m, console and sections are estimates. At (4.2, -14.42) wing-local, front to the aisle; 0.09 m from the bar rack, 0.04 m from the aisle line, 0.26 m behind him at the bench (tight; the maker asks for 0.9 m round it). The water under the slats takes the fumes.
- Live, one job start to finish (probe plasma.js, cutting time shortened, supplies given): made 1 gusset, 0 page errors, palms 2 cm from sheet and console once there.
- MIG/TIG welder = the studio's own welder on its cart (no second machine). weldProcessNow(metal): stainless TIG unless he has the stainless MIG wire, others MIG.
- Hitches and racks: cut on the table, then really welded; an order gets 'weldstudio' as next shop (fabricationCutDone, old orders too). Cracked frame -> garage hall.
- Spare pallets: a stack of two at floor level in the racking (middle upright and lower beam taken out); the truck takes the top one first, forks raised. Plan test clear, both pallets.
- BUG-120: tool cabinet and swarf bin are models that stand on the floor (measured 0.00).
- BUG-93, part: the plasma cut glows and cools (seen); hooks of the Workshop cranes and the weld jib swing (craneSwayAdd, test only, NOT looked at live).
- Tests run: plasma-work, weld*, matterstate, workshop*, shop*, bundle-load, guard-names, jobtimes, 4 forklift files: all pass. test:affected was never finished (forklift-sheet-bed is slow, BUG-100).

## Next
1. Look at the carried part: in plasma-job.jpg (bottom left) it hangs in the air away from his hand while he walks to "Setting ... down". Not measured. js/garage.js plasmaCut, wshTake.
2. The torch moved 0.82 units in one frame in that run. The cut was shortened to a fraction of a second there, so it may only be the probe: measure at the real time.
3. One MIG and one TIG job live: scripts/live-weld.cjs (SHOP=bracket; for TIG a stainless product, with argon, tungsten, ER308L rods); then a hitch order through both shops.
4. Forklift live: a spare pallet off the stack; a 4 x 8 ft or 4 x 4 ft sheet (40 kg) to the table's front: NOT checked, not even planned. Jib reach with the table there: not checked.
5. Old save from main: load it; a hitch or plasma job under way at the old spot; Kelo or a pallet standing where the table now is.
6. BUG-93 rest: plates beside a weld glow. Idea: hot points in the pieces' own material (onBeforeCompile, a small shared uniform array fed from weldRig.bead.ripples), no lights.
7. A scan for other floating things in the Workshop (only the cabinet and the bin were found, by reading and by eye).
8. The studio's welder cart is still drawn by hand and not a real machine's size (case 0.39 x 0.26 x 0.28 m; Power MIG 215 MPi 0.59 x 0.28 x 0.38 m). A Blender one moves the gloves' and hoses' marks.
9. Items 4 (adult proportions with gloves, torch while fetching, gun hook to table, thumb pixels, regulator 20.2 cm) and 5 (nitrile gloves) of the task: not started. 10. Full gates.
For Workshop #14: craneSwayAdd(rig, ...) fits the north jib's rig too (as in js/weldcrane.js).

## Commands (from .claude/handoffs/fix-ws-plasma-probes)
- npm run build:site; node look.cjs e.js <shots> (views, 20 s); node look.cjs plasma.js <shots> (one job, about 3 min; alone on the machine)
- Models: PYTHONPATH=<numpy<2 for Python 3.12> blender -b --python tools/blender/workshop/plasma_table.py
