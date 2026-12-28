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
12. A cow before him: round her side (11 to 2.3 cm). Packing shed's door 15 cm farther (5 to 2.3 cm).
13. Hen house: fewer kinds of surface (farmInOdd, farm2OneSheet), farmBuiltAt instead of farmState() in every picture.
## Checked
Reload once in each season and with one cow off the trailer: goes on, 6 cattle, 30 hens, 0 page errors. Touches TOL=2: summer day 2.3 cm, winter day 4.7 cm at the farmhouse's outside (as before) and 5 cm in his town house, harvest 0. Frame time, winter night, against live (N/../perf-same): hen house High +1.5 (0.8), Balanced +0.9 (1.0), Low -1.0 %; yard -10 to -13, pasture -13 to -16 % Balanced. The hen house was measured before cures 8 to 11.
Affected tests with base 50b0834b6: 1915 of 1915 (156 files). Smoke 168 models, 0 page errors, 0 local 4xx; both builds.
## Open
- "round: farm tractor with disc" of the every-job check does not get there, before these changes neither. The canola ripens dark red (as it was). His first move down onto a chair: thigh 7 cm in its seat for half a second.
- Measuring trap: with nothing drawn the things' matrices stand still unless scene.updateMatrixWorld() runs (N/play.cjs does it now): tractors then "stand in" the tool they have just set down.
## Commands (S=<scratch>)
S=$S N/year.sh <site> <save.json> <name> '{"days":60,"quick":3}' (the save's <save>.off.json beside it); reload: '{"reload":"unload"|"any"|"<chore>"}'; one chore: N/look.play.js '{"key":"haulhay"}'; a picture: N/pic.play.js
