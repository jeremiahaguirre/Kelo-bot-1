# fix/looks-tunnel (Looks tunnel #1, 2026-12-24). Base trial/eightyfifth 5e146e82, fix/looks-start 0f9d5966 joined (33a741e2). Software drawing, no graphics card measured
## Cause (BUG-164)
Between "LA is built" and laFirstDraw the game did not count as in the dark. 1) steadyLightsGrow then made all of LA's shaders a second time, for 6 and 7 lamps, beside the real ones for 8 (picture: 7 lamps and a spare), up to 14 in a frame. 2) shaderWarmFrame ran while the camera draws nothing: 37 of LA's shaders in one frame for no lamps at all; comes and goes with where its walk is. Live main has it too.
## Cure
- js/latrip.js: `laTrip.dark` from the entry to the end of laFirstDraw (also when called off); the camera draws nothing until every shader is there; LA's are made for the lamps it will have, the train's too; models that arrive meanwhile are prepared as well. Home: also what is hidden just now but was drawn before.
- js/shaderwarm.js: steadyLightsInTheDark knows `dark`; shaderWarmFrame does nothing in the dark.
## Numbers: High, --nodraw, 320x180, five rides there and back each, in turns (diag.cjs, tab.py in the folder beside this)
Frames over 100 ms in all five (worst) | live main | both joined
---|---|---
tunnel to LA | 23 (333) | 3 (117)
LA's station | 5 (200) | 0
tunnel back | 3 (117) | 1 (167)
arriving home | 1 (183) | 0
home, 3 s after | 1 (117) | 2 (150)
Most shaders in one frame, tunnel to LA: 32 > 4. Median frame 17 ms or the same in every part (tunnel to LA 33 > 17, mean 30.1 > 25.4). This branch before the join against main, five each: tunnel 21 (383) > 0. trial/eightyfifth alone, three rides: 15 (333).
Tunnel back lasts 2.3 to 6.6 s now, main 1.5 to 5.7 s (more is prepared behind the black).
Station walk, three each: frames of 100 to 200 ms: main 3, 3, 5 (worst 200); new 3, 2, 3 (worst 117).
## Checks
test:affected --base 5e146e82: 302 files, 0 failed. Three new tests fail on 5e146e82. la-entry "200 ms of building" is a timing test: failed once (67 ms) beside three other test processes, 5 of 5 alone.
Pictures (shots.cjs, High, drawn, right after each world's first drawing), trial/eightyfifth 5e146e82 against both joined, looked at side by side: in LA's tunnel, its mouth, LA's platform (two), the street, at 13 h and 21 h; home's platform and station at 13 h: no difference seen but the clouds. (One run takes 280 s.)
## Not checked
Home's station at night in pictures. A real graphics card, frame times with drawing on, Low and Balanced, an old save, npm test in full, newer trial/eightyfifth (2014d12e). What is left in the tunnel: single slow shaders and first drawings, behind the black.
