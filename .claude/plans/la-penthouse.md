# The LA penthouse after Jeremiah's drawing A-401 (BUG-725, fix/la-penthouse)

Jeremiah, 2026-12-30, with the drawing: "This is what the penthouse in la design should be, make sure to make it as accurate as I've ask the train station to be. Understand that large central model is a cut away so to add windows and frame." And: "Also the cost should remain the same".
Drawing: `docs/design/la/la-penthouse-A401.jpg` on `design/map-plan`. Look at it enlarged, piece by piece.

## Fixed by him
- As accurate as the station: every labelled thing on the sheet is there, in its place, at real size.
- The big model is a CUTAWAY. In the game the open sides are closed: triple-glazed curtain wall with slim titanium-zinc frames all round (salon 7.2 m high, the storeys at the right in line with the tower's facade), sliding glass doors to the terraces, a whole roof. Nothing stands open that would be a window.
- The PRICE STAYS: $1,500 (`js/longterm-data.js` savingsGoal.target). "$190M" is only the sheet's title. Who owns it already keeps it and pays nothing.
- Still in force: he buys it himself through his own goals, no button; it is the top of Tower B; he rides up in the lift; no winter in LA; real sizes, 1.6 u = 1 m; Blender models by script with colliders and a measuring test; no visible quality loss at any level, no slower frames.

- 2026-12-30, later: "Allow me to navigate the penthouse like the workshop and fix the workshop view and menu to allow me to view the list of each of the machines for viewing; the penthouse I should be able to view each room and Kelo should be able to interact with each space properly, and change the camera view for all vehicles, working vehicles and flying vehicles of follow( follow the whole vehicle from behind), eyes remain the same." So: a VISIT of the penthouse like the Workshop's (js/shopvisit.js: chooser, walk round it, one button for each room and floor, Kelo goes on with his day), every room on the list; and he USES every space properly (below).
- 2026-12-30: "Don't forget to use blender": shell, stair, fireplace, pool, furniture, planting, helipad are Blender models by script (tools/blender/penthouse/, one file per room so only what is near is loaded), real size, colliders, measuring test. No rooms put together from boxes in code; what stands there now (js/latowerrooms.js) is replaced.

## What he does in each space (asked for by him, so built, not only proposed)
| space | he |
|---|---|
| Salon | sits by the fire, lights it, plays the piano, looks out |
| Library, mezzanine | takes a book from the shelf, reads it in a chair, puts it back |
| Dining, wine room | sits down at the table to eat, fetches a bottle |
| Kitchen, bars | coffee and a small meal, washes up |
| Master suite, dressing rooms, bath | sleeps, changes his look at the wardrobe, takes a bath |
| Family lounge, media room, guest rooms | watches a film, tidies up |
| Pool, spa | swims and gets out by the steps, sits in the warm water |
| Fire pit, terraces, roof garden | sits by the fire at night, waters the plants, lies on a lounger |
| Helipad | BUG-726 |
Each with his hands on the thing (within 20 cm), the card saying what is seen, a short real job time (js/jobtimes.js), chosen by himself and by chat, not the same round every visit.

## What stands there now (read in js/ladowntown.js laBuildPenthouse on trial/update4c, not measured in the game)
One storey, 3.2 m high, 19.8 x 23.5 m, lift in the middle of the floor; living room, reading corner, kitchen, dining for six, one bedroom, bathroom, study. No second level, terrace, pool, fire pit, spiral stair, library, fireplace, piano, wine room, helipad or roof garden. Tower B's roof line is 56 u = 35 m over the street.

## What the sheet shows
| part | on the sheet |
|---|---|
| Grand salon | double height, 7.2 m clear, plaster ceiling, fireplace wall of book-matched Calacatta Viola to the ceiling, long curtains, recessed art lights, grand piano, sofa group with leather chairs, second sofa group in the glazed corner |
| Mezzanine and library | dark oak shelves on both levels, bridge with curved glass balustrade, spiral stair with steel stringer and white oak treads |
| Dining and wine | table for 14, temperature-controlled glass wine cellar, fluted walnut |
| Kitchen | Arabescato island with hob and four stools, big appliances, scullery behind |
| Master wing (level 2) | bedroom, private lounge, dressing rooms, marble bath with freestanding tub, privacy glass, way out to the sky terrace |
| Also in the plans | family lounge, two bars, spa, lift lobby with two lifts, two stairs, guest suites, media room |
| Pool terrace | pool 12 x 4.2 x 1.6 m, 4.8 m cantilever, clear acrylic wall, small spa pool beside it, loungers, round chairs, trees |
| Fire pit | sunken lounge, travertine seats, gas fire, planting, glass guards |
| Structure | concrete outriggers standing out under the terrace, services chase, curtain wall going on down the tower |
| Roof | round helipad on its drum with edge lights and stair, sedum roof, planting, timber deck, glass windbreaks |
| Areas | level 1 664 m2, level 2 562 m2, terraces and pool 288 m2, helipad and sky deck 204 m2 |
| Finishes | ST-01 Calacatta Viola and Arabescato, WD-01 fumed oak in herringbone, WD-02 fluted walnut, MT-01 bronze and brass, GL-01 low-iron glass, PL-01 off-white Venetian plaster |

## Where the sheet contradicts itself (decide so)
- The feet and inches are garbled and the level marks do not fit a 7.2 m salon (main +415.2, mezzanine +415.6). Lead with the areas, the clear heights (7.2 and 3.4 m), the pool's size and the furniture's real sizes. 664 m2 in the plan's proportions is about 32 x 21 m (computed).
- Plans and model differ in places (spa pool outside / spa room inside; dining). The model leads for the look and what stands where in the salon and outside, the plans for the rooms behind it. Have both where both fit.

## The site (computed from the lots, check it in the game)
Tower B's lot ends at the street in the east, so the tower can only grow west, over the plaza's side: about 27 m lie between Towers A and B; 12 m more tower and 4.8 m of pool in the air leave about 10 m. West is also the sea, where the pool belongs. In the way: the sky bridge B to D, the lobby and its door, plaza trees, crosswalks and his ways past the tower, the lift's place (the plan has it at the east end, not in the middle), the Sky Lounge's view from Tower A. Plan C-104 shows Tower A and B in another way; C-102 is the target layout.
Height: the sheet says 415 m, the tower is 35 m. Make the height one number, try the real one and one or two between, and send the coordinator pictures of each (from the street, from the terrace over the city and its edges, from the beach) with the lift's ride time and frame times. Jeremiah chooses; until then build at today's height.

## Order
1. This plan point by point with sizes in LA-local units (like `.claude/plans/la-station.md`), then the coordinator's yes.
2. The heights' pictures. 3. Shell: tower's top, frame, glass, terraces, pool, outriggers, roof, helipad. First sheet: the game from the drawing's own angle beside the drawing, closed as it is, and once with the glass faded.
4. Salon, stair, library, kitchen, dining; second sheet. 5. Level 2; third sheet. 6. The other rooms.
7. His life in it, on the new places: seeing and buying, visit, coffee, sofa, sleep, all by the lift; he walks the spiral stair step by step; terrace doors open and close; never through glass, rail, water or furniture. Follow camera on both levels and outside. The table above, room by room, and the visit view with its list of rooms (BUG-728).
8. Old saves: owner, not owner, asleep there, in the middle of a visit. Frame times beside the build before, Low to High, on the street, on the terrace, at night. Tests: tests/penthouse.test.js, tests/tower-rooms.test.js, tests/la-towers.test.js.

The helipad carries the helicopter of drawing A-402 (BUG-726, `.claude/plans/la-helicopter.md`): 15.3 m rotor, 15.9 m long; the pad and the roof's stair are built for it.

Not tied to update 4. Going live only on his own yes.

## The height, decided by Jeremiah 2026-12-30 on the heights sheet
"The tower should be the same height but just remove floors below the penthouse to remain the same height with the penthouse"
- Tower B's TOTAL height, penthouse included, stays what it is today (today's roof edge of the old penthouse, measured in the game). The new penthouse is two storeys high, so whole floors under it go away until the new roof edge lies where the old one did. The helipad on its drum stands over the roof, as drawn.
- Whole floors only: the facade's rhythm, the lobby, the sky bridge B to D and the lift stay right; the lift's ride gets shorter by itself.
- 90, 200 and 415 m are void, "LA_TOWER_B.h stays 35 m" too: the number becomes what is left under the penthouse.
- Told to him: Tower A is taller and stands 8.4 m from the pool to the west. Look which way the pool, salon and terraces see the most sky and sea at this height (the drawing may be turned or mirrored on the lot, nothing of it left out); show both ways in one picture if turning helps, else build west.

