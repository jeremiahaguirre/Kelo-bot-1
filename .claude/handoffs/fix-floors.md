# fix/floors: every floor and ground looks and acts like its real material (Floors and ground #1, 2026-12-22)

## Audit of main 6451e74 (High, midday; read out of the running game with `scripts/floor-audit.cjs`, looked at with `scripts/floor-views.cjs`)
Pictures: `.claude/handoffs/fix-floors/before-*.jpg` (names under each picture). Right: yes / poor (right idea, badly drawn) / no.

| Place | Meant to be | Drawn on main | Right |
|---|---|---|---|
| House | floorboards | stretched plywood photo, "boards" about 1 m wide | poor |
| Porch, dock deck, boathouse deck | deck boards | stretched plywood photo, no boards | poor |
| Storehouse | sealed concrete | worn concrete photo, no joints | poor |
| Museum | marble | 128 px drawing, dimples, no slabs | no |
| Cafe, NetNode, Post Office (rooms, built when he goes in) | boards / vinyl / checker tile | stretched wood photo / flat colour / 64 px checker (the dimples and black first seen were the closed shells) | poor |
| Workshop 1-3, wing, north 1-4, VS-3 bay, north hangar, garage hall | sealed concrete, saw cuts | one 128 px drawing, blurred blots, all alike | poor |
| Fuel depot | concrete | brown pimples | no |
| Roads, yard streets, plant roads | asphalt | flat near-black, grain not visible, paint perfect | poor |
| Kerbs | concrete | plain beige strip | poor |
| Town paths, campus yard, pavements | concrete or paving | beige blur, no joints | no |
| Gravel road, quarry floor | gravel | dirt photo | poor |
| Meadow, runway, hills, garden soil | grass, soil | photo terrain, blades near | yes |
| Lake shore | sand | sand photo | yes |
| Snow | snow | even white; on the shovelled sheet blots with hard edges | poor |
| LA shops (Sunset Threads, Bright Byte, Casa Luz, Star Lane, Motors, Arcade, Pacific Surf, Ice Cream, Beach Gear, Casting), office lobby, bank row, sound stages | wood, tile, terrazzo, carpet, concrete | the plastered WALL photo in a flat tint | no |
| LA Costume, Bike Rental, station platforms | sealed concrete | the wall concrete photo, black and brown blotches like mud | no |
| LA studio lots (about 22,000 m2) | asphalt / concrete | the plastered WALL photo | no |
| LA beach | sand | sand colour with a grass-like grain, yellow-green | no |
| LA promenade | concrete slabs | one endless pour, no joints | poor |
| LA station hall, tower lobby | marble | drawn slabs all alike / no slabs | poor |
| LA penthouse, sky lounge | oak boards / parquet | flat brown | no |
| LA streets, car parks | asphalt | asphalt photo | yes |
| LA pavements, plazas | concrete slabs with aggregate | aggregate photo, joints | yes |
| LA pier, boardwalk, bike path, park paths | deck boards, coloured asphalt, stone | drawn boards, asphalt photo | yes |
| LA track bed | ballast | rock-face photo, reads as wet mud | no |

Not photographed yet: basements (plain colour, js/basements.js), train floor, lift floors, farm building floors, footbridge, rail bridge, stairs. The dock view missed the dock.

Cause of most of LA: `laDressAllSteps` (js/lamap.js) gives every flat-coloured material the wall finish `plaster`, floors too.

## The worst ten
1. LA shop, office and stage floors: wall plaster. 2. LA beach: looks like dry grass. 3. LA studio lots: wall plaster. 4. LA station platforms, Costume, Bike Rental: mud blotches. 5. LA track bed: mud. 6. Penthouse and sky lounge: flat brown. 7. Cafe, NetNode, Post Office: rubber dimples or black. 8. Museum, station hall, tower lobby marble. 9. All workshop, north and hangar concrete. 10. Valley roads, town paths and yards.

## Done (first part: the worst ten)
- `js/floors.js`: `floorMaterial(key, { color, at, fit, turn, size, check, own, still, extra })`, table `FLOORS` (18 kinds). Laid in the shader in world metres: slabs, tiles, boards, joints, each piece its own part of the picture; wear, stains, tar seams from one shared 128 px noise picture. No layout needed on the shape. Low: drawn picture, no relief. In LA: `laFloor(key, opts, x, z)`; shops: table `LA_SHOP_FLOORS` (js/lashops.js), an unknown shop gets sealed concrete. Building files: `BUILDING_MODEL_FLOORS` (js/buildingmodels.js) by material name.
- Floors join like other shapes (`floorJoins`, js/chunks.js, js/picturebatch.js). A clone stays a floor. No other finish goes on top. A lift or car floor: `still: false`.
- Pictures: `scripts/floor-textures.py` (marble, terrazzo, carpet made here; brushed_concrete, worn_asphalt, gravel_floor from Poly Haven; ambientCG and Poly Haven's thumbnails not used). asphalt_02 is gone.
- Roads: one mesh, 4 materials (asphalt, gravel, kerb concrete, 0.6 m flags). Heights and colliders unchanged.
- LA: what lies flat never gets the wall plaster (laDressAllSteps).
- Tried and put back: another sand photo (blotches). The beach is as on main.

Pictures: `after-day.jpg` (High), `after-night-low.jpg`. After the last merge only looked at by smoke. Commands: `floor-views.cjs`, `floor-lab.cjs` (all kinds side by side), `floor-audit.cjs`, `floor-cost.cjs` (all in scripts/, usage on top).

## Next (second part)
1. Beach and lake sand (blotches come from the terrain shader's patches), forest floor, quarry floor, mud, dug earth; snow blots on the shovelled sheet (js/snowwork.js).
2. Not looked at: basements, dock, boathouse, footbridge, valley station, farm buildings, lifts, train floor, stairs; arcade, casting, costume and stage floors with their lights on.
3. Footprints in sand, snow and soft soil; dust from gravel; step sounds by ground (not checked whether they know it).
4. Reflections of the room in marble (now only sky and lamps). GPU time and Windows not measured.
