Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/machine-looks (Machine looks #1 to #4), trial/eightythird 2627201 merged. LOOK-7, BUG-254 (machines' part), BUG-261.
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
- Haas VS-1 and VS-3 built.
- BUG-261: js/additive.js amDoorAlong: the leaf's angle comes from how far he has walked round it, hand on the handle, let go past AM_DOOR_PUSH. Palm to handle, median / worst cm: M 290 2 / 6 and Formiga 2 / 4 (open and shut), J850 lid 2 / 3 (both), Q10plus 2 / 11, InnoventX 2 / 8, furnace 2 / 2 (opening only). InnoventX handle raised to 72 cm (gripY).
- The furnace's door is opened and shut by him (it moved by itself): postStop, amStationCollect.
- js/followcam.js: a machine's part fades as a whole (the build unit's steel top stood in the air over its faded body while he towed it): fcamFadeKin, tests/follow-camera-fade.test.js.
- Label picture 1024 x 1536 (ML_ROWS); names for GM-2, PRO4896, PRO60120, AltMill, IS 510, SmartShop are in it already, not used yet.

## Look at it in the game: scripts/look-live.cjs (even clock, the game's follow camera)
`node scripts/look-live.cjs <site> <out> round|door|unit|whole <keys>`; HOUR=22, LEVEL=fast|high, SIDE=1, SAY/FROM/STOP=<regex>. door about 60 s a machine; whole dmls or haasvs1 2 to 5 min.

## Done (#3, 2026-12-23, trial/seventyfifth merged)
- READY for the 13 by themselves: 64e039e0 (full gates 3530/3530, smoke, old save). Everything after it is the Haas mills: NOT READY, only affected tests (404 files) at the GM-2 commit.
- One mesh per part and material (mlApply, mlPaint, mlJoined): labels one mesh without a shadow, paints one mesh in two shared materials with the colour in the corners, small pieces along, hidden old shapes not drawn (mlUnseen). It cured floor 2 (+8 % on Low before) and the Haas looks (4.4 % on High before).
- Speed against trial 75, mean of both orders, limit 3: the 13: floor 1 High +0.8, Low +0.2; floor 2 High +1.6, Low +2.4. With the three Haas looks, floor 1: High +0.5, Low +2.5 (one run each way). One run alone scatters by about 3.
- BUG-270 cured (amUnitToStation, amStationSpot way and stage, amSlideUnit dir). BUG-271 not seen in six second jobs on two builds, cause unknown; look-live prints why a job ends. Stock used up: 'not-ready', and he says what is missing.
- GM-2-5AX (key taurus): GM2, taurusModel, gmToolAt (js/machinemodels.js), job in js/cnc.js, the gantry parks at u.home (js/workshopnorth.js), tests/gm2-model.test.js. The casting jumped to 0.6 m high as he milled (its scale was its height): cured. Whole job live true, VS-3's too, 0 page errors.
- Sheet 3 (.claude/handoffs/fix-machine-looks/sheet-3-before-after.jpg) sent to Jeremiah through the coordinator; no answer yet.

## Done (#4, 2026-12-23, trial/eightythird merged)
- READY: the three Haas mills, 80c36e1 (sheet 3 with Jeremiah; sheet-3b-gm2-casting.jpg shows what changed since). Full npm test 3588/3590 one commit before it: job-goes-on cured in it and passes alone; walk-results fails on trial/eightythird itself (js/escooter.js:196). Smoke 0 errors, old save of trial 83 loads.
- js/gmcasting.js: the casting (bronze propeller, or a grey bar for spars, beams, housings: workshopState().gmForm), uncovered face by face as the cutter goes (gmMill, gmMillAt), goes on while he is away (gmTick), its lifting eye, the steps to the table (GM_STEPS, in taurus.py), his hands (gmHands, gmAtHook, gmEyeMove), the remote on its strap (gmRemoteHang), names in old saves (gmNewWords, called in js/agent.js).
- Palms, live, clamping lift: hook 2 / 2 cm (median / worst), eye 4 / 11. The jib's rope was 1 m thick: cured.
- Machines take shadows now (mlApply receiveShadow): the sun came through the roof onto them. The big mills' lamp hangs 2.2 units further back (js/workshopnorth.js).
- Speed floor 1 against trial 83, ours second / first, plus = ours slower: High -2.0 / +2.2, Low +2.8 / +0.3. CPU only (perf-same draws nothing): the shadow's cost on a graphics card is not measured. Floor 2 not measured.
- Routers: tools/blender/workshop/machines/routerlib.py (what they share, places from marks.json), avid4896.py and avid60120.py (T-slot extrusion on folded steel legs; the big one four braced pairs). In the game by ML_KEYS; machine-looks, cnc-router-real-size and cnc-router-work tests pass; PRO4896 seen in the running game by day.
- look-views.cjs MILL=0.5 FORM=bar shows the casting; look-live.cjs prints his palms' distance (holds), PRE=<js> runs a script in the page first.

