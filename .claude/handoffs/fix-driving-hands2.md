Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Driving #26 (2026-12-22), branch fix/driving-hands2. Full gates NOT run (the coordinator runs them on the head)
Holds fix/driving-hands, fix/smooth-moves, origin/main as of merge 215b1049. Commit as jeremiahaguirre, no AI lines, no force-push, never main/tags/PR.
## First task: BUG-233, vehicles through vehicles (read in the code, not run, unless it says live)
- A planned manoeuvre (js/manoeuvre.js manPose) is looked at against other vehicles only when it is planned. js/motion.js returns its poses BEFORE drvStep is asked, so nothing (drvMoversAhead neither) checks it while it is driven: anything that moves or is put there later is driven through.
- Moves that set a vehicle's place themselves, each to be looked at: js/lowloader.js lowloaderMove, llAnim, llCarryRun (745, 838); js/maintenance.js maintLiftFrame and the chain (844, 889: the towed one follows the truck); js/assembly.js 381, 1595; js/blasting.js 455-470; js/trips.js 587, 1014, 1046; js/forklift.js 743, 792; js/farm.js 160, 175; js/grading.js 413; js/roadworks.js rwPass; js/earthworks.js 254; js/vehicles.js 458-487 and js/machinepark.js (places on loading).
- Live, unexplained: on the low-loader haul the probe's HIT counts 3570 to 7028 frames (runs ll2, ll4) with the low-loader's box over the excavator's at (92.7, -103.6), as it loads. It may only be the box over the gooseneck and ramps.
- A last check for all could sit in one frame hook after updateVehicles (js/vehicles.js 531): each vehicle's box from drvSize against the others with drvInBox, leaving out load on deck, tow and hitch. The HIT hook in lowloader-hands.tpl does that for the ridden one: start from it.
## Proven live
- BUG-128, 183: 12 of 12 pours on b1158514 (before the newest main): 0 give-ups, 0 jumps, 0.00 u in the town. On 215b1049 1 of 3: main's new gas cart stood in the lane at (19.6, -14). Moved to (22.6, -14), the other side of the same fence (js/pushtools.js; (9.4, -25) fails its tests: shore, HEAVY_HOME): fast probe 60 of 60, he walks there and takes it, 0 jumps. NO live pour yet with the cart moved.
- BUG-213 (0 jumps, heading as asked), 138, 142 (9 machines, at most 15 cm), 143 (cab hands p99 0.7 to 1.5 cm, 4 runs; main 51.7), 144 (longest frame setting off 109 ms; main 1206), 184 (bulldozer down at most 4 u/s; before 12).
- BUG-212: in the same 12 pours no jump; that it no longer stops dead is proven by tests, not measured live.
- BUG-20: beam on the road seen in a picture, not yet with the scooter in it.
## Not seen live
- BUG-195: the hand from wheel to lever (js/cabs.js cabHandWay), tests only; no run with gloves on.
## The lane by the town
- x 14.1 (town's edge) to 20.8 (fence), z -8 to -25; the mixer is 4 u wide, 15.3 long, turns at 9.5. Way in from (34, 2.7) by (24.6, -0.6) to (17.1, -7.4).
- BUG-239: homes in it, none tested: barrow (17, -19.4), compactor (16.5, -16.1), roller (16.6, -8.2), striper (16.6, -22.4), sprayer (16.6, -25.2). The e-scooter left at (24, 4) shuts it too; it now goes right to its dock.
## Old saves made on main (oldsave-half.cjs)
- Half a pour and half a tow: 0 errors. The pour and the tow are dropped; the pickup stays broken and stands in its bay: a vehicle on a through road is put in its bay on loading (js/vehicles.js 458-487, the same on main).
## Commands (.claude/handoffs/fix-driving-hands-probes/; at most 3 browsers, load over 11 spoils them)
- Fast probe, one page: "const SHOWN=4,NN=14,LIM=45000,SD=61,UMIN=1;" + fast.js.inc + near-corner.inc, then ROOT=<_site> SECS=95 node .claude/handoffs/fix-driving-next2-live.cjs <page>. "NEAR passed n of n". Not a proof: that is live.
- Pours: ROOT=<_site> SECS=600 OUT=<dir> par.sh pour-from.page '[60,5,3.14,0,0]' '[84,2.6,-1.6,1,3]' '[118,-16,2.6,0,5]' (8 min). It puts the scooter in its dock first.
- live-out.page (one drive, every note), one-start.inc (one start with its trace), climb-pace, hands-out, wheel-hands, excavator-hall .page.
