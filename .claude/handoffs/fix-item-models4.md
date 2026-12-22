Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models4 (Item models #4; from fix/item-models3 73208c07, origin/main 10938e5c merged in). Code head 5f45a58.
## Done (live numbers from this container, headless, rendering off)
- BUG-103: js/pushtools.js. Wheelbarrow (Jackson M6T22), plate compactor (Wacker VP1550), walk-behind roller (BOMAG BW 65 H): real-size models from tools/blender/buildings/push_tools.py, within 5% of the published sizes tested in tests/push-tools.test.js; compactor handle height, length and wheels are est. He takes each by both grips, pushes it, lets go; the barrow tips to empty, the compactor rides on its transport wheels and works plate down. Never in his arms (setCarriedObject refuses), not on Storehouse shelves; they stand between the Storehouse and the Workshop (PUSH_HOME) and he wheels them home after a job. New ones wait on the Post Office promenade (PUSH_POST).
- Whole gravel road (buildRoad, scripts/item-probes/roadpush.cjs): done in 208 s, palms at most 7.9 cm off the grips, arms never crossed, 0 frames in his arms, 0 frames touching anything (tool's centre line). The Storehouse fetch was skipped in that probe.
- push.cjs: barrow 0 touches, palms at most 13.0 cm; roller at most 4.3 cm; compactor at most 4.5 cm (that run before the last changes).
- BUG-104, partly: trolley has both hands on its handle (loadingBayRun, still called by nothing).
- npm run test:affected: 231 files passed. NOT run: full npm test, build:web, smoke, old save.
## Next, in order
1. Trolley (js/loadingbays.js): palms 20.7 cm off for 3 of 1721 frames; one step of 26 cm in a frame (was 4 to 7 before t.heading = want; cause not checked, a slow frame or a jump). To the 'cyber' door it clips the lamppost at 6,-5 by 13 cm and the Post Office by 4 cm: give it a route, or take loadingBayRun out.
2. BUG-102, not started. js/basements.js asrsTransitModel stands long tools upright. Lying down, a 1.7 m rake is 1.7 long on a 1.56 belt (site units, belt z -0.52 to 0.96, he stands at 1.46) and has to come through the lift/rack end; tipping it down on the belt sweeps the scanner arch at z 0.28. keloHandoffUp sets obj.rotation upright: it must start from the lying pose. Proof: scripts/item-probes/longtrip.cjs.
3. The sweep of every held item, not started. Read in the code: the line striper and the emulsion sprayer cart are held in his arms too (js/roadworks.js rwWalkWith, 'striper' and 'distributor'); add them to PUSH_TOOLS with models. On jobs a rake or shovel is picked up from bare ground (holdJobTool): it pops in there.
4. Merge origin/main, full gates once, old save (one that has a wheelbarrow on a shelf), send the sha.
## Open findings (not fixed or not checked)
- A tool turned on the spot swings 2.3 u (barrow) to 3.5 u (roller) ahead of him and does not look for walls: let go of 1.3 u from the Workshop wall, the barrow's nose went 18 cm into it; the roller's went up to 18 cm into the pickup table and 15 cm into the Post Office on a route past them.
- The barrow's load grows in the tray over about a second when he takes it; no one shovels it in.
- Not run live: paving (paveRoad), a hill (raiseHill), big-build hauling with the barrow (megaHaul), a new tool wheeled home from the Post Office, snow.
- Pictures seen: only barrow and compactor being pushed, at night, drawn between frames (the arms in them are not the real pose). Take daylight ones. The item sheet still uses the old items/wheelbarrow.glb.
## Commands
- `export NODE_PATH=$(npm root -g)`; `npm run build:site`, copy _site away; `node scripts/item-probes/push.cjs <site> <port> barrow|compactor|roller|trolley [picture dir]`, `node scripts/item-probes/roadpush.cjs <site> <port> 1.5`. 2 to 5 minutes each; not while tests run.
- Models: `blender -b --python tools/blender/buildings/push_tools.py` (needs apt python3-numpy), then `node scripts/building-footprints.mjs`.
