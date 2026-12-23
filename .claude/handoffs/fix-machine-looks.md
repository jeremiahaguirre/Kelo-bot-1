Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/machine-looks (Machine looks #1, #2), from trial/sixtyseventh ae59a58, trial/sixtyninth merged. LOOK-7, BUG-254 (machines' part), BUG-261.
Jeremiah 2026-12-23: "I want the same attention to detail you are giving the skins to all machines and vehicles".

## How it works
- The machine drawn in code (js/machinemodels.js) stays and keeps its working parts, places and userData; js/machinelooks.js lays a Blender file over it, in metres round its spot, each part in its own space, so nothing is stretched. No file: the drawn machine stays. A key joins by ML_KEYS (and ML_SEE for a see-through chamber window).
- Files: tools/blender/workshop/machines/<key>.py + machinelib.py -> assets/models/workshop/machines/<key>.glb. Places to build to: marks.json (`node scripts/machine-marks.cjs`; add the machine to FN there).
- Mesh names <part>__<material>__<0|1 small>; materials are MM_MAT_DEFS keys, `hmi`, `glow` (the part's own light), `label:<kind>` (one label picture, ML_CELLS). Small parts cast no shadow; they are never hidden by distance (that took them out of js/picturebatch.js's joined shape and cost 300 draws).
- Look at them: `NODE_PATH=$(npm root -g) CAMS=name:yaw:elev:share DOOR=1 NIGHT=1 node scripts/look-views.cjs _site <dir> <keys>` (stretched and dressed as in the game).
- Held together: `node tests/machine-attach.js <files.glb>`; tests/machine-looks.test.js.
- Blender needs `apt-get install -y python3-numpy`.

## Done (#1)
- EOS M 290, Formiga P 110, Q10plus, Jet Fusion 5200 with its build unit, processing station; planer and mitre saw (BUG-254), jointer fence, table saw switch. All wood and garage hall files: no loose part (held at zero by the test). Sheet 1: Jeremiah 2026-12-23 "Yes" to the level (the look, not the merge).

## Done (#2, 2026-12-23, trial/sixtyninth merged)
- InnoventX, J850, Fuse Sift, BNP 220P, LH 120/12, ALC400G. Sheet 2 (.claude/handoffs/fix-machine-looks/sheet-2-before-after.jpg) Jeremiah through the coordinator: "Yes" (the look). Pictures from the running game: in-the-game-1.jpg.
- Haas VS-1 and VS-3 built and seen in the VS-1's whole job, but switched off for speed (Next 1).
- BUG-261: js/additive.js amDoorAlong: the leaf's angle comes from how far he has walked round it, hand on the handle, let go past AM_DOOR_PUSH. Palm to handle, median / worst cm: M 290 2 / 6 and Formiga 2 / 4 (open and shut), J850 lid 2 / 3 (both), Q10plus 2 / 11, InnoventX 2 / 8, furnace 2 / 2 (opening only). InnoventX handle raised to 72 cm (gripY).
- The furnace's door is opened and shut by him (it moved by itself): postStop, amStationCollect.
- js/followcam.js: a machine's part fades as a whole (the build unit's steel top stood in the air over its faded body while he towed it): fcamFadeKin, tests/follow-camera-fade.test.js.
- Label picture 1024 x 1536 (ML_ROWS); names for GM-2, PRO4896, PRO60120, AltMill, IS 510, SmartShop are in it already, not used yet.

## Look at it in the game: scripts/look-live.cjs (even clock, the game's follow camera)
`node scripts/look-live.cjs <site> <out> round|door|unit|whole <keys>`; HOUR=22, LEVEL=fast|high, SIDE=1, SAY/FROM/STOP=<regex>. door about 60 s a machine; whole dmls or haasvs1 2 to 5 min.

## Next, in this order
0. Coordinator, 2026-12-23: Jeremiah said "Yes" to sheet 2 (the look of all 13, not going live). The 13 go into an update by themselves, the Haas mills after as sheet 3. For READY of the 13: the whole furnace job once live (its door), the ones not yet seen in the game (planer, mitre saw, new EDM), merge trial/seventyfifth e2f11e41, full gates, old save.
   Speed of the 13 is DONE (perf-same.cjs, 3 copies, against 8f01a0b, limit 3 %): floor 1 High -0.7 % (+/- 0.7), Low +1.3 (1.7); floor 2 High -1.1 (2.6), Low +1.5 (1.4); draws 0 to 4 fewer; the tool against itself -0.2 (1.9).
