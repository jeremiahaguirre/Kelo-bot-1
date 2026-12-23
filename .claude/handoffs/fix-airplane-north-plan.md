# fix/airplane-north (PLANE-1), Airplane #1: measures and plan

World units: 1.6 u = 1 m, north is -z. "live" = measured in the running game (built site of 2da8003, new game, LA off).
"read" = read in the code. "worked out" = calculated, not driven yet.

## Measured
- Airplane, wings on (live): 9.58 u long, 15.79 wide, 2.77 high (5.99 x 9.87 x 1.73 m).
- By part (live, u, from the build's origin, nose +x): fuselage half width 0.61; main wheels out to 1.54; tail out to 2.10,
  x -6.27 to -4.24; propeller radius 1.41; wings x -1.38 to 1.28, out to 7.83 (lights 7.90), bottom of the struts y 0.55.
  Body alone: 9.58 long, 4.2 wide (2.6 m, its tail), 2.72 high. One wing: about 7.3 long, 2.66 chord (4.6 x 1.66 m).
  The covering (n14), electrical and instruments groups reach the wing tips: they must be split at the root too.
- Workshop's hangar: 24 x 17 at (33.1, -16.5), door 22.8 x 8.0 in the south wall z -8 (read), jambs at x 21.25 and 44.95, r 0.54 (live).
  Bay 1 17 x 12.7 at x 30.4; bay 2 x 22.0 to 29.0, z -11.8 to -8.2; parking 1 x 29.6 to 38.4, same z (read).
  Crane hangar20T (live): bridge +-10.9, trolley +-7.35, drop 0.6 to 8.83, loads travel under y 8.7.
- North yard's big hangar: 56 x 32 at (34, -128), door 50 x 10 facing NORTH, wall at z -144 (read). Bays 3 and 4 each 22 x 16.
  Crane north20T (live): bridge +-26.85, trolley +-14.8, drop 0.6 to 10.63, under y 10.5.
  Way round to its door: between its east wall (x 62.3) and the garage hall (x 73.7): 11.4 u (7.1 m), live colliders.
- Pass Road: 10.4 u wide, (66,-32) (63.5,-44) (62,-62) (62,-106) (read). Span over it: x 54.8 to 69.2 = 14.4 u, 8.0 u high (read;
  the drawn bridge only stands with the LA expansion on: NOT measured on the model yet).
- Ground south of the hangar (live, dry to): x 24 z 9.5, x 32 to 50 z 14, x 60 z 9.75, x 64 to 80 z 14.7, x 88 z 8.75.
  So 22 u (13.8 m) in front of the door at best, not 9.7 m: js/plants.js KELO_ADDED_LAND is there already.
- Pickup (model bounds): 4.655 x 2.10 x 1.64 m.

## The trailer (to build; est.)
7.0 m deck + 1.6 m tongue, 2.55 m wide, deck 0.55 m, winch on the headboard, ramp at the back. Wings stand on their
leading edges in padded racks between fuselage (0.61) and wheels (inner about 1.3), above the gear legs (y 1.06): top about
2.7 m over the road, load 2.6 m wide. Under the bridge that leaves 5.1 u (3.2 m) a side and 3.7 u (2.3 m) above.
Turning (worked out): hitch to axles 9.3 u, so the pickup may not turn under about 11 u at its rear axle; at 12 u the rig sweeps
a circle of about 31.5 u (19.7 m) with 1 u margin.

## The shore
Level land x 29 to 78 out to z 30, natural line, down to today's shore at x 27.5 and x 84. Not further west: trips launch boats at
x 24 (js/trips.js BOAT_LAUNCH). It is the KELO_ADDED_LAND piece 'workshop-south-meadow' with an outline by x; WORLD_MAX_Z 10 and
PATH_MAX_Z grow with it.

## Order of the trip
1. Bay 1 cleared to the door: parking 1 is in the way of the trailer (lane x 29.1 to 33.3, clear of bay 2): what is parked there drives out first.
2. Crane holds each wing in slings, pins, struts, lines undone, onto stands. 3. Body out, winched on, strapped, chocked.
4. Trailer backed in under the crane, wings into the racks, strapped. 5. Pass Road, bridge, east side of the big hangar, north apron.
6. The reverse in a north bay. 7. Flight from the field, landing, his choice of hangar, saved. Every step a saved stage.

## Waits on
js/scriptmoves.js and fix-solid-moves-airplane.patch: not on origin/fix/solid-moves on 2026-12-22 (Solid moves #1).
