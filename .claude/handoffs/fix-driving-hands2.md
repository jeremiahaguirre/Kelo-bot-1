Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Driving #26 (2026-12-22), branch fix/driving-hands2: @@STATE@@
Holds fix/driving-hands, fix/smooth-moves b71552d2, trial/thirtyeighth, main 25a23e7. Commit as jeremiahaguirre, no AI lines, no force-push, never main/tags/PR. Coordinator: "@parent".
## Done (live = real time in the browser)
- BUG-143: whole low-loader haul, hands in the excavator's cab: p99 0.9 and 0.7 cm in 2 runs (main, same drive: 51.7).
- BUG-144: longest frame as the haul sets off: main 1206 ms, branch 109. (A freeze of 1.4 to 2 s about 13 s after start is on both: the game stepping its graphics level down on this slow machine.)
- BUG-138: excavator to the garage hall, 0 jumps in 2 runs. BUG-142: nine machines, the bar held up and down, at most 15 cm.
- BUG-20: the light lay under the drawn road; now a beam laid on the road point by point, seen in a picture (the beam by itself).
- BUG-184: keloCabPace (js/kelo-cab.js): test at most 2.5 u/s for 20 cabs (before up to 7.9). Live bulldozer down: at most 4 u/s in a frame (before 12).
- BUG-128: (a) the corner searches were chance: finer moves and cells (RIG_AIM_TRIES), 99 of 101 planned turns found (before 27 of 32); (b) "no way back" switched the guard off: manBackRoom, and it never switches off now; (c) a planned move could go up to 0.55 u into the town in its first 3 u: manDeeper; (d) held or backing up there counted as stuck: drvState.pullOn = { town }.
- BUG-183 and the give-up at (146.8, -21.8): he waited to be ON each point of the plants' loop and circled it; drivePassing (js/vehicles.js). From (118, -16) to the chute 69 s (before 169).
- Pours: @@POURS@@
- Wheels with no grips (low-loader, wrecker): the rim slides through his hands past 0.9 rad (js/kelo-clips.js). He no longer leaves for a new place while walking to a vehicle (js/plants.js noticeNewPlaces).
- A crawler on its spot turns there to its heading (manSpinTo). NOT at the garage hall: the boom would swing into the hall's posts, so it still stands 90 degrees off there; it would have to turn 3 to 8 u out and back in.
## Open
- A long truck that plans a turn at the corner stops dead from about 16 u/s (manStart holds it at once). Needs a speed limit on the way to the corner.
- @@OLD@@
## Commands (.claude/handoffs/fix-driving-hands-probes/, run by par.sh or fix-driving-next2-live.cjs; at most 3 browsers)
- pour-from.page; live-out.page (one drive, every note); climb-pace.page; wheel-hands.page; oldsave-half.cjs <old> <new> <pour|tow>.
- Fast, tuning only: "const SHOWN=6,NN=16,LIM=62000,SD=1,UMIN=5;" + fast.js.inc + near-corner.inc; one-start.inc for one start with its trace.
