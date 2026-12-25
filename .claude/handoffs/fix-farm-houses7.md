# Handoff: Farm houses #7 (2026-12-25), branch fix/farm-houses7 (from fix/farm-houses6 0518f2e; main not merged in)
Rules: CLAUDE.md, GEMINI.md sections 3 to 5. No AI lines in commits; no pull request. Read fix-farm-houses6.md too. N7 = .claude/handoffs/fix-farm-houses7, N5 = .../fix-farm-houses5.
## Done
1. THE HENS (tools/blender/hens/hens.py, js/hens.js). Tail: eight pairs of overlapping, hollow, round-tipped feathers folded to a tent with coverts over their roots (was six stiff pairs). Wings: ten fine quills, rounded shoulder, a point behind. Hen's comb 0.58 and wattles 0.72 of before, the rooster keeps his. 7,192 / 1,886 / 626 triangles.
   FEET: each foot is set down in the world and stays till she must step (henMove, r.feet); they slid 2.3 mm a frame on average, now 0.01 mm (tests/hens.test.js, limit 0.3 mm and under 1 % of frames over 4 mm).
   THE RUN: trodden earth (henGroundMesh, henBareAt) from the coop's wall to the wire, four dust baths, grass kept off (js/realism.js grassBlockedAt, one line), tufts only at the fence. It takes the ground's own material: earth, wet, snow. No fence post before the ramp any more (seen from inside and from above).
2. HIS JOBS. The hens leave the nests as he comes into the coop, land clear of him and get out of the way of where he is going (half a second ahead); he waits until the nests are empty. solid-check has TOL (cm): TOL=2.
   The feed sack: he held it through the feeder's chain with its mouth past the hopper; now the mouth is over the tube, short of the chain (looked at). On its way it is never within 20 cm of the big barn (N7/sack.play.js: rays through the sack, every frame, one run); solid-check does not measure what he carries.
   NEW JOB 'coop:tend', every other day (farmCoopTend, js/farmcoop.js): water out of the watering can into the drinker's pan, fresh straw hole by hole, the feed can's lid off and a scoop of grain on the litter. No money, no stock used. He bends (clips workLow, workMid in js/kelo-clips.js), for the eggs as well: his hands were 26 cm off on average at the eggs, now 11; 1 to 5 cm in the new job. Biggest values (15 to 43 cm) are within a move, while the hand is still on its way.
   Follow camera: farmCoopViewBox (js/followcam.js fcamRoomAt). Tested as a function, NOT looked at in play.
   His soles: 0.0 cm off the coop's floor (four places). He seemed to hang because he throws no shadow in there: not cured. In the run they are 1.2 cm in the earth.
## Measured
- TOL=2: coopeggs 1 touch of 2.0 cm (one frame), coopclean 0 (before the bending), coopfeed 0 in the coop, cooptend one hen behind him 5 cm for 0.1 s.
- On the way, not cured: the farmhouse's porch edge 4.7 cm (two short ones, cooptend, no snow); the machine shed's floor edge 2.8 cm (coopfeed; Farm sheds' file).
- tests/hens.test.js and tests/coop-tend.test.js 13/13. test:affected with base f6823727 (before the merge below): 144 files picked, one test fails: tests/graphics-level-names.test.js on scripts/skin-body.cjs, a file this branch did not change and main has cured (it asks levelOf there). fix/farm-inside8 17a98af2 is merged in after that run (js/scene.js and its test); GEMINI.md's status list keeps both sides. Not run: full npm test, build:web, perf.
- Pictures: N7/hens-run.jpg, hens-strips.jpg (walk, turn, scratch, peck, preen, up to the roost, into the nest; the last row, drinking, shows only a wall: its camera was wrong), coop-tend.jpg (water shown before its last cure: it now falls into the pan). Low and Balanced looked at once, from above and close.
## NOT done, in this order
a. Point 3: frame time of the yard beside f6823727, High, Balanced, Low, day and roosts, under 2 %; an old save with a farm; the west site if a save can have it.
b. The rest of 2: plywood grain on level fast; the porch edge; a shadow under him in the coop; the hen behind him at the drinker; coopclean again with TOL=2.
c. Point 4: the clip of 30 to 40 s (N5/film.play.js, film.sh, clip.sh are the pattern; N7/job.play.js and hens-film.play.js have the cameras).
d. Point 6: the pump house inside: not begun.
Point 5 (winter round) went to Farm check #1 by the coordinator's message.
Not looked at: rain and frost on the hens and the new ground, a dead hen, hens off the trailer, drinking and eating close.
## Commands (S=<scratch with farm.json>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json; exported; apt-get install python3-numpy for Blender; npm run build:site first)
- S=$S OUT=$S/a W=480 HH=320 LEVEL=high node $N5/play.cjs _site $N7/hens.play.js '{"n":50,"views":[{"him":[5,3],"cam":[7,3.2,-6],"at":[7,0,0],"fov":60}]}'
- ... $N7/hens-film.play.js '{"shots":[{"do":"walk","cam":[0.55,0.25,1.1],"look":[6.55,0.17,0],"wait":500,"fov":17}]}': one hen alone as a strip (walk run turn scratch peck preen roost down nest eat drink).
- ... $N7/job.play.js '{"act":"tend","end":1,"shots":[]}' with NODRAW=1: how far his hands are from what they hold (tend, eggs, feed, clean); with shots: pictures.
- TOL=2 JOBS=3 node scripts/solid-check.cjs coopeggs,cooptend,coopfeed,coopclean $S/out.json: 45 s.
- The first pictures of a run are too pale until the light has settled: draw a few first.
