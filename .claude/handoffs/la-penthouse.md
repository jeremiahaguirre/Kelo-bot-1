# LA penthouse handoff (fix/la-penthouse, from fix/la-surfaces3 aca1c9bf)

Brief: `git show origin/main:.claude/plans/la-penthouse.md` (its last part: the height). Sizes: `.claude/plans/la-penthouse-sizes.md`. Drawing: `docs/design/la/la-penthouse-A401.jpg` on design/map-plan.

## State after LA penthouse #2 (2026-12-30)
- **Height, done:** the old roof edge was measured at 64.988 u. One whole storey (6.0625 u) went from Tower B's body (`LA_TOWER_B` in js/ladowntown.js); the new roof edge lies at 64.988 u. Test: tests/la-penthouse-model.test.js.
- **Which way:** decided by Jeremiah on which-way.jpg: "West" (told by the coordinator): exactly as drawn, pool west, fire pit south. `LA_PH_AT`, `laPhXZ` in js/lapenthouserooms.js; the turned way's code is out. The lift stands where it always stood; the lobby door too.
- **In the game:** js/lapenthouserooms.js loads three models (shell, terrace, salon: tools/blender/penthouse/*.py) with the other kits; if one of them fails the old glass room stands on the tower as before (seen working).
- **Outside:** terraces, pool with underwater lamps, spa, fire pit, loungers, tub chairs, armchairs, pots, LA's dry plants, three trees, sliding doors that open for him (W.phDoors).
- **Great room:** chimney with book-matched marble, piano, both seating groups, dining for 14, bookcases on both levels, spiral stair, kitchen with island, wine room. The old bedroom and bathroom still stand behind it on level 1 and are used; the old study is gone.
- **What he does there** (`laPhOutside`, `LA_PH_OUT`): swims in the pool if he can swim, a lounger by day, the fire from five on, nothing in the rain. New clip `lounge` (js/kelo-clips.js); `indoorTrip.pool` = the water's height (js/pastimes.js, js/animations.js).

## NEXT, first: Jeremiah on which-way.jpg: "the pool needs to have tiles and ladders or stairs, the fire should look real. Improve textures"
1. **Pool:** glass mosaic of about 2.5 cm with grout, a darker band at the waterline, uneven tones; moving water that bends them, light ripples on the floor by day. Today: 0.3 m ceramic tiles, steps at the north end with one handrail, four round lamps in the deck's wall. Missing: broad tiled steps well seen from the deck, a steel ladder at the deep end, steps in the spa; he goes in and out by them with a hand on the rail.
2. **Fire:** the flames are solid shapes that do not move (shell.py `flame`, salon.py hearth). Take the game's real fire (beach fire, forge): low gas flames in a row over dark lava stones, moving, blue at the foot, flickering warm light on the seats; the bowl and the salon's hearth too. Same at every level, no slower frame.
3. **Textures,** from 1 m and from 20 m, day, evening, night, High and Low: travertine and plaster are now one smooth cast surface (`evenplaster`, js/surfaces.js) in different colours, without pores or joints; concrete without board and tie marks; the oak is plank, the sheet says fumed oak in HERRINGBONE and it looks flat orange from afar; sedum is a flat green under the plants; cushions have no seams; glass has no edge.
4. **Tower A's wall** before the pool (8.4 m): no blown-out sun spot in its glass, real panes and rooms. The spot is there today (seen at 13:00 from the deck).
5. Then his sheet: pool close (steps, ladder, tiles) by day and evening, fire by evening and night, materials close up, before and now.

## NOT done
1. **Upper floor:** master wing, bath, dressing, lounge, guest suites: only the bare floor, the library's edge and its books are there. He does not walk the spiral stair yet (treads: shell of `stair` in salon.py, 22 risers of 0.1727, 300 degrees round (11.8, 12.4)).
2. **BUG-728:** no list of rooms to pick for viewing yet. No use yet for the piano, library, dining table, wine room, stools, tub chairs, spa.
3. The old bedroom and bath are game-code furniture, not Blender; level 1's family lounge, second bar, spa room and lift lobby are missing.
4. **Not measured:** frame times against the base at any level. **Not run:** old saves, `npm run smoke`, Low and High with him in it, his way to the lobby door from plaza, kerb and station, on foot and by Kuber, a save with him in or before the tower, buying it (viewing) in the new rooms, the Workshop-like floors view.
5. Seen, still different from the drawing: paintings and marble are drawn by the game; solar shades missing; the balcony niche in the tower's face missing; by day the ceiling looks dark when the lens is in the room without him; at night the ceiling lamp still catches the glass windbreak on the roof through the slab.

## Run on this layout (west)
- tests/la-penthouse-model.test.js 17 of 17 (sizes, height, lift, his ways at least 0.3 m clear of all furniture). Affected tests: 187 file(s) passed (base aca1c9bf).
- His visit played at 11:00: lift up, bed, coffee, sofa, lounger, lift down; the clock ended as he walked out through the lobby, 0 page errors. On the turned layout, same code: lengths of the pool, lounger, fire, 0 page errors; the swim and the fire were not played again after the switch.
- Sheet: `la-penthouse/shell-sheet.jpg` (drawing beside the game, cut open, day, evening, night).

## Tools
- Blender: `pip download numpy==1.26.4 --python-version 3.12 --only-binary=:all:`, unzip, `PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=<dir> LOOK=<dir> blender -b --python tools/blender/penthouse/<shell|terrace|salon>.py` (3 s, 5 s, 30 s with pictures).
- Pictures: `TMPDIR=<dir> la-penthouse/up.sh _site <port>` (about 55 s; the plain repo cannot be served, its page asks a CDN), then `views.py <port> W <outdir> <hours> <names> [cut]`; `cut` takes roof and glass away. After a night picture ask for the day's in a call of its own: the sky needs some seconds.
- His visit: `node scripts/play-check.cjs --out <dir> --game 480 --every 20 --do la-penthouse/visit.js`; pool, lounger, fire: `outside.js` with `--game 620 --hour 11`. Both need `await laKitsReady()` before `enter`, or he gets the old room.
