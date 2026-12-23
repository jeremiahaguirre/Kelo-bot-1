Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/airplane-trailer (Airplane #8). Job: PLANE-1 (.claude/tasks.md). Measures: fix-airplane-north-plan.md. Pictures: fix-airplane-trailer/.

## Done (live = played in the built game, see Commands)
- BUG-274: js/garagehall.js hangarStandAt under getIslandGroundHeight (so wheels, trailers, the forklift outside, his grips all get it; js/vehicles.js not touched): both hangars' floor 0.17, slopes in the doorways
  (js/workshopnorth.js hangarSill, drawn), the Workshop hangar's apron and road at their drawn top. fromY now reaches the rail bridge again (the garage hall's wrapper dropped it).
- Pins, live, all four (ws L R, north L R): 0.014 to 0.145 m from his hand, fuel line 0.032 to 0.086. New: a fuel hose with a coupling he reaches, a pull loop on the rear strut (planeHoses), struts up before the line.
- The trip, js/planehaul.js (planeHaul(to), planeHaulStep(to) = what is next from the saved state alone, so a reload goes on; assemblyWork finishes a half move first). Each piece live, 0 touches:
  trailer backed round onto the lane, ramp, pushed out, propeller upright, hook, winch, tail strap, chocks, wheel straps, hook off, ramp up, backed in, wings from the stands into the racks, straps, out, over the pass both ways,
  backed in at the other hangar, wings to the stands, out to the line, straps off, let down, hook home, ramp up, trailer parked, unhitched, pushed in, wings on, propeller level. Hands 0.015 to 0.16 m, except those under Open.
- The body goes to 6.3 m behind the trailer's middle (not 8.96 u: its wheels stood on the ramp). At the Workshop the rig comes home along Workshop Road looking east and backs in from there; planeWayFrom makes that way from any place.
- Flight: from the big hangar over the runway field and back into the bay, live (js/assembly.js PLANE_FLIGHT.north, planeRunwayDir, hangarExitFor; flyBuiltAirplane asks planeToField first). No trailer or pickup: he asks for them and flies the old way.
- Choice of hangar with a reason (planeParkChoice), a visitor may ask ("park your airplane in the north yard", planeParkAsk). A new airplane trailer is put at (42.5, 22.9).
- js/railbridge.js: with the LA expansion on, the parapet over Pass Road shut the whole road north of it to motor vehicles (the same on trial/eightieth, a pickup alone got no way). Open now for one on the ground; its test changed on purpose.
- Empty wing stands no longer stop the airplane (planeOverStands).

## Measured (live, haul.cjs MEASURE=1 LA=1, loaded, Workshop to north; smallest seen every 0.4 s, metres)
Loaded: 2.62 wide, 2.98 high, trailer 8.9 long. Under the bridge 2.89 over it, 1.32 to the abutment. Workshop's south-east corner 0.84. Hangar doorway 1.89 over it. In the north bay 0.23 to something at (46, 0.8, -126.9), not looked at.
Tail to the raised ramp: 10.9 cm (worked out from the models, not measured live).

