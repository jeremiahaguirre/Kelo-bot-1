# Handoff: fix/small-bugs4 (Small bugs #4)
Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/small-bugs4: fix/small-bugs3 29ce4bd + trial/eightythird. NOT READY: the full gates, High and Low frame time and an old save have not been run. Goes live after part 1 with its own yes.

For part 1, one sha each
- BUG-401 72c974b1 (joined in part 1 by the coordinator as 2fd87746): the red islet buoy (-14, 24) held the rowboat. The original log names no holder: the buoy is inferred from placed starts. The checks play at graphics level "fast", where that buoy, the mist and the foam are never built.
- BUG-422 the roll-up doors on foot (js/workshopbuilding.js wsDoorSee, wsDoorWayOf, wsDoorLookAhead), on 25380ea8: 2ad4d484450ce350d5d2206a31ce0fef254bc07a. It is the same sensor for all roll-up doors: garage hall, Workshop, both hangars, north building. What opens for a vehicle is as it was.

Done on this branch
- Boats (75c7599e): he brings the boat in stern first with one oar or the paddle, about 6 strokes, its end at the dock's edge at the last; turning on the spot he pulls one oar and pushes the other; going astern the stroke goes the other way; the rowboat's second oar goes out and comes in by his hand. Also: the push-off never ended once he rowed (his hand up to 24 cm off the oar for the whole trip). Played on Low, looked at (rowboat-in, canoe-in, kayak-in.jpg): all three end in their berths, hands on the way in at most 19, 11 and 17 cm off. Not verified: his hand on the second oar on the way out live (test only), Medium and High.
- Snow past the home map (3e33d20c, js/seasons.js snowFar): feet sink, prints; pace and trips as before. By test only, NOT looked at in the browser. Vehicles: nothing changed, their wheels have one height everywhere, at home too.
- The step in the snow at x 90 (e2b51726, js/scene.js siteTileLines): 19.8 cm too low before on Low and Medium (cells of 4), under 5 cm now; High never had it at x 90. By test only, not looked at. Solid world #11 (session_014qc4kL3u7w5JLb6Zy8swUB) gave its go-ahead and wants the sha, to play the parts that cross that edge at LEVEL=high. Its two points: the floor he stands on reads the moved corners (tested); roads crossing x 90 have not been looked at.
- BUG-391 (4058bd8f, js/plants.js paveTruckPose): the truck was parked across the road he was to pave. Replayed with the mix ready: the shovelled and raked passes done, the third (rolling) cut off by the check's 900 s. The end of the job has NOT been seen. The check's own road for this job (-48,-2 to -62,-10) lies across West Road, where the game never lets him build: give it another (I used -46,-40 to -46,-54).
- BUG-395: already cured by bd25a5cf (a tree 5 game minutes, 5 a load); read only.

Open, in order
1. Look at the snow (quarry, plants, farm; x 90 on Low), a road over x 90, and paving to its end.
2. BUG-385, cause found, not cured: putAwayItems (js/storehouse.js) takes up to four things, only the first is in his hands; js/basements.js (goIndoors, "the next thing he brought: already in his arms") makes the next one in his hands at the belt. The first one, too, comes into his hands where he stands. It needs a box he carries them in, or one walk a thing: ask who owns it. belt.cjs shows it.
3. BUG-383 (scooter plug, once) and BUG-370 (snow blower, once): not begun.
4. Other small open lines without an owner, then the full gates, frame time against the trial, an old save, READY.

Tools (.claude/handoffs/fix-small-bugs4/): boat-trips.cjs, buoy-probe.cjs, water-things.cjs (--level low), belt.cjs; do.sh <port> "A canoe" cn plays a landing with pictures (S=<folder with these files and p/>). At most two pages at once: three starve each other and look like a hang.
