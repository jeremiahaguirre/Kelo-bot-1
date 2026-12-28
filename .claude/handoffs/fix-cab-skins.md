# Cab skins #3 (BUG-573), branch fix/cab-skins. NOT READY, not live, no PR. Next: Cab skins #4
Run on the last code: cab tests + skin-hood + smooth-poses + guard-names 262/262, smoke 0 page errors, build:site and build:web run. NOT run: test:affected --base, frame time, solid-check v10, the count of all 30 skins, pictures, played jobs. No limit loosened.
## Done
1. fix/farm-join5 merged (clean).
2. LEGS measured by the project's own measure (scripts/solid-page.js cabTouch) in the fast probe: `LIMBS=1 node scripts/cab-skins.cjs <site> <out> <cab> <skins>` (13 s a cab). It cannot tell deeper than 5.0 cm at a shin, 4.7 arm, 4.3 forearm, 6.9 thigh (then the limb's middle line is through it): read the seconds too.
   Classic, cm in / out, before (this branch joined with the farm) -> now: dozer 6.9/4.1 -> 4.7/6.9 (thigh on the frame going out, about 0.1 s; with straight knees 5.0 but his head 20 cm in the door), grader 6.9/6.9 (1.9 s) -> 5.0/5.1, tractor 5.5/7.8 -> 4.7/4.7, big tractor 4.7/6.9 -> 5.0/4.7, forklift 5.0/5.5 -> 5.0/5.0, tandem roller 6.9/6.9 -> 6.9 (one frame)/5.0. Dump truck was 3.4/4.7: nothing changed there.
   Bow fitted anew for the six (cab-bow-fit.cjs: no bent knees where they met ladder or console, he keeps still where his hand is on the door: it cured 3 to 8 s of waiting).
3. Classic's head now: dozer 4.2/0, tractor 6.7/7.2 (STILL OVER 5), grader 0/0, big tractor 3.5/0.6, rest of the six 0. Combine 7.4/0, helicopter 17.9/19.5 (both untouched by me).
## Two findings for the coordinator
- HELICOPTER: its model has NO door opening. Cabin side is one closed skin (tools/blender/vehicles/helicopter.py skin/kind; door only drawn on it), so head, trunk (12.5) and legs go through a shut door whatever he does. Cure: cells -.34 < x < .552, -48.6 < a < 66 on the +z side (with window rubber, handle, hinges, vent, step lamp) as a part of its own, `empty('door', hinge)`, hinged at x .556 (see pickup.py door_leaf), an inner skin and edges; then KELO_DOORS.helicopter in js/cabdoors.js (worked from the ground, like the pickup; every door there is on the -z side: check signs in keloDoorPoint / keloDoorWay), then its bow. The script gives today's .glb byte for byte. The model's owner must know.
- TIME: "at most 1 s slower than live" cannot hold: update 4's real doors cost 2 to 6.7 s in, 2 to 4.6 s out (farm-join5 without this branch has the same times, within 0.4 s at every cab but the forklift and tandem roller, +0.5 s for their new step inside). E.g. grader live 4.1/3.1, farm-join5 10.8/7.4, now 11/7.7. Fair measure: against farm-join5.
## NEXT
1. Tractor head: Classic 6.7/7.2; Lightning Bot out 24.9 head and 12.5 trunk (its `big` out keys: try cutting them at u 0.30 as done for the others). Dozer Lightning Bot 12.9/11.8. The offline fit does not see the door where it is live on the way out: compare with VARS on the page.
2. Combine Classic 7.4 in. Helicopter as above if the coordinator says so.
3. Then steps 4 to 7 of the brief. Live baseline of all 30 for dozer, grader, combine, dump truck took 2 min for the four: all.sh.
## Tools (.claude/handoffs/fix-cab-skins/; the paths in them name my scratchpad: replace)
- Sites: live = git worktree at 5045ba95, j5 = origin/fix/farm-join5, both `npm run build:site`.
- limb.sh site tag skins "cabs"; cmp.cjs tag,tag skin [cabs] (W=3: what in what): side by side. stalls.cjs: where on the way he waits (TRACE=1 runs).
- VARS=<json tag -> code> tries many numbers on one page; vars.sh cab file: 4 pages, best first; evolve.cjs cab 5 spec.json: searches his steps inside by itself (6 min a cab), specs.cjs makes the specs, putin.cjs writes the best into js/kelo-cab.js.
- Bow: cap by `SET='for (const k in KELO_BOW) delete KELO_BOW[k]' node scripts/cab-bow.cjs _site <dir> <cab> classic` (no empty build needed), hulls.cjs dir, fit.sh tag cabs, put.py tag cabs.
- slice.cjs file z|y|x a0 a1 h0 h1 v0 v1: a model cut open as letters; marks.cjs file: its marks.
