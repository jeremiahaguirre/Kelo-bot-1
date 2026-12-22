# fix/la-rooms (Camera and LA rooms #8, 2026-12-22), on trial/thirtyfirst ccf1d8b0 + main

## Done
- BUG-148: perfInstances / perfStandIns (js/perf.js) kept the ball of all the copies on the geometry; three r187 moves that by every copy again. Now `perfInstanceBounds(mesh)` puts ball and box on the
  mesh. Call it when copies move or a geometry is swapped. `perfBallOf(o)`: the ball to ask for, instanced or not. `perfDriftBall(points, by)`: points that drift. Sweep (balls.cjs): 0 balls that do not
  hold their mesh, home and LA. Also culled by an old ball before: drill sparks, mining debris, machine chips, butterflies, fireflies, falling leaves.
- Follow view: with the lens near him the view grows wider (fcamFovFor, at most 76 degrees, 60 a second) instead of his head bigger; the lens moves as before. Same frames, head over a third, before -> now:
  house 9.2 -> 3.7, 6.2 -> 1.1, 2.2 -> 0, 1.8 -> 0 % (four walks); penthouse 9 -> 4, 8 -> 3 %; streets, hall, two shops 0 %; 0 cuts.
  Tried and dropped: tipping the view up beside an unknown wall (penthouse 10 %).
- BUG-149: laHallLightFrame (js/lashops.js): LA's one room light stands for the hall's lamps after dark. No new light.
- BUG-141: Fresnel heads on the stage's grid (laStageGridLamps), working light 55 -> 130, for a take 16 -> 45 and spots 52 -> 90. Lower third of the picture 90 -> 143 (work), 82 -> 124 (take) of 255.
- BUG-140: real winter was green too (only the town's own mesh was recoloured). Snow in the ground shader (keloSnow, js/realism.js), eased by js/seasons.js seasonSnowStep. Ground alone in winter, High, least of
  25 frames, before -> now: meadow 103 -> 98, forest 337 -> 331, quarry 181 -> 161, shore 172 -> 172, runway 101 -> 96 ms. Low, two runs: forest 175 -> 183 and 171 -> 187 (medians 239 -> 236, 236 -> 217), the rest
  up or down between runs. Software GL. High was measured before the last small change for Low.
- js/look.js: the baked mountain shadow ended in a straight line (seen on the snow): faded out at its edge.
- js/roomsight.js: 14 LA rooms (laShopShell), Storehouse, Museum. Draw calls: Storehouse 1028 -> 645, Museum 842 -> 505 (Low); LA shops 20 to 70 % fewer. Pixel check on High and Low, lens in the
  open front too: nothing missing; up to 42 pixels in all views of a room differ, each on a solid wall (stray specks through hairline seams that are drawn without it, BUG-129's kind).

## Not done / not checked
- Penthouse 3 to 4 %: the lens is 1.0 to 1.2 u behind him for a moment beside the lift.
- Station hall, lounge, penthouse, Pacific Motors are glass all round: not in roomsight.js.
- Doors opening: the front counts as open always, so nothing hangs on a door; not filmed. A real graphics card: not measured.
- The town's own ground still turns white in one step at the season change, as before.

## Looks wrong or unlike LA (fix-la-rooms/la-day.jpg, la-night.jpg; still pictures, no people in them)
1. Night: the glow of signs and bulbs tints the whole picture (Bright Byte blue, Star Lane pink, wheel, carousel and boardwalk yellow fog).
2. Day: the ground round the arcade, food stalls and bike rental is dark dug soil; it should be paving or sand.
3. Studio lot: ground nearly black by day; stage 2, casting, costume and the walls across from the park are big and bare.
4. Palms stand right in front of the studio gate and the office tower's door, a lamp post before the arcade's; trunks look too thick (not measured).
5. Night: pier stalls, backlot, stage 2, plaza, park and coaster have no light of their own.
6. Shops by day and night: ceiling and walls close to white; the ice cream shop's back wall is bare from the door.
7. Pavements dark grey, daylight dull: LA's are pale concrete in hard sun.

## Gates
ad98e8f: npm test 2955 pass, 0 fail, 0 skipped; syntax, duplicate names, both builds ok; smoke 151 models, 0 errors; a save made on main loads, 0 errors. After it only the ground shader's
snow lines changed (js/realism.js): its tests, the bundle test, build and smoke again, not the whole suite.

## Commands: .claude/handoffs/fix-la-rooms-probes (each file's head says how)
balls.cjs, roomprobe.cjs, laprobe.cjs, laview.cjs, walkla.cjs, sightrooms.cjs, ground-winter.cjs
