# Asset licences

Every file in `assets/models/` comes from the Khronos glTF Sample Assets collection
(https://github.com/KhronosGroup/glTF-Sample-Assets). Each one's own folder there has its `LICENSE.md` and `metadata.json`.
CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) asks for credit, which is given here; CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) needs none, but the authors are listed anyway.

All of them were changed for the game: animations, lights and variants removed, glass turned into see-through blending,
material extensions the game didn't draw when they were made with three.js r128 (sheen, specular, iridescence, volume...) folded into the base colour or dropped,
meshes simplified and quantized, and textures shrunk (at most 512 px, 256 px for the chess set) and saved as WebP.

| File | Size | Sample asset (source) | Author | Licence | Used for |
|---|---|---|---|---|---|
| `chess-set.glb` | 2836 KB | [ABeautifulGame](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/ABeautifulGame) | Ed Mackey (glTF conversion); MaterialX Project (original model) | CC BY 4.0 | chess set |
| `avocado.glb` | 35 KB | [Avocado](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Avocado) | Microsoft | CC0 1.0 | avocado |
| `olive-dish.glb` | 620 KB | [IridescentDishWithOlives](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/IridescentDishWithOlives) | Eric Chadwick | CC BY 4.0 | olives |
| `fish.glb` | 179 KB | [BarramundiFish](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/BarramundiFish) | Microsoft | CC0 1.0 | fish, salmon, trout, cod |
| `teacup.glb` | 546 KB | [DiffuseTransmissionTeacup](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/DiffuseTransmissionTeacup) | Polyhaven.com and Eric Chadwick | CC0 1.0 | teacup, cup of tea |
| `water-bottle.glb` | 117 KB | [WaterBottle](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/WaterBottle) | Microsoft | CC0 1.0 | water bottle, canteen |
| `boombox.glb` | 179 KB | [BoomBox](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/BoomBox) | Microsoft | CC0 1.0 | boombox, radio, stereo |
| `antique-camera.glb` | 675 KB | [AntiqueCamera](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/AntiqueCamera) | Maximillan Kamps (the UX3D logo on it is a non-copyrightable trademark of UX3D) | CC0 1.0 | camera |
| `toy-car.glb` | 665 KB | [ToyCar](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/ToyCar) | Eric Chadwick (scene); Guido Odendahl (car model) | CC0 1.0 | toy car, model car |
| `car.glb` | 2115 KB | [CarConcept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) | Eric Chadwick (the Khronos and 3D Commerce logos on it are non-copyrightable trademarks of Khronos) | CC BY 4.0 | car, sports car, sedan |
| `sunglasses.glb` | 214 KB | [SunglassesKhronos](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SunglassesKhronos) | Eric Chadwick (Khronos logos as above) | CC BY 4.0 | sunglasses |
| `armchair.glb` | 543 KB | [ChairDamaskPurplegold](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/ChairDamaskPurplegold) | Eric Chadwick | CC BY 4.0 | armchair |
| `chair.glb` | 662 KB | [SheenChair](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SheenChair) | Eric Chadwick | CC0 1.0 | lounge and accent chairs |
| `leather-sofa.glb` | 939 KB | [SheenWoodLeatherSofa](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SheenWoodLeatherSofa) | Eric Chadwick (improvements, CC BY 4.0); Fran Calvente (original, CC0 1.0) | CC BY 4.0 | leather sofa |
| `velvet-sofa.glb` | 165 KB | [GlamVelvetSofa](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/GlamVelvetSofa) | Eric Chadwick | CC BY 4.0 | sofa, couch |
| `pouf.glb` | 543 KB | [SpecularSilkPouf](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SpecularSilkPouf) | Eric Chadwick | CC BY 4.0 | pouf, ottoman, footstool |
| `stained-glass-lamp.glb` | 1628 KB | [StainedGlassLamp](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/StainedGlassLamp) | Eric Chadwick | CC BY 4.0 | stained-glass lamp |
| `barn-lamp.glb` | 308 KB | [AnisotropyBarnLamp](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/AnisotropyBarnLamp) | Eric Chadwick | CC BY 4.0 | barn lamp, pendant lamp |
| `table-lamp.glb` | 338 KB | [IridescenceLamp](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/IridescenceLamp) | Eric Chadwick | CC BY 4.0 | lamp, desk lamp, table lamp |
| `street-lantern.glb` | 224 KB | [Lantern](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Lantern) | sbtron; Frank Galligan | CC0 1.0 | lamp post, street lamp |
| `fridge.glb` | 1184 KB | [CommercialRefrigerator](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CommercialRefrigerator) | Eric Chadwick; based on "Commercial Fridge" by Sean Thomas (https://sketchfab.com/3d-models/commercial-fridge-2174e1e4f1f24f1a95aa110ee060f473) | CC BY 4.0 | fridge, refrigerator |
| `house-plant.glb` | 1671 KB | [DiffuseTransmissionPlant](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/DiffuseTransmissionPlant) | Eric Chadwick (materials, CC BY 4.0); Rico Cilliers (original, CC0 1.0) | CC BY 4.0 | house plant, potted plant, fern |
| `vase-of-flowers.glb` | 274 KB | [GlassVaseFlowers](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/GlassVaseFlowers) | Eric Chadwick (vase); Rico Cilliers (flowers) | CC0 1.0 | flowers, bouquet, vase |
| `candle-holder.glb` | 88 KB | [GlassHurricaneCandleHolder](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/GlassHurricaneCandleHolder) | Eric Chadwick (the Khronos and glTF logos on it are non-copyrightable trademarks of Khronos) | CC BY 4.0 | candle |
| `traffic-cone.glb` | 319 KB | [TrafficCone](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/TrafficCone) | hinndia (model and textures, CC BY 4.0); Rob Tuytel (asphalt, CC0 1.0; its ground plane was removed) | CC BY 4.0 | traffic cone |
| `sneaker.glb` | 484 KB | [MaterialsVariantsShoe](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MaterialsVariantsShoe) | Shopify | CC BY 4.0 | sneakers, shoes |
| `skull.glb` | 308 KB | [ScatteringSkull](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/ScatteringSkull) | Vladimir Petkovic | CC0 1.0 | skull |

Total: 18.3 MB.

## Buildings made in Blender (`assets/models/buildings/`)
Original work for this project, made in Blender 4.0 by the scripts in `tools/blender/buildings/` (run
`blender -b --python tools/blender/buildings/<name>.py` to rebuild one). CC0 1.0, no textures inside:
the game gives them its own drawn finishes when they load (js/buildingmodels.js).

| File | Building | Licence |
|---|---|---|
| `models/buildings/post-office.glb` | Post Office | CC0 1.0 (original work) |
| `models/buildings/po-crate-pad.glb` | Post Office crate staging pad | CC0 1.0 (original work) |
| `models/buildings/fuel-depot.glb` | North Yard fuel depot (bund, two 30,000 L tanks, dispensers; tools/blender/buildings/fuel_depot.py) | CC0 1.0 (original work) |
| `models/buildings/fuel-bowser.glb` | 1,000 L towed fuel bowser (tools/blender/buildings/fuel_bowser.py) | CC0 1.0 (original work) |
| `models/buildings/shipping-crate.glb` | Shipping crate on a pallet | CC0 1.0 (original work) |
| `models/buildings/casting-skid.glb` | Hardwood skid for the GM-2-5AX casting | CC0 1.0 (original work) |
| `models/buildings/skid-bay.glb` | Skid bay slab by the crate pad | CC0 1.0 (original work) |
| `models/buildings/loading-bay.glb` | Loading bay (lines, sign, trolley park) | CC0 1.0 (original work) |
| `models/buildings/trolley.glb` | Platform trolley | CC0 1.0 (original work) |
| `models/buildings/tote-shelf.glb` | The supply tote's shelf (steel rack with a roof) | CC0 1.0 (original work) |
| `models/buildings/chore-mower.glb` | Walk-behind battery mower (after an EGO 21 in) | CC0 1.0 (original work) |
| `models/buildings/chore-snowblower.glb` | Battery snow blower (after an EGO SNT2110) | CC0 1.0 (original work) |
| `models/buildings/chore-shelter.glb` | Yard-tool shelter with battery charger | CC0 1.0 (original work) |
| `models/buildings/push-barrow.glb` | Contractor wheelbarrow with its load (after a Jackson M6T22) | CC0 1.0 (original work) |
| `models/buildings/push-compactor.glb` | Vibratory plate compactor (after a Wacker Neuson VP1550) | CC0 1.0 (original work) |
| `models/buildings/push-roller.glb` | Walk-behind road roller (after a BOMAG BW 65 H) | CC0 1.0 (original work) |
| `models/buildings/push-striper.glb` | Walk-behind line striper (after a Graco LineLazer 3400) | CC0 1.0 (original work) |
| `models/buildings/push-sprayer.glb` | Emulsion sprayer cart with a 205 L drum | CC0 1.0 (original work) |
| `models/buildings/push-bin.glb` | 240 L wheelie bin | CC0 1.0 (original work) |
| `models/buildings/push-handtruck.glb` | Dual-handle hand truck (after a Harper 50T60) | CC0 1.0 (original work) |
| `models/buildings/push-cylindercart.glb` | Cylinder cart: the hand truck with curved rests and a chain for one gas cylinder | CC0 1.0 (original work) |
| `models/buildings/chore-book.glb` | Hardback book with a turning leaf | CC0 1.0 (original work) |
| `models/buildings/chore-snowshovel.glb` | 18 in snow shovel | CC0 1.0 (original work) |
| `models/buildings/chore-ladder.glb` | 20 ft aluminium extension ladder | CC0 1.0 (original work) |
| `models/buildings/chore-brushpole.glb` | 7 ft water-fed brush pole | CC0 1.0 (original work) |
| `models/buildings/chore-hosereel.glb` | Hose hanger with its hose, and the outdoor tap | CC0 1.0 (original work) |
| `models/buildings/town-lamppost.glb` | Town lamppost (post-top acorn lamp, Main Street and the promenade) | CC0 1.0 (original work) |
| `models/buildings/buffer-stop.glb` | Buffer stop at the end of the LA line | CC0 1.0 (original work) |
| `models/la-kit/patio.glb` | What stands before LA's cafes and beach shops: parasol, bistro chair, fabric awning (`tools/blender/buildings/la_patio_kit.py`) | CC0 1.0 (original work) |
| `models/la-kit/street.glb` | What stands along LA's streets, before its bank and in its arcade: cash machine, posts, bulbs, lamps, bench, bin, bicycle stand, column, cornice, windows, crane machine, air hockey, rolling lane, towel (`tools/blender/buildings/la_street_kit.py`) | CC0 1.0 (original work) |
| `models/la-kit/garden.glb` | The boulevard's planters: agave, lavender, dusty miller, pittosporum (`tools/blender/nature/la_garden.py`) | CC0 1.0 (original work) |
| `textures/blender/la_garden_leaves.webp` | the sprigs on their leaf cards (`tools/blender/nature/la_garden_leaves.py`) | CC0 1.0 (original work) |
| `models/la-kit/roof.glb` | What stands on LA's flat roofs: packaged unit, fan, hatch, drain, vents, skylight, dish, duct (`tools/blender/buildings/la_roof_kit.py`) | CC0 1.0 (original work) |
| `textures/blender/la_scrub_leaves.webp` | the sprigs on their leaf cards: sage, buckwheat, live oak (`tools/blender/nature/la_scrub_leaves.py`) | CC0 1.0 (original work) |
| `models/la-kit/setfronts.glb` | The backlot's street sets: saloon, diner, hotel, general store, bank, theatre, post office, bakery (`tools/blender/buildings/la_set_fronts.py`) | CC0 1.0 (original work) |
| `models/la-kit/scrub.glb` | LA's dry land: sage, buckwheat, wild oats, live oak, granite (`tools/blender/nature/la_scrub.py`) | CC0 1.0 (original work) |
| `textures/blender/travertine_*`, `sedum_*`, `viola_*`, `arabescato_*`, `venetian_*` | Honed travertine, a planted sedum roof, two marbles and Venetian plaster (`tools/blender/penthouse/textures.py`) | CC0 1.0 (original work) |
| `models/la-penthouse/shell.glb`, `terrace.glb`, `salon.glb`, `way.glb`, `upper.glb`, `main.glb`, `roof.glb`, `far.glb` | The LA penthouse after sheet A-401: shell, terrace furniture and pots, the great room (`tools/blender/penthouse/shell.py`, `terrace.py`, `salon.py`) | CC0 1.0 (original work) |
| `models/buildings/mine-portal.glb` | The old mine portal in the quarry | CC0 1.0 (original work) |
| `models/buildings/gold-vein.glb` | The gold vein in the north-west foothills (`tools/blender/buildings/gold_vein.py`) | CC0 1.0 (original work) |
| `models/buildings/wall-mirror.glb` | Full-length mirror by Kelo's front door | CC0 1.0 (original work) |
| `models/buildings/sign-gooseneck.glb`, `sign-bar.glb`, `sign-flood.glb` | Lamps at the signs: gooseneck, bar light, ground flood lamp | CC0 1.0 (original work) |
| `models/buildings/station-stair-rail.glb` | Handrail with posts for Valley Station's stairs | CC0 1.0 (original work) |
| `models/buildings/rail-bridge.glb` | Road bridge over the LA railway (deck, piers, parapets, abutments) | CC0 1.0 (original work) |
| `models/buildings/pass-road-span.glb` | The rail bridge's west ramp span over Pass Road (deck on the ramp's grade, parapets, abutments) | CC0 1.0 (original work) |
| `models/buildings/cafe-patio-set.glb` | Cafe patio set (bistro table and market umbrella) | CC0 1.0 (original work) |
| `models/la-stands/pier-stand.glb` | A stand on LA's pier, with its hatch (tools/blender/buildings/food_stall.py) | CC0 1.0 (original work) |
| `models/la-stands/tackle-stand.glb` | The pier's tackle stand, with its hatch (tools/blender/buildings/food_stall.py) | CC0 1.0 (original work) |
| `models/la-stands/food-stall.glb` | A food stall on LA's boardwalk, with its hatch (tools/blender/buildings/food_stall.py) | CC0 1.0 (original work) |
| `models/la-stands/picnic-table.glb` | A timber picnic table, 6 ft (tools/blender/buildings/la_tables.py) | CC0 1.0 (original work) |
| `models/la-stands/cafe-table.glb` | A round cafe table (tools/blender/buildings/la_tables.py) | CC0 1.0 (original work) |
| `models/buildings/cafe.glb` | Bean & Byte Cafe | CC0 1.0 (original work) |
| `models/buildings/netnode.glb` | NetNode Cyber Cafe | CC0 1.0 (original work) |
| `models/buildings/house.glb` | Kelo-1's house | CC0 1.0 (original work) |
| `models/buildings/storehouse.glb` | Storehouse | CC0 1.0 (original work) |
| `models/buildings/museum.glb` | Kelo-1 Museum of Art & Ideas | CC0 1.0 (original work) |

