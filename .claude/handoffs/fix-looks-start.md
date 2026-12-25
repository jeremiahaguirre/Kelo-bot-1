Follow GEMINI.md sections 3, 4 and 4.5.
# fix/looks-start (Looks start #1, 2026-12-24): the start of trial/eightyfifth, on top of its f70b4373. READY, NOT live.

## The cause
His drawn body is thrown away the moment his skin's file is there (skins join, 4f15e590). Three of its shaders were still being made by the driver, and deleting such a one holds the whole graphics process: 4.2 s in one piece in a trace, all the other shaders behind it. So the 6 s limit came while the driver was busy, and the first drawing waited for the shaders one by one.

## Changed
- js/shaderwarm.js: a shader is held on to from the moment it is made (shaderWarmKeep, shaderWarmKeepNew). Before the first picture only what is near him or in view of a lens 1.3 times as wide is asked for (shaderWarmLookOut, shaderWarmInFirst): it drew with about 50 of 150. The rest after it, 3 a frame, when the driver has the last ones (shaderWarmFirst.rest). Asked once more when the models are in: the weld light and the snow change their materials later, and that one shader waited 3 to 4 s, on live too. The limit stays 6 s, up to 10 s while the driver is still at the shaders asked for (shaderWarmLimit). One job a frame: asked for, taken up, or a picture sent (ONE_MS).
- js/realism.js: the sky's reflections were made 9 times before the first picture (live too), now 5 (envSettle, envWaits).

## Measured (320 x 240, High, software drawing, 4 cores, a fresh browser each, in turns, medians; live = c7fcce53)
| | live | here |
|---|---|---|
| first picture, Classic, 7 rounds | 10.8 s (8.2 to 11.5) | 8.6 s (7.7 to 9.7) |
| first picture, Ember, 7 rounds | 11.7 s (10.7 to 12.0) | 8.5 s (7.9 to 9.5) |
| 30 s after it, frames over 100 ms, Classic, 4 rounds | 9 | 9 |
| the same, Ember, 3 rounds | 9 | 7 |
| time in those frames, Classic / Ember | 3.9 / 4.3 s | 1.2 / 1.0 s |
| longest frame, Classic / Ember | 2.7 / 3.0 s | 0.23 / 0.25 s |
| computing from opening the page to 42 s, Classic / Ember | 112.9 / 111.6 s | 114.6 / 115.5 s |

The 30 s are measured with the drawing switched off from the release on, both alike. trial/eightyfifth before this: 15.9 s (5 rounds; live 11.1 s beside it).
**Not better:** the computing, 1.5 and 3.5 % more (about 15 more shaders in the end; not looked into which).
Looked at: the first view and three turned views at night, noon and 17 h ahead, live and here: the same (flowers, flakes and boulders are placed at random). Nothing new within 26 m in the first 3 s. These pictures are of the build before "one job a frame", which only changes frames after the picture.
Tests: affected 281 of 281 files, after the last change 20 of 20 (against 35c56c17); smoke 168 models, 0 page errors.
**Not checked:** a real graphics card, Medium and Low, an old save, LA, phones. With software drawing the first full drawing holds the page for another 13 to 18 s, on live just the same.

## Tools (.claude/handoffs/fix-looks-start/)
first.cjs (stages of the start, in turns), after.cjs (the seconds after), trace.cjs + trace-inside.cjs (what the graphics process stands still on), thrown-away.cjs (shaders deleted before the first picture).
