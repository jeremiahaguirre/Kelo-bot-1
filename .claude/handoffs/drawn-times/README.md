# Really drawn pictures, timed (coordinator, 2026-12-31)
`perf-drawn.cjs` = scripts/perf-same.cjs (round 15) with DRAWN=1: after the settling frames the drawing is switched on (`__nodraw = false`) and every timed frame ends with a one-pixel `readPixels`, so the card's work is in the time. Copy it into `scripts/` of a worktree (it needs perf-lib.cjs, solid-check.cjs, all-jobs-list.cjs beside it).

    NODE_PATH=$(npm root -g) DRAWN=1 DOY=180 HOUR=12 REST=600 WARM=8 node scripts/perf-drawn.cjs <siteA> <siteB> fast townrail 60 1

Nothing else may run. Always both orders (A,B and B,A): the second build comes out about 1 % slower by itself. Software GL: only for comparing two builds. One run of 14 frames is off by up to 10 %, 60 frames by about 1 %.

Round 15 (ca0a77d4b) against live (dd79b23dd), town on Low, 60 frames, three runs each way: ours 2.0 % slower (3.7, 2.5, 3.4 / 1.6, 0.5, 0.3), live against itself 0.1 to 0.9 %. Same draws and triangles. NOT the highlight cap (keloGlint, js/lighting.js): without it 0 +/- 1 %. Cause not found.