## Airplane #8 (origin/trial/eightythird 7df93c6a merged)
- The clock: haul.cjs now runs on a player's clock (clock.js: every frame is 1/60 s of game time; REAL=1 turns it off). Steps took as long at 60 frames as on the slow machine (wings off 285 s, unload 302 s), so 33 minutes was the player's time too.
- Propeller: level up and down the ramp (upright its tip is 14 cm over the wheels' ground, lower than the ramp before it), stood up on the deck 15 degrees off upright (clear of the winch rope and the wings), hand 0.17 to 0.18 m from it live. planeProp, t.propA.
- Shorter (js/planetrip.js, js/planehaul.js): planeWingTrack (a wing goes only as high as it must, all axes at the crane's real speeds), planeCraneSend (the hook travels while he works, his other hand on the remote), planeDeckRound (one climb for propeller, wheels, hook), one climb for a wing's straps and slings, the stool straight to the next wing, yard at 4.5 km/h (2.5 before), a third leg into the north yard (the planner made a loop of 90 s).
- New: slings hang from the hook and go on and off by hand (they appeared and vanished before).
- Cause of hands up to 0.98 m off and of him standing straight at the straps: state.currentLocKey was still his last place ('cyber'), js/scene.js then draws him at his computer. planeHaul sets 'custom' at each step. Probably also "feet off the floor" in picture 02 and "hook home" 0.40 m: NOT looked at again.
- Seconds, game time (before -> now; before = #7's 5.9 minutes for wings on): wings off 285 -> 201, load wings 252 -> 151, pull out 53 -> 35, road 155 -> 66, back in 52 -> 33, unload 302 -> 143, wings on 354 -> 196, all else about 430 now. Sum of the pieces about 1,260 s = 21 minutes (33 before), added up from separate runs, not one run; the Workshop's yard-line (27 s) is taken from the north's.
- Played after the pose cure, LA=1, in pieces, each to its end: road to the north; back-in, unload, line, ramp, tail (north); from the line to both wings on (planeHaul true); at the Workshop push-out to deck-tie. Hands 0.015 to 0.183 m. NOT played after it: wings off and the loading at the Workshop, the way home.
- 57 of 57 in planehaul, planetrip, solid, rail-bridge*, guard-names (before the last two small edits to js/planehaul.js: the hook by hand, the propeller's side)
- Rail bridge (bridge.cjs, LA=1, a pickup; ok = arrived, right level, nothing touched): Pass Road north and south ok here, on trial/eightythird it does not leave the start at all; Bridge Lane east and west ok on both, on the deck. "To the helipad" and back to (205, -170) fail on BOTH builds (left 117 and 174 u there, 115 and 176 here): pre-existing or a goal no road reaches, not looked at.

## Open
1. PLAY AGAIN after the pose cure: the whole way in one run (FROM=ws TO=north LA=1 MEASURE=1 MAX=2400) and back (FROM=north TO=ws): touches 0, hands within 0.20, jumps. The wing tracks are lower now: look at a wing passing the cabin roof, the stands and the rack posts (PICS=1; touches are not counted while a wing hangs).
2. Time: aim 15 minutes. Costs most now: the wings on and off (about 200 s each), crane work at the racks (about 150 s each), winch 2 x 45 s. Ideas left: he walks to the next place while the crane carries (he waits at a set place now), hook-on 27 s and hook-home 32 s (walks round the ramp).
3. Bridge: a dump truck, without the expansion (LA unset), and a reachable helipad goal; the first car's "Pass Road south" touch of 1.4 m is only the start place (61.9, -113), choose another.
4. The 0.23 m in the north bay at (46, 0.8, -126.9): not looked at.
5. The strip (STRIP=1; its places and moments must follow the new steps: hook on/off is in 'deck-tie' and 'deck-free'), 12 to 16 pictures in daylight.
6. Real save and reload in three places, half-built and old saves, trailer by the Post Office, visitor's ask, planeParkAfterFlight going home, choice of hangar.
7. Winter: hard dark line at the gravel's edge. Frame time at both hangars against the trial (Low, High), at most +3 %.
8. The affected tests in full, then READY.

## Commands
- export NODE_PATH=$(npm root -g); npm run build:site
- D=.claude/handoffs/fix-airplane-trailer; OUT=<dir> FROM=ws TO=north [SET='<js>'] [UNTIL=<step>] [PICS=1] [STRIP=1] [MEASURE=1] [LA=1] [FLY=1] [MAX=<s>] node $D/haul.cjs 8981 (background; two at a time; each step printed with its seconds, hands, jumps, touches)
- TALK=1 prints what he says with its second, DBG=<file> runs your lines in the page before the trip, LA=1 MAX=1500 [CARS=..] [SITE=..] node $D/bridge.cjs <port>
- SET to begin in the middle: $D/start.txt (line, bay, park; in either hangar)
- Pins only (1 to 2 minutes): $D/spots.js with 'HALL' and 'SIDE' replaced, through fix-airplane-north/live.cjs. A wing off and on: wings-live.js the same way.
- node --test tests/planehaul.test.js tests/planetrip.test.js tests/rail-bridge*.test.js; node scripts/affected-tests.mjs origin/trial/eightythird (origin/main has no merge base in a shallow clone: it picks 0 tests and says so)
