Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/play-freeze5 (Performance #8, 2026-12-23), merged with trial/sixtyfifth 4770c742; game code d780350
Headless, JS time only. NO graphics card and no Windows machine was measured. main has commits not in here (31 at 0:00 UTC).
## Done
| What | Measured |
|---|---|
| BUG-167: what is hidden with its group or on the layer nothing draws (a floor he is not on) and small things whose shadow is off are joined ahead, left out until they show (js/picturebatch.js, js/shadowbatch.js, chunkEachMesh in js/chunks.js); a chunk is looked at every 3 s, 40 waiting parts are joined at once; a shadow switched on or off or a layer change no longer keeps a thing out of the joined picture for 15 s | scripts/perf-two.cjs, old build (064f2fb6) against this one with 211c30f4, 20 turns of 1.5 s: north floors High -9 % (13 of 20 quicker), Low -7 % (16); town High no clear change (11), Low -10 % (16). Before 211c30f4: Workshop High no change (11). First seconds on floor 3: 1064 -> 632 draws after 4 s (one run each) |
| Electronics floor #9's 211c30f4 (a shared material looked over once a picture) taken over | with the above |
| The first walk's frame: the road map (pathRoadCells, js/scene.js) piece by piece | 50.1 -> 2.9 ms, all 12,384 cells the same |
Pictures, joined against each drawn alone, same spot and light, High and Low, day: north floors 2 and 3, town, Workshop, LA: at most 537 of 256,000 px differ (0.2 %); largest single difference 74 of 255 on edges (old build: 59 and 78). Workshop High 537 px (max 13) against 18 px (max 1) in the old build: cause not looked into. By eye only High floors 2, 3 and the town.
Gates on d780350, clean checkout: 3261 pass, 0 fail, 0 skipped; syntax and names clean; both builds; smoke 161 models, 0 page errors; a home save and an LA save from main load, 0 page errors.
## Seen in play (High, two runs side by side: to find causes, not to compare)
Free will at home ten minutes: 4 frames of 100 ms or more, worst 117 (memory clean-up; 8 shaders on the way to the Workshop). Without 27 the probe makes itself (`probe: true` in play.json longFrames).
LA shops: 41, worst 233 and 183: railBridgeSync's steps after LA is unlocked (siteRefreshValley, roadsCutSteps: one timer 176 ms); then memory clean-up (up to 82 ms), shaders ((program) up to 91 ms), chunkScan on boned things (101 ms), one texture 60 ms. The run ended in the third shop; sunsetThreads hit its 400 s limit.
## Next, in order
1. railBridgeSync's ground steps smaller (js/railbridge.js, js/roads.js, js/scene.js: agree with the owners). 2. LA's memory clean-up: what makes the garbage. 3. The same runs on Low, PLAY_SET=lafree, the shops to their end (longer). 4. BUG-164's rest: camera jump at the station walk, the builder's steps in the tunnel, arriving home (railCutAt).
Solid checks: figures and cheaper ways sent to the coordinator for Solid world #1's and Driving #28's successors.
## Commands
`node scripts/perf-two.cjs SITE_A SITE_B high floors,town 20` two builds in turns. `ONLY=play node scripts/perf-probe.cjs SITE OUT 600000 high` free will; with `PLAY_SCRIPT=scripts/play-events.js PLAY_SET=lashops` the shops.
