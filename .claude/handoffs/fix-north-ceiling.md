Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/north-ceiling = fix/ws-glass-cnc + origin/fix/ws-electronics bd1b5c9 merged. No building code changed yet: this is the plan, with the arithmetic done.
Owner: glass+CNC. Decided by Jeremiah (CLAUDE.md "Floor plan", 2026-12-21): "Bay for VS-3 only": a tall one-storey bay at the back of the north
building for the VS-3; VS-1 on floor 1 beside the GM-2-5AX; HP station + MJF, InnoventX, EOS M290 and Arcam up to floor 2.
Also ours by that plan, later: AltMill -> north 3; SLS, PolyJet, depowder, bead blast 4 -> 2; furnace + wire EDM to north 2; sheet stock on 4.

Full scope (coordinator, 2026-12-21 22:30-23:01, after Jeremiah's yes to the floor plan). It replaces "later" above:
- North 1: GM-2-5AX, VS-1, way through to the VS-3 bay (its own way in for the machine and the forklift; the yard at z -100 left alone).
- North 2: ALL industrial printing. West: HP printer + station, InnoventX, EOS M290, Arcam. East: SLS, PolyJet, depowder, bead blast (from 4), sintering
  furnace and wire EDM (from Workshop 1), at real size. js/additive.js positions/stands/cells are ours here; the MJF build unit's new parking (ws-electronics)
  re-proved live on floor 2, with the jib, the powder path and the parts' way down.
- North 3: only the AltMill, at one end of a row; tell the coordinator the free area (the woodshop comes there, other owner).
- North 4: routers and dust collector stay; the east side becomes sheet stock.
- The VS-1's old Workshop floor (weld studio-local x 1.9..4.2, z -2.0..3.4) is welding #5's: put nothing there.
- FIRST a measured plan to the coordinator, at most 10 lines: real sizes with source, spots, walk and forklift room, lift fit (3.0 m high, 20 t). If one
  does not fit, stop and say which; never shrink it. If it holds, build in small commits without waiting.
- Check the 0.35 m over the VS-1 against beams, lamps, ducts and the jib: NOT done yet, only the deck's underside was used.
- Old saves: running jobs, stock and P/D names carry over; prove it with a running SLS and a running AltMill job. Terrain, roads and drive map round the cut.

Numbers (units, 1.6/m; north building local x, z; Haas W x D x H are brochure "max operating" snippets, NOT a Haas sheet: mark est.)
- VS-1 10.73 x 10.77 x 6.22, VS-3 16.30 x 10.85 x 6.79.
- FLOORS NEED NOT MOVE: floor 1 has 6.78 u = 4.24 m clear under the deck; over the VS-1 (3.886 m) that leaves 0.35 m (>= 0.3 asked).
  Only the VS-3 did not fit, and it goes in the bay. NORTH_BUILDING.floors, lift, stair and old saves' heights stay. Tell the coordinator.
- VS-1: x -11.39..-0.62 (front on the row line northRowFront('west')), z -1.71..9.02 (1.0 off the GM-2-5AX, 0.89 off the stair), 1.56 behind it.
  Two deck columns stand inside it: (-7.2, 0) and (-7.2, 8) (northBuildingColumns, workshopnorth.js:885). They must move, e.g. to z -2.2 and 9.5
  (an 11.7 u = 7.3 m span; the deck design is "assumed" already). Check every floor's rows, the GLB and the GM jib (its slew stops near (-7.2, 8)).
- A2-A6 (mjfstation 6.8, mjf 1.8, binder -1.77, dmls -5.57, ebm -10.05) can keep x, z on floor 2; the AltMill (floor 2, z -9.38) is on the ebm's spot:
  it goes to floor 3 at the same x, z. Heavy powder deliveries then go up by the lift: P/D keys change (northBuildingPD), migrate as northRowsMigrateSave.
- VS-3 bay: 18.9 wide x 15.6 deep inside, clear >= 7.27 u (4.54 m): 3.5 in front (P/D at the end of the main aisle, the truck stays in the aisle),
  10.85, 1.0 behind and at each side. x about -6..13.25, z -20..-35.6; world z -73.6..-89.2. Opening in the back wall on the main aisle (x 4.65).
  Land: WORKSHOP_LAND.north.minZ -74.4 -> about -90 (a cut into the range; the yard starts at -100, the pass is x >= 51).
Next
1. Report to the coordinator: floors stay; the two columns; new keys/positions. Site key for others: WORKSHOP_MACHINES.haasvs1 / haasvs3 with
   building: 'north', floor 1 (P/D by northBuildingPD(), machine: 'haasvs1'); ded.plan in js/additive.js:590 already stops at key 'haasvs1'.
2. VS-1 first (no new building work but the columns): NORTH_ROWS, haasVmcModel at real size (1.6 u/m every way, as routerModelReal), then its holds
   with routerHandsOn / routerLean / routerEasedReach. keloLeftArm is on the RIGHT of the way he faces. Not re-measured yet: CAM at its control,
   bar rack fetch (WS_WING.spots.barRack is in the Workshop wing: stock must come by forklift, over 25 kg).
3. A2-A6 to floor 2 + AltMill to 3 with the save migration; tests north-rows*, north-heavy-*, north-forklift-lift, north-router-delivery.
4. The bay: NORTH_BUILDING.bay, walls/roof/door sensor, walk grid (northBuildingSite), forklift floor (flOnFloor, northFloorOn), colliders, land,
   camera/roof cutaway, realism.js:1379, shopvisit.js:131, minimap; Blender: north_building_spec.cjs then north_building.py (blender is installed).
5. Remove both VS from WS_WING cleanly (welding #5 waits for the VS-1's old spot). An old save's half-done Haas job resumes at the new spot.
6. Live: forklift brings stock to both, a Haas job on floor 1 and in the bay to the end, old saves from main, full gates.
Probe: .claude/handoffs/fix-ws-glass-cnc-reach.cjs haasvs1
