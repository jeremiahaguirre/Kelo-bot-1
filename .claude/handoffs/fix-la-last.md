Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution.
Branch fix/la-last (LA last #1, 2026-12-24), from fix/la-boards 591e45e. NOT live, for update 3.

## Done (High; each cause found by playing it, not guessed)
- BUG-484 Pacific Surf: he put the bodyboard back lying flat inside the plinth, hung its sold tag at his own feet and squatted through the floor. It goes back standing on its own slot (js/lahollywood.js laStockReturn). Picture: fix-la-last/bodyboard-before-after.jpg.
- BUG-485 beach cruiser: he turned to the saddle to set it, so the bike rode crosswise in his frame, swung a quarter round under him and stood across his way at the end; he got off along its frame. Now he turns along it after the saddle (js/lacoast.js laRentBike). The parked bike stood 0.2 u deep in the ground: on it now.
- BUG-486 Bright Byte: console and watch were taken from the table's end, 0.5 m in, his chest on the edge. Now over its long side, 0.3 m in.
- BUG-487 Beach Gear: ball and cooler came off the lowest shelf up through the one over it, and he turned round close to the shelf with them. laGarmentSlotFor takes the shelf at the height he looks at; laStepBack: back from the shelf facing it (all shops with stock). Umbrella: from the front of the tub, put back leaning, not squatting.
- Found and cured too: Star Lane's magnet (5.4 cm, 1.2 s, before as well: low shelf); LA's finish step made every small red thing brick, the big wheel's red cabins for one (js/lamap.js, walls only now).

## Measured (High)
- Before -> after, seeds 7, 23, 61: cruiser 0.8 s, 6.9 cm (2 seeds played before) -> 0 of 3; Bright Byte 1.0 and 1.2 s in 2 of 3 -> 0 of 3; Pacific Surf's shop and Beach Gear were 0 of 3 before by chance of what he buys: bodyboard bought, 2 of 2 -> 0 of 3; ball and cooler 2 of 2 (18 to 19 cm) -> 0 (one seed).
- 32 articles in six shops bought once each (parts buy-*; not Sunset Threads' tops, which he tries on): 0 touches, all bought.
- All 31 activities and the three other desks to their end: 0 touches, 0 steps not done, 0 page errors.
- The office shift at full length (the longest job, 120 game minutes, 3673 s): ends, paid 140, he walks out. While he sits one frame in 60 was measured.
- Night, 21 h: shop fronts, streets, station hall, wheel, dealer looked at as stills, a walk over the station bridge and a ride on the wheel played: nothing black, nothing glaring. The hall is as on main.
- Frame time at night against live main c7fcce53, in turns, software GL: four views together -1.3 %; beach +11.6 % once, with the sides swapped +2.3 % (least -5 %). No difference seen, none under about 5 % ruled out.
- Tests: 48 of 48 affected files (base 591e45e), new tests/la-last.test.js; smoke 168 models, 0 page errors.

## Open, not checked
- Getting on and off the cruiser he still goes through its saddle, 1.4 to 2.0 s a ride (before 3.1): there is no step over it. The checker counts it as boarding, not as a touch. Needs a clip of its own; lifting him over it only bent his knees.
- The street walk at night was stills along the streets, not one walk through all of them. Not looked at up close at night: stage 2, the office tower's front (the fixed cameras stand in walls there).
- Not run: full npm test, build:web, an old save, Low and Balanced. The brick cure was made after the three-seed runs, before the run of all activities.

## Commands (npm run build:site first)
- sh .claude/handoffs/fix-solid-world7/hooked.sh; LEVEL=high LOG=1 MYPARTS=.claude/handoffs/fix-la-last/parts.cjs HOOK=.claude/handoffs/fix-la-last/hits.js node scripts/sc-hook.cjs buy-surf,buy-beach1 out.json (r.tr: every frame of a touch; do not commit sc-hook.cjs)
- The shift: HOOK=.claude/handoffs/fix-la-last/office-hook.js GAME=4200 ... office-full
- Pictures of a part at night: HOUR=21 node .claude/handoffs/fix-la-last/night.cjs _site lado-coast-wheel out 't>62' '-7,4,-7,2,2,2' 5 8 (bump relief looks too coarse there: judge that with scripts/la-look.cjs)
- node .claude/handoffs/fix-la-last/night-frames.cjs <siteA> <siteB> high 7
