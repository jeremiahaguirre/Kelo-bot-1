# LA helicopter handoff (fix/la-helicopter, from fix/la-penthouse 211eb69c)

Brief: `git show origin/main:.claude/plans/la-helicopter.md`. Drawing A-402 on design/map-plan. Sheet for Jeremiah: `la-helicopter/sheet-1.jpg` (not yet answered).

## Built
- **Models** (`tools/blender/la-helicopter/`: helikit.py, lines.py = the body's lines, windows, door; outside.py, `FAR=1` outside.py = far.glb, cabin.py). Metres, nose +x, up y, its right +z, origin on the ground under the mast. A skin runs over lines from nose to tail; windows, stripes and door are outlines on the side view cut out of it.
  Parts: door, step > step_arm, step_low, rotor > blade_1..5, fan, gear_nose/left/right > wheel_*, rings, tie_1..4; cabin: chair_back, belt, belt_open, flute, aftdoor.
- **js/laheli.js**: materials, the pad (`LA_HELI_PAD`), all moving parts from a few numbers (`laHeliPose`), near/far/cabin by distance.
- **js/lahelitour.js**: four tours, a flight as a function of time (`laHeliPlan`, `laHeliAt`), lift-off to touch-down.
- **js/lahelitrip.js**: `laHeliFlight(W, tour)` from the pad's stair and back; camera (`laHeliCamFrame`), belt, drink, lean; his wish `downtown:helicopter`, chat `laHeliAsk`.
- Hooks: latrip.js (`laTrip.heli`), animations.js (laHeliBody before the hands, laHeliGlass after), eyecam.js, realism.js (laShadowHeight), lashops.js (room lamp), conversation.js, explore.js (Places), jobtimes.js, laland.js, ladowntown.js (one line), laloader.js and build-lib.mjs.

## Traps found
- A hand's or eye's point eased in the WORLD stays behind a machine at 25 u/s: `keloReach.walk = true`, no eyeWork while he rides.
- keloLeftHand is on his own RIGHT. The kit's `screen` material is merged away by name (so: `display`).
- His heading is read from keloGroup.rotation.y: set it as YXZ, never by quaternion.

## Waits for LA penthouse #4 (session_014qc4kJCAuAmgce7UD4cpB4)
- `ph.padWay()` (on the penthouse object, W.penthouse): points with heights from before the lift to the pad at P-frame (20.48, 14.8). Until it exists he does not wish for a flight (weight 0) and says so in the chat.
- When merging its branch: delete `laShadowHeight` from js/laheli.js (it carries it).
- The cabin on the visit list (BUG-728): its format is not there yet.

## Tools
- Blender: `PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=<numpy 1.26.4> [FAR=1] blender -b --python tools/blender/la-helicopter/<outside|cabin>.py` (3 to 5 s).
- Pictures: la-penthouse/up.sh, then `la-helicopter/pic.py <port> <dir> <hours> <names> ["js"]`; `sheet.py`; `heights.py` (tests/la-heights.json comes from it).
- A flight: `node scripts/play-check.cjs --out <dir> --game 160 --every 5 --hour 11 --do .claude/handoffs/la-helicopter/flight.js` (about 100 s); `window.CAB=[[camera],[aim]];` before the script puts the lens in the cabin.
