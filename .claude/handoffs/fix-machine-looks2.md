# fix/machine-looks2 (Machine looks #6, 2026-12-23), for #7
Read with .claude/handoffs/fix-machine-looks.md (#1 to #5: how it works, the files, the flaws list). Base trial/eightythird d23980d; origin/fix/machine-looks 19e81c4 is merged (b970935).

## Done
- A. BUG-323: 2d048f78 alone on the trial, taken by the coordinator. Pairs and the studio picture: fix-machine-looks2/bug323-*.jpg.
- BUG-314 (bug314-before-after.jpg): the NetNode's lamp falls off flatter (INTERIOR_LAMP.decay, js/interiors.js); roof and front of the Cafe, NetNode and Post Office keep their shadow while hidden (interiorShade: the sun stood on walls and panes, 288 x white on the Post Office's); their panes have a material of their own, day behind them, dark at night.
- BUG-324: the Workshop's hall lamp goes with him to his floor (wsBayLampFrame, js/workshopbuilding.js), the wing's dims to a fifth. pnp, pcb mill, laser, annealer at 10 and 22 h: 0 marks (before the wing's dimming was in).
- North 3's ducts dull zinc (material duct): 0 marks at jointer, mitre saw, table saw. The LA lift's lamp 28 -> 13, flatter: NOT looked at after the change. Tall machines upstairs: work lamp further back (wnMachineLamp), NOT looked at.
- Routers, whole jobs in the game (look-live.cjs whole <key>, now with the sheet by forklift): AltMill and IS 510 (shopsaber) at 14 h, SmartShop (laguna) at 22 h, High: all three run to the end, 0 page errors. AltMill: hands on its touch screen (js/cnc.js atPendant), its dust drop ends over the gantry (north-woodshop test measures it to the gantry's 1.88 m now, not the table's 1.5).

- 354 affected test files pass at b682673 (base 2d048f7). Smoke, old save and full npm test not run on this branch.

## Light: what is left, and why
- Real light: bulbs, molten glass, the sun on the fuel tanks, his own small glints.
- north 3 dust collector (6 x white, 0.05 %: the lamp close to it; perhaps cured by the lamp further back). North 1 VS-1 on Low, 3.6 x, 0.2 %. North 2 bead blaster (sun through a window), EBM door 4.6 x. Floor 1 bandsaw post, plasma lens. NetNode's front glass 3.3 x once. LA penthouse lift: its steel wall 5 x, 1.9 %, as he leaves (room lamp).
- light-check's outdoor marks on lamps by day are its own: it jumps the hour, the lamps follow a little later (js/materials.js:1157 is right).
- Not looked at: lift2's post at 10 h (hide the lamps one by one), hangars, yard plants (yard1, yard3 do not play in light-check: "S.gather is not a function"), factory line, other LA rooms than Bright Byte, penthouse, studio, cafe, office desk; jobs on Low.

## Next, in this order
1. Sheet 4 (draft: sheet-4-draft.jpg, left trial, right ours; close: sheet-4-close.jpg). NOT sent: the dust hose ends open in the air over the beam on the routers (routerlib.py shoe(), last tube, to s.cx-.02 at h): take it down behind the beam into the chain's carrier, build the five again (python3-numpy), look at the end from behind, take the pictures again (routers.cjs), then send it.
2. D: frame time of the whole branch against the trial, Low and High, north floors, Workshop, town, LA (perf-same.cjs, both orders). NOT measured since the merge. Nothing beside it.
3. The light left above, worst first; then the short list for Jeremiah, one line a machine.
4. Full gates are the coordinator's, on the join. Only 2d048f78 is READY; the branch is not.

## Tools (fix-machine-looks2/, run from the repo's root, NODE_PATH=$(npm root -g))
- hot.cjs <site> <port> <level>: the game stays open, POST js to it (LAB.lum, top, hit, cause, img); rooms.js is an example.
- one.cjs: what a shader change costs, in one page. spots.cjs: pairs by hand (needs a site with a glint switch, see its __setGlint). routers.cjs <site> <out>: the five routers.
- At most three browsers at once: at load 14 everything crawls. Stop idle ones by their process id.
- Coordinator 2026-12-23: the Haas labels stay (Jeremiah approved those mills with them); no maker's badge on other new machines.
