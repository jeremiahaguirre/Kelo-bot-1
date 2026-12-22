Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models3 (BUG-88, then the unchecked jobs, BUG-85 leftovers, baseball glove)
Branch from fix/item-models2 989d9bb (main 9d109b6 merged in). Only this note added. Main has fix/item-models2 up to f090bbe ONLY: the second set (60228fa..989d9bb: arms, axe/pick swing, net, bell, crate) is not on main and comes with this branch. Handed over by Item models #2 (context near 250k by estimate; the session tool shows no number).
## Done (on 989d9bb: npm test 2097 pass / 0 fail / 8 skipped, builds ok, smoke 0 errors; old save checked on f090bbe only)
- js/longtools.js: keloLongShape reads the handle off the model, keloLongPose places the tool (carry, KELO_LONG_WORK keys for dig/digRest/rake, 'swing' for axe and pickaxe, 'jack'), keloLongReach -> keloHandoffReach (js/kelo-handoff.js) -> js/kelo-ik.js, keloLongHold sets it on his palms (called first in keloHoldInHands, js/animations.js).
- Crossed forearms 0 of 360 frames in tests/long-tools.test.js for every tool and act; helper tests/arms-crossed.js; vehicles scripts/item-probes/ridearms.cjs.
- Pickaxe through his face: swing reworked in 41133f6, last live run 0 head samples working (1 leg sample); walking 0 head samples on 86a27eb's build, not re-run since.
- Fishing net, brass bell, plastic crate have GLBs (86a27eb): off the coordinator's list.
## Next
1. BUG-88 snow: walking he sinks (snowSink), the drawn ground doesn't. Carry branch of keloLongPose takes G.ground (max 0.5 u, eased 12/s) off the grip distance; rake (landscape, 0.61 m head) still dips 9-11 cm and touches a shin in 13-18 of 272 samples. Try more slide or a forward tilt for wide heads. `longhold.cjs _site 8971 out.jpg "A landscape rake" walk`.
2. BUG-88 belt: Storehouse pick-up at js/basements.js:1050-1064 (keloHandoffSides + the up-ease in js/kelo-handoff.js keloHandoffUpFrame); the lower end goes through the 0.5 m high belt for about 6 frames, and something 20-30 cm high near (8,-11) for about 5 more (not identified). Lift it clear before it swings down to the carry pose. `longtrip.cjs _site 8995 out.jpg "A sturdy shovel"` (1-4 min, waits until he is free).
3. BUG-88 doors: half width walking 0.29 m shovel, 0.45 rake, 0.50 skis; rod points 2 m ahead. Wanted: upright or along his way in a doorway. Needs a "near a door" signal: find what opens doors as he walks up (not looked for yet). Prove live through a real 0.9 m door with each; the Storehouse entrance is a wide roller door and proves nothing.
4. Not checked yet: one real dig (js/mining.js digAt) and one road job (js/groundwork.js, js/landscape.js:677) start to finish; riding with a long tool (keloLongHold returns false when riding, the old hold then has it between his palms at full length: stow it instead); setting down broom, hoe, pitchfork (keloHandoffDown: only tools with a tall model are laid flat, the broom's model already lies along x).
5. BUG-85 with fix/workshop-work FIRST: its js/kelo-ik.js (ab03bed) adds keloReachSides (swaps l/r for setKeloReach targets only, over 0.1 u) plus keloIkWeight and keloIkFollow. The arcade joystick (js/lacoast.js:975) should be fixed by it; the e-scooter (js/gearmodels.js:475-477, ride reach, not setKeloReach) probably not. keloLongReach moves keloIK.reachPosL/R itself before the ease: re-run tests/long-tools.test.js on a merge with that branch, the new follow step may count the move twice. Not tried.
   Never checked for crossed arms: low-loader (ridearms.cjs can't match its name), mower/blower/pole, trolley, wheelbarrow, welding (read only: js/welding.js:1333 looks right).
6. Baseball glove looks like a frying pan: imGloveModel, js/itemmodels.js:2360 (this branch). Check js/surfaces.js and Materials #1 first so it isn't made twice.
## Open findings
- Pickaxe point: 4 cm into the ground in the pose test, lowest seen live 5 cm above it (few frames a second, the strike may be missed).
- Sizes marked "est." in the Blender scripts have no published source.
- Snowmobile: forearms cross 2 of 30 frames as he takes hold; tandem roller at the limit (0.10 u).
## Commands
- `npm ci && npm run build:site`; `export NODE_PATH=$(npm root -g)`; Blender needs `apt-get install -y python3-numpy`
- `node --test tests/long-tools.test.js tests/farm-items.test.js`; probes in scripts/item-probes (usage on line 2 of each); run two or three at once on different ports, each about a minute
