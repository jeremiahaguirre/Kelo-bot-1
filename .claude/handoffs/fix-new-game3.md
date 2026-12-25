Follow GEMINI.md section 3 and 4.5. fix/new-game3 (New game #3, 2026-12-24), on fix/new-game2 c1ed16b (which is on 526aac4f). No PR, no AI attribution. For update 4, but for 534 (3a8cf7dc5) and 538 (28c07ae9e, 282950ef7, 503a145a1), which the coordinator took into update 3.

## The six machines cost his wallet nothing
tests/line-free.test.js (papers and every step, $0 and $250,000); outside LA money goes out only at the hangar's second forklift and his side games. In the runs only his own sales came in.

## Cured (each its own commit and test; causes in .claude/tasks.md)
530 tool in a hole: he steps over it, never from afar. 531 way finder: its search in pieces. 534 stood still for a job set for later. 535 old dirt pile on the cylinder's place. 536 papers before a long build. 537, 539 the first board: queued when the sixth stands, his next step after the mail. 538 no animal into the pit, whoever asks; those thrown in as spares come back. 544 (called 540 here first) what stands at the pump goes home first.

## Clock hours from the start of the game (seed 7; continued from saves on newer code)
| | summer | winter |
|---|---|---|
| paste printer in place | 9.69 | 11.74 |
| AOI in place | 15.09 | 15.08 |
| PCB mill in place | 17.22 | 17.2 |
| laser cutter asked / in place | 17.25 / 19.37 | 17.3 / 19.57 |
| first board: AOI and solder machine passed | 27.25 (its device waits for the printed enclosure) | not yet: traces being milled at 22.3 |
| wallet | $98.99, five sales, no money out | $56.46, sales only |
The board was held up by 537 and 539: those cures came into summer at 21.5 and 23.5, into winter at 19 and 20.5. In a game that has them from the start: not played.
Seed 11, one game without a break from its start, on 0987c7b7: oven asked 1.15, in place 3.38, placer asked 3.45, in place 5.64, paste printer asked 5.72; stopped at 7.8, nothing stood still or went round, one sale of $14.

## Measured
- Way finder beside the airplane, the same ways in one page (round-three.cjs): through what is drawn 28 of 80 on 526aac4f, 0 now; whole search 5.4 -> 23 to 25 ms on average; longest piece of it 1.9 -> 1.2 to 1.4 on average, 13.2 -> 5.7 and 8.1 at worst. Callers that ask in one go (welding, garage, additive...) still wait for the whole search: stays so for now (coordinator).
- Town: path-same.cjs 660 routes, none different, none over 50 ms.
- Walks round builds (built1 to 3, shop1, shop1mix, planebay, planebayfull, hall) on 0987c7b7: 0 touches, as on 526aac4f. 11 jobs beside it: none lost; Taurus not done on either.
- Old save of main c9c603e24 with money, two tools out, a hole: 0 page errors, all there (4fce6bd2).

## Tools in .claude/handoffs/fix-new-game3 (income.cjs and ask.sh: see fix-new-game2.md)
line-times.py, loops.py (a run's log), hole-tool.cjs, round-three.cjs, oldsave.cjs, goat-back.cjs <_site> <save>.

## Open
1. Winter: the low-loader cannot get into its bay (-5, -84): stuck at (10.7, -85.5), later left askew at (30, -104.6); he climbed out inside its footprint and gave up 12 walks in a minute before he got free. Cause not looked for. Save: winter-22.5.json (AT=22.5).
2. The first whole device in summer (summer-27.0.json, AT=27, DAY=200), the first board in winter, seed 11 on (seed11-7.5.json, AT=7.5, DAY=200, seed 11).
3. "no-path at 20.5,4.1" wheeling the e-scooter off its dock, still some mornings; he gets out by himself.
4. Checks on the last code 4cff9cc: affected tests 3773 of 3773 (429 files, base 526aac4f), smoke 0 page errors, build:web, old save of main. NOT run: npm test whole, frame time of the whole game, the walks and jobs on anything after 0987c7b7 (since then: way finder in pieces, 537 to 539, 544), 544 in a played game, update 3's commits on 526aac4f by themselves.
