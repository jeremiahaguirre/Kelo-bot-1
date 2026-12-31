# LA Station: Jeremiah's corrections on sheet 1 (BUG-722). They go before the plan on fix/la-station
2026-12-30, on docs/la-station/sheet-1.jpg: "The people are unnecessary, the train station windows don't bend in your photo your provided and there is no taxi lane".

1. **No people.** No travellers, no people behind the glass, no cyclist, no luggage standing about: they are struck from part 4 of the plan. The plaza keeps what is a thing: tables with umbrellas, sign board, beds, trees, benches. People who walk LA's streets already stay as they are.
2. **The windows bend.** Today only the corner is round, 7 u (4.4 m), then the south end is straight and flat (tools/blender/la-station/hall.py run()). In the drawing the tall south end is a drum of glass: after the main post the glass bows out and round, floor to roof, the transoms and the head beam bending with it, behind the leaning column and under the trellis; and the long front carries the sweep of the roof's edge. To come:
   - the south end one great curve over most of the hall's depth (half-round or half-oval, tried against the drawing's viewpoint), panes narrow enough or bent so that it reads as a curve and not as corners, frames, transoms, foot and head beam bent with it;
   - the front in broad bays between strong posts as drawn (not one even row of thin bars), with a gentle bow in plan if the drawing's lines call for it: lay the drawing over the game's picture from the same viewpoint and compare, line by line;
   - the roof, trellis, leaning column, inside floor, seats and ways fit the new line; colliders from the model; he never walks through the glass.
   - the glass warm and golden as drawn, lit from inside by its lamps in the evening; no glare.
3. **A taxi lane.** Sheet C-104 (docs/design/la/la-downtown-station-C104.jpg on origin/design/map-plan) draws it: a lane of its own between Station Street and the station plaza, with arrows (southbound), its way in from the north and out in the south, joined to the bus bay and turnaround. To come: the lane at real width (about 3.5 m, a second width where the taxis stand), kerb with a lowered edge, island or kerb line to Station Street, arrows and TAXI painted on the asphalt, a rank for three taxis, taxi sign and shelter, the bus stop's bay before or behind it. Taxis stand there instead of the single one in the street's kerb lane; Kuber sets him down and picks him up there. Traffic, crossing, footbridge posts, walk ways and parking checked against it (js/latraffic.js, js/ladowntown.js laBuildStationSurrounds).

All in Blender, "the right way" (skill kelo-blender-model). The next sheet for him: the drawing, then the game from the same viewpoint with the train in it, morning and evening, one picture close at the bent glass, one of the taxi lane from above.

## Jeremiah 2026-12-30 on sheet 4: "Yes except for the roof"
The station's look is approved but for the roof. Picture: `.claude/plans/la-station-roof.jpg` (drawing on top, game in the morning, game in the evening). Read off by the coordinator, drawing against fix/la-station 75174352:
1. Edge: drawn thick and pale, a light band with a thinner line over it, all along the sweep to the peak. Ours is thin and dark violet.
2. Underside: drawn pale grey, going violet to the peak, plain. Ours is orange wood with spots of light.
3. The open part over the corner: drawn as one plane with the closed roof, a frame as thick as the roof's edge with FEW large clear panes (about three by three) between strong beams, one beam slanting from the peak inward where closed roof and grid meet. Ours has many thin slats, sits like a rack of its own, and one looks through it.
4. The closed roof's round orange lip over the bent glass sticks out below the grid like a second roof: not in the drawing. There the glass goes up to the beams of the grid.
5. From above: a sharp notch between closed roof and its tongue along the street: away, one clean edge.
6. The leaning post: drawn meeting a beam under the roof, some way inside, the peak stands out beyond it. Ours ends in the peak itself.
7. The entrance roof (under the letters): drawn thin, rising in folds, ribs to be seen from below, its south end turned up like a wing. Ours is a flat slab.
Rain must not fall into the hall (the closed roof's cover over the bent glass stays, but not seen as a lip: glass panes in the grid there). Measured against the drawing's viewpoint as before. He sees drawing and game of the roof alone, large, before anything else is offered.
Then, same machine: the train's slanted nose as drawn (told him; it changes the train at home too), more rugged mountains, glass and shrubs at the front stair, the footbridge's lifts, frame time before the station level with main.
Owner: LA station #4, the NEXT free slot, before all others.

### His own words on the roof, right after (2026-12-30). THEY LEAD over the seven points where the two differ
"The la train station roof should look rectangular from the top, have that solid front part and the rest tinted glass panels"
- **From above the whole roof is ONE rectangle**: four straight edges, four square corners, no curve, no notch, no tongue, no second outline. The sweep up to the peak stays (seen from the side), the outline from the top is a rectangle. It covers the hall and reaches out over the bent glass to the peak, as wide in the south as in the north.
- **The solid front part**: a closed band along the street side, the whole length from the low north end to the peak, thick pale edge, plain light grey underside, as drawn.
- **All the rest is tinted glass panels**: large panes in a frame of strong beams on the same surface as the solid part, over the hall too, not only over the corner. Tinted (grey violet to bronze, as the drawing's panes and hall), one sees sky and light through them; by night the hall's lamps shine through. No open slats: glass, so no rain comes in.
- The bent glass wall below stays bent (his correction of sheet 1); it ends under the frame, without a lip.
- To mind: sun through the roof throws the beams' shadows on the hall's floor (that is right, no glare); the lens above the roof or in the hall sees through the panes without flicker; birds, Kelo's solid check, the platform's roof beside it; frame time (one glass material, few meshes).
- Pictures for him: straight from above first, then the drawing's viewpoint beside the drawing, from the hall looking up, evening and night.

### Two more words from him right after (2026-12-30), they lead over the part above
"The rectangular shape will bend into the contour of the building" and "And the tongue stays".
- The tongue (the closed strip along the street up to the peak) STAYS. "No tongue" above is void.
- How the rectangle bends into the contour can be read in three ways; asked with a sketch from above: A) outside edge a rectangle, the solid roof covers the hall and bends with the building, the rest tinted glass; B) outside edge a rectangle, only the strip along the street solid; C) the outside edge itself bends with the building, the tongue reaches out to the peak. His answer goes here; LA station #4 waits with the outline, not with the rest.

