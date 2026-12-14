# No trees in front of the Workshop (`63e4a22`)

Jeremiah: "Remove all trees from in front of the workshop".

**The zone** (`js/scene.js` `WORKSHOP_TREE_CLEAR`): a tree is left out if its trunk is within 6.4 u of either area. That is the radius of a real-size crown, 8 m across.
- **Frontage:** the fronts of the hangar and the Workshop, the apron and the lane, out to the road: x 20.6–66, z −8 to 14.
- **Yard lot:** the vehicle yard's planned lot west of the hangar: x −6.2 to 17.4, z −31 to −3.

**How it keeps the other trees:** a tree that is left out still takes its random draws, its id and its spacing (a "ghost" in the clear-of check). So every other tree keeps main's id and place.

**Removed (main's positions):**

| Tree | x | z |
|---|---|---|
| tree-2 | −10.7 | −2.2 |
| tree-3 | 15.7 | −11 |
| tree-o3 | 43.3 | 1.5 |
| tree-o7 | 38.1 | 1.5 |
| tree-o10 | 37.6 | −2.5 |
| tree-o17 | 39.9 | −1.5 |
| tree-o19 | 36.1 | −4.3 |

tree-o10, tree-o17 and tree-o19 had already gone on this branch, under the bigger hangar's apron.

**Checks:**
- **Live, against main `1c3c627`** (`trees-main.json`, `trees-after.json`, `treedump.js`): the other 12 trees have the same ids and positions; none moved and none are new.
- **Old save** (`chopsave.js`): one that chopped tree-o7 (now left out) and tree-1 reloads with 0 page errors, and tree-1 stays chopped.
- **Tests:** `tests/workshop-trees.test.js`.
- **Gates:** 359/359; syntax, build:site and build:web OK; no duplicate names; the built site loads with 0 page errors.

**Screenshots:** `before-*.png` (main) and `after-*.png`, from the same camera. It is night in the game.
