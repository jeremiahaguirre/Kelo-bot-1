# fix/la-station5: LA Station (LA station #10 -> #11), NOT live. Sheet 6 sent to the coordinator; gates of READY 3 half done
Base fix/la-station4 813e96f. The parts below are older; where they differ, this holds.

## Done
- **The good bake** (SIZE=2560 SPP=160, 42 minutes) with every cure: bronze edges without a buried side (`rim`; rails and posts take the floor's light a step in, o['by']), walls that meet in the north-east corner, platform lamps as strips of light (AREA), the mezzanine stair's string down to the floor (mezz.py `band`), benches of a wood of their own (`seat`), softer stone joints. Held by tests/la-station-look.test.js.
- **After the bake** tools/blender/la-station/after.py (inside.py runs it last; by hand `python3 -I tools/blender/la-station/after.py /tmp [--car]`, needs /tmp/station-day.npy and -night.npy of the bake, which die with the machine): specks on narrow bronze, the handrails' ends, the benches' backs, and (`--car`, ONLY for this bake) black lines on the floor by the front door: the lift's car stood there in the bake. inside.py now leaves car and leaves out. The round mirror pictures still show that car, small (not cured).
- **Steel**: outside exactly the approved colours; in the hall and under the platforms' roofs darker by the shader (js/lastation.js laStationCoatShader, attribute rm.z). Coordinator, after Jeremiah's drawing: violet-grey, never neutral grey.
- **Mirrors**: the penthouse's cure (dc94ea9bf3) in js/labaked.js: laBakedSeen, laBakedRound and the lines that call them, word for word; `look` handed over in js/lastationin.js.
- **Speed**: laStationInLevel (the level's own rule for slant, at least 2, and no relief on Low), laDarkLightsOut on glass and steel, LA_STATION_SHADE.none/small. Tried, no gain: dark lamps left out on ALL materials (0 to 2 %), shadows drawn highest first.

## Drawn time against live, processor time (perf-drawn.cjs CPU=1), median (least), one run each: rough
| | Low (ed81f95c) | Balanced (9206abd9) | High (9206abd9) |
|---|---|---|---|
| hall | -5 % (-6) | -3 % (+7) | -14 % (-14) |
| platform | **+14 % (+15)** | **+21 % (+24)** | +2 % (-5) |
An earlier High run gave the platform +57 %: not explained. Forecourt: +12 % over the OLD land alone, Low (land of 6f322c36). A lesson: never two timing runs at once, and end.json is only read when the job before it is done.

## Gates
On 56f81342 (after it only handoff, GEMINI.md, tasks.md). Run:
- Affected tests against cfc3ce56: 32 files of 32 passed. Syntax, build:site, build:web, smoke (174 models, 0 page errors, 0 local 4xx).
- Live's six saves (origin/main d4182e58) and one made on the platform: 0 page errors each, wallet, LA, vehicles, farm, quarry kept.
- Checker, Low, C D E F: 0 page errors, all steps done. C and D 0 touches: he does not brush the posts' base plates. E and F only their own crates (to 6.9 cm, as before). C's "MARK 1 x WRONG" is old. One passer-by at street metal (12275.8, 131.9), 8.8 cm (known).
- The way down in Follow, Balanced, 19:36 (la-station5/down-follow.jpg): he gets down and out to the street, doors open in time. The way up was not filmed again.
- Time into LA (la-entry-probe, Low, --there-only --nodraw), two runs each: NO verdict. Longest block while boarding: ours 3130 and 1145 ms, live 1087 and 2661 (ours' first run overlapped with a save); the six longest blocks there together: ours 7060 and 5089, live 3339 and 4437. Run it more often.
NOT run: rain; a quick turn of the camera in play (by the numbers no pop: plants are sorted anew after 0.17 rad, the margin is 0.45, js/laland.js LA_SPREAD); the Follow camera thinning out a bench.
**Two flaws seen in the film, NOT cured:** 1) down the stair the lens rides so low behind him that the steps hide him (pictures 6, 7, 9, 10; once a black step end fills the lower half): the camera's own code, not looked into. 2) beside the escalator (picture 19; lens at hall 21.8, 3.7, 6.6) the stone wall is thinned out and its black backing stands there: insideup.py's `black` triangle is a piece of its own that stays; not cured.
la-still.cjs crashed two or three times, each time just after a build or beside another browser; the message was not caught. The same picture came out the next time.

## FIRST for #11
1. The two flaws in the film and what is NOT run, above. 2. When the coordinator names fix/la-land-cost READY: merge it, put the station's pieces into laDrawOrder (js/lamap.js) beside laDepthFirst, time the forecourt again. 3. The coordinator's and Jeremiah's word on sheet 6 (.claude/handoffs/la-station-sheet-6.jpg). 4. GEMINI.md and tasks.md have nothing of #9 and #10 yet.
Tools: .claude/handoffs/la-station5/ (bl.sh the bake, still.sh named views; set S to your own folder with npy and oidn). DOWN=1 scripts/la-station-walk.cjs films the way down.

---
# fix/la-station4: LA Station (LA station #9 -> #10), NOT READY, NOT live
Base fix/la-station3 cfc3ce56 (f5c343f and its handoff). The parts below are older; where they differ, this holds.

## Done
- **scripts/perf-drawn.cjs**: times really drawn pictures of two builds, A B B A in turn, the page that waits stands still. The lens stands at the same place OF THE BUILDING (live's hall is 16.64 west of ours, its platform 8.7 lower; at one spot live's lens looked at a blank wall or the sky). `CUTS` and `REPL` take one thing away at a time. The host's speed drifts by up to half: only pictures taken in turn say anything, and the least of several, not one.
- **Cuts, each by itself (Low):** the hall's and the steel's depth drawn first (laDepthFirst): hall -38 %, hall from the south -40 %, platform -32 %, forecourt -8 % (with no mirror looked up on matt stone and wood). Only its large triangles, the shadow in fields and at its own fineness: 1 to 4 %. No plant, palm or street metal behind the lens (js/laland.js laSpread, all of LA): 10 to 21 % of what does not depend on the picture's size. Pictures before and after: only palms, clouds and cars differ (moving).
- **Tried, no gain, taken out:** corners shared by an index; opaque things sorted by distance.
- **The bake** (inside.py `ON`, `lie`, `strip_on`, `stone`, `slat`): what lies in one plane is baked as ONE sheet without joints, the pieces take their place on it afterwards; brass and rings throw no shade on the floor; round bodies are laid round; 5 points between islands. joints.py is not called any more. Model 103,000 -> 59,000 triangles, 5.3 -> 2.7 MB.
- Oak boards under the platforms' roofs; posts and arms of rolled steel with plates and bolts; lamps with a housing (line.py canopy, inside.py `tube`); a steel sill from the glass wall to the paving; light with a direction on posts and beams (laStationRoomLit); gold after dark (LA_STATION_IN.light: night, gold, warm).

## NOW, on the good bake (b6a78d9c): against live's code, 6 pictures each in turn, median (least)
| | Low | Balanced | High |
|---|---|---|---|
| hall | +7 % (+14) | -2 % (-2) | +19 % (+18) |
| hall from the south | +11 % (+10) | -9 % (-16) | -10 % (-14) |
| platform | **+47 % (+44)** | +2 % (+10) | +8 % (+14) |
| forecourt | +58 % (+57) | +34 % (+31) | +35 % (+35) |
Forecourt against the LAND alone (its aim: within 10 %), Low: **+47 % (+37), NOT reached**. An earlier estimate from two separate runs, some +20 %, was wrong.

## FIRST for #10
1. **Flaws seen in the good bake's pictures** (.claude/handoffs/la-station4/, 1120 wide, High, NOT the sheet): a) the black line at the glass balustrade's foot round gallery and landing is still there (cause not found; between the terrazzo's sheet and the bronze edge, mezz.py and insideup.py); b) an open slit, blue by day, in the hall's north-east corner: the stones and `felt` of both walls end 0.1 short of it (inside.py clad, felt); c) a bright round spot on the boards at every platform lamp, by day too: probably the lamp's light in the bake, a ball of radius .5 at y - .42 that reaches the boards (laplatform.py `lamps`, inside.py `for q in PLL`): smaller and lower; d) the tubes under the signs are white in the evening, not warm (`lamp`: they borrow the bright light beside them, js/lastationin.js stGlow). a) to c) want a new bake: 47 minutes at SIZE=2560 SPP=160, all three in ONE.
   Looked at again after that: post plates bluish by day, small pale teeth on the floor under the mezzanine stair's string.
2. **Drawn cost left:** platform on Low, hall on High, forecourt on all. Take things away one at a time there (perf-drawn CUTS or REPL). What does not depend on the picture's size is mostly triangles: about 0.17 ms a thousand in software GL. Ideas, not tried: a plainer hall seen from the street, fewer triangles in chandeliers (approved: must not be seen) and escalator steps. The hall's shader: normals 48 ms, mirror 25, pictures at a slant 28 of 530 (hall, Low).
3. The sheet: six pictures anew, evening first, 1600 wide; then Low and Balanced by eye (NOT done).
4. **No gate has run on this branch**: only tests/la-spread.test.js and tests/la-station-look.test.js (both passed; the second before the good bake). Not run: affected tests, build:web, smoke, live's saves, the four checker walks (NEW: base plates 4 cm high round the posts, he could brush them), LA's entry time, the way down filmed, rain. The Follow camera thinning out a bench or rail with laDepthFirst (js/fadelots.js) is NOT seen in play: look at it. GEMINI.md and tasks.md have nothing of #9 yet.
Tools: .claude/handoffs/la-station4/bl.sh (the bake) and still.sh (named views); set S in them to your own folder with numpy and oidn (see Tools below), and `$S/npy`, `$S/oidn`. line.py wants PYTHONPATH and --python-use-system-env too. Shared bake files (tools/blender/bake) are unchanged.

## Measured against live (dd79b23dd's code) BEFORE the lighter model, the quicker of the pictures
| | Low, ours before #9 | Low, after the first cuts | High, after the first cuts |
|---|---|---|---|
| hall | +94 % | +25 % | +25 % |
| hall from the south | +101 % | +21 % | +21 % |
| platform | +116 % | +47 % | +13 % |
| forecourt | +80 % | +67 % | +40 % |
The forecourt: LA's new land without the station (fix/la-surfaces5 6f322c36) is +32 to +39 % over live there by itself on Low. (The plants' cut and the lighter model are in the table NOW above.)

## The land's own cost (BUG-790, NOT the station's: a machine of its own). For whoever takes it
- **Aim for the station in the forecourt since then (coordinator, 31 December):** within 10 % of the land alone; hall and platform within 10 % of live.
- **How:** `node scripts/perf-drawn.cjs <live _site> <_site of fix/la-surfaces5 6f322c36> fast forecourt 4`, software GL, 960 x 540, 11:00. Lens in LA's own numbers (239, 9, 195) looking at (317, 9, 133), 40 degrees. The land's build has the OLD station at live's place, so hall and platform need live's places (`IN` in the tool puts B at the new hall's).
- **Numbers:** two rounds: 381 against 502 ms (least), +32 %; four rounds: 365 against 505, +39 % (medians +31 and +59 %, the host was restless). High and Balanced not measured.
- **What in it costs** (seen in OUR build at that spot, not in the land's alone): what does not depend on the picture's size: brush 33 ms of about 215, palms 7; forecourt and hall alike (hall: brush 40, palms 18, street metal 45). At full size two pictures a side gave 220 and 231 ms for the brush, but its five kinds taken away singly add up to about 100: take 220 as not proven. The ground about 45. The brush's leaves are cards with cut-out edges, both sides, some 225,000 triangles.
- **Already done here for all of LA** (js/laland.js laSpread): nothing behind the lens is drawn: 10 to 21 % off the part that does not depend on size. BUG-790 should start from this or take that commit (d5d4999f) over.

---
# fix/la-station3: LA Station (LA station #8), NOT live. READY 2 with one point open: drawn frames cost more than live's (Speed)
Base fix/la-station2 0df7c14b. The parts below are older; where they differ, this holds.

## Done
- **The post** (roof post at x 34.2, z -8.87 before the new doors; a bench before the gallery's doors): plan.json line.postsSide, benches in js/lastation.js and laplatform.py. Held by a test.
- **The hall and the platforms**, one baked mesh (js/lastationin.js): mezz.py (old mezzanine, its stair, gallery floor and rails, two ticket machines, boards' frames, oak ceiling beneath the service bay), laplatform.py (paving, ribbed yellow slabs, roofs' undersides, benches, bins, signs' rods), insideup.py (escalator's plates, slim TRAINS signs). surfaces.py: seven pictures in the stack (brushed metal, cast slabs, ribbed slabs new). The mezzanine's lift is gone. js/labridge.js and js/lastation.js lay the old plain shapes only without the model.
- **Light**: LA_STATION_IN.light; `stWarm` and little picture colour after dark (else red and green patches). Posts, beams, escalator: one even light a room (laStationRoomLit, light.hall and light.plat). From inside and from the platforms the glass is nearly clear and the roof's panes let more in (laStationLens, LA_GLASS_IN, LA_PANE_CLEAR); from the street the settings are as they were.
- After a bake inside.py runs slim.mjs (16 bits, 8.4 -> 5.3 MB) and joints.py (dark joints, lit bench bronze). The good bake: SIZE=2560 SPP=64, 23 minutes. The bake that is in was made BEFORE inside.py called joints.py: that was run by hand, twice, from the slim file.
- Pictures: la-station3/ (6, High).

## Measured
- **Checker**, Low: C, D, A 0 touches, 0 page errors (on ff2bffbd); F touches only its own crates (6.9 cm) and gets home; over the gallery was logged on the build of d2d88069. E only on that one: its crate, 5 cm. C "MARK 1 x WRONG" is old.
- **Follow and Eyes**, up, High 11:00 (scripts/la-station-walk.cjs): good. That script draws nothing between pictures, so what is drawn once has to be asked for again in it. NOT filmed: the way down.
- **Speed, processor side** (scripts/perf-same.cjs, it draws NOTHING; 160 frames, one browser each, both orders), against origin/main 5f5ed25e: Low 12 to 24 % quicker, High 17 to 21 % quicker in hall, platform, forecourt. Against 546d2c51 (before the way inside): -3 to +7 % (forecourt on High +1 % in one order, +11 % in the other).
- **Speed, really drawn** (software GL, 960 x 540, ms a picture, median of 9; compare only): hall / hall from the south / platform / forecourt
  | | Low | High |
  |---|---|---|
  | live 5f5ed25e | 352 / 463 / 324 / 395 | 784 / 1317 / 999 / 964 |
  | before the way inside 546d2c51 | 775 / 988 / 794 / 705 | not run |
  | now | 813 to 933 / 1144 to 1355 / 841 to 974 / 637 to 716 | 1478 / 1846 / 1658 / 1259 |
  So the points of the picture cost about twice live's on Low, 1.3 to 1.9 times on High. Low: most of it was there before the way inside. Hidden one after the other in the hall on Low (of about 850): rest of LA -225, the baked room -210, the station's five glass sheets -175, station's rest -110. Drawing the room first (renderOrder) gained nothing that could be measured: taken out. Not measured on a real graphics card.
- **Saves** from origin/main 5f5ed25e: plain, in LA, without LA, farm whole, farm half, quarry; on the footbridge's stair in LA; on the train home: 0 page errors, nothing lost. The one meant for the platform was saved in the hall (the old game had moved him). After loading he was at home in the Valley each time, so none of them loads him ONTO the platform or the stair.
- build:site, build:web, smoke (174 models, 0 errors). Affected tests: see the last line of this part.

## Open
1. The drawn cost above. Ideas, none tried: the glass sheets as matt material with a mirror only, no relief on far points of the baked room, the city behind the hall's north wall not drawn from inside.
2. Not held beside a photograph (Wikimedia is blocked by this machine's network). Medium and Low not looked at by eye. LA's entry time not measured. Rain on the platform.
3. Evening: walls and slats slightly blotchy close by. js/lastation.js 532: the plaza's board still says "Trains: up the stairs".
4. From the list below: the train's nose (another branch), mountains, shrubs at the front stair, the footbridge tower's lift.

Affected tests (base 309d18a0) on the last code: 99 files of 99 passed. Three things were cured on the way: `laStationIn` asked for where it may be missing (js/lastation.js); tests/la-tunnel-exit.test.js loads js/lastationway.js and js/findaway.js; tests/la-look-list.test.js knew no plant north of the front door (#7 put one there).

## FIRST for #9: the coordinator on the six pictures (31 December, 13:04 UTC, read after READY 2; NOTHING of it done). Not to be shown to Jeremiah before
Right already: the hall by day, Kelo on the escalator, the light through the roof, bronze, oak, the purple steel.
1. **Blotches, cured in the bake, not painted over**: stone walls speckled in the evening, brown patches on the wall round the tickets by day, the oak ceiling cloudy in the evening, dark smears along the floor's joints, dirty streaks on the bronze columns. More samples, denoising with albedo and normal, a larger picture where one point is seen, room between the islands.
2. **The evening glows gold** as in his drawing: warm light of chandeliers and lamps on walls and floor, about a stop brighter, nothing burnt out.
3. **Platform 1**: underside of real boards or clean painted panels; posts and beams with edges, base plates, bolts, painted metal; the thick black line at the glass balustrade's foot (picture 4) gone; the joint between glass wall and floor clean.
4. The light strips over doors and stair get a lamp's shape and warm light.
Then the same six pictures again, evening first; no more triangles (103 thousand) or picture memory than now if it can be helped; then speed and gates.
**Where to look (read in the code; the causes are not proven):** the light's picture is laid out with 2 points between islands (Atlas(SIZE, 2)) at 1.13 times the fineness asked for; denoise() gets the light alone; the picture is kept as its square root in 8 bits and tone 0.8 lifts what is dark. The slabs, the panels and the columns are single islands. Evening: LA_STATION_IN.light.night 1.6, `stWarm`, and lbTone.z 0.3 after dark (that greys the gold; it was set because the dim places had red and green patches: with a clean bake it can go back up).
tools/blender/bake is the penthouse's and used unchanged here: a change to roombake.py or denoise.py has to be agreed with that branch.

---
# fix/la-station2: LA Station (LA station #7 -> #8), NOT READY, NOT live. PAUSED by the coordinator on 31 December (six machines)
Code state 0678d540 (this handoff and pictures come after it). The parts below are older; where they differ, this holds.

## Done: the way up to platform 1 inside the hall (Jeremiah 31 December)
Along the east wall a stair 3 m wide (31 risers, landing half way) and beside it an escalator (1.0 m steps, 30 degrees, 0.5 m/s, stands until he steps on, belts run with it), both to a landing at y 9; there sliding glass doors to platform 1, the same doors at the gallery's end. Signs TRAINS over the foot and on the side to the front door, EXIT - TAXIS at the head.
- Numbers: plan.json "up" = LA_STATION_HALL.up. Baked: tools/blender/la-station/insideup.py (called by inside.py). Moving parts and glass: escalator.py -> way.glb. Their line: way.py = laEscLine. Game: js/lastationway.js (escalator, doors, laStationWays: one way shut, back to where the ways part, then the next). A point marked `ride` in laWalk is the escalator.
- js/latrip.js: arriving 70 % hall, 20 % footbridge, 10 % outside stair; leaving: escalator, else stair, else gallery. Down always by the stair.
- Also: terrazzo 0.75 m a picture (chips smaller), travertine courses of 0.59, 0.39 and 0.49 m, bronze and brass half metal (no longer black in the evening), a plant moved from the east wall to the front.

## Played with the checker on 0678d540 (4 walks, Low, 0 page errors, all steps done). NOT 0 touches
- **A REAL FAULT, first to do:** crossing the platform between the new doors and the train he runs into something of la-st-coat at hall x 34.5, z -9.3 (6.9 cm, 0.5 to 0.67 s, in D, E, F). By the picture it is the platform roof's post before the doors; its place was not measured. His way is `off` in js/lastation.js: (32.4, z -10.1) -> (38.6, z -6.1). Lead it round the post. In C, on the old way from the gallery, 3.3 cm at x 34.3, z -20.1.
- E (crate at the escalator's foot) and F (crate before both feet): he brushes the crates (to 6.9 cm). Which way he took was seen on an EARLIER build only: E went up by the stair. **F over the gallery is NOT proven**: in the run with his positions he found a gap; since the crate is larger only touches were counted, not his way.
- D earlier in Follow (way-follow-sheet.jpg): down by the stair, out to the lane; in, ticket, up the escalator, doors opened. That build had NO real doors or steps (the game did not know their names; one leaf stood in the front entrance, seen in the sheet). To be played again in Follow and Eyes: does he stand well on the steps, do the doors open in time.
- C's "MARK 1 x WRONG" is on 309d18a0 too, not from here. One passer-by touched street metal at (12275.7, 131.8), 9.3 cm (known).
- The checker prints 4967460ae0, not 917c48a7ba: solid-check, solid-page, solid-page-out, solid-parts are the same as trial/update4c's; solid-parts-out has our station walks (E, F new).

## Pictures (.claude/handoffs/la-station2/, 2560 x 1440), not shown to Jeremiah
way-hall-day.jpg (10:00), way-hall-evening.jpg (19:30), way-doors-platform.jpg (10:00). Not yet held beside a photograph of a real hall. Wrong in them:
- the post stands close before the new doors; the platform's roof underside is black, its floor dark;
- the signs' boards are heavy, the lamp strip under them white and not warm; the mezzanine's stair and posts, ticket machines and black ceiling field are still the old ones;
- Follow: near the escalator's side the wall fades and a black backing shows (sheet, 255 s).

## NOT run
Affected tests (`npm run test:affected -- 309d18a0`), build:web, smoke, live's saves, an old save on platform, stair or train, frame times, Medium, Low by eye. Run: tests/la-station-look.test.js 18 of 18 (before the last step of 1 cm to the steps' height), build:site.

## Next
1. The post (above), then D, E, F, C again to 0; positions for F. 2. Pictures to the coordinator. 3. inside.glb is 5.8 MB: small. inside.py has the floor's hole for the steps longer (COMB - 1.25) than the bake that is in: comes with the next bake (9 minutes). 4. The lift by the mezzanine still stands still: make it work or take it away. 5. js/lamap.js, board on the plaza says "Trains: up the stairs". GEMINI.md and tasks.md have nothing of this yet. 6. Then the coordinator's list 2 to 5 (old mezzanine stair, ticket machines, ceiling, plants; the hall's frame time; train's nose, mountains and the rest below; the sheet; gates).
Tools: inside.py LOOK views up, upside, upunder, uptop. way.glb: every mesh must hang on an empty with its part's name.

---
# fix/la-station2: LA Station (LA station #6 -> #7), NOT READY, NOT live
Base: fix/la-station 35f753fa with fix/la-surfaces5 6f322c36 joined (44a06f11). The parts below are older; where they differ, this holds.

## FIRST for #7 (Jeremiah 31 December): "The la train station, Kelo should be able to access the train platform from inside too"
The coordinator: first on the list, before speed and materials. A real way from the hall to the platform, both directions, under a roof: doors on the track side (sliding glass, opening for him), stairs AND lift or escalator, signed (Trains, a real sign and lamp), floors, walls, colliders; the way outside stays as the second. He uses it by himself: off the train through the hall out to the taxi lane; leaving in by the front, past the ticket machine, up, waits on a bench there. The nearer way, more often the hall; blocked: the other. Prove: played both ways, Follow and Eyes, an old save that stands on the platform, touches 0, the train met in time; two pictures (hall side of the gates, passage).
**What is there today (read in the code, not played by #6):**
- Leaving LA he ALWAYS goes through the hall: js/latrip.js 1532 to 1535, fromPlaza, ticket machine, toPlatform = the 1.2 m stair of the footbridge (hall z -16.1, foot x 23.3, up to the mezzanine at the street side), then the gallery along the north wall back east, upper door at hall z -24 to -19 (x 30.6), platform. A long way round: up to the west, then back east.
- Arriving (js/latrip.js 1486): half the times the footbridge, a quarter the hall (toPlaza), a quarter an outside stair. The lift by the mezzanine (js/labridge.js lift2) stands still. No sign says Trains. The upper door has no leaves, only an opening.
- The platform lies at y 9.0, the hall's floor at 0.3: 5.4 m higher, so no door straight out of the concourse.
**The way to build (proposed to the coordinator):** a stair 3 m wide along the hall's east wall (x 25.4 to 30.2), foot at about hall z 10, 31 risers with a landing half way, head at about z -6.4 on a landing at y 9; there a sliding double door in the east glass (z about -10 to -6.5) straight onto platform 1, which is roofed; an escalator or a glass lift beside it (laStationLiftAt runs the station's own); a sign "TRAINS" over the foot. To move for it: ticketWay (x 26.2), the plant at the east wall, the bench rows end at x 23. hall.py `east()` needs the opening, inside.py the wall slabs behind the stair (then bake again, 9 minutes), plan.json and LA_STATION_HALL the numbers, js/lastation.js toPlatform, toPlaza, toMezz, floors and walkBlocks; js/latrip.js 1486 the choice (hall most often). It must stay clear of the service bay's and the first chandelier's look and leave the 19 m wall its light.

## Done by #6 (31 December)
1. **Join** 44a06f11: conflicts in GEMINI.md, js/lacity.js (street lamps: theirs, with our rule for the station's front), scripts/perf-same.cjs (areas station, stationwest, stationhall, stationplatform), kb.py. Looked at: hall, front, forecourt, platform, from above, High, 10:00 and 20:00: nothing missing. Affected tests on it NOT run.
2. **Speed** d4138e9e. Found with one page, things on and off in turn (perf-same REPL, time.js): 22 small plain materials cost 0.4 to 0.5 ms a frame, about 20 microseconds a draw; shadow draws next to nothing. So `laStationOneCoat` (all plain painted and metal things in one mesh, colour, roughness and metal on the corners) and `laStationShadow` (one shadow for all that stands still). The tunnel hill has the dry land's colour.
   Against 6f322c36 (LA without the new station), one browser each, 200 frames, good to some 3 %:
   | | High before | High now | Low before | Low now | Medium before |
   |---|---|---|---|---|---|
   | forecourt (station) | +4.8 | -2.5 | +5.5 | +0.6 | +3.7 |
   | hall | +8.5 | +3.5 | +6.0 | +1.4 | +8.3 |
   | platform | +6.1 | +5.4 | +10.3 | +4.5 | +3.9 |
   With the new hall inside too (546d2c51, same measure): High forecourt -2.9, hall +3.9, platform +1.4; Low -3.8, +5.8, +1.6; Medium NOT measured. So the HALL is still slower than before the station (0.3 ms), the rest is level. Draws in the hall 185 against 193, so it is no longer their number: look with perf-same REPL (time.js cases: root 'la-st-inside', the glass sheets, chandeliers, signs, plants, taxis). Triangles 1120k against 876k. A run cut off by a time limit prints nothing: background, no limit.
3. **The hall's inside**: tools/blender/la-station/inside.py (shapes and bake), surfaces.py (the stack of four scans: ambientCG Terrazzo005, Terrazzo003, Travertine009, oak from Poly Haven), js/lastationin.js (one mesh, one material: a stack of pictures, `lay` on the corners says which). js/labaked.js and tools/blender/bake are the penthouse's, unchanged, from fix/la-penthouse2 dd11e90f (they come together with that branch without a conflict as long as neither side changes them here). New: ticket counter with three windows, oak benches where the seats stood, travertine walls, oak ceiling under the gallery, bronze sleeves on its posts, terrazzo with brass strips. Roof, chandeliers, panes and plan untouched. STATE: in the game, seen on High and Low at 10:00 and 20:00 (`.claude/handoffs/la-station2/hall-first-look.jpg`, Low by day, High in the evening), 0 page errors.
   Seen wrong: bronze and brass are nearly black in the evening (what they mirror is dark: more shine at night, laBakedLight's room.k, or lighter colour); the footbridge's steel posts, stair underside (rough concrete) and mezzanine in the hall are still the old flat ones (js/labridge.js); fine dots of light on the oak's slats at night; floor a little bright at 10:00; plants in plain pots. inside.glb is 4.4 MB: make it small (tools/blender/penthouse/slim.mjs on fix/la-penthouse2, or 16-bit places and joined corners) before LA's entry time is measured. Medium not looked at.
4. **Tests**: the 67 files picked for the js files changed after the join: 1076 of 1076. NOT run: the tests the join itself picks (js/lacity.js was in, the rest of LA surfaces was tested on its own branch), build:web, smoke, live's saves, the checker, Follow.
## Tools
- numpy and oidn: `pip download numpy==1.26.4 --python-version 3.12 --only-binary=:all:` and `pip download pyoidn --no-deps`, unzip each; PYTHONPATH=<np> OIDN=<oidn>/pyoidn/oidn/lib PYTHONDONTWRITEBYTECODE=1.
- Look first: LOOK=<dir> VIEWS=in,desk,bench,south@n SPP=14 with inside.py: 10 s a picture. The bake (SIZE 2048, SPP 64) takes about 8 minutes on 4 cores.
- la-still with ONE hour names its pictures without the hour.
- ambientCG's sets: https://ambientcg.com/get?file=<Name>_1K-JPG.zip, unzipped in <folder>/<Name>/.

## Left (the coordinator's list, in order)
- The hall in the game by day and evening on High, Medium, Low; frame times; Follow in the hall; his ways round the counter (x 18.4 to 29.2, hall z -25.6 to -23) with the checker.
- 4) nothing begun: the train's slanted nose (home too), rugged mountains, glass and shrubs at the front stair, the footbridge's two lifts, flag, rain, the passer-by at (12275.7, 131), LA's entry time (new files: see sizes of inside.glb, inside-*.webp, lastation_*.webp).
- 5) the sheet. Gates: NONE run yet (affected tests, build:web, smoke, live's saves, checker).

# fix/la-station: LA Station (LA station #5 -> #6), NOT live
**Approved by Jeremiah on sheet 6** (30 December, told by the coordinator): "Chandeliers look good". Leave them. On the windows he said nothing against them: they stay. The roof: approved on sheet 5. The parts below (#4 to #1) are older; where they differ, this holds.

## Done by #5 (steps 1 to 4 of the coordinator's list)
- **Chandeliers**: tools/blender/la-station/chandelier.py, one model in hall.glb (part `bentlight`), laid three times by js/lastation.js laStationChandeliers (plan.json "chandeliers" = LA_STATION_HALL.chandeliers: x 14.96, z -4.5 / 7.2 / 18.85, 0.9 / 1 / 1.15 times). They hang from the long beam beside the bay, the third from the trellis' first cross beam. Glass: laStationShadePicture (own uv from the model). The hall's plain lamp bars are gone.
- **The hall's light** (js/lashops.js laHallLightFrame): LA's one room light goes along the chandeliers' row (W.station.hall.lamps), half as far from its middle as he is; power 85, hue 0xffa860. LA's other lamps' machine was told.
- **Windows**: three panes to a bay (hall.py `front`, PANES 3, SEG 10), no bar at 14.6, east side, cafe and wing window likewise.
- **Night glass from inside**: laStationGlassFrame, darker and clearer after dark while the lens is in the hall; by day and from the street unchanged.
- The bay's plant boxes poked through the hall's ceiling: they stand on wedges now, looked at from above and below.
- **Draws**: all painted steel is one mesh with its colours on the corners (LA_STATION_COAT: coat, pale, soft), the three taxis one row (laStationTaxiRow, the cars stay for js/solid.js), all signs one sheet (laStationSignSheet), thin panes drawn once (forceSinglePass). js/chunks.js hangs layers of its own on what is drawn on: `shadowOnly` keeps it off.

## Run
- Frame time against fix/la-surfaces3 80745d4b (this branch without the station; scripts/perf-same.cjs, 200 frames, 2 copies), on c0a89b69: before the station High +2.3 % (+1.0 in the run before the last joins), Low +2.6 %. **In the hall High +5.4 %, Low +7.0 % (about 0.6 to 0.8 ms): NOT level.** The rest is things that are there: roof glass, chandeliers, tables, taxis. Area `stationhall` is new in perf-same.
- Building LA, High: median 1259 ms against 1166 (runs 1064 to 1501), longest step 40 against 35; laBuildStation 102 against 61. The real trip until LA is ready was NOT timed.
- Walks with the checker, Low, on the build with the night glass (lastationA to D, lakuber2, lakuber3, lawalk1, lawalk3): he 0 things gone through, 0 page errors, all steps done; hands brush something 0.6 s of 2099 (as #3 had). One passer-by, not him, touched something thin on the street's pavement twice at (12275.7, 131). The checker prints 636923144e here, not 917c48a7ba: its measuring code is the same as trial/update4c's (diffed), only solid-parts-out.cjs has #3's station walks more.
- Live's six saves (origin/main 1101dc14) on the same build: nothing lost, 0 page errors.
- Pictures on High, Medium and Low by evening and night; the train at its platform under the roof's edge.
- The gates on the last commit: see GEMINI.md, the station's line.
- NOT run: the Follow lens in play in the hall (only still views from its height), rain, full npm test, main merged in.

## Next (step 5)
1. The train's slanted nose as drawn: js/latrain.js laBuildCar, "const nose" (boxes; the whole car is drawn in code, no .glb). The same train runs at home: seats (LA_BAYS, dropped where they would run into the cab wall), boarding, standing and tests/la-train-size, la-tunnel-exit, train-lens stay right; its nose stands at hall z 57 (LA_STATION_HALL.stop).
2. More rugged mountains far behind (js/laland.js). 3. Glass and shrubs at the front stair. 4. The footbridge's two lifts stand still (js/labridge.js T.lift, lift2; the station's own run by laStationLiftAt).
5. The flag on the hall: js/lalook.js laLookFlags, spot (x0 + 4, z0 + 1), height by laLookRoofY: not looked at since the roof is glass. 6. Rain.
7. The hall's frame time, if it must be level: see Run.

## Tools
- Which draws a picture has, two builds: EVAL=.claude/handoffs/la-station-draws.js with scripts/la-still.cjs (views "station" and "hall"; prints pass, in the station or not, name, colour, map, shadow, triangles, copies).
- la-still at 1280 x 720: about 15 s a view and hour with two at once; more than 8 pictures a run ran into a limit of 280 s at DPR 1.5.
- scripts/la-build-time.cjs wants the number of builds BEFORE the level, or it prints NaN.

---
# fix/la-station: LA Station (LA station #4 -> #5), NOT READY, NOT live
**The roof is approved** (Jeremiah 2026-12-30 on sheet 5: "Yes but the la station should have fancier chandelier lighting inside and less thin beams in the windows"). Leave it as it is. The parts below (#3, #2, #1) are older; where they differ, this holds.

## First, before anything else (the coordinator's words, 30 December)
1. **CHANDELIERS in the hall.** Blender by script, two or three large ones on the hall's long middle, on rods or chains from real roof beams, clear of the service bay, the upper floor, his ways and the Follow lens. Tiered rings in bronze and brass with amber and milk glass, Art Deco lines, no brand, no copy of a real one. They ARE the hall's light: warm, small bulbs or lit glass seen as such, no bloom like a row of suns; on in the evening and at night. The plain lamp bars go, or stay only where a corner would be dark. Seen from outside through the front and the roof.
   - Where: `tools/blender/la-station/hall.py`, "the long lamps in the hall" (part `lamps`; the platforms' lamps in line.py share the game's material `lamp`: give the chandeliers one of their own). Beams across stand at z -25.6, -16.35, -7.1, 2.15, 11.4 and 15.0 (P['posts'], TZ0), top(z) - 0.2 to - 1.15; the bay is x 15.2 to 27.1, z -9.8 to 11.5, its foot at top(z) - 1.42 (hall's middle x 15.3 is the bay's west edge: hang from the beam there, x 14.96, or from its foot by a real plate). The hall's roof is lowest at z -16 (16.4).
   - The upper floor (gallery) is y 9, x 6.4 to 30.8, z -25.6 to -17.3; the stair to it: js/labridge.js laBridgePlan.
   - The hall's light in the game is LA's one room light: js/lashops.js laHallLightFrame, colour LA_LIGHT_HUE.hall; no new light (every light rebuilds shaders).
2. **WINDOWS, fewer thin bars.** About three panes to a bay instead of seven, front and bent end; strong posts and the two cross beams stay, the bend stays a true bend. The same for the low glass under the wing. Doors, the footbridge's entrance and the solid check stay right.
   - hall.py `PANES = 7` (SEG = 4 faces a pane on the curve: with 3 panes take about 9, the test wants under 4 degrees between two). `front[min(...)] = e` pulls the nearest bar to the door's and the bridge's edges: with 3 panes that shifts a bar by up to 1.5 u, look at the bays beside them. The transom `MID` 14.6 is the third cross bar: "the two cross beams stay" = 4.6 and 8.7, ask or judge by eye. East side: `east()` (1.32 u a pane). Cafe glass under the wing: `n = round((gl - 0.8) / 1.6)`.
3. **A sheet** then: hall inside, evening and night, with the chandeliers; the front by day and evening, before and now ("before" pictures: build 63ecd359).

## Then
- Low and Medium; walks with the checker (platform, stairs, footbridge under the new edge; names below in #3's "Run"), the train passing under the roof, live's old saves, old saves in LA.
- **Frame time before the station**, level with main: was +6.2 % High, +7.3 % Low BEFORE the glass; not measured since. Fewer window bars help. New draws: skin, clear strips, under sheet (three meshes that stay by themselves, laKeep), materials frame, bronzeglass.
- The train's slanted nose as drawn (js/latrain.js, "const nose"; the train at home changes too: seats, boarding and standing stay right), more rugged mountains (js/laland.js), glass and shrubs at the front stair, the footbridge's two lifts that stand still (js/labridge.js, T.lift and lift2; the station's own run by laStationLiftAt), rain.
- js/lalook.js puts a flag on the hall at (x0 + 4, z0 + 1) by the roof's height: not looked at since the roof is glass there.

## Done by #4
- **Roof after A-105** (docs/design/la/la-station-roof-A105.jpg, design/map-plan): one rectangle x -3.4 to 47.4 (over the first track), z -40 to 31, 16.4 at its lowest (z -16), 21 in the north, 24.6 in the south. Numbers: plan.json "roof" = js LA_STATION_HALL.roof (panel columns and rows). By the numbers 1.5 u over the train's highest part, 0.5 u over the island's roof; the side platform's roof lowered to 13.9.
- **The skin** is one picture (js laStationSkinPicture), drawn from the same numbers. From beneath a filter (paneunder, LA_PANE_TINT): paint of 46 % does not show before a bright sky, a filter does.
- **Night patch in the front glass**: the mirrored bright spot of the night sky; its shine is capped (calm()).
- Entrance roof in bronze glass with one fold; the leaning column meets a beam inside; thin post on the white wing; door pulls have brackets.
- fix/la-surfaces3 80745d4b2 joined. The station's LA_HALL is now **LA_STATION_HALL** (the studio has a LA_HALL).
- scripts/la-still.cjs: a lens that looks up stays where it is set (the orbit controls lifted it onto the roof).

## Run
- Affected tests (base 75174352, on d00915b0): four files failed. Three were ours, cured in 63ecd359 and run again by themselves (la-tunnel-exit 5, unlisted-things 6, la-station-look 10, la-rooms 10, no failures); the fourth, scripts/cam-cabs.cjs without levelOf, is not of this branch. The whole was NOT run again.
- Seen: pictures on High only, 9:12, 17:24, 21:00, each run without a page error (its "errors 1" is its own line "LA models ms"). hall.glb 1.25 MB, 22.9 thousand triangles (was 1.17 MB, 18.6).
- NOT run: Low, Medium, any walk or trip, old saves, frame time, time to enter LA, build:web, smoke, npm test.

## Tools
- Views for la-still: A-105 `["fit",256,39,163,304,12,130,60]`, first drawing `["draw",239,10.5,194.8,317,12.5,132.8,30.8]`, above `["top",316,420,127.2,316,0,127.1,13]`, hall `["in",302,2.8,128,309,17,152,75]`. One run about 80 s, two at once are fine.
- Blender: numpy 1.26 for python 3.12 in a folder (`pip install --target <dir> --python-version 3.12 --only-binary=:all: "numpy<2"`), then PYTHONPATH=<dir> PYTHONDONTWRITEBYTECODE=1 blender -b --python-use-system-env --python tools/blender/la-station/hall.py. For a quick look render the GLB with Cycles (12 samples, 800 px: 12 s for six views); Workbench has no display here.

---
# fix/la-station: LA Station after the drawing (LA station #3), READY for the coordinator, NOT live
Sheet for Jeremiah: `.claude/handoffs/la-station-sheet-4.jpg` (not shown yet). Base: fix/la-surfaces2 f0d6c672 joined. The parts below (#2, #1) are older; where they differ, this holds.

## Done by #3 (30 December)
- **LA surfaces joined.** The station uses its materials: castWall (bank, tunnel mouth), cast concrete (piers, kerbs, stone), roofDeck and a roof unit on the white wing, its shrubs (laScrubPlant) in the beds.
- **The train, as drawn**: LA_HALL.stop 20.8, nose at hall z 57 (picture x 1384, drawn 1385). Platforms to z 62.8, the fall from 64.4, rail at the mouth 2.33. It stays on its track: 10 u west leaves 1.4 u between it and the hall, the platform there needs 4.7. So it is 62 px high at the nose, drawn 75 to 80. Its blunt end is the car model (the same train runs at home).
- **Stairs, as drawn**: back stair at z 14 (top at x 899, foot 1042; drawn 905, 1040); front stair at hall x 6.2 to 9.8 with a bridge to the platform (foot 1098, drawn 1097). Closed underneath.
- **The white wing**: any bridge between bank and cafe (hall z -32 to +8) with its deck at 9.0 crosses the line of sight (y 6.5 to 11.9 there; the bridge fills 8.35 to 12.75). Its panes are clear now, the wing shows faintly through; whole on the sheet from the north.
- **Behind**: LA surfaces' hills stand about as high as the drawn mountains, but rounder. The tunnel's hill is out of this picture (to the right of its edge). Five palms behind the line (LA_HALL.palms, one line in js/lacity.js laBuildStreetTrees).
- Small list: board has text; Kuber waits for Ocean Avenue's lights before the pavement (js/latraffic.js, W.kuberLane.kerb); glass golden by day; the two station lifts run by themselves (laStationLiftAt). The footbridge's two lifts still stand still.
- **Ways**: on arrival footbridge, hall, or the nearest outside stair (W.station.outside; `laTrip.wayOut` for checks). Without a ticket he goes back down the way he came. Out of the hall by its door.

## Run (numbers)
- Played, checker, Low (`LA=1 JOBS=2 node scripts/solid-check.cjs lastationA,lastationB,lastationC,lastationD,lakuber2,lakuber3,lawalk1,lawalk3`): there and back by each way out, B and C at 22:00, D without a ticket, Kubers from and to the station: 0 things gone through, 0 page errors, all steps done. Hands or forearms brushed something for 0.6 s of 2099 (4.7 cm, hall stair and gallery).
- Affected tests: the join itself 460 files, 1 failure that is not of this branch (scripts/cam-cabs.cjs does not ask levelOf; the same before the join); after it 88, 25, 25 files, all passed. Both builds, smoke 174 models 0 errors.
- Live's six saves: 0 page errors, nothing lost; the one made in LA again on the last code, the other five on be98a109 or just before it.
- Building LA, High, median ms: 1013 (LA surfaces 1042), 1052 (main 1123); longest step 25 to 27. Real trip until LA is ready, 4 each: 12.4 s, LA surfaces 12.3, main 10.9 (runs differ by 2 s).
- Frame against LA surfaces / main: High street -1.6 / -0.2 %, beach -1.1 / +1.1, before the station +3.4 / +6.2; Low street -0.2 / -0.9, beach +0.3 / +0.6, before the station +3.4 / +7.3 (0.2 to 1 ms; 32 to 69 draws more). Measured before the last change (kerbs and stone to one material). The drawing itself is left out here: no real graphics card measured.
- NOT run: full npm test, Medium, rain, main merged in (main has no merge base in this shallow clone).

## Tools
- `scripts/perf-same.cjs` area `station`; it, la-build-time and la-tris wait for the station's models. Affected tests need a full or 7-digit sha as base in a shallow clone.
- Blender: as in "LA station #1" below, plus PYTHONDONTWRITEBYTECODE=1. A leaf-card tree is some 1,700 triangles twice over: never for bushes.

## Open
- More rugged mountains far behind (js/laland.js, LA surfaces). Frame time before the station (draws). A slanted nose for the train, if Jeremiah wants it (it changes home too).

---
# fix/la-station: LA Station after the drawing (LA station #2 -> #3)

Read first: `git show origin/main:.claude/plans/la-station-corrections.md` (Jeremiah's corrections), then this top part, then `js/lastation.js`. The part under "LA station #1" is older: where the two differ, this part holds.

## Done by #2 (30 December)
- fix/la-sun merged (cbed432b).
- **The bent glass**: `tools/blender/la-station/hall.py`, numbers `plan.json` "bow" (js LA_HALL.bow): the front is straight to the main post (z 11.4), from there one half oval 30.6 x 14.2 u round to
  the platform. The glass (part `bentglass`, shaded round: kb.finish leaves parts named bent* smooth), foot, transoms, head beam and the closed roof's edge bend together; seven panes to a bay, strong posts
  between. Roof 1.4 to 2.8 u higher (peak 15.4 m), overhang shorter, leaning column and back column moved: measured against the drawing's viewpoint (peak 858 px, drawn 848; far corner 1090, drawn 1098).
  Floor, slab, walk blocks and plants follow by laHallHalf / laHallBow. Under the roof east of the curve the platform's edge stands free (fence from z 11.9).
- **The taxi lane**: `tools/blender/la-station/court.py`, `plan.json` "court" (js LA_HALL.court): one way south, in at Beachfront Boulevard's lights (sheet y 845), out at Ocean Avenue's (y 1205), 3.5 m, rank 2.5 m
  with three taxis, arrows, TAXI, sign, shelter, crossing raised to the pavement's height. laCourtY = the road's height there (js/latraffic.js laDrivePose uses it). A Kuber for the station uses it: js/lalife.js
  laKuberNet (W.kuberLane, one way), laKuberStreetSpot (spot with road, kerbOff, oneWay). It stops at the PAVEMENT's side (his seat is on the right, the lane runs south), he walks over the raised crossing.
  Parking moved 8 u east, its old taxi rank gone (the taxis stand in the lane), the bus shelter moved to the back of the street's pavement.
- **Plaza**: no people, no luggage, no cyclist. Tables with umbrellas and chairs, two beds with trees and bushes, sign board (its face is still blank).
- **Train**: violet-grey and lilac as drawn (js/latrain.js laTrainMaterials; the same train runs at home).
- `scripts/la-still.cjs`: several hours in one run (9.2,17.4), TRAIN=1, EVAL=<file with an expression>.

## Seen / run
- Affected tests against ea810fa: 123 of 123 files passed (after the sign). Kuber's plan in the running game to and from the station for cafe, park, casting: all through the lane, height without a step.
- NOT run: a Kuber ride driven to its end, any trip, affected tests as a whole, build:web, smoke, frame time, time to enter LA (hall.glb 0.93 -> 1.17 MB, court.glb 0.28 MB more), old saves, night.

## The coordinator on sheet 3 (30 December, not shown to Jeremiah yet): five points, then the same five pictures again as sheet 4
1. **Dark blue patches in the evening: cause found and told.** Real shadows of things in the town 60 to 180 u west (palm trunks and crowns by their shape), sun 5.2 degrees high at 17.4: they go when everything but the
   station casts none, and stay when the station casts none (four pictures, same camera). Not bias, not the station. Sharp where a real one would be about 1 u soft. A cure belongs to js/realism.js / js/look.js
   (shared): ask the coordinator who does it. Not proven on another house (a west-facing wall at 17.4 is still to be looked at).
2. **The sign: DONE** (hall.py word(): Inter Medium, spaced, natural width, 9 cm deep, 1.4 m high), seen in the morning from three places.
3. **The train: open.** Worked out from the drawing with a train 4 m high (80 px at the nose) and the viewpoint below: its nose stands at about hall x 34.8, z 56.5; in the game track A lies at x 44.5 and the train ends at
   about z 44 (LA_HALL.stop 7.5). So about 12 u further south and 10 u further west; the platform ends at z 51.8, the fall starts at 53.4 (plan.json line.fallAt), the front stair and its bridge (stairB x 20.4 to 24,
   z 48, platform across to x 37.4) stand before it. Look at: stop further south with a longer platform, stairB lower or elsewhere, less railing before the train. Say what cannot move and why.
4. **The white wing: open.** The footbridge (y 8.35 to 12.75, hall z -21.95 to -16.35) covers the upper storey (y 5.6 to 12.2) from every place south of it that was tried. From the north it is in full view: la-still
   ["north",262,30,30,284,0,75,55]. Either that as an extra picture, or the bridge's landing moved.
5. **Mountains behind, with the tunnel's hill: open.** Only the shape, cheap; the land's materials belong to LA surfaces (origin/main:.claude/plans/la-surfaces.md).

## After that
A Kuber ride to and from the station driven live; the old open list below; tests/la-station-look has the lane, the curve and the sign.
- To look at: the Kuber waits at Ocean Avenue's lights with its nose at the pavement's edge, so it stands across the pavement; the glass front is dark brown in the morning (golden in the evening);
  W.station.street (x -12) is at the lane's kerb, on the crossing.
- la-still prints "errors 1" for its own line "LA models ms": not a page error.
- Pictures: `TRAIN=1 DPR=2 VW=1500 VH=520 VIEWS='[["draw",239,10.5,194.8,317,12.5,132.8,30.8],["close",271,5.5,176,307,10.5,146,34],["lane",262,66,186,282,0,132,40]]' node scripts/la-still.cjs _site high <out> 9.2,17.4 all`
  (over two minutes: in the background). Blender as in "LA station #1" below, plus PYTHONDONTWRITEBYTECODE=1.

---
# LA station #1

Read first: `.claude/plans/la-station.md` (the drawing point by point, numbers), then `js/lastation.js` (all of the station; new file).
Drawing: `git show origin/design/map-plan:docs/design/la/la-station-studio-concept.jpg`. Axes: x from the glass front (LA-local 294.53), z from the hall's
middle (LA-local 131.26; south +), y over the street; 1.6 = 1 m. The drawing's own viewpoint: camera LA-local (239, 10.5, 194.8) to (317, 12.5, 132.8), 77 deg wide.

## Stands
- Models: `tools/blender/la-station/hall.py`, `line.py`, `stkit.py`, numbers in `plan.json` (repeated in js LA_HALL, compared by tests/la-station-look.test.js).
  Build: `PYTHONPATH=<numpy 1.x for python 3.12> blender -b --python-use-system-env --python <script>` (pip install --target <dir> --python-version 3.12 --only-binary=:all: "numpy<2").
- Hall: roof line, trellis, leaning column, glass front with the round corner, canopy on five wedges, letters (two rows back to back, one-sided material:
  read right from the street and from the gallery), white wing with a cafe front.
- Line: rail 7.24, platform 9.0, 6 in 100 down to the mouth at rail 1.67, the hill (laBuildTunnelHill), three stairs, two lifts (stand still), platform roofs.
- Hall inside: gallery from the mezzanine to the upper door; ticket machines, board, seats. Ways: W.station.toMezz / toPlaza / fromPlaza / toPlatform; the footbridge from the mezzanine: stationBridge.across.
- The models load with LA's scripts; js/latrip.js waits up to 12 s for them; without them laStationPlain stands (seen: it works).
- Parking 21 u north; bus and taxi at the kerb; no palms between the street and the hall.

## Known, open
- The footbridge hides the wing's upper storey from the drawing's viewpoint (deck at eye height). It can only stand between bank and cafe (z 99 to 139): to be told to Jeremiah.
- laBoard's "no ticket" way back (js/latrip.js) walks straight from the platform to the machine: it needs the stair (toPlatform reversed).
- Part 4, plaza: cafe tables with umbrellas (by the leaning column and before the wing), sign board, beds with trees and bushes (x 12 to 19 and 25 to 31, z 29 to 43; under
  the front stair and its post), people with cases, a cyclist, people behind the glass, a second bus. W.walkBlocks for all of it; the way along z 0 to the door and the stairs' feet stay free.
- Part 5, the train against the drawing: not begun. Outside stairs: floors and points are there (W.station.stairs), nobody walks them yet.
- Not run: frame time against the trial, entering LA's time, old saves, night pictures, footbridge both ways, going home, Kuber and bus, touches, whole affected tests, build:web, smoke.

## Run so far (30 December)
- Trip out (play-check --part latrain1) and home (latrain2), Medium, 9:00: both "done", 0 page errors, no long stands; the only jumps are the change of world and the train's start. Walked: platform, gallery,
  footbridge out, front door in, ticket, hall stair up, platform, train. NOT walked: hall stair down and out by the front door on arrival; footbridge in; anything at night.
- Affected tests: `node scripts/affected-tests.mjs 386443be` (origin/main has no merge base in a shallow clone): 86 of 718 files, one failure (the bin's place in the source), cured, that file and bundle-load 312 of 312 after it;
  the 86 were not run again as a whole. build:site, build:web, smoke (0 page errors).
- Sheets: docs/la-station/sheet-1.jpg, sheet-2.jpg, by scripts/la-still.cjs; hours 9.2 and 17.4 (7.6 is night at this season). The train is missing in them: put one at W.station.stopS before Jeremiah sees them.

## Seen in the pictures, to do
- The glass is greyer than the drawing's warm front, most of all in the morning; the girders in shade go very dark blue; the front stair's steps are open underneath (drawn closed).
- The south edge of the plaza ends straight against bare ground (z +60).
- The models took 3.5 s to load under the software renderer, 12.4 s with two browsers at once (the trip waits 12 s at most): measure entering LA against the trial, and make the files smaller if needed (0.95 MB each).

## From the coordinator (plan approved 30 December; the message arrived after the work above)
1. The tunnel's hill must look like land that belongs there: from the street, from Explore above, from the train. Seen so far only from the line and small in the trip's pictures: it stands alone on flat ground, so it needs work.
2. Check what hung on the old numbers: Kuber and bus stops, traffic at the kerb (the standing bus and taxi are new there), the station parking, explore.js's station view, lalook / lashops / lalife. Changed so far: lacity (camera box), lashops (hall lamp), lalook (flag), labridge, latrip.
3. The ride: out of the tunnel he should see the town come up. Now he sits facing east, over the other tracks (play-check --part latrain1 --from 134 --to 160).
