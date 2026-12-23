Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution.
Branch fix/factory-line5, Electronics floor #11 (after #10, .claude/handoffs/fix-factory-line4.md), holds trial/eightythird ca486b2. Going live is Jeremiah's own yes, after the big update. The look of the six machines is approved: do not change it.

## First for the next machine
The delivery of the line for new games, see Open at the end and .claude/handoffs/fix-factory-line2.md step 4.

## How to check it
- `node scripts/line-clock.cjs [job]` (head of the file: VISIT, RELOAD, SITE2, SKIP, TIMES, FROM): a floor 2 job on the checker's clock, 20 to 50 times quicker than real. Measures the board against the line's clock, his jumps, his hands.
- Pictures: scripts/play-check.cjs with --do; --cam 0.2,2.2,2.3 looks from beside him.

- The clip: `NODE_PATH=$(npm root -g) node .claude/handoffs/fix-factory-line5/clip.cjs --scenes .claude/handoffs/fix-factory-line5/clip-scenes.json --do .claude/handoffs/fix-factory-line5/clip-do.js --site _site --out <dir> --game 4000 --every 0.0667 --size 1280x720 --level balanced --hour 11 --mode follow --big --ui`, about 45 min, then ffmpeg at 15 pictures a second. It cuts by what the card says. Made on 29b6ddb3: .claude/handoffs/fix-factory-line5/board-job.mp4, 62 s, left out: the board onto the first belt (BUG-352) and a look at the running line that only the script put there. Follow stands behind him, so his back hides the board at most steps.

## Proven
- Whole board job at its real pace on the merge with trial ffab10d (reload at 30 %, back on floor 2 at 60 %, old save of main with the placer running): board on the clock, 0 jumps, 0 page errors. Again on the merge with 8c48f33 with the machines' waits cut short.
- Solid checker there: shop23 0 touches, jobs1 0, jobs2 1 (3.7 cm, glass tools, floor 3).
- Frame time on floor 2 against the trial (merge with ffab10d, not measured again after): 4 seats, Low and High, both starting orders, at most +2.7 % (limit 3). On the merge before (beae211) Low was up to +3.7 % in one order; averaged over both orders its seat 4 was +3.1 %.
- The mill, the laser and the board line watched in pictures from behind and from the side; the line's enclosure on the FDM printer only, not the SLA one.

## Cured here
- js/holds.js: forkliftBringHome was not on the list. Cards of the mill, laser, reel and microscope steps. At the laser he steps back 0.2 u, his face to it (elStepBack; a plain walk turned him right round), while it cuts: elbows 13 cm lower, clear of his head. What he says at a step with only a title: EL_WORDS (js/electronics.js), or the words of the step before stay on the card.

## Found, not mine
- BUG-270: fails here, he leaves the build unit in the aisle; cured by 16519611 on fix/machine-looks (two whole jobs there).
- BUG-271: no lost job. runMachineJob refuses while his hands are full; asked by doWhenFree, as the game does, the second job runs to its end.
- BUG-289: cured, 4 rides out and 4 home. BUG-290: Driving writes it (cause: canDriveThere looks at the straight line home; 11 of 16 rides left out, snow or town).
- BUG-352 (Workshop #28 has it), js/followcam.js, with 8c622bf in it: as he lays the board on the line's first belt (50.1, 5.4, -10.6), Follow, Balanced, 1280x720, the view goes through the inside of the AOI machine for about 2 s, then stands close in his face as he sets off for the printer. Seen on d56c9329. Replay: the clip's command above with --scenes .claude/handoffs/fix-factory-line5/bug-352-scenes.json (dice: --seed 7, as it is by itself); only that moment is drawn.

## Open
- The card while the mill of a board job runs says "The PCB line (paste, place, reflow, AOI) runs by itself now: about 45 min", then "Left the electronics line running": js/machines.js wsCycleStep names the job's machine (rec.key), not the one that runs (rec.stopKey). Same for the enclosure's printer. Seen in the clip, not cured.
- The delivery of the line for new games (.claude/handoffs/fix-factory-line3.md part B): the coordinator gave the word on 2026-12-23. Nothing begun. js/electronicsmove.js has the record, order and ways; skates, toe jacks and tugger need models (kelo-blender-model), the trips are not written, lineNewGame() is switched on last.