### Rail bridge concrete textures (`assets/textures/blender/`)

Baked in Blender by `tools/blender/buildings/bridge_concrete_textures.py` (`blender -b --python` it to rebuild
them): `precast_panel_*` (the ramps' retaining walls and the abutments: 1.5 m precast panels, 20 mm joints) and
`cast_concrete_*` (coping, footing, deck, fascia, parapets, piers), each `_diff`, `_nor_gl` and `_rough` at 1k,
one tile 3.0 m. CC0 1.0: original work built on Poly Haven's `concrete_wall_003` (CC0 1.0,
`assets/textures/cc0/`, see CREDITS.md).

## Concrete and asphalt plants (`assets/models/plant/`)

Original work made for Kelo-1 in Blender from the scripts in `tools/blender/plant/` (`blender -b --python
tools/blender/plant/<name>.py` rebuilds one; then `node scripts/plant-models.mjs`). They are modelled after real
plants at their published sizes: the MEKA MB-100M mobile central-mix concrete plant and the Astec Vantage
portable asphalt plant. Only the sizes and the kinds of parts come from those plants; no maker's drawing, logo or
artwork was used. Licence: CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/).
The game textures the materials named `tex:<set>` with Poly Haven's `concrete_floor_worn_001` and
`corrugated_iron` sets (CC0 1.0, already shipped in `assets/textures/cc0/`, see CREDITS.md).

| File | What it is | Licence |
| --- | --- | --- |
| `models/plant/batch.glb`, `batch-far.glb` | the concrete plant (close-up; far version made from the same model) | CC0 1.0 (original work) |
| `models/plant/asphalt.glb`, `asphalt-far.glb` | the asphalt plant (close-up; far version made from the same model) | CC0 1.0 (original work) |
| `models/plant/*.solids.json` | each model's collider pieces and marks (written by the scripts) | CC0 1.0 (original work) |

## Farm buildings and gate (`assets/models/farm/`)

Original work made for Kelo-1 in Blender 4.2 from the scripts in `tools/blender/farm/` (run `blender -b --python tools/blender/farm/<name>.py` to rebuild one). No textures; plain PBR materials. Licence: CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/).

| File | Used for |
|---|---|
| `farm/bins.glb` | the three grain bins (staged: jacks, rings, roofs, ladders and fans) |
| `farm/dryer.glb` | the grain dryer with wet tank, burner, propane tank and elevator leg (staged) |
| `farm/barn.glb`, `farm/barn_in.glb` | the big barn: timber frame, lofts, boards, sliding doors and roof (staged); lamps and wiring, ladder, tools, hay and straw inside |
| `farm/farmhouse.glb`, `farm/farmhouse_in.glb` | the farmhouse: frame, clapboard, windows, porch and roof (staged); its rooms downstairs with everything in them |
| `farm/coop.glb` | the chicken coop, its outside and its inside: nests, roosts, feeder, drinker, tools |
| `farm/pumphouse.glb` | the well's pump house: casing, pressure tank, pump, filter, valves, gauges, panels, heat lamp |
| `farm/stalls.glb` | the barn's free stalls, headlocks, feed curbs, waterers and pens (staged) |
| `farm/gate.glb` | the farm gate: posts, and the leaf on its hinge |

