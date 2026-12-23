# fix/solid-world7 (Solid world #9, 2026-12-23), from trial/eightythird

Two shas: 6d7d519 (items 1 to 3) and the one this note is in (items 4 to 6, joined with trial/eightythird eebdf11).

Cured, each part replayed alone before / after:
- Getting off a vehicle in something drawn that no list has (the yard's bollard at (32.2,-0.6)): js/vehicles.js vehOutSpot, called by vehClimbStart 'out', so for every vehicle. Forced onto the bollard 14 times: 81.5 / 1.8 s. drive2 0.2 / 0.0 s.
- day: 5.3 s at the e-scooter's charging post. After a practice ride js/skills.js drove the scooter to the dock's middle and left it across the dock; now scooterRideHome (js/vehicles.js) wheels it in; one left crosswise by an older game is taken from where it stands. day 5.3 / 0.0 s.
- LA's coaster 1.0 / 0.0 s: a stair of 13 steps for the 28 degree ramp; the station's rail stood between platform and train (+Z of its group pointed at the track), gate on the far side: turned round.
- shop23: the lift's call spot 0.2 u further west, the laser's stand 0.22 u back; a foot is never set more than 0.24 from the middle of a flight (js/kelo-ik.js keloFlightFoot).
- LA's seats: the sit clip's root channel carries him from where he stood to the seat; the LA code moved him as well. js/latrip.js laTakeSeat / laLeaveSeat: his place is the seat's at once. The food stalls' and the office's chairs from beside them, before through the back.
- The sofa: he stands straight before the seat (HOUSE.sofaSide, js/scene.js walkGoalFor); standing up he tucks his shins less (js/kelo-clips.js standUp).
- The flight: js/solid.js solidNewFrame lists a vehicle near him as soon as it or its model is there (the airplane had 492 parts and no entry); the preflight begins at the nearest corner.
- LA's Sunset Threads: the jacket he tries on went through his chest, 1.4 / 0.0 s: js/lashops.js laGarmentMove turns it to him and brings it before his chest, his hands on it for the last half (the hanger's hook is 1.3 u off, out of his reach: up to 40 cm off at the start). No picture of it was made.
- A vehicle he practised with stays where it stopped (js/skills.js); before, it was set on to its old place, up to 1.5 u.
- The Sky Lounge's chair is taken from the front, clear of its frame.
- Hands at the laser from its new spot: 2 to 8 cm, as before.
- The checker: a nitrile glove counts as his own like the other gloves (scripts/solid-page.js, the name only).

Tools (.claude/handoffs/fix-solid-world7/): hooked.sh makes a solid-check with HOOK and MYPARTS; parts.cjs: getoff (every vehicle beside the bollard), up23a/b (12 climbs from floor 2), sla1, laser1; hook-hits.js every touch with place and vehicles near; hook-seat.js his fastest frames sitting down and getting up; hook-plane.js; shot.cjs pictures out of any part.

Not looked at: farm steps not done (see fix-solid-world6.md), drive2 'Excavator to' gives false in 0 s before and after, the soft shadow under his house.

Trap: `xargs node --test` with an empty list runs the whole suite; scripts/affected-tests.mjs on a clean tree needs a base (`--list <sha of the trial>`), origin/main is not there.
