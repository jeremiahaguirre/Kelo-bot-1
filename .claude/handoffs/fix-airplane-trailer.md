Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/airplane-trailer (Airplane #7), origin/trial/eightieth 190e282d merged. Job: PLANE-1 (.claude/tasks.md). Measures: fix-airplane-north-plan.md. Pictures: fix-airplane-trailer/.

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

## Open
Whole trip Workshop to north, flight and landing in ONE run (strip-draft.jpg, 15 pictures, LA expansion off): every step finished, 1,978 s from the wings coming off to them being on again. My time limit cut the run before it printed its touches and clearances, so for this run they are not known (the pieces had none). Affected tests 329 of 410 picked, all passed.
0. FIRST, seen in the strip: the propeller lies LEVEL on the trailer beside the wings (pictures 06, 08, 10) and stands upright at home (16): planeProp turns it the wrong way round (its blade seems to rest upright in the game), and his hand is 0.85 m from it. Look at it alone, turn it round (planeHaulFrame, planeProp, grip), check blade against wings and ground.
1. Hands in that run: all printed ones 0.015 to 0.087 m but the propeller (0.85); the pins inside the wing steps are not printed there (spots.js has them).
2. The strip for Jeremiah: STRIP=1 takes 16 pictures in one run (about 40 minutes). Not ready to show: 01 has a wall in front, 04 a wing, 05 (hook) was not taken, 10 and 11 are looked at from in front of the cab and 11 has no bridge (needs LA=1), 14 and 16 are dark. In 02 his feet look off the floor: check. MAX=3000 or it is cut.
3. The way over takes 33 minutes on this machine (both wings off 5.3, into the racks 4.2, road 2.7, out of the racks 5, both on 5.9): longer than "short job times"; what to shorten is not decided (the crane runs at its real speeds).
4. Not run live: a real reload in the middle (states were set by script, not saved and loaded), the trailer arriving from the Post Office, a visitor's ask, planeParkAfterFlight going home, half-built saves, frame times at both hangars, old saves.
5. Winter: the gravel's edge to the snow is a hard, dark line (seen, winter pictures of 2026-12-23); the thin line from its west corner over the ice; ice on Low at most +3 %. foamA/foamB (js/realism.js): not looked at live; by the numbers they lie under the land there.
6. Then READY: full gates by the coordinator on the join.

## Commands
- export NODE_PATH=$(npm root -g); npm run build:site
- D=.claude/handoffs/fix-airplane-trailer; OUT=<dir> FROM=ws TO=north [SET='<js>'] [UNTIL=<step>] [PICS=1] [STRIP=1] [MEASURE=1] [LA=1] [FLY=1] [MAX=<s>] node $D/haul.cjs 8981 (background; two at a time; each step printed with its seconds, hands, jumps, touches)
- SET to begin in the middle: $D/start.txt (line, bay, park; in either hangar)
- Pins only (1 to 2 minutes): $D/spots.js with 'HALL' and 'SIDE' replaced, through fix-airplane-north/live.cjs. A wing off and on: wings-live.js the same way.
- node --test tests/planehaul.test.js tests/planetrip.test.js tests/rail-bridge*.test.js; node scripts/affected-tests.mjs origin/trial/eightieth (origin/main has no merge base in a shallow clone: it picks 0 tests and says so)
