# fix/new-game2 (New game #2, 2026-12-24)
Follow GEMINI.md section 3 and 4.5. No PR, no AI attribution (a stop hook asks for it: no). 526aac4f is for update 3 (BUG-524, 525, 526, 529 and of 531 the rest after a failed step). The commits after it, each its own, are for update 4: 531 the way finder, 532, 533. The way finder: the walks and jobs are to be replayed with it before update 4.

## Cured
| Bug | What he did | Cause | Cure | Test |
|---|---|---|---|---|
| 524 | telescope by day, over and over | one pastime under four names | a pastime rests 30 clock min under its own name (js/loopguard.js pursuit...) | pastime-rest |
| 525 | asked for nothing more | unanswered questions and code wishes filled his six open requests | they do not count; a question open once, three at most (js/agent.js) | inventory-cap |
| 526, live too | stood at the welder for six hours | stale indoorTrip.pivot counted as getting on | js/solid.js solidTripWatch, js/basements.js: every indoor walk ends (90 s or more) | indoor-walk-ends |
| 529 | 330 way searches in 13 s; tool left in his hole | choreGo asked again every 0.1 s; digging he stood in the hole | waits 2 s; digStepOut (js/mining.js) | chore-way-again, dig-tool-out |
| 531 | 48 times to his airplane and back | rough circles left out hid the drawn fuselage; a failed step asked again after 8 s | routeInsideSteps; assemblyTry rests 4 to 30 min | walk-round-build |
| 532 | gas cylinder never home | his dirt pile on the goods' place | digGoodsNear; buried find-1 moved to (-32, -37) | dig-goods-place |
| 533 | next machine's papers lay 1.1 to 1.6 h | nothing sent him for them | agendaMailWaiting, pickUpMail | line-papers |

"0 jobs, 0 orders" was the test player: it never sent his lists. Repaired; then machine jobs and one order ($4.49) came.

## The new game, seed 7, clock hours from its start (continued from saves several times, on newer code each time)
| | summer | winter |
|---|---|---|
| oven in place | 3.28 | 4.07 |
| placer asked / in place | 3.37 / 6.80 | 4.15 / 6.56 |
| paste printer asked / in place | 6.87 / 9.69 | 6.63 / not yet at 11.5 (BUG-531, 533) |
| AOI asked | 9.77, not in at 12.5 | |
A machine takes 2.0 h to be delivered (4 of his hours), about 0.3 h to bring in. Sixth machine and first board: NOT reached yet; the wallet to be read then.

## Commands (npm run build:site in a second worktree, so that a run keeps its own build)
- income.cjs is in .claude/handoffs/fix-new-game (its head explains all). On from a save: AT=12.5 SAVE=.claude/handoffs/fix-new-game2/summer-12.5.json DAY=200 TRACE=1 WHO=1 KEEP=<folder> ASK=<folder> node .../income.cjs <_site> 25 7 give. Winter: AT=11.5, winter-11.5.json, no DAY. AT = the hours of the save: without it the clock starts anew and deliveries seem hours away.
- ask.sh <ASK folder> "<JavaScript>": asks the running page. save-look.py <save.json>: requests, line, jobs. run-look.sh: sums up runs (its file names are mine).
- Freeze and ask: HALT="no-path Fetching". A cure can be tried in the running page: name = function ... (ask.sh).
- About 1 clock hour in 6 to 8 real minutes with two side by side.

## Open
1. Both runs on to the sixth machine and first board: numbers, and whether the six cost his wallet nothing.
2. BUG-530 (update 4, own commit): a tool in a hole of an old save comes to him from afar at the fourth failed try (js/storehouse.js putAwayItems, lying.missed). He goes down for it, or it lies at the edge after loading.
3. Seen, not cured: "no-path at 20.5,4.1 to 20.6,6.8" wheeling the e-scooter off its dock, some mornings; he gets out by himself in seconds.
4. Not run: npm test, smoke, build:web, an old save of live, frame time before and after BUG-531's cure (16 to 19 ms for a search by the airplane with it).
