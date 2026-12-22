Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/materials: things look and act like what they are made of (Materials #1, 2026-12-22)
From main, with fix/item-models a2e44670 and fix/perf-render 614745c merged in: merge after those two.

## What is there
- `js/surfaces.js`: the one table `SURFACES` (photo set or drawn texture, real tile in metres, relief, roughness, `soft` = bending length in metres). `surfaceMaterial(key, colour)` = the shared material; `surfaceDress(mat, key)` = put it on your own material (its colour stays); `surfaceUVs(geo, key, metresPerUnit)` = real-size layout, grain along the length. Items: `surfaceItem` in buildItemModel3D, GLBs by their material names (`SURFACE_PART_NAMES`). finishMaterial wood/steel/iron/copper/brass/gold/painted/paintedwood/nylon now go through it. Objects are laid out at real size when js/chunks.js registers them (1.5 ms a frame), machines in mmJoin, buildings in mergeStaticMeshes.
- `js/softness.js`: `softFrame` bends only what he holds (cantilever over his palms, sag between them, swing when he walks, flat again when laid down). `softSheetGeometry` (cloth lying flat), `softBoxGeometry` (cushion), `softBentGeometry` (hangs over an edge).
- `js/softitems.js`: aprons, belt, wallet, rag, hide, tarp, hammock, flag, newspaper, map, cardboard box, sheet metal, rubber mat (were a grey orb or plywood).
- House: quilt, mattress, pillows, sofa, rugs, book covers. js/picturebatch.js: surfaces join across colours.
- Photos: 12 Poly Haven sets (CC0, CREDITS.md). Low loads none. Eight cloths and the maple are 512 px, not 1k as asked: at 1k town used 206 MB of texture (before: 113), now 165. To go back: ship `_1k` files and drop `px: 512`.
- ambientCG not used: its downloads redirect to acg-download.struffelproductions.com, thumbnails to acg-media (403 here). Cardboard, paper, rope, rubber, brushed and galvanised metal are drawn by the game.

## For Welding #5 (js/welding.js, pull-on gloves; nothing changed there)
`weldMat` -> `surfaceMaterial('leather', 0x8a2b1c)`; after building a glove part `geo = surfaceUVs(geo, 'leather', { x: 1/1.6, y: 1/1.6, z: 1/1.6 })` (metres per unit). A cuff or strap that hangs: `softBentGeometry(geo, a, b, 'leather')` once at build time (geo along x, y up, in metres). Fingers bend with his hand bones, not with this.

## Commands
`node scripts/material-audit.cjs _site out.json` (counts per area) | `material-shots.cjs _site out.png high "Name|Name"` | `live-soft.cjs _site outDir "Name|Name"` | `surface-views.cjs _site outDir high house,house2`

Pictures: `.claude/handoffs/fix-materials/` (items and house before/after; live: held, walking, laid down).
Gates 2026-12-22: npm test 1861 (1853 pass, 0 fail, 8 skipped), syntax, no duplicate names, build:site, build:web, smoke 133 models / 0 errors / 0 4xx, old save from main loads. High, headless, joins settled: draws picture+shadow town 317+127 -> 252+101, Workshop 576+162 -> 591+178.

## Not done
1. Flat single colours left (audit, High): town 517, campus 250, north yard 58, north 1 78, north 4 52, house 77, plants 39, LA 508 meshes. Vehicles were never separated by the audit (counted 0).
2. Workshop and north rooms seen only unlit (he was not in them): no close-up of machines looked at yet.
3. Behaviour: tyres and seats under load, hot metal, wet things, applyForce outside the pit and bedrock (it is called only there), hung things.
4. LA: brick and plaster at uneven scale (0.41 to 3.7 m, 0.28 to 4.4 m a repeat): LA owner's files.
5. Wrong models found: fishing net = a fish, plastic crate = a wooden crate, brass bell = a stone, sandwich = an egg shape (Item models #2).
6. GPU time and Windows not measured.
