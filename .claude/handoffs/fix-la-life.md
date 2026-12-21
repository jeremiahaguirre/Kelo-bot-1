Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/la-life (LA life #3 done, see GEMINI.md section 5 top line; LA life #2 below) — draft PR #158, not merged. main merged at 0c4d85c (origin/main incl. 28bf23d4).
Owner files: lalife.js, lamap.js, lacrowd.js, lacity.js walking, latrip.js, conversation.js Kuber block (+ jump chat line),
Places in explore.js; for item 1 also motion.js, kelo-body.js, kelo-ik.js, kelo-clips.js, kelo-model.js.
Earlier work (LA life #1: Kuber, Places viewer, gait, free walking): see git log af250b0..aa6d172 and GEMINI.md section 5.

## Done this session
- 04bbc9d item 3: laTripStart refuses unless keloIsFree() (latrip.js:596). tests/la-life.test.js 17/17 (the 4 busy cases fail on the old code).
- 1fae2cb, 6697d0a, 51b29bb item 1 (jump), unit tests tests/kelo-jump.test.js 14/14 (0/10 on old code):
  motion.js KELO_JUMP/keloJumpPlan/keloJumpAt/keloJumpTo/keloJumpLayer/keloJumpAsk/keloJumpCanNow: crouch 0.22 s, push 0.13 s,
  ballistic flight (g 9.81, apex 25-45 cm, hop <= 1.5 m), absorb 0.15 s, rise, settle; waits for a settle step; sets lift outright;
  home only from microPose 'normal'. kelo-clips.js keloJumpPose (knees/arms/lean), keloClipHolds includes the jump (walkers pause),
  no new clip mid-jump. kelo-ik.js: IK let go in the air. motion.js keloSmoothRoot skips the jump. latrip.js laWalk: points with
  `jump: true` are jumped to. conversation.js: 'jump'/'hop' asks -> keloJumpAsk (now).
- Live HOME (latest build 51b29bb, free will NOT paused, jump clock stepped 1/60 s a frame since headless draws ~1.5 fps):
  1 m hop: root within 1.9 cm of the arc, touchdown soles 0.1/0.5 cm, settled 0/0, root <= 5 cm per 1/60 s, 0 page errors.
  Straight up (earlier build): root within 0.8 cm, touchdown 1.3/0.4 cm, root 3.6 / feet 3.8 cm per 1/60 s.
- Item 2: from home at 12:00, Places -> LA overview / Sunset Threads / bank block: view 'la', sun DirectionalLight 3.16-3.17,
  hemisphere 0.14, exposure 0.61, palm and lamp shadows on the plaza, 0 page errors. Shot of the bank block looked day-lit.
  Open: the Sunset Threads shot showed a hillside with the sign, not the store (camera 11912,119,-190, 9 s after choosing).

## Next
1. Foot snap at take-off/touchdown (both maps): feet move up to 16-17 cm in one 1/60 s frame at take-off. Cause (from the numbers,
   not yet proven by a trace): in the push the root moves vx*push/2 ~10 cm over planted feet, then kelo-ik.js (airborne -> legW 0)
   drops the IK at once. Fix idea: in keloJumpPose angle both legs back by atan(s*U / leg) during push (s from keloJumpAt), easing to
   0 over the first ~0.12 s of flight; mirror it in absorb (feet stay at the touchdown spot). Then re-measure.
2. LA live: root 31 cm off the arc on the hop (11 cm straight up), touchdown soles 2.9/3.3 cm straight up. Trace like home did
   (wrap keloJumpLayer/keloSmoothRoot/keloApplyIK, see the live script); suspect basements.js updateIndoorTrip trip.pose / lalife
   activity pose setting keloGroup after the pose (not owned: ask the coordinator if a change is needed there).
3. Route hops: no route generator produces `jump` points yet. Verified: LA walk grid kinds are sidewalk/road/zebra/blocked, W.walkBlocks
   is empty, so no low obstacle exists on LA routes; home A* is scene.js (not owned). Coordinator to decide.
4. Item 4: full gates on a trial merge with origin/main (syntax loop, dup check, npm test, build:site, build:web, smoke, old save).
   Full npm test has NOT been run on this branch.

5. (Coordinator, from LA interiors #2) "Practising riding the bike" seen during LA trips after laTripTeleport: check whether
   laTripTeleport moves Kelo without travelling (grep -n laTripTeleport js/*.js); outside QA tooling it must be a real walk/ride, and
   no idle activity may start during a trip (04bbc9d only guards laTripStart).
6. (Coordinator) The Kuber car headlight: a real light like the LA car lights, not a cone. Not started.

## Commands
node --test tests/kelo-jump.test.js tests/la-life.test.js; npm run test:affected; npm run build:site
node .claude/handoffs/fix-la-life-live/jump.cjs $PWD/_site home|la   (writes out/ next to the script; LA takes ~15 min: train)
node .claude/handoffs/fix-la-life-live/placesday.cjs $PWD/_site 12

## LA life #3 (2026-12-16): all items 0a-5 done, see GEMINI.md section 5. Open: Kuber light shown only by numbers (the night
screenshot is covered by UI); the 1.5-1.7 fps off-arc runs were not traced; wallet not checked in the old-save run.
node .claude/handoffs/fix-la-life-live/lalive.cjs $PWD/_site run,jump,kuber   (LA via laTripTeleport, ~8 min); ... home,jump
