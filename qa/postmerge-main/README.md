# Post-merge QA on main 7d27ef4 (fix/std-la merged as ed0ceab) — measured
All runs on main 7d27ef4 (not aac0749; fix/std-la-look landed after these started). Playwright Chromium, SwiftShader.

1. Gates: node --check (js, desktop, scripts, tests) all pass; duplicate top-level names none; npm test 220/220;
   build:site ok (44.1 MB); build:web ok. Scenarios (qa-tools c9e5f21 harness.js): reload, ui, chat, vehicle, haul, basement —
   each exit 0, "page errors: none". brain.js 122/122, page errors none.
2. Old save: made on af6cce4 (main before the merge) with LA unlocked, $321.50 earned (one farm ledger row), one teleport
   trip in and back; loaded on 7d27ef4: 0 page errors, LA code loaded on its own, unlocked (flag kept), state.la intact
   (trips 0, fares 0, bag empty), phase home, wallet $321.50 with its ledger row, no Kuber car out, Kelo at home (-1, 3).
   Side finding on af6cce4 only: LA_BEACH_EDGE was not defined there (js/lacoast.js:1248 ReferenceError, the coast district
   failed to build); 7d27ef4 defines it (js/lamap.js:33), so fixed on main. The 'aborted' page error in mksave is my own
   test aborting the trip on purpose.
3. Live visit from home (visit.js): train to-station -> ticket -> waiting -> boarding -> ride -> tunnel -> LA; arrived over
   the footbridge (the 50/50 coin flip was forced to the bridge by the test); Hollywood walk Sunset Threads -> Star Lane ok;
   Kuber ride Star Lane -> bank ok (314 s, real time under SwiftShader); train home -> home; LA world disposed, camera layer 1.
   Page errors: 0. Wallet ledger rows added: 0 (balance $400 before and after: tickets and the Kuber ride cost nothing).
   fares 0 -> 2 (the two free train tickets).
   Frames over 2 units: 386, all in phase 'arriving' — the home train run-in (js/latrip.js:764-765: laSetPhase('arriving')
   then laRun), at a steady 3.64 units/frame along the rail line, i.e. Kelo seated in the moving train. My filter wrongly
   counted that phase as walking. Largest per-frame step outside it was not separately recorded, so "no teleport while
   walking" is not proven by this run; a re-run with train phases excluded and per-phase maxima is needed.
4. Traffic (the LA machine's traffic.js, 247 s simulated, 17,645 samples): redRun 0; stuck 0; top speed 13.3 m/s;
   max acceleration 2.5 m/s²; max braking 6.0 m/s²; hard braking (>3.3 m/s²) by cause: crossing 9; lane offset 1.75 m
   (median, 5th, 95th percentile); 34 stops (red 30, amber 2, crossing 2), furthest 0.088 units past the line; closest
   cars 3.5 m apart, closest same-way 92.5 m (centres). Car bounding box 5.28 x 2.19 x 1.65 m (the spec length 4.8 m).
