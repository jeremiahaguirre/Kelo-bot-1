Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Driving #19 -> #20 (2026-12-21). Branches: fix/fuel-real-2 (PR #165 draft, never un-draft/merge), fix/snow-turnback, fix/std-blender-vehicles2, fix/std-vehicles3
Commit as jeremiahaguirre, no AI lines, no force-push, never main/tags. Coordinator: "@parent".
## Done
- fuel-real-2 3309347 tow end to end: drawbar spot clear of the truck's own box (fuelDrawbarSpot; old spot inside it, walk "arrived" 8.5 u off); tow-out forward only to a straight run beside the machine (fuelTowLineBeside + driveVehicle opts.towArtic -> lowloader articRoute; in-world, town, water checks). Live: hitch jump 0.01 u, 280 L excavator 30->100 %, bowser back 2.08 u from park, 0 town frames, 0 errors. Cans live: 280 = 280 L, 1163 s, 0 errors. tests/fuel-depot.test.js fails old 5/13.
- fuel-real-2 23d616d BUG-40: "fuelDepot": null in js/agent.js initial state (depot litres lost on reload); test fails old (diesel 30,000 after reload).
- Gates on beaac97 (main 05c487a merged): syntax, no dups, npm test 1759/1767 0 fail 8 skip, build:site, build:web, smoke 104/0, old save main 05c487a loads (bal 1234). Rerun on 23d616d: npm test 1760/1768 0 fail 8 skip, build:site, smoke 104/0 errors (build:web and old save not rerun; agent.js change is one null field).
- snow-turnback (from main) 4fdf0a2: snowOnDeliberateWalk (isPracticing/isBuilding/drive/mail count); test fails old 4/6; live winter job walk main 3 tries 58.6 s vs fix 1 try 41.3 s. b986978 BUG-59 no snow in LA (snowOffHomeMap); test fails old. Affected 7 files pass. Full gates NOT run.
- std-blender-vehicles2 (from main 05c487a): 81f6777 rowboat beam 1.52 m (was 1.36), oars longer inboard so grips stay 0.256 m out; glb rebuilt; test fails old. 12a72ff+6bd9629 Cat D6 cherry-picked from fix/std-blender-vehicles (touches heavymodels.js, earthworks.js, vehicleglb.js: asked coordinator). Vehicle tests 152/0 fail, smoke 0 errors.
- std-vehicles3 af805b2 BUG-41: qmFold faces the machine + moodTitle instead of unread state.botAction; test fails old; affected 98 files pass.
## Next (coordinator 23:32: perf freeze moved to Performance render #1, not ours)
1. Full gates on fix/std-vehicles3 (head af805b2, merges first) and fix/snow-turnback (b986978); send the coordinator the final shas of fuel-real-2 (23d616d code, green), snow-turnback and std-vehicles3 once green.
2. BUG-73 forklift never lifts a crate on the Post Office pad (js/cratepad.js; stops 0.21 rad off, limit 0.2 in forklift.js): line up further out, not the limit. On fix/audit-saves or main.
3. BUG-74 grader can't turn at the road end for pass 2 (gradeRoadPasses 'unreachable', manoeuvre-failed then stuck).
4. fix/std-blender-vehicles2: keep the D6 cherry-picks; prove the dozer live once on a real job (blade and tracks on the ground); gates. D6 gauge stays 2.08 m (maker's sheet via dealers), note it so.
5. std-no-snap leftovers (rule: nothing teleports or snaps): mixer unboard ~3.7 u step, interior door exits, dock-to-boat gap, balloon crash (he falls and lands where he is, no jump).
## Open findings
- Cat D6 gauge kept at 2.08 m (Cat sheet via dealer copies; coordinator: maker beats third-party 1.93 m). Length 5.44 vs Cat 5.662 "blade straight" (4 %).
- Tow-out line chosen from obstacles only; the truck's route to the run's start is the planner's (live it arrived ok once). Bowser is not an obstacle for other drivers.
- Tow with snow on not rerun (needs snow-turnback merged with it).
- Rowboat kelo-cab test skips on main (main's rowboat.glb faces the bow; stern-facing one only on fix/std-blender-vehicles).
## Commands
- Worktrees: /home/user/snow, /home/user/bv2, /home/user/sv3, main build /home/user/mainb (link node_modules from /home/user/Kelo-bot-1).
- Tow live: MODE=tow SNOW=off ROOT=<_site> node .claude/handoffs/fix-fuel-real-2-tow-probe.cjs (logs drives, walks, line). Cans: MODE=cans ... fix-fuel-real-2-bowser-probe.cjs.
- Snow live: ROOT=<_site> node .claude/handoffs/fix-snow-turnback-walk.cjs (winter forced, job walk 30,-20 -> -20,-70).
- Old save: ROOT1=<main _site> ROOT2=<branch _site> node .claude/handoffs/fix-std-vehicles3-oldsave.cjs
- Blender: python3.12 -m pip install --break-system-packages numpy; blender -b --python tools/blender/vehicles/rowboat.py
