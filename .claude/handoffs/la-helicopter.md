# LA helicopter handoff (fix/la-helicopter, from fix/la-penthouse 211eb69c)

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
