# LA penthouse handoff (fix/la-penthouse, from fix/la-surfaces3 aca1c9bf)

Brief: `git show origin/main:.claude/plans/la-penthouse.md` (its last part: the height). Sizes: `.claude/plans/la-penthouse-sizes.md`. Drawing: `docs/design/la/la-penthouse-A401.jpg` on design/map-plan.

## State after LA penthouse #10 (2026-12-31, fix/la-penthouse4): points 1, 2, 3 of the brief done, READY 1; point 4 NOT begun; NOT live, NOT shown to Jeremiah
Sheet: `la-penthouse/sheet-4.jpg` (`sheet4.py`): bedroom, gallery, lift lobby, scullery, before and now, 13:00 and 20:00, High.
- **Rooms:** `master`, `gallery`, `hall` (lift lobby and corridor), `kitchen` (it is the scullery behind the run; the kitchen itself is the great room's). Furniture: `linen.py` (bed with sheets let fall by Blender's cloth, bench, rods, pictures, cabinet), `halls.py` (console, bronze, crockery, scullery). The great room was baked again (its two chairs and console on the lobby's side, the landing's glass, oak calmer, light lines warmer). Kelo sleeps in the new bed, washes up, reads, looks at pictures: seen.
- **The models come when somebody is near** (js/lapenthouserooms.js `laPhWatch`, `laPhComeNear`, `laPhInside`): with LA only far.glb; within 210 u, or the lens over 14 u high within 900 u, the rest is fetched, built in small steps, shaders and pictures made ready, then shown at once. The lift waits (`laPhStands`, visit and viewing). Measured on High, software GL, one run each: heap in LA 662 -> 521 MB, entering 4.3 -> 3.7 s, worst frame on the plaza meanwhile 278 -> 241 ms, 12.7 s until all stood. One step of 208 ms is left (not looked into).
- **15 s saved:** labaked.js kept a scan's copies in `userData`, which three writes out as text at each copy. Now `lbCopies`. The station gains from it too; its calls are unchanged.
- **Not drawn when it cannot be seen:** `hides` in LA_PH_ROOMS.
- **Frame times** against dba489e6 (software GL, compare only, both orders, Low, Medium, High): bedroom -5 to -10 %, gallery -9 to -11 %, lobby -13 to -25 %; great room, street, plaza within 2 %. Measured before the last change of the lamps' brightness (three numbers, no new work).
- **Run on the last code:** affected tests against dba489e6 (38 files), both builds, smoke 174 models, 0 page errors, 0 local 4xx. **Before that change:** live's six saves (live is 0eccd60e) and his own: nothing lost, 0 errors. All files 15.9 MB of 20. The full npm test was NOT run.
- Also: the fire stair's landing stood out through its wall into the corridor as a bar in the air: cured in js/latowerrooms.js for every tower whose stair is that short (only the penthouse looked at). The lift's doors up there are bronze.

### Not perfect
- A dashed hairline in the lobby's wall where the great room's piece meets the hall's (x 18.36). The fire stair's door is the tower's own steel one.
- Rooms still in the old light (dressing, bar, family lounge, washroom) look flat and too white through the doors.
- far.glb has no roof seen from above: whoever jumps up there with the lens before the rooms stand sees the plain shape for some seconds. In normal play not seen; a jump of the lens was seen once in a test picture.

### When joining
- `la-penthouse/lapenthousevisit.js` (the room list, BUG-728, not in the game here) has its own `const LA_PH_ROOMS`: rename one, and let it await `laPhStands(laWorld)`. The helicopter's branch must await it too before he walks in from the pad.

### NEXT (for LA penthouse #11): point 4
1. `S=<folder> bash .claude/handoffs/la-penthouse/setup.sh`, also run way.py with RAW (it belongs to great and gallery now). Bakes: `bakeall.sh`.
2. The rest upstairs (dressing, master bath, lounge, media, guest suites), then downstairs (bar, family lounge, spa, study, wine room, washroom), rooms under the pad. One entry each in ROOMS and LA_PH_ROOMS and LA_PH_KIT.inner; use linen.py and halls.py.
3. Then the terraces: pool tiles and steps, west, real fire, plants, the way up to the pad.
### Traps, new
- Two faces looking the same way one behind the other in ONE closed body share a place in the light picture: black. Cut the inside off by the boxes, or make the body of several pieces.
- A face right behind others is taken away by `bury`; seen through a joint it is missing: `o['keep'] = 1`. Books not facing -x: `o['turned'] = 1`. Curtains: `drapes_in`.
- After every bake far.mjs, or the test fails. Blender crashed once at the end of a bake; the second run was good.


