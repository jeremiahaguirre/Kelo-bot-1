# LA penthouse: the way up to the pad and the upper floor (worked out by LA penthouse #4, 2026-12-30; NOT built yet)

P-frame metres (x east, z south, y up; `.claude/plans/la-penthouse-sizes.md`). Read out of shell.py and salon.py; everything marked (plan) is my layout.

## What is there
- Upper floor +3.8, clear 3.4: x 10 to 29.8, z 0.3 to 21.6 (24.6 east of x 24.25). Well over the salon's stair: x 10 to 14.2, z 10.4 to 16.4.
- Spiral stair (11.8, 12.4), 22 risers, ends at -25 degrees near (12.9, 11.9); landing up to z 10.36 and x 14.25; glass rail at x 14.2 from z 11.05 south. Free passage east between the bookcase's end (z 9.3) and that rail: z 9.4 to 11.05, 1.65 m.
- Lift shaft x 18.52 to 20.44, z 11.5 to 13.2, open in every floor. The roof is open over x 18.5 to 23.4, z 8.4 to 13.7 (`ST`), all inside the drum (middle 21.3, 9.4, radius 4.6; its door to the south at z 14.1, x 20.8 to 21.8; its floor the roof's, +7.9; 2.95 m clear under the pad).
- Level 1's fire stair is game code (`ltrStairCore`, js/latowerrooms.js), one storey high; over it the upper floor is closed.
- Steel stair: foot (27.6, 17.75) at +7.9, going up to the west, head (21.7, 17.75), landing x 20.3 to 21.7, z 16.7 to 18.3 at +11.6; 22 risers of 0.168; rails at z 17.17 and 18.33.
- The helicopter (fix/la-helicopter, js/laheli.js) stands on the pad's middle, nose WEST, its door and steps to the SOUTH, where the stair comes up. Its way in, from the mast, metres: `LA_HELI.way`.

## The way up (plan)
1. Spiral stair: walking line radius 1.25, 21 treads, hand on the outer rail; landing; (13.4, 10.2); (15.5, 10.2).
2. Hall west of the core x 15 to 18.3; south of the core along z 14.6 to x 22.6.
3. Core stair, a dogleg from +3.8 to +7.9: 24 risers of 0.171, treads 0.27, flights 1.1 wide, in x 20.6 to 23.2, z 8.6 to 13.6 (landings 1.0). Door in its south wall at x 22.6 (z 13.7), 1.0 x 2.1. First flight north along the east side to the half landing at +5.85 (z 8.6 to 9.6), second one south along the west side up to the drum's floor at z 12.6. Open to the drum over its whole length, so headroom is over 2.1 m everywhere; guard round the hole in the drum's floor.
4. Out through the drum's door (it opens: `door_pad`), then timber path 1.2 m wide or more: (21.3, 14.8), (21.3, 15.6), east along z 15.6, (28.5, 15.6), (28.5, 17.75), up the steel stair to the west, (21.0, 17.75), north onto the pad at (21.0, 16.4). Under the disc 3.3 m clear.
5. `laPhRail(ph, points)` (js/lapenthouserooms.js) puts his hand on any rail given as points: used on the pool's steps, the same for every stair. Walking points on stairs: one per nosing, as `LA_PH_OUT.steps`.

## Rooms (plan; doors 1.0 m, ways 0.9 m free)
| room | x, z | what is in it (the drawing's lists) |
|---|---|---|
| Media room | 15.0 to 20.4, 0.3 to 6.4 | screen wall, two rows of deep seats, acoustic panels, dimmed wall lamps |
| Guest suite 1, its bath | 20.5 to 25.6, 0.3 to 6.4; 25.7 to 29.8 | bed, desk, wardrobe; shower, basin, toilet |
| Guest suite 2 | 24.1 to 29.8, 7.4 to 15.3 | bed, chairs at the east glass, wardrobe |
| Gallery and bridge | round the core, z 6.5 to 8.3, x 15 to 18.3, z 13.9 to 15.4 | paintings with their lamps, console, bench, runner |
| Master bedroom | 10.1 to 16.6, 16.5 to 21.6 (over the kitchen, as in the model) | walnut wall, bed, two hanging lamps, painting, bench, rug |
| Dressing rooms | 16.7 to 20.4, 15.5 to 21.6 | open wardrobes both sides, island, mirror |
| Master bath | 20.5 to 25.0, 15.5 to 21.6 | Calacatta, freestanding tub at the glass, double basin, shower, toilet, privacy glass |
| Private lounge | 25.1 to 29.7, 15.5 to 24.5 | sofa, reading chair, small bar, east and south glass |
| Level 1 behind the kitchen | where the old bedroom, bath and dining stand (game code) | family lounge, second bar, spa room, lift lobby, scullery. He sleeps in the old bed today: move it up with him (the save keeps only the time slept, `state.la.sit`, no place) |
| Drum | radius 4.6 | head of lift and stair, fire suppression (bottles, pump, manifold), switchboard, lockers, bench, lamps |
| Shaded deck | under the disc, z 14.3 to 17, x 17 to 29.5 | ribs, lamps on them, seats, plants |
| Sunken roof bay | inside the raised block x 9.95 to 15.7, z 4.35 to 14.05: take the lid at +9.0 away, floor at +7.9 | three air units, heat pump, ducts, pipes on supports, grating walk; nothing over +9.45 (the rooflight stays, lower) |
- Every new surface indoors takes `laPhWarm` (daylight from the glass, ceiling light after dark, the fires): js/lapenthouserooms.js `LA_PH_INDOORS`. Partitions do not dim that daylight: judge each inner room by eye.
- Put the upper floor in a file of its own (`upper.glb`) and hide it with the library when he is looked at from above; indoors only big things throw shadows (`LA_PH_ROOM_SHADOW`).

## What the helicopter needs from the way up (LA helicopter #1, session_014qc4kJce3tKkeaVezu6tKr, fix/la-helicopter 36586e9a7c; its two messages of 2026-12-30)
P-frame metres, the pad's middle (21.3, 9.4), deck +11.6.
- **`W.penthouse.padWay = () => [points]`**: LA-local x, z, y, from before the lift (`spots.out`) up all the stairs to the deck at (20.48, 14.8). They walk it up, and reversed down again, and show or hide the room only at its ends (`laShowRoomOf(ph, true)` at the start, false at the top). Doors and roof on the way open or hide by themselves in a tick, by where he is, as the sliding doors do. Without `padWay` he wishes for no flight. They put the flight into `laVisitPenthouse` themselves.
- **Hands on the rails** must therefore also come by where he is (a tick with `laPhRail`), not from the walk itself: they only walk the points (my conclusion, not their word).
- **Keep free:** x 19.5 to 21.6 from z 11.0 to the stair's landing (its steps fold out at z 11 to 11.7); nothing over 1.2 m high within 8.6 m of the middle; nothing tall in a strip 10 m wide west and east of the pad.
- They bring four tie-down winches themselves: (18.6, 12.2), (18.6, 6.6), (24.6, 12.4), (24.6, 6.4). No rings from us.
- **Room list (BUG-728):** leave a place for "Helicopter cabin" and tell them the list's format.
- They delete `laShadowHeight` from js/laheli.js when they join this branch.
