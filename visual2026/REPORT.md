# Visual 2026 follow-up (branch agent/visual2026)

Built on main after the Map 2026 merge. Nothing goes to main; the parent merges. Draft PR #2.

## Before / after (same views, High, 11:00 in summer)
Before is main (a clean copy); after is this branch. In both, the valley mist is settled to its steady daytime value first.
- `haze.jpg`: the valley from high, town looking north, the west meadow.
- `northyard.jpg`: the North Yard from the south, from the north (hangar door) and the hangar's back wall, which faces the town.
- `meadows.jpg`: the west and east pastures, the east meadow.
- `fixes.jpg`: the north patch's edges, and the farm from a late save (see Open).

## What changed
- **Haze** (js/lighting.js, js/look.js, js/realism.js):
  - By day the fog, valley mist and depth haze are each about a third to a half of what they were. Morning, evening and rain keep their mist.
  - The map's edge now fades into the sky on its own over the last 600 units before the far plane, whatever the haze.
  - Light shafts appear only with a really low sun. They were washing a milky streak down the valley by late morning.
  - The haze colour is taken a little above the horizon, which is bluer.
- **North Yard** (js/workshopnorth.js): the garage hall and big hangar get the Workshop's look:
  - a concrete plinth course;
  - a glazed strip in the dark eaves band;
  - mullioned window bands;
  - wall lamps over every door;
  - translucent rooflight strips and a ridge cap (both fade with the roof cutaway);
  - steel canopies over the people doors;
  - back-wall signs: KELO-1 WORKSHOP • NORTH YARD on the hangar, facing the town;
  - a back apron with a walk and bollards.
  The far stand-ins seen from the town were plain grey boxes. They are now painted from the same layout: ribs, plinth, window bands, eaves glazing, doors and signs.
- **Meadows** (new js/meadowlife.js):
  - Wildflower and clover patches are painted into the ground colours, so they cost nothing and show from afar.
  - Clustered shrubs and field rocks, instanced per 240-unit cell and drawn only near the camera.
  - Two post-and-rail pastures with a gate and a hedge each.
  - Two footpaths.
  - All of it stays off the roads, sites, runway field and approach, rail corridor, farm sites (with a 34-unit margin), forests and the island.
  - Counts by level (shrubs/rocks): High 520/300, Medium 220/120, Low 120/70. Shadows on High only.
- **Cheap follow-ups**:
  - **Plants' one-way loop is now enforced in his driving.** A road vehicle going into, out of or about the plant site drives the loop's waypoints in order (js/plantsite.js `plantLoopWaypoints`, one hook line in js/vehicles.js `driveVehicle`).
  - **Batch plant stair tower moved.** It stood in the drive-under load lane, so trucks could not drive on east from the bay. It now stands north of the tower's column line.
  - **North yard's worn ground feathers into the grass** instead of ending in a ruler-straight line. Flowers keep off the yards.
  - **Ridge specks.** The seam guard now also looks two pixels out on the diagonals before giving up on a clump of bad pixels.

## Verified
- Head **5a24fee** for code: reload and ui re-run with no page errors, and the build passes (results below). The full round below ran on 2cfe055, which had latest main (f9c4e20) merged in. Since then only the meadow margin changed and the farm colour edits were reverted.
- On 2cfe055:
  - reload, ui, chat, vehicle, haul and basement all exit 0 with no page errors;
  - old saves early/mid/late migrate, with the second load the same (3/3) and no errors;
  - `npm ci` and `npm run build:site` pass (133 scripts, `_site/` 37.3 MB).
- **Loop drive** (qa/loopdrive.js, a dump truck on the virtual clock, two runs):
  - in: gate (132,-22), queue lane (146,-22)→(146,-57), east along the load lane to the batch bay;
  - out: east along the lane to (292,-57), up the east leg to (292,-22), exit (298,-22), then west along the loop's south leg.
  - Both runs were identical. He must be busy, as on a real job: when idle, his own wandering can take over the target in a test.
- Performance, the same four views (software GL; triangles include the shadow pass):

| View | Low: main → this | Medium: main → this | High: map2026 → this |
|---|---|---|---|
| street | 284k → 249k | 294k → 276k | 456k → 476k |
| meadow | 242k → 217k | 250k → 243k | 427k → 448k |
| shore | 270k → 266k | 278k → 294k | 487k → 515k |
| valley from high | 273k → 237k | 273k → 257k | 429k → 461k |

  Low is lighter than main in every view. Medium is lighter in three; the shore is +6% (map2026 alone was +4%). High is about 5–7% over map2026, from the meadow life and the North Yard detail. Draw calls are within about 7% of main. No page errors.

## Open (not fixed here)
- **Farm ground**: the "streaky rock" look is the farm's fields. Their soil shows grey-brown and streaky under the terrain shader's dirt texture, and from a low camera the flat ground reads like walls. A warmer yard colour and grassed banks made no visible difference, so both were reverted (`farm-before-after-try.jpg`). The real fix is in how the farm's soil is shaded, not a colour.
- **Path grid**: the pathfinder's grid still covers only the old core (x -62..88). Everything east of it, the plants included, is off-grid: a leg that is not a clear straight line falls back to the grid edge. The loop's legs are all clear straight lines, so the loop works, but this remains the bigger WORLD_* follow-up.
- A few faint dark specks can remain on hill ridges where the guard finds no good pixel nearby.
- Untested: real GPU, phones, the Windows app.
