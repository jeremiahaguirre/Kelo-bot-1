Follow GEMINI.md section 3 Blender rules and 4.5 owners.

# fix/ws-explore2 handoff (WS explore camera #6), on fix/ws-explore 643efde9
main merged at 32c04630 (see git log for the last one). Files: js/followcam.js, js/explore.js (flight back), js/interiors.js (front, lamp),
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
NUMBERS

## Open
- Walking into a room the front stays open until the lens is through the door (1-4 s).
- The first fly-in still measures the roofs once (0.35-2 s, main's code); LA not walked on this branch.
- The probe puts him at the shops' cleared door spots (winter: beside the path he can stand stuck in deep snow).

## Commands (npm ci; npm run build:site; in .claude/handoffs/fix-ws-explore-probes/)
ROOMS=house | cafe,cyber,post_office | workshop,north KELO_ROOT=<_site> [OVER=1 TRACE=file SHOTS=dir HOUR=22 W=640 H=360] node roomprobe.cjs   (about 1 min each)
LEGS=flyback|store|museum|town|shop|north|home|house KELO_ROOT=<_site> [FPS=60 BIG=0.25 SHOT_IN=1] node walkprobe.cjs
