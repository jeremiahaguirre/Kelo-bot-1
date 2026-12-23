Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/solid-la (Solid LA and farm #2). In it: trial/sixtyfifth 4770c749 (so sixty-fourth, solid-world). Main measured at 54cfb98c.

Done
- Checker: fix/solid-world2 5680fa1 (its three files) + our parts (solid-parts-out.cjs, solid-page-out.js: two lines in solid-check.cjs, both in the version hash). Asked of Solid world #2: take our lines into theirs.
- LA doors (js/lashops.js laDoorsTick): open for him when his way leads through, shut behind him. The office tower's and the surf shop's never opened (main walks through the glass). Both reached now.
- LA lifts (js/ladowntown.js): a real shaft cut through tower body, slabs, crown (laShaftCut); car and he move in one frame (tripRide). Sky Lounge 35.5 s -> 0.03 s; no exception in the checker.
- LA people pass somebody standing only where the other side is free (laWalkSideFree; bus shelter): not measured yet.
- Farm: the wire of pasture, pen and run in his plans (farm2FenceSolidFrame, on foot only), hen run gate folds back, narrow squares when nothing else leads out, the spot under a truck's tail, he stands beside the gates while the herd passes (FARM2_HERD_SIDE), latch spot 1.8 m in.
- Tests: farm-fence-ways, farm-animals, la-towers, tower-rooms, solid-out.

- LA measured, one checker version, 50 parts, main / branch (build before the people's passing side and the latch spot): steps done 99 / 99 of 101, he 172.6 / 5.2 s in things, people standing 3253 / 0 s, 0 page errors.

Next, in order (coordinator: 1, then merge trial/sixtyseventh, full gates and builds, old saves home and LA, READY; "herd out" is BUG-257, ours after READY; frame time with the steadier measure of Solid world #3, session_014qc4kKXDQHfSQ91a5EBEoY, not perf-two-builds)
1. Farm, yard, quarry, winter: the same comparison (FA) and winterday were running at this commit, results only in that machine's scratchpad: run again if not written here.
   Winter day (winterday, branch only): done unbroken, 720 game s, 33 things done, never stood waiting, he 2.6 s in things (snowman 12.5 cm, NetNode door 9 cm), scooter 0.8 s (38 cm at the Workshop, 32.2,3.9), 0 page errors.
2. LA left over, 5.2 s: getting out of the Ferris wheel (his way out and the end of the pier pass its booth and bars at pier 11633,-22), the carousel's edge 5 cm, people under the pier arch at 11701,-21 (10 cm).
3. Affected tests: all passed but the clock test, cured after. Then full gates on a clean checkout, both builds, old saves (scripts/live-old-save.cjs, also IN_LA=1), frame time in turns with main on Low and High (scripts/perf-two-builds.cjs): none run.

Open
- "Herd out" ends after about 312 s with "moving the whole herd", on main as well.
- The game's own view in the LA lift looks at the shut doors from outside the car (lift-shots.cjs, 0-game-view); main not looked at.

Commands
- One spot, a few lines of play: node .claude/handoffs/fix-solid-la/dbg.cjs <_site> <play.js> [la|east|west]
- Main and branch, every part, 4 at once: both.sh <tag> <list> <site> 4 (paths at its top); then cmp.cjs <main> <branch>
