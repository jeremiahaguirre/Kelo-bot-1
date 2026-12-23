# fix/world-looks (World looks #1, from trial/eightyfourth 4587a8b)

## Done
- BUG-296: the dashed line was the valley tile showing a few mm through the island's edge (x 90, z -48), drawn without snow there. js/realism.js TOWN_SNOW_HEM. Seen gone (High).
- BUG-404: on Medium the tile lay up to 0.2 u under the edge at x 90 to 92 (js/scene.js siteTileGround); its edge corners were also lit too dark (siteTileEdgeNormals). Test for cells 3, 4, 6. NOT looked at again after siteTileEdgeNormals, nor on Medium.
- BUG-403: past the home map he sinks 0.45 u, pace unchanged (js/seasons.js snowFarDeep). Numbers in the sandbox and on the built page; not watched walking.
- BUG-453: a strip of snow under 1.2 u between clear ground is no deep snow (snowStripAt). No entry for 453 in tasks.md: only the order's one line was known. Not watched walking.
- BUG-353: station-stair-rail.glb (Blender, ADA/IBC sizes), placed by js/railway.js. Looked at.
- New, no number: the tunnel mouth's arch lay on its side (a quarter circle); now round. Looked at.
- LOOK-4: wall-mirror.glb and js/house.js houseMirror*. Shows him and the room (looked at by day, High). In view and within 9 u: 143 draw calls and 4.5 ms CPU per mirror picture (the world's own: 383 calls, 7.2 ms; GL draws switched off), every 2nd frame on High, 3rd on Medium, 4th on Low. Out of view: 0 calls. Real frame time on a graphics card, evening, Low and Medium: NOT measured or looked at.

## Already fixed on this base, seen or found
253 (no checkerboard from 120 and 260 u up), 242 (the cutting is grass, no smeared stripes), 336 (wnLampWith, tests/north-lamp.test.js), 396 (cf9a10a6). 336 and 396 found in code and log only, not looked at.

## Open, not started
- BUG-324 lamps through floors. BUG-345 garage hall at 22 h, high-bay lamps within 3 %. No trace of either in js/.
- LOOK-5 sign lamps (js/signs.js: makeSignMesh `posts` are the signs in the ground). LOOK-1 to 3.
- The sheet has no evening and no LOOK-5 pictures.

## Tests
Affected set against 4587a8b: 283 files, 1 failure (wall-mirror.glb was not in the props list), put in, that file passes; the 283 were not run again.
`npm run test:affected` finds no merge base in a shallow clone: `node scripts/affected-tests.mjs 4587a8b`.

## Tools
- `node scripts/looks-rig.cjs _site 9102 high` stays open; POST JavaScript to /, or to /shot?out=file.jpg&wait=600 with `look([x,y,z],[lx,ly,lz],{hour,season})`. W and H small for views inside (software drawing is slow). LA things: `await ensureLaLoaded(); laSetUnlocked(true,'test')`, then wait 7 s for the railway.
- Blender: `apt-get install -y python3-numpy`; `node scripts/building-footprints.mjs` after a new model in assets/models/buildings.
