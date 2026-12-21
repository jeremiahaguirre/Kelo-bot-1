Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/perf-render (from main, main merged in 2026-12-21). Performance render #1. Headless, JS ms only: GPU time and Windows are NOT measured.

Measured, median of 60 frames, before -> after, ms to draw the world | draw calls picture+shadow (scripts/perf-areas.cjs):
- Balanced: town 19.1 -> 14.1 | 501+826 -> 335+108; Workshop 19.7 -> 17.8 | 1037+655 -> 472+57; north yard 7.6 -> 7.8 | 93+121 -> 93+38; quarry 4.3 -> 6.6 | 31+4 same; LA 16.4 -> 21.3 | 330+127 -> 330+87
- High: town 17.6 -> 15.3 | 392+820 -> 326+124; Workshop 27.7 -> 18.7 | 1040+715 -> 477+194; north yard 8.0 -> 7.9; quarry 5.7 -> 4.6; LA 15.9 -> 16.6
- The ms are noisy on this shared machine (quarry has the same draws before and after yet reads 4.3 to 6.6; LA 15.7 to 21.3 over all runs). No gain is claimed for quarry, north yard or LA. Shadow pass: town 4.5-6.1 -> 2.2-2.8 ms, Workshop 4.3-6.3 -> 2.3-3.1.
Done:
- js/shadowbatch.js: still objects cast shadows as one shape per chunk. js/picturebatch.js: still objects sharing a material (or plain ones, by colour) drawn as one. Every part is compared with what was joined on every pass (rides on layers.test in js/chunks.js), so whatever moves, hides or changes leaves in the same pass. Off switches: KELO_SHADOW_BATCH_OFF, KELO_PICTURE_BATCH_OFF. At most 2.7 ms of joining in a frame.
- Pictures (scripts/perf-shots.cjs, one frozen moment, 6 hours of day, still and with 40 objects moved/hidden): shadows alone 0-2 px of 256,000, max 3 of 255. With picture joins 0-19 px, nearly all by 1; the two largest (up to 40) are single edge pixels on thin highlights, in fixed places. Two loads of the unchanged game differ by 500-44,000 px.
- Post chain: composer buffers without 4x samples and depth (N8AO keeps its own 4x target): 0 px different. The ~22 passes are N8AO's and bloom's own steps; none removed.
- Graphics level change: the last picture stays up and fades over. Longest freeze in open view 217-867 -> 183 ms (js/perf.js levelSwitch).
- Map terrain pictures prepared in 3 ms slices. Built games skip the shader error check. powerPreference high-performance. BUG-37: dead call removed (nothing visible was wrong).
- desktop/main.js force_high_performance_gpu is alone with powerPreference in commit a4acfa7: reaches players only with an app release (Jeremiah's yes).
- F8, or Settings > under the frame rate cap: frame times, graphics card name, Copy button.
Gates: npm test 1789 (1781 pass, 0 fail, 8 skipped), syntax, no duplicate names, build:site, build:web, smoke 104 models / 0 errors / 0 4xx. Old save from main loads (vehicle, edit, LA unlock kept). Live run 21 min on High with level, season and LA changes: 1.47 million joined parts checked, 0 wrong, 0 page errors; joined shapes held at about 11 MB, no growth.
FOUND, not from this branch, for the LA owner: every LA round trip keeps about 15-30 MB (heap after GC, 4 trips: main 45 -> 137 MB, this branch 45 -> 130).
Skipped, no gain measured: matrices only when moved (town 2.0 vs 1.6 ms, LA 5.2 vs 4.7; reverted 11ed11c). compileAsync in shaderwarm.js: no parallel compile here, so no gain could be measured; not done.
Next: 1) Jeremiah's PC: F8, stand in town and in the Workshop for a minute each on High, Copy, send. 2) LA draws and matrices (LA owner's files; the joins already cover LA objects under 40 units). 3) shaderwarm compileAsync only with a real GPU to measure.
Commands: node scripts/perf-areas.cjs _site out.json high | perf-shots.cjs | perf-level-switch.cjs _site | live-joined-check.cjs _site 20 high | live-old-save.cjs <main site> _site
