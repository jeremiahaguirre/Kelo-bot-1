# Animals and companions: live proofs (PR #134)

Playwright runs of the game (Chromium, SwiftShader). Scripts use the QA harness `boot.js` (not in the repo).

- `proof4.js` / `proof4.log` — on `fix/std-animals-farm4` (ae2a6cf):
  - A: camera at (20,40,20) looking at the lane start (182,-170), farm not drawn: 25 samples over 25 s, the rig never shown; after turning the camera away it started 4.0 s later.
  - B: after a visit, camera 2,500 u away (near false) then back at the pen (near true): the rig stayed hidden.
  - Item 1 (hidden tab): page hidden and frame callbacks stopped (0 frames for 42 s); the visit finished, 3 cattle arrived, busy cleared.
- `proof3.js` / `proof3.log` — on `fix/std-animals` 6787c75: item 1 hidden tab, 0 frames for 46 s, visit finished, 3 cattle arrived. Its seen/unseen part did not work as a test (camera pulled back to 159 u) and is replaced by proof4's A.
- Screenshots: `A-lane-start-in-view-no-rig.png`, `B-near-again-no-rig.png`, `1-after-hidden-visit.png`, `2-lane-end-in-view-no-rig.png` (from proof3), and companion shots `treat.png`, `ball-in-lake.png`.

Headless Chromium kept drawing frames for a background tab, so "hidden" was emulated by setting the page's hidden state and stopping its frame callbacks.
- `proof5.js` / `proof5.log` / `H-camera-400u-cow-aboard.png` — on `fix/std-animals-farm5` (4c8c9b5): camera parked 400 u from the barn with the farm still near (animals not stepped by the farm frame for 49 s), looking away; Clover sold: hauler came, she started walking 8 s into the sale, aboard at 11 s (no 600 s wait, no snap), 54 steps over 1.85 s, largest step 0.44 u. The screenshot is the camera's view (farm not in it).
- `proof6.js` / `proof6.log` / `lane-start-in-view-rig-coming-up-the-road.png` — on `fix/std-animals-farm6` (e95d467): camera parked on the lane start (312,-24) the whole visit, wait shortened to 5 s; "The hauler comes in up the road from 325 units back". Rig bounds tested against the camera every drawn frame: first shown frame at (65,5) out of view, last shown frame at (208,-22) out of view; 28 frames showed the rig, 7 in view (driving past the camera, not appearing/vanishing); 3 cattle delivered in 73 s, page errors none. (The run before e95d467 failed: last drawn frame in view at (225,-22).)
- `proof7.js` / `proof7.log` / `item2-pen-facing-west.png` — on `fix/std-animals-farm7` (b7bffd5). Leaving as one path (lane + road), camera on the lane end, 27 drawn frames: heading change never exceeded what travel allows; the machine draws ~1 frame/s, so the truck moved up to 20.7 u between frames and hitch/rear moved up to 3.17 u beyond the truck (replay of the same path at 20.7 u steps gives 3.49 u from the lane bend geometry; at 1 u steps the max is 0.07 u). First/last shown frames out of view. Item 2: camera at the pen facing west, caps shortened: no road spot out of view, the visit was called off ("comes another time"), Kelo freed, 3 cows still on their way, rig never shown.
