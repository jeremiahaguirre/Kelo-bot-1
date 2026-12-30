# fix/la-days (LA days #1), from trial/update4c 4a44fc9, with fix/daily-life b82b445 merged. No pull request, no AI lines
Finds: la-days/finds.md. Scenes: la-days/run.sh with day.js, spots.js, shoot.js, pairs.js (same spots on any build), ride.js (coaster, way to the pier), nightway.js and trainlight.js (way home at night), kuber.js, wish.js; sheets.cjs; ways-list.cjs is the list for the frozen checker (branch fix/live-count, XJ=); frame-pairs.sh (frame times in both orders).
| point | state |
|---|---|
| 1 days | 7:00 to midnight of both looked at (203 sheets): first halves on the trial, evenings on READY 1's build |
| live's days, log only | not begun |
| day A again with fix/daily-life (coffees, same shops, eating when full) | not begun |
| 2 his list | earlier by LA-CHECK; new here: skateboard, food truck, cafe, coaster, train at night, Kuber of his own wish |
| 3 ways, touches | list written, not played |
| 4 frames, beach at night | not begun |
| 5 cures, READY 1 | pavements, corners, T-junctions; seat on the ground; skateboard; cafe bar; film lamps; Kuber from 200 m on and the short way; posts, bench legs, horses at the pier's end |
| 5 cures, READY 2 | people's shoulders; set wall keeps its colour in a take; the black thing under the microphone was a film lamp's flap through the back wall (lamp moved); cafe's server with a face to see, board lit; coaster cars he sits in (coaster-car.glb); footbridge's end no longer burnt white; train lit on the way home; plazas and Walk of Fame end at the kerb (toKerb: the Kuber stood on paving); from the pavement he starts along the street (laNavFrom), straight to the pick-up place; saddle card |
All of READY 2's cures were seen in play except: the way to the pick-up place (it was right in the one Kuber ride seen; the long detour of the evening was not played again).
Checks of READY 2: affected 123 of 123 files (base b82b445), both builds, bundle-load and guard-names, smoke 0 page errors 0 local 4xx, live's save made in LA 0 page errors. Frames: see below.
Frames: one run of scripts/perf-same.cjs says nothing under about 5 %: a build against itself gave -2.0 and -4.7 %. So READY 1's "+0.2 %" was luck too. Take frame-pairs.sh.
Open: Sunset walk and cafe tables nearly black at night; gondola faded but its bar left hanging (camera); he swims in jacket and backpack.
Traps: `npm run smoke` takes _site; affected-tests needs the base named (b82b445); Blender here needs PYTHONPATH=/usr/lib/python3/dist-packages; three copies in perf-same.cjs run out of memory.
