Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/machine-looks (Machine looks #1), from trial/sixtyseventh ae59a58. LOOK-7 and BUG-254 (machines' part).
Jeremiah 2026-12-23: "I want the same attention to detail you are giving the skins to all machines and vehicles".

## How it works
- The machine drawn in code (js/machinemodels.js) stays and keeps its working parts, places and userData; js/machinelooks.js lays a Blender file over it, in metres round its spot, each part in its own space, so nothing is stretched. No file: the drawn machine stays. A key joins by ML_KEYS (and ML_SEE for a see-through chamber window).
- Files: tools/blender/workshop/machines/<key>.py + machinelib.py -> assets/models/workshop/machines/<key>.glb. Places to build to: marks.json (`node scripts/machine-marks.cjs`; add the machine to FN there).
- Mesh names <part>__<material>__<0|1 small>; materials are MM_MAT_DEFS keys, `hmi`, `glow` (the part's own light), `label:<kind>` (one label picture, ML_CELLS). Small parts cast no shadow; they are never hidden by distance (that took them out of js/picturebatch.js's joined shape and cost 300 draws).
- Look at them: `NODE_PATH=$(npm root -g) CAMS=name:yaw:elev:share DOOR=1 NIGHT=1 node scripts/look-views.cjs _site <dir> <keys>` (stretched and dressed as in the game).
- Held together: `node tests/machine-attach.js <files.glb>`; tests/machine-looks.test.js.
- Blender needs `apt-get install -y python3-numpy`.

## Done
- EOS M 290, Formiga P 110, Q10plus, Jet Fusion 5200 with its build unit, processing station; planer and mitre saw (BUG-254), jointer fence, table saw switch.
- All wood and garage hall files: no loose part left (19 files repaired with brackets, shafts, clips), held at zero by the test.
- Sheet for Jeremiah: .claude/handoffs/fix-machine-looks/sheet-1-before-after.jpg (Jeremiah through the coordinator, 2026-12-23, asked if this is the level for all other machines: "Yes". The look, not the merge.)

## Next
1. The rest of the north printers, the same way and level: InnoventX, J850, depowder, bead blast, sinter furnace, wire EDM (marks.json has their places; add the key to ML_KEYS). Then the Haas VS-1, VS-3, GM-2-5AX, the routers, and the rest of the coordinator's list (not floor 2's laser). A sheet after every five or so.
2. The code-drawn machines (js/machinemodels.js, js/glassstudio.js) are not in the held-together test yet.
3. The wood and hall files hold together now, but are still thin (flaw 14).
4. Once before READY: merge main, full npm test, build:web, smoke, old save from main.

## Measured (2026-12-23, software GL)
- Draw calls: north floor 2 from inside, High, after 40 s of drawing: 1002, base 1004; all 201 overlay meshes are in js/picturebatch.js / shadowbatch.js. The first 582 / 911 was read before they settled (new: 1201 falling to 1002). Use WARM.
- One view: Low 230 ms (base 247), High 1068 ms (base 1109). Loading on High, 2 loads each: 3 and 4 frames over 100 ms (base 5 and 6), worst 144 ms (base 150).
- Whole jobs on the game's own clock (`node scripts/pop-check.cjs whole-dmls,whole-mjf`, heavy stock taken as upstairs, each cycle's waiting cut to nothing): both end `true`, 0 page errors. M 290: 50 kinds of pops, 129 times (base 52, 133). None of those listed is new from the looks.
- Jet Fusion build unit: palm to its handle 18 cm median, 20 worst of 11.
- Affected tests: 385 files passed at 2e67d8c. After that only tests/machine-looks and the wood, hall and north woodshop tests were run (77 pass).

## Open findings
- His hand at the M 290's chamber door while it swings: 41 cm median, 131 worst (base 47 and 131). The handle is where his grip is (test); it is the job code's (js/additive.js amDoor lets go past his reach). Not a look: for the coordinator to number.
- pop-check's `job-<key>` parts and its page were broken (solid-check.cjs had moved on); repaired here.
- A part set into a stretched station is stretched with it (wsPartOn, js/additive.js), and the processing station's part lies at floor height inside its cabinet (no plate in mjfStationModel): both older than this branch.

## Not verified
- Seen by eye in the running game: nothing yet. All pictures are of the machine alone on a plate. The follow camera at his height, night in the building, the build unit rolled back into its bay (only at the next Jet Fusion job), the other three machines' jobs.
- Balanced, other seats, a real graphics card, phone, Windows, old save, full gates.
- Pop counts for the whole Jet Fusion job against the base (the base run was cut off at the station).
- Shapes and panel cuts are from memory of the makers' pictures, marked est.

## Flaws, worst first (seen: each machine alone on a plate, scripts/machine-views.cjs; not yet seen in the game at night)
1. [the wood and hall files are cured] Parts in the air (BUG-254): thickness planer hangs above its stand; mitre saw's side tables and saw head touch nothing; the pipe warmer's rod rail; glass safety: extinguisher, first-aid box, goggles and the gas meter's hook each alone in the air (their wall is not part of the model: to check in the shop); jointer's bed ends.
2. The six powder and binder printers are one cabinet in six colours (same window, handle, swing screen and light tower): EOS M 290, Formiga, Q10, InnoventX. Stretched to size, so screens, buttons, hinges and bottles are stretched too. The InnoventX is a benchtop size machine, the Q10 a tall column cabinet, the M 290 a wide glass-fronted one.
3. HP 5200 and its processing station: two plain boxes with black lids; no build unit trolley detail, no loading panels.
4. J850: a box with a glass lid, no head carriage rails, cartridges are six flat strips.
5. Depowdering station and support waterjet: a plain block with a glass box; the glove ports are tubes without a front plate. Same body twice.
6. Bead blaster: lid, window and hopper do not meet; no door, no light, no gun hose that hangs.
7. Sinter furnace: plain box, no hinges to speak of, no thermocouple, vent or cable.
8. Wire EDM: three loose blocks (body, control, reservoir), no wire path, no doors on the tank, no filters.
9. VS-1, VS-3: good outline, white and empty: panels without seams, no chip auger, coolant tank, pipes or lamps. GM-2-5AX: beam and posts are bare boxes.
10. The five routers are one model in five sizes: each real one has its own gantry, legs and spindle.
11. DLP, MSLA and SLA are one model with three covers; Form Wash's basket hangs beside its arm; Form Cure is a box under an orange bubble.
12. DED cell: fence is one yellow sheet; the robot is boxes. LOM: glass box on a black block. Metal bandsaw: no blade, no vice screw, no bow pivot. Laser: lid is a flat board above the bed. Dust collector: inlet pipe ends in the air.
13. Glass studio: furnace is a brick cube, glory hole flat discs with a flickering mouth, annealer a chest, hood a box, bench without its rails' worn steel, bins plain.
14. Blender ones, thin: sander, jointer, table saw, drill press, wood bandsaw, router table, spray booth, parts washer, brake lathe, MIG, shop press, compressor, balancer, tire changer, lifts: right size, few seams, no labels, hoses or cables.
