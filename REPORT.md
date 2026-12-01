# Vehicles 2, step 1: modern heavy machines (branch agent/vehicles2)

Owner: "the vehicle graphics ... very sloppy, looks like a game from 2009". Step 1 = new look for the grader,
bulldozer, excavator and dump truck, outside and cab. **Stopped here for the owner's approval** (step 2 = real
work for dozer/excavator/truck + road-route fix).

## What changed
- **js/heavykit.js** (new): parts authored in metres at the town's 1.6 units/m; rounded boxes, bevelled
  extrusions, lathe-turned tyres with tread lugs, track chains laid round idlers and sprocket, hydraulic rams that
  re-aim when their parts move, PBR paint with a clear coat plus a shader patch for dirt (low down and on upward
  faces) and worn paint on rounded edges (no UVs needed), chrome, rubber, glass, lamps; one canvas atlas for
  grilles, louvres, tread plate, hazard stripes, reflective tape and lettering. Static parts are merged per material.
- **js/heavymodels.js** (new): KD5 crawler dozer (elevated-sprocket tracks, six-way blade on push arms with lift
  rams, ripper, ROPS cab with seat and consoles), KG140 motor grader (tandem drive, articulated front frame, circle,
  4.27 m moldboard, lift rams), KX308 8 t excavator (swinging house, curved counterweight, banana boom, stick,
  bucket with teeth, three rams, hoses, backfill blade), KT12 tandem dump truck (sloped hood, chrome grille,
  dual rear wheels, cab with walls/glass/two seats/mirrors, tipping box with cab shield and front hoist ram,
  earth heap load). They replace the old models through the same names, so all game code keeps working.
- Small edits: grading.js uses the model's own front frame (`userData.front`) and blade length; vehicles.js does
  not steer `noSteer` wheels (sprockets, rear axles); cabs.js rounded dash and a 3-spoke wheel; dozer BLADE lever
  also follows blade rotation.
- No new dependencies, no assets downloaded (all built in code), so nothing added to package.json, CREDITS.md
  or the CSP. Bundle grows by the two scripts (build: 128 scripts, 3.01 MB minified).

## Numbers (machine alone, one render, swiftshader)
| Machine | Before calls / tris | After Medium calls / tris | After Low calls / tris | Real size now (m) L x H x W |
|---|---|---|---|---|
| Dozer | 75 / 1,632 | 27 / 17,436 | 26 / 10,728 | 4.6 x 3.3 x 3.1 (was 3.6 x 2.1 x 2.2) |
| Grader | 84 / 2,952 | 40 / 21,178 | 40 / 9,978 | 10.3 x 3.5 x 4.0 incl. angled blade (was 5.5 x 2.1 x 2.5) |
| Excavator | 71 / 1,692 | 42 / 16,484 | 40 / 9,148 | 7.0 x 4.4 x 2.5 (was 4.5 x 2.5 x 1.7) |
| Dump truck | 108 / 3,236 | 34 / 30,430 | 34 / 14,238 | 8.0 x 3.3 x 3.1 (was 5.0 x 2.5 x 2.2) |
Draw calls fall 37-69%; triangles rise (10-30k) as the price of the shapes. The cab interior (cabs.js) is built
only when he rides or the camera is near, as before. Frame time on a real laptop GPU was not measured (no GPU here).

