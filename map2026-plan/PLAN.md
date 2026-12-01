# Map 2026 — layout plan (branch agent/map2026, from agent/look2026). For the owner's go-ahead; nothing built yet.

Renders: map2026-plan-off.png (base map, LA expansion off) and map2026-plan-on.png (expansion on), following the owner's master layout (docs/design/kelo1-master-layout-2026.jpg on design/map-plan); the first draft is map2026-plan.png. North up; 1 unit = 0.625 m; 100 m = 160 units.

## Layout
- **Terrain:** mountains only at the map's north and west edges; between them and the valley, rolling foothills no steeper than about 1:6. No slope steeper than 1:4 within 40 m of any building; where height changes near buildings, low terraces with 1-2 m stone retaining walls and steps.
- **Town centre (flat):** house, Storehouse, weld studio, museum, cafe, NetNode, Post Office, garden, a small plaza, and the new **Trade Counter** (LA pack, later). Same buildings and interiors, re-placed around the plaza and Main Street.
- **Lake and shore:** the south side of the map; beach and shore promenade along it.
- **Workshop campus (east of town):** the Workshop, a machine park with a bay per real-size machine, a valley truck bay, a service pad, turning pads (radius for the mixer and dump trucks), parking, and the **helipad** with 30 m clear all round.
- **Helipad:** east of the station area, 30 m (48 units) clear all round.
- **Plants (north-east, real size):** the concrete batch plant and the asphalt plant rebuilt to real proportions; each with a one-way truck loop (in, queue lane, drive-under load bay, out), a shared **weighbridge**, washout, no reversing through the plant; collision matching every leg, conveyor and silo.
- **Stone quarry (north-west foothills):** benched faces (6-8 m benches), haul road at 8 % or less to the floor, crusher and screens, stockpiles (gravel and aggregate sizes), weighbridge, site office. Jobs: drill and blast the faces (dynamite from the vehicles session), excavator loading, dump trucks hauling, crushing and screening; stock and sales saved in state.
- **North yard:** the big hangar and garage hall, as now, beside the airstrip.
- **Airstrip:** north-south in the north centre with a parallel taxiway loop and the clear approach zone (red box) kept free of hills and trees. Decision for the owner: the drawn strip is short (about 115 m at the drawing's scale); the plane he builds needs at least about 400 m (640 units), so the plan runs it north into a low gap in the foothills (or keep today's 2 km field beyond the map edge).
- **Farm:** east of the campus, fields, orchard, livestock, hay.
- **Balloon field:** the open west meadow by the forest.
- **Rail (LA expansion only):** a corridor from a tunnel portal in the north range (east of the airstrip) south past a platform station east of the North Yard to the LA stop by the campus, crossing the main road at a level crossing. Expansion off (default): no rails, stations, portal (plain mountain face) or crossings; the corridor is ordinary grass, roads run uninterrupted, nothing refers to a station. The corridor is reserved in sitedata.js and Kelo-1 may not build, plant, dig or landscape on it, so turning the expansion on always fits; on: rail bed graded, stations, tunnel and crossings added; off again: removed cleanly, the save untouched.
- **Forest:** the west and north hillsides.
- **Roads:** main roads 7.5 m (two lanes), curves with a radius of at least 15 m, T-junctions; haul roads 10 m to the quarry, plants and north yard; every site reachable.

## One data file
`js/sitedata.js` (loaded early): every footprint, door, bay, parking spot, load point, lane, turning pad, weighbridge, helipad, balloon slot, runway and approach, quarry bench and haul road, and road polyline. The game's own code and the vehicles session's planner, parking and flight routes read them from there.

## Old saves: a one-time, versioned map migration (stamp key, like the fresh-world stamp)
- **Kept:** money and sales, inventory, tools, belongings, toys, Storehouse shelf copies (same slots), item designs, skins, diary, memories, skills, know-how, goals that still make sense, vehicles (re-parked in their new bays), set-up machines (moved with their building), farm progress where the farm keeps its shape (crops, animals, stores, years), Museum paintings and creations, settings and keys.
- **Reset (tied to the old ground):** landscaping edits (digs, fills, plantings, paths, roads he built, concrete pours, terrain grades), his position (he wakes at home), half-done outdoor jobs placed on old coordinates, trees he chopped (the new forest starts fresh).
- The owner decides on this list before it ships.

## Size and cost
Mostly terrain shaping and re-placement (code); new buildings for the plants and quarry are procedural plus the CC0 Kenney industrial and survival kits where they fit. Expected download: about 1-2 MB more (models). Laptop cost about the same draw calls as now; the quarry and plants are culled when out of view.

## Order of work (after the go-ahead)
1. sitedata.js and the terrain; 2. re-place town, campus, north yard, farm and lake; 3. roads; 4. plants (real size, loops); 5. quarry and its jobs; 6. migration; 7. QA (routes for every vehicle, old saves, all levels, shots).

## Build stages are kept (no reset, no free upgrades)
Everything Kelo-1 builds or unlocks in stages keeps the save's own stage at its new site: not built = the empty reserved site (or a staked/surveyed plot where that stage exists), part built = the same part on the new site, finished = finished. Fresh saves start where they start today. Renders: map2026-plan-off-early.png (early save) and map2026-plan-off.png (late save).

| Buildable | State that decides its stage (moved to the new site, never changed) |
|---|---|
| Runway / airstrip, its paving stages, taxiway | `RUNWAY_FIELD.stage` / `developed`, the runway road job in `state.roadworks` |
| Helipad (if he built it), roads he builds and paves | `state.worldEdits` (road edits), `state.roadworks`, `state.concretePours` |
| Farm (site grading, buildings, fields, orchard, livestock, hay) | `state.farm` (land.graded, buildings, fields, animals, stores; stage 2 parts) |
| Concrete and asphalt plants | `state.batchPlant`, `state.asphaltPlant` (what is set up and stocked) |
| Workshop floors, machines set up, garage, hangar bays | `state.workshop`, set-up machines (printer `state.printer.setUp`, machines), `state.vehicles` parking, `state.buildProjects` sites |
| Weld studio, museum, garden | `state.weldSetup`, `state.museum`, `state.garden`, `state.gardenPlots` |
| Project / BOM / assembly builds | `state.buildProjects`, `state.pendingBuilds` (each keeps its bay and stage; the bay moves with its building) |
| Quarry (new) | starts undeveloped in every save (a new `state.quarry`, development stages added by the quarry jobs) |
| Train / stations | only with the LA expansion (`unlockedFeatures`), nothing in the base map |
| Landscaping he did (digs, fills, hills, plantings, chops) | reset: tied to the old ground (listed above) |

Each field is checked against the code at build time; a migration test loads early, mid and late saves (runway unbuilt / half paved / finished; farm stage 0 / 1 / 2) on map2026 and checks each shows exactly that stage.
