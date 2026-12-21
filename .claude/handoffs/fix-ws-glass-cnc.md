Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/ws-glass-cnc (from fix/workshop-work 3e263a70; origin/main not merged in). Owner: WS glass+CNC #3 next. Files: js/glassstudio.js, js/cnc.js, their tests/models.
#2 head: see git log (680c9e8 + this handoff). Coordinator's asks 1-6 (2026-12-21) are the brief.

Done (#2)
- 43423b6 Glass stations at real size: each model scaled 1.6 at its root (glassReal/GLASS_ST_U, def.scaleU), so T_*, GLASS_PARKS,
  GLASS_SPOTS.laid are station-frame METRES; footprints = model bounds x 1.6; floor 3 west laid out again; furnace port 1.05 m
  (guillotine door, GLASS_DOOR_LIFT), bench seat 0.6/arms 0.75, marver 0.88, hooks 1.0 m, block bucket on a stool, hood 2.6 m wide.
  tests/glass-studio-real-size.test.js 2/2; workshop-access 2/2.
- d5474e7 Reload during the jacks: jacks stop is resumable; fromWarmer() puts pipe + piece (glassResume) in the pipe warmer,
  he takes it out, reheats in the glory hole, carries on. Test in tests/glass-studio-work.test.js (3/3 there).
- 680c9e8 Reach: closer stands (warmer, bucket, laid pipe), piece held higher at the bench, annealer lid 0.4 rad, a grip reached
  for from where the hand is (it.reachFrom). Job test arm limit now 0.8 u (his arm 0.70 + lean); sandbox max 0.76.
- Live (scratch copy of scripts/live-workshop-work.cjs + GAP lines + COLLECT, all 18 steps then collection): 0 page errors,
  collected true, piece lifted out and carried (5.1 cm from his hand on the stairs). Reach samples (weight >= 0.5) n 822,
  median 3.7 cm, 59 over 20 cm (18 of them outside the glass job: "Heading to the Workshop" 160, "Wading through snow" 120).
- Gates at 680c9e8: syntax all ok, no duplicate names; npm test 1775 pass / 0 fail / 8 skipped (1783); build:site, build:web ok;
  smoke real models 104, page errors 0, local 4xx 0; old save (origin/main build, fresh save, 17 keys) loads: wallet and
  belongings same, 0 page errors, furnace at scale 1.6. Not a save with a half-done glass job.

Next (in order)
1. Gap spikes still over 20 cm live: tool-rack stops with both weights 1 (25-36 cm: out of his real reach live although the
   sandbox says 0.76 u; compare live shoulder/hand positions, the sandbox shoulder is (0.33, 1.66)); stop arrivals where the
   right hand re-grabs the rod (25-44 cm while its weight rises, js/glassstudio.js step() -> hands()); lift-out start 48 cm and
   "Opening the annealer" 25-52 cm (liftOut setCarriedObject from the shelf). Target < 20 cm.
2. Haas VS-1/VS-3 still drawn ~1/1.6 (haasVmcModel, js/machinemodels.js:1366, placed in units by js/cnc.js:710/715). Needs Haas's
   published dims (not looked up here) and room in the north wing; the billet in the vise / garageSetDown are parented to the model.
3. CNC routers (js/cnc.js routerDef 227-260) are also ~1/1.6 (w 2.5 u = 1.56 m). Router stock: today an offcut-size sheet
   (<= 1.0 x 0.62 m, ~6-8 kg) appears (routerPlan 162) and clamps appear (167): carry by hand from a rack, clamps from their place.
   Full 4x8 sheets only after the routers are real size. Unattended cut needs WS_CYCLES avid*/altmill/shopsaber/laguna alone +
   collect in js/machines.js:202-204 (Workshop work #7's file; today commented "watched (fire risk)").
4. js/jobtimes.js not on main yet: use its keys when it lands (no new hard-coded waits were added).

Commands
- node --test tests/glass-studio-work.test.js tests/glass-studio-real-size.test.js tests/workshop-access.test.js
- npm run build:site; PORT=8964 MAX_MS=1500000 node scripts/live-workshop-work.cjs glassstudio (add GAP logging + COLLECT as
  described above: after __ran, set the alone cycle's startAt back by durMs and call wsCollectCycle(rec)).
