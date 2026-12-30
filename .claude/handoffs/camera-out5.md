# Camera #18 (2026-12-30), on fix/camera-out5 (from fix/camera-out4 527c52b0, trial/update4c e2d81eb merged in). READ FIRST. NOT READY: point 1 is built, points 3 and 4 not begun, frame time not measured
Full npm test NOT run.

## Built: BUG-729, the whole vehicle from behind
js/followrig.js (new, after followcam.js): one rule, no list. The box round all drawn meshes of what carries him (vehicle, trailer on its hitch, tool, wing on the crane, a vehicle standing on it, he himself), 40 meshes a frame, largest of the last 9 to 18 s, so a swinging boom does not pump. fcamRigPlace: distance and height from that box and the picture's shape (0.84 of it, also 0.3 rad off behind), field of view as before. Looks down 0.26 to 0.4 rad.
- Backing up: it stays behind the vehicle's tail (chosen: all of it stays seen).
- A wall behind it: first up over it (fcamRigLift, to 0.54 rad more), then drawn in. In a tight yard still shorter.
- Zoom stays for the ride; a turn by hand comes back after 3.5 s. Eyes and on foot: not touched (on foot: no code changed but shared lines guarded by rideT/rig).
- Two faults cured in fcamLensStep, for rides only: the wait before letting out doubled up to 16 s and carried over from walking (V.pumps, V.hold).
- Kuber: LA_KUBER_VIEW's side view is no longer used (laCamFrame returns before it; the old block can go).
- Train: js/latrip.js laTrainCamFrame. In by the door with him as before; as he sits, out by the open door, under the platform's roof to the tail, then behind along the rails; as it runs in, forward to the platform beside his door. THIS CHANGES his getting out: seen from the platform, not from in the car. Jeremiah should see that.
- FCAM_CHASE_PRESETS is left only for climbing out.

## Measured (drive.cjs: each driven about 50 u from the road by the harbour and back, once; ten looks a second; Low)
Columns: s driven, whole % of all / without the 3 s of setting off / of those with nothing solid behind it for 25 u, off behind median / 95 % (rad), pumps (25 % within 4 s, by distance), s hidden, mean distance (least), size.
New (the last camera code):
    A pickup truck                 29s 95.1/100.0/100.0% 0.13/0.75 p1 h0.0 d11.2(8.0)7.5,2.95,3.35
    A combine harvester            57s 86.0/94.1/97.0% 0.09/1.21 p3 h0.0 d23.6(9.4)14.5,7.24,6.59
    A 180 hp row-crop tractor with 41s 91.2/100.0/100.0% 0.09/1.29 p1 h0.0 d15.8(8.4)8.38,5.91,3.98
    A 450 hp four-wheel-drive arti 47s 90.9/100.0/100.0% 0.15/0.32 p0 h0.0 d23.1(7.8)13.65,7.04,7.04
    A 55 hp compact utility tracto 42s 96.4/99.7/99.7% 0.16/0.67 p1 h0.0 d12.8(8.1)6.8,4.58,2.96
    A grain truck                  39s 82.1/90.7/96.5% 0.13/0.53 p4 h0.0 d21.3(7.4)14.6,6.36,4.77
    A dump truck                   28s 88.9/100.0/100.0% 0.19/0.63 p1 h0.0 d19.1(7.1)11.82,5.71,4.99
    A concrete mixer truck         38s 73.1/81.8/93.4% 0.15/0.79 p2 h0.0 d22.3(7.6)15.4,6.73,4.99
    A heavy wrecker tow truck      39s 79.2/92.1/97.8% 0.11/0.51 p2 h0.0 d23.0(4.8)16.56,6.55,5.15
    A KX308 excavator              29s 84.9/100.0/100.0% 0.20/1.09 p1 h0.0 d18.7(5.6)11.19,6.37,3.92
    A bulldozer                    43s 90.0/96.2/100.0% 0.12/0.56 p2 h0.0 d16.3(7.5)8.8,5.35,5.3
    A tracked asphalt paver with a 55s 94.4/100.0/100.0% 0.05/0.39 p0 h0.0 d16.8(8.5)9.45,5.11,4.96
    A single-drum vibratory soil c 51s 94.1/99.1/99.4% 0.27/1.00 p0 h0.0 d12.8(6.1)7.06,4.53,2.93
    A tandem vibratory asphalt rol 31s 86.0/98.4/98.4% 0.17/0.90 p1 h0.0 d10.2(3.5)4.49,4.86,2.34
    A helicopter                   30s 94.9/100.0/100.0% 0.10/0.15 p0 h0.0 d23.4(8.1)13.89,6.23,6.36
    A mountain bike                28s 93.1/97.7/97.7% 0.24/1.18 p3 h0.0 d9.6(4.0)3.75,2.66,2.34
    An electric scooter            29s 98.3/97.8/97.8% 0.25/1.72 p5 h0.0 d5.7(3.8)1.7,2.45,0.86
    A go-kart                      36s 96.1/95.3/96.8% 0.33/1.25 p4 h0.0 d7.3(3.8)3.75,2.04,2.34
    A tracked jaw crusher          73s 91.9/95.8/96.6% 0.09/0.29 p2 h0.0 d30.1(8.2)24.24,5.6,4.96
    A forklift                     31s 97.1/98.4/98.4% 0.17/1.10 p1 h0.0 d10.3(7.3)5.3,3.84,2.34
    A rowboat                      29s 100.0/100.0/100.0% 0.10/0.47 p0 h0.0 d12.0(11.0)5.96,2.32,7.55
    A low-loader: a heavy-haul tra 25s 90.3/100.0/100.0% 0.09/0.44 p1 h0.0 d33.8(10.3)25.76,6.23,8.66
    A tracked screening plant      158s 83.3/83.8/88.9% 0.03/0.21 p3 h0.0 d30.5(6.3)25.92,5.51,5.48
