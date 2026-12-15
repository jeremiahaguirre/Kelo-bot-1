# fix/perf-camera handoff (AAA criteria 1 and 3)

Branch fix/perf-camera, main merged in (352e632 merges origin/main). Not merged to main.

## Done (commits)
- 13cfa35 `npm run perf:paths` (scripts/perf-paths.mjs): built site, cache off, fixed winter path, frame times, causes.
- 5ea44be js/realism.js: env and lake-sky PMREM drawn into one kept texture each (no material re-check per refresh).
- bcc5fcc js/shaderwarm.js (after chunks.js in index.html): builds never-built materials a few per frame; holds the
  point/spot light count steady with zero-strength stand-ins (window.KELO_SHADER_WARM_OFF = true turns both off).
- 121f7c3 js/scene.js segmentClear probes only nearby obstacles (tests/segment-clear.test.js).
- 3f605e6 `npm run camera:check` (scripts/camera-check.mjs).
- 662d4f5 js/explore.js hard wall rule (exploreHardPull/exploreLineShare, accessor exploreWallBoxes), 5-ray roofs,
  orbit minDistance follows the pull; js/eyecam.js wall guard and no glide through walls (tests/camera-walls.test.js).
- 0829346 js/basements.js indoor router: same routes, 13x fewer checks (tests/indoor-route.test.js).

## Numbers (SwiftShader, Fast graphics, Low draw distance, 640x360; main vs branch, 2 runs)
worst frame 5.7/6.4 s -> 0.62/0.55 s; code >50 ms 2/1 -> 0/0; 1% low 0.7/0.6 -> 1.8/2.0; avg 5.5/5.6 -> 5.2/5.3 fps.
camera:check lens inside a box: main 8 (Explore 3, Follow 3, Eyes 2) -> 0 (also 0 after the merge). After merging main: test:affected 79 files
passed, build:site OK, smoke 0 page errors.

## Open / not verified
- Stand-in lights cost ~5% avg fps on SwiftShader (fragment-bound); not measured on a real GPU.
- Hitch count (frame 50 ms over neighbours) unchanged: GPU-side geometry/texture uploads (chunk merges); not fixed.
- Pull-in smoothness/jitter not measured, not looked at in screenshots. LA path (--la) not run. Full npm test,
  build:web and old-save load not run. Env-texture fix cost from three.js source, not isolated by measurement.
- When world-integrity's model-bounds colliders land: change exploreWallBoxes (js/explore.js) only.
- Light switching itself belongs to world-integrity; stand-ins need no change there.

## Commands
npm run build:site && npm run perf:paths -- [--site other/_site] [--cpu-profile]
npm run camera:check -- [--site other/_site] [--la]
