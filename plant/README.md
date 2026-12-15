# The plants as real Blender models (fix/std-blender-plant a9f377f4)

Built site of fix/std-blender-plant, LA expansion on, world clock about 13:20, SwiftShader WebGL, 1280x720 at
deviceScaleFactor 2, taken with scripts/soak/plant-far-shot.cjs (the world-integrity script, same viewpoint as
qa-results-world-integrity plant-far/: camera (85.2, 17, -92.5) looking at (157.2, 14.8, -92.5), pinned in
camera.updateMatrixWorld). 0 page errors in every run; all four files loaded (batch.glb, batch-far.glb,
asphalt.glb, asphalt-far.glb).

| shot | what | draw calls | triangles | frame p50 / p90 (SwiftShader) |
| --- | --- | --- | --- | --- |
| ramp-top-far.png | both plants' far files (same model, details out) | 691 | 300k | 1450 / 4116 ms |
| ramp-top-near.png | same view, both close-up models forced | 714 | 309k | 3250 / 3867 ms |
| close-from-ramp.png | camera (170, 24, -99) to (206, 2, -60), close-up models | 521 | 254k | 1583 / 4217 ms |

An earlier far run of the same view on the build before the slab fix gave 511 calls and 277k triangles
(world-integrity's code version: 540 and 296k). The plants' far files did not change between the two runs, so the
180-call gap comes from elsewhere in the frame; which part is unverified. SwiftShader frame times are not
representative of a real GPU.

Ground: each plant's base minus the drawn ground (terrainMeshHeightAt) under every ground collider = 0.09 units, which
is the 0.1-unit concrete slab it stands on (slab bottom 0.01 into the drawn ground). Before a9f377f4 it was 0.14:
the slab floated 0.04 units.

Plants: concrete = MEKA MB-100M type central-mix (2.0 m3 twin-shaft mixer over the lane, discharge 4.3 m, 18.71 x
3.10 m chassis), asphalt = Astec Vantage type (1.52 x 9.14 m drum, four 2.9 x 3.0 m bins, 90 t silo (est.) over
the lane). The close shot mostly shows the asphalt plant; the concrete plant is at its right edge.