## Jeremiah 2026-12-30 on the shell in the game (which-way.jpg)
"Chandeliers look good the pool needs to have tiles and ladders or stairs, the fire should look real. Improve textures"
- POOL: real tiles inside (floor, walls, waterline band) seen through moving water; broad steps with a handrail at one end and a steel ladder at the deep end; the spa gets steps; he goes in and out by them.
- FIRE: real flames, no cones, pit and bowl, with moving warm light.
- TEXTURES: every material of the penthouse at real size, good from close up: travertine, paving, concrete, plaster, oak (herringbone), marble, metal, glass, sedum, gravel, decking, cushions.
- DIRECTION, decided by Jeremiah 2026-12-30: "West": layout 1, exactly as drawn (pool west, fire pit south, not mirrored). The turned layout is void. Tower A's wall, 8.4 m from the pool, must look good from there. He sees a sheet of the three points.

## Jeremiah 2026-12-30, after the main floor was in the game
"Make sure there is a way to get up to the heli pad and that the spaces are filled in properly"
- WAY UP: he walks it himself: spiral stair, upper floor, the core's stair through a real door to the roof, a path on the sky deck, the steel stair onto the pad, and back; real steps, rails, headroom. The pad has a use before the helicopter comes (view, sunset); the helicopter (BUG-726) uses the same way.
- FILLED: every room on both floors, terraces, roof and pad furnished after its purpose and the drawing's lists; no bare floor, wall or corner, ways stay free, no people.
- Second sheet for him: every room, the way up, the view from the pad.
- Jeremiah then: "Also the spaces under the the heli pad": the drum under the pad (a real room: head of lift and stair, fire suppression, switchboard, lockers), the shaded deck under the disc (ribs, lamps, seats, planting), the sunken roof bay (mechanical plant after the drawing) and the upper floor's rooms below are all made and filled. (Read so by the coordinator and told to him.)

## Jeremiah on sheet 2 (2026-12-30): "No better texture and realism please"
Not approved. Before anything else, on the great room first, then he sees it, then the rest:
1. Real materials: photo-scanned CC0 sets (Poly Haven, ambientCG) with colour, normal and roughness, real scale, no visible repeat; no flat vertex colours, no pictures made in code where a scan exists.
2. Light baked in Blender (Cycles, with bounces) on a second UV set: soft shadows where things meet, daylight falling off from the glass; the game's sun and lamps live on top.
3. Shapes: rounded edges, cushions that sag, seams, folds, books of different height, small traces of use.
4. Baked reflections of the room on marble, lacquer, glass, metal and oak.
No place slower; size in megabytes reported. This is the measure for the studio lot, dealership, station and every LA room.

## Lighting (Jeremiah to LA penthouse #7, 2026-12-30, as reported)
"Use futuristic chandeliers and lighting for the penthouse". All rooms, both floors: light rings in the void, a light ribbon over the dining table, rods of light down the stair, lines of light in the ceiling; great room first, he sees it, then the others in the same style. Every light has a visible lamp, no glare.
