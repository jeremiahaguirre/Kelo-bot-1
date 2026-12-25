Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-surf9, from fix/la-surf8 82af3261, with trial/eightysixth 2691ac03 (update 3) merged in (conflicts: GEMINI.md, one line of js/skins.js). By Surf #9. No pull request. Not live.

Cured
- He surfed with the fins before him since Surf #8's wading (js/lacoast.js laBoardAfloat took keloLongShape's pt(0), the tail, for the nose). scripts/la-surf-nose.cjs: fins 1.67 u ahead of the middle, now 1.67 behind. His feet and shins in the board came from it.
- Rental boards stand edge on (LA_RENTAL_RY), taken and given back so (laSurfRackTake, laSurfRackGive; js/lahollywood.js laStockReturn, D.stood); no turn between neighbours. He stands further from the rail.
- Wings fold with a board under his arm (js/skins.js skinArmFull); thick forearms keep their room till it stands before him (js/longtools.js keloLongCuffed); a snout's room is never measured down (keloLongFront); round the counter, and the nose is down before the door.

Measured
1. A whole surf on the joined code, worst, cm (every second frame; the board is 7 cm thick): Classic nothing over 2.2, Dragon 2.8, Ice King 2.8. (Two single samples of 3.4 against a printer box: the check took him to LA with a gift from home in his arms; the checks empty his hands now; the hut run again so with Ice King: nothing over 2.2.)
2. Hut on the joined code: Classic 1.3, Ice King 2.1; rack alone, Dragon 2.8 (his head, giving it back). Board against neighbours: none.
3. Stops, 0 page errors, no board left, $82 of $100 (paid once): home from carrying, wading, riding (beginner's white water), waiting on the board, drying: played to the end at home. Reload: carrying and riding played to the end (a whole second surf on the same rental); wading, waiting, drying, wading out: $82 and no board after the reload, a second surf begun, not played to its end. Old save of main f2fc62f5 with LA, made in LA, and without LA: loads, 0 errors.
   All stops but the riding reload ran before update 3 was merged in.
4. Own-will day (joined code): surf chosen by himself, then casting, make-up, filming, $302; cut off by my time limit, so its page errors were not printed. Flat sea and rain all day: no surf in about 1700 and 1500 s of LA; the sea going flat or a storm while he waits: he comes in, gives the board back, 0 errors.
5. beach-hours-levels.jpg: 11, 19, 23 h on High, Balanced, Low: in order. The sun's glare at 19 h on High and Balanced is blown out (not touched).
6. surf.mp4, 53.5 s, sha256 958a43cb..., old 0 to 5.9, 11.6 to 41.3 and 45.45 to the end, new wading in and out.
7. Affected 202 of 202 files (base trial/eightysixth), smoke 168 models, 0 page errors, 0 local 4xx, build:web built: all on the joined code (only checks and notes changed since).

Not checked: him riding in the evening on the three levels (beach only, without him); experts' "Riding a wave" stop (the stops ran as a beginner); frame time of the new carrying; the 27 other skins; full npm test.

Commands: PART=rack|arm|shop|sand|water|all SKIN=ember|glacial_frost node scripts/la-surf-solid.cjs <site> (rack, sand: 2 min; all: 6 to 13). STOP='Wading in|reload' or '..|flat', SKY=rain, WILL=1 node scripts/la-surf-will.cjs <site>. NO_LA=1 or IN_LA=1 node scripts/live-old-save.cjs <old> <new>.
