Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-surf5, from fix/la-surf4 75dedb23 (base for affected tests: 75dedb23; main not merged in). By Surf #5. No pull request. Not live. The task is NOT finished: 1 mostly, 2 in part, 3 to 7 not begun (list below).

Done and measured (software GL, 640x360, nothing beside it)
1. Beach WITHOUT him against 28a2e40, taken on 75dedb23, before this branch's changes (scripts/la-surf-perf.cjs, 16 steps, 3 turns; the start against itself in brackets): High -2.7 % (-1.7), Balanced 0.0 (-0.3), Low 0.0 (-0.4). Not slower. Not run again on this branch.
   Then cheaper still: js/lasurf.js laSurfSeen draws only the bands and rows of the patch this camera can see (scene.onBeforeRender; the grid lies in bands, geometry.groups, the patch's material is a list of one). scripts/la-surf-seen.cjs, every wave drawn against this: 63 of 64 random views the same dot for dot (Low 40, High 24; Balanced not run), one with 51 colour values off by 1; 55 % of it drawn. js/lasurfmark.js: only the drops in the air are drawn (a drop takes the first free place).
   While he rides, one moment (12.5 s), ms, the quickest fifth of 16 to 36 drawings:
     what he does to the sea, over him alone in the same view: Low about +7 %, Balanced +7.5, High +8 to 9 (High once on the new code in the last series). THE GOAL (under 5 %) IS NOT REACHED.
     over the same view with him on the sand (there he is behind the lens, so his whole body counts too): Low +10 to 17, Balanced +13, High +13.
     Start's build and this one in turns, all of it: Balanced 376.9, 356.7 -> 355.6, 351.3 ms; High 454.0 -> 452.1 (one pair; stopped there); Low 200.6, 202.3 -> 194.3, 227.2 (the last one noisy). So the gain of laSurfSeen at that view is small, 0 to 4 %.
   His body: his surf pose takes 0.5 ms of scripts a frame (laSurferFrame; of it laSurferBody 0.3), and keloApplyIK's 0.2 ms are reckoned under it for nothing. What his body costs is the drawing of it: 58 meshes, 17k triangles, 82 to 84 more draw calls with his shadow, 14 to 19 ms here; he costs that wherever he is in the picture.
   Where the rest is (each about 2 %, +-1.5): finer water, painted track, board; fan and leash less. A guess, not shown: the finer water costs by its many small triangles near the lens (dots at their edges are worked out several times), so fewer fine rows and columns (LA_SURF_MARK.fine) would be the next thing to try, against pictures.
2. The board under his arm on the sand (js/longtools.js KELO_ARM_CARRY, keloLongRibs, state 'arm', obj.userData.underArm; js/lacoast.js tuck; elbow out: js/kelo-ik.js _ikPoleOut). scripts/la-surf-carry.cjs measures it: palm 0 cm off (0.7 as it stands up again), its lowest 28 cm over the sand; his forearm at the wrist is still 1 to 2 cm in it walking, 3 cm as it goes under, 3.6 cm for a moment as it is stood up again. Picture: fix-la-surf5/under-his-arm.jpg. In the shop, on the streets and the boardwalk upright as before.
   ONLY the classic skin: the run with "dragon" and "iceking" did not change his skin (those ids are wrong; take them from KELO_SKINS).
   Whole rental once (OUTING=1 FORCE=ride WAVES=1 SKILL=5, Low): 522 s, 105 s of it on the water, wait 11 s, 100 -> 82 dollars, 0 page errors. Started by the script, not by his own will; 230 s from the start to the water's edge.
Checks: affected 66 of 66 files (base 75dedb23), smoke 0 page errors, 27 surf tests. Not run: build:web, old save, full npm test.

Next, in this order
a. Wrist out of the board; Dragon and Ice King; the board's way at the door frame.
b. Wax (assets/models/items/surf-wax.glb is there): on the sand, board laid flat before him, both knees, right hand in rings on the deck. No ready clip reaches that far: a new one in js/kelo-clips.js, his hand by setKeloReach. His body is the small one: shoulder 1.66, arm 0.735 units. Dry off: a shake with drops (laSurfSplash's drops) on the sand. Neither is begun.
c. By his own will: window._laWantActivity = 'coast:pacificSurf' (js/lalife.js laPickActivity) from arriving to leaving; session of 2 to 3 waves timed (about 4 minutes), waits under 15 s. The walk to the water (140 s from the shop) is most of the trip.
d. Task 3 (surf part in scripts/solid-check.cjs), 4 (reload in a wave, slept tab, BUG-540, storm, dusk), 5 (side fall, end of bodysurfing, last hands), 6 (clip), 7 (old save, build:web).
e. The goal of 1, or the coordinator's word on what counts: with him in the picture on both sides, or not.

Commands
- START=lineup FORCE=ride SKILL=5 CLOCK=2000 HOUR=10 COST=12.5 LEVEL=balanced TURNS=16 PARTS=mesh,marks,fan,board,leash node scripts/la-surf-ride.cjs _site <out>: read the line "the quickest fifth"; it is steadier than the other. SCRIPTS=1 SECS=17: ms of scripts.
- PICS=1 SKINS=<ids> node scripts/la-surf-carry.cjs _site <out>; LEVEL=high node scripts/la-surf-seen.cjs _site 24
