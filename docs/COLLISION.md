# Nothing goes through anything: which methods we use

Jeremiah's list (2026-12-22) checked against the game's code and online sources. What was measured says it was measured; the rest is read. The outcome: the game already has several of these methods. What failed is that not every solid thing and not every movement was covered. So coverage first, methods second.

## Three rules
1. **One list of solid things, one question.** One registry, filled from the drawn models, and one grid query used by Kelo, vehicles, planners and tests. Solid world owns it; vehicles register in it as moving solids. No second list anywhere.
2. **One gate for every movement.** 23 files write `state.botPos` themselves. At the end of a frame the new pose is compared with the last accepted one, first only logging who breaks it, then enforcing. A scripted move that is stopped is told so, and plans anew. Exceptions (sitting, climbing in, the lift) are named, each with its reason. A test fails on a new file that writes a place directly.
3. **The same measure on both sides.** `scripts/solid-check.cjs`, same version and same parts on main and on the branch. The parts grow, so totals of different versions are never compared.

## Verdict
| Method | Today | Decision |
| --- | --- | --- |
| Capsule for Kelo | a circle on the ground, no height | Use: one upright capsule, the same for every skin |
| Boxes for vehicles | boxes in some planners, too narrow for some (mixer 4.0 for 5.22 drawn, measured by Driving #27) | Use: real drawn size, more than one box for trailers and loads |
| Swept check | Kelo: pieces of 0.12 units. Vehicles: three front points, buildings only | Use: the whole body along the step, turning too |
| Depenetration | `pushOutOfObstacles`, outdoors | Use for place only, limited per frame so nothing jumps. No impulses |
| Layers and matrix | none, spread over many `if`s | Use: one small table, who blocks whom |
| Spatial grid | none for these checks: all 505 things asked each time, 0.17 ms a piece of a step (measured, software machine) | Use: about 2 things near each point instead of 505, so many more solids are affordable |
| Holes in the navigation map | path grid exists | Extend: parked vehicles and heavy goods block it, routes at the real width. No Recast |
| Look-ahead ("whiskers") | LA cars follow, brake and yield (js/latraffic.js) | Extend to home: the swept body ahead as far as he needs to brake |
| Lanes and reservations | LA crossings | Extend: only narrow places at home (truck lane, gates, garage doors), given back when left, never two waiting for each other |
| Kinematic push | none | Only as a last resort for overlaps in old saves: apart slowly. A vehicle stops for Kelo |
| RVO / ORCA | none | No: assumes free changes of direction, cars cannot; gets stuck at walls |
| Boids | none | No: pushes him off his work spot (hands within 20 cm) |
| Ragdoll | none | No: nothing may hit him |
| Physics engine (Rapier) | none | No: 1.17 MB gzipped, and code that writes a place directly would still pass it by |
| three-mesh-bvh (64 KB gzipped, MIT) | none | Allowed in the checker and to work out footprints from models; not triangles every frame |

## Kelo's room, the same for all 30 skins
Folded (R.tight 1: in a vehicle, seated, indoors, beside something solid) no solid part of any skin reaches further than this from his middle. Metres; held by `tests/skin-attach.test.js` (ROOM), printed by `node scripts/skin-size.cjs`. Halos, shards, moons, rings and the aurora are left out: they may pass through things.

| | at most |
| --- | --- |
| to each side | 0.38 |
| behind | 0.36 |
| in front | 0.43 |
| high | 1.85 |

The one body for his steps stays the capsule above (0.19 m to each side, up to his shoulders at 1.01 m): his arms and what he wears may reach over a counter or a rail. A doorway or a cab he folds for needs 0.76 m. In the open, wings and tails reach further; they fold before he is within an arm's length of something solid (`skinBeside`, js/skins.js: needs `solidRoom` and `solidAround` of js/solid.js; until that file is there they fold only seated and indoors).

## A hole to close
`obstacleHoldsTarget` (js/scene.js) loosens the round thing he is walking to, to 0.75 of its radius. A complete list does not cure that. He gets a standing spot outside the thing instead.

## Moves a script plays (js/scriptmoves.js)
Every scripted move asks before it starts (smFree, smLane) and at each step (smClock, smPlay, smGate); what gives way is waited for, what does not ends the move with no work booked. smMakeWay: he drives what he left in the way aside. smAhead: a thing shoved stays before what shoves it.

## Sources (read as search extracts)
Rapier character controller: https://rapier.rs/docs/user_guides/javascript/character_controller | three-mesh-bvh API: https://raw.githubusercontent.com/gkjohnson/three-mesh-bvh/HEAD/API.md | Recast navigation: https://www.npmjs.com/package/recast-navigation | vehicle body as circles in Hybrid A*: https://www.mathworks.com/help/nav/ug/enable-vehicle-collision-checking-for-path-planning-using-hybrid-a-star.html | moving boxes, time of contact: https://www.cse.iitk.ac.in/users/amit/courses/RMP/presentations/dslamba/presentation/dynacoll.pdf | windowed reservations: https://cw.fel.cvut.cz/b211/_media/courses/b3m33mkr/whcastar-en.pdf | ORCA and cars: https://arxiv.org/pdf/1805.11833 | ORCA and walls: https://arxiv.org/pdf/2407.16771 | navmeshes that break after props move (The Division): https://www.gamedeveloper.com/design/the-secret-ai-testers-inside-tom-clancy-s-the-division
