# Handoff: Farm sheds #1 (2026-12-24), branch fix/farm-sheds (from fix/farm-houses6 52d051a0, its end 0518f2e1 merged in; main not)
Rules: the coordinator's order (points 1 to 4), CLAUDE.md. No AI lines in commits; no pull request. N = .claude/handoffs/fix-farm-sheds.
## Done
1. THE MACHINE SHED (tools/blender/farm/shed.py, shed_in.py -> shed.glb, shed_in.glb, workshop.glb, mill.glb; js/farmsheds.js). Steel frames at the doors' jambs (before, a post stood in each doorway), purlins, girts, rods, ribbed sheet, white blanket inside, seven windows, two overhead doors of five sections on tracks with spring shaft and opener, a man door between them, ramps, sawn slab with wheel marks and oil. In the hall: pallet rack, drums with pumps, tyres, spares, broom rail, panel, lamps. The corner: bench, vise, grinder, tool wall, bolt bins, chest, compressor with hose reel, drill press, welder, steel table with curtain, shelves. Roller mill with tote and auger; stone mill with hopper and flour bin: each shown once he owns it.
   - The corner's file is made in the SHED's frame (js/farm.js farmRenderBuildings puts it there). The one real light is the farmhouse's own (farmHouse.lamp), as in the coop.
   - He goes in and out by the man door only (farmShedWay); the overhead doors are walls for him. They stay down: farmShed.air, which rolls the east one up while he works there, is never set yet. The machines stand on the apron as before; none ever stood in the hall.
2. HIS JOBS: shed:sweep, shed:sharpen, shed:grease (farmShedChores, asked by js/farm2year.js), filling and emptying the stone mill (farmShedMillWork, js/farm.js farmSellAndMill). Welding is NOT made: the Workshop's movement hangs on its own rig (js/weldlook.js).
## Seen and measured
- Pictures: N/shed-before.jpg, N/shed-after-first.jpg (High). The after ones are from BEFORE these changes, not seen since at High: lighter green sheet, more light by day, yellower lines, blanket tapes, shade behind the shut doors and at the ridge (against strips of sun on the floor). Take the sheet for Jeremiah anew; do not show this one. N/jobs-hands-short.jpg (level fast, newest build) still shows a strip of sun on the floor.
- THE 20 cm FOR HIS HANDS IS NOT KEPT. Palms off their place, median / 95 % (job.sh, level fast): sweeping l 11.5 / 20.1, r 30.5 / 43.5; going with the broom r 17.6 / 50; sharpening l 25.5 / 34.7, r 26.0 / 32.9; filling the mill l 44.6 / 46.8, r 44.5 / 46.3. Greasing holds: 0.0 / 3.1; going with the gun r 3.1 / 29.6 (this and "going with the broom" include taking them up).
  In the pictures his arms are stretched and end short of the things. I set the places as if for a taller Kelo; look at KELO_SHOULDER in js/kelo-body.js, then bring them nearer and lower: farmShedSweep's `top` and `head`, FARM_SHED.grind.at, flour.stand and the sack's path (the hopper's lip is 1.5 m up: a step, or a lower mill in shed_in.py).
  A black grille-like thing sits at his left hand in those pictures: not looked into.
- solid-check, the four jobs: 0 touches of the body, page errors 0; the man door brushes a forearm 4.7 cm for 0.03 s in two (open it sooner). Run BEFORE the tools were put in his hands (ad754041): run it again.
- Mill: only the filling was played (page errors 0), not the emptying. The film's job.play.js calls one step.
- tests: farm-shed 4 of 4; with eight other farm files 61 of 61 (after the merge of the hens).
## Open, in this order
a. His hands (above), then solid-check, then the after sheet anew; the four jobs watched as a film at true speed.
b. NOT measured: frame time in the yard and in the shed against 52d051a0, High and Low (N of fix-farm-inside7: perf-many.cjs; add a spot in the shed). No machine's way in and out played beside the start. Not run: smoke, build:web, test:affected, an old save, the west site, other skins, the building stages (frame, walls, roof) in the game.
c. The follow camera does not know the shed (js/followcam.js fcamRoomAt; farmHouseViewBox is the pattern). The roller mill's own job (js/farm2year.js, the tractor stops in front of the shed) has no movement at the mill.
d. THE MILK HOUSE (order point 3): only its "before" pictures. js/farm2models.js line 229 on; the herd's way in js/cattle.js, js/farm2view.js.
e. Packing shed, hay shed.
## Commands (S=<scratch>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json, exported; apt-get install python3-numpy for Blender)
- LEVEL=high W=960 HH=540 PREJS='js before the first picture' bash $N/shots.sh $S/out '{"key":"shed","him":[2.1,5],"shots":[["name",11,[4.5,1.7,1],[11,1,-7],62]]}': stills in any building's own metres (about 60 s for four)
- bash $N/job.sh $S/out '{"act":"sweep|sharp|grease|mill","shots":[["","him"]],"n":2}' 4: a job, pictures and how far his palms are from their places
- JOBS=2 node scripts/solid-check.cjs shedsweep,shedsharp,shedgrease,shedmill
