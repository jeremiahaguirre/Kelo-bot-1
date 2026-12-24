# Handoff: Farm sheds #1 (2026-12-24), branch fix/farm-sheds (from fix/farm-houses6 52d051a0; main not merged in)
Rules: the coordinator's order (points 1 to 4), CLAUDE.md. No AI lines in commits; no pull request. N = .claude/handoffs/fix-farm-sheds.
## Done
1. THE MACHINE SHED (tools/blender/farm/shed.py, shed_in.py -> shed.glb, shed_in.glb, workshop.glb, mill.glb; js/farmsheds.js). Steel frames at the doors' jambs (before, a post stood in each doorway), purlins, girts, rods, ribbed sheet, white blanket inside, seven windows, two overhead doors of five sections on tracks with spring shaft and opener, a man door between them, ramps, sawn slab with wheel marks and oil. In the hall: pallet rack, drums with pumps, tyres, spares, broom rail, panel, lamps. The corner: bench, vise, grinder, tool wall, bolt bins, chest, compressor with hose reel, drill press, welder, steel table with curtain, shelves. Roller mill with tote and auger; stone mill with hopper and flour bin: each shown once he owns it.
   - The corner's file is made in the SHED's frame (js/farm.js farmRenderBuildings puts it there). The one real light is the farmhouse's own (farmHouse.lamp), as in the coop.
   - He goes in and out by the man door only (farmShedWay); the overhead doors are walls for him. They stay down: farmShed.air, which rolls the east one up while he works there, is never set yet. The machines stand on the apron as before; none ever stood in the hall.
2. HIS JOBS: shed:sweep, shed:sharpen, shed:grease (farmShedChores, asked by js/farm2year.js), filling and emptying the stone mill (farmShedMillWork, js/farm.js farmSellAndMill). Welding is NOT made: the Workshop's movement hangs on its own rig (js/weldlook.js).
## Seen and measured
RESULTS
## Open, in this order
a. What the results above leave over; the four jobs watched as a film at true speed.
b. NOT measured: frame time in the yard and in the shed against 52d051a0, High and Low (N of fix-farm-inside7: perf-many.cjs; add a spot in the shed). No machine's way in and out played beside the start. Not run: smoke, build:web, test:affected, an old save, the west site, other skins, the building stages (frame, walls, roof) in the game.
c. The follow camera does not know the shed (js/followcam.js fcamRoomAt; farmHouseViewBox is the pattern). The roller mill's own job (js/farm2year.js, the tractor stops in front of the shed) has no movement at the mill.
d. THE MILK HOUSE (order point 3): only its "before" pictures. js/farm2models.js line 229 on; the herd's way in js/cattle.js, js/farm2view.js.
e. Packing shed, hay shed.
## Commands (S=<scratch>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json, exported; apt-get install python3-numpy for Blender)
- LEVEL=high W=960 HH=540 PREJS='js before the first picture' bash $N/shots.sh $S/out '{"key":"shed","him":[2.1,5],"shots":[["name",11,[4.5,1.7,1],[11,1,-7],62]]}': stills in any building's own metres (about 60 s for four)
- bash $N/job.sh $S/out '{"act":"sweep|sharp|grease|mill","shots":[["","him"]],"n":2}' 4: a job, pictures and how far his palms are from their places
- JOBS=2 node scripts/solid-check.cjs shedsweep,shedsharp,shedgrease,shedmill
