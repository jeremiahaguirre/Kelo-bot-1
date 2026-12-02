# Map 2026: report (branch agent/map2026)

Head **5bc95a0** on agent/map2026, built on main e673bba (look2026). Nothing is merged to main. Shots: `shots/` (boot views), `renders/` (rail off/on, quarry, early/late saves). Tests: `qa/` on this branch.

## What changed
- **One data file**, `js/sitedata.js` (SITE): the valley, lake, terrain, every site and pad, the valley's roads, the runway field, helipad, plants, quarry, gold vein, balloon field, farm sites, forests, the reserved rail corridor and the Trade Counter plot. `siteMapForAI()` gives the AI its map description.
- **Open valley terrain**, `js/siteterrain.js`. Foothills rise at about 1:7 to the west and north, with no cliffs behind buildings. Mountains appear only past the map's edges, gentle and capped. The runway's low gap runs north, and a rocky knoll stands behind the quarry. The town, the Workshop campus and the north yard keep their coordinates and ground heights.
- **Valley ground**: 120-unit tiles, each with three levels of detail. Near cells are 3/4/6 units on High/Medium/Low, then 12, then 24. Tiles are culled off screen, have skirts, and the medium and far levels share exact edges. Forests have ragged edges and full-size firs; meadow trees grow in clumps. Clouds and haze are tuned for a valley about 1 km across, and the haze thins as the camera climbs. The Map tab gains a whole-valley sheet.
- **Runway field**: 800 m (720 m strip), as the owner decided. The south end and taxiway are unchanged.
- **Concrete and asphalt plants at real size**, `js/plantsite.js`:
  - batch plant: 5 m clear under the mixer deck, 3 m × 19 m silos, a four-bin feeder, a 30 m belt;
  - asphalt plant: a 2.4 × 10 m drum, baghouse, 15 m stack, a 4.5 m-clear hot silo, two bitumen tanks;
  - one-way truck loop with an 18 m weighbridge on the way out, a washout and a site office;
  - one solids list drives the models, the far stand-ins, the collision and the Map tab.
- **Stone quarry**, `js/quarry.js`: a new `state.quarry`, undeveloped in every save.
  - Development plan: research, gear, survey, strip, haul road, crusher and screens.
  - Shifts: drill, blast, load (excavator), haul (dump truck), crush and screen.
  - Three stockpiles feed his plants first; the rest is sold at the weighbridge.
  - Benches are cut into the knoll.
- **Railway, Valley/North Yard stations, tunnel portal, level crossings and the Trade Counter building**, `js/railway.js`: drawn only while `state.unlockedFeatures.laExpansion` is set. The corridor and the Trade Counter plot are always kept free, and while the expansion is off nothing mentions a railway. Hooks for the LA branch: `laExpansionOn`, `railHomeStationInfo`, `railLinePoints`, `tradeCounterSpot`, `laHomeStationSpot`, `laTunnelPortalSpot`. The crossings follow `laTrainOnLine`, and the quarry pauses on `laIsAway`.
- **Helipad** at its own site, (205, -182), with 48 units clear. The only `js/vehicles.js` change is one line: `AIR_SLOTS` reads SITE.
- **Balloon field** on the west meadow. The farm's candidate sites are east of the plants. Paths cross the open valley directly.
- **Look fixes found on the way**: a guard pass after the scene render turns NaN, infinite, negative or out-of-range pixels into their good neighbours' average. One NaN pixel spread by the bloom had turned the whole quarry view black, and under 4x MSAA the seams between ground tiles gave white dashes on hills. The site cabins are now an off-white grey, so they no longer glare in the bloom up close.
- **One-time migration**, `js/sitemigrate.js`: stamp `kelo1_map2026_v1` plus `state.siteVersion`.

## Old saves (verified: `migrate/migrate-report.json`)
Saves were built on the live main game (e673bba), then loaded on map2026:

