Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/faster-start2 (Faster start #2, 2026-12-23), on trial/eightythird; software drawing, 4 cores; NO graphics card, no Windows machine, no real phone measured
## Done
- BUG-399 (lens): cc6cac7367f3cb14a2958a7ec2075d7315e6087b, d537cff3c9ef5dd74a4c2e1bb855996a288c1295, eabf8e0cc43a340181c0bc3494c891113682ed7a, joined into the trial by the coordinator. Four hidden frames a second had left the lens 4.4 to 8.7 m off at the showing (main 2.1 to 4.1). Now 0.00 to 0.01 m in 40 of 40 (town, house, Workshop, far away; High and Low; he held still).
- Old saves made on main at home and in LA load, 0 page errors. A save made in LA wakes up at home (main too); riding is not saved.
- BUG-416 = BUG-428: every frame about 5 ms dearer on High for the first 20 s, no single long task. Cause: shader stand-ins made with Object.create(realMesh): the real one gets a hidden class of its own (695 things, main 197). Cure (copies): 7 things, own work a frame 33.5 -> 28.4 ms, main 26.1. Machine looks #12 (session_014qc4kHqvjFtroPpwvKbc62) pushes it; js/latrip.js laPrepareShaders needs the same.
## Numbers (medians, main / this)
| What | main | here |
|---|---|---|
| High cold, 3 starts (real shaders, before the lens cure) | 9444 (5569 to 9447) | 7247 |
| High second visit, 3 | 4403 | 5186 |
| Low 390x844 cold, 4 | 5139 | 6240 |
| Script work only, High / Low, 3 | 4296 / 3315 | 5113 / 4075 |
| First 60 s, longest frame High, 3 starts (before the BUG-416 cure) | 108 120 126 | 109 108 99 |
| the same on Low | 83 118 110 | 53 77 76 |
## Next
1. Take in Machine looks #12's sha; `HOLD=1 LIGHT=1 AFTER=60` start-probe main against it, one browser alone, 3 to 4 starts, High and Low; hidden-classes.cjs.
2. About 2 ms a frame over main were there before the start work (parent of ce10aa51): cause not found.
3. 5 new shaders at the first quarter turn in the Workshop on High (main 0): not looked into.
4. The skins: fix/skins4 ac4e111edb232d97b747e3fec6830e305dc099ce (Skins #12, session_014qc4kLJum1gMphSMJ2NUAJ) with Phoenix = solar_flare, Dragon = ember, Lightning Bot = spark, first and second visit, `NET=20`; NOT begun. NET is written, never run.
5. The rest of the gap to main at the start (shaders, lettering, roadLayout, loading bays): not begun.
6. On a page slowed 4 times (SLOW=4) the town's models are not in at the showing; they come after 5 to 8 s (main 16 to 18 s).
## Tools
start-probe.cjs: HOLD, NET, THREADS, PROFAFTER, own work a frame. start-after.cjs: what comes in late, the lens, the camera turned at once. hidden-classes.cjs: a count without scatter. Starts scatter by 4 ms a frame: 3 in turns at least. A page patch by eval at DOMContentLoaded never ran: change the code and build instead.
