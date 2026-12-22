Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/materials2: things act and look like what they are made of, part 2 (Materials #2, 2026-12-22)
Made from fix/materials c2e4ae5: merge after it. Read `.claude/handoffs/fix-materials.md` first (table, helpers).

## Done
- `js/softrest.js`: bed, quilt, pillow, sofa seat and the seat of what he drives sink under his own drawn shape and come back slowly. Bed 13.5 cm at the battery pack, sofa about 5 cm. He lies 0.09 units lower in bed; at the couch he now SITS on the sofa (he used to stand in front of it). Worked out 10 times a second while he moves, then hardly; nothing when nobody is on it or the camera is over 45 units off.
- `js/vehiclesurfaces.js`: the audit's 0 was wrong: every vehicle GLB material was one flat colour. Now by material name: tyres rubber, seats vinyl or cloth, steel, aluminium, paint, planks. Loaded tyres are flat where they stand and bulge (vertex shader; the hub and all heights are unchanged). More weight = flatter (load, him on a bike).
- `js/matterstate.js`: wet (one shared number in the shader of all lit materials; dry under the listed roofs; off on Low), `hotThing(mesh, { heat, secs })` glows and cools (used by the metal furnace), `clothSway(material, ...)` (post office flag, cafe parasols, knight's cape).
- `js/breakage.js`: `brokenLook(model, name)`: Bent/Snapped/Torn/Squashed items look it, in his hands too when a tool gives way on bedrock. Firewood rounds stand, hold, split.
- Gloves: held in the middle, both ends hang (9.8 cm, was 3.7). `softInOneHand`: soft things under 0.45 m go in one hand.
- Town, campus, yard: `surfaceOfFlat` in js/surfaces.js gives flat colours their relief. Flat meshes: town 541 -> 296 (the rest: glass, lamps, leaves), campus 273 -> 60, yard 28 -> 22, plants 33 -> 13. Stone, marble and soil finishes at 1.25 m a repeat. The uneven brick and plaster of the audit are LA's, not the valley's (plaster here 2 to 2.5 m).
- New table keys: vinyl, machined, stone, masonry. No old key changed.

## Numbers (High, headless; before = c2e4ae5)
Town textures 157 MB before and after, shapes 21 to 23 MB. Draws (picture+shadow): Workshop 509+57 -> 491+56; town 265+80 -> 245+78 at 38 s, but 221+89 -> 252+118 at 26 s, so town is within its own noise of about 30.
Gates at 97b75d11: npm test 1875 (1867 pass, 0 fail, 8 skipped), syntax, no duplicate names, build:site, build:web, smoke 133 models / 0 errors / 0 4xx, old save from main loads. After it only scripts/live-rest.cjs and papers changed.

## Commands
`node scripts/live-rest.cjs _site out bed,couch` | `matter-views.cjs _site out wet,inside,flag,parasol,hot,broken,split,seat,places` | `vehicle-views.cjs _site out pickup,tractor` | `CLOSE=1 node scripts/live-soft.cjs _site out "Welding gloves"`

## Next / open
1. Machines in the Workshop and north building: nothing done, needs the coordinator's go. Same go for hot metal on the plasma table (js/garage.js: `hotThing` on the cut plate) and a swing on crane hooks and slings.
2. js/welding.js: the bead already glows and cools (read in the code, not looked at live); the plates beside it do not glow yet.
3. No towels, coats or tarps hang anywhere in the valley: nothing to sway. Placing some is a new object (ask).
4. applyForce still breaks nothing when he stumbles with glass in his hands: it would destroy his things (ask Jeremiah).
5. Porches and parasols do not keep the rain off what is under them; farm buildings he puts up are not in `matterDryBoxes` (they get wet inside).
6. His thigh goes through the front of the forklift seat, before and after (driving owner). Sitting on the sofa his feet hang 4 cm above the floor.
7. Not looked at: the knight's cape, Low against before by picture, GPU time, Windows.
