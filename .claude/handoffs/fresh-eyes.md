# Camera and cards #11 (2026-12-29), on fix/fresh-eyes4b. READ FIRST. For whoever comes next

From fix/fresh-eyes3b c75f3d84e with trial/update4c b5ab460 merged in (la-check2, cab-skins2). Scenes, sheets: .claude/handoffs/fresh-eyes4b/ (`mk.sh` makes the .x.js for --do).

## BUG-687, the lens. Each played on trial and on this build; "live" = 3d6f65ad1 played the same
| | cause | cure | live has it |
|---|---|---|---|
| a NetNode | under a porch he counted as indoors, the front he had come out of was "his room's wall": lens drawn in to 0.8 u; going in, no room behind him: up under the ceiling | fcamPorch; fcamLeaveStep goes in and out of the town's rooms along his steps, 2.8 u behind; the sliding doors stay open for the lens (fcamInDoorway) | yes |
| b Kuber | his view went on from where it had itself been last (the kerb he got in at, 285 u off) | js/latrip.js camHad: it goes on from where the trip's view left the lens (Kuber, lift, film shot) | no |
| c helicopter, balloon | faded for his legs, for what is near the lens, and "in a moment" | fcamBeside: a vehicle within 3 u goes only once his head has been hidden 0.4 s; his own is whole as he takes his seat | helicopter yes, balloon no |
| d film camera | the view stood straight behind it | laShotPast (js/lastudio.js): as far round as it takes to see him | yes |
| e platform | strip and coping are meshes of their own | fcamFadeOnIt: what lies or hangs flat on a thing fades with it (the rail bridge's asphalt and lines too) | yes |
| f lift | as b | as b; Tower B up looked at | not seen in numbers |
Numbers: netnode.scene.js, five visits: nearer than 1.6 u 3.6 s -> 0, looking down over 30 degrees 9.0 -> 0.8 s. Ghost at the helicopter 3.4 s -> 0, balloon 3.6 -> 0. His house: down over 30 degrees 2.8 -> 0.4 s (FCAM_TIP 0.55).
- (g) train to LA by the menu's button, second 144: he sits in the picture (train.la.js, seed 7, a picture a second 138 to 153 s): it was gone with #9's lens in the car. The day from the button itself was not played.
- (h) the chair at the ice cream: fcamLowBeside, a thing beside him no higher than his chest does not fade for his legs, hands or back. No fade now (ice.la.js).

## BUG-688, the light. For Jeremiah: for-jeremiah-live-beside-new.jpg (High)
- Black walls: (1) js/look.js, the grading's contrast 1.11 cut all under 5 % to nothing: it has a toe now (LOOK.grade.toe; at night the contrast is under 1, unchanged). (2) js/buildingmodels.js: a file's colours are linear light, taken as the screen's they are darkened twice. Only the very dark ones (under 3 %) are put right (buildingModelDark), so dark paint is a little lighter in the sun too; the light ones keep the look they were approved with. The lens does NOT look for a side away from such a wall: not needed any more, not done.
- Low sun: its mirror image had no ceiling (js/lighting.js keloGlint, KELO_SUN_GLINT 1.0 under 37 degrees of height, as before from 58 on). LA's road paint is dull now (js/lamap.js, 0.88).
- The white-out at home (3908 s, seed 23) was the parked lawn mower: js/surfaces.js surfaceUVs put packed normals back as fractions, all zero. Snow blower and battery too. How it was found: hiding halves of the scene and measuring (in the log of the session; the way is worth keeping).

## Closing checks (against trial/update4c b5ab460)
- Frame times, perf-same.cjs, mean of both orders: High town 0.0, LA street +1.2 (six runs, -4.4 to +5.3), beach -3.5 %; Low town +0.6 (six runs, -4.4 to +3.7), street -1.3, beach -0.7 %.
- --sight, trial / this, head hidden s: home 0.3/0.4, there 0.6/0.5, lift 0.7/0.8 (off the picture 9.1/8.5; his seat see-through 6.8/0, but its back hides his hands 1.0/7.3), palm 0.8/0.7, surf shop 0.5/0.6, wheel 0.6/0.6, walls 2.3/2.3, cafe (rooms1.x.js) 5.5/2.3, jobs1 1.5/1.6. Jumps the same in all. The farmhouse meal was NOT played (meal1.play.js needs more than --do).
- Affected tests 438 files: 8 failures in five files, all stand-ins, mended; those files, the lens's others, bundle-load and guard-names pass. The 438 were not run again. Old save and old farm save from live: 0 page errors, farm differs in nothing. sign-backs: LA only K E L O on the hill; home, and home with the farm, nothing mirrored. Smoke 172 models, 0 page errors, 0 missing. Both builds good. Full npm test NOT run.
- NOT done: point 4, the rest of the two days (seed 7 from 11:55, seed 23 from 9:24).

# Camera and cards #10 (2026-12-29), on fix/fresh-eyes3b

From fix/fresh-eyes2 a6b6cfd79 with trial/update4c 3ccce4289 merged in (no conflicts). Scenes, tools, pictures: .claude/handoffs/fresh-eyes3b/.

## Point 1, the small finds of #9
- BUG-675 cured. `node scripts/sign-backs.cjs _site la|home` lists every painted word that can be seen from behind: mirrored, or gone from behind. LA: 5 mirrored kinds before, 1 after (the letters K E L O on the hill, cut out like the real ones, left); about 17 that vanished from behind, 0 after but CAROUSEL, cured after that run and not counted again. laSignBack (js/latrain.js): signs that hang free say the same words on both sides, the others have a plain back; no new mesh. Home (new game): nothing mirrored; the rows "no back" there are parts of machines' and joined panels, not looked at one by one. NOT run with a built farm. signs-old-over-new.jpg.
- BUG-676 cured as far as seen: the water's reflection asked for a distance that was the mean of a near edge and the far sea (js/look.js, texelFetch now). A faint rest can still be seen at one place. MOST of it was the test's own: play-check draws only every n-th picture, so the picture the water mirrors was 3 s old; at 30 pictures a second the old build shows next to nothing. water-lines.jpg (below left old, below right old at 30 a second, above new).
- BUG-677 NOT cured, an hour spent. Caught at lift.x.js 136.1 s (probe.js, 43 pixels on the cab's wall). They stay with the wall painted flat black, with no AO, bloom, normal map, with every polygonOffset 0, with near 0.02 to 0.3; they go with the sun off, and with all other things hidden; no single thing hidden takes them away. Without 4x smoothing 11 of 43 stay. So single samples of the wall itself are missing and what is behind shines through. A bare page with one near quad does not show it (0 of 6000 pictures). Whether a real graphics card has it cannot be seen here.
- Lifts, way down, and Tower B (up and down) looked at, a picture a second. In the cab all well. CURED: as he stepped out the lens flew through his head and round in front of him; it stays in the cab, goes to its back wall and looks after him until he is through the door (laCabCamAfter, js/latrip.js). Cards: "Taking the lift down Tower B", "Leaving Tower A / B". lift-out-before-over-after.jpg. Left: about 4 s after the door the follow view swings to his side within 0.4 s.

## Point 2, two whole days: HALF DONE. Stopped at this machine's context limit
Every sheet that was made has been looked at (by helpers with brief.md, about 20 sheets each; the worst finds by me in single pictures). finds-raw.md is the whole table, with what I checked and what is unsure. Logs with every second, place and card: day7-log.txt.gz, day23-log.txt.gz.
| day | seen | NOT seen |
|---|---|---|
| seed 7, new game | 7:00 to about 11:55 (0 to 8860 s, sheets 1 to 89), all at home; 0 page errors | 11:55 until he sleeps |
| seed 23, farm built | 7:00 to 9:20 (LA and home again), then stuck (BUG-684) to 10:44; 0 page errors | 9:24 until he sleeps; he had done NO farm work yet |

To go on (never both and tests at once; about 2 s of play a second with pictures, some ten times as fast before --from):
- `node scripts/play-check.cjs --size 480x300 --mode follow --level balanced --day 200 --hour 7 --seed 7 --do .claude/handoffs/fresh-eyes3b/la-on.x.js --sight --big --every 2 --from 8850 --game 30000 --out <dir>`
- seed 23: the same with `--seed 23 --save .claude/handoffs/fresh-eyes3b/farm.json --do .claude/handoffs/fresh-eyes3b/la-on-free.x.js --from 4320` (la-on-free puts him 5 u aside once when he is shut in; NOT seen working yet). With BUG-684 cured use la-on.x.js.
- That the same call with another --from plays the very same day is what play-check promises; not tried over a whole day.
- `python3 sheets.py <dir> <sheets dir> [last]`, feed.sh (paths in it are of the old machine), chk.py for single pictures.

### Worst first (all checked by me in single pictures; NONE cured)
| # | second, seed | place | what | whose |
|---|---|---|---|---|
| 1 | 4208 to 6732, 23 | (185.4,-203.3) | BUG-684: shut in at the helicopter he has just left, 42 minutes, open grass round him | Cab skins #6 |
| 2 | 4110; 3766, 23 | helicopter; balloon | what he gets into is a ghost while he boards it | camera |
| 3 | 2400, 3466 and nearly every visit, 7 | NetNode's door | his head fills the picture, or the lens looks down from the ceiling (3712, seed 23) | camera |
| 4 | 656 (376, 2202, 3204 by the viewers), 23 | out of a Kuber | neither he nor the cab in the picture, about 2 s | camera |
| 5 | 5780, 7890, 3730, 2782, 7; 3702, 23 | garden, NetNode, Storehouse | a wall in black shade fills a third to most of the picture, up to 140 s | camera and light |
| 6 | 2552, 23 | studio | the film camera hides him, 14 s at the longest | camera |
| 7 | 7750, 5780, 2900, 7; 2380, 23 | garden; make-up | "Eating" for 150 s, "Brushing on blush": nothing in his hands | poses |
| 8 | 1056, 2116, 3314, 3908, 3772, 23 | LA and home | the low sun burns sea, crosswalk, cab roof, a third of the picture white | light |
| 9 | 5028, 5144, 7 | freight platform (119,-106) | the platform fades, its yellow edge strips stay and hang in the air | camera |
| 10 | 700, 7; also 4312, 7092 | (-240,-345) | "Needs sturdy shovel to keep digging": there and back 300 m with empty hands; the card also at the computer | card, mind |
| 11 | 7250, 6020, 2130 and more, 7 | NetNode's door | stands 60 to 130 s facing the shut door; in, 6 s on the chair, out, in again | mind |
| 12 | 7420, 4856, 2618, 7 | (-48,-6) | "Looking round the west meadow" on the middle line of a road | mind, card |
| 13 | 36, 23 | (20,-6) | the ladder's end goes through the pickup's bed | carrying |
| 14 | 5860, 7 | NetNode | stands with the chair between his legs | poses |
| 15 | 4698, 7 | (-18,6) | lake water lies over the cafe's paving, he walks in it | ground |
| 16 | 848, 7; 3824, 23 | lake; beach | card says sitting while he stands; flying while he is at the basket on the sand | cards |
| 17 | 3938, 7 | road | the e-scooter stands upright alone beside him | vehicles |
| 18 | 6420, 7 | (-240,-345) | "A close look at the gold vein": green lumps, no gold | ground |
Pictures: sheet-1 to sheet-5 in fresh-eyes3b/.

## Points 3 and 4: NOT begun
Nothing of the table is cured. Not done: the ten --sight scenes, frame times High and Low (js/look.js changes the water's shader), the old save, the full npm test, sign-backs.cjs once more in LA and at home with the farm.

## Tests at the end
472 affected files against trial/update4c: 4445 of 4457; the 12 (four files) lacked laSignBack in their stand-ins, mended, these files with bundle-load, guard-names and the new tests/sign-back.test.js 62 of 62. The 472 were not run again after that. Smoke on the end: 172 models, 0 page errors, 0 missing files. build:site and build:web good.

---

# Camera and cards #9 (2026-12-29), on fix/fresh-eyes2. READ FIRST. For whoever comes next

trial/update4c 8dfbd6ac4 is merged in. Everything on the list of #8 is done but the small point 6.

## Done, and how it was seen
1. BUG-668, the train:
   - Ride there, 142.5 s: NOT to be seen. With the black drawn (there-black.x.js: the black on the game's clock) it is fully black from 134.5 to 142.5 s; at 143.0 s, as it lifts, the car is round him.
   - Sun on the floor in LA's tunnel: the bore (js/lamap.js) throws no shadow. js/latrain.js laTunnelShade/laPlaceShade: a shell round as much of each car as is in the bore, that only throws a shadow.
   - The black wedge: the other car's whole end came up to 0.42 u inside the end wall (54 of 1370 places on the home line, 34 of 328 in LA; the cars turn up to 22 degrees against each other). The bodies end 0.35 sooner where they are coupled (LA_CAR.short), a bellows that bends in place of two stiff boxes (laPlaceBellows). At least 0.35 u clear at every place. Train length, gap, stops, doors, bogies unchanged. (A wider gap was tried first and taken back: the train came too near Valley Station's buffer.)
   - Both rides on the final build, a picture every 0.5 s, all sheets looked at (there 70 to 200 s, home 60 to 176 s; home 0 to 66 s just before the last change to the train's ends). train-final-both-rides.jpg.
2. BUG-670: the post was a spoke of the Ferris wheel; js/surfaces.js took its material for bare steel. Painted white now (js/lacoast.js `frame`, allowed by the coordinator). No glare 110 to 141 s; the coaster's ride looked at too, none. wheel-before-over-after.jpg.

## Beside the trial, play-check --sight, seed 23, hour 10, Medium: head hidden s / lens jumps
| | trial | this |
|---|---|---|
| ride home | 33.5 / 101 | 0.1 / 1 (under the black) |
| ride there | 13.4 / 93 | 0.6 / 1 (under the black) |
| Sky Lounge lift | 40.1 / 82 (off the picture 8.6) | 0.8 / 81 (off the picture 8.9) |
| walk by the palms | 0.7 / 78 | 0.7 / 78 |
| surf shop | 0.5 / 78 | 0.5 / 78 |
| Ferris wheel | 0.6 / 78 | 0.6 / 78 |
| cafe | 1.5 / 67 | 1.5 / 67 |
| find-a-way walls | 2.7 / 79 | 2.3 / 79 |
| farmhouse meal | 2.1 / 145 | 2.1 / 145 |
| workshop jobs1 | 1.5 / 44 | 1.5 / 44 |
The 44 to 145 jumps that both builds share were not looked into. These ten were played before BUG-670's paint.

## Whole frames against the trial (perf-same.cjs, 300 frames, one browser of each, both orders, twice; play_train is new)
| | High | Low |
|---|---|---|
| town | -1.4 % | -0.1 % |
| LA street | +0.9 % | +0.4 % |
| LA street, follow camera (play_la) | +0.4 % | 0.0 % |
| train home | -6.6 % | -4.1 % |
Single runs scatter by up to 4 %. In the train the two builds were 44 to 52 u apart along the line.

## Tests
466 affected files against the trial, bundle-load and guard-names among them: 4236 of 4236. Smoke: 172 models, 0 page errors, 0 missing files. build:site, build:web good. NOT run: the full npm test, an old save (nothing saved was changed).

## Found, not mine, no number
- "LA STATION" on the platform reads mirrored from its back (js/lamap.js; ride home 46 to 55 s, seed 23).
- White hairlines one pixel high at the lens's horizon, single frames, through everything; the old build has them too. Cause not found (it is not one object that could be named).
- Dotted sparkle lines standing upright on the sea, seen from the Ferris wheel (seed 23, 114, 121, 125, 133 and 137 s), with the old steel too.
- Not looked at: the lift's way down, Tower B's lift.

---

# Camera and cards #8 (2026-12-29), on fix/fresh-eyes2. READ FIRST. For whoever comes next

Begun from fix/fresh-eyes ef3b672c7, main 9af136c13 (LA train button) merged in. Scenes and the sheet: .claude/handoffs/fresh-eyes2/ (`node scripts/play-check.cjs --out <dir> --do <scene>.x.js --game 262 --every 0.5 --size 480x300 --hour 10 --seed 23 --day 200 --mode follow --sight`).

## Done, and how it was seen
1. BUG-668, the train (js/latrip.js laRideCamFrame, LA_RIDE_CAM, LA_BOARD_WAY, laDoorsAfterHim). THE LOOK HAS CHANGED: the lens is in the car with him the whole ride, over his shoulder, no longer beside the train. Jeremiah should see train-before-after.jpg. The old lens outside was the cause of all of it: the hill lifted it (only ground), the follow view flew in from it (147 s, and the all-white picture at 162 s in LA; 3012 s of seed 23's day is the same place, that day itself was NOT played again). It goes in and out by the open door behind him; the doors shut once he and the lens are clear. Home's tunnel is black while his car is in the hill (black ordered at 133.8 s, full after 0.7 s, lifted from 142.9 s).
   Ride home and ride there, a picture every 0.5 s, every sheet looked at. After the ride home was played one fault was cured (77.6 s: the lens jumped out as he stepped to a seat on the platform's side); the ride there has such a seat and shows it cured, the ride home was not played again.
2. A wall ahead no longer fades (js/followcam.js fcamFadeStep: the look ahead stops at what is in his way). find-a-way lastreet: solid at 11.2 s.
3. Lift: the lens stands in the cab's corner (laCabCamFrame): 0 s hidden, 0 jumps on the way up; before, 79 jumps and his head hidden 20.5 s in a longer stretch. The way down and Tower B's lift NOT looked at. Surf shop: the lens goes out by the door after him (fcamLeaveStep), 0 s hidden. Palms of LA fade like home's trees (laPalmRows): hidden 0.8 -> 0.4 s in the lastreet scene. The picture at 2460 s itself did not come again in the short scene (palm.x.js), old build or new.
4. BUG-669: a patch of 12 clumps (FLOWER_PATCH, js/sitedata.js), looked at from three sides, about 65 s in all. Played once to its end.

The cause behind several: the orbit controls keep a lens 4 u away (controls.minDistance) and push a nearer one back, through walls. laCamClose() for every close lens of the trip.

## The 128 s of "Arriving in Los Angeles" (asked by the coordinator's other machine)
Not a new game against a farm save: laTrip.overBridge, a coin toss each trip. Straight out 41 s, over the footbridge 129 s; places noted every 5 s, never the same twice. He walks, he waits for nothing.

## NOT done: for Camera #9 (list agreed with the coordinator, 2026-12-29)
1. Ride there, 142.5 s: he sits by the rails with no car round him. By the log it is under the tunnel's black (it lifts from 142.9 s); play-check hides that black unless run with --ui, and its fade runs on real time, not on the play's clock. Not SEEN under the black: check it, or draw the train in that moment too.
2. In the tunnel the car's floor has patches of sunlight while the windows are black (ride there 143 to 145 s; ride home 95.6 to 97.6 s). Not begun.
3. The black wedge through the car's end wall on bends (js/latrain.js; Camera #9 may cure it itself): ride home 94.6 and 126.5 s, ride there 102.5 and 133.5 s, seed 23. It looks like the other car's gangway box (M.under, 0.5 x 1.9); not proven.
4. The ride home once more, a picture every 0.5 s, after the 77.6 s cure (home.x.js).
5. BUG-670 (the burnt-out post by the Ferris wheel, Medium, hour 10); play-check --sight on ten scenes beside the trial; frame times High and Low (laPalmRows adds every LA palm to what fcamRowLook goes through twice a second); smoke; both builds (build:site is good, build:web not run).
6. Small: ride there at 2.0 s the platform hides him about 0.2 s as he turns to go. The lift's way down and Tower B's lift not looked at.
The footbridge stays as often as it is (coordinator).

## Tests
54 files round the camera, LA, bundle-load and guard-names: 591 of 592, the one (follow-tree-fade) lacked a function in its cut-out, passes now. New: tests/train-lens.test.js (3). The other 500 files that affected-tests picks against fix/fresh-eyes: 4328 of 4335 pass (at the head with the mended test). The 7 are all in tests/line-floor1.test.js (pallet truck, pair and tug "in gearDed") and fail the same way, with the same places, on ef3b672c7 without any of this work: not cured, for the owner of the circuit board line.

---

# Camera and cards #7 (2026-12-29), on fix/fresh-eyes. READ FIRST. For whoever comes next

## 1. BUG-646, bursts of shader building
For .claude/tasks.md:
> BUG-646 (fix/fresh-eyes, Camera #7), partly cured:
> - CURED: a picture that stands still 3 to 4 s in the first half minute, now and then; live has it too (3.15 s in its only run there). js/oilchange.js oilStillOn threw four shaders away in the frame they were asked for; the driver then stood still. Shaders thrown away young: 5 of 15 starts before, 0 of 14 after; standstills 2 of 23 short starts before, 0 of 14 after. That these are the freezes Jeremiah means is a guess.
> - CURED: 133 of home's shaders were made for 17 lamps when the train to LA was due, and every picture until the tunnel drew with 15 (js/shaderwarm.js steadyLightsFrame: at home, behind the black, the count grows for lamps that shine, not for all that are shown).
> - LESS AT ONCE: behind the tunnel's black 2 shaders at once, not 8, where the browser builds them side by side (js/latrip.js laPrepareInFrames).
> - NOT BETTER: the bursts at the start and in the tunnel themselves. They are as in live. That they are his 86 % stays a guess.
>
> | Medium, graphics process, % of one core | before | after |
> |---|---|---|
> | station and train: shaders made / seconds over 200 % | 139 / 13 | 9 / 0 |
> | the same at 22 h | 136 / 14 | 9 / 0 |
> | way home: black / shaders | 4.08 s / 32 | 3.37 and 3.25 s / 1 and 2 |
> | first picture shown (2 runs each, final build) | 6.5, 6.6 s | 7.0, 6.6 s |
> | 25 s after it, seconds over 200 % | 12, 13 | 14, 13 (the same) |
> | 25 s after it, longest frame | 3717, 167 ms | 150, 200 ms |
> | tunnel's black (2 runs) / shaders | 15.4, 13.9 s / 149 | 15.6, 13.8 s / 149 |
> | tunnel's black, High | 13.8 s | 14.1 s |
> | tunnel's black, live, one run | 14.0 s, 144 shaders | |

WHAT CAN BE PROVEN HERE AND WHAT NOT
- This Chrome (159, software drawing) does NOT have KHR_parallel_shader_compile. The change from 8 to 2 does nothing here by itself. PAR=1 fakes it: under way at once 10 -> 4, black 10.9 -> 11.2 s, longest frame in the black 167 -> 100 ms, one run each. It shows what the game asks for, not what his driver does.
- One shader alone already keeps nearly 3 cores of this software drawing at work, and the driver goes on for about 5 s after the last one was asked for. So fewer at once cannot be seen to help here; only fewer shaders can.
- TRIED AND TAKEN OUT: after the first picture one new shader at a time instead of three materials: no fewer seconds over 200 %, frames over 100 ms rather more.
- CORRECTION to #5 and #6: their "arriving in LA, 270 to 284 %" was laTripTeleport, which skips the tunnel. No player comes there that way.

FOUND, NOT DONE
- 95 of 486 shaders in a start with a trip are the same text for the graphics card as another one (`TWINS=1`): three.js puts lamps, side and normals into the key of materials that use none of them (basic, points, sprites, shadow depth). They are the short ones, about a seventh of a lit one's text, so little is won; the cure would be a patch in scripts/vendor-three.mjs.
- LA's 102 lit shaders: 39 are home's again for LA's lamp count (8 point, 7 spot).

TOOL: `node scripts/shader-jolts.cjs <site> balanced 4 out.json la` (the real trip, waits until he is there, ends by itself, 2.6 min), `start` (1.2 min). BACK=1 way home, LAMPS=1, HOUR=22, PAR=1, TWINS=1, STALL=1 (what held the page up, and shaders thrown away young), INIT='js'.

## 2. The small things left by #6
- Lathe, whole frames beside trial/update4c d0b976b7, AT=290, 3 browsers each: Low +0.9 % (error 1.0), builds swapped +1.7 % (1.2); Medium +2.2 % (2.0). Nothing over 2 % beyond the error: no cause looked for.
- Sheets of NetNode, flowers, excavator (2nd, 3rd), rides (2nd, 3rd) played again and looked at: nothing wrong with the lens.
- Printing: head hidden 1.1 s in all, 0.6 by the bench. Left.

## 3. NEXT, not begun
1. From LA check #3 (scenes: .claude/handoffs/la-check/ on fix/la-check 9339b5d64). Most important, every trip ends with the train: one all-white picture in the day of seed 23 at 3012 s; train home (home.js, seed 23, hour 10): only ground in the picture at 96 to 99 s, and at 147 s the lens flies from outside the car to the inside.
2. From Find a way #2: `node scripts/find-a-way.cjs --play lastreet --out <dir> --game 45 --every 0.4 --from 9.5 --to 13.5`: at 11.2 s a wall AHEAD of him, not between him and the lens, fades as he walks up to it. Seen there with an older camera; fix/find-a-way is in this branch now, so it can be run here.
3. Sky Lounge lift: only the shaft is seen. Seed 7 at 804 s: seen through the surf shop's window. Seed 23 at 2460 s: a palm fills the picture.

## New finds, no number
- At the wildflowers he stands about 60 s before one small flower.
- Ferris wheel, Medium, hour 10: for about 10 s a post in the sun is burnt out to white.

## 4. Closing checks
On d7abab7ca (trial/update4c a9b7e182 merged in):
- Affected tests against trial/update4c: 81 files passed. The full npm test was NOT run.
- Smoke: 168 models, 0 page errors, 0 missing files. build:site, build:web good.
- Saves made on live 8e6aa1a2 (plain, FARM=whole, IN_LA=1) load with 0 page errors, same facts; the farm's 14 buildings the same.
- The real trip there and back on the final build: 0 page errors; station 9 shaders, black 14.85 s, home 3.25 s.
- One frame of 200 ms once home again (before: 100 ms), one run each: not looked into.
- High was measured before the last merge and before the oil cure, one run each: first picture 6.6 s (before 6.5), black in the tunnel 14.1 s (13.8).

---

# Camera and cards #6 (2026-12-29), on fix/fresh-eyes. For whoever comes next

## 1. THE VEHICLE RULE (BUG-662), done
js/followcam.js, "THE VEHICLE RULE" (fcamHis, fcamHisLook, fcamIsHis, fcamWallNow). What he works at, sits on or rides in never fades, as a whole or in parts: a whole vehicle, a whole machine, what carries him (indoorTrip.into: gondola, carousel, coaster car), or the one mesh under his hips (chair, bench, also a cafe's seats joined into one mesh). Found anew eleven times a second, kept until he walks on (0.9 u).
- Hidden behind it, the lens swings to the best side after 0.4 s (2 s for everything else), at most 0.7 rad a second, ONE swing a work place; a second only after 8 s hidden without a break (my own choice). Hands outside the picture count against a side.
- Another vehicle between the lens and him at his work is a wall too, until the lens has looked round and found no side. NOT while the lens is cut off from him, nor if it had faded while he still walked, nor while the player turns the view.
- When he walks nothing changed.
- Found on the way, there on the live build's rule too: the followed point stopped at the map's border (EXPLORE_BOUNDS) while he rowed on: he was out of the picture 12 s. js/explore.js exploreClampState: while it follows him the borders take him in.
- Tests: tests/follow-his-thing.test.js (5). scripts/play-check.cjs --sight now says hisThingGone (seconds what he works at or sits on is see-through, asked of the drawn material) and handsOffPicture.

Before (a36c892) and after, the same play, seconds what is his was gone / his head hidden / lens jumps:
| | before | after |
|---|---|---|
| garage, MIG weld of the pickup's frame | 195.6 / 0.7 / 0 | 0.4 / 1.4 / 0 |
| dump truck at the diesel pump | 3.7 / 1 / 0 | 0 / 1.3 / 0 |
| excavator, hydraulics on the column lifts | 2.5 / 1.6 / 0 | 0.2 / 1.5 / 0 |
| rowboat out on the lake (this pair before the border cure; with it, in the companion's run, off the picture 0) | 2.6 / 0.1 / 111 (off the picture 12.6) | 0.3 / 0.3 / 111 (off the picture 12.6) |
| LA carousel, Ferris wheel, coaster | 159.7 / 2.1 / 97 (off the picture 3.1) | 0.1 / 3.2 / 97 (off the picture 3.1) |
| LA ice cream table and cafe (before: from 3 s on; after: from 100 s on, the cafe) | 120.9 / 1.1 / 75 (off the picture 1.9) | 0 / 0.7 / 79 (off the picture 1.8); the ice cream table in an earlier run of the same rule: 0 |
| farm shed, greasing | 0 / 4.1 / 0 | 0 / 4.1 / 0 |
| feeding the cattle (only the drive and the hitching of the mixer were seen, not the feeding) | 0 / 0.4 / 0 | 0 / 0.4 / 0 |
| loading bay run | 0 / 0.9 / 0 | 0 / 0.9 / 0 |
| washing the solar panels | 1.4 / 0.3 / 1 | 0.8 / 0.5 / 0 |
| weld job, studio | 0 / 0.6 / 0 | 0 / 0.6 / 0 |
| random: forklift, a pallet | 6.1 / 1.1 / 0 | 0 / 1.7 / 0 |
| random: a garden deed | 0 / 0.1 / 0 | 0 / 0.1 / 0 |
| random: swimming | 0 / 0.1 / 0 | 0 / 0.1 / 0 |
| random: printing | 0 / 0.5 / 0 | 0 / 1.6 / 0 |
| random: wildlife | 0 / 0.3 / 0 | 0 / 0.3 / 0 |
| random: chat with companion | 0 / 0 / 31 (off the picture 3.5) | 0 / 0 / 26 |
| random: flowers | 0.1 / 0.7 / 0 | 0.1 / 0.7 / 0 |
| random: NetNode | 0 / 0.3 / 0 | 0 / 0.3 / 0 |
| random: batch plant | 0 / 0.1 / 0 | 0 / 0.1 / 0 |

Also: the garage job from 540 s to 680 s: weld to its end, helmet on its hook, pickup home: 0 / 0.7 / 0. Plough hitched and put back: 0.2 (his welding pallet later). Coaster alone, all cars solid now: 0 / 2 / 0.
All sheets of the after builds looked at, except NetNode, flowers, and the second sheets of the excavator and the rides. The jumps in the rowboat and in LA are there before and after: the boat's are 0.76 u a frame just over the counter's 0.75 (he turns, the lens swings 24 u out); LA's were not looked into (some are the test putting him from place to place).
"Random" was drawn by a seeded shuffle; four drawn jobs did not start in the test (a machine key that does not exist, no plane, painting not ready, no treat) and others were drawn for them.
A little worse: printing, his head hidden 1.6 s instead of 0.5 (a lamp post and the print bench); the pump 1.3 instead of 1.0; the garage 1.4 instead of 0.7, while the lens comes round.
Hands in a gondola are behind its side for half the ride: he sits in it.

Whole frames, this against a36c892, builds in both orders, taken together (minus: faster), 300 frames, 2 browsers of each:
| | Low | Medium | High |
|---|---|---|---|
| town walk | 0.0 % | +1.5 % (single runs +3.1, +1.4, swapped -0.8) | -2.0 % |
| lathe, AT=290 | +2.0 % (single runs +1.8 and, turned back, +2.1; error 1.3 to 2.4) | not measured | 0.0 % |
| garage weld (new: play_garage) | -2.2 % | -0.8 % | -2.8 % |
The profile of the town walk names no camera function. Measured before the last change (the coaster's cars), which runs only on a ride.
Tests: affected 46 files passed (base a36c892); bundle-load and guard-names 6 of 6; build:site, build:web; smoke 168 models 0 page errors; saves made on live 6a1856e (plain, FARM=whole, IN_LA=1) load with 0 page errors, same facts. NOT run: the full npm test.

## 2. BUG-646: live beside this build is measured, NO cure is built
For .claude/tasks.md:
> BUG-646: his laptop's processor at 86 % after the start. Update 4 against live, one ten-minute run of each (scripts/shader-jolts.cjs, Medium, 4 cores, Chrome drawing in software, draws left out): the same picture. A burst at the start in both, then quiet in both.
> | graphics process, % of one core | live 6a1856e | update 4 (c692de1c7) |
> |---|---|---|
> | first 10 s: mean / highest | 224 / 267 | 250 / 275 |
> | seconds over 200 % in the first 25 s | 10 | 12 |
> | 25 s to 10 min: seconds over 200 % / highest second | 0 / 120 | 0 / 112 |
> | shaders linked in the first 25 s (the script's own count) | 219 | 222 |
> | longest frame in the first 25 s | 1.7 s | 1.2 s |
> So on this measure update 4 is neither clearly better nor worse than what he has: with one run of each, 10 against 12 seconds is not a difference one can build on. That the burst at the start is his 86 % is still a guess: Windows builds shaders through Direct3D, which cannot be seen here.
> Coming into LA was NOT compared: in neither run did he get there in time. From #5's run, this branch only: 270 to 284 % for about 10 s.

FOUND BY READING, not tried:
- LA (js/latrip.js laPrepareInFrames): where the browser builds shaders side by side (KHR_parallel_shader_compile) EIGHT new ones are asked for at once behind the tunnel's black, two while the world is seen. Eight at once may well be every core of a laptop. First try: 2 or 3 there. To be watched: how long the black lasts (the 20 s calmUntil, the train's stop), that nothing shows late. It is LA's file: the coordinator is told in the report, wait for the word.
- Start (js/shaderwarm.js): shaderWarmAsk asks for all that the first picture needs in one go, on purpose (the picture came later otherwise). The rest comes in shaderWarmFrame a few a frame (SHADER_WARM.PER_FRAME). First try: the rest one at a time, only once the driver has the one before. To be watched: what he turns to in the first half minute must not come late.
- Before either: make the plan of shader-jolts.cjs wait until he IS in LA (it goes on by the clock, 60 s, and he was not there yet), and see whether this Chrome has KHR_parallel_shader_compile; if not, the LA change does nothing here and cannot be proven here.
My estimate: the two changes are small; the proof is most of it, each run 10 minutes, before and after, LA with it: about two hours of a machine, near the limit set.

## New finds, no number
- The rowboat turns so that the lens, 24 u out, moves 0.76 u a frame: just over what the counter calls a jump. Looks calm in the pictures.
- While the concrete is weighed at the batch plant the picture is very dark, before and after alike.

---
# Camera and cards #5, second part (2026-12-29), on fix/fresh-eyes. For Camera and cards #6

## NEXT, in this order
1. THE VEHICLE RULE (js/followcam.js). Approved by the coordinator 01:49, NOT begun. Seen (garage-helmet-to-the-weld.jpg, fuel-truck-fades.jpg): the pickup is gone while he puts the chocks and from 140.7 s of the MIG weld on: he welds in the air; the dump truck at the diesel pump is gone 3 times, 2 to 5 s; a trailer before the lens stands there as an orange ghost.
   Why: fcamWorksWith stops at FCAM_WORK_SIZE 6 u, fcamHisMachine asks for a machineKey, a vehicle has neither; one part in the line and fcamFadeThing takes the whole vehicle with it.
   Agreed: at work on foot, what he works at (within 1.5 u and before him, or at his hands) never fades as a whole. The lens takes it for a wall and looks at once for a side where it stands behind or beside him (fcamSightYaw, fcamSightCost, FCAM_SIGHTS and the slow swing are there; now it waits 2 s hidden). No side with room: only the part right at the lens fades.
   Conditions: over the shoulder, no jumps, no zoom pumping, no pendulum: ONE slow swing a work place, then it stays until he walks on; he AND the spot his hands work at are both in the picture; also things over 6 u (lift, silo, combine, train car, boat) if that comes free; a trailer before the lens while he fuels is a wall too; at most 2 % frame time.
   Same rule for what he SITS in or on: carousel horse faded, its harness in the air (LA, seed 23, 792 to 810 s); Ferris wheel gondola fades, the bench stays (846 to 855 s); picture .claude/handoffs/la-check/day-surf-pier.jpg on fix/la-check 98b2f937. A thing fades whole or not at all, and never the one that carries him.
   Play before and after: garage pickup and excavator, fuel, wash, loading, hitching. Ready: `node scripts/play-check.cjs --out o --do .claude/handoffs/fresh-eyes5/garage-body-job.js --hour 10 --day 200 --from 96 --game 150 --every 3.4 --sight`, the same with fuel-truck.js --from 30 --game 110 (log.txt says VEH ... FADED). mkdo.cjs <prep> '<js>' makes such a file with prepare() in front.
2. BUG-646, write it up in .claude/tasks.md from below, then what is open there.

## Done since 0ed38768b
- Part 4 (looks), plant dust over its bins: see below.
- Helmet in the garage: off the hook at 114.8 s (125 before). The raised four-post lift's crossbeam stood at his chest and the hall's planner did not know it: hallLiftBeamCircles (js/garagehall.js). Cards: Going for my welding helmet / Putting it on (before the hook) / Back to the cracked frame; for the lathe's face shield the same words. The last card and the lathe were not played.
- LA's people do not fade (skinned meshes are left out), and hardly ever cover him: 0.3 s in 328 s and 2185 u on foot (Hollywood Blvd, beach, pier; control 5 of 5 s). Left as it is, agreed. Standing long among people: not played.

## BUG-646, what is measured and what is a guess
`node scripts/shader-jolts.cjs _site balanced 10 out.json`, one run of ten minutes, real time, Medium, winter; shader-jolts-10-minutes.txt. Here Chrome draws in software, on 4 cores, and the draws themselves are left out: the numbers say WHEN there is work, not how much on his laptop.
MEASURED: programs linked: 202 in the first 25 s; then the whole valley (town, NetNode, a machine job, dusk, night, snow) 38 in 4 1/2 minutes, 23 of them in the first 20 s; into LA about 115 in 10 s. The graphics process: usual 76 % of a core; at the start and as he comes into LA 270 to 284 % for about 10 s, longest frame there 2.6 s. Programs go with its load (0.60), shapes sent (0.13), pictures (-0.01) and uniform calls (-0.45) do not.
SO: shaders built in play are few in the valley and many on arriving in LA. The lens at rest sending the lamps anew (cured by #4) is not backed as the cause: no run with and without that cure was made on this probe, though.
GUESS: his jump to 86 % after the start is a burst of shaders being built, on all cores at once. Windows builds them through Direct3D, which this machine cannot show.
NOT DONE: the farm and quarry part of the run (he was still on his way home from LA), live beside this build, any cure. An idea without loss of quality, not tried: LA's programs asked for a few at a time while he rides the train.
The trial's "108 MB of shapes in a second" was a fault of the counter, cured.

## Tests and frame times
On e74119dc6 (only notes after it): affected against 0ed38768b 89 files, 1053 checks, 0 failures; bundle-load and guard-names by hand 6 of 6; build:site, build:web; smoke 168 models, 0 page errors. NOT run on it: the full npm test, old saves, whole frames (they were run on 0ed38768b, first part).
The Low town walk with +3.2 % is settled: he on a fixed line in both builds (perf-same.cjs townrail), 0ed38768b against 5cb313d2d, both ways twice: +0.5, -0.5, +0.1, +0.7, together about +0.2 %.

---
# Camera and cards #5 (2026-12-28/29), on fix/fresh-eyes, first part

fix/fresh-eyes3 merged at 2a14583d1 (one conflict, in GEMINI.md, both kept). No PR, nothing from b335b064. Pictures: fresh-eyes5/.

1. LENS (js/followcam.js). Test for #4's line (his trail not nearer than 6 u while he drives; the old line fails it at 1.5 u). The hall's helmet walk was worse than noted: at 107 and 112 s of the frame repair he passes his own lens at 0.3 u, the view swings up to 0.74 rad in a frame. Now on foot the lens goes round him at 1 u (FCAM_PAST), and the picture turns at most 4.5 rad a second (FCAM_SWING; the player's hand and a cut are free). Played again: 0 jumps, he is never nearer than 1.1 u in the trace. The later walk at 569.9 s was not played (another run, other times).
2. CARDS. a) Every look-up at NetNode says "Going to NetNode" first (walkThere, keloToNetNode in js/scene.js; a test finds one that forgets), "Logged on..." comes there: seen live for browseInternet, the others by the same code. b) keloStepAt goes on when its words come back after a gate or the snow. "Opening the gate" stayed when the snow began over it and it ended first (keloAsideOver / keloAsideUnder): by test, the gate itself seen live, both at once not. c) snow he knows: 20 minutes. d) At the gold vein the drill in his fist hung beside his leg and touched nothing: he crouches and looks now, true words. e) the stray thought only while he is free.
3. FARM ORDERS. On the counter, through a gap in the grille (two bars out), what is too big for it on the floor as before: seen (crate-on-the-counter.jpg). Several go in one walk up to 25 kg, flour only with flour: two played, $73. Dropped hay and beef: no money, goods, mood or word (test). The green wall at the packing shed was seen on a branch without Camera #1's cure; here the lens came in with him. In the cooler it stood 4 s before the shut door, now 1.6 s, then one cut (FCAM_SHUT_S).

Tests (the card helper moved to js/agent.js: the farm's tests load no scene.js and hung): affected against df6f065 532 files, 5383 checks, 0 failures; bundle-load and guard-names by hand 6 of 6 (the picker misses them). build:site, build:web, smoke 168 models 0 page errors. Saves made on live 58092d4 (plain, FARM=whole, IN_LA=1): 0 page errors, same facts. NOT run: the full npm test.
Whole frames against 5cb313d2d (perf-same.cjs, 400 frames, 3 browsers of each; second number the builds swapped, turned back):
| | Low | High |
|---|---|---|
| town walk | +0.9 (0.3), +1.7 (0.7), +0.3 (1.2) | -1.1 (1.1), -0.1 (1.2) |
| lathe, AT=290 | +0.5 (0.5), -2.7 (0.3) | +0.2 (0.7), 0.0 (0.9) |
One more Low town run said +3.2 (1.0), he 31 u apart in the two builds: not counted. The town walk's camera stands still; the lathe has the follow camera.

4. LOOKS, follow camera, all looked at. The wave: pushes up, stands, carves, off the back, paddles in; he is in all 16 pictures, lens at least 1.9 u over the water, at most 0.30 u a frame, 0 page errors (surf-ride-standing.jpg). Portal: grey stone, good by day and evening (portal-day-evening.jpg). Plant dust at 0.42: only a faint wisp, day and evening, one hardly sees it (plant-dust-on-left-off-right.jpg); left as it is. Cured there: started before the plant's model was loaded it stayed over the plant's middle until the plant stopped (js/realism.js, test).
   Cost, the same page with and without (cost-of-one-thing.cjs, pictures not drawn, High): dust +0.5 % (1.3), 1 draw; portal 0.16 to 0.24 ms, 10 draws more, 5 % of that nearly empty 4 ms view, by my reckoning 1 to 2 % of a real 13 to 15 ms frame. NOT measured against live as whole frames (live has a simpler arch there, two meshes). Low has no portal, there and on live. The quarry crusher's own dust was not looked at.

NOT done yet: 5 (BUG-646: scripts/shader-jolts.cjs is written, never run).

---
# Camera and cards #4 (2026-12-28), on fix/fresh-eyes. READ FIRST

Items 1 to 4 done, code at 882f1bcfe. No PR, nothing from b335b064.

1. THE LATHE. Cause: the lens at rest never stood still. Where he ended up after putting the shield on (1 cm from where he stands without it) the follow camera's place changed by its last digit (7e-15 u), in one run in 35 of 119 frames, in another in all 119; each time the renderer took it for another view and sent every lamp anew (uniform3f 107 a frame without the shield, 380 and 797 with it, 90 now). It is chance by his place, so any still scene could have it. Cure: js/followcam.js fcamPut, FCAM_REST 1e-6 u.
   Whole frames against c6b98d4, AT=290, 600 frames (Low) and 400 (High), three browsers of each, then the builds swapped:
   | | this against c6b98d4 | swapped, turned back | together |
   |---|---|---|---|
   | Low | -0.2 % (0.8) | +2.1 (1.0) | about +1.0 (it was +3.4 to +7.3) |
   | High | +2.0 (0.9) | +1.8 (1.1) | about +1.9, 0.24 to 0.28 ms a frame: under 2 %, but the error reaches over it |
   Balanced, and the other scenes: not measured again.
2. Played again with the cured tool, the build before Camera #1 (74984ff89) too:
   - BUG-647, the excavator: REAL. Off the seat the machine was a thing in the way at once: the lens came in through it and all of it faded. Now it stays his (fcamRide) until he is down, seen from the door's side; 0 lens jumps. excavator-before-over-after.jpg. By the same code for all that is climbed out of by the 'drive' clip; only the excavator was played.
   - Milk house door: REAL in 74984ff89, there the whole picture for a minute; gone here, cured by Camera #1. milk-house-old-build-over-new.jpg.
   - Feed mixer: a ghost: it stays in the picture in 74984ff89 as well.
   - A second ghost of play-check cured: the picture's own frame was left out of --sight, two frames were taken for one jump of 0.8 u. The two lens jumps in the mixer drive (item 5) were that: 0 now.
3. Garage, welder's helmet off: seen live, garage-helmet-off.jpg. Card: words stay through a numbered step (1 of 4, 2 of 4) and while he hangs the gear up; seen live. "Going to the spool", then "Picking up" once he is there: seen live. Steps without words of their own (Taking the chocks away, Reversing) show the title and no spoken line.
4. Farm lane: the dark strip was a flaw of the test: prepare('farm') puts the farm up after the roads are laid. In a saved game it is not there. What was there: the road's wheel strips and shoulders ended dead in a line across; they now go over into the lane. farm-lane-join-before-over-after.jpg. Look at farm ground only in a loaded save: look.cjs takes SAVE=<json> now (play-check --keep makes one).

Tests: affected sets, 35 + 45 + 138 files, all passed (the full npm test NOT run). On 882f1bcfe: build:site, build:web, smoke 168 models 0 page errors. Loaded with 0 page errors and the same facts as on main 7c24541: a save made on main with money, LA and vehicles; summer-27.0; winter-22.5; a full farm.

New finds, no number: (1) the hall's helmet walk, two quick turns of the view of 0.21 rad a frame at 569.9 s of the pickup's frame repair (g: prepare, garage body job, --hour 10 --day 200). (2) When he is busy a stray thought ("I wonder what the valley looks like...") takes the card's empty spoken line.

## Second part, after 5cb313d2d, for a later join
- Lens while he backs into a bay (js/followcam.js, one line in fcamLensStep): shut off by a wall it followed his own trail to 1.5 u from him, through the mixer's drum, and swung 0.6 rad a frame there. Driving, no step of his trail nearer than 6 u (or half the view's distance) counts now. Played again: 0 lens jumps, mixer-into-its-bay-after.jpg (at 228 s it is still close, about a second). Setup: mixer-practice.js with --save of a farm game, --hour 11 --day 200, from 218 s. No test of its own.
- Practice: the grain truck drove a real round (355 u, furthest 83, home within 2.9 u); the mixer too (817 u, home within 3.2). TRACTOR AND COMBINE CANNOT BE PLAYED: neither is in skillCandidates (js/skills.js SKILL_WORDS has no word for their kinds), so he never practises them. The grain truck shares its skill with the dump truck.
- Surf in the water: 70 s from the beach through the white water to the wave (LEVEL=fast, scripts/la-surf-ride.cjs), surf-in-the-water.jpg: he is in the picture in all 18, the lens at least 2.25 u over the water, at most 0.38 u a frame. Standing up and riding: NOT played.

New find for Driving: the mixer's way home from (210,-21) to (183,-59) took 190 s in loops past x 298 and x 132 (mixer-practice.js).

NOT done: the ride on the board standing, the portal's stone, the dust at 0.42, the frame time of both.

---
# Camera and cards #3 (2026-12-28), on fix/fresh-eyes. READ FIRST

origin/main 7c24541 merged (camera cure BUG-645). Nothing from b335b064. No PR.

## Done, and how it was seen
1. SAFETY GEAR (js/facegear.js, now in index.html). Clear face shield (face_shield.py, needs python3-numpy for Blender; LICENSES.md) on its post by the lathe (north 3), his welding helmet on a post by the robot cell and on one at the garage hall's back wall. He takes it with his hands, wears it, lowers it, hangs it back; the gear hangs there only when he owns one.
   - Played: lathe job on -> down -> off -> hook; robot cell the same (twice, the second at the post's new place); garage weld on the four-post lift and on the column lifts: helmet on and down, the play ended before he took it off there. 0 jumps, 0 page errors.
   - All 30 skins, both things, put on and hung up once each: `node scripts/face-gear.cjs <out> shield|hood all`. Palms at most 18.2 cm (shield) and 15.7 cm (helmet) off the thing itself (Dragon, then Lightning Bot), others under 13.5; back on its hook to 0.0 cm. Measured to the exact grip mark Lightning Bot is 24 to 30 cm off, as at the Studio's own hook. Pictures: gear-shield-30-skins.jpg, gear-helmet-30-skins.jpg, gear-before-after.jpg.
   - On the way Classic 0.0 cm into his head. Sunflower and Black Hole 14 to 16 cm by the number: seen on the pictures it is the headband through the leaves / spikes BEHIND the head. The Wizard's beard comes out under the visor and the helmet. Not cured.
   - Snap cured for the Studio's hood too: his glances (up to 50 degrees aside) came on top of the pose and the hood sprang 22 cm in a frame (6.6 -> 1.2 m/s). js/weldhood.js weldHoodMove.still.
   - The robot cell's post first stood in the delivery truck's lane and in the gas bottles (tests/line-floor1.test.js found it); moved to (0.1, -1.2).
2. WORDS. Respirator, safety glasses, ear defenders, didymium glasses are off the cards (nothing real is worn there). "Helmet down" in the garage is true now. tests/face-gear.test.js reads every script for such words; on the old code it names 14 lines and more. Not looked at by it: LA files, js/welding.js and js/farmweld.js (his hood really goes on there).
3. From the list: a step's words end with the step, 8 s at least (tripMood; seen live: the card is empty after it); "Going to the spool" until he is there (NOT seen live); driving practice goes 30 to 90 units to a pad or road the planner says it can reach. Played: pickup 153 u driven, dump truck 233, bulldozer 96, grader 252, all home within 3.3 u (before 5 to 20 u). Farm lane: the roads' gravel (farm-lane-after.jpg); a darker strip with a straight edge is still there where it climbs from Farm Road.

## Whole frames against c6b98d4 (scripts/perf-same.cjs, play_cell is new, AT=<second> holds both to one moment)
| | High | Low |
|---|---|---|
| robot cell | -1.9 % (0.9) | -0.8 (1.9) |
| lathe | +1.9 (0.7), before the visor's cure | **+3.4 (2.1), +4.4 (0.8), +6.1 (0.6), +4.9 (1.5), +7.3 (1.2); the builds swapped round: 6.0 (1.7)** |
THE LATHE ON LOW IS OVER 2 %, CAUSE NOT FOUND. Known: old -> main's merge -0.6 (1.7); merge -> this build with faceGearOn switched off -0.1 (1.2): it is the wearing. Put on and settled off again before measuring: still +2.2 (0.7). In one page, hiding the worn shield 0.4 (0.6), the post 0.2 (0.7), weldHoodFrame off 0.7 (0.8): nothing. Not it: the lens (4 cm apart in both), the time of day, the visor drawn twice (true, cured with forceSinglePass, no gain in the number). Not tried: whether hot functions get slower for good after faceGearCarry (new shapes on Object3D / userData, cloned meshes), leaving out gloveAt, or weldHoodMove without a clone.

## Tests
Affected against c6b98d4: 255 files, only line-floor1 failed, cured. After the last change to the code 150 files reached by weldhood, facegear, farmland, skills, basements: all passed; line-floor1, garage-hall, north-rows, face-gear 37 of 37. On bce8a060: build:site, build:web, smoke 168 models, 0 page errors. NOT run: the full npm test, an old save.

## NOT done, in this order
1. The lathe on Low (above).
2. Farm vehicles' practice (grain truck, tractor, combine): the field road is in practicePlace, never played.
3. Portal's stone and the dust at 0.42: not looked at, frame time not measured. The two lens jumps in the mixer drive (`play-check --part farmday1 --from 441 --to 497 --game 720 --sight`). The camera at the surf in the water (setup: scripts/la-surf-ride.cjs).
4. The spool's card live; taking the helmet off in the garage live; the strip on the farm lane.

New finds, no number: after "Rolling column lift 2 of 4" the card is empty for a while (the words are over after 8 s, the step goes on under a new title).

---
# Camera and cards #2 (2026-12-28), on fix/fresh-eyes. READ FIRST

FIRST PART, code at ac71153575: item 1 done, with one number over the limit (lathe on Low, below).
Whole frames against 74984ff89, the real job with the game's own follow camera (`LOG=1 node scripts/perf-same.cjs <A> <B> fast|high play_weld|play_lathe|play_farm|play_la 600 2`, one area a call, nothing else running):
| | High | Low |
|---|---|---|
| floor weld | +1.7 % (+/- 0.8), before the cure, not measured again | +4.7 (2.4) -> +1.8 (1.0) after it, three browsers of each |
| lathe | +1.9 (1.7) | **+4.0 (0.6)**; held to the old view -0.4 (1.7) |
| farm yard | +0.1 (0.5) | +1.0 (1.9) |
| LA street | +0.7 (1.4) | +0.1 (0.4) |
Cure: fcamWorksWith asks last which machine a mesh belongs to. The lathe on Low is over 2 %: the camera's own code costs the same (1.17 and 1.16 ms, profiled), the view that shows his hands looks at another side of the woodshop, which takes longer to draw. The coordinator decides. Same view: INB='{ const f = fcamSightYaw; fcamSightYaw = (V, dt) => { f(V, dt); return null; }; }' (and fcamWorkSide for the weld).
Tests: the whole affected set once on 717f77f: two failed (a wall clock in the robot cell's longer look; the test that forbade the words "Helmet down"), both cured; then the 84 files js/machines.js reaches (811 of 812), the last one cured (its exception named the replaced words) and run with the card test, 4 of 4. NOT the whole set again. Smoke 168 models, 0 page errors, on ac71153; build:site on ac71153, build:web on 717f77f.
Robot cell played: he watches about 12 s (was 2.5) and leaves, no jump, no page error. He wears no helmet there yet, no card says so.

SAFETY GEAR, begun, NOT loaded by index.html, never run: js/facegear.js. The welding hood's own movement (weldHoodCarry) with another hood swapped in: a post with a hook, faceGearOn / faceGearDown / faceGearOff(ctx, ...), fit by SKIN_WELD_HOOD. Calls are already in js/additive.js (ded) and js/woodshop.js (woodTurnBowl), behind `typeof faceGearOn === 'function'`. To do:
1. Build the shield: `blender -b -P tools/blender/workshop/face_shield.py` (written, never run; it runs parts of weld_hood.py); look at it; LICENSES.md.
2. Places for the posts gearDed (Workshop 1, near the cell's stand 0.16,-3.3) and gearLathe (north 3): `at` is 0,0 for now. Then the layout tests (north-rows, shopvisit-areas).
3. `<script src="./js/facegear.js">` after workgloves.js in index.html; affected tests; a test of its own.
4. Look: gloveAt's new fifth argument (how far off he may stand) is 1.6 for the post; the shell mesh `hood_lens` must stay clear (material name /clear/); hats and horns go by weldRig.hood (skinHeadwear); cut short: faceGearSettle.
5. Pictures front and side, Classic, largest and smallest head; scripts/skin-hood.cjs for all 30.
Glasses: js/metalbench.js has real ones he puts on at the wood bench (metalGlassesGo); METAL_FACE is one place for every skin, whether they fit the other 29 was not looked at. Use these for js/cnc.js 829 and 1381, js/woodshop.js "Ear defenders, safety glasses" (1630, ear defenders are not worn either) and, tinted, js/glassstudio.js 925. Respirators (js/additive.js): nitrileFor / nitrileDone already stand round each powder step, that is where it goes on and off; else take the words off.
Items 3 to 5 (spool, bevel in the lift, driving practice, farm lane, portal and dust, lens jumps in the mixer drive, surf in the water): NOT begun.

---
# Camera and cards #1 (2026-12-28), on fix/fresh-eyes over trial/update4c 74984ff89. READ FIRST

DONE
1. Follow camera (js/followcam.js). Measured with `scripts/play-check.cjs ... --sight` (ten looks a second, rays against the whole scene; sight.json says when, by what and why). Seconds, before -> after:
   | scene | head hidden | hands behind his back or a thing | jumps |
   |---|---|---|---|
   | milk house (44 to 120 s) | 59 of 60 -> 2.6 of 70 | 53 hidden -> 0 hidden, 4 behind his back | 0 -> 0 |
   | floor weld (from 200, after from 190) | 0 -> 0 | 73 -> 0 | 0 -> 0 |
   | bench weld | 0 -> 0 | 0.3 -> 0.3 | 0 -> 0 |
   | lathe (woodturning) | 1.9 -> 1.9 | 109 -> 3.4 | 0 -> 0 |
   | woodshop | 1.8 -> 1.9 | 4.9 -> 5.4 | 0 -> 0 |
   | glass studio | 1.4 -> 1.2 | 12.4 -> 10.7 | 9 -> 9 |
   | mixer (441 to 497 s) | 0 -> 0 | | 0 -> 2 (0.8 u in a frame, not looked into; he drove another line) |
   | drive1 | 12.5 -> 12.4 | | 93 -> 93 (the part puts him elsewhere) |
   What changed: a door's leaf always fades; what he tows never does (fcamTowed); welding is work (fcamAtWork); the weld is seen from the open side; both hands or head hidden 2 s: the view swings at 0.7 rad/s (fcamSightYaw).
   The camera code's own time, two runs each, ms a frame: lathe 0.61 and 0.89 -> 0.54 and 0.57; floor weld 0.88 and 0.83 -> 1.06 and 1.06. WHOLE frames and the graphics levels were NOT compared.
   Surfing: that run (lado-coast-pacificSurf) ended in the board shop; the view in the water was NOT played.
2. Cards, part of it: keloStepAt (js/scene.js) says "Going to ..." until he is there; used for the e-scooter's cable (seen live) and the preflight (not played). After a seam "Part 2 of 5 is on" (seen live). No empty quotes (js/main.js, js/lasurfer.js; by test only). The first part "onto the floor pallet". The welding helmet hangs on its hook from the start and he takes it from there (seen live: weld-card-and-hook.jpg); the way with a helmet from the Storehouse (weldHoodToHook) was not played.
   Pictures: camera-before-over-after.jpg, weld-card-and-hook.jpg.

TESTS: test:affected --base 74984ff89 picked 481 files: two failed (the plain clock in fcamSightYaw, the cut-out code in la-boards), both cured; after that only the files that read followcam, welding, scene or main were run again (721 of 721), NOT all 481. Smoke: 168 real models, 0 page errors. build:site and build:web run. Lathe, floor weld and milk house played again on the last code.

OPEN, in this order
- DED cell: he wears NO helmet yet, only the untrue words are gone. Way: weldRig.away (js/farmweld.js farmWeldAway, farmWeldAt, weldHoodCarry(1 / -1)) lets the hood hang and be put on anywhere: a hook at the cell. He does about 3 s there and leaves: let him watch the start first.
- Lathe: "Face shield down" still said, none worn. Way: a clear shield with the hood's node names (hood_gear, hood_shell, hood_lens, the marks; tools/blender/workshop/weld_hood.py) goes on by the same movement and by each skin's `hood` size. Then all 30 skins: scripts/skin-hood.cjs.
- Said and never worn (found by a text search, not a full list): "Respirator on" js/additive.js 1630, 1636, 1637, 1680, 1687, 1688, 1852, 2066, 2067; "Safety glasses on" js/cnc.js 1381; "Didymium glasses" js/glassstudio.js 925. Gloves are really put on (nitrile, heat, cut, leather). Ear defenders and aprons: only searched for by "on/down" words.
- "Picking up the spool" is said while he still walks to it, about 10 s. "Bevel rubbing" in the lift.
- Item 3 (practising driving a real short round, js/skills.js practiseSkill line 125), item 4 (farm lane from (306,-25)), item 5 (portal's stone, dust, frame time of both): NOT begun.
- Then test:affected --base, smoke, both builds.
Do-files for play-check: prepare() of scripts/all-jobs-list.cjs in front of the call, e.g. makerWeldRun or runMachineJob("woodturning", {}); "lathe" is no key.

---
Follow GEMINI.md sections 3 to 5. fix/fresh-eyes (Fresh eyes #1, 2026-12-28), on trial/update4c 0987489fd + fix/quarry-shift2 7e0f4274e (merged in for js/softdust.js). No PR.

All played with the follow camera. PC = `node scripts/play-check.cjs --out o`. "Prepared" = first `prepare('')` or `prepare('farm')` of scripts/all-jobs-list.cjs, then the call named. Live = 7646c03fc. Pictures: fresh-eyes/.

## Grade 1 (he will notice at once)
| place, moment | what is seen | again | live |
|---|---|---|---|
| Milk house, bottling milk, he at (419.8,-100.4), (419.4,-97.3) | the grey door leaf fills the screen over 60 s, he is not seen (milk-door.jpg) | PC --part jobmilk --seed 11 --every 5 --from 44 --to 120; seeds 7 and 11 | not played |
| Farm, "Driving the mixer to the mill", (367,-162) to (349,-164) | the blue feed mixer is gone behind the tractor for about 12 s (456 to 468 s), a grey plate stands there, then it is back (mixer-gone.jpg). Cause not traced; the camera's fading is a guess | PC --part farmday1 --every 3 --from 441 --to 497 --game 720; twice | not played |
| Workshop, welding a stool on the floor pallet, (54.3,-21.1) | the plasma table's red beam stands before his head and hands for the whole 80 s of a seam (weld-gantry.jpg) | prepared, makerWeldRun({ make: "stool", product: "A welded steel stool", metal: "steel" }), --hour 9 --day 200, from 196 s | the same |
| DED robot cell | the card says "Helmet down. That arc is bright." from the way to the e-scooter on; no helmet is put on; at the cell he does about 3 s of work, his back to us (robot-cell.jpg) | prepared, runMachineJob("ded", {}), --hour 10 --day 200 | the same text and steps |
| "Practising driving the ... (run 1 of 2)" | gets in, hardly drives, "That was hard, but I did it!": grain truck 5 u in all, bulldozer 10, pickup 20. A run 2 never shows: the way home is the second | prepared 'farm', practiseSkill(...) of each | the same: 5, bulldozer 1 (gave up), 15 |
| Farm lane, (306,-25) through the gate into the yard | a smooth plain sheet, no gravel in it, with a hard edge against the real gravel (farm-lane-new-over-live.jpg, upper half new) | fresh-eyes/look.cjs | the same |

## Grade 2 (on a closer look)
- LA, swimming in the surf: the card shows empty quotes ("") under "Swimming out through the surf" and "Waiting for white water" (js/lasurfer.js sets speechBubble = '', line 671; also line 575 "Paddling out"). surf-card.jpg. "Standing up in the shallows" and "Here it comes, riding it in!" stay on the card all the way up the beach. Live not played.
- Lathe: "Face shield down", none on him. "Bevel rubbing, long curls of cherry flying off" stays while he rides the lift (live too).
- The card is ahead of him: "Unplugging the e-scooter" from 12 to 48 s while he runs 120 u to it; "Preflight walk-around" 130 u from the balloon; "MIG welding part 2 of 5, 1 min left" while he fetches part 3; "The first part off the stock and onto the table" when it goes on the floor pallet.
- To the Workshop he runs past it (51.7,-33) to the e-scooter 45 u on, and rides 35 u back. Live not compared.
- Yo-yo: he stands ankle-deep in the lake at (4.3,13.9) for about 165 s, card "Tricks", and does the same at 22:30 in the dark. Live the same place and time. PC --save .claude/handoffs/fix-new-game3/summer-27.0.json --hour 9
- Late December stays full night until after 8:20, first light about 8:40 (reckoned for Kelowna the sun is up about 8:00). Live the same.
- Town, by the Vehicle Yard sign (20,2): a smeared grey patch with a ragged edge between lawn, gravel and concrete. Live the same.
- "Rolling the grain": about 30 s in the tractor's seat, nothing seen to move.
- Parking the grain truck, 234 s of farmday1: one picture straight down on his head. Seen once.

## Grade 3, or not sure
- Packing eggs: a red-brown dot under the table's edge beside his knee for 12 s and more; an egg in the air or on the lower shelf, not settled. PC --part coopeggs --cam 2.4,1.6,-1.6 --from 120 --to 150
- The way to the packing shed: a dark wall fills the screen for under 3 s at (342,-138).
- The welding helmet waits on the bare floor by the wall.
- Lift from floor 3: one picture of only a white wall at 376 s; not there when played again.

## Cured here (tests/fresh-eyes.test.js)
- Old mine portal (js/nextgen-world.js, tools/blender/buildings/mine_portal.py): stood on the ground's formula, one leg in the air. Now a timbered, planked-up portal placed on the DRAWN ground, looked at again when the pit changes. portal-before.jpg, portal-after.jpg (after it only the stones' colour was changed, greyer: not looked at again).
- Dust over a running plant (js/realism.js): soft puffs over the feed bins. Looked at with 0.3 thickness; now 0.42, not looked at again.
- Tests: 76 affected files passed before that last change; after it only fresh-eyes and solid (37 of 37).
- Cost, by its own clock: dust 2 µs a frame, one draw; looking for the portal's place 0.35 ms once, 2.9 ms every 8 s while there is no place for it. Whole frames (the 2 % rule) were NOT compared; the portal is 2,968 triangles in 5 materials.

## Watched, and not
Watched: bench weld, a small star at the table, DED cell, lathe; about 10 clock minutes each from 8:00 and 13:00 (new game, winter), 9:00 summer save, 9:00 winter save, 7 minutes at 22:30; pickup, dump truck and e-scooter out and home; farm morning, breakfast, milk house, eggs; LA swim. No page error in any run. Not every sheet was opened.
NOT done: a whole day of either game; a third tool job; surfing on the BOARD (laGoSurfing swam: he had none); LA streets (the part ended with him standing at the station); the signs and section words from near (looked at only as they came by: nothing wrong seen; the numbers say 171 signs, none unlit, and the ones it calls hidden are machine plates behind their far stand-ins); a comparison with live where it says so.
fresh-eyes/look.cjs <site> <out.jpg> <setup.js|-> <views.js>: fixed views on one sheet. It leaves the game's own camera where it is, so buildings far from Kelo are not drawn: put him there first.
