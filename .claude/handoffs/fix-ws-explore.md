# fix/ws-explore handoff (WS explore camera #1), paused by the coordinator

Branch fix/ws-explore from fix/workshop-work 3e263a70. No game code changed yet. Only this file and a probe were added.

## Found (read in the code)
- js/explore.js `exploreCameraUpdate`: the wall rules (`exploreNearBuildings`, `exploreHardEntry`) skip any box that
  holds the camera's target ("a visit"). So with Kelo inside the Workshop, Explore/Follow has no wall, deck or machine
  check at all. Its only checks are against the ground and building boxes, not meshes.
- During a Workshop job, Follow does NOT use explore.js. `basementCamClaims()` (js/basements.js 644-666) returns true in
  follow mode while `indoorTrip.active`, and `basementCameraUpdate` (js/basements.js ~700-745) places the camera at
  target + (0.16, 0.7, 1) x site.camDist with plain lerps and no collision. Fixing the in-shop clipping therefore needs
  js/basements.js (not owned by this machine). Ask the coordinator before touching it.
- The Workshop goes through indoorTrip (js/workshopbuilding.js ~2434). The roofs are faded to 0.1, the front wall to
  0.12, and the decks are set per floor (`wsSetDecksFor`). Floor tops: WS_F1 0.12, WS_F2 5.4, WS_F3 13.0, eave 19.4.
- Camera near plane 0.25 (js/scene.js 154). EXPLORE_LIMITS minDist 5.

## Live (probe .claude/handoffs/fix-ws-explore-probes/camjob.cjs, the real woodturning job on floor 3, 600 game s)
- 33,841 frames were checked (32,054 with him inside). Owner: trip camera on all of them. Clip (an opaque mesh within
  0.3 of the lens) 0, blocked sight line 0, largest per-frame move 0.00. Page errors 0.
- The 0.00 move is suspicious and NOT yet explained. The camera may not be updated in the probe's frames (render
  stubbed, keloEveryFrame hook), or the opacity filter may skip the faded decks. Verify this before trusting the 0
  clips: log camera.position every 5 s, and count the faded (transparent) meshes too.
- Not run yet: table saw (woodshop), glass (glassstudio), electronics (pcbline), CNC (haasvs1/taurus), weld, the doors.

## Next
1. Fix the probe's frame and camera-update question above, then measure the baseline on all six jobs, including
   transparent meshes.
2. Plan: a spring-arm in explore.js. That means 6 rays (the centre plus 4 offsets of about 0.3 round the line, plus one
   up from the lens) against the meshes within dist+2 of the target, with the list refreshed every 0.5 s and Kelo left
   out. Pull in with a soft margin (eased, rate about 14) under a hard clearance of 0.35 (taken at once), and lift the
   pitch when the allowed distance is under about 2.5. Apply it in/near the Workshop (inWorkshopSite(x, z, 6)). The
   same helper is needed in basementCameraUpdate, with the coordinator's OK for js/basements.js.
3. Gates: test:affected, then the full gates before reporting ready.
