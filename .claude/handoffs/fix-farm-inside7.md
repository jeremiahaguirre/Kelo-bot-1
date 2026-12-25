Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Farm inside #7 (2026-12-24), branch fix/farm-inside7 (from fix/farm-inside6 924100b6; main c9c603e2 not merged in: js/shaderwarm.js conflicts)
Rules: the coordinator's order (points 1 to 6), CLAUDE.md. No AI lines in commits; no pull request. Do not touch js/farmhouse.js or its models (Farm houses #2). Read fix-farm-inside6.md and fix-cattle3.md too.
## Done
1. The yard level with live, within the noise. c185eb2e (before the barn) was already +4.6 % (High, front yard), so most of it came from under the barn: the drill's and sprayer's 37 shadow draws, and his step asking all 1,281 obstacles several times a frame (live has 1,037).
   - js/chunks.js chunkSettle, js/farm.js farmRenderImplements: a tool in its row is joined with the still things; hitched, every part draws itself in that same frame (seen in the running game), set down it joins again.
   - js/farmmodels.js: the drill's ten press wheels are one turning part. js/farminside.js: the barn's shadow shape is out of the picture; two looks every eighth frame.
   - js/scene.js obstaclesNear, obstacleSignatureSum (a quarter of the list a frame: a thing moved by hand is noticed within four frames), js/motion.js: 1.15 to 0.58 ms a frame, everywhere he walks.
2. In the barn: it is a room of js/roomsight.js now (farmInSight): with the lens inside, the outside is drawn only through its windows and open doors.
3. White specks: it WAS snow, still in #6's final build. js/matterstate.js matterFallStops put its own shader over #6's cut. The cut stands there now, to the roof's real line, for snow and rain.
## Measured (4 browsers each unless said; front yard / beside the barn, against live)
- High +1.1 / +2.0 % (final build of point 1); the build before: -0.1 / +2.0 and - / -2.6. Balanced +0.4 / -0.2 (one small change before the final). Low -0.8 / -0.2 and field with tractor and disc on High -1.2 (2 browsers): earlier builds. One browser differs from the next by up to 3 %.
- In the barn, High, 2 browsers each: live's empty box 12.65 ms, before point 2 14.03 (+12.8 %), now 13.06 (+5.8 %); worst frame 26 / 27 / 26 ms. In live he does not walk in there, here he does: by the profile about 1.2 ms (his step, soft parts, solid checks), so that is most of what is left. The single worst frames are spread over drawing and, as he turns, a new way (4 to 6 ms).
- Room sight on against off, 18 spots each site, doors shut, half open, open: 0 of 129,600 pixels unlike; draws 1316 to 432 at most seen in one view, 2126 to 272 in another.
- Yard before and after, 5 views, 11 h and 19 h, High and Low: 0 or 1 pixel, but the door close up on Low 13 and 130 of 518,400 (not looked at why). Taken before the last two small changes of point 1.
- Snow: 0 pixels of it inside from 4 spots at 11 h (before 37 to 114); one flake through a window. Rain not looked at in the game.
- test:affected --base 924100b6: 312 of 533 files picked, 312 passed. New: tests/farm-yard-frame.test.js. build:site ready. NOT run: build:web, smoke, old save, full npm test.
## Next, in order
1. Angus at the feed (order point 4): measured again on the lowered floor, NOT cured. fix-cattle3/herd.cjs barn, SECS=200. East: neck 10.5 cm in the headlock's bar (point 2.56, 1.00, 7.84), jaw 9.4 and head 9.4 in the curb's top (2.46 to 2.48, 0.47 to 0.50, 7.91), chest 6.4 in a stall bar. West: ear 11.4, jaw 7.9 (curb), head 8.0 in the waterer (8.22, 0.64, 2.16). Hooves planted: 6 readings of 1.7 cm east, none west. Outside a pair is up to 12 cm in each other (pen).
   Start: js/cattle.js cattlePose (feeding: neck lower or she stands further back), farm2BarnStand's feed place in js/farm2view.js; the curb and bars in tools/blender/farm/stalls.py.
2. Then the clip: herd.mp4, 15 s, 1280x720, true speed, and two stills into .claude/handoffs/fix-farm-inside7/; not begun. herd.cjs has SHOTS with W2, H2; ffmpeg is there. Watch it frame by frame first.
3. Order point 5: all-jobs '^farm' and winter beside live; solid-check farmwinter, farmspring, farmsummer, farmautumn; the two touches at the farmhouse's corner (4.7 and 4.3 cm). Nothing run. Watch the walking: js/scene.js and js/motion.js changed for all of the valley.
4. Order point 6: tractor with the wagon stuck behind the barn; the haul from the field on the west farm. Not begun.
5. Smoke, build:web, old save from live (fix-farm-inside6/old-save.cjs).
## Commands (N = .claude/handoffs/fix-farm-inside7; S=<scratch>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json, exported; live and other builds as git worktrees with their own _site; ln -s node_modules)
- SAVE=$S/farm.json node $N/perf-many.cjs <siteA,siteB> x high|balanced|fast barnyard,barnside,barnin,farmfield 100 4 : each against the first; alone on the machine, eight browsers at most (nine ran out of memory), about 5 minutes. OP=seed|spray|plough for farmfield; also in scripts/perf-same.cjs.
- PROF=1 TREE=animateDiorama MIN=.05 SAVE=$S/farm.json node $N/perf-tree.cjs <A> <B> high barnin 300 1 ; SEE='js' says something on each page instead.
- S=$S [SITEID=west] [HOUR=17] N=18 node $N/sight-same.cjs _site $S/out ; S=$S W=1280 node $N/specks.cjs _site $S/out
