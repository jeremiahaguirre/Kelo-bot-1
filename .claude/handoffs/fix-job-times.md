Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/job-times, head 9bf7031 (before this note), main 9e1041a merged in at 090a939. Draft PR #163 (subscribed by the old machine).

Done (each pushed):
- 7d47f3a/5b9d6b3/87828e7 js/jobtimes.js (JOB_TIMES in game min; jobMs, jobStepsMs, jobFillLeftMs, jobFillLoop, jobLabel, jobWorkRec/Add/Frac/Stage/LeftMs) after worldclock.js in index.html; tests/jobtimes.test.js 8/8; docs/JOB_TIMES.md audit + applied/open lists.
- f0243db/3ab926f/1298d96 LA fills (laJobLeft/laJobFill in latrip.js; lashops, ladowntown, lacoast, lapier, lamotors, lastudio); office shift 4 h in state.la.shift.
- ff1054e/9bf7031 sleep 8 game h, state.sleepRec (default state field in agent.js:341) resumes; tests/sleep-time.test.js 3/3; live: reload mid-sleep -> back to bed, woke rested, 0 page errors.
- 1298d96 home meals/drinks/hobbies/pastimes; 20d6670/555e449 farm stages (days, 2 h sessions, b.prog), pour (b.pourStep), fence post by post (L.fenced), chores (farmJobK in farm.js), firewood (CHOP_BUILD_TIME_FACTOR 1, firewood test updated); 107a8cb veg beds, paint, assembly, oil service, mining, shop listing.
- Gates at 9bf7031: npm test 1738/1746 pass 0 fail 8 skipped; build:site, build:web ok; smoke 104 models 0 errors; old save from main 0 errors.

Next (coordinator messages 2026-12-21 15:23-15:37, NOT started):
1. git merge origin/fix/std-job-timing (head f2254d55; read .claude/handoffs/fix-std-job-timing.md there) and origin/main. Its values (lathe 5, plough 30, easel 15-90) and farm recovery fixes are the base; keep its tests. Expect conflicts in farm*.js, la*.js, agent, landscape, plantcare, paintstudio, assembly, maintenance, mining, shopkeeping (both branches edited them).
2. Shorten JOB_TIMES per Jeremiah ("times are still too long"): lathe bowl ~5, saw rip/crosscut ~1, milling parts ~10, weld joint ~2, plasma/laser 3-5, 3D print 30-60, PCB gadget ~20, small furniture ~1 h, heavy 2-3 h, engine ~3 h, tire swap ~10, glass ~10 work (anneal stays), CNC 10-30, quarry strip ~20, truck load ~3; LA shop/try-on minutes; rides by distance; days ONLY for big builds (farm, buildings, mega stages). MEGA_TIME_SCALE stays 0.1. Keep API names.
3. Attended/unattended split: give each JOB_TIMES entry Kelo's minutes and machine minutes (CNC, prints, PCB mill, pick-and-place, reflow, annealer, oven, laundry, crops, drying, charging are unattended: only setup+unload are his). Add a helper without renaming existing ones; update docs table with both numbers; apply in owned files (farm dryer, printer.js, home life, LA).
4. My own applied values (LA fills, home meals/hobbies 60 min, paint 3 h, assembly 30 min, oil 30 min, mining 2 h...) are likely too long by the new rule: re-tune them from the table (call sites read JOB_TIMES, so most is a table change).
5. No new edits in js/vehicles.js, js/quarry.js, js/machines.js (keep std-job-timing's changes there); resolve after fix/std-vehicles3 and fix/workshop-work land.
6. Send the coordinator the revised per-owner call-site list (earlier list in my message of 15:2x; recompute with new values), then report steps 1-2 with gates.

Open: LA fills, farm sessions and fence not checked live; painting and LA sits not resumed after reload; costume, surf rental, dryer, plant loads, blasting, companions, shop-maker cooking unchanged.
Commands: npm run test:affected; npm test (npm ci first); npm run build:site && npm run smoke; old save: scratch script pattern in the live-check skill.
