Follow GEMINI.md section 3 Blender rules and 4.5 owners.

# fix/ws-explore3 handoff (WS explore camera #7), on fix/ws-explore2 b197724f, main merged at 67190402
Files: js/roomsight.js (new), js/followcam.js, js/chunks.js, js/house.js, js/workshopbuilding.js, js/buildingmodels.js, js/latrip.js, js/lashops.js.
Tests: tests/room-sight.test.js, tests/lined-walls.test.js, tests/follow-camera.test.js (the lamp post).

## Done
- Indoor frame time (it blocked explore2's release). Everything outside was drawn behind the walls, on main too, and the 56 degree view sees more of it.
  js/roomsight.js: with the lens in a closed room (house, cafe, NetNode, Post Office, Workshop, north building) a thing outside is drawn only when it is in
  sight through an opening. The openings come from the data the walls are built with (sightWall, called by wsWallWithOpenings and js/house.js); the top
  of the walls always counts as open; a wall piece the view thins out counts as one while it does; shadows are left alone. window.KELO_SIGHT_OFF = true turns it off.
- LA rooms (shops, lobbies, lounge, penthouse) had the old view from above with the roof off. Now the follow view (laRoomFollows), roof and front on once the lens
  is in (laRoomShellFrame), the room's one lamp eased over him and the lens (his back was black), the shop door waits for the lens. The lift's cab keeps its own view.
- Workshop floor 1 is a room of known size (FCAM_ROOMS): no pinch at its door. A lens left in a doorway comes in (slack 0.3).
- The player's turn outdoors: 12 more directions round the lens, so it keeps off a lamp post (FCAM_ROUND).
- BUG-129: the hairlines are edges of the window openings in the wall behind the lining, showing at single antialiasing samples (0 with antialiasing off). The wall
  materials of the buildings he goes into are set back by their slope (buildingModelSetBack). Seen in software GL; a real graphics card was not checked.
- night-storehouse.jpg: one frame of a step. In 7 stands of 8 frames or more there his feet were at most 0.07 u from under his hips (storepose.cjs).

## Numbers (software GL, 256x144: relative only)
Same seat, drawn as main does (45 degrees, no culling) -> as now, mean ms / draws. High: house 716->679 / 551->596, cafe 374->370 / 210->169, Workshop 415->409 / 421->356,
north 792->800 / 526->472. Low: house 205->209 / 444->462, cafe 125->120 / 177->140, Workshop 176->167 / 386->329, north 215->210 / 444->394. Single spots about 6% either way.
Against the real main build some spots are dearer, main's lens being pressed to his back there (Low: Workshop +9.5%, cafe +6.4%).
Head over a third of the picture: Workshop 6.4% -> 0% (2 walks), cafe 0%, house 6.1% (0.9-7% before). Orbit: 0 frames at a post in 2 runs.
LA at 19:00: streets 3% of frames over a third (lens 1.06 u at the nearest), hall 0%, two shops 0%, lounge 2% and penthouse 9% (as he steps out of the lift).
Hairline pixels in one view: cafe 155 -> 4, house 96 -> 4.

LA shop exit: 6.5 u jump and 1 cut -> 0.74 u, 0 cuts (one walk, two shops). Pixels with and without roomsight on High, 8 views each: house and Workshop 0 differ, north at most 8
by 4 of 255; cafe at most 23 (BUG-129's specks at the lining; that run was before the final roomsight change, as were house and north).
Gates on d647f6ce: npm test 2810 pass, 0 fail, 0 skipped; syntax, duplicate names, both builds ok; smoke 148 models, 0 errors; old save from main loads, 0 errors.
Workshop on Low timed again with the final code: 166->163 ms, 376->317 draws. After the gates only docs came in from main.

## Open
- The station hall is very dark at 19:00 (no lamp of its own seen in the picture): for LA's owner.
- LA rooms are not in js/roomsight.js, nor the Storehouse and the Museum.
- The aggregate plant's gravel heaps (x 197) have bounding balls about 700 u away: they can vanish from the picture when that far spot is out of view, on main too. Not fixed.

## Commands (npm ci; npm run build:site; in .claude/handoffs/fix-ws-explore-probes/, each file's head says how)
frameprobe.cjs (SAME=1: one game, both ways), sightcheck.cjs (pixels with and without), wallholes.cjs, whodraws.cjs, sightcost.cjs, hairlines.cjs, wallmark.cjs, laprobe.cjs, storepose.cjs, roomprobe.cjs, walkprobe.cjs
