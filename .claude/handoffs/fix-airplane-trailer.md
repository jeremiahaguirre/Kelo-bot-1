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

## Airplane #9 (origin/trial/eightythird dbf6873 merged)
- BUG-299: 61ee42c, one commit on the trial. bridge.cjs (goals on Yard Street, start held, TRACE=1): pickup and dump truck, LA on: main and trial fail Pass Road both ways, with the cure 4 of 4 routes each, 0 touches. LA off: all three builds get through (one main run, pickup Bridge Lane east, did not; not looked at).
  Found, not cured, on main too: a goal beside the bridge just off the walk grid, Yard Street (90, -106), is planned over the bridge deck and the pickup goes through the parapet (drvChainNearest, js/driving.js; Driving's).
- Reload: state.planeTrip had no default in js/agent.js, so every reload lost the whole trip; the loader also set the pickup back into its bay (planeOnItsWay in reparkOldVehicles); the propeller's drawn blades were hung on a turned one and stood level in his way (vglbApplyStaged). RELOAD= in haul.cjs reloads the page in the middle; the game goes on by itself.
- He walks to his next place while the crane carries (planeWingCarry wait, next). The rest is real work: see the minutes in the last report.
- The 0.23 m in the north bay were two trestles of the build bay: moved to its back (NORTH_TRESTLE). Touches seen before were the wing and the slings still on the map of drawn things (planeMapAgain, vsVehicle).
- Hands: the slings were never measured, up to 0.49 m off; he stands closer and leans in (planeDuck.lean). His toes went into the floor when he ducked: soles flat.
- A trailer at the Post Office side: planeRoad(H, true) brings it to where it can back onto the lane. A visitor's wish is kept in planeTrip.ask (nothing ever set state.planeParkAsk). He says he asked for the trailer only when the request went out.
- Winter: siteSnowHolds thins the snow out toward the shore's gravel. cases.js: choice of hangar, visitor, home after a flight, half-built.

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