## Pictures (shots/, deviceScaleFactor 2, Medium, 11:12 in the morning, UI hidden)
`before-<machine>-outside` / `after-<machine>-outside` (3/4 view) and `before-<machine>-cab` / `after-<machine>-cab`
(Eyes mode, riding). Seen in the after shots: truck cab with both hands on the wheel, dials, screen and the hood
through the windscreen; excavator cab with both hands on the joysticks and the screen; dozer cab with dash, screen
and a hand. The grader eye shot caught his head glancing left (the drive clip's mirror glance), so it shows the
side glass, the levers, dials and a hand rather than the view ahead.

## Checks
| Check | Result |
|---|---|
| Regression harness (qa-results-brain2:qa) reload ui chat vehicle haul basement | page errors: none in all six (results/reg-*.log); haul tipped 4 loads with the new truck/excavator |
| Old save made on main (truck, excavator, grader, an old road, a diary line) loaded on the branch | loads, no page errors; vehicles and diary kept; old road unchanged; grader cab built (6 controls, 2 dials, screen, grading set up) |
| `npm ci && npm run build:site` | passes |
| Duplicate top-level names across js/*.js | none |
| Every wheel/track touches the ground (probe) | yes, 0.00-0.03 units |

## Not done / open (for step 2 or the owner)
- Real-size machines are bigger than the old ones: the vehicle yard bays (3.4 units apart) and the plant row
  (4 units apart) are now tighter than the machines' widths, so two parked side by side can overlap; re-slot in step 2.
- The excavator's cab is part of the swinging house but Kelo-1's seat and the cab controls stay on the tracks
  frame (as before); to fix with the excavator's real digging in step 2.
- Tracks do not run (sprockets turn, the chain is static).
- Not run: real GPU/laptop/phone frame rates, Windows app.

---
# Step 1b: cab detail (owner: "More cab detail and realism")

New **js/cabdetail.js** (loaded after grading.js) adds a real operator's cab to the working cab of the dozer,
grader, excavator and dump truck, built only when he rides or the camera is near (as before):
- **Dashboard:** moulded dash top, instrument cluster under a visor (the analog dials with moving needles stay),
  two round air vents, a **switch panel** (LIGHTS, BEACON, WIPER, HAZARD, P BRAKE, A/C rockers with LEDs)
  and a **row of 8 warning lamps** (PARK, ENG, TEMP, FUEL, BATT, BEAC, LAMP, BELT) lit from the machine's state
  (park brake when stopped, fuel under 15 %, coolant over 105 °C, lights after dark...). Redrawn only when a lamp
  or switch changes.
- **Colour display** (512 x 320, redrawn 2/4/8 times a second on Low/Medium/High while he rides): top bar
  (model, game clock, gear, km/h), engine column (rpm and coolant arcs, fuel and DEF bars), and a live
  machine page: grader = moldboard plan, CUT/SPREAD, edge cm, cross slope, a cut/fill bar; excavator = side view
  drawn from the real boom/stick/bucket pin angles, bucket-pin height above ground, boom angle, swing compass;
  dozer = blade height, tilt, machine pitch; truck = box angle, payload, a rear-camera guide tile. Tabs along the
  bottom (WORK highlighted; the other tabs are drawn, not working).
- **Controls:** joysticks get contoured grips with three coloured buttons and a trigger; every lever and
  stick gets a ribbed rubber boot; three pedals with rubber pads (decelerator/inching, brake, accelerator);
  steering column shroud with indicator and wiper stalks (wheel machines); a labelled keypad on the right
  console (joystick machines); armrests (wheel machines) and an orange lap belt.
- **Cab:** door handle and pull strap, fire extinguisher with bracket and hose, coat hook, two speakers, a dome
  light, a sun visor, a ribbed floor mat. Glass is now tinted and dusty (thicker toward the bottom, a cleaner
  wiper arc). The **driver's-side mirror shows the world behind** (a 224 x 336 render target on Medium,
  320 x 480 on High, updated every 6th / 3rd frame, only in Eyes mode while riding; plain mirror finish on Low).
  The dozer got a mirror on its left front pillar.
- grading.js: `grd.demo` sets the blade mode (used to show the levers working).

## Pictures (shots/cabs/, deviceScaleFactor 2, Medium, morning)
Per machine: `cab-<m>-ahead` (Eyes mode, looking ahead), `cab-<m>-action` (Eyes mode while the machine acts:
truck box rising, excavator boom lowering, dozer blade lifting, grader moldboard cutting) and `cab-<m>-console`
(a free camera just ahead of his face, looking at the console and screen).
- Hands: truck ahead = both hands on the wheel; grader action = both hands on the moldboard levers with the
  screen reading CUT; excavator = hands on both joysticks; dozer console = hand on the right joystick.
  The dozer *action* frame looks ahead at the blade and his hands are below the frame.
- The "ahead" and "action" shots use the Eyes-mode look offset (`eyeCam.lookPitch` 0.18-0.3, what dragging the
  view down does) so the controls are in frame; without it the in-cab view sits a little higher.
- Logged during the run (cabfinal.log): which hands were on controls (`cab.hand.l/r`).

## Checks (after the cab detail)
| Check | Result |
|---|---|
| Harness reload ui chat vehicle haul basement | page errors: none (results/reg2-*.log) |
| `npm run build:site` | passes |
| Duplicate top-level names | none |
| Cab-shot run | page errors: none |

## Not verified / open
- Cost of the live mirror on a real laptop GPU (an extra small scene render every 6th frame on Medium).
- The display's ENGINE/CAMERA/SETUP tabs are drawn only; the truck's rear-camera tile is a guide-line graphic,
  not a camera image.
- The interior reads dark at midday (the cab is shadowed); no interior light added.
