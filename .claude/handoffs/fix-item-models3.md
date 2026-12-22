Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models3 (Item models #3; origin/main b042c680 merged in)
## Done (live numbers from this container; unit tests in tests/long-tools.test.js)
- E-scooter grips (js/gearmodels.js): 0 of 30 frames crossed, was 30. Also 0: low-loader tractor unit, lawn mower, snow blower (hands within 6 cm of the bar).
- js/longtools.js: wide heads (half over 0.25 u, tool over 2 u long) and the rod are carried head up (state 'up'), turned along his way; a pickaxe head down, along his way. KELO_LONG_DOOR 0.52. keloLongFloorAt lifts a tool over belts and benches indoors. The fade between two holds turns the head the shortest way and rolls it about its own handle.
- Workshop staff door (0.94 x 2.13 m), in and out, live: nothing touched. To a post: rod 24 cm, broom 20, rake 16, shovel 15, skis 13, pickaxe 1 (that one before its last changes; not re-run).
- Swing: pickaxe and axe strike edge first; pickaxe point 2 cm into the ground (slowed clock, 1500 frames); it used to come down flat, 2 to 6 cm above it.
- Riding: the tool shrinks away in 0.3 s and is back once he is off. Setting down: a broom hung 97 cm up (js/softness.js bent it like cloth), a pickaxe stood on its point; both lie flat now.
- One dig (digAt) and one gravel road (buildRoad), start to finish, arms never crossed. The fetch from the Storehouse was skipped in that probe (longtrip.cjs covers it).
- Baseball glove: assets/models/items/baseball-glove.glb (tools/blender/items/models/baseball-glove.py, 12 in pattern); does not droop (one line in js/softness.js, Materials' file).
## Open
1. Storehouse belt: the shovel touches for 0 to 1 of 80 frames, a 1.7 m rake for 15 (it stands upright on the belt, js/basements.js asrsTransitModel, and its head passes the frame and a steel post). It should lie along the belt; keloHandoffUp then has to start from the lying pose (it sets obj.rotation upright).
2. Shop trolley (js/loadingbays.js): no hand reach at all, his arms just swing; nothing calls loadingBayRun yet.
3. Road job: wheelbarrow and plate compactor are held in his arms as things, not pushed (holdJobTool, js/groundwork.js). Not looked at in pictures.
4. A pickaxe or axe in deep snow is held out to his side (0.75 m from his middle; 0 of 271 points in his face or legs, two runs, was up to 47): outdoors only, indoors it stays narrow.
5. In deep snow the shovel's handle comes to 5 cm from his helmet for about 4 frames as he walks off from a dig; the blade is up to 23 cm in the snow for 0.3 s then.
6. The glove's leather looks blotchy in the item sheet (js/surfaces.js 'leather' at that size): Materials.
7. Left from before: sizes marked "est." have no published source; snowmobile forearms crossed 2 of 30 frames as he takes hold; tandem roller at the limit.
## Commands
- `export NODE_PATH=$(npm root -g)`; `npm run build:site`, copy _site away before running probes; run at most two or three at once.
- scripts/item-probes: longdoor, longjob (dig|pick|road), longframes (walk|work|cycle|ride), strike, putdown, chorearms, longtrip, longhold, ridearms (usage on line 2 or 3 of each).
- Blender needs `apt-get install -y python3-numpy`.
