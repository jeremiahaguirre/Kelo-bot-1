# Kuber coupe proof (fix/std-la 087e35e)

Live probe in the game (qa/kit laprobe, daylight, 1280x800 renders): a full Kuber ride, bank to Star Lane.

Kelo-1 in the coupe, every vertex of him measured in the car's own frame, 194 samples while riding:
- top of his antenna 0.058 to 0.084 m under the roof lining (lining 2.22 units = 1.39 m up)
- soles on the floor: -0.001 m
Getting in: his highest point while inside the body's side 1.333 m (lining 1.3875 m); getting out 1.369 m.
Frame-by-frame get-in trace (getin.js): highest 2.15 units against the lining at 2.22.
Ride: top speed 12.7 m/s (limit 13), acceleration 2.5 m/s², pulled over 0.30 m from the kerb, no page errors.

Car: 4.80 x 1.92 x 1.45 m two-door coupe (LA_CAR_SPECS.coupe); Kelo reclined 36 degrees (KP.coupe).
Shots: 1 arriving, 2 door open / getting in, 3 seated side view roof on, 4 driving in lane, 5 getting out,
6 driving away, 7 seated close-up with the door open.
