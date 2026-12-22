Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/winter (Winter #3), code of 8d180ba0: trial/fiftyfifth 519e64d7 and main 6c008bfe merged in.

Done
- BUG-210 (js/snowgear.js, state.snowGear says where each pair is): snowshoes and skis put on and taken off by hand. Live, 0 page errors, palms at most 16 cm off in the last runs: at his door on and off, another door, off at the Post Office, before a Workshop visit, a pickup's bed and out again, across his back on an e-scooter, a new pair carried home, a parcel in his arms (down, then up again), at the lake before his skates, brought home once the snow is gone, over a reload (feet, ground). Putting on takes about 10 s.
- The 92.6 cm root step was his running speed over a slow frame: gear.cjs now measures what goes beyond his pace.
- A vehicle with no bed for them: they stay standing by a wall there, or in the snow. He fetches a pair only from within 25 u.
- A free walk in deep snow goes on (getStuckInSnow, asked by Ways on foot #1; BUG-211 is theirs, on main).
- Roofs: roofs.cjs looks at the drawn roofs every metre: his house, Storehouse, museum, cafe, NetNode, Post Office, both Workshops with the bay and the halls are dry inside (only rows under eaves). The boathouse is solid, he never goes in. The farm was not built in that save: read only.
- BUG-229: standing on north floors 1, 2, 3 his soles are 0.0 cm off the drawn floor (soles.cjs).
- Winter day legs (day.cjs, a minute each): eat, shovel, Workshop, north building, sleep, free time: no stops, 0 page errors.
- Old saves from main, summer and winter: load, 0 page errors, progress kept.
- Frame ms in the snowy town against the trial build, two runs each: Low 23.8 / 27.0 -> 25.2 / 25.4, High 30.7 / 30.8 -> 27.8 / 26.0.

Open
- Not run live: the LA train with them on (js/latrip.js calls snowGearOffFirst), north floor 4 and the lift, the built farm in snow, a delivery and a long drive in winter, winter clothes (Skins).
- No prints in the snow under snowshoes or skis (his boot prints are left out).
- Standing still in deep snow he is on top of it (js/scene.js standing branches), walking he sinks 28 cm.

Commands (npm ci, npm run build:site first; two at a time at most)
- [DBG=1] node .claude/handoffs/fix-winter/gear.cjs $PWD/_site on|off|home|other|out|hands|bike|bed|new|summer|trip|skate snowshoes|skis [shots folder]
- node .claude/handoffs/fix-winter/roofs.cjs $PWD/_site   FLOORS=1,2|3|4 node .claude/handoffs/fix-winter/soles.cjs $PWD/_site
- GEAR=1 node .claude/handoffs/fix-winter/day.cjs $PWD/_site eat|work|north|snow|sleep|free 65000
- [SUMMER=1] [GEAR=feet|ground] node .claude/handoffs/fix-winter/oldsave.cjs <old _site> $PWD/_site
