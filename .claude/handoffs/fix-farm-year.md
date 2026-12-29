# Handoff: Farm year #1 (2026-12-28), branch fix/farm-year, for update 4, NOT live
From fix/farm-join5 50b0834b6. No AI lines in commits, no pull request. N = .claude/handoffs/fix-farm-year (pictures 1 to 6 there)
## The new game, by itself (N/newfarm.play.js, then N/year.play.js: his own order of work, lists answered at once, waits jumped an hour at a time)
Meadow to the pasture fence: 885 h of game clock. The year (day of the calendar year): 85 orchard, cows and hens home, first feeding of the hens; 86 eggs; 90 first field ploughed; 95 second, disc, fertilizer; 103 first calf; 104 milk bottled; 105 hay sown; 105 to 110 wheat and canola sown; 110 to 140 the four plots; 110 spraying; 120 herd out; 175 to 179 mown, tedded, raked, baled, hauled; 189 water; 197 beans, 198 carrots, first selling; 217 grain combined, potatoes; 219 dried, sold; 237 squash; then the next year's ploughing, straw, winter feeding.
How it was played: in pieces from one save to the next (the first game to day 90; from there with the later cures). Daily chores at full length three or four times a season, after that with their pauses cut. Know-how for machines given.
## Cured
1. Ploughing: farmSpringCheck asked over all fields, the step over those due: he took the plough up every few seconds for five days (farmSpringFirst).
2. A new farm's animals came with no feed on any list, and hay delivered was only on the stack the next day (farm2StackBought).
3. A chore he cannot begin (false) held every lesser one behind it: it now waits 8 minutes like the others. The hinge weld says what it waits for.
4. Hay hauling: among the bales is near enough (a bale held him 2 m off the field's middle for good).
5. Foundation and building: 240 s for the walk (60 and 90 were too short from the fence: the four tries at the shed).
6. Cows and hens do not wait for the orchard (X.orchardLater, chore 'plantorchard'); an old save in that wait goes on.
7. Waits say their date ("from March 26"), the farm's panels show the step and what it waits for (farmNowRow); planting shows its own card.
8. BUG-621: the disc by the south fence, the drill 3 m east, the hauler's turn between rake and drill: vehicles 35.4 s in things before, 0 now.
9. BUG-620: what an act adds to a clip (his legs on the chair) belongs to the clip that ends too (js/kelo-clips.js C.prev.add). Looked at with N/legs.play.js: cafe meal 99 jerks in 1518 frames before, 0 now; typing at NetNode 5 in 58 before, 0 now.
10. He stood in the calves' way in the barn's alley; cows pressed together push on after 10 s; the herd has 8 minutes.
11. Straw: the pile in his way is made anew by the row (it was every 24 bales, a row has 16), a stand he can reach, the pile on the ground when the store is over full.
14. BUG-631, the grain haul without end: the buyer waits on Farm Road (274,-25.5; it was 6 u outside the shut gate, he could not get past his own truck to the chain); farmGo gives a trip up at its fourth time at the gate, its clock stands while he is there. Played alone: true in 648, 622 and 642 s (three seeds), 671 to 677 m, 0 s in things, gate shut, farmBusy free; live gives up (false) after 354 s, 425 m, 2.7 s in things.
15. BUG-643 and BUG-632 are item 11 (94bdf49af): 67 bales, played alone: both bales fetched, true; the check with an over full store true in 171 s, 0 s in things. Live has no such chore.
16. The grain truck in the autumn picture: not its place, it had been held with its tail over the sprayer's drawbar on the way home from the Post Office (d219) and stood there for good: 0.01 m to the sprayer, 3.5 m to the farmhouse. Now it goes home through the middle between porch and drawbar (FARM_TRUCK_BY), 1.0 m to each at the least on three trips out and in (N/gap.play.js '{"trip":1}'); one left in the yard is fetched home by a chore ('truckhome', farmTruckAstray), played from both saves with it stuck.
12. A cow before him: round her side (11 to 2.3 cm). Packing shed's door 15 cm farther (5 to 2.3 cm).
13. Hen house: fewer kinds of surface (farmInOdd, farm2OneSheet), farmBuiltAt instead of farmState() in every picture.
## Checked
Reload once in each season and with one cow off the trailer: goes on, 6 cattle, 30 hens, 0 page errors. Touches TOL=2: summer day 2.3 cm, winter day 4.7 cm at the farmhouse's outside (as before) and 5 cm in his town house, harvest 0. Frame time, winter night, against live (N/../perf-same): hen house High see Open, Balanced +0.9 (1.0), Low -1.0 %; yard -10 to -13, pasture -13 to -16 % Balanced. The hen house was measured before cures 8 to 11.
Affected tests with base 50b0834b6: 1916 of 1916 (156 files). Smoke 168 models, 0 page errors, 0 local 4xx; both builds.
## Chores that failed in the year, and why (the log names the first four of each in a run, the weld left out: it wants steel and wire of Jeremiah)
- ploughing d90: cure 1. feedhens d85: the ration still at the Post Office, fed within the hour. haulhay d210: cure 4. moveherd d120 to d232: calves held up by him in the alley, seen in the replay of d232, cure 10 (earlier ones taken for the same, not each replayed); none since d266.
- bedstalls "reaching the barn" (d219, 225, 246, 274, 288, 302): the check's own. It plays pictures of a second while he stands, the door moves by at most a tenth of a second a picture: measured 3.9 s to open at 50 ms, 7.8 at 200, not in 20 at 1000. He gives it 20 s now, 8 before (fde2b6ba9).
- bedstalls "bedding the stalls" d253: cure 11. d281 (after that cure): done when replayed, cause not found.
- supplies d219, d336, milk d110, bale d179, coop:tend d208, d212: done at a later try, causes not looked for.
## The second winter and spring (y3 d14 to d143, 130 days, 2341 turns, 0 page errors; played on 425c77be5, NOT on the last code bd7b29757, which orders fewer lists at a time)
- Failed for good: only shed:weld (the cracked gate hinge), 1503 tries, never done: it waits for steel and wire of Jeremiah, which the player does not send.
- Failed and done later: mow d132 (rain), moveherd d140 (the herd is in again in the save at the end), eggs d65, milk d101, house:stove d32, coop:tend 8 of 71 (d14, 31, 35, 58, 62, 95). Stove and coop:tend carry the weld's words in the log, the real cause is not known; eggs and milk not looked into.
- At the end 12 cattle, 30 hens, no deaths, 11 calves; wheat and canola harvested; $9075.60 earned.
- Feed cures: a list sent in part no longer blocks the next order (all 30 hens starved so in a run on d971550d6), the hens' ration is ordered with 30 days left, a note on the farm card and a reminder every 5 farm days while it is unsent; old saves ask again (7ee13b65f to bd7b29757).
- Lists in a year by N/lists.cjs, the sick treated: 11 (7 supplies, 4 hay), 0 deaths; 425c77be5 had 122, 759ded0f8 34 (the numbers in d3e1ffa7d's message are wrong). Seed and field lists not counted.
- On bd7b29757: affected 156 of 156 files, smoke 168 models and 0 page errors, both builds, 12 days played (y3 d46 to 58). Frame time NOT measured after the feed cures. Run tests/bundle-load.test.js and tests/guard-names.test.js by hand, test:affected misses them (both pass here).
## Open
- WEST SITE: the grain haul fails there as it does live (false after 225 s, live 248 s; truck 1.8 s in the fence, live 2.3): from the bins he takes a way that ends in the fence's corner and never sees the gate. Leading him by the field road and the headland was tried and taken out, he goes the same wrong way to a place by the bins. For the driving.
- Hen house on High is AT the limit of 2 %: +2.1 (1.2) in 12 copies on the last code, +1.5 (0.8) in 12 before cures 8 to 15; single readings from -1.0 to +4.9.
- "round: farm tractor with disc" of the every-job check does not get there, before these changes neither. The canola ripens dark red (as it was). His first move down onto a chair: thigh 7 cm in its seat for half a second.
- Measuring trap: with nothing drawn the things' matrices stand still unless scene.updateMatrixWorld() runs (N/play.cjs does it now): tractors then "stand in" the tool they have just set down.
## Commands (S=<scratch>)
S=$S N/year.sh <site> <save.json> <name> '{"days":60,"quick":3}' (the save's <save>.off.json beside it); reload: '{"reload":"unload"|"any"|"<chore>"}'; one chore: N/look.play.js '{"key":"haulhay"}'; a picture: N/pic.play.js
