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

---
# Step 2, chunk 1 (in progress): driving rules, earthworks, blasting, doors

Code on agent/vehicles2: js/driving.js, js/earthworks.js, js/blasting.js, js/boarding.js (+ small hooks in
motion.js, vehicles.js, heavymodels.js/heavykit.js doors). Logs in results/step2, pictures in shots/step2.

## Working (measured)
| What | Result |
|---|---|
| New road jobs find a line (REVIEW High #1) | `rwPickRoute` 20 of 20 (was 0 of 15); the lines pass 81 trees (felled by the clear step, kept as chops) and need 14 blasts in all |
| Road-only route, yard -> plant (drvtest road) | 54 road cells, 0 off-road; arrived (0.44) |
| Turnaround by the cliff (truck facing up the east road, goal behind it) | drives on to the nearest wide spot, turns there in 5-8 short forward/back legs, comes back down the road, arrives; no centre point on steep ground (badCorners 0 at low res; 3-5 earlier versions) |
| Machine across the only road | the truck waits ("blocked"), re-plans every 3 s, does not leave the road |
| Dynamite (blasttest) | safe spot found on the mountain (-42, -57), he carried the charge, set it, walked 22+ units back, blast; ground at the face 41.20 -> 35.97 (about 71 m³), a 'blast' edit; after a reload the edit and the cut are still there |
| Excavator dig cycle | three bucketfuls: the ditch point 0.05 -> -0.41, the spoil pile 0.05 -> 0.39; survives a reload |
| Truck tipping | box up, load slides out, pile behind: -1.23 -> -0.80 |
| Doors | open as he walks up / climbs in or out, shut after (all four machines' logs) |
| Page errors | none in every run |

## Not working yet (the interaction check fails, honestly)
`qa/interact.js` (enter, drive 15-25 units, exit, back, for each heavy machine) reports **fail for all four**:
- the real-size machines do not fit the old parking: in the vehicle yard (bays 3.4 units apart) the second machine
  sits inside the first one's clearance, so the dozer is "blocked" at once, the truck/grader stop short
  (ended 9-31 units from the goal) and the excavator's corners touch the parked truck (corner hits 21-37 samples);
- on foot he passed through a parked machine's footprint 4-7 times (walking to the door between parked machines);
- the dozer test strip sat on flattened ground, so its cut does not show on the centre line there (the cut is
  recorded: 7.4 units³ moved, a berm, side change -0.30);
- the meeting test (excavator parked beside the truck's way): the truck needed many turning legs and touched the
  excavator's bounding box (2 samples) before arriving;
- pictures: the blast dust reads as dark spheres, and two camera spots (blast after, excavator dig) ended inside the
  mountain / the hangar stairs, so those frames are not useful yet.

## Next (in this order)
1. Parking and roads for real-size machines: new bays (yard + a machine park by the plant) with room to turn,
   turnaround pads at road ends, road links to the job sites; walking paths keep out of machines' footprints.
2. Re-run the interaction check until all four pass; then the review shots (enter/exit, meeting, turnaround).
3. Better blast effect (dust sprites, debris) and camera framing; all other vehicles.

## Update: parking, manoeuvres, interaction check (latest run: results/step2/int8.log)
- New: js/machinepark.js (valley bays for truck/excavator, a Machine Park in the north yard for the road machines,
  parked machines solid on foot, old saves moved once), js/manoeuvre.js (hybrid A* manoeuvres: forward/reverse arcs
  at the machine's turning circle, whole footprint checked; used to leave a bay, turn onto the route, sharp turns,
  backing square into a bay). The game's own arrival timeouts are stretched x8 in the check (software rendering).
- interact.js now: **dozer passes**; **grader** arrives both ways with no collisions, fails only on one "floating"
  sample (Kelo 0.42 above the analytic ground at (64, -168), west edge of the Machine Park: not yet looked into);
  **truck** arrives both ways (0.2 / 0.54 from the goal) with no corner hits, fails on one sample of him on foot
  inside a parked machine's bounding box (the box includes the excavator's boom reach, so this may be a walk under
  the boom; not yet confirmed); **excavator** fails: from its valley bay it found no route out ("blocked") in this
  run (it passed in an earlier layout), corner hits 15.
- The valley yard is the tight spot: about 13 x 9 units of level ground for an 8 m truck and an 8 t excavator.

## Update: interact.js passes for all 4 heavy machines (agent/vehicles2 614278f)
Owner's rules: Kelo walks to the door, gets in and out cleanly, never stands inside a machine; parked machines stay clear.

**interact.js** (`results/step2/interact-int15.log`, one run with all 4, 640x400 software render): enter, drive to a target, get out, get back in, drive home, get out.

| machine | out (end, s) | back (end, s) | on foot inside a body | floating on foot | corner hits | doors open/shut |
|---|---|---|---|---|---|---|
| dump truck (valley bay to 46, 5.4) | 0.20, 57 | 0.41, 56 | 0 | 0 | 0 | 4 / 3 |
| excavator (Machine Park) | 0.57, 28 | 0.50, 52 | 0 | 0 | 0 | 4 / 3 |
| dozer (Machine Park) | 0.57, 34 | 0.54, 104 | 0 | 0 | 0 | 4 / 3 |
| grader (Machine Park) | 0.22, 41 | 0.58, 50 | 0 | 0 | 0 | 4 / 3 |

(4 opens / 3 shuts: the last "door open" is him getting out at the end, the run stops before it closes.)

What was found and fixed on the way:
- **Grader/excavator "floating" samples**: a test fault. The test teleports him to his start spot and the first sample was taken before a frame moved his body there; with 2x shots the seat-to-ground landing (eased over game time) was also still running 2.5 wall-clock seconds after he got out. The check now waits 2.5 s of game time. Not a game bug.
- **Truck under the excavator's boom**: walking under a parked boom is legitimate. Parked machines are now one turned box over the **body** (drawn parts minus the boom; excavator 5.66 units long instead of 11.26 with its reach), plus a round obstacle under the raised bucket (its lowest point 1.73 units up, lower than Kelo). The boom's underside at rest is 3.09 units up, so he walks under it; a boom lower than 2.4 units would count as body. The test checks the same footprint.
- **A real bug**: a manoeuvre still loaded when one ride ended was played on the next machine he got into (it dragged the excavator to the valley). Now every new ride (and getting out) starts clean.
- **Dithering near the goal**: the excavator re-planned a manoeuvre each time the route was asked for near its goal and shuffled back and forth for ~80 s; now the plain driving finishes the last few units.
- Test isolation: his own "notice a new place" walk (starts 20 s after load and holds isBusy) took over the walk to the machine; the test now lets it finish first, as a job would.

**Valley yard, option (a) vs (b)**: measured, the yard only falls ~0.5 units toward the helipad (0.29 at x 18 to -0.25 at x 38-40, 0.05 at x 42+): levelling gains no room. So (b): the excavator parks in the Machine Park, only the truck keeps a valley bay; the helipad is unchanged. Old saves: a save from main and a save from this branch's previous version (excavator in the old valley bay) both load with no page errors; the excavator ends in the Machine Park (`machineParkV` 4) and the old-save grader cab builds (6 controls, 2 dials, screen).

**Regression harness** (`results/step2/reg5-*.log`, on 614278f; reg4 on 2c21371 the same): reload, ui, chat, vehicle, haul (4 loads hauled), basement: no page errors. `npm run build:site` passes.

**Shots** `shots/step2/interact/`: enter and exit frames per machine. These are 640x400 (the 2x setting did not take in this driver), test frames rather than review shots. The truck's exit frame is blocked by a building beside its target. Excavator, dozer and grader exits show him standing on the ground at the cab door.
