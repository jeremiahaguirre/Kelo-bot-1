# Farm implements (BUG-770), fix/farm-implements2, trial/update4c 8e3e03f0 (round 13) merged in. The plough: look approved by Jeremiah; READY 2's last gates open

Sheet: fix-farm-implements/plough-sheet.jpg (made by sheet-yard.play.js, work.play.js, sheet-field.play.js, sheet.py). Jeremiah 2026-12-31, passed on by the coordinator: "Yes" (the look, not yet going live): it is the measure for disc, drill, mower and baler. The disc's sheet the same way: six pictures, labels under them, clear sky, drawn through the game's own renderWorld.
Play scripts, run with `OUT=<pics> S=<folder with farm.json> LEVEL=high|fast STEP=33|66 W=1600 HH=1000 node .claude/handoffs/fix-farm-sheds3/play.cjs _site <script> '<json>'` (NODRAW=1: nothing drawn, quicker); farm.json: .claude/handoffs/fresh-eyes3b/farm.json. {"k":"tractor"} takes the row-crop, else the 4WD.
- hitch-measure {"off2":1}: hand off what it holds, by step [cm, when, other hand cm]. soles: soles over the ground. close: pictures of each step. blocked {"block":[x,z],"turn":1,"stay":1}: a pickup in the way (metres in the tool's frame). putoff {"at":"on"|"off"}: put off and taken up again.
- work {"from":0|1}: strips, roll-over, lowest point. time {"op":"plough","strips":10}: times of strips. turn {"from":0}: what each turn is made of. tests.sh: test files one by one with a time limit. view.cjs: a model alone in 2 s. Pictures go through the game's own drawing (H.rw): without its last pass he seemed to float.
- Blender needs apt-get install python3-numpy. A base to compare with: git worktree at 8e3e03f0, npm run build:site there.

## Done and measured (built game)
- Hitching and unhitching, 4WD and row-crop: hand at most 9 cm off (stand), hoses 5 to 7, the rest 0 to 4; soles 0.0 to 0.3 cm. Real couplings, caps, PTO shields, plugs, round rings on all three tractors, by script (farmkit.py coupling, pto; farmtoolkit.py plug, drawpin, headstock). The top link has a handle (FARM_LINK_GRIP).
- No pin goes in by itself: farmHandGo drives his own vehicle aside (smMakeWay), waits, gives up after some 6 minutes; farmByHand then undoes what was done and gives 'shut', the job is put off. Played on 4WD (both ways) and row-crop (unhitching): taken up again and finished.
- The row-crop's three-point hitch is 0.42 m further back (-2.72), an ESTIMATE for room to stand (ISO 730's table was not found). Tools without a frame of their own hang on userData.drawbar (-2.30) as before: farmHook in js/farm.js. A tool that gets a FARM_RAISE entry moves to the links: look at its room and times again then.
- Bare links fold up (idle, tuck in FARM_LINKS): all three tractors have exactly the length and turning radius of the base. Longer by 4 cm already cost the tedder 20 s; keep dim equal (drvSize, vsBoxes).
- Rolling over: lowest point 13 and 15 cm over the ground (farmToolNose). The soil's slices have a shape for each side.
- Turns: a three-point turn (farmShuntPath) where the way round is none or over 240 poses, framed tools only. Ten strips with fetching and hitching 790 s, base 812. Tedder 415.9 (415.9), round baler 506.2 (506.4).
- Harvest: 2 strips after the merge, a whole job true (931 s, base 958). Disc, drill, sprayer, tedder, rake do not arrive on drives off the farm on the base either.

## READY 2: ran on 44a68161
Affected tests 253 files, 2608 pass (one test cured after the run, it alone run again), both builds, smoke 176 models, 0 page errors.
JOBS

## Next, in this order
1. What is open of READY 2: live's six saves again (.claude/handoffs/la-days5/saves.sh; good on 1265af6f, before the couplings), an old save with a tool hitched, the checker on a whole field (`SITE=.. node scripts/solid-check.cjs fieldplough`, base beside it; that part does the last two strips only), frame times High and Low in both orders: scripts/perf-same.cjs draws nothing, so really drawn pictures too (window.__nodraw = false after settling, a one-pixel readPixels at the end of animateDiorama inside the timed part). Farm yard and at work with the plough.
2. The disc: tools/blender/farm/disc.py, assets/models/farm/disc.glb are made, NOT in the game (25843 triangles near; look at it again for its budget). It needs FARM_TOOL_GLB, FARM_RAISE.disc (no land wheel arm: farmToolRise reads R.wheel, guard it), stands, its gangs turning (gang_FL, FR, RL, RR about their z), soil and dust of its own, hands: the same headstock.
3. Then drill with cart, mower, round baler; trailed ones need a drawbar and jack helper, and node `pto` with R.pto for the shaft step (written, never run).
