Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/play-freeze6 (Performance #8, 2026-12-23), on trial/sixtysixth (fix/play-freeze5 is in it); game code 239f205e
Headless, JS time only. NO graphics card and no Windows machine was measured.
## Done
| What | Measured |
|---|---|
| LA unlocked while he plays: the ground and roads round the railway worked out in small steps beside what is drawn, put in together in one frame (js/quarry.js siteRefreshValleySteps, js/roads.js roadsGroundMovedSteps + yields in roadSurfaceSteps, js/railbridge.js, js/railway.js) | scripts/la-unlock-probe.cjs, High, 3 pairs in turns: worst frame 163, 174, 191 -> 86, 75, 87 ms; frames of 100 ms or more in 20 s: 7, 2, 5 -> 0, 0, 0. Roads the same in every run, ground the same whenever the same tiles were loaded. Bridge after 0.3 to 0.5 s, as before |
| railCutAt looks only at the track points near by, same answers (test) | 26,271 heights: 112 to 114 -> 70 ms (node, best of 9, in turns twice); arriving home itself NOT measured |
| The 537 px of the Workshop picture (play-freeze5) | no shadow lost: scripts/shadow-casters-check.cjs, town and Workshop, 0 missing, 0 extra; not seen again in two more drawings (only pictures 7 px, only shadows 0 px). What it was that once: not found |
Gates on 01fdb6e5, clean checkout: 3261 pass, 0 fail, 0 skipped; syntax and names clean; both builds; smoke 161 models, 0 page errors; a home save and an LA save from main d1accf24 load, 0 page errors. No before and after pictures of the land after the unlock: compared by numbers only.
## Seen in play (two runs side by side, to find causes)
Frames of 100 ms or more: home ten minutes Low 3 (worst 117). LA free will ten minutes: Low 1 after he arrived, High 7 (533 once, no profile kept: not explained; the others 100 to 133). Shops High to their real end: casaLuz and starLane 1, motors 1 (133) from minute 5 on (earlier minutes were disturbed by my own picture checks); brightByte ended in the run of fix/play-freeze5; sunsetThreads was cut there by the old 400 s limit, and the repeat of both failed (the trip ended at home).
The 1,167 to 1,283 ms frame at the station (39 shaders) is the probe's jump there: three lamps more at once (12 -> 15). Not seen with the real walk, but not run again here.
## Next, in order
1. Ways to a place he cannot reach: findPath floods the whole grid (45,000 cells) and then once more on the fine one (pathFiner): 80 to 124 ms, and 150 to 250 ms each time in play, every 2 to 19 s while he goes on trying (13 times in 3 minutes, "Looking up how to travel on snow", walking to the NetNode). Idea, not tried: keep what "no way" found (the nearest point he can reach, for that goal and obstacleSignature) and next time plan to that point, still marked partial. Tried without gain, taken out: looking at fine cells only when the search comes to them, and a longest useful length. `node scripts/path-cost.cjs SITE_A SITE_B` compares 660 routes and shows the slowest.
2. The shops on Low, sunsetThreads and brightByte on High. 3. The 533 ms frame in LA. 4. BUG-164's rest: the tunnel's builder steps (js/latrip.js laInFrames, LA_SLICE_MS 16; one hollywood step 126 ms, a downtown one 78 with memory clean-up), arriving home. 5. LA's memory clean-up (up to 82 ms a frame).
Airplane #3 (fix/airplane-north) changes js/roads.js too and merges 239f205e; its siteTileGround may need to go into siteRefreshMeshSteps.
## Commands
`node scripts/la-unlock-probe.cjs SITE high`. `PLAY_SET=lashops PLAY_JOBS=casaLuz,starLane` (a shop takes 2 to 7 minutes; no other work on the machine meanwhile). In play.json longFrames `probe: true` are the probe's own.
