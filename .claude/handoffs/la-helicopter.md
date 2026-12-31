# LA helicopter handoff (now fix/la-helicopter8)

## State after LA helicopter #10 (2026-12-31, fix/la-helicopter8 from 42b06c5). NOT live, goes live only on Jeremiah's yes
- **Table and window reveal:** the cabin's round mirror picture has the door in its middle, three takes the middle for the nose: turned in laHeliCabin's shader (js/laheli.js). `LA_HELI_SOFT` holds back what the windows throw on the reveals, what stands in the marble, and the live sun's or moon's point. The glasses have bright edges. Pictures: la-helicopter/cabin-6-{day,evening,night,door}.jpg (made before the penthouse was joined; after it the walnut's `tone` was added and only seen in the Inside pictures).
- **Speed (cost2.py, before the join):** Low 480x270 pad +7.5 and +8.0 %, flight +6.8, +4.8, street +2.7, +1.1; Low 1280x720 pad +0.5, flight +3.4. Medium pad +1.8, flight +0.7, cabin -16.0, near -11.7, street +1.7; High +2.4, +0.3, -8.9, -12.0, +1.6. A coarser shadow NOT built: the whole shadow is 0.6 %. Coordinator: accepted, no third set; LA as a whole on Low is measured at the LA update's join. Never merge or build beside a timing (gave +20.6 %).
- **Penthouse 58f81dc4 joined:** its js/labaked.js leads; the cabin's pictures wait for laPicturesOn(). Its rooms are up before he leaves the lift. The walnut's picture is lighter there: `tone` in LA_HELI_LOOKS. cabin.py has NOT been run with the joined tools/blender/bake/roombake.py (its `borrow` changed).
- **Inside (BUG-773):** js/insidecam.js and its hooks from trial/update4c 0781f777, with one more line, `laheli`, and two new things a line may have, `back` and `cut`. At the join with update 4 keep THIS js/insidecam.js if it did not change there; of tests/inside-view.test.js keep update 4's (it also has the test of the home helicopter's panel, taken out here: that model is not on this branch) plus this branch's `|| e[2] < b[4] - 0.35`. The train is unlined on this branch, that comes with update 4.
- **Run:** affected tests 240 of 240 files (base 58f81dc4), build:site, build:web, smoke 174 models 0 errors; live's six saves (live = main 019e9915) nothing lost, 0 page errors; a save made on live with the penthouse his: loaded, his, flown and back on the pad. Full npm test NOT run. NOT looked at: Inside by night, on Low or High.
- **Played (visit.js, new):** lobby, lift, rooms, stair, pad, flight over downtown, down and out on the street, in Follow (Medium; the way down's last part on Low) and with Inside, out to Follow in the air, in again, out by the door after him (inside-10.jpg). Seen on the way, the penthouse's: the lens stands behind the wall while he goes through the door of the pad's stair (about 112 and 312 s).

## State after LA helicopter #9 (2026-12-31, fix/la-helicopter7 from fix/la-helicopter6 d8f58d34). READY 1 but for Low's speed on the pad and in flight. NOT live, goes live only on Jeremiah's yes; sheet 5 (la-helicopter/sheet-5.jpg) NOT shown to him yet
- **Culling:** `twin.py` (new) puts a second helicopter with every triangle into the same open game and compares pixel by pixel. Holes found and cured: plates seen from behind hid things, the washroom, sun through the culled outside (shadows now always from the coarser, closed outside: `laHeliThrow`). Left: single pixels at edges (High from every seat, outside, door open, in flight; some views on Low, 13:00 and 21:00). Medium not compared so.
- **Older bug cured:** two of the five blades stood upside down among the others (`rotation.order` set after the angles; now `reorder`; a test). The resting rotor stands as drawn, two blades to each side.
- **Fewer drawings:** lids, struts, treads joined in the air too, blades at full speed, straps on the deck; folded legs not drawn; glasses, belts, small metal not behind shut dark glass.
- **Speed, cost2.py, against the helicopter away.** Low, the final state, 10 rounds: pad +3.1 % (-1.2 to +9.8), **flight +5.8 % (+2.3 to +7.0): NOT met**, cabin -3.3, street +3.3 (-1.9 to +7.6). Low near -3.1, Medium (pad -0.7, flight +3.3, cabin -29.6, near -15.6, street -0.5) and High (pad -0.7, flight +1.7, cabin -25.4, near -20.2, street +0.6): BEFORE the new cabin, not measured again. Left on Low: its own 50,000 to 63,000 triangles of 1.15 million, no one part stands out (cost3.py on the pad: trim 2.4, shadow 2.6, cabin 1.3 %). Idea, not tried: a third, coarser set only for its shadow.
- **Cabin:** door upholstered (quilted panel, padded armrest, map pocket), light down the walls, air outlets, loudspeakers, reading lamps, screens, wells for glasses, a blind, front windows cut as the outer ones lean, the washroom a real room (its door does not open in the game: he cannot go in), his book.
- **Flights played whole** (Medium, pad to pad): downtown from outside, beach from a lens in the cabin; 0 page errors, the only jump is the script's own. A third, to 200 s: he takes his book, opens it, turns leaves, puts it back, drinks; hands within 2 mm of the book at rest. The short tour downtown has no time for the book. The way up through the house (wish.js) NOT played again.
- **Run:** affected tests 22 files (base d8f58d34, so only what #9 changed), la-helicopter 30 of 30, build:site, build:web, smoke 174 models 0 errors. Live's six saves (live = main 64157b9e): nothing lost, 0 page errors, run before the rotor's resting angle changed. A save with the penthouse his was not loaded.
- **The penthouse to join (named by the coordinator, NOT begun):** fix/la-penthouse4 58f81dc418fb97b576dcd4cf009cd47191413f76. Its rooms come late: `await laPhStands(laWorld)` before he walks in from the pad; the const LA_PH_ROOMS stands twice once js/lapenthousevisit.js comes.
- Pictures and questions for Jeremiah go to the coordinator, never straight to him.
- **NEXT:** Low in flight; his word on sheet 5; then the joins (penthouse above; LA surfaces and "Inside" when named); a new outside.glb needs cabin.py and unseen.mjs after it.
- **Traps:** models: outside.py (6 s), cabin.py (7 min), unseen.mjs (2 min), always in that order. cabin.py: `OIDN=<pyoidn wheel unpacked>/pyoidn/oidn/lib`. LOOK=<dir> VIEWS=gull,foot,shelf,wash SPP=6: a quick look before the long bake. After up.sh wait for "ready"; the first view of twin.py after a start is worth nothing. A test run does not build the helicopter in the game: look at one picture before a push.


## State after LA helicopter #8 (2026-12-31, stopped early by the coordinator: six machines). NOT READY, NOT live, goes live only on Jeremiah's yes
- **Done, looked at (High, 13:00):** the cowl's gold band is one sweep; the pod's foot runs under the paint, no dark edge; skin.webp anew after both; far model's titanium looked at, right. No word from Jeremiah on the titanium reached me.
- **Cause of the cost:** `updateShadowCasters` (js/realism.js) gave every part its shadow back, cabin and trim were drawn twice on every level. Now `castLocked`; the unseen `shade` covers cabin, wheel bay, foot, lip. High before/after at 5 views: the deck's shadow differs by thin strips at its edge, a sliver of sun by a main wheel, a little light in the intake.
- **HALF DONE, the cabin culling:** `unseen.mjs` (1 min, AFTER outside.py or cabin.py, always) sorts the triangles; never seen ones are not drawn; `laHeliInside` draws only what shows from the cabin (10,681 of 50,651), `peek` what shows through the glass; in Follow he no longer forces the fine set. NOT looked at in any picture: holes from inside, through the glass, in flight, door open, lens at the back (washroom); shadows on the pad seen from inside.
- **Speed on Low, cabin, one run of 9 rounds (before the last re-sort of the files): 7.4 % FASTER than without the helicopter** (6.2 to 9.3; was +8.0 % slower). Pad and flight after the culling NOT measured; with the shadows alone still +6.8 and +5.7 %. Medium, High NOT measured.
- **Run:** la-helicopter tests 29 of 29 (3 new, and the loader knows `drawn`, `hid`); build:site before the culling only. NOT run: affected tests, build:web, smoke, saves, flights, LA's entry time.
- **NEXT:** 1. pictures of the culling (pic.py eyes, seat, cabin, fwd, cock, doorin, engine, swap) against the commit before this one, all levels. 2. `cost3.py <port> pad|flight|cabin <rounds> name="js"` (each part's cost; SEC=seconds) for pad and flight on Low, trim costs most; rings and straps into one drawing; then cost2.py on all levels, both orders. 3. Medium and Low by day and night. 4. Sheet 5. 5. The cabin's rest, joins (fix/la-penthouse2, fix/la-surfaces5 6f322c36537215d1a50d1b7f90251735dfc4db82), BUG-728, a save without the loft. 6. The gates.
- **The view "Inside", BUG-773:** named by the coordinator when stopping me; NOT begun, I have not read it. Its lens in the cabin will meet `laHeliInside` (box `LA_HELI_ROOM`): try both together.
- Traps: la-live.cjs levels are fast, balanced, high; it ends only with kill -9, or the next start fails on the port.

## State after LA helicopter #7 (2026-12-31, fix/la-helicopter6 from fix/la-helicopter5 d1794bee). NOT READY, NOT live, goes live only on Jeremiah's yes
**His words 2026-12-31 (passed on by the coordinator):** paint: "Yes but fix the engine intake in the front it looks like it goes into the frame"; "And tint the windows better"; windshield: "That is to mache up the sleek windshield design"; on intake and tint: "Yes but make the intake instead of chrome colorful titanium". The titanium (`la-helicopter/titanium-7.jpg`) he has NOT answered yet; `intake-7.jpg`, `glass-7.jpg` are older.
### Done, looked at in the game (High; Low too, before the titanium; Medium NOT looked at)
- Paint in shade: `LA_HELI_FILL` (sky above, deck below, sun's side; colours set in `laHeliFill`), lit edges `LA_HELI_EDGE`. Night: the pad's four lamps have a direction (`heliAim`) and fall off.
- `LA_HELI_STUFF`: stuffs known by their share of metal in `LA_HELI_ONE`: .2 bare carbon with twill, .3 a lamp (lens, reflector, dark when off), .5 titanium coloured by heat (place on the machine and angle; the numbers for intake and nozzle stand in the shader: change them with outside.py).
- Intake: round duct `lip` in outside.py, fairing draws in (`give`), shoulder runs out flat, pod on its foot. Glass: material `smoked`, one side dark, its back a light tint (`forceSinglePass`, or both sides turn dark); `sleek` gives the windshield a round pane's shine; `cab` = where the cabin's glow shows. Gear, tyres, hub bolts, stencils (`LA_HELI_WORDS`), far model in the same colours (`laHeliAfar`).
- Triangles inside all limits: outside 54,725 / 33,792, cabin 39,694 / 15,939, far 10,643. lod.mjs: `SMALL` for small parts, `AGAIN=1` for a file done before.
### Speed (cost2.py, against the helicopter away; all BEFORE the titanium)
- Medium, 6 rounds: pad +2.9, near -8.0, street +1.0, beach +0.3, flight +2.3, cabin -8.4 %. High: pad +8.4 (-3.0 to +25.4: not usable), near -5.8, street +1.0, beach +1.2, flight +2.1, cabin -7.4 %. Both before the three savings of fe9e4b42.
- Low after them, 14 rounds: pad +6.6, near +3.0, street +1.5, beach +0.9, flight +5.4, cabin +8.0 %: **pad, flight and cabin NOT met.** In the cabin on Low the inside itself is 7.4 %, the metal trim outside 7.0, skin 1.7, glass and shadow about nothing. Idea, not tried: hide gear, wheels, hub while the lens is inside; the pad's parts were not measured.
### Seen wrong or not verified
- A thin dark edge under the pod's foot from three quarters. By day in shade the seats can be guessed through the windshield.
- From afar small parts lie up to about 10 mm off (aim 8; the test only asks skin and gold); in the cabin a few pieces far more (aftdoor's metal 250 mm, chair back 75 mm), so since #5 or before: `node .claude/handoffs/la-helicopter/worst.mjs <glb>`.
- No photograph of burnt titanium beside it (site blocked here). The far model's titanium not looked at. The weave seen only on one sill edge. The savings of fe9e4b42 not compared picture against picture. skin.webp NOT made anew after the new intake (its soft shade still has the old shape).
- NOT done: carbon on the intake lip (now titanium), hatches and rivets clearer.
### Run
la-helicopter tests 26 of 26; build:site on fe9e4b42 (not on the titanium). NOT run: affected tests, build:web, smoke, saves, flights.
### NEXT
1. His word on the titanium. 2. skinmap.py (both steps). 3. Low on pad, in flight, in the cabin; then all three levels again, High's pad with more rounds. 4. Medium's look. 5. Sheet 5 at 2x (day, 19:12 with `dayOfYear` 172, night, beside the drawing). 6. The cabin's rest, the sky at home, the penthouse's join, BUG-728, affected tests, both builds, smoke, saves, two flights: #5 and #6 below, none begun.
### Tools and traps
- numpy: `pip install --target <dir> --only-binary=:all: --python-version 3.12 --no-deps numpy==1.26.4`, then PYTHONPATH; outside.py takes 8 s, then again with FAR=1. RAW=<file> keeps the model before lod.mjs.
- up.sh > hot.py > pic.py (new views in0 to in3, in1r, noser, flank, swap, lens, legs, below, words). **The first picture after a change of hour still has the old hour: take one to throw away.** Large pictures: `renderer.setPixelRatio(2);renderer.setSize(960,540,false)` in the open game; starting it large timed out.
- hot.py puts consts into its own scope: change uniforms through `renderer.properties.get(material).uniforms`, not by their names.

## State after LA helicopter #6 (2026-12-31, fix/la-helicopter5 from fix/la-helicopter4 fd4d9e0b). NOT READY, NOT live, goes live only on Jeremiah's yes
His words lead: "Make the textures and materials look better for the helicopter, specifically the exterior". Pictures: `la-helicopter/progress-6.jpg` (drawing, 15:00, nose, door side, intake, exhaust, rotor head, gear, 21:00 twice). **He has not seen it.**
### Done on the outside, looked at in the game at 15:00 and 21:00
- **Paint** (js/laheli.js): `LA_HELI_PAINT` (deep sapphire, metal flake, no weave), `LA_HELI_COAT` (polished clear coat worked out from the one look at the surroundings: sky, a sharp horizon, dark ground, the sun as a small hard point; tinted blue, or the flat-on flanks went grey; the same on the smoked glass, `coat` 'skin' or 'glass'). Fin and tailplane no longer burn out.
- **Joints, flush rivets, hatches with latches, fuel cap, soft shade in the joints, thin soot**: one grey picture seen from the side, `skin.webp` (34 KB, 4096 x 1024, one channel on the card), by `tools/blender/la-helicopter/skinmap.py` (two steps, in its head; again after a change of shape, 5 s). `LA_HELI_SKIN` says where it lies; parts that move away (rotor, lids, gear) read its empty corner; the door has it.
- **Saw-tooth below the exhaust**: it was the shadow map's steps. `LA_HELI_SHADOW`: nine looks instead of five, on paint and glass only.
- Intake: its lip runs into the roof, no torn corner; the cowl's corners rounder; gold brushed finer; fan hub a gold dome on both sides; bright guard along the blades' leading edge; blades and tyres matt.
### Still wrong, seen or not done
- The cowl still shows a few flat facets in the intake view. Blades nearly black from below by day. The dark chin has little form. Hatches and rivets are faint from more than a few steps.
- NOT done: carbon weave on blades, sills and intake lip (they are plain dark or paint); tyre side wall and tread, gear legs' polish and hoses, lamps' lens and reflector, bolts on the rotor head: only looked at in the views above, not worked on; small stencils in our own words. 18:30 is already night on the date in the kept-open game: evening sun NOT seen on the new paint.
- far.glb and `LA_HELI_AFAR` still have the OLD, greyer blue: the change from far to near NOT looked at.
### Tests: 25 of 26 (limits not touched)
Fails: triangles. Outside 58,175 (limit 56,000), cabin 44,393 (40,000), standing off 44,354 (34,000) and 16,260 (16,000). The coarser set is within 8 mm again (OFF .0035; at .0042 it is 10.7 mm off), which made the standing-off count go UP from 37,758: both limits together need fewer triangles in the shape itself (compressor and vent blades, SOFT on hidden plates, hub, the cabin frames' 44 rays), not another number for lod.mjs. NEAR is .8 mm now, was .4.
### Run
build:site; smoke 174 models, 0 page errors, 0 local 4xx (home only). NOT run: build:web, affected tests, saves, flights, any other hour or level than High.
### NEXT, in this order
1. The list above, then sheet 5 at 2x for Jeremiah. 2. The triangles. 3. SPEED: NOTHING measured, on any level; new costs: nine shadow looks, one picture as before, the coat's sums on paint and glass. 4. The cabin's rest, the sky at home, the penthouse's join, BUG-728, affected tests, builds, saves, two flights: see #5 below, none of it begun.
Tools: pictures into the open game: hot.py (takes skin.webp too), pic.py. New shader text needs a new number `heliFlood..`.

## State after LA helicopter #5 (2026-12-31, fix/la-helicopter4 from fix/la-helicopter3 2697a13e). NOT READY, NOT live, goes live only on Jeremiah's yes
Pictures so far: `la-helicopter/progress-5.jpg` (small, NOT sheet 5). **His answer to sheets 2, 3 and 4 is not there.** From the coordinator's list on sheet 4:
1. Hull DONE, looked at from draw, nose, weave, engine, rear, by day and 21:00. 2. Gold DONE (brushed lines close up looked a little like wood grain at first; made finer, last picture not judged close by). 3. Turbine DONE (intake, vent, exhaust looked at close).
4. Cabin DONE and baked twice: frames, struts, star ceiling, lighter day. Left: thin dark edges still in the reveals of the small windows, best seen towards the front; stars faint by night since the ceiling was turned down (`starlight` on: 0.5, try 0.8); the door's inside plain and large; walls without the drawing's sills. 5. Chairs left as they are. 6. Crew seats: built in the armchairs' leather; seen only small through the canopy.
7. **The sky's hard edge: cured** in js/realism.js (sky box of 6 x 6 squares a side). Its shader puts every corner at the far plane; the likely reason (from reading the shader, not proven) is that a side reaching behind the lens was cut where w is 0 and its direction broke down. Seen: view `rear` with the edge before, without it after. Compared old against new in LA (`sky.py <hour>`), four headings at 15 and 19, three at 22: only clouds, stars and moving things differ. **NOT compared at home.**

### Fails now: tests/la-helicopter.test.js 24 of 26 (limits not touched)
- Triangles: outside 60,567 (limit 56,000), cabin 44,393 (40,000), standing off 37,758 (34,000) and 16,260 (16,000); far 10,289 is in.
- The coarser set lies 16.8 mm off at worst (limit 8). First try: OFF .0035 in helikit.py's call of lod.mjs; fewer triangles: frames' 44 rays, vent and compressor blades, SOFT on hidden plates.

### NEXT
1. The two tests. 2. **Speed: NOTHING measured since these changes** (cost2.py, Low, Medium, High; pad, near, street, beach, flight, cabin); the rounded edges, brushed metal and coat all cost something. 3. The sky at home. 4. Sheet 5 at 2x beside the drawing, nose, lamps and turbine large beside his circles. 5. The join with the penthouse (sha from the coordinator), BUG-728, affected tests, both builds, smoke, saves, one flight by day, one by night. None of 5 was done; only build:site ran.

### How it is made now
- **Rounded edges** (helikit.py): a line in lines.py may have a 4th number: how wide its edge is rounded (`section`, `_edge`; `on_skin` follows it). `plates` rounds the edges between its facets and along its rim by `SOFT` (11 mm; plates under 55 cm stay sharp), and its normals lean to their neighbours. `soften` + `hull_` (outside.py) make the engine's cowl smooth.
- **Turbine** (outside.py): rolled intake lip, throat, 18 twisted blades, spinner; the round vent as a hood that stands out; nozzle with `heat1` to `heat3`, liner and cone.
- **Lacquer, gold** (js/laheli.js): one layer still; `LA_HELI_ROUND` (sky above, dark ground below in what mirrors), `LA_HELI_COAT` (clear coat out of the same one look at the surroundings, no second one), `LA_HELI_BRUSH` (brushed metal), weave 2 mm (tile .016). New shader text needs a new number in `customProgramCacheKey`, or hot.py shows the old one.
- **Cabin** (cabin.py): `band` in `window` = padded frame with a slim gold line; `backrest` shared by armchairs and crew seats; struts and their joints slim and chromed (outside.py).
- pic.py has new views: `weave`, `mouth`, `pipe`.

## State after LA helicopter #4 (2026-12-30, fix/la-helicopter3; penthouse joined up to 7f5671fa). NOT READY, NOT live, goes live only on Jeremiah's yes
Sheet 4: `la-helicopter/sheet-4.jpg` (sheet4.sh, sheet4.py). **His answer to sheets 2, 3 and 4 is not there.**
- **Saves, played** (save-check.js; saves made on main 7ba0411b, the one in the air on this branch): without the penthouse: loads, not his, the chat says so; with it: his, a whole flight, wallet and all keys there; made in the air: he wakes at home where he had been, the machine stands on its pad, a whole flight after it. 0 page errors each. Done BEFORE the new cabin; after it two flights were played (downtown whole by day; beach by night until 160 s, not to its end), not the saves again.
- **What it cost was pixels, not triangles.** `cost2.py <port> pad,near,street` measures the browser's processor time (the clock scatters by 10 %); in brackets where the middle lies nine times in ten:
  | | pad | near | street |
  |---|---|---|---|
  | Low | +5.1 % (0.5 to 6.5), was +10 to 17 | +0.6 % | -1.9 % |
  | Medium | +3.2 % (-7.6 to 15.7); the run before +0.0 (-2.2 to 0.3) | -13 % (it hides the city) | +0.7 % |
  Low on the pad is still a little above nothing. High, the beach and in flight: NOT measured again. Before against after inside the cabin: NOT measured.
  How: the hull is drawn first (`first` in laHeliBuild); one layer of lacquer, not two (no picture showed it); small moving parts at rest in one drawing (`laHeliRest`); a second, coarser set of triangles (`tools/blender/la-helicopter/lod.mjs`, 7.5 mm off at worst, tested; `laHeliFine` takes it under 0.8 of a real pixel, never closer than 14 u).
- **The cabin** the way of LA penthouse #7: `cabin.py` > `cabinbake.py` (light), `stuffed.py` (padded, piped leather), `cabinscans.py` (scans to assets/textures/scans), surfaces and colours in js/laheli.js `LA_HELI_LOOKS` (read by both), `LA_HELI_LIGHT` how bright. `laHeliCabin` wraps js/labaked.js so that the light goes with the machine (`lbTo`); labaked.js is #7's file, not changed here. Bake: `PYTHONPATH=<numpy 1.26.4> OIDN=<pyoidn/oidn/lib> SPP=128 blender -b --python tools/blender/la-helicopter/cabin.py` (6 min); `LOOK=<dir> VIEWS=aft,aft@n,chair` first: pictures out of Blender, 40 s each. Bake again after the door or a window of outside.py changes.
- **Files:** models and light 3.8 MB (before 2.7), scans 0.7 MB more, walnut (0.13) is the penthouse's too. NOT "as small as before".
- **Traps:** corner colours must be stored as seen (sRGB), the game linearises them itself (LA penthouse #7 stores linear ones: worth a look there); a small piece must never take its light corner by corner from several surfaces (`lend`), or it is baked across the whole picture; a closed piece inside out shows as a hole.
- **The hard edge in the sky** (pic.py view `rear`): it is the sky itself (THREE.Sky's box, js/realism.js), nothing else is hit there. Two faces of the box have each ONE flat colour, the same at every height (187,206,220 beside 215,216,216); not the near plane, not the box's size; with the box turned by 0.5 rad the sky is even. Why the ray's direction is flat over a face in that heading is not found; other headings show a gradient. Not cured: the sky is everybody's.

### NEXT
1. Jeremiah's answer to the sheets.
2. Join the newest fix/la-penthouse. Its 42e4fd6d to 07b9baaa did not build LA (great.glb older than laPhBoards); b48448de not tried. js/labaked.js, tools/blender/bake, la-realism.md are here as in 07b9baaa: take theirs on a conflict. The scans have no other names in common but walnut.
3. Affected tests, both builds, smoke, live's save again, High and flight measured, then READY. The cabin on the visit list (BUG-728): ask the coordinator.
4. Seen wrong: the door's gas struts and their blocks are plain outside parts and large in his window; by day the ceiling's front half and the aft wall are darker than drawn; the walls are plainer than drawn (no sills round the windows); the drawing has all chairs facing one way.
### Run on this state
la-helicopter tests 26 of 26; affected tests 67 files passed (`npm run test:affected -- --base 7383bfbf...`, without a base it picks 0 in a shallow clone); build:site, build:web; smoke 174 models, 0 page errors, 0 local 4xx.

---
## Before: state after LA helicopter #3 (2026-12-30, fix/la-helicopter2, fix/la-penthouse 7ef0a4d5 joined). NOT live, goes live only on Jeremiah's yes
Sheet 3: `la-helicopter/sheet-3.jpg` (sheet3.py; made before the window went lower and the cabin got warmer by day). The coordinator saw it and sent it to Jeremiah: "door, frame and night are right". **His own answer to sheets 2 and 3 is not there.**
- **Door:** the body's own curved side as a broad shell, dark lacquer rim, inset lining with ribs, two gas struts (`strut_i` > `rod_i`, LA_HELI.strut), gold band over its hanging end; it opens 1.15 rad, not 1.42: its outer corner then lies 1 px from the drawing's. Dark frame with a gold line round the way in. No gold round the intake's mouth. Two open corners beside the door (daylight stood in them) closed. Its window goes down to 1.86 m, so he sees horizon and sea from his chair.
- **Light by night, no light added to the scene** (`laHeliLit`): four low floodlights on the pad (`LA_HELI_FLOODS`, part of `rings`), four small lamps of its own on tailplane and stubs (`LA_HELI_OWN`), reckoned at every corner of the model. The glass clears by night (the sheet calls it electrochromic). By day the cabin's lamp is stronger (`LA_HELI_LAMP`). `laHeliGold` takes a little of a low sun's orange back.
- **Drawn together** (`LA_HELI_ONE`, `laHeliMerge`): one or two drawings a moving part, every corner with its own colour, shine and glow; the far model one mesh, only ever seen parked. `shade`: an unseen shape that throws the shadow of belly and sills. New shader text needs a new `customProgramCacheKey`, or an open game keeps the old one.
- **Files** 2.7 instead of 5.5 MB (`tools/blender/la-helicopter/slim.mjs`, run by helikit.py).
- **Faults found by playing, cured:** in LA the chat answered "I don't have a helicopter yet" (js/skills.js knows only the one at home and answered first; `chatLaHeli`); asked while walking elsewhere he had a coffee instead (`laLifeNow.meant` was overwritten; the errand carries `act` now, js/lalife.js; the same lines are on fix/la-days4).

### Played, asked for in the chat, from the tower's lobby up and back down (wish.js; 0 page errors each)
downtown 11:00 and studio 17:20 whole; beach 11:00 seen inside the cabin; hills 17:20 through his eyes; hills 21:20 in Follow. All before the parts were drawn together. After it: downtown 16:40 in Follow whole, and beach 21:20 seen inside the cabin until he had landed (the picture run ends before he gets out): 0 page errors, looked at; the city's lights and the wheel show in his window.
Follow showed the whole machine from behind, hands on the rails, in his chair, gear and lids moving.

### Frame time (cost.sh, software GL at 480 x 270, compare only): with it against without it
| | street | beach | pad (22 u off) | near | flight |
|---|---|---|---|---|---|
| Low | +1.4 % (scatter 6) | +4.4 % (7) | **+12.6 %** | **+10.0 %** | +6.5 % (9) |
| Medium | +0.5 % | +2.4 % (3) | **+5.9 %** | -1.2 % | +3.0 % |
| High, measured alone | +2.5 % (8) | -2.0 % | +3.8 % (5) | +1.6 % (4) | +2.8 % (13) |
Drawings: +2 or 3 from the ground (before +26 and +46), +82 on the pad (before +165). The pad's time did not follow the drawings nor the corners (a quarter fewer): what is left is the number of triangles close by (cost-parts.py: trim, cabin, lacquer, in this order). **So "no slower than the scatter" is NOT met on the pad.**

## NEXT
1. Jeremiah's answer to sheets 2 and 3 goes before everything.
2. The pad's time: fewer triangles that nobody sees (wheels 20 sides and three grooves each, chairs' cushions with 3 steps of bevel, letters, hub); then cost.sh again, alone.
3. A save without the loft, one with it, one made in the air: NOT done on this branch.
4. The cabin on the list of rooms (BUG-728): its line stands in `.claude/handoffs/la-penthouse/lapenthousevisit.js` (level 5), NOT tried, the visit code is not on this branch.
5. Join the penthouse's newest, affected tests, READY.
### Seen, not mine
- On the way down the lens is walled in for about a second at the drum's door and at the core's door upstairs (told to the coordinator, LA penthouse #6 has it).
- From the pad to the west, only in pic.py's view `rear`, the sky has a hard upright edge (grey beside blue), by day and by night, with the helicopter hidden too. Not explained; the played pictures toward the west do not show it.
### Tools, new
`hot.py <port>`: js/laheli.js and the models as they lie on disk into the open game in a second (not the other files); `wish.js` the whole wish; `cost-parts.py`. pic.py: take one view to throw away first, the first picture after the start has no sun shadows.

### Checks on this state
tests/la-helicopter.test.js 23 of 23; affected tests against 6592a64d: 175 files passed; both builds; smoke 174 models, 0 page errors, 0 local 4xx.

---
# Older (LA helicopter #1 and #2)

Brief: `git show origin/main:.claude/plans/la-helicopter.md`. Drawing A-402 on design/map-plan. 

Sheet 2: `la-helicopter/sheet-2.jpg` (2026-12-30). Jeremiah wrote straight to this machine that day and marked pictures; everything he asked is built and in the sheet:
- nose shape as drawn; nose gear with detail, a bay it folds into, lids, landing lights on the legs; the shield's foot, sill, blue lamps and vents "to design perfectly"; the light cluster (the long lens AND the two round ones are lamps, the gold and black round them is the housing); turbine intake and exhaust, the fairing's contour; the wedge over the main wheels, its angles. He also circled the canopy in blue without a word about it: taken as "like the drawing", ask him. His answer to sheet 2 is not there yet.

## NEXT
1. His answer to sheet 2. What still differs, as far as seen: the opened door is a flat slab, drawn curved and arched; the round vent in the turbine's flank is half behind the open door; the hood's lamp slot is slimmer; the front chairs face the rear ones (as on his plan; the cabin picture shows all four facing one way); two windows more on the left side than the big view (as on the side view); gold reads more orange in the evening light.
   The coordinator, on progress-1.jpg: the open door must be a broad shell with a curved underside and a gold band, not a thin bar; the fairing's gold edges stand off like loose strips beside the turbine; the front of the cabin opening is a bright bare cream edge, drawn a dark frame; more warm light inside by day; a pale streak on the nose looks like glare (the lacquer was made softer after that picture, not judged again). Frame time and the far shape from the street BEFORE anything more is added.
   Jeremiah's own words and marked pictures: `.claude/plans/la-helicopter.md`, at the end.
2. Join fix/la-penthouse 30ab711d or later: one conflict, js/ladowntown.js; laShadowHeight stays in js/lapenthouserooms.js only, out of js/laheli.js. Then his WHOLE wish played (living room, up, in, flight, back down, by day and at sunset; chat; the other tours, studio not played yet).
3. A save without the loft; the cabin on the list of places to view (BUG-728).
4. Frame time shown against hidden and in flight, Low, Medium, High (cost.sh), nothing beside it. NOT measured since the new model: outside 55,600 triangles (was under 40,000), far 19,700 (was under 16,000), two more lacquer tones (`sapphire`, `steelblue`), so more draws. The limits in the test were raised for it. If it costs too much: the two tones into one mesh by corner colour, fewer screws and pipes.
5. Both builds, smoke, affected tests, READY with the sha.

## How the outside is made now
- The big view's camera, worked out from nose, wheels, hub, fan, fin (2 % off at most): `pic.py` view `draw`, eye (15.7303, 2.6016, -12.2960) in the model's metres, 2714.6 px focal length, middle of the picture at (1152, 650) of the 2304 x 1728 drawing. Any point of the drawing with a guessed z gives its X and y: how every facet was read. `sheet2.py` cuts the same pixels out of both.
- `plates(V, F, ...)` in helikit.py: named corners, flat facets, a wall round the rim. The shield, the wedge, the vents, the lamp fields are plates; the hull is `Skin` with flat strips (lines.py).
- The nose starts at X = .1, the tail ends at 16.0 (LA_HELI nose 5.9, tail 10.0): 15.9 m still.
- Gear (`laHeliPose`): the nose leg turns back 90 degrees into the bay (`BAY` in lines.py; a hump over it in the cockpit floor, cabin.py), its lids lie flat against the belly while it is down. The main bogies go straight up (`gear.main` on the wheels, `gear.leg` on the legs); their lids open only while they move. `landing` is lit in the air with the gear down, on the pad by night.
- Light without lights: `laHeliWash` (ceiling lines, pools on the pad by night). LA's one room lamp hangs in the cabin by night when seen from near, if nobody else uses it.
- `AT=x,y,z,yaw` for pic.py hangs it in the air; `NEAR=3.94` with view `cabinall` takes the front wall away. la-live.cjs ends only with kill -9.

## Run on this state
- tests/la-helicopter.test.js 20 of 20. A whole flight downtown at 11:00 played from the pad's stair and back with the new gear (before the front chairs moved 13 cm and the lacquer got softer): 0 page errors, gear in at 56 s, out at 101 s; Follow showed the whole machine from behind.
- `npm run test:affected`: 22 files passed. Builds: `build:site` ran for the pictures; `build:web`, smoke and frame times not run.

## Built
- **Models** (`tools/blender/la-helicopter/`: helikit.py, lines.py = the body's lines, windows, door; outside.py, `FAR=1` outside.py = far.glb, cabin.py). Metres, nose +x, up y, its right +z, origin on the ground under the mast. A skin runs over lines from nose to tail; windows, stripes and door are outlines on the side view cut out of it.
  Parts: door, step > step_arm, step_low, rotor > blade_1..5, fan, gear_nose/left/right > wheel_*, rings, tie_1..4; cabin: chair_back, belt, belt_open, flute, aftdoor.
- **js/laheli.js**: materials, the pad (`LA_HELI_PAD`), all moving parts from a few numbers (`laHeliPose`), near/far/cabin by distance.
- **js/lahelitour.js**: four tours, a flight as a function of time (`laHeliPlan`, `laHeliAt`), lift-off to touch-down.
- **js/lahelitrip.js**: `laHeliFlight(W, tour)` from the pad's stair and back; camera (`laHeliCamFrame`), belt, drink, lean; his wish `downtown:helicopter`, chat `laHeliAsk`.
- Hooks: latrip.js (`laTrip.heli`), animations.js (laHeliBody before the hands, laHeliGlass after), eyecam.js, realism.js (laShadowHeight), lashops.js (room lamp), conversation.js, explore.js (Places), jobtimes.js, laland.js, ladowntown.js (one line), laloader.js and build-lib.mjs.

## Run on 8c5cef59
- tests/la-helicopter.test.js 19 of 19. Affected tests against 211eb69c: one failure, graphics-level-names (scripts/cam-cabs.cjs), which fails on 211eb69c too.
- Played from the pad's stair and back, 0 page errors: downtown (11:00), beach (11:00), hills (21:30). Studio only calculated. His whole wish with the way up: never played (no way yet).
- A save made on 211eb69c with the loft bought: loads, the helicopter is his. Saved in the air and loaded: he wakes at home, it stands on the pad. A save without the loft was not played (tested in code only).
- Cost (`la-helicopter/cost.sh`, shown against hidden in the same game, High, 480 x 270, drawn by the processor): street 394 against 387 draws, beach 412 / 390, pad 325 / 260, close 306 / 242; the times differ less than they scatter. Low and Medium measured only before the parts were joined (+16, +51, +124, +123 draws). Not measured: in flight, a real graphics card.
- NOT looked at since built: the cabin lamp's short reach at night, the joined metals close up, the Places entry's view.

## Traps found
- A hand's or eye's point eased in the WORLD stays behind a machine at 25 u/s: `keloReach.walk = true`, no eyeWork while he rides.
- keloLeftHand is on his own RIGHT. The kit's `screen` material is merged away by name (so: `display`).
- His heading is read from keloGroup.rotation.y: set it as YXZ, never by quaternion.

## Waits for the penthouse (next machine after LA penthouse #4; fix/la-penthouse f5ea2a56, plan `.claude/plans/la-penthouse-upstairs.md`)
- Its planned points, P-frame: head of the steel stair (21.0, 17.75), onto the pad (21.0, 16.4), y 11.6; `laPhRail(ph, points)` puts his hand on a rail.
- `ph.padWay()` (on the penthouse object, W.penthouse): points with heights from before the lift to the pad at P-frame (20.48, 14.8). Until it exists he does not wish for a flight (weight 0) and says so in the chat.
- When merging its branch: delete `laShadowHeight` from js/laheli.js (it carries its own, which keeps the shadow box away by night).
- The cabin on the visit list (BUG-728): its format is not there yet.

## Tools
- Blender: `PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=<numpy 1.26.4> [FAR=1] blender -b --python tools/blender/la-helicopter/<outside|cabin>.py` (3 to 5 s).
- Pictures: la-penthouse/up.sh, then `la-helicopter/pic.py <port> <dir> <hours> <names> ["js"]`; `sheet.py`; `heights.py` (tests/la-heights.json comes from it).
- A flight: `node scripts/play-check.cjs --out <dir> --game 160 --every 5 --hour 11 --do .claude/handoffs/la-helicopter/flight.js` (about 100 s); `window.CAB=[[camera],[aim]];` before the script puts the lens in the cabin.
