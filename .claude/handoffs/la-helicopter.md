# LA helicopter handoff (fix/la-helicopter, from fix/la-penthouse 211eb69c)

Brief: `git show origin/main:.claude/plans/la-helicopter.md`. Drawing A-402 on design/map-plan. Sheet for Jeremiah: `la-helicopter/sheet-1.jpg` (looked at by the coordinator on 2026-12-30: Jeremiah does NOT get it yet, sheet 2 first).

## NEXT, first: sheet 2 (the coordinator's list, word for word in short; the BIG VIEW of the drawing leads for the outside)
"From the big view it still reads as an ordinary helicopter in toy blue."
1. **Body:** hard facets with sharp edges, not one smooth tube. The large raised shield panel from behind the canopy down to the sill, over the body, dark gap and gold edge, the second sharp window in it; the wedge-shaped gold-edged stub standing out over the main wheels; the stepped sill in layers with gold edges, open vents, blue light rows, also under the nose; the roof fairing with cut intakes.
2. **Canopy:** one large smoked glass from the nose over the roof, slim gold frames (now a black arch stands in it, seen through like a hole). Long narrow lamp clusters framed in gold.
3. **Colour:** deep sapphire near navy, carbon weave under clear lacquer, light and dark by facet, the sky mirrored; not cobalt. Satin 24k gold, not yellow.
4. **Rotor and tail:** gold tips and the fork-like hub seen in the big view; gold hub and blades in the fan; three-wheel bogie or at least twin wheels; tailplane with end plates.
5. **Cabin:** all four chairs in the picture (lens at the front bulkhead), warm light lines on the ceiling, lit spots, ivory not grey, navy side shells, the table's veins and gold foot seen, fluted walnut all round. By night warm light in cabin and cockpit through the windows, pad lamps; at 22:00 it is a black shape now.
6. The K of "KELO 1": raised by 22 mm (built, NOT looked at since).
Sheet 2: same views, the big one with the city behind it (lens from the other side of the pad if LA lies there), door open, warm light inside; one in flight from Follow, one from his chair. Look at each beside the drawing, name what still differs, send the sha.

Where to take hold (from the code, not tried):
- Facets: `Skin(..., segs=3)` and the bulge numbers in lines.py round each strip; bulge 0 and more lines give flat planes. Normals are per strip, so along the body it stays smooth: flat facets need normals per station group.
- Shield: `POD` and `shape()` in outside.py lift it 2 to 19 cm; higher, its gap a `cut` tagged m='dark', up<0, its edge a gold `frame`; SECOND lies in it already.
- The black arch in the canopy: the cockpit's inside lining (cabin.py, `COCKG` cut out of `hl`, material `panel`) does not follow the glass (`WIND` in lines.py). Cut both by one outline.
- Colour: `laHeliMat` lacquer and `LA_HELI_ONE` (gold is there too, twice: metal and afar).
- The wheels: `twin()`; the test wants every wheel at 0 and the legs in the stubs (`LA_HELI.gear`).
- After any change: `node --test tests/la-helicopter.test.js` (sizes, nothing loose, Kelo's way), FAR=1 too.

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