| Save | Runway | Farm | Landscaping | Vehicles | Second load |
|---|---|---|---|---|---|
| early | none → none | stage 0 | 3 edits + 1 pour reset | dump truck off the old plant site | identical, no re-run |
| mid | step 11 (paving), section 4/8, moved onto the 800 m field; its edit matches | stage 1 moved to the new east site: buildings, fields, earnings identical | reset; finished road kept | tractor moved with the farm | identical |
| late | finished (asphalt, lights) on the new field | stage 2: barn stalls, coop, 12 cows, 40 hens identical | reset; finished road kept | as mid | identical |

No page errors. Kelo wakes in front of his house.

## Quarry end to end (verified: `quarry/quarry-report.json`)
- The whole plan ran (research → first shift), then a second shift from the repeating task.
- 800 t in total: 140 t filled his plants' bins, 160 t was sold for $3,600, 500 t stays on the piles.
- The quarry survives a reload. This was fixed: `quarry` and `siteVersion` were missing from the default state, so a reload dropped them.
- No page errors.

## Rail off/on (verified: `renders/rail-*`)
- **Off:** no railway is drawn, and the hillside in front of the portal is untouched.
- **On:** rails, cutting (the ground in front of the portal drops 16.14 → 11.99), portal, both stations and the crossings appear. Building on the corridor is refused as "the reserved strip".
- **Off again:** everything is removed and the ground restored (16.14).

## Performance (software GL in a container: frame times are not meaningful; triangles, draw calls and JS ms are)
Same four views, `qa/look2026.js` MODE=perf, map2026 at 5bc95a0, main at e673bba. Triangles include the shadow pass.

| View | Low: main → map2026 | Medium: main → map2026 | High: main → map2026 |
|---|---|---|---|
| street | 284k → 245k | 294k → 263k | 300k → 456k |
| meadow | 242k → 213k | 250k → 237k | 262k → 427k |
| shore | 270k → 264k | 278k → 290k | 283k → 487k |
| valley from high | 273k → 232k | 273k → 248k | 273k → 429k |

- **Low and Medium: no heavier than main** (Low 2-15% lighter in all four views; Medium 5-11% lighter, shore +4%). Draw calls within 5% of main (Medium: 1253/545/1336/990 vs main 1327/560/1275/1015; Low: 1212/511/1268/960 vs 1236/509/1220/958). JS per frame is within a few ms of main.
- What got it there: the valley ground in 120 m tiles with three levels of detail; lighter firs and fewer trees below High; and shadows. Below High the ground, the forests and the meadow trees no longer cast shadows (they still receive them). Before this fix the shadow pass alone drew 117k triangles on Medium vs main's 73k, because the general "solid things cast shadows" sweep was overriding the builders' own choices.
- **High is about 1.5-1.7x main**: the open valley is a much bigger visible world, and on High the hills and forests keep their shadows. Cell streaming and merged far versions (the loading tasks next) are where this comes down.
- Not measured: a real GPU, laptops, phones.

## Regressions and build (final head 5bc95a0, latest main e673bba already merged)
- reload, ui, chat, vehicle, haul and basement (harness from qa-results-brain2): all exit 0, no page errors.
- Old saves early/mid/late (built on main, loaded on map2026): no page errors, and a second load gives the same result (`migrate/migrate-report.json`, refreshed on this head).
- `npm ci` and `npm run build:site` pass: 132 scripts bundled, `_site/` 37.3 MB.
- Water reflections still render with the guard pass (`shots/lake-high-final.png`); quarry close-up after the seam fix: `shots/quarry-ground-final.png`.

## Known / open
- A faint straight seam where the old north-yard ground patch meets the valley tiles.
- The farm's graded earth reads as a streaky rock-like texture up close (the farm's own colours, unchanged by this branch).
- Truck one-way loop: the lanes, arrows and weighbridge are laid out, but the AI driving route does not yet enforce one-way travel.
- WORLD_* bounds are still the old core; off-grid trips go in straight legs across the open valley.
- A few faint dark specks remain along some hill ridges where the guard pass finds no good neighbour. The underlying MSAA garbage along the tile seams is handled after the fact, not at its source in the ground shader.
- Untested: real GPU, phones, Windows app.
