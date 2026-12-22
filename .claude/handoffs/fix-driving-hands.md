Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Driving #24 (2026-12-22), branch fix/driving-hands
Commit as jeremiahaguirre, no AI lines, no force-push, never main/tags/PR. Coordinator: "@parent". Holds fix/tow 4bea3b54, fix/smooth-moves b71552d2, main 6244b490.
## Done (causes, all measured)
- BUG-127: (1) from or to a place past the route grid (x 88: plants, farm) the way was made by the footpath planner: no roads, no town. Now drvEdgeRoute (js/driving.js): East Road to the grid's edge, the rest by drvFindPath. (2) A corner was steered at only once reached: manCorner (js/manoeuvre.js) drives one curve begun before it, or plans the shunt from there; ground closely looked at (rigplan.js RIG_FINE: 0.2 u round walls; the walking grid's 0.73 left no way). (3) The way to a turning spot was one straight line (along a wall): now over the open cells.
- BUG-128: ground within half the machine's width of the town costs 30 (drvTownRim); trucks with over 7.5 u behind their turning point (mixer, wrecker) go home behind the Workshop, not through the yard's mouth (DRV_TAIL_MOUTHS): the tail would swing 3 u into the town.
- BUG-142 (js/kelo-cab.js, on main too): he reached for one point of the bar, with the hand on the far side, from any distance. KELO_GRAB_BARS, keloCabGrabWay. Up to 45 cm (dozer 70) -> at most 17 while he holds it (tests/kelo-cab.test.js, all cabs). The excavator's bar is behind him going down: not held there.
- BUG-143: lowloaderRest: it tipped 20 degrees in one frame at the foot and top of the ramps. Wheel-lift: he stands 6 cm nearer.
- BUG-144: articRouteJob / articLeadInJob in slices of 6 ms, same route (test).
## Commands
- Fast drives, no drawing (tuning only): cat fix-driving-hands-probes/fast.js.inc <your lines> > x.page, then ROOT=<_site> node .claude/handoffs/fix-driving-next2-live.cjs x.page. fast(v, {x,z,h}, {x,z,rotY}) -> { ok, gave, town, deep, n: notes }: about 0.2 s a drive.
- Whole pours live: ROOT=<_site> SECS=570 OUT=<dir> .claude/handoffs/fix-driving-hands-probes/par.sh .claude/handoffs/fix-driving-hands-probes/pour-from.page '[x,z,rotY,parked,seed]' ... (3 side by side)
- climb.page (names), excavator-hall.page, mixer-drive.page the same way.
