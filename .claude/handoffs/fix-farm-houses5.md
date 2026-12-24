# Handoff: Farm houses #5 (2026-12-24), branch fix/farm-houses5 (from fix/farm-houses4 3d398e6d; main and fix/farm-inside8 not merged in)
Rules: CLAUDE.md, GEMINI.md sections 3 to 5, .claude/plans/farm-inside.md on main. No AI lines in commits; no pull request. Read fix-farm-houses4.md too. N = .claude/handoffs/fix-farm-houses5.
## Done
1. THE FARMHOUSE LOOKED AT by day (door, gloves, boots, washing, cooking, eating, desk, chair, stove, shower) and the bed at night, through the game's own follow camera and close. Cured:
   - the follow camera did not know the rooms (js/farmhouse.js farmHouseViewBox, asked by js/followcam.js fcamRoomAt): it stood out in the yard for a moment as he ate, and in the wall as he lay down;
   - the front door faded and its brass knobs hung in the air (userData.fadeWhole: the whole leaf fades);
   - everything he took up came off the FLOOR: he dived down for the book, the bowl, the logs and the plate. Now from the shelf, counter, rack and range (farmLifeTake / farmLifeDown with a place); the book stays in his hands as he sits down and gets up; he draws the plate over to his seat;
   - in bed his head lay between and short of the two pillows: now on one; the shower's water could hardly be seen: more of it, brighter.
2. WEST SITE's shower: left. No real save can have the farm there: farmDoSurvey never picks 'west' ("too steep a climb for the lane", run in the page; tests/farm-meadow.test.js) and an old save's west farm is moved east on loading (js/sitemigrate.js farmMigrateSave, tests/farm-move.test.js). In my probes there he went off to shut the gate of the saved game; that this is also why the shower ends "not done" is likely, not proven.
3. CHICKEN COOP, first half: tools/blender/farm/coop.py -> assets/models/farm/coop.glb (6 x 4 m, skids, stud walls, shed roof, window, vents, door, hatch and ramp, ten nests with straw, three roosts over a droppings board, hanging feeder and drinker, feed can, tools, lamp). js/farmcoop.js: he goes in by its door; eggs one by one out of the nests into a wire basket; feed poured in the hanging feeder; the board scraped once a week ('coop:muck', new chore); the hatch shut when it is dark; dust and lamp. The old tray and hopper outside are gone once the model is in.
## Measured
- solid-check east meal, rest, stove, night after point 1: 0 touches, each done, 0 page errors (before the bed's new place and the coop; NOT run again since). Not in its numbers: a forearm 4.7 cm at the front door for 0.03 to 0.47 s.
- tests/farm-house-life.test.js +2, tests/farm-coop.test.js new (3).
## Open, in this order
a. The coop's jobs with scripts/solid-check.cjs (no parts for it yet): under 2 cm NOT proven. The follow camera in the coop (a view box as the house has). Its look at High, by day and evening; a sheet by day.
b. THE HENS: still the old ones (stiff, instanced, js/farm2view.js). To make: skinned, walking, scratching, roosting on the bars at night, laying in the nests, as js/cattle.js does it on fix/farm-inside8 (all bones in one texture, one draw a flock): build on that after it is merged in, not twice. Their area 'coop' (FARM2_AREAS_M) takes no notice of the feeder, nests and roosts.
c. Water by hand and fresh straw in the nests: not made. The feed can's lid (door__lid) does not open.
d. The yard's frame time with the coop: NOT measured. The coop's lamp is the farmhouse's own (farmHouse.lamp), made the first time he or the camera is in there.
e. Between two rooms the follow camera still sees a wall for a moment (hall to bedroom). An old save of live with a farm; the other skins: not looked at.
f. The pump house: not begun. smoke and build:web: see above if listed, else not run.
## Commands (S=<scratch with farm.json>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json; exported; apt-get install python3-numpy for Blender)
- LEVEL=fast W=480 HH=270 bash $N/film.sh $S/out '{"act":"rest","follow":true,"every":2500,"start":[0,6.3],"noboots":1}': a sheet of any job (30 to 60 s alone on the machine); "cams" for close ones; "coop":1 with act eggs, feed, clean
- bash $N/clip.sh 1come (2meal 3desk 4rest 5shower 6bed), then clip.sh join: the clip; at 1280 x 720 High about one picture a second for the whole machine, whatever the number of browsers: start it first and alone
- OUT=$S/n W=1280 HH=720 LEVEL=high node $N/play.cjs _site $N/night.play.js: the yard at night
