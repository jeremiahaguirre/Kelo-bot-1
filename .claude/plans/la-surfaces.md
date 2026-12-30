# LA: roofs, land, concrete and the other materials (BUG-732)
Jeremiah, 2026-12-30: "Make sure roofs and land look right in la as well, right now roofs, contrete and other materials don't look quite right in la".

## First cause, cured: the sun (BUG-731, fix/la-sun 92f3a6297; for live fix/la-sun-live fb27e6906)
In LA the sun's aim point stayed at home (js/homeaway.js left it out of the pictures of LA), so the light came from 0.4 degrees over the horizon instead of 32.9 (13:00): walls bright, every roof, street and field dark blue, no shadows. Measured in the game's own loop, live and update 4. All LA pictures made before 2026-12-30 06:00 UTC show that wrong light: whatever was brightened, darkened or tinted to make up for it (js/lalook.js, js/lamap.js colours, lamps by day, white signs) is looked at again: no glare, no washed-out white, nothing too dark.

## What is still wrong in the right light (seen in eight pictures at 13:00, High)
| place | today | to come |
|---|---|---|
| flat roofs of bank, cafe side, studio offices, shops | the photo of a stained wall (concrete_wall_003, M.concreteDark as coping) laid flat over the whole roof, brown blotches every 6 units | the roofs real flat roofs have: light membrane or gravel with seams, a parapet with metal coping, drains, ducts, units, hatches, a little dirt; tiles stay on Casa Luz, the cafe gets real tiles or its own roof |
| retaining walls of the rail cutting, tunnel mouth, station islands | the same blotches | cast concrete with form joints, runs of water only under edges |
| land east and south of Station Street | bare rock photo, tiled in stripes to the horizon, ends in a straight edge | dry southern California: tan earth and dry grass, sage, some scrub and trees, gravel tracks, low hills to close the view; the tunnel's hill (BUG-722) grows out of it |
| studio lot, plazas | one grey sheet with a few cracks | joints, repairs, tyre marks, drains, painted lines, a different floor where people walk |
| palm trunks | bright rings like a screw | a palm's fibrous, grey-brown trunk |
| hills | good colour now, bushes in even dots | mixed groups, tracks, rock |
Also to be looked at: wood, brick, stucco, metal, glass of the towers (blue blocks), sand, sea edge, pier, park, penthouse terrace, by day, at dusk, by night, wet.

## How
Shared materials: js/materials.js, js/floors.js, js/surfaces.js; roofs with form are Blender models by script (skill kelo-blender-model), one kit of roof parts for all houses. No picture may be seen repeating. Low, Medium and High all right; no slower frame than now (measured in turns). Owner: LA surfaces #1, fix/la-surfaces, from trial/update4c with fix/la-sun; station area together with LA station. A sheet for Jeremiah: before beside now, roofs, land, concrete, street, evening.

## Where it comes from (read in the code of trial/update4c, 2026-12-30)
Jeremiah asked again 2026-12-30: "Are you looking into the textures too of roofs ground and concrete looks": this machine takes the FIRST slot that is free besides the join.
- One photo, a stained wall (`concrete_wall_003`), is concrete AND concreteDark (js/lamap.js LA_PBR), with wall grime on top (LA_PBR_WEATHER). concreteDark is used in about 50 places: roofs (js/lashops.js:95: the coping is a box over the WHOLE roof and hides M.roof; js/ladowntown.js:113, 1060, 1516; js/lacity.js:631), the rail cutting's walls (js/lamap.js:770, 779), the tunnel mouth (795 to 820), sills, bins, columns, the studio gate. First step: split it into roof, coping, retaining wall, cast concrete, sill, each with its own right surface.
- M.roof (gravel in concrete, repeated every 3 u) shows only where no coping box lies on it (js/lamotors.js). hill and hillDry are one rock photo, repeated every 10 u.
- Low has no photos: LA_PBR_DRAWN ('stone', 'gravel'...): judge it too.
- Already in the game: cast_concrete (tools/blender's own), concrete_floor_worn_001, brushed_concrete, worn_asphalt, gravel_floor, ground_sand, terrain/dirt, grass, sand. More from Poly Haven or ambientCG (CC0) where none fits, kept in assets/ with CREDITS.md.
