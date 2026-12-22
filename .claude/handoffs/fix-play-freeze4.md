Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/play-freeze4 (Performance #6, 2026-12-22), merged with main 22a8780c and trial/fiftieth 3c7c2bf9
High, headless, software drawing, JS time only. NO graphics card and no Windows machine was measured. The test machine got about 1.6 times slower during the day: compare only runs made in turns.
## Done
| What | Measured, old against new |
|---|---|
| BUG-164: one new shader at a time (js/latrip.js laPrepareInFrames), one preparer behind the black, pictures and surfaces before the drawing | trial/fiftieth and this branch in turns, 4 runs each, frames over 100 ms / worst: tunnel 22, 32, 15, 20 (433) -> 13, 9, 9, 12 (183); platform 5, 11, 9, 7 (233) -> 4, 1, 7, 2 (200). NOT the goal of 0; not set against each run's own average. One whole ride earlier, on the faster machine, had 0 |
| js/twins.js: LA's equal things as copies, other small things one batch a material | draws, same view: ice cream 519 -> 279, Bright Byte 291 -> 236, car park 776 -> 313; JS -2.5, -0.3, -4.9 ms a frame |
| js/cloudpuffs.js: clouds in one go | 318 -> 147 draws, 12.7 -> 11.7 ms in a view with clouds |
| js/explore.js: the Explore arm at rest looks every third frame | Workshop 39.3 -> 34.2 ms |
| Unlocking LA: road surfaces (js/roads.js, same mesh number for number) and railway in steps; far chunks joined (js/chunks.js) and near hills made (js/scene.js) over frames | cured from single pieces of 40 to 95 ms; no before/after freeze count of their own |
| BUG-220: changing worlds in Explore puts the lens at the station | live on the way home; the way into LA has the same call but was NOT run |
| Home after the train: scripts/la-home-sight.cjs | whole at first sight; later only snow, a flying lamp, hills' near detail |
Pictures (scripts/perf-shots.cjs, off against on): day and night, High and Medium, the same but for the noise the same setting shows against itself (shadow edges, once 8327 px).
Tried and dropped: Kelo-1 as a batch (51 draws fewer, no time saved); joining LA by material per chunk (nothing gained at Bright Byte).
Gates on 5fe0b5ee: npm test 3096 pass, 0 fail, 0 skipped; both builds; smoke 154 models, 0 page errors; a save from main loads.
## Next, in order
1. BUG-221 (on main too): each LA round trip keeps about 50 MB of buffers and 17 MB of heap. `SITE=_site node scripts/la-memory-probe.cjs 6 --why`. Proven when six trips stay flat and home and LA are whole at first sight.
2. The rest of BUG-164, behind the black. Worst frames (150 to 167 ms) are laFirstDraw's first drawings: 140 to 208 shapes (and 103 pictures once) sent in one frame, with 2 to 4 shadow (MeshDepthMaterial) shaders nobody made ahead: make those ahead, and size the batches by shapes sent, not by things. Then: laDressAllSteps first walk (js/lamap.js, 108 ms in one step), the builder at js/lahollywood.js:970 (81 ms), shaderWarmTexturesOf over all things at once (js/latrip.js laFirstDraw, 44 ms).
3. BUG-167: joined pictures ready before he walks onto north floor 3 (js/picturebatch.js; `scripts/perf-floor-ab.cjs`).
4. NOT DONE: the LA shops to their real end and free will 10 minutes at home and in LA on High and Low. One High run at home on two cores had 142 long frames with twice the usual frame time: not usable as a count. Sets: PLAY_SET=lashops|lafree (scripts/play-events.js).
5. Arriving home: ground heights along the railway (railCutAt) are the biggest JS there, old and new alike.
## What a real graphics card could change
Which of draws, pixels or JS is the limit. Fewer draws help a slow driver more than shown here. A batch needs WEBGL_multi_draw (without it the things draw themselves). With parallel compiling the station and tunnel waits may not show at all.
## Commands
`node scripts/la-entry-probe.cjs --site DIR --graphics high --nodraw --verbose` (90 s, one at a time: two at once swamp each other); `node scripts/perf-ab.cjs DIR high la:parking "window.KELO_TWINS_OFF=true" "window.KELO_TWINS_OFF=false"`; `node scripts/la-draws.cjs DIR out.json high iceCream`.
