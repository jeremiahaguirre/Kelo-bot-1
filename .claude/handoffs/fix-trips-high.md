# Trips on High #1 (2026-12-23), branch fix/trips-high (notes and scripts only, no game code)
All on High, checker e26e41bf10 (scripts/solid-check.cjs and solid-page.js of fix/solid-world9). Main = 50591cda (20039905 has the same game).
- LAST CHECK, trial ce952a98. The 54 with all 6 landmarks, seed 7: 43 of 54 without LA, 38 with LA, 0 page errors, 7.3 s and 7.0 s in things (all touches). Of the 106: the 50 LA parts and the 10 others in which a machine moves; 0 steps not done, he 0.2 s, others 32.6 s. The other 46 were played on 234874d3 only.
- LOST: v4d, mountain bike to (-10,6), landmarks built, with and without LA (seed 7; seeds 11 and 23 without LA). ce952a98: 59 s, stuck-gave-up at (9.3,7.3), held at (8.1,8.4). b47df670: 29 s, turn-gave-up at (5.9,-6.7). Main says true after 41 s, standing at (-1.6,-6.0), its goal moved to (-1.6,-5.9). Main gives up the leg before, to (30,-4); the trial ends it.
- Better on ce952a98 than on b47df670: v2b, the wrecker home without LA (102 s).
- The 106 on 234874d3: 0 page errors, none cut short, he 1.9 s, others 40.1 s, 8 steps not done. In the 42 parts with a touch or a step not done, main: he 275.4 s, others 958.7 s. Main ends "to farmhouse south" in four seasons and the trial stops 1.1 u short (BUG-447). farmwest10 "to the lane": main stops 262.5 u from it, so not lost. The three field jobs: he must learn the machine, both sides.
- la2 on ce952a98 ran out of its 700 game s before the office tower: the walk to the food stalls took 131 s instead of 97.
- New game's town, 888cd09a, seed 11: 43 and 40 of 54; what does not end does not end on main either (main played only on those parts).
- BUG-432: m4e (drive-through, bay 1, LA open) fails from the truck's home on both; main only from Yard Street, 177 cm in the rail bridge's ramp wall.
- Low-loader, five starts: without LA trial 5 of 5, main 3 of 5; with LA 0 on both (trial four starts played). Tow with LA fails on both, bowser with LA ends only on the trial.
- "home" false at once for dump truck, pickup, bike: canDriveThere refuses snow on the straight line home (js/trips.js), the checker's day is 22 December. From the code, NOT confirmed by a run. The bulldozer from (62,-60) is refused at once too, cause not known.
## Tools (.claude/handoffs/fix-trips-high)
- built.cjs + later.js: SEED=7 LEVEL=high [LA=1] node built.cjs <_site> out.json v4d,... the trips with every landmark built. cmpB.cjs, tab.cjs, tabB.cjs read results from a folder r/ beside them. thr.play, homes.play: for fix-solid-vehicles-probes/probe.cjs.
