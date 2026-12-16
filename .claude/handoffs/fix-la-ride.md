Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/la-ride (new, from fix/la-life 5208d75d; main merged at cf69653d via the LA life #3 trial). Nothing coded yet.
Coordinator: do not push to fix/la-life until it says the merge is done. fix/la-life also has 760d1498 (live results only).

## Done (LA life #3, on fix/la-life; numbers in GEMINI.md section 5, top line)
- 034eee0 teleport/practice guard; 338e37af Kuber SpotLight; 2422faef+725053e5 chat run in LA; 1f32205d jump feet;
  e87eb4b2 Places storefront. Trial gates: npm test 1256/1264 (8 skipped, 0 fail), builds 0, smoke 0 errors, old save ok.

## Next
1. Cruiser saddle (coordinator, from LA interiors #3): riding the rental beach cruiser in LA, Kelo sits 0.19 m under the
   saddle top and 0.21 m behind its middle, legs in the walk stride. Wanted: on the saddle (seatY 0.77*U, 0.80 m), hands on
   the bars, feet on the pedals following the crank; hip-to-saddle gap <= 2 cm measured, a close side shot, a test.
   The cruiser ride (moodTitle 'Riding a beach cruiser', js/lacoast.js:1364) and laBikeSpinner are on fix/la-interiors,
   NOT on this branch: merge or base on origin/fix/la-interiors first (ask the coordinator which). His height/pose on the
   route come from laWalkLocal (js/lalife.js:45) -> laWalk (js/latrip.js:163, tripWalk). Likely approach: a ride pose via
   indoorTrip.pose = () => keloAction(<bike clip>) for the ride (see the clip table js/kelo-clips.js:660, 'scoot'/'drive'
   with ride: 1) and indoorTrip.pos.y at saddle height minus hip height (as laKuberRide does, js/lalife.js ~555), plus
   pedals via js/kelo-ik.js keloApplyPedals (:226) fed from the cruiser's crank angle. Don't touch shop interiors.
2. Kuber night shot with the UI hidden: node .claude/handoffs/fix-la-life-live/lalive.cjs $PWD/_site kuber; before the
   screenshot hide the UI (e.g. document.body children except the canvas: visibility hidden) and frame the car
   (laTrip.kuber world position). Last shot out/la-kuber-night.png was covered by the HUD.
3. Gates (kelo-test-gates) on a trial merge with origin/main, push fix/la-ride, report to the coordinator.

## Open findings
- Kuber light is proven by numbers only (on the car at 900, parked after, lights 31 constant).
- The old 31 cm (LA) / 21 cm (home) jump off-arc runs were at 1.5-1.7 fps; cause not traced (60/30 fps: 0.8 cm).
- Old-save wallet not checked (walletAdd added nothing; 0 on both builds).

## Commands
npm ci; npm run test:affected; node --test tests/la-life.test.js tests/kelo-jump.test.js; npm run build:site
node .claude/handoffs/fix-la-life-live/lalive.cjs $PWD/_site run,jump,kuber   (LA via laTripTeleport, ~8 min)
