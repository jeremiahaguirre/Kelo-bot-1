Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/faster-start2 (Faster start #2, 2026-12-23), on trial/eightythird; software drawing, 4 cores; NO graphics card, no Windows machine, no real phone measured
## Done
- BUG-399 (lens): cc6cac7367f3cb14a2958a7ec2075d7315e6087b, d537cff3c9ef5dd74a4c2e1bb855996a288c1295, eabf8e0cc43a340181c0bc3494c891113682ed7a, joined into the trial by the coordinator. Four hidden frames a second had left the lens 4.4 to 8.7 m off at the showing (main 2.1 to 4.1). Now 0.00 to 0.01 m in 40 of 40 (town, house, Workshop, far away; High and Low; he held still).
- Old saves made on main at home and in LA load, 0 page errors. A save made in LA wakes up at home (main too); riding is not saved.
- BUG-416 = BUG-428: every frame about 5 ms dearer on High for the first 20 s, no single long task. Cause: shader stand-ins made with Object.create(realMesh): the real one gets a hidden class of its own (695 things, main 197). Cure (copies): 7 things, own work a frame 33.5 -> 28.4 ms, main 26.1. On the trial as 888cd09ab2adab24c889a3e091d9fdff2707345c (Machine looks #12, js/latrip.js too); there too 7 things. Object.create of the scene itself stays in js/shaderwarm.js twice: one object, no matter.
## Numbers (medians, main / this)
| What | main | here |
|---|---|---|
| High cold, 3 starts (real shaders, before the lens cure) | 9444 (5569 to 9447) | 7247 |
| High second visit, 3 | 4403 | 5186 |
| Low 390x844 cold, 4 | 5139 | 6240 |
| Script work only, High / Low, 3 | 4296 / 3315 | 5113 / 4075 |
| First 60 s, longest frame High, 3 starts (before the BUG-416 cure) | 108 120 126 | 109 108 99 |
| the same on Low | 83 118 110 | 53 77 76 |
## First 60 s on bc9514aceb93f8d522e4886259e361d105a4f00a (888cd09a in it), script work only, 3 starts each, one browser, he does what he likes; main / this
| What | High | fast 390x844 |
|---|---|---|
| mean frame, ms | 34.1 32.0 32.1 / 35.2 39.4 35.9 | 17.3 17.0 17.1 / 19.4 18.1 17.3 |
| his own work a frame from 4 s on, middle | 16.3 14.9 15.4 / 17.4 22.0 19.5 | 11.3 10.6 11.1 / 12.6 13.5 11.2 |
| frames over 50 ms | 59 42 27 / 81 79 56 (before the cure 306 198 66) | 1 1 1 / 3 3 1 |
| longest frame | 114 109 97 / 86 88 109 | 102 105 83 / 53 64 56 |
| shaders at the showing, after about 50 s | 121 -> 136 / 136 -> 168 | 95 -> 107 / 110 -> 129 |
| first picture | 4005 / 4999 | 3378 / 4126 |
NOT within the coordinator's 3 % on High: mean frame about 12 % over main (middle of three).
## Next
1. The rest over main on High. Profiles (he held still, 2 starts each): projectObject 6.6 against 5.0 ms, frustum tests 2.9 against 2.3, frame hooks 3.1 against 2.3, shadows 5.8 against 5.1. js/matrixfast.js is not it (2.7 against main's 2.8). Things in sight 4,020 against 3,920. It is older than the start work (parent of ce10aa51: 26.2 against 23.0): bisect the trial's merges with own work a frame, HOLD=1, 4 starts in turns.
2. About 30 shaders are made after the showing on High (main 15), most in the first 13 s; and 5 at the first quarter turn in the Workshop (main 0). Not looked into.
3. Lamps: once 15 in the shaders here against 9 on main (he held still, a profile run); in the 60 s runs 15 on both. Not explained, probably the hour.
4. One ride into LA on it (High, nothing drawn): it arrives; see the coordinator's message for its gaps; NOT compared with main, late shaders there not counted.
5. The skins, NOT begun: fix/skins4 (Skins #12, session_014qc4kLJum1gMphSMJ2NUAJ), Phoenix = solar_flare, Dragon = ember, Lightning Bot = spark, first and second visit with NET=20 (written, never run). Only the worn skin may load; never a moment without a body.
6. The rest of the start's gap (High 1.0 s, fast 0.75 s; shaders, lettering, roadLayout, loading bays): not begun.
7. On a page slowed 4 times (SLOW=4) the town's models are not in at the showing; they come after 5 to 8 s (main 16 to 18 s).
## Tools
start-probe.cjs: HOLD, NET, THREADS, PROFAFTER, own work a frame. start-after.cjs: what comes in late, the lens, the camera turned at once. hidden-classes.cjs: a count without scatter. Starts scatter by 4 ms a frame: 3 in turns at least. A page patch by eval at DOMContentLoaded never ran: change the code and build instead.
