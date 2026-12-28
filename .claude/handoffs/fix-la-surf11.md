# fix/la-surf11 (Surf #11)
Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-surf11, from fix/la-surf10 b28b2905 (.claude/handoffs/fix-la-surf10.md still holds for the rest). No pull request. Not live. Main c9178c79 changes no code since the branch's merge base.

Done: step 1 of 6 (frame time as he walks to the sea). NOT started: steps 2 to 6, below.

Measured (scripts/la-surf-spots.cjs: main twice and the branch, frame by frame in turns, one camera for all, the waves at the same moments, 640x360, software GL), now against main, %
| from the water | Low | Balanced | High |
| 24 u (two visits) | +2.8, +1.6 | +2.5, +1.7 | +3.8, +2.2 |
| 14 u | -3.2 | 0.0 | -2.1 |
| 6 u | -8.9 | -9.2 | -9.2 |
| at the edge | -13.9 | -10.7 | -11.4 |
| 45 u | +2.0 | +2.8 | +4.3 |
Main against itself: mostly within 1, once 3.9. Before, Balanced: 24 u +15 to +23, 45 u +15, 90 u +10. So the limit of 2 is met near the water and still missed by up to 2 at 24 and 45 u. At 90 u last +2.1, before the final row cut and with a change that is out again. At 1280x720 (Balanced, before the final row cut): 24 u +1.6 to +3.5, 45 u +4 to +5.

Cause and cure (js/lasurf.js)
- 28000 triangles over about 20000 dots, each dot paid for several times. laSurfThin: by how large the nearest wave looks, rows and columns glide on to neighbours and are left out only when they lie on them (LA_SURF_THIN, LA_SURF_KEEP, laSurfThinPlan). Whole with him on a board (laSurfMark.on). Drawn in two pieces then.
- Reflections: the bands where the waves stand at full height have a shader without the search (KELO_SURF_FULL, second material); the search fades out at 0.85 of the height, was 0.96.
- The grid begins where there is water on the sand (laSurfWet), not 12 u up. Spray: drops thinner than a dot far off are fewer (not seen to gain anything).
- Tried, no gain: one draw order or another, six-cornered puffs, one foam picture. Tried and OUT: longer or later reflection steps (the water mirrored itself: a hard white area at the north end).
- What is left over main at 24 to 45 u is the shader's own cost a dot; not found out why it is about twice the flat sea's. Not tried to an end: the grid has no normals, so three.js builds it FLAT_SHADED.
- Look: .claude/handoffs/fix-la-surf11/far-grid-whole-half-quarter-high.png (24 u, High, 1280x720; whole, half, quarter grid at two moments): the same to the eye, not dot for dot (the foam's lace). The gliding itself was not watched in a moving picture.

Checks: affected 202 of 202 files (from the merge base with main), smoke 168 models, 0 page errors, 0 local 4xx, build:site and build:web built.

To do
1. Frame time while he rides, after these changes (limit 5; Surf #10 had +5.2 to +7.4 beside him alone in the sea): COST with VIEW in scripts/la-surf-ride.cjs. A clip of the walk from 45 to 10 u, looked at for any jump.
2. Leash: coiled on the board's tail while carried, strapped on before he wades (2 to 3 s, hand at the ankle), off again on the sand; now it pops in and out (js/lasurfmark.js laSurfLeashOn/Off, js/lacoast.js round laWadeOut and laShakeDry).
3. Hand 2.9 cm in the board for 3 frames as he takes it to wade out (allowed 2): PART=wade in scripts/la-surf-solid.cjs.
4. Stops, reload, old save of live with LA (scripts/la-surf-will.cjs STOP=..); bodysurfing's end in a picture.
5. The clip surf.mp4 (.claude/handoffs/fix-la-surf10) anew where it looks different.

Tool: STAY=7701 node scripts/la-surf-spots.cjs <main site> <site> balanced keeps the pages open (about 2.5 min to open, then a spot is about 40 s): GET ?spots=24,45&n=8&vars=<json {name: [on js, off js]}>, ?js=<file>&page=2. Anything put on S.patch.material must be put back as [S.mat, S.full], or the middle of the surf is not drawn.
