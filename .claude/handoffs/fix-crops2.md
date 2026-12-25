# Handoff: Crops #2 (2026-12-25), branch fix/crops2 (on fix/crops 8109669), for update 4, NOT live
N = .claude/handoffs/fix-crops. Jeremiah has not seen the sheets yet: N/crops.jpg (before crops and now), N/cut-edge.jpg (the cut edge on Crops #1's build and now).
## Done
1. THE EDGE (js/crops.js cropEdgeFill, tools/blender/nature/crops.py edge_*, parts crope_* in crops.glb): wherever a crop ends (beside a cut strip, before the knife, at the field's border) a row of whole stalks stands down to the ground, uneven tops, some leaning out; the cover stands back 0.95 u behind them and comes down to the ground (CROP_EDGE, cropStripStands). It has no side walls any more: they were the striped wall, a sheet left standing at the border where a strip was all cut (on Crops #1's build too), and a thin dark line before the combine. Wheat, canola, corn, hay; young crops and the plots need none.
2. The knife takes a plant whole (attribute cropAt, cropRoots): stalks half over the cut were drawn out into planks.
3. THE BORDER: stalks out over the bare strip, unevenly; grass tufts over the line (cropVergeFill); the ground there has the colour of the crop's foot.
4. WEEDS (js/farm.js farmFillWeeds) were the dark single plants on worked ground, stubble and grass. Now only in a standing crop, growing up with it; blades run to a point. f.w (the weed pressure) is unchanged.
5. LIGHTER: ground under a crop is not painted twice (a young crop's cover paints the earth between its rows itself, define CROP_OPEN; a vertex colour of one's own needs keloToLinear); the script's time a frame while cutting about 0.14 ms (0.35 before).
## Frame time beside the build before any crops work (889630e), the fields' own meshes against a whole frame, software GL 1280 x 720
- High, last build: cut edge +0.1 %, seat +0.6 %, eye +0.1 %, plots +1.8 %. A build earlier: road -0.9, yard -2.6, winter eye +1.1, winter road -1.8 %.
- Balanced, builds before the walls went: cut +0.9, seat -0.7, eye +0.3, road -3.2, yard -4.0, winter -0.5 and -4.0, plots +1.7 and +1.8 %.
- Low, likewise: -1.7 to -5.1 %, plots +1.4 %.
- Single rounds spread by up to about 60 ms of 1600; the middle one is given. The cut views are a field standing half cut; the combine itself was not in the picture.
## Gates, on the final code
Affected tests beside fix/crops: 540 of 540 (54 files). Smoke: 168 models, 0 page errors, 0 local 4xx. build:site and build:web good. An old save made on 889630e: all three fields the same, 0 errors. Combine played, loaded again in the middle: the cut kept. Knife 0.44 to 0.83 u behind the header's foremost point over 60 frames. Full npm test not run.
## Looked at
High: wheat, canola, corn at 7, 15 and 30 u, seat, follow, border, road. Balanced and Low: all eight crops, not every stage from every place. Winter: Balanced and Low (wheat, corn, hay), High (young wheat; potatoes and half cut wheat on an earlier build).
## Open, not checked
- No real graphics card, only the software one. The west farm is moot.
- Corn that stands in winter keeps its own colour and young corn is green in the snow (a crop that would not be there then).
- Corn with the camera right among the stalks: flat straps, as before.
- Mower and digger were not played again on this branch (pictures of half mown and half dug fields only).
- crops.glb is about 620 KB, its limit in tests/nature-models.test.js went from 560 to 680 KB.
## Commands (S=<scratch>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json, exported)
- OUT=<dir> W=960 HH=540 LEVEL=high STEP=50 node .claude/handoffs/fix-farm-sheds3/play.cjs <_site> N/edge.play.js '{"crops":["wheat"],"views":["eye7","seat","outer"]}'; N/look.play.js also takes "weeds":0.6 and the stages harrowed and sod.
- ARG='{"cut":1}' FILL=1 node N/cost.cjs <siteA> <siteB> high cut,seat 5; ARG='{"plots":1}' ... plots 9; ARG='{"winter":1}' (nothing else running).
- Blender needs python3-numpy.
