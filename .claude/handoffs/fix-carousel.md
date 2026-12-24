Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution.
Branch fix/carousel (Carousel #1, 2026-12-24), from fix/carousel-horses 7162355. NOT live, for update 3. Pictures: fix-carousel/carousel-day.jpg, carousel-evening.jpg (2560 wide, High).

## 1. Horses' triangles (js/lacoast.js laCarouselCarved)
- carousel-horse-far.glb by tools/blender/la-vehicles/carousel_horse_far.py (run after carousel_horse.py): Mid 2,516, Far 832, Shade 208, Block 47 triangles; one skin each, carving, colours and brass baked on to pictures. The carved horse within 5.5 u (out again at 6) and always the ridden one; the far one from 11.3 u (back at 10.6).
- High, shadows in, horses alone, two turns of the platform: 10 u 41,046 and 48,680 at most (was 153,000); 17 u 11,300 (was 81,000). 4 to 12 draws; the whole carousel 21 at most.
- Compared in still pictures at each change (1920x1080): hardly to be told apart. Not watched as a film while it turns.

## 2. BUG-505, the carousel (laCarouselHouse, carousel.glb, tools/blender/la-vehicles/carousel.py)
- Platform, drum (five painted panels, five mirrors), ceiling and rounding boards turn with the horses; posts, canopy and dome stand. Near about 39,000 triangles, from 14 u of its middle about 26,000 (back at 13), its own shadow shape. No new lights: bulbs glow by W.nightMats. The name hangs on a crest over the gate, its post is gone. The plain shapes stay until the file is in.
- Boarding (part ride-horse, High, seed 7; measured before the last changes to paint, beam and canopy, none of them near him): trunk, thighs and shins 0 s on, ride and off, every number the same as on 7162355.
- tests/carousel.test.js: sizes, posts, poles under the canopy, nothing hanging in the air, cost.

## 3. BUG-501, wheels on steep places (js/vehicles.js axlesStand)
- Cause: the wheels' middle was left out of the sum, and axles in a scaled group were counted at the wrong place (mixer, forklift). First and last axle off the floor, worst of 109 places x 3 headings: pickup 9.5 -> 0.0 cm, dump truck 13.9 -> 0.1, mixer -> 0.5, grader 23.7 -> 0.5.
- NOT cured: a middle axle where the ground breaks off (x -30): 82 to 88 cm into it (92 to 106 before); it would need springs of its own. Dozer and excavator as they were (one wheel counted). Only height and lean change, not x and z; no trip was driven.

## Frame time: the clock did not settle, and it is dearer here
No graphics card in the container (drawn in software). walk.cjs, live / this / live again: this +27.1 % with live against itself 2.8 %, then +20.8 % with -9.9 %. In one page, new house against the plain one, same horses: 1216 against 1079 ms (+13 %). Mostly painted surface, not triangles. To be measured on a real card before it goes live.

## Checks
Affected tests: 174 files (base 7162355), 2 failures, both in the far horse's step, cured; those files then 108 of 108. The 174 were not run again. Smoke: 168 models, 0 page errors. Old save made on live at home: loads, all kept, 0 errors.
## Not checked
Full npm test, build:web, Low and Medium by eye, a save made in LA (live-old-save IN_LA=1 did not reach LA on the live build), LA left and entered again, memory given back, frame time on a real card.
## Commands
node .claude/handoffs/fix-carousel/look.cjs (pictures, cost), walk.cjs (frame time), kerb.cjs (wheels); hits.js: the boarding HOOK for these horses.