## Workshop machines and hand tools (`assets/models/workshop/`)

Original work made for Kelo-1 in Blender 4.0 from the scripts in `tools/blender/workshop/` (run `blender -b -P tools/blender/workshop/<name>.py` to rebuild one). No textures; the game draws them with the Workshop's own finishes. Licence: CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/).

| File | Used for |
|---|---|
| `workshop/garage-bikestand.glb` | the garage hall's bicycle repair stand (size of a Park Tool PRS-3.3-2 class shop stand, no brand marks): foot plate, post, arm, tray, clamp with its jaw and crank |
| `workshop/wood-lathe.glb` | the woodshop's bowl lathe (size of a Powermatic 3520C, no brand marks): spindle, chuck, tool rest, tailstock, and the cherry bowl with its turning stages as morph targets |
| `workshop/bowl-gouge.glb` | the 5/8 in bowl gouge he turns with, with a grip for each hand |
| `workshop/wood-hand-tools.glb` | the woodshop bench's hand tools (No. 5 jack plane, bench chisel, panel saw, sanding block, steel rule, bar clamp), with a grip for each hand |
| `workshop/metal-bench.glb` | the steel bench with its tube notcher, 14 in chop saw and 4 in vise (tools/blender/workshop/metal_bench.py) |
| `workshop/metal-hand-tools.glb` | an angle grinder and safety glasses (tools/blender/workshop/metal_bench.py) |
| `workshop/work-bench.glb` | his wood bench with its tools on the board, vise and toolbox (tools/blender/workshop/work_bench.py) |
| `workshop/glass-tools.glb` | the glass studio's hand tools at real size: a 4 ft blowpipe and punty, jacks, a cherry paddle and a wet cherry block, each with a grip and a tip mark (tools/blender/workshop/glass_tools.py) |
| `workshop/haas-part.glb` | the Haas job at real size: a 150 x 75 x 75 mm billet with its cut stages (faced, pocket, two holes, chamfered edges), a deburring tool and 150 mm calipers (tools/blender/workshop/haas_part.py) |
| `workshop/wood-board.glb` | the maple board he mills in the woodshop (rough 4/4 x 6 in x 36 in to a 3/4 x 3-1/2 x 24 in part: jointed, planed, ripped and crosscut stages as morph targets) and a 3/4 in plywood push stick |
| `workshop/jointer.glb`, `workshop/planer.glb`, `workshop/table-saw.glb`, `workshop/mitre-saw.glb` | the woodshop's milling machines at real size (6 in jointer, 13 in planer on a stand, 10 in cabinet saw with rip fence, 12 in sliding mitre saw on a stand; no brand marks), tools/blender/workshop/wood_milling.py |
| `workshop/soldering-iron.glb`, `workshop/flush-cutter.glb`, `workshop/precision-driver.glb`, `workshop/print-scraper.glb` | the electronics bench's and the printer bench's hand tools at real size (a pencil soldering iron, side cutters, a precision screwdriver, a print scraper; no brand marks), each with its grip and working end marked, tools/blender/workshop/bench_tools.py |
| `workshop/laptop.glb`, `workshop/isp-programmer.glb`, `workshop/isp-clip.glb` | the electronics bench's design station and programmer at real size (an 11.6-inch class laptop with its lid on a hinge node, an in-system programmer box and its 2 x 5 plug; no brand marks), with the hand and screen marks, tools/blender/workshop/design_station.py |

## Workshop north building (`assets/models/workshop/`)

Original work made for Kelo-1 in Blender 4.0 from `tools/blender/workshop/north_building.py` (sizes from the game: `node tools/blender/workshop/north_building_spec.cjs`, then `blender -b --python tools/blender/workshop/north_building.py`). No textures; plain PBR materials (the game puts its own wall and deck materials on). Licence: CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/).

| File | Used for |
|---|---|
| `workshop/north_building.glb` | the north building's walls, decks, columns, the 20 t freight lift (shaft, rails, drive, counterweight, moving car) and the NW stair |
| `workshop/pillar_jib.glb` | the pillar jib crane by the GM-2-5AX (3.2 t, 5 m jib: pillar, slewing arm, trolley and hoist, hook block) |
| `workshop/garage-*.glb` | the garage hall's machines (`tools/blender/workshop/garage.py`, `blender -b -P`): two-post and four-post lift, tire changer, wheel balancer, brake lathe, engine hoist, shop press, spray-cabinet parts washer, air compressor, air tools, MIG welder. Own work, CC0; real sizes in the script's head |
| `workshop/weld_jib.glb` | the Welding Studio's pillar jib crane, from `tools/blender/workshop/weld_jib.py` (500 kg, 2 m jib: pillar, slewing arm, trolley and chain hoist, hook, radio remote) |
| `workshop/weld-cart.glb` | the Welding Studio's MIG/TIG welder on its cart (`tools/blender/workshop/weld_cart.py`, Power MIG 215 MPi size) |
| `workshop/machine-crate.glb` | the crates floor 2's three small machines come in, plywood on battens, a lid and two sides that lift off (`tools/blender/workshop/machine_crate.py`) |
| `workshop/machine-mover.glb` | what floor 2's machines are moved with: a rotating machine skate, a hydraulic toe jack, a walk-behind electric tug and a hand pallet truck with short forks (`tools/blender/workshop/machine_mover.py`) |
| `workshop/weld-tools.glb` | what he welds with: a WP-17 size TIG torch, a 250 A size MIG gun, electrode tongs, filler rods in their tray (`tools/blender/workshop/weld_tools.py`) |
| `workshop/weld-bench.glb` | on the welding table: a 5 inch machinist's vise, a 4 1/2 inch angle grinder, a 400 ml spray can (`tools/blender/workshop/weld_bench.py`) |
| `workshop/weld-hood.glb` | his welding hood at real size for his head (0.60 m wide over the knobs) and the hook it hangs on (`tools/blender/workshop/weld_hood.py`) |
| `workshop/face-shield.glb` | his clear face shield for the wood lathe at real size for his head (0.60 m wide over the knobs, shape est. from catalogue photos), made from the welding hood's script (`tools/blender/workshop/face_shield.py`) |
| `workshop/weld-extractor.glb` | the fume extraction arm over the welding table (`tools/blender/workshop/weld_extractor.py`) |
| `workshop/plasma-table.glb`, `workshop/roll-cabinet.glb`, `workshop/swarf-bin.glb` | 179 + 122 + 94 KB | CC0 1.0 (original work) | Wing plasma table (Torchmate 4400 size), tool roll cabinet and swarf bin on Workshop floor 1 |
| `workshop/glove-station.glb` | 74 KB | CC0 1.0 (original work) | glove box on its post and the bin beside it (`tools/blender/workshop/glove_station.py`) |
| `workshop/esd-bench.glb`, `workshop/bench-instruments.glb`, `workshop/parts-storage.glb` | 86, 205, 378 KB | CC0 1.0 (original work) | floor 2's anti-static benches, their instruments and the parts shelving (`tools/blender/workshop/electronics_benches.py`) |
| `workshop/smt-printer.glb`, `smt-placer.glb`, `smt-oven.glb`, `smt-conveyor.glb`, `smt-mill.glb`, `smt-laser.glb`, `smt-aoi.glb` | 185 to 590 KB each | CC0 1.0 (original work) | floor 2's board line, its belts and its side row at real size (`tools/blender/workshop/smt_line.py`) |
| `workshop/selective-solder.glb`, `workshop/test-bench.glb`, `workshop/test-instruments.glb` | 93, 86, 44 KB | CC0 1.0 (original work) | floor 2's bench-top solder machine, the test bench and its meter and cradle (`tools/blender/workshop/electronics_test_solder.py`) |
| `workshop/machines/*.glb` | 80 to 425 KB each | CC0 1.0 (original work) | the looks of the big Workshop machines, one per machine (`tools/blender/workshop/machines/<key>.py`; names on them are plain text, no logos) |
| `workshop/highbay.glb` | 73 KB | CC0 1.0 (original work) | the garage hall's round LED high bay (`tools/blender/workshop/highbay.py`) |

## Vehicles and machinery (`assets/models/vehicles/`)

Original work made for Kelo-1 in Blender 4.0 from the scripts in `tools/blender/vehicles/` (run `blender -b --python tools/blender/vehicles/<name>.py` to rebuild one). No textures; plain PBR materials. Licence: CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/). js/vehicleglb.js shows them over the drawn models.

