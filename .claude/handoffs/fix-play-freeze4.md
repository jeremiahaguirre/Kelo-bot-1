Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/play-freeze4 (Performance #7, 2026-12-22), merged with trial/sixtyfirst 48929700; game code 06c4561
High, headless, software drawing left out, JS and shader time only. NO graphics card and no Windows machine was measured. Compare only runs made in turns.
## Done
| What | Measured, main against this branch |
|---|---|
| BUG-221: nothing keeps a thrown-away LA (js/shaderwarm.js shaderWarmForget asks surfaces, followcam, roomsight, explore; joined shapes let go of their parts; three.js' lamp lists counted anew; late lamps found on every walk; drawn palms, bushes and the copies' buffers freed) | six trips: buffers 441 -> 53 MB, heap 182 -> 82 MB, two runs flat |
| BUG-164: shapes sent a few a frame ahead (shaderWarmShapeOf, shaderWarmShapeSend), shadow shaders made ahead (shaderWarmDepth), never both in one frame while he plays | 4 pairs. Real walk to the station, frames of 67 ms or more: 10, 11, 7, 14 -> 2, 6, 6, 8 (worst 133 -> 100). Tunnel out, 100 ms or more: 0, 0, 1, 1 -> 0, 0, 0, 0; 67 or more: 9, 11, 12, 20 -> 6, 13, 10, 11. NOT 0 |
| A lamp lit at home during the ride (the plant's burner): home is not drawn under the black any more (laSceneEnterFrames) | `--lamps 4`: 450 ms and 19 shaders in one frame -> worst 83 ms, one run each |
| BUG-242: smeared rock by the LA tunnel (js/scene.js groundGridMesh sinkAt) | seen before and after |
LA seen (scripts/la-fronts.cjs, VISITS=2): four fronts and the street whole on Low and High, first and second visit; Medium one picture.
Price: with the probe's jump to the station he waits about 3 s longer for the train (shaders paced); on the real walk no difference.
Gates on 06c4561, clean checkout: syntax and duplicate names clean; npm test 3224 pass, 0 fail, 0 skipped; both builds; smoke 161 models, 0 page errors; a home save and an LA save from main 40b5397 load, 0 page errors; six trips again: buffers 57 -> 57 MB, heap 89 -> 95 MB (about 1 MB a trip is still kept, not looked into).
## Next, in order
1. BUG-164's rest: the first 2 s after a jump of the camera hold most long frames of the station walk (the probe's own jump); in the tunnel the builder's steps (laInFrames, up to 83 ms).
2. BUG-167: joined pictures ready before he walks onto north floor 3 (js/picturebatch.js; `scripts/perf-floor-ab.cjs`). Not started.
3. The LA shops to their real end, free will ten minutes at home and in LA on High and Low: PLAY_SET=lashops|lafree (scripts/play-events.js). Not started.
4. Arriving home: ground heights along the railway (railCutAt) are the biggest JS there.
## Commands
`node scripts/la-entry-probe.cjs --site DIR --graphics high --nodraw --verbose --over 67` (the ride, 80 s, alone); `--walk` the real walk to the station; `--lamps 4` lamps come on during the ride.
`SITE=DIR node scripts/la-memory-probe.cjs 6` (75 s), `--why` who holds what, REST=45 a quiet while at the end. `node scripts/la-home-sight.cjs DIR OUT high` first sight of home, with what is met in it. `IN_LA=1 node scripts/live-old-save.cjs OLD NEW` a save made in LA.
