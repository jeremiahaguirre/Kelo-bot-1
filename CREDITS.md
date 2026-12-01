# Credits

## Motion capture (Kelo-1's walk, run, turns, starting and stopping)

`js/kelo-mocap-data.js` was made from clips of the **CMU Graphics Lab Motion Capture Database**:

> The data used in this project was obtained from mocap.cs.cmu.edu.
> The database was created with funding from NSF EIA-0196217.

CMU's terms: "This data is free for use in research and commercial projects worldwide."

The clips came from the BVH conversion by Bruce Hahne (cgspeed, 2010 release), as mirrored at
https://github.com/una-dinosauria/cmu-mocap (its `READMEFIRST.txt` carries the terms above).
They were retargeted to Kelo-1's own joints and proportions offline: only the hip, knee, ankle,
shoulder, elbow and chest angles and the hip height are kept, one cycle each, resampled to about
30 samples a second and rounded. Clips used:

| Kelo-1's clip | CMU clip | Description in the CMU index |
| --- | --- | --- |
| walk | 16_15 | walk |
| stroll | 91_10 | SlowWalk |
| run | 16_35 | run/jog |
| turning as he walks | 16_11 | walk, veer left |
| turning on the spot | 69_16 | turn in place |
| setting off | 69_01 | walk forward |
| stopping | 16_33 | slow walk, stop |

## Graphics pass (2026-11): textures, figures and effects

Everything added by the "richer stylized" graphics pass is original and drawn by the game's own code
at runtime; no outside images, models or sounds were added:

- Normal maps for siding, brick, stucco, shingles, metal roofs, panels, wood, bark and stone
  (`js/surfacedetail.js`) are computed from the game's own procedural finish textures (`js/materials.js`).
- Ground blending, cloud shadows, valley mist, colour grading, light shafts and lake glitter are shader
  code (`js/look.js`); grass, flowers and contact shadows are generated geometry and canvas gradients
  (`js/scatter.js`).
- The townspeople, cars, roof pennants (an original design in the town's colours), chimney smoke, air
  motes and lamplight pools are simple shapes and canvas drawings made in `js/ambience.js`.

## Poly Haven textures (CC0)

`assets/textures/cc0/` holds texture sets from [Poly Haven](https://polyhaven.com), released under
CC0 (public domain): colour (`_diff`), normal (`_nor_gl`, OpenGL) and roughness (`_rough`) maps at 1k,
converted to WebP. Sets: aerial_grass_rock, asphalt_01, asphalt_02, beige_wall_001, brown_mud_leaves_01,
coast_sand_rocks_02, concrete_floor_worn_001, concrete_wall_003, corrugated_iron, factory_wall,
gravel_embedded_concrete, green_metal_rust, grey_plaster, grey_roof_01, laminate_floor_02, metal_plate,
oak_veneer_01, plastered_wall, plywood, red_brick, red_brick_03, rock_face_03, roof_09, roof_slates_03,
rusty_metal_02, wood_table_worn. Credit is not required by CC0; it is given here with thanks.

## Kenney 3D kits (CC0)

`assets/models/cc0/kenney/` holds GLB models from [Kenney](https://kenney.nl) (www.kenney.nl), released
under CC0 (public domain); each kit folder keeps Kenney's own `License.txt`. Kits: Furniture Kit, Car Kit,
City Kit (Industrial), City Kit (Commercial), Mini Characters, Survival Kit. Credit is not required by
CC0; it is given here with thanks.
