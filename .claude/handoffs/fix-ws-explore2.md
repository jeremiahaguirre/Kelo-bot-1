Follow GEMINI.md section 3 Blender rules and 4.5 owners.

# fix/ws-explore2 handoff (WS explore camera #6), on fix/ws-explore 643efde9
main merged at a4ac9ba5. Files: js/followcam.js, js/explore.js (flight back), js/interiors.js (front, lamp),
js/workshopbuilding.js (wsFrontFrame), js/workshopnorth.js (wnUpdateFade). Tests: tests/follow-small-rooms.test.js (+ the follow-* ones).

## Done
- Small rooms (his house, cafe, NetNode, Post Office, Storehouse, Museum): their boxes are known (fcamRoomBox), so the lens takes a seat with
  room (fcamSeat: the side and height nearest to right behind him), goes over him as the view swings past a wall (fcamTip), goes round him and
  not through him, and never fades the room's own walls once in. View 56 degrees indoors (45 outside, eased, near plane adjusted: fcamFovStep), aims lower.
- BUG-116: fronts are on again once the lens is in with him (fcamLensInRoom; town rooms, Workshop, north buildings); until then open as before.
  Flight back from Explore: straight in by an open side, high until near, longer when the way is long; the follow view goes round behind him after.
  Far out it used to swing through buildings and jump 5 to 13 u in a frame (seen by the new flyback leg).
- Night: NetNode's lamp 2.6 times stronger (near-black walls); Storehouse and Museum ground floor get the same one shared lamp once he is in. Lights a
  frame 15 before and after (it takes a stand-in's place).
- The 0.68 u move: a move of that size is reproduced by a test (0.72 u in 17 ms): the lens 24 u behind him was swept round with the view's turn.
  Capped at the lens's top speed. That this was the one seen live is likely, not proven.

## Numbers (roomprobe.cjs, walks through each room; before = fix/ws-explore + main)
Head over a third of the picture, share of frames (from 1.5 s after he comes in): house 27% -> 0.9-7% (several runs), cafe 49% -> 0-3%, NetNode 60% -> 0-2%,
Post Office 12% -> 0-4%, Workshop 14.6% -> 6.4% (three visits in a row, 2 runs; the pinch is at its door), north building 19% -> 0%, Storehouse 0 of 83, Museum 0 of 386. Head, chest and hips all in the
picture: house 88% -> 99-100%, the others 98-100%. What is left is the moment he comes in or the view swings past a wall.
Front wall open in the town rooms: every frame -> only until the lens is in. Flights back from 8 fixed views: no jump, at most 0.3-1.4 u a frame from
near, a steady 2.2 u from 40 u off. Full walks: 0 cuts, 0 frames inside, at most 0.7 u a frame on foot. Lens code 0.7 ms a frame in the house, as before.
Pictures: shots/day-house.jpg, day-cafe.jpg, night-netnode.jpg, night-storehouse.jpg.
Gates on 705e4582 (main a4ac9ba5 in it): npm test 2802 pass, 0 fail, 0 skipped; syntax, duplicate names, both builds ok; smoke 148 models, 0 errors; old save from main 0 errors, progress kept.

## Open
- Workshop: at the door he comes in by, the lens is still drawn in to 1-1.5 u for about a second on some visits (V.wallAt 1.2 there: fcamWallAt).
- An outdoor turn by the player can graze a street lamp post (7 frames in one of 4 orbit runs; that code is as on main).
- Indoor draw time with the wider view was not compared with main (only the lens code and the number of lights were).
- Walking into a room the front stays open until the lens is through the door (1-4 s).
- The first fly-in still measures the roofs once (0.35-2 s, main's code); LA not walked on this branch.
- The probe puts him at the shops' cleared door spots (winter: beside the path he can stand stuck in deep snow).

## Commands (npm ci; npm run build:site; in .claude/handoffs/fix-ws-explore-probes/)
ROOMS=house | cafe,cyber,post_office | workshop,north KELO_ROOT=<_site> [OVER=1 TRACE=file SHOTS=dir HOUR=22 W=640 H=360] node roomprobe.cjs   (about 1 min each)
LEGS=flyback|store|museum|town|shop|north|home|house KELO_ROOT=<_site> [FPS=60 BIG=0.25 SHOT_IN=1] node walkprobe.cjs
