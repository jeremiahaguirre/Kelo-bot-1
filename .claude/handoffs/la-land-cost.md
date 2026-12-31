# fix/la-land-cost: what LA costs to draw (BUG-790, LA land #1), NOT live
Base fix/la-surfaces5 6f322c36. Joined by: station, penthouse, studio lot, dealership, helicopter, people.

## For the branches that join this one
**Must stay, or its gain or a shadow is lost**
- `laDrawOrder(W)` (js/lamap.js) at the end of the world's building, after `laTownJoin`, before `laBuildSurf`.
- `laSpreadFrame()` in `renderWorld` (js/realism.js). `laSpread` no longer puts its sorting into `W.ticks` but into `W.spreads`; tests and tools that ran it through the ticks call `W.spreads.forEach(f => f())`. Sorted earlier in the frame, palms' long shadows are missing for one picture after a quick turn.
- `laGroundTiles`: the mesh `la-ground` stays whole for rays and feet and is not drawn; `la-ground-tile` (16) is. Whoever hides or recolours the ground does it to the tiles too (they share its material and its points).
- New program keys: la-terrain6, la-scrub4. `LA_SCRUB_SQUARE` is gone.

**The order of drawing** (opaque things): small things 0, by material as ever | arcade's floor under its carpet 1e3 | everything wider than 40 units (radius) 1e4 + radius, the biggest last | brush 5e4 | ground 1e5 | sky 1e6.
- A new thing that is in the scene when the world is built gets its place by itself. Nothing to do.
- A thing that comes later (a model loaded after the building) and is wide (over 40) and mostly BEHIND others: `laDrawLate(mesh, LA_ORDER.FROM + radius)`, once.
- A thing with a renderOrder of its own (not 0) is left alone: set one before the end of the building to stay out of it. Instanced, batched, skinned and clear meshes and lists of materials are left alone.
- A floor wholly under another floor: `laDrawLate(floor, LA_ORDER.UNDER)`, as in the arcade (its floor alone cost 100 of 600 ms).
- A late thing is drawn with depthFunc Less, set just before and put back just after: it loses where something lies exactly level with it. While its material is clear (it fades before the lens) its renderOrder reads 0, as before.
**With laDepthFirst (fix/la-station4)**: by the code they go together, NOT run together. Its depth (`la-st-first`, -50) is drawn first and pushed back a little (polygonOffset), so the room's own mesh passes Less against it also when it comes late. If the push back is ever taken out, the room would vanish: then give the room's mesh a renderOrder of its own. With the depth laid first the station itself gains nothing from its place in the order; what lies behind it does. First thing to look at after joining: hall and platform, seen and timed.
js/laland.js: d5d4999f's part of laSpread is in here already (475c7a0e); take this side.

## What cost, and the cures
1. Painted over: streets, joined town walls, bare floors were worked out whole and then covered. laDrawOrder. Low: arcade 787 -> 459 ms, high up 727 -> 604, cafe street 512 -> 414, forecourt 454 -> 417.
2. Ground shader (js/lalook.js): home's forests, noise without grass, relief past its fading, 14 looks at the height map toward the sun where they count for nothing (High, forecourt: +9 % -> 0 against live, together with fewer shadow plants).
3. Brush and dry earth matt: sky looked up once (2 to 4 % on Balanced).
4. All brush kinds through laSpread, drawn after the houses; nothing behind the lens (from fix/la-station4); ground in tiles.
Tried, no gain: things from 12 to 40 units late as well. Lamps out of reach were left out already (js/lighting.js).

## Measured (really drawn, 960 x 540, software GL; ours 699647c99; live = dd79b23dd; least of 12 pictures a side, both orders; minus = quicker than live)
| least (median), % | Low | Balanced | High |
|---|---|---|---|
| forecourt | -5 (-5) | +2 (+0) | +0 (-0) |
| cafe street | -15 (-15) | -5 (-10) | -14 (-13) |
| office plaza | -10 (-10) | -9 (-8) | -14 (-11) |
| beach | -1 (-1) | -13 (-7) | -1 (-2) |
| pier | -12 (-12) | -23 (-25) | -9 (-10) |
| hills | -17 (-16) | -12 (-3) | -3 (-9) |
| shopping street | -22 (-22) | -19 (-9) | -15 (-12) |
| studio gate | -14 (-14) | -11 (-13) | -7 (-9) |
| arcade, inside | -26 (-26) | -33 (-24) | -30 (-31) |
| high up over the roofs | -8 (-8) | -4 (-10) | -7 (-8) |
| shopping street, 19:30 | -22 (-24) | -9 (+3) | -19 (-19) |
| forecourt, 19:30 | +1 (+1) | +6 (+6) | +5 (+4) |
| shopping street, rain | -26 (-25) | -19 (-21) | -19 (-18) |
| forecourt, rain | -6 (-3) | +1 (+1) | +0 (+0) |
Behind a car, 11:00 (standing lens): boulevard 0 / -4 / -7, street among the towers -6 / -9 / -8.
One number is off by some 5 %. The page opened second is about 5 % slower by itself: always both orders. Not measured on a real graphics card.
Before (step 1 alone, ours second): Low arcade +28, forecourt +15, high up +7; Balanced forecourt +15, high up +17; High forecourt +29, arcade +17, studio +14.

## The look
Page standing still, every dot compared with and without (518,400): the sun march 0 (four places); the order some to 350, at joints of two level surfaces that flickered before, looked at enlarged. Ground shader, brush and matt light: pictures of two builds, only moving things differ; not dot by dot. Quick turns, 13 of 10 to 180 degrees, 11:00 Low and 17:00 High: no plant and no shadow missing.

## Tools
scripts/perf-drawn.cjs: `REPL=<folder>` keeps both pages open, `"at"` adds places. .claude/handoffs/la-land-cost/: ab.py (both orders in one table), hook.js + cuts.py (leave out draws by name), top.js (time of each draw; Low only), cmp.js (dot by dot), turn.js (quick turns).

## Gates: READY (game code 699647c99)
Affected tests against 6f322c36: 108 of 108 files. build:site, build:web, smoke (174 models, 0 errors). Live's six saves (plain, in LA, without LA, farm whole, farm half, quarry): 0 page errors, nothing lost.
Entry into LA (la-entry-probe, High, --nodraw, two each in turn), from home to standing in LA: 33.5 and 34.4 s, live 36.9 and 37.2.
**Open:** forecourt in the evening +6 % on Balanced, +5 on High (the brush, some 110 ms of 670). Follow was timed as a standing lens where it hangs behind a car, not on a real drive. Rain and Medium/Low not looked at by eye beyond the pictures named above. No real graphics card.

## Home, only measured (nothing changed there)
Town on Low, live's build, the big things (over 20 units) late or not, in turn in one page, 60 pictures a place (home.cjs): -10 %, -13 %, from above -4 %. The look was NOT compared there; what fades, chunks and twins (js/chunks.js, js/twins.js leave out what has a renderOrder) would have to be looked at first.