| File | Used for |
|---|---|
| `vehicles/planetrailer.glb` | the trailer his airplane travels on (js/planetrailer.js) |
| `vehicles/wingstand.glb` | the padded stands its wings wait on (js/planetrip.js) |
| `vehicles/stepstool.glb` | the step stool he works at the wing roots from (js/planetrip.js) |
| `vehicles/pickup.glb` | Kelo-1's pickup truck |
| `vehicles/tractor.glb` | row-crop farm tractor |
| `vehicles/tractor4wd.glb` | 4WD articulated farm tractor |
| `vehicles/forklift.glb` | electric forklift |
| `vehicles/excavator.glb` | 8 t excavator |
| `vehicles/dumptruck.glb` | tandem-axle dump truck |
| `vehicles/wrecker.glb` | heavy recovery truck: boom with two winches, wheel-lift, outriggers |
| `vehicles/combine.glb` | combine harvester (without its header) |
| `vehicles/compact.glb` | compact farm tractor with a front loader, open platform and roll bar |
| `vehicles/graintruck.glb` | farm grain truck (tandem, 20 ft box) |
| `vehicles/roller.glb` | single-drum soil roller |
| `vehicles/tandemroller.glb` | tandem asphalt roller |
| `vehicles/paver.glb` | tracked asphalt paver (Cat AP555 size) |
| `vehicles/mixer.glb` | concrete mixer truck (Mack Granite GU813 cab and 236 in wheelbase, McNeilus 10 yd drum: drum, tandem spread and chute est.) |
| `vehicles/grader.glb` | motor grader (Cat 140 size, lever steer; sizes from the Cat 140 / 140 AWD technical specifications) |
| `vehicles/dozer.glb` | crawler dozer (Cat D6 size, SU blade; sizes from the Cat D6/D6 XE technical specifications AEXQ2470) |
| `vehicles/bike.glb` | bicycle |
| `vehicles/snowmobile.glb` | snowmobile |
| `vehicles/rowboat.glb` | 12 ft rowboat with its oars |
| `vehicles/canoe.glb` | 15 ft 8 in canoe (Old Town Discovery 158 size) with its paddle |
| `vehicles/kayak.glb` | 12 ft recreational kayak (Wilderness Systems Pungo 120 size) with its paddle |
| `vehicles/helicopter.glb` | helicopter |
| `vehicles/balloon.glb` | hot-air balloon |
| `vehicles/crusher.glb` | the quarry's tracked jaw crusher |
| `vehicles/screenplant.glb` | the quarry's tracked screen plant |
| `vehicles/rockdrill.glb` | the quarry's crawler rock drill |
| `vehicles/quarryramp.glb` | the concrete block ramp up to the quarry crusher's hopper |
| `vehicles/lowloader.glb` | the low-loader's trailer with its telescopic well (two 5.0 m stages) |
| `vehicles/ultralight.glb` | the ultralight airplane Kelo-1 builds (every build stage) |

