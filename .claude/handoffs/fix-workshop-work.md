Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/workshop-work (draft PR #159). origin/main 173299c2 merged at 2892a563 (conflicts only LICENSES/.gitignore/GEMINI, unioned).
Jeremiah: "his hands are empty ... you should be able to see his progress" + (12-16) "same thing for all the machines in the workshop".

Done
- dd8b15f wood-lathe.glb (Powermatic 3520C size: spindle 1.032 m, 1.765 m long, 1.09 m high) + bowl-gouge.glb (0.65 m), tools/blender/workshop/{workshop_lib,wood_lathe,bowl_gouge}.py; Blender needs numpy for py3.12: `pip install --target <scratch>/py312 numpy`, PYTHONPATH=<that>.
- 27f071b/d9ea89d js/woodshop.js woodTurnBowl: gouge off the bed onto the rest, hands on grips (setKeloReach), tip on the bowl's morphing surface; stage 0..4 in workshopState().lathe (saved); def.size from GLB bounds; stand square to the lathe. js/machines.js: opt-in `resumable` stop in wsCollectCycle (reload resumes the lathe's own stop).
- 69c5aa8 js/eyecam.js: depthTest-off labels (hover tag) hidden in Eyes; own meshes within 25 cm of lens hidden. Body 28%/53% -> 0%/<5%, labels 59% -> 0%.
- Tests: tests/woodshop-lathe.test.js 7/7, tests/eyecam-view.test.js 2/2 (fail without). Old save from main (half-done bowl) loaded, he resumed by himself, 69 s gouge in hand, stage 4, 0 page errors (pre-merge).

Open findings
- After the main merge (2892a563): live lathe run grip gap max 138 cm (median 5.1/4.1; pre-merge max <=15). Not investigated. Suspect main's kelo-ik/motion changes (fix/la-life) or pick-up frames. Rerun: `CYCLE_MS=30000 node scripts/live-workshop-work.cjs woodturning <shots>` and log the sample where gripGap > 20.
- Daylight: DAY_HOUR env moves the calendar epoch but shots stayed evening; unverified why.
- The blank appears on the chuck at job start (no carry-in), and an aborted job parks the gouge instantly (finally block).

Next (coordinator's order, 12-21; each: test + lit start/middle/end shots, report per group <=10 lines)
1. woodshop milling: js/woodshop.js millProjectInWoodshop + woodshop job (jointer, planer, table saw, mitre saw, bench, router, bandsaw, drill press, sanders, spray booth): a Blender board with morph stages, hands on it / push stick.
2. garage service (js/garage.js), 3. 3D printing layer by layer (js/additive.js), 4. laser, plasma, electronics room (js/electronics.js), 5. glass (js/glassstudio.js), furniture, gadgets, 6. welding (welding.js:196-198 reach targets -> WORK_BENCH.top / WELD_TABLE_TOP.y constants; weld gear pickup welding.js:846, sculpture pickup workshop.js:183/223, see #12's 2bbb89b) and Haas/CNC steps (cnc.js).
7. Explore camera never inside workshop geometry (f07): same 6-ray back-face check as the live script, with a test (js/explore.js).
Doors/pillars are fix/ws-doors' (do not touch).

Commands
- `npm run build:site && CYCLE_MS=40000 HOVER=1 node scripts/live-workshop-work.cjs woodturning <dir>` (RELOAD_AT=0.5 for reload, DSF=2 FOLLOW_ANG=-0.8 for shots)
- `node --test tests/woodshop-lathe.test.js tests/eyecam-view.test.js`; `npm run test:affected`
