Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving #60 (2026-12-25), branch fix/solid-vehicles30 (from fix/solid-vehicles29 7d10179f). NOT live, no PR
Done: steps 0, 1, 3, 4, 5, the draw calls, the pickup in tight places. NOT begun: the grader's door with a front hinge.
Commits: a31261b9 + 971cab34 450 hp and combine, c1718984 parked shapes, cc4cc556 dozer, 52d15edd wheels, e1eba6af levers, de5b55ec pickup's room (given to the join trial/update4b).
## Numbers (scripts/solid-cabs.cjs, seed 7; before = ae4cbe43 or #59)
| | past 3.5 cm in/seat/out, s | in, s | out, s | door without a palm, s |
|---|---|---|---|---|
| tractor 450 | 0.27/0/0.47 -> 0.17/0/0.47 | 4.33 -> 7.13 | 3.70 -> 5.77 | 2.53 -> 0.23 |
| combine | 1.17/0/1.73 -> 0.33/0/0.20 | 4.23 -> 7.03 | 3.70 -> 5.70 | 2.53 -> 0.10 |
| dozer | 0.87/0/1.03 -> 0.73/0/0.40 | 6.07 -> 7.43 | 5.23 -> 6.70 | 2.00 -> 0.20 |
On a sloped field spot (AT=117.5,-62,0.3): combine 0.50/0/0.83, dozer 1.00/0/0.47 (before 0.80/0/1.20), 450 0.53/0/0.37.
Belly in the wheel, seated on the errands: 180 hp 3.60 and 6.10 s -> 0; 450 0.93 and 3.63 -> 0.20 and 0 (wheel 4 cm further out; rollers 5 cm).
Palm to the control that moves, most: excavator 23 -> 0 cm, balloon valve 62 -> 2, helicopter 6, dozer 2 (not changed).
Drive against main dced52f8: High -2.0 % on the last code, Low +0.9 % (on c1718984). Five pickup legs of v1: 118 s, live 92.
## How it works
- js/cabdoors.js: K.tuck (his other hand by his chest), K.face (turns to a door that swings out beside him), K.drop (his bar hand lower), K.shove, K.tight + keloDoorRoom (little room: asked once a place). The last 0.06 rad of a tuck door falls into its latch.
- js/vehicleparked.js: a parked vehicle's small parts drawn as one shape a material; apart again when a part moves, its look changes or he is within 4 m on foot. window.KELO_PARKED_OFF = true to compare.
- js/vehicles.js vehicleHydStep: the excavator's house turns before he is placed on it; js/kelo-cab.js took its swing twice (main has that bug too).
## Next
1. Grader, front hinge (coordinator: two tries, then leave it): hinge at x 0.05, free edge at x -1.47, ladder now at x -1.0 (tools/blender/vehicles/grader.py:97, :121, marks :227). The rear rail at x -1.3 to -1.6, z -1.05 stands in that sweep. Rear hinge ruled out: the left lever pod (x -0.36 to -0.17, z -0.50 to -0.25) stands behind the free edge.
2. Two-post lift (part m4a): 12.5 cm in post_0 and its carriage for 1.0 s; the posts leave about 0.5 m beside the truck. keloDoorRoom does not know the posts.
3. BUG-568: the soil compactor drives through thin posts (0.05 x 0.6 u) of its own road job, up to 40 cm, at (-22.6,-37.2) to (-24.1,-39.5) going home; on #59's start build at (-7.5,-52.1). Probably the road's stakes (js/roadworks.js), not checked.
## NOT checked
Whether a joined vehicle shows a jump as it parts (tire change m4a and hitch m5a finish; only stills with and without were compared, 4 vehicles by day: at most 206 dots of 921,600). The dozer's door bottom (y 1.57) against its own track guard (1.73): seen in the numbers, was so before. A whole field (last strip only). Dragon at the three new doors. An old save, smoke, build:web, full npm test.
For Jeremiah's eye: the balloon's long pull, long handles on three doors, the combine's second seat behind the door post.
## Gates
Affected tests ran per step against the commit before it, never once over the whole branch; the last (from e1eba6af): 19 files passed. From 7d10179f all together: not run.
## Tools (fix-solid-vehicles30/, setup.sh <scratchpad> first; it now checks the numpy Blender uses)
sh2.sh as in #59; li.py tag (every touch), fr.py tag (door moved without a palm; needs jpa.txt appended), j1.py file.json (summary), clr.cjs (hips to door, test wants 0.22), side.cjs model x0 x1 y0 y1 z0 z1 (what stands in a box), lv.js + lv.py (palm to moving control), shot.cjs site out (parked shapes against parts), sum.cjs (a part's touches). Parts: `./run.sh out w 0 v19 extra0.cjs`.
