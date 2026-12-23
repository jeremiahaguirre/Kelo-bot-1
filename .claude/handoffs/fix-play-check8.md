Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/play-check8 (Play check #8): the jobs on High; game code a838e48cd39be7bb64f8e8f2f0ec7aecac85e844, trial 10105f0e merged in, main compared 7c21c81b

Why High: on Low the landmarks, islet buoy, beehives, sandcastle, heirloom tree and about 900 trees are not built. Jeremiah plays on High. The earlier job rounds were on Low.

Done
- The list of what is solid at one level only: `scripts/solid-levels.cjs` (one build at one level; `--late 1` with everything built; `--compare low.json high.json`). Found with it: BUG-421 (LA park, Solid world #11).
- Firs: 0 of 1000 within 6 u of a road at 3 starts, so they are in no road's way.
- BUG-429, BUG-434: a new mower and blower wait behind the Post Office (js/chores.js); mowing on High with landmarks, an old save of main, and the retry after a shut way all played.
- BUG-448: js/vehiclesolid.js VS_GRAIN (6 mm into what is drawn is no touch, for every vehicle); nothing parked at the pier's foot (js/vehicles.js onPierFoot). Pickup 3 of 3 starts, bicycle once.
- BUG-426: no loss; comment corrected. Dump truck, tow truck, paver and rowboat from an old save fetched and home again.
- Old save of main, farm half graded: loads whole, grading goes on. Barn: "reaching the building" on trial and main.
- `all-jobs.cjs`: --level, --late, --built n, --save, --seed, --real. The page policy allows eval only before the first await.

Mega jobs, stage 2 with stage 1 standing, High: ferry pier finished (1562 s). Lighthouse, footbridge, observatory, boathouse: one run each on the trial, about 4200 s, then he stopped by himself for a drink with the red band and gallery at 93 %, the west tower 91 %, the round walls 100 % (1 min left), the deck 97 %. Going on after the drink was not played, so none of the four was seen to finish stage 2. Main got 1 to 2 % in 214 to 262 s: the busy watchdog cleared his work (lighthouse, observatory, boathouse), and at the footbridge he could not get to the site. So nothing is lost, but main gives no time to compare with.

Fail on both builds, so not lost: farm supplies haul (BUG-440), low-loader and bulldozer drives, do:solarBringHome on the trial (main not played by me).

Not checked
- solid-check on this code; VS_GRAIN touches every vehicle. Driving #38 was asked to read it, no answer seen. Full `npm test`.
- On High: orchard, quarry shift, LA jobs, do:goSwimming, do:goBoating (the page broke off), canoe and kayak from an old save, the boat trailer behind the pickup, farmland:clear and drain, mega stage 1 and 3 on.
- He drives about 0.6 u beside the planned line at x 42 (js/driving.js, offered to Driving #38).

Next: part 2, a day and a night by himself on an old save of main, on High (boats, beach and the rest above come in there):
`node scripts/play-check.cjs --site _site --save <old save> --level high --game 1800 --every 6 --out <dir>`, main beside it.

Tools, `.claude/handoffs/fix-play-check8/`: `track.cjs <site> high late '' '<job key or js>' 100 1000` (one job second by second), `ask.cjs <site> high late '' '<js>'` (one question to the page), `farmsave.cjs make|load` (the half-built farm save).
Job round on High with everything built: `node scripts/all-jobs.cjs --main <main _site> --site _site --level high --late 1 --group 1 --jobs 4 --out <dir> --only '<regex>'`
