# fix/home-draw: home's order of drawing (BUG-795, Home drawing #1 and #2), READY, NOT live
TESTED SHA e60edfcd (round 18, 3dff1833c, joined; after it only notes). No pull request.

## What is built
js/homedraw.js (after shaderkeys.js in index.html): one sort function on three.js's own list of solid things (setOpaqueSort), asked anew for every picture:
small things (0, by material as ever) | radius over 20 units (1e4) | the road mesh (9e4) | the ground, all of the one keloTerrain material, near to far (1e5) | what leaves no depth (5e5) | sky (1e6).
Late things are drawn with depthFunc Less. Things level with each other: three.js showed the one drawn last (LessEqual), so the wide ones go in the REVERSE order of their materials and the same one is still seen. Left over: a small thing made BEFORE a wide one it lies level with now wins; that is single dots at joints.
No object is changed or gets a renderOrder. In LA off (lens beyond x 6000). `window.KELO_DRAW_ORDER_OFF = true` turns it off.

## Measured against live dd79b23dd (960 x 540, SOFTWARE GL, no real graphics card; 12 pictures a side; median %, first order / swapped), home-draw/against-live.txt
| | Low | Balanced | High |
|---|---|---|---|
| town | -28.4 / -27.2 | -35.5 / -35.4 | -31.9 / -31.7 |
| from above | -20.3 / -20.8 | -27.9 / -27.6 | -25.6 / -25.5 |
| Workshop yard | -25.2 / -25.9 | -34.5 / -34.6 | -34.8 / -34.3 |
| Workshop floor 1 | -33.2 / -33.0 | -41.3 / -41.1 | -38.1 / -38.2 |
| North floor 1 | -43.8 / -44.1 | -49.7 / -49.7 | -45.0 / -44.7 |
| farm, open meadow | +1.5 / +0.3 | -0.5 / 0.0 | -1.4 / -1.2 |
| quarry | -10.5 / -11.5 | -13.9 / -13.1 | -12.5 / -12.0 |
| beach | -16.8 / -17.4 | -23.2 / -22.9 | -21.6 / -21.7 |
| woods | -33.2 / -33.2 | -38.1 / -38.2 | -27.9 / -27.8 |
| airfield | -5.3 / -5.9 | -11.0 / -10.5 | -12.3 / -12.6 |
Grown farm, Low: farmyard -13.4 / -14.2, quarry -9.5 / -10.2. Base without the order: home-draw/base-against-live.txt (nowhere over 3 % in both orders).

## The picture, on against off (same.cjs; Low unless said)
Day: 19 places (town, above, high, road with foot marks, plaza, shore, beach, quarry, woods, airfield, farm, yard, north yard, all Workshop, hangar, hall and North floors), roofs off for the buildings; evening, snow, rain at town, road, plaza, shore, beach; night at five; grown farm in day and snow; High: town, road, airfield in evening, snow and rain, and grown farmyard, above, shop, North floor 1.
At most 334 of 518,400 dots differ by more than 8 (from high up), mostly under 60; shore 0. Cut-outs of the worst places looked at enlarged, not of every one: single dots along edges, horizon lines and joints; the hangar's upright joint and the town dish are shaded a little differently. No line, mark or decal seen gone. The old order flickers as much at these places when the lens sways 4 cm.
"in the average" is the column that finds lost lines (a control without Less gave 46 and 134 dots); "NEW" does not find them.

## Gates on e60edfcd
Affected 42 files, syntax, build:site, build:web, smoke (176 models, 0 errors), live's six saves (plain, no LA, in LA, farm whole, farm half, quarry) and machines parked at home: nothing lost, 0 page errors; a grown game. NOT run: full npm test, a real graphics card, a phone, the Windows app.

## Tools (.claude/handoffs/home-draw/), need NODE_PATH=$(npm root -g)
home-times.cjs (two builds; SWAP=1; `-` and cuts for on/off), same.cjs (COND, AVG=1 cut-outs of the average), who.cjs (what lies under the dots that differ), home-page.cjs (places; GROWN=1 farm and quarry built, SETUP=js).