### THE ROOF DRAWING (2026-12-30, sheet A-105): "This is what the top of the roof should look like"
`docs/design/la/la-station-roof-A105.jpg` on branch design/map-plan. IT LEADS over everything above on the roof; the sketch A, B, C is void. Read off by the coordinator, enlarged:
1. Outline from above: a rectangle with four corners. It covers the hall, the bent glass end and reaches over the platform's edge.
2. The whole sheet bends lengthwise ("longitudinal sway"): the north end lifts a little, on a thin leaning post, it hangs lowest over the hall and rises again to the south corners. Straight from street to track side.
3. Edge all round: thick, pale, a thinner line on top; the south edge is a deep dark steel beam.
4. Skin: dark tinted glass panels, smoked bronze to amber, laid in a fine even grid with thin joints; the hall's warm light glows through where it hangs low.
5. Two broad strips of blue solar glass, semi-translucent, one near the street side, one near the track side, following the bend; they end before the north end and before the trellis.
6. Three narrow raised strips of clear, greenish glass between them ("continuous tinted-glass vaults"), pale curbs, cross bars, following the bend.
7. A recessed service bay with pale louvred screens in the south half, by the middle, its walls stepping out of the roof.
8. The south end toward the tracks: steel trellis with straight main beams the long way and diagonals between (triangles), tinted glass flush in it. The closed skin runs on beside it, along the street to the front corner (the TONGUE, "And the tongue stays") and along the track side to the far corner.
9. Entrance roof: tinted glass with thin ribs in a steel frame, one fold along it, the south end cut slanting; the letters stand on its street edge; wedge posts below.
10. Steel legs: the leaning one at the front corner, a straight one behind, the thin one in the north.
NOT wanted from it: the people ("The people are unnecessary", 2026-12-30); buses, cars and the bicycle are only the picture's life. Everything approved on sheet 4 stays (hall front, bent glass, square, taxi lane, platform). Warm light inside comes from the hall's lamps.
Sheet 5: this drawing beside the game from the drawing's own viewpoint (high, from the street side, south-west) in evening light; straight from above; the first drawing's viewpoint; inside looking up; night.

### His answer on the built roof (fix/la-station bb3c8833, sheet 5a), 2026-12-30
"Yes but the la station should have fancier chandelier lighting inside and less thin beams in the windows"
- The roof is approved (the look, not yet going live).
- NEW 1: fancy chandeliers in the hall, in Blender: large, tiered, bronze, brass, amber and milk glass, hung from real beams; they give the hall's warm light, without glare; seen from outside too.
- NEW 2: fewer thin bars in the windows (read so by the coordinator and told to him): large panes, about three to a bay instead of seven, strong posts and cross beams stay, the bent end stays bent. His word leads over the drawing.
- He sees a sheet of both.

## Jeremiah 2026-12-31
"The la train station, Kelo should be able to access the train platform from inside too": a real, signed way from the hall to the platform and back, stairs and lift, used by him when he comes and goes; the way outside stays as the second one.
