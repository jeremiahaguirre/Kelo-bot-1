Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-surf8, from fix/la-surf7 fb7c0dc (base for affected tests; main not merged in). By Surf #8. No pull request. Not live. NOT finished: 1 done, 2 done but for the hut and Ice King's forearm on the sand, 6 done; 3, 4, 5 not done (one small sheet of 3).

1. Frame time (software GL, 640x360, alone on the machine; measured on fb7c0dc's game code, before the new carrying): under 5 %, nothing cut.
   Him surfing against him on the sand, both places in the picture (VIEW=side, sea, shore; quickest quarter of 10 to 30 rounds):
   High -0.7, +2.8, +0.3 %. Balanced +2.8, +2.9, -0.2 %. Low +1.8, +2.1, +1.1 % (shore read +6.9 with 12 rounds, +1.1 with 30).
   In his own following view, where he would NOT be in the picture on the sand, so his whole body counts: High +11.5, Balanced +11.6, Low +4.2 to 15.7 %. What he does to the sea there, over him alone: High +6.7, Balanced +5.8, Low +3.7 to 4.4 %.
   Beach without him against trial/eightysixth 0f63e813: Low -0.9, Balanced -2.9, High +0.6 % (that build against itself: -2.0, -3.9, +0.4): not slower.
2. Carrying. Under his arm into the water; from 0.42 to 0.84 u deep it tips over on to the water, deck up, his palm over its rail on to the deck, and swims beside him; he lies down on it from there. Out the same way, its nose to the sand. It never stands upright in front of him in the water.
   js/longtools.js KELO_WADE, keloLongWade, keloLongWadeAt; js/lacoast.js laWadeOut, laBoardAfloat, laBoardBeside; js/lasurfer.js laSurfMirror, pose beside. Also: his forearm's and trunk's own measures (keloLongCuff, keloLongRibs), his head turned past the upright board (keloLongLookPast).
   Solid, worst, cm: Classic sand and wading nothing over 1. Dragon sand 2.0, wading 1.8 (one build earlier). Ice King wading 2.2 (a foot, 3 samples as it goes under his arm), sand 3.2: forearm, about 65 samples walking with it under his arm: NOT cured. Raising his palm by 1.2 x cuff changed nothing.
   Hut, NOT cured. The board taken off the rack stands with its FACE to him (not edge on, as the old remark said), 7 cm from the next, and turns in his hands inside the rack. Dragon: head 3.4 (20 samples), hand 3.0 (19), board against rack board #4 3.4 (2). Rack board #5 of older lists: once it was the empty place, which the check now skips; it still shows forearm touches (2.4). NOT settled which place is his.
   Tried and taken back, worse on all three (forearm 4.7 into #5): stand at 0.7 u, hold its turn until he is 1.3 u out. Next try: hands on its two rails, or lift it up and out first.
3. Only .claude/handoffs/fix-la-surf8/wading-in.jpg (Classic, day, Low, from the side). Lying down from the new side, getting off and wading out: measured in part (wade), NOT looked at.
6. Final code: affected 66 of 66 files (base fb7c0dc), smoke 168 models, 0 page errors, 0 local 4xx (run before the last 0.4 cm of the palm), build:web built (same).

NOT done
a. PART=water on the new code, any skin (getting on and off are new: mirrored). First thing to run.
b. The stops (train home, reload; riding, sitting, carrying, drying), and carrying in the water: wadeAt, wade and underArm live on the board. His own-will day. Old save with and without LA.
c. Sheets by day, close; the beach by day and night on three levels.
d. The clip: the first and last pieces show the old carrying; no surf.mp4 of this branch.
e. Frame time of the new carrying itself (a few vector sums a frame): not measured.

Commands
- VIEW=side,sea,shore START=lineup FORCE=ride SKILL=5 CLOCK=2000 HOUR=10 COST=12.5 LEVEL=high TURNS=10 node scripts/la-surf-ride.cjs _site <out>   (alone on the machine)
- PART=wade|sand|water|shop SKIN=ember|glacial_frost node scripts/la-surf-solid.cjs _site: wade a minute and a half, four at once are fine.
- PART=water WAVES=ride ONLY='Wading in|Getting on|Wading out' EVERY=1.2 CAMS='1.2:5:1.2' node scripts/la-surf-look.cjs _site <out>
