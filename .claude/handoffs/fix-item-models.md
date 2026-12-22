Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models: models made for other owners' files (BUG-68 i)
The models are in REAL_MODELS (js/realmodels.js); nothing in js/maintenance.js, js/lacoast.js or js/welding.js was changed.

How to use one: `await preloadRealModel(NAME)` when the job or the walk to the counter starts, then
- in his hands: `setCarriedObject(buildItemModel3D(NAME, { label: false }))` (it sizes itself; do NOT set scale 1.001 first)
- in the scene: `const m = lifeSize(buildItemModel3D(NAME, { label: false })); m.position.set(x, groundY, z); scene.add(m);`
  Every model stands on y = 0 (the old props were centred on their middle), 1.6 units a metre.

## js/maintenance.js maintProp (after fix/job-times has merged)
Hand figures: right palm to the nearest point of the model, standing still, default carry pose (measured live).
| kind | NAME | real size | pose |
|---|---|---|---|
| wrench | `A combination wrench` | 0.318 m | right fist on the shank, 2 cm |
| filterWrench | `An oil filter wrench` | 0.34 m, est. grip | right fist on the red grip, 5 cm; band end down, turn about y |
| filterOld, filterNew | `A heavy-duty oil filter` | 0.302 x 0.118 m | between his palms, 3 cm; gasket end down. Screwed up under the engine: rotation.x = Math.PI |
| jug | `A jug of engine oil` | 0.327 m | right palm, 2 cm; to pour, tip about z towards the cap (cap at +x) |
| dipstick | `An engine dipstick` | 0.6 m, est. | right hand, 7 cm; the yellow loop is up, the oiled end at y 0 |
| chock | `A wheel chock` | 0.254 x 0.203 x 0.152 m | between his palms, 3 cm. On the ground: y = ground (not + 0.11), ramp faces +x, towards the tyre |
| funnel | `An oil funnel` | 0.22 m, est. | in the scene; spout tip at y 0, so set y = filler height - 0.1 |
| drum | `A waste oil drum` | 0.876 x 0.584 m | in the scene, y = floor (not + 0.5) |
| caddy | `An oil drain pan` | 0.876 x 0.527 x 0.14 m | on casters: roll it on the floor. Held in the air it hangs 28 cm off his hand, so don't carry it |
- The pan's oil is its own part: `pan.getObjectByName('oil')` (after the preload). position.y is in metres: 0 = empty, 0.08 = full (57 L).
  Set `oil.visible = false` at the start, then `oil.position.y = 0.08 * k * Math.min(1, litres / 57)`; the old 0.02 + k * 0.28 would lift it out of the pan.
- `plug` (3 cm) and `stream` (moving oil) stay as they are.

## js/lacoast.js, Boardwalk Ice Cream (about line 1244)
- `'Mint chip ice cream cone'` for bi-mint, `'Strawberry ice cream cone'` for bi-cone: 0.166 m, right fist, 1 cm. Replace the `cone` group and its 1.3 scale.
- The menu says "mint chip cup" and "root beer float", but the game shows a cone for all three. Rename the mint to a cone, or ask for a cup and a float.

## js/welding.js (Welding #5)
- `'A pair of leather welding gloves'` (0.365 m) and `'TIG torch'` (0.202 m, WP-17; right hand 4 cm; cup and tungsten point down at +x).

Estimated sizes (no published figure found): filter-wrench grip, funnel height, dipstick length, scoop.
