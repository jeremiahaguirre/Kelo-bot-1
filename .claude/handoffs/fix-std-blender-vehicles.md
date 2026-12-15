Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-blender-vehicles (PR #145, draft), 2026-12-15. Real sizes + cab interiors, round 3
Branch head: this note's commit (`git log -1`); main last merged in at 0aa88c9. Commit as jeremiahaguirre, no AI lines; no merge/tag/release.
Coordinator rules: real size from a named machine's published spec; any frame >5% off gets fixed and said so; report to session_014qc4kKzQXFKHik55Z8pNjP (<=6 lines).

## Done this round (each: vehicle-glb tests, test:affected, build:site, live GLB apply 0 page errors)
- 42f20a2 ultralight = Kitfox Series 7: 5.99 x 1.73 m, 9.75 m span (was 6.63 x 2.03). js/buildmodels.js ulX/ulY map the old stations (tail cone -0.64 m, floor -0.15, wing -0.255, nose/prop kept; prop parked level). Same 221 pieces/stage order; old save (288284a) with a half-built plane: same subs and shown pieces before/after (wings 31/62, controls 5/10, covering 7/14), 0 page errors. Head room 1.061 m over the cushion (needs 1.03); prop tip 0.14 m off the ground.
- 1b81919 bike = Trek FX 2 Disc M (Trek chart via bikeinsights): BB 312->281 mm, chainstay 500->450, stack 500->557, cranks 156->170, 700x35c 0.692 m. BIKE_GEO in js/gearmodels.js. Saddle/bars kept (seat tube 78.8 deg vs FX 74). ctl_handlebar, ctl_cranks, marks.
- 5134092 balloon basket = Cameron Aristocrat 77/84: 1.37 x 0.97 x 1.195 m (was 1.4 sq x 1.1); burner 3.0->2.6 m (est.); ctl_blast_valve (grip 2.0 m over the floor), ctl_vent_line, toe hole + rim rope handle.
- 2dd9490 grab handles: ran the Kelo machine's tests/kelo-cab.test.js (worktree of origin/fix/std-blender-kelo cc3cdd3, my GLBs copied in): only the dump truck failed (21.8 cm). Bar 1.45-2.5 m (was 2.3), mark_grab_L at 2.3 m (was 1.9): 0.0 cm on all 12 cabs, 13/13. No steps/pedals/seats moved. Static reach test added for every model with steps + handle.
- 708bdd8 paver = Cat AP555 (Peterson/Hawthorne/Foley Cat sheets): 5.9 x 3.2 m, 2.55 m screed, truck entry 0.567 (was 3.6 x 2.28). PAVER_DIM + rwPaverModel (js/roadworks.js), new tools/blender/vehicles/paver.py -> paver.glb, wired in js/vehicleglb.js, LICENSES. auger/screed are part nodes (pivots match live). Kelo climb test on it: 0.0 cm, pass.

## Next (in order)
1. Mixer truck: js/plantmodels.js:862 mixerTruckModel; pick a named truck (e.g. Mack Granite + McNeilus 10 yd drum), measure the drawn one, fix >5%, new tools/blender/vehicles/mixer.py (copy paver.py pattern: part nodes for the drum = the miniature's userData name), VGLB_MODELS + wrap line in js/vehicleglb.js, MODELS/CABS rows in tests/vehicle-glb.test.js, LICENSES row.
2. Dozer: js/roadworks.js:218 rwDozerModel and js/heavymodels.js:41 hvDozerModel (check which the game uses). Named spec (e.g. Cat D6).
3. Grader: js/roadworks.js:245 rwGraderModel / js/heavymodels.js:121 hvGraderModel (e.g. Cat 140).
4. Rowboat: drawn already a Lowe V1260 (tests/vehicle-glb.test.js 'the rowboat is a real 12 ft'); GLB with oar pivots + seat marks.
5. LA car/bus: find their builders in js/la*.js; named specs.
6. vkit.share_meshes(): dump truck, pickup, forklift.

## Open findings
- Ultralight is 0.72 m wide inside (single seat, as the BOM says); a real Kitfox cabin is 1.09-1.12 m (two seats). Not changed.
- Paver deck height, seats and track length are est. from pictures. Paver screed bob now uses screed.userData.baseY (rides 0.06 u higher than the old 0.22 u base).
- Not run: an old save with a parked bike/balloon/paver (positions only are saved); full npm test; build:web.
- Static grab test is a necessary check only; the true climb test lives on fix/std-blender-kelo (copy GLBs into a worktree there to run it).

## Commands
- `apt-get install -y python3-numpy libegl1`; `RENDER_DIR=<scratch> blender -b --python tools/blender/vehicles/<name>.py`; `node --test tests/vehicle-glb.test.js`; `npm run test:affected`; `npm run build:site`.
- Live apply: a Playwright script serving _site/ that runs `vglbApply((fn.vglbOriginal||fn)(), file, await vglbLoadFile(file))` and measures meshes with userData.vglb (miniature scale applies).
- Kelo climb: `git worktree add <s>/kelo origin/fix/std-blender-kelo`, symlink node_modules, copy assets/models/vehicles/*.glb in, `node --test tests/kelo-cab.test.js` (add a name to its CABS list locally for a new model), read "# CAB ... grab past reach".
