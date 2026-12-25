# fix/la-surf12 (Surf #12)
Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-surf12, from fix/la-surf11 94bd20f. No pull request. Not live. .claude/handoffs/fix-la-surf11.md and fix-la-surf10.md still hold for the rest.

Done: step 1 (leash) but for the open points below; step 2 measured. NOT started: steps 3 to 6.

1. The leash (js/lasurfmark.js, js/lacoast.js laStrapLeash; picture fix-la-surf12/leash-on-and-off.jpg: Classic, on, then off)
- One cord and one cuff all the time, tied to the board (laSurfLeash.board), not to the ride: coiled on the tail with the cuff round the coil. The three rental boards have it in their rack (slot.leash; laGarmentStock draws the same shape). It is gone when the board is gone.
- After waxing he goes along the board to its tail, kneels, takes the cuff, brings it to the ankle of his back foot and closes it; the cord runs out of the coil. After shaking dry he opens it and winds the cord up with the cuff in his hand. Turned round with it on: laLeashAway takes it off first.
- The cuff fits the skin: laSurfAnkle measures the leg where it is slimmest.
- The cord also lies on the sand now (before: only water and board).
- New pose strapAnkle (js/kelo-clips.js). js/kelo-ik.js: an action with steps: 1 does not lock his feet; locked, the foot jumped 16 cm in a frame as he stood up. Only strapAnkle has it. By reading the code the other kneeling actions lock their feet the same way; not measured there.
- scripts/la-surf-leash.cjs (SKINS=a,b; about a minute a skin, two at once at most), last run of each:
| | Classic | Knight | Diver | Dragon |
|---|---|---|---|---|
| cuff leaves the coil to closed, s (then 0.6 s pressed) | 1.9 | 1.83 | 1.9 | 1.9 |
| palm to the ankle's middle, worst, cm (allowed 20) | 9.6 | 9.4 | 11.2 | 9.4 |
| palm to the cuff, worst, cm | 4.2 | 4.4 | 4.2 | 4.4 |
  0 page errors, nothing left behind when the board is stowed. Dragon ran on the last code; the other three just before two small last changes (which sand counts as dry in laSurfLeashStep; a matrix in js/lahollywood.js made on first use).
- Open: for moments a short stretch of cord is drawn too long (84 % on one 4 cm row as the last of it leaves the coil, 135 to 153 % while winding up). Not seen as a flaw in the small pictures, not looked at close.
- NOT looked at: the moment the board leaves the rack and goes back (the pictures show the boards' undersides, the coil faces the wall); the cord as he walks to the water and back with it on; the leash while he rides after these changes; frame time of it; the other 26 skins; a whole surf from shop to shop.

2. His hand in the board: PART=wade in scripts/la-surf-solid.cjs: 1.1 cm at most with seed 5, nothing over 1 cm with seeds 1, 2, 3 (allowed 2). Nothing was changed for it. Surf #10's 2.9 cm came from the whole water part (PART=water), which was NOT run again: run that before calling it cured.

To do: 3 stops, reload, old save (la-surf-will.cjs STOP=.., live-old-save.cjs); with the leash: called away after strapping. 4 frame time while he rides (COST with VIEW in la-surf-ride.cjs, limit 5 %) and the clip of the walk from 45 to 10 u. 5 one try, two hours at most, at the 2 to 4 % (FLAT_SHADED, no normals). 6 bodysurfing's end in a picture, surf.mp4 anew (the strapping is new in it), smoke, build:web.

Tools: in a page script do not await __frames inside while the script outside awaits it too: it hung; use laWait. test:affected needs --base 94bd20f here (shallow clone: without it it picks 0 tests and looks green).

Checks on the last code: test:affected --base 94bd20f, 127 of 561 files picked, exit 0; smoke 168 models, 0 page errors, 0 local 4xx; build:site built. build:web and the full npm test NOT run.
