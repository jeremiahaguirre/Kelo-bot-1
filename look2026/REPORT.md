# Look 2026 — Step 1 showcase (branch `agent/look2026`)

Owner's ask: the game "looks like a game from 2009"; make it look like it belongs in 2026, for the whole game.
Vehicles are done on another machine (`agent/vehicles2`); this branch is everything else. Step 1 = the new look
on 5 views, High and Medium, before/after, plus a plan. **Waiting for the owner's go-ahead before step 2.**

## What changed (verified in the screenshots below)
| Area | Change | Levels |
|---|---|---|
| Ambient occlusion | N8AO (ISC/CC0, vendored into `js/vendor/three/three-global.js`, no eval): soft contact shade in corners, under eaves, where walls meet the ground, under Kelo-1 | High (Medium quality), Medium (Performance quality, half resolution) |
| Atmosphere | Sunlight scattered by the haze, from the depth buffer: warm glow around a low sun, far hills soften into it | Medium, High |
| Sky | Lit procedural clouds in the sky dome (three's Sky clouds), thicker in bad weather | Medium, High |
| Trees | Broadleaf crowns are alpha-cut leaf cards (ragged leafy edge, sky through gaps, light through the canopy) instead of lumpy balls; fewer triangles than before; seasons, chopping, wind unchanged | all |
| Grass | Curved two-part blades, dark roots to light tips, no dark back faces | all with grass |
| Terrain | Far rock/grass grain calmed (no speckle), near bump softened | High/Medium (bump), all (far grain) |
| Townspeople | Rounded figures (capsule torso and limbs, neck) instead of sticks | all |
| Grade | A little more contrast and saturation | Medium, High |

Not changed yet in step 1 (they are in the plan): water, rock/cliff surfaces, buildings and props, interiors' lighting, Kelo-1's materials, shadows at a distance.

## Screenshots (deviceScaleFactor 2, 2560x1600, JPEG q92)
`compare/<level>-<view>.jpg`: before (main, left) and after (right). Full size: `shots/before|after-<level>-<view>.jpg`.
`balanced` = Medium. Views: street (Main Street, Kelo-1 in frame), meadow (west meadow with trees, Kelo-1), shore (lake shore by NetNode, Kelo-1), workshop (Workshop interior, Kelo-1), golden (Main Street at golden hour, Kelo-1).

## Cost (software GL in the container, 1280x800, 5 frames per view; no GPU here)
Draw calls and triangles per frame, before -> after:

| View | High calls | High tris | Medium calls | Medium tris |
|---|---|---|---|---|
| street | 1278 -> 1291 | 317k -> 304k | 1246 -> 1273 | 310k -> 298k |
| meadow | 522 -> 531 | 274k -> 269k | 514 -> 524 | 270k -> 260k |
| shore | 1205 -> 1212 | 287k -> 288k | 1193 -> 1200 | 282k -> 283k |
| golden | 1329 -> 1333 | 309k -> 293k | 1308 -> 1349 | 306k -> 291k |
| workshop | 1318 -> 1325 | 355k -> 361k | 1217 -> 1225 | 348k -> 352k |

- Draw calls +0.3% to +3% (the AO passes); triangles mostly down (leaf cards are cheaper than the balls).
- Software-GL frame time rose 14-41% (High) and 9-50% (Medium). That is fill-rate cost (AO pass, alpha-cut leaves) on a CPU rasteriser; **real laptop iGPU frame time is NOT measured** (no GPU here). The first-run benchmark still picks the level per device.
- JS ms per frame: noisy over 5 frames (12-40 ms, both builds), no clear change.
- Download: +253 KB raw / +112 KB gzipped (N8AO in the three bundle). No new image or model files.

## Tests (on the branch, origin/main merged at 142b339)
- `npm ci && npm run build:site`: passes.
- Old save: a save written by main loads on the branch (marker found, page errors none).
- Harness regressions (qa kit from qa-results-brain2): reload, ui, chat, vehicle, haul, basement all exit 0 with page errors none (logs/reg-*.log).
- Page errors: none in any showcase or perf run.

## Blocked hosts
ambientcg.com, dl.polyhaven.org, api.polyhaven.com answer 403 from this machine's proxy, so no CC0 PBR texture
sets or HDRIs could be fetched from them. npm and raw.githubusercontent.com work.

## Plan for step 2 (whole game), with estimated cost
| # | Work | Visual gain | Est. GPU/size cost | Effort |
|---|---|---|---|---|
| 1 | Water: screen-space reflections of hills and buildings on High, sky-env + fresnel tuning and depth-tinted refraction on Medium, shoreline foam rework | big (shore is unchanged now) | High: one extra full-screen pass; Medium: shader only | 1 session |
| 2 | Rock and cliffs: generated (original, CC0-style) tileable rock/grass/dirt/sand normal+roughness maps, triplanar on cliffs, macro colour variation and strata | big (mountain wall is the biggest grey area) | ~1-2 MB textures (webp), 1-2 extra texture reads | 1 session |
| 3 | Firs: needle-card fringes on the cone tiers (like the broadleaf cards), distant forest impostors | medium-big | triangles about level, more alpha overdraw | 0.5 session |
| 4 | Shadows: cascaded shadow maps (three addon CSM) on High so far buildings and hills get shadows; Medium keeps one map | medium | High: +1-2 shadow passes (draw calls) | 0.5 session |
| 5 | Buildings and props: AO-friendly materials, roughness/normal detail on siding, brick, roofs; warm window glow at dusk; facade trims | medium | shader only, small textures | 1 session |
| 6 | Interiors (Workshop, cafes, house): bounce-light fill and AO tuning, light cookies/spots, emissive panels | medium | a few lights per room (only when inside) | 0.5-1 session |
| 7 | Kelo-1: clearcoat/metal tuning under the new light, rim light, eye glow kept per skin | medium (character close-ups) | none | 0.5 session |
| 8 | Townspeople and ambience: better proportions, simple faces/hair, clothing variety; smoke/dust in the same light | small-medium | a few hundred triangles | 0.5 session |
| 9 | Night: light pools, lamp bloom and haze around lamps with the new post | medium at night | none extra on Medium | 0.5 session |
| 10 | QA: all levels, phone (Low), regressions, perf per view, old saves | — | — | 0.5 session |

Low (phones) keeps no post chain; the foliage/grass/people geometry changes apply there too (they are cheaper or equal in triangles).
