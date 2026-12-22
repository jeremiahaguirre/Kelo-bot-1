Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models2 (BUG-79 real length in his hands, then the last stand-ins)
Branch from fix/item-models a2e44670 (in the coordinator's trial: don't touch that branch). Only this note and scripts/item-probes/ added; no game code changed yet. Handed over because this machine was at 533k context.
## Measured baseline (hold.cjs, standing, default carry pose; palm to nearest vertex)
| item | real | held | L / R cm |
|---|---|---|---|
| shovel | 1.30 m | 0.87 | 22 / 16 |
| landscape rake | 1.45 (from its scale 0.96) | 0.87 | 19 / 30 |
| broom | 1.5 (from its scale) | 0.88 | 24 / 20 |
| snow shovel | 1.6 (from its scale) | 0.87 | 24 / 10 |
| fishing rod | 2.10 | 0.87 | 7 / 8 |
| skis | 1.97 | 0.87 | 7 / 6 |
| pickaxe | 0.92 | 0.88 | 13 / 19 |
| axe | 0.76 | 0.76 | 16 / 15 |
So length is half of it: standing, upright tools hover between his palms and no hand is on the handle. Digging, walking, doors: NOT measured.
## Where it comes from
- js/items3d.js:874 `lifeSize(carriedObject, 1.4)`: the cap (1.4 units = 0.875 m). Other 1.4 caps: basements.js:854, disposal.js:164, postoffice.js:211, takeout.js (not our files; ask).
- js/animations.js:575 keloHoldInHands: 'dig' hangs the tool from the right hand at keloCarrySize(obj).y * grip (0.8, or KELO_ACTS grip); 'walk'/'idle' centre it between his palms (the hover).
- js/kelo-clips.js:627 KELO_ACTS dig/pick/chop/rake (grip, sep); :1079 keloToolSep; :1086 keloToolReach (left hand down the handle, d capped at 0.42).
- 0.8 of a real 1.3 m shovel puts 1.66 units below his hand: more than his hand height is likely, so the blade would go through the ground. Compute the grip from hand height, don't only lift the cap.
## Who else edits the pose files (checked 2026-12-21 23:33 UTC, merge-base diffs, branches active since 12-20)
- js/kelo-ik.js: workshop-work, ws-glass-cnc, ws-welding, ws-explore, ws-electronics (same +17/-8, keloApplyReach), new-chores (+4/-3), world-integrity. Leave it alone.
- js/kelo-clips.js: world-integrity only (keloClipSquat, about line 48). js/animations.js, js/items3d.js, js/kelo-handoff.js: nobody.
- fix/new-chores brings its own mower, blower and pole.
## Next
1. Say per tool where the hands go (shovel: D-grip or top + mid shaft; rake/broom: top + mid; rod: butt grip; skis: upright on the shoulder or under the arm) and how it is carried through a door (openings 0.9 m, so nothing long stays crosswise).
2. Lift the cap only for those tools; add the carry pose in keloHoldInHands; keep 1.4 for bulky things (railing, sheets, lumber).
3. Extend hold.cjs to the dig/rake/walk clips: both palms <= 20 cm, blade to drawn ground (terrainMeshHeightAt) about 0, no vertex inside his body, a walk through the Storehouse door. Test in tests/kelo-hold-grip.test.js style, failing first.
4. Stand-ins, in this order: hens (a flock model exists in assets/models/animals or farm: look first), farm implements, bulk bedding, net wrap, then steel columns/girders. Names that still fall back: run ITEM_MODEL_RULES + realModelEntry over the catalogue (origin/qa-results-items:items/shelf.json).
5. Affected tests while working; full gates once at the end; GEMINI.md status line.
## Commands
- `npm ci && npm run build:site`; Blender: `apt-get install -y python3-numpy`, then `KELO_SHOTS=<dir> blender -b --python tools/blender/items/models/<name>.py`
- `export NODE_PATH=$(npm root -g)`; `node scripts/item-probes/hold.cjs _site 8981 out.jpg "A sturdy shovel|A fishing rod"`; `node scripts/item-probes/sheet.cjs _site 8982 out.jpg names.txt 8`
- For a live routine: `decideNextAction = async () => {}`, `keloExploreToDiscover = () => false`, wait for keloIsFree(), `__warp(10)`.