## Models made for the game in Blender (`assets/models/items/`)
These were built for Kelo-1 in Blender 4.0 from the scripts in `tools/blender/items/models/` (helpers in `tools/blender/items/kelo_lib.py`),
at real sizes, with plain PBR colours and no textures. Original work for this project, released as CC0 1.0
(https://creativecommons.org/publicdomain/zero/1.0/).

| File | Size | Script | Licence | Used for |
|---|---|---|---|---|
| `items/claw-hammer.glb` | 10 KB | `claw-hammer.py` | CC0 1.0 (original work) | hammer, claw hammer |
| `items/hanger-tee.glb` | 14 KB | `hanger-tee.py` (+ `garment_lib.py`) | CC0 1.0 (original work) | LA clothing store: a youth L tee on a 14 in hanger |
| `items/hanger-jacket.glb` | 19 KB | `hanger-jacket.py` (+ `garment_lib.py`) | CC0 1.0 (original work) | LA clothing store: a youth L jacket on a 14 in hanger |
| `items/hanger-wetsuit.glb` | 12 KB | `hanger-wetsuit.py` (+ `garment_lib.py`) | CC0 1.0 (original work) | LA Pacific Surf Co.: a youth fullsuit on a 14 in hanger |
| `items/shovel.glb` | 8 KB | `shovel.py` | CC0 1.0 (original work) | shovel, spade |
| `items/landscape-rake.glb` | 13 KB | `landscape-rake.py` | CC0 1.0 (original work) | landscape rake, 0.61 m head |
| `items/post-driver.glb` | 47 KB | `post-driver.py` | CC0 1.0 (original work) | gas-powered fence post driver |
| `items/asphalt-rake.glb` | 11 KB | `asphalt-rake.py` | CC0 1.0 (original work) | asphalt rake |
| `items/garden-rake.glb` | 16 KB | `garden-rake.py` | CC0 1.0 (original work) | garden rake |
| `items/garden-hoe.glb` | 6 KB | `garden-hoe.py` | CC0 1.0 (original work) | hoe |
| `items/pitchfork.glb` | 14 KB | `pitchfork.py` | CC0 1.0 (original work) | pitchfork |
| `items/hen.glb` | 35 KB | `hen.py` | CC0 1.0 (original work) | hens, pullets (the farm's own hen, whole) |
| `items/net-wrap.glb` | 34 KB | `net-wrap.py` | CC0 1.0 (original work) | round-bale net wrap |
| `items/steel-columns-stair.glb` | 9 KB | `steel-columns-stair.py` | CC0 1.0 (original work) | footbridge steel columns and stair |
| `items/steel-girders.glb` | 9 KB | `steel-girders.py` | CC0 1.0 (original work) | footbridge edge girders |
| `items/fishing-net.glb` | 57 KB | `fishing-net.py` | CC0 1.0 (original work) | fishing net, landing net |
| `items/baseball-glove.glb` | 80 KB | `baseball-glove.py` | CC0 1.0 (original work) | leather fielder's glove, 12 in pattern |
| `items/brass-bell.glb` | 26 KB | `brass-bell.py` | CC0 1.0 (original work) | brass hand bell |
| `items/plastic-crate.glb` | 23 KB | `plastic-crate.py` | CC0 1.0 (original work) | plastic stacking crate |
| `items/hand-saw.glb` | 11 KB | `hand-saw.py` | CC0 1.0 (original work) | hand saw |
| `items/cordless-drill.glb` | 13 KB | `cordless-drill.py` | CC0 1.0 (original work) | cordless drill, power drill |
| `items/axe.glb` | 7 KB | `axe.py` | CC0 1.0 (original work) | axe, hatchet |
| `items/telescope.glb` | 25 KB | `telescope.py` | CC0 1.0 (original work) | telescope |
| `items/filament-spool.glb` | 27 KB | `filament-spool.py` | CC0 1.0 (original work) | 3D-printer filament |
| `items/box-kite.glb` | 6 KB | `box-kite.py` | CC0 1.0 (original work) | kite, box kite |
| `items/juggling-balls.glb` | 18 KB | `juggling-balls.py` | CC0 1.0 (original work) | juggling balls |
| `items/watering-can.glb` | 11 KB | `watering-can.py` | CC0 1.0 (original work) | watering can |
| `items/snowshoes.glb` | 31 KB | `snowshoes.py` | CC0 1.0 (original work) | snowshoes |
| `items/snow-gear.glb` | 73 KB | `snow-gear.py` | CC0 1.0 (original work) | the snowshoes and the skis with their poles as he wears them: left and right parts of their own |
| `items/seed-packet.glb` | 6 KB | `seed-packet.py` | CC0 1.0 (original work) | packet of seeds |
| `items/soldering-iron.glb` | 24 KB | `soldering-iron.py` | CC0 1.0 (original work) | soldering iron |
| `items/climbing-rope.glb` | 65 KB | `climbing-rope.py` | CC0 1.0 (original work) | climbing rope and carabiners |
| `items/chalk-bag.glb` | 14 KB | `chalk-bag.py` | CC0 1.0 (original work) | climbing chalk, chalk bag |
| `items/spray-paint.glb` | 15 KB | `spray-paint.py` | CC0 1.0 (original work) | spray paint |
| `items/binoculars.glb` | 14 KB | `binoculars.py` | CC0 1.0 (original work) | binoculars |
| `items/compass.glb` | 11 KB | `compass.py` | CC0 1.0 (original work) | compass |
| `items/fishing-rod.glb` | 18 KB | `fishing-rod.py` | CC0 1.0 (original work) | fishing rod |
| `items/ukulele.glb` | 13 KB | `ukulele.py` | CC0 1.0 (original work) | ukulele |
| `items/egg-flat.glb` | 99 KB | `egg-flat.py` | CC0 1.0 (original work) | egg flat for 30 eggs |
| `items/hen-hopper.glb` | 8 KB | `hen-hopper.py` | CC0 1.0 (original work) | the chicken coop's outside feed hopper |
| `items/nest-egg-tray.glb` | 22 KB | `nest-egg-tray.py` | CC0 1.0 (original work) | the egg tray under the coop's nest boxes |
| `items/feed-sack.glb` | 5 KB | `feed-sack.py` | CC0 1.0 (original work) | sacks of feed, seed, fertiliser, compost, soil |
| `items/treat-pouch.glb` | 4 KB | `treat-pouch.py` | CC0 1.0 (original work) | bags of dog treats, birdseed |
| `items/wooden-crate.glb` | 19 KB | `wooden-crate.py` | CC0 1.0 (original work) | crates |
| `items/fastener-box.glb` | 24 KB | `fastener-box.py` | CC0 1.0 (original work) | boxes of screws, nails, bolts |
| `items/mug.glb` | 14 KB | `mug.py` | CC0 1.0 (original work) | mugs |
| `items/snow-globe.glb` | 31 KB | `snow-globe.py` | CC0 1.0 (original work) | snow globe |
| `items/beach-ball.glb` | 18 KB | `beach-ball.py` | CC0 1.0 (original work) | beach ball |
| `items/cooler.glb` | 6 KB | `cooler.py` | CC0 1.0 (original work) | cooler, ice chest |
| `items/beach-umbrella.glb` | 9 KB | `beach-umbrella.py` | CC0 1.0 (original work) | beach umbrella, parasol |
| `items/rolled-beach-umbrella.glb` | 43 KB | `rolled-beach-umbrella.py` | CC0 1.0 (original work) | the striped beach umbrella as sold, rolled up |
| `items/ice-auger.glb` | 41 KB | `ice-auger.py` | CC0 1.0 (original work) | hand ice auger, 150 mm |
| `items/mirror-sunglasses.glb` | 30 KB | `mirror-sunglasses.py` | CC0 1.0 (original work) | mirrored sunglasses |
| `items/sand-bucket.glb` | 15 KB | `sand-bucket.py` | CC0 1.0 (original work) | sand bucket and spade |
| `items/postcards.glb` | 6 KB | `postcards.py` | CC0 1.0 (original work) | postcards |
| `items/surf-wax.glb` | 8 KB | `surf-wax.py` | CC0 1.0 (original work) | surf wax |
| `items/yo-yo.glb` | 9 KB | `yo-yo.py` | CC0 1.0 (original work) | yo-yo |
| `items/kaleidoscope.glb` | 17 KB | `kaleidoscope.py` | CC0 1.0 (original work) | kaleidoscope |
| `items/toolbox.glb` | 8 KB | `toolbox.py` | CC0 1.0 (original work) | toolbox |
| `items/jerry-can.glb` | 9 KB | `jerry-can.py` | CC0 1.0 (original work) | jerry can, fuel can |
| `items/lantern.glb` | 19 KB | `lantern.py` | CC0 1.0 (original work) | lantern |
| `items/camera-drone.glb` | 17 KB | `camera-drone.py` | CC0 1.0 (original work) | camera drone |
| `items/thermos.glb` | 13 KB | `thermos.py` | CC0 1.0 (original work) | thermos, vacuum flask |
| `items/book.glb` | 5 KB | `book.py` | CC0 1.0 (original work) | books |
| `items/bluetooth-speaker.glb` | 12 KB | `bluetooth-speaker.py` | CC0 1.0 (original work) | Bluetooth speaker |
| `items/game-console.glb` | 12 KB | `game-console.py` | CC0 1.0 (original work) | handheld game console (generic design) |
| `items/terracotta-planter.glb` | 20 KB | `terracotta-planter.py` | CC0 1.0 (original work) | planter, flower pot |
| `items/ceramic-vase.glb` | 66 KB | `ceramic-vase.py` | CC0 1.0 (original work) | hand-painted tile (Talavera-style) ceramic vase |
| `items/makeup-brush.glb` | 14 KB | `makeup-brush.py` | CC0 1.0 (original work) | blush (powder) brush, 17 cm |
| `items/blush-palette.glb` | 14 KB | `blush-palette.py` | CC0 1.0 (original work) | three-shade blush palette |
| `items/star-sticker-sheet.glb` | 3 KB | `star-sticker-sheet.py` | CC0 1.0 (original work) | face sticker sheet (A7 card) |
| `items/makeup-wipes.glb` | 4 KB | `makeup-wipes.py` | CC0 1.0 (original work) | pack of make-up remover wipes |
| `items/makeup-wipe.glb` | 3 KB | `makeup-wipe.py` | CC0 1.0 (original work) | one folded make-up remover wipe |
| `items/casting-board.glb` | 36 KB | `casting-board.py` | CC0 1.0 (original work) | 8 x 4 ft cork casting notice board |
| `items/waiting-chair.glb` | 8 KB | `waiting-chair.py` | CC0 1.0 (original work) | stacking waiting-room chair |
| `items/casting-table.glb` | 7 KB | `casting-table.py` | CC0 1.0 (original work) | 6 ft folding casting table |
| `items/camcorder-tripod.glb` | 12 KB | `camcorder-tripod.py` | CC0 1.0 (original work) | camcorder on a video tripod |
| `items/battery-pack.glb` | 13 KB | `battery-pack.py` | CC0 1.0 (original work) | pack of AA batteries |
| `items/beach-towel.glb` | 25 KB | `beach-towel.py` | CC0 1.0 (original work) | towels |
| `items/watercolour-set.glb` | 18 KB | `watercolour-set.py` | CC0 1.0 (original work) | watercolour paint set |
| `items/wind-up-frog.glb` | 20 KB | `wind-up-frog.py` | CC0 1.0 (original work) | wind-up frog |
| `items/puzzle-cube.glb` | 24 KB | `puzzle-cube.py` | CC0 1.0 (original work) | wooden 3D puzzle cube |
| `items/field-microphone.glb` | 9 KB | `field-microphone.py` | CC0 1.0 (original work) | field microphone |
| `items/whistle.glb` | 7 KB | `whistle.py` | CC0 1.0 (original work) | whistle |
| `items/clapperboard.glb` | 8 KB | `clapperboard.py` | CC0 1.0 (original work) | clapperboard |
| `items/ball-cap.glb` | 7 KB | `ball-cap.py` | CC0 1.0 (original work) | ball cap |
| `items/camera-tripod.glb` | 40 KB | `camera-tripod.py` | CC0 1.0 (original work) | camera tripod, folded |
| `items/canoe-paddle.glb` | 52 KB | `canoe-paddle.py` | CC0 1.0 (original work) | canoe paddle |
| `items/bamboo-pole.glb` | 82 KB | `bamboo-pole.py` | CC0 1.0 (original work) | bamboo pole |
| `items/flag-pole.glb` | 65 KB | `flag-pole.py` | CC0 1.0 (original work) | flag pole, its flag rolled up |
| `items/cello.glb` | 206 KB | `cello.py` | CC0 1.0 (original work) | cello |
| `items/crowbar.glb` | 44 KB | `crowbar.py` | CC0 1.0 (original work) | crowbar, pry bar |
| `items/rolled-rug.glb` | 105 KB | `rolled-rug.py` | CC0 1.0 (original work) | a rug rolled up |
| `items/surfboard.glb` | 18 KB | `surfboard.py` | CC0 1.0 (original work) | surfboard, longboard (LA) |
| `items/boogie-board.glb` | 6 KB | `boogie-board.py` | CC0 1.0 (original work) | boogie board (LA) |
| `items/skateboard.glb` | 16 KB | `skateboard.py` | CC0 1.0 (original work) | skateboard (LA, Surfside Bike & Skate) |
| `items/bike-helmet.glb` | 22 KB | `bike-helmet.py` | CC0 1.0 (original work) | youth bike helmet (LA, Surfside Bike & Skate) |
| `items/beach-cruiser.glb` | 64 KB | `beach-cruiser.py` | CC0 1.0 (original work) | 24 in beach cruiser, named FrontWheel/RearWheel/Steer/Crank/SeatPost/Frame (LA rental; seat post 0.67-0.86 m, est.) |
| `items/t-shirt.glb` | 5 KB | `t-shirt.py` | CC0 1.0 (original work) | T-shirts (LA) |
| `items/throw-blanket.glb` | 10 KB | `throw-blanket.py` | CC0 1.0 (original work) | blankets, throws (LA) |
| `items/rug.glb` | 14 KB | `rug.py` | CC0 1.0 (original work) | rugs (LA) |
| `items/star-magnet.glb` | 4 KB | `star-magnet.py` | CC0 1.0 (original work) | Walk of Fame star magnet (LA) |
| `items/pier-lure.glb` | 10 KB | `pier-lure.py` | CC0 1.0 (original work) | pier lure souvenir (LA) |
| `items/fedora.glb` | 9 KB | `fedora.py` | CC0 1.0 (original work) | fedora and brimmed hats (LA) |
| `items/sun-visor.glb` | 5 KB | `sun-visor.py` | CC0 1.0 (original work) | sun visor (LA) |
| `items/neck-scarf.glb` | 30 KB | `neck-scarf.py` | CC0 1.0 (original work) | costume scarf and bandana, folded |
| `items/neck-scarf-worn.glb` | 54 KB | `neck-scarf.py` | CC0 1.0 (original work) | the same round his neck |
| `items/scarf.glb` | 9 KB | `scarf.py` | CC0 1.0 (original work) | scarves |
| `items/headphones.glb` | 17 KB | `headphones.py` | CC0 1.0 (original work) | headphones, headset (LA) |
| `items/smartwatch.glb` | 9 KB | `smartwatch.py` | CC0 1.0 (original work) | smartwatch, watches (LA) |
| `items/workbench.glb` | 7 KB | `workbench.py` | CC0 1.0 (original work) | workbench (0.9 m worktop) |
| `items/shelving-unit.glb` | 4 KB | `shelving-unit.py` | CC0 1.0 (original work) | shelves, shelving (1.8 m) |
| `items/bed.glb` | 8 KB | `bed.py` | CC0 1.0 (original work) | bed |
| `items/trash-can.glb` | 8 KB | `trash-can.py` | CC0 1.0 (original work) | trash can, pedal bin |
| `items/wheelie-bin.glb` | 6 KB | `wheelie-bin.py` | CC0 1.0 (original work) | wheelie bin, recycling bin |
| `items/fire-hydrant.glb` | 12 KB | `fire-hydrant.py` | CC0 1.0 (original work) | fire hydrant |
| `items/barrel.glb` | 10 KB | `barrel.py` | CC0 1.0 (original work) | barrel, cask, keg |
| `items/wardrobe.glb` | 6 KB | `wardrobe.py` | CC0 1.0 (original work) | wardrobe |
| `items/washing-machine.glb` | 14 KB | `washing-machine.py` | CC0 1.0 (original work) | washing machine, dryer |
| `items/steel-pipe.glb` | 4 KB | `steel-pipe.py` | CC0 1.0 (original work) | steel pipe (2 in. schedule 40, 10 ft) |
| `items/wheelbarrow.glb` | 10 KB | `wheelbarrow.py` | CC0 1.0 (original work) | wheelbarrow |
| `items/dining-chair.glb` | 7 KB | `dining-chair.py` | CC0 1.0 (original work) | chairs (dining, desk, kitchen) |
| `items/split-firewood.glb` | 64 KB | `split-firewood.py` | CC0 1.0 (original work) | an armload of split firewood |
| `items/supply-tote.glb` | 21 KB | `supply-tote.py` | CC0 1.0 (original work) | tote of workshop supplies |
| `items/car-keys.glb` | 22 KB | `car-keys.py` | CC0 1.0 (original work) | vehicle keys |
| `items/soup-bowl.glb` | 41 KB | `soup-bowl.py` | CC0 1.0 (original work) | bowl of soup |
| `items/pie-slice.glb` | 34 KB | `pie-slice.py` | CC0 1.0 (original work) | slice of pie |
| `items/cross-country-skis.glb` | 44 KB | `cross-country-skis.py` | CC0 1.0 (original work) | cross-country skis and poles |
| `items/welding-gloves.glb` | 160 KB | `welding-gloves.py` | CC0 1.0 (original work) | leather welding gloves |
| `items/nitrile-gloves.glb` | 176 KB | `nitrile-gloves.py` | CC0 1.0 (original work) | thin nitrile gloves |
| `items/heat-gloves.glb` | 170 KB | `heat-gloves.py` | CC0 1.0 (original work) | long heat-resistant gloves |
| `items/cut-gloves.glb` | 203 KB | `cut-gloves.py` | CC0 1.0 (original work) | cut-resistant gloves |
| `items/leather-gloves.glb` | 164 KB | `leather-gloves.py` | CC0 1.0 (original work) | leather work gloves |
| `items/tig-torch.glb` | 40 KB | `tig-torch.py` | CC0 1.0 (original work) | TIG torch |
| `items/soft-pretzel.glb` | 42 KB | `soft-pretzel.py` | CC0 1.0 (original work) | soft pretzel |
| `items/fish-tacos.glb` | 62 KB | `fish-tacos.py` | CC0 1.0 (original work) | two fish tacos in a paper food boat |
| `items/print-scraper.glb` | 9 KB | `print-scraper.py` | CC0 1.0 (original work) | the scraper on the 3D printer's bench |
| `items/corn-dog.glb` | 30 KB | `corn-dog.py` | CC0 1.0 (original work) | corn dog on a stick |
| `items/peach-bites.glb` | 182 KB | `peach-bites.py` | CC0 1.0 (original work) | a peach, whole and after each bite |
| `items/fish-tacos-bites.glb` | 260 KB | `la-food-bites.py` | CC0 1.0 (original work) | the fish tacos, whole and after each bite |
| `items/funnel-cake-bites.glb` | 862 KB | `la-food-bites.py` | CC0 1.0 (original work) | the funnel cake, whole and after each bite |
| `items/salad-bowl-bites.glb` | 388 KB | `la-food-bites.py` | CC0 1.0 (original work) | the salad, whole and after each bite, a wooden fork |
| `items/corn-dog-bites.glb` | 112 KB | `la-food-bites.py` | CC0 1.0 (original work) | the corn dog, whole and after each bite |
| `items/soft-pretzel-bites.glb` | 157 KB | `la-food-bites.py` | CC0 1.0 (original work) | the pretzel, whole and after each bite |
| `items/crepe-cone-bites.glb` | 486 KB | `la-food-bites.py` | CC0 1.0 (original work) | the crepe, whole and after each bite |
| `items/ice-cream-cone-strawberry-bites.glb` | 187 KB | `la-food-bites.py` | CC0 1.0 (original work) | the strawberry cone, whole and after each bite |
| `items/tomato-bites.glb` | 212 KB | `tomato-bites.py` | CC0 1.0 (original work) | a heritage tomato, whole and after each bite |
| `items/carrot-bites.glb` | 127 KB | `carrot-bites.py` | CC0 1.0 (original work) | a carrot with its greens, whole and after each bite |
| `items/blueberries-bites.glb` | 167 KB | `blueberries-bites.py` | CC0 1.0 (original work) | a handful of blueberries, whole and after each bite |
| `items/funnel-cake.glb` | 222 KB | `funnel-cake.py` | CC0 1.0 (original work) | funnel cake on a paper plate |
| `items/salad-bowl.glb` | 116 KB | `salad-bowl.py` | CC0 1.0 (original work) | salad in a paper bowl |
| `items/crepe-cone.glb` | 127 KB | `crepe-cone.py` | CC0 1.0 (original work) | crepe folded into a cone |
| `items/steel-railing.glb` | 15 KB | `steel-railing.py` | CC0 1.0 (original work) | steel railing section |
| `items/timber-piling.glb` | 20 KB | `timber-piling.py` | CC0 1.0 (original work) | timber piling |
| `items/grade-stakes.glb` | 20 KB | `grade-stakes.py` | CC0 1.0 (original work) | bundle of grade stakes |
| `items/concrete-bag.glb` | 30 KB | `concrete-bag.py` | CC0 1.0 (original work) | 80 lb bag of concrete mix |
| `items/chemical-tote.glb` | 14 KB | `chemical-tote.py` | CC0 1.0 (original work) | 115 L herbicide tote |
| `items/round-bale.glb` | 72 KB | `round-bale.py` | CC0 1.0 (original work) | round hay bale |
| `items/combination-wrench.glb` | 9 KB | `combination-wrench.py` | CC0 1.0 (original work) | combination wrench |
| `items/filter-wrench.glb` | 11 KB | `filter-wrench.py` | CC0 1.0 (original work) | band oil-filter wrench |
| `items/hd-oil-filter.glb` | 33 KB | `hd-oil-filter.py` | CC0 1.0 (original work) | heavy-duty spin-on oil filter |
| `items/oil-jug.glb` | 28 KB | `oil-jug.py` | CC0 1.0 (original work) | gallon jug of engine oil |
| `items/oil-funnel.glb` | 18 KB | `oil-funnel.py` | CC0 1.0 (original work) | workshop funnel |
| `items/engine-dipstick.glb` | 11 KB | `engine-dipstick.py` | CC0 1.0 (original work) | engine dipstick |
| `items/oil-drain-pan.glb` | 13 KB | `oil-drain-pan.py` | CC0 1.0 (original work) | rolling oil drain pan |
| `items/oil-drum.glb` | 34 KB | `oil-drum.py` | CC0 1.0 (original work) | 205 L steel drum |
| `items/wheel-chock.glb` | 11 KB | `wheel-chock.py` | CC0 1.0 (original work) | rubber wheel chock |
| `items/ice-cream-cone-mint.glb` | 58 KB | `ice-cream-cone-mint.py` | CC0 1.0 (original work) | mint chip ice cream cone |
| `items/ice-cream-cone-strawberry.glb` | 58 KB | `ice-cream-cone-strawberry.py` | CC0 1.0 (original work) | strawberry ice cream cone |
| `items/ice-cream-cup-mint.glb` | 52 KB | `ice-cream-cup-mint.py` | CC0 1.0 (original work) | mint chip ice cream in an 8 oz paper cup |
| `items/root-beer-float.glb` | 56 KB | `root-beer-float.py` | CC0 1.0 (original work) | root beer float in a 16 oz glass mug |
| `items/arcade-cabinet.glb` | 21 KB | `arcade-cabinet.py` | CC0 1.0 (original work) | upright arcade cabinet with a stick that tilts, LA arcade |

## Code

`js/vendor/three/three-global.js` is three.js r187 (npm package `three@0.187.0`) with its `examples/jsm` add-ons
OrbitControls, GLTFLoader, HDRLoader, Sky, EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, OutputPass and the
shaders they use, joined unchanged into one script by `scripts/vendor-three.mjs` (comments and indentation trimmed).
MIT License, Copyright © 2010-2026 three.js authors (https://github.com/mrdoob/three.js/blob/dev/LICENSE).

## Sky, water and ground (js/realism.js)
| File | What it is | Source | Licence |
|---|---|---|---|
| `hdri/quarry_01_1k.hdr` | Daytime outdoor HDR photo (lighting by day) | Poly Haven "Quarry 01", via the three.js repo (`examples/textures/equirectangular`, tag r128) | CC0 1.0 |
| `hdri/venice_sunset_1k.hdr` | Sunset HDR photo (golden hour lighting) | Poly Haven "Venice Sunset", via the three.js repo (tag r128) | CC0 1.0 |
| `hdri/moonless_golf_1k.hdr` | Night HDR photo (starlight) | Poly Haven "Moonless Golf", via the three.js repo (`dev` branch) | CC0 1.0 |
| `textures/waternormals.jpg` | Tiling water ripple normal map | three.js repo, `examples/textures/waternormals.jpg` (tag r128) | MIT (three.js) |
| `textures/terrain/grass.jpg`, `rock.jpg` | Tiling ground textures | Generated for this project by `scripts/terrain-textures.py` | CC0 1.0 |
| `textures/terrain/sand.jpg`, `sand_n.webp`, `dirt.jpg`, `crushed.jpg`, `litter.jpg`, `snow.jpg`, `textures/cc0/ground_sand_diff_512.webp` | Tiling ground pictures without blotches of their own | Generated for this project by `scripts/ground-textures.py` | CC0 1.0 |

The sky, HDR loader and post-processing add-ons are part of `js/vendor/three/three-global.js` (see Code above).

## Original work (made for Kelo-1, CC0 1.0)

These were made for the game in Blender, from scripts in `tools/blender/`, and are released under CC0 1.0
(https://creativecommons.org/publicdomain/zero/1.0/). No outside models or textures were used.

| File | Size | Made by | Licence | Used for |
|---|---|---|---|---|
| `kelo/kelo.glb` | 381 KB | Original work for Kelo-1, built by `tools/blender/kelo/build_kelo.py` from the shapes in `js/kelo-body.js` | CC0 1.0 | Kelo-1's body (js/kelo-model.js, off until approved) |
| `kelo/kelo-adult.glb` | 381 KB | Original work for Kelo-1, built by `tools/blender/kelo/build_kelo.py --adult` | CC0 1.0 | Kelo-1 in adult proportions (`?keloadult=1`, off until approved) |
| `kelo/skins/*.glb` | about 0.6 MB each | Original work for Kelo-1, one file per skin, built by `tools/blender/kelo/skins/<id>.py` (shared tools in `skinlib.py`) | CC0 1.0 | His skins (js/kelo-model.js, js/skins.js) |

## Plants, growth and ground detail (assets/models/nature/)

Original work made for Kelo-1 in Blender 4.0 by script (tools/blender/nature/*.py rebuild every file), no outside
meshes or textures. Released as CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/). js/naturemodels.js swaps
them into the game's own trees and plants (the game's materials and painted leaf textures stay).

| File | Size | Made by | Licence | Used for |
|---|---|---|---|---|
| `nature/broadleaf.glb` | 269 KB | original (tools/blender/nature/trees.py) | CC0 1.0 | valley broadleaf trees, planted trees, LA street trees (3 shapes), the meadows' far trees (1 light shape) |
| `nature/fir.glb` | 55 KB | original (tools/blender/nature/trees.py) | CC0 1.0 | Douglas firs (2 shapes) |
| `nature/farmtrees.glb` | 162 KB | original (tools/blender/nature/farmtrees.py) | CC0 1.0 | the young spruces and birches on the farm's uncleared land (2 shapes each, a light one for far off, the log with its root plate) |
| `nature/rocks.glb` | 38 KB | original (tools/blender/nature/rocks.py) | CC0 1.0 | valley boulders (3 shapes), lakeside pebbles (2 shapes) |
| `nature/orchard.glb` | 42 KB | original (tools/blender/nature/orchard.py) | CC0 1.0 | the farm's apple and cherry trees (trunk, stake, canopy, fruit, blossom) |
| `nature/crops.glb` | 200 KB | original (tools/blender/nature/crops.py) | CC0 1.0 | the farm's crop clumps: wheat, canola, corn, potato, carrot, squash, bean, hay at every growth look, and stubble |
| `nature/plants.glb` | 14 KB | original (tools/blender/nature/plants.py) | CC0 1.0 | meadow shrubs, lakeside cattails |
| `nature/palm.glb` | 28 KB | original (tools/blender/nature/palms.py) | CC0 1.0 | LA's street palms (Mexican fan palm) |
| `nature/fig.glb` | 43 KB | original (tools/blender/nature/fig.py) | CC0 1.0 | potted fiddle-leaf fig in LA's lobbies, lounge, penthouse and station hall |

## LA people (js/lacrowd.js)
Original work made for this project in Blender 4.0 by `tools/blender/people/make_people.py` (rebuild: `blender -b --python tools/blender/people/make_people.py`). CC0 1.0: no rights reserved. Each is one skinned mesh coloured in its vertices (no textures), a 17-bone rig and walk / idle / sit / drive clips; heights are real adult heights.

| File | Size | Triangles | Height | Licence |
|---|---|---|---|---|
| `people/woman-a.glb` | 180 KB | 1874 | 1.65 m | CC0 1.0 (original work) |
| `people/man-a.glb` | 176 KB | 1778 | 1.79 m | CC0 1.0 (original work) |
| `people/woman-b.glb` | 182 KB | 1878 | 1.72 m | CC0 1.0 (original work) |
| `people/man-b.glb` | 176 KB | 1778 | 1.87 m | CC0 1.0 (original work) |
| `people/worker.glb` | 184 KB | 1888 | 1.78 m | CC0 1.0 (original work) |
| `people/woman-c.glb` | 180 KB | 1874 | 1.59 m | CC0 1.0 (original work) |
| `people/man-c.glb` | 182 KB | 1904 | 1.71 m | CC0 1.0 (original work) |
| `people/woman-d.glb` | 182 KB | 1914 | 1.68 m | CC0 1.0 (original work) |
| `people/man-d.glb` | 171 KB | 1648 | 1.82 m | CC0 1.0 (original work) |
| `people/woman-e.glb` | 186 KB | 1998 | 1.62 m | CC0 1.0 (original work) |
| `people/man-e.glb` | 177 KB | 1778 | 1.74 m | CC0 1.0 (original work) |
| `people/man-f.glb` | 177 KB | 1794 | 1.92 m | CC0 1.0 (original work) |

## Animals (`assets/models/animals/`)
Original work made for Kelo-1 in Blender 4.0 by `tools/blender/animals/build_all.py` (CC0 1.0: no rights reserved). Wired into `js/companions.js`, `js/farm2models.js`, and `js/wildlife.js`.

| File | Size | Licence | Used for |
|---|---|---|---|
| `animals/dog.glb` | 63 KB | CC0 1.0 (original work) | companion dog |
| `animals/cat.glb` | 60 KB | CC0 1.0 (original work) | companion cat |
| `animals/dairy-cattle.glb` | 512 KB | CC0 1.0 (original work, `tools/blender/cattle/cattle.py`) | farm Jersey cattle, `js/cattle.js` |
| `animals/beef-cattle.glb` | 512 KB | CC0 1.0 (original work, `tools/blender/cattle/cattle.py`) | farm Angus cattle, `js/cattle.js` |
| `animals/hen.glb` | 33 KB | CC0 1.0 (original work) | farm hen |
| `animals/mule-deer.glb` | 78 KB | CC0 1.0 (original work) | valley mule deer (with seasonal antlers) |
| `animals/red-tailed-hawk.glb` | 29 KB | CC0 1.0 (original work) | valley red-tailed hawk |
| `animals/songbird-robin.glb` | 32 KB | CC0 1.0 (original work) | American robin |
| `animals/songbird-chickadee.glb` | 35 KB | CC0 1.0 (original work) | mountain chickadee |
| `animals/songbird-jay.glb` | 33 KB | CC0 1.0 (original work) | Steller's jay |
| `animals/songbird-meadowlark.glb` | 35 KB | CC0 1.0 (original work) | western meadowlark |

## LA street vehicles and Pacific Motors (`assets/models/la-vehicles/`)
Original work made for Kelo-1 in Blender 4.0 by the scripts in `tools/blender/la-vehicles/` (CC0 1.0: no rights reserved). Wired into `js/lamotors.js`.

| File | Size | Licence | Used for |
|---|---|---|---|
| `la-vehicles/sedan.glb` | 33 KB | CC0 1.0 (original work) | LA street & showroom sedan |
| `la-vehicles/parked-sedan.glb` | 18 KB | CC0 1.0 (original work) | instanced LA parked sedans |
| `la-vehicles/pickup.glb` | 42 KB | CC0 1.0 (original work) | LA street & showroom pickup truck |
| `la-vehicles/city-bus.glb` | 35 KB | CC0 1.0 (original work) | 40 ft LA transit bus |
| `la-vehicles/food-truck.glb` | 32 KB | CC0 1.0 (original work) | 20 ft LA step-van food truck |
| `la-vehicles/car-carrier.glb` | 60 KB | CC0 1.0 (original work) | Pacific Motors SE unloading car-carrier |
| `la-vehicles/ebike.glb` | 55 KB | CC0 1.0 (original work) | Pacific Motors E-Mobility display e-bike |
| `la-vehicles/escooter.glb` | 18 KB | CC0 1.0 (original work) | Pacific Motors E-Mobility display e-scooter |
| `la-vehicles/carousel-horse.glb` | 453 KB | CC0 1.0 (original work) | the pier carousel's ten horses, their poles and mounting blocks (`js/lacoast.js`) |
| `la-vehicles/carousel-horse-far.glb` | 850 KB | CC0 1.0 (original work) | the same horses from further off: one skin with its carving on pictures baked from the carved one (`js/lacoast.js`) |
| `la-vehicles/carousel.glb` | 1.9 MB | CC0 1.0 (original work) | the pier carousel's platform, drum with painted panels, ceiling, rounding boards, posts, canopy and dome (`js/lacoast.js`) |
| `la-vehicles/coaster-car.glb` | 67 KB | CC0 1.0 (original work) | the pier's roller coaster cars, `tools/blender/la-vehicles/coaster_car.py` (`js/lacoast.js`) |
| `la-helicopter/outside.glb`, `cabin.glb`, `far.glb`, `skin.webp`, `cabin-*.webp` | 1.6 MB, 1.6 MB, 0.3 MB, 0.2 MB | CC0 1.0 (original work) | the penthouse's helicopter after drawing A-402 and its cabin's light, `tools/blender/la-helicopter/` (`js/laheli.js`) |

## LA Studio Lot and film-set equipment (`assets/models/studio/`)
Original work made for Kelo-1 in Blender 4.0 by `tools/blender/studio/build_all.py` (CC0 1.0: no rights reserved). Wired into `js/lastudio.js`.

| File | Size | Licence | Used for |
|---|---|---|---|
| `studio/cinema-camera.glb` | 54 KB | CC0 1.0 (original work) | Sound Stage 2 & Backlot cinema camera rig |
| `studio/hall-stage.glb` | 2403 KB | CC0 1.0 (original work, `tools/blender/studio/set_hall.py`) | Sound Stage 2 itself round every set: lining, trusses, lamps, stands, cases, tables, painted backdrop, video village |
| `studio/set-kitchen.glb` | 881 KB | CC0 1.0 (original work, `tools/blender/studio/set_kitchen.py`) | Sound Stage 2: the kitchen of the Sunny Crunch advert (made-up brand) |
| `studio/set-coffee.glb` | 2900 KB | CC0 1.0 (original work, `tools/blender/studio/set_coffee.py`) | The backlot: the Sunrise Coffee House with its terrace, flower shop and book shop (made-up names) |
| `studio/set-saloon.glb` | 2048 KB | CC0 1.0 (original work, `tools/blender/studio/set_saloon.py`) | The backlot: western street with saloon, livery stable, sheriff and stagecoach |
| `studio/set-palace.glb` | 1827 KB | CC0 1.0 (original work, `tools/blender/studio/set_palace.py`) | The backlot: picture palace with marquee, box office and foyer |
| `studio/room-casting.glb` | 2197 KB | CC0 1.0 (original work, `tools/blender/studio/set_rooms.py`) | Casting and production offices, furnished |
| `studio/room-costume.glb` | 2096 KB | CC0 1.0 (original work, `tools/blender/studio/set_rooms.py`) | Costume and make-up, furnished |
| `studio/set-diner.glb` | 1472 KB | CC0 1.0 (original work, `tools/blender/studio/set_diner.py`) | Sound Stage 2: the diner of "Diner at Dawn": counter, back bar, booths, rain on the window |
| `studio/set-forest.glb` | 2749 KB | CC0 1.0 (original work, `tools/blender/studio/set_forest.py`) | Sound Stage 2: the redwood valley of "Valley of the Pines": trunks, spring, signpost, painted river valley |
| `studio/set-noir.glb` | 1578 KB | CC0 1.0 (original work, `tools/blender/studio/set_noir.py`) | Sound Stage 2: Pier 4 of "Rain on Pier 4": dock house, lamp, crates, the ferry in the fog, rain |
| `studio/set-roxy.glb` | 1376 KB | CC0 1.0 (original work, `tools/blender/studio/set_roxy.py`) | Sound Stage 2: the theatre stage of "Encore at the Roxy": arch, curtains, band desks, microphone |
| `studio/set-starship.glb` | 1353 KB | CC0 1.0 (original work, `tools/blender/studio/set_starship.py`) | Sound Stage 2: the bridge of "Starlight Run": window on the stars, helm, warp coil |
| `studio/set-vault.glb` | 1825 KB | CC0 1.0 (original work, `tools/blender/studio/set_vault.py`) | Sound Stage 2: the strong room of "The Clockwork Vault": round door, wheel, gears, safe |
| `studio/set-indie.glb` | 2693 KB | CC0 1.0 (original work, `tools/blender/studio/set_indie_star.py`) | Sound Stage 2: the lakeside workshop of "Okanagan Horizon": rowing boat, dock, painted lake |
| `studio/fresnel-light.glb` | 41 KB | CC0 1.0 (original work) | Sound Stage 2 & Backlot Fresnel lamp & C-stand |
| `studio/directors-chair.glb` | 36 KB | CC0 1.0 (original work) | Sound Stage 2 & Backlot folding director's chair |
| `studio/boom-mic.glb` | 16 KB | CC0 1.0 (original work) | Sound Stage 2 carbon boom pole & blimp mic |
| `studio/clapperboard.glb` | 19 KB | CC0 1.0 (original work) | Sound Stage 2 & Backlot hinged clapperboard |
| `studio/grip-truck.glb` | 99 KB | CC0 1.0 (original work) | Equipment Yard 5-ton grip & generator truck |

## Surface photos (`textures/cc0/`, used by js/surfaces.js)

Poly Haven (https://polyhaven.com), CC0 1.0: brown_leather, scuba_suede, denim_fabric_04, rough_linen, hessian_230, cotton_jersey, knitted_fleece, poly_wool_herringbone, terry_cloth, plywood, oak_veneer_02, white_maple_veneer. Colour maps made neutral, converted to WebP (512 or 1024 px).

## Floor and ground pictures (`textures/cc0/`, used by js/floors.js; made by scripts/floor-textures.py)

Poly Haven (https://polyhaven.com), CC0 1.0: brushed_concrete (2.5 m), worn_asphalt (2 m), gravel_floor (2.2 m). Slow light and dark taken out, concrete and asphalt made nearly neutral, WebP (colour 1024 px, relief 512 px).
Original work for this project, CC0 1.0: marble_slab (2.4 m), terrazzo_fine (0.6 m), carpet_loop (0.5 m).

## Scanned surfaces of the penthouse helicopter's cabin (`textures/scans/`, js/laheli.js; made ready by tools/blender/la-helicopter/cabinscans.py)

All CC0 1.0: Poly Haven (https://polyhaven.com), ambientCG (https://ambientcg.com).

| Picture | From | Laid at |
|---|---|---|
| `hide`, `quilt` | Poly Haven leather_red_02; the quilting is original work, CC0 1.0 | 0.3 m; 0.3 x 0.32 m |
| `suede` | Poly Haven scuba_suede | 0.285 m |
| `pile` | ambientCG Carpet012 | 0.5 m (est.) |
| `portoro` | ambientCG Marble002, its veins turned gold | 0.9 m (est.) |
| `walnut` | Poly Haven black_walnut_veneer_02 (tools/blender/bake/scans.py) | 0.8 m |
## Scanned surfaces and small things for rooms with baked light (`textures/scans/`, used by js/labaked.js, js/lapenthousebaked.js and the bake in tools/blender/bake/)

Poly Haven (https://polyhaven.com), CC0 1.0, by Jenelle van Heerden, Rob Tuytel, Rico Cilliers, colormass and Amal Kumar. Made ready by tools/blender/bake/scans.py, spines.py and props.py: seams cut out, slow light and dark taken out, moved to the colour wanted, leaning and roughness on one picture, WebP.

| Picture | From | Real size |
|---|---|---|
| `oakboards`, `oak` | oak_veneer_01 | 64 boards of 0.6 x 0.1 m; 1.83 m |
| `walnut` | black_walnut_veneer_02 | 1.0 m |
| `cognac` | fabric_leather_02 | 0.21 x 0.5 m |
| `linen`, `boucle`, `velvet` | rough_linen, curly_teddy_natural, velour_velvet | 0.27, 0.33, 0.28 m |
| `plaster` | clay_plaster | 2.0 m |
| `books` | book_pattern, fabric_leather_02; titles, bands and layout are original work, CC0 1.0 | 84 spines |
| `props` | models pachira_aquatica_01, potted_plant_04 (their shapes, thinned, are in `models/la-penthouse/great.glb`, with brass_vase_02); the picture also holds ceramic_vase_01, 03, 04 and wooden_bowl_01, whose shapes are no longer used (the vases and bowls are original work, turned) | as modelled |
| `viola` | ambientCG (https://ambientcg.com, CC0 1.0) Marble001 (stone, polish) and Marble012 (what fills the vein); the vein's course is original work, CC0 1.0 (tools/blender/penthouse/textures.py) | 3.6 m |
| `arabescato` | ambientCG Marble005, CC0 1.0 | 2.6 m |
