Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Driving #21 -> #22 (2026-12-22)
Commit as jeremiahaguirre, no AI lines, no force-push, never main/tags/PR changes. Coordinator: "@parent".
## Done, reported, in the coordinator's trial (leave alone)
- fix/grader-turn fee498cc, fix/no-snap2 3fd5e677 (SQUASH), fix/std-blender-vehicles2 1ca9e8b0.
## fix/driving-next code e58ee812 (contains std-blender-vehicles2 1ca9e8b0; merge that first). Gates: npm test 2313 pass, 0 fail, 0 skipped; syntax, names, builds, smoke 145 models / 0 errors; old save from main loads.
- BUG-91: a cushion deeper than his thigh had his knees and shins in it, 8-15 cm in nearly every cab. js/kelo-cab.js keloCabSeatSlide: the seat slides less than he does, he sits up to 4 cm nearer its edge. Live: shins 0 (grain truck 1.3 cm before the soft seats came); thigh with main's soft seats 0.3-0.7 cm (forklift, grader, mixer). Test: every cab, both sizes of him. Rollers: narrower pedestal, feet either side; paver: knee recess under the console.
- BUG-94, two causes, both on main: (1) js/scene.js pathPassRoute sent him back to the pass's north mouth on every new plan from inside the cut: endless circles at (62, -98); now pathPassTrim. (2) At the Workshop's corner (63.4, 0.7) it gave up turning with an empty road ahead; now drvPullOn drives on 3.5 u and turns. Live: quarry road to the east road 22 s (never ended before), corner drive arrives.
- From fix/std-blender-vehicles, never merged before: grader (Cat 140), mixer (Mack Granite), canoe, kayak; the rowboat rowed facing the stern (Jeremiah's order of 2026-12-15) with the oars shipped when parked. He sits right in all of them live and the three boats row out, 0 page errors; the grader and mixer were not driven live.
## Next, in order
1. BUG-99, then BUG-100 (.claude/tasks.md; tests/forklift-sheet-bed.test.js takes 313 s): not started.
2. std-no-snap leftovers, not started: the rowboat's stern lies 1.3 u inside the dock (DOCK_SLOTS js/vehicles.js:48, old saves need a move; the canoe is longer, measure it too); js/shopmaker.js:1300 sitOnMadeSeat moves him up to 0.6 u at once.
3. Grader: his right shin is 14.8 cm in the steering pedestal (body_interior); set foot marks as in tools/blender/vehicles/roller.py.
## Open findings
- Dump truck, grain truck, combine, mixer: his belly is 2-3 cm into the steering wheel's rim.
- In the trucks his small body's feet do not reach the pedals (up to 15 cm short), also before.
- fix-no-snap2-probe.cjs MODE=boat on this branch: "boat out" returned false at once in 2 of 2 runs (0 frames); the same trip through fix-driving-next-drive.cjs works. Cause not found (another routine holding the drive is a guess).
- BUG-94's session was followed for the drives only, not with the road and shed building in between.
- Blender needs python3-numpy (apt); it aborts on exit after a good export.
## Commands (worktrees need node_modules linked; two browsers at most)
- Gates, side by side: OUT=<dir> bash .claude/handoffs/full-gates.sh <worktree>
- Seats: ROOT=<_site> OUT=<dir> [SHOTS=1] ONLY="Forklift,A motor grader" node .claude/handoffs/fix-driving-next-seats.cjs
- One drive: ROOT=<_site> DRIVES="69,-20,1.57>30,-8" [NAME="A kayak"] node .claude/handoffs/fix-driving-next-drive.cjs
- Busy drives: ROOT=<_site> PLAY=scripts/perf-busy-session.js DRIVES=1 ROUNDS=2 node .claude/handoffs/fix-driving-next-busy.cjs
