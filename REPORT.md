# Vehicles pilot: working cabs and a motor grader that grades (branch agent/vehicles)

Owner's ask: through Kelo's eyes, see him steer and work the right levers and buttons, with screens and
dials that update; vehicles actually do their job (the grader pushes dirt and changes the ground); then the
same for every vehicle. Owner chose **pilot first** (the grader), then roll out. Plus a thorough review
(REVIEW.md).

## What was built
- **js/cabs.js — a cab for every vehicle kind** from a small spec (`CAB_SPECS[kind]`: steering = wheel,
  handlebars or stick; controls; dials; screen; pedals). Built the first time it is needed (he rides it or
  the camera is within 16 units), so a yard of parked machines costs nothing.
  - Steering wheel in reach (a model's own wheel is used if it is within reach, else a new one on a column;
    the old dump-truck wheel sat 1.2 units above the seat), turned by the existing ride code.
  - Levers/joysticks tied to real machine values (`CAB_CTRL[id].get`): dump bed, excavator boom and swing,
    forklift lift and tilt, mixer chute, the grader's moldboard... When the value moves, the lever deflects with
    it and **his hand leaves the wheel for that lever** (the drive clip's hand targets, js/kelo-clips.js, are
    wrapped); a gear shift when he sets off or changes direction; buttons light and press.
  - Analog dials (CanvasTexture faces drawn once, needles rotated): speed, rpm, fuel, temperature, altitude.
  - A screen (CanvasTexture) redrawn 2/4/8 times a second on Low/Medium/High only while he rides; "ENGINE OFF"
    otherwise. Speed comes from the real clock (the ride state's 0.1 s step cap overstated it on slow frames).
  - Through his eyes the view tips down 0.38 rad in a cab, so the dash, dials and levers are in sight.
- **js/grading.js — the motor grader really grades.**
  - Moldboard lift, circle angle, tilt and bank; the front frame articulates (crab steering); a roll of dirt
    sits in front of the blade while it cuts. Cab: L LIFT, ARTIC (his left), CIRCLE, TILT, R LIFT (his right),
    gear; screen shows blade mode (CARRY/CUT/SPREAD), cutting-edge height in cm, angle, cross-slope %, tilt,
    articulation, a plan view of the blade with the windrow, km/h, pass and fuel; dials rpm and temp.
  - The road job's grading step = two passes. Pass 1 cuts to a straight grade between the road's ends
    (the operator's lift corrections every few seconds follow the stakes) and the surplus rolls off the
    trailing end into a **windrow** along the shoulder that grows along the pass. Pass 2 comes back, pulls
    60% of the windrow in and puts in a **4% crown**. A pass that stops short carries on before it counts.
  - The ground really changes: `e.grade` lives on the road's world edit (state.worldEdits → saved, restored on
    load, emptied by the world reset); `gradeRaiseAt` is added in `groundAboveNatural` (js/scene.js), so the
    height Kelo and the machines stand on changes. The terrain mesh is re-shaped round the blade every 1.2 s
    (2.5 s on Low), never per frame; the windrow gets a lumpy loose-dirt strip on Medium/High and loose-dirt
    ground colour on every level. Graded roads' surface ribbons have 5 points across so they follow the crown.
- **Fixes found by the review** (details in REVIEW.md): a new device lost its first session on its second
  load (fresh-start stamp); parked-car obstacles never removed; soil-textured road stages rendered near-white.

## Verified (Playwright + swiftshader, no GPU)
| Check | Result |
|---|---|
| Grading step on a 24-unit road (x -40→-64, z -2), real `RW_STEP_RUN.grade` | Both passes ran; blade CARRY→CUT on the strip, SPREAD on the way back; levers deflected and `cab.hand.l/r` set while the blade moved, back on the wheel after (grade-log.json). |
| Ground height along the centreline (11 points) | before 0.297 0.312 0.305 0.277 0.230 0.167 0.092 0.011 -0.071 -0.148 -0.214 → after 0.418 0.367 0.317 0.266 0.216 0.165 0.114 0.064 0.013 -0.037 -0.088 (a straight grade plus the 0.12 crown). Crown centre-to-edge 0.101. Windrow heights planned along the shoulder: 0.18 growing to 0.47 units, left at 40% after pass 2 (`e.grade.wr`). |
| Terrain mesh follows | `terrainMeshHeightAt` at the middle 0.164 vs analytic 0.165. |
| Reload | Same 11 heights after a reload; windrow mesh present (Medium). |
| Old save made on main (vehicles, a road edit, diary) loaded on the branch | Loads, no page errors; vehicles and diary kept; the old road has no grade and the ground is unchanged; riding its grader builds the cab (6 controls, 2 dials, screen). (A save with no fresh-start stamp is emptied by the owner's one-time reset, as designed.) |
| Regression harness (origin/qa-results-brain2:qa): reload ui chat vehicle haul basement | page errors: none in all six. |
| `npm ci && npm run build:site` | passes; the bundle includes cabs.js and grading.js (126 scripts). |
| Duplicate top-level names across js/*.js | none. |

Screenshots (shots/, deviceScaleFactor 2, 2560x1600): `cab-mid-pass` (through his eyes during pass 1: lever
banks, rpm/temp dials, the screen reading CUT -3 cm, 36°, -1.5 %), `outside-windrow-pass1` (blade down with the
dirt roll, Kelo in the cab, graded strip), `before-0/1` and `after-0/1` (same cameras: the cleared strip on the
natural ground, then the graded road with its windrow; the after state is the grade saved by the full run),
`terrain-before`. Full-run working shots at 1x in shots/run/ (`cab-pass2` shows SPREAD on the screen,
`terrain-after`, `terrain-after-reload`) with grade-log.json (blade mode, lever angles and which hand is on a
control, once a second). His hands are not in the `cab-mid-pass` frame; hand-on-lever is verified from the
log (`handL/handR` set while the levers moved), and hands on the wheel were seen in earlier cab shots.
The 2x pass shots come from a second run stopped after pass 1 started. The test route had trees on it; the test
removes them first (stand-in for the clear step: the dozer does not fell trees yet, REVIEW #2).

## Not verified / limits
- Frame rate on a real laptop GPU or a phone; Windows app.
- Swiftshader renders slowly, so the hydraulics (rate × capped frame step) move slower than real time in
  these runs, and the levers stay deflected longer than they would in a browser with a GPU.
- Eye-view framing depends on where his head looks: the drive clip's mirror glances turn the view to the side
  for a moment.
- Cab specs for other kinds are generic first versions (rollout): bikes/snowmobiles get a second set of bars
  next to the model's own; farm machines have no hitch/PTO/header parts to move.

## Next (rollout, as the owner chose)
Same pattern per machine: dozer (blade, clears trees/topsoil, pushes spoil), rollers (vibration, compaction
passes), paver (screed, hopper, mat), excavator ditching (boom/bucket and real ditches), truck/mixer (already
tied: bed, chute), farm machines (model parts first), aircraft/boats (proper controls). Also REVIEW #1: road
jobs almost never find a route.

## QA scripts (qa/vehicles/)
dev.js (driver: local server, routes, clip of the 3D view, STORAGE seeding), grade.js (the grading run),
pair.js (before/after stills), view.js, cabshot.js, persist.js, mkold.js/loadold.js (old save), probe.js.
