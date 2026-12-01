# Look 2026 — step 2 final (branch `agent/look2026`, head 91ebb97, origin/main merged at 393257d)

Nothing is merged to main. Vehicles are not touched (other session). UI unchanged.

## What is in the game now (all levels unless noted)
| Area | Change |
|---|---|
| Light and post (Medium/High) | N8AO ambient occlusion (ISC/CC0, vendored, no eval); sun in-scatter in the haze; sky-dome clouds; richer grade, night grade that keeps the town readable |
| Water (Medium/High) | reflections of hills, buildings, trees (march through last frame's picture and distances; no second scene render); calmer near the camera |
| Terrain | original generated rock/ground relief maps (assets/textures/terrain/rock_n.webp, ground_n.webp; scripts/make-terrain-normals.py), cliff colour patches, calmer far grain; long terrain shadows from baked heights (Medium/High) |
| Trees and grass | broadleaf crowns of leaf cards with canopy light; firs with drooping needle-branch cards; curved two-part grass |
| Buildings | weathered walls (grime and splash at the base, rain streaks, board variation; floors exempt); window glass glows warm from dusk |
| Storehouse | steel pallet racking (blue uprights, orange beams, bay labels A1-01...), sealed concrete floor, yellow safety lines and walkway, roller-door drum and rails, LED work lights, stretch-wrapped pallets of stock; slots, walls, footprint and obstacle box unchanged |
| Items | fine surface wear on every item model; real folded reading glasses (had no model); dynamite/explosives in a locked red magazine box with 1.1D hazard labels and padlock (ready for the vehicles session's dynamite item) |
| Kelo-1 | sky rim light on every skin (skins otherwise untouched); carried things sit between his palms in every pose (they floated in front of him in poses other than walk/idle/dig) |
| Town life | rounded townspeople with their own height and build |

## Screenshots (DSF 2, 2560x1600, JPEG q90)
- `compare/<level>-<view>.jpg` before (main 13095fa) | after: High, Medium (`balanced`), Low (`fast`) x street, meadow, shore, golden, workshop (interior), night, lake; plus High storeout, storein (Storehouse outside/inside), cafe, postoffice, house.
- `items/closeup-tools|belongings|bigitem.jpg`: the same save's shelves on main and on the branch.
- `interaction/`: putaway-1..3 and pickup-1..3 (the game's own indoor camera takes over during the trip; pickup-3 shows the hammer gripped at its handle).

## Cost (software GL in the container, 640x400, no GPU)
| Level | View | Draw calls | Triangles | Software frame (not comparable, see note) | JS ms |
|---|---|---|---|---|---|
| High | street | 1278 -> 1328 | 317k -> 310k | 7.4 -> 5.7 s (-22%) | 32.3 -> 19.7 |
| High | meadow | 523 -> 541 | 274k -> 267k | 6.1 -> 5.5 s (-9%) | 17 -> 10.9 |
| High | shore | 1220 -> 1261 | 288k -> 291k | 8.5 -> 6.1 s (-29%) | 16 -> 15.5 |
| High | golden | 1313 -> 1373 | 308k -> 298k | 8.1 -> 6.3 s (-22%) | 18.9 -> 15.3 |
| High | workshop | 1280 -> 1324 | 342k -> 360k | 7.3 -> 5.2 s (-29%) | 38.5 -> 16.9 |
| High | night | 1198 -> 1257 | 298k -> 289k | 7.0 -> 5.2 s (-26%) | 28.1 -> 14 |
| High | lake | 1524 -> 1500 | 320k -> 311k | 7.5 -> 6.0 s (-20%) | 25.4 -> 18.9 |
| Medium | street | 1245 -> 1299 | 310k -> 302k | 6.8 -> 4.7 s (-31%) | 30.9 -> 19.2 |
| Medium | meadow | 514 -> 533 | 269k -> 258k | 5.5 -> 4.9 s (-10%) | 13.9 -> 10.7 |
| Medium | shore | 1188 -> 1247 | 282k -> 286k | 6.9 -> 5.5 s (-21%) | 17.5 -> 17.3 |
| Medium | golden | 1314 -> 1382 | 306k -> 295k | 6.9 -> 4.9 s (-29%) | 31.1 -> 14.6 |
| Medium | workshop | 1181 -> 1224 | 336k -> 351k | 6.2 -> 4.3 s (-30%) | 32.8 -> 16.9 |
| Medium | night | 1192 -> 1246 | 303k -> 292k | 6.4 -> 4.4 s (-31%) | 19.7 -> 15 |
| Medium | lake | 1395 -> 1453 | 315k -> 306k | 6.4 -> 5.0 s (-21%) | 22.2 -> 21.6 |
| Low | street | 1186 -> 1233 | 301k -> 289k | 3.6 -> 2.4 s (-32%) | 20.1 -> 16.6 |
| Low | meadow | 489 -> 503 | 262k -> 248k | 2.9 -> 2.1 s (-26%) | 12.3 -> 8.6 |
| Low | shore | 1153 -> 1206 | 277k -> 276k | 3.8 -> 2.3 s (-41%) | 19.1 -> 12.3 |
| Low | golden | 1183 -> 1230 | 296k -> 280k | 3.4 -> 2.3 s (-32%) | 16.5 -> 14.3 |
| Low | workshop | 1059 -> 1058 | 337k -> 339k | 4.0 -> 2.3 s (-44%) | 36.9 -> 14.4 |
| Low | night | 1102 -> 1141 | 283k -> 267k | 3.7 -> 2.2 s (-40%) | 28.7 -> 12.7 |
| Low | lake | 1303 -> 1310 | 306k -> 294k | 4.1 -> 2.6 s (-37%) | 21.5 -> 16.7 |

- Draw calls +0% to +5% (AO passes, reflection copy, rack parts); triangles mostly down (leaf cards are cheaper than the old balls).
- Note: the before and after perf runs shared the 4-core machine with different other jobs, so the software frame times are not a fair comparison; the earlier step-1 measurement with equal load showed +14-41% (High) and +9-50% (Medium) from AO and alpha leaves. **Real laptop iGPU and phone frame times are not measured.** The first-run benchmark still picks the level per device; Low has no post chain.
- Download: three bundle +253 KB raw / +112 KB gzip (N8AO); terrain relief maps +364 KB webp. No other assets.

## Tests (final code)
- `npm ci` (clean) and `npm run build:site`: pass. `npm run vendor:three` reproduces the committed bundle exactly.
- Regressions (qa kit from qa-results-brain2): reload, ui, chat, vehicle, haul, basement: all exit 0, page errors none (logs/reg2-*.log).
- Old save (general): a save from current main loads on the branch, marker found, no page errors.
- Old save (items): a save from main with 11 stored items (claw hammer, socket wrench set, tape measure, welding helmet, MIG welder, drill press, teddy bear, reading glasses, bent burner frame, cracked wicker basket, an AI-designed moon lamp) loads with 11 copies, 11 unique ids, every item with the new look, and two reloads leave everything identical. No migration is needed: saves keep only names, ids, slots and counts (and AI designs' parts lists); every model and thumbnail (in-memory cache) is built from those at load. Items whose look is built at load: all of them (tools, belongings, toys, store copies, weld-studio kit, wreck pieces, set-up machines, AI-designed items).
- Interaction check (qa/interact.js: put two tools away, take one down, hold it, put it back, NetNode and cafe visits):
  - walls/racks/furniture walked through: 0 in all runs.
  - shelf items overlapping / floating / sunk after put-away: 0 / 0 / 0.
  - carried item away from his hands (outside hand-offs): run 1 17 of 29 samples (max 1.56) -> after the carry fix 3 of 16 (max 0.67). **Not fully fixed:** the remaining cases are while he puts away two things in one trip (the second item swapped in). Reported, not hidden.
  - NetNode visit: completed in runs 1 and 2; run 3 hit the test's 5-minute wait under CPU load. Cafe visit: completed in all runs.
- Page errors: none in any showcase, perf or test run.

## Not done / open
- Cascaded shadow maps (replaced by baked terrain shadows: CSM would need every material re-hooked); interiors other than the Storehouse got only AO, rim, grade and weathering; townspeople still simple figures (rounder, varied builds); the two-item carry swap gap above; real GPU, Windows app and phones not run here.
