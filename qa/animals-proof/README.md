# Animals and companions: live proofs (PR #134)

Playwright runs of the game (Chromium, SwiftShader). Scripts use the QA harness `boot.js` (not in the repo).

- `proof4.js` / `proof4.log` — on `fix/std-animals-farm4` (ae2a6cf):
  - A: camera at (20,40,20) looking at the lane start (182,-170), farm not drawn: 25 samples over 25 s, the rig never shown; after turning the camera away it started 4.0 s later.
  - B: after a visit, camera 2,500 u away (near false) then back at the pen (near true): the rig stayed hidden.
  - Item 1 (hidden tab): page hidden and frame callbacks stopped (0 frames for 42 s); the visit finished, 3 cattle arrived, busy cleared.
- `proof3.js` / `proof3.log` — on `fix/std-animals` 6787c75: item 1 hidden tab, 0 frames for 46 s, visit finished, 3 cattle arrived. Its seen/unseen part did not work as a test (camera pulled back to 159 u) and is replaced by proof4's A.
- Screenshots: `A-lane-start-in-view-no-rig.png`, `B-near-again-no-rig.png`, `1-after-hidden-visit.png`, `2-lane-end-in-view-no-rig.png` (from proof3), and companion shots `treat.png`, `ball-in-lake.png`.

Headless Chromium kept drawing frames for a background tab, so "hidden" was emulated by setting the page's hidden state and stopping its frame callbacks.
