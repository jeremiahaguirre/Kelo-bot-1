Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-realism. Owner: LA #3 (js/la*.js except lawallet.js). Holds fix/audit-life2 ab20348c and main 71d9f6fa: goes live AFTER fix/audit-life2. No attribution lines, no force-push, no PR, no merge.

Done by LA #2: BUG-60, 61, 63, 67, 80, 81, the bike path and road colours (see tasks.md).

Done by LA #3 (look list, before/after at 13:00, High and Low, looked at)
- Palms: natureLaPalms swaps every planting, not only the first.
- Station hall (js/lamap.js laHallPlan, laHallInside): terrazzo, waiting chairs, bins, plants, timetable pillar, in the south half, clear of his ways.
- Plain walls (js/lashops.js laWallDetail): joints, rain pipes, vents, back doors with a lamp; flagship sides in light render; the stage's number on three more sides.
- Fig: assets/models/nature/fig.glb (tools/blender/nature/fig.py), 1.8 m (est.), in lobbies, lounge, penthouse, hall.
- Plazas: LA's light concrete with 1.2 m slab joints. Boardwalk and pier: laDeckMaterial, 140 mm boards with gaps.
- laMergeStatic: a tiled material on a single mesh now gets real-size texture too (it was stretched once over the whole thing).
- BUG-85, LA part: arcade-cabinet.glb, the stick tilts with his left hand, his right on the buttons. Live, 381 frames: 3.5 and 3.8 cm (median), 13.6 and 6.8 cm (worst), never crossed.
- Lamps at 22:00, High: 5 point + 8 spot in every frame, lift up 359, lift down 211, Kuber 329 frames. The Kuber's drop-off was not reached (75 s limit).

Frame times (software drawing, 480 x 270, ms, lowest of 5; before -> after)
- Low: bike path 223 -> 236, asphalt 275 -> 257, boardwalk 211 -> 202, plaza 386 -> 412, hall 194 -> 216
- High: bike path 482 -> 497, asphalt 632 -> 487, boardwalk 483 -> 481; lowest of 13 after trimming: plaza 737 -> 653, hall 284 -> 313
- Single runs swing by 10-20%. The hall costs about 10% more: it was empty and is now furnished. A real graphics card was not measured.

Next
1. Gates: see the last status line in GEMINI.md section 5 and the report to @parent.
2. Hollywood fronts: nothing left to bring in. db774100 on this branch already holds origin/fix/std-la-hollywood-fronts, reworked (all seven laHw* pieces, tests/la-fronts.test.js); the lines that differ there are its older sign, arch and shirt racks.

Commands (after npm run build:site)
- node scripts/la-home-proof.cjs trip | reload-visit | reload-ride | pickup | coast:wheel   (VERBOSE=1)
- node scripts/la-look.cjs _site high <outdir> 13 'plaza,l-*'; at most two browsers at once on 4 cores
- TRIP=1 node scripts/la-eval.cjs _site high 22 <file.js>
- Blender export needs numpy for python3.12: PYTHONPATH=<dir with it> blender --python-use-system-env -b -P <script>
- tests/forklift-sheet-bed.test.js alone takes over a minute, without this branch's changes too
