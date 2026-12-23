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
STATUS_LINE
1. Hands still over 20 cm in the last run, changed since and not run live: ramp down 0.26 (grip moved in), jockey wheel 0.25 (spot moved), slings at the rack 0.37 (from the deck now), rear wing strap 0.27 (spot moved), roll of the wheel strap (0.015 now, seen).
2. The strip for Jeremiah: STRIP=1 takes 16 pictures in one run (over half an hour). Look at each first.
3. The whole way over takes about 29 minutes without the wings coming off (the live steps' seconds added up, on this slow machine: both wings on 6, into the racks 4.4, out of them 5.5, the road 1.7): longer than "short job times"; what to shorten is not decided (crane speeds are the real ones).
4. Not run live: a real reload in the middle (states were set by script, not saved and loaded), the trailer arriving from the Post Office, a visitor's ask, planeParkAfterFlight going home, half-built saves, frame times at both hangars, old saves.
5. Winter: the gravel's edge to the snow is a hard, dark line (seen, winter pictures of 2026-12-23); the thin line from its west corner over the ice; ice on Low at most +3 %. foamA/foamB (js/realism.js): not looked at live; by the numbers they lie under the land there.
6. Then READY: full gates by the coordinator on the join.

## Commands
- export NODE_PATH=$(npm root -g); npm run build:site
- D=.claude/handoffs/fix-airplane-trailer; OUT=<dir> FROM=ws TO=north [SET='<js>'] [UNTIL=<step>] [PICS=1] [STRIP=1] [MEASURE=1] [LA=1] [FLY=1] [MAX=<s>] node $D/haul.cjs 8981 (background; two at a time; each step printed with its seconds, hands, jumps, touches)
- SET to begin in the middle: $D/start.txt (line, bay, park; in either hangar)
- Pins only (1 to 2 minutes): $D/spots.js with 'HALL' and 'SIDE' replaced, through fix-airplane-north/live.cjs. A wing off and on: wings-live.js the same way.
- node --test tests/planehaul.test.js tests/planetrip.test.js tests/rail-bridge*.test.js; node scripts/affected-tests.mjs origin/trial/eightieth (origin/main has no merge base in a shallow clone: it picks 0 tests and says so)
