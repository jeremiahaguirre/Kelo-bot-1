# Handoff: fix/std-workshop (2026-12-15, head after this commit)
Follow GEMINI.md section 3 (Blender rules) and 4.5. Rules: branch fix/std-workshop only, never merge to main, author
jeremiahaguirre <46036250+jeremiahaguirre@users.noreply.github.com>, no AI attribution lines, no tags/releases,
report only to coordinator session_014qc4kKzQXFKHik55Z8pNjP (<= 8-10 lines). Proof -> branch qa-results-workshop.

## Done this session (main 97f718dc merged at 5a7cdda6)
- 2239c857 zone A east row at real size (superseded by 5a0973ea's NORTH_ROWS).
- 3f897eff door 4: 6.72 u (4.2 m), centre x 4.49, east edge on the shop's east wall, two 5.6 u turning boxes
  (wsDoor4Boxes). The drive-through stays on x 5.85, clear 4.0 u (wsDoor4OnLane). Test: tests/door4.test.js.
- 5a0973ea Jeremiah's "Adding storeys": NORTH_BUILDING has 4 floors [0.12, 7.2, 13.6, 20.0], h 26.4.
  - NORTH_ROWS (js/workshopnorth.js) places the machines at their real size.
    - Floor 1 west: GM-2-5AX (key 'taurus', renamed), MJF station, MJF, binder, DMLS, EBM.
    - Floor 4 west: 5 routers. Floor 4 east: bead blaster, depowder, SLS, PolyJet, dust.
  - northBuildingPD has one P/D per machine (A1-6 on floor 1, R1-5 and E1-4 on floor 4) plus dock and lift.
  - Dock door 7.0 x 6.4 u. Lift kg 5000. Column line x -7.2.
  - forkliftNorthBuildingPlan refuses upper-floor P/Ds with a reason.
  - Test: tests/north-rows.test.js. test:affected 17/17 files pass.
- Proofs (qa-results-workshop):
  - 802d09b2: SLS full live job on the old layout (finished, 0 hits, 0 errors); forklift A4 live ok (0 hits).
  - 13a178dd: floor-4 screenshots (0 errors); LAYOUT-PLAN Appendix B (zone B options, GM plan, storeys).

## Next (coordinator order, all approved)
1. Stair in the NW (NORTH_BUILDING.stair, x -11.3, z -6.4, 3.7 x 7.2 u): switchback, 9 risers of 0.222 m per flight,
   1.1 m flights, landings, colliders from the bounds. Kelo walks it (northBuildingSite levels/nodes; wnChangeFloor
   could offer stairs or lift); walk test.
2. Forklift rides the freight lift to floor-4 P/Ds (5 t lift): plan legs on floor 1 -> cab -> floor 4 aisle -> P/D.
   One live proof to one router P/D (R1..R5). Live-check door 4 in the same run.
3. Blender: tools/blender/workshop/north_building.py (shell, decks, columns, named lift parts) -> GLB. Procedural
   shell stays as the fallback. Don't touch tools/blender/buildings/.
4. Old save with the workshop loads (GEMINI 3 procedure: save on main's build, load on the branch, HTTP cache off).
5. Live floor-4 machine job (e.g. SLS: lift up, print, collect, depowder/bead blast on floor 4).
6. Deck wheel-load check for the forklift (about 16 kN per front wheel with a 1 t load, an estimate); the 5 kN/m² deck rating is an assumption.
- Not owned here: North Yard parking/slots, PO crate pad (buildings machine), vehicle GLBs (cab machine).

## Open findings
- Avid PRO60120 / ShopSabre sizes and weights are estimates; router heights are estimates where not found.
- The earlier forklift A4 false did not reproduce; its cause is not traced.
- The forklift's service weight comes from two Toyota sheets that differ by about 130 kg.

## Commands
git fetch origin && git merge origin/main; npm ci; npm run test:affected
Live harnesses: qa/workshop-audit/north-jobs-2026-12-15/*.js on qa-results-workshop (require ../lib.js);
KELO_ROOT=<checkout> node <script> <outdir>. floor4shot.js takes screenshots of floors 1/4 and the outside.
