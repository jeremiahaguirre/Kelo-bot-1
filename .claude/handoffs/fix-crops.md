# Handoff: Crops #1 (2026-12-25), branch fix/crops (on fix/farm-check2 889630e7), for update 4, NOT live
N = .claude/handoffs/fix-crops, P = .claude/handoffs/fix-farm-sheds3/play.cjs. Jeremiah has not seen the sheet yet.
## Done
1. LOOKED FIRST (N/before-grain.jpg, before-plots.jpg): every crop thin or missing, bare soil everywhere, stubble and ploughed ground flat colour, weeds as black planks. High for all; Balanced and Low only ripe wheat and corn.
2. HOW A FIELD STANDS NOW (js/crops.js, new; one draw call each):
   - the stand: one raised cover over the field with the crop from above on it (assets/textures/farm/crop_*.webp). A closed crop shows no earth at any distance or level; a young crop and the plots show it between the rows.
   - the plants: patches of real stems, leaves, ears (crops.glb) out of the cover near the camera (36 / 31 / 26 units on High / Balanced / Low) sinking into it with distance; a second set close by; four times as many along the field's edge. Only what the camera sees is planted.
   - stubble and straw where the crop is off (none where the plough has been); furrows, drill rows and straw in the ground (crop_ground.webp).
   - wind on the graphics card (the trees' wind) and a slow light wave; height grows on without a jump (cropHeight).
   - all by script: tools/blender/nature/crops.py (needs python3-numpy for Blender's python; `-- --only=wheat_ear` one picture, `-- --no-pictures` models only).
3. THE CUT is at the header: 0.44 to 0.83 u behind its foremost point over 60 frames; mower and digger at the tool's front end (N/mow.play.js). What is left of a strip is saved (f.op.cut); after a reload the same to the centimetre (N/reload-b.play.js).
4. WINTER (the coordinator's point): fields white with the land's own snow value; tips of a drilled crop show, a meadow and an empty field are white, weeds are under it.
5. COST beside the start build, the fields' own meshes against a whole frame (N/cost.cjs, software GL 1280 x 720, in turn): High eye +0.9 %, in the field -1.1 %, from the road -0.6 %; Balanced eye -0.3, road -2.2 %; Low eye -2.1, road -3.5 %. From the yard, on the code before the field's edge was changed: -2.6 / -4.2 / -5.2 %. (A texture lookup with a bias doubled the cover's cost: do not bring it back.)
6. Old clump code removed: farmClumpGeometry, farm2ClumpGeometry, farmCropMat, natureClumpFor. farmFillCrop is in js/crops.js now.
## Gates, on the final code
(still running as this is written)
## Open, not checked
- Cost with the combine at work, in winter and on the plots was not measured; no real graphics card, only the software one.
- Balanced and Low: looked at for ripe wheat and corn, on a build before the edge and winter changes.
- The west farm site was not looked at. Full npm test not run.
- Corn close up: his eye height is between the stalks, leaves are flat straps when the camera is among them.
- The size limit for crops.glb in tests/nature-models.test.js went from 400 to 560 KB (it is about 470 KB); the pictures are 1 MB together.
## Commands (S=<scratch>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json, exported)
- OUT=<dir> W=960 HH=540 LEVEL=high STEP=50 node P <_site> N/look.play.js '{"crops":["wheat"],"stages":["ripe","cut"],"views":["eye","follow","road"]}' ("winter":1 for snow); N/sheet.py puts pictures on one sheet.
- node N/cost.cjs <siteA> <siteB> high eye,field,road,yard 5 (nothing else running). N/combine.play.js, with THEN=N/reload-b.play.js for the reload.
