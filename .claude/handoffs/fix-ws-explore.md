Follow GEMINI.md section 3 Blender rules and 4.5 owners.

# fix/ws-explore handoff (WS explore camera #3 -> #4)
Branch fix/ws-explore, head = this commit. origin/fix/workshop-work merged at a1f650f (0ecf776 = last pre-arm build). main not merged.
Files: js/explore.js (exploreArmStep/exploreArmSlide/exploreArmLensGap/exploreArm), js/basements.js (basementCameraUpdate ->
basementCameraOwn, trip camera arm + handback), tests/camera-spring-arm.test.js, probes in .claude/handoffs/fix-ws-explore-probes/.

## Done (#3, 0b36796..ed9b168)
- EXPLORE_ARM_SPEED 16->12. The lens is now a world point (arm.p) moving to its goal at <=12 u/s (slow frame counted as 1/30 s),
  stopping 0.5 (EXPLORE_ARM_KEEP) short of meshes and sliding along them; pushed off walls sideways; escape along its line
  only when within 0.35. No hard clamp/snap paths left. No-room / held (car elevator ride): keeps its offset from him.
- Meshes checked as shown at hit time (hidden/faded kept in list, exploreArmShownSolid). Arm kept on until settled after he
  leaves (no 21 u jump); fresh arm on exploreSyncFromCamera; trip camera hands back (exploreCam.driving=false) - fixed 15/21 u jumps.
- Near the Workshop the Follow building pull (adj.hard) and roof lift (adj.bld) move the lens <=12 u/s (were 7.5 u jumps, 2 u/frame swings).
- Tests 6/6 (new: never-jumps deck/wall-walk/along-wall/doorway; fails on 05fb178-era code for deck jump 1.23 u; doorway case
  passes on old code too - does not reproduce the live case). test:affected 26 files passed on the trip-handback commit (before the last two).
- Probe: jumpsHard/jumpsEased/fast(>15 u/s)/slowFrames/initJumps, clipTrace (12 frames before a clip), armSees (arm's own gap at a clip),
  faded classed per frame, Explore released at his machine ([Step...]), shots not during rides, W/H env for canvas size.

## Live (Follow, work region; frames/clip/blocked/maxJump), pre-arm & #2 from #2's table (old probe), v13 = ed9b168
| job | pre-arm | #2 44a6703 | v13 |
| woodshop | 10513/0/1102/0.04 | 7332/1/156/16.72 | 8486/10/189/0.35 (door 1426/1/319/0.35) |
| haasvs1 | 2652/0/713/7.95 | 1482/27/36/6.57 | 1418/2/175/0.35 |
v12 (one commit earlier) haasvs1 0 clips/199 blocked, 8.8 init jump (fixed in ed9b168). woodturning v5: 0 clips, blocked 140.
glassstudio/pcbline/migtig/Explore not run on the final build.

## Next
1. Remaining clips (NOT meeting goal 0): v13 woodshop 10+1, haas 2, all trip camera, no escape flagged (hardFrames 0) though
   armSees shows the arm's own cast finds the wall at 0.20-0.29. Find why the escape block in exploreArmStep (js/explore.js,
   "Something came round it") does not set arm.hard: check that the step's T/list match the probe frame (shared exploreArmList
   between exploreCam.arm and tripCam.arm), and that `left` > 0. Sloped machine faces (r3 mesh) also clip: axis rays only.
2. Run all jobs on the fix: runjobs.sh below (haasvs1 woodshop woodturning woodturning:explore glassstudio pcbline migtig).
3. Before baseline with the final probe: worktree at 0ecf776, symlink node_modules, build:site, run same jobs.
4. Explore: the view stays where the player let it go (outside); blocked there is his chest not in that view. Arm already acts on
   the Explore target near the Workshop. Ask coordinator whether Explore should follow him (design change) - not done.
5. Shots: SHOTS=dir W=1280 H=720 (was 480x270). 6. Full gates + old save (oldsave.cjs), then "ready for trial". Arm perf (~100 rays/frame) unmeasured.

## Commands
npm ci; npm run build:site; cp -r _site $S/site; cd .claude/handoffs/fix-ws-explore-probes
JOB=woodshop MODE=follow KELO_ROOT=$S/site MAX_MS=300000 node camprobe.cjs  (one browser at a time; ~6 min each)
node --test tests/camera-spring-arm.test.js ; npm run test:affected
## New scope from coordinator (arrived after this handoff, not started): Follow camera everywhere as over-the-shoulder 3rd person
(orbit then return, fade occluders instead of zooming, shorter indoor boom blended 0.5 s, no zoom pumping); and first, a freeze:
roof heights all cleared on 'kelo-real-model' (js/explore.js ~436) and re-rayed against the whole scene (~461) - invalidate only
the affected box, ray only its group, cap roof work ~2 ms/frame; cache indoorSegmentClear (js/basements.js:92). See coordinator msgs.
