# Handoff: Bug fixes world+chat #1 (fix/audit-world), 2026-12-21
Batch 1 is on main (a2dc79d5). Batch 2 is ready for trial at 1b0475dd (origin/main of 23:50 UTC merged in).

## Done
BUG-16, 19, 21, 22, 23, 29, 32, 33, 35, 39 (batch 1); 38 part A, 47, 50, 51, 54, 62, 71, 75 (batch 2). BUG-36 is not real for players.
Tests: tests/audit-world, audit-chat, guard-names, squeeze-out (all fail on the old code where they cover a fix).
Gates at 1b0475dd: npm test 1831 pass, 0 fail, 8 skipped; syntax, build:site, build:web, smoke 0 page errors; old save from current main loads intact.

## Next: fix/audit-life, started from origin/fix/job-times (coordinator's order)
- BUG-48, 52, 53, 55, 56, 57, 58; BUG-49 is already fixed there (agent.js:1918), it only needs a test.
- Allowed files there: needs.js (not the sleep lengths), farm.js, farm2year.js, agenda.js, mining.js, dropLookBeacon in agent.js.
- BUG-48: check EVERY ignored waitForArrival and drive result, not only the three in needs.js; scale the wait to the distance, so he does not fail every time from the farms. Seen here: goToSleep (needs.js) lies down as 'his bed' even when the walk timed out.
- BUG-55: keep the find's id so old saves still match.

## When fix/new-chores merges
- Take mowTheLawn out of KNOWN in tests/guard-names.test.js. The chat hook is in js/conversation.js chatLifeAsk; the solar and snow asks there answer "can't yet" (chatNotYet) and need hooking up.

## Not proven / open
- The grading diary page live (BUG-74: the grader can't turn at the road's end). BUG-47 live. A whistle print waited out to its end.
- BUG-71: the set-down of a finished piece is a way in found by reading the code; what pinned him that one time is unknown. Any other solid that appears beside him is covered by pathSqueezeOut (js/scene.js) if a 0.6 u gap is left.

## Live probes (.claude/handoffs/fix-audit-world-probes/)
`node live.cjs <built _site copy> <scenario.cjs> <port>`; asks.cjs needs LIST=a or b; oldsave.cjs expects site-old and the named new build beside it.
- Two browsers at most on 4 cores. `renderWorld = () => {}` lifts ~2 fps to ~55 when nothing has to be seen.
- waitForFunction is (fn, arg, options): pass null before the timeout, or it is 30 s.
- At start he is busy a while (snow lesson in winter): set state.knowsSnow and a summer worldNow, then wait for keloIsFree().
- Old saves: check the save is in localStorage before closing the page, on a slow page it can take over 3 s.
