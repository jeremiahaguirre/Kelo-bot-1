# Handoff: Farm houses #1 (2026-12-24), branch fix/farm-houses (from fix/farm-inside5 af7474a; main and fix/farm-inside6 not merged in)
Rules: CLAUDE.md, GEMINI.md sections 3 to 5, .claude/plans/farm-inside.md on main, the coordinator's order (points 1 to 3). The barn is with Farm inside #6. No AI lines in commits; no pull request.
## Done: point 1, the farmhouse's rooms
- tools/blender/farm/farmhouse.py (outside) and farmhouse_in.py (rooms): kitchen, mudroom behind the front door, hall, living room with the wood stove, bathroom, desk, bedroom, all downstairs. 904 KB and 1.9 MB.
- Upstairs is shut: the stairs are behind a closed door in the kitchen, curtains in the upper windows. Nobody goes up and nothing is up there. The coordinator should know this.
- js/farmhouse.js: the front door opens for him, the rooms are fetched within 70 m and drawn only for a camera inside or before the open door, panes dark until then, one real light in the room of the camera, the kitchen clock's hands from worldNow(). Panes glow at dusk while he is inside (written, not looked at).
- He walks round the models' own bounds (168 pieces); machines meet one closed box. farmPorchFloorAt also gives the floor inside, and turns with the house on the west site.
- Sheets: fix-farm-houses/farmhouse-rooms.jpg (kitchen, living room, bedroom, bathroom, day left, evening right) and farmhouse-more.jpg (mudroom, desk, outside by day and evening).
## Measured
- 5558 parts, 0 floating (by bounds, 15 mm). A 0.7 m wide walker reaches 15 places in all the rooms (test, on the plan).
- house-walk.cjs, his own walking: west 10 of 10 places and out again, 0 page errors. East: 8 places reached, then "desk" failed (stood at 1.4, -3.7 in the bedroom), and the run ended by its time limit before the way out. On both sites these runs were made before the faces nobody sees were taken out.
- perf-same, High, yard before the house, 120 frames, one copy: this build 2.1 % over the start; the start against itself 4.5 %. So no difference can be told; it is not proof of none. Draws 986 / 988, triangles 623k / 649k. An earlier build in the kitchen: 12.4 % over the camera in the old closed box, not repeated.
## Open
1. findPath sometimes gives one straight line through a wall (east: bed to desk; also range to tub, where he slid through all the same). Most likely the planner's fallback; not looked into. Do this first: every activity needs it.
2. Not checked: touches (solid-check), the 30 skins indoors (doors 0.95 m, front 1.1 m, rooms 2.55 m), Follow and Explore camera going in, the door swinging past him, building stages part by part, old save from today's main, all-jobs '^farm', Medium and Low, frames as the door opens (the light is made at the first visit: every material may be compiled again).
3. The window over the desk and the bedroom's look at the shed and the barn, not at fields: the yard lies there.
4. fix/farm-inside6 has its own farmInTint (farminside.js); farmHouseTint here is the same idea. After both are joined keep one. It also changes farmBuildingFromGlb's tags beside the line used here.
5. farmHouse.lens keeps the old materials when the house is built again.
6. GEMINI.md is not updated.
## Next
Point 2: washing up, cooking and eating, the stove, the night (none begun; the stove's fire is material own.fire, emissive 0 until then; farmChooseHome in js/farm.js still keeps his bed in town). Then point 3: coop first.
## Commands (N = .claude/handoffs/fix-farm-houses; S=<scratch with farm.json>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz; apt-get install python3-numpy)
- blender -b --python tools/blender/farm/farmhouse.py (5 s, both files)
- S=... SHOTS=kitchen,living W=1120 WAIT=2000 node $N/house-shots.cjs _site <out> farmhouse day (or evening; three or four shots a run, two runs side by side)
- S=... [SITEID=west] [LEGS=porch,range,...] node $N/house-walk.cjs _site
- Yard frames: perf-same.cjs of fix/farm-inside6 with farmBuildingRect('barn') made 'farmhouse', SAVE=farm.json, area barnyard, 120 frames, 1 copy: 55 s, alone
## Gates
npm run test:affected --base af7474a: 65 of 531 test files run, all passed (1239 results). After a last change of one comment in js/farm.js: farm-house-inside, farm-porch, farm-models, farm-barn-walk and solid, 48 of 48. smoke: 168 real models, 0 page errors, 0 local 4xx. build:site and build:web ready. The full npm test was not run.
