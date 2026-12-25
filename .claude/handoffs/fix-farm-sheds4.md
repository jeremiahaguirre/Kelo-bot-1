# Handoff: Farm sheds #4 (2026-12-25), branch fix/farm-sheds4 (from fix/farm-sheds3 643201e3; main not merged in)
The milk house only. No AI lines in commits, no pull request. N = .claude/handoffs/fix-farm-sheds4. The plan is .claude/plans/farm-inside.md on MAIN (not in this branch).
## Done
1. THE MILK HOUSE (tools/blender/farm/milkhouse.py -> assets/models/farm/milkhouse.glb, 1.3 MB; js/farmmilk.js; tests/farm-milkhouse.test.js). 8 x 8 m, lap siding, ribbed roof. West: the milk room (1000 L tank with gauge, cooling unit, wash unit, vat, bench with a four-spout filler, double sink, boiler, hose reel, basin). East, behind a wall with a window: the robot with its arm, the milking box, a lane for the cows. Sizes are estimates after real ones, no data sheet was looked up.
2. THE COWS go straight through: in at the front, out at the back, round by the field road to the pen's east gate (FARM2_SPOKES.milk, milkout). The pen's north gate moved from x 66 to x 68, before their door. One at a time; doors, gates and arm wait for her. She stands 210 s in the box.
3. HIS JOBS: bottling (js/farm2year.js farm2BottleMilk, indoors now; about 1.5 minutes at work, before it was a wait of over 15 minutes in front of the house), milk:wash every 2 days, milk:check every 3 (farmMilkChores).
4. A room for js/roomsight.js and the follow camera; the farm's one real light.
## Measured, on the last build unless it says otherwise
- solid-check milkwash,milkcheck,milkbottle: 0 touches in 101 m, all three really done, page errors 0. (LOG=1 shows "NOT DONE": without it a job that never began also reads 0 touches.)
- Palms off their place, median / 95 %: at most 1.7 / 5.5 cm (left hand at the sinks), all others under 4.
- One Jersey in, milked (40 s in the test, not 210) and out: nearest to anything 10 cm, no jump.
- Frame time beside 643201e3 (perf-milk.cjs, 240 frames, 2 copies), BEFORE the last changes to the door, the lamps and the wall strips: yard +0.6 % High, +1.9 % Low (copies 2.8 and 1.0: near the limit); inside -2.3 % High, +0.3 % Low; draws inside 585 -> 316 High.
- Old save made on 643201e3 (farm done, three Jerseys, 77 L): loads, tank and herd there, page errors 0.
- Sheet for Jeremiah: N/milk.jpg (High; the two cow pictures level fast).
## Found by the way
- A joint strip of the wall panels ran down through all three doorways; now a test looks into them.
- The place before his door lay on the pen's fence; he never got in.
- tests/solid.test.js WRITERS has a new entry: farmMilkCarry, his side-step along the bench with the crate (at most 1.3 m).
## NOT done, not checked
- ORDER POINT 5 (smoke and snow sprites hidden behind walls: big barn, a Workshop floor, an LA shop, in winter): not looked at.
- Packing shed, hay shed: not begun.
- A game closed with a cow in the milk house (farmMilkFound): written, NOT played: in the old save she was put in the barn.
- In winter the herd stays in the barn and is not walked to the robot, as before; the tank fills all the same.
- He does not go into the robot's room (his ways end at its doorway). The floor does not get wet as he washes it; the milk he scrubs off is not shown.
- Several cows in one morning, a cow called away to be treated, the building stages of the new model, the west site, other skins, other graphics levels than High and Low.
- The floor's concrete looks bluish at High by day.
## Commands (S=<scratch>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json, exported; apt-get install python3-numpy)
- blender -b --python tools/blender/farm/milkhouse.py
- bash N/shots.sh, N/job.sh (act wash|check|bottle), N/cow.sh (S exported); N/save1.play.js on the old build, then SAVE= with N/save2.play.js
- SAVE=$S/farm.json node N/perf-milk.cjs <base>/_site,_site x high|fast milkyard,milkin 240 2 (nothing else running; 2 minutes). A spot the script does not know is measured somewhere else without a word.
