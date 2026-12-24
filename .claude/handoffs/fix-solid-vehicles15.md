Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving #45 (2026-12-24), branch fix/solid-vehicles15 (from fix/solid-vehicles14 5481a9ca; main not merged in). Code head 35a029c
Played on High, day 200, seed 7, beside live 8c6d6d21. The only game code changed is js/driving.js (11 lines).
## Done
1. BUG-514: the checker's. After each hall visit part v10 set the vehicle down on one fixed place ((40,-106) with LA, (72,-140) without, that one in the tyre changer), so the truck stood in the pickup: bug514-frame.jpg (the blue pickup in the truck's bed). Each goes back to its own bay now; a vehicle the test sets down in another is said as a step not done, and the touch still counts. v10: 0 touches with and without LA. Controls (ctl.cjs): a truck moved through a pickup frame by frame 358 cm, put into it in one frame 338 cm: both found.
2. Beside live. Hauls: LA (84,-28) and (80,-24) 4 loads each, 220 and 215 s, live hauls neither; no LA (-20,-35) 4 loads, 880 s, live stops after 340 s with none. Tow without LA: the same steps finish on both. Old save made on live: loads, its dig hauled in 243 s, 0 page errors. All 0 touches.
   Table (20 parts): vehicles in things no LA 0.19 s / live 0.22, LA 0.06 / 0.06; he 1.89 / 1.8 s each (drive2, a deck, 5 cm); 0 page errors.
   One trip LOST that live finishes, with and without LA: v5b, the mixer to (30,-12); 0708bd2 loses it too. Held by a hair beside the parked roller, the place was shut to its plans, the only way on led by it, "blocked". Cured: js/driving.js drvStuckLet, such places are forgotten and the way looked for once more, at most twice. Played with and without LA on 5481a9ca + this change: arrives. The rest of the table was played before this change and not again.
3. Welding: weld.jpg, MIG and stick, night and day, brightest and middle flicker, live beside this. Still a real arc. Only the brightest at night differs: light 14.91, live 16.99.
## Not done
4. The lean: NOT in (lean-not-in.patch; put in at 21143e6, taken out at 8b69a96). With it the dump truck with LA lost its trip to the quarry (500 s, time up), and it cured nothing I could measure. The ground within 10 u of the hall corner (74,-140) is level (at most 0.5 degrees): slope is not the cause there. The truck nods up to 0.04 rad as it brakes or pulls away; 4,076 poses the plans call clear, with that nod: 0 touches. The touch was not seen in any run here. Cause unknown.
5. The tow beside the train: unchanged. At rest on straight track tow truck and pickup are 1.60 and 1.37 u (1.0 and 0.86 m) from the train; the 21 cm of #44 came from a train run past them, probably its tail in the bend (not measured again). They already stand as near the hall's wall as the plan goes; room is only past the hall's end (z under -140), further west. maintTowClear asks for no such place, and MAINT_CRAWL_LANE (45) may then be too short.
6. BUG-495: v7 with LA 0 touches, one run on 5481a9ca (and one with the lean); live 0 too in this run. Seems gone, not proven by more runs.
## New
- The towed pickup does not get into the hall ("I can't find a way through there"): no LA here and live; with LA here too, against #44's handoff (twl.cjs, one run). Why: not looked at.
- Small blue patches on the backs of the welding gloves seen from his eyes, live too (weld.jpg). Cause not looked at.
## Tests
npm run test:affected --base 5481a9ca on 35a029c: 69 files, all pass. New: one in tests/trip-seconds.test.js.
NOT run: full npm test, build:web, npm run smoke, frame times (drvStuckLet only runs where no way was found), a tow with a train, wide trucks' trips on 35a029c.
## Tools (paths are this session's; the rest as in fix-solid-vehicles14.md)
ln.cjs poses and drives round the hall corner, n5.cjs v5b with all the driving wrote down, weld-ab.cjs welding at a chosen flicker, picx.cjs + film-x.cjs the picture, ctl.cjs the controls.
