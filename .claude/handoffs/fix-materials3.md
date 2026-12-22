Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/materials3: for Materials #3 (written by Materials #2, 2026-12-22)
Made from fix/materials2 068bda9e (main 49529508 merged in), which is in the coordinator's trial: do not push to that one.
Read first: `.claude/handoffs/fix-materials2.md` (what each file does, commands, open points) and `fix-materials.md` (the table).
No game code has been written on this branch yet.

## Gates of 068bda9e
npm test 2191 (2183 pass, 0 fail, 8 skipped), syntax, no duplicate names, build:site, build:web, smoke 145 models / 0 errors / 0 4xx, old save from main 49529508 loads. Gloves and bed looked at again live after the merge.

## Next, in order
1. BUG-92, rain under roofs: `matterDryBoxes()` in js/matterstate.js is a list written into the shader once at load, so it holds only buildings that are always there.
   a) His porch: js/house.js:301 (porchW 4.2, porchD 1.6). Its roof is open slats (pergola): decide whether it should keep rain off at all. Also the cafe awning and parasols, the post office canopy.
   b) Farm buildings he puts up: they come and go, so they need values that can change: one more shared Float32Array uniform of boxes, as `matterWet`. Upload cost is per material, so keep it to a few boxes and measure. Places: js/farmland.js:60 `farmBuildingRect(key)`, stage in js/farm.js:436 `farmBuildingState(key)` (only when the roof is on).
   Test beside tests/matterstate.test.js; picture with `matter-views.cjs`.
2. A few real hanging things that sway where they make sense: a towel on a line, a coat on a hook, a tarp. `clothSway(material, { edge: 'y', at, len, give })`, cloth from `surfaceMaterial` cloned first (never change the shared one). Real sizes, no colliders in his way, draws measured (`perf-areas.cjs`, runs differ by about 30 in town: repeat).
3. Low, Medium and High compared by picture against main at the same eye: `matter-views.cjs <site> <out> places,wet fast|balanced|high`. Low must not be worse.
4. The knight's cape (js/skins.js, `clothSway`): never looked at. Wear the skin, look standing and walking.
5. Town and campus surfaces that are still flat: `surfaceOfFlat` in js/surfaces.js; left in town 296, campus 60, much of it glass, lamps, leaves.
Not yours: machines in the Workshop and north building (the coordinator says when), glass that shatters when he stumbles (stays as it is until Jeremiah says), the thigh through the forklift seat (Driving).

## Seen, not fixed
- Welding gloves (0.45 m or more across) lie between his two hands; the left one does not quite touch his left hand.
- At his own door the game said "Stuck in deep snow!" while he was walking out of the house (-8.65, -12.98). Seen once, in a check that had moved him to the sofa; cause not looked for.
- scripts/live-rest.cjs waits until he has settled; his own plans can still call him off the sofa.
