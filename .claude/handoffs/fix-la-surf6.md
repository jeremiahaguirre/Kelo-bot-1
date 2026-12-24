Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-surf6, from fix/la-surf5 850ba42a (base for affected tests; main not merged in). By Surf #6. No pull request. Not live. NOT finished: 1 mostly, 2 mostly, 3 to 5 and the frame time not begun.

Done and seen or measured (Low, own clock, scripts of this branch)
1. By his own will. New: waxing on the sand (js/lacoast.js laWaxBoard, clip kneelOver), shaking dry (laShakeDry), both on laBoardOnSand. Called home, dark, storm: he turns round at the next stage.
   - His own day (WILL=1): places all known, and chance (Math.random's seed) was looked for so that his FIRST pick was the surf; he picked it himself. Hut, $18 once, wax, white water, dry, board back, off to the next thing. Run on 6f2f302, before the solid work; not run again whole since.
   - How often, by his own picking, nothing walked: 120 of 400 days with a rented board (3 in 10), none in 1 of 40 tens, most 6 in ten, twice in a day 6 times. In a fresh save 0: he must have found the hut first (a stroll). In the dark 0.
   - Stops (surf asked for by _laWantActivity, not by his own pick): train home at "Paddling out": in, dry, board back, home, 82 dollars. LA switched off at "Waiting for white water" and on the walk to the hut: home, nothing in hand, no board left. Reload at "Waxing": back to LA by himself, not paid again (laState().surfPaid, 2 h), all through, 82 dollars. Longest idle in the water 0.7 s. 0 page errors each.
     NOT run: stops at the other stages (paying, carrying, riding, falling, paddling in, drying, giving back). Switched off after paying, surfPaid stays: the next board within 2 h is free.
2. Solid (scripts/la-surf-solid.cjs; depth is capped at 3.6 cm by the board's thickness: a limb right through it reads 3.4 to 3.6).
   Causes cured: the board rolled through him as it was laid down and taken up (now by its near rail, js/longtools.js keloLongRail, keloLongRoom); limbs and trunk on the water are kept out of it by the skin's own outline (js/lasurfer.js laSurferOut, laSurferLimb, laSurferHull); battens of the hut stood across its open door; the door opened too late for the nose; nose in till, back wall, front.
   Last readings, worst: Classic lift 1.6 (hand); sand 2.1 (hand, waxing; raised by 0.9 cm after, not measured again); water nothing over 2.2 but one shin of 3.5 for two frames as he gets on (read before the last changes of the hull and the hold); shop 2.9 hand for a moment at the rack, else under 1.5.
   Dragon (ember): lift 1.1; water: trunk 3.0 falling (6 frames), head 2.8 while he holds it upright in the water (steady), 2.7 pulling it in, forearm 1.8 paddling. Ice King (glacial_frost): lift 1.5; water, read before the last two changes: 2.9 getting on, trunk 2.8 holding it upright.
   The rack: "board in stock #5" 3.4 is where that same board stood, 16 frames; I take it for its own old place in the check's list, NOT proven. Shop and sand with Dragon and Ice King: NOT run. Pier piles: nothing touched in these runs, he does not go near them.
Checks: affected 139 of 139 files (base 850ba42a), on the code before the last 0.9 cm of the waxing; smoke 0 page errors, 168 models. Not run: build:web, old save, full npm test.

Next
a. Read again on this head: PART=water for all three skins, PART=sand and shop for ember and glacial_frost; the Dragon's snout behind the upright board (keloLongFront caps at 0.72; more needs longer arms: turn his head?).
b. The stops not run; one more whole own day (WILL=1) on this head.
c. The frame time, once, alone on the machine: him on the beach IN the picture against him surfing. scripts/la-surf-ride.cjs COST has 'he on the sand', but there he stands behind the lens (sandSeen false): it needs a view with both places in it. Known from Surf #5, his ride's view, over him alone in the same place: Low +7, Balanced +7.5, High +8 to 9 %. laSurferLimb and the hull came after that: their cost is NOT measured.
d. 3, 4 (clip) and 5 of the task: none begun. The sit pose (he sat with the board through his hips; now on it), haul, climbing on and getting off were changed: none of them looked at in a picture yet, only measured.
e. Joints: the poses of climbing and getting off are new, how far a joint moves in a frame was not read again (la-surf-ride.cjs prints it).

Commands
- Background runs: setsid nohup, else the tool kills them at 120 s. water 75 s alone, 4 minutes with three beside it. KELO_SITE_DIR=<dir> npm run build:site for a second build while runs use the first.
- PART=lift TRACE=. node scripts/la-surf-solid.cjs _site: every touch with pose and time, half a minute.
- WILL=1 | DAYS=1 | STOP='Waxing|reload' node scripts/la-surf-will.cjs _site (the words are a pattern; "Waiting for" also fits a walk signal).
- Picture: fix-la-surf6/waxing.jpg.
