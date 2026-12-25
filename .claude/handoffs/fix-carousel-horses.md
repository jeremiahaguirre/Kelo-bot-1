Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution.
Branch fix/carousel-horses (Boarding #2, 2026-12-24), from fix/bike-boarding 19d4c5f. NOT live, for update 3. Not shown to Jeremiah yet: fix-carousel-horses/carousel-horses.jpg (one picture, 2560 wide, High, by day, Kelo riding).

## BUG-500: real carousel horses
- assets/models/la-vehicles/carousel-horse.glb (453 KB) by tools/blender/la-vehicles/carousel_horse.py (needs numpy for Blender's Python 3.12: PYTHONPATH=<dir>; DRAFT=1 skips the slow last step). One carved jumper with tack, twisted brass pole, mounting block in the platform's cream and red.
- js/lacoast.js laCarouselCarved: six surfaces and two shadow shapes, each drawn once for all ten; coat, hair and cloth in five colour sets (LA_HORSE_COLOURS). cr.horses[i] are still the groups that go up and down, now empty. The pole goes up and down with the horse on a steel rod that stays on the platform. The old plain horses (laCarouselDrawn) stand there until the file is in, or if it never comes.
- Spots of LA_HORSE kept, checked against the file by tests/carousel-horse.test.js; nothing floating: tests/vehicle-holds.test.js.
- Boarding (part ride-horse, High, seed 7, Classic and Galaxy): trunk, thighs and shins over 3 cm deep: 0 s on, 0 s in the ride, 0 s off. Forearms (not in that count): against the pole he holds up to 4.7 cm in the ride; 0.17 s in the reins or saddle and one frame in the coat getting on.
- Cost, High, 1280x720, the carousel alone (spin shown less hidden), base -> now:
  | camera | draws | triangles |
  |---|---|---|
  | about 9 to 11 u from its middle | 21 or 22 -> 6 | 4,700 -> 153,000 |
  | 17 to 18 u | 22 -> 6 | 4,760 -> 81,000 |
  Whole frame there 780,000 to 1,050,000 triangles. So FEWER draws but MORE triangles than live. Frame time not measured. At 42 u in the evening, with the shadow pass in it, 8 draws and 60,000 triangles (the base by day: 31 and 9,520). At 80 u only an earlier build was measured: 8 draws, 36,000 (base 31 and 9,520). The shadow uses the plainer lists.
- Plainer lists for further off: at 17 u compared side by side with the finest, no difference seen.

## BUG-501: parked across a kerb
- Cause, two sums: parked stood on the ground under its middle; and while he got on, the ridden height was asked where HE stood, not the bike. Now one sum, axlesGroundY (js/vehicles.js), for both, and at the vehicle's own place.
- Bike taken at 10,6: its biggest step in one frame 10.6 cm before, 0 now (part ride-bike-town, both builds).
- Ten land and snow vehicles at 109 places x 3 headings (fix-carousel-horses/kerb.cjs): parked against ridden, worst 113 cm (grader on the bank) before, 0.0 now.
- Wheels off the floor, worst: bike and snowmobile 0.1 cm, e-scooter 0.2, forklift 1.1. NOT cured on the steepest places for those whose wheels are not centred on their middle: pickup 9.5 cm, dump truck 13.9, mixer 19.2, grader 23.7 (they were 18 to 116). Dozer 19.6 and excavator 34.5 mean nothing: only one of their wheels is counted, they stand on tracks. A cure needs the pitch sum in vehicleRideFrame too, which is Driving's.
- Old save made on the base build: loads, 0 page errors, each vehicle drawn at one height only from the first frame. The loading put them back in their bays, so one parked on a kerb was not tried by a load.

## Checked besides
LA left and entered again twice, and the file missing (404): 0 page errors, the plain horses stand in. Smoke: 168 models, 0 page errors. Looked at alone, on the pier by day and in the evening (High).

Tests: 173 affected files (base 19d4c5f): all passed but two (escooter, maintenance: their stand-in vehicles are no real shapes); one guard put in vehHalfBase, after it those two and the three of this work pass; the other 168 were not run again.

## Not checked
Full npm test, build:web, Low and Medium by eye, the other 28 skins, whether the graphics card's memory of the horses is given back on leaving LA.

## Commands
- node .claude/handoffs/fix-carousel-horses/pier.cjs _site out 13 "0,3.2,17,0,2.2,5"   pictures and counts; kerb.cjs _site
- hits.js: the HOOK of fix-bike-boarding that also sees the instanced horses.

## Next, not started (coordinator, 2026-12-24 05:42; Boarding #2 handed off at about 200k context)
The horse itself: "excellent, that is the level". 153,000 triangles for one carousel is too much. On this same branch:
1. Triangles. The full horse only for the one he rides and any within about 4 u of the camera; the others a middle one (about 4,000, smooth normals, same outline and colours), from about 14 u a far one (about 800). No pop while the platform turns: compare pictures at each change. Shadows from the middle or far one. Aim: under 50,000 at 10 u, under 12,000 at 17 u, draws no more than live (22 for this carousel by my count on the base). Frame time by the same walk against live in turns, long enough that a build against itself is within 1 %; if the clock will not settle, say so.
   - Now all ten share ONE list: L.dots in laCarouselCarved picks it by the nearest horse there can be (middle less 6.5 u, times 0.6). The lists already in the file, one horse and stand: 15,331 / 8,081 / 4,003 / 2,141 / 1,079 triangles; shadow 14,640 / 3,825 / 1,974 (never the finest is used).
   - Sums, not tried: one full horse and nine of 4,003 are 51,000, so the third list alone just misses 50,000; ten of 1,079 are 10,800. Three sets of six surfaces are 18 draws and the shadows come on top, so count.
   - The full horse's coat has its normals from the skin before thinning (round_n in the script); the plainer lists use the same corners, so they have them too.
   - pier.cjs counts the frame with the carousel shown and hidden: the rest of the frame changes between the two now and then (negative numbers came out). Take the fixed value of several runs. It holds the carousel still at the gate.
2. BUG-505, the rest of the carousel by the same Blender way: turned, painted floorboards with a trim (now a yellow drum with dirt spots); a centre drum with painted panels and mirrors, plain bright panels, no real reflection (now a speckled column); rounding boards with gold scrolls and small bulbs lit in the evening, emissive, no new lights; a striped canopy. Few draws, merged by material.
   - All in js/lacoast.js, in the pier's builder from "The carousel near the pier's land end". Keep: the platform 7.2 u in radius, 0.4 high, and its walking proxy in PF; eight posts at 8.0 u; the gate to the south. The pole runs up into the ceiling at 6.2 u over the platform (measured from the cone's sums, not in the game).
   - The block's cream 0xfde68a and red 0xb91c1c in the script were taken to match the platform: change them with it.
3. BUG-501, wheels off the floor on steep places (pickup 9.5 cm, dump truck 14, mixer 19, grader 24): the pitch sum in vehicleRideFrame, ours now, the coordinator tells Driving #43. Only if it changes no way or trip.
   - The floor is asked at halfBase before and behind the vehicle's own middle, but these wheels' middle lies off it (pickup 12.2 cm, dump truck 13.5, mixer -23.6, grader 26.8). Idea, not tried: ask at the axles' true places and take off what the pitch lifts the middle by, the same in axlesGroundY and in the slope. The dozer and the excavator count one wheel only: leave them as they are. The pitch is also held to 0.35 rad.
   - kerb.cjs measures it, but works the pitch out by itself: change its sum along with the game's.
Report once, with one picture of the whole carousel by day and one by evening. Picture of him riding: solid-film.cjs with parts.cjs of fix-bike-boarding put into PARTS (as its film.sh does), part ride-horse, camera "2.7,0.8,2.9", 21.8 s, WIDTH=2560.
