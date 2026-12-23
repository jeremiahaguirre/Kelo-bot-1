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

## Airplane #9 (origin/trial/eightythird merged up to 7359f03, its BUG-299)
- BUG-299: 61ee42c, one commit on the trial. bridge.cjs (goals on Yard Street, start held, TRACE=1): pickup and dump truck, LA on: main and trial fail Pass Road both ways, with the cure 4 of 4 routes each, 0 touches. LA off: all three builds get through (one main run, pickup Bridge Lane east, did not; not looked at).
  Found, not cured, on main too: a goal beside the bridge just off the walk grid, Yard Street (90, -106), is planned over the bridge deck and the pickup goes through the parapet (drvChainNearest, js/driving.js; Driving's).
- Reload: state.planeTrip had no default in js/agent.js, so every reload lost the whole trip; the loader also set the pickup back into its bay (planeOnItsWay in reparkOldVehicles); the propeller's drawn blades were hung on a turned one and stood level in his way (vglbApplyStaged). RELOAD= in haul.cjs reloads the page in the middle; the game goes on by itself.
- He walks to his next place while the crane carries (planeWingCarry wait, next). The rest is real work: see the minutes in the last report.
- The 0.23 m in the north bay were two trestles of the build bay: moved to its back (NORTH_TRESTLE). Touches seen before were the wing and the slings still on the map of drawn things (planeMapAgain, vsVehicle).
- Hands: the slings were never measured, up to 0.49 m off; he stands closer and leans in (planeDuck.lean). His toes went into the floor when he ducked: soles flat.
- A trailer at the Post Office side: planeRoad(H, true) brings it to where it can back onto the lane. A visitor's wish is kept in planeTrip.ask (nothing ever set state.planeParkAsk). He says he asked for the trailer only when the request went out.
- Winter: siteSnowHolds thins the snow out toward the shore's gravel. cases.js: choice of hangar, visitor, home after a flight, half-built.

- Final runs on the merged build 3e9f759 (haul.cjs MEASURE=1 LA=1, each one run; the same on 8a07856): Workshop to north 1184 s = 19.7 minutes, north to Workshop 1236 s = 20.6 minutes; affected tests there: 390 files, 0 failures; touches none, hands 0.015 to 0.183 m, slings 0.02 to 0.08; tightest while loaded: 0.70 m at the big hangar's corner and 0.75 on the east road going home, 0.88 going there, 2.87 under the bridge.
- What costs most of the 20 minutes: wings off 175 s, wings on about 195, wings into the racks 134, out of them 131, winch 2 x 49, deck straps 2 x 41, yard driving about 165, road 60 (home 109). All real hand, crane, winch or driving time: 15 is not reached.
- The strip: fix-airplane-trailer/strip/, 16 pictures.

- The coordinator's four points (build 7714146). Flight from the north (fly.js, rays from the airplane's outline): run from (48.5, -147.2), off the ground at -155.7 (5.3 m), lands at -157.4, stops at -153.2. Smallest gaps: in the air 2.55 m, a wing over the parked trailer on the approach; on the ground 1.01 m to the work platform in the bay, 2.1 to the door's wall, 3.35 turning round before the hangar; pickup 8.85; trees and all else over 12 m.
  Lamps: the big hangar's fittings were only drawn; planeHallLight lends the north building's one real lamp while he is in there. Picture 05: he stands on the ramp's bars (soles 1 to 5 cm, as everywhere), 10 cm over the floor.
  Old saves of main (oldplane.cjs): half built (5 of 10 parts) and ready: same parts, steps and place, next step wing-off, 0 page errors. Trips on that build: 19.7 and 20.6 minutes, 0 touches, hands within 18.4 cm.

