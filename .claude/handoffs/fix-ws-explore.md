Follow GEMINI.md section 3 Blender rules and 4.5 owners.

# fix/ws-explore handoff (WS explore camera #2)
Branch fix/ws-explore. origin/fix/workshop-work merged at a1f650f (merge 0ecf776). main not merged (a1f650f's base).
Files: js/explore.js (spring arm), js/basements.js (trip camera uses it in the Workshop), tests/camera-spring-arm.test.js,
probes in .claude/handoffs/fix-ws-explore-probes/ (camprobe.cjs, oldsave.cjs).

## Done
- Probe fixed (camprobe.cjs): real clock, his own job from the staff door with the view on him first, every frame after the
  camera update: clip (opaque mesh <0.3 of lens), clipFade, blocked (opaque on chest->lens), blockFade, jumps (>0.25 u),
  split door/work, camera position logged every 5 s (it moves; #1's 0.00 is not reproduced). Workshop frames only.
- Spring arm (js/explore.js exploreArmStep / exploreArm / exploreArmMeshes / exploreArmLensClear): centre ray + 4 fan rays
  (0.3 off at the lens) + 4 look-ahead rays (2.0 off) against solid meshes near him (him, faded <0.5 opacity, skinned and
  >60 u meshes left out, list refreshed 2x/s); hits within 2.0 u of his chest are "what he is at" (ignored); hard
  clearance 0.35 taken at once; lens kept clear (6 rays of 0.35, stepped in 0.3 at a time); eased pull-in (rate 14, capped
  16 u/s), 0.6 s hold, ease out 2.5; pitch lifts up to 0.45 rad under 2.5 u; no clear spot -> eases back out.
- Used by Explore/Follow within 6 u of the Workshop (exploreArmHere) and by basementCameraUpdate for the Workshop trip
  (target now on his chest, eased lens kept in tripCam.want, held during a car-elevator ride, also in the 2.5 s release).
- tests/camera-spring-arm.test.js 5/5 (fails on old code: no exploreArmStep).
- Gates on 44a6703: syntax all, dup names none, npm test 1772 pass / 0 fail / 8 skipped (1780), build:site, build:web,
  smoke 104 models 0 page errors 0 local 4xx. Old save from main b173560 (60 s game, 18 keys) loads, 0 page errors.

## Live numbers (Follow, frames/clip/blocked/jumps>0.25/max jump), before = 3e263a7+merge build, after = 44a6703
| job | before work | after work | before door | after door |
| woodturning | 8605/0/1097/37/7.75 | 6340/0/120/191/16.66 | 1259/0/144/36/0.81 | 953/2/59/77/16.92 |
| woodshop | 10513/0/1102/0/0.04 | 7332/1/156/439/16.72 | 1255/0/359/7/5.51 | 1256/2/280/117/16.92 |
| glassstudio | 10186/0/671/8/3.34 | 7384/1/124/701/16.62 | 1054/0/104/45/1.41 | 872/0/36/121/16.91 |
| pcbline | 4246/0/882/35/2.67 | 2574/8/200/280/15.75 | 1164/0/128/31/0.89 | 928/0/42/111/16.75 |
| haasvs1 | 2652/0/713/72/7.95 | 1482/27/36/223/6.57 | 361/0/30/10/0.62 | 293/0/2/25/14.57 |
| migtig | 6110/0/3879/33/7.76 | 2825/0/178/65/12.9 | 924/0/31/32/0.78 | 848/0/26/60/1.03 |
| woodturning Explore | 8419/0/5847/0/0 | 7600/0/5288/2/17.03 | 567/0/233/0/0.17 | 482/0/213/4/17.03 |
(glass/pcb/haas jobs did not finish within the 300 s window. Explore: the view let go at his work; the arm barely acts
there since the Explore view stays outside the shop. haasvs1 after has 27 clip frames; the logged examples are noroom, the rest not checked.)

## Open (verified)
1. Jumps got worse: the 16 u/s eased pull is 0.27 u/frame at 60 fps (over the 0.25 threshold), and hard snaps of ~16-17 u
   happen when he steps off the car elevator (rail/deck 2 u from him). Lower EXPLORE_ARM_SPEED (js/explore.js) to ~12 and
   count hard vs eased jumps separately in camprobe (arm.hard) before tuning further.
2. Clips 0-27 frames per job remain; the logged examples are all "noroom" (easing back out through a wall near the car elevator / floor 3).
3. Screenshots: the game's canvas stays 480x270 at deviceScaleFactor 2 (pixel ratio capped by the game); the a11 shots
   were all taken during the elevator ride (shot timing in camprobe); the at-work close view was seen on an earlier build
   (a3: him at the table saw, clear). Retake at-work shots on the final build.
4. Not done: findPath/workshop helper changes (not needed so far).

## Commands
- S=<scratch>; npm run build:site; cp -r _site $S/site; cd .claude/handoffs/fix-ws-explore-probes
- JOB=woodturning MODE=follow KELO_ROOT=$S/site MAX_MS=300000 [WHYHARD=1] [SHOTS=dir] node camprobe.cjs
- OLD_ROOT=<main _site> KELO_ROOT=$S/site node oldsave.cjs ; node --test tests/camera-spring-arm.test.js
