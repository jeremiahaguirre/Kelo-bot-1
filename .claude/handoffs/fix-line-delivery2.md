Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution.
Branch fix/line-delivery2 (Board line new game #2), from fix/line-delivery 09a3017; compared with live main 8c6d6d21, main not merged in.

## Jeremiah, 2026-12-24
"Should a new game start with the laser cutter and circuit board mill already there?": "No but they won't cost him anything". So nothing stands there from the start, he brings in all six, all free.

## Done
- js/electronicscrate.js: lineAsk (an ordinary Post Office request, needs the forklift as before; after a no again a game day later), lineSent (its Send button, or a gift of that exact name while it is the next one, wrapped in postMail), then the 4 h of post, crate and way in as they were. No price, dealer or purchase left in the texts. The sender is the name typed in the game, without one "My human".
- linePaidBack: what was paid on live since 2026-12-24 comes back once, a ledger line for each machine; one on its way goes on.
- js/agent.js addItemRequest opts.line; js/agendalinks.js: such a request makes no "get it" task (it never becomes a thing he owns).

## Checked
- tests/line-*.test.js 54 of 54; test:affected --base 09a3017: 344 files passed. No full npm test.
- $0, needs on, his own choices off, everything he needs in hand, each sent a minute after he asks, the 4 h of post waited out: oven, placer, DEK in one run; AOI, mill, laser in a second that began with those three placed. Each 0.000 off its place, wallet $0. The board alone, real running times: finished in 1.87 clock h.
- First ask to finished board: 24,063 + 23,103 + 6,732 s = 15.0 clock h = 30 game h (1.25 game days), ADDED UP from three runs, never played in one piece: BUG-499 stopped both long runs.
- paid.cjs, a save from live with the oven just bought: $19,500 back once, not again after a reload, oven still on its way; the real Send button sends the placer; 0 page errors.
- Reloads (before the change to free, that code is not touched by it): skates, tug, forklift with the cutter on its forks, all to the end. Forklift traced from the first frame: he drives it in, no jump over 0.6 u.
- Old save of live with the board half done: line as it was, nothing delivered, 0 errors, board finished.
- Frame time, High, JS only, live/new/live, two rounds: floor 1 new -3.3 % and +0.6 to 0.9 % (live against itself 0.1 and 0.2 %); floor 2 new -1.9 % and between the two lives (live against itself 0.8 and 2.1 %, so round 2 there misses the 1 % asked for). Few frames matched on floor 1 (116 and 187). No slowdown seen.

## Open
- BUG-499, BUG-500 (.claude/tasks.md): both hold up a new game, neither is in the board line's code. Causes not found.
- From the very start of a new game: he asks for the forklift only after 3 Workshop jobs, and for no machine without it. With free will on he had done 0 jobs after 9.5 clock h (BUG-500), so the hours from the start are NOT known.
- Dropped by the coordinator: income (5), mill and laser from the start (6). What was found: alone he earned $0 in 5 clock h; the DEK came in past both in a dry run, the AOI did not (its start stood too near the elevator's call button).

## Commands (npm run build:site first; in .claude/handoffs/fix-line-delivery2)
- node play0.cjs <_site> "$(cat newgame0.js)" 90000 (all six and the board; const skip = n starts later; HOUR=22.4; play0-slow.cjs: normal frames)
- node paid.cjs <live _site> <_site>; node frame.cjs live,new,live high (alone); node income.cjs <_site> 10 7 give (a new game, free will on, all he asks for sent)