- Waiting (coordinator's point 4): of about 640 s at the four wing jobs he stood about 140 s while the crane carried a wing at its real speed; the empty hook already travels while he works. Used now: loading, he swings the other side's rack arms in (124 s, from 134). Tried and taken out, both slower: rack arms folded during the unloading carry (157 for 131 s) and the next fuel line shut during the wing-off carry (187 and 216 for 175 s): he walks round trailer or airplane for them.
  16 minutes is not reached that way: the rest is hands, carrying, winch and driving.

- Reload on the merged build: there, with a wing in the slings while loading: trip finished by itself, 0 touches. Home, on the road under the bridge: hung (the pickup's saved place was its last stop, 45 u behind; then no room for the next bend). Cured (planeHaulFrame keeps the pickup's place; planeRoad skips a bend within 14 u), played from there to the hangar's back-in.
- One touch of 0.35 m printed in the last 11 s of one run (wings just on, 0.9 m beside the middle at (49.9, -130.1), nothing moving); likely the map of drawn things running late, NOT proven.

## Airplane #10 (branch fix/airplane-trailer2)
- The flight, js/planefield.js (PLANE_FIELDS: strip, ways out and home; PLANE_FIELD_FLIGHT: how it flies; one plan: taxi, 1.8 s lined up, roll, flight, landing, taxi). The field: 800 x 150 m, flat, empty. North: strip on the field's centre line x 10, from z -206; 50 m of roll, tail up first, lift-off at 45 km/h, 58 in the air (was 22), 41 m of braking. Played (fly.js, rays): in the air nothing nearer than 16.7 m; on the ground 3.3 m to the parked trailer, 1.95 to the door's wall, 1.0 m in the bay as before.
  Workshop: along the shore to the east, 37.7 m of roll (all the flat ground there), out and in over the lake; in the air 9.3 m or more. Hangar door as before, 0.44 m. The airplane trailer parked on the shore stands on that strip: he then does not fly from there and says why ('no-strip').
  All he flies past is 6 m under or beside the wing tips (flyRaiseFloor side, PLANE_FIELD_FLIGHT.clear). The runway being built on the field: no flying ('runway-work'); once built he uses it. The mown strip and the ruts: buildPlaneStrip, one mesh, hidden in winter.
- Look: the propeller at speed is a faint disc (planePropLook; revs planeThrottle), one draw, faint shadow; clear glass (vglbClearGlass) that throws no shadow. js/cabs.js cabGlbInterior: the made-up cab stood inside the airplane's own (a second stick and lever, his hands 12 to 37 cm off); hands now 1.2 to 2.6 cm from the real ones, taxi to cruise.
- Road: rigTow(..., road) drives a planned curve by its bends (rigPace, js/rigplan.js; T.pace in manPose, js/manoeuvre.js), up to 20 km/h: 57 s out (60 before, 80 on the new trial without it), 82 home (109). Pulling ahead in the yard 7 km/h.
- Whole trips on ffab10d merged, LA on: 1152 s = 19.2 min out, 1195 s = 19.9 home (20 s of them his walk there first), 0 touches, hands within 18.2 cm. 16 to 17 is not reached: the crane already goes 40 / 20 / 8 m/min with soft starts; the rest is handwork.
  Under the bridge 2.87 m over the load, ramps and abutments 1.23 m or more beside it, tightest 0.71 m on the east road. The 0.35 m touch near (49.9, -130.1): nothing real. The crane's remote, worn while he fits the wing, got onto the map of drawn things and stayed there some ten seconds after he had gone (caught with who2.js). It and the step stool are off that map while he carries them; about half the runs before, 0 of 3 since.
- On trial d99b9e6 (new dock on the shore): out 1130 s = 18.8 min, home 1185 to 1190 = 19.8, 0 touches but that one; the shore flight 6.9 m or more from everything in the air.
- fix/solid-vehicles3 (after the big update) hangs trailers anew: joined in a scratch copy, the rig failed 5 of 5 home in a bend. Cure (js/trips.js tripFrame, Driving's): aim the heading at the same tripBall() the trailer hangs on. With it 0 touches out and home. The trailer has its axleX for that.
- Reload in the middle of loading a wing (Workshop) and on the road home: both trips finished by themselves, 0 touches. Old saves of main, half built and ready: same parts, steps and place, 0 page errors.
- Final build 4cbe3fa (trial ca486b2 merged), each way one run: 1176 s = 19.6 min out, 1181 = 19.7 home, 0 touches, hands within 18.2 cm. Affected tests against it: 404 files, 3513 passed, 0 failed.
- Frame time against the trial ffab10d (scripts/perf-same.cjs, a ready airplane in both, 2 copies, both starting orders, processor only): High Workshop +0.5 %, north -0.8; Low -0.1, -0.2 (good to about 2 %); 0 page errors. The drive itself was not measured against the trial (it has no trailer trip); per frame it adds one lookup in a list.

## Open
!! Do NOT join this branch with a head that has fix/solid-vehicles3 945a1d6's js/trips.js without the tripBall cure (above): the loaded rig then runs into the Workshop's corner on the way home. The cure is with Driving #34 for fix/solid-vehicles4.
00. Final code (the commit before this note), each way one run: 19.7 and 20.6 minutes, 0 touches, hands within 18.1 cm. Affected list against the trial ba440679: 395 files, run while js/planehaul.js and js/planetrip.js still changed; their own tests repeated at the end.
0. Full gates are the coordinator's.
Frame time against the trial 226c20d (scripts/perf-same.cjs, processor only): High Workshop -2.9 %, north -0.4; Low 0.8, -0.1.
2. haul.cjs prints 'him' 0.26 u in one frame at hook-home: a step down, seen as one, not looked at further.

## Commands
- export NODE_PATH=$(npm root -g); npm run build:site
- D=.claude/handoffs/fix-airplane-trailer; OUT=<dir> FROM=ws TO=north [SET='<js>'] [UNTIL=<step>] [PICS=1] [STRIP=1] [MEASURE=1] [LA=1] [FLY=1] [MAX=<s>] node $D/haul.cjs 8981 (background; two at a time; each step printed with its seconds, hands, jumps, touches)
- The flight: runfly.sh <out> <port> <dbg.js> (SITE=, FROM=ws TO=ws SETF=ws-fly.txt for the shore); dbg: fly-shots.js (pictures, gaps, wheels), hands2.js (hands), clip.js (the clip's frames). The road alone: roadrun.sh. (The scripts name a scratch folder: set S.)
- TALK=1 prints what he says with its second, DBG=<file> runs your lines in the page before the trip, LA=1 MAX=1500 [CARS=..] [SITE=..] node $D/bridge.cjs <port>
- SET to begin in the middle: $D/start.txt (line, bay, park; in either hangar)
- Pins only (1 to 2 minutes): $D/spots.js with 'HALL' and 'SIDE' replaced, through fix-airplane-north/live.cjs. A wing off and on: wings-live.js the same way.
- node --test tests/planehaul.test.js tests/planetrip.test.js tests/rail-bridge*.test.js; node scripts/affected-tests.mjs origin/trial/eightythird (origin/main has no merge base in a shallow clone: it picks 0 tests and says so)
