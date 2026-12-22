Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/la-looks (LA looks #9, 2026-12-22), on trial/thirtysixth d73e178f + main 041c7614

## Done (pictures: fix-la-looks/before-now.jpg, same spots, 13:00 and 21:00, High)
- BUG-161 glow: the bloom's two widest blurs lay over the whole picture. In LA only the close ones stay (js/lalook.js laLookGlow, on and off with laShowLayers); home has its own back on leaving.
- BUG-161 day: LA used Kelowna's sun (17 degrees at noon in December). skyOver (js/realism.js) sets 34.05 N for LA: 33 degrees. Behind the tunnel's black or the flash.
- Ground: pavements pale concrete, the bare blocks round the arcade, stalls, beach shops and before the station paved (laPaveBlocks), studio asphalt lighter, studio wall sand stucco (was near black).
- Stages: base, belt, buttresses, pipes, ladder, name, poster with lamps (laStageDress); black lining inside stage 2's front.
- Palms: none before the studio gate and the office door; trunks 0.3 m under the crown, 0.5 m at the foot. The arcade's light posts stand either side of its door.
- Night: LA's one free light also stands for the lamps out of doors (laNightPlaces, js/lashops.js); no light added. Lamps' light on the ground is one instanced draw (W.poolSpots, laLampPools). New lamp posts: plaza 9, backlot 8, nearest walking line 6.7 u.
- Shops: room light 90 -> 30, at 0.6 of the height.
- Penthouse, share of frames with his head over a third: 4 -> 0.5 % (max 0.66 -> 0.38), its lobby 2 -> 0 %, 0 cuts: rooms of known size (viewBox), view widens to 80 degrees (was 76). House, cafe, NetNode, Post Office 0 %, 0 cuts.
- BUG-165: LA's solid meshes kept in a list, walked 1 ms a frame (exploreArmKeep). Everything due at once: 17.7 -> 2.6 ms median; single readings to 14 ms, on a machine where fixed work of the same kind also jumps to 18 ms.
- roomsight.js: hall 1030 -> 962 draws, Motors 987 -> 764, lounge 975 -> 802, penthouse 991 -> 784; nothing missing. Doors in 6 steps (5 shops, 2 lifts): same picture with and without.
- Frames against main in turns, sum of least / median ms: Low, 5 places 1055 -> 979 / 1153 -> 1061; High night, 3 places 801 -> 765 / 858 -> 857; High day, 4 places, up or down within noise. Software GL.

## Gates
96122f3c: npm test 3003 pass, 0 fail, 0 skipped; syntax, names, both builds, smoke 153 / 0. After it one line in js/lacoast.js (lamp): LA and bundle tests, no whole suite. Save made on main: wallet and LA unlock kept, 0 errors.

## Not done / not checked
- A real graphics card. Medium: no pictures. The coaster's far end and the cafe's patio have no lamps of their own.
- The room light still comes on at once as he enters a shop (as before).
- Motors: with the lens 0.15 u from the offices' wall the test saw through that wall; the view keeps further off.

## Commands (.claude/handoffs/fix-la-rooms-probes, each file's head says how)
larig.cjs (LA held open over HTTP), doorfilm.js, framepair.cjs, oldsave.cjs, laprobe.cjs, sightrooms.cjs