## State after LA penthouse #8 (2026-12-31, fix/la-penthouse2): the great room is done in the new way; NOT live; its look has Jeremiah's yes
Sheet: `la-penthouse/sheet-3.jpg` (`sheet3.py`). Method and everything learned: `.claude/plans/la-realism.md`, last part. #7's part below is history; its speed numbers do not count (see cost.cjs).
- **Done, seen on High by day and at 20:00:** the coordinator's nine points; cushions, vases and bowls made anew; baked twice with 64 samples (about 25 min). Low and Medium were timed, their final look was NOT looked at. Kelo in the room: by day only.
- **Joined:** fix/la-surfaces5 6f322c36 as ad7f075d.
- **After the join:** affected tests against 6f322c36: 235 files passed; build:site, build:web; smoke 174 models, 0 page errors, 0 local 4xx (smoke and build:web before the lift's one-line change); the room by day from inside and from the terrace looks as before it. The full npm test was NOT run.
- **Old saves:** live's six (main 127d542e2; `scripts/live-old-save*.cjs`): nothing lost, 0 page errors. A seventh, his own penthouse with him up in it (`la-penthouse/own-save.cjs <live> <new>`): still his, the new rooms stand, 0 errors; he starts at home, as on live itself.
- **The ride down** at 13:00 and 20:00: head hidden 0.6 s, no jump of the lens.
- **The lift:** the joined camera line keeps the lens in a cab until he is 4.3 u out; here he turns off at 4.2 u, so this lift has its own `camGone` 3.2 (js/latrip.js, js/ladowntown.js). Head hidden 0.5 s, no jump.
- **Washing up:** a plate in his hands (tests/hands-cards.test.js wants every such card on scripts/hands-cards.json).
- **Speed** against 6b7e3f17 after the join and the six points (software GL, compare only), in the room by day and at 20:00, each with the two sites swapped as well: Low 8 to 16 % less, Medium 17 to 24 %, High 8 to 26 %. The street (measured before the join): no difference to be proven. Two browsers differ by up to 7 % with the same build in both: always swap the two sites, or VARS inside one page.
- **Loading:** pictures when owned or within 190 u of the tower (`laPicturesOn`), models packed in the site; all under 20 MB (test). The models still load with LA for everybody. To change that the shell must be built later with him in town: near group, hinges, doors, solid index, shaders; not begun.

- **After the coordinator's look (six points, all seen on High by day and at 20:00):** whites whiter by day (`day` 1.5, tone), the chimney one large slab with nothing mirrored, flatter boards, an even line of light, cognac as drawn, calm seat fronts. Low and Medium looked at too. Kelo played at 20:00 (piano, hearth, table): head never hidden, no jump. The hour before evening (16:48) looked at: warm, nothing burnt out. The dark smudge of cloud in the window is BUG-767, not ours.

### Open, in this order
1. See NEXT above.
2. Still not perfect: the shaded oak a little cooler than the sunlit by day; each kind of furniture is one shape, so if one sofa is before the lens all fade.
3. #6's list below (doors' lens, whole visit, room list BUG-728).

### To run it again on a new machine
Tools as in la-realism.md; `RAW=<dir> SCANS=<models>` for shell, salon, upper, main, roof (about 1 min, side by side), then `SIZE=2560 FINE=1.0 SPP=64 bl.sh bake.py`, far.mjs, build:site. RAW and the arrays day.npy, night.npy are gone with this machine. `LOOK=<dir> VIEWS=close,sofa,lib@n SPP=20` first: 30 to 90 s a picture. One picture server at a time at 1920x1080; the first picture after a change of hour is thrown away.

Older: `la-penthouse/history.md`.
