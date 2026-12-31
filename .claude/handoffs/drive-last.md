# Driving #40 (2026-12-31), branch fix/drive-last from trial/update4c 8e3e03f01. For update 4, NOT live. No PR, no AI lines
READY 1 = a921173276137ab812933c4a96ce2ecb988f3a72 (312 of 312 affected files). READY 2 = the code of ab9e0ec53330bd94892a255697912d32dbc138f3 (after it only notes and tools). Live = main code dd79b23dd.
## BUG-781, cured (js/vehicles.js driveVehicleRun; tests/drive-from-the-seat)
A drive asked for while he sits in the vehicle without the word `seated` set the target to the spot beside its own door and began a second climb-in: vehClimbFrame put it back each frame, the drive moved it on. Now riding it IS seated; a climb-in still running is waited for.
drive.cjs --snap 1, seed 7, frames with over 1.2 u, before / after: pickup 53 / 0, go-kart 80 / 0. Jaw crusher, short legs [40,3.87] and [30,3.87]: no jump seen on either build, second climbs 3 / 0 (its jump of Camera #4 not found again).
Does a job of the game do it? Not one found: the callers with stayIn read all say seated after it; crate from the Post Office pad, boats, mixer, played with every climb logged: 0.
## BUG-783, the grown game, live / now (tl.sh, show.py: what he does second by second)
- Trade Counter 12.3 / 16.2 s (was 41.5): jobMs('trade.counter.sell') was a whole world minute, 30 s with his hand on the ledge. Now 6 s and 1.2 s at the end, a word for each lot as before.
- Boats: the same code but for one line; the three spots are dice. With the same spots 61.8 / 61.8 s, step for step. Nothing changed.
- Mixer "to anywhere": live stops at (70,-25) and says it is as near as it goes; now it reaches the meadow (-58,-10). 250 / 366 s in my plays. Home from there about 210 s, some 13 s of all that standing (live 7). Same round for both (join21): 205.5 / 211.9 s. Nothing changed.
## BUG-752
- Plasma table, grown game, High, hitches.cjs --grown 1: the +6 % did NOT come back. Alone: live first 8.22 / 7.57 ms, ours first 8.31 / 7.66 (-8 % both). In the whole town row: ours first 8.24 / 9.04 (+10 %), live first 9.96 / 8.35 (-16 %): the build that runs first is the slower one. The two orders together 9.10 / 8.70, -4 %. By function (share.mjs) nothing stands out: no search of all things. So nothing cured there. Whole town row, both orders: live 8.09 and 8.90, now 7.37 and 7.13 ms.
  The walk to the Workshop stays +16 and +35 % a frame, with half the frames (207 against 401): less in all.
- The film hall's monitors on Low (js/lastudio.js laHallViewKind; tests/la-monitor-shaders), cured as the house mirror: monitor.cjs, first eight drawings: before 10 new shaders (8 in the first frame, 203.5 ms; then 74.1 and 50.6), after 0, at most 5.6 ms. (8, not the 43 of the mirror.) High: 0 new, unchanged way. Pictures looked at: on Low the set's wall is now its own yellow in the monitor, it was orange. Live has no such hall? Not looked at.
## Not run
Full npm test, solid-check over the list, a whole LA day. Level changed in the middle of a shoot: unit test only.
## Tools (drive-last/, replace SCRATCH)
drive.cjs (snap also logs each climb), tl.x.js + tl.sh + show.py, hp.sh (hitches on two builds in a row), monitor.cjs.
