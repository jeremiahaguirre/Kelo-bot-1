Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/ways (Ways on foot #1, 2026-12-22), code at 5030c691; from trial/fortyfourth 9743b9a0 + origin/main bd23a372
Gates on 5030c691: npm test 3070 of 3070, site build, smoke 154 / 0, old save from main 7240cc00 ok. Web build on af23852f.
Commit as jeremiahaguirre, no AI lines, no force-push, never main/tags/PR. Coordinator: "@parent".
## Done
- BUG-196, 201: his working place for a build could lie in the lake (30 of 60 sampled spots); in winter iceStepBlocked ended the walk. js/scene.js footLakeDepth, footWetLimit, segmentInLake: on foot no deeper than 0.75 u, in winter not onto untested ice; a walk that starts or ends in the water has no rule; no way round: as before. js/assembly.js buildStandAt (own place, else the other side, else round it), buildGroundSpot (new builds), js/projects.js buildSpot.
- Standing on the ice's very edge he goes along it, not across (36 starts, deepest 0.109 u; the ice stops him at 0.12).
- BUG-202: pathFiner looks again over a 0.375 u grid when the way is shut or over 1.5 times the straight line.
- scripts/ways-audit.cjs: 56 bad walks of 280 before, 1 of 460 after (the seat on the shoreline's stones, in shallow water), frozen and dry. Indoors 103 walks, none shut.
- BUG-118: one 300 ms frame moves a movement on by 7 to 13 % (20 to 34 % before), eight movements measured.
- BUG-117: plantTruckReaches asks the truck's own planner; concreteNoWay rests a spot for a day.
- Airplane pushed or turned by its tail: palms at most 1.7 cm off (55 before). Already fine, not touched: the woodworking plane (4.6 cm), the cruiser's saddle (6.9 cm).
- BUG-211: on foot in snow a cell costs what it takes him (snowWalkFactor); js/scene.js pathSnowLook keeps what lies on each cell, a slice a frame. With fix/winter 72c1ff55 merged locally, 44 walks: workshop to the high woods 180 to 107 (time in units of bare walking), NetNode to the west meadow 100 to 76; one is 1.4 of 90 slower. Slowest plan 12 ms there, 31 ms without fix/winter. Without fix/winter roads count as deep snow, so the gain comes with it.
- BUG-219: pace, not a jump: he runs 8.4 u/s and one frame could hold 167 ms of it (87 cm). On foot at most KELO_FOOT_MAX_STEPS (5) steps a frame: 44 cm. Seen once and not explained: 117 cm on a 16.7 ms frame in a probe (not in 6 later runs with the setter watched).
- To a place on the ice (the ice test) he goes along the shore, and out only within 2.5 u of it.
## Next, in order
1. Start from trial/fiftyfourth (coordinator: it holds 5030c691 and fix/winter 72c1ff55; not run by me). Run the snow routes there (snow-routes.js).
2. BUG-211's rest: a free walk is still turned back by deep snow (js/seasons.js getStuckInSnow). That file and js/snowwork.js, js/snowgear.js are Winter #3's (session_014qc4kKAwW395FU4CBuHAhk); asked it to drop the turn-back and keep his target. Check afterwards that a free walk never stands stuck (walk-logged.js names who redirects him).
3. scripts/ways-audit.cjs does not look at: the farm (needs a chosen site: farmSite()), dug sites (none in a new game), LA. In LA read and report only; cure only in the planner (LA files: Performance #6, LA shop fronts #2).
4. The way through the north wing by itself: not checked.
## Open findings
- Seen once, cause unknown: he moved 117 cm on a 16.7 ms frame in uneven-frames.js, before the limit on steps. Not in 6 later runs with every write to state.botPos logged. Another activity of his (a drive, a climb) may have run over the probe: not shown.
- A whole concrete pour is not run live: it waits for the mixer's drive (Driving #26). The second mixer's place (PLANT_MIXER_WAIT on fix/smooth-moves) was left out for the same owner.
- Drawn, he moved up to 51 cm in one frame in one uneven-frame test (stored 44).
- Two of 44 snow walks come out 1.5 to 2.5 % slower.
## Commands
- npm run build:site && node scripts/ways-audit.cjs [out.json]   (DRY=1, BUILDS=120, TOP=12)
- cd .claude/handoffs/fix-ways-probes && cat vclock.js hitch.js > /tmp/p.js && node run.cjs /tmp/p.js   (or walk.js, walk-logged.js, hands.js, uneven-frames.js; snow-routes.js runs alone, without vclock.js; about 60 s, the game's clock stepped, nothing drawn)
