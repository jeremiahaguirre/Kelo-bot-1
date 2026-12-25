Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-surf3, from fix/la-surf2 581ea32 (base for affected tests: 28a2e40; main not merged in). By Surf #3. No pull request. Not live: Jeremiah has not seen the clip yet.

Done
- js/lasurfmark.js (the 24th LA module): what the board does to the water. LA_SURF_MARK_GLSL and laSurfMarkAt are one account (tests/la-surf.test.js holds them together); laSurfAt has it in, laSurfWater not (the board asks for the waves alone and lies in its groove by laSurfMark.dent). Track of up to 20 points (12 on Low) that go with the water, rings, splash, fan of spray (laSurfFan), leash (laSurfLeash). laSurfLines (js/lasurf.js) puts finer rows and columns of the patch round him; the shader takes rows and columns from uniforms now.
- The nearly black sea in Surf #2's clip was scripts/la-surf-ride.cjs: it never drew the sky's light. The game's water was right; its colours are untouched.
- Ride: along the face, bottom and top turns, heading by his way over the moving water, lean by speed and turn, never back along the coast. View lower, from the shore side. Poses run through laSurferEase (a jump of the pose is not one of his); feet and hands reach for the board from where they are.
- Board: new longboard (tools/blender/items/models/surfboard.py), 70 litres, three fins at the tail, no strip at the nose. The follow view never fades it (js/followcam.js fcamFadeable); its real model may come in late and is put on LA's layer then (laBoardOnWater).
- Joined: laRentSurfboard -> laSurfSession (at least one wave, at most 3, by la.surf.session); laGoSurfing -> laBodySurfSession (white water at s 46). laSurferNo is asked before he pays or goes. Abort: laTripAbortHome calls laSurferOff, which ends the waiting session.

Measured (Low, own clock, 30 frames a second, unless said)
- Whole rental, shop to board handed back, one wave: 541 s, 0 page errors, paid 18 once. With four waves up to picking the board up: 0 page errors. Bodysurf: one wave and the start of a second; the end of it and the walk back were not run.
- Most a joint moves in a frame: 0.30 u (19 cm), the back foot in standing up; else about 0.2 u. The task said "a few cm": not reached. Deck -1 to +22 cm (u x 100) off the waves.
- Called home in mid-ride: rides it out, paddles in. Abort in mid-ride and while waiting: all off.
- Frame at the beach with nobody in the water, against 28a2e40 (old build against itself): Low +1.1 % (0.8), Balanced -0.3 % (0.9), High -1.1 % (-1.1). With him riding, at his own view, software GL: Low 131 -> 158 ms, Balanced 182 -> 220, High 191 -> 229, most of it the finer mesh. So it IS slower while he surfs, by about a fifth, on this machine; never measured on a real graphics card.
- Affected tests 129 of 129 files; after that only S.swim changed (tests of js/lasurfer.js run again). Smoke 0 page errors. Old save made in LA on 28a2e40 loads, progress whole, 0 page errors.
- 30 skins looked at lying and standing still, small pictures; not in a ride, not falling.

Next
1. Jeremiah's word on the clip (.claude/handoffs/fix-la-surf3/: surf-ride.mp4, five pictures; skill 5, no fall). It is from before the leash was laid over the deck, before Low's shorter chain and the slightly smaller fine mesh.
2. scripts/solid-check.cjs: NOT run; it has no part for the surf, one must be written (scripts/solid-parts-out.cjs).
3. Bodysurfing to its end; a reload in mid-ride; a tab that slept; by free will in a normal game. None was run.
4. The board under his arm on the sand (now upright before him, js/longtools.js); no wax; the leash is there at once as he lies down and gone as he stands up.
5. Beginner: he falls; riding the white water with the board first (the plan) is not built. Skill, stamp, card and journal not checked beyond the code.
6. Waits between waves up to 54 s, a full session of 3 about 6 minutes on the water; the walk to the bodysurf spot 2 minutes. Shorter if Jeremiah wants.
7. Found, not surfing: laTripAbortHome's own laFade throws 'aborted' (laWait) uncaught, one page error at every abort in LA; also on the surf's old code path. For the bug queue.
8. Sound of ride and splash: none of its own.

Commands
- npm run build:site && START=lineup FORCE=ride|fall SKILL=5 SECS=24 CLOCK=2000 HOUR=10 PIC=0.5 FROM=6 node scripts/la-surf-ride.cjs _site <out> (CLOCK: the same waves every run). FROM=Falling FOR=5, ACT='<card>|<js>', OUTING=1 or body, SKINS=1, CLIP=2.6,22.6 (High 1280x720: 10 to 25 min).
- Blender here needs apt-get install python3-numpy.