## Next, in this order
Coordinator (Jeremiah: faster, fewer tokens): report only READY, a blocker, a handoff or a sheet; repeat no measurement; long output into a file. NEVER merge trial/seventyninth b335b064 or anything holding it. tests/machine-attach.js: the copy of fix/vehicle-looks wins at the join.
1. Jeremiah's word on sheet 3.
2. Routers left: AltMill (floor 3; rack and pinion, NEMA 23, 1.88 m on its stand), ShopSabre IS 510 (welded steel, HSD spindle, 10-place tool changer, 4-zone vacuum table), Laguna SmartShop II (HSD spindle, 8-place changer, vacuum table, cabinet sides; about 90 x 160 in). Facts from dealers' listings in search results, shapes est. One script each on routerlib.py (Router.bed(True) is the vacuum table), key into ML_KEYS, labels name-altmill, name-is510, name-smart are there.
3. A whole router job live (hands, sheet on the bed, dust shoe), night, Low; floors 3 and 4 speed. Then the flaws below, worst first. Sheet 4 (before from a build of trial/eightythird).
Speed: `node scripts/perf-same.cjs <A> <B> high|fast north 240 3`, both orders, nothing beside it. Before READY: full gates once.

## Not verified
- The mill going on by itself while he is away, only in stills; the bar form in a live job; the unload's hands after the last wait was made longer; a live save that holds a Taurus-machined part; the casting brought by the forklift in the same run.
- GM-2-5AX: its outside is the shipping size; bridge, head, guard, cabinet, auger, steps est. The PRO60120's size est.
- PRO60120 in the running game; both Avids at night, on Low, at work.
- Whole jobs of J850, InnoventX, Q10plus, Formiga; Balanced; a real graphics card, phone, Windows.
- Makers' sites are blocked: sizes are published ones from search results, shapes and colours est. The VS outside sizes are est.

## Flaws, worst first (seen: each machine alone on a plate, scripts/machine-views.cjs; not yet seen in the game at night)
1. [the wood and hall files are cured] Parts in the air (BUG-254): thickness planer hangs above its stand; mitre saw's side tables and saw head touch nothing; the pipe warmer's rod rail; glass safety: extinguisher, first-aid box, goggles and the gas meter's hook each alone in the air (their wall is not part of the model: to check in the shop); jointer's bed ends.
2. [cured] The six powder and binder printers are one cabinet in six colours (same window, handle, swing screen and light tower): EOS M 290, Formiga, Q10, InnoventX. Stretched to size, so screens, buttons, hinges and bottles are stretched too. The InnoventX is a benchtop size machine, the Q10 a tall column cabinet, the M 290 a wide glass-fronted one.
3. [cured] HP 5200 and its processing station: two plain boxes with black lids; no build unit trolley detail, no loading panels.
4. [cured] J850: a box with a glass lid, no head carriage rails, cartridges are six flat strips.
5. [depowdering cured, waterjet not] Depowdering station and support waterjet: a plain block with a glass box; the glove ports are tubes without a front plate. Same body twice.
6. [cured] Bead blaster: lid, window and hopper do not meet; no door, no light, no gun hose that hangs.
7. [cured] Sinter furnace: plain box, no hinges to speak of, no thermocouple, vent or cable.
8. [cured] Wire EDM: three loose blocks (body, control, reservoir), no wire path, no doors on the tank, no filters.
9. [cured] VS-1, VS-3: good outline, white and empty: panels without seams, no chip auger, coolant tank, pipes or lamps. GM-2-5AX: beam and posts are bare boxes.
10. [the two Avids cured] The five routers are one model in five sizes: each real one has its own gantry, legs and spindle.
11. DLP, MSLA and SLA are one model with three covers; Form Wash's basket hangs beside its arm; Form Cure is a box under an orange bubble.
12. DED cell: fence is one yellow sheet; the robot is boxes. LOM: glass box on a black block. Metal bandsaw: no blade, no vice screw, no bow pivot. Laser: lid is a flat board above the bed. Dust collector: inlet pipe ends in the air.
13. Glass studio: furnace is a brick cube, glory hole flat discs with a flickering mouth, annealer a chest, hood a box, bench without its rails' worn steel, bins plain.
14. Blender ones, thin: sander, jointer, table saw, drill press, wood bandsaw, router table, spray booth, parts washer, brake lathe, MIG, shop press, compressor, balancer, tire changer, lifts: right size, few seams, no labels, hoses or cables.
