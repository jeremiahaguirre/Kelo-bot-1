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

## Look 2026 pass: ambient occlusion

- **N8AO** by N8python (https://github.com/N8python/n8ao), version 2.1.0 from npm, package licence ISC,
  repository licence CC0 1.0. Bundled into `js/vendor/three/three-global.js` by `scripts/vendor-three.mjs`
  (only `N8AOPass` is used; its `postprocessing`-library variant is given an empty stand-in base class).
  Gives the soft contact shading (ambient occlusion) on Medium and High.
- Leaf cards, grass blades and the sun in-scatter are original, drawn by the game's own code.
