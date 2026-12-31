# A room of LA that looks like a photograph: the recipe

**This is the measure for every LA room** (penthouse, studio lot, dealership, station). Jeremiah on the first room made this way, the penthouse's great room, 2026-12-31: "Is this great room the look you want for the penthouse?": "Yes" (the look, not going live; told by the coordinator). What it looks like: `.claude/handoffs/la-penthouse/sheet-3.jpg`. Short version first; steps, tools and traps below it.

## Short: one room, in this order
| | Work | Time of the machine |
|---|---|---|
| 1 | Shapes at real size by script; look at each kind of thing close up in Blender (`LOOK`, 20 samples) until it would pass as a photograph | 30 to 90 s a picture |
| 2 | Surfaces from scans, in ONE list for Blender and game (`LA_PH_LOOKS`) | seconds each |
| 3 | Lamps: a visible lamp for every light, each with its `glow` | |
| 4 | Draft bake, 20 samples; put it in the game; tune `LA_PH_LIGHT` in the running page (`ev.py`: change it, set `room.mixed = ''`) before baking again | 11 min |
| 5 | Look in the game: drawing's side, across, close; 13:00, 16:48, 20:00; High, then Low and Medium; from outside through the glass; Kelo using every seat with Follow | 35 s for 6 pictures on two servers |
| 6 | Frame times against the build before, both orders of the two builds, Low first | 3 min a level and order |
| 7 | ONE good bake, 64 samples, when no shape moves any more; keep `day.npy`, `night.npy` | 25 min, nothing beside it |
| 8 | Sheet at 1920x1080: drawing, before, now, day and 20:00 | |

**What the great room costs** (about 320 m2, two storeys, 1,940 pieces): 264,500 triangles in 96 meshes, joined to about 45 more drawings than the flat room before it had, 1 to 4 textures a surface. Files as the site sends them: model 3.6 MB, light 1.4 MB. The scans (5.2 MB) are shared: a next room pays only for new ones. The whole penthouse today: models 6.3, pictures 6.6, together 12.9 MB of the 20 allowed. A light picture is 2560 points square by day and 1920 by night; on the card about 67 MB for the two and their mixture.
**Frame time:** 8 to 26 % UNDER the flat room before it (software GL, compare only). Not because baked rooms are cheap: the first version was 21 % slower. It came from matt things without mirror or sun work, and from drawing the room's own walls first.

**Numbers that made it right** (start here, then look): sun through the glass 0.5; day 1.5, tone [0.66, 1.7, 0.42]; night 0.55, colour kept 0.3, lamplight [1.12, 1, 0.76]; lamps by day 0.75; `shine` oak 0.22, walnut 0.14, leather 0.5, lacquer 0.4; `weave` cloth 1.6, plaster 0.35, floor 0.22. Fineness of the light, metres a point: small plaster 0.017, cloth 0.016, wood 0.028, walls 0.034, floor 0.022.

