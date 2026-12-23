Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/solid-la (Solid LA and farm #2). In it: trial/sixtyfifth 4770c749 (so sixty-fourth, solid-world). Main measured at 54cfb98c.

Done
- Checker: fix/solid-world2 5680fa1 (its three files) + our parts (solid-parts-out.cjs, solid-page-out.js: two lines in solid-check.cjs, both in the version hash). Asked of Solid world #2: take our lines into theirs.
- LA doors (js/lashops.js laDoorsTick): open for him when his way leads through, shut behind him. The office tower's and the surf shop's never opened (main walks through the glass). Both reached now.
- LA lifts (js/ladowntown.js): a real shaft cut through tower body, slabs, crown (laShaftCut); car and he move in one frame (tripRide). Sky Lounge 35.5 s -> 0.03 s; no exception in the checker.
- LA people pass somebody standing only where the other side is free (laWalkSideFree; bus shelter): not measured yet.
- Farm: the wire of pasture, pen and run in his plans (farm2FenceSolidFrame, on foot only), hen run gate folds back, narrow squares when nothing else leads out, the spot under a truck's tail, he stands beside the gates while the herd passes (FARM2_HERD_SIDE), latch spot 1.8 m in.
- Tests: farm-fence-ways, farm-animals, la-towers, tower-rooms, solid-out.

Open
- "Herd out" ends after about 312 s with "moving the whole herd", on main as well.
- The game's own view in the LA lift looks at the shut doors from outside the car (lift-shots.cjs, 0-game-view); main not looked at.

Commands
- One spot, a few lines of play: node .claude/handoffs/fix-solid-la/dbg.cjs <_site> <play.js> [la|east|west]
- Main and branch, every part, 4 at once: both.sh <tag> <list> <site> 4 (paths at its top); then cmp.cjs <main> <branch>
