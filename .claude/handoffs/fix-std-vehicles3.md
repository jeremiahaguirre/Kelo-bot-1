Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-vehicles3 (2026-12-21, Driving #15 -> #16)
Branch fix/std-vehicles3; origin/main 9e1041a merged (bba9c5c). Commit as jeremiahaguirre, no AI lines, never main/tags. Coordinator: "@parent".
## Done (Driving #15), each with a unit test that fails on the old code unless noted
- Loaded leg 'stuck' at once from (11.3,-86.3): articRoute plans only <= 160 u; past that the plain route's first point was behind the rig, it swung wide at a crawl and walkWatch gave up in 4 s. Now: articLeadIn (js/lowloader.js) = forward Dubins route at the turning circle onto the route 60-150 u along it, followed point by point (driveVehicleRun, js/vehicles.js); drvFindPath gives an artic rig the lead-in instead of a turn spot (it has no reverse legs); a posed stop > ARTIC_NEAR (150 u) away gets its forward route into the pose once within 150 u (it arrived at the quarry via facing west for an east run-in). Planned with LL_ARTIC.sized (telescope out). With the telescope out the lead-in is always used (the screen's lane exit). tests/articroute.
- Climb-off snap (0.65-0.8 u, runs 5/6/8): the excavator's door spot on the deck was 0.6 u inside the rig's parked footprint; the next step pushed him out. Now he climbs off to llDeckSideSpot (beside the deck, door side, llSideOff). Run 9: no step > 0.12 u.
- Hauled machine lands on its own spot (K.atGround): it came off 6.2 u past and gave up driving back onto the ramps' foot.
- Empty rig driven home and parked after (llRigHome, lowloader-home/-parked notes); quarry setup keeps the rig (opts.keepRig) until the plant is set up.
- Run-in and unload stop checked open to the tractor's nose (LL_NOSE). Run-in planned along the load place's checked heading (K.heading); the machine pivots onto the rig line over the first ramp stretch (lowloaderMove yaw ease, no one-frame turn).
- Saves: reparkOldVehicles (js/vehicles.js) no longer jumps a loaded rig or the machine on its deck (rig came back at its bay, screen at a yard slot).
- llGo: a walk whose target something else changed (the quarry snow, js/seasons.js getStuckInSnow, isBusy apparently false then: not looked into) is taken up again up to 3 times. qmFold uses llGo and notes 'quarry-fold-walk'.
## Live (all 0 page errors)
- Excavator haul run 9 (fresh): loaded at (20.9,-99.1), tied 407 s, lead-in 424 s, at the quarry towOff 0.36, machine 0.57 u off (-226,-226), rig parked 0.2 u / 0.002 rad at 677 s. Kelo keloWin100 6.83 u/s, max step 0.12; excavator on ramps <= 2.19 u/s; rig <= 0.21 u/frame.
- Crusher setup (fresh, before keepRig): flip, telescope 6.55, tied 379 s, lead-in 410 s, towOff 0.39, crusher 0.47 u off its place, set, rig parked 0.3 u at 752.7 s. Kelo walk max 0.19 u; crusher <= 0.37 u/frame riding.
- Screen (from the saved loaded state, before qmFold/llGo change): out of the lane on the lead-in, towOff 0.36, unloaded, screen 0.5 u off its place; then the unfold walk failed (that is what ddfcd0b fixes, NOT re-proven). Largest steps there: plant/rig 0.67 u in a 99 ms frame (6.8 u/s), Kelo 0.13 u.
- Screen qs11 (from the save, on ddfcd0b): lead-in out of the lane, towOff 0.36, screen 0.5 u off its place, unfolded and set (res true), rig parked 0.2 u at 427 s. Largest frames: Kelo 0.19 u (79.5 ms, 2.37 u/s); screen 0.53 u (104 ms, riding); rig 0.68 u (102 ms) and 0.37 u in an 18.5 ms frame (19.8 u/s, on the way home: not looked into).
- Flaky, open: qs10 (same save) Kelo walked to the rig's cab side (62,-99.5) in the lane, then wandered to (125,-68); the drive gave up without the rig moving.
## Gates on 506d5e6
npm test 1776: 1768 pass, 0 fail, 8 skipped (235.9 s); syntax ok; build:site, build:web ok; smoke 104 models, 0 errors, 0 local 4xx; old save (main 9e1041a, port 8978) balance 1234 kept, 0 errors. Later commits (6aa10e6, ddfcd0b): affected tests only (93 files pass).
## Next
1. The qs10 walk to the rig in the lane (keloWalkUpTo / the rig's boardingSpot between the walls): KIND=screenplant LS=.claude/handoffs/fix-std-vehicles3-screen-loaded-ls.json node .claude/handoffs/fix-std-vehicles3-qsetup.cjs (TRAP=1 logs who sets his target after the haul). The rig's 19.8 u/s frame.
2. Full screen run fresh, then KIND=both (quarry setup end to end), per-frame tops.
3. Why isBusy is false during the probe's haul (snow turn-back fired): probe or game.
4. Full gates on the final commit.
## Commands
- Saves: fix-std-vehicles3-excavator-loaded-ls.json, -screen-loaded-ls.json (loaded and chained). Probes: haul-d (SAVE= writes the chained state), qsetup (LS=, SAVE=, TRAP=), rigdrive (AT=x,z,rotY VIA= DEST=), fromsave (SAVE=, EXPRF= async body), oldsave (ROOT1=<main _site>).
