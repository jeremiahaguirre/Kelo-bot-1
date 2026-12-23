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
1. The rest of the north printers: InnoventX, J850, depowder, bead blast, furnace, wire EDM; then the order in the coordinator's brief (mills, routers, desktop printers, DED, LOM, waterjet, bandsaw, laser (not floor 2's), dust collector, glass studio, wood, hall).
2. The code-drawn machines (js/machinemodels.js, js/glassstudio.js) are not in the held-together test yet.
3. PolyJet, wire EDM and the others work in other parts' names: read marks.json first.

## Speed
- North floor 2 seen from inside, on High, after 40 s of drawing (js/picturebatch.js and shadowbatch.js settled): 1002 calls, base 1004; all 201 overlay meshes are in the batches. Before they settle the count is higher (1201 falling to 1002): measure with WARM.
- Low 230 ms (base 247), High 1068 ms (base 1109), one view, software GL. Balanced and other seats not measured.

## Not verified
- In the running game: a whole job at each of the five (hands, door, build unit to the station), the follow camera at his height, pop-check, load freeze, old save, phone. Full gates not run.
- Shapes and panel cuts are from memory of the makers' pictures, marked est.; no picture was open beside them.
- A part set into a stretched station is stretched with it (wsPartOn on a scaled host, js/additive.js): there before this branch. The station's part lies at floor height inside its cabinet (no plate in mjfStationModel).

## Flaws, worst first (seen: each machine alone on a plate, scripts/machine-views.cjs; not yet seen in the game at night)
1. Parts in the air (BUG-254): thickness planer hangs above its stand; mitre saw's side tables and saw head touch nothing; the pipe warmer's rod rail; glass safety: extinguisher, first-aid box, goggles and the gas meter's hook each alone in the air (their wall is not part of the model: to check in the shop); jointer's bed ends.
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
