Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models4 (Item models #4 and #5; main 1b758118 merged in)
## Done
- BUG-103, 110: five wheeled tools (js/pushtools.js, models from tools/blender/buildings/push_tools.py, needs apt python3-numpy). Striper after a Graco LineLazer 3400 (length, width, weight published; height from an older version's listing). The sprayer cart is est. apart from its 205 L drum. PUSH_HOME: beside the Storehouse. PUSH_POST: pavement east of the Post Office; the roller's old spot was in the lake and he could never fetch it.
- BUG-112: js/pushroute.js plans the way for him and the tool together (search in slices of 3 ms a step), followed exactly from js/motion.js keloLocomote; he walks backwards where he must. No way found: the old walk. choreStand tells it which way he has to face.
- BUG-111: js/jobtools.js. `await holdJobTool(re, pose, opts)` in every job. In his hand: kept. Lying where he put it: he goes there. Else out of the Storehouse and back. opts.here / opts.from: goods that are right there. After the job putAwayItems fetches one lying tool at a time. tests/job-tools.test.js fails on a call without await.
- Laying down and taking up (js/kelo-handoff.js, js/longtools.js keloLongLie / keloLongLies / keloLongTaken): both fists on the handle all the way, clips pickLow and putLow for anything low. No idle stretch while his hands are busy (js/animations.js).
- BUG-102: long tools stand on the belt the way he carries them (keloLongUpright).
## Live numbers (headless, rendering off, standing work shortened 15 times)
- Road, paving, hill, priming, striping: all finished, 0 frames touching anything (the tool's middle line), 0 crossed arms, no tool out of nowhere. Palms at most 16.8 cm off the grips; he takes a tool only once both palms are on the grips (up to three tries), 0 frames over 20 cm.
- Taking up a tool that lies there: palms at most 11 cm off its handle at the grab.
## Open
- Leaving the Storehouse a 1.7 m rake's head goes through the steel beam (4 frames) and the door's edge (1 frame): it is lifted over the belt while he turns.
- Not run live: farm, concrete, planting, mining jobs with the new tool fetching; big-build hauling with the barrow; snow; a tool taken while another machine blocks the way.
- Far farm jobs now start with a walk to the Storehouse and back when the tool is not with him.
- The barrow's load grows in the tray over a second; no one shovels it in.
## Next: branch fix/item-models5
BUG-104 (trolley: 26 cm step, lamppost and Post Office; js/pushroute.js can plan for it too) and the sweep of every held or used item.
## Commands
`export NODE_PATH=$(npm root -g)`; build:site, copy _site away; scripts/item-probes: push.cjs, pushwall.cjs, jobpush.cjs (road|pave|hill|prime|stripe), laydown.cjs, longtrip.cjs. Usage is on line 2 of each.
