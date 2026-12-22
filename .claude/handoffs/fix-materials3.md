Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/materials3 (Materials #3, 2026-12-22)
From fix/materials2 (on main now), main b042c680 merged in. Older notes: `fix-materials2.md`, `fix-materials.md`.

## Done
1. BUG-92, js/matterstate.js: `matterUnderRoof(x, y, z)` in the code and `keloDry()` in the shaders use the same list. Always there: `matterDryBoxes()` (his porch under a clear glass sheet on its slats, cafe awning, post office canopy, yard shelter) and `matterDryDiscs()` (two parasols). Farm: `matterFarmRoofs()` (9 buildings, both sites), one vec4 `matterFarm` says where the farm is and which roofs are on (stage done, or roof at 100%). Open sides get a soft edge of 0.4 units. Drops and flakes are not drawn under any roof (`matterFallStops`). A new building with a roof: add it to that list.
2. js/hangings.js: towel on a line under the porch, raincoat on a hook by the door, canvas tarp on the house's east wall. Real sizes, no colliders, 4 draws, hidden over 90 units away. `clothSway` has `along: 'z'`. Cloth that sways needs its own dressed material (`surfaceDress(new ...)`): a clone of a shared one misses a photo that is still loading.
3. Low against main by picture (6 places): 0.00 to 0.28 of 255 different. Medium and High looked at beside main. Do not run three browsers at once for this: the shadow is then sometimes late.
4. The knight's cape (js/skins.js) was flat and the badge on his back went through it: now folds, clear of his back, looked at standing and walking.
5. `surfaceModelMesh` (js/surfaces.js): flat parts of the building models get their relief as the file loads (not casting-skid, skid-bay). Flat plain meshes in town 102 -> 58. `node scripts/flat-audit.cjs _site` lists what is left.
BUG-97: cause found and reported; the snow owner fixes it in js/seasons.js (`matterUnderRoof` can be used there).

## Numbers
Wet surface, software drawing, one full-screen surface: 33 to 40 ms before (39.7 with the farm value set), 33 to 40 ms after (46 with all farm roofs on): within its noise. GPU time and Windows not measured. Draws in town: 399 to 410 before, 406 after (one run each way was at 208 to 410: noisy).

## Views
`node scripts/matter-views.cjs _site out under,farm,hang,cape,flats` (also `farm:stand`, `hang:tarp`).

## Open
- Snow painted on the ground under open farm roofs: applySeasonLook in js/seasons.js (snow owner).
- BUG-93 (glow beside a weld, plasma-cut steel, crane hooks) waits for fix/north-ceiling and fix/ws-welding on main.
- The hanging things keep still in no wind only down to a small stir (clothSway's least wind is 0.3).

## Gates (code of the main merge; only papers after it)
npm test 2257 (2249 pass, 0 fail, 8 skipped), syntax, no duplicate names, build:site, build:web, smoke 145 models / 0 errors / 0 4xx, old save from main b042c680 loads.
Frames in the first 20 s, High, headless, rain forced on after 8 s, two runs each: over 100 ms 7 and 7 (main 7 and 11), worst 1166 and 1304 ms (main 1088 and 1147). That one frame of over a second is on main too; its cause was not looked for.

BUG-105: `fineleather` (js/surfaces.js) is the same photo at 0.13 m a repeat, for the baseball glove, mitts and wallets; looked at on Low and High on a trial merge with fix/item-models3 73208c07. After the full gates only this changed.