Live, whole % of all: pickup, tractors 180 and 55 hp, excavator, bulldozer, paver, tandem roller, helicopter, e-scooter, forklift, snowmobile 100; soil roller 99.4; go-kart 93.8; rowboat 74.1; combine, 450 hp tractor, grain truck, dump truck, mixer, wrecker, low-loader, grader, screening plant 0.
Tractor with the disc harrow (8 s only, then no way on): live 0 %, new 68.4 / 100 %. Kuber (27 s): 96.3 / 100 %.
UNDER the goal of 98 % even in the open: screening plant 88.9, mixer 93.4, grain truck 96.5, crusher 96.6, go-kart 96.8, combine 97.0; mountain bike 97.7, wrecker, scooter 97.8. The nine that were 100 on live lose the setting off (from the door's view to behind it, about 2 s) and more pumps on bike, scooter, kart (3 to 5, live 1).
NOT measured on the new build: grader (an earlier build: 92 %), snowmobile (96.9 %). Live's mountain bike line is worthless (lens 92 u off in the harness), live's crusher did not drive.
Train: 68.6 % whole before the cure for slopes and bends (misses of 3 to 15 % of the picture there); after it only tests/train-behind.test.js (over 98 %), NOT ridden again. Leaving under the platform's roof was looked at in pictures; running in at LA and at home was NOT looked at. The road bridge at the home station hides the train for about a second.
Not driven: airplane, balloon, airplane's trailer trip, other boats, crane, loader, an excavator or a paver AT WORK, trailers on a hitch, forklift inside the Workshop. The helicopter was moved by the harness, not by a trip of the game.

## Sheet: camera-out5/vehicles-sheet.jpg. Pair 4 is the excavator driving, not digging; the two builds are not at the same second

## Left
1. The vehicles under 98 %, and those not driven; the train again (la.sh n t train 330 with PRE="window.__back = 1;").
2. Frame time: NOT measured at all. The lens now looks up to 34 u round (live 19.5), so the list of things near it is bigger.
3. Points 3 and 4 of the task: nothing done.
4. The harness's day is dim (hour 11 in the save).

## Checks
125 affected files (base 31e28cad): 1247 of 1249, the two were tests that looked for the old line and a missing name; corrected, that file passes, the 125 were not run again. Both builds, smoke 174 models 0 page errors; saves from live: plain, in LA, no LA, farm whole, farm half, quarry: 0 page errors in all six.
New tests: follow-whole-vehicle, train-behind; train-lens lost its cases for riding and getting out inside the car (that view is gone).

## Tools (camera-out5/)
drive.cjs <site> <out> --only 'a|b' --save farm.json [--home 1] [--hitch disc] [--shots 5 --level high] [--say 1]; --table a b. la.sh <site> <out> kuber|train <s>. boxwatch.js: the measure, knows nothing of followrig.js. affected-tests needs a base given (shallow clone: without one it picks 0).
