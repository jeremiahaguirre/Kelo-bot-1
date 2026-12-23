Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/machine-looks (Machine looks #1 to #5), trial/eightythird a590fdf merged. LOOK-7, BUG-254 (machines' part), BUG-261.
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

## Done (#5, 2026-12-23): the light, and three routers. NOT READY
- scripts/light-check.cjs (its head says how): stands him at each machine and marks what is over the game's glow threshold, names the lamp or sun that does it. About 15 s a machine, 60 s to start; two or three side by side at most. PLAY=<part> looks on while a job is played, SPOTS=<name:x:z:yaw> in the open (not used yet).
- VS-3's star: a polished guide rail mirrored the bay's lamp (material groundSteel now, on the mills and Avids too). Sheet: fix-machine-looks/vs3-light-before-after.jpg, 0 marks at 10, 14, 20 h.
- Shade: mmFinish (js/machinemodels.js), mlApply and wsBuildModel let every machine take it; the decks over him are hidden on Workshop floor 1, a shape only for their shadow stays (mergeDeckShade); panes take it (js/realism.js updateShadowCasters: roughness under 0.2, opacity 0.1 to 0.9).
- Lamps: KELO_LAMP_GLINT (js/lighting.js; point and spot lamps only). wnMachineLamp and wnLampSpot (north), wsTaskLampSpot and WS_TASK_LAMP (Workshop): they hang clear of machines, walls and his head. Workshop panes are dark seen from inside at night (wsGlassFrame).
- Town and LA at 22 h, old against final build: only snow, footprints and leaves differ by eye. Wet road, his house and LA's rooms not compared.
- 146 affected test files pass at b7065fb (`node scripts/affected-tests.mjs 2fa3cd1`; without a base it tests nothing here, origin/main is not in the clone).
- AltMill, IS 510, SmartShop II: altmill.py, shopsaber.py, laguna.py on routerlib.py, in ML_KEYS, held together, seen on the plate only (look-views), not close by and not in the running game.

- BUG-295 cured: it was the lamp on the steel round the window (1383 x white at 118.3 s on the old build), not the sun. New build, PLAY=jobs1 HOUR=14 DAY=200 FROM=112 TO=126 EVERY=0.7: no mark on window or frame, 17 pictures looked at; the ducts still marked.

### Light, still open
- Seen idle on High at 10 and 22 h: Workshop floors 1 to 3 (not laser, pcbmill), north 1, 2, most of 4, hall (part). The lamps moved after some of these; only the marked ones and north 1 were looked at again. North 3 only in part.
- Not looked at: machines at work (PLAY), Low, home, hangars, factory line, quarry, yard plants, LA.
- Small marks left: north floor 3's ducts (5 to 12 x white, the lamp hangs 1.4 under them), lift2's post at 10 h (cause not proven), the lamp lens by the plasma table at 22 h. Real sun through a window: bead blaster 10 h.
- Lamps shine through floors (floor 1's bay lamps lit the annealer on floor 3): light system, not touched.

## Next, in this order
Coordinator (Jeremiah: faster, fewer tokens): report only READY, a blocker, a handoff or a sheet; repeat no measurement; long output into a file. NEVER merge trial/seventyninth b335b064 or anything holding it. tests/machine-attach.js: the copy of fix/vehicle-looks wins at the join.
Coordinator, 2026-12-23 (the VS-3 is approved by them and goes to Jeremiah). Merge trial/eightythird ba440679 first: welding is in it, js/weldlook.js has an arc light of its own, check it beside KELO_LAMP_GLINT.
0. FIRST, for the big update (coordinator 09:31): BUG-323, two hall lamps mirrored as white glare in the welding studio's big window (Follow, High, by day, arc out too; seen on trial/eightythird; Jeremiah complained about the white there). If the glint limit cures it (not tried), it goes alone as ONE commit on top of the trial: only the KELO_LAMP_GLINT lines and the two swaps of js/lighting.js (`git diff 2fa3cd1 HEAD -- js/lighting.js` is all of it). Proof at that window before and after, town, home, LA street by day and night, frame time at most +1 % Low and High, its tests; send that single sha before anything else.
1. The shared light (js/lighting.js, js/realism.js). They want it as commits of its own; it is NOT: it lies in aad322d and later commits with other files (history is not rewritten; tell them, or take it out and put it back as one commit). Final setting, before and after at the same spot, clock and level: town at night, wet road, his house, Workshop floor 1, LA street, day and night. Nothing duller but the stars: lamp glints on wet asphalt and paint must still be seen. Frame time for it alone at most +1 %, High and Low, both orders. No new shader variants (not checked).
2. Home, yard, quarry, LA indoors: light without a lamp; BUG-314 with it (a round glow on the NetNode's window panel at any hour, finds-2.jpg in .claude/handoffs/fix-play-check on fix/play-check); then machines at work, and Low; the lamp under north floor 3's ducts.
3. A short list for Jeremiah, one line a machine: what was wrong, cured, or left and why. Lift2's post: find the cause (hide the lamps one by one; the script said the sun, 100 %).
4. The three new routers in the running game, a job on each (hands, sheet, dust shoe), night, Low; then sheet 4 (before from trial/eightythird).
5. Frame time of the mills' and all machines' shade, north floors 1 and 2 against the trial, both orders, limit 3 %; full gates once: READY for the 13 and the three mills. Then the flaws below, worst first.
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
10. [cured, the last three to be seen in the game] The five routers were one model in five sizes.
11. DLP, MSLA and SLA are one model with three covers; Form Wash's basket hangs beside its arm; Form Cure is a box under an orange bubble.
12. DED cell: fence is one yellow sheet; the robot is boxes. LOM: glass box on a black block. Metal bandsaw: no blade, no vice screw, no bow pivot. Laser: lid is a flat board above the bed. Dust collector: inlet pipe ends in the air.
13. Glass studio: furnace is a brick cube, glory hole flat discs with a flickering mouth, annealer a chest, hood a box, bench without its rails' worn steel, bins plain.
14. Blender ones, thin: sander, jointer, table saw, drill press, wood bandsaw, router table, spray booth, parts washer, brake lathe, MIG, shop press, compressor, balancer, tire changer, lifts: right size, few seams, no labels, hoses or cables.