1. THE HAAS VS LOOKS COST 4.4 % on High (measured twice, +/- 1.3 and 1.7), so they are switched OFF: not in ML_KEYS, their .glb not in the repo (`blender -b -P tools/blender/workshop/machines/haasvs1.py`, haasvs3.py make them). Why so much is not known; to try first: fewer meshes (64 each), PROF=1 names the functions. Then the keys back in, sheet 3.
   How: scripts/perf-same.cjs from fix/solid-world2 with that branch's perf-lib.cjs in a copy of scripts/, `perf-same.cjs <A> <B> high north 160 3`, nothing else running, about 2 min; it walks floor 1. For floor 2: svTravel floor 12 and the keys of floor 2 in a copy. (scripts/perf-two-builds.cjs is no good for this: it catches joined and unjoined states by chance.)
2. Haas GM-2-5AX (key taurus): the drawn machine is the old Taurus stretched, its bridge runs the wrong way. Real one: table 3.66 x 1.83 m, travels 3683 x 2223 x 998 mm (Haas), the bridge spans the short side and travels along the length. Needs a new code model, not only a look: gantry.position.z is used in js/cnc.js (job), js/workshopnorth.js northJibClampCasting and unclamp (parking), tests north-jib-clamp, north-jib-unload, workshop-cranes, north-casting-skid.
3. The five routers, each its own machine; then the flaws list below. Sheet 3.
4. Before READY: merge main, full npm test, build:web, smoke, old save from main.

## New findings, not cured, not numbered
- "No way wide enough for the build unit": with only the unit moved (look-live unit) he does not get it parked at the processing station. The same on the build before #2. Not checked whether it parks in the whole job. It does roll back into its bay, 0.0 cm off.
- A second Jet Fusion job straight after the first ended false before it began (look-live whole mjf,mjf); cause not looked for (stock used up?).

## Not verified
- The furnace, EDM, blaster, Sift, J850 and InnoventX in a whole job with their new looks; VS-3's job; planer, mitre saw and the new EDM in the running game; Balanced; a real graphics card, phone, Windows, old save, full gates.
- Whole jobs run to the end, 0 page errors: Jet Fusion (six printers' build), VS-1.
- Makers' sites are blocked here: sizes are published ones (search results), shapes, colours and cuts est. InnoventX is 1208 x 935 x 1434 mm, 500 kg (Desktop Metal): a floor-standing machine with a small build box, not a benchtop one. The Haas outside sizes are est.
- Affected tests: 387 files passed at a404c5c / f4812044 (with the Haas looks on); after they were switched off only tests/machine-looks and follow-camera-fade.

## Flaws, worst first (seen: each machine alone on a plate, scripts/machine-views.cjs; not yet seen in the game at night)
1. [the wood and hall files are cured] Parts in the air (BUG-254): thickness planer hangs above its stand; mitre saw's side tables and saw head touch nothing; the pipe warmer's rod rail; glass safety: extinguisher, first-aid box, goggles and the gas meter's hook each alone in the air (their wall is not part of the model: to check in the shop); jointer's bed ends.
2. [cured] The six powder and binder printers are one cabinet in six colours (same window, handle, swing screen and light tower): EOS M 290, Formiga, Q10, InnoventX. Stretched to size, so screens, buttons, hinges and bottles are stretched too. The InnoventX is a benchtop size machine, the Q10 a tall column cabinet, the M 290 a wide glass-fronted one.
3. [cured] HP 5200 and its processing station: two plain boxes with black lids; no build unit trolley detail, no loading panels.
4. [cured] J850: a box with a glass lid, no head carriage rails, cartridges are six flat strips.
5. [depowdering cured, waterjet not] Depowdering station and support waterjet: a plain block with a glass box; the glove ports are tubes without a front plate. Same body twice.
6. [cured] Bead blaster: lid, window and hopper do not meet; no door, no light, no gun hose that hangs.
7. [cured] Sinter furnace: plain box, no hinges to speak of, no thermocouple, vent or cable.
8. [cured] Wire EDM: three loose blocks (body, control, reservoir), no wire path, no doors on the tank, no filters.
9. [VS-1, VS-3 cured, GM-2 not] VS-1, VS-3: good outline, white and empty: panels without seams, no chip auger, coolant tank, pipes or lamps. GM-2-5AX: beam and posts are bare boxes.
10. The five routers are one model in five sizes: each real one has its own gantry, legs and spindle.
11. DLP, MSLA and SLA are one model with three covers; Form Wash's basket hangs beside its arm; Form Cure is a box under an orange bubble.
12. DED cell: fence is one yellow sheet; the robot is boxes. LOM: glass box on a black block. Metal bandsaw: no blade, no vice screw, no bow pivot. Laser: lid is a flat board above the bed. Dust collector: inlet pipe ends in the air.
13. Glass studio: furnace is a brick cube, glory hole flat discs with a flickering mouth, annealer a chest, hood a box, bench without its rails' worn steel, bins plain.
14. Blender ones, thin: sander, jointer, table saw, drill press, wood bandsaw, router table, spray booth, parts washer, brake lathe, MIG, shop press, compressor, balancer, tire changer, lifts: right size, few seams, no labels, hoses or cables.