**Doors to other rooms, halls (LA penthouse #10):** rooms far from the glass need their lamps by day: `light: { lamps: 2.4, after: 1.3 }`; what a room cannot see goes into `hides`; cloth: `linen.py lay`.
**Any room** (since LA penthouse #9): describe it in tools/blender/penthouse/bakedrooms.py, bake with `ROOM=<name>`, name it in `LA_PH_ROOMS` (js/lapenthousebaked.js). js/labaked.js takes any room of LA. A new machine: `.claude/handoffs/la-penthouse/setup.sh`. Where two baked rooms see each other, what stands in the wall between them belongs to one of them only, or both light it.
**Same list for every room:** nothing mirrored that has a big pattern; one oak in one light; whites white by day; no light without a lamp; every thing that is a wall for the eye is `fcamKeep`; `under` on what he stands and sits on.

Jeremiah 2026-12-30: "No better texture and realism please". The penthouse's great room is the first room made this way (LA penthouse #7). He has not seen it yet when this is written; what is not measured is marked.

## Steps
1. **Surfaces** from photo scans (Poly Haven, CC0): `python3 -I tools/blender/bake/scans.py <folder with <name>/c.jpg n.png r.jpg> [names]` -> `assets/textures/scans/<name>_c.webp` (colour) and `_n.webp` (red, green: leaning; blue: roughness). It cuts seams out, takes slow light out (or the repeat shows), turns the grain upright and moves the colour. Look at each one large. Add it to assets/LICENSES.md.
2. **Shapes** in Blender by script, `tools/blender/penthouse/real.py`: `cushion` (sewn and stuffed by Blender's cloth, piping in its seams, a dent where one sits), `padded`, `rbox` (eased edges), `taper`, `grid` (sheets laid flat), `drapes`, `library` (books one by one), `grand`, `prop` (Poly Haven's small models), and the lights: `orbit`, `ribbon_light`, `cascade`, `halo`, `lightline`, `ringlamp`. Every lamp calls `glow` for the bake.
3. **Hand over:** run the room's scripts with `RAW=<folder> SCANS=<Poly Haven models>`. `out()` in plib.py takes everything inside each room's boxes (bakedrooms.py) out of every model (walls, ceilings, frames too) and puts it piece by piece into RAW.
4. **Look first:** `LOOK=<dir> VIEWS=draw,lib@n SPP=16` with bake.py: pictures from Blender by day and night (@n), about 45 s each. Get the room right here, not in the game.
5. **Bake:** `tools/blender/penthouse/bake.py` (RAW, OIDN; SIZE, SPP, FINE). Day = sky, and what sun and sky give back; the sun itself is left out, the game's own stays live. Night = the lamps. Out: `<room>.glb`, `-day`, `-night` and two round pictures for what mirrors. `SKIP=1` keeps the light and makes the rest again, only if no piece moved.
6. **Game:** js/labaked.js (any room: `laBakedRoom`, `laBakedMat`, `laScanMat`), js/lapenthousebaked.js (this room: `LA_PH_LOOKS`, read by Blender and game alike, the floor laid board by board, the light by the hour). Baked meshes are `laKeep`: LA's static merge drops the second texture places.
7. `node tools/blender/penthouse/far.mjs` after any model changed; tests; frame times against the build before.

## Tools
- numpy for Blender's python: `pip download numpy==1.26.4 --python-version 3.12 --only-binary=:all:`, unzip, PYTHONPATH.
- This Blender (4.0.2) has no denoiser: `pip download pyoidn --no-deps`, unzip, `OIDN=<...>/pyoidn/oidn/lib`. It runs in a process of its own (denoise.py): inside Blender the two TBB libraries crash.

## Traps
- glTF pictures are not flipped: `flipY = false` for light and scans, or the light lies in the wrong places.
- Blender's own unwrapping broke the room into 60,000 scraps: neighbours ran into each other. `Atlas` in roombake.py lays it out itself; little things (cords, handles, keys) borrow the light of the nearest surface.
- Two faces in one plane come out black. Boxes may touch, never overlap in a plane.
- Pieces the light does not reach but the eye sees: backs under 6 cm from something are cut away (`bury`), keep glass and cloth out of it.
- One `bpy.ops` call for each of 2000 pieces takes minutes: join by surface first.
- Poly Haven's thumbnails (cdn) are blocked on the machine, dl.polyhaven.org works; ambientCG's downloads work since 2026-12-30 (allowed by Jeremiah).
- A bump picture turned to PNG by ImageMagick may become a palette: `-define png:color-type=2`.
- Never a bake beside a browser, a test or a timing.
- Bare metal has no matt light: bake metals as matt, or they are stored black. Bodies built inside out are stored black too (`outward`).
- What borrows light takes one point for a whole face; corner by corner it stretches over the picture. `sound` stops the bake then.
- Speed in the game: join what has one even colour, mix day and evening light once (`laBakedMix`), no mirror picture for matt things, sheers with `forceSinglePass`. Measure early: the first version was 21 % slower on Low.

## Learned by LA penthouse #8 (all seen or measured)
- **The light of an eye, for nothing:** `tone` in `LA_PH_LIGHT` ([power, middle, colour]) bends day and evening once in the mixed picture: dark sides lifted, windows held back, the bounce's strong colour calmed. First try this, then more lamps.
- **Sun through three panes** is half as strong (`sun`): at full strength white cloth burnt out and the shaded half of the floor looked like another wood.
- **Grey-violet wood** is never the wood: it is the sky mirrored by the picture from the room's middle. Keep `shine` of wood under 0.25; what is mirrored takes the colour of the light at the spot.
- **Baked light knows no weave:** `weave` lets the surface's own relief shade it (cloth 1.6, plaster 0.35). Without it cloth looks like plastic.
- **Shapes:** cushions point by point (`sewn` in real.py), not cloth thinned out; thinned scans of vases fall to splinters: turn them.
- **Bake:** 64 samples; fine where a thing is small or a lamp is near, coarse on floors. Sheer cloth, a key's front, bars that run into each other come out black: cured after the bake (`through`, THIN, BARS). `SKIP=2` works the pictures over again without a bake.
- **Evening:** little colour from the picture (`evening` 0.3) and an even warm `lamplight`: the picture's own colour showed as pink and green patches on white.
- **Colours on corners** must be handed over as the game takes them: `laVertexColoursAsHere`.
- **Speed:** matt things as MeshLambert (`laMattMat`), no sun worked out where it cannot fall, own walls drawn first while the lens is inside (`renderOrder`, never for see-through things).
- **The lens:** a surface that is one shape for a whole room must be `fcamKeep` if it is wall, floor or built in, or all of it fades with one shelf.
- **Him:** `under` + `laBakedHim`: a soft shadow under feet and hips where no sun falls.
- **Loading:** pictures only when near or owned (`laPictureWhenNear`), models packed in the site (`packModels`).
- **cost.cjs measured the wrong thing until #8:** the lens was lifted by the camera's limits and "20:00" was a summer afternoon. It now prints hour, night and height of the lens: read them.
