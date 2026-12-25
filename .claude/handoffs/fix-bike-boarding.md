Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution.
Branch fix/bike-boarding (Boarding #1, 2026-12-24), from fix/la-last 52cba0b. NOT live, for update 3.

## Done: BUG-497, a real step over what he sits astride (js/boarding.js, STEP_OVER; one film of keys for each, one engine for all)
- He steps up beside it, near hand then far hand on the bars, the outer foot onto the near pedal, board or stirrup, up on it, the inner leg over behind the saddle, sits down; getting off is the same backwards. Feet stand still until they lift (monotone curves). It is laid over the frame's own pose (keloClipEndFrame) and goes over into the ride's in 0.3 s. vehClimbU (js/vehicles.js) follows its time.
- For: LA's cruiser, the mountain bike, the snowmobile, the e-scooter (no leg over: one foot up, then the other), the pier carousel's horse. Anything else gets in as before.
- He is small (hip joints 0.65 m up, legs 0.556 m to the ankle), so what did not fit him was changed:
  - Home bike: its saddle was at 0.94 m, his feet hung 24 cm over the pedals all the ride. Now a small's seat tube (375 mm) and the saddle at 0.745 m (tools/blender/vehicles/bike.py, bike.glb, js/gearmodels.js; Blender needs numpy). A CHANGE OF LOOK, not shown to Jeremiah. The pedal on his side is turned down as he gets on.
  - Carousel horses: were boxes his legs went through all the ride, and bobbed while they stood. Now a round barrel, saddle, stirrups, a low step beside each; they go up and down with the turning, horse 0 low at the gate. A CHANGE OF LOOK, not shown either.
- A vehicle is left to the millimetre where it stopped (it was rounded to 0.1 u and jumped up to 4 cm under him as he got off).

## Measured (High, seed 7; hits.js counts trunk, thighs and shins over 3 cm deep in the thing itself, on + off)
| a ride | before | after |
|---|---|---|
| cruiser | 1.20 + 1.20 s, 12.5 cm | 0.57 + 0.40 s |
| mountain bike (2nd ride) | 0.27 + 0.50 s | 0 + 0 |
| e-scooter | 0.10 + 0.60 s | 0 + 0 |
| snowmobile (2nd ride) | 0.90 + 0.60 s | 0.20 + 0.20 s |
| horse | 0.47 + 0.70 s, all 16 s of the ride | 0 + 0, 0 in the ride |
- What is left on the snowmobile is his seat on its saddle, as in the whole ride. On the cruiser too, but for 0.2 s of the standing leg against the crank (3.8 cm).
- Forearms, not in the table: they pass a tube, the bars or the windscreen for 0.03 to 0.5 s as he takes and leaves the grips.
- Getting on 1.6 to 3.3 s (two or three steps up to it are in that, before 3.0), off about as long.
- Whole rides ended with 0 page errors: cruiser 264 s, horse, both rides of the other three. Classic, Galaxy (nebula) and Knight (aegis, seed 23, Fast): the same numbers.
- Pictures looked at frame by frame, on and off: in fix-bike-boarding/.
- Tests: 226 of 226 affected files (base 52cba0b), before the last change to the horses (shadow flags, fewer triangles); after that LA's own files again (407 of 407 tests) and the smoke test. New tests/step-over.test.js. Changed on purpose: vehicle-glb.test.js (the bike fits him, not a size M rider), la-last.test.js (the name of the step). Smoke 168 models, 0 page errors.
- Frame: the film costs 0.17 ms a frame while it runs, nothing else. Carousel 22 meshes (20 before), 4760 triangles (1080). Pier at night, sides swapped: the new build 20 and 18 % faster; earlier runs of the same view went from -11 to +33 %, one build against itself -10 %. No difference proven either way.

## Open, not checked
- "A mountain bike to -10,6" from 30,1 ends false, 20 u short, he gets off: the same before this branch, cause not looked for. So does 10,6 to -20,6.
- Parked across a kerb at 10,6 the bike drops 10 cm the moment he takes it: the same before.
- A bike whose model is not loaded yet when he gets on: he gets in the old way (seen in drive2, which makes it and boards at once).
- Not run: full npm test, build:web, an old save, Balanced, a slope, the adult proportions (?keloadult=1), the other 27 skins, the e-bike from LA at home.

## Commands (npm run build:site first)
- sh .claude/handoffs/fix-solid-world7/hooked.sh; LEVEL=high LOG=1 MYPARTS=.claude/handoffs/fix-bike-boarding/parts.cjs HOOK=.claude/handoffs/fix-bike-boarding/hits.js node scripts/sc-hook.cjs ride-bike,ride-cruiser-short out.json (r.tr; also ride-sled, ride-scooter, ride-horse, ride-cruiser, each with -nebula, -aegis; do not commit sc-hook.cjs)
- sh .claude/handoffs/fix-bike-boarding/film.sh ride-bike out.jpg 60,1.4,3.8 in 160

## Next, not started (coordinator, 2026-12-24; Boarding #1 was over 200k context)
1. BUG-500: real carousel horses instead of the box ones, by a Blender script (tools/blender/, skill kelo-blender-model): modelled head with ears, eyes and bridle, arched neck with mane, round body, legs in a gallop, tail, painted saddle with cloth and stirrups, twisted brass pole; the step a mounting block in the platform's paint. One file, instanced, a few colours, nothing floating (a test), looked at alone first, then on the pier; ONE big picture for Jeremiah, not a film strip.
   - Built now at js/lacoast.js:609 on (inside the pier's builder). Keep what boarding stands on, js/lacoast.js LA_HORSE (units, from the middle of the body, +z its nose): stirrup tread x 0.46, y -0.5 (its top 0.0175 over that), z 0.02; the seat's top y 0.4; pole x 0, z 0.46 (his hands hold it at y 0.66 and 0.90, z 0.40); step.* is the block's box, its top h 0.32 over the deck; low 1.42 is the middle over the deck at the gate.
   - His thighs clear a barrel 0.185 half wide with a saddle 0.2; at 0.3 they were 7 cm in it. The rump may not be over y 0.38: his sole passes 2 to 3 cm over it (tests/step-over.test.js, horse 1.125 m).
   - W.carousel.horses[i] is the group that goes up and down (the ticks set its position.y; laHorseStep reads its matrixWorld): with instances keep such an object for horse 0 at least.
   - To beat: 22 meshes, 4760 triangles under W.carousel.spin (20 and 1080 before this branch). Blender's export needs numpy for its own Python 3.12: pip install --target <dir> numpy, then PYTHONPATH=<dir> blender -b --python ...
2. BUG-501: parked across the kerb at 10,6 the bike drops 10 cm the moment he takes it; it should stand on both wheels where they are. Seen with part ride-bike-town (row "on" of the second ride: thing 10.6). Where to look, not proven: parked it is put at vehicleGroundY(v) (js/vehicles.js:381), ridden at vehRideGroundY (js/vehicles.js:580, used at 609): two different sums.
