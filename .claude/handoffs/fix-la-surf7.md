Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-surf7, from fix/la-surf6 075f6aad (base for affected tests; main not merged in). By Surf #7. No pull request. Not live. NOT finished: 1 to 3 done, 5 and 6 in part, 4 not begun.

Done
1. Every stage looked at by day, close and from the player's view (scripts/la-surf-look.cjs, new; sheets fix-la-surf7/*.jpg). Cured:
   - he lay over the board (belly 8 cm, shins 13): now 0.2 and 1.4 (measured, Classic);
   - he walked on top of the shallows: now on the sand under it (js/lacoast.js, laSurferBedY); the board is laid on the water by a floor of its own (js/kelo-handoff.js opts.floor);
   - hands off the board as he sat and climbed back: on it now. The very last sit pose (bodyX 0.36) was NOT looked at close;
   - the view (js/followcam.js surfK) looks at his chest where it is; a view of its own for the fall;
   - the falling lip ended in a ruled line: lace now (js/lasurf.js); the shake-dry is a real shake.
   The sheets sand, waxing, hut, paddling, fall are of the code before the last small changes; riding.jpg is from before the lying, lip and view cures.
2. Wake, spray in a turn, white water at a fall: all seen in the pictures and the clip.
3. The clip: fix-la-surf7/surf.mp4, commit 946e4abd, 49.6 s. Filmed in pieces, joined. Looked at every 20th frame (fall every 5th, drying every 10th), all frames compared with the next by measurement: only cuts, and a skip of about 0.1 s as he stands up.
5. Solid, on the final code, worst readings (cap 3.6):
   Classic: sand 2.0 (waxing hand, 276 frames), shop 2.7 (hand in the board, 299 frames) and 3.4 against rack board #5 (8 frames). Water 2.2 (shin, sitting, 35 frames) was read BEFORE the last small changes.
   Dragon (ember): water nothing over 1 cm while paddling, riding, falling or climbing back, but head 3.5 as it goes down (10 frames), head 3.4 picking it up (53 frames), trunk 3.2 (6). Shop: head 3.4 for 260 frames.
   Ice King (glacial_frost): water 2.9 trunk (7 frames), 2.3 and less after; shop trunk 2.5 for 280 frames.
   Sand with Dragon and Ice King (read before the last changes, nothing done about it): the forearm right through the board as it is carried under the arm, 3.2 and 3.3 cm for 116 and 130 frames, and over 240 more counted under waxing (that word stays on the card as he carries it on).
   "In Los Angeles" in the lists of PART=water is the board going down.
6. Affected (base 075f6aad): 89 of 539 files picked; first run one failed (it looked for the old text of a call, tests/items-hands14.test.js), cured; run again after that: all passed.
   build:web built; smoke: 168 models, 0 page errors, 0 local 4xx.

Next
a. Thick forearms: js/longtools.js KELO_ARM_CARRY puts his palm on the outer face, no matter how thick the forearm is. The Dragon's head: keloLongFront caps at 0.72; turn or lift his head as he holds the board upright (js/lasurfer.js does so on the water: chin up by keloLongFront().r).
b. Frame time: the same view, him on the beach against him surfing, High, Balanced, Low, under 5 %. Known from Surf #5: +7 to +9 % over him alone. Beach by day and night at the three levels.
c. Stops: train home and reload while riding, sitting, carrying, drying. His own-will day (WILL=1) on this head. An old save with and without LA.
d. The sit pose close; riding.jpg made again.

Commands
- PART=shop|sand|water|dry node scripts/la-surf-look.cjs _site <out>; START=lineup saves half a minute; POSE= measures a pose over the deck; AT= one moment with js after it; CLIP= frames for a film (High, 1280: 2 to 4 s a frame).
- Two browsers at once; three starve each other as they load.
- window.__frames(n) stops the page's clock after n: whatever waits then must be driven by more __frames.
