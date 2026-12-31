# fix/home-draw: home's order of drawing (BUG-795, Home drawing #1), NOT ready, NOT live
Base trial/update4c 78c3144b2. No pull request. No bundle but this branch's has it.

## What is built
js/homedraw.js (after shaderkeys.js in index.html): one sort function on three.js's own list of solid things (setOpaqueSort), asked anew for every picture. Small things 0 by material as ever | radius over 20 units 1e4 + radius | the road mesh (its renderOrder -1) 9e4 | sky 1e6 as before. Late things are drawn with depthFunc Less, by a wrapper round renderBufferDirect. No object gets a renderOrder, so chunks, picture batch and twins still join what they joined; what fades is not on the solid list while it does. A thing with an order of its own keeps it (cabin -20/-30, drain -2). In LA it is off (lens beyond x 6000). `window.KELO_DRAW_ORDER_OFF = true` turns it off.
The ground: HOME_DRAW.GROUND is not used yet, the ground pieces go by their radius, so the ROAD now comes AFTER them (it used to be first, to hide the ground under it). Wrong way round, to be put right.

## Measured (960 x 540, software GL, median, ms)
**Order on against off, one page, Low, 16 pictures a side, one run:** town 787 -> 603 (-23 %); farm (open meadow, 61 draws) 154 -> 193 (**+25 %, worse**).
Not proven, first thing to try: the ground pieces (outerLands about 100, northPatch, farLands) went near to far within one material; by radius they no longer do, so far ground is painted and then covered. Ground pieces in one place at GROUND, near to far by z, after the road.

**Base, ours 78c3144b2 against live dd79b23dd, before any change, 10 pictures a side; first order / swapped, median %:**
| | Low | Balanced | High |
|---|---|---|---|
| town | +1.1 / -0.8 | -3.0 / +0.5 | +1.8 / +0.3 |
| from above | +0.5 / +2.1 | -2.9 / +2.2 | -3.0 / -2.1 |
| Workshop yard | +1.0 / +2.4 | +2.4 / -0.7 | +1.4 / -0.5 |
| Workshop floor 1 | -1.4 / +1.9 | +1.8 / +4.4 | +0.5 / +1.8 |
| North floor 1 | +2.4 / +0.7 | +1.3 / +1.2 | +0.7 / +0.7 |
**farm, quarry, beach, woods, airfield: NOT measured.** The tool called a function that does not exist (shopVisitEnd) when it left the Workshop and all six runs ended there. Put right (shopVisitExit); of the five only the farm has been opened since.
The "least" column of those runs jumps by up to 19 % either way: not used. The new order has not been timed against live.

## The look (on against off, page standing still, Low, summer 11:00, 518,400 dots)
Workshop floor 1: 45 dots differ, 20 by more than 8. Town: 284, 69 (949 differ by themselves there and are left out). Farm: 134, 22. Cut-outs of these three looked at enlarged: single dots at edges, on a white dish in the town, and thin upright strips at joints of level walls (Workshop, a dark box in the town). No line, mark or decal seen to vanish. Whether those strips flickered before was not checked.
NOT looked at: evening, snow, rain, the other floors, roof off, a built farm, high up, Balanced, High.

## Tools (.claude/handoffs/home-draw/), need NODE_PATH=$(npm root -g)
- home-times.cjs: two builds, A B B A; SWAP=1 the other order; REPL and "cuts" for on/off in one page (`-` for siteA). About 80 s a place on Low.
- same.cjs: on against off dot by dot, with cut-outs; COND for hour, season, rain; LATE=1 names what is late.
- home-page.cjs: places and settling. The picture alone is left undrawn for 15 s, or the joined things are not made yet (up to 20 % more draws). The farm place is bare land in a new game.

## Next
1. Ground near to far and after the road; farm on/off again. 2. Base and new order against live at the five missing places. 3. same.cjs at 12 places and conditions. 4. All against live, three levels, both orders. 5. Gates: only tests/home-draw-order.test.js (4 of 4) and build:site have run; affected tests, build:web, smoke, six saves and a grown game have not.
GEMINI.md is not updated by this branch.
