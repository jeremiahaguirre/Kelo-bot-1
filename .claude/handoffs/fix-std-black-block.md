# Handoff: fix/std-black-block (merged to main as 4bc7de4)

## What was fixed (js/look.js)
- LOOK_SANITIZE_SHADER keloBad: NaN/inf now found from the exponent bits (floatBitsToUint & 0x7f800000u), not isnan()/isinf(), which ANGLE/D3D may compile away (every comparison with NaN is false, so the old guard let NaN through to UnrealBloomPass, whose mip blur makes screen-aligned black blocks).
- lookPrevMat (water SSR previous-frame copy, taken before the guard): a non-finite texel is stored as black at cFar, so it can't be reflected and re-copied frame after frame.
- Test: tests/look-nan-guard.test.js (fails on the old shader text).

## What is known about the NaN source (unverified beyond this)
- Repro view (SwiftShader, Medium and High): winter, frozen lake, 16:37 (trySetSeason('Winter'); trySetHour(16.62); weatherApplied.ice=-1; applyIceLook()), camera (-30, 20, 30), heading 300°, pitch -6°, sun dir about (-0.75, 0.04, 0.66).
- There the scene (beauty) buffer had 12 (Medium) and 8 (High) NaN/inf pixels next to the sun's brightest pixels; heading 330° had 6 once.
- With the guard's NaN check stripped (D3D emulation) the whole frame went pure black at 300° (2 of 2 runs), never at 330°; with the bit-test guard it stayed normal.
- Intermittent: 40 frames at the same view (stripped guard) had 0 black, per-pass counts over 12 frames were 0, and a sun-facing scan 16:24-16:54 found 0 +inf/-inf/NaN with brightest value ~45 (the sun disc does not overflow half float). Source object not identified.
- Not the cause (checked): post-chain rebuild/resize, particles and cloud sprites at point-blank (Medium and High), night cafe sweeps, built site vs dev page, SwiftShader vs ANGLE-on-SwiftShader.
- Not checked: the ice material's specular, realism.js's own composer (replaced by look.js lookHookPost).

## Repro commands (rigs in qa-results-black-block a8a5676, logs/)
- Serve and drive with qa/vehicles/dev.js (Playwright, SwiftShader); CHROME_ARGS="--use-gl=angle --use-angle=swiftshader" for ANGLE.
- GFX=balanced KELO_ROOT=<repo> node dev.js winrig.js   (winter sweep, NaN/inf counts in the beauty buffer)
- GFX=balanced node dev.js nansrc.js   (guard as written vs NaN check stripped at heading 300/330)
- tl2.js (40 frames per-frame NaN vs black), naninf.js (+inf/-inf/NaN split over 16:24-16:54).

## Explore camera passing into walls (report only, not changed; js/explore.js:326-365, 404-470)
- No hard collision: the camera only raises its pitch over soft building boxes (worldObstacles), eased at 10/s, so a fast move can put the lens inside a wall for a few frames.
- Gaps: roofs measured lazily (4 boxes per frame; an unmeasured box is skipped), boxes with min(hw, hd) < 0.9 skipped, the box containing the target excluded, roofs capped at ground+16, roof ray ignores transparent meshes (opacity < 0.5), no pull-in except LA Follow's laPull. Which one Jeremiah's video hit is unverified.

## Jeremiah's other reports (machine inside the post office, Kelo driving downtown, trees glitching)
- Not seen in any of my runs; not investigated.
