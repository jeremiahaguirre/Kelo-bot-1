Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/hands-items7 (Hands and items #7, 2026-12-24)
Base: fix/hands-items6 878a50f5. Joined: fix/world-looks2 1492b531, fix/solid-vehicles9 26d8a416 (with 8), fix/solid-world11 c52f645d. Boats: BOAT_PUSH kept, e0f64e28's boatClose left out.

## Done
- BUG-463, High, 7:00: the pale veil over the boat was a second mist sheet (js/weather.js, 0.35 u over the lake), not the one world-looks2 cured. It thins out round the boat he rides (js/boatwater.js boatMistOff). Ten pictures on one trip, six looked at close: no veil. mist-before-after.jpg. Spray and wake: Driving #39's cure is in.
- BUG-331, High pictures: one surfboard from rack to wave and back (js/lacoast.js laBoardMount, laBoardHop, laBoardDismount). The rental board hung flat across his face, 35 cm from his palms; now held as a long thing, checker at most 3 cm. The stop at (-239.4,77.2) was not met in any run; the whole trip ends.
- New, cured: a turn made longer as he sets off made him whirl round and round (js/kelo-mocap.js turnTop, js/animations.js). Test fails without it.
- BUG-342, High, from their own bays, 45 to 100 %: screening plant, paver, excavator. On Low also crusher and bulldozer. Nozzle to palm at most 16 cm. js/fueldepot.js: no line or stop on the taxiway, lines as far as the plant's site, FUEL_TOW_ROOM 3.4 u to walk between rig and machine. js/fuelhose.js: only the screening plant's filler place.
- BUG-359: Coastal Beach Gear sells real models off open shelves, umbrellas rolled in a bin; all eight at most 19 cm from the nearer palm once he has them (High, before the tee rail, which is as it was). "A maple board" is 36 x 6 x 1 in (was 12 x 9). beach-gear.jpg.
- BUG-363's rest: snowmobile up the mountain and home 103 to 116 s, 7 of 7 (six on Low, one on High), not my cure. Chop a tree 348 s with fetching the axe, cured before (Small bugs #2).
- BUG-475: it was the pump's suction pipe. He takes and lays the filters from the pan's far corner (js/oilchange.js oilEmpty and the stocking of the pan). Head in the pump: paver 19 cm 1.7 s to 4 cm 0.2 s; tandem roller after: 4 cm 0.1 s (before the last 14 cm of where he stands). Filters at most 7 and 20 cm from his palm. Low.
- scripts/hands-check.cjs: LEVEL, OWN, TRACE; it now brings the matrices up to date each frame (the plant's raised barrier counted as down and held the truck).

## Tests
457 affected files against 878a50f5 on df0a1d7b: all pass. After joining solid-world11 and BUG-475: see the last line. NOT run: full npm test as such, build:web, smoke, an old save, frame time of the shop's new goods.

## Open
1. BUG-342: the empty low-loader still sticks at (68.5,-109.3) on its way to the pump (Driving's; fix-solid-vehicles9.md, Open 1).
2. BUG-363: the farm lane (Farm #14): not looked at.
3. Snowmobile: once, right after a call that had failed, it gave up at (61,2) after 30 s and came home; not seen again.
4. The carried surfboard or umbrella against door frames was not measured (the checker leaves out what he holds).
5. After sunset or in rain: the mist in parked boats is as it was (only the boat he rides, or rode last, is kept clear).
6. BUG-475 on an engine oil change with an air filter: not played.

## Tools (fix-hands-items7/)
live.cjs, up.sh, ask.sh: one page kept open on the checker's clock, asked with small scripts; __pic(name, eye, at) takes a picture (paths inside point to a scratch folder and /tmp/q). `OWN=1 LEVEL=high TRACE=1 node scripts/hands-check.cjs fuel-screen`.
