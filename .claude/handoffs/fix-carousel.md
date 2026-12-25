Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution.
Branch fix/carousel (Carousel #1 and #2, 2026-12-24), from fix/carousel-horses 7162355. NOT live, for update 3. Pictures: fix-carousel/carousel-day.jpg, carousel-evening.jpg (2560 wide, High).

## 1. Horses' triangles (js/lacoast.js laCarouselCarved)
- carousel-horse-far.glb by tools/blender/la-vehicles/carousel_horse_far.py (run after carousel_horse.py): Mid 2,516, Far 832, Shade 208, Block 47 triangles; one skin each, carving, colours and brass baked on to pictures. The carved horse within 5.5 u (out again at 6) and always the ridden one; the far one from 11.3 u (back at 10.6).
- High, shadows in, horses alone, two turns of the platform: 10 u 41,046 and 48,680 at most (was 153,000); 17 u 11,300 (was 81,000). 4 to 12 draws; the whole carousel 21 at most.
- Compared in still pictures at each change (1920x1080): hardly to be told apart. Not watched as a film while it turns.

## 2. BUG-505, the carousel (laCarouselHouse, carousel.glb, tools/blender/la-vehicles/carousel.py)
- Platform, drum (five painted panels, five mirrors), ceiling and rounding boards turn with the horses; posts, canopy and dome stand. Near about 39,000 triangles, from 14 u of its middle about 26,000 (back at 13), from 39 u 13,216 (back at 37), its own shadow shape. No new lights: bulbs glow by W.nightMats. The name hangs on a crest over the gate, its post is gone. The plain shapes stay until the file is in.
- Boarding (part ride-horse, High, seed 7; measured before the last changes to paint, beam and canopy, none of them near him): trunk, thighs and shins 0 s on, ride and off, every number the same as on 7162355.
- tests/carousel.test.js: sizes, posts, poles under the canopy, nothing hanging in the air, cost.

## 3. BUG-501, wheels on steep places (js/vehicles.js axlesStand)
- Cause: the wheels' middle was left out of the sum, and axles in a scaled group were counted at the wrong place (mixer, forklift). First and last axle off the floor, worst of 109 places x 3 headings: pickup 9.5 -> 0.0 cm, dump truck 13.9 -> 0.1, mixer -> 0.5, grader 23.7 -> 0.5.
- NOT cured: a middle axle where the ground breaks off (x -30): 82 to 88 cm into it (92 to 106 before); it would need springs of its own. Dozer and excavator as they were (one wheel counted). Only height and lean change, not x and z; no trip was driven.

## Frame time (Carousel #2): much cheaper, not yet level with the plain one on the clock
No graphics card in the container (drawn in software); its clock swings, the same thing twice was up to 6 % apart on the walk and up to 13 % in one page. So dots shaded are counted too (stencil), and that count repeats.
- Cause: painted from the bottom up (deck, drum, pictures, boards: 772,000 dots shaded for 453,000 seen at 17 u), and drawn after the town it hides. Triangles, draws and shadow hardly showed.
- Cures: triangles stored from the outside in (carousel.py; near and further forms have the very same triangles as before); house renderOrder -1, horses -2 and nearest first; a light form from 39 u (13,216 triangles, was 25,842); dark lamps and the sun behind a face left out (laDarkLightsOut: 0 dots differ, day and evening); matt paint takes its shine from the even sky (laMattPaint: at most 21 of 255 in a dot, mean under 0.7).
- Dots of the whole picture on the walk, the game's joining on (16:9, 960x540), plain / before / now: place 5 493,000 / 1,022,000 / 596,000; place 8 368,000 / 908,000 / 522,000; place 0 575,000 / 582,000 / 601,000. (Before, at places 0 to 2 and 9 to 11, is close to the plain one: perhaps not all of it was drawn there; not looked into.)
- Walk, whole carousel with horses against the plain one with plain horses: this build with and without its files +13.2, +11.2, +8.5, +12.9 % (live against itself 0.7, -0.9, 4.1, 6.4 %), against the live build +5.9 % (0.1 %). Was +21 to 27 %. The last one (+12.9) has all cures in it. Only the horses new +7.8 %, only the house new +17.1 % (one run).
- In one page with the joining off (bench.cjs) new against plain is about level at 5 to 40 u on High, Balanced and Low; there the town hides itself less, so the walk is the truer one.
- What is left is surface: a ceiling, boards and a drum where the plain one shows bare sky. Lighting is about a fifth of a dot's cost. Next ideas, not tried: the sky drawn last (js/realism.js, it is drawn first behind everything, all over the game); laDarkLightsOut for every material in the game (same picture; measured 0 to 2 % here).

## Checks (Carousel #2)
Affected tests on the last code: 174 of 174 files (base 7162355). Smoke: 168 models, 0 page errors. build:web: done. Boarding (ride-horse, High, seed 7, last code): trunk, thighs, shins 0 s on, ride, off. A save made in LA on the live build (31c745e) loads: all kept, 0 errors (live-old-save IN_LA=1 now holds his own plans and waits longer). LA left and entered four times: heap 130 -> 142 MB, buffers 202 -> 205 MB (live 135 -> 157, 195 -> 267); the same 11 "aborted" messages on both. One turn filmed in 120 steps, High: 39 changes of form, each at most 2 % of the dots, a step of turning about half: no jump. By eye before beside after: High 5, 10, 17, 30, 38 to 45 u day and evening, Balanced and Low 5 to 30 u day, 17 u evening: the same; the last code (laMattPaint) once more on High at 10 and 17 u, day and evening: the same. Balanced and Low not looked at again after it.
## Open, not checked
Frame time on a real card. Full npm test. Once in 11 picture runs, four browsers at a time on Low: "null center" in twinBatchHolds (js/twins.js: r.geo.boundingSphere gone). The carousel is never in that list (renderOrder), it did not come back in 8 runs with a trap; cause unknown.
## Commands
node .claude/handoffs/fix-carousel/look.cjs (pictures, cost), walk.cjs (frame time; DOTS=1 counts dots, MORE= more builds; the plain one: cp -al _site and take the three carousel*.glb out), bench.cjs (one page, parts off, only the carousel with SOLO=1), turn.cjs (one turn), kerb.cjs (wheels); hits.js: the boarding HOOK for these horses.
