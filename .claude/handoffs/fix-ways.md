Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/ways (Ways on foot #1, 2026-12-22), from trial/fortyfourth 9743b9a0 + origin/main bd23a372
Commit as jeremiahaguirre, no AI lines, no force-push, never main/tags/PR. Coordinator: "@parent".
## Done
- BUG-196, 201: his working place for a build could lie in the lake (30 of 60 sampled spots); in winter iceStepBlocked ended the walk. js/scene.js footLakeDepth, footWetLimit, segmentInLake: on foot no deeper than 0.75 u, in winter not onto untested ice; a walk that starts or ends in the water has no rule; no way round: as before. js/assembly.js buildStandAt (own place, else the other side, else round it), buildGroundSpot (new builds), js/projects.js buildSpot.
- Standing on the ice's very edge he goes along it, not across (36 starts, deepest 0.109 u; the ice stops him at 0.12).
- BUG-202: pathFiner looks again over a 0.375 u grid when the way is shut or over 1.5 times the straight line.
- scripts/ways-audit.cjs: 56 bad walks of 280 before, 1 of 460 after (the seat on the shoreline's stones, in shallow water), frozen and dry. Indoors 103 walks, none shut.
- BUG-118: one 300 ms frame moves a movement on by 7 to 13 % (20 to 34 % before), eight movements measured.
- BUG-117: plantTruckReaches asks the truck's own planner; concreteNoWay rests a spot for a day.
- Airplane pushed or turned by its tail: palms at most 1.7 cm off (55 before). Already fine, not touched: the woodworking plane (4.6 cm), the cruiser's saddle (6.9 cm).
## Open
- Deep snow still turns a walk back (js/seasons.js); fix/winter has the cure (snowWalkAwaited).
- A whole pour is not run live: it waits for the mixer's drive (Driving #26). The second mixer's place in the yard (PLANT_MIXER_WAIT on fix/smooth-moves) was left out for the same owner.
- Not looked at by the audit: the farm once he has a site, dug sites, LA.
## Commands
- npm run build:site && node scripts/ways-audit.cjs [out.json]   (DRY=1, BUILDS=120, TOP=12)
- cd .claude/handoffs/fix-ways-probes && cat vclock.js hitch.js > /tmp/p.js && node run.cjs /tmp/p.js   (or walk.js, hands.js; about 60 s, the game's clock stepped, nothing drawn)
