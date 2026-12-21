Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/ws-glass-cnc (from fix/workshop-work 3e263a70; origin/main not merged in). Owner: WS glass+CNC #4 next. Files: js/glassstudio.js, js/cnc.js, cncRouterModel/haasVmcModel in js/machinemodels.js, their tests.
#3 head: see git log (e5923ca + this handoff). The coordinator's asks 1-6 (2026-12-21) are the brief; #2's notes are in git history.

Done (#3)
- 7250941 Routers at real size: routerModelReal (js/cnc.js) builds cncRouterModel (metres; new opts legH, cabinetEnd, compact, plateH,
  zBase) for each router's footprint from js/workshopnorth.js NORTH_ROWS and draws it at 1.6 the same every way (before: stretched by the
  building's fit-to-footprint, height about x2, depth x2.6, gantry along the short side). The gantry runs the long side, bed 0.88 m, the
  bed and travels hold a 2440 x 1220 sheet, the bit rests 10 cm up, def.size.h = drawn height. Live (branch build): building fit scale 1,
  frame 1.6, Avid 3.663 x 2.031 x 2.031 m, AltMill 2.894 x 1.675 x 1.88, Laguna 4.062 x 2.287 x 2.031; 0 page errors.
  tests/cnc-router-real-size.test.js 2/2. The AltMill's listed 0.975 m height is without a stand; it's drawn on one (bed 0.88).
- 702b64a Job times (game min), each named by its fix/job-times JOB_TIMES key: CNC_JOB_MIN (cnc.js) Haas 10 'cnc.cut.part', routers 30
  'cnc.carve', GM-2-5AX (taurus) 30, set-up 3 / unload 2 (JOB_UNATTENDED, padded with cncFill); GLASS_JOB_MIN bench 10, anneal 12 h. Set
  into WS_CYCLES/WS_STATION_CYCLES hours for only these keys at load. tests/cnc-glass-job-times.test.js 2/2.
- e5923ca Router job: stop 0 set-up + cut, stop 1 unload, plan.collect, routerRunning (also via onBuilt after a reload, alone cycles).
  Full sheet; the 4 clamps carried by hand from the loading end to the sheet corners and back (garageTake/SetDown, leaning); no hand
  target while walking; max reach 0.79 u. forkliftSheetToBed(pdKey, bedY, opts) is called when it exists (a refusal stops the job).
  tests/cnc-router-work.test.js 3/3.
- Gates at e5923ca: syntax all ok, no duplicate names; npm test 1782 pass / 0 fail / 8 skipped (1790); build:site, build:web ok; smoke
  real models 104, page errors 0, local 4xx 0. Old save (main b173560 build, 20 keys): wallet/belongings/cycles same, 0 page errors.
  Save WITH a half-done glass job (main build, mid "Shaping at the bench", 1 hands-on cycle in workshopState().cycles): on the branch
  build 0 page errors, wallet/belongings same, but cycles [] right after load. Same save loaded on main's own build: also cycles [] (0
  errors). So the loss is not from this branch; cause not looked into (could be the game or the check script's save/reload).

Next (in order)
1. Haas VS-1/VS-3 real size: haascnc.com is blocked here (DNS denied); dims asked of the coordinator. haasVmcModel js/machinemodels.js
   ~1366, placed raw in the wing (js/cnc.js haasDef at/size). Scaling the model 1.6 needs HAAS_U parts (billet, deburr, calipers in
   vise/table frames, js/cnc.js haasPiece) divided back, WS_WING room (16 x 12.1 u; workshop-access must pass), tests/cnc-haas-work.
2. Glass gap spikes < 20 cm (tool rack 25-36, arrivals 25-44, lift-out 48): js/glassstudio.js withTool ~754 / take ~712 / liftOut;
   turn and approach first, no hand target during the walk-in or the tool ease. Live: #2's live-workshop-work glassstudio + GAP.
3. When #7 lands WS_CYCLES alone+collect for the routers: merge origin/fix/workshop-work, then run one live router job (floor 4,
   side gaps 0.8 u: check he fits) and an after-reload proof. When forkliftSheetToBed lands, check the slide-on live.

4. The half-done hands-on cycle lost on reload (above, on main too): find where workshopState().cycles is dropped at load, or show the
   check script loses it (scratch oldsave.cjs: phase A main build, savePersistentBrainState, localStorage copied into phase B).
Waits on: #7 (js/machines.js WS_CYCLES router alone/collect; js/forklift.js forkliftSheetToBed); coordinator (Haas dims).
Open: router clamps walk round in the 0.8 u side gaps, unverified live; the sheet is still shown on the bed (no machine moves it) until
forkliftSheetToBed exists; the finished full-sheet part's unload to the pallet also needs a machine (same hook in reverse).

Commands
- node --test tests/cnc-router-real-size.test.js tests/cnc-router-work.test.js tests/cnc-glass-job-times.test.js tests/cnc-haas-work.test.js
- npm run build:site; scratch scripts (not committed): routershot.cjs (live sizes + shots), oldsave.cjs (main save -> branch load, glass job).
